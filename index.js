// Harvest Counter Discord Bot
// Requires: discord.js v14
//
// Setup:
// 1. npm install discord.js dotenv
// 2. Create .env file:
//    TOKEN=YOUR_BOT_TOKEN
//
// 3. Run with:
//    node index.js
//
// The bot tracks produce harvests from messages like:
// wheat 20
// corn 15 potato 9
// carrot 50
//
// Commands:
// !harvest     -> Shows leaderboard
// !myharvest   -> Shows your harvest totals
// !resetweek   -> Manually resets all harvest data
//
// Only users with Administrator permission can reset.

require("dotenv").config();

const fs = require("fs");
const {
    Client,
    GatewayIntentBits,
    PermissionsBitField
} = require("discord.js");

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

// ===== PRODUCE LIST =====
const produceList = [
    "wheat",
    "corn",
    "potato",
    "carrot",
    "tomato",
    "apple",
    "orange",
    "cotton",
    "berry",
    "pumpkin"
];

// ===== DATA FILE =====
const DATA_FILE = "./harvestData.json";

let harvestData = {};

if (fs.existsSync(DATA_FILE)) {
    harvestData = JSON.parse(fs.readFileSync(DATA_FILE));
}

// ===== SAVE FUNCTION =====
function saveData() {
    fs.writeFileSync(DATA_FILE, JSON.stringify(harvestData, null, 2));
}

// ===== ADD HARVEST =====
function addHarvest(userId, produce, amount) {
    if (!harvestData[userId]) {
        harvestData[userId] = {};
    }

    if (!harvestData[userId][produce]) {
        harvestData[userId][produce] = 0;
    }

    harvestData[userId][produce] += amount;

    saveData();
}

// ===== MESSAGE EVENT =====
client.on("messageCreate", async (message) => {

    if (message.author.bot) return;

    const content = message.content.toLowerCase();

    // ===== RESET COMMAND =====
    if (content === "!resetweek") {

        if (
            !message.member.permissions.has(
                PermissionsBitField.Flags.Administrator
            )
        ) {
            return message.reply(
                "🚫 You need Administrator permission to reset the harvest."
            );
        }

        harvestData = {};
        saveData();

        return message.channel.send(
            "🌾 Weekly harvest data has been reset."
        );
    }

    // ===== HARVEST LEADERBOARD =====
    if (content === "!harvest") {

        if (Object.keys(harvestData).length === 0) {
            return message.reply("No harvest data yet.");
        }

        let leaderboard = "🌾 **Weekly Harvest Totals** 🌾\n\n";

        for (const userId in harvestData) {

            let total = 0;

            for (const crop in harvestData[userId]) {
                total += harvestData[userId][crop];
            }

            leaderboard += `<@${userId}>: ${total}\n`;
        }

        return message.channel.send(leaderboard);
    }

    // ===== PERSONAL HARVEST =====
    if (content === "!myharvest") {

        const userData = harvestData[message.author.id];

        if (!userData) {
            return message.reply("You have no harvest data.");
        }

        let response = `🌾 ${message.author.username}'s Harvest 🌾\n\n`;

        let total = 0;

        for (const crop in userData) {
            response += `${crop}: ${userData[crop]}\n`;
            total += userData[crop];
        }

        response += `\nTotal: ${total}`;

        return message.channel.send(response);
    }

    // ===== TRACK PRODUCE =====
    // Detects:
    // wheat 20
    // corn 15 potato 8

    const words = content.split(/\s+/);

    for (let i = 0; i < words.length; i++) {

        const crop = words[i];
        const amount = parseInt(words[i + 1]);

        if (
            produceList.includes(crop) &&
            !isNaN(amount)
        ) {

            addHarvest(message.author.id, crop, amount);

            message.react("🌾");
        }
    }
});

// ===== READY =====
client.once("ready", () => {
    console.log(`Logged in as ${client.user.tag}`);
});

// ===== LOGIN =====
client.login(process.env.TOKEN);