const { cmd } = require("../command");
const { updateSetting } = require("./bot_db");

const SITE_URL = (process.env.SITE_URL || "https://sakura-md.up.railway.app").replace(/\/+$/, "");

cmd({
    pattern: "webpass",
    desc: "Set your personal website settings password.",
    category: "main",
    react: "🔐",
    filename: __filename,
}, async (zanta, mek, m, { reply }) => {
    if (!mek?.key?.fromMe) {
        return reply("🔒 Please set your web password from your own connected WhatsApp account.");
    }

    const body = mek.message?.conversation ||
        mek.message?.extendedTextMessage?.text ||
        mek.message?.imageMessage?.caption ||
        mek.message?.videoMessage?.caption || "";
    const password = String(body).trim().split(/\s+/).slice(1).join(" ");

    if (password.length < 4 || password.length > 40) {
        return reply("⚠️ Usage: *.webpass YourPassword*\nPassword must contain 4-40 characters.");
    }

    const number = String(zanta?.user?.id || "").split(":")[0].split("@")[0].replace(/\D/g, "");
    if (number.length < 9) return reply("❌ Could not identify this connected WhatsApp number.");

    const saved = await updateSetting(number, "password", password);
    if (!saved) return reply("❌ Could not save your web password. Please try again.");

    return reply("✅ *WEB SETTINGS PASSWORD SAVED*\n\n🌐 Website: " + SITE_URL + "/login\n👤 Login number: " + number + "\n\n🔐 Password saved. Do not share it with anyone.");
});
