const { cmd } = require("../command");
const config = require("../config");
const extras = require("./extras_db");

const isPlatformAdmin = (n) => config.ALLOWED_NUMBERS.includes(String(n));

function pickTarget(m, q) {
    const mentioned = (m.mentionUser || []).find(Boolean);
    if (mentioned) return { number: mentioned.split("@")[0].split(":")[0].replace(/\D/g, ""), rest: q.replace(/@\d+/g, "").trim() };
    const first = (q || "").trim().split(/\s+/)[0] || "";
    return { number: first.replace(/\D/g, ""), rest: (q || "").trim().split(/\s+/).slice(1).join(" ") };
}

cmd({
    pattern: "ban",
    desc: "Ban a user from using the bot (platform admins only).",
    category: "owner",
    react: "🌸",
    filename: __filename,
}, async (zanta, mek, m, { q, reply, senderNumber, prefix }) => {
    if (!isPlatformAdmin(senderNumber)) return reply("🚫 𝐏𝐥𝐚𝐭𝐟𝐨𝐫𝐦 𝐚𝐝𝐦𝐢𝐧𝐬 𝐨𝐧𝐥𝐲. 🎀");
    const { number, rest } = pickTarget(m, q || "");
    if (number.length < 6) return reply(`╭━━〔 🌸 𝐁𝐀𝐍 𝐔𝐒𝐀𝐆𝐄 〕━━╮\n┃ 🎀 Usage: *${prefix}ban <number|@mention|reply> [reason]*\n╰━━━━━━━━━━━━━━━━━━╯`);
    if (isPlatformAdmin(number)) return reply("🥺 You can't ban a platform admin. 💗");
    await extras.addBan(number, rest);
    reply(`╭━━〔 🌸 𝐔𝐒𝐄𝐑 𝐁𝐀𝐍𝐍𝐄𝐃 〕━━╮\n\n🎀 *${number}* has been banned from using the bot.${rest ? `\n📝 Reason: ${rest}` : ""}\n\n╰━━━━━━━━━━━━━━━━━━╯`);
});

cmd({
    pattern: "unban",
    desc: "Remove a user from the ban list.",
    category: "owner",
    react: "💗",
    filename: __filename,
}, async (zanta, mek, m, { q, reply, senderNumber, prefix }) => {
    if (!isPlatformAdmin(senderNumber)) return reply("🚫 𝐏𝐥𝐚𝐭𝐟𝐨𝐫𝐦 𝐚𝐝𝐦𝐢𝐧𝐬 𝐨𝐧𝐥𝐲. 🎀");
    const { number } = pickTarget(m, q || "");
    if (number.length < 6) return reply(`╭━━〔 🌸 𝐔𝐍𝐁𝐀𝐍 𝐔𝐒𝐀𝐆𝐄 〕━━╮\n┃ 🎀 Usage: *${prefix}unban <number|@mention|reply>*\n╰━━━━━━━━━━━━━━━━━━╯`);
    const ok = await extras.removeBan(number);
    reply(ok ? `🌸 *${number}* has been unbanned. 💗` : `🎀 *${number}* was not banned. 🌷`);
});

cmd({
    pattern: "banlist",
    desc: "Show banned users.",
    category: "owner",
    react: "🎀",
    filename: __filename,
}, async (zanta, mek, m, { reply, senderNumber }) => {
    if (!isPlatformAdmin(senderNumber)) return reply("🚫 𝐏𝐥𝐚𝐭𝐟𝐨𝐫𝐦 𝐚𝐝𝐦𝐢𝐧𝐬 𝐨𝐧𝐥𝐲. 🎀");
    const list = await extras.listBans();
    if (!list.length) return reply("🌸 Ban list is empty. 💗");
    reply(`╭━━〔 🌸 𝐁𝐀𝐍 𝐋𝐈𝐒𝐓 (${list.length}) 〕━━╮\n\n` + list.slice(0, 60).map((b, i) => `${i + 1}. 🎀 ${b.number}${b.reason ? ` – ${b.reason}` : ""}`).join("\n") + `\n\n╰━━━━━━━━━━━━━━━━━━╯`);
});