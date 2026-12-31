const { cmd } = require("../command");
const axios = require("axios");

cmd({
    pattern: "tempmail",
    alias: ["tmail", "mail"],
    react: "🌸",
    desc: "Generate a temporary email address.",
    category: "tools",
    filename: __filename
}, async (bot, mek, m, { from, reply }) => {
    try {
        await bot.sendMessage(from, { react: { text: "⏳", key: m.key } });

        const API_URL = `https://apis.sandarux.sbs/api/tools/tempmail?apikey=darknero`;
        const { data } = await axios.get(API_URL);

        if (!data.success || !data.result || !data.result.email) {
            return reply("╭━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━╮\n┃ 💔 ඊමේල් ලිපිනයක් සෑදීමට නොහැකි විය.\n┃ 🎀 පසුව නැවත උත්සාහ කරන්න.\n╰━━━━━━━━━━━━━━━━━━╯");
        }

        const tempEmail = data.result.email;

        let mailMsg = `╭━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━╮\n` +
                      `┃ 🎀 𝐓𝐄𝐌𝐏 𝐌𝐀𝐈𝐋 ♡\n` +
                      `╰━━━━━━━━━━━━━━━━━━╯\n\n` +
                      `💌 *Email Address:*\n` +
                      `╭━━━━━━━━━━━━━━━━━━╮\n` +
                      `┃ 💗 \`${tempEmail}\`\n` +
                      `╰━━━━━━━━━━━━━━━━━━╯\n\n` +
                      `🌸 *Note:* Use this email for temporary registrations.\n` +
                      `🎀 一時メールアドレス ♡\n\n` +
                      `> *© 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 𝐓𝐎𝐎𝐋𝐒 𝐒𝐄𝐑𝐕𝐈𝐂𝐄* 🌸`;

        await bot.sendMessage(from, {
            text: mailMsg,
        }, { quoted: mek });

        await bot.sendMessage(from, { react: { text: "💗", key: m.key } });

    } catch (e) {
        console.error("TempMail Error:", e);
        reply("💔 දෝෂයක් සිදු විය: " + e.message);
    }
});