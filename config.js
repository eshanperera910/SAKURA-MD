const fs = require('fs');
if (fs.existsSync('config.env')) require('dotenv').config({ path: './config.env' });

function convertToBool(text, fault = 'true') {
    return text === fault ? true : false;
}

module.exports = {
    OWNER_NUMBER: process.env.OWNER_NUMBER || "Eshan Perera",

    MONGO_URI: process.env.MONGO_URI || "mongodb+srv://hecokat596_db_user:tkL8v3ZV196HtCyX@cluster0.07rjdvl.mongodb.net",

    ALLOWED_NUMBERS: (process.env.ALLOWED_NUMBERS || process.env.OWNER_NUMBER || "94711858700")
        .split(",").map(n => n.replace(/[^\d]/g, "")).filter(Boolean),

    DEFAULT_BOT_NAME: process.env.DEFAULT_BOT_NAME || "𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃",
    DEFAULT_OWNER_NAME: process.env.DEFAULT_OWNER_NAME || "Eshan Perera",
    DEFAULT_PREFIX: process.env.DEFAULT_PREFIX || ".",

    ALIVE_IMG: process.env.ALIVE_IMG || "https://up6.cc/2026/12/179874138758221.jpeg",
    MENU_IMG: process.env.MENU_IMG || "https://up6.cc/2026/12/179874141438331.jpeg",

    AUTO_READ: process.env.AUTO_READ || "false",
    AUTO_TYPING: process.env.AUTO_TYPING || "false",
    AUTO_STATUS_SEEN: process.env.AUTO_STATUS_SEEN || "false",
    ALWAYS_ONLINE: process.env.ALWAYS_ONLINE || "false",
    READ_CMD: process.env.READ_CMD || "false",
    AUTO_VOICE: process.env.AUTO_VOICE || "false",
};
