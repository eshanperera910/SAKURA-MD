const { cmd } = require("../command");
const axios = require('axios');
const config = require('../config');

const STYLE = {
    line: "╭━━━〔 🧚‍♂️ 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 🧚‍♂️ 〕━━━╮",
    bottom: "╰━━━━━━━━━━━━━━━━━━╯",
    powered: "✦ 𝐏𝐎𝐖𝐄𝐑𝐄𝐃 𝐁𝐘 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 💗"
};

// APK DOWNLOADER
cmd(
  {
    pattern: "apk",
    alias: ["android", "app"],
    react: "💗",
    desc: "Download your favourite apk",
    category: "download",
    filename: __filename,
  },
  async (test, mek, m, { q, reply, from }) => {
    try {
      if (!q) return reply("❌ *𝐀𝐏𝐊 𝐍𝐀𝐌𝐄 𝐌𝐈𝐒𝐒𝐈𝐍𝐆!*\n\n> 🌸 Please enter an application name.");

      await test.sendMessage(from, { react: { text: "⏳", key: mek.key } });

      const apiUrl = `http://ws75.aptoide.com/api/7/apps/search/query=${encodeURIComponent(q)}/limit=1`;
      const { data } = await axios.get(apiUrl);

      if (!data?.datalist?.list?.length) {
        return reply("⚠️ *𝐍𝐎 𝐀𝐏𝐏 𝐅𝐎𝐔𝐍𝐃!*\n\n> 🦋 Try another application name.");
      }

      const app = data.datalist.list[0];
      const appSize = (app.size / 1048576).toFixed(2);

      if (parseFloat(appSize) > 600) {
        return reply(`🚫 *𝐅𝐈𝐋𝐄 𝐓𝐎𝐎 𝐋𝐀𝐑𝐆𝐄!*\n\n> 📦 Size: ${appSize} MB\n> ⚠️ Maximum: 600 MB`);
      }

      const caption = `${STYLE.line}

       💗 *𝐀𝐏𝐊 𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃𝐄𝐑* 💗

╭──────────────────
│
│  📱 *𝐀𝐏𝐏 𝐍𝐀𝐌𝐄*
│  ↳ ${app.name}
│
│  🆔 *𝐏𝐀𝐂𝐊𝐀𝐆𝐄*
│  ↳ ${app.package}
│
│  📦 *𝐅𝐈𝐋𝐄 𝐒𝐈𝐙𝐄*
│  ↳ ${appSize} MB
│
│  👨‍💻 *𝐃𝐄𝐕𝐄𝐋𝐎𝐏𝐄𝐑*
│  ↳ ${app.developer.name}
│
╰──────────────────

${STYLE.powered}`;

      await test.sendMessage(
        from,
        { image: { url: app.icon }, caption },
        { quoted: mek }
      );

      const downloadUrl = app.file.path_alt || app.file.path;

      const response = await axios({
        method: "get",
        url: downloadUrl,
        responseType: "stream",
      });

      await test.sendMessage(
        from,
        {
          document: { stream: response.data },
          fileName: `${app.name}.apk`,
          mimetype: "application/vnd.android.package-archive",
          contentLength: app.size
        },
        { quoted: mek }
      );

      await test.sendMessage(from, { react: { text: "✅", key: mek.key } });

    } catch (err) {
      console.error("❌ APK Downloader Error:", err);
      reply("❌ *𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃 𝐅𝐀𝐈𝐋𝐄𝐃!*\n\n> 🌸 Server busy or an error occurred.");
    }
  }
);


// TIKTOK API
async function getTikTok(url) {
    const res = await axios.get("https://www.tikwm.com/api/", {
        params: { url, hd: 1 },
        timeout: 25000
    });
    const d = res.data?.data;
    if (!d) throw new Error("Video not found, private or removed.");
    return d;
}


// TIKTOK DOWNLOADER
cmd({
    pattern: "tiktok",
    alias: ["ttdl", "tt"],
    react: "🦋",
    desc: "TikTok video / photo downloader without watermark.",
    category: "download",
    filename: __filename
}, async (zanta, mek, m, { from, reply, q, userSettings }) => {
    try {
        const link = (q || "").trim().split(/\s+/)[0];
        if (!link || !link.includes("tiktok.com"))
            return reply("❌ *𝐈𝐍𝐕𝐀𝐋𝐈𝐃 𝐓𝐈𝐊𝐓𝐎𝐊 𝐋𝐈𝐍𝐊!*\n\n> 🌸 Please provide a valid TikTok URL.");

        const loading = await zanta.sendMessage(from, {
            text: "╭━━━〔 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 🧚‍♂️💗 〕━━━╮\n\n   ⏳ *𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃𝐈𝐍𝐆...*\n\n╰━━━━━━━━━━━━━━━━━━╯"
        }, { quoted: mek });

        const d = await getTikTok(link);

        const settings = userSettings || global.CURRENT_BOT_SETTINGS || {};
        const botName = settings.botName || config.DEFAULT_BOT_NAME || "SAKURA-MD";

        const caption = `╭━━━〔 🌸 𝐓𝐈𝐊𝐓𝐎𝐊 〕━━━╮

👤 *𝐂𝐑𝐄𝐀𝐓𝐎𝐑*
↳ ${d.author?.unique_id || "-"}

📝 *𝐓𝐈𝐓𝐋𝐄*
↳ ${d.title || "TikTok"}

╭──────────────────
│ ▶️ *𝐕𝐈𝐄𝐖𝐒:* ${d.play_count ?? "-"}
│ ❤️ *𝐋𝐈𝐊𝐄𝐒:* ${d.digg_count ?? "-"}
│ 💬 *𝐂𝐎𝐌𝐌𝐄𝐍𝐓𝐒:* ${d.comment_count ?? "-"}
╰──────────────────

${STYLE.powered}`;

        if (Array.isArray(d.images) && d.images.length) {
            for (const [i, img] of d.images.slice(0, 10).entries()) {
                await zanta.sendMessage(
                    from,
                    { image: { url: img }, caption: i === 0 ? caption : "" },
                    { quoted: mek }
                );
            }
        } else {
            try {
                await zanta.sendMessage(
                    from,
                    { video: { url: d.hdplay || d.play }, mimetype: "video/mp4", caption },
                    { quoted: mek }
                );
            } catch (e) {
                await zanta.sendMessage(
                    from,
                    { video: { url: d.play }, mimetype: "video/mp4", caption },
                    { quoted: mek }
                );
            }
        }

        await zanta.sendMessage(from, {
            text: "💗 *𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃 𝐂𝐎𝐌𝐏𝐋𝐄𝐓𝐄𝐃!*",
            edit: loading.key
        });

    } catch (e) {
        reply(`❌ *𝐓𝐈𝐊𝐓𝐎𝐊 𝐄𝐑𝐑𝐎𝐑!*\n\n> ${e.message}`);
    }
});


// TIKTOK AUDIO DOWNLOADER
cmd({
    pattern: "tiktokaudio",
    alias: ["ttmp3", "tta"],
    react: "🎧",
    desc: "Download the sound of a TikTok video.",
    category: "download",
    filename: __filename
}, async (zanta, mek, m, { from, reply, q }) => {
    try {
        const link = (q || "").trim().split(/\s+/)[0];

        if (!link || !link.includes("tiktok.com"))
            return reply("❌ *𝐈𝐍𝐕𝐀𝐋𝐈𝐃 𝐓𝐈𝐊𝐓𝐎𝐊 𝐋𝐈𝐍𝐊!*");

        const d = await getTikTok(link);

        if (!d.music)
            return reply("⚠️ *𝐀𝐔𝐃𝐈𝐎 𝐍𝐎𝐓 𝐅𝐎𝐔𝐍𝐃!*");

        await zanta.sendMessage(
            from,
            {
                audio: { url: d.music },
                mimetype: "audio/mpeg"
            },
            { quoted: mek }
        );

        await zanta.sendMessage(from, {
            text: "╭━━━〔 🎵 𝐒𝐀𝐊𝐔𝐑𝐀 〕━━━╮\n\n   💗 *𝐀𝐔𝐃𝐈𝐎 𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃𝐄𝐃!*\n\n╰━━━━━━━━━━━━━━━━━━╯"
        });

    } catch (e) {
        reply(`❌ *𝐀𝐔𝐃𝐈𝐎 𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃 𝐅𝐀𝐈𝐋𝐄𝐃!*\n\n> ${e.message}`);
    }
});