const { cmd } = require("../command");
const extras = require("./extras_db");

const botNum = (zanta) =>
    String(zanta.user.id).split(":")[0].split("@")[0];

function toggleCmd(name, field, label, needsBotAdmin) {
    cmd({
        pattern: name,
        desc: `Turn ${label} on/off (group admins).`,
        category: "group",
        react: "⚙️",
        filename: __filename,
    }, async (zanta, mek, m, {
        from,
        q,
        reply,
        isGroup,
        isAdmins,
        isOwner,
        isBotAdmins,
        prefix
    }) => {
        if (!isGroup) {
            return reply(
                `╭━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 𝐆𝐑𝐎𝐔𝐏 〕━━╮
┃
┃ ❌ *𝐓𝐡𝐢𝐬 𝐜𝐨𝐦𝐦𝐚𝐧𝐝 𝐰𝐨𝐫𝐤𝐬 𝐢𝐧 𝐠𝐫𝐨𝐮𝐩𝐬 𝐨𝐧𝐥𝐲!*
┃
╰━━━━━━━━━━━━━━━━━━━━╯`
            );
        }

        if (!isAdmins && !isOwner) {
            return reply(
                `🚫 *𝐆𝐫𝐨𝐮𝐩 𝐀𝐝𝐦𝐢𝐧𝐬 𝐎𝐧𝐥𝐲!*`
            );
        }

        const arg = (q || "").trim().toLowerCase();

        if (!["on", "off"].includes(arg)) {
            const f = await extras.getGroupFeature(botNum(zanta), from);

            return reply(
                `╭━━〔 ⚙️ 𝐆𝐑𝐎𝐔𝐏 𝐒𝐄𝐓𝐓𝐈𝐍𝐆𝐒 〕━━╮
┃
┃ 🌸 *${label}:* ${f[field] ? "🟢 ON" : "🔴 OFF"}
┃
┃ 💡 *𝐔𝐬𝐚𝐠𝐞:*
┃ ${prefix}${name} on
┃ ${prefix}${name} off
┃
╰━━━━━━━━━━━━━━━━━━━━╯`
            );
        }

        await extras.setGroupFeature(botNum(zanta), from, {
            [field]: arg === "on"
        });

        let msg = `╭━━〔 💗 𝐒𝐀𝐊𝐔𝐑𝐀 𝐒𝐄𝐓𝐓𝐈𝐍𝐆𝐒 〕━━╮

🌸 *${label}* is now *${arg.toUpperCase()}* ${arg === "on" ? "🟢" : "🔴"}

╰━━━━━━━━━━━━━━━━━━━━╯`;

        if (arg === "on" && needsBotAdmin && !isBotAdmins) {
            msg += `

⚠️ *𝐁𝐨𝐭 𝐀𝐝𝐦𝐢𝐧 𝐑𝐞𝐪𝐮𝐢𝐫𝐞𝐝!*
🌷 Make the bot a group admin so it can delete messages / remove members.`;
        }

        reply(msg);
    });
}

toggleCmd("welcome", "welcome", "Welcome message", false);
toggleCmd("goodbye", "goodbye", "Goodbye message", false);
toggleCmd("antispam", "antispam", "Anti-spam", true);
toggleCmd("antibot", "antibot", "Anti-bot", true);


function setMsgCmd(name, field, label, def) {
    cmd({
        pattern: name,
        desc: `Set custom ${label} text. Use {user} {group} {count} {desc}.`,
        category: "group",
        react: "📝",
        filename: __filename,
    }, async (zanta, mek, m, {
        from,
        q,
        reply,
        isGroup,
        isAdmins,
        isOwner,
        prefix
    }) => {
        if (!isGroup) {
            return reply(
                `❌ *𝐓𝐡𝐢𝐬 𝐜𝐨𝐦𝐦𝐚𝐧𝐝 𝐰𝐨𝐫𝐤𝐬 𝐢𝐧 𝐠𝐫𝐨𝐮𝐩𝐬 𝐨𝐧𝐥𝐲!*`
            );
        }

        if (!isAdmins && !isOwner) {
            return reply(
                `🚫 *𝐆𝐫𝐨𝐮𝐩 𝐀𝐝𝐦𝐢𝐧𝐬 𝐎𝐧𝐥𝐲!*`
            );
        }

        if (!q) {
            return reply(
                `╭━━〔 📝 𝐂𝐔𝐒𝐓𝐎𝐌 𝐌𝐄𝐒𝐒𝐀𝐆𝐄 〕━━╮
┃
┃ 🌸 *𝐔𝐬𝐚𝐠𝐞:*
┃ ${prefix}${name} <text>
┃ ${prefix}${name} reset
┃
┃ 💗 *𝐏𝐥𝐚𝐜𝐞𝐡𝐨𝐥𝐝𝐞𝐫𝐬:*
┃ • {user}
┃ • {group}
┃ • {count}
┃ • {desc}
┃
┃ 🦋 *𝐃𝐞𝐟𝐚𝐮𝐥𝐭 𝐌𝐞𝐬𝐬𝐚𝐠𝐞:*
┃ ${def}
┃
╰━━━━━━━━━━━━━━━━━━━━╯`
            );
        }

        const text = q.trim().toLowerCase() === "reset"
            ? ""
            : q.trim();

        await extras.setGroupFeature(botNum(zanta), from, {
            [field]: text
        });

        reply(
            text
                ? `╭━━〔 ✅ 𝐌𝐄𝐒𝐒𝐀𝐆𝐄 𝐒𝐀𝐕𝐄𝐃 〕━━╮

🌸 *${label} message saved successfully!*

╰━━━━━━━━━━━━━━━━━━━━╯`
                : `╭━━〔 🔄 𝐌𝐄𝐒𝐒𝐀𝐆𝐄 𝐑𝐄𝐒𝐄𝐓 〕━━╮

💗 *${label} message reset to default!*

╰━━━━━━━━━━━━━━━━━━━━╯`
        );
    });
}

setMsgCmd("setwelcome", "welcomeMsg", "Welcome", extras.DEFAULT_WELCOME);
setMsgCmd("setgoodbye", "goodbyeMsg", "Goodbye", extras.DEFAULT_GOODBYE);