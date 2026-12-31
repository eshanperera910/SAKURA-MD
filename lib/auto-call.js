const fsp = require("fs/promises");
const os = require("os");
const path = require("path");
const { execFile } = require("child_process");
const { promisify } = require("util");
const mongoose = require("mongoose");
const ffmpeg = require("ffmpeg-static");
const ffprobe = require("ffprobe-static").path;
const { loadBaileys } = require("./mongo-auth-state");

const execFileAsync = promisify(execFile);
const MAX_BYTES = 10 * 1024 * 1024;
const MAX_SECONDS = 180;
const MAX_VIDEO_BYTES = 25 * 1024 * 1024;
const MAX_SAVED_VIDEO_BYTES = 12 * 1024 * 1024;
const controllers = new WeakMap();
const schema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    audio: { type: Buffer, required: true },
    duration: { type: Number, required: true }
}, { collection: "call_greetings" });
const CallGreeting = mongoose.models.CallGreeting || mongoose.model("CallGreeting", schema);
const videoSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    video: { type: Buffer, required: true },
    duration: { type: Number, required: true }
}, { collection: "call_video_greetings" });
const CallVideoGreeting = mongoose.models.CallVideoGreeting || mongoose.model("CallVideoGreeting", videoSchema);

if (ffmpeg) process.env.PATH = `${path.dirname(ffmpeg)}${path.delimiter}${process.env.PATH || ""}`;

function offerKind(node) {
    const inner = Array.isArray(node?.content) ? node.content.find(item => item && typeof item === "object") : null;
    if (!inner || inner.tag !== "offer") return null;
    if (inner.attrs?.type === "group" || inner.attrs?.["group-jid"]) return "group";
    const content = Array.isArray(inner.content) ? inner.content : [];
    return content.some(item => item?.tag === "video") ? "video" : "audio";
}

function makeCallSocket(sock, enabled) {
    const wrappers = new Map();
    const ws = new Proxy(sock.ws, {
        get(target, key) {
            if (key === "on" || key === "prependListener") return (event, listener) => {
                if (event !== "CB:call") return target[key](event, listener);
                const wrapped = node => {
                    const kind = offerKind(node);
                    if (!kind || (kind !== "group" && enabled(kind))) listener(node);
                };
                wrappers.set(listener, wrapped);
                return target[key](event, wrapped);
            };
            if (key === "off") return (event, listener) => {
                const wrapped = wrappers.get(listener);
                if (wrapped) wrappers.delete(listener);
                return target.off(event, wrapped || listener);
            };
            const value = target[key];
            return typeof value === "function" ? value.bind(target) : value;
        }
    });
    return new Proxy(sock, { get(target, key) { return key === "ws" ? ws : target[key]; } });
}

async function readMedia(media, type, maxBytes = MAX_BYTES, kind = "AUDIO") {
    const { downloadContentFromMessage } = await loadBaileys();
    const stream = await downloadContentFromMessage(media, type);
    const chunks = [];
    let size = 0;
    for await (const chunk of stream) {
        size += chunk.length;
        if (size > maxBytes) {
            stream.destroy?.();
            throw new Error(`${kind}_TOO_LARGE`);
        }
        chunks.push(chunk);
    }
    if (!size) throw new Error(`INVALID_${kind}`);
    return Buffer.concat(chunks);
}

async function downloadMedia(quoted, sock, kind = "AUDIO", maxBytes = MAX_BYTES) {
    const type = quoted.type === "audioMessage" ? "audio" : quoted.type === "videoMessage" ? "video" : "document";
    try {
        return await readMedia(quoted.msg, type, maxBytes, kind);
    } catch (error) {
        if ([`${kind}_TOO_LARGE`, `INVALID_${kind}`].includes(error.message)) throw error;
        const status = error?.output?.statusCode ?? error?.status ?? error?.response?.status;
        if ([404, 410].includes(status) && sock?.updateMediaMessage && quoted.fakeObj?.key?.id && quoted.msg?.mediaKey) {
            try {
                const original = { key: quoted.fakeObj.key, message: { [quoted.type]: { ...quoted.msg } } };
                const refreshed = await sock.updateMediaMessage(original);
                const media = refreshed?.message?.[quoted.type];
                if (!media) throw new Error("MEDIA_UNAVAILABLE");
                return await readMedia(media, type, maxBytes, kind);
            } catch (retryError) {
                if ([`${kind}_TOO_LARGE`, `INVALID_${kind}`].includes(retryError.message)) throw retryError;
                throw new Error("MEDIA_UNAVAILABLE", { cause: retryError });
            }
        }
        const code = [404, 410].includes(status) || !quoted.msg?.mediaKey || (!quoted.msg?.url && !quoted.msg?.directPath)
            ? "MEDIA_UNAVAILABLE" : "MEDIA_DOWNLOAD_FAILED";
        throw new Error(code, { cause: error });
    }
}

async function prepareAudio(quoted, sock) {
    if (!quoted || !["audioMessage", "documentMessage"].includes(quoted.type) || !quoted.msg) {
        throw new Error("AUDIO_REQUIRED");
    }
    const media = quoted.msg;
    const filename = String(media.fileName || "").toLowerCase();
    const mime = String(media.mimetype || "").toLowerCase();
    if (quoted.type === "documentMessage" && !mime.startsWith("audio/") && !/\.(mp3|ogg|opus|wav|m4a|aac|flac|weba)$/i.test(filename)) {
        throw new Error("AUDIO_REQUIRED");
    }
    if (Number(media.fileLength || 0) > MAX_BYTES) throw new Error("AUDIO_TOO_LARGE");
    const buffer = await downloadMedia(quoted, sock);
    const dir = await fsp.mkdtemp(path.join(os.tmpdir(), "sakura-call-upload-"));
    try {
        const input = path.join(dir, "input");
        const output = path.join(dir, "greeting.mp3");
        await fsp.writeFile(input, buffer, { mode: 0o600 });
        const result = await execFileAsync(ffprobe, ["-v", "error", "-show_entries", "format=duration:stream=codec_type", "-of", "json", input], { timeout: 30000, maxBuffer: 1024 * 1024 });
        const info = JSON.parse(result.stdout);
        const seconds = Number(info.format?.duration);
        if (!info.streams?.some(stream => stream.codec_type === "audio") || !Number.isFinite(seconds) || seconds <= 0) throw new Error("INVALID_AUDIO");
        if (seconds > MAX_SECONDS) throw new Error("AUDIO_TOO_LONG");
        await execFileAsync(ffmpeg, ["-hide_banner", "-loglevel", "error", "-i", input, "-map", "0:a:0", "-vn", "-ac", "1", "-ar", "16000", "-b:a", "64k", "-f", "mp3", "-y", output], { timeout: 120000, maxBuffer: 1024 * 1024 });
        const audio = await fsp.readFile(output);
        if (!audio.length || audio.length > MAX_BYTES) throw new Error("INVALID_AUDIO");
        const converted = await execFileAsync(ffprobe, ["-v", "error", "-show_entries", "format=duration", "-of", "json", output], { timeout: 30000 });
        const duration = Number(JSON.parse(converted.stdout).format?.duration);
        if (!Number.isFinite(duration) || duration <= 0) throw new Error("INVALID_AUDIO");
        return { audio, duration };
    } catch (error) {
        if (["AUDIO_TOO_LONG", "INVALID_AUDIO"].includes(error.message)) throw error;
        throw new Error("AUDIO_PROCESS_FAILED", { cause: error });
    } finally {
        await fsp.rm(dir, { recursive: true, force: true });
    }
}

async function prepareVideo(quoted, sock) {
    if (quoted?.type === "documentWithCaptionMessage" && quoted.msg?.message?.documentMessage) {
        quoted = { ...quoted, type: "documentMessage", msg: quoted.msg.message.documentMessage };
    }
    if (!quoted || !["videoMessage", "documentMessage"].includes(quoted.type) || !quoted.msg) throw new Error("VIDEO_REQUIRED");
    const media = quoted.msg;
    const filename = String(media.fileName || "").toLowerCase();
    const mime = String(media.mimetype || "").toLowerCase();
    if (quoted.type === "documentMessage" && !mime.startsWith("video/") && !/\.(mp4|mov|webm|mkv|avi|m4v|3gp)$/i.test(filename)) throw new Error("VIDEO_REQUIRED");
    if (Number(media.fileLength || 0) > MAX_VIDEO_BYTES) throw new Error("VIDEO_TOO_LARGE");
    const buffer = await downloadMedia(quoted, sock, "VIDEO", MAX_VIDEO_BYTES);
    const dir = await fsp.mkdtemp(path.join(os.tmpdir(), "sakura-video-upload-"));
    try {
        const input = path.join(dir, "input");
        const output = path.join(dir, "greeting.mp4");
        await fsp.writeFile(input, buffer, { mode: 0o600 });
        const result = await execFileAsync(ffprobe, ["-v", "error", "-show_entries", "format=duration:stream=codec_type", "-of", "json", input], { timeout: 30000, maxBuffer: 1024 * 1024 });
        const info = JSON.parse(result.stdout);
        const seconds = Number(info.format?.duration);
        if (!info.streams?.some(stream => stream.codec_type === "video") || !Number.isFinite(seconds) || seconds <= 0) throw new Error("INVALID_VIDEO");
        if (seconds > MAX_SECONDS) throw new Error("VIDEO_TOO_LONG");
        const hasAudio = info.streams.some(stream => stream.codec_type === "audio");
        const args = ["-hide_banner", "-loglevel", "error", "-i", input];
        if (!hasAudio) args.push("-f", "lavfi", "-i", "anullsrc=channel_layout=mono:sample_rate=16000");
        args.push("-map", "0:v:0", "-map", hasAudio ? "0:a:0" : "1:a:0", "-t", String(seconds), "-vf", "scale=w='min(640,iw)':h='min(640,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2", "-r", "20", "-c:v", "libx264", "-preset", "veryfast", "-threads", "2", "-pix_fmt", "yuv420p", "-b:v", "350k", "-maxrate", "450k", "-bufsize", "900k", "-af", "apad", "-c:a", "aac", "-b:a", "48k", "-ac", "1", "-ar", "16000", "-map_metadata", "-1", "-movflags", "+faststart", "-y", output);
        await execFileAsync(ffmpeg, args, { timeout: 240000, maxBuffer: 1024 * 1024 });
        const video = await fsp.readFile(output);
        if (!video.length) throw new Error("INVALID_VIDEO");
        if (video.length > MAX_SAVED_VIDEO_BYTES) throw new Error("VIDEO_TOO_LARGE");
        const converted = await execFileAsync(ffprobe, ["-v", "error", "-show_entries", "format=duration:stream=codec_type", "-of", "json", output], { timeout: 30000 });
        const resultInfo = JSON.parse(converted.stdout);
        const duration = Number(resultInfo.format?.duration);
        if (!Number.isFinite(duration) || duration <= 0 || !resultInfo.streams?.some(stream => stream.codec_type === "video") || !resultInfo.streams?.some(stream => stream.codec_type === "audio")) throw new Error("INVALID_VIDEO");
        return { video, duration };
    } catch (error) {
        if (["VIDEO_TOO_LONG", "VIDEO_TOO_LARGE", "INVALID_VIDEO"].includes(error.message)) throw error;
        throw new Error("VIDEO_PROCESS_FAILED", { cause: error });
    } finally {
        await fsp.rm(dir, { recursive: true, force: true });
    }
}

class CallController {
    constructor(sock, id) {
        this.sock = sock;
        this.id = id;
        this.audio = null;
        this.video = null;
        this.voip = null;
        this.closed = false;
        this.revision = 0;
        this.videoRevision = 0;
        this.active = new Map();
        this.starting = null;
        this.cleanups = new Set();
    }

    async restore() {
        const audioRevision = this.revision;
        const videoRevision = this.videoRevision;
        const [audioResult, videoResult] = await Promise.allSettled([
            CallGreeting.findOne({ id: this.id }),
            CallVideoGreeting.findOne({ id: this.id })
        ]);
        if (this.closed) return;
        if (audioResult.status === "fulfilled" && audioRevision === this.revision && audioResult.value?.audio?.length) this.audio = Buffer.from(audioResult.value.audio);
        if (videoResult.status === "fulfilled" && videoRevision === this.videoRevision && videoResult.value?.video?.length) this.video = Buffer.from(videoResult.value.video);
        if (audioResult.status === "rejected") console.error("[AUTO CALL] Audio restore failed", audioResult.reason?.name || "");
        if (videoResult.status === "rejected") console.error("[AUTO CALL] Video restore failed", videoResult.reason?.name || "");
        if (this.audio || this.video) await this.start();
    }

    async start() {
        if (this.closed || (!this.audio && !this.video) || this.voip) return;
        if (this.starting) return this.starting;
        this.starting = (async () => {
            const Voip = require("@dnuzi/baileys/voip").default;
            const voip = new Voip(makeCallSocket(this.sock, kind => !!this[kind] && !this.closed), { ffprobePath: ffprobe, maxConcurrentCalls: 1, voipLogLevel: "warn" });
            await voip.listen();
            if (this.closed || (!this.audio && !this.video)) {
                voip.coordinator?.dispose();
                return;
            }
            this.voip = voip;
            voip.on("call_incoming", info => { this.answer(voip, info).catch(error => console.error("[AUTO CALL]", error.message)); });
            voip.on("call_error", error => console.error("[AUTO CALL]", error?.message || error));
        })();
        try { await this.starting; } finally { this.starting = null; }
    }

    async answer(voip, info) {
        const kind = info.mediaType;
        if (this.closed || this.voip !== voip || !["audio", "video"].includes(kind) || !this[kind] || !info.canAccept || info.groupJid || this.active.has(info.callId)) return;
        const media = this[kind];
        const dir = await fsp.mkdtemp(path.join(os.tmpdir(), "sakura-call-live-"));
        let call;
        let cleaned = false;
        let timeout;
        const coordinator = voip.coordinator;
        if (this.closed || !coordinator) {
            await fsp.rm(dir, { recursive: true, force: true });
            return;
        }
        const cleanup = () => {
            if (cleaned) return;
            cleaned = true;
            clearTimeout(timeout);
            coordinator.off("call_ended", onEnded);
            this.active.delete(info.callId);
            this.cleanups.delete(cleanup);
            fsp.rm(dir, { recursive: true, force: true }).catch(() => {});
        };
        const onEnded = ended => { if (ended?.callId === info.callId) cleanup(); };
        coordinator.on("call_ended", onEnded);
        this.cleanups.add(cleanup);
        const active = { kind, cleanup, call: null };
        this.active.set(info.callId, active);
        try {
            const file = path.join(dir, kind === "video" ? "greeting.mp4" : "greeting.mp3");
            await fsp.writeFile(file, media, { mode: 0o600 });
            if (this.closed || this.voip !== voip || this[kind] !== media) return;
            const source = kind === "video" ? { video: file, autoAdvance: true } : file;
            call = await voip.accept(info.callId, source, undefined, { autoEndCall: true, loop: false, autoDowngrade: false });
            active.call = call;
            call.on("error", error => {
                console.error("[AUTO CALL]", error.message);
                call.hangup().catch(() => {});
            });
            if (cleaned || this.closed || this.voip !== voip || this[kind] !== media) {
                await call.hangup();
                cleanup();
                return;
            }
            if (kind === "audio") call.once("audio_finished", () => call.hangup().catch(() => {}));
            timeout = setTimeout(() => call.hangup().catch(() => {}), 30000);
            timeout.unref();
            call.once("connected", () => clearTimeout(timeout));
            if (coordinator.getCall(info.callId)?.isActive) clearTimeout(timeout);
        } catch (error) {
            try { await voip.hangup(info.callId); } catch (_) {}
            throw error;
        } finally {
            if (!call) cleanup();
        }
    }

    async set(greeting) {
        try {
            await CallGreeting.findOneAndUpdate({ id: this.id }, { $set: { audio: greeting.audio, duration: greeting.duration } }, { upsert: true, new: true });
        } catch (error) {
            throw new Error("DATABASE_ERROR", { cause: error });
        }
        this.revision++;
        this.audio = greeting.audio;
        try {
            await this.start();
            if (this.closed || !this.voip) throw new Error("CALL_NOT_READY");
        } catch (error) {
            throw new Error("CALL_ENGINE_FAILED", { cause: error });
        }
    }

    async remove() {
        const result = await CallGreeting.deleteOne({ id: this.id });
        this.revision++;
        this.audio = null;
        if (this.starting) await this.starting.catch(() => {});
        await this.stopKind("audio");
        return result.deletedCount > 0;
    }

    async setVideo(greeting) {
        try {
            await CallVideoGreeting.findOneAndUpdate({ id: this.id }, { $set: { video: greeting.video, duration: greeting.duration } }, { upsert: true, new: true });
        } catch (error) {
            throw new Error("DATABASE_ERROR", { cause: error });
        }
        this.videoRevision++;
        this.video = greeting.video;
        try {
            await this.start();
            if (this.closed || !this.voip) throw new Error("CALL_NOT_READY");
        } catch (error) {
            throw new Error("CALL_ENGINE_FAILED", { cause: error });
        }
    }

    async removeVideo() {
        const result = await CallVideoGreeting.deleteOne({ id: this.id });
        this.videoRevision++;
        this.video = null;
        if (this.starting) await this.starting.catch(() => {});
        await this.stopKind("video");
        return result.deletedCount > 0;
    }

    async stopKind(kind) {
        const matches = [...this.active.entries()].filter(([, active]) => active.kind === kind);
        await Promise.all(matches.map(async ([callId, active]) => {
            try {
                if (active.call) await active.call.hangup();
                else if (this.voip) await this.voip.hangup(callId);
            } catch (error) {
                console.error("[AUTO CALL] Could not end call", error.message);
            } finally {
                active.cleanup();
            }
        }));
    }

    async stop() {
        if (this.starting) await this.starting.catch(() => {});
        const voip = this.voip;
        this.voip = null;
        if (!voip) return;
        try { await voip.end(); } finally {
            voip.coordinator?.dispose();
            for (const cleanup of this.cleanups) cleanup();
        }
    }

    close() {
        this.closed = true;
        this.audio = null;
        this.video = null;
        return this.stop();
    }
}

function create(sock, id) {
    const controller = new CallController(sock, id);
    controllers.set(sock, controller);
    return controller;
}

function get(sock) {
    const controller = controllers.get(sock);
    if (!controller || controller.closed) throw new Error("CALL_NOT_READY");
    return controller;
}

module.exports = { create, get, prepareAudio, prepareVideo, MAX_BYTES, MAX_VIDEO_BYTES, MAX_SECONDS };
