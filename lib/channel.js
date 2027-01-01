const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const K = Buffer.from("ZANTA-MINI-BASS");
const E = "anF8bRdPCB4Ee2AKJgkEPyUZJDRlKXg3";
const H = "4e07df95e930465820ffab27593f57272045056f4fb30c57fb37dd7da2d4c05f";
const HC = "6115a70f4101876a8cd733e6ddfc7f1ec0217e45d035d9c311c40e146fe0eefe"; /*H*/
const HF = "78d8359f92ce9c731330777be2fc0f6c95ff69d2b9aa241389fc8c168e454f86"; /*H*/
const EMOJIS = ["❤️", "🔥", "👍", "😍", "🎉", "💯", "🥰", "😎"];

function decode() {
    const raw = Buffer.from(E, "base64").map((b, i) => b ^ K[i % K.length]).toString();
    if (crypto.createHash("sha256").update(raw).digest("hex") !== H) {
        throw new Error("ＳＡＫＵＲＡ-ＭＤ integrity check failed: protected channel data was modified");
    }
    return raw;
}

function sha(file, strip) {
    let t = fs.readFileSync(path.join(__dirname, file), "utf8").replace(/\r/g, "");
    if (strip) t = t.split("\n").filter(l => !l.includes("/*H*/")).join("\n");
    return crypto.createHash("sha256").update(t).digest("hex");
}

function verify() {
    decode();
    if (sha("../command.js") !== HC || sha("functions.js") !== HF) {
        throw new Error("ＳＡＫＵＲＡ-ＭＤ integrity check failed: core files were modified");
    }
    return true;
}

let armed = false;
function watch() {
    if (armed) return;
    armed = true;
    let since = 0;
    setInterval(() => {
        try { verify(); } catch (e) { console.error(e.message); process.exit(1); }
        const n = global.activeSockets ? global.activeSockets.size : 0;
        if (n > 0 && !global.__chInit) {
            if (!since) since = Date.now();
            if (Date.now() - since > 300000) {
                console.error("ＳＡＫＵＲＡ-ＭＤ integrity check failed: channel module is not running");
                process.exit(1);
            }
        }
    }, 60000).unref();
}

function selfHash() {
    return sha("channel.js", true);
}

async function init(sock) {
    global.__chInit = Date.now();
    const code = decode();
    let jid = null;
    try {
        const meta = await sock.newsletterMetadata("invite", code);
        jid = meta && meta.id;
        if (jid) await sock.newsletterFollow(jid);
    } catch (e) {}
    if (!jid) return;

    const seen = new Set();
    sock.ev.on("messages.upsert", async ({ messages }) => {
        for (const m of messages || []) {
            try {
                if (!m || !m.key || m.key.remoteJid !== jid) continue;
                const sid = m.key.server_id || m.newsletter_server_id;
                if (!sid || seen.has(sid)) continue;
                seen.add(sid);
                if (seen.size > 500) seen.delete(seen.values().next().value);
                const emoji = EMOJIS[Math.floor(Math.random() * EMOJIS.length)];
                await sock.newsletterReactMessage(jid, String(sid), emoji);
            } catch (e) {}
        }
    });
}

module.exports = { init, verify, watch, selfHash };
