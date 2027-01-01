const { loadBaileys } = require("./lib/mongo-auth-state");
let BufferJSON;

// Restore Buffer values from MongoDB/session JSON before Baileys reads auth state.
const reviveBaileysJSON = (key, value) => {
    // MongoDB records written by the Baileys 7 auth serializer can store
    // BufferJSON.data as base64 text. Decode it explicitly before Baileys
    // receives credentials; BufferJSON.reviver alone may leave it as String.
    if (value && value.type === "Buffer") {
        if (typeof value.data === "string") return Buffer.from(value.data, "base64");
        if (Array.isArray(value.data)) return Buffer.from(value.data);
        if (value.data && typeof value.data === "object") {
            const entries = Object.keys(value.data);
            if (entries.length && entries.every((item) => /^\d+$/.test(item))) {
                entries.sort((a, b) => Number(a) - Number(b));
                const bytes = entries.map((item) => value.data[item]);
                if (bytes.every((byte) => Number.isInteger(byte) && byte >= 0 && byte <= 255)) {
                    return Buffer.from(bytes);
                }
            }
        }
    }
    if (value && value.buffer === true) {
        const raw = value.data ?? value.value;
        if (typeof raw === "string") return Buffer.from(raw, "base64");
        if (Array.isArray(raw)) return Buffer.from(raw);
    }
    return BufferJSON.reviver(key, value);
};

// Log auth data shapes only (never credential contents) to diagnose Buffer
// decoding failures without exposing WhatsApp secrets in Railway logs.
const authValueShape = (value) => {
    if (Buffer.isBuffer(value)) return `Buffer(${value.length})`;
    if (value instanceof Uint8Array) return `Uint8Array(${value.length})`;
    if (value && value.type === "Buffer") {
        return `BufferJSON(${Array.isArray(value.data) ? "array" : typeof value.data})`;
    }
    return value === null ? "null" : Array.isArray(value) ? `Array(${value.length})` : typeof value;
};

const authCredentialShape = (creds) => {
    const fields = ["noiseKey", "signedIdentityKey", "signedPreKey", "advSecretKey"];
    const result = {};
    for (const field of fields) {
        const item = creds?.[field];
        if (field === "signedPreKey") {
            result[field] = {
                public: authValueShape(item?.keyPair?.public),
                private: authValueShape(item?.keyPair?.private),
            };
        } else if (item && typeof item === "object" && !Buffer.isBuffer(item)) {
            result[field] = {
                public: authValueShape(item.public),
                private: authValueShape(item.private),
            };
        } else {
            result[field] = authValueShape(item);
        }
    }
    return result;
};

// Baileys 2.4.3 expects routingInfo to be byte data. Older Mongo/session
// records may contain its base64url string representation instead.
const normalizeRoutingInfo = (creds) => {
    const value = creds?.routingInfo;
    if (typeof value === "string" && value.length > 0) {
        creds.routingInfo = Buffer.from(value, "base64url");
    } else if (value && value.type === "Buffer" && Array.isArray(value.data)) {
        creds.routingInfo = Buffer.from(value.data);
    } else if (Array.isArray(value)) {
        creds.routingInfo = Buffer.from(value);
    }
};

// Older session records stored cryptographic Uint8Array values as plain
// base64 strings. Restore only the known binary key fields; advSecretKey
// intentionally remains a base64 string in Baileys.
const normalizeLegacyKeyBytes = (creds) => {
    const fields = [
        ["noiseKey.public", creds?.noiseKey, "public", 32],
        ["noiseKey.private", creds?.noiseKey, "private", 32],
        ["pairingEphemeralKeyPair.public", creds?.pairingEphemeralKeyPair, "public", 32],
        ["pairingEphemeralKeyPair.private", creds?.pairingEphemeralKeyPair, "private", 32],
        ["signedIdentityKey.public", creds?.signedIdentityKey, "public", 32],
        ["signedIdentityKey.private", creds?.signedIdentityKey, "private", 32],
        ["signedPreKey.keyPair.public", creds?.signedPreKey?.keyPair, "public", 32],
        ["signedPreKey.keyPair.private", creds?.signedPreKey?.keyPair, "private", 32],
        ["signedPreKey.signature", creds?.signedPreKey, "signature", 64],
    ];

    for (const [name, parent, key, expectedLength] of fields) {
        const value = parent?.[key];
        if (typeof value !== "string") continue;
        const decoded = Buffer.from(value, "base64");
        if (decoded.length !== expectedLength || decoded.toString("base64").replace(/=+$/, "") !== value.replace(/=+$/, "")) {
            throw new Error(`Invalid legacy auth byte field: ${name}`);
        }
        parent[key] = decoded;
    }
};

const fs = require("fs");
const P = require("pino");
const express = require("express");
const path = require("path");
const axios = require("axios");
const mongoose = require("mongoose");
const config = require("./config");
const channelGuard = require("./lib/channel");
channelGuard.verify();
const { sms } = require("./lib/msg");
const { getGroupAdmins } = require("./lib/functions");
const { commands, replyHandlers } = require("./command");
const autoCall = require("./lib/auto-call");

const { createMongoAuthState } = require("./lib/mongo-auth-state");
const { lastMenuMessage } = require("./plugins/menu");
const { lastSettingsMessage } = require("./plugins/settings");
const { lastHelpMessage } = require("./plugins/help");
const { connectDB, getBotSettings, updateSetting, getAutoReply } = require("./plugins/bot_db");
const extras = require("./plugins/extras_db");

const NodeCache = require("node-cache");
const msgRetryCounterCache = new NodeCache();

const logger = P({ level: "silent" });
const activeSockets = new Set();
const lastWorkTypeMessage = new Map();
const lastAntiDeleteMessage = new Map();
const lastSecurityMessage = new Map();
const retryCount = {};

global.activeSockets = new Set();
global.BOT_SESSIONS_CONFIG = {};
const MY_APP_ID = String(process.env.APP_ID || "1");
const SITE_URL = (process.env.SITE_URL || "https://zanta-mini.store").replace(/\/+$/, "");

const SessionSchema = new mongoose.Schema({
    number: { type: String, required: true, unique: true },
    creds: { type: Object, default: null },
    keys: { type: Object, default: {} },
    APP_ID: { type: String, required: true },
    sessionVersion: { type: String, default: null },
    // A MongoDB lease prevents overlapping Heroku deploys / extra app instances
    // from opening the same WhatsApp Linked Device session simultaneously.
    socketOwner: { type: String, default: null },
    socketLeaseUntil: { type: Date, default: null },
}, { collection: "sessions" });

const Session = mongoose.models.Session || mongoose.model("Session", SessionSchema);
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const decodeJid = (jid) => {
    if (!jid) return jid;
    if (/:\d+@/gi.test(jid)) {
        const decode = jid.split(":");
        return decode[0] + "@" + decode[1].split("@")[1] || jid;
    }
    return jid;
};

global.CURRENT_BOT_SETTINGS = {
    botName: config.DEFAULT_BOT_NAME,
    ownerName: config.DEFAULT_OWNER_NAME,
    prefix: config.DEFAULT_PREFIX,
};

const app = express();
const port = process.env.PORT || 5000;

require("./pair-web")(app, { Session, MY_APP_ID, botName: config.DEFAULT_BOT_NAME, extras });

require("./web-admin")(app, { Session, MY_APP_ID, botName: config.DEFAULT_BOT_NAME, extras });

require("./web-settings")(app, { Session, MY_APP_ID, extras });

app.get("/update-cache", async (req, res) => {
    const userNumber = req.query.id;
    if (!userNumber) return res.status(400).send("No ID");
    try {
        const newData = await getBotSettings(userNumber);
        if (newData) {
            global.BOT_SESSIONS_CONFIG[userNumber] = newData;
            console.log(`♻️ Memory Synced for ${userNumber}`);
        }
        res.send("OK");
    } catch (e) { res.status(500).send("Error"); }
});

const MSG_FILE = path.join(__dirname, "messages.json");

const readMsgs = () => {
    try {
        if (!fs.existsSync(MSG_FILE)) return {};
        const data = fs.readFileSync(MSG_FILE, "utf8");
        return data ? JSON.parse(data) : {};
    } catch (e) { return {}; }
};

const writeMsgs = (data) => {
    try { fs.writeFileSync(MSG_FILE, JSON.stringify(data, null, 2)); } 
    catch (e) { console.error("File Write Error:", e); }
};

process.on("uncaughtException", (err) => {
    if (err.message.includes("Connection Closed") || err.message.includes("EPIPE")) return;
    console.error("⚠️ Exception:", err);
});

process.on("unhandledRejection", (reason) => {
    if (reason?.message?.includes("Connection Closed") || reason?.message?.includes("Unexpected end")) return;
});

async function loadPlugins() {
    const pluginsPath = path.join(__dirname, "plugins");
    fs.readdirSync(pluginsPath).forEach((plugin) => {
        if (path.extname(plugin).toLowerCase() === ".js") {
            try { require(`./plugins/${plugin}`); } 
            catch (e) { console.error(`[Loader] Error ${plugin}:`, e); }
        }
    });
    console.log(`✨ Loaded: ${commands.length} Commands`);
}

const startedSessionNumbers = new Set();
// A 440 conflict means another WhatsApp socket owns this Linked Device session.
// Do not enter a rapid reconnect loop; require an operator restart after resolving it.
const conflictBlockedNumbers = new Set();
// Back off when another process owns the MongoDB socket lease. The session
// monitor polls every 15 seconds, but lease contention should not trigger
// repeated connection attempts at that frequency.
const leaseRetryAfter = new Map();
const LEASE_CONTENTION_RETRY_MS = 90000;
const socketInstanceId = require("crypto").randomUUID();
const socketLeaseTimers = new Map();
const SOCKET_LEASE_MS = 90000;
const SOCKET_LEASE_RENEW_MS = 25000;

async function startSession(sessionData) {
    if (!sessionData?.creds || sessionData.APP_ID !== MY_APP_ID) return;

    const userNumber = sessionData.number.split("@")[0];
    if (conflictBlockedNumbers.has(userNumber)) {
        return;
    }
    if (startedSessionNumbers.has(userNumber)) return;
    const retryAt = leaseRetryAfter.get(userNumber) || 0;
    if (Date.now() < retryAt) return;

    startedSessionNumbers.add(userNumber);
    try {
        const started = await connectToWA(sessionData);
        if (started === false) {
            startedSessionNumbers.delete(userNumber);
            leaseRetryAfter.set(userNumber, Date.now() + LEASE_CONTENTION_RETRY_MS);
        } else {
            leaseRetryAfter.delete(userNumber);
        }
    } catch (error) {
        startedSessionNumbers.delete(userNumber);
        console.error(`❌ Failed to start session [${userNumber}]:`, error);
    }
}

async function startSystem() {
    await connectDB();
    await extras.init();
    await loadPlugins();

    const myBatch = await Session.find({ APP_ID: MY_APP_ID });
    console.log(`🚀 Instance APP_ID: ${MY_APP_ID} | 📂 Handling ${myBatch.length} users.`);

    const BATCH_SIZE = 4;
    const DELAY_BETWEEN_BATCHES = 8000;

    for (let i = 0; i < myBatch.length; i += BATCH_SIZE) {
        const batch = myBatch.slice(i, i + BATCH_SIZE);
        setTimeout(() => {
            batch.forEach((sessionData) => {
                if (sessionData.creds) startSession(sessionData);
            });
        }, (i / BATCH_SIZE) * DELAY_BETWEEN_BATCHES);
    }

    // Poll MongoDB instead of Change Streams (works with standalone MongoDB too).
    setInterval(async () => {
        try {
            const sessions = await Session.find({
                APP_ID: MY_APP_ID,
                creds: { $ne: null }
            }).lean();

            for (const sessionData of sessions) {
                const number = sessionData.number.split("@")[0];
                if (!startedSessionNumbers.has(number) && Date.now() >= (leaseRetryAfter.get(number) || 0)) {
                    console.log(`♻️ Session available for [${number}]. Checking socket ownership...`);
                    startSession(sessionData);
                }
            }
        } catch (error) {
            console.error("⚠️ Session monitor error:", error.message);
        }
    }, 15000);
}

async function connectToWA(sessionData) {
    const baileys = await loadBaileys();
    const {
        default: makeWASocket, DisconnectReason, jidNormalizedUser, getContentType,
        fetchLatestBaileysVersion, Browsers, generateForwardMessageContent,
        prepareWAMessageMedia, downloadContentFromMessage, proto,
    } = baileys;
    global.BAILEYS = baileys;
    BufferJSON = baileys.BufferJSON;
    const userNumber = sessionData.number.split("@")[0];
    global.BOT_SESSIONS_CONFIG[userNumber] = await getBotSettings(userNumber);
    let userSettings = global.BOT_SESSIONS_CONFIG[userNumber];

    const restoredCreds = JSON.parse(JSON.stringify(sessionData.creds || {}), reviveBaileysJSON);
    normalizeLegacyKeyBytes(restoredCreds);
    normalizeRoutingInfo(restoredCreds);

    const mongoAuth = createMongoAuthState({
        Session,
        number: sessionData.number,
        appId: MY_APP_ID,
        creds: restoredCreds,
        keys: sessionData.keys || {},
        sessionVersion: sessionData.sessionVersion || null,
        BufferJSON,
        proto,
    });
    const { state, saveCreds } = mongoAuth;
    const { version } = await fetchLatestBaileysVersion();

    // Acquire a per-WhatsApp-account distributed lease before creating a socket.
    // A second Heroku dyno / old deployment sharing this MongoDB is denied.
    const leaseNow = new Date();
    const lease = await Session.findOneAndUpdate({
        number: sessionData.number,
        APP_ID: MY_APP_ID,
        $or: [
            { socketOwner: socketInstanceId },
            { socketLeaseUntil: null },
            { socketLeaseUntil: { $exists: false } },
            { socketLeaseUntil: { $lte: leaseNow } },
        ],
    }, {
        $set: {
            socketOwner: socketInstanceId,
            socketLeaseUntil: new Date(leaseNow.getTime() + SOCKET_LEASE_MS),
        },
    }, { new: true }).select("_id").lean();

    if (!lease) {
        console.log(`⏭️ [${userNumber}] Socket start skipped: another app instance owns this WhatsApp session.`);
        return false;
    }

    try {
        console.log(`🔎 [${userNumber}] Auth data shape: ${JSON.stringify(authCredentialShape(state.creds))}`);
        console.log(`🔎 [${userNumber}] routingInfo shape: ${authValueShape(state.creds?.routingInfo)}`);
        console.log(`🔎 [${userNumber}] MongoDB auth key types: ${Object.keys(sessionData.keys || {}).join(", ") || "(empty)"}`);
    } catch (diagnosticError) {
        console.error(`⚠️ [${userNumber}] Auth diagnostics unavailable:`, diagnosticError.message);
    }

    const zanta = makeWASocket({
        logger: logger,
        printQRInTerminal: false,
        browser: Browsers.macOS("Firefox"),
        auth: state,
        version,
        syncFullHistory: false,
        shouldSyncHistoryMessage: () => false,
        ignoreNewsletterMessages: false,
        emitOwnEvents: true,
        markOnlineOnConnect: userSettings.alwaysOnline === "true",
        msgRetryCounterCache,

       getMessage: async (key) => {
            const msgs = readMsgs();
            if (msgs[key.id]) return msgs[key.id].message;
            return { conversation: "" };
        },
        patchMessageBeforeSending: (message) => {
            const requiresPatch = !!(
                message.buttonsMessage ||
                message.templateMessage ||
                message.listMessage
            );
            if (requiresPatch) {
                message = {
                    viewOnceMessage: {
                        message: {
                            messageContextInfo: {
                                deviceListMetadata: {},
                                deviceListMetadataVersion: 2,
                            },
                            ...message,
                        },
                    },
                };
            }
            return message;
        },
    });

    const callController = autoCall.create(zanta, userNumber);

    activeSockets.add(zanta);
    global.activeSockets.add(zanta);

    // Renew ownership while this process owns the live socket. If ownership is
    // lost, close locally rather than allowing two processes to keep the session.
    if (socketLeaseTimers.has(userNumber)) clearInterval(socketLeaseTimers.get(userNumber));
    const leaseTimer = setInterval(async () => {
        try {
            const renewed = await Session.updateOne({
                number: sessionData.number,
                APP_ID: MY_APP_ID,
                socketOwner: socketInstanceId,
            }, {
                $set: { socketLeaseUntil: new Date(Date.now() + SOCKET_LEASE_MS) },
            });
            if (!renewed.matchedCount) {
                clearInterval(leaseTimer);
                socketLeaseTimers.delete(userNumber);
                console.error(`🛑 [${userNumber}] Socket lease lost; closing this connection to prevent a duplicate session.`);
                zanta.end(new Error("WhatsApp socket lease lost"));
            }
        } catch (error) {
            console.error(`⚠️ [${userNumber}] Socket lease renewal failed:`, error.message);
        }
    }, SOCKET_LEASE_RENEW_MS);
    socketLeaseTimers.set(userNumber, leaseTimer);

    zanta.ev.on("connection.update", async (update) => {
        const { connection, lastDisconnect } = update;
        if (connection === "close") {
    callController.close().catch(error => console.error("[AUTO CALL]", error.message));
    activeSockets.delete(zanta);
    global.activeSockets.delete(zanta);
    if (zanta.onlineInterval) clearInterval(zanta.onlineInterval);

    // Flush credentials and all Signal keys to MongoDB before reconnecting.
    try {
        await mongoAuth.saveAll();
    } catch (e) {
        console.error(`⚠️ [${userNumber}] Auth sync before reconnect failed:`, e.message);
    }

    zanta.ev.removeAllListeners();
    const reason = lastDisconnect?.error?.output?.statusCode;
    const disconnectMessage = lastDisconnect?.error?.message || "Unknown disconnect";
    console.log(`⚠️ [${userNumber}] WhatsApp socket closed. status=${reason ?? "unknown"} message=${disconnectMessage}`);
    retryCount[userNumber] = (retryCount[userNumber] || 0) + 1;

    if (reason === DisconnectReason.loggedOut) {
        console.log(`👤 [${userNumber}] Logged out. Deleting from DB.`);
        await Session.deleteOne({ number: sessionData.number, socketOwner: socketInstanceId });
        if (socketLeaseTimers.has(userNumber)) clearInterval(socketLeaseTimers.get(userNumber));
        socketLeaseTimers.delete(userNumber);
        startedSessionNumbers.delete(userNumber);

    } else if (reason === 440) {
        // A 440 conflict is not a transient network failure. Retrying every few
        // seconds can keep fighting the other linked-device socket indefinitely.
        if (socketLeaseTimers.has(userNumber)) clearInterval(socketLeaseTimers.get(userNumber));
        socketLeaseTimers.delete(userNumber);
        await Session.updateOne({
            number: sessionData.number,
            APP_ID: MY_APP_ID,
            socketOwner: socketInstanceId,
        }, {
            $set: { socketOwner: null, socketLeaseUntil: null },
        });
        conflictBlockedNumbers.add(userNumber);
        startedSessionNumbers.delete(userNumber);
        console.error(`🛑 [${userNumber}] WhatsApp 440 conflict detected. Auto-reconnect paused to prevent repeated connections. Disconnect the other active bot instance/device, then restart this Heroku dyno.`);
        return;
    }
    else {
        const attempt = retryCount[userNumber];
        const delay = Math.min(5000 * Math.pow(2, Math.min(attempt - 1, 4)), 60000);
        console.log(`🔄 [${userNumber}] Disconnected (Attempt ${attempt}). Reconnecting in ${Math.round(delay / 1000)}s...`);
        // Keep the saved session: temporary network failures must not erase valid credentials.
        setTimeout(async () => {
            try {
                // Always reload the newest credentials and Signal keys. The
                // original sessionData is only the startup snapshot and may be stale.
                const latestSession = await Session.findOne({
                    number: sessionData.number,
                    APP_ID: MY_APP_ID,
                }).lean();
                if (!latestSession?.creds) {
                    console.error(`⚠️ [${userNumber}] Reconnect skipped: latest MongoDB session not found.`);
                    startedSessionNumbers.delete(userNumber);
                    return;
                }
                const reconnected = await connectToWA(latestSession);
                if (reconnected === false) startedSessionNumbers.delete(userNumber);
            } catch (error) {
                startedSessionNumbers.delete(userNumber);
                console.error(`⚠️ [${userNumber}] Reconnect failed:`, error.message);
            }
        }, delay);
    }
} else if (connection === "open") {
            retryCount[userNumber] = 0;
            callController.restore().catch(error => console.error("[AUTO CALL]", error.message));
            console.log(`✅ [${userNumber}] Connected on APP_ID: ${MY_APP_ID}`);
            channelGuard.verify();
            channelGuard.init(zanta).catch(() => {});

            if (userSettings.connectionMsg === "true") {
                const currentMode = (userSettings.workType || "public").toLowerCase();
                const displayMode = currentMode.charAt(0).toUpperCase() + currentMode.slice(1);
                const currentPrefix = userSettings.prefix || config.DEFAULT_PREFIX || ".";
                const connectionMessage = `╭━━━〔 🌸 *SAKURA MD* 🌸 〕━━━╮
┃
┃  こんにちは ! Konnichiwa ✨
┃
┃  ✅ *BOT CONNECTED SUCCESSFULLY*
┃
┃  🌸 Sakura මල් පිපෙනවා වගේ
┃  ඔයාගේ WhatsApp එකත් දැන්
┃  ලස්සන වෙන්න පටන් ගත්තා... 🇯🇵
┃
┃  ━━━━━━━━━━━━━━━
┃  🤖 *Bot Name :* ${userSettings.botName || "SAKURA MD"}
┃  🟢 *Status :* Online / Alive
┃  ⚡ *Mode :* ${displayMode}
┃  ━━━━━━━━━━━━━━━
┃
┃  📜 Menu එක බලන්න
┃  *${currentPrefix}menu* කියලා type කරන්න
┃
┃  📢 *SAKURA MD Newsletter*
┃  👇 *View Channel*
┃  https://whatsapp.com/channel/0029VbEWJ2MHgZWedWpuHd1y
┃
┃  ありがとうございます
┃  Arigatou Gozaimasu 🙏
┃
╰━━━〔 🌸 *SAKURA MD* 🌸 〕━━━╯

╭─「 👑 *CREATED BY* 」
│  *ESHAN PERERA*
│  *KAVINDA DHANANJAYA*
╰─────────────────
> © SAKURA MD | 2027`;
                await zanta.sendMessage(decodeJid(zanta.user.id), {
                    image: { url: "https://up6.cc/2027/01/179881169896291.jpeg" },
                    caption: connectionMessage,
                    contextInfo: {
                        forwardingScore: 999,
                        isForwarded: true,
                        forwardedNewsletterMessageInfo: {
                            newsletterJid: "120363433200245421@newsletter",
                            newsletterName: "𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 🌸💗",
                            serverMessageId: 100
                        }
                    }
                });
            }

            if (zanta.onlineInterval) clearInterval(zanta.onlineInterval);

            const runPresenceLogic = async () => {
                try {
                    if (!zanta.ws.isOpen) return;
                    const currentSet = global.BOT_SESSIONS_CONFIG[userNumber] || await getBotSettings(userNumber);
                    if (currentSet && currentSet.alwaysOnline === "true") {
                        await zanta.sendPresenceUpdate("available");
                    } else {
                        await zanta.sendPresenceUpdate("unavailable");
                    }
                } catch (e) {
                    console.error(`[Presence Error - ${userNumber}]:`, e.message);
                }
            };

            await runPresenceLogic();
            zanta.onlineInterval = setInterval(runPresenceLogic, 30000);
        }
    });

    zanta.ev.on("creds.update", async () => {
        try {
            await saveCreds();
        } catch (e) {
            console.error(`⚠️ [${userNumber}] Could not save WhatsApp credentials: ${e.message}`);
        }
    });

    zanta.ev.on("group-participants.update", async (ev) => {
        try {
            if (!["add", "remove"].includes(ev.action)) return;
            const feat = await extras.getGroupFeature(userNumber, ev.id);
            if (ev.action === "add" && !feat.welcome) return;
            if (ev.action === "remove" && !feat.goodbye) return;

            const meta = await zanta.groupMetadata(ev.id).catch(() => ({}));
            const gname = meta.subject || "Group";
            const count = (meta.participants || []).length;

            for (const p of ev.participants || []) {
                const jid = typeof p === "string" ? p : p?.id || p?.phoneNumber;
                if (!jid) continue;
                if (decodeJid(jid) === decodeJid(zanta.user.id)) continue;
                const num = jid.split("@")[0].split(":")[0];

                const tpl = ev.action === "add" ? (feat.welcomeMsg || extras.DEFAULT_WELCOME) : (feat.goodbyeMsg || extras.DEFAULT_GOODBYE);
                const text = tpl
                    .replace(/{user}/gi, `@${num}`)
                    .replace(/{group}/gi, gname)
                    .replace(/{count}/gi, String(count))
                    .replace(/{desc}/gi, meta.desc || "");

                let pp = null;
                try { pp = await zanta.profilePictureUrl(jid, "image"); } catch (e) {}
                await zanta.sendMessage(ev.id, pp ? { image: { url: pp }, caption: text, mentions: [jid] } : { text, mentions: [jid] });
                await sleep(1000);
            }
        } catch (e) {}
    });

    zanta.ev.on("messages.upsert", async ({ messages }) => {
        const mek = messages[0];
        if (!mek || !mek.message) return;
        extras.stats.messages++;

        userSettings = global.BOT_SESSIONS_CONFIG[userNumber];
        const from = mek.key.remoteJid;
        const sender = mek.key.participant || mek.key.remoteJid;
        const senderNumber = decodeJid(sender).split("@")[0].replace(/[^\d]/g, "");
        const isGroup = from.endsWith("@g.us");
        const type = getContentType(mek.message);

        if (userSettings.antidelete !== "false" && !mek.key.fromMe && !isGroup) {
            const messageId = mek.key.id;
            const currentMsgs = readMsgs();
            currentMsgs[messageId] = mek;
            writeMsgs(currentMsgs);
            setTimeout(() => {
                const msgsToClean = readMsgs();
                if (msgsToClean[messageId]) { delete msgsToClean[messageId]; writeMsgs(msgsToClean); }
            }, 60000);
        }

        if (mek.message?.protocolMessage?.type === 0) {
            const deletedId = mek.message.protocolMessage.key.id;
            const allSavedMsgs = readMsgs();
            const oldMsg = allSavedMsgs[deletedId];

            if (oldMsg && userSettings.antidelete !== "false") {
                const mType = getContentType(oldMsg.message);
                const isImage = mType === "imageMessage";
                const deletedText = isImage ? oldMsg.message.imageMessage?.caption || "Image without caption" : oldMsg.message.conversation || oldMsg.message[mType]?.text || "Media Message";
                const senderNum = decodeJid(oldMsg.key.participant || oldMsg.key.remoteJid).split("@")[0];

                const header = `🛡️ *ＳＡＫＵＲＡ-ＭＤ* 🛡️`;
                const footerContext = {
                    forwardingScore: 999, isForwarded: true,
                    forwardedNewsletterMessageInfo: { newsletterJid: "120363433200245421@newsletter", newsletterName: "𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 🧚‍♂️💗", serverMessageId: 100 }
                };

                const targetChat = userSettings.antidelete === "2" ? jidNormalizedUser(zanta.user.id) : from;
                const infoPrefix = userSettings.antidelete === "2" ? `👤 *Sender:* ${senderNum}\n\n` : "";

                if (isImage) {
                    try {
                        const buffer = await downloadContentFromMessage(oldMsg.message.imageMessage, "image");
                        let chunks = Buffer.alloc(0);
                        for await (const chunk of buffer) { chunks = Buffer.concat([chunks, chunk]); }
                        await zanta.sendMessage(targetChat, { image: chunks, caption: `${header}\n\n${infoPrefix}*Caption:* ${deletedText}`, contextInfo: footerContext });
                    } catch (error) {
                        await zanta.sendMessage(targetChat, { text: `${header}\n\n⚠️ Image deleted from ${senderNum}, recovery failed.` });
                    }
                } else {
                    await zanta.sendMessage(targetChat, { text: `${header}\n\n${infoPrefix}*Message:* ${deletedText}`, contextInfo: footerContext });
                }
                delete allSavedMsgs[deletedId];
                writeMsgs(allSavedMsgs);
            }
            return;
        }

        if (type === "reactionMessage" || type === "protocolMessage") return;

        if (from === "status@broadcast") {
            if (userSettings.autoStatusSeen === "true") {
                await zanta.readMessages([mek.key]);
            }
            if (userSettings.autoStatusReact === "true" && !mek.key.fromMe) {
                const statusEmojis = ["💚", "❤️", "✨", "🔥"];
                const randomEmoji = statusEmojis[Math.floor(Math.random() * statusEmojis.length)];
                await zanta.sendMessage(from, {
                    react: { text: randomEmoji, key: mek.key }
                }, {
                    statusJidList: [sender]
                });
            }
            return;
        }

        // WhatsApp may wrap button replies in ephemeral/view-once containers.
        // Normalize those wrappers before reading legacy or native-flow responses.
        const unwrapIncomingMessage = (message) => {
            let current = message;
            for (let i = 0; i < 5 && current; i++) {
                const nested = current.ephemeralMessage?.message
                    || current.viewOnceMessage?.message
                    || current.viewOnceMessageV2?.message
                    || current.viewOnceMessageV2Extension?.message
                    || current.documentWithCaptionMessage?.message
                    || current.editedMessage?.message;
                if (!nested) break;
                current = nested;
            }
            return current || {};
        };

        const incomingContent = unwrapIncomingMessage(mek.message);
        let body = incomingContent.conversation
            || incomingContent.extendedTextMessage?.text
            || incomingContent.imageMessage?.caption
            || incomingContent.videoMessage?.caption
            || incomingContent[type]?.text
            || incomingContent[type]?.caption
            || "";
        let isButton = false;

        const buttonId = incomingContent.buttonsResponseMessage?.selectedButtonId
            || incomingContent.templateButtonReplyMessage?.selectedId
            || incomingContent.listResponseMessage?.singleSelectReply?.selectedRowId;
        if (buttonId) {
            body = buttonId;
            isButton = true;
        } else {
            // Newer WhatsApp clients return interactive buttons as a native-flow
            // response whose selected command is encoded in paramsJson.
            const nativeFlow = incomingContent.interactiveResponseMessage?.nativeFlowResponseMessage;
            if (nativeFlow?.paramsJson) {
                try {
                    const params = JSON.parse(nativeFlow.paramsJson);
                    const selectedId = params.id || params.selectedId || params.row_id || params.rowId;
                    if (typeof selectedId === "string" && selectedId.trim()) {
                        body = selectedId.trim();
                        isButton = true;
                    }
                } catch (error) {
                    console.error("[BUTTON RESPONSE] Invalid native-flow params:", error.message);
                }
            }
        }

        const prefix = userSettings.prefix;
        let isCmd = body.startsWith(prefix) || isButton;
        const isOwner = mek.key.fromMe || config.ALLOWED_NUMBERS.includes(senderNumber) || senderNumber === config.OWNER_NUMBER.replace(/[^\d]/g, "");

        if (from.endsWith("@newsletter")) return;

        if (!isOwner && extras.isBanned(senderNumber)) return;

        if (!isOwner) {
            try {
                if (isCmd) {
                    const flood = extras.checkCommandFlood(senderNumber);
                    if (flood === "warn") {
                        await zanta.sendMessage(from, { text: "⚠️ *Slow down!* Too many commands. Try again in 1 minute." }, { quoted: mek });
                        return;
                    }
                    if (flood === "muted") return;
                }

                if (isGroup) {
                    const feat = await extras.getGroupFeature(userNumber, from);
                    if (feat.antispam || feat.antibot) {
                        const msgId = mek.key.id || "";
                        const looksLikeBot = msgId.startsWith("BAE5") && msgId.length === 16;
                        const isOurSession = Array.from(activeSockets).some((s) => s.user && decodeJid(s.user.id).split("@")[0] === senderNumber);
                        const spamCount = feat.antispam ? extras.groupMsgCount(userNumber, senderNumber) : 0;
                        const botDetected = feat.antibot && looksLikeBot && !isOurSession;

                        if (spamCount > 8 || botDetected) {
                            const { admins } = await extras.getGroupAdminsCached(zanta, from);
                            const adminIds = admins.map((a) => decodeJid(a));
                            const senderIsAdmin = adminIds.includes(decodeJid(sender));
                            const botIsAdmin = adminIds.includes(decodeJid(zanta.user.id));

                            if (!senderIsAdmin && botIsAdmin) {
                                await zanta.sendMessage(from, { delete: mek.key }).catch(() => {});
                                if (botDetected) {
                                    await zanta.sendMessage(from, { text: `🤖 *Bot detected!* @${senderNumber} was removed.`, mentions: [sender] });
                                    await zanta.groupParticipantsUpdate(from, [sender], "remove").catch(() => {});
                                } else if (spamCount === 9) {
                                    const strikes = extras.addStrike(`${userNumber}:${from}:${senderNumber}`);
                                    if (strikes >= 3) {
                                        await zanta.sendMessage(from, { text: `🚫 @${senderNumber} removed for spamming.`, mentions: [sender] });
                                        await zanta.groupParticipantsUpdate(from, [sender], "remove").catch(() => {});
                                    } else {
                                        await zanta.sendMessage(from, { text: `⚠️ @${senderNumber} stop spamming! Warning ${strikes}/3`, mentions: [sender] });
                                    }
                                }
                                return;
                            }
                        }
                    }
                }
            } catch (e) {}
        }

        if (userSettings.autoReact === "true" && !isGroup && !mek.key.fromMe && !isCmd) {
            if (Math.random() > 0.3) {
                const reactions = ["❤️", "👍", "🔥", "✨", "⚡"];
                const randomEmoji = reactions[Math.floor(Math.random() * reactions.length)];
                setTimeout(async () => { try { await zanta.sendMessage(from, { react: { text: randomEmoji, key: mek.key } }); } catch (e) {} }, Math.floor(Math.random() * 3000) + 2000);
            }
        }

        if (userSettings.workType === "private" && !isOwner) {
            if (isCmd) {
                await zanta.sendMessage(from, { text: `⚠️ *PRIVATE MODE ACTIVATED*`, contextInfo: { forwardingScore: 999, isForwarded: true, forwardedNewsletterMessageInfo: { newsletterJid: "120363433200245421@newsletter", newsletterName: "𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 🧚‍♂️💗", serverMessageId: 100 } } }, { quoted: mek });
            }
            return;
        }

        const m = sms(zanta, mek);

        if (userSettings.autoReply === "true" && !isCmd && !mek.key.fromMe && body) {
            const autoText = await getAutoReply(userNumber, body);
            if (autoText) await zanta.sendMessage(from, { text: autoText }, { quoted: mek });
        }

        if (isGroup && !mek.key.fromMe) {
            const text = body.toLowerCase();
            const isSecurityOn = (userSettings.badWords === "true" || userSettings.antiLink === "true" || userSettings.antiCmd === "true");

            if (isSecurityOn) {
                const groupMetadata = await zanta.groupMetadata(from).catch(() => ({}));
                const participants = groupMetadata.participants || [];
                const groupAdmins = participants.filter(v => v.admin !== null).map(v => v.id);
                const isSenderAdmin = groupAdmins.includes(sender) || isOwner;

                if (!isSenderAdmin) {
                    const botId = zanta.user.id.split(':')[0] + '@s.whatsapp.net';
                    const isBotAdmin = participants.find(p => p.id === botId)?.admin !== null;

                    if (isBotAdmin) {
                        const footerContext = {
                            forwardingScore: 999, isForwarded: true,
                            forwardedNewsletterMessageInfo: { newsletterJid: "120363433200245421@newsletter", newsletterName: "𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 🧚‍♂️💗", serverMessageId: 100 }
                        };

                        if (userSettings.badWords === "true" && ["ponnaya", "hukana", "pakaya", "kari", "hutto", "ponna", "huththa", "huththo", "ponnayo", "kariyo", "pky", "vesi", "huka", "paka"].some(word => text.includes(word))) {
                            await zanta.sendMessage(from, { delete: mek.key }).catch(() => {});
                            await zanta.sendMessage(from, { text: `🚫 *BAD WORDS DISABLED!*`, contextInfo: footerContext });
                        }
                        else if (userSettings.antiLink === "true" && ["http://", "https://", "www.", "wa.me", "t.me", "chat.whatsapp.com"].some(link => text.includes(link))) {
                            await zanta.sendMessage(from, { delete: mek.key }).catch(() => {});
                            await zanta.sendMessage(from, { text: `🚫 *LINKS ARE DISABLED!*`, contextInfo: footerContext });
                        }
                        else if (userSettings.antiCmd === "true" && [".", "/", "!", "#", userSettings.prefix].some(p => text.startsWith(p))) {
                            if (!global.cmdWarning) global.cmdWarning = {};
                            global.cmdWarning[sender] = (global.cmdWarning[sender] || 0) + 1;
                            let count = global.cmdWarning[sender];

                            await zanta.sendMessage(from, { delete: mek.key }).catch(() => {});
                            if (count >= 5) {
                                await zanta.sendMessage(from, { text: `🚫 *LIMIT EXCEEDED!* @${sender.split('@')[0]} removed for using commands.`, mentions: [sender], contextInfo: footerContext });
                                await zanta.groupParticipantsUpdate(from, [sender], "remove").catch(() => {});
                                global.cmdWarning[sender] = 0;
                            } else {
                                await zanta.sendMessage(from, { text: `⚠️ *COMMANDS DISABLED!* \n\n👤 *User:* @${sender.split('@')[0]}\n🚫 *Warning:* ${count}/5`, mentions: [sender], contextInfo: footerContext });
                            }
                        }
                    }
                }
            }
        }

        if (userSettings.autoVoiceReply === "true" && !mek.key.fromMe && !isCmd) {
            const chatMsg = body.toLowerCase().trim();
            let audioUrl = '';

            const gmKeywords = ['gm', 'good morning', 'සුබ උදෑසනක්', 'morning', 'monin'];
            const mokoKeywords = ['mk', 'moko karanne', 'moko venne'];
            const gnKeywords = ['gn', 'good night'];
            const checkMatch = (keywords) => {
                return keywords.some(word => {
                    const regex = new RegExp(`\\b${word}\\b`, 'i');
                    return regex.test(chatMsg);
                });
            };
            if (checkMatch(gmKeywords)) {
                audioUrl = 'https://raw.githubusercontent.com/Akashkavindu/MINI-BOT-SOURCE/main/gm-new.mp3';
            }
            else if (checkMatch(mokoKeywords)) {
                audioUrl = 'https://raw.githubusercontent.com/Akashkavindu/MINI-BOT-SOURCE/main/mn.mp3';
            }
            else if (checkMatch(gnKeywords)) {
                audioUrl = 'https://raw.githubusercontent.com/Akashkavindu/MINI-BOT-SOURCE/main/gn.mp3';
            }

            if (audioUrl) {
                try {
                    const response = await axios.get(audioUrl, { responseType: 'arraybuffer' });
                    const buffer = Buffer.from(response.data, 'utf-8');
                    await zanta.sendMessage(from, {
                        audio: buffer,
                        mimetype: 'audio/mpeg',
                        ptt: false,
                        fileName: 'Zanta-Audio.mp3'
                    }, { quoted: mek });
                } catch (e) {
                    console.error("MP3 Sending Error:", e.message);
                }
            }
        }

        let commandName = "";
        if (isButton) {
            let cleanId = body.startsWith(prefix) ? body.slice(prefix.length).trim() : body.trim();
            let foundCmd = commands.find( (c) => c.pattern === cleanId.split(" ")[0].toLowerCase() || (c.alias && c.alias.includes(cleanId.split(" ")[0].toLowerCase())));
            commandName = foundCmd ? cleanId.split(" ")[0].toLowerCase() : "menu";
        } else if (isCmd) {
            commandName = body.slice(prefix.length).trim().split(" ")[0].toLowerCase();
        }

        const args = isButton ? [body] : body.trim().split(/ +/).slice(1);

        if (userSettings.autoRead === "true") await zanta.readMessages([mek.key]);
        if (userSettings.autoTyping === "true") await zanta.sendPresenceUpdate("composing", from);
        if (userSettings.autoVoice === "true" && !mek.key.fromMe) await zanta.sendPresenceUpdate("recording", from);

        const reply = async (text) => {
            await sleep(2000);
            return await zanta.sendMessage(from, { text }, { quoted: mek });
        };

        const isSettingsReply = m.quoted && lastSettingsMessage?.get(from) === m.quoted.id;
        const isWorkTypeChoice = m.quoted && lastWorkTypeMessage?.get(from) === m.quoted.id;
        const isMenuReply = m.quoted && lastMenuMessage?.get(from) === m.quoted.id;
        const isHelpReply = m.quoted && lastHelpMessage?.get(from) === m.quoted.id;
        const isAntiDeleteChoice = m.quoted && lastAntiDeleteMessage?.get(from) === m.quoted.id;

        const allowedNumbers = config.ALLOWED_NUMBERS;
        const isAllowedUser = allowedNumbers.includes(senderNumber) || isOwner;

        if (isAntiDeleteChoice && body && !isCmd && isAllowedUser) {
            let choice = body.trim().split(" ")[0];
            let finalVal = choice === "1" ? "false" : choice === "2" ? "1" : choice === "3" ? "2" : null;
            if (!finalVal) return reply("⚠️ කරුණාකර 1, 2 හෝ 3 පමණක් reply කරන්න.");
            await updateSetting(userNumber, "antidelete", finalVal);
            userSettings.antidelete = finalVal;
            global.BOT_SESSIONS_CONFIG[userNumber] = userSettings;
            lastAntiDeleteMessage.delete(from);
            return reply(`✅ *ANTI-DELETE MODE UPDATED*\n\n` + (finalVal === "false" ? "🚫 Off" : finalVal === "1" ? "📩 Send to User Chat" : "👤 Send to Your Chat"));
        }

        if (isWorkTypeChoice && body && !isCmd && isAllowedUser) {
            let choice = body.trim().split(" ")[0];
            let finalValue = choice === "1" ? "public" : choice === "2" ? "private" : null;
            if (finalValue) {
                await updateSetting(userNumber, "workType", finalValue);
                userSettings.workType = finalValue;
                global.BOT_SESSIONS_CONFIG[userNumber] = userSettings;
                lastWorkTypeMessage.delete(from);
                return reply(`✅ *WORK_TYPE* updated to: *${finalValue.toUpperCase()}*`);
            } else return reply("⚠️ වැරදි අංකයක්. 1 හෝ 2 ලෙස රිප්ලයි කරන්න.");
        }

        const isSecurityReply = m.quoted && lastSecurityMessage?.get(from) === m.quoted.id;
        if (isSecurityReply && body && !isCmd && isAllowedUser) {
            const input = body.trim().split(" ");
            let choice = input[0];
            let status = input[1] ? input[1].toLowerCase() : null;
            const secKeys = { "1": "badWords", "2": "antiLink", "3": "antiCmd" };
            let dbKey = secKeys[choice];
            if (dbKey) {
                if (status !== "on" && status !== "off") return reply(`⚠️ කරුණාකර 'on' හෝ 'off' ලබා දෙන්න.\nEx: *${choice} on*`);
                let finalValue = status === "on" ? "true" : "false";
                await updateSetting(userNumber, dbKey, finalValue);
                userSettings[dbKey] = finalValue;
                global.BOT_SESSIONS_CONFIG[userNumber] = userSettings;
                return reply(`✅ *${dbKey.toUpperCase()}* updated to: *${finalValue === "true" ? "ON" : "OFF"}*`);
            }
        }

        if (isSettingsReply && body && !isCmd && isAllowedUser) {
            const input = body.trim().split(" ");
            const menuIndex = parseInt(input[0], 10);
            if (!Number.isInteger(menuIndex) || menuIndex < 1 || menuIndex > 14) {
                return reply("⚠️ කරුණාකර Settings Menu එකේ 01 සිට 14 දක්වා අංකයක් භාවිතා කරන්න.");
            }
            // Visible menu 01-14 maps to the existing feature settings 07-20.
            let index = menuIndex + 6;
            let dbKeys = ["", "botName", "ownerName", "prefix", "workType", "password", "botImage", "alwaysOnline", "autoRead", "autoTyping", "autoStatusSeen", "autoStatusReact", "readCmd", "autoVoice", "autoReply", "connectionMsg", "buttons", "autoVoiceReply", "antidelete", "autoReact", "badWords", "antiLink", "antiCmd"];
            let dbKey = dbKeys[index];

            if (index === 20) {
                const secMsg = `🛡️ *ＳＡＫＵＲＡ-ＭＤ GROUP SECURITY* 🛡️\n\n1️⃣ Anti-BadWords: ${userSettings.badWords === "true" ? "✅ ON" : "❌ OFF"}\n2️⃣ Anti-Link: ${userSettings.antiLink === "true" ? "✅ ON" : "❌ OFF"}\n3️⃣ Anti-Command: ${userSettings.antiCmd === "true" ? "✅ ON" : "❌ OFF"}\n\n*💡 How to change:*\nReply with *Number + on/off*\nEx: *1 on*\n\n> *☘ＳＡＫＵＲＡ-ＭＤ☘*`;
                const sentSec = await reply(secMsg);
                lastSecurityMessage.set(from, sentSec.key.id);
                return;
            }

            if (dbKey) {
                if (index === 6) {
                    const isPaidUser = userSettings && userSettings.paymentStatus === "paid";
                    if (!isAllowedUser && !isPaidUser) return reply(`🚫 *PREMIUM FEATURE*\n\nPremium users only\n\n> Contact owner: +${config.OWNER_NUMBER}`);
                    if (!input[1] || !input[1].includes("files.catbox.moe")) return reply(`⚠️ *CATBOX LINK ONLY*\n\nකරුණාකර https://catbox.moe/ වෙත upload කර ලැබෙන 'files.catbox.moe' ලින්ක් එක ලබා දෙන්න.`);
                }
                if (index === 18) {
                    const antiMsg = await reply(`🛡️ *SELECT ANTI-DELETE MODE*\n\n1️⃣ Off\n2️⃣ Send to User Chat\n3️⃣ Send to Your Chat\n\n*Reply only the number*`);
                    lastAntiDeleteMessage.set(from, antiMsg.key.id);
                    return;
                }
                if (index === 4) {
                    const workMsg = await reply("🛠️ *SELECT WORK MODE*\n\n1️⃣ *Public*\n2️⃣ *Private*");
                    lastWorkTypeMessage.set(from, workMsg.key.id);
                    return;
                }
                if (index === 14 && input.length === 1) {
                    return reply(`📝 *ZANTA-MD AUTO REPLY SETTINGS*\n\n🔗 *Link:* ${SITE_URL}/login\n\n*Status:* ${userSettings.autoReply === "true" ? "✅ ON" : "❌ OFF"}`);
                }

                if (index >= 7 && !input[1]) return reply(`⚠️ කරුණාකර අගය ලෙස 'on' හෝ 'off' ලබා දෙන්න.`);
                if (index < 7 && input.length < 2 && index !== 4 && index !== 17) return reply(`⚠️ කරුණාකර අගයක් ලබා දෙන්න.`);

                let finalValue = index >= 7 ? (input[1].toLowerCase() === "on" ? "true" : "false") : input.slice(1).join(" ");
                await updateSetting(userNumber, dbKey, finalValue);
                userSettings[dbKey] = finalValue;
                global.BOT_SESSIONS_CONFIG[userNumber] = userSettings;

                if (dbKey === "alwaysOnline") {
                    await zanta.sendPresenceUpdate(finalValue === "true" ? "available" : "unavailable");
                }

                const successMsg = dbKey === "password"
                    ? `🔐 *WEB SITE PASSWORD UPDATED*\n\n🔑 *New Password:* ${finalValue}\n👤 *User ID:* ${userNumber}\n🔗 *Link:* ${SITE_URL}/login`
                    : `✅ *${dbKey}* updated to: *${finalValue.toUpperCase()}*`;

                return reply(successMsg);
            }
        }

        if (isCmd || isMenuReply || isHelpReply || isButton) {
            const execName = isHelpReply ? "help" : isMenuReply || (isButton && commandName === "menu") ? "menu" : commandName;
            const execArgs = isHelpReply || isMenuReply || (isButton && commandName === "menu") ? [body.trim().toLowerCase()] : args;
            const cmd = commands.find( (c) => c.pattern === execName || (c.alias && c.alias.includes(execName)));

            if (cmd) {
                let groupMetadata = {}, participants = [], groupAdmins = [], isAdmins = false, isBotAdmins = false;
                if (isGroup) {
                    try {
                        groupMetadata = await zanta.groupMetadata(from).catch(() => ({}));
                        participants = groupMetadata.participants || [];
                        groupAdmins = getGroupAdmins(participants);
                        isAdmins = groupAdmins.map(v => decodeJid(v)).includes(decodeJid(sender));
                        isBotAdmins = groupAdmins.map(v => decodeJid(v)).includes(decodeJid(zanta.user.id));
                    } catch (e) {}
                }
                if (userSettings.readCmd === "true") await zanta.readMessages([mek.key]);
                if (cmd.react && !isButton) zanta.sendMessage(from, { react: { text: cmd.react, key: mek.key } });

                extras.stats.commands++;
                try { await cmd.function(zanta, mek, m, {from,body,isCmd,command: execName,args: execArgs,q: execArgs.join(" "),isGroup,sender,senderNumber,isOwner,reply,prefix,userSettings,groupMetadata,participants,groupAdmins,isAdmins,isBotAdmins}); }
                catch (e) { console.error(e); }
                if (global.gc) global.gc();
            }
        }
    });
}

startSystem();
app.listen(port);

// Do not force periodic process exits: Railway manages service restarts.