const { cmd } = require('../command');
const config = require('../config');
const aliveMsg = require('./aliveMsg');
const axios = require('axios');

const CHANNEL_JID = "120363415425599923@newsletter";

let cachedAliveImage = null;

async function preLoadAliveImage() {
    try {
        const imageUrl = config.ALIVE_IMG || "https://up6.cc/2026/12/179612144174921.jpg";
        const response = await axios.get(imageUrl, { responseType: 'arraybuffer' });
        cachedAliveImage = Buffer.from(response.data);
        console.log("✅ [CACHE] Alive image pre-loaded successfully.");
    } catch (e) {
        console.error("❌ [CACHE] Failed to pre-load alive image:", e.message);
        cachedAliveImage = null;
    }
}

preLoadAliveImage();

const newsletterContext = {
    forwardingScore: 999,
    isForwarded: true,
    forwardedNewsletterMessageInfo: {
        newsletterJid: CHANNEL_JID,
        serverMessageId: 100,
        newsletterName: "𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 🧚‍♂️💗"
    }
};

// Use the same native WhatsApp list-message structure as the main menu.
async function sendAliveWithList(zanta, from, mek, image, caption, botName, prefix) {
    return zanta.sendMessage(from, {
        image,
        caption: caption + "\n\n🌸 Select an action from the list below.",
        footer: `© ${botName} - SAKURA-MD`,
        buttons: [{
            text: "🌸 SELECT ACTION",
            sections: [{
                title: "🌸 SAKURA-MD QUICK ACTIONS",
                rows: [
                    { header: "", title: "🧚‍♂️ PING", description: "Check bot response speed", id: prefix + "ping" },
                    { header: "", title: "📜 MENU", description: "View all bot categories", id: prefix + "menu" },
                    { header: "", title: "🐥 SETTINGS", description: "Open bot settings", id: prefix + "settings" },
                    { header: "", title: "🎀 HELP", description: "Open support centre", id: prefix + "help" }
                ]
            }]
        }],
        contextInfo: newsletterContext
    }, { quoted: mek });
}

cmd({
    pattern: "alive",
    react: "🥰",
    desc: "Check if the bot is online.",
    category: "main",
    filename: __filename
},
async (zanta, mek, m, { from, reply, userSettings }) => {
    try {
        const settings = userSettings || global.CURRENT_BOT_SETTINGS || {};
        const botName = settings.botName || config.DEFAULT_BOT_NAME || "ＳＡＫＵＲＡ-ＭＤ";
        const prefix = settings.prefix || config.DEFAULT_PREFIX || ".";
        const isButtonsOn = settings.buttons === true || String(settings.buttons).toLowerCase() === 'true';

        const finalMsg = aliveMsg.getAliveMessage()
            .replace(/{BOT_NAME}/g, botName)
            .replace(/{OWNER_NUMBER}/g, config.OWNER_NUMBER)
            .replace(/{PREFIX}/g, prefix);

        // Voice is optional; a voice failure must never prevent the alive reply.
        const aliveVoiceUrl = process.env.ALIVE_VOICE_URL;
        if (aliveVoiceUrl) {
            try {
                const vResponse = await axios.get(aliveVoiceUrl, {
                    responseType: 'arraybuffer',
                    timeout: 15000,
                    validateStatus: status => status >= 200 && status < 300
                });
                const vBuffer = Buffer.from(vResponse.data);
                if (!vBuffer.length) throw new Error("Alive voice file is empty");

                await zanta.sendMessage(from, {
                    audio: vBuffer,
                    mimetype: 'audio/mpeg',
                    ptt: false,
                    fileName: 'Alive.mp3'
                }, { quoted: mek });
            } catch (voiceError) {
                console.error("[ALIVE VOICE ERROR]", voiceError.message);
            }
        }

        let imageToDisplay;
        if (settings.botImage && settings.botImage !== "null" && settings.botImage.startsWith("http")) {
            imageToDisplay = { url: settings.botImage };
        } else {
            imageToDisplay = cachedAliveImage || { url: config.ALIVE_IMG };
        }

        if (isButtonsOn) {
            try {
                return await sendAliveWithList(
                    zanta, from, mek, imageToDisplay, finalMsg, botName, prefix
                );
            } catch (buttonError) {
                console.error("[ALIVE LIST ERROR]", buttonError?.stack || buttonError);
            }
        }

        // Keep the plain image reply as a fallback when list buttons are disabled
        // or unsupported by the active WhatsApp/Baileys version.
        try {
            return await zanta.sendMessage(from, {
                image: imageToDisplay,
                caption: finalMsg,
                contextInfo: newsletterContext
            }, { quoted: mek });
        } catch (imageError) {
            console.error("[ALIVE IMAGE ERROR]", imageError?.stack || imageError);
            return await zanta.sendMessage(from, {
                text: finalMsg + "\n\n🌸 SAKURA-MD is online.",
                contextInfo: newsletterContext
            }, { quoted: mek });
        }

    } catch (e) {
        console.error("[ALIVE ERROR]", e);
        reply(`❌ Error: ${e.message}`);
    }
});
