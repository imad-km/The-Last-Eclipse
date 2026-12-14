'use strict';
// ---------------------------------------------------------------------
// 8j. THE TUTORIAL (Singleplayer, after Theron arrives on the first map)
//    One move at a time, in a stone box at the top of the screen; the slot of the key glows on the HUD.
//    Each step waits until you do the move (the energy is filled for U, I and O), then the next one.
//    The enemies wait while it plays (unless you hit them). Enter skips the rest.
//    Not after R / Restart, not in multiplayer.
// ---------------------------------------------------------------------
const TUTORIAL = {
  on: true,
  doneHold: 0.75,        // seconds the green tick shows before the next step
  endHold: 4,            // seconds of the last box
};
// [what, keys on the box, the HUD slot it points at, title, text, how many times]
function tutorialSteps() {
  const mv = HERO.moves;
  return [
    ['move',  'A  D', null, 'MOVE',                 'Walk left and right.', 1],
    ['jump',  'W',    null, 'JUMP',                 'Jump. S drops you down from a ledge and makes you fall faster.', 1],
    ['light', 'J',    null, mv.j.toUpperCase(),     'Press J three times for the whole combo.', 3],
    ['heavy', 'K',    'K',  mv.k.toUpperCase(),     'A slow, heavy blow. It breaks the guard of shields. In the air it plunges down.', 1],
    ['dash',  'L',    'L',  mv.l.toUpperCase(),     'Nothing can hit you while you dash.', 1],
    ['a1',    'U',    'U',  mv.u.toUpperCase(),     'An ability: it costs 25 energy.', 1],
    ['a2',    'I',    'I',  mv.i.toUpperCase(),     'An ability: it costs 40 energy.', 1],
    ['ult',   'O',    'O',  mv.o.toUpperCase(),     'Your ultimate: it needs the whole violet bar.', 1],
  ];
}
const TUT_STATE = { light: ['attack'], heavy: ['heavy', 'plunge'], dash: ['dash'], a1: ['cast1'], a2: ['cast2'], ult: ['ult'] };

function tutorialArm() { G.tutorial = null; G.tutorialPending = TUTORIAL.on && !NET.on; vfxSheet('ui/star-burst-pickup'); vfxSheet('ui/quest-complete'); }   // the story ends (js/08g-story.js)
function tutorialStop() { G.tutorial = null; G.tutorialPending = false; }                   // R / Restart / the menu
function tutorialKey() {                          // the HUD slot to point at (js/08d-hud.js)
  const T = G.tutorial;
  if (!T || T.end || T.ok > 0) return null;
  return T.steps[T.i][2];
}
function tutorialHolds(e) { return !!(G.tutorial && !G.tutorial.end && e.state === 'patrol' && e.hp >= e.maxHp); }   // the enemies wait (js/07-actors.js)

function tutorialUpdate(dt) {                     // every step (js/09-main.js)
  if (G.tutorialPending && G.mode === 'play' && !G.intro && !G.introLock && player.state !== 'dead') {
    G.tutorialPending = false;
    G.tutorial = { steps: tutorialSteps(), i: 0, n: 0, ok: 0, t: 0, a: 0, moved: 0, lastX: pcx(), lastState: player.state, end: 0, energy0: player.energy };
    G.showHelp = false;
    tutorialBegin();
  }
  const T = G.tutorial;
  if (!T) return;
  T.t += dt;
  T.a = Math.min(1, T.a + dt * 3);
  if (T.end) {
    T.end += dt;
    if (T.end > TUTORIAL.endHold) G.tutorial = null;
    return;
  }
  const p = player, st = T.steps[T.i], what = st[0];
  if (T.ok > 0) {                                  // the tick shows, then the next step
    T.ok += dt;
    if (T.ok > TUTORIAL.doneHold) {
      T.i++; T.n = 0; T.ok = 0; T.t = 0; T.moved = 0;
      if (T.i >= T.steps.length) { tutorialFinish(); return; }
      tutorialBegin();
    }
    return;
  }
  if (what === 'move') { T.moved += Math.abs(pcx() - T.lastX); if (T.moved > 140) tutorialDone(); }
  T.lastX = pcx();
  if (p.state !== T.lastState) {
    if ((TUT_STATE[what] || []).indexOf(p.state) >= 0) { T.n++; if (T.n >= st[5]) tutorialDone(); }
    T.lastState = p.state;
  }
  const need = what === 'a1' ? CFG.cost1 : what === 'a2' ? CFG.cost2 : what === 'ult' ? CFG.costUlt : 0;   // energy to try it
  if (need && p.energy < need && p.state === 'normal') p.energy = need;
}
function tutorialBegin() {
  const T = G.tutorial, what = T.steps[T.i][0];
  T.lastState = player.state;
  if (what === 'a1') { player.cd1 = 0; player.energy = Math.max(player.energy, CFG.cost1); }
  if (what === 'a2') { player.cd2 = 0; player.energy = Math.max(player.energy, CFG.cost2); }
  if (what === 'ult') player.energy = CFG.maxEnergy;
}
function tutorialAct(act) {                       // a key of the game was pressed (js/09-main.js)
  const T = G.tutorial;
  if (!T || T.end || T.ok > 0) return;
  if (T.steps[T.i][0] === 'jump' && act === 'up') tutorialDone();
}
function tutorialDone() {
  const T = G.tutorial;
  T.ok = 0.0001;
  Sfx.storyChime();
  vfx('ui/star-burst-pickup', pcx(), player.y - 18, { scale: 2 });
}
function tutorialFinish() {
  const T = G.tutorial;
  T.end = 0.0001;
  player.energy = Math.max(T.energy0, player.energy);
  Sfx.storyTitle();
  vfx('ui/quest-complete', pcx(), player.y - 30, { scale: 2 });
}
function tutorialKeyDown(k) {                     // Enter: no more tutorial. true = taken
  if (!G.tutorial || G.tutorial.end || k !== 'enter') return false;
  G.tutorial.end = TUTORIAL.endHold - 0.6;         // only a short goodbye
  return true;
}

function drawTutorial() {                         // the box at the top (after the HUD)
  const T = G.tutorial;
  if (!T) return;
  ctx.save();
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  const W = 560, H = 112, x = ev(VIEW_W / 2 - W / 2), y = 104;
  let a = T.a;
  if (T.end) a = clamp((TUTORIAL.endHold - T.end) / 0.5, 0, 1) * clamp(T.end / 0.3, 0, 1);
  ctx.globalAlpha = a;
  const okA = T.ok > 0 ? 1 : 0;
  pxBox(x, y, W, H, '#120c1c', okA ? ['#b7f5a8', '#3f8a4a', '#1d3b22'] : T.end ? ['#ffe6a8', '#a8823a', '#4a3618'] : [HC.violet[3], HC.violet[1], HC.violet[0]]);
  if (T.end) {
    pxText('YOU ARE READY', VIEW_W / 2, y + 40, '#ffe6a8', 20, 700, 'center', 6);
    pxText('HIT ENEMIES TO FILL THE VIOLET BAR: IT POWERS U, I AND O', VIEW_W / 2, y + 68, HC.bone, 12, 600, 'center', 2);
    pxText('ESC: PAUSE MENU     H: THE CONTROLS', VIEW_W / 2, y + 92, HC.boneD, 10, 600, 'center', 2);
    ctx.restore();
    return;
  }
  const st = T.steps[T.i];
  // the key: a big stone keycap
  const keys = st[1].split('  '), kw = 60, kgap = 10, kx0 = x + 24, ky = y + 26;
  keys.forEach((k, i) => {
    const kx = kx0 + i * (kw + kgap) - (keys.length > 1 ? 0 : 0), press = Math.floor(T.t * 2.2) % 2 === 0 && !okA;
    pxBox(kx, ky + (press ? 2 : 0), kw, 60 - (press ? 2 : 0), press ? HC.stone : HC.stoneD);
    pxNum(k, kx + kw / 2, ky + 18 + (press ? 2 : 0), HC.bone, 6, 'center');
  });
  const tx = kx0 + keys.length * (kw + kgap) + 12;
  pxText('TUTORIAL  ' + (T.i + 1) + ' / ' + T.steps.length, tx, y + 26, HC.violet[2], 10, 700, 'left', 3);
  pxText(st[3], tx, y + 52, okA ? '#b7f5a8' : HC.bone, 18, 700, 'left', 3);
  ctx.font = `400 15px ${F_BODY}`; ctx.textAlign = 'left'; ctx.fillStyle = '#b9b0a2';
  const lines = storyWrap(st[4], W - (tx - x) - 24);
  lines.slice(0, 2).forEach((ln, i) => ctx.fillText(ln, tx, y + 76 + i * 18));
  if (st[5] > 1) {                                // 1 2 3 for the combo
    for (let i = 0; i < st[5]; i++) hr(x + W - 70 + i * 16, y + 22, 10, 10, i < T.n ? '#b7f5a8' : HC.stoneD);
  }
  if (okA) {                                      // the green tick
    const cx = x + W - 44, cy = y + 64;
    for (const [dx, dy] of [[0, 0], [4, 4], [8, 8], [12, 4], [16, 0], [20, -4], [24, -8]]) hr(cx - 12 + dx, cy + dy, 6, 6, '#b7f5a8');
  }
  // the steps done, as small stones under the box
  for (let i = 0; i < T.steps.length; i++) hr(VIEW_W / 2 - T.steps.length * 9 + i * 18 + 4, y + H + 8, 10, 4, i < T.i || (i === T.i && okA) ? HC.violet[2] : HC.stoneD);
  pxText('ENTER: SKIP THE TUTORIAL', VIEW_W / 2, y + H + 30, HC.boneD, 9, 600, 'center', 2);
  ctx.restore();
}
