import makeWASocket, { useMultiFileAuthState, downloadMediaMessage } from "@whiskeysockets/baileys";
import pino from "pino";
import readline from "readline";
import fs from "fs";
import { exec } from "child_process";

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const question = (t) => new Promise(r => rl.question(t, r));

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState("session");
  const sock = makeWASocket({ auth: state, logger: pino({ level: "silent" }), printQRInTerminal: false });

  if (!sock.authState.creds.registered) {
    const number = await question("Bot number eka gahapan (9477xxxxxxx): ");
    const code = await sock.requestPairingCode(number.trim());
    console.log("PAIRING CODE:", code);
  }

  sock.ev.on("creds.update", saveCreds);
  sock.ev.on("connection.update", (u) => {
    if (u.connection === "open") console.log("SITHU MD CONNECT WUNA!");
    if (u.connection === "close") startBot();
  });

  sock.ev.on("messages.upsert", async ({ messages }) => {
    const msg = messages[0];
    if (!msg.message || msg.key.fromMe) return;
    const text = msg.message.conversation || msg.message.extendedTextMessage?.text || msg.message.imageMessage?.caption || "";
    const cmd = text.toLowerCase().trim();
    const jid = msg.key.remoteJid;
    console.log("Message:", text);

    if (cmd === "hi") await sock.sendMessage(jid, { text: "Hi ban! Mama SITHU MD 👑 .menu gahala balapan" });

    if (cmd === ".menu") {
      const up = Math.floor(process.uptime());
      const menuText = `╭━━━〔 👑 *SITHU MD* 👑 〕━━━┈⊷
┃ 👋 Hey, welcome!
┣━━〔 📊 *QUICK VIEW* 〕
┃ Mode › 🔓 Public
┃ Prefix › [ . ]
┃ Uptime › ${Math.floor(up/60)}m ${up%60}s
┣━━〔 📋 *MAIN MENU* 〕
┃ 👋 hi
┃ 📋 .menu
┃ ✅ .alive
┃ 🏓 .ping
┃ 😂 .joke
┃ 🎲 .dice
┃ 🪙 .coin
┃ ❤️ .love nama1 nama2
┃ 🕐 .time
┃ 🖼️ .sticker
╰━━━〔 ⚡ Powered by Sithu 〕━━━┈⊷`;
      await sock.sendMessage(jid, { image: fs.readFileSync("/sdcard/menu.jpg"), caption: menuText });
    }

    if (cmd === ".alive") await sock.sendMessage(jid, { text: "✅ SITHU MD innawa ban! Bot eka wada 🔥" });

    if (cmd === ".ping") {
      const start = Date.now();
      await sock.sendMessage(jid, { text: `🏓 Pong! Speed eka ${Date.now() - start}ms` });
    }

    if (cmd === ".joke") {
      const jokes = ["Teacher: Ai iskole parakku? Lamaya: Para dige board ekak thibba 'Iskole issaraha hemin yanna' kiyala 😂", "Doctor: Oyata rest eka one. Patient: Ethakota bill eka? Doctor: Ekata nam rest ekak na 😂", "Yaluwa: Uba ai phone eka wathurata damme? Mama: Airplane mode eke thibbe, pihinnath puluwan athi kiyala hithuwa 😂"];
      await sock.sendMessage(jid, { text: jokes[Math.floor(Math.random() * jokes.length)] });
    }

    if (cmd === ".dice") await sock.sendMessage(jid, { text: `🎲 Dadu kete: ${Math.floor(Math.random() * 6) + 1}` });

    if (cmd === ".coin") await sock.sendMessage(jid, { text: Math.random() < 0.5 ? "🪙 Head!" : "🪙 Tail!" });

    if (cmd.startsWith(".love")) {
      const names = text.split(" ").slice(1);
      if (names.length < 2) return sock.sendMessage(jid, { text: "❤️ Mehema gahapan: .love Sithu Nimal" });
      await sock.sendMessage(jid, { text: `❤️ ${names[0]} + ${names[1]} = ${Math.floor(Math.random() * 101)}% love!` });
    }

    if (cmd === ".time") await sock.sendMessage(jid, { text: `🕐 ${new Date().toLocaleString("en-GB", { timeZone: "Asia/Colombo" })}` });

    if (cmd === ".sticker" && msg.message.imageMessage) {
      await sock.sendMessage(jid, { text: "⏳ Sticker eka hadanawa..." });
      const buffer = await downloadMediaMessage(msg, "buffer", {});
      fs.writeFileSync("input.jpg", buffer);
      exec('ffmpeg -y -i input.jpg -vf "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=white@0" -c:v libwebp output.webp', async (err) => {
        if (err) return sock.sendMessage(jid, { text: "❌ Sticker eka hadanna bari wuna ban" });
        await sock.sendMessage(jid, { sticker: fs.readFileSync("output.webp") });
      });
    }
  });
}
startBot();