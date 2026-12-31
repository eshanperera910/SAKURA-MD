const { cmd } = require("../command");
const axios = require("axios");

const CHANNEL_JID = "120363433200245421@newsletter";
const cooldowns = new Map();
const PAIR_IMAGE = "https://up6.cc/2026/11/179604551769721.png";

cmd({
    pattern: "pair",
    alias: ["code", "login"],
    react: "🌸",
    desc: "Get ＳＡＫＵＲＡ-ＭＤ pair code (Auto-copy format).",
    category: "main",
    filename: __filename
}, async (bot, mek, m, { from, q, reply, userSettings }) => {
    try {
        if (!q) return reply("🌸 *කරුණාකර ඔබගේ Phone Number එක ලබා දෙන්න.* 💗\n\n🎀 *Example:* .pair 947xxxxxxxx");

        let phoneNumber = q.replace(/[^0-9]/g, '');

        if (cooldowns.has(phoneNumber)) {
            return reply("⏳ *𝐖𝐚𝐢𝐭 𝐚 𝐌𝐨𝐦𝐞𝐧𝐭!* 🌷\n\nඔබගේ Request එක දැනටමත් ක්‍රියාත්මකයි.");
        }

        await bot.sendMessage(from, { react: { text: '⏳', key: mek.key } });

        cooldowns.set(phoneNumber, Date.now());
        setTimeout(() => cooldowns.delete(phoneNumber), 40000);

        const pairUrl = `http://127.0.0.1:${process.env.PORT || 5000}/code?number=${phoneNumber}`;
        const response = await axios.get(pairUrl, { timeout: 30000 });

        if (response.data && response.data.code) {
            const pairCode = response.data.code;

            let mainMsg = `╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐏𝐀𝐈𝐑 〕━━━╮\n\n` +
                          `👤 *𝐍𝐔𝐌𝐁𝐄𝐑:* ${phoneNumber}\n` +
                          `🔑 *𝐒𝐓𝐀𝐓𝐔𝐒:* Generated Successfully 💗\n\n` +
                          `╰━━━━━━━━━━━━━━━━━━╯\n` +
                          `> 🌷 𝐏ᴏᴡᴇʀᴇᴅ ʙʏ 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃`;

            const contextInfo = {
                forwardingScore: 999,
                isForwarded: true,
                forwardedNewsletterMessageInfo: {
                    newsletterJid: CHANNEL_JID,
                    serverMessageId: 100,
                    newsletterName: "𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 🌸💗"
                }
            };

            await bot.sendMessage(from, {
                image: { url: PAIR_IMAGE },
                caption: mainMsg,
                contextInfo
            }, { quoted: mek });

            await bot.sendMessage(from, { text: `${pairCode}` });

            await bot.sendMessage(from, { react: { text: '🌸', key: mek.key } });

        } else {
            throw new Error("Invalid response");
        }

    } catch (e) {
        cooldowns.delete(phoneNumber);
        console.error("Pair Error:", e.message);
        reply("🥀 *Error:* සර්වර් එකෙන් කෝඩ් එක ලබාගත නොහැකි විය. පසුව උත්සාහ කරන්න.");
    }
});