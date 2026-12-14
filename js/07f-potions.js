'use strict';
// ---------------------------------------------------------------------
// 7f. POTIONS: the red one gives life back, the blue one gives energy (what U, I and O need)
//    They come in three ways, more or less of them by the difficulty (DIFFICULTY[...].potions, js/01-settings.js):
//      placed   waiting in fixed places of the maps (POTION_SPOTS), one by one in the order of the list
//      drops    a killed enemy sometimes leaves one behind (they vanish after a while)
//      boss     during THE REAPER's fight they come out of the floor of his hall: every few seconds,
//               and when his health falls under some marks (Hard)
//    Each one appears with a pillar of light in its colour, floats over the floor, glows and sparkles.
//    Walk over it to drink it. A red one waits while your health is full, a blue one while your energy is full.
//    In multiplayer the leader decides when and where they come, and who drinks one (only one player can).
// ---------------------------------------------------------------------
const POTION = {
  heal: 30,             // health a red potion gives back
  mana: 40,             // energy a blue potion gives
  size: 0.36,           // how big they are drawn (the pictures are 128 x 228)
  fps: 10,              // their animation
  feet: 214,            // y of the bottom of the bottle's little pool in the pictures (it stands on the floor there)
  hover: 5,             // how far it floats up and down
  reach: 34,            // how near your middle must be to drink it
  life: 24,             // seconds a dropped one stays (the placed ones stay until you drink them)
  blink: 5,             // the last seconds of a dropped one: it blinks
  appear: 0.45,         // seconds the pillar of light shines before the bottle is there
  files: { heal: 'assets/sprites/items/potion-heal.png', mana: 'assets/sprites/items/potion-mana.png' },   // tools/potion_cut.py
  frames: 10,
  color: { heal: '255,60,70', mana: '70,200,255' },
  text: { heal: '#ff6b78', mana: '#7fd8ff' },
};
// the places on the maps: [x of its middle, y of the floor under it, 'heal' or 'mana'] - the first ones are used first
const POTION_SPOTS = {
  ruins: [[1845, 530, 'heal'], [1380, 600, 'mana'], [2425, 470, 'heal'], [1010, 600, 'mana']],   // (the blue one waits after the first fight, not on the altar where you arrive)
  cave:  [[455, 610, 'mana'], [300, 610, 'heal']],
  lair:  [],
};
// how many placed potions each map gets: the difficulty's number is shared out in this order
const POTION_SHARE = ['ruins', 'cave', 'ruins', 'ruins', 'cave', 'ruins'];

const potions = [];
const potImg = {};
let potSeq = 0;

function loadPotions() {
  for (const k in POTION.files) { const im = new Image(); im.onload = () => { im.ok = true; }; im.src = POTION.files[k]; potImg[k] = im; }
}
function potCfg() { return diff().potions || DIFFICULTY.medium.potions; }
function potAuth() { return !NET.on || NET.host; }
function potReset() { potions.length = 0; G.potTaken = {}; G.potDrops = 0; }

// ---- the placed potions of a map (every player makes the same ones: the same names, the same places) ----
function potionsForMap() {
  potions.length = 0; G.potDrops = 0;
  if (!G.potTaken) G.potTaken = {};
  const spots = POTION_SPOTS[MAP.name] || [], n = potCfg().placed || 0;
  let used = 0;
  for (let i = 0; i < Math.min(n, POTION_SHARE.length); i++) {
    if (POTION_SHARE[i] !== MAP.name) continue;
    const s = spots[used++]; if (!s) continue;
    const id = 'p:' + MAP.name + ':' + (used - 1);
    if (G.potTaken[id]) continue;                 // you drank it before (a new game brings them back)
    potions.push(potMake(id, s[2], s[0], s[1], 'placed', 0.2 + used * 0.15));
  }
}
function potMake(id, kind, x, y, src, delay) {
  return { id, kind, x, y, floor: y, vx: 0, vy: 0, src, t: -(delay || 0), age: 0, seed: Math.random() * 10, life: src === 'placed' ? 0 : POTION.life, shown: false, req: 0 };
}

// ---- a new one comes (only the one who decides; in multiplayer the others get it as a message) ----
function potSpawn(kind, x, y, src, pop) {
  const p = potMake((NET.on ? 'n' : 'l') + (++potSeq) + ':' + Math.floor(Math.random() * 1e4), kind, clamp(x, 40, (MAP.w || VIEW_W) - 40), y, src, 0);
  if (pop) { p.vx = pop.vx; p.vy = pop.vy; p.y = pop.y; p.air = true; }
  potions.push(p);
  if (NET.on && NET.host) netSend({ k: 'pot', id: p.id, kind, x: Math.round(p.x), y: Math.round(p.y), f: p.floor, src, vx: Math.round(p.vx), vy: Math.round(p.vy), air: !!p.air, m: MAP.name });
  return p;
}
function potFromNet(d) {                          // the leader made one: here too
  if (d.m !== MAP.name || potions.some(p => p.id === d.id)) return;
  const p = potMake(d.id, d.kind === 'heal' ? 'heal' : 'mana', +d.x || 0, +d.f || MAP.ground, d.src, 0);
  if (d.air) { p.air = true; p.y = +d.y; p.vx = +d.vx || 0; p.vy = +d.vy || 0; }
  potions.push(p);
}
function potFloorUnder(x, y) {                    // the first stone under the point (x, y)
  let best = Infinity;
  for (const f of (MAP.floors || []).concat(MAP.platforms || [])) if (x >= f[0] && x <= f[1] && f[2] >= y - 2 && f[2] < best) best = f[2];
  return best === Infinity ? MAP.ground : best;
}

// ---- a killed enemy (js/07-actors.js hitEnemy, at the one who decides) ----
function potionDrop(e) {
  const c = potCfg();
  if (!c.drop || G.potDrops >= (c.dropMax || 0) || Math.random() > c.drop) return;
  G.potDrops++;
  const low = player.hp < CFG.maxHp * 0.6, kind = low ? 'heal' : player.energy < CFG.maxEnergy * 0.5 ? 'mana' : Math.random() < 0.5 ? 'heal' : 'mana';
  const x = e.x + e.w / 2, top = e.y + e.h * 0.3;
  potSpawn(kind, x, potFloorUnder(x, e.y + e.h - 4), 'drop', { y: top, vx: rand(-60, 60), vy: -rand(260, 340) });
}

// ---- THE REAPER's hall (js/07e-reaper.js reaperClock, at the one who decides) ----
function potionBossTick(e, dt) {
  const c = potCfg(), B = c.boss || {};
  e.potT = (e.potT || 0) + dt; e.potN = e.potN || 0;
  const want = () => {                            // what the players need most: the lowest health asks for red
    let hp = player.hp / CFG.maxHp, en = player.energy / CFG.maxEnergy;
    if (NET.on) for (const q of NET.peers.values()) if (q.seen && q.m === MAP.name && q.st !== 'dead' && q.hp != null) hp = Math.min(hp, q.hp / CFG.maxHp);
    return hp < 0.75 || hp <= en ? 'heal' : 'mana';
  };
  const place = () => {                           // somewhere in the hall, not under him
    const [a, b] = BOSS.arena, bx = bossCx(e);
    for (let i = 0; i < 12; i++) { const x = rand(a + 60, b - 60); if (Math.abs(x - bx) > 220) return x; }
    return bx < (a + b) / 2 ? b - 120 : a + 120;
  };
  if (B.every && e.potN < (B.max || 0) && e.potT >= B.every && potions.filter(p => p.src === 'boss').length < 2) {
    e.potT = 0; e.potN++;
    potSpawn(want(), place(), MAP.ground, 'boss');
  }
  if (B.marks && e.maxHp) {                       // when his health falls under a mark: a red one at once
    e.potMarks = e.potMarks || {};
    for (const m of B.marks) if (!e.potMarks[m] && e.hp <= e.maxHp * m) { e.potMarks[m] = 1; potSpawn('heal', place(), MAP.ground, 'boss'); }
  }
}

// ---- every step ----
function potionsUpdate(dt) {
  if (player.potGlow) player.potGlow = Math.max(0, player.potGlow - dt);
  if (!potions.length) return;
  const p = player, cx = p.x + p.w / 2, feet = p.y + p.h;
  for (let i = potions.length - 1; i >= 0; i--) {
    const o = potions[i];
    o.t += dt;
    if (o.t > 1 && Math.random() < dt * 0.45) vfx('potionGlint', o.x + rand(-6, 6), o.y - rand(16, 34), { scale: 1.2, life: 0.9, alpha: 0.85 });   // it glints now and then
    if (o.t < 0) continue;
    if (!o.shown) { o.shown = true; potAppearFx(o); }
    o.age += dt;
    if (o.air) {                                   // a dropped one jumps out and falls on the floor
      o.vy += 1500 * dt; o.x += o.vx * dt; o.y += o.vy * dt;
      if (o.y >= o.floor && o.vy > 0) {
        if (o.vy > 260) { o.vy *= -0.35; o.vx *= 0.6; o.y = o.floor; Sfx.potionBounce(panOf(o.x)); }
        else { o.air = false; o.y = o.floor; o.vx = o.vy = 0; }
      }
    }
    if (o.life && o.age >= o.life) { potVanish(o); potions.splice(i, 1); continue; }
    if (o.age < POTION.appear + 0.1 || o.air || o.req > 0) { o.req = Math.max(0, o.req - dt); continue; }
    if (Math.random() < dt * 6) addPart({ k: 'dot', x: o.x + rand(-12, 12), y: o.y - rand(10, 50), vx: rand(-10, 10), vy: -rand(20, 60), g: -10, life: rand(0.5, 1), max: 1, color: o.kind === 'heal' ? '#ff5a68' : '#6fd6ff', w: rand(1.5, 3) });
    // you drink it
    if (p.state === 'dead' || p.hidden || Math.abs(cx - o.x) > POTION.reach || feet < o.y - 70 || feet > o.y + 24) continue;
    if (o.kind === 'heal' ? p.hp >= CFG.maxHp : p.energy >= CFG.maxEnergy) continue;   // full: it waits for you
    if (potAuth()) { potTaken(o.id, NET.on ? NET.id : null); }
    else { o.req = 0.6; netSend({ k: 'potTake', id: o.id }); }   // ask the leader (only one player can have it)
  }
}
function potTaken(id, by, viaNet) {               // somebody drank it: gone for everybody; who drank it gets what is in it
  const i = potions.findIndex(o => o.id === id);
  const o = i >= 0 ? potions[i] : null;
  if (i >= 0) potions.splice(i, 1);
  if (id.startsWith('p:')) { G.potTaken = G.potTaken || {}; G.potTaken[id] = 1; }
  if (NET.on && NET.host && !viaNet) netSend({ k: 'potGone', id, by });
  const mine = !NET.on || by === NET.id;
  if (mine && o) potDrink(o.kind);
  if (o) potTakeFx(o, mine);
}
function potDrink(kind) {                         // what is in it
  const p = player;
  if (kind === 'heal') {
    const add = Math.min(POTION.heal, CFG.maxHp - p.hp); p.hp = Math.min(CFG.maxHp, p.hp + POTION.heal);
    floatText(p.x + p.w / 2, p.y - 24, '+' + Math.round(add), POTION.text.heal, 20);
  } else {
    gainEnergy(POTION.mana);
    floatText(p.x + p.w / 2, p.y - 24, '+' + POTION.mana, POTION.text.mana, 20);
  }
  p.potGlow = 1; p.potKind = kind;
}

// ---- the looks ----
function potAppearFx(o) {                         // a pillar of light in its colour, then the bottle
  if (o.air) { addWave(o.x, o.y, 4, 30, 0.3, o.kind === 'heal' ? ['#5e0612', '#ff3248', '#ffd0d6'] : ['#0b2e4a', '#3fb6ff', '#d8f4ff'], { thick: 2 }); return; }
  vfx(o.kind === 'heal' ? 'potionHealRise' : 'potionManaRise', o.x, o.y + 2, { scale: 0.75, alpha: 0.95 });
  addWave(o.x, o.y - 2, 6, 54, 0.5, o.kind === 'heal' ? ['#5e0612', '#ff3248', '#ffd0d6'] : ['#0b2e4a', '#3fb6ff', '#d8f4ff'], { thick: 2, squash: 0.25 });
  for (let i = 0; i < 14; i++) addPart({ k: 'dot', x: o.x + rand(-16, 16), y: o.y - rand(0, 20), vx: rand(-30, 30), vy: -rand(80, 220), g: 60, life: rand(0.5, 1), max: 1, color: o.kind === 'heal' ? '#ff7a86' : '#8fe2ff', w: rand(1.5, 3.5) });
  if (o.x > cam.x - 50 && o.x < cam.x + VIEW_W + 50) Sfx.potionAppear(panOf(o.x));
}
function potTakeFx(o, mine) {                     // drunk: a ring, a burst of light, the colour rises around the hero
  const col = o.kind === 'heal' ? ['#5e0612', '#ff3248', '#ffd0d6'] : ['#0b2e4a', '#3fb6ff', '#d8f4ff'];
  addWave(o.x, o.y - 20, 6, 70, 0.4, col, { thick: 3 });
  vfx(o.kind === 'heal' ? 'potionHealTake' : 'potionManaTake', o.x, o.y - 24, { scale: 1.1, alpha: 0.9 });
  vfx(o.kind === 'heal' ? 'healPlus' : 'manaPlus', o.x, o.y - (o.kind === 'heal' ? 10 : 30), { scale: 2, alpha: 0.95 });   // crosses rise / a blue burst
  for (let i = 0; i < 22; i++) { const a = rand(0, TAU), s = rand(60, 200); addPart({ k: 'dot', x: o.x, y: o.y - 24, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, g: 120, life: rand(0.35, 0.7), max: 0.7, color: i % 3 ? col[1] : col[2], w: rand(1.5, 3.5) }); }
  if (mine) Sfx[o.kind === 'heal' ? 'potionHeal' : 'potionMana'](panOf(o.x)); else Sfx.potionAppear(panOf(o.x));
}
function potVanish(o) {                           // a dropped one nobody took: it fades into sparks
  for (let i = 0; i < 10; i++) addPart({ k: 'dot', x: o.x + rand(-10, 10), y: o.y - rand(5, 45), vx: rand(-20, 20), vy: -rand(30, 90), g: -20, life: rand(0.4, 0.8), max: 0.8, color: o.kind === 'heal' ? '#ff5a68' : '#6fd6ff', w: rand(1.5, 3) });
}
function drawPotions() {                          // behind the characters (js/08-draw.js)
  if (!potions.length) return;
  const T = G.time;
  for (const o of potions) {
    if (o.t < 0) continue;
    const im = potImg[o.kind], col = POTION.color[o.kind];
    const grow = o.air ? 1 : smooth(clamp((o.age - POTION.appear * 0.6) / 0.35, 0, 1));
    if (grow <= 0) continue;
    let a = 1;
    if (o.life && o.life - o.age < POTION.blink) a = 0.35 + 0.65 * (Math.sin(o.age * (10 + 10 * (1 - (o.life - o.age) / POTION.blink))) * 0.5 + 0.5);
    const bob = o.air ? 0 : Math.sin(T * 2.4 + o.seed) * POTION.hover - POTION.hover;
    // the light on the floor and around it
    ctx.save(); ctx.globalAlpha = 0.5 * a * grow;
    ctx.fillStyle = `rgba(${col},0.35)`; ctx.beginPath(); ctx.ellipse(o.x, o.floor + 1, 20 * grow, 4.5 * grow, 0, 0, TAU); ctx.fill();
    ctx.restore();
    glow(o.x, o.y - 26 + bob, 46, col, (0.22 + 0.08 * Math.sin(T * 3 + o.seed)) * a * grow);
    if (!im || !im.ok) { ctx.fillStyle = `rgba(${col},${a})`; ctx.fillRect(o.x - 6, o.y - 30 + bob, 12, 20); continue; }
    const fw = im.width / POTION.frames, fh = im.height, f = Math.floor((T + o.seed) * POTION.fps) % POTION.frames;
    const s = POTION.size * grow, w = fw * s, h = fh * s;
    ctx.save(); ctx.globalAlpha = a;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(im, f * fw, 0, fw, fh, o.x - w / 2, o.y + bob - POTION.feet * s, w, h);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * (0.12 + 0.1 * Math.sin(T * 4 + o.seed));   // it shines
    ctx.drawImage(im, f * fw, 0, fw, fh, o.x - w / 2, o.y + bob - POTION.feet * s, w, h);
    ctx.restore();
  }
}
function drawPotionGlow() {                       // the hero glows a moment in the colour he drank
  const p = player;
  if (!p.potGlow) return;
  glow(p.x + p.w / 2, p.y + p.h * 0.5, 70, POTION.color[p.potKind || 'heal'], 0.35 * p.potGlow);
}
