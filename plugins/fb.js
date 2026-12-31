const { cmd } = require("../command");
const getFbVideoInfo = require("@xaviabot/fb-downloader");
const config = require("../config");

cmd({
    pattern: "fb",
    alias: ["facebook"],
    react: "🦋",
    desc: "Download Facebook Videos.",
    category: "download",
    filename: __filename,
}, async (zanta, mek, m, { from, reply, q, userSettings }) => {
    try {
        if (!q) return reply(
            "❌ *𝐋𝐈𝐍𝐊 𝐌𝐈𝐒𝐒𝐈𝐍𝐆!*\n\n" +
            "> 🌸 කරුණාකර Facebook වීඩියෝ ලින්ක් එකක් ලබා දෙන්න."
        );

        const fbRegex = /(https?:\/\/)?(www\.)?(facebook|fb)\.com\/.+/;

        if (!fbRegex.test(q)) return reply(
            "⚠️ *𝐈𝐍𝐕𝐀𝐋𝐈𝐃 𝐅𝐀𝐂𝐄𝐁𝐎𝐎𝐊 𝐋𝐈𝐍𝐊!*\n\n" +
            "> 🦋 කරුණාකර නිවැරදි Facebook Link එකක් ලබා දෙන්න."
        );

        const settings = userSettings || global.CURRENT_BOT_SETTINGS || {};
        const currentBotName = settings.botName || config.DEFAULT_BOT_NAME || "SAKURA-MD";

        const displayImg = (settings.botImage && settings.botImage !== "null")
            ? { url: settings.botImage }
            : { url: "https://raw.githubusercontent.com/Akashkavindu/MINI-BOT-SOURCE/main/zanta-md.png" };

        const loadingDesc = `╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 〕━━━╮

       💗 *𝐅𝐀𝐂𝐄𝐁𝐎𝐎𝐊 𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃𝐄𝐑* 💗

╭──────────────────
│
│  ⏳ *𝐏𝐑𝐎𝐂𝐄𝐒𝐒𝐈𝐍𝐆...*
│
│  🦋 Please wait while I fetch
│     your Facebook video.
│
╰──────────────────╯

> ✨ ${currentBotName}`;

        const sentMsg = await zanta.sendMessage(from, {
            image: displayImg,
            caption: loadingDesc,
        }, { quoted: mek });

        const result = await getFbVideoInfo(q);

        if (!result || (!result.sd && !result.hd)) {
            return await zanta.sendMessage(from, {
                text: `╭━━━〔 ⚠️ 𝐒𝐀𝐊𝐔𝐑𝐀 〕━━━╮

   *𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃 𝐅𝐀𝐈𝐋𝐄𝐃!*

> 🌸 Video not found or link unavailable.

╰━━━━━━━━━━━━━━━━━━╯`,
                edit: sentMsg.key
            });
        }

        const bestUrl = result.hd || result.sd;
        const quality = result.hd ? "𝐇𝐃" : "𝐒𝐃";

        const successDesc = `╭━━━〔 💗 𝐒𝐀𝐊𝐔𝐑𝐀 〕━━━╮

       ✨ *𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃 𝐑𝐄𝐀𝐃𝐘* ✨

╭──────────────────
│
│  ✅ *𝐒𝐓𝐀𝐓𝐔𝐒:* Completed
│  📥 *𝐐𝐔𝐀𝐋𝐈𝐓𝐘:* ${quality}
│  🦋 *𝐁𝐎𝐓:* ${currentBotName}
│
╰──────────────────╯

> 🌸 Your video is ready!

╰━━━━━━━━━━━━━━━━━━╯`;

        await zanta.sendMessage(from, {
            text: successDesc,
            edit: sentMsg.key
        });

        await zanta.sendMessage(from, {
            video: { url: bestUrl },
            caption: `╭━━━〔 🎬 𝐅𝐀𝐂𝐄𝐁𝐎𝐎𝐊 〕━━━╮

💗 *𝐕𝐈𝐃𝐄𝐎 𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃𝐄𝐃!*

╭──────────────────
│
│  📥 *𝐐𝐔𝐀𝐋𝐈𝐓𝐘:* ${quality}
│  🌸 *𝐁𝐎𝐓:* ${currentBotName}
│
╰──────────────────╯

✦ 𝐏𝐎𝐖𝐄𝐑𝐄𝐃 𝐁𝐘 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 🦋`,
        }, { quoted: mek });

    } catch (e) {
        console.error("Facebook Downloader Error:", e);
        reply(`❌ *𝐅𝐀𝐂𝐄𝐁𝐎𝐎𝐊 𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃 𝐄𝐑𝐑𝐎𝐑!*\n\n> ⚠️ ${e.message}`);
    }
});