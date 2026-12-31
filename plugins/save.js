const { cmd } = require("../command");
const downloadContentFromMessage = (...args) => global.BAILEYS.downloadContentFromMessage(...args);

cmd(
{
    pattern: "save",
    react: "🌸",
    desc: "Saves View Once image or video safely.",
    category: "media",
    filename: __filename,
},
async (zanta, mek, m, { from, reply }) => {
    try {
        if (!m.quoted) {
            return reply("╭━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━╮\n\nකරුණාකර *𝐕𝐢𝐞𝐰 𝐎𝐧𝐜𝐞 𝐈𝐦𝐚𝐠𝐞* හෝ *𝐕𝐢𝐝𝐞𝐨* පණිවිඩයක් Reply කරන්න.\n\n╰━━━━━━━━━━━━━━━━━━╯");
        }

        const quotedMsg = m.quoted.msg;

        if (!quotedMsg) {
            return reply(`🌸 Reply කළ පණිවිඩයේ දත්ත සොයා ගැනීමට නොහැක.`);
        }

        const isViewOnce = quotedMsg.viewOnce === true;

        if (!isViewOnce) {
            return reply(`💗 මෙය *𝐕𝐢𝐞𝐰 𝐎𝐧𝐜𝐞* පණිවිඩයක් නොවේ. (Actual Type: ${m.quoted.type})`);
        }

        const actualMessageType = m.quoted.type;

        if (actualMessageType !== 'imageMessage' && actualMessageType !== 'videoMessage') {
            return reply("🌷 කරුණාකර *𝐕𝐢𝐞𝐰 𝐎𝐧𝐜𝐞 𝐈𝐦𝐚𝐠𝐞* හෝ *𝐕𝐢𝐝𝐞𝐨* එකක් Reply කරන්න.");
        }

        reply("╭━━〔 🎀 𝐒𝐀𝐊𝐔𝐑𝐀 𝐒𝐀𝐕𝐄𝐑 〕━━╮\n\n💗 View Once Media Download කරමින්...\n\n╰━━━━━━━━━━━━━━━━━━╯");
        await zanta.sendMessage(from, { react: { text: "⏳", key: mek.key } });

        const mediaType = actualMessageType === 'imageMessage' ? 'image' : 'video';
        const stream = await downloadContentFromMessage(quotedMsg, mediaType);

        let buffer = Buffer.from([]);
        for await (const chunk of stream) {
            buffer = Buffer.concat([buffer, chunk]);
        }

        if (!buffer || buffer.length === 0) {
            return reply("🥀 Media Download කිරීමට නොහැකි විය.");
        }

        const senderJid = m.quoted.sender;
        const captionText = `🌸 *𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 | 𝐒𝐀𝐕𝐄𝐃 𝐌𝐄𝐃𝐈𝐀* 🌸\n\n🖼️ *𝐒𝐚𝐯𝐞𝐝 𝐕𝐢𝐞𝐰 𝐎𝐧𝐜𝐞 𝐌𝐞𝐝𝐢𝐚*\n💗 Sender: @${senderJid.split('@')[0]}\n\n╰━━━━━━━━━━━━━━━━━━╯`;

        const messageOptions = {
            [actualMessageType === 'imageMessage' ? 'image' : 'video']: buffer,
            caption: captionText,
            mentions: [senderJid]
        };

        await zanta.sendMessage(from, messageOptions, { quoted: mek });
        await zanta.sendMessage(from, { react: { text: '🌸', key: mek.key } });

    } catch (e) {
        console.error("Save Command Error:", e);
        reply(`🌷 *𝐄𝐑𝐑𝐎𝐑:* Save කිරීමේදී දෝෂයක් සිදුවිය: ${e.message}`);
    }
});