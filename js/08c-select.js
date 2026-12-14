'use strict';
// ---------------------------------------------------------------------
// 8c. THE HERO SCREEN  (after Singleplayer; the #select box in index.html, styled in css/style.css)
//    One card per hero of HEROES (js/05b-heroes.js): the chosen one moves through
//    his attacks, the other one waits. A D or the arrows choose, Enter fights,
//    Esc goes back to the menu. The choice is remembered (SETTINGS.hero).
// ---------------------------------------------------------------------
const selectEl = document.getElementById('select'), selectCards = document.getElementById('select-cards');
const selectGo = document.getElementById('select-go'), selectBack = document.getElementById('select-back');
const SELECT_ORDER = ['alexander', 'alex'];
// what each hero shows on his card, one animation after the other (only the ones he has)
const SELECT_SHOW = {
  alexander: ['idle', 'attack1', 'attack2', 'attack3', 'heavy', 'cast1', 'cast2', 'dash'],
  alex:      ['idle', 'attack1', 'attack2', 'attack3', 'heavy', 'cast1', 'cast2', 'parry', 'counter', 'dash'],
};
const SELECT_AURA = { alexander: 'ambient/rising-embers_crimson', alex: 'ambient/magic-motes' };   // the pixel effect behind the chosen hero
const SELECT_W = 360, SELECT_H = 250, SELECT_ZOOM = 1.35;
let selIndex = 0, selRaf = 0, selShowT = 0, selLast = 0;
const selCards = [];

function buildSelectCards() {
  if (selCards.length) return;
  SELECT_ORDER.forEach((id, i) => {
    const h = HEROES[id];
    const card = document.createElement('button');
    card.type = 'button'; card.className = 'hero-card'; card.setAttribute('role', 'radio'); card.dataset.hero = id;
    card.setAttribute('aria-label', h.name + ', ' + h.title);
    const cv = document.createElement('canvas'); cv.width = SELECT_W; cv.height = SELECT_H; cv.className = 'hero-stage'; cv.setAttribute('aria-hidden', 'true');
    const name = document.createElement('span'); name.className = 'hero-name'; name.textContent = h.name;
    const title = document.createElement('span'); title.className = 'hero-title'; title.textContent = h.title;
    const text = document.createElement('span'); text.className = 'hero-text'; text.textContent = h.text;
    const stats = document.createElement('span'); stats.className = 'hero-stats';
    for (const k in h.stats) {
      const row = document.createElement('span'); row.className = 'hero-stat';
      const lbl = document.createElement('span'); lbl.textContent = k;
      const pips = document.createElement('span'); pips.className = 'hero-pips';
      for (let n = 1; n <= 5; n++) { const pip = document.createElement('i'); if (n <= h.stats[k]) pip.className = 'on'; pips.appendChild(pip); }
      row.append(lbl, pips); stats.appendChild(row);
    }
    const moves = document.createElement('span'); moves.className = 'hero-moves';
    for (const [key, m] of [['L', h.moves.l], ['U', h.moves.u], ['I', h.moves.i], ['O', h.moves.o]]) {
      const row = document.createElement('span'); row.className = 'hero-move';
      const kb = document.createElement('b'); kb.textContent = key;
      const nm = document.createElement('span'); nm.textContent = m;
      row.append(kb, nm); moves.appendChild(row);
    }
    card.append(cv, name, title, text, stats, moves);
    card.addEventListener('click', () => { if (selIndex === i) selectStart(); else selectPick(i, true); });
    selectCards.appendChild(card);
    selCards.push({ id, card, cv, g: cv.getContext('2d') });
  });
}
function selectRefresh() {
  selCards.forEach((c, i) => {
    const on = i === selIndex;
    c.card.setAttribute('aria-checked', on ? 'true' : 'false');
    c.card.classList.toggle('on', on);
    c.card.tabIndex = on ? 0 : -1;
  });
  selectGo.textContent = 'Fight as ' + HEROES[SELECT_ORDER[selIndex]].name;
}
function selectPick(i, sound) {
  const n = SELECT_ORDER.length;
  selIndex = ((i % n) + n) % n; selShowT = 0;
  selectRefresh();
  try { selCards[selIndex].card.focus({ preventScroll: true }); } catch (e) {}
  if (sound) Sfx.selectSound(SELECT_ORDER[selIndex]);
}
function showSelect() {
  buildSelectCards();
  G.mode = 'select'; clearInput();
  menuEl.hidden = false; menuEl.classList.add('behind');   // the camp by the fire stays behind the hero screen
  selectEl.hidden = false;
  for (const id in SELECT_AURA) vfxSheet(SELECT_AURA[id]);
  selectPick(Math.max(0, SELECT_ORDER.indexOf(SETTINGS.hero)), false);
  cancelAnimationFrame(selRaf); selLast = 0; selRaf = requestAnimationFrame(selectFrame);
}
function hideSelect() { selectEl.hidden = true; cancelAnimationFrame(selRaf); selRaf = 0; menuEl.classList.remove('behind'); }
function selectStart() {                          // the chosen hero, a new game
  if (G.mode !== 'select') return;
  const id = SELECT_ORDER[selIndex];
  SETTINGS.hero = id; saveSettings();
  useHero(id);
  hideSelect(); hideMenu();
  if (G.selectFor === 'training') { trainingBegin(); return; }   // Training: the training ground (js/08l-training.js)
  beginGame();                                    // black loading screen, the map fades in, then the hero arrives (js/08e-intro.js)
}
function selectBackToMenu() { if (G.mode !== 'select') return; hideSelect(); showMenu(); }

// ---- the moving heroes on the cards ----
const SELECT_IDLE_ONLY = true;                    // false: he shows his moves one after another
function selectAnim(id, t) {                      // which animation the chosen hero plays now: only his idle (he waits, calm)
  const idle = HEROES[id].sprites.idle;
  if (SELECT_IDLE_ONLY) return idle && idle.ready ? { s: idle, t } : null;
  const set = HEROES[id].sprites, list = SELECT_SHOW[id].filter(n => set[n] && set[n].ready);
  if (!list.length) return null;
  const len = n => n === 'idle' ? 1.8 : n === 'dash' ? 0.6 : Math.max(0.45, (set[n].frames || 1) / (set[n].fps || 10) + 0.12);
  let total = 0; for (const n of list) total += len(n);
  let u = t % total;
  for (const n of list) { const l = len(n); if (u < l) return { s: set[n], t: u }; u -= l; }
  return { s: set.idle, t: 0 };
}
function drawSelectCard(c, on, t) {
  const g = c.g, h = HEROES[c.id];
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, SELECT_W, SELECT_H);
  const cx = SELECT_W / 2, feet = SELECT_H - 30;
  // the floor: a dark spot and a thin ring of light
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.ellipse(cx, feet + 2, 70, 9, 0, 0, TAU); g.fill();
  if (on) {
    g.strokeStyle = c.id === 'alex' ? 'rgba(180,140,255,0.55)' : 'rgba(255,90,110,0.5)'; g.lineWidth = 2;
    g.beginPath(); g.ellipse(cx, feet + 2, 92 + 4 * Math.sin(t * 3), 12, 0, 0, TAU); g.stroke();
    const vs = vfxSheets[SELECT_AURA[c.id]];
    if (vs && vs.ready) {                         // the pixel effect behind him
      const d = vs.d, k = Math.floor(t * 1000 / d[5]) % d[4], sc = 3;
      g.imageSmoothingEnabled = false; g.globalAlpha = 0.85;
      g.drawImage(vs.img, (k % vs.cols) * d[0], Math.floor(k / vs.cols) * d[1], d[0], d[1], cx - d[2] * sc, feet - 30 - d[3] * sc * 0.75, d[0] * sc, d[1] * sc);
      g.globalAlpha = 1;
    }
  }
  const a = on ? selectAnim(c.id, t) : { s: h.sprites.idle, t };
  if (!a || !a.s || !a.s.ready) return;
  const s = a.s, n = Math.max(1, s.frames || 1), f = spriteFrame(s, a.t), fw = s.img.width / n, fh = s.img.height, k = SELECT_ZOOM * (s.scale || 1);
  g.imageSmoothingEnabled = false;
  g.drawImage(s.img, f * fw, 0, fw, fh, Math.round(cx - fw * k / 2), Math.round(feet - (fh - SPRITE_FOOT) * k), Math.round(fw * k), Math.round(fh * k));
}
function selectFrame(ts) {
  if (G.mode !== 'select') { selRaf = 0; return; }
  selRaf = requestAnimationFrame(selectFrame);
  const dt = selLast ? Math.min(0.05, (ts - selLast) / 1000) : 0; selLast = ts;
  selShowT += dt;
  selCards.forEach((c, i) => drawSelectCard(c, i === selIndex, i === selIndex ? selShowT : ts / 1000 + i * 0.4));
}

selectGo.addEventListener('click', selectStart);
selectBack.addEventListener('click', selectBackToMenu);
window.addEventListener('keydown', e => {
  if (G.mode !== 'select' || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = (e.key || '').toLowerCase(), c = e.code;
  if (c === 'KeyA' || c === 'ArrowLeft' || c === 'KeyW' || c === 'ArrowUp' || k === 'a') { e.preventDefault(); selectPick(selIndex - 1, true); }
  else if (c === 'KeyD' || c === 'ArrowRight' || c === 'KeyS' || c === 'ArrowDown' || k === 'd') { e.preventDefault(); selectPick(selIndex + 1, true); }
  else if (k === 'enter' || c === 'KeyJ') { e.preventDefault(); if (!e.repeat && document.activeElement !== selectBack) selectStart(); else if (!e.repeat) selectBackToMenu(); }
  else if (k === 'escape' || k === 'backspace') { e.preventDefault(); selectBackToMenu(); }
});
