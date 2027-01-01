const gis = require("g-i-s");
const { cmd } = require("../command");
const { translate } = require("@vitalets/google-translate-api");
const config = require("../config");
const axios = require("axios");

cmd(
    {
        pattern: "jid",
        alias: ["myid", "userjid"],
        react: "🌸",
        category: "main",
        filename: __filename,
    },
    async (zanta, mek, m, { from, sender, isGroup, userSettings }) => {
        try {
            const settings = userSettings || global.CURRENT_BOT_SETTINGS || {};
            const botName =
                settings.botName || config.DEFAULT_BOT_NAME || "ＳＡＫＵＲＡ-ＭＤ";

            let targetJid;
            let contextMsg = "";

            if (m.quoted) {
                if (
                    m.quoted.contextInfo &&
                    m.quoted.contextInfo.forwardingScore > 0
                ) {
                    targetJid =
                        m.quoted.contextInfo.remoteJid ||
                        m.quoted.contextInfo.participant;
                    contextMsg = "🌷 *𝐅𝐨𝐫𝐰𝐚𝐫𝐝𝐞𝐝 𝐒𝐨𝐮𝐫𝐜𝐞 𝐉𝐈𝐃*";
                }
                else {
                    targetJid = m.quoted.sender;
                    contextMsg = "👤 *𝐐𝐮𝐨𝐭𝐞𝐝 𝐔𝐬𝐞𝐫 𝐉𝐈𝐃*";
                }
            }
            else {
                targetJid = from;
                contextMsg = isGroup
                    ? "🏢 *𝐂𝐮𝐫𝐫𝐞𝐧𝐭 𝐆𝐫𝐨𝐮𝐩 𝐉𝐈𝐃*"
                    : "👤 *𝐂𝐮𝐫𝐫𝐞𝐧𝐭 𝐂𝐡𝐚𝐭 𝐉𝐈𝐃*";
            }

            let jidMsg = `╭━━━〔 🌸 𝐉𝐈𝐃 𝐈𝐍𝐅𝐎𝐑𝐌𝐀𝐓𝐈𝐎𝐍 〕━━━╮\n\n`;
            jidMsg += `${contextMsg}:\n🎫 \`${targetJid}\`\n`;

            if (isGroup || m.quoted) {
                jidMsg += `\n👤 *𝐘𝐨𝐮𝐫 𝐉𝐈𝐃:*\n🎫 \`${sender}\`\n`;
            }

            jidMsg += `\n╰━━━━━━━━━━━━━━━━━━╯\n> 🌸 *© ${botName}* 💗`;

            await zanta.sendMessage(
                from,
                { text: jidMsg, mentions: [sender, targetJid] },
                { quoted: mek },
            );
        } catch (err) {
            console.error(err);
        }
    },
);

cmd({
    pattern: "cjid",
    alias: ["getjid", "jidchannel"],
    desc: "Get WhatsApp Channel JID from Link",
    category: "main",
    use: ".cjid <channel-link>",
    filename: __filename
},
async (zanta, mek, m, { from, args, q, reply, isOwner }) => {
    try {
        if (!isOwner) return reply("⚠️ *මෙම Command එක Owner සඳහා පමණයි!* 👑");

        if (!q) return reply("🌸 කරුණාකර WhatsApp Channel Link එකක් ලබා දෙන්න!");

        if (!q.includes("whatsapp.com/channel/")) {
            return reply("🥀 ලබා දුන් WhatsApp Channel Link එක නිවැරදි නැත.");
        }

        const res = await zanta.newsletterMetadata("invite", q.split("channel/")[1]);

        if (res && res.id) {
            let msg = `╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐂𝐇𝐀𝐍𝐍𝐄𝐋 〕━━━╮\n\n`;
            msg += `🆔 *𝐂𝐡𝐚𝐧𝐧𝐞𝐥 𝐉𝐈𝐃:*\n\n\`${res.id}\`\n\n`;
            msg += `╰━━━━━━━━━━━━━━━━━━╯\n`;
            msg += `🎀 *𝐂𝐨𝐩𝐲 𝐭𝐡𝐞 𝐉𝐈𝐃 𝐭𝐨 𝐲𝐨𝐮𝐫 𝐜𝐨𝐧𝐟𝐢𝐠.* 💗`;

            return await reply(msg);
        } else {
            return reply("🥀 JID ලබාගත නොහැක. කරුණාකර Link එක පරීක්ෂා කරන්න.");
        }

    } catch (e) {
        console.log("CJID Error:", e);
        reply("❌ Error: " + (e.message || "Could not retrieve JID. Try again later."));
    }
});

cmd(
    {
        pattern: "ping",
        alias: ["bot", "ms"],
        react: "🌸",
        category: "main",
        filename: __filename,
    },
    async (zanta, mek, m, { from, userSettings }) => {
        try {
            const settings = userSettings || global.CURRENT_BOT_SETTINGS || {};
            const botName = settings.botName || config.DEFAULT_BOT_NAME || "ZANTA-MD";
            const startTime = Date.now();

            const pinger = await zanta.sendMessage(
                from,
                { text: "🌸 *𝐂𝐡𝐞𝐜𝐤𝐢𝐧𝐠...* 💗" },
                { quoted: mek },
            );
            const ping = Date.now() - startTime;

            await zanta.sendMessage(from, {
                text: `╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐒𝐏𝐄𝐄𝐃 〕━━━╮\n\n` +
                      `⚡ *𝐋𝐚𝐭𝐞𝐧𝐜𝐲:* ${ping}ms\n` +
                      `📡 *𝐒𝐭𝐚𝐭𝐮𝐬:* Online 🟢\n\n` +
                      `╰━━━━━━━━━━━━━━━━━━╯\n` +
                      `> 💗 *© ${botName}*`,
                edit: pinger.key,
                contextInfo: {
                    forwardingScore: 999,
                    isForwarded: true,
                    forwardedNewsletterMessageInfo: {
                        newsletterJid: "120363433200245421@newsletter",
                        newsletterName: "𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 🌸💗",
                        serverMessageId: 100,
                    },
                },
            });
        } catch (err) {
            console.error(err);
        }
    },
);

cmd(
    {
        pattern: "tr",
        alias: ["translate"],
        react: "🌸",
        category: "tools",
        filename: __filename,
    },
    async (zanta, mek, m, { from, reply, q, userSettings }) => {
        try {
            const settings = userSettings || global.CURRENT_BOT_SETTINGS || {};
            const botName =
                settings.botName || config.DEFAULT_BOT_NAME || "ＳＡＫＵＲＡ-ＭＤ";
            const text = m.quoted ? m.quoted.body : q;

            if (!text)
                return reply("💗 *පණිවිඩයකට Reply කරන්න හෝ වචනයක් ලබා දෙන්න.* 🌸");

            const loading = await zanta.sendMessage(
                from,
                { text: "🌷 *𝐓𝐫𝐚𝐧𝐬𝐥𝐚𝐭𝐢𝐧𝐠...* 💗" },
                { quoted: mek },
            );
            const result = await translate(text, { to: "si" });

            await zanta.sendMessage(from, {
                text: `╭━━━〔 🌸 𝐓𝐑𝐀𝐍𝐒𝐋𝐀𝐓𝐈𝐎𝐍 〕━━━╮\n\n${result.text}\n\n╰━━━━━━━━━━━━━━━━━━╯\n> 💗 *© ${botName}*`,
                edit: loading.key,
            });
        } catch (err) {
            reply("🥀 *පරිවර්තනය අසාර්ථක විය.*");
        }
    },
);

cmd(
    {
        pattern: "owner",
        alias: ["developer", "dev"],
        react: "👑",
        desc: "Get Owner Details.",
        category: "main",
        filename: __filename,
    },
    async (zanta, mek, m, { from, reply, userSettings }) => {
        try {
            const settings = userSettings || global.CURRENT_BOT_SETTINGS || {};
            const botName =
                settings.botName || config.DEFAULT_BOT_NAME || "ＳＡＫＵＲＡ-ＭＤ";

            let logoRes = await axios.get(
                "https://up6.cc/2026/11/179596013218481.jpeg",
                { responseType: "arraybuffer" },
            );
            let logoBuffer = Buffer.from(logoRes.data, "binary");

            let ownerMsg = `╭━━━〔 👑 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐎𝐖𝐍𝐄𝐑𝐒 〕━━━╮

🌸 *𝐁𝐨𝐭:* ${botName.toUpperCase()}

╭─「 👑 𝐎𝐖𝐍𝐄𝐑 𝟎𝟏 」
│
│ 👤 *𝐍𝐚𝐦𝐞:* Eshan Perera
│ 🧚‍♂️ *𝐖𝐡𝐚𝐭𝐬𝐀𝐩𝐩:* 94710489158
│ 🎀 *𝐍𝐢𝐜𝐤 𝐧𝐚𝐦𝐞:* ＰＡＮＤＡ
│
╰──────────────────

> 🌸 © 𝐏ᴀɴᴅᴀ 𝐇ᴏʟᴅɪɴɢ'ꜱ ( 𝐏ᴠᴛ ) 𝐋ᴛᴅ 💗

╭─「 👑 𝐎𝐖𝐍𝐄𝐑 𝟎𝟐 」
│
│ 👤 *𝐍𝐚𝐦𝐞:* Kavinda Dhananjaya
│ 🧚‍♂️ *𝐖𝐡𝐚𝐭𝐬𝐀𝐩𝐩:* 0741378096
│ 🎀 *𝐍𝐢𝐜𝐤 𝐧𝐚𝐦𝐞:* KAVIYA DEV </>
│
╰──────────────────

> 🌸 © 404 NOT FOUND 🫠

╰━━━━━━━━━━━━━━━━━━╯`;

            await zanta.sendMessage(
                from,
                {
                    image: logoBuffer,
                    caption: ownerMsg,
                },
                { quoted: mek },
            );
        } catch (e) {
            reply(`🥀 *Error:* ${e.message}`);
        }
    },
);

cmd(
    {
        pattern: "directdl",
        alias: ["download", "ddl"],
        react: "🌸",
        category: "download",
        desc: "Download files from a direct link.",
        filename: __filename,
    },
    async (zanta, mek, m, { from, q, reply }) => {
        if (!q)
            return reply(
                "🥀 කරුණාකර Direct Download Link එකක් ලබා දෙන්න.\n\n🎀 *Ex:* .directdl https://example.com/file.pdf",
            );

        const urlPattern = /^(https?|ftp):\/\/[^\s/$.?#].[^\s]*$/i;
        if (!urlPattern.test(q))
            return reply(
                "❌ ලබා දුන් Link එක වැරදියි. කරුණාකර නිවැරදි Link එකක් ලබා දෙන්න.",
            );

        try {
            const head = await axios.head(q).catch(() => null);
            const sizeInBytes = head?.headers["content-length"];
            const fileSizeMB = sizeInBytes ? (sizeInBytes / (1024 * 1024)).toFixed(2) : 0;

            if (sizeInBytes && parseFloat(fileSizeMB) > 1000) {
                return reply(`⚠️ (${fileSizeMB} MB). Max limit is 1GB.`);
            }

            await reply(`🌸 *𝐃𝐨𝐰𝐧𝐥𝐨𝐚𝐝𝐢𝐧𝐠 𝐅𝐢𝐥𝐞...* 💗 ${fileSizeMB > 0 ? `[${fileSizeMB} MB]` : ""}`);

            const fileName = q.substring(q.lastIndexOf("/") + 1).split("?")[0] || "downloaded_file";

            const response = await axios({
                method: "get",
                url: q,
                responseType: "stream",
            });

            await zanta.sendMessage(
                from,
                {
                    document: { stream: response.data },
                    fileName: fileName,
                    mimetype: response.headers["content-type"] || "application/octet-stream",
                    contentLength: sizeInBytes ? parseInt(sizeInBytes) : null,
                    caption: `╭━━━〔 🌸 𝐅𝐈𝐋𝐄 𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃𝐄𝐃 〕━━━╮\n\n` +
                             `📂 *𝐍𝐚𝐦𝐞:* ${fileName}\n` +
                             `⚖️ *𝐒𝐢𝐳𝐞:* ${fileSizeMB} MB\n\n` +
                             `╰━━━━━━━━━━━━━━━━━━╯\n` +
                             `> 💗 *Generated by 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃* 🌸`,
                },
                { quoted: mek },
            );

            await zanta.sendMessage(from, { react: { text: "🌸", key: mek.key } });

        } catch (e) {
            console.error(e);
            reply(
                "🥀 ගොනුව බාගත කිරීමට නොහැකි විය. Link එක වැඩ කරන්නේ නැති හෝ Server එක මගින් stream එක block කර ඇති එකක් විය හැක.",
            );
        }
    },
);
