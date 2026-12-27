import makeWASocket, { useMultiFileAuthState, DisconnectReason, downloadMediaMessage } from '@whiskeysockets/baileys';
import pino from 'pino';
import fs from 'fs';
import express from 'express';
import yts from 'yt-search';
import { getMenu } from './menu.js';

const app = express();
app.get('/', (req, res) => res.send('SITHU-MD is running 🔥'));
app.listen(process.env.PORT || 3000, () => console.log('Server started'));

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('auth_info_baileys');

  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: true
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect } = update;
    if (connection === 'close') {
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      console.log('Connection closed. Reconnecting:', shouldReconnect);
      if (shouldReconnect) startBot();
    } else if (connection === 'open') {
      console.log('✅ SITHU-MD Connected Successfully!');
    }
  });

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const m = messages[0];
    if (!m.message || m.key.fromMe) return;

    const from = m.key.remoteJid;
    const type = Object.keys(m.message)[0];
    const body = type === 'conversation' ? m.message.conversation
      : type === 'extendedTextMessage' ? m.message.extendedTextMessage.text
      : type === 'imageMessage' ? m.message.imageMessage.caption
      : type === 'videoMessage' ? m.message.videoMessage.caption
      : '';

    if (!body || !body.startsWith('.')) return;

    const args = body.slice(1).trim().split(/ +/);
    const command = args.shift().toLowerCase();
    const text = args.join(' ');
    const pushName = m.pushName || 'User';

    const reply = (txt) => sock.sendMessage(from, { text: txt }, { quoted: m });

    switch (command) {
      case 'menu': {
        const menuText = getMenu(pushName);
        await sock.sendMessage(from, {
          image: fs.readFileSync('./IMG-20261227-WA2589.jpg'),
          caption: menuText
        }, { quoted: m });
        break;
      }

      case 'ping': {
        const start = Date.now();
        await reply('🏓 Pong!');
        await reply(`⚡ Speed: ${Date.now() - start}ms\nලස්සන ලමයෝ, බොට් හොඳට වැඩ කරනවා 🔥`);
        break;
      }

      case 'alive':
        await reply('✅ *SITHU-MD* is Alive!\nලස්සන ලමයෝ, මම Online ඉන්නවා 🔥');
        break;

      case 'owner':
        await reply('👑 *Owner:* Sithu\nලස්සන ලමයෝ, මේ බොට් හැදුවේ Sithu 🔥');
        break;

      case 'song': {
        if (!text) return reply('ලස්සන ලමයෝ, සින්දුවේ නම දෙන්න 🎵\nඋදා: .song shape of you');
        const search = await yts(text);
        const video = search.videos[0];
        if (!video) return reply('ලස්සන ලමයෝ, සින්දුව හොයාගන්න බැරි වුණා 😢');
        await sock.sendMessage(from, {
          image: { url: video.thumbnail },
          caption: `🎵 *${video.title}*\n⏱️ ${video.timestamp}\n👀 ${video.views} views\n🔗 ${video.url}\n\nලස්සන ලමයෝ, ඔයා හොයපු සින්දුව මේකයි 🔥`
        }, { quoted: m });
        break;
      }

      case 'video': {
        if (!text) return reply('ලස්සන ලමයෝ, වීඩියෝ එකේ නම දෙන්න 🎬\nඋදා: .video funny cats');
        const search = await yts(text);
        const video = search.videos[0];
        if (!video) return reply('ලස්සන ලමයෝ, වීඩියෝ එක හොයාගන්න බැරි වුණා 😢');
        await sock.sendMessage(from, {
          image: { url: video.thumbnail },
          caption: `🎬 *${video.title}*\n⏱️ ${video.timestamp}\n👀 ${video.views} views\n🔗 ${video.url}\n\nලස්සන ලමයෝ, ඔයා හොයපු වීඩියෝ එක මේකයි 🔥`
        }, { quoted: m });
        break;
      }

      case 'sticker': {
        const quoted = m.message.extendedTextMessage?.contextInfo?.quotedMessage;
        if (!quoted?.imageMessage) return reply('ලස්සන ලමයෝ, Photo එකකට Reply කරලා .sticker ගහන්න 🖼️');
        try {
          const buffer = await downloadMediaMessage(
            { message: quoted },
            'buffer',
            {},
            { logger: pino({ level: 'silent' }), reuploadRequest: sock.updateMediaMessage }
          );
          await sock.sendMessage(from, { sticker: buffer }, { quoted: m });
        } catch {
          await reply('ලස්සන ලමයෝ, Sticker එක හදන්න බැරි වුණා 😢');
        }
        break;
      }

      default:
        await reply('ලස්සන ලමයෝ, ඒ Command එක නෑ 😢\n.menu ගහලා බලන්න 🔥');
    }
  });
}

startBot();
