const fs = require('fs');
if (fs.existsSync('config.env')) require('dotenv').config({ path: './config.env' });

function convertToBool(text, fault = 'true') {
    return text === fault ? true : false;
}

module.exports = {
    OWNER_NUMBER: process.env.OWNER_NUMBER || "Eshan Perera And Kavinda Dhananjaya",

    MONGO_URI: process.env.MONGO_URI || "mongodb+srv://kaviyamini3_db_user:5pU0tXhbGExdGn2e@sakura-md.e91domo.mongodb.net/SAKURA-MD?retryWrites=true&w=majority",

    ALLOWED_NUMBERS: (process.env.ALLOWED_NUMBERS || process.env.OWNER_NUMBER || "94711858700,94741378096")
        .split(",").map(n => n.replace(/[^\d]/g, "")).filter(Boolean),

    DEFAULT_BOT_NAME: process.env.DEFAULT_BOT_NAME || "𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃",
    DEFAULT_OWNER_NAME: process.env.DEFAULT_OWNER_NAME || "Eshan Perera And Kavinda Dhananjaya",
    DEFAULT_PREFIX: process.env.DEFAULT_PREFIX || ".",

    ALIVE_IMG: process.env.ALIVE_IMG || "https://up6.cc/2026/12/17987445139931.jpeg",
    MENU_IMG: process.env.MENU_IMG || "https://up6.cc/2026/12/179874550930941.jpeg",

    AUTO_READ: process.env.AUTO_READ || "false",
    AUTO_TYPING: process.env.AUTO_TYPING || "false",
    AUTO_STATUS_SEEN: process.env.AUTO_STATUS_SEEN || "false",
    ALWAYS_ONLINE: process.env.ALWAYS_ONLINE || "false",
    READ_CMD: process.env.READ_CMD || "false",
    AUTO_VOICE: process.env.AUTO_VOICE || "false",
};
