const { cmd } = require("../command");
const os = require('os');
const { runtime } = require('../lib/functions');
const config = require("../config");
const axios = require('axios');

const STATUS_IMAGE_URL = config.ALIVE_IMG || "https://up6.cc/2026/11/179586839328651.jpeg";

let cachedStatusImage = null;

async function preLoadStatusImage() {
    try {
        const response = await axios.get(STATUS_IMAGE_URL, { responseType: 'arraybuffer' });
        cachedStatusImage = Buffer.from(response.data);
        console.log("🌸 [CACHE] System status image pre-loaded.");
    } catch (e) {
        console.error("🥀 [CACHE] Failed to pre-load system image:", e.message);
        cachedStatusImage = null;
    }
}

preLoadStatusImage();

function bytesToSize(bytes) {
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    if (bytes === 0) return '0 Byte';
    const i = parseInt(Math.floor(Math.log(bytes) / Math.log(1024)));
    return (bytes / Math.pow(1024, i)).toFixed(2) + ' ' + sizes[i];
}

cmd({
    pattern: "system",
    alias: ["status", "info"],
    react: "🌸",
    desc: "Check bot speed and system status.",
    category: "main",
    filename: __filename,
},
async (zanta, mek, m, { from, userSettings }) => {
    try {
        const startTime = Date.now();
        const settings = userSettings || global.CURRENT_BOT_SETTINGS || {};
        const botName = settings.botName || config.DEFAULT_BOT_NAME || "ＳＡＫＵＲＡ-ＭＤ";

        const loadingMsg = await zanta.sendMessage(from, { text: "🌸 *𝐂𝐡𝐞𝐜𝐤𝐢𝐧𝐠 𝐒𝐲𝐬𝐭𝐞𝐦 𝐒𝐭𝐚𝐭𝐮𝐬...* 💗" }, { quoted: mek });

        const memoryUsage = process.memoryUsage();
        const latency = Date.now() - startTime;

        const statusMessage = `
╭━━━〔 🌸 ${botName} 〕━━━╮

🚀 *𝐒𝐘𝐒𝐓𝐄𝐌 𝐈𝐍𝐅𝐎*

⚡ *𝐋𝐀𝐓𝐄𝐍𝐂𝐘:* ${latency} ms
🕒 *𝐔𝐏𝐓𝐈𝐌𝐄:* ${runtime(process.uptime())}

╭━━〔 💻 𝐏𝐑𝐎𝐂𝐄𝐒𝐒 𝐑𝐄𝐒𝐎𝐔𝐑𝐂𝐄𝐒 〕━━

🧠 *𝐓𝐨𝐭𝐚𝐥 𝐌𝐞𝐦𝐨𝐫𝐲:* ${bytesToSize(memoryUsage.rss)}
📦 *𝐇𝐞𝐚𝐩 𝐔𝐬𝐞𝐝:* ${bytesToSize(memoryUsage.heapUsed)}
🏛️ *𝐏𝐥𝐚𝐭𝐟𝐨𝐫𝐦:* ${os.platform()} (${os.arch()})

╰━━━━━━━━━━━━━━━━━━╯

> 🌷 *© ${botName} 𝐒𝐓𝐀𝐓𝐔𝐒 𝐑𝐄𝐏𝐎𝐑𝐓* 💗`.trim();

        let imageToDisplay;
        if (settings.botImage && settings.botImage !== "null" && settings.botImage.startsWith("http")) {
            imageToDisplay = { url: settings.botImage };
        } else {
            imageToDisplay = cachedStatusImage || { url: STATUS_IMAGE_URL };
        }

        await zanta.sendMessage(from, {
            image: imageToDisplay,
            caption: statusMessage
        }, { quoted: mek });

        await zanta.sendMessage(from, { delete: loadingMsg.key });

    } catch (e) {
        console.error("[PING ERROR]", e);
    }
});