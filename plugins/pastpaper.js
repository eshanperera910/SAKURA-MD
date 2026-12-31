const { cmd } = require("../command");
const axios = require("axios");

cmd({
    pattern: "paper",
    alias: ["pastpaper", "pp", "exam"],
    react: "🌸",
    desc: "Search and download past papers from Paperhub.",
    category: "download",
    filename: __filename
}, async (bot, mek, m, { from, q, reply, prefix }) => {
    try {
        if (!q) return reply(`╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐏𝐀𝐏𝐄𝐑 〕━━━╮\n\n📚 *𝐏𝐀𝐏𝐄𝐑 𝐒𝐄𝐀𝐑𝐂𝐇*\n\n🎀 Example: \`${prefix}paper combined maths\`\n\n╰━━━━━━━━━━━━━━━━━━╯`);

        const API_URL = `https://apis.sandarux.sbs/api/download/paperhub?apikey=darknero&q=${encodeURIComponent(q)}`;
        const { data } = await axios.get(API_URL);

        if (!data.status || !data.results || data.results.length === 0) {
            return reply("🥀 කිසිදු ප්‍රතිඵලයක් හමු නොවීය!");
        }

        const results = data.results.slice(0, 10);
        let msg = `╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐏𝐀𝐏𝐄𝐑 𝐇𝐔𝐁 〕━━━╮\n\n` +
                  `🔍 *𝐐𝐮𝐞𝐫𝐲:* ${q}\n\n`;

        results.forEach((res, index) => {
            msg += `🌷 *${index + 1}.* ${res.title}\n`;
        });

        msg += `\n╰━━━━━━━━━━━━━━━━━━╯\n\n` +
               `🎀 *පේපර් එක ලබා ගැනීමට අදාළ අංකය Reply කරන්න.*\n\n` +
               `> 🌸 𝐏ᴏᴡᴇʀᴇᴅ ʙʏ 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 💗`;

        const sentMsg = await bot.sendMessage(from, {
            image: { url: results[0].image || "https://paperhub.lk/wp-content/uploads/2022/04/paperhub_logo.png" },
            caption: msg
        }, { quoted: mek });

        const listener = async (update) => {
            try {
                const msgUpdate = update.messages[0];
                if (!msgUpdate.message) return;

                const body = msgUpdate.message.conversation ||
                             msgUpdate.message.extendedTextMessage?.text;

                const isReplyToBot = msgUpdate.message.extendedTextMessage?.contextInfo?.stanzaId === sentMsg.key.id;

                if (isReplyToBot && body && !isNaN(body)) {
                    const index = parseInt(body) - 1;
                    const selected = results[index];

                    if (selected) {
                        bot.ev.off('messages.upsert', listener);

                        await bot.sendMessage(from, { react: { text: '⏳', key: msgUpdate.key } });

                        if (!selected.download) {
                            return reply("🥀 සමාවෙන්න, මේ පේපර් එකට සෘජු ඩවුන්ලෝඩ් ලින්ක් එකක් හමු නොවීය.");
                        }

                        await bot.sendMessage(from, {
                            document: { url: selected.download },
                            mimetype: 'application/pdf',
                            fileName: `${selected.title.replace(/[/\\?%*:|"<>]/g, '-')}.pdf`,
                            caption: `╭━━━〔 🌸 𝐏𝐀𝐏𝐄𝐑 𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃𝐄𝐃 〕━━━╮\n\n` +
                                     `📄 *${selected.title}*\n\n` +
                                     `╰━━━━━━━━━━━━━━━━━━╯\n` +
                                     `> 💗 © 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃`
                        }, { quoted: msgUpdate });

                        await bot.sendMessage(from, { react: { text: '🌸', key: msgUpdate.key } });
                    }
                }
            } catch (err) {
                console.error("Listener Error:", err);
            }
        };

        bot.ev.on('messages.upsert', listener);

        setTimeout(() => {
            bot.ev.off('messages.upsert', listener);
        }, 300000);

    } catch (e) {
        console.error("Paperhub Error:", e);
        reply("🥀 දෝෂයක් සිදු විය: " + e.message);
    }
});