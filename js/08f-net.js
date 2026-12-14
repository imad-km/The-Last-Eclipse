'use strict';
// ---------------------------------------------------------------------
// 8f. MULTIPLAYER  (the server is in the folder server/, see server/README.md)
//    Your profile:  the first time the game opens it asks your name and gives
//                   you a player ID (both remembered in this browser).
//    Host:          makes a room on the server; the lobby shows its ID, the
//                   players, their heroes and who is ready. Only the leader starts.
//    Join:          type the room ID of your friend.
//    In the game:   every player moves his own hero and sends where he is 20 times
//                   a second. The leader's game moves the enemies and ORIOS and
//                   sends them 15 times a second; the others draw them. A blow of a
//                   player who is not the leader is sent to the leader, who deals
//                   the damage; an enemy blow on a player is sent to that player.
//                   Players cannot hurt each other.
// ---------------------------------------------------------------------
const NET_SERVER = 'ws://185.218.126.87:9898/ws';     // your VPS. When the game is opened from the server itself, its own address is used
const NET_SEND = 1 / 20, NET_WORLD = 1 / 15;      // how often a player sends himself, how often the leader sends the world
const NET_SPACE = 60;                             // pixels between two players when they arrive somewhere (about 1 m)
const NET_FALL_OFF = [-35, 35, -105, 105];        // where each player stands when the ground of the cave breaks (70 px = about 1 m apart)

const NET = {
  url: (() => {
    try {
      const q = new URLSearchParams(location.search).get('server');
      if (q) return q;
      if (location.protocol === 'http:' || location.protocol === 'https:') return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws';
    } catch (e) {}
    return NET_SERVER;
  })(),
  ws: null, id: 0, ok: false, on: false, host: false, leader: 0, slot: 0, code: '', diff: '',
  lobby: null, peers: new Map(), by: 0, sendT: 0, worldT: 0, pingT: 0, ping: 0, pingN: 0, pingAt: 0,
  pendingFall: null, fallAsk: 0, exitAsk: 0, wantReady: false, hero: 'alexander', onMsg: null,
};

// ---------------------------------------------------------------------
// your profile: name + player ID (localStorage)
// ---------------------------------------------------------------------
const PROFILE_KEY = 'alexander.profile';
let profile = null;
try { profile = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null'); } catch (e) { profile = null; }
function newUid() {
  const C = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = 'AX-';
  for (let i = 0; i < 5; i++) s += C[Math.floor(Math.random() * C.length)];
  return s;
}
function profileOk() { return !!(profile && profile.name && profile.uid); }
function saveProfile() { try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch (e) {} menuProfileShow(); }

const profileEl = document.getElementById('profile'), profileForm = document.getElementById('profile-form');
const profileName = document.getElementById('profile-name'), profileUid = document.getElementById('profile-uid'), profileErr = document.getElementById('profile-err');
const menuProfile = document.getElementById('menu-profile');
let profileDraftUid = '';
function showProfile() {                         // the first time, or "Change" in the menu
  G.mode = 'profile';
  menuEl.hidden = true;
  profileDraftUid = profile && profile.uid ? profile.uid : newUid();
  profileName.value = profile && profile.name ? profile.name : '';
  profileUid.textContent = profileDraftUid;
  profileErr.textContent = '';
  profileEl.hidden = false;
  setTimeout(() => { try { profileName.focus(); } catch (e) {} }, 30);
}
profileForm.addEventListener('submit', e => {
  e.preventDefault();
  const name = profileName.value.replace(/[\u0000-\u001f<>]/g, '').trim();
  if (name.length < 2) { profileErr.textContent = 'Your name needs 2 letters or more.'; return; }
  profile = { name: name.slice(0, 16), uid: profileDraftUid };
  saveProfile();
  profileEl.hidden = true;
  showMenu();
});
function menuProfileShow() {
  if (!menuProfile) return;
  menuProfile.querySelector('.mp-name').textContent = profileOk() ? profile.name : '';
  menuProfile.querySelector('.mp-uid').textContent = profileOk() ? profile.uid : '';
}
menuProfile.querySelector('button').addEventListener('click', () => { if (G.mode === 'menu') showProfile(); });
menuProfileShow();

// ---------------------------------------------------------------------
// the connection
// ---------------------------------------------------------------------
function netSendRaw(m) { const ws = NET.ws; if (ws && ws.readyState === 1) { try { ws.send(JSON.stringify(m)); return true; } catch (e) {} } return false; }
function netSend(d, to) { const m = { t: 'r', d }; if (to !== undefined) m.to = to; netSendRaw(m); }   // a message of the game
function netConnect() {                           // resolves when the server knows who you are
  return new Promise((ok, fail) => {
    if (NET.ws && NET.ok && NET.ws.readyState === 1) { ok(); return; }
    netClose();
    let ws, done = false;
    const timer = setTimeout(() => { if (!done) { done = true; try { ws.close(); } catch (e) {} fail(new Error('The server does not answer (' + NET.url + ').')); } }, 8000);
    try { ws = new WebSocket(NET.url); } catch (e) { clearTimeout(timer); fail(new Error('Cannot open ' + NET.url + '.')); return; }
    NET.ws = ws;
    ws.onopen = () => netSendRaw({ t: 'hello', name: profile.name, uid: profile.uid });
    ws.onmessage = ev => {
      let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.t === 'welcome' && !done) { done = true; clearTimeout(timer); NET.id = m.id; NET.ok = true; NET.serverV = +m.v || 1; ok(); return; }
      netOnMessage(m);
    };
    ws.onerror = () => {};
    ws.onclose = () => {
      const was = NET.ok; NET.ok = false;
      if (!done) { done = true; clearTimeout(timer); fail(new Error('Cannot reach the server (' + NET.url + '). Is it running?')); return; }
      if (NET.ws === ws) { NET.ws = null; if (was) netLost('The connection to the server was lost.'); }
    };
  });
}
function netClose() { const ws = NET.ws; NET.ws = null; NET.ok = false; if (ws) { ws.onclose = null; try { ws.close(); } catch (e) {} } }
function netOnMessage(m) {
  switch (m.t) {
    case 'lobby': NET.lobby = m; NET.code = m.code; NET.leader = m.leader; if (NET.onMsg) NET.onMsg(m); lobbyShow(); break;
    case 'err': if (NET.onMsg) NET.onMsg(m); else lobbySay(m.msg, true); break;
    case 'start': netStartGame(m); break;
    case 'chat': chatAdd(m); break;
    case 'closed': netRoomClosed(m.why || 'The room was closed.'); break;
    case 'gone': netPeerGone(m.id, m.name); break;
    case 'pong': if (m.n === NET.pingN) { NET.ping = Math.round(performance.now() - NET.pingAt); lobbyPing(); } break;
    case 'r': netOnRelay(m.from, m.d); break;
  }
}
function netPingNow() { NET.pingN++; NET.pingAt = performance.now(); netSendRaw({ t: 'ping', n: NET.pingN }); }
setInterval(() => { if (NET.ok && (G.mode === 'net' || NET.on)) netPingNow(); }, 2000);

// ---------------------------------------------------------------------
// the screens: Join (room ID), the progress bar, the lobby
// ---------------------------------------------------------------------
const netEl = document.getElementById('net');
const netJoin = document.getElementById('net-join'), joinCode = document.getElementById('join-code'), joinErr = document.getElementById('join-err');
const netWait = document.getElementById('net-wait'), waitTitle = document.getElementById('wait-title'), waitFill = document.getElementById('wait-fill'), waitNote = document.getElementById('wait-note');
const netLobby = document.getElementById('net-lobby'), lobbyCode = document.getElementById('lobby-code'), lobbyRows = document.getElementById('lobby-rows');
const lobbyNote = document.getElementById('lobby-note'), lobbyMain = document.getElementById('lobby-main'), lobbyHero = document.getElementById('lobby-hero-name');
const lobbyPingEl = document.getElementById('lobby-ping');
let waitTimer = 0, waitTo = 0, waitAt = 0;

function netPage(page) {                          // 'join', 'wait' or 'lobby'
  G.mode = 'net'; clearInput();
  menuEl.hidden = false; menuEl.classList.add('behind'); netEl.hidden = false;   // the camp of the menu stays behind
  netJoin.hidden = page !== 'join'; netWait.hidden = page !== 'wait'; netLobby.hidden = page !== 'lobby';
  if (page === 'join') setTimeout(() => { try { joinCode.focus(); joinCode.select(); } catch (e) {} }, 30);
}
function netHide() { netEl.hidden = true; clearInterval(waitTimer); menuEl.classList.remove('behind'); if (G.mode !== 'menu') menuEl.hidden = true; }
function waitShow(title, to, note) {              // the progress bar: it glides to "to" (0..1)
  netPage('wait');
  waitTitle.textContent = title; waitNote.textContent = note || '';
  waitTo = to;
  clearInterval(waitTimer);
  waitTimer = setInterval(() => { waitAt += (waitTo - waitAt) * 0.18; waitFill.style.width = Math.round(waitAt * 100) + '%'; }, 30);
}
function netBackToMenu() { netHide(); NET.onMsg = null; showMenu(); menuPage('multi'); }

async function netHost() {                        // Host: a new room
  if (!profileOk()) { showProfile(); return; }
  waitAt = 0; waitShow('Connecting...', 0.45, NET.url);
  try { await netConnect(); } catch (e) { waitShow('Connection failed', 1, e.message); setTimeout(() => { if (G.mode === 'net' && !netWait.hidden) netBackToMenu(); }, 2600); return; }
  waitShow('Creating your room...', 0.8, '');
  NET.onMsg = m => { if (m.t === 'lobby') { NET.onMsg = null; waitShow('Room ready', 1, ''); } };
  netSendRaw({ t: 'host', hero: NET.hero || SETTINGS.hero || 'alexander', diff: SETTINGS.difficulty, mode: netModePref() });
}
function netJoinPage() {
  if (!profileOk()) { showProfile(); return; }
  joinErr.textContent = '';
  netPage('join');
}
async function netJoinGo() {                     // Join: the progress bar, then the lobby (or why not)
  const code = joinCode.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  joinCode.value = code;
  if (code.length < 5) { joinErr.textContent = 'A room ID has 5 letters and numbers.'; return; }
  waitAt = 0; waitShow('Connecting...', 0.4, NET.url);
  try { await netConnect(); } catch (e) { netPage('join'); joinErr.textContent = e.message; return; }
  waitShow('Joining room ' + code + '...', 0.85, 'checking the room');
  NET.onMsg = m => {
    if (m.t === 'lobby') { NET.onMsg = null; waitShow('Joined!', 1, ''); }
    else if (m.t === 'err') { NET.onMsg = null; netPage('join'); joinErr.textContent = m.msg; }
  };
  netSendRaw({ t: 'join', code, hero: NET.hero || SETTINGS.hero || 'alexander' });
}
function lobbySay(text, bad) { lobbyNote.textContent = text || ''; lobbyNote.classList.toggle('bad', !!bad); }
function lobbyPing() { if (lobbyPingEl) lobbyPingEl.textContent = NET.ping ? 'ping ' + NET.ping + ' ms' : ''; }
function lobbyMe() { return NET.lobby ? NET.lobby.players.find(p => p.id === NET.id) : null; }
function heroFace(id, size) {                     // a small picture of the hero's face for the lobby table
  const cv = document.createElement('canvas'); cv.width = cv.height = size; cv.className = 'lobby-face';
  const h = HEROES[id], s = h && h.sprites && h.sprites.idle, f = h && h.face;
  if (s && s.ready && f) { const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(s.img, f.x, f.y, f.size, f.size, 0, 0, size, size); }
  return cv;
}
function lobbyShow() {                            // draws the table of the lobby again
  const L = NET.lobby;
  if (!L || NET.on) return;
  setTimeout(() => {
    if (!NET.lobby || NET.on) return;
    netPage('lobby');
    lobbyCode.textContent = L.code;
    lobbyRows.textContent = '';
    for (let i = 0; i < L.max; i++) {
      const p = L.players.find(q => q.slot === i), tr = document.createElement('tr');
      const td = t => { const c = document.createElement('td'); if (t !== undefined) c.textContent = t; tr.appendChild(c); return c; };
      td(String(i + 1));
      if (!p) { tr.className = 'empty'; td(''); const n = td('waiting for a player...'); n.colSpan = 3; lobbyRows.appendChild(tr); continue; }
      if (p.id === NET.id) tr.className = 'me';
      const hc = td(); hc.className = 'hero-cell'; hc.appendChild(heroFace(p.hero, 32)); const hn = document.createElement('span'); hn.textContent = HEROES[p.hero] ? HEROES[p.hero].name : p.hero; hc.appendChild(hn);
      td(p.name + (p.id === NET.id ? ' (you)' : ''));
      td(p.id === NET.id ? (p.uid || profile.uid) : '-').className = p.id === NET.id ? 'uid' : 'uid hidden';   // the ID of the others is never shown (the server does not even send it)
      const st = td(p.leader ? 'Leader' : p.ready ? 'Ready' : 'Not ready');
      st.className = 'st ' + (p.leader ? 'lead' : p.ready ? 'ready' : 'wait');
      lobbyRows.appendChild(tr);
    }
    const me = lobbyMe();
    NET.hero = me ? me.hero : NET.hero;
    lobbyHero.textContent = HEROES[NET.hero] ? HEROES[NET.hero].name : NET.hero;
    const amLeader = L.leader === NET.id;
    lobbyModeShow(L, amLeader);
    lobbyDiffShow(L, amLeader);
    const others = L.players.filter(p => !p.leader), notReady = others.filter(p => !p.ready);
    if (amLeader) {
      lobbyMain.textContent = 'Start game';
      lobbyMain.disabled = notReady.length > 0;
      lobbySay(others.length === 0 ? 'Give the room ID ' + L.code + ' to your friends. You can also start alone.'
        : notReady.length ? 'Waiting for ' + notReady.map(p => p.name).join(', ') + ' to be ready.' : 'Everybody is ready: start the game!');
    } else {
      lobbyMain.textContent = me && me.ready ? 'Not ready' : 'Ready';
      lobbyMain.disabled = false;
      lobbySay(me && me.ready ? 'You are ready. Waiting for the leader to start.' : 'Press Ready when you are ready. Only the leader can start.');
    }
    lobbyPing();
    if (!lobbyEl().contains(document.activeElement)) { try { lobbyMain.focus(); } catch (e) {} }
    if (!NET.chatHello) { NET.chatHello = true; chatAdd({ sys: true, text: netServerOld() ? NET_OLD_TEXT : 'Press T to chat with the room.' }); }
    if (netServerOld()) { lobbySay(NET_OLD_TEXT, true); chatInput.disabled = true; chatInput.placeholder = 'Update the server to chat'; }
    else { chatInput.disabled = false; chatInput.placeholder = 'Press T to write, Enter to send'; }
  }, NET.lobbyShown ? 0 : 350);                   // the first time: let "Room ready" / "Joined!" show for a moment
  NET.lobbyShown = true;
}
function lobbyEl() { return netLobby; }
const DIFF_ORDER = ['easy', 'medium', 'hard'];
function lobbyDiffShow(L, amLeader) {            // the difficulty: the leader changes it, the others see it
  const d = DIFFICULTY[L.diff] ? L.diff : 'medium';
  document.getElementById('lobby-diff-name').textContent = DIFFICULTY[d].label;
  document.getElementById('lobby-diff-name').className = 'diff-' + d;
  for (const id of ['diff-prev', 'diff-next']) { const b = document.getElementById(id); b.hidden = !amLeader; }
  document.getElementById('lobby-diff-note').textContent = DIFFICULTY[d].note + (amLeader ? '' : '  (the leader chooses)');
}
function lobbyDiffStep(dir) {
  const L = NET.lobby; if (!L || L.leader !== NET.id) return;
  const i = Math.max(0, DIFF_ORDER.indexOf(L.diff || 'medium')), n = DIFF_ORDER[clamp(i + dir, 0, DIFF_ORDER.length - 1)];
  if (n === L.diff) return;
  SETTINGS.difficulty = n; saveSettings();       // also the difficulty of your games alone
  netSendRaw({ t: 'diff', diff: n });
}
// ---- the server must be the new one (server/server.js VERSION) for the modes and the chat ----
const NET_SERVER_NEED = 3;
const NET_OLD_TEXT = 'The server is an old version: Mode and Chat need the new server.js. Update the VPS (alexander-server.zip) and restart it.';
function netServerOld() { return (NET.serverV || 1) < NET_SERVER_NEED; }
// ---- the mode: the leader chooses, the others see it ----
const NET_MODES = {
  story:  { label: 'Story',  note: 'The maps of the story and THE REAPER, together. No cutscenes.' },
  points: { label: 'Points', note: 'The arena: level 1 to forever. Every blow and every kill gives points, everybody sees them. Each level is harder, with more enemies.' },
};
const MODE_ORDER = Object.keys(NET_MODES);
function netModePref() { try { const m = localStorage.getItem('alexander.netmode'); return NET_MODES[m] ? m : 'story'; } catch (e) { return 'story'; } }
function lobbyModeShow(L, amLeader) {
  const m = NET_MODES[L.mode] ? L.mode : 'story', name = document.getElementById('lobby-mode-name');
  name.textContent = NET_MODES[m].label; name.className = 'mode-' + m;
  for (const id of ['mode-prev', 'mode-next']) document.getElementById(id).hidden = !amLeader;
  document.getElementById('lobby-mode-note').textContent = NET_MODES[m].note + (amLeader ? '' : '  (the leader chooses)');
  const pts = m === 'points';                     // Points: the arena makes its own difficulty (it starts Easy and grows)
  document.getElementById('lobby-diff-row').hidden = pts;
  document.getElementById('lobby-diff-note').hidden = pts;
}
function lobbyModeStep(dir) {
  const L = NET.lobby; if (!L || L.leader !== NET.id) return;
  if (netServerOld()) { lobbySay(NET_OLD_TEXT, true); return; }
  const i = Math.max(0, MODE_ORDER.indexOf(L.mode || 'story')), n = MODE_ORDER[(i + dir + MODE_ORDER.length) % MODE_ORDER.length];
  if (n === L.mode) return;
  try { localStorage.setItem('alexander.netmode', n); } catch (e) {}
  netSendRaw({ t: 'mode', mode: n });
}

// ---- the chat of the lobby: T writes, Enter sends, Esc closes ----
const chatLog = document.getElementById('chat-log'), chatInput = document.getElementById('chat-input');
const CHAT_KEEP = 60;                              // messages kept in the box
function chatAdd(m) {
  if (!chatLog) return;
  const li = document.createElement('li');
  if (m.sys) { li.className = 'sys'; li.textContent = m.text; }
  else {
    if (m.id === NET.id) li.className = 'me';
    const d = new Date(m.at || Date.now()), tm = document.createElement('span'); tm.className = 'tm';
    tm.textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    const b = document.createElement('b'); b.textContent = (m.name || 'Player') + ':';
    li.append(tm, b, document.createTextNode(m.text || ''));
    if (m.id !== NET.id && Sfx.chat) Sfx.chat();
  }
  chatLog.appendChild(li);
  while (chatLog.children.length > CHAT_KEEP) chatLog.removeChild(chatLog.firstChild);
  chatLog.scrollTop = chatLog.scrollHeight;
}
function chatClear() { if (chatLog) chatLog.textContent = ''; NET.chatHello = false; }
function chatOpen() { try { chatInput.focus(); } catch (e) {} }
function chatSend() {
  const t = chatInput.value.replace(/\s+/g, ' ').trim().slice(0, 120);
  chatInput.value = '';
  if (!t || !NET.lobby) return;
  if (netServerOld()) { chatAdd({ sys: true, text: NET_OLD_TEXT }); return; }
  if (!netSendRaw({ t: 'chat', text: t })) chatAdd({ sys: true, text: 'Not sent: no connection to the server.' });
}
if (chatInput) {
  chatInput.addEventListener('focus', () => chatInput.parentElement.classList.add('typing'));
  chatInput.addEventListener('blur', () => chatInput.parentElement.classList.remove('typing'));
  chatInput.addEventListener('keydown', e => {
    e.stopPropagation();                          // typing here never moves the lobby (Esc does not leave the room)
    if (e.key === 'Enter') { e.preventDefault(); chatSend(); }
    else if (e.key === 'Escape') { e.preventDefault(); chatInput.value = ''; chatInput.blur(); try { lobbyMain.focus(); } catch (err) {} }
  });
}
window.addEventListener('keydown', e => {          // T in the lobby: write
  if (G.mode !== 'net' || netLobby.hidden || e.ctrlKey || e.metaKey || e.altKey || e.code !== 'KeyT') return;
  if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) return;
  e.preventDefault(); chatOpen();
});
function lobbyHeroStep(dir) {
  const ids = SELECT_ORDER, i = Math.max(0, ids.indexOf(NET.hero));
  NET.hero = ids[(i + dir + ids.length) % ids.length];
  SETTINGS.hero = NET.hero; saveSettings();
  netSendRaw({ t: 'hero', hero: NET.hero });
  Sfx.selectSound && Sfx.selectSound(NET.hero);
}
function lobbyLeave() { netSendRaw({ t: 'leave' }); NET.lobby = null; NET.lobbyShown = false; chatClear(); netClose(); netBackToMenu(); }
function netRoomClosed(why) {
  NET.lobby = null; NET.lobbyShown = false; chatClear();
  if (NET.on) { netLost(why); return; }
  if (G.mode === 'net') { netPage('join'); joinErr.textContent = why; }
}

document.getElementById('join-go').addEventListener('click', netJoinGo);
document.getElementById('join-back').addEventListener('click', netBackToMenu);
document.getElementById('wait-cancel').addEventListener('click', () => { NET.onMsg = null; if (NET.lobby) netSendRaw({ t: 'leave' }); NET.lobby = null; NET.lobbyShown = false; netClose(); netBackToMenu(); });
document.getElementById('lobby-leave').addEventListener('click', lobbyLeave);
document.getElementById('hero-prev').addEventListener('click', () => lobbyHeroStep(-1));
document.getElementById('hero-next').addEventListener('click', () => lobbyHeroStep(1));
document.getElementById('diff-prev').addEventListener('click', () => lobbyDiffStep(-1));
document.getElementById('diff-next').addEventListener('click', () => lobbyDiffStep(1));
document.getElementById('mode-prev').addEventListener('click', () => lobbyModeStep(-1));
document.getElementById('mode-next').addEventListener('click', () => lobbyModeStep(1));
document.getElementById('lobby-copy').addEventListener('click', () => {
  const t = NET.code; try { navigator.clipboard.writeText(t).then(() => lobbySay('Room ID copied: ' + t)); } catch (e) { lobbySay('Room ID: ' + t); }
});
lobbyMain.addEventListener('click', () => {
  const L = NET.lobby; if (!L) return;
  if (L.leader === NET.id) netSendRaw({ t: 'start' });   // the difficulty of the room (chosen above) goes with it
  else { const me = lobbyMe(); netSendRaw({ t: 'ready', on: !(me && me.ready) }); }
});
joinCode.addEventListener('input', () => { const v = joinCode.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); if (v !== joinCode.value) joinCode.value = v; joinErr.textContent = ''; });
joinCode.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); netJoinGo(); } });
netEl.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  e.preventDefault();
  if (!netLobby.hidden) lobbyLeave(); else if (!netJoin.hidden) netBackToMenu();
});
profileEl.addEventListener('keydown', e => { if (e.key === 'Escape' && profileOk()) { e.preventDefault(); profileEl.hidden = true; showMenu(); } });

// ---------------------------------------------------------------------
// the game starts for everybody in the room
// ---------------------------------------------------------------------
function netStartGame(m) {
  NET.onMsg = null; netHide();
  NET.on = true; NET.host = m.leader === NET.id; NET.leader = m.leader; NET.code = m.code; NET.diff = m.diff || 'medium';
  NET.mode = NET_MODES[m.mode] ? m.mode : 'story';
  NET.names = {}; for (const p of m.players) NET.names[p.id] = { name: p.name, hero: p.hero, slot: p.slot };
  G.points = NET.mode === 'points' ? pointsNew() : null;   // Points: the arena (js/08m-points.js)
  chatClear();
  NET.peers.clear(); NET.pendingFall = null; NET.sendT = NET.worldT = 0;
  const me = m.players.find(p => p.id === NET.id);
  NET.slot = me ? me.slot : 0; NET.hero = me ? me.hero : NET.hero;
  for (const p of m.players) if (p.id !== NET.id) NET.peers.set(p.id, netPeer(p));
  G.netMenu = false;
  useHero(NET.hero);
  beginGame();                                    // the loading screen, the map, the beam (js/08e-intro.js)
  G.netNote = { text: NET.host ? 'You lead this game' : 'You joined ' + (m.players.find(p => p.id === m.leader) || { name: 'the leader' }).name, t: 0 };
}
function netPeer(p) {
  return { id: p.id, name: p.name, hero: p.hero, slot: p.slot, leader: p.leader,
    x: -999, y: -999, w: player.w, h: player.h, f: 1, a: 'idle', at: 0, st: 'normal', state: 'normal', hp: CFG.maxHp, m: '', hid: true, al: 1, bl: 0,
    rx: -999, ry: -999, seen: false, prevSt: 'normal' };
}
function netLeaveGame() {                         // Q in the game menu: back to the main menu
  netSendRaw({ t: 'leave' });
  netEnd(); netClose();
  Sfx.music(false); showMenu();
}
function netEnd() {                               // multiplayer is over: the game is a normal game again
  G.points = null; NET.mode = 'story';
  NET.on = false; NET.host = false; NET.lobby = null; NET.lobbyShown = false; NET.peers.clear(); NET.pendingFall = null;
  G.netMenu = false; G.netNote = null;
}
function netLost(why) {                           // the leader left or the connection died
  if (!NET.on) { if (G.mode === 'net') { netPage('join'); joinErr.textContent = why; } return; }
  netEnd(); netClose();
  G.netLost = { text: why, t: 0 };
  setTimeout(() => { if (G.netLost) { G.netLost = null; Sfx.music(false); showMenu(); } }, 3200);
}
function netPeerGone(id, name) {
  const q = NET.peers.get(id);
  NET.peers.delete(id);
  if (NET.on) G.netNote = { text: (name || (q && q.name) || 'A player') + ' left the game', t: 0 };
}

// ---------------------------------------------------------------------
// in the game: who is where
// ---------------------------------------------------------------------
function netOffset() { return NET.on ? NET.slot * NET_SPACE : 0; }
function fallOffset() { return NET.on ? (NET_FALL_OFF[NET.slot] || 0) : 0; }
function netPlace() {                             // a new map or a new game: stand next to the others, not inside them
  if (!NET.on) return;
  const p = player;
  p.spawnX += netOffset();
  p.x = p.spawnX - p.w / 2; p.safeX = p.x;
}
function netMyState() {
  const p = player;
  return { k: 's', x: Math.round(p.x), y: Math.round(p.y), f: p.face, a: p.anim, at: +p.animT.toFixed(3), st: p.state, hp: Math.round(p.hp),
    m: MAP.name, h: p.hidden ? 1 : 0, al: p.alpha === undefined ? 1 : +p.alpha.toFixed(2), bl: p.blink > 0 ? 1 : 0, hero: HERO.id };
}
function netTick(dt) {                            // every step (js/09-main.js)
  if (!NET.on) return;
  NET.sendT -= dt;
  if (NET.sendT <= 0) { NET.sendT = NET_SEND; netSend(netMyState()); }
  if (NET.host) { NET.worldT -= dt; if (NET.worldT <= 0) { NET.worldT = NET_WORLD; netSend(netWorld()); } }
  NET.fallAsk = Math.max(0, NET.fallAsk - dt); NET.exitAsk = Math.max(0, NET.exitAsk - dt);
  for (const q of NET.peers.values()) {           // smooth moves between two messages
    q.at += dt;
    if (q.rx < -900 || Math.abs(q.rx - q.x) > 260 || Math.abs(q.ry - q.y) > 260) { q.rx = q.x; q.ry = q.y; }
    const k = 1 - Math.exp(-18 * dt);
    q.rx += (q.x - q.rx) * k; q.ry += (q.y - q.ry) * k;
  }
  if (!NET.host) netArrowTick(dt);
}
function netOnRelay(from, d) {
  if (!d || !NET.on) return;
  const q = NET.peers.get(from);
  switch (d.k) {
    case 's': {                                   // a player: where he is, what he does
      if (!q) return;
      q.x = d.x; q.y = d.y; q.f = d.f || 1; q.st = q.state = d.st; q.hp = d.hp; q.m = d.m; q.hid = !!d.h; q.al = d.al; q.bl = d.bl;
      if (d.hero && HEROES[d.hero]) q.hero = d.hero;
      if (d.a !== q.a || Math.abs(d.at - q.at) > 0.15) { q.a = d.a; q.at = d.at; }
      if (!q.seen) { q.seen = true; q.rx = q.x; q.ry = q.y; }
      if (q.st !== q.prevSt) { netPeerMove(q, q.prevSt, q.st); q.prevSt = q.st; }
      return;
    }
    case 'w': if (!NET.host) netApplyWorld(d); return;
    case 'hit': if (NET.host) netTakeHit(from, d); return;
    case 'hurt': if (!hurtPlayer(clamp(+d.dmg || 0, 0, 200), d.dir || 1) && player.state === 'dash') perfectDodge(); return;   // an enemy hit you (in the leader's game)
    case 'pot': if (!NET.host) potFromNet(d); return;                           // the leader made a potion
    case 'potTake': if (NET.host && typeof d.id === 'string' && potions.some(o => o.id === d.id)) potTaken(d.id, from); return;   // a friend drinks one
    case 'potGone': if (typeof d.id === 'string') potTaken(d.id, d.by, true); return;   // somebody drank one
    case 'reward': gainEnergy(CFG.energyKill); if (player.state !== 'dead' && player.hp < CFG.maxHp) { player.hp = Math.min(CFG.maxHp, player.hp + CFG.healOnKill); floatText(pcx(), player.y - 22, '+' + CFG.healOnKill, '#9fe0b0', 15); } return;
    case 'travel': if (!G.travel && MAPS[d.to] && MAP.name !== d.to) startTravel({ to: d.to }); return;
    case 'exitReq': if (NET.host && !G.travel && MAP.exits && MAP.exits.length && foesLeft() === 0) netTravel(MAP.exits[0]); return;
    case 'fall': if (fall.phase === 'none') NET.pendingFall = d.hx; return;
    case 'fallReq': if (NET.host && MAP.name === FALL.map && fall.phase === 'none' && !G.travel) netFallStart(); return;
    case 'pWave': case 'pWaveReq': case 'pClear': case 'pKill': pointsOnRelay(from, d); return;   // the Points mode (js/08m-points.js)
  }
}
function netPeerMove(q, from, to) {               // what a friend starts doing: a small effect where he is
  if (q.m !== MAP.name || q.hid) return;
  const x = q.x + q.w / 2, y = q.y + q.h, pan = panOf(x);
  switch (to) {
    case 'dash': vfx('dashGround', x, y, { face: q.f, scale: 2 }); break;
    case 'cast1': vfx('cast', x + q.f * 30, y - 50, { face: q.f, scale: 2 }); break;
    case 'cast2': vfx('burst', x, y - 40, { scale: 2 }); break;
    case 'ult': vfx('circle', x, y - 10, { scale: 2 }); Sfx.ultStart && Sfx.ultStart(); break;
    case 'heavy': vfx('slam', x + q.f * 40, y, { face: q.f, scale: 2 }); break;
    case 'hurt': sparks(x, y - 50, -q.f, 6, false); break;
    case 'dead': vfx('poof', x, y - 30, { scale: 2 }); break;
  }
}
// ---- the leader: enemies go for the nearest player, blows land on the right player ----
function enemyTarget(e) {
  if (!NET.on || !NET.host) return player;
  const ex = e.x + e.w / 2, ey = e.y + e.h;
  let best = player, bd = player.state === 'dead' || player.hidden ? 1e9 : Math.abs(pcx() - ex) + Math.abs(pfeet() - ey) * 0.6;
  for (const q of NET.peers.values()) {
    if (q.m !== MAP.name || q.st === 'dead' || q.hid || !q.seen) continue;
    const d = Math.abs(q.x + q.w / 2 - ex) + Math.abs(q.y + q.h - ey) * 0.6;
    if (d < bd) { bd = d; best = q; }
  }
  return best;
}
function netNearestX(x) { const p = enemyTarget({ x: x - 1, y: MAP.ground - 2, w: 2, h: 2 }); return p.x + p.w / 2; }
function netHurtPeer(q, dmg, dir) { netSend({ k: 'hurt', dmg, dir }, q.id); }
function netKey(e) { return e.boss ? 'B' : e.idx; }
function netFind(key) { return enemies.find(e => (key === 'B' ? e.boss : !e.boss && e.idx === key)); }
function netTakeHit(from, d) {                   // a friend hit an enemy: the leader deals the damage
  const e = netFind(d.i);
  if (!e || e.dead) return;
  NET.by = from;
  try { hitEnemy(e, clamp(+d.dmg || 0, 0, 400), clamp(+d.kx || 0, -2000, 2000), clamp(+d.ky || 0, -2000, 2000), clamp(+d.stun || 0, 0, 3), !!d.heavy, !!d.magic); }
  finally { NET.by = 0; }
}
function netReward(id) { netSend({ k: 'reward' }, id); }
function netClientHit(e, dmg, kx, ky, stun, heavy, magic) {   // a player who is not the leader hits: the effects now, the damage at the leader
  e.flash = 0.12; e.showHp = 3;
  const ex = e.x + e.w / 2, ey = e.y + e.h * (e.boss ? 0.45 : 0.4);
  floatText(ex + rand(-8, 8), e.y - 6, String(dmg), magic ? '#c9a8ff' : heavy ? '#ffe9c2' : '#f2efe6', heavy ? 22 : 16);
  if (e.boss) { pixelBurst(ex, ey, heavy ? 14 : 8, 380, BLOOD_COL, 900, sign(kx) || player.face); bossBleed(e, ex, ey, sign(kx) || player.face, heavy); e.netHitMine = 1; Sfx.bossHit(panOf(ex)); e.inner = Math.max(e.inner || 0, 0.18); }
  else sparks(ex, ey, sign(kx) || player.face, heavy ? 14 : 8, magic);
  fxHit(e, ex, ey, sign(kx) || player.face, heavy, magic);
  Sfx.hit(heavy, panOf(ex));
  netSend({ k: 'hit', i: netKey(e), dmg, kx: Math.round(kx), ky: Math.round(ky), stun, heavy: heavy ? 1 : 0, magic: magic ? 1 : 0 }, NET.leader);
}
function netTravel(ex) { startTravel(ex); netSend({ k: 'travel', to: ex.to }); }
function netAskExit() { if (NET.exitAsk <= 0) { NET.exitAsk = 0.6; netSend({ k: 'exitReq' }, NET.leader); } }
function netFallStart() {                         // the leader breaks the ground for everybody
  const hx = clamp(FALL.x + 30, FALL.holeW / 2 + 200, (MAPS[FALL.map].w || VIEW_W) - FALL.holeW / 2 - 20);
  netSend({ k: 'fall', hx });
  NET.pendingFall = hx;
}
function netFallCheck() {                         // in the cave (js/07d-fall.js): who breaks the ground?
  if (NET.pendingFall !== null) { const hx = NET.pendingFall; NET.pendingFall = null; fallBegin(hx); return; }
  const p = player, here = p.state !== 'dead' && p.onGround && pcx() >= FALL.x;
  if (NET.host) {
    let go = here;
    for (const q of NET.peers.values()) if (q.m === FALL.map && q.seen && q.x + q.w / 2 >= FALL.x) go = true;
    if (go) netFallStart();
  } else if (here && NET.fallAsk <= 0) { NET.fallAsk = 0.6; netSend({ k: 'fallReq' }, NET.leader); }
}

// ---- the world the leader sends: enemies, ORIOS, arrows, the dead ----
function netWorld() {
  const en = [];
  for (const e of enemies) {
    const r = [netKey(e), Math.round(e.x), Math.round(e.y), e.face, e.state, e.anim, +(e.animT || 0).toFixed(2), Math.round(e.hp), Math.round(e.maxHp || 0), e.dead ? 1 : 0, +(e.stunT || 0).toFixed(2)];
    if (e.boss) r.push(+(e.alpha || 0).toFixed(2), +(e.rise || 0).toFixed(2), Math.round(e.vx || 0), Math.round(e.vy || 0), e.laughNo || 0, e.laughLen || 0);
    en.push(r);
  }
  return { k: 'w', m: MAP.name, en, ar: arrows.map(a => [Math.round(a.x), Math.round(a.y), Math.round(a.vx), Math.round(a.vy)]),
    sl: [...slainSet()], op: (G.opened || {})[MAP.name] ? 1 : 0, pt: G.points ? pointsWorld() : undefined };
}
function netApplyWorld(d) {
  if (d.m !== MAP.name || G.travel) return;
  if (d.pt && !pointsApplyWorld(d.pt)) return;     // Points: the scores; a level I do not have yet waits (js/08m-points.js)
  for (const r of d.en) {
    const [key, x, y, face, state, anim, animT, hp, maxHp, dead, stunT] = r;
    let e = netFind(key);
    if (!e) continue;                              // not here (ORIOS before he rises on this screen)
    if (e.boss) { netBossFollow(e, r); continue; }
    e.nx = x; e.ny = y; e.face = face; e.maxHp = maxHp || e.maxHp;
    if (hp < e.hp && !e.dead) { e.showHp = 3; }
    e.hp = hp;
    if (state !== e.state && !dead) {             // he starts something: the same sound and effect as at the leader
      const ex = x + e.w / 2, pan = panOf(ex);
      if (state === 'windup') { if (e.d.ranged) Sfx.bowDraw(pan); else Sfx.growl(pan, e.d.armor); fxWarn(e); }
      else if (state === 'attack') { if (e.d.ranged) { Sfx.bow(pan); fxArrowLaunch(e, ex + face * 24, y + e.h * 0.4, 0); } else { Sfx.enemySwing(pan, e.d.armor); fxEnemySlam(e); } }
      else if (state === 'stun' && stunT >= 0.35) fxStun(e);
      e.state = state; e.t = 0;
    }
    if (anim !== e.anim) { e.anim = anim; e.animT = animT; } else if (Math.abs(e.animT - animT) > 0.3) e.animT = animT;
    if (dead && !e.dead) {                        // it died at the leader
      e.dead = true; e.deadT = 0;
      const ex = e.x + e.w / 2, ey = e.y + e.h * 0.4;
      for (let i = 0; i < 18; i++) addPart({ k: 'dot', x: ex + rand(-e.w / 2, e.w / 2), y: e.y + rand(0, e.h), vx: rand(-90, 90), vy: -rand(40, 260), g: 500, life: rand(0.4, 0.9), max: 0.9, color: Math.random() < 0.5 ? '#16171e' : '#6b0f1b', w: rand(2, 4.5) });
      Sfx.enemyDie(panOf(ex)); fxKill(e, ex, ey, face || 1);
      markSlain(e);
    }
  }
  arrows.length = 0;
  for (const [x, y, vx, vy] of d.ar) arrows.push({ x, y, vx, vy, dmg: 0, life: 1, perfect: true });
  const s = slainSet(); for (const i of d.sl) s.add(i);
}
function netEnemyTick(e, dt) {                   // a player who is not the leader: the enemies only move where the leader says
  if (e.boss) {
    if (bossDir.phase !== 'fight' || !e.netSeen) { updateBoss(e, dt); return; }   // his entrance plays here as well, the same way
    netBossTick(e, dt); return;
  }
  if (e.nx !== undefined) { const k = 1 - Math.exp(-16 * dt); e.x += (e.nx - e.x) * k; e.y += (e.ny - e.y) * k; }
  e.animT += dt; e.t += dt; e.flash = Math.max(0, e.flash - dt); e.showHp = Math.max(0, e.showHp - dt); e.born = Math.max(0, (e.born || 0) - dt);
  if (e.dead) { e.deadT += dt; if (!e.poofed && e.deadT > e.d.deathTime + 0.3) { e.poofed = true; fxSoul(e); } }
}
function netArrowTick(dt) { for (const a of arrows) { a.x += a.vx * dt; a.y += a.vy * dt; } }
function netBossFollow(e, r) {                   // ORIOS at the leader: where he is and what he does
  if (bossDir.phase !== 'fight') return;
  const [, x, y, face, state, anim, animT, hp, maxHp, dead, , alpha, rise, vx, vy, laughNo, laughLen] = r;
  e.netSeen = true;
  e.nx = x; e.ny = y; e.face = face; e.vx = vx; e.vy = vy; e.alpha = alpha; e.rise = rise;
  if (hp < e.hp) { e.showHp = 3; e.inner = Math.max(e.inner || 0, 0.18); if (!e.netHitMine) bossBleed(e, x + e.w / 2, y + e.h * 0.45, -face, hp < e.hp - 30); }   // a friend's blow: the blood shows here too
  e.netHitMine = 0;
  e.hp = hp; e.maxHp = maxHp || e.maxHp;
  if (state !== e.state) {
    bossStart(e, state);
    const cx = x + e.w / 2, ground = MAP.ground;
    switch (state) {
      case 'dashStart': Sfx.bossCharge(); break;
      case 'dash': e.x = x; bossFxDash(e); break;
      case 'jumpAir': bossFxJump(e); break;
      case 'jumpLand': e.x = x; bossFxLand(e); break;
      case 'laugh':
        bossLaughSound(e, laughNo || 0, panOf(cx)); e.laughLen = laughLen || e.laughLen;
        bossFxLaugh(e);
        break;
      case 'appear': vfx('bossPortal', cx, ground + 4, { scale: 3, back: true }); break;
    }
  }
  if (anim && anim !== e.anim && BOSS_SPRITES[anim]) bossSetAnim(e, anim);
  if (dead && !e.dead) bossDie(e);                // he died at the leader: the same end here (js/07e-reaper.js)
}
function netBossTick(e, dt) {
  if (e.nx !== undefined) { const k = 1 - Math.exp(-14 * dt); e.x += (e.nx - e.x) * k; e.y += (e.ny - e.y) * k; }
  e.t += dt; e.animT += dt; e.blend = Math.max(0, (e.blend || 0) - dt);
  if (e.dead) { bossDeadTick(e, dt); return; }
  e.flash = Math.max(0, e.flash - dt); e.showHp = Math.max(0, e.showHp - dt);
  if (REAPER_MOVES[e.state]) bossAttackTick(e, dt);   // his attacks: the same effects here, the leader decides the blows
  if (e.hpGhost > e.hp) e.hpGhost = Math.max(e.hp, e.hpGhost - e.maxHp * 0.25 * dt); else e.hpGhost = e.hp;
  if (e.scare > 0) { e.scare -= dt; if (e.scare > 0.42 || (e.scare < 0.3 && e.scare > 0.24)) G.flash = Math.max(G.flash, 0.22); }
  if (e.state === 'dash') bossDashBlood(e, dt);
  if (e.state === 'dash' || e.state === 'jumpAir') {
    e.trailT -= dt;
    if (e.trailT <= 0) { e.trailT = e.state === 'dash' ? 0.035 : 0.06; const s = BOSS_SPRITES[e.anim]; if (s) e.trail.push({ anim: e.anim, f: Math.floor(e.animT * s.fps) % s.frames, x: bossCx(e), y: e.y + e.h, face: e.face, life: e.state === 'dash' ? 0.3 : 0.25 }); }
  }
  bossAlive(e, dt);
}

// ---------------------------------------------------------------------
// drawing: the other players, and every name over its hero
// ---------------------------------------------------------------------
function peerSprite(q, anim) { const h = HEROES[q.hero] || HEROES.alexander, t = h.sprites; const s = t[anim] || t.idle; return s && s.ready ? s : (t.idle && t.idle.ready ? t.idle : null); }
function drawPeers() {
  if (!NET.on) return;
  for (const q of NET.peers.values()) {
    if (q.m !== MAP.name || q.hid || !q.seen || q.rx < -900) continue;
    const s = peerSprite(q, q.a);
    if (!s) continue;
    const own = (HEROES[q.hero] || HEROES.alexander).sprites[q.a] === s;    // his animation (or his idle if that picture is missing)
    ctx.save();
    ctx.globalAlpha = (q.al === undefined ? 1 : q.al) * (q.bl && Math.floor(G.time * 28) % 2 === 0 ? 0.4 : 1);
    drawSprite(s, own ? q.at : G.time, q.rx + q.w / 2, q.ry + q.h, q.f);
    ctx.restore();
  }
}
function nameTag(x, y, name, color, hp) {
  setFont(700, 13, F_BODY, 1); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.strokeText(name, x, y);
  ctx.fillStyle = color; ctx.fillText(name, x, y);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  if (hp !== undefined) {                         // a friend's health, small, under his name
    const w = 40, k = clamp(hp / CFG.maxHp, 0, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.8)'; ctx.fillRect(Math.round(x - w / 2) - 1, y + 3, w + 2, 5);
    ctx.fillStyle = k > 0.3 ? '#c9303f' : '#ff6b78'; ctx.fillRect(Math.round(x - w / 2), y + 4, Math.round(w * k), 3);
  }
}
function drawNameTags() {                         // in the map (the zoom of the view applies)
  if (!NET.on || G.cutscene && bossDir.phase !== 'none' && bossDir.phase !== 'wait' && bossDir.phase !== 'fight') return;
  const p = player;
  if (!p.hidden) nameTag(pcx(), p.y - 30, profile ? profile.name : 'You', '#ffd98a');
  for (const q of NET.peers.values()) {
    if (q.m !== MAP.name || q.hid || !q.seen || q.rx < -900) continue;
    nameTag(q.rx + q.w / 2, q.ry - 30, q.name, '#e6dcff', q.hp);
  }
}
function drawNetScreen() {                        // on the screen: messages, the game menu (P), the lost connection
  if (G.netLost) {
    ctx.fillStyle = 'rgba(3,3,7,0.7)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawCenterText('Disconnected', G.netLost.text, 1);
    return;
  }
  if (!NET.on) return;
  if (G.netNote) {
    G.netNote.t += 1 / 60;
    const a = clamp(Math.min(G.netNote.t / 0.3, (4 - G.netNote.t) / 0.6), 0, 1);
    if (a <= 0) G.netNote = null;
    else {
      ctx.save(); ctx.globalAlpha = a;
      setFont(700, 16, F_BODY, 2); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const w = ctx.measureText(G.netNote.text).width + 36;
      ctx.fillStyle = 'rgba(8,6,14,0.85)'; ctx.fillRect(VIEW_W / 2 - w / 2, 70, w, 32);
      ctx.fillStyle = '#e6dcff'; ctx.fillText(G.netNote.text, VIEW_W / 2, 87);
      if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
      ctx.restore();
    }
  }
  if (G.netMenu) {
    ctx.fillStyle = 'rgba(3,3,7,0.35)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);   // (the pause menu is over it: js/08i-pause.js)
  }
}
function drawFallPeers(hx, hy, big) {             // in the abyss: the friends fall next to you
  if (!NET.on) return;
  for (const q of NET.peers.values()) {
    if (q.st !== 'fallScene' || !q.seen) continue;
    const s = peerSprite(q, q.a);
    if (!s) continue;
    const off = (NET_FALL_OFF[q.slot] || 0) - fallOffset();
    const x = hx + off * big * 1.6, f = spriteFrame(s, q.at);
    drawSpriteAt(s, f, x, hy + Math.sin(G.time * 2 + q.slot) * 12, q.f, SPRITE_SCALE * (s.scale || 1) * big, false);
    nameTag(x, hy - 190, q.name, '#e6dcff');
  }
}
