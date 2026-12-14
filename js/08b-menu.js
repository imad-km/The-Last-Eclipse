'use strict';
// ---------------------------------------------------------------------
// 8b. MAIN MENU  (the #menu box in index.html, styled in css/style.css)
//    Singleplayer  the opening story (js/08g-story.js), then a new game with Theron (the hero screen is for multiplayer)
//    Multiplayer   opens Host / Join (js/08f-net.js: the lobby on the server)
//    Settings      music on / off, enemies easy / medium / hard
//    Exit          does nothing (a web page cannot close itself)
//    The choices live in SETTINGS (js/01-settings.js) and are remembered.
// ---------------------------------------------------------------------
const menuEl = document.getElementById('menu'), menuMain = document.getElementById('menu-main'), menuSet = document.getElementById('menu-settings');
const menuSoon = document.getElementById('menu-soon'), menuMusic = document.getElementById('set-music');
const menuMulti = document.getElementById('menu-multi');           // Multiplayer: Host / Join
const menuSoonTimers = new Map();
function menuSaySoon(b) {                         // "Soon" next to a line, for a moment
  const tag = b.querySelector('.menu-soon');
  if (!tag) return;
  tag.textContent = 'Soon';
  clearTimeout(menuSoonTimers.get(tag));
  menuSoonTimers.set(tag, setTimeout(() => { tag.textContent = ''; }, 2600));
}
let menuSoonTimer = 0;

function menuButtons() { const list = !menuSet.hidden ? menuSet : !menuMulti.hidden ? menuMulti : menuMain; return Array.from(list.querySelectorAll('button')); }
function menuFocus(i) { const b = menuButtons(); if (b.length) { try { b[(i + b.length) % b.length].focus({ preventScroll: true }); } catch (e) {} } }
function menuRefresh() {                          // show the current settings on the buttons
  menuMusic.textContent = SETTINGS.music ? 'On' : 'Off';
  menuMusic.setAttribute('aria-pressed', SETTINGS.music ? 'true' : 'false');
  for (const b of menuSet.querySelectorAll('[data-diff]')) b.setAttribute('aria-pressed', b.dataset.diff === SETTINGS.difficulty ? 'true' : 'false');
  const dn = document.getElementById('menu-diff-note'); if (dn) dn.textContent = (DIFFICULTY[SETTINGS.difficulty] || DIFFICULTY.medium).note;
}
function menuPage(page) {                         // 'main' (the first list), 'settings' or 'multi' (true / false = settings / main)
  if (page === true) page = 'settings'; else if (page === false || !page) page = 'main';
  menuMain.hidden = page !== 'main'; menuSet.hidden = page !== 'settings'; menuMulti.hidden = page !== 'multi';
  for (const tag of menuEl.querySelectorAll('.menu-soon')) tag.textContent = '';
  const from = menuEl.dataset.back;               // coming back: the line we came from has the focus
  menuRefresh(); menuFocus(page !== 'main' ? 0 : from === 'settings' ? 3 : from === 'multi' ? 2 : 0);
  menuEl.dataset.back = '';
}
function showMenu() {
  if (typeof profileOk === 'function' && !profileOk()) { showProfile(); return; }   // the first time: your name and player ID (js/08f-net.js)
  if (typeof NET !== 'undefined' && NET.on) { netSendRaw({ t: 'leave' }); netEnd(); netClose(); }   // leaving a multiplayer game
  G.mode = 'menu'; clearInput();
  if (typeof pauseEl !== 'undefined') pauseEl.hidden = true;
  if (typeof tutorialStop === 'function') tutorialStop();
  if (typeof trainingStop === 'function') trainingStop();
  Sfx.bossMusic(false);                           // ORIOS's music stops in the menu
  Sfx.setAmbient(0); Sfx.storyAmbience(false);    // no rain, no wind in the menu (the map gives them back when a game starts)
  if (typeof storySndStop === 'function') { storySndStop(); for (const k in STORY_SND) { try { STORY_SND[k].pause(); } catch (e) {} } }   // the sounds of the opening story too
  introAbort();
  menuSoon.textContent = '';
  if (typeof netHide === 'function') { netHide(); profileEl.hidden = true; menuProfileShow(); }
  menuEl.hidden = false;
  menuPage(false);
  Sfx.setMusic(SETTINGS.music); Sfx.menuMusic(true);     // the menu has its own music (MENU_MUSIC in js/02-audio.js)
}
function hideMenu() { menuEl.hidden = true; }
// ---- after the loading: the studio intro, then the menu fades in by itself (no key to press) ----
//    The InfoBrains logo (assets/intro/infobrains.png) and its name in the middle; 1 s after the name is written they
//    glide to the left, a short line grows in the middle and "DeadBorn Team" comes out of the line to the right.
//    Then everything fades and the menu comes in. Any key or click skips it. Times in seconds from the start.
//    Sounds (assets/intro/, made from your files): logo.mp3 = the supernatural explosion, whoosh.mp3 = the fantasy
//    whoosh, hit.mp3 = the spell impact. A browser may keep a page silent until the first key or click: then the
//    intro plays without sound (the music of the menu starts at your first key or click).
const STUDIO = {
  name: 'InfoBrains',
  logoAt: 0.35,         // the logo appears
  typeAt: 0.95,         // its name is written, one letter every typeStep
  typeStep: 0.07,
  wait: 1.0,            // after the name is written: then logo and name go to the left
  lineAfter: 0.4,       // the line grows this long after they start to move
  teamAfter: 0.75,      // "DeadBorn Team" comes out of the line
  hold: 2.8,            // how long everything stays after the team has arrived
  fade: 0.9,            // the fade out, then the menu
  sounds: { logo: ['assets/intro/logo.mp3', 0.55], whoosh: ['assets/intro/whoosh.mp3', 0.75], hit: ['assets/intro/hit.mp3', 0.55] },
};
const splashEl = document.getElementById('splash');
const studio = { timers: [], snd: {}, parts: [], raf: 0, cv: null, g: null, done: false };
function studioSound(k, vol) {
  const s = STUDIO.sounds[k]; if (!s) return;
  try { const a = new Audio(s[0]); a.volume = clamp((vol || 1) * s[1], 0, 1); const pr = a.play(); if (pr && pr.catch) pr.catch(() => {}); } catch (e) {}
}
function studioAt(sec, fn) { studio.timers.push(setTimeout(fn, sec * 1000)); }
function studioRect(sel) { const el = splashEl.querySelector(sel); return el ? el.getBoundingClientRect() : null; }
// pixel sparks on a small canvas (3 screen pixels per pixel)
const STUDIO_PX = 3;
function studioBurst(x, y, n, cols, speed, opts) {
  const o = opts || {};
  for (let i = 0; i < n; i++) {
    const a = o.dir !== undefined ? o.dir + rand(-o.spread, o.spread) : rand(0, Math.PI * 2), v = rand(speed * 0.3, speed);
    studio.parts.push({ x: x + rand(-(o.w || 0), o.w || 0), y: y + rand(-(o.h || 0), o.h || 0), vx: Math.cos(a) * v, vy: Math.sin(a) * v + (o.up || 0),
      life: rand(0.5, 1.2) * (o.life || 1), t: 0, col: cols[i % cols.length], s: Math.random() < 0.25 ? 2 : 1, drag: o.drag || 2.4 });
  }
}
function studioFrame(ts) {
  if (studio.done && !studio.parts.length) { studio.raf = 0; return; }
  studio.raf = requestAnimationFrame(studioFrame);
  const cv = studio.cv, g = studio.g, W = Math.ceil(innerWidth / STUDIO_PX), H = Math.ceil(innerHeight / STUDIO_PX);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const dt = Math.min(0.05, (ts - (studio.last || ts)) / 1000); studio.last = ts;
  if (!studio.done && Math.random() < dt * 14) studio.parts.push({ x: rand(0, innerWidth), y: innerHeight + 4, vx: rand(-8, 8), vy: -rand(14, 40), life: rand(3, 6), t: 0, col: Math.random() < 0.5 ? '#3a2a5e' : '#5a1520', s: 1, drag: 0 });   // slow dust rising
  g.clearRect(0, 0, W, H);
  for (let i = studio.parts.length - 1; i >= 0; i--) {
    const p = studio.parts[i];
    p.t += dt; if (p.t >= p.life) { studio.parts.splice(i, 1); continue; }
    const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k;
    p.x += p.vx * dt; p.y += p.vy * dt;
    g.globalAlpha = Math.min(1, (1 - p.t / p.life) * 1.6);
    g.fillStyle = p.col; g.fillRect(Math.round(p.x / STUDIO_PX), Math.round(p.y / STUDIO_PX), p.s, p.s);
  }
  g.globalAlpha = 1;
}
function showSplash() {
  G.mode = 'splash';
  if (!splashEl) { showMenu(); return; }
  splashEl.hidden = false; splashEl.className = '';
  studio.done = false; studio.parts.length = 0;
  studio.cv = document.getElementById('studio-fx'); studio.g = studio.cv.getContext('2d');
  if (!studio.raf) studio.raf = requestAnimationFrame(studioFrame);
  const nameEl = splashEl.querySelector('.studio-name');
  nameEl.textContent = '';
  for (const ch of STUDIO.name) { const sp = document.createElement('span'); sp.textContent = ch; nameEl.appendChild(sp); }
  const S = STUDIO, written = S.typeAt + S.name.length * S.typeStep, split = written + S.wait, team = split + S.teamAfter;
  studioAt(S.logoAt, () => {                       // the logo: a white flash of pixels, a deep boom
    splashEl.classList.add('s-logo'); studioSound('logo');
    const r = studioRect('.studio-logo'); if (r) studioBurst(r.left + r.width / 2, r.top + r.height / 2, 120, ['#ffffff', '#d7c6ff', '#8f5bff'], 520, { w: r.width * 0.25, h: r.height * 0.25 });
  });
  [...nameEl.children].forEach((sp, i) => studioAt(S.typeAt + i * S.typeStep, () => {
    sp.classList.add('on');
    const r = sp.getBoundingClientRect(); studioBurst(r.left + r.width / 2, r.bottom - 4, 4, ['#ffffff', '#b79cf2'], 90, { up: -30, life: 0.6 });
  }));
  studioAt(split - 0.35, () => studioSound('whoosh'));
  studioAt(split, () => {                          // logo and name glide to the left, leaving a trail
    splashEl.classList.add('s-split');
    const r = studioRect('.studio-left'); if (r) studioBurst(r.left + r.width / 2, r.top + r.height / 2, 40, ['#ffffff', '#b79cf2', '#5a2bb0'], 260, { dir: 0, spread: 0.5, w: r.width * 0.3, h: r.height * 0.35 });
  });
  studioAt(split + S.lineAfter, () => {            // the line grows in the middle: sparks run up and down
    splashEl.classList.add('s-line'); studioSound('hit');
    const r = studioRect('.studio-line'); if (!r) return;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    studioBurst(cx, cy, 50, ['#ffffff', '#d7c6ff', '#8f5bff'], 420, { h: r.height * 0.4, w: 2 });
    studioBurst(cx, r.top, 16, ['#ffffff', '#d7c6ff'], 260, { dir: -Math.PI / 2, spread: 0.6 });
    studioBurst(cx, r.bottom, 16, ['#ffffff', '#d7c6ff'], 260, { dir: Math.PI / 2, spread: 0.6 });
  });
  studioAt(team - 0.3, () => studioSound('whoosh', 0.7));
  studioAt(team, () => {                           // DeadBorn Team comes out of the line: red embers behind it
    splashEl.classList.add('s-team');
    const r = studioRect('.studio-line'); if (!r) return;
    studioBurst(r.left + 4, r.top + r.height / 2, 60, ['#ff3a4c', '#ff9a94', '#9e1c2b', '#ffffff'], 520, { dir: 0, spread: 0.35, h: r.height * 0.3 });
  });
  studioAt(team + S.hold, () => studioEnd(false));
  const skip = e => {
    if (G.mode !== 'splash') return;
    if (e && e.type === 'keydown' && (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Tab')) return;
    if (e) { e.preventDefault(); e.stopPropagation(); }   // (that key or click does nothing else in the menu)
    studioEnd(true);
  };
  studio.skip = skip;
  window.addEventListener('keydown', skip, true); window.addEventListener('pointerdown', skip, true);
}
function studioEnd(fast) {                         // the intro is over (or skipped): fade, then the menu
  if (G.mode !== 'splash') return;
  for (const t of studio.timers) clearTimeout(t); studio.timers.length = 0;
  window.removeEventListener('keydown', studio.skip, true); window.removeEventListener('pointerdown', studio.skip, true);
  studio.done = true;
  splashEl.style.transition = 'opacity ' + (fast ? 0.45 : STUDIO.fade) + 's ease';
  splashGo();
}
function splashGo() {
  Sfx.init();
  splashEl.classList.add('out');
  setTimeout(() => { splashEl.hidden = true; splashEl.style.transition = ''; }, 950);
  menuEl.classList.remove('menu-enter'); void menuEl.offsetWidth; menuEl.classList.add('menu-enter');
  setTimeout(() => menuEl.classList.remove('menu-enter'), 4200);
  showMenu();                                     // its music starts now (or at your first key or click, if the browser waits for one)
}

menuEl.addEventListener('click', e => {
  const b = e.target.closest ? e.target.closest('button') : null;
  if (!b || G.mode !== 'menu') return;
  if (b.dataset.diff) { SETTINGS.difficulty = b.dataset.diff; saveSettings(); menuRefresh(); return; }
  if (b === menuMusic) { SETTINGS.music = !SETTINGS.music; saveSettings(); Sfx.setMusic(SETTINGS.music); menuRefresh(); return; }
  switch (b.dataset.act) {
    case 'single':   storyStart(); break;                                // the opening story (js/08g-story.js, Esc skips it), then a new game with Theron
    case 'training': trainingOpen(); break;                              // choose a hero, then the training ground (js/08l-training.js)
    case 'multi':    menuPage('multi'); break;                             // Host / Join
    case 'host':     netHost(); break;                                     // a new room (js/08f-net.js)
    case 'join':     netJoinPage(); break;                                 // type the room ID of a friend
    case 'settings': menuPage('settings'); break;
    case 'back':     menuEl.dataset.back = menuMulti.hidden ? 'settings' : 'multi'; menuPage('main'); break;
    case 'exit':     break;                                               // nothing happens, on purpose
  }
});
menuEl.addEventListener('keydown', e => {         // W S / arrows move, Enter and Space press the button (the browser does that part)
  if (G.mode !== 'menu' || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = (e.key || '').toLowerCase(), b = menuButtons(), i = b.indexOf(document.activeElement);
  if (k === 'arrowdown' || k === 's' || k === 'arrowright' || k === 'd') { e.preventDefault(); menuFocus(i + 1); }
  else if (k === 'arrowup' || k === 'w' || k === 'arrowleft' || k === 'a') { e.preventDefault(); menuFocus(i < 0 ? 0 : i - 1); }
  else if (k === 'escape' && menuMain.hidden) { e.preventDefault(); menuEl.dataset.back = menuMulti.hidden ? 'settings' : 'multi'; menuPage('main'); }
});
window.addEventListener('keydown', e => {         // a key pressed while nothing in the menu has the focus: give it to the first line
  if (G.mode !== 'menu' || menuEl.contains(document.activeElement)) return;
  const k = (e.key || '').toLowerCase();
  if (['arrowdown', 'arrowup', 's', 'w', 'enter', ' ', 'tab'].indexOf(k) >= 0) { e.preventDefault(); menuFocus(0); }
});
