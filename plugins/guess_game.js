
const { cmd } = require("../command");
const config = require("../config");

const activeGames = new Map();

cmd(
    {
        pattern: "guess",
        react: "🌸",
        desc: "Number guessing game (1-100)",
        category: "tools",
        filename: __filename,
    },
    async (
        zanta,
        mek,
        m,
        {
            from,
            reply,
            args,
            prefix = config.PREFIX || '.',
        }
    ) => {
        try {
            const chatID = from;

            const input = args.join(' ').trim();
            const commandOrGuess = input.toLowerCase();

            const numGuess = parseInt(commandOrGuess);

            if (commandOrGuess === 'end') {
                if (activeGames.has(chatID)) {
                    const game = activeGames.get(chatID);
                    activeGames.delete(chatID);
                    return reply(`╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮
┃
┃  🌷 𝐆𝐀𝐌𝐄 𝐄𝐍𝐃𝐄𝐃 !
┃
┃  🎯 𝐂𝐨𝐫𝐫𝐞𝐜𝐭 𝐍𝐮𝐦𝐛𝐞𝐫 : 『 ${game.targetNumber} 』
┃
╰━━━━━━━━━━━━━━━━━━━━━━`);
                }
                return reply(`╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮
┃
┃  ⚠️ 𝐍𝐨 𝐀𝐜𝐭𝐢𝐯𝐞 𝐆𝐚𝐦𝐞 !
┃
┃  🌸 𝐒𝐭𝐚𝐫𝐭 : ${prefix}guess start
┃
╰━━━━━━━━━━━━━━━━━━━━━━`);
            }

            if (commandOrGuess === 'start' || commandOrGuess === '') {
                if (activeGames.has(chatID)) {
                    const game = activeGames.get(chatID);
                    return reply(`╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮
┃
┃  ⚠️ 𝐆𝐚𝐦𝐞 𝐀𝐥𝐫𝐞𝐚𝐝𝐲 𝐑𝐮𝐧𝐧𝐢𝐧𝐠 !
┃
┃  🎲 𝐀𝐭𝐭𝐞𝐦𝐩𝐭𝐬 𝐋𝐞𝐟𝐭 : 『 ${game.attemptsLeft} 』
┃  🔢 𝐍𝐮𝐦𝐛𝐞𝐫 𝐑𝐚𝐧𝐠𝐞 : 『 ${game.min} - ${game.max} 』
┃
┃  🛑 𝐄𝐧𝐝 : ${prefix}guess end
┃
╰━━━━━━━━━━━━━━━━━━━━━━`);
                }

                const min = 1;
                const max = 100;
                const targetNumber = Math.floor(Math.random() * (max - min + 1)) + min;
                const maxAttempts = 7;

                const newGame = {
                    targetNumber: targetNumber,
                    attemptsLeft: maxAttempts,
                    min: min,
                    max: max,
                    owner: m.sender
                };

                activeGames.set(chatID, newGame);

                let startMessage = `╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮\n`;
                startMessage += `┃\n`;
                startMessage += `┃  🌸 𝐍𝐔𝐌𝐁𝐄𝐑 𝐆𝐔𝐄𝐒𝐒 𝐆𝐀𝐌𝐄\n`;
                startMessage += `┃\n`;
                startMessage += `┃  ✨ 𝐆𝐀𝐌𝐄 𝐒𝐓𝐀𝐑𝐓𝐄𝐃 !\n`;
                startMessage += `┃\n`;
                startMessage += `┃  🔢 𝐑𝐚𝐧𝐠𝐞 : 『 ${min} - ${max} 』\n`;
                startMessage += `┃  🎲 𝐂𝐡𝐚𝐧𝐜𝐞𝐬 : 『 ${maxAttempts} 』\n`;
                startMessage += `┃\n`;
                startMessage += `┃  🌷 මම අංකයක් තෝරාගෙන තිබෙනවා!\n`;
                startMessage += `┃  💗 එය සොයා ගැනීමට උත්සාහ කරන්න.\n`;
                startMessage += `┃\n`;
                startMessage += `┃  🎯 𝐆𝐮𝐞𝐬𝐬 : ${prefix}guess 50\n`;
                startMessage += `┃  🥀 𝐄𝐧𝐝 : ${prefix}guess end\n`;
                startMessage += `┃\n`;
                startMessage += `╰━━━━━━━━━━━━━━━━━━━━━━`;

                return reply(startMessage);
            }

            if (isNaN(numGuess)) {
                return reply(`╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮
┃
┃  ⚠️ 𝐈𝐧𝐯𝐚𝐥𝐢𝐝 𝐈𝐧𝐩𝐮𝐭 !
┃
┃  🌷 වලංගු command එකක් හෝ අංකයක් යවන්න.
┃
┃  🎯 𝐄𝐱𝐚𝐦𝐩𝐥𝐞 : ${prefix}guess 50
┃
╰━━━━━━━━━━━━━━━━━━━━━━`);
            }

            if (!activeGames.has(chatID)) {
                return reply(`╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮
┃
┃  ❌ 𝐆𝐚𝐦𝐞 𝐍𝐨𝐭 𝐅𝐨𝐮𝐧𝐝 !
┃
┃  🌸 𝐒𝐭𝐚𝐫𝐭 : ${prefix}guess start
┃
╰━━━━━━━━━━━━━━━━━━━━━━`);
            }

            const game = activeGames.get(chatID);

            if (numGuess < game.min || numGuess > game.max) {
                return reply(`╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮
┃
┃  ⚠️ 𝐈𝐧𝐯𝐚𝐥𝐢𝐝 𝐍𝐮𝐦𝐛𝐞𝐫 !
┃
┃  🔢 𝐑𝐚𝐧𝐠𝐞 : 『 ${game.min} - ${game.max} 』
┃
╰━━━━━━━━━━━━━━━━━━━━━━`);
            }

            game.attemptsLeft--;

            if (numGuess === game.targetNumber) {
                activeGames.delete(chatID);
                let winMessage = `╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮\n`;
                winMessage += `┃\n`;
                winMessage += `┃  🏆 𝐂𝐎𝐍𝐆𝐑𝐀𝐓𝐔𝐋𝐀𝐓𝐈𝐎𝐍𝐒 !\n`;
                winMessage += `┃\n`;
                winMessage += `┃  💗 ඔබ නිවැරදි අංකය සොයා ගත්තා!\n`;
                winMessage += `┃\n`;
                winMessage += `┃  🎯 𝐖𝐢𝐧𝐧𝐢𝐧𝐠 𝐍𝐮𝐦𝐛𝐞𝐫 : 『 ${numGuess} 』\n`;
                winMessage += `┃  🎲 𝐀𝐭𝐭𝐞𝐦𝐩𝐭𝐬 𝐋𝐞𝐟𝐭 : 『 ${game.attemptsLeft} 』\n`;
                winMessage += `┃\n`;
                winMessage += `┃  🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 🌸\n`;
                winMessage += `╰━━━━━━━━━━━━━━━━━━━━━━`;

                return reply(winMessage);

            } else if (game.attemptsLeft <= 0) {
                activeGames.delete(chatID);
                let loseMessage = `╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮\n`;
                loseMessage += `┃\n`;
                loseMessage += `┃  💔 𝐆𝐀𝐌𝐄 𝐎𝐕𝐄𝐑 !\n`;
                loseMessage += `┃\n`;
                loseMessage += `┃  🥀 ඔබගේ සියලු අවස්ථා අවසන්!\n`;
                loseMessage += `┃\n`;
                loseMessage += `┃  🎯 𝐂𝐨𝐫𝐫𝐞𝐜𝐭 𝐍𝐮𝐦𝐛𝐞𝐫 : 『 ${game.targetNumber} 』\n`;
                loseMessage += `┃  🎲 𝐀𝐭𝐭𝐞𝐦𝐩𝐭𝐬 𝐋𝐞𝐟𝐭 : 『 0 』\n`;
                loseMessage += `┃\n`;
                loseMessage += `╰━━━━━━━━━━━━━━━━━━━━━━`;

                return reply(loseMessage);

            } else {
                let hint = ``;
                if (numGuess < game.targetNumber) {
                    hint = `╭━━━〔 🌸 𝐓𝐎𝐎 𝐋𝐎𝐖 ! 〕━━━╮\n┃\n┃  📈 𝐓𝐫𝐲 𝐚 𝐇𝐢𝐠𝐡𝐞𝐫 𝐍𝐮𝐦𝐛𝐞𝐫 !`;
                } else {
                    hint = `╭━━━〔 🌸 𝐓𝐎𝐎 𝐇𝐈𝐆𝐇 ! 〕━━━╮\n┃\n┃  📉 𝐓𝐫𝐲 𝐚 𝐋𝐨𝐰𝐞𝐫 𝐍𝐮𝐦𝐛𝐞𝐫 !`;
                }

                let continueMessage = `${hint}\n`;
                continueMessage += `┃\n`;
                continueMessage += `┃  🎲 𝐀𝐭𝐭𝐞𝐦𝐩𝐭𝐬 𝐋𝐞𝐟𝐭 : 『 ${game.attemptsLeft} 』\n`;
                continueMessage += `┃\n`;
                continueMessage += `╰━━━━━━━━━━━━━━━━━━━━━━`;

                return reply(continueMessage);
            }

        } catch (err) {
            console.error("Guess Game Command Error:", err);
            reply("╭━━━〔 🌸 𝐒𝐀𝐊𝐔𝐑𝐀 - 𝐌𝐃 〕━━━╮\n┃\n┃  ❌ 𝐆𝐚𝐦𝐞 𝐄𝐫𝐫𝐨𝐫 !\n┃\n╰━━━━━━━━━━━━━━━━━━━━━━");
        }
    }
);
