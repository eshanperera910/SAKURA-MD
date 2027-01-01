const __ch = require("./lib/channel");
const CH = "e0df7abde8222702b0cb27828453d5ce11bbcd6da948be7c0f11ab873fd549e8"; /*H*/
if (__ch.selfHash() !== CH) throw new Error("ＳＡＫＵＲＡ-ＭＤ integrity check failed: channel module was modified");
__ch.verify();
__ch.watch();

var commands = [];
var replyHandlers = [];

function cmd(info, func) {
    const data = info;
    data.function = func;

    if (!data.dontAddCommandList) data.dontAddCommandList = false;
    if (!data.desc) data.desc = '';
    if (!data.category) data.category = 'misc';
    if (!data.filename) data.filename = "Not Provided";
    if (!data.fromMe) data.fromMe = false;

    if (!data.pattern && typeof data.filter === "function") {
        replyHandlers.push(data);
    } else {
        commands.push(data);
    }

    return data;
}

module.exports = {
    cmd,
    AddCommand: cmd,
    Function: cmd,
    Module: cmd,
    commands,
    replyHandlers
};
