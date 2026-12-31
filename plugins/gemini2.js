const { cmd } = require("../command");
const axios = require("axios");

cmd({
    pattern: "gemini",
    alias: ["gpt", "chatgpt", "ai"],
    react: "🤖",
    desc: "Chat with AI Assistant.",
    category: "tools",
    filename: __filename
}, async (bot, mek, m, { from, q, reply }) => {
    try {
        if (!q) {
            return reply(
                `╭━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 𝐀𝐈 〕━━╮
┃
┃ 💗 *𝐇𝐞𝐥𝐥𝐨! 𝐈 𝐚𝐦 𝐒𝐀𝐊𝐔𝐑𝐀-𝐌𝐃 𝐀𝐈.*
┃ 🦋 *𝐘𝐨𝐮𝐫 𝐥𝐨𝐯𝐞𝐥𝐲 𝐀𝐈 𝐚𝐬𝐬𝐢𝐬𝐭𝐚𝐧𝐭!*
┃
╰━━━━━━━━━━━━━━━━━━╯

🌷 *𝐇𝐨𝐰 𝐜𝐚𝐧 𝐈 𝐡𝐞𝐥𝐩 𝐲𝐨𝐮 𝐭𝐨𝐝𝐚𝐲?*

💡 *𝐄𝐱𝐚𝐦𝐩𝐥𝐞:*
.ai Write a short poem about Sri Lanka.`
            );
        }

        await bot.sendMessage(from, {
            react: { text: "🧠", key: m.key }
        });

        const API_URL = `https://apis.sandarux.sbs/api/ai/chatopenai?apikey=darknero&text=${encodeURIComponent(q)}`;
        const { data } = await axios.get(API_URL);

        if (!data.status || !data.answer) {
            return reply(
                `╭━━〔 ⚠️ 𝐒𝐀𝐊𝐔𝐑𝐀 𝐀𝐈 〕━━╮
┃
┃ 💔 *𝐀𝐈 𝐬𝐞𝐫𝐯𝐢𝐜𝐞 𝐢𝐬 𝐛𝐮𝐬𝐲 𝐫𝐢𝐠𝐡𝐭 𝐧𝐨𝐰.*
┃ 🌸 *𝐏𝐥𝐞𝐚𝐬𝐞 𝐭𝐫𝐲 𝐚𝐠𝐚𝐢𝐧 𝐥𝐚𝐭𝐞𝐫.*
┃
╰━━━━━━━━━━━━━━━━━━╯`
            );
        }

        const aiResponse = data.answer;

        const finalMsg = `╭━━〔 🦋 𝐒𝐀𝐊𝐔𝐑𝐀 𝐀𝐈 〕━━╮

${aiResponse}

╰━━━━━━━━━━━━━━━━━━╯

> *© 𝐏𝐀𝐍𝐃𝐀 𝐇𝐎𝐋𝐃𝐈𝐍𝐆'𝐒 (𝐏𝐕𝐓) 𝐋𝐓𝐃*
> *🌸 𝐏𝐎𝐖𝐄𝐑𝐄𝐃 𝐁𝐘 𝐒𝐀𝐊𝐔𝐑𝐀-𝐌𝐃 💗*`;

        await bot.sendMessage(from, {
            text: finalMsg,
            contextInfo: {
                forwardingScore: 999,
                isForwarded: true,
                forwardedNewsletterMessageInfo: {
                    newsletterJid: '120363433200245421@newsletter',
                    serverMessageId: 100,
                    newsletterName: "𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 🧚‍♂️💗"
                }
            }
        }, { quoted: mek });

        await bot.sendMessage(from, {
            react: { text: "✅", key: m.key }
        });

    } catch (e) {
        console.error("AI Error:", e);
        reply(`❌ *𝐒𝐀𝐊𝐔𝐑𝐀 𝐀𝐈 𝐄𝐫𝐫𝐨𝐫:* ${e.message}`);
    }
});