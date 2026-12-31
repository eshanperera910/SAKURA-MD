
const { cmd } = require("../command");
const axios = require("axios");

cmd({
    pattern: "news",
    alias: ["hiru", "latestnews"],
    react: "🌸",
    desc: "Get the latest breaking news from Hiru News.",
    category: "media",
    filename: __filename
}, async (bot, mek, m, { from, reply }) => {
    try {
        await bot.sendMessage(from, { react: { text: "⏳", key: mek.key } });

        const API_URL = `https://apis.sandarux.sbs/api/news/hiru?apikey=darknero`;
        const { data } = await axios.get(API_URL);

        if (!data.status || !data.results || data.results.length === 0) {
            return reply(`╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮
┃
┃  🥀 𝐍𝐄𝐖𝐒 𝐍𝐎𝐓 𝐀𝐕𝐀𝐈𝐋𝐀𝐁𝐋𝐄
┃
┃  මේ වෙලාවේ පුවත් ලබා ගැනීමට
┃  නොහැක. පසුව නැවත උත්සාහ කරන්න.
┃
╰━━━━━━━━━━━━━━━━━━━━━━`);
        }

        const latestNews = data.results[0];

        let newsCaption = `╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮\n\n` +
                          `       📰 𝐋𝐀𝐓𝐄𝐒𝐓 𝐍𝐄𝐖𝐒 📰\n\n` +
                          `┣━━━━━━━━━━━━━━━━━━━━\n\n` +
                          `🌷 𝐇𝐄𝐀𝐃𝐋𝐈𝐍𝐄\n\n` +
                          `📌 *${latestNews.title}*\n\n` +
                          `┣━━━━━━━━━━━━━━━━━━━━\n\n` +
                          `📝 𝐍𝐄𝐖𝐒 𝐃𝐄𝐓𝐀𝐈𝐋𝐒\n\n` +
                          `${latestNews.description}\n\n` +
                          `┣━━━━━━━━━━━━━━━━━━━━\n\n` +
                          `🔗 𝐑𝐄𝐀𝐃 𝐌𝐎𝐑𝐄\n` +
                          `${latestNews.url}\n\n` +
                          `╰━━━━━━━━━━━━━━━━━━━━━━\n\n` +
                          `🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 🌸\n\n` +
                          `> © Pᴀɴᴅᴀ Hᴏʟᴅɪɴɢ'ꜱ ( Pᴠᴛ ) Lᴛᴅ`;

        await bot.sendMessage(from, {
            image: { url: latestNews.image },
            caption: newsCaption
        }, { quoted: mek });

        await bot.sendMessage(from, { react: { text: "✅", key: mek.key } });

    } catch (e) {
        console.error("News Error:", e);
        reply(`╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮
┃
┃  ❌ 𝐍𝐄𝐖𝐒 𝐄𝐑𝐑𝐎𝐑
┃
┃  පුවත් ලබා ගැනීමේදී දෝෂයක් සිදු විය.
┃
┃  ⚠️ ${e.message}
┃
╰━━━━━━━━━━━━━━━━━━━━━━`);
    }
});
