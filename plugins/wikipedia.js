const { cmd } = require("../command");
const axios = require("axios");
const config = require("../config");

const CHANNEL_JID = "120363433200245421@newsletter";
const DEFAULT_WIKI_IMAGE = "https://cdn.jsdelivr.net/gh/Akashkavindu/ZANTA_MD@main/images/zanta-md.png";

cmd({
    pattern: "wiki",
    alias: ["wikipedia", "search"],
    desc: "Search information from Wikipedia with an image.",
    category: "media",
    react: "🌸",
    filename: __filename,
}, async (zanta, mek, m, { from, reply, q, prefix, userSettings }) => {
    try {
        if (!q) return reply(`╭━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━╮\n┃ 🎀 𝐖𝐈𝐊𝐈𝐏𝐄𝐃𝐈𝐀 𝐒𝐄𝐀𝐑𝐂𝐇\n╰━━━━━━━━━━━━━━━━━━╯\n\n💗 කරුණාකර සෙවිය යුතු මාතෘකාව ලබා දෙන්න.\n\n🍡 *E.g:* \`${prefix}wiki OpenAI\``);

        const loading = await zanta.sendMessage(from, { text: `🌸 *"${q}" ගැන සොයමින් පවතී...* 🎀` }, { quoted: mek });

        const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(q)}`;

        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'SAKURAMD/1.0 (https://github.com/eshanperera910/ＳＡＫＵＲＡ-ＭＤ)'
            }
        });

        const data = response.data;

        if (data.type === 'disambiguation' || !data.extract) {
            return await zanta.sendMessage(from, { text: "🥺 කිසිදු තොරතුරක් හමු නොවීය. කරුණාකර නිවැරදි වචනයක් ලබා දෙන්න. 🌸", edit: loading.key });
        }

        const settings = userSettings || global.CURRENT_BOT_SETTINGS || {};
        const botName = settings.botName || config.DEFAULT_BOT_NAME || "ＳＡＫＵＲＡ-ＭＤ";

        const contextInfo = {
            forwardingScore: 999,
            isForwarded: true,
            forwardedNewsletterMessageInfo: {
                newsletterJid: CHANNEL_JID,
                serverMessageId: 100,
                newsletterName: "𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 🧚‍♂️💗"
            }
        };

        let wikiMsg = `╭━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━╮\n┃ 🎀 𝑾𝑰𝑲𝑰𝑷𝑬𝑫𝑰𝑨 𝑺𝑬𝑨𝑹𝑪𝑯\n╰━━━━━━━━━━━━━━━━━━╯\n\n`;
        wikiMsg += `✨ *Title:* ${data.title}\n`;
        wikiMsg += `📝 *Description:* ${data.description || 'No description available'}\n\n`;
        wikiMsg += `📖 *Extract:* ${data.extract}\n\n`;
        wikiMsg += `🔗 *Read More:* ${data.content_urls.mobile.page}\n\n`;
        wikiMsg += `> *© 𝑷𝒐𝒘𝒆𝒓𝒆𝒅 𝑩𝒚 ${botName}* 🌷`;

        const imageUrl = (data.thumbnail && data.thumbnail.source) ? data.thumbnail.source : DEFAULT_WIKI_IMAGE;

        await zanta.sendMessage(from, {
            image: { url: imageUrl },
            caption: wikiMsg,
            contextInfo: contextInfo
        }, { quoted: mek });

        await zanta.sendMessage(from, { text: "🌸 *Search Completed!* 💗", edit: loading.key });

    } catch (e) {
        console.error(e);
        await zanta.sendMessage(from, { text: "🥺 තොරතුරු ලබාගැනීමේදී දෝෂයක් සිදු විය. කරුණාකර නිවැරදි ඉංග්‍රීසි වචනයක් පාවිච්චි කරන්න. 🌸" });
    }
});