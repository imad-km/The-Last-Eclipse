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
// ---- after the loading: the studio intro, then the menu (no key to press, it cannot be skipped) ----
//    Everything follows your dark cinematic sound (assets/intro/boom.mp3, it starts with the intro):
//      the InfoBrains logo appears with the logo reveal sound, its name is written letter by letter (8-bit blips),
//      1 s later they glide to the left (whoosh), a short line grows in the middle, and "DeadBorn Team" comes out of
//      the line to the right just before the big hit of the dark sound. When the sound has ended: 2 s of black,
//      then the menu fades in.
//    Times in seconds from the start of the dark sound. The sounds: assets/intro/ (your files are in source/).
//    A browser may refuse to play sound before the first click or key on the page: then the screen stays black with
//    a small "click to start" and the intro starts (with its sounds) at your click or key.
const STUDIO = {
  name: 'InfoBrains',
  logoAt: 0.3,          // the logo appears
  typeAt: 0.6,          // its name is written, one letter every typeStep (done at 1.3)
  typeStep: 0.07,
  splitAt: 2.3,         // 1 s after the name: logo and name glide to the left
  lineAt: 2.7,          // the line grows in the middle
  teamAt: 3.4,          // "DeadBorn Team" comes out of the line (it is there when the dark sound hits, at 3.85)
  fadeAt: 6.3,          // everything fades with the end of the dark sound...
  fade: 0.7,
  black: 2.0,           // ...then 2 s of black, then the menu
  sounds: {             // [file, volume, when]
    boom:   ['assets/intro/boom.mp3', 0.95, 0],       // the dark cinematic sound under the whole intro (and its hit)
    logo:   ['assets/intro/logo.mp3', 0.7, 0.2],      // the logo reveal
    whoosh: ['assets/intro/whoosh.mp3', 0.6],         // played at splitAt - 0.3 and teamAt - 0.3 (its peak is 0.3 s in)
    blip:   ['assets/intro/blip.mp3', 0.22],          // one per letter of the name
  },
};
const splashEl = document.getElementById('splash');
const studio = { timers: [], snd: {}, parts: [], raf: 0, cv: null, g: null, done: false, started: false };
for (const k in STUDIO.sounds) {                   // loaded during the loading screen
  try { const a = new Audio(); a.preload = 'auto'; a.src = STUDIO.sounds[k][0]; studio.snd[k] = a; } catch (e) {}
}
function studioSound(k, vol) {
  const s = STUDIO.sounds[k], src = studio.snd[k]; if (!s || !src) return null;
  try {
    const a = k === 'boom' ? src : src.cloneNode();
    a.volume = clamp((vol || 1) * s[1], 0, 1); a.currentTime = 0;
    return a.play();
  } catch (e) { return null; }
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
  if (studio.started && !studio.done && Math.random() < dt * 10) studio.parts.push({ x: rand(0, innerWidth), y: innerHeight + 4, vx: rand(-8, 8), vy: -rand(14, 40), life: rand(3, 6), t: 0, col: Math.random() < 0.6 ? '#2b2b2b' : '#4a1018', s: 1, drag: 0 });   // slow ash rising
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
  studio.done = false; studio.started = false; studio.parts.length = 0;
  studio.cv = document.getElementById('studio-fx'); studio.g = studio.cv.getContext('2d');
  if (!studio.raf) studio.raf = requestAnimationFrame(studioFrame);
  const nameEl = splashEl.querySelector('.studio-name');
  nameEl.textContent = '';
  for (const ch of STUDIO.name) { const sp = document.createElement('span'); sp.textContent = ch; nameEl.appendChild(sp); }
  const pr = studioSound('boom');                 // the dark sound starts: the intro follows it
  if (pr && pr.then) pr.then(studioRun, () => studioWaitClick());
  else studioRun();
}
function studioWaitClick() {                      // the browser wants a click or a key before any sound
  splashEl.classList.add('s-wait');
  const go = e => {
    if (e && e.type === 'keydown' && (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Tab')) return;
    if (e) { e.preventDefault(); e.stopPropagation(); }
    window.removeEventListener('keydown', go, true); window.removeEventListener('pointerdown', go, true);
    splashEl.classList.remove('s-wait');
    Sfx.init();
    const p = studioSound('boom'); if (p && p.catch) p.catch(() => {});
    studioRun();
  };
  window.addEventListener('keydown', go, true); window.addEventListener('pointerdown', go, true);
}
function studioRun() {                            // the timeline (from the start of the dark sound)
  if (studio.started) return;
  studio.started = true;
  const S = STUDIO, nameEl = splashEl.querySelector('.studio-name');
  studioAt(S.sounds.logo[2], () => studioSound('logo'));
  studioAt(S.logoAt, () => {                       // the logo: a white flash of pixels
    splashEl.classList.add('s-logo');
    const r = studioRect('.studio-logo'); if (r) studioBurst(r.left + r.width / 2, r.top + r.height / 2, 120, ['#ffffff', '#d8d8d8', '#8a8a8a'], 520, { w: r.width * 0.25, h: r.height * 0.25 });
  });
  [...nameEl.children].forEach((sp, i) => studioAt(S.typeAt + i * S.typeStep, () => {
    sp.classList.add('on'); studioSound('blip');
    const r = sp.getBoundingClientRect(); studioBurst(r.left + r.width / 2, r.bottom - 4, 4, ['#ffffff', '#9a9a9a'], 90, { up: -30, life: 0.6 });
  }));
  studioAt(S.splitAt - 0.3, () => studioSound('whoosh'));
  studioAt(S.splitAt, () => {                      // logo and name glide to the left, leaving a trail
    splashEl.classList.add('s-split');
    const r = studioRect('.studio-left'); if (r) studioBurst(r.left + r.width / 2, r.top + r.height / 2, 40, ['#ffffff', '#9a9a9a', '#555555'], 260, { dir: 0, spread: 0.5, w: r.width * 0.3, h: r.height * 0.35 });
  });
  studioAt(S.lineAt, () => {                       // the line grows in the middle: sparks run up and down
    splashEl.classList.add('s-line');
    const r = studioRect('.studio-line'); if (!r) return;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    studioBurst(cx, cy, 50, ['#ffffff', '#d8d8d8', '#ff3a4c'], 420, { h: r.height * 0.4, w: 2 });
    studioBurst(cx, r.top, 16, ['#ffffff', '#d8d8d8'], 260, { dir: -Math.PI / 2, spread: 0.6 });
    studioBurst(cx, r.bottom, 16, ['#ffffff', '#d8d8d8'], 260, { dir: Math.PI / 2, spread: 0.6 });
  });
  studioAt(S.teamAt - 0.3, () => studioSound('whoosh', 0.8));
  studioAt(S.teamAt, () => {                       // DeadBorn Team comes out of the line: red embers behind it
    splashEl.classList.add('s-team');
    const r = studioRect('.studio-line'); if (!r) return;
    studioBurst(r.left + 4, r.top + r.height / 2, 60, ['#ff3a4c', '#ff9a94', '#9e1c2b', '#ffffff'], 520, { dir: 0, spread: 0.35, h: r.height * 0.3 });
  });
  studioAt(3.85, () => {                           // the hit of the dark sound: a flash of red embers from the line
    const r = studioRect('.studio-line'); if (!r) return;
    studioBurst(r.left + r.width / 2, r.top + r.height / 2, 70, ['#ff3a4c', '#9e1c2b', '#ffffff'], 600, { h: r.height * 0.45, w: 3 });
  });
  studioAt(S.fadeAt, () => { splashEl.classList.add('s-fade'); studio.done = true; });   // only black is left
  studioAt(S.fadeAt + S.fade + S.black, studioEnd);
}
function studioEnd() {                            // the intro is over: the menu
  if (G.mode !== 'splash') return;
  for (const t of studio.timers) clearTimeout(t); studio.timers.length = 0;
  studio.done = true;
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
