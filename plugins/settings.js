const { cmd } = require("../command");
const { updateSetting } = require("./bot_db");
const config = require("../config");

const DEFAULT_IMG = config.ALIVE_IMG || "https://up6.cc/2026/11/179586839328651.jpeg";

const lastSettingsMessage = new Map();
const lastSecurityMessage = new Map();

cmd({
    pattern: "settings",
    alias: ["set", "dashboard", "status"],
    desc: "Display and edit bot settings via reply.",
    category: "main",
    react: "🌸",
    filename: __filename,
}, async (zanta, mek, m, { from, reply, sender, isOwner, prefix, userSettings }) => {

    const allowedNumbers = require("../config").ALLOWED_NUMBERS;

    const senderNumber = sender.split("@")[0].replace(/[^\d]/g, "");
    const isAllowed = allowedNumbers.includes(senderNumber) || isOwner;

    if (!isAllowed) {
        return reply("╭━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━╮\n\n🚫 *𝐀𝐂𝐂𝐄𝐒𝐒 𝐃𝐄𝐍𝐈𝐄𝐃!*\n\nමෙම Dashboard එක භාවිතා කළ හැක්කේ බොට් අයිතිකරුට හෝ විශේෂ අවසර ලත් පරිශීලකයින්ට පමණි.\n\n╰━━━━━━━━━━━━━━━━━━╯");
    }

    const settings = userSettings || global.BOT_SESSIONS_CONFIG[senderNumber] || {};
    const botName = settings.botName || config.DEFAULT_BOT_NAME || "ＳＡＫＵＲＡ-ＭＤ";
    const ownerName = settings.ownerName || config.DEFAULT_OWNER_NAME || "Owner";
    const botPrefix = settings.prefix || prefix || ".";
    const webPass = settings.password === 'not_set' ? "Not Set ❌" : "Set ✅";
    const workType = (settings.workType || "public").toUpperCase();

    const botImageStatus = (settings.botImage && settings.botImage !== "null") ? "Updated ✅" : "Default 🖼️";
    const displayImg = (settings.botImage && settings.botImage !== "null") ? settings.botImage : DEFAULT_IMG;

    let statusText = `✦ ━━🌸 𝐒𝐀𝐊𝐔𝐑𝐀 𝐌𝐃 ━━✦
 𝐒 𝐄 𝐓 𝐓 𝐈 𝐍 𝐆 𝐒   𝐂 𝐄 𝐍 𝐓 𝐄 𝐑

╭──〔 🌷 𝐌𝐀𝐈𝐍 𝐏𝐑𝐎𝐅𝐈𝐋𝐄 〕──╮
│
│  🤖 𝐁𝐨𝐭       : ${botName}
│  👤 𝐎𝐰𝐧𝐞𝐫     : ${ownerName}
│  ⚡ 𝐏𝐫𝐞𝐟𝐢𝐱    : [ ${botPrefix} ]
│  🌐 𝐖𝐨𝐫𝐤 𝐌𝐨𝐝𝐞 : ${workType}
│  🔐 𝐖𝐞𝐛 𝐏𝐚𝐬𝐬  : ${webPass}
│  🖼️ 𝐁𝐨𝐭 𝐈𝐦𝐚𝐠𝐞 : ${botImageStatus}
│
╰━━━━━━━━━━━━━━━━━╯

╭〔 💗 𝐀𝐔𝐓𝐎 𝐅𝐄𝐀𝐓𝐔𝐑𝐄𝐒 〕╮
│
│ 01 ✦ 🚀 Always Online
│ 02 ✦ 📩 Auto Read
│ 03 ✦ ⌨️ Auto Typing
│ 04 ✦ 👁️ Status Seen
│ 05 ✦ 💞 Status React
│ 06 ✦ 📑 Read Cmd
│ 07 ✦ 🎙️ Recording Voice
│ 08 ✦ 🤖 Auto Reply
│ 09 ✦ 🔔 Connect Msg
│ 10 ✦ 🔘 Buttons
│ 11 ✦ 🎵 Voice Reply
│ 12 ✦ 🛡️ Anti-Delete
│ 13 ✦ ⚡ Auto React
│ 14 ✦ 🔒 Group Security
│
╰━━━━━━━━━━━━━━━━━╯

╭─〔 🎀 𝐐𝐔𝐈𝐂𝐊 𝐂𝐎𝐍𝐓𝐑𝐎𝐋 〕─╮
│
│  ✧ Reply to this settings message
│  ✧ Send NUMBER + VALUE
│
│  Example:
│     10 on   → Enable Buttons
│     10 off  → Disable Buttons
│
╰━━━━━━━━━━━━━━━╯

> 🌸 𝐏𝐀𝐍𝐃𝐀 𝐇𝐎𝐋𝐃𝐈𝐍𝐆'𝐒 (𝐏𝐕𝐓) 𝐋𝐓𝐃
> 🌸 𝐊𝐀𝐕𝐈𝐘𝐀 𝐃𝐄𝐕 </>
> _Crafted for the SAKURA experience_`;

    const sentMsg = await zanta.sendMessage(from, {
        image: { url: displayImg },
        caption: statusText
    }, { quoted: mek });

    lastSettingsMessage.set(from, sentMsg.key.id);

    setTimeout(() => {
        if (lastSettingsMessage.get(from) === sentMsg.key.id) {
            lastSettingsMessage.delete(from);
        }
    }, 30 * 60 * 1000);
});

module.exports = { lastSettingsMessage, lastSecurityMessage };
