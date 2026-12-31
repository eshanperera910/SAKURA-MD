const { cmd } = require("../command");
const axios = require("axios");

cmd({
    pattern: "genimg",
    alias: ["animegen", "zonerai"],
    react: "🌸",
    desc: "Generate beautiful anime images using Zoner AI.",
    category: "media",
    filename: __filename
}, async (bot, mek, m, { from, q, reply }) => {
    try {
        if (!q) {
            return reply(
                `╭━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 𝐀𝐍𝐈𝐌𝐄 𝐀𝐈 〕━━╮
┃
┃ 💗 *𝐂𝐫𝐞𝐚𝐭𝐞 𝐲𝐨𝐮𝐫 𝐨𝐰𝐧 𝐀𝐧𝐢𝐦𝐞 𝐚𝐫𝐭!*
┃ 🎨 *𝐏𝐥𝐞𝐚𝐬𝐞 𝐩𝐫𝐨𝐯𝐢𝐝𝐞 𝐚 𝐝𝐞𝐬𝐜𝐫𝐢𝐩𝐭𝐢𝐨𝐧.*
┃
╰━━━━━━━━━━━━━━━━━━━━╯

🌷 *𝐄𝐱𝐚𝐦𝐩𝐥𝐞:*
.genimg beautiful anime girl in a garden`
            );
        }

        await bot.sendMessage(from, {
            react: { text: "🎨", key: m.key }
        });

        await reply(
            `╭━━〔 🦋 𝐒𝐀𝐊𝐔𝐑𝐀 𝐀𝐈 〕━━╮
┃
┃ ✨ *𝐆𝐞𝐧𝐞𝐫𝐚𝐭𝐢𝐧𝐠 𝐲𝐨𝐮𝐫 𝐀𝐧𝐢𝐦𝐞 𝐚𝐫𝐭...*
┃ 💗 *𝐏𝐥𝐞𝐚𝐬𝐞 𝐰𝐚𝐢𝐭 𝐚 𝐦𝐨𝐦𝐞𝐧𝐭!*
┃
╰━━━━━━━━━━━━━━━━━━━━╯`
        );

        const API_URL = `https://apis.sandarux.sbs/api/maker/zonerai?apikey=darknero&prompt=${encodeURIComponent(q)}`;

        const response = await axios.get(API_URL, {
            responseType: "arraybuffer",
            timeout: 120000
        });

        const animeBuffer = Buffer.from(response.data);

        await bot.sendMessage(from, {
            image: animeBuffer,
            caption: `╭━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 𝐀𝐍𝐈𝐌𝐄 𝐀𝐈 〕━━╮

💗 *𝐘𝐨𝐮𝐫 𝐀𝐧𝐢𝐦𝐞 𝐀𝐫𝐭 𝐢𝐬 𝐑𝐞𝐚𝐝𝐲!*

🎨 *𝐏𝐫𝐨𝐦𝐩𝐭:*
${q}

╰━━━━━━━━━━━━━━━━━━━━╯

> *© 𝐏𝐀𝐍𝐃𝐀 𝐇𝐎𝐋𝐃𝐈𝐍𝐆'𝐒 (𝐏𝐕𝐓) 𝐋𝐓𝐃*
> *🦋 𝐏𝐎𝐖𝐄𝐑𝐄𝐃 𝐁𝐘 𝐒𝐀𝐊𝐔𝐑𝐀-𝐌𝐃 💗*`,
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
        console.error("Anime AI Error:", e);

        await bot.sendMessage(from, {
            react: { text: "❌", key: m.key }
        });

        reply(
            `╭━━〔 💔 𝐀𝐍𝐈𝐌𝐄 𝐀𝐈 𝐄𝐑𝐑𝐎𝐑 〕━━╮
┃
┃ 🌧️ *𝐈𝐦𝐚𝐠𝐞 𝐠𝐞𝐧𝐞𝐫𝐚𝐭𝐢𝐨𝐧 𝐟𝐚𝐢𝐥𝐞𝐝!*
┃ 🌸 *𝐏𝐥𝐞𝐚𝐬𝐞 𝐭𝐫𝐲 𝐚𝐠𝐚𝐢𝐧 𝐥𝐚𝐭𝐞𝐫.*
┃
╰━━━━━━━━━━━━━━━━━━━━╯`
        );
    }
});