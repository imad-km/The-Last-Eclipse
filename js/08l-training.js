'use strict';
// ---------------------------------------------------------------------
// 8l. TRAINING (main menu > Training)
//    Choose Theron or Edrik (the hero screen), then the training ground (assets/map/training.png): enemies to
//    practise on, no story, no tutorial, no boss. When every enemy is down a new wave comes (if Waves is on).
//    Esc > Training: endless energy (and no cooldowns), endless health, the level of the enemies (Easy / Medium /
//    Hard, the same as DIFFICULTY in js/01-settings.js), how many, which kind, waves on / off. "Apply" brings new
//    enemies with these settings. The settings are kept for next time.
// ---------------------------------------------------------------------
const TRAINING_DEFAULT = { infEnergy: true, infHealth: true, level: 'medium', count: 3, kind: 'mixed', waves: true };
const TRAINING_KINDS = { mixed: 'Mixed', axeKnight: 'Axe knights', shieldKnight: 'Shield knights', archer: 'Archers' };
const TRAINING_LEVELS = ['easy', 'medium', 'hard'];
const TRAINING_MAX = 8;
const TRAINING_WAVE_WAIT = 1.8;                    // seconds between the last enemy falling and the next wave
let TRAIN = Object.assign({}, TRAINING_DEFAULT);
try { Object.assign(TRAIN, JSON.parse(localStorage.getItem('alexander.training') || '{}')); } catch (e) {}
function trainingSave() { try { localStorage.setItem('alexander.training', JSON.stringify(TRAIN)); } catch (e) {} }

function trainingOpen() {                         // the menu button: choose the hero first
  G.selectFor = 'training';
  showSelect();
  const t = document.querySelector('#select .select-title'); if (t) t.textContent = 'Training: choose your hero';
}
function trainingBegin() {                        // the hero is chosen (js/08c-select.js)
  G.training = Object.assign({ wave: 1, waitT: 0 }, TRAIN);
  beginGame();                                    // the loading screen, the training ground, the arrival
}
function trainingStop() {                         // back to the menu
  G.training = null; G.selectFor = null;
  const t = document.querySelector('#select .select-title'); if (t) t.textContent = 'Choose your hero';
}
function trainingSpawnList() {                    // the enemies of one wave (js/07-actors.js spawnEnemies)
  const T = G.training || TRAIN, n = clamp(T.count | 0, 1, TRAINING_MAX), list = [];
  const kinds = T.kind === 'mixed' ? ['axeKnight', 'shieldKnight', 'archer'] : [T.kind];
  for (let i = 0; i < n; i++) {
    const x = n === 1 ? 900 : 620 + i * (560 / (n - 1));
    list.push([kinds[i % kinds.length], Math.round(x), MAP.ground]);
  }
  return list;
}
function trainingUpdate(dt) {                     // every step (js/09-main.js)
  const T = G.training;
  if (!T || G.mode !== 'play' || MAP.name !== 'training') return;
  const p = player;
  if (T.infEnergy) { p.energy = CFG.maxEnergy; p.cd1 = 0; p.cd2 = 0; }
  if (T.infHealth && p.state !== 'dead') { p.hp = CFG.maxHp; p.hpGhost = CFG.maxHp; }
  if (T.waves && enemies.length && enemies.every(e => e.dead)) {
    T.waitT += dt;
    if (T.waitT >= TRAINING_WAVE_WAIT) { T.waitT = 0; T.wave++; trainingNewWave(); }
  } else T.waitT = 0;
}
function trainingNewWave() {                      // new enemies with the settings of now
  spawnEnemies();
  for (const e of enemies) { vfx('respawn', e.x + e.w / 2, e.y + e.h, { scale: 2.4 }); }
  G.banner = { text: 'WAVE ' + G.training.wave, sub: TRAINING_KINDS[G.training.kind] + '  ·  ' + G.training.count + '  ·  ' + DIFFICULTY[G.training.level].label, t: 0, life: 2.2 };
  Sfx.rise();
}

// ---- Esc > Training: the settings page of the pause menu (js/08i-pause.js) ----
const trainEl = document.getElementById('pause-training');
function trainingRows() {
  const T = TRAIN;
  return [
    ['infEnergy', 'Endless energy', T.infEnergy ? 'On' : 'Off'],
    ['infHealth', 'Endless health', T.infHealth ? 'On' : 'Off'],
    ['level', 'Enemy level', DIFFICULTY[T.level].label],
    ['count', 'Enemies', String(T.count)],
    ['kind', 'Kind', TRAINING_KINDS[T.kind]],
    ['waves', 'Waves', T.waves ? 'On' : 'Off'],
  ];
}
function trainingPageBuild() {
  if (!trainEl) return;
  const rows = trainEl.querySelector('.train-rows');
  rows.textContent = '';
  for (const [k, label, val] of trainingRows()) {
    const row = document.createElement('div'); row.className = 'menu-row pause-row train-row';
    const sp = document.createElement('span'); sp.textContent = label; sp.id = 'lbl-train-' + k;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'menu-chip'; b.dataset.train = k; b.textContent = val;
    b.setAttribute('aria-labelledby', sp.id + ' ' + 'train-' + k); b.id = 'train-' + k;
    if (k === 'infEnergy' || k === 'infHealth' || k === 'waves') b.setAttribute('aria-pressed', TRAIN[k] ? 'true' : 'false');
    row.append(sp, b); rows.append(row);
  }
}
function trainingChange(k, back) {                // a chip is clicked (or Enter / A D on it)
  const T = TRAIN, step = back ? -1 : 1;
  if (k === 'infEnergy' || k === 'infHealth' || k === 'waves') T[k] = !T[k];
  if (k === 'level') T.level = TRAINING_LEVELS[(TRAINING_LEVELS.indexOf(T.level) + step + 3) % 3];
  if (k === 'count') T.count = ((T.count - 1 + step + TRAINING_MAX) % TRAINING_MAX) + 1;
  if (k === 'kind') { const ks = Object.keys(TRAINING_KINDS); T.kind = ks[(ks.indexOf(T.kind) + step + ks.length) % ks.length]; }
  trainingSave();
  if (G.training) for (const key of ['infEnergy', 'infHealth', 'waves']) G.training[key] = T[key];   // these work at once
  const focus = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.train : null;
  trainingPageBuild();
  if (focus) { const b = trainEl.querySelector('[data-train="' + focus + '"]'); if (b) b.focus({ preventScroll: true }); }
}
function trainingApply() {                        // "Apply": new enemies with the level, the number and the kind chosen
  if (!G.training) return;
  Object.assign(G.training, TRAIN); G.training.wave = 1; G.training.waitT = 0;
  for (const e of enemies) if (!e.dead) vfx('landHard', e.x + e.w / 2, e.y + e.h, { scale: 2 });
  trainingNewWave();
}
