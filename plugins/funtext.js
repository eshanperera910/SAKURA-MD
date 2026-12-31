const { cmd } = require('../command');
const { sleep } = require('../lib/functions');

async function animate(zanta, from, mek, steps, finalEmoji) {
    let sent = await zanta.sendMessage(from, { text: steps[0] }, { quoted: mek });

    for (let i = 1; i < steps.length; i++) {
        await sleep(800);
        await zanta.sendMessage(from, { text: steps[i], edit: sent.key });
    }

    if (finalEmoji) {
        await zanta.sendMessage(from, {
            react: { text: finalEmoji, key: sent.key }
        });
    }
}

// 💗 LOVE ANIMATION
cmd({
    pattern: "love",
    react: "💖",
    desc: "Animated love message.",
    category: "tools",
    filename: __filename
}, async (zanta, mek, m, { from, q }) => {
    const user = q.trim() || m.pushName || "User";

    const steps = [
        `💭 *𝐓𝐲𝐩𝐢𝐧𝐠...*`,
        `💕 *𝐓𝐡𝐢𝐧𝐤𝐢𝐧𝐠 𝐚𝐛𝐨𝐮𝐭 ${user}...*`,
        `💗 *𝐈 𝐋𝐎𝐕𝐄 𝐘𝐎𝐔!*`,
        `✨ *𝐀𝐥𝐰𝐚𝐲𝐬 & 𝐅𝐨𝐫𝐞𝐯𝐞𝐫...*`,
        `🌸 *𝐘𝐨𝐮 𝐚𝐫𝐞 𝐦𝐲 𝐞𝐯𝐞𝐫𝐲𝐭𝐡𝐢𝐧𝐠, ${user}!* 💞`
    ];

    await animate(zanta, from, mek, steps, "😘");
});

// 🔥 FIRE ANIMATION
cmd({
    pattern: "fire",
    react: "🔥",
    desc: "Animated fire message.",
    category: "tools",
    filename: __filename
}, async (zanta, mek, m, { from, q }) => {
    const text = q.trim() || "SAKURA-MD ON FIRE!";

    const steps = [
        `🧨 *𝐈𝐧𝐢𝐭𝐢𝐚𝐭𝐢𝐧𝐠 𝐒𝐲𝐬𝐭𝐞𝐦...*`,
        `⚠️ *[𝐖𝐀𝐑𝐍𝐈𝐍𝐆] 𝐒𝐲𝐬𝐭𝐞𝐦 𝐎𝐯𝐞𝐫𝐥𝐨𝐚𝐝...*`,
        `🚨 *${text}* 🚨`,
        `🔥🔥 *𝐃𝐀𝐍𝐆𝐄𝐑! 𝐎𝐍 𝐅𝐈𝐑𝐄!* 🔥🔥`,
        `💥 *𝐌𝐈𝐒𝐒𝐈𝐎𝐍 𝐀𝐂𝐂𝐎𝐌𝐏𝐋𝐈𝐒𝐇𝐄𝐃!* 🦋`
    ];

    await animate(zanta, from, mek, steps, "😎");
});

// 🌧️ SAD ANIMATION
cmd({
    pattern: "sad",
    react: "😔",
    desc: "Animated sad message.",
    category: "tools",
    filename: __filename
}, async (zanta, mek, m, { from }) => {
    const steps = [
        `💨 *𝐇𝐮𝐡...*`,
        `🌫️ *𝐅𝐞𝐞𝐥𝐢𝐧𝐠 𝐞𝐦𝐩𝐭𝐲 𝐭𝐨𝐝𝐚𝐲...*`,
        `💔 *𝐖𝐡𝐲 𝐝𝐨𝐞𝐬 𝐢𝐭 𝐟𝐞𝐞𝐥 𝐬𝐨 𝐡𝐞𝐚𝐯𝐲?*`,
        `🌧️ *𝐈 𝐣𝐮𝐬𝐭 𝐧𝐞𝐞𝐝 𝐚 𝐦𝐨𝐦𝐞𝐧𝐭 𝐚𝐥𝐨𝐧𝐞...*`,
        `🥀 *𝐓𝐨𝐝𝐚𝐲 𝐢𝐬 𝐚 𝐬𝐚𝐝 𝐝𝐚𝐲...* 😔`
    ];

    await animate(zanta, from, mek, steps, "😥");
});

// 💢 ANGRY ANIMATION
cmd({
    pattern: "angry",
    react: "😡",
    desc: "Animated angry message.",
    category: "tools",
    filename: __filename
}, async (zanta, mek, m, { from, q }) => {
    const target = q.trim() || "YOU";

    const steps = [
        `🔍 *𝐂𝐡𝐞𝐜𝐤𝐢𝐧𝐠 𝐭𝐡𝐞 𝐥𝐨𝐠𝐬...*`,
        `🤬 *𝐈 𝐃𝐎𝐍'𝐓 𝐋𝐈𝐊𝐄 𝐓𝐇𝐈𝐒 𝐀𝐓 𝐀𝐋𝐋!*`,
        `🗣️ *𝐇𝐄𝐘 ${target.toUpperCase()}!*`,
        `💣 *𝐃𝐎𝐍'𝐓 𝐏𝐔𝐒𝐇 𝐌𝐘 𝐋𝐈𝐌𝐈𝐓𝐒!*`,
        `😤 *𝐃𝐄𝐄𝐏 𝐁𝐑𝐄𝐀𝐓𝐇... 𝐂𝐀𝐋𝐌𝐈𝐍𝐆 𝐃𝐎𝐖𝐍!* 🌸`
    ];

    await animate(zanta, from, mek, steps, "💢");
});

// ⏳ LOADING ANIMATION
cmd({
    pattern: "loading",
    react: "⏭",
    desc: "Loading animation effect.",
    category: "tools",
    filename: __filename
}, async (zanta, mek, m, { from, q }) => {
    const user = q.trim() || m.pushName || "User";

    const steps = [
        `🔍 *𝐈𝐧𝐢𝐭𝐢𝐚𝐥𝐢𝐳𝐢𝐧𝐠 ${user}...*`,
        `🌸 ▰▒▒▒▒▒▒▒▒▒ 10%`,
        `💗 ▰▰▰▒▒▒▒▒▒▒ 30%`,
        `💞 ▰▰▰▰▰▒▒▒▒▒ 50%`,
        `🦋 ▰▰▰▰▰▰▰▒▒▒ 70%`,
        `✨ ▰▰▰▰▰▰▰▰▰▒ 90%`,
        `✅ *${user} 𝐂𝐎𝐌𝐏𝐋𝐄𝐓𝐄!* (100%)`
    ];

    await animate(zanta, from, mek, steps, "✔️");
});