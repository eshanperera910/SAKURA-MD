const { cmd } = require("../command");

const getLastDigits = (jid) => {
    if (!jid) return "";
    let clean = jid.split('@')[0].split(':')[0];
    return clean.slice(-8);
};

const checkPerms = (zanta, m, groupAdmins, isOwner, sender) => {
    const adminDigitsList = (groupAdmins || []).map(ad => getLastDigits(ad));
    const botDigits = getLastDigits(zanta.user.lid || zanta.user.id);
    const userDigits = getLastDigits(m.senderLid || sender);

    const isBotAdmin = adminDigitsList.includes(botDigits);
    const isUserAdmin = adminDigitsList.includes(userDigits);

    if (!isBotAdmin) return "bot_not_admin";
    if (!(isOwner || isUserAdmin)) return "not_admin";
    return "ok";
};

const STYLE = {
    header: "╭━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 𝐆𝐑𝐎𝐔𝐏 〕━━╮",
    footer: "╰━━━━━━━━━━━━━━━━━━━━╯",
    powered: "> *© 𝐒𝐀𝐊𝐔𝐑𝐀-𝐌𝐃 🦋💗*"
};

const groupOnly = "❌ *𝐓𝐡𝐢𝐬 𝐜𝐨𝐦𝐦𝐚𝐧𝐝 𝐰𝐨𝐫𝐤𝐬 𝐢𝐧 𝐠𝐫𝐨𝐮𝐩𝐬 𝐨𝐧𝐥𝐲!*";
const botAdminOnly = "❌ *𝐏𝐥𝐞𝐚𝐬𝐞 𝐦𝐚𝐤𝐞 𝐒𝐀𝐊𝐔𝐑𝐀-𝐌𝐃 𝐚 𝐆𝐫𝐨𝐮𝐩 𝐀𝐝𝐦𝐢𝐧!*";
const adminOnly = "🚫 *𝐆𝐫𝐨𝐮𝐩 𝐀𝐝𝐦𝐢𝐧𝐬 𝐎𝐧𝐥𝐲!*";


// 🔒 MUTE
cmd({
    pattern: "mute",
    alias: ["close"],
    react: "🔒",
    desc: "Mute group.",
    category: "tools",
    filename: __filename,
}, async (zanta, mek, m, {
    from, reply, isGroup, groupAdmins, sender, isOwner
}) => {
    if (!isGroup) return reply(groupOnly);

    const perm = checkPerms(zanta, m, groupAdmins, isOwner, sender);
    if (perm === "bot_not_admin") return reply(botAdminOnly);
    if (perm === "not_admin") return reply(adminOnly);

    await zanta.groupSettingUpdate(from, 'announcement');

    const desc = `${STYLE.header}

🔒 *𝐆𝐑𝐎𝐔𝐏 𝐌𝐔𝐓𝐄𝐃*

✅ *𝐒𝐭𝐚𝐭𝐮𝐬:* Successfully Muted
👤 *𝐁𝐲:* @${sender.split('@')[0]}

🌸 _Only admins can send messages now._

${STYLE.footer}
${STYLE.powered}`;

    await zanta.sendMessage(from, {
        text: desc,
        mentions: [sender]
    }, { quoted: mek });
});


// 🔓 UNMUTE
cmd({
    pattern: "unmute",
    alias: ["open"],
    react: "🔓",
    desc: "Unmute group.",
    category: "tools",
    filename: __filename,
}, async (zanta, mek, m, {
    from, reply, isGroup, groupAdmins, sender, isOwner
}) => {
    if (!isGroup) return reply(groupOnly);

    const perm = checkPerms(zanta, m, groupAdmins, isOwner, sender);
    if (perm === "bot_not_admin") return reply(botAdminOnly);
    if (perm === "not_admin") return reply(adminOnly);

    await zanta.groupSettingUpdate(from, 'not_announcement');

    const desc = `${STYLE.header}

🔓 *𝐆𝐑𝐎𝐔𝐏 𝐔𝐍𝐌𝐔𝐓𝐄𝐃*

✅ *𝐒𝐭𝐚𝐭𝐮𝐬:* Successfully Unmuted
👤 *𝐁𝐲:* @${sender.split('@')[0]}

💗 _Everyone can send messages now._

${STYLE.footer}
${STYLE.powered}`;

    await zanta.sendMessage(from, {
        text: desc,
        mentions: [sender]
    }, { quoted: mek });
});


// 🚫 KICK
cmd({
    pattern: "kick",
    react: "🚫",
    desc: "Remove group member.",
    category: "tools",
    filename: __filename,
}, async (zanta, mek, m, {
    from, reply, isGroup, groupAdmins, sender, isOwner, q
}) => {
    if (!isGroup) return reply(groupOnly);

    const perm = checkPerms(zanta, m, groupAdmins, isOwner, sender);
    if (perm === "bot_not_admin") return reply(botAdminOnly);
    if (perm === "not_admin") return reply(adminOnly);

    let user = m.quoted
        ? m.quoted.sender
        : (m.mentionedJid && m.mentionedJid[0] ? m.mentionedJid[0] : null);

    if (!user && q) {
        user = q.replace(/[^0-9]/g, "") + "@s.whatsapp.net";
    }

    if (!user) {
        return reply(
            `🌸 *𝐊𝐢𝐜𝐤 𝐔𝐬𝐚𝐠𝐞*

💡 Reply to a member's message, mention them, or provide their number.`
        );
    }

    try {
        await zanta.groupParticipantsUpdate(from, [user], "remove");

        const desc = `${STYLE.header}

🚫 *𝐌𝐄𝐌𝐁𝐄𝐑 𝐑𝐄𝐌𝐎𝐕𝐄𝐃*

👤 *𝐔𝐬𝐞𝐫:* @${user.split('@')[0]}
✅ *𝐒𝐭𝐚𝐭𝐮𝐬:* Successfully Kicked
👮 *𝐁𝐲:* @${sender.split('@')[0]}

${STYLE.footer}
${STYLE.powered}`;

        await zanta.sendMessage(from, {
            text: desc,
            mentions: [user, sender]
        }, { quoted: mek });

    } catch (e) {
        reply("❌ *Unable to remove member. Check their group membership and bot permissions.*");
    }
});


// ⭐ PROMOTE
cmd({
    pattern: "promote",
    react: "⭐",
    desc: "Promote group member.",
    category: "tools",
    filename: __filename,
}, async (zanta, mek, m, {
    from, reply, isGroup, groupAdmins, sender, isOwner, q
}) => {
    try {
        if (!isGroup) return reply(groupOnly);

        const perm = checkPerms(zanta, m, groupAdmins, isOwner, sender);
        if (perm === "bot_not_admin") return reply(botAdminOnly);
        if (perm === "not_admin") return reply(adminOnly);

        let user = m.quoted
            ? m.quoted.sender
            : (m.mentionedJid && m.mentionedJid[0] ? m.mentionedJid[0] : null);

        if (!user && q) {
            user = q.replace(/[^0-9]/g, "") + "@s.whatsapp.net";
        }

        if (!user) {
            return reply("🌸 *Please mention, reply to, or provide a member's number.*");
        }

        await zanta.groupParticipantsUpdate(from, [user], "promote");

        const desc = `${STYLE.header}

⭐ *𝐀𝐃𝐌𝐈𝐍 𝐏𝐑𝐎𝐌𝐎𝐓𝐄𝐃*

👤 *𝐔𝐬𝐞𝐫:* @${user.split('@')[0]}
💎 *𝐒𝐭𝐚𝐭𝐮𝐬:* Now Admin
👮 *𝐁𝐲:* @${sender.split('@')[0]}

${STYLE.footer}
${STYLE.powered}`;

        await zanta.sendMessage(from, {
            text: desc,
            mentions: [user, sender]
        }, { quoted: mek });

    } catch (e) {
        reply("❌ *𝐄𝐫𝐫𝐨𝐫:* " + e.message);
    }
});


// 📉 DEMOTE
cmd({
    pattern: "demote",
    react: "📉",
    desc: "Demote group member.",
    category: "tools",
    filename: __filename,
}, async (zanta, mek, m, {
    from, reply, isGroup, groupAdmins, sender, isOwner, q
}) => {
    try {
        if (!isGroup) return reply(groupOnly);

        const perm = checkPerms(zanta, m, groupAdmins, isOwner, sender);
        if (perm === "bot_not_admin") return reply(botAdminOnly);
        if (perm === "not_admin") return reply(adminOnly);

        let user = m.quoted
            ? m.quoted.sender
            : (m.mentionedJid && m.mentionedJid[0] ? m.mentionedJid[0] : null);

        if (!user && q) {
            user = q.replace(/[^0-9]/g, "") + "@s.whatsapp.net";
        }

        if (!user) {
            return reply("🌸 *Please mention, reply to, or provide a member's number.*");
        }

        await zanta.groupParticipantsUpdate(from, [user], "demote");

        const desc = `${STYLE.header}

📉 *𝐀𝐃𝐌𝐈𝐍 𝐃𝐄𝐌𝐎𝐓𝐄𝐃*

👤 *𝐔𝐬𝐞𝐫:* @${user.split('@')[0]}
🔻 *𝐒𝐭𝐚𝐭𝐮𝐬:* Admin Removed
👮 *𝐁𝐲:* @${sender.split('@')[0]}

${STYLE.footer}
${STYLE.powered}`;

        await zanta.sendMessage(from, {
            text: desc,
            mentions: [user, sender]
        }, { quoted: mek });

    } catch (e) {
        reply("❌ *𝐄𝐫𝐫𝐨𝐫:* " + e.message);
    }
});


// ➕ ADD MEMBERS
cmd({
    pattern: "add",
    react: "➕",
    category: "tools",
    desc: "Add multiple members at once.",
    filename: __filename,
}, async (zanta, mek, m, {
    from, reply, isGroup, groupAdmins, sender, isOwner, q
}) => {
    if (!isGroup) return reply(groupOnly);

    const perm = checkPerms(zanta, m, groupAdmins, isOwner, sender);
    if (perm === "bot_not_admin") return reply(botAdminOnly);
    if (perm === "not_admin") return reply(adminOnly);

    if (!q) {
        return reply(
            `🌸 *𝐀𝐃𝐃 𝐌𝐄𝐌𝐁𝐄𝐑𝐒*

💡 *Example:*
.add 947xxxxxxxx,947yyyyyyyy`
        );
    }

    let inputUsers = q.split(",");
    let usersToAdd = [];

    inputUsers.forEach(u => {
        let cleanNumber = u.replace(/[^0-9]/g, "");
        if (cleanNumber.length > 8) {
            usersToAdd.push(cleanNumber + "@s.whatsapp.net");
        }
    });

    if (usersToAdd.length === 0) {
        return reply("❌ *Please provide valid phone numbers.*");
    }

    if (usersToAdd.length > 20) {
        return reply("⚠️ *Maximum 20 members can be added at once.*");
    }

    try {
        await zanta.groupParticipantsUpdate(from, usersToAdd, "add");

        const userList = usersToAdd
            .map(u => `@${u.split('@')[0]}`)
            .join("\n");

        const desc = `${STYLE.header}

➕ *𝐌𝐄𝐌𝐁𝐄𝐑𝐒 𝐀𝐃𝐃𝐄𝐃*

✅ *𝐒𝐭𝐚𝐭𝐮𝐬:* Request Completed
👥 *𝐔𝐬𝐞𝐫𝐬:*
${userList}

👮 *𝐁𝐲:* @${sender.split('@')[0]}

${STYLE.footer}
${STYLE.powered}`;

        await zanta.sendMessage(from, {
            text: desc,
            mentions: [...usersToAdd, sender]
        }, { quoted: mek });

    } catch (e) {
        reply(
            "❌ *Unable to add members. They may have privacy restrictions or invalid numbers.*"
        );
    }
});


// 🔗 INVITE LINK
cmd({
    pattern: "invite",
    alias: ["link"],
    react: "🔗",
    desc: "Get invite link.",
    category: "tools",
    filename: __filename,
}, async (zanta, mek, m, {
    from, reply, isGroup, groupMetadata, groupAdmins
}) => {
    try {
        if (!isGroup) return reply(groupOnly);

        const adminDigitsList = (groupAdmins || []).map(ad => getLastDigits(ad));
        const botDigits = getLastDigits(zanta.user.lid || zanta.user.id);

        if (!adminDigitsList.includes(botDigits)) {
            return reply(botAdminOnly);
        }

        const code = await zanta.groupInviteCode(from);

        let ppUrl;
        try {
            ppUrl = await zanta.profilePictureUrl(from, 'image');
        } catch {
            ppUrl = "https://i.ibb.co/vYm6p6n/whatsapp-group-icon.png";
        }

        const desc = `${STYLE.header}

🔗 *𝐆𝐑𝐎𝐔𝐏 𝐈𝐍𝐕𝐈𝐓𝐄*

🎬 *𝐆𝐫𝐨𝐮𝐩:* ${groupMetadata.subject}
🌐 *𝐋𝐢𝐧𝐤:* https://chat.whatsapp.com/${code}

💗 _Join using the link above!_

${STYLE.footer}
${STYLE.powered}`;

        await zanta.sendMessage(from, {
            image: { url: ppUrl },
            caption: desc
        }, { quoted: mek });

    } catch (e) {
        reply("❌ *𝐄𝐫𝐫𝐨𝐫:* " + e.message);
    }
});


// 📢 TAG ALL
cmd({
    pattern: "tagall",
    alias: ["all"],
    react: "📢",
    category: "tools",
    desc: "Tag all group members.",
    filename: __filename,
}, async (zanta, mek, m, {
    from, reply, isGroup, participants, groupAdmins, sender, isOwner, q
}) => {
    if (!isGroup) return reply(groupOnly);

    const perm = checkPerms(zanta, m, groupAdmins, isOwner, sender);
    if (perm === "bot_not_admin") return reply(botAdminOnly);
    if (perm === "not_admin") return reply(adminOnly);

    let txt = `${STYLE.header}

📢 *𝐓𝐀𝐆 𝐀𝐋𝐋 𝐌𝐄𝐌𝐁𝐄𝐑𝐒*

💬 *𝐌𝐞𝐬𝐬𝐚𝐠𝐞:* ${q ? q : 'No message'}

`;

    for (let mem of participants) {
        txt += `🌸 @${mem.id.split('@')[0]}\n`;
    }

    txt += `\n${STYLE.footer}\n${STYLE.powered}`;

    await zanta.sendMessage(from, {
        text: txt,
        mentions: participants.map(p => p.id)
    }, { quoted: mek });
});


// 👋 LEAVE GROUP
cmd({
    pattern: "left",
    react: "👋",
    category: "tools",
    desc: "Leave group.",
    filename: __filename,
}, async (zanta, mek, m, {
    from, isGroup, isOwner, reply
}) => {
    if (!isGroup) return reply(groupOnly);
    if (!isOwner) return reply("🚫 *𝐎𝐰𝐧𝐞𝐫 𝐎𝐧𝐥𝐲!*");

    await reply(
        `╭━━〔 👋 𝐒𝐀𝐊𝐔𝐑𝐀 𝐆𝐎𝐎𝐃𝐁𝐘𝐄 〕━━╮

🌸 *𝐆𝐨𝐨𝐝𝐛𝐲𝐞!*
💗 *Leaving the group...*

╰━━━━━━━━━━━━━━━━━━━━╯`
    );

    await zanta.groupLeave(from);
});