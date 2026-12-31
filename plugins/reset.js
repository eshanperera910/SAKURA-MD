const { cmd } = require("../command");
const { updateSetting } = require("./bot_db");
const config = require("../config");

cmd({
    pattern: "reset",
    desc: "Reset your bot settings to default.",
    category: "main",
    react: "🌸",
    filename: __filename,
}, async (zanta, mek, m, { from, reply, sender, isOwner }) => {

    try {
        const botNumber = zanta.user.id.split(":")[0].split("@")[0];

        const senderNumber = sender.split("@")[0].replace(/[^\d]/g, "");
        if (!isOwner && senderNumber !== botNumber) {
            return reply("🚫 *𝐀𝐂𝐂𝐄𝐒𝐒 𝐃𝐄𝐍𝐈𝐄𝐃!* 🥀\n\nමෙම Command එක භාවිතා කළ හැක්කේ Bot හිමිකරුට පමණි.");
        }

        const defaultSettings = {
            botName: config.DEFAULT_BOT_NAME || "ＳＡＫＵＲＡ-ＭＤ",
            ownerName: config.DEFAULT_OWNER_NAME || "Owner",
            prefix: config.DEFAULT_PREFIX || ".",
            workType: "public",
            password: "not_set",
            botImage: "null",
            alwaysOnline: "false",
            autoRead: "false",
            autoTyping: "false",
            autoStatusSeen: "true",
            autoStatusReact: "true",
            readCmd: "false",
            autoVoice: "false",
            autoReply: "false",
            connectionMsg: "true",
            buttons: "true",
            autoVoiceReply: "false",
            antidelete: "false",
            autoReact: "false",
            badWords: "false",
            antiLink: "false",
            antiCmd: "false",
            antiBot: "false"
        };

        const success = await updateSetting(botNumber, defaultSettings);

        if (success) {
            if (global.BOT_SESSIONS_CONFIG) {
                global.BOT_SESSIONS_CONFIG[botNumber] = {
                    ...global.BOT_SESSIONS_CONFIG[botNumber],
                    ...defaultSettings
                };
            }

            await zanta.sendPresenceUpdate("unavailable");

            return reply(`╭━━━〔 🌸 𝐒𝐄𝐓𝐓𝐈𝐍𝐆𝐒 𝐑𝐄𝐒𝐄𝐓 〕━━━╮\n\n` +
                         `✅ *𝐒𝐔𝐂𝐂𝐄𝐒𝐒𝐅𝐔𝐋𝐋𝐘 𝐑𝐄𝐒𝐄𝐓!*\n\n` +
                         `🆔 *𝐁𝐎𝐓 𝐈𝐃:* ${botNumber}\n\n` +
                         `🌷 සියලුම Settings සාර්ථකව මුල් තත්ත්වයට පත් කරන ලදී.\n\n` +
                         `╰━━━━━━━━━━━━━━━━━━╯\n` +
                         `> 💗 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃`);
        } else {
            return reply("🥀 *𝐅𝐀𝐈𝐋𝐄𝐃!*\n\nSettings Reset කිරීමට නොහැකි විය.");
        }

    } catch (error) {
        console.error("Reset Command Error:", error);
        return reply("❌ *𝐄𝐑𝐑𝐎𝐑:* පද්ධතියේ දෝෂයක් පවතී.");
    }
});