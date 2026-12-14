'use strict';
// ---------------------------------------------------------------------
// THE LAST ECLIPSE - multiplayer server
//   One program, one port (9898 by default):
//     http://<your-vps>:9898/      the game itself (the files in ./public)
//     ws://<your-vps>:9898/ws      the WebSocket the game talks to
//   It keeps the lobbies (rooms with an id), and passes the messages of a
//   game between the players of a room. The game itself runs in the browsers:
//   the leader's browser moves the enemies and ORIOS, the others follow.
//   Start:  npm install   then   node server.js      (PORT=9898 by default)
// ---------------------------------------------------------------------
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');

const PORT = parseInt(process.env.PORT || '9898', 10);
const PUBLIC = path.resolve(process.env.PUBLIC_DIR || path.join(__dirname, 'public'));
const VERSION = 3;                      // 3: modes (Story / Points) and the lobby chat. The game checks it
const MAX_PLAYERS = 4;                 // players in one room
const HEROES = ['alexander', 'alex'];
const DIFFS = ['easy', 'medium', 'hard'];       // how hard the game is (the leader chooses in the lobby)
const MODES = ['story', 'points'];              // story: the maps and THE REAPER, no cutscenes; points: the arena, level 1 to forever
const CHAT_LEN = 120;                           // letters in one chat message (T in the lobby)
const CHAT_GAP = 600;                           // ms between two chat messages of one player
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // no 0 / O / 1 / I: easy to read and type
const MAX_MSG = 64 * 1024;             // bytes
const MAX_RATE = 240;                  // messages per second per player (a game sends about 40)

const log = (...a) => console.log(new Date().toISOString().slice(0, 19).replace('T', ' '), ...a);

// ---- the game files ----
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg',
  '.wav': 'audio/wav', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
};
function serveFile(req, res) {
  let url;
  try { url = decodeURIComponent((req.url || '/').split('?')[0]); } catch (e) { res.writeHead(400); return res.end('bad request'); }
  if (url === '/health') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ok: true, version: VERSION, rooms: rooms.size, players: clients.size })); }
  if (url.endsWith('/')) url += 'index.html';
  const file = path.resolve(PUBLIC, '.' + url);
  if (!file.startsWith(PUBLIC + path.sep) && file !== PUBLIC) { res.writeHead(403); return res.end('forbidden'); }
  if (path.basename(file).startsWith('.') || file.includes(path.sep + 'server' + path.sep)) { res.writeHead(404); return res.end('not found'); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('not found'); }
    const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const head = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': /\.(js|css|html)$/.test(file) ? 'no-cache' : 'public, max-age=3600' };
    const range = req.headers.range && /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
    if (range) {                                  // the browser asks for a part of a sound file
      let a = range[1] === '' ? st.size - parseInt(range[2], 10) : parseInt(range[1], 10);
      let b = range[1] !== '' && range[2] !== '' ? parseInt(range[2], 10) : st.size - 1;
      if (isNaN(a) || isNaN(b) || a < 0 || a > b || b >= st.size) { res.writeHead(416, { 'Content-Range': 'bytes */' + st.size }); return res.end(); }
      res.writeHead(206, Object.assign(head, { 'Content-Range': `bytes ${a}-${b}/${st.size}`, 'Content-Length': b - a + 1 }));
      if (req.method === 'HEAD') return res.end();
      return fs.createReadStream(file, { start: a, end: b }).pipe(res);
    }
    res.writeHead(200, Object.assign(head, { 'Content-Length': st.size }));
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}
const server = http.createServer(serveFile);

// ---- players and rooms ----
const clients = new Map();             // id -> client
const rooms = new Map();               // code -> room
let nextId = 1;

function clean(s, n) { return String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n); }
function send(c, msg) { if (c.ws.readyState === 1) { try { c.ws.send(JSON.stringify(msg)); } catch (e) {} } }
function newCode() {
  for (;;) {
    let s = '';
    const b = crypto.randomBytes(5);
    for (let i = 0; i < 5; i++) s += CODE_CHARS[b[i] % CODE_CHARS.length];
    if (!rooms.has(s)) return s;
  }
}
function playerInfo(c, room, to) {               // the player ID is only sent to its own player: the others never see it
  const o = { id: c.id, name: c.name, hero: c.hero, ready: c.ready, slot: c.slot, leader: room.leader === c.id };
  if (to === c) o.uid = c.uid;
  return o;
}
function lobbyMsg(room, c) {
  return { t: 'lobby', code: room.code, leader: room.leader, you: c.id, started: room.started, max: MAX_PLAYERS, diff: room.diff, mode: room.mode,
    players: [...room.players.values()].sort((a, b) => a.slot - b.slot).map(p => playerInfo(p, room, c)) };
}
function sendLobby(room) { for (const p of room.players.values()) send(p, lobbyMsg(room, p)); }
function freeSlot(room) { const used = new Set([...room.players.values()].map(p => p.slot)); for (let i = 0; i < MAX_PLAYERS; i++) if (!used.has(i)) return i; return -1; }

function leaveRoom(c, why) {
  const room = c.room;
  if (!room) return;
  room.players.delete(c.id);
  c.room = null; c.ready = false;
  if (room.leader === c.id || room.players.size === 0) {          // the leader is gone: the room closes
    for (const p of room.players.values()) { p.room = null; p.ready = false; send(p, { t: 'closed', why: why || 'The leader left the room.' }); }
    rooms.delete(room.code);
    log(`room ${room.code} closed (${rooms.size} open)`);
    return;
  }
  if (room.started) for (const p of room.players.values()) send(p, { t: 'gone', id: c.id, name: c.name });
  sendLobby(room);
}

function onMessage(c, msg) {
  switch (msg.t) {
    case 'hello':                                 // who you are: the name and the id from your profile
      c.name = clean(msg.name, 16) || 'Player';
      c.uid = clean(msg.uid, 16) || 'AX-' + crypto.randomBytes(3).toString('hex').toUpperCase();
      send(c, { t: 'welcome', id: c.id, v: VERSION });
      return;
    case 'ping': send(c, { t: 'pong', n: msg.n }); return;
    case 'host': {                                // a new room, you are its leader
      if (c.room) leaveRoom(c);
      const room = { code: newCode(), leader: c.id, players: new Map(), started: false, made: Date.now(), diff: DIFFS.includes(msg.diff) ? msg.diff : 'medium', mode: MODES.includes(msg.mode) ? msg.mode : 'story' };
      rooms.set(room.code, room);
      c.room = room; c.slot = 0; c.ready = false; c.hero = HEROES.includes(msg.hero) ? msg.hero : 'alexander';
      room.players.set(c.id, c);
      log(`room ${room.code} opened by ${c.name} (${rooms.size} open)`);
      sendLobby(room);
      return;
    }
    case 'join': {
      const code = clean(msg.code, 8).toUpperCase().replace(/[^A-Z0-9]/g, '');
      const room = rooms.get(code);
      if (!room) return send(c, { t: 'err', why: 'join', msg: 'No room with the id ' + (code || '(empty)') + '.' });
      if (room.started) return send(c, { t: 'err', why: 'join', msg: 'This game has already started.' });
      if (room.players.size >= MAX_PLAYERS) return send(c, { t: 'err', why: 'join', msg: 'This room is full (' + MAX_PLAYERS + ' players).' });
      if (c.room) leaveRoom(c);
      c.room = room; c.slot = freeSlot(room); c.ready = false; c.hero = HEROES.includes(msg.hero) ? msg.hero : 'alexander';
      room.players.set(c.id, c);
      log(`${c.name} joined room ${room.code} (${room.players.size}/${MAX_PLAYERS})`);
      sendLobby(room);
      return;
    }
    case 'hero': {
      if (!c.room || c.room.started || !HEROES.includes(msg.hero)) return;
      c.hero = msg.hero; sendLobby(c.room); return;
    }
    case 'diff': {                                // the leader chooses how hard the game is (everybody sees it in the lobby)
      if (!c.room || c.room.started || c.room.leader !== c.id || !DIFFS.includes(msg.diff)) return;
      c.room.diff = msg.diff; sendLobby(c.room); return;
    }
    case 'mode': {                                // the leader chooses the mode: Story or Points
      if (!c.room || c.room.started || c.room.leader !== c.id || !MODES.includes(msg.mode)) return;
      c.room.mode = msg.mode; sendLobby(c.room); return;
    }
    case 'chat': {                                // T in the lobby: a message to everybody in the room
      const room = c.room, now = Date.now(), text = clean(msg.text, CHAT_LEN);
      if (!room || !text || now - (c.chatT || 0) < CHAT_GAP) return;
      c.chatT = now;
      for (const p of room.players.values()) send(p, { t: 'chat', id: c.id, name: c.name, text, at: now });
      return;
    }
    case 'ready': {                               // only the players who are not the leader say "ready"
      if (!c.room || c.room.started || c.room.leader === c.id) return;
      c.ready = !!msg.on; sendLobby(c.room); return;
    }
    case 'start': {
      const room = c.room;
      if (!room || room.started) return;
      if (room.leader !== c.id) return send(c, { t: 'err', why: 'start', msg: 'Only the leader can start the game.' });
      const waiting = [...room.players.values()].filter(p => p.id !== room.leader && !p.ready);
      if (waiting.length) return send(c, { t: 'err', why: 'start', msg: 'Waiting for ' + waiting.map(p => p.name).join(', ') + ' to be ready.' });
      room.started = true;
      const list = [...room.players.values()].sort((a, b) => a.slot - b.slot);
      for (const p of room.players.values()) send(p, { t: 'start', code: room.code, leader: room.leader, you: p.id, players: list.map(q => playerInfo(q, room, p)), diff: room.diff, mode: room.mode });
      log(`room ${room.code} started with ${list.length} player(s), ${room.mode}, ${room.diff}`);
      return;
    }
    case 'leave': leaveRoom(c); send(c, { t: 'left' }); return;
    case 'r': {                                   // a message of the game: to one player (to) or to everybody else in the room
      const room = c.room;
      if (!room || !room.started || !msg.d || typeof msg.d !== 'object') return;
      const out = JSON.stringify({ t: 'r', from: c.id, d: msg.d });
      if (msg.to !== undefined) { const p = room.players.get(msg.to); if (p && p.ws.readyState === 1) p.ws.send(out); return; }
      for (const p of room.players.values()) if (p !== c && p.ws.readyState === 1) p.ws.send(out);
      return;
    }
  }
}

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: MAX_MSG });
wss.on('connection', (ws, req) => {
  const c = { id: nextId++, ws, name: 'Player', uid: '', hero: 'alexander', room: null, ready: false, slot: 0, alive: true, rate: 0, rateT: Date.now() };
  clients.set(c.id, c);
  log(`+ client ${c.id} from ${req.socket.remoteAddress} (${clients.size} online)`);
  ws.on('pong', () => { c.alive = true; });
  ws.on('message', data => {
    const now = Date.now();
    if (now - c.rateT > 1000) { c.rateT = now; c.rate = 0; }
    if (++c.rate > MAX_RATE) return;              // too many messages: the extra ones are dropped
    let msg;
    try { msg = JSON.parse(data); } catch (e) { return; }
    if (msg && typeof msg.t === 'string') { try { onMessage(c, msg); } catch (e) { log('error', e && e.stack || e); } }
  });
  ws.on('close', () => { leaveRoom(c, 'The leader left the game.'); clients.delete(c.id); log(`- client ${c.id} (${clients.size} online)`); });
  ws.on('error', () => {});
});
setInterval(() => {                               // a player whose connection died is removed after 30 s
  for (const c of clients.values()) {
    if (!c.alive) { try { c.ws.terminate(); } catch (e) {} continue; }
    c.alive = false; try { c.ws.ping(); } catch (e) {}
  }
}, 15000);

server.listen(PORT, '0.0.0.0', () => {
  log(`The Last Eclipse server on port ${PORT} (version ${VERSION})`);
  log(`  the game:      http://<this-server>:${PORT}/`);
  log(`  the websocket: ws://<this-server>:${PORT}/ws`);
  if (!fs.existsSync(path.join(PUBLIC, 'index.html'))) log(`  (no game in ${PUBLIC}: only the websocket works)`);
});
