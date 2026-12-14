'use strict';
// ---------------------------------------------------------------------
// 8i. THE PAUSE MENU (Esc in the game; the #pause box in index.html, styled in css/style.css)
//    Resume    back to the game
//    Restart   a new game from the start of the first map (alone only: in multiplayer the others are playing)
//    Training  (on the training ground only) endless energy / health, the enemies: js/08l-training.js
//    Settings  music on / off
//    Exit      back to the main menu (in multiplayer: you leave the room; the game goes on for the others)
//    Alone the game stops while it is open; in multiplayer it does not (the others are still playing).
// ---------------------------------------------------------------------
const pauseEl = document.getElementById('pause'), pauseMain = document.getElementById('pause-main'), pauseSet = document.getElementById('pause-settings');
const pauseRestartBtn = document.querySelector('#pause-main button[data-pause=restart]');
const pauseTrainBtn = document.querySelector('#pause-main button[data-pause=training]'), pauseTrain = document.getElementById('pause-training');
const pauseMusic = document.getElementById('pause-music'), pauseSub = document.getElementById('pause-sub'), pauseTitle = document.getElementById('pause-title');

function pauseWanted() { return G.mode === 'paused' || (NET.on && G.netMenu && G.mode === 'play'); }
function pauseSync() {                            // every frame (js/08-draw.js render): the box shows while the game is paused
  const on = pauseWanted();
  if (on === !pauseEl.hidden) {
    if (on && NET.on) pauseSub.textContent = 'Room ' + NET.code + '  ·  ' + (NET.peers.size + 1) + ' player' + (NET.peers.size ? 's' : '') + '  ·  the game goes on';
    return;
  }
  pauseEl.hidden = !on;
  if (on) {
    pauseTitle.textContent = NET.on ? 'Menu' : 'Paused';
    pauseRestartBtn.hidden = NET.on;               // no restart in multiplayer
    pauseTrainBtn.hidden = !G.training;            // the training settings, on the training ground
    pauseSub.textContent = NET.on ? 'Room ' + NET.code : G.training ? 'Training  ·  wave ' + G.training.wave : '';
    pausePage(false);
  } else if (pauseEl.contains(document.activeElement)) { try { canvas.focus({ preventScroll: true }); } catch (e) {} }
}
let pauseOn = 'main';
function pausePage(page) {                        // 'main', 'settings' or 'training' (true / false = settings / main)
  if (page === true) page = 'settings'; else if (!page) page = 'main';
  pauseOn = page;
  pauseMain.hidden = page !== 'main'; pauseSet.hidden = page !== 'settings'; pauseTrain.hidden = page !== 'training';
  if (page === 'training') trainingPageBuild();
  pauseRefresh(); pauseFocus(0);
}
function pauseBack() {                            // from a page back to the list, on the line we came from
  const from = pauseOn;
  pausePage('main');
  const b = pauseButtons(), i = b.findIndex(x => x.dataset.pause === from);
  pauseFocus(i < 0 ? 0 : i);
}
function pauseRefresh() {
  pauseMusic.textContent = SETTINGS.music ? 'On' : 'Off';
  pauseMusic.setAttribute('aria-pressed', SETTINGS.music ? 'true' : 'false');
}
function pauseButtons() { const page = pauseOn === 'settings' ? pauseSet : pauseOn === 'training' ? pauseTrain : pauseMain; return Array.from(page.querySelectorAll('button')).filter(b => !b.hidden); }
function pauseFocus(i) { const b = pauseButtons(); if (b.length) { try { b[(i + b.length) % b.length].focus({ preventScroll: true }); } catch (e) {} } }
function pauseResume() {
  if (NET.on) { G.netMenu = false; clearInput(); }
  else setPaused(false);
  pauseSync();
}
function pauseRestart() {                         // alone: a new game from the first map (the same as R)
  if (NET.on) return;
  pauseEl.hidden = true;
  setPaused(false); restartGame();
}
function pauseExit() {
  pauseEl.hidden = true;
  if (NET.on) { netLeaveGame(); return; }
  setPaused(false); Sfx.music(false); showMenu();
}
function pauseAct(b) {
  if (b.dataset.train) { trainingChange(b.dataset.train); return; }
  if (b === pauseMusic) { SETTINGS.music = !SETTINGS.music; saveSettings(); Sfx.setMusic(SETTINGS.music); if (typeof menuRefresh === 'function') menuRefresh(); pauseRefresh(); return; }
  switch (b.dataset.pause) {
    case 'resume':   pauseResume(); break;
    case 'settings': pausePage(true); break;
    case 'back':     pauseBack(); break;
    case 'training': pausePage('training'); break;
    case 'apply':    trainingApply(); pauseResume(); break;
    case 'restart':  pauseRestart(); break;
    case 'exit':     pauseExit(); break;
  }
}
pauseEl.addEventListener('click', e => {
  const b = e.target.closest ? e.target.closest('button') : null;
  if (!b || pauseEl.hidden) return;
  e.stopPropagation();
  pauseAct(b);
});
function pauseKey(e) {                            // the keys while the box is open (js/09-main.js); true = taken
  if (pauseEl.hidden) return false;
  if (e.ctrlKey || e.metaKey || e.altKey) return true;
  const k = (e.key || '').toLowerCase(), b = pauseButtons(), i = b.indexOf(document.activeElement);
  e.preventDefault();
  if (e.repeat && k === 'escape') return true;
  if (k === 'arrowdown' || k === 's') pauseFocus(i + 1);
  else if (k === 'arrowup' || k === 'w') pauseFocus(i < 0 ? 0 : i - 1);
  else if (k === 'enter' || k === ' ') { if (!e.repeat) { if (i >= 0) pauseAct(b[i]); else pauseFocus(0); } }
  else if ((k === 'arrowleft' || k === 'a' || k === 'arrowright' || k === 'd') && i >= 0 && b[i].dataset.train) trainingChange(b[i].dataset.train, k === 'arrowleft' || k === 'a');
  else if (k === 'escape') { if (pauseOn !== 'main') pauseBack(); else pauseResume(); }
  else if (k === 'm') { Sfx.toggleMute(); }
  return true;
}
