'use strict';
// ---------------------------------------------------------------------
// 8m. POINTS MODE (multiplayer > lobby > Mode: Points)
//    The arena (assets/map/arena.png, MAPS.arena in js/03-level.js): level 1, 2, 3 ... and it never ends.
//    Every level brings a wave of enemies; when the last one falls the level is cleared, everybody alive gets a bonus,
//    and the next level comes, harder and with more enemies:
//      levels 1-3 Easy, 4-6 Medium, 7 and after Hard, and from level 10 every level makes them a little stronger again.
//    Points: every point of damage you deal = 1 point, every kill = a bonus (more on harder levels).
//    Everybody sees everybody's points (the board at the top right).
//    Potions: each level some come on the stones and the walkway, more on the easy levels (POINTS.potions).
//    The leader decides everything (the waves, the damage, the points) and sends it to the others.
// ---------------------------------------------------------------------
const POINTS = {
  map: 'arena',
  firstWait: 1.6,       // seconds after the arrival before level 1
  wait: 3.4,            // seconds between a cleared level and the next one
  mediumAt: 4,          // the first Medium level
  hardAt: 7,            // the first Hard level
  growFrom: 10,         // from this level on, every level adds to Hard: health +15%, damage +5%, a little faster
  enemies: { first: 3, per: 1, max: 12 },          // level 1: 3 enemies, one more each level, never more than 12
  dmg: 1,               // points for one point of damage
  kill: { axeKnight: 50, shieldKnight: 80, archer: 60 },
  killMul: { easy: 1, medium: 1.5, hard: 2 },      // the kill bonus grows with the difficulty (and +10% each level after growFrom)
  clearBonus: 100,      // x the level: to every player alive when the level is cleared
  potions: {            // what comes at the start of each level (the "algorithm")
    easy:   ['heal', 'heal', 'mana'],
    medium: ['heal', 'mana'],
    hard:   ['heal'],                 // + a blue one every second level
    most: 6,                          // never more than this many waiting in the arena
  },
  potionSpots: [[314, 343], [638, 410], [965, 343], [170, 619], [1110, 619], [640, 619]],   // the three stones first, then the walkway
};

function pointsNew() { return { level: 0, state: 'start', t: 0, list: [], score: {}, kills: {}, askT: 0 }; }
function pointsAuth() { return !NET.on || NET.host; }
function pointsMe() { return NET.on ? NET.id : 0; }
function pointsTier(lv) { return lv >= POINTS.hardAt ? 'hard' : lv >= POINTS.mediumAt ? 'medium' : 'easy'; }
function pointsOver(lv) { return Math.max(0, lv - POINTS.growFrom + 1); }
function pointsDiff() {                           // diff() in the arena (js/01-settings.js): the level decides
  const P = G.points, lv = Math.max(1, P.level || 1);
  if (P.dc && P.dcLv === lv) return P.dc;
  const tier = pointsTier(lv), base = DIFFICULTY[tier], over = pointsOver(lv), d = Object.assign({}, base);
  if (over) {
    d.hp = base.hp * (1 + 0.15 * over);
    d.dmg = Math.min(base.dmg * 2, base.dmg * (1 + 0.05 * over));
    d.cool = Math.max(0.28, base.cool * Math.pow(0.97, over));
    d.speed = Math.min(1.45, base.speed * (1 + 0.02 * over));
    d.label = base.label + ' +' + over;
  }
  d.potions = { placed: 0, drop: tier === 'easy' ? 0.12 : base.potions.drop, dropMax: 2, boss: base.potions.boss };
  P.dc = d; P.dcLv = lv;
  return d;
}
function pointsSpawnList() { return G.points ? G.points.list : []; }   // js/07-actors.js spawnEnemies on the arena

// ---- the leader makes the waves ----
function pointsWave(lv) {
  const E = POINTS.enemies, n = Math.min(E.max, E.first + (lv - 1) * E.per), list = [];
  const wArcher = lv >= 2 ? Math.min(0.32, 0.18 + lv * 0.02) : 0, wShield = lv >= 3 ? Math.min(0.3, 0.14 + lv * 0.02) : 0;
  const away = [pcx()];
  if (NET.on) for (const q of NET.peers.values()) if (q.seen && q.m === MAP.name) away.push(q.x + q.w / 2);
  for (let i = 0; i < n; i++) {
    const r = Math.random(), type = r < wArcher ? 'archer' : r < wArcher + wShield ? 'shieldKnight' : 'axeKnight';
    let x = 0;
    for (let k = 0; k < 24; k++) {                // not on top of a hero, not on top of each other
      x = Math.round(rand(70, (MAP.w || VIEW_W) - 70));
      if (away.every(a => Math.abs(a - x) > 200) && list.every(o => Math.abs(o[1] - x) > 40)) break;
    }
    list.push([type, x, MAP.ground]);
  }
  return list;
}
function pointsLevelUp(lv) {                       // the leader: a new level for everybody
  const list = pointsWave(lv);
  pointsStartLevel(lv, list);
  if (NET.on) netSend({ k: 'pWave', lv, list });
  pointsPotions(lv);
}
function pointsStartLevel(lv, list) {              // everybody: the enemies of this level come
  const P = G.points;
  if (!P || MAP.name !== POINTS.map) return;
  P.level = lv; P.list = list; P.state = 'fight'; P.t = 0; P.dc = null;
  G.potDrops = 0;
  arrows.length = 0;
  spawnEnemies();
  for (const e of enemies) { e.born = 0.7; vfx('respawn', e.x + e.w / 2, e.y + e.h, { scale: 2.4 }); fxRise(e); }
  const d = pointsDiff();
  G.banner = { text: 'LEVEL ' + lv, sub: d.label + '  ·  ' + list.length + ' enemies', t: 0, life: 2.4 };
  Sfx.pointsLevel();
}
function pointsPotions(lv) {                       // the leader: this level's potions
  const tier = pointsTier(lv), C = POINTS.potions;
  const kinds = (C[tier] || C.hard).slice();
  if (tier === 'hard' && lv % 2 === 0) kinds.push('mana');
  const free = POINTS.potionSpots.filter(([x, y]) => !potions.some(o => Math.abs(o.x - x) < 40 && Math.abs(o.floor - y) < 20));
  for (const kind of kinds) {
    if (potions.length >= C.most || !free.length) break;
    const i = Math.random() < 0.7 ? Math.floor(Math.random() * Math.min(3, free.length)) : Math.floor(Math.random() * free.length);   // mostly on the stones
    const [x, y] = free.splice(i, 1)[0];
    potSpawn(kind, x + rand(-30, 30), y, 'placed');
  }
}

// ---- points (only the leader counts; js/07-actors.js hitEnemy) ----
function pointsAdd(id, n) { const P = G.points; P.score[id] = (P.score[id] || 0) + Math.round(n); }
function pointsKillBonus(e) {
  const lv = G.points.level, over = pointsOver(lv);
  return Math.round((POINTS.kill[e.type] || 50) * POINTS.killMul[pointsTier(lv)] * (1 + 0.1 * over));
}
function pointsHit(e, dmg, killed) {
  const P = G.points;
  if (!P || !pointsAuth() || e.boss) return;
  const who = NET.by || pointsMe();
  pointsAdd(who, dmg * POINTS.dmg);
  if (!killed) return;
  const b = pointsKillBonus(e);
  pointsAdd(who, b); P.kills[who] = (P.kills[who] || 0) + 1;
  if (who === pointsMe()) pointsKillFx(b); else netSend({ k: 'pKill', b }, who);
}
function pointsKillFx(b) {                         // you killed one: the bonus over your head
  floatText(pcx() + rand(-10, 10), player.y - 40, '+' + b, '#ffd98a', 20);
  Sfx.pointsKill(0);
}
function pointsClear() {                           // the leader: the last enemy fell
  const P = G.points, lv = P.level, bonus = POINTS.clearBonus * lv;
  if (player.state !== 'dead') pointsAdd(pointsMe(), bonus);
  if (NET.on) for (const q of NET.peers.values()) if (q.st !== 'dead') pointsAdd(q.id, bonus);
  pointsCleared(lv, bonus);
  if (NET.on) netSend({ k: 'pClear', lv, bonus });
}
function pointsCleared(lv, bonus) {                // everybody: the level is cleared
  const P = G.points;
  if (!P) return;
  P.state = 'clear'; P.t = 0;
  G.banner = { text: 'LEVEL ' + lv + ' CLEARED', sub: (player.state !== 'dead' ? '+' + bonus + ' points  ·  ' : '') + 'the next level is coming', t: 0, life: 2.8 };
  if (player.state !== 'dead') floatText(pcx(), player.y - 46, '+' + bonus, '#ffd98a', 22);
  Sfx.pointsClear();
  vfx('soulHarvest', pcx(), pcy(), { scale: 2, alpha: 0.8 });
}

// ---- every step (js/09-main.js) ----
function pointsUpdate(dt) {
  const P = G.points;
  if (!P || G.mode !== 'play' || MAP.name !== POINTS.map) return;
  P.t += dt; P.askT = Math.max(0, P.askT - dt);
  if (!pointsAuth()) return;
  if (P.state === 'start' && !G.introLock && P.t >= POINTS.firstWait) pointsLevelUp(1);
  else if (P.state === 'fight' && enemies.length && enemies.every(e => e.dead)) pointsClear();
  else if (P.state === 'clear' && P.t >= POINTS.wait) pointsLevelUp(P.level + 1);
}

// ---- multiplayer: what the leader sends (js/08f-net.js) ----
function pointsWorld() {                           // inside the world message
  const P = G.points;
  return { lv: P.level, st: P.state, sc: Object.keys(P.score).map(id => [+id, P.score[id], P.kills[id] || 0]) };
}
function pointsApplyWorld(pt) {                    // a player who is not the leader: the scores, and is my level the leader's?
  const P = G.points;
  if (!P || !pt) return true;
  P.score = {}; P.kills = {};
  for (const [id, s, k] of pt.sc || []) { P.score[id] = s; P.kills[id] = k; }
  if (pt.lv !== P.level && pt.lv > 0) {            // a wave I did not get: ask for it
    if (P.askT <= 0) { P.askT = 1; netSend({ k: 'pWaveReq' }, NET.leader); }
    return false;                                  // the enemies of the message are not mine yet
  }
  return true;
}
function pointsOnRelay(from, d) {
  const P = G.points;
  if (!P) return;
  switch (d.k) {
    case 'pWave': if (!NET.host && Array.isArray(d.list)) pointsStartLevel(+d.lv || 1, d.list.filter(r => Array.isArray(r) && ENEMY[r[0]]).slice(0, 20)); return;
    case 'pWaveReq': if (NET.host && P.level > 0) netSend({ k: 'pWave', lv: P.level, list: P.list }, from); return;
    case 'pClear': if (!NET.host) pointsCleared(+d.lv || P.level, +d.bonus || 0); return;
    case 'pKill': pointsKillFx(clamp(+d.b || 0, 0, 99999)); return;
  }
}

// ---- the board at the top right (js/08d-hud.js drawHUD) ----
function pointsRows() {
  const P = G.points, rows = [{ id: pointsMe(), name: profile ? profile.name : 'You', me: true }];
  if (NET.on) for (const q of NET.peers.values()) rows.push({ id: q.id, name: q.name });
  for (const r of rows) { r.s = P.score[r.id] || 0; r.k = P.kills[r.id] || 0; }
  rows.sort((a, b) => b.s - a.s);
  return rows;
}
function drawPointsHud() {
  const P = G.points;
  if (!P || MAP.name !== POINTS.map) return;
  const rows = pointsRows(), W = 290, lh = 24, H = 58 + rows.length * lh;
  const helpOpen = G.showHelp && G.helpT < 34;
  const x = VIEW_W - W - 20, y = helpOpen ? 230 : 46;
  ctx.save();
  pxBox(x, y, W, H, 'rgba(12,8,16,0.86)', [HC.stoneL, HC.stone, HC.stoneD]);
  const lv = Math.max(1, P.level), tier = pointsTier(lv), tcol = tier === 'easy' ? '#9fe0a8' : tier === 'medium' ? HC.bone : HC.red;
  pxText('LEVEL', x + 16, y + 26, HC.boneD, 11, 700, 'left', 3);
  pxText(String(P.level || 1), x + 74, y + 28, HC.bone, 22, 700, 'left', 2);
  pxText(pointsDiff().label.toUpperCase(), x + 112, y + 26, tcol, 11, 700, 'left', 2);
  const left = enemies.filter(e => !e.dead).length;
  if (P.state === 'clear') pxText('NEXT IN ' + Math.max(1, Math.ceil(POINTS.wait - P.t)), x + W - 14, y + 26, '#ffd98a', 11, 700, 'right', 2);
  else if (P.state === 'fight') pxText(left + ' LEFT', x + W - 14, y + 26, HC.blood[3], 11, 700, 'right', 2);
  hr(x + 12, y + 38, W - 24, 2, HC.stoneD);
  rows.forEach((r, i) => {
    const ry = y + 58 + i * lh;
    if (r.me) { ctx.globalAlpha = 0.5; hr(x + 8, ry - 16, W - 16, 22, '#3a2a10'); ctx.globalAlpha = 1; }
    pxText(String(i + 1), x + 16, ry, i === 0 ? '#ffd98a' : HC.boneD, 12, 700, 'left', 0);
    let name = r.name || 'Player'; if (name.length > 12) name = name.slice(0, 11) + '.';
    pxText(name, x + 36, ry, r.me ? '#ffd98a' : '#e6dcff', 13, 700, 'left', 0);
    pxText(r.k + ' K', x + 180, ry, HC.boneD, 11, 600, 'right', 1);
    pxText(String(r.s), x + W - 14, ry, HC.bone, 14, 700, 'right', 1);
  });
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.restore();
}
