const { cmd } = require("../command");
const { get, prepareAudio } = require("../lib/auto-call");

const frame = (title, body) => `╭━━〔 📞 ${title} 〕━━╮\n┃\n${body}\n┃\n╰━━━━━━━━━━━━━━━━━━╯\n> 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃`;
const ownerOnly = () => frame("𝐀𝐂𝐂𝐄𝐒𝐒 𝐃𝐄𝐍𝐈𝐄𝐃", "┃ 🔒 This command is for the bot owner only.");

cmd({
    pattern: "addcl",
    react: "🎙️",
    desc: "Set the voice-call auto answer audio.",
    category: "owner",
    filename: __filename
}, async (sock, mek, m, { reply, isOwner, prefix }) => {
    if (!isOwner) return reply(ownerOnly());
    if (!m.quoted) return reply(frame("𝐀𝐃𝐃 𝐂𝐀𝐋𝐋 𝐀𝐔𝐃𝐈𝐎", `┃ 🎧 Reply to a voice note, MP3, or audio file\n┃ with *${prefix}addcl* to set your greeting.\n┃\n┃ ⏱️ Maximum: 3 minutes · 10 MB`));
    try {
        const controller = get(sock);
        const greeting = await prepareAudio(m.quoted, sock);
        await controller.set(greeting);
        const total = Math.ceil(greeting.duration);
        const duration = `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
        return reply(frame("𝐂𝐀𝐋𝐋 𝐀𝐔𝐃𝐈𝐎 𝐒𝐀𝐕𝐄𝐃", `┃ ✅ Your greeting is ready.\n┃ 🎵 Duration : *${duration}*\n┃ 📞 Voice calls will be answered automatically.\n┃ 📴 The call ends when playback finishes.\n┃ 🗑️ Remove it with *${prefix}delcl*`));
    } catch (error) {
        const messages = {
            AUDIO_REQUIRED: "Reply to a voice note, MP3, or audio file.",
            AUDIO_TOO_LARGE: "The audio file must be 10 MB or smaller.",
            AUDIO_TOO_LONG: "The audio must be 3 minutes or shorter.",
            INVALID_AUDIO: "This audio file could not be read.",
            MEDIA_UNAVAILABLE: "This audio is unavailable or expired. Send it again, then reply to the new message.",
            MEDIA_DOWNLOAD_FAILED: "Could not download this audio. Please try again.",
            AUDIO_PROCESS_FAILED: "Could not process this audio. Please try another audio file.",
            DATABASE_ERROR: "Could not save the audio to the database. Please try again.",
            CALL_ENGINE_FAILED: "Audio saved, but the call system could not start. Please check the server logs.",
            CALL_NOT_READY: "The call system is not ready. Please try again shortly."
        };
        const cause = error.cause;
        console.error("[ADDCL]", error.message, cause?.name || "", cause?.code || "", cause?.output?.statusCode || cause?.status || "");
        return reply(frame("𝐂𝐀𝐋𝐋 𝐀𝐔𝐃𝐈𝐎", `┃ ⚠️ ${messages[error.message] || "Could not save the audio. Please try again."}`));
    }
});

cmd({
    pattern: "delcl",
    react: "🗑️",
    desc: "Remove the voice-call auto answer audio.",
    category: "owner",
    filename: __filename
}, async (sock, mek, m, { reply, isOwner }) => {
    if (!isOwner) return reply(ownerOnly());
    try {
        const removed = await get(sock).remove();
        return reply(frame("𝐂𝐀𝐋𝐋 𝐀𝐔𝐃𝐈𝐎", removed ? "┃ 🗑️ Your greeting has been removed.\n┃ 📴 Auto call answer is now off." : "┃ 🌷 No greeting is currently saved.\n┃ 📴 Auto call answer is off."));
    } catch (error) {
        console.error("[DELCL]", error.message);
        return reply(frame("𝐂𝐀𝐋𝐋 𝐀𝐔𝐃𝐈𝐎", "┃ ⚠️ Could not remove the greeting.\n┃ Please try again."));
    }
});
