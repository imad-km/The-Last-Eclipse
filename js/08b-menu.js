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
// ---- after the loading: "press any key" (a browser starts music only after a key or a click), then the menu fades in ----
const splashEl = document.getElementById('splash');
function showSplash() {
  G.mode = 'splash';
  if (!splashEl) { showMenu(); return; }
  splashEl.hidden = false; splashEl.classList.remove('out');
  const go = e => {
    if (G.mode !== 'splash') return;
    if (e && e.type === 'keydown' && (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Tab')) return;
    window.removeEventListener('keydown', go, true); window.removeEventListener('pointerdown', go, true);
    if (e) { e.preventDefault(); e.stopPropagation(); }   // (that key or click does nothing else in the menu)
    splashGo();
  };
  window.addEventListener('keydown', go, true); window.addEventListener('pointerdown', go, true);
}
function splashGo() {
  Sfx.init();
  splashEl.classList.add('out');
  setTimeout(() => { splashEl.hidden = true; }, 950);
  menuEl.classList.remove('menu-enter'); void menuEl.offsetWidth; menuEl.classList.add('menu-enter');
  setTimeout(() => menuEl.classList.remove('menu-enter'), 4200);
  showMenu();                                     // its music starts now (the key / click allows it)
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
