
const { cmd } = require("../command");
const config = require("../config");
const axios = require('axios');

const lastHelpMessage = new Map();

const HELP_IMG_URL = config.ALIVE_IMG || "https://up6.cc/2026/11/179586839328651.jpeg";

let cachedHelpImage = null;

async function preLoadHelpImage() {
    try {
        const response = await axios.get(HELP_IMG_URL, { responseType: 'arraybuffer' });
        cachedHelpImage = Buffer.from(response.data);
        console.log("🌸 [𝐒𝐀𝐊𝐔𝐑𝐀 𝐂𝐀𝐂𝐇𝐄] Help image pre-loaded successfully.");
    } catch (e) {
        console.error("🥀 [𝐒𝐀𝐊𝐔𝐑𝐀 𝐂𝐀𝐂𝐇𝐄] Failed to pre-load help image:", e.message);
        cachedHelpImage = null;
    }
}

preLoadHelpImage();

cmd({
    pattern: "help",
    alias: ["bothelp", "info", "උදව්"],
    category: "main",
    react: "🌸",
    desc: "බොට් සහාය මධ්‍යස්ථානය.",
    filename: __filename,
}, async (zanta, mek, m, { from, reply, args, pushname, userSettings }) => {
    try {
        const settings = userSettings || global.CURRENT_BOT_SETTINGS || {};
        const botName = settings.botName || config.DEFAULT_BOT_NAME || "ＳＡＫＵＲＡ-ＭＤ";

        const selection = args[0];

        if (selection === "1") {
            let devMsg = `╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮
┃
┃  👨‍💻 𝐁𝐎𝐓 𝐃𝐄𝐕𝐄𝐋𝐎𝐏𝐄𝐑
┃
┃  👤 𝐍𝐚𝐦𝐞 : Eshan Perera and Kavinda Dhananjaya
┃  🛠️ 𝐏𝐫𝐨𝐣𝐞𝐜𝐭 : ＳＡＫＵＲＡ-ＭＤ
┃  🌍 𝐂𝐨𝐮𝐧𝐭𝐫𝐲 : ශ්‍රී ලංකා
┃
┃  🔗 𝐆𝐢𝐭𝐇𝐮𝐛 : 🤐
┃  💬 𝐖𝐡𝐚𝐭𝐬𝐀𝐩𝐩 :
┃  http://wa.me/+94710489158?text=*Hey__Eshuu / http://wa.me/+94741378096?text=*Hey_KAVIYA🤧
┃
╰━━━━━━━━━━━━━━━━━━━━━━

> 🌸 𝐂𝐫𝐞𝐚𝐭𝐞𝐝 𝐰𝐢𝐭𝐡 💗 𝐛𝐲 𝐄𝐬𝐡𝐚𝐧 𝐏𝐞𝐫𝐞𝐫𝐚`;
            return reply(devMsg);
        }

        if (selection === "2") {
            let featMsg = `╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮
┃
┃  ✨ 𝐀𝐋𝐋 𝐁𝐎𝐓 𝐅𝐄𝐀𝐓𝐔𝐑𝐄𝐒
┃
┃  🖼️ 𝐌𝐄𝐃𝐈𝐀
┃  ├─ Getdp
┃  ├─ Save Status
┃  └─ Unlock View Once Image
┃
┃  🎶 𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃
┃  ├─ Song
┃  ├─ YTmp4
┃  ├─ Facebook
┃  ├─ TikTok
┃  └─ Apk
┃
┃  🎨 𝐀𝐑𝐓𝐈𝐅𝐈𝐂𝐈𝐀𝐋 𝐈𝐍𝐓𝐄𝐋𝐋𝐈𝐆𝐄𝐍𝐂𝐄
┃  ├─ AI Image Gen
┃  └─ Remove Image BG
┃
┃  🛠️ 𝐓𝐎𝐎𝐋𝐒
┃  ├─ ToURL
┃  ├─ ToQR
┃  ├─ Ping
┃  ├─ Alive
┃  └─ To Sticker
┃
┃  🎮 𝐅𝐔𝐍
┃  ├─ Guess Game
┃  ├─ Tod Game
┃  └─ Funtext
┃
┃  ⚙️ 𝐀𝐃𝐌𝐈𝐍
┃  ├─ Group Settings
┃  ├─ Bot DB
┃  └─ Settings
┃
╰━━━━━━━━━━━━━━━━━━━━━━

🌷 සවිස්තරාත්මක ලැයිස්තුවට .menu ටයිප් කරන්න.

> 💗 𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐛𝐲 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃`;
            return reply(featMsg);
        }

        if (selection === "3") {
            let contactMsg = `╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮
┃
┃  📞 𝐂𝐎𝐍𝐓𝐀𝐂𝐓 𝐌𝐄
┃
┃  💗 ඔබට කිසියම් ගැටළුවක් ඇත්නම්
┃  පහත Link එක හරහා අපව සම්බන්ධ
┃  කරගන්න.
┃
┃  🌐 𝐎𝐟𝐟𝐢𝐜𝐢𝐚𝐥 𝐖𝐡𝐚𝐭𝐬𝐀𝐩𝐩 :
┃  http://wa.me/+94710489158?text=*Hey__Eshuu
┃
╰━━━━━━━━━━━━━━━━━━━━━━

> 🌸 𝐓𝐡𝐚𝐧𝐤 𝐘𝐨𝐮 ! 💗`;
            return reply(contactMsg);
        }

        let mainHelp = `╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮

       ✨ ${botName} ✨
        𝐒𝐔𝐏𝐏𝐎𝐑𝐓 𝐂𝐄𝐍𝐓𝐄𝐑

┃
┃  👋 ආයුබෝවන් *${pushname}*!
┃
┃  💗 ඔබට අවශ්‍ය සහය ලබා ගැනීමට
┃  පහත අංකය Reply කරන්න.
┃
┣━━━━━━━━━━━━━━━━━━━━
┃
┃  🌸 1. 𝐁𝐎𝐓 𝐃𝐄𝐕𝐄𝐋𝐎𝐏𝐄𝐑
┃
┃  🎀 2. 𝐀𝐋𝐋 𝐅𝐄𝐀𝐓𝐔𝐑𝐄𝐒
┃
┃  💌 3. 𝐂𝐎𝐍𝐓𝐀𝐂𝐓 𝐌𝐄
┃
┣━━━━━━━━━━━━━━━━━━━━
┃
┃  🌷 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃
┃  💗 𝐒𝐔𝐏𝐏𝐎𝐑𝐓 𝐒𝐘𝐒𝐓𝐄𝐌
┃
╰━━━━━━━━━━━━━━━━━━━━━━

> 🌸 𝐓𝐡𝐚𝐧𝐤 𝐘𝐨𝐮 𝐅𝐨𝐫 𝐔𝐬𝐢𝐧𝐠 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 💗`;

        let imageToDisplay;
        if (settings.botImage && settings.botImage !== "null" && settings.botImage.startsWith("http")) {
            imageToDisplay = { url: settings.botImage };
        } else {
            imageToDisplay = cachedHelpImage || { url: HELP_IMG_URL };
        }

        const sentHelp = await zanta.sendMessage(from, {
            image: imageToDisplay,
            caption: mainHelp
        }, { quoted: mek });

        lastHelpMessage.set(from, sentHelp.key.id);

    } catch (e) {
        console.log(e);
        reply("╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮\n┃\n┃  ❌ 𝐄𝐑𝐑𝐎𝐑 : " + e.message + "\n┃\n╰━━━━━━━━━━━━━━━━━━━━━━");
    }
});

module.exports = { lastHelpMessage };
