const { cmd } = require("../command");
const axios = require("axios");

const API_KEY = "darknero";
const BASE_API = "https://apis.sandarux.sbs/api/movie";

cmd({
    pattern: "movie2",
    alias: ["tk", "thenkiri"],
    react: "🌸",
    desc: "Search and download movies from Thenkiri.",
    category: "movie",
    filename: __filename
}, async (bot, mek, m, { from, q, reply }) => {
    try {
        if (!q) return reply("╭━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━╮\n┃ 🎀 𝐌𝐎𝐕𝐈𝐄 𝐒𝐄𝐀𝐑𝐂𝐇 ♡\n╰━━━━━━━━━━━━━━━━━━╯\n\n🍡 Example: .movie2 Night Patrol");

        const searchRes = await axios.get(`${BASE_API}/thenkiri-search?apikey=${API_KEY}&q=${encodeURIComponent(q)}`).catch(() => null);

        if (!searchRes || !searchRes.data.status || !searchRes.data.results.length) {
            return reply("╭━━〔 🥀 𝐍𝐎 𝐑𝐄𝐒𝐔𝐋𝐓𝐒 〕━━╮\n┃ 💔 කිසිදු ප්‍රතිඵලයක් හමු නොවීය.\n╰━━━━━━━━━━━━━━━━━━╯");
        }

        const results = searchRes.data.results.slice(0, 10);
        let msg = `╭━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━╮\n` +
                  `┃ 🎬 𝐌𝐎𝐕𝐈𝐄 𝐒𝐄𝐀𝐑𝐂𝐇 ♡\n` +
                  `╰━━━━━━━━━━━━━━━━━━╯\n\n`;
        results.forEach((res, index) => {
            msg += `🎀 ${index + 1}️⃣ *${res.title.split('|')[0].trim()}*\n`;
        });
        msg += `\n💗 *Reply with the number to get download links.* \n\n> *© 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 𝐌𝐎𝐕𝐈𝐄 𝐒𝐄𝐑𝐕𝐈𝐂𝐄* 🌸`;

        const sentMsg = await bot.sendMessage(from, {
            image: { url: results[0].thumbnail || "https://i.ibb.co/vz609p0/movie.jpg" },
            caption: msg
        }, { quoted: mek });

        const movieListener = async (update) => {
            try {
                const msgUpdate = update.messages[0];
                if (!msgUpdate.message) return;
                const body = msgUpdate.message.conversation || msgUpdate.message.extendedTextMessage?.text;
                const isReplyToBot = msgUpdate.message.extendedTextMessage?.contextInfo?.stanzaId === sentMsg.key.id;

                if (isReplyToBot && !isNaN(body)) {
                    const index = parseInt(body) - 1;
                    const selectedMovie = results[index];
                    if (selectedMovie) {
                        bot.ev.off('messages.upsert', movieListener);
                        await bot.sendMessage(from, { react: { text: '⏳', key: msgUpdate.key } });

                        const infoRes = await axios.get(`${BASE_API}/thenkiri/links?apikey=${API_KEY}&url=${encodeURIComponent(selectedMovie.link)}`).catch(() => null);

                        if (!infoRes || !infoRes.data.status || !infoRes.data.results.length) {
                            return reply("💔 පද්ධතියේ දෝෂයකි. පසුව උත්සාහ කරන්න.");
                        }

                        const dlLinks = infoRes.data.results;
                        let infoMsg = `╭━━〔 🎀 𝐌𝐎𝐕𝐈𝐄 𝐈𝐍𝐅𝐎 〕━━╮\n` +
                                      `┃ 🎬 *${selectedMovie.title.split('|')[0].trim()}*\n` +
                                      `╰━━━━━━━━━━━━━━━━━━╯\n\n` +
                                      `🌸 *Available Download Servers:* \n\n`;
                        dlLinks.forEach((dl, i) => {
                            infoMsg += `💗 ${i + 1}️⃣ ${dl.name} (${dl.type})\n`;
                        });
                        infoMsg += `\n🎀 *Reply with the number to start direct download.*`;

                        const infoSent = await bot.sendMessage(from, {
                            image: { url: selectedMovie.thumbnail },
                            caption: infoMsg
                        }, { quoted: msgUpdate });

                        const dlListener = async (dlUpdate) => {
                            try {
                                const dMsg = dlUpdate.messages[0];
                                const dBody = dMsg.message?.conversation || dMsg.message?.extendedTextMessage?.text;

                                if (dMsg.message?.extendedTextMessage?.contextInfo?.stanzaId === infoSent.key.id && !isNaN(dBody)) {
                                    const selectedDl = dlLinks[parseInt(dBody) - 1];

                                    if (selectedDl) {
                                        bot.ev.off('messages.upsert', dlListener);
                                        await bot.sendMessage(from, { react: { text: '📥', key: dMsg.key } });

                                        const finalRes = await axios.get(`${BASE_API}/thenkiri-dl?apikey=${API_KEY}&url=${encodeURIComponent(selectedDl.url)}`).catch(() => null);

                                        if (!finalRes || !finalRes.data.directLink) {
                                            return reply("💔 Direct Link එක ලබා ගැනීමට නොහැකි විය.");
                                        }

                                        const directUrl = finalRes.data.directLink;
                                        const waitMsg = await reply("╭━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━╮\n┃ 📥 Uploading your movie...\n┃ 🎀 Please wait ♡\n┃ ⚡ Mode: High-Speed Direct Stream\n╰━━━━━━━━━━━━━━━━━━╯");

                                        await bot.sendMessage(from, {
                                            document: { url: directUrl },
                                            mimetype: 'video/mp4',
                                            fileName: `[ZANTA-MD] ${selectedMovie.title.split('|')[0].trim()}.mp4`,
                                            caption: `╭━━〔 🎬 𝐌𝐎𝐕𝐈𝐄 𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃 〕━━╮\n┃ 💗 *${selectedMovie.title.split('|')[0].trim()}*\n╰━━━━━━━━━━━━━━━━━━╯\n\n> *© 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 𝐓𝐇𝐄𝐍𝐊𝐈𝐑𝐈 𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃𝐄𝐑* 🌸`
                                        }, {
                                            quoted: dMsg,
                                            mediaUploadTimeoutMs: 1000 * 60 * 60
                                        });

                                        if (global.gc) global.gc();
                                        await bot.sendMessage(from, { delete: waitMsg.key }).catch(() => null);
                                        await bot.sendMessage(from, { react: { text: '💗', key: dMsg.key } });
                                    }
                                }
                            } catch (err) { console.error(err); }
                        };
                        bot.ev.on('messages.upsert', dlListener);
                    }
                }
            } catch (err) { console.error(err); }
        };
        bot.ev.on('messages.upsert', movieListener);

    } catch (e) {
        console.error(e);
        reply("💔 Error: " + e.message);
    }
});