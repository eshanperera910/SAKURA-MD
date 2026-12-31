const { cmd } = require("../command");
const axios = require("axios");

cmd({
    pattern: "lyrics",
    alias: ["lyric", "සින්දුපද"],
    react: "🌸",
    desc: "Search lyrics for any song.",
    category: "media",
    filename: __filename
}, async (bot, mek, m, { from, q, reply }) => {
    try {
        if (!q) return reply("🌸 *කරුණාකර සින්දුවක නමක් ලබා දෙන්න!* 💗\n\n🎀 Example: .lyrics Lelena");

        await bot.sendMessage(from, { react: { text: "⏳", key: m.key } });

        const API_URL = `https://apis.sandarux.sbs/api/search/lyrics?apikey=darknero&title=${encodeURIComponent(q)}`;
        const { data } = await axios.get(API_URL);

        if (!data || !data.lyrics) {
            return reply("🥀 එම සින්දුවේ පද පේළි සොයාගත නොහැකි විය.");
        }

        const lyrics = data;

        let lyricsMsg = `╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐋𝐘𝐑𝐈𝐂𝐒 〕━━━╮\n\n` +
                        `🎵 *𝐒𝐨𝐧𝐠:* ${lyrics.title}\n` +
                        `👤 *𝐀𝐫𝐭𝐢𝐬𝐭:* ${lyrics.artist}\n` +
                        `💿 *𝐀𝐥𝐛𝐮𝐦:* ${lyrics.album || 'N/A'}\n\n` +
                        `╰━━━━━━━━━━━━━━━━━━╯\n\n` +
                        `🎶 *𝐋𝐘𝐑𝐈𝐂𝐒*\n\n` +
                        `${lyrics.lyrics}\n\n` +
                        `╭━━━━━━━━━━━━━━━━━━╮\n` +
                        `> 🌸 𝐏ᴏᴡᴇʀᴇᴅ ʙʏ 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 💗\n` +
                        `╰━━━━━━━━━━━━━━━━━━╯`;

        if (lyrics.image) {
            await bot.sendMessage(from, {
                image: { url: lyrics.image },
                caption: lyricsMsg,
                contextInfo: {
                    forwardingScore: 999,
                    isForwarded: true,
                    forwardedNewsletterMessageInfo: {
                        newsletterJid: '120363433200245421@newsletter',
                        serverMessageId: 100,
                        newsletterName: "𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 🌸💗"
                    }
                }
            }, { quoted: mek });
        } else {
            await bot.sendMessage(from, {
                text: lyricsMsg,
                contextInfo: {
                    forwardingScore: 999,
                    isForwarded: true,
                    forwardedNewsletterMessageInfo: {
                        newsletterJid: '120363433200245421@newsletter',
                        serverMessageId: 100,
                        newsletterName: "𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 🌸💗"
                    }
                }
            }, { quoted: mek });
        }

        await bot.sendMessage(from, { react: { text: "🌸", key: m.key } });

    } catch (e) {
        console.error("Lyrics Error:", e);
        reply("🥀 දෝෂයක් සිදු විය: " + e.message);
    }
});