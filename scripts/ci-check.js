const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const root = path.resolve(__dirname, "..");
const files = [
    "index.js",
    "command.js",
    "lib/channel.js",
    "lib/functions.js",
];

for (const file of files) {
    const result = spawnSync(process.execPath, ["--check", path.join(root, file)], {
        cwd: root,
        stdio: "inherit",
    });
    if (result.status !== 0) {
        throw new Error(`Syntax check failed: ${file}`);
    }
}

const channel = require("../lib/channel");
const commandSource = fs.readFileSync(path.join(root, "command.js"), "utf8");
const match = commandSource.match(/const CH = "([a-f0-9]{64})"/);

if (!match || channel.selfHash() !== match[1]) {
    throw new Error("Channel module integrity check failed");
}

channel.verify();
console.log("✅ Syntax and integrity checks passed.");
