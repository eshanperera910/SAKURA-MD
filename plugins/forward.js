const { cmd } = require("../command");
const generateForwardMessageContent = (...args) => global.BAILEYS.generateForwardMessageContent(...args);

cmd({
    pattern: "forward",
    alias: ["fwd", "sendto"],
    react: "🦋",
    desc: "Forward any message using Baileys method",
    category: "main",
    filename: __filename,
}, async (bot, mek, m, { from, q, reply, isOwner }) => {
    try {
        if (!isOwner) return reply(
            "╭━━━〔 🔒 𝐀𝐂𝐂𝐄𝐒𝐒 〕━━━╮\n\n" +
            "❌ *𝐎𝐖𝐍𝐄𝐑 𝐎𝐍𝐋𝐘 𝐂𝐎𝐌𝐌𝐀𝐍𝐃!*\n\n" +
            "> 🌸 This command is restricted to the bot owner.\n\n" +
            "╰━━━━━━━━━━━━━━━━━━╯"
        );

        if (!q) return reply(
            "╭━━━〔 📌 𝐓𝐀𝐑𝐆𝐄𝐓 〕━━━╮\n\n" +
            "⚠️ *𝐓𝐀𝐑𝐆𝐄𝐓 𝐉𝐈𝐃 𝐌𝐈𝐒𝐒𝐈𝐍𝐆!*\n\n" +
            "> 🦋 Please provide a Target JID / LID.\n\n" +
            "╰━━━━━━━━━━━━━━━━━━╯"
        );

        if (!m.quoted) return reply(
            "╭━━━〔 💌 𝐌𝐄𝐒𝐒𝐀𝐆𝐄 〕━━━╮\n\n" +
            "❌ *𝐑𝐄𝐏𝐋𝐘 𝐑𝐄𝐐𝐔𝐈𝐑𝐄𝐃!*\n\n" +
            "> 🌸 Reply to the message you want to forward.\n\n" +
            "╰━━━━━━━━━━━━━━━━━━╯"
        );

        const targetJid = q.trim();
        const rawMessage = m.quoted.fakeObj;

        const forwardContent = await generateForwardMessageContent(rawMessage, true);

        if (!forwardContent || !forwardContent.message) {
            throw new Error("Could not generate forward content.");
        }

        await bot.sendMessage(targetJid, forwardContent.message);

        await bot.sendMessage(from, {
            react: { text: "✅", key: mek.key }
        });

        reply(
            `╭━━━〔 💗 𝐒𝐀𝐊𝐔𝐑𝐀 〕━━━╮\n\n` +
            `       ✨ *𝐅𝐎𝐑𝐖𝐀𝐑𝐃 𝐒𝐔𝐂𝐂𝐄𝐒𝐒* ✨\n\n` +
            `╭──────────────────\n` +
            `│\n` +
            `│  ✅ *𝐒𝐓𝐀𝐓𝐔𝐒:* Completed\n` +
            `│  📩 *𝐓𝐀𝐑𝐆𝐄𝐓:* ${targetJid}\n` +
            `│  🦋 *𝐌𝐎𝐃𝐄:* Forward\n` +
            `│\n` +
            `╰──────────────────╯\n\n` +
            `> 🌸 Message forwarded successfully!\n\n` +
            `✦ 𝐏𝐎𝐖𝐄𝐑𝐄𝐃 𝐁𝐘 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 💗`
        );

    } catch (e) {
        console.error("FORWARD ERROR:", e);

        reply(
            `╭━━━〔 ❌ 𝐅𝐎𝐑𝐖𝐀𝐑𝐃 𝐄𝐑𝐑𝐎𝐑 〕━━━╮\n\n` +
            `⚠️ *𝐅𝐎𝐑𝐖𝐀𝐑𝐃𝐈𝐍𝐆 𝐅𝐀𝐈𝐋𝐄𝐃!*\n\n` +
            `> 🦋 ${e.message}\n\n` +
            `╰━━━━━━━━━━━━━━━━━━╯`
        );
    }
});