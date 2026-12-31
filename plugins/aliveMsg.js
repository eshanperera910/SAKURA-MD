function getAliveMessage() {
    const now = new Date();
    const date = now.toLocaleDateString('en-GB');
    const time = now.toLocaleTimeString('en-GB', { hour12: false });

    return `〔 💗 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 💗 〕

╭━━〔 🌸 𝐇𝐄𝐋𝐋𝐎 〕━━╮
│
│  💞 Hey... I'm *${'{BOT_NAME}'}* 
│  ✨ Your lovely Assistant
│  🦋 Always active!
│
╰━━━━━━━━━━━━╯

╭━━〔 🕰️ 𝐁𝐎𝐓 𝐈𝐍𝐅𝐎 〕━━╮
│
│  📅 𝐃𝐀𝐓𝐄 ➜ ${date}
│  ⏰ 𝐓𝐈𝐌𝐄 ➜ ${time}
│  📱 𝐎𝐖𝐍𝐄𝐑 ➜ ${'{OWNER_NUMBER}'}
│  ⚡ 𝐏𝐑𝐄𝐅𝐈𝐗 ➜ ${'{PREFIX}'}
│
╰━━━━━━━━━━━━╯
     ✦ 𝐏𝐎𝐖𝐄𝐑𝐄𝐃 𝐁𝐘
  Pᴀɴᴅᴀ Hᴏʟᴅɪɴɢ'ꜱ (  Pᴠᴛ )  Lᴛᴅ 

╰━━━━━━━━━━━━━━━╯`;
}

module.exports = { getAliveMessage };
