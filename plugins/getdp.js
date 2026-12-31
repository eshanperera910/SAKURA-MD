const { cmd } = require("../command");

cmd(
    {
        pattern: "getdp",
        react: "👤",
        desc: "Get the profile picture.",
        category: "tools",
        filename: __filename,
    },
    async (
        zanta,
        mek,
        m,
        {
            from,
            q,
            quoted,
            reply,
            isGroup,
            sender,
            mentionUser,
            args,
        }
    ) => {
        try {
            let targetJid;

            if (mentionUser && mentionUser.length > 0) {
                targetJid = mentionUser[0];
            } else if (m.quoted) {
                targetJid = m.quoted.sender;
            } else if (isGroup && (q === 'group' || q === 'g')) {
                targetJid = from;
            } else if (!isGroup && !q) {
                targetJid = from;
            } else if (isGroup && !q) {
                targetJid = sender;
                return reply(
                    `╭━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 𝐆𝐄𝐓𝐃𝐏 〕━━╮
┃
┃ 💗 *𝐆𝐫𝐨𝐮𝐩 𝐃𝐏 𝐚𝐧𝐝 𝐏𝐫𝐨𝐟𝐢𝐥𝐞 𝐏𝐢𝐜𝐭𝐮𝐫𝐞*
┃
┃ 🦋 *ඔබේ DP එක ලබාගැනීමට .getdp භාවිතා කරන්න.*
┃ 🌷 වෙනත් කෙනෙකුගේ DP එකට Mention කරන්න.
┃
╰━━━━━━━━━━━━━━━━━━━━╯`
                );
            } else if (args.length > 0 && !isNaN(args[0])) {
                targetJid = args[0].replace(/[^0-9]/g, '') + '@s.whatsapp.net';
            } else {
                return reply(
                    `╭━━〔 👤 𝐒𝐀𝐊𝐔𝐑𝐀 𝐆𝐄𝐓𝐃𝐏 〕━━╮
┃
┃ 🌸 *DP එක ලබාගැනීමට පහත ක්‍රම භාවිතා කරන්න.*
┃
┃ ① කෙනෙක්ව Mention කරන්න.
┃ ② Message එකකට Reply කරන්න.
┃ ③ Number එකක් ලබා දෙන්න.
┃
┃ 💡 *Example:*
┃ .getdp 947xxxxxxxx
┃ .getdp group
┃
╰━━━━━━━━━━━━━━━━━━━━╯`
                );
            }

            if (!targetJid) {
                return reply(
                    `⚠️ *𝐓𝐚𝐫𝐠𝐞𝐭 𝐉𝐈𝐃 𝐞𝐤𝐚 𝐡𝐚𝐝𝐮𝐧𝐚𝐠𝐚𝐧𝐢𝐦𝐚𝐭𝐚 𝐧𝐨𝐡𝐚𝐤𝐢 𝐰𝐢𝐲𝐚.*`
                );
            }

            const targetName = targetJid.split('@')[0];

            await reply(
                `╭━━〔 🔍 𝐒𝐀𝐊𝐔𝐑𝐀 𝐆𝐄𝐓𝐃𝐏 〕━━╮
┃
┃ 💗 *𝐅𝐢𝐧𝐝𝐢𝐧𝐠 𝐏𝐫𝐨𝐟𝐢𝐥𝐞 𝐏𝐢𝐜𝐭𝐮𝐫𝐞...*
┃ 👤 *𝐓𝐚𝐫𝐠𝐞𝐭:* ${targetName}
┃
╰━━━━━━━━━━━━━━━━━━━━╯`
            );

            const profilePictureUrl = await zanta.profilePictureUrl(
                targetJid,
                'image'
            );

            if (!profilePictureUrl) {
                return reply(
                    `╭━━〔 💔 𝐃𝐏 𝐍𝐎𝐓 𝐅𝐎𝐔𝐍𝐃 〕━━╮
┃
┃ 🌧️ *${targetName} ගේ Profile Picture එක සොයාගත නොහැක.*
┃
╰━━━━━━━━━━━━━━━━━━━━╯`
                );
            }

            await zanta.sendMessage(
                from,
                {
                    image: { url: profilePictureUrl },
                    caption: `╭━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 𝐏𝐑𝐎𝐅𝐈𝐋𝐄 〕━━╮

💗 *𝐏𝐫𝐨𝐟𝐢𝐥𝐞 𝐏𝐢𝐜𝐭𝐮𝐫𝐞 𝐅𝐨𝐮𝐧𝐝!*

👤 *𝐔𝐬𝐞𝐫:* ${targetJid.includes('@g.us') ? 'Group' : targetName}

╰━━━━━━━━━━━━━━━━━━━━╯

> *© 𝐏𝐎𝐖𝐄𝐑𝐄𝐃 𝐁𝐘 𝐒𝐀𝐊𝐔𝐑𝐀-𝐌𝐃 🦋💗*`
                },
                { quoted: mek }
            );

        } catch (e) {
            console.error("--- GETDP ERROR ---", e);

            reply(
                `╭━━〔 🚨 𝐆𝐄𝐓𝐃𝐏 𝐄𝐑𝐑𝐎𝐑 〕━━╮
┃
┃ 💔 *𝐃𝐏 𝐥𝐚𝐛𝐚 𝐠𝐚𝐧𝐢𝐦𝐚𝐭𝐚 𝐧𝐨𝐡𝐚𝐤𝐢 𝐰𝐢𝐲𝐚.*
┃
┃ ⚠️ *Error:* ${e.message || e}
┃
╰━━━━━━━━━━━━━━━━━━━━╯`
            );
        }
    }
);