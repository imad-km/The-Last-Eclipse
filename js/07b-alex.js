'use strict';
// ---------------------------------------------------------------------
// 7b. ALEX  (his moves; js/07-actors.js calls these when HERO.id is 'alex')
//    L  Shadow Step    a long dash that cuts every enemy it passes through
//    J  three quick cuts (in the air: a spinning cut)
//    K  Rift Cleave    the blade splits the ground and a rift runs ahead,
//                      throwing up every enemy it reaches (in the air: plunge, as Alexander)
//    U  Phantom Lance  a fast spear of shadow that pierces everybody and MARKS them.
//                      His next blade hit on a marked enemy bursts the mark (extra damage)
//    I  Mirror Guard   he raises both blades. A blow or an arrow that reaches him in time
//                      is caught: no damage, energy back, and he answers with a wide cut.
//                      Nothing came? a small burst of shadow around him
//    O  Night Reaper   he melts into the dark and appears behind every enemy near him,
//                      one cut each, then one last blow on all of them
//    The numbers are in HEROES.alex (js/05b-heroes.js): cfg and kit.
//    The pixel effects are the ALEX_VFX lines of VFX_USE (js/06b-vfx.js).
// ---------------------------------------------------------------------
const lances = [];             // U: spears in flight
const rifts = [];              // K: rifts running along the ground
const kit = () => HERO.kit || HEROES.alex.kit;

function alexClear() { lances.length = 0; rifts.length = 0; for (const e of enemies) { e.mark = 0; e.markFx = null; } }

// ---- L: Shadow Step ----
function alexStepStart() {
  const p = player, d = p.dashDir;
  p.stepHits = new Set();
  vfx('alexStepPuff', pcx(), pfeet() + 2, { fromHit: true, face: d });           // a puff of shadow where he was
  vfx('alexStep', pcx() + d * 30, pcy() - 4, { face: d });                         // the streak he leaves
}
function alexDashTick() {
  const p = player, k = kit();
  if (!p.stepHits) p.stepHits = new Set();
  for (const e of enemies) {
    if (e.dead || p.stepHits.has(e) || !overlap(p.x - 8, p.y, p.w + 16, p.h, e.x, e.y, e.w, e.h)) continue;
    p.stepHits.add(e);
    const ex = e.x + e.w / 2, ey = e.y + e.h * 0.45;
    hitEnemy(e, k.stepDmg, p.dashDir * 120, -60, 0.3, false, true);
    alexDetonate(e);
    vfx('alexStepCut', ex, ey, { face: p.dashDir, fromHit: true });
    Sfx.alexStepCut(panOf(ex)); addShake(3);
    gainEnergy(k.stepEnergy);
  }
}

// ---- J ----
function alexOnLight(i, air) {
  const p = player, a = LIGHT[i];
  if (air) { vfx('alexAirCut', 0, 0, { at: () => [pcx() + p.face * 18, pcy() - 6], face: p.face, scale: 2 }); return; }
  if (i < 2) vfx('alexCut', 0, 0, { at: () => [pcx() + p.face * 46, pcy() - 8], face: p.face, hitIn: a.a0 + 0.02, scale: 2 });
}

// ---- K: Rift Cleave ----
function alexRiftStart() {
  const p = player, f = p.face, x = pcx() + f * 46, y = pfeet();
  if (!p.onGround) return false;
  vfx('crack', x - f * 30, y + 2, { face: f, speed: 1.5 });
  vfx('slam', x, y, {});
  rifts.push({ x, y, dir: f, dist: 0, step: 0, hits: new Set() });
  Sfx.alexRift(); addShake(7);
  return true;
}
function updateRifts(dt) {
  const k = kit();
  for (let i = rifts.length - 1; i >= 0; i--) {
    const r = rifts[i], mv = k.riftSpeed * dt;
    r.x += r.dir * mv; r.dist += mv; r.step -= mv;
    const c = Math.floor(r.x / TILE), row = Math.floor((r.y + 2) / TILE);
    const noFloor = tileAt(c, row) === 0, wall = tileAt(c, Math.floor((r.y - 20) / TILE)) === 1;
    if (r.dist > k.riftReach || noFloor || wall) { rifts.splice(i, 1); continue; }
    if (r.step <= 0) {                                         // black spikes burst out along the way
      r.step = 58;
      vfx('spikes', r.x, r.y + 2, { face: r.dir, scale: 1.6 });
      pixelBurst(r.x, r.y - 4, 5, 220, [PAL.dark, PAL.mid, PAL.light], 900);
    }
    for (const e of enemies) {
      if (e.dead || r.hits.has(e) || Math.abs(e.x + e.w / 2 - r.x) > 34 || Math.abs(e.y + e.h - r.y) > 44) continue;
      r.hits.add(e);
      hitEnemy(e, k.riftDmg, r.dir * 180, -420, 0.55, true, true);
      vfx('alexRiftHit', e.x + e.w / 2, e.y + e.h + 2, { scale: 2 });
    }
  }
}

// ---- U: Phantom Lance ----
function alexStartCast1(move) {
  const p = player;
  if (p.cd1 > 0) return false;
  if (p.energy < CFG.cost1) { deny(); return false; }
  p.energy -= CFG.cost1; p.cd1 = CFG.cd1; if (move) p.face = move;
  setState('cast1'); endCombo(); p.jumping = false;
  fxCast1();
  return true;
}
function alexCast1(dt) {
  const p = player, k = kit();
  if (p.onGround) p.vx = approach(p.vx, 0, 2000 * dt);
  else { p.vx = approach(p.vx, 0, 600 * dt); if (p.vy > 60) p.vy = 60; }
  if (!p.fired && p.t >= 0.13) {
    p.fired = true;
    const y = p.y + p.h * 0.36;
    lances.push({ x: pcx() + p.face * 40, y, vx: p.face * k.lanceSpeed, face: p.face, life: k.lanceLife, t: 0, hits: new Set() });
    vfx('alexLanceFlash', pcx() + p.face * 36, y, { face: p.face, scale: 1 });
    p.vx -= p.face * 90;
    Sfx.alexLance();
  }
  if (p.t >= 0.32) setState('normal');
  return true;
}
function updateLances(dt) {
  const k = kit();
  for (let i = lances.length - 1; i >= 0; i--) {
    const s = lances[i]; s.t += dt; s.life -= dt; s.x += s.vx * dt;
    let gone = s.life <= 0 || tileAt(Math.floor(s.x / TILE), Math.floor(s.y / TILE)) === 1;
    for (const e of enemies) {
      if (gone || e.dead || s.hits.has(e) || !overlap(s.x - 30, s.y - 12, 40, 24, e.x, e.y, e.w, e.h)) continue;
      s.hits.add(e);
      hitEnemy(e, CFG.dmg1, s.face * 200, -80, 0.35, false, true);
      if (!e.dead) alexMark(e, k.markTime);
      fxOrbHit(s.x, s.y, s.face);
      Sfx.projHit(panOf(s.x)); addShake(3); G.hitstop = Math.max(G.hitstop, 0.035);
    }
    if (Math.random() < 0.7) addPart({ k: 'px', x: s.x - s.face * rand(20, 60), y: s.y + rand(-4, 4), vx: -s.face * rand(30, 120), vy: rand(-20, 20), g: 0, life: 0.25, max: 0.25, color: Math.random() < 0.5 ? PAL.light : PAL.mid, s: 1, seed: (Math.random() * 100) | 0 });
    if (gone) {
      fxOrbHit(s.x, s.y, s.face);
      pixelBurst(s.x, s.y, 10, 260, [PAL.white, PAL.pale, PAL.light, PAL.mid], 700);
      lances.splice(i, 1);
    }
  }
}
function drawLances() {                           // a spear of shadow made of pixels, with a pale edge
  for (const s of lances) {
    const f = s.face, x = snap(s.x), y = snap(s.y), dark = [], mid = [], light = [];
    glow(s.x - f * 20, s.y, 46, '150,90,255', 0.3);
    for (let i = 0; i < 30; i++) {                // the shaft, thinner at the back
      const cx = x - f * i * PX;
      mid.push(cx, y);
      if (i < 22) dark.push(cx, y + PX);
      if (i < 16) light.push(cx, y - PX);
    }
    for (let j = 0; j < 6; j++) {                 // the head: a pale arrow
      const cx = x + f * (j + 1) * PX, h = 5 - j;
      for (let k = -h; k <= h; k++) (Math.abs(k) === h ? mid : light).push(cx, y + k * PX);
    }
    for (const k of [-3, -2, 2, 3]) dark.push(x - f * 2 * PX, y + k * PX);   // the barbs
    fillCells(dark, PAL.dark, PX); fillCells(mid, PAL.mid, PX); fillCells(light, PAL.pale, PX);
  }
}

// ---- the mark of the lance ----
function alexMark(e, time) {
  e.mark = time;
  if (e.markFx && vfxList.indexOf(e.markFx) >= 0) { e.markFx.life = e.markFx.age + time; return; }
  e.markFx = vfx('alexMark', 0, 0, { at: () => [e.x + e.w / 2, e.y + e.h * 0.42], life: time, scale: 1, keep: () => e.mark > 0 && !e.dead });
}
function alexDetonate(e) {                        // a blade hit on a marked enemy bursts the mark
  if (!(e.mark > 0) || e.dead) return;
  e.mark = 0;
  const x = e.x + e.w / 2, y = e.y + e.h * 0.45;
  hitEnemy(e, kit().markDmg, 0, -140, 0.35, false, true);
  vfx('alexBurst', x, y, { scale: 2 });
  floatText(x, e.y - 24, 'BURST', '#d9c2ff', 14);
  Sfx.alexMark(panOf(x));
}

// ---- I: Mirror Guard ----
function alexStartCast2(move) {
  const p = player;
  if (p.cd2 > 0) return false;
  if (p.energy < CFG.cost2) { deny(); return false; }
  p.energy -= CFG.cost2; p.cd2 = CFG.cd2; if (move) p.face = move;
  setState('cast2'); endCombo(); p.jumping = false;
  vfx('alexGuard', 0, 0, { at: () => [pcx(), pfeet() + 4], life: kit().guardTime, alpha: 0.85, keep: () => p.state === 'cast2' && p.phase === 0 });
  Sfx.alexGuard();
  return true;
}
function alexParry(dir) {                         // from hurtPlayer: a blow reached him while he guards
  const p = player, k = kit();
  if (p.state !== 'cast2' || p.phase !== 0) return false;
  p.phase = 1; p.t = 0; p.fired = false; p.anim2 = 'parry';
  p.face = -(dir || p.face) || 1;                 // he turns to the one who struck
  p.invuln = Math.max(p.invuln, 0.7);
  vfx('alexParry', pcx() + p.face * 22, pcy() - 10, { face: p.face, scale: 2 });
  floatText(pcx(), p.y - 18, 'COUNTER', '#e9dcff', 17);
  gainEnergy(k.counterEnergy);
  Sfx.alexCounter(); addShake(7); G.slow = Math.max(G.slow, 0.25); G.hitstop = Math.max(G.hitstop, 0.07);
  return true;
}
function alexCast2(dt) {
  const p = player, k = kit();
  p.vx = approach(p.vx, 0, 2200 * dt);
  if (p.phase === 0) {                            // guarding
    if (p.t >= k.guardTime) {                     // nothing came: a small burst, then he lowers his blades
      p.phase = 2; p.t = 0;
      for (const e of enemies) {
        if (e.dead) continue;
        const dx = e.x + e.w / 2 - pcx(), dy = e.y + e.h / 2 - pcy();
        if (Math.hypot(dx, dy) < k.whiffRadius + e.w / 2) hitEnemy(e, k.whiffDmg, (sign(dx) || p.face) * 260, -160, 0.3, false, true);
      }
      vfx('burst', pcx(), pcy(), { scale: 2 });
      addWave(pcx(), pcy(), 10, k.whiffRadius, 0.3, [PAL.dark, PAL.light, PAL.pale], { thick: 2, spike: 6 });
      Sfx.alexMark(0);
    }
  } else if (p.phase === 1) {                     // he caught a blow: the answer
    if (p.t >= 0.16 && p.anim2 === 'parry') p.anim2 = 'counter';
    if (!p.fired && p.t >= 0.2) {
      p.fired = true;
      const x = pcx(), y = pcy();
      for (const e of enemies) {
        if (e.dead) continue;
        const dx = e.x + e.w / 2 - x, dy = e.y + e.h / 2 - y;
        if (Math.hypot(dx, dy) < CFG.radius2 + e.w / 2) { hitEnemy(e, CFG.dmg2, (sign(dx) || p.face) * 520, -360, 1.0, true, true); alexDetonate(e); }
      }
      vfx('alexCounter', x + p.face * 30, y - 4, { face: p.face, scale: 3 });
      vfx('alexSweep', x, y, { face: -p.face, scale: 2, delay: 0.05 });
      addWave(x, y, 14, CFG.radius2, 0.34, [PAL.dark, PAL.light, PAL.white], { thick: 3, spike: 10 });
      pixelBurst(x, y, 26, 480, [PAL.white, PAL.pale, PAL.light, PAL.mid], 900);
      addShake(12); G.flash = Math.max(G.flash, 0.08);
    }
    if (p.t >= 0.5) setState('normal');
  } else if (p.t >= 0.2) setState('normal');
  return true;
}

// ---- O: Night Reaper ----
function alexStartUlt() {
  const p = player, k = kit();
  if (p.energy < CFG.costUlt) { deny(); return false; }
  p.energy = 0; setState('ult'); endCombo(); p.jumping = false; p.ultHits = 0;
  p.invuln = Math.max(p.invuln, 4); p.vx = 0; p.vy = 0;
  const x = pcx();
  p.ultPlan = ultTargets().sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x)).slice(0, k.ultTargets);
  p.ultCuts = Math.max(3, p.ultPlan.length);
  p.cutT = 0;
  vfx('alexUltOpen', pcx(), pcy(), { life: 0.5, scale: 2 });
  vfx('circle', pcx(), pfeet() + 6, { scale: 3, back: true });
  Sfx.alexUltStart();
  return true;
}
function alexFreeAt(cx, feet) {                   // could he stand here? (no wall in his body, stone under his feet)
  const p = player, x0 = cx - p.w / 2;
  for (const xx of [x0 + 1, x0 + p.w / 2, x0 + p.w - 1]) {
    const c = Math.floor(xx / TILE);
    for (let y = feet - p.h + 2; y < feet - 2; y += TILE) if (tileAt(c, Math.floor(y / TILE)) === 1) return false;
  }
  return tileAt(Math.floor(cx / TILE), Math.floor((feet + 2) / TILE)) !== 0 && x0 > 0 && x0 + p.w < (MAP.w || WORLD_W);
}
function alexUltCut(i) {
  const p = player, e = p.ultPlan[i];
  if (e && !e.dead) {
    const ex = e.x + e.w / 2, feet = e.y + e.h;
    let side = pcx() < ex ? 1 : -1;               // he appears behind the enemy...
    if (!alexFreeAt(ex + side * (e.w / 2 + 30), feet)) side = -side;   // ...or in front if there is a wall
    const nx = ex + side * (e.w / 2 + 30);
    ghosts.push({ x: pcx(), y: pfeet(), face: p.face, life: 0.3, max: 0.3, t: 0, sprite: spriteReady('dash') });
    vfx('alexStepPuff', pcx(), pfeet() + 2, { fromHit: true });
    if (alexFreeAt(nx, feet)) { p.x = nx - p.w / 2; p.y = feet - p.h; }
    p.face = -side || 1; p.vx = 0; p.vy = 0;
    hitEnemy(e, CFG.ultSlashDmg, 0, 0, 0.6, false, true);
    alexDetonate(e);
    vfx('claw', ex + rand(-10, 10), e.y + e.h * 0.42, { face: p.face, scale: 3 });
    vfx('alexUltCut', ex, e.y + e.h * 0.45, { face: p.face, fromHit: true, scale: 3 });
    addPixelSlash(ex + rand(-8, 8), e.y + e.h * 0.45, (i % 2 ? 0 : Math.PI) + rand(-0.8, 0.8), rand(64, 86), [PAL.mid, PAL.pale, PAL.white]);
  } else {                                        // nobody (left) to visit: he cuts the air around him
    const a = rand(0, TAU);
    addPixelSlash(pcx() + Math.cos(a) * 60, pcy() + Math.sin(a) * 30, a, rand(64, 90), [PAL.dark, PAL.mid, PAL.light]);
    vfx('alexUltCut', pcx() + p.face * 50, pcy(), { face: i % 2 ? -1 : 1, fromHit: true, scale: 2 });
  }
  p.cutT = 0.12;
  Sfx.alexUltCut(i); addShake(5);
}
function alexUltFinale() {
  const p = player, x = pcx(), y = pcy();
  const struck = ultTargets();
  for (const e of struck) {
    const ex = e.x + e.w / 2;
    alexDetonate(e);
    hitEnemy(e, CFG.ultFinalDmg, (sign(ex - x) || p.face) * 560, -420, 1.0, true, true);
    vfx('boom', ex, e.y + e.h * 0.45, { scale: 3 });
    vfx('alexBurst', ex, e.y + e.h * 0.45, { scale: 2, delay: 0.06 });
  }
  vfx('alexSweep', x, y, { face: p.face, scale: 3 });
  vfx('alexSweep', x, y, { face: -p.face, scale: 3, delay: 0.06 });
  addWave(x, y, 24, 560, 0.55, [PAL.dark, PAL.light, PAL.white], { thick: 4, spike: 16 });
  addWave(x, pfeet() - 2, 24, 620, 0.5, [PAL.black, PAL.dark, PAL.mid], { thick: 3, spike: 6, squash: 0.16 });
  pixelBurst(x, y, 40, 640, [PAL.white, PAL.pale, PAL.light, PAL.mid], 700);
  G.flash = G.reduced ? 0.15 : 0.4; addShake(20); G.hitstop = Math.max(G.hitstop, 0.1);
  Sfx.alexUltEnd();
}
function alexUlt(dt) {
  const p = player, t = p.t, n = p.ultCuts || 3, tEnd = 0.35 + n * 0.16 + 0.18;
  p.vx = approach(p.vx, 0, 2400 * dt); p.vy = 0;
  p.cutT = Math.max(0, (p.cutT || 0) - dt);
  if (t < 0.35) {                                 // he gathers the dark and fades
    p.alpha = 1 - 0.7 * clamp(t / 0.3, 0, 1);
    if (Math.random() < 0.7) { const a = rand(0, TAU), r = rand(80, 160); addPart({ k: 'px', x: pcx() + Math.cos(a) * r, y: pcy() + Math.sin(a) * r, vx: -Math.cos(a) * r * 2.6, vy: -Math.sin(a) * r * 2.6, g: 0, life: 0.36, max: 0.36, color: Math.random() < 0.5 ? PAL.mid : PAL.dark, s: 2, seed: (Math.random() * 100) | 0 }); }
  } else if (!p.fired) {
    p.alpha = p.cutT > 0 ? 1 : 0.35;
    while (p.ultHits < n && t >= 0.35 + p.ultHits * 0.16) alexUltCut(p.ultHits++);
    if (t >= tEnd) { p.fired = true; p.alpha = 1; alexUltFinale(); }
  }
  p.anim2 = p.fired ? 'counter' : p.cutT > 0 ? 'ultStrike' : null;
  if (p.fired && t >= tEnd + 0.5) setState('normal');
  return false;                                    // no gravity while he walks through the dark
}

// ---- every step of the game ----
function alexUpdate(dt) {
  updateLances(dt); updateRifts(dt);
  for (const e of enemies) if (e.mark > 0) { e.mark = e.dead ? 0 : Math.max(0, e.mark - dt); }
}
function drawAlexFx() { drawLances(); }
