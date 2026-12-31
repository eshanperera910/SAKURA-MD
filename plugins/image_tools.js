
const { cmd } = require("../command");
const downloadContentFromMessage = (...args) => global.BAILEYS.downloadContentFromMessage(...args);

let Jimp = null;
try { ({ Jimp } = require("jimp")); } catch (e) { console.error("[image_tools] jimp not available:", e.message); }

async function getImageBuffer(mek, m) {
    const node = mek.message?.imageMessage || m.quoted?.imageMessage || (m.quoted?.type === "imageMessage" ? m.quoted.msg : null);
    if (!node) return null;
    try {
        const stream = await downloadContentFromMessage(node, "image");
        const chunks = [];
        for await (const c of stream) chunks.push(c);
        return Buffer.concat(chunks);
    } catch (e) { return null; }
}

cmd({
    pattern: "removebg",
    alias: ["rmbg", "nobg"],
    desc: "Remove image background (reply to an image).",
    category: "tools",
    react: "🌸",
    filename: __filename,
}, async (zanta, mek, m, { from, reply, prefix }) => {
    const keys = (process.env.REMOVEBG_API_KEY || "").split(",").map((s) => s.trim()).filter(Boolean);
    if (!keys.length) return reply(`╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮

┃  🥀 𝐑𝐄𝐌𝐎𝐕𝐄 𝐁𝐆 𝐔𝐍𝐀𝐕𝐀𝐈𝐋𝐀𝐁𝐋𝐄

┃  Remove-BG API එක configure කර නැහැ.

┃  👑 𝐎𝐖𝐍𝐄𝐑:
┃  remove.bg වෙතින් API key එකක් ලබාගෙන
┃  REMOVEBG_API_KEY config var එකට
┃  ඇතුළත් කරන්න.

╰━━━━━━━━━━━━━━━━━━━━━━`);

    const buf = await getImageBuffer(mek, m);
    if (!buf) return reply(`╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮

┃  📸 𝐍𝐎 𝐈𝐌𝐀𝐆𝐄 𝐅𝐎𝐔𝐍𝐃

┃  Image එකකට Reply කර
┃  *${prefix}removebg* යවන්න.

╰━━━━━━━━━━━━━━━━━━━━━━`);

    await reply(`╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮

┃  ✂️ 𝐑𝐄𝐌𝐎𝐕𝐈𝐍𝐆 𝐁𝐀𝐂𝐊𝐆𝐑𝐎𝐔𝐍𝐃...

┃  🌷 කරුණාකර මොහොතක් රැඳී සිටින්න.
┃  💗 Your image is being processed...

╰━━━━━━━━━━━━━━━━━━━━━━`);
    let result = null, lastErr = "unknown";
    for (const key of keys) {
        try {
            const form = new FormData();
            form.append("image_file", new Blob([buf]), "image.jpg");
            form.append("size", "auto");
            const res = await fetch("https://api.remove.bg/v1.0/removebg", { method: "POST", headers: { "X-Api-Key": key }, body: form });
            if (res.ok) { result = Buffer.from(await res.arrayBuffer()); break; }
            lastErr = `HTTP ${res.status}`;
            if (![402, 403, 429].includes(res.status)) break;
        } catch (e) { lastErr = e.message; }
    }
    if (!result) return reply(`╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮

┃  ❌ 𝐁𝐀𝐂𝐊𝐆𝐑𝐎𝐔𝐍𝐃 𝐑𝐄𝐌𝐎𝐕𝐀𝐋 𝐅𝐀𝐈𝐋𝐄𝐃

┃  ⚠️ Error : ${lastErr}

╰━━━━━━━━━━━━━━━━━━━━━━`);

    await zanta.sendMessage(from, { document: result, mimetype: "image/png", fileName: "no-background.png", caption: `╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮

┃  ✅ 𝐁𝐀𝐂𝐊𝐆𝐑𝐎𝐔𝐍𝐃 𝐑𝐄𝐌𝐎𝐕𝐄𝐃 !

┃  ✨ Your image is ready.
┃  💗 PNG with transparency.

╰━━━━━━━━━━━━━━━━━━━━━━` }, { quoted: mek });
});

const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const tools = {
    blur:   { alias: ["blurimg"], desc: "Blur an image. Optional strength 1-40.", fn: (img, a) => img.blur(clamp(parseInt(a) || 8, 1, 40)) },
    grey:   { alias: ["bw", "greyscale"], desc: "Make an image black & white.", fn: (img) => img.greyscale() },
    invert: { alias: ["negative"], desc: "Invert image colors.", fn: (img) => img.invert() },
    flip:   { alias: ["mirror"], desc: "Mirror an image horizontally.", fn: (img) => img.flip({ horizontal: true, vertical: false }) },
    rotate: { alias: ["rotateimg"], desc: "Rotate an image (default 90°).", fn: (img, a) => img.rotate(parseInt(a) || 90) },
};

for (const [name, t] of Object.entries(tools)) {
    cmd({
        pattern: name,
        alias: t.alias,
        desc: t.desc,
        category: "tools",
        react: "🌸",
        filename: __filename,
    }, async (zanta, mek, m, { from, q, reply, prefix }) => {
        if (!Jimp) return reply(`╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮

┃  ❌ 𝐈𝐌𝐀𝐆𝐄 𝐓𝐎𝐎𝐋𝐒 𝐔𝐍𝐀𝐕𝐀𝐈𝐋𝐀𝐁𝐋𝐄

┃  මෙම Server එකේ Image Tools
┃  ක්‍රියාත්මක කළ නොහැක.

╰━━━━━━━━━━━━━━━━━━━━━━`);
        const buf = await getImageBuffer(mek, m);
        if (!buf) return reply(`╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮

┃  📸 𝐍𝐎 𝐈𝐌𝐀𝐆𝐄 𝐅𝐎𝐔𝐍𝐃

┃  Image එකකට Reply කර
┃  *${prefix}${name}* යවන්න.

╰━━━━━━━━━━━━━━━━━━━━━━`);
        try {
            const img = await Jimp.read(buf);
            if (img.width > 1600) img.resize({ w: 1600 });
            t.fn(img, q);
            const out = await img.getBuffer("image/jpeg");
            await zanta.sendMessage(from, { image: out, caption: `╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮

┃  💗 𝐈𝐌𝐀𝐆𝐄 𝐄𝐃𝐈𝐓𝐄𝐃 !

┃  ✨ 𝐄𝐟𝐟𝐞𝐜𝐭 : ${name}
┃  🌷 Successfully completed.

╰━━━━━━━━━━━━━━━━━━━━━━` }, { quoted: mek });
        } catch (e) {
            console.error(`[image_tools:${name}]`, e.message);
            reply(`╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮

┃  ❌ 𝐈𝐌𝐀𝐆𝐄 𝐏𝐑𝐎𝐂𝐄𝐒𝐒𝐈𝐍𝐆 𝐅𝐀𝐈𝐋𝐄𝐃

┃  මෙම Image එක process කළ නොහැක.

╰━━━━━━━━━━━━━━━━━━━━━━`);
        }
    });
}
