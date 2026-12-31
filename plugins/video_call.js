const { cmd } = require("../command");
const { get, prepareVideo } = require("../lib/auto-call");

const frame = (title, body) => `╭━━〔 🎥 ${title} 〕━━╮\n┃\n${body}\n┃\n╰━━━━━━━━━━━━━━━━━━╯\n> 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃`;
const ownerOnly = () => frame("𝐀𝐂𝐂𝐄𝐒𝐒 𝐃𝐄𝐍𝐈𝐄𝐃", "┃ 🔒 This command is for the bot owner only.");

cmd({
    pattern: "addvcl",
    react: "🎥",
    desc: "Set the video-call auto answer greeting.",
    category: "owner",
    filename: __filename
}, async (sock, mek, m, { reply, isOwner, prefix }) => {
    if (!isOwner) return reply(ownerOnly());
    if (!m.quoted) return reply(frame("𝐀𝐃𝐃 𝐂𝐀𝐋𝐋 𝐕𝐈𝐃𝐄𝐎", `┃ 🎬 Reply to a video or MP4 file with\n┃ *${prefix}addvcl* to set your greeting.\n┃\n┃ ⏱️ Maximum: 3 minutes · 25 MB`));
    try {
        const controller = get(sock);
        const greeting = await prepareVideo(m.quoted, sock);
        await controller.setVideo(greeting);
        const total = Math.ceil(greeting.duration);
        const duration = `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
        return reply(frame("𝐂𝐀𝐋𝐋 𝐕𝐈𝐃𝐄𝐎 𝐒𝐀𝐕𝐄𝐃", `┃ ✅ Your video greeting is ready.\n┃ 🎬 Duration : *${duration}*\n┃ 📹 Video calls will be answered automatically.\n┃ 📴 The call ends when the video finishes.\n┃ 🗑️ Remove it with *${prefix}delvcl*`));
    } catch (error) {
        const messages = {
            VIDEO_REQUIRED: "Reply to a video message or video file.",
            VIDEO_TOO_LARGE: "The video is too large. Try a smaller or shorter file (input limit: 25 MB).",
            VIDEO_TOO_LONG: "The video must be 3 minutes or shorter.",
            INVALID_VIDEO: "This video file could not be read.",
            MEDIA_UNAVAILABLE: "This video is unavailable or expired. Send it again, then reply to the new message.",
            MEDIA_DOWNLOAD_FAILED: "Could not download this video. Please try again.",
            VIDEO_PROCESS_FAILED: "Could not process this video. Please try another video file.",
            DATABASE_ERROR: "Could not save the video to the database. Please try again.",
            CALL_ENGINE_FAILED: "Video saved, but the call system could not start. Please check the server logs.",
            CALL_NOT_READY: "The call system is not ready. Please try again shortly."
        };
        const cause = error.cause;
        console.error("[ADDVCL]", error.message, cause?.name || "", cause?.code || "", cause?.output?.statusCode || cause?.status || "");
        return reply(frame("𝐂𝐀𝐋𝐋 𝐕𝐈𝐃𝐄𝐎", `┃ ⚠️ ${messages[error.message] || "Could not save the video. Please try again."}`));
    }
});

cmd({
    pattern: "delvcl",
    react: "🗑️",
    desc: "Remove the video-call auto answer greeting.",
    category: "owner",
    filename: __filename
}, async (sock, mek, m, { reply, isOwner }) => {
    if (!isOwner) return reply(ownerOnly());
    try {
        const removed = await get(sock).removeVideo();
        return reply(frame("𝐂𝐀𝐋𝐋 𝐕𝐈𝐃𝐄𝐎", removed ? "┃ 🗑️ Your video greeting has been removed.\n┃ 📴 Auto video answer is now off." : "┃ 🌷 No video greeting is currently saved.\n┃ 📴 Auto video answer is off."));
    } catch (error) {
        console.error("[DELVCL]", error.message);
        return reply(frame("𝐂𝐀𝐋𝐋 𝐕𝐈𝐃𝐄𝐎", "┃ ⚠️ Could not remove the video greeting.\n┃ Please try again."));
    }
});
