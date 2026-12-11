'use strict';
// ---------------------------------------------------------------------
// 8b. MAIN MENU  (the #menu box in index.html, styled in css/style.css)
//    Singleplayer  opens the hero screen (js/08c-select.js), then starts a new game
//    Multiplayer   only says "Soon"
//    Settings      music on / off, enemies easy / medium / hard
//    Exit          does nothing (a web page cannot close itself)
//    The choices live in SETTINGS (js/01-settings.js) and are remembered.
// ---------------------------------------------------------------------
const menuEl = document.getElementById('menu'), menuMain = document.getElementById('menu-main'), menuSet = document.getElementById('menu-settings');
const menuSoon = document.getElementById('menu-soon'), menuMusic = document.getElementById('set-music');
let menuSoonTimer = 0;

function menuButtons() { return Array.from((menuSet.hidden ? menuMain : menuSet).querySelectorAll('button')); }
function menuFocus(i) { const b = menuButtons(); if (b.length) { try { b[(i + b.length) % b.length].focus({ preventScroll: true }); } catch (e) {} } }
function menuRefresh() {                          // show the current settings on the buttons
  menuMusic.textContent = SETTINGS.music ? 'On' : 'Off';
  menuMusic.setAttribute('aria-pressed', SETTINGS.music ? 'true' : 'false');
  for (const b of menuSet.querySelectorAll('[data-diff]')) b.setAttribute('aria-pressed', b.dataset.diff === SETTINGS.difficulty ? 'true' : 'false');
}
function menuPage(settings) {                     // the first list, or the settings
  menuMain.hidden = settings; menuSet.hidden = !settings;
  menuRefresh(); menuFocus(settings ? 0 : 2 * (menuEl.dataset.back === '1'));
  menuEl.dataset.back = '';
}
function showMenu() {
  G.mode = 'menu'; clearInput();
  menuSoon.textContent = '';
  menuEl.hidden = false;
  menuPage(false);
  Sfx.setMusic(SETTINGS.music); Sfx.menuMusic(true);     // the menu has its own music (MENU_MUSIC in js/02-audio.js)
}
function hideMenu() { menuEl.hidden = true; }

menuEl.addEventListener('click', e => {
  const b = e.target.closest ? e.target.closest('button') : null;
  if (!b || G.mode !== 'menu') return;
  if (b.dataset.diff) { SETTINGS.difficulty = b.dataset.diff; saveSettings(); menuRefresh(); return; }
  if (b === menuMusic) { SETTINGS.music = !SETTINGS.music; saveSettings(); Sfx.setMusic(SETTINGS.music); menuRefresh(); return; }
  switch (b.dataset.act) {
    case 'single':   showSelect(); break;                                // the hero screen (js/08c-select.js), then a new game
    case 'multi':    menuSoon.textContent = 'Soon'; clearTimeout(menuSoonTimer); menuSoonTimer = setTimeout(() => { menuSoon.textContent = ''; }, 2600); break;
    case 'settings': menuPage(true); break;
    case 'back':     menuEl.dataset.back = '1'; menuPage(false); break;
    case 'exit':     break;                                               // nothing happens, on purpose
  }
});
menuEl.addEventListener('keydown', e => {         // W S / arrows move, Enter and Space press the button (the browser does that part)
  if (G.mode !== 'menu' || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = (e.key || '').toLowerCase(), b = menuButtons(), i = b.indexOf(document.activeElement);
  if (k === 'arrowdown' || k === 's' || k === 'arrowright' || k === 'd') { e.preventDefault(); menuFocus(i + 1); }
  else if (k === 'arrowup' || k === 'w' || k === 'arrowleft' || k === 'a') { e.preventDefault(); menuFocus(i < 0 ? 0 : i - 1); }
  else if (k === 'escape' && !menuSet.hidden) { e.preventDefault(); menuEl.dataset.back = '1'; menuPage(false); }
});
window.addEventListener('keydown', e => {         // a key pressed while nothing in the menu has the focus: give it to the first line
  if (G.mode !== 'menu' || menuEl.contains(document.activeElement)) return;
  const k = (e.key || '').toLowerCase();
  if (['arrowdown', 'arrowup', 's', 'w', 'enter', ' ', 'tab'].indexOf(k) >= 0) { e.preventDefault(); menuFocus(0); }
});
