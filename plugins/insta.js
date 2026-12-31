
const { cmd } = require("../command");
const axios = require("axios");
const config = require("../config");

cmd({
    pattern: "insta",
    alias: ["ig", "instagram", "igdl"],
    react: "🌸",
    desc: "Download Instagram Media with stream optimization",
    category: "download",
    filename: __filename,
}, async (bot, mek, m, { from, q, reply, prefix, senderNumber, sender }) => {
    try {
        if (!q) return reply(`╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮

┃  📸 𝐈𝐍𝐒𝐓𝐀𝐆𝐑𝐀𝐌 𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃𝐄𝐑

┃  💗 Please provide an Instagram link.

┃  🌷 𝐄𝐗𝐀𝐌𝐏𝐋𝐄:
┃  .insta https://www.instagram.com/reels/xxxx/

╰━━━━━━━━━━━━━━━━━━━━━━`);
        if (!q.includes("instagram.com")) return reply(`╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮

┃  ❌ 𝐈𝐍𝐕𝐀𝐋𝐈𝐃 𝐋𝐈𝐍𝐊 !

┃  කරුණාකර නිවැරදි Instagram
┃  Link එකක් ලබා දෙන්න.

╰━━━━━━━━━━━━━━━━━━━━━━`);

        await bot.sendMessage(from, { react: { text: "🔍", key: mek.key } });

        const apiUrl = `https://zanta-api.vercel.app/api/insta?url=${encodeURIComponent(q)}`;
        const response = await axios.get(apiUrl);

        if (response.data && response.data.status) {
            const result = response.data;

            let msg = `╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮\n\n` +
                      `       📸 𝐈𝐍𝐒𝐓𝐀𝐆𝐑𝐀𝐌 𝐃𝐋\n\n` +
                      `┣━━━━━━━━━━━━━━━━━━━━\n\n` +
                      `🌷 𝐌𝐄𝐃𝐈𝐀 𝐈𝐍𝐅𝐎\n\n` +
                      `📝 𝐓𝐲𝐩𝐞 : Instagram Media\n` +
                      `🔗 𝐋𝐢𝐧𝐤 : ${q.split('?')[0]}\n\n` +
                      `┣━━━━━━━━━━━━━━━━━━━━\n\n` +
                      `💗 𝐒𝐄𝐋𝐄𝐂𝐓 𝐀𝐍 𝐎𝐏𝐓𝐈𝐎𝐍\n\n` +
                      `1️⃣ 𝐃𝐨𝐰𝐧𝐥𝐨𝐚𝐝 𝐌𝐞𝐝𝐢𝐚\n` +
                      `      ├─ 🎬 Video\n` +
                      `      └─ 🖼️ Image\n\n` +
                      `┣━━━━━━━━━━━━━━━━━━━━\n\n` +
                      `🌸 Reply with *1* to download.\n\n` +
                      `╰━━━━━━━━━━━━━━━━━━━━━━\n\n` +
                      `> 💗 𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐛𝐲 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃`;

            const sentMsg = await bot.sendMessage(from, {
                image: { url: result.thumbnail },
                caption: msg
            }, { quoted: mek });

            const listener = async (update) => {
                const msgUpdate = update.messages[0];
                if (!msgUpdate || !msgUpdate.message) return;

                const body = msgUpdate.message.conversation ||
                             msgUpdate.message.extendedTextMessage?.text;

                const isReplyToBot = msgUpdate.message.extendedTextMessage?.contextInfo?.stanzaId === sentMsg.key.id;

                if (isReplyToBot && body === '1') {
                    bot.ev.off('messages.upsert', listener);
                    await bot.sendMessage(from, { react: { text: '📥', key: msgUpdate.key } });

                    try {
                        const mediaUrl = result.downloadUrl;

                        const head = await axios.head(mediaUrl, {
                            headers: { 'User-Agent': 'Mozilla/5.0' }
                        });
                        const contentType = head.headers['content-type'];
                        const isVideo = contentType && contentType.includes('video');

                        const mediaResponse = await axios({
                            method: 'get',
                            url: mediaUrl,
                            responseType: 'arraybuffer',
                            headers: {
                                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/118.0.0.0 Safari/537.36',
                                'Referer': 'https://instasave.website/'
                            }
                        });

                        const buffer = Buffer.from(mediaResponse.data);

                        if (isVideo) {
                            await bot.sendMessage(from, {
                                video: buffer,
                                caption: `╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮

┃  ✅ 𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃 𝐂𝐎𝐌𝐏𝐋𝐄𝐓𝐄 !

┃  🎬 𝐌𝐞𝐝𝐢𝐚 : Instagram Video
┃  💗 𝐒𝐭𝐚𝐭𝐮𝐬 : Successfully Downloaded

╰━━━━━━━━━━━━━━━━━━━━━━`,
                                mimetype: 'video/mp4',
                                fileName: 'insta_video.mp4'
                            }, { quoted: msgUpdate });
                        } else {
                            await bot.sendMessage(from, {
                                image: buffer,
                                caption: `╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮

┃  ✅ 𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃 𝐂𝐎𝐌𝐏𝐋𝐄𝐓𝐄 !

┃  🖼️ 𝐌𝐞𝐝𝐢𝐚 : Instagram Image
┃  💗 𝐒𝐭𝐚𝐭𝐮𝐬 : Successfully Downloaded

╰━━━━━━━━━━━━━━━━━━━━━━`,
                                mimetype: 'image/jpeg'
                            }, { quoted: msgUpdate });
                        }

                        await bot.sendMessage(from, { react: { text: '🌸', key: msgUpdate.key } });
                    } catch (err) {
                        console.error("DOWNLOAD ERROR:", err.message);
                        reply(`╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮

┃  ❌ 𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃 𝐅𝐀𝐈𝐋𝐄𝐃 !

┃  Media එක Download කිරීමට
┃  නොහැකි විය.

┃  💡 Private post එකක් හෝ
┃  Expired link එකක් විය හැක.

╰━━━━━━━━━━━━━━━━━━━━━━`);
                    }
                }
            };

            bot.ev.on('messages.upsert', listener);
            setTimeout(() => bot.ev.off('messages.upsert', listener), 300000);

        } else {
            return reply(`╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮

┃  🥀 𝐌𝐄𝐃𝐈𝐀 𝐍𝐎𝐓 𝐅𝐎𝐔𝐍𝐃 !

┃  Instagram Media එක සොයාගත
┃  නොහැක. නැවත උත්සාහ කරන්න.

╰━━━━━━━━━━━━━━━━━━━━━━`);
        }

    } catch (e) {
        console.log("INSTA ERROR:", e);
        reply(`╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮

┃  ❌ 𝐈𝐍𝐒𝐓𝐀𝐆𝐑𝐀𝐌 𝐄𝐑𝐑𝐎𝐑 !

┃  ⚠️ ${e.response?.data?.message || e.message}

╰━━━━━━━━━━━━━━━━━━━━━━`);
    }
});
