'use strict';
// ---------------------------------------------------------------------
// 7e. THE REAPER FIGHTS  (his moves and his presence are in js/07c-boss.js)
//    Five attacks, each with a warning you can read and a way out:
//      melee   the sword comes down in front of him            (red glint)  -> step back or dash through
//      heavy   a big swing of blood, far in front of him        (red glint)  -> jump or dash through
//      slash   Dark Slash: a crescent of blood flies at you     (he winds up) -> jump over it or dash through
//      spikes  fist in the ground: spikes of blood run at you   (red cracks first) -> jump or move away
//      ult     Blood Harvest: spikes of blood all around him    (a red circle on the floor, then it erupts) -> get out, or be in the air
//    His blows hurt whoever they touch (in multiplayer the leader decides, every player takes his own blow).
//    Dashing through a blow counts as a perfect dodge, Alex's Mirror Guard catches it.
//    He can die now (BOSS.canDie): then his blood returns to the earth.
// ---------------------------------------------------------------------
const REAPER = {
  dmg:    { melee: 16, heavy: 26, slash: 18, spikes: 20, ult: 34 },      // health a blow takes (times the difficulty)
  melee:  { reach: 200, back: 20, h: 210, a0: 5, a1: 7, lunge: 220 },     // a0..a1 = the frames where the blade cuts
  heavy:  { reach: 300, back: 70, h: 250, a0: 6, a1: 8, lunge: 320 },
  slash:  { at: 5, speed: 640, life: 1.4, w: 100, h: 100, y: 55, y2: 150, gap: 0.24 },   // the frame it leaves, its speed (px/s); y: its height above the floor (jump over it); Hard: a second one, higher (y2), gap s later
  spikes: { at: 4, from: 70, step: 76, n: 8, every: 0.07, w: 56, h: 136, warn: 0.32 },   // spike i rises at from + i*step in front of him
  ult:    { at: 10, r: 360, h: 170 },                                       // the frame it erupts, its radius
  cool:   { melee: 1.1, heavy: 2.8, slash: 3.2, spikes: 4.5 },          // seconds before he uses the same attack again (times the difficulty)
  walk: 120,                       // how fast he walks at you between two moves (times the difficulty)
  // how often he attacks, chains attacks, uses his Blood Harvest, which attacks he knows...: DIFFICULTY[...].boss in js/01-settings.js
};
function RB() { return diff().boss || DIFFICULTY.medium.boss; }          // THE REAPER at this difficulty
const REAPER_MOVES = { melee: 1, heavy: 1, slash: 1, spikes: 1, ult: 1 };
const reaperHaz = [];              // things that hurt: crescents, spikes, the circle of his ult

function reaperAuth() { return !NET.on || NET.host; }                   // who decides the blows (alone: you; multiplayer: the leader)
function reaperDmg(k) { return Math.max(1, Math.round(REAPER.dmg[k] * RB().dmg)); }
function reaperReset() { reaperHaz.length = 0; }

// ---- choosing an attack (from bossThink) ----
function reaperChoose(e, dist) {
  const B = RB(), combo = e.combo; e.combo = false;
  if (!combo && Math.random() > B.attack) return false;
  const cd = e.cd || (e.cd = {}), ft = e.fightT || 0, low = e.hp < e.maxHp * 0.85, knows = k => B.moves.includes(k);
  const opt = [];
  if (knows('ult') && ft > B.firstUlt && !(cd.ult > 0) && !combo) opt.push(['ult', low ? 4 : 1.5]);
  if (knows('melee') && dist < 210 && !(cd.melee > 0)) opt.push(['melee', 4]);
  if (knows('heavy') && dist < 320 && !(cd.heavy > 0)) opt.push(['heavy', 3]);
  if (knows('slash') && dist > 170 && !(cd.slash > 0)) opt.push(['slash', 2.6]);
  if (knows('spikes') && dist > 140 && dist < 700 && !(cd.spikes > 0)) opt.push(['spikes', 2.2]);
  if (!opt.length) return false;
  let r = Math.random() * opt.reduce((a, o) => a + o[1], 0), pick = opt[0][0];
  for (const [k, w] of opt) { if ((r -= w) <= 0) { pick = k; break; } }
  bossFacePlayer(e);
  cd[pick] = pick === 'ult' ? B.ultCool : REAPER.cool[pick] * B.cool;
  bossStart(e, pick);
  return true;
}
function reaperClock(e, dt) {                    // cooldowns and how long the fight lasts (the leader)
  if (bossDir.phase !== 'fight') return;
  e.fightT = (e.fightT || 0) + dt;
  if (e.cd) for (const k in e.cd) e.cd[k] -= dt;
  potionBossTick(e, dt);                          // potions come out of the floor of his hall (js/07f-potions.js)
}

// ---- an attack, frame by frame (the leader: effects + blows; the others: effects only) ----
function bossAttackTick(e, dt) {
  const s = BOSS_SPRITES[e.state];
  if (!s) { bossStart(e, 'idle'); return; }
  const f = Math.floor(e.animT * s.fps), len = s.frames / s.fps, auth = reaperAuth();
  const cx = bossCx(e), g = MAP.ground, F = e.face;
  e.vx = approach(e.vx, 0, 1500 * dt);
  e.hitSet = e.hitSet || new Set();
  switch (e.state) {
    case 'melee': case 'heavy': {
      const A = REAPER[e.state], heavy = e.state === 'heavy';
      if (!e.fx1 && f >= A.a0 - 3) { e.fx1 = 1; Sfx.reaperWarn(panOf(cx)); vfx('bossGlint', cx + F * 40, e.y + 20, { scale: 2 }); }   // the warning
      if (!e.fx2 && f >= A.a0) {
        e.fx2 = 1; e.vx = F * A.lunge;
        if (heavy) { Sfx.reaperHeavy(panOf(cx)); addShake(12); vfx('bossBloodSlash', cx + F * 120, g - 120, { face: F, scale: 3.2 }); addWave(cx + F * 90, g - 2, 16, 320, 0.4, [PAL.black, '#5e0612', '#ff3248'], { thick: 3, spike: 6, squash: 0.2 }); BLOOD.red = Math.max(BLOOD.red, 0.3); }
        else { Sfx.reaperSwing(panOf(cx)); addShake(6); vfx('bossBloodSlash', cx + F * 90, g - 110, { face: F, scale: 2.4 }); }
        bloodBurst(cx + F * (heavy ? 160 : 110), g - 80, heavy ? 30 : 16, heavy ? 560 : 380, 200, F);
      }
      if (auth && f >= A.a0 && f <= A.a1) {
        const x0 = F > 0 ? cx - A.back : cx - A.reach;
        reaperHit({ x: x0, y: g - A.h, w: A.reach + A.back, h: A.h }, reaperDmg(e.state), F, e.hitSet);
      }
      break;
    }
    case 'slash': {                                // Dark Slash: the crescent of blood leaves his blade
      if (!e.fx1) { e.fx1 = 1; Sfx.reaperWarn(panOf(cx)); }
      if (!e.fx2 && f >= REAPER.slash.at) {
        e.fx2 = 1; Sfx.reaperSlash(panOf(cx)); addShake(5);
        const C = REAPER.slash;
        reaperHaz.push({ k: 'cres', x: cx + F * 70, y: g - C.y, vx: F * C.speed, face: F, t: 0, life: C.life, hits: new Set() });
        if (RB().slashes > 1) reaperHaz.push({ k: 'cres', x: cx + F * 70, y: g - C.y2, vx: F * C.speed, face: F, t: 0, wait: C.gap, life: C.life, hits: new Set() });   // Hard: a second one, high (do not jump into it)
      }
      break;
    }
    case 'spikes': {                               // red cracks run along the floor, then the spikes come up one after the other
      const S = REAPER.spikes;
      if (!e.fx1) {
        e.fx1 = 1; Sfx.reaperWarn(panOf(cx));
        const hit = new Set(), B = RB(), late = Math.max(0, (B.warn - 1) * 0.4);   // Easy: the spikes come a little later
        for (const side of B.spikeSides > 1 ? [F, -F] : [F]) {                       // Hard: they run both ways
          for (let i = 0; i < S.n; i++) {
            const x = cx + side * (S.from + i * S.step);
            if (x < 20 || x > (MAP.w || VIEW_W) - 20) break;
            const at = S.at / s.fps + late + i * S.every;
            reaperHaz.push({ k: 'spike', x, delay: at, warn: S.warn + at, t: 0, life: 0.6, h: S.h * rand(0.85, 1.15), w: S.w, hits: hit, dmg: reaperDmg('spikes'), dir: side, seed: Math.random() * 100 });
          }
        }
      }
      if (!e.fx2 && f >= S.at) { e.fx2 = 1; Sfx.reaperSpikes(panOf(cx)); addShake(10); bloodBurst(cx + F * 40, g - 6, 20, 360, 320); }
      break;
    }
    case 'ult': {                                  // Blood Harvest: the blood gathers, a red circle warns, then everything erupts
      const U = REAPER.ult, at = U.at / s.fps, R = U.r * RB().ultR;
      if (!e.fx1) {
        e.fx1 = 1; Sfx.reaperCharge(); BLOOD.red = Math.max(BLOOD.red, 0.4);
        reaperHaz.push({ k: 'ring', x: cx, r: R, t: 0, life: at, hits: new Set() });
        addShake(4);
      }
      if (e.animT < at) {                          // the blood flows into him
        if (Math.random() < dt * 60) { const a = rand(0, TAU), r = rand(160, 380); bloodDrop(cx + Math.cos(a) * r, g - 60 + Math.sin(a) * 90, -Math.cos(a) * r * 2.2, -Math.sin(a) * 200 - 200, 2); }
        BLOOD.red = Math.max(BLOOD.red, 0.25 + 0.25 * e.animT / at);
        addShake(2 + 4 * e.animT / at);
      }
      if (!e.fx2 && e.animT >= at) {
        e.fx2 = 1; Sfx.reaperUlt(); Sfx.bloodSplash(0);
        addShake(30); G.flash = Math.max(G.flash, 0.35); BLOOD.red = 1; BLOOD.rain = 2.4;
        vfx('bossBloodNova', cx, g - 90, { scale: 2.2 }); vfx('bossLandRing', cx, g - 4, { scale: 3 });
        addWave(cx, g - 2, 30, R * 1.3, 0.7, [PAL.black, '#5e0612', '#ff3248'], { thick: 5, spike: 10, squash: 0.18 });
        bloodBurst(cx, g - 60, 90, 900, 500);
        for (let i = 0; i < 22; i++) {             // spikes all around him (the blow itself is one, below)
          const x = cx + (i % 2 ? 1 : -1) * rand(30, R);
          reaperHaz.push({ k: 'spike', x, delay: Math.abs(x - cx) / R * 0.18, warn: 0, t: 0, life: 0.75, h: U.h * rand(0.6, 1.2), w: rand(40, 70), hits: null, dmg: 0, dir: 1, seed: Math.random() * 100 });
        }
        for (let i = 0; i < 6; i++) bloodPool(cx + rand(-R, R), rand(16, 34));
        if (auth) reaperHit({ x: cx - R, y: g - U.h, w: R * 2, h: U.h }, reaperDmg('ult'), 0, e.hitSet, true);
      }
      break;
    }
  }
  if (auth && e.animT >= len) {                  // the others wait for the leader to say it is over
    bossStart(e, 'idle');
    const B = RB();
    if (e.state !== 'idle') return;
    if (e.lastWasCombo) { e.lastWasCombo = false; e.next = rand(0.5, 1.0) * B.think; }
    else if (Math.random() < B.combo) { e.combo = e.lastWasCombo = true; e.next = 0.05; }   // he chains a second attack at once
    else e.next = rand(0.5, 1.0) * B.think;
  }
}

// ---- his servants (Hard): enemies that come out of the blood with him ----
const REAPER_ADDS_X = [200, 1080, 320, 960];     // where they rise in his hall (the same for every player)
function reaperSpawnAdds() {
  const D = diff(), types = (D.adds || []).concat(NET.on ? D.addsMp || [] : []);
  if (!types.length || enemies.some(a => a.add)) return;
  types.forEach((type, i) => {
    const d = ENEMY[type]; if (!d) return;
    const x = REAPER_ADDS_X[i % REAPER_ADDS_X.length];
    const e = { type, d, w: d.w, h: d.h, spawnX: x, spawnY: MAP.ground, roam: 300, idx: 100 + i, add: true };
    resetEnemy(e); e.y = MAP.ground - e.h; e.face = x < VIEW_W / 2 ? 1 : -1; e.born = 0.9; e.atkCd = 1.2 + i * 0.4;
    enemies.push(e);
    vfx('bossRift', x, MAP.ground - 30, { scale: 1.6, delay: i * 0.15 });
    bloodBurst(x, MAP.ground - 6, 24, 360, 520); bloodPool(x, 40);
    if (!fxRise(e)) for (let k = 0; k < 14; k++) addPart({ k: 'dust', x: x + rand(-16, 16), y: MAP.ground - rand(0, e.h), vx: rand(-40, 40), vy: -rand(10, 60), g: -20, life: rand(0.4, 0.8), max: 0.8, r: rand(6, 12), color: '90,20,30' });
  });
  Sfx.bossRise(); addShake(10);
}

// ---- a blow: who does it touch? (only the one who decides calls this) ----
function reaperHit(box, dmg, dir, hitSet, groundOnly) {
  const p = player;
  const tries = [];
  if (p.state !== 'dead' && !p.hidden) tries.push({ id: 'me', x: p.x, y: p.y, w: p.w, h: p.h, ground: p.onGround });
  if (NET.on) for (const q of NET.peers.values()) {
    if (q.m !== MAP.name || q.hid || q.st === 'dead' || !q.seen) continue;
    tries.push({ id: q.id, x: q.x, y: q.y, w: q.w, h: q.h, ground: q.y + q.h >= MAP.ground - 8, q });
  }
  for (const t of tries) {
    if (hitSet && hitSet.has(t.id)) continue;
    if (!overlap(box.x, box.y, box.w, box.h, t.x, t.y, t.w, t.h)) continue;
    if (groundOnly && !t.ground) continue;         // in the air: his Blood Harvest misses you
    const d = dir || (t.x + t.w / 2 > box.x + box.w / 2 ? 1 : -1);
    if (hitSet) hitSet.add(t.id);
    if (t.id === 'me') { if (!hurtPlayer(dmg, d) && p.state === 'dash') perfectDodge(); }
    else netHurtPeer(t.q, dmg, d);
  }
}

// ---- crescents, spikes, the circle: they move, warn, rise and hurt ----
function reaperHazUpdate(dt) {
  const auth = reaperAuth(), g = MAP.ground;
  for (let i = reaperHaz.length - 1; i >= 0; i--) {
    const h = reaperHaz[i];
    h.t += dt;
    if (h.k === 'cres') {
      if (h.wait > 0) { h.wait -= dt; h.t -= dt; continue; }
      h.x += h.vx * dt;
      if (Math.random() < dt * 50) bloodDrop(h.x - h.face * rand(10, 40), h.y + rand(-50, 50), -h.face * rand(20, 120), rand(-60, 40), 2);
      if (auth) reaperHit({ x: h.x - REAPER.slash.w / 2, y: h.y - REAPER.slash.h / 2, w: REAPER.slash.w, h: REAPER.slash.h }, reaperDmg('slash'), h.face, h.hits);
      if (h.t >= h.life || h.x < -100 || h.x > (MAP.w || VIEW_W) + 100) { bloodBurst(h.x, h.y, 16, 300, 120); reaperHaz.splice(i, 1); }
      continue;
    }
    if (h.k === 'spike') {
      const u = h.t - h.delay;
      if (u >= 0 && !h.up) {                     // it comes out of the floor
        h.up = 1;
        bloodBurst(h.x, g - 4, 6, 260, 380);
        if (h.dmg) Sfx.reaperStab(panOf(h.x));
      }
      if (auth && h.dmg && u >= 0 && u < 0.3) reaperHit({ x: h.x - h.w / 2, y: g - h.h, w: h.w, h: h.h }, h.dmg, h.dir, h.hits);
      if (u >= h.life) reaperHaz.splice(i, 1);
      continue;
    }
    if (h.k === 'ring' && h.t >= h.life) reaperHaz.splice(i, 1);
  }
}
function drawReaperHaz() {                       // over the characters (js/07c-boss.js drawBloodFront)
  if (!reaperHaz.length) return;
  const g = MAP.ground, T = G.time;
  for (const h of reaperHaz) {
    if (h.k === 'ring') {                        // the danger circle of Blood Harvest: it fills up, then it erupts
      const k = clamp(h.t / h.life, 0, 1), pulse = 0.5 + 0.5 * Math.sin(T * (8 + k * 20));
      ctx.save();
      ctx.globalAlpha = 0.25 + 0.35 * k;
      ctx.fillStyle = '#3e0409'; ctx.beginPath(); ctx.ellipse(h.x, g + 2, h.r, h.r * 0.12, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.5 + 0.4 * pulse;
      ctx.strokeStyle = '#ff3248'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(h.x, g + 2, h.r, h.r * 0.12, 0, 0, TAU); ctx.stroke();
      ctx.globalAlpha = 0.45; ctx.fillStyle = '#d0122c'; ctx.beginPath(); ctx.ellipse(h.x, g + 2, h.r * k, h.r * 0.12 * k, 0, 0, TAU); ctx.fill();
      ctx.restore();
      continue;
    }
    if (h.k === 'cres') {                        // a crescent of blood, turning a little as it flies
      if (h.wait > 0) continue;
      ctx.save(); ctx.translate(h.x, h.y); ctx.scale(h.face, 1); ctx.rotate(Math.sin(h.t * 14) * 0.08);
      const a = clamp((h.life - h.t) / 0.25, 0, 1); ctx.globalAlpha = a;
      for (const [r, w, col] of [[66, 22, 'rgba(120,6,20,0.55)'], [60, 14, '#9a0a1e'], [58, 7, '#ff3248'], [56, 2, '#ffd0d6']]) {
        ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(-30, 0, r, -1.15, 1.15); ctx.stroke();
      }
      ctx.restore();
      glow(h.x, h.y, 90, '255,30,50', 0.22 * clamp((h.life - h.t) / 0.25, 0, 1));
      continue;
    }
    if (h.k === 'spike') {
      const u = h.t - h.delay;
      if (u < 0) {                                 // the warning: a red crack where it will come out
        const k = clamp(1 - (-u) / Math.max(0.05, h.warn), 0, 1);
        if (h.dmg && k > 0) {
          ctx.globalAlpha = 0.4 + 0.5 * k;
          ctx.fillStyle = '#ff3248'; ctx.fillRect(Math.round(h.x - h.w / 2 * k), g - 1, Math.round(h.w * k), 3);
          ctx.fillStyle = '#5e0612'; ctx.fillRect(Math.round(h.x - 2), g - 4, 4, 6);
          ctx.globalAlpha = 1;
        }
        continue;
      }
      const up = clamp(u / 0.07, 0, 1), down = clamp((h.life - u) / 0.2, 0, 1), k = Math.min(up, down);
      const R = mulberry32(h.seed | 0);
      for (let j = 0; j < 3; j++) {                // three shards of blood, the middle one tallest
        const off = (j - 1) * h.w * 0.28, hh = h.h * (j === 1 ? 1 : 0.55 + R() * 0.25) * k, ww = h.w * (j === 1 ? 0.5 : 0.32), lean = (R() - 0.5) * 14;
        const x = h.x + off;
        ctx.fillStyle = '#3e0409'; ctx.beginPath(); ctx.moveTo(x - ww / 2 - 1, g + 2); ctx.lineTo(x + lean, g - hh - 2); ctx.lineTo(x + ww / 2 + 1, g + 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#9a0a1e'; ctx.beginPath(); ctx.moveTo(x - ww / 2, g + 2); ctx.lineTo(x + lean, g - hh); ctx.lineTo(x + ww / 2, g + 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ff3248'; ctx.beginPath(); ctx.moveTo(x - ww * 0.1, g); ctx.lineTo(x + lean, g - hh); ctx.lineTo(x + ww * 0.12, g); ctx.closePath(); ctx.fill();
      }
      if (k > 0.5) glow(h.x, g - h.h * 0.4, 50, '255,30,50', 0.12 * k);
    }
  }
}

// ---- his death: he falls, his blood takes him, the earth shakes; then white, then THE END ----
const ENDING = {
  quake: 3.0,          // seconds the earth shakes after his death
  white: 2.6,          // when the screen starts to go white (seconds after his death)
  whiteIn: 0.9,        // how long it takes to be all white
  endAt: 4.3,          // when the white starts to give way to the last screen
  endIn: 1.3,          // how long that takes
  keyAt: 6.6,          // when "press Enter" shows (and works)
  title: 'THE END !',
  sub: 'THE REAPER HAS FALLEN',
};
function bossDie(e) {
  if (e.dead) return;
  e.dead = true; e.deadT = 0; e.vx = e.vy = 0; G.kills++;
  e.state = 'death'; e.t = 0; e.anim = 'death'; e.animT = 0; e.blend = 0; e.rise = 0; e.alpha = 1; e.trail.length = 0;
  bossDir.won = true; bossDir.phase = 'won';
  reaperHaz.length = 0;
  for (const a of enemies) if (a.add && !a.dead) { a.dead = true; a.deadT = 0; fxKill(a, a.x + a.w / 2, a.y + a.h * 0.4, a.face || 1); }   // his servants fall with him
  const cx = bossCx(e), g = MAP.ground;
  Sfx.bossScream(); Sfx.bloodSplash(0); Sfx.bossQuake();
  addShake(26); G.flash = Math.max(G.flash, 0.35); BLOOD.red = 1; BLOOD.rain = 2.5;
  bloodBurst(cx, g - 140, 60, 700, 400);
  Sfx.bossMusic(false);
  G.cutscene = true; G.letterbox = 0; G.zoomAt = null; G.banner = null; clearInput();
  G.ending = { t: 0, done: false };
  finaleLoad();                                   // the last cinematic (js/08h-finale.js)
}
function bossDeadTick(e, dt) {                    // the death animation plays once; the last pictures are only blood going away
  e.deadT += dt;                                  // (his animation time runs in updateBoss / netBossTick)
  e.flash = Math.max(0, e.flash - dt);
  const len = BOSS_SPRITES.death.frames / BOSS_SPRITES.death.fps;
  e.alpha = 1 - clamp((e.deadT - len) / 0.3, 0, 1);
  const cx = bossCx(e), k = clamp(e.animT * BOSS_SPRITES.death.fps / 10, 0, 1);   // from the 11th picture on, his blood rises
  if (e.alpha > 0 && Math.random() < dt * (10 + 40 * k)) bloodDrop(cx + rand(-130, 130), MAP.ground - rand(0, 30), rand(-90, 90), -rand(100, 380 * (0.4 + k)), 2);
  if (!e.thud && e.animT >= 9 / BOSS_SPRITES.death.fps) { e.thud = 1; Sfx.bossLand(0); addShake(18); bloodBurst(cx, MAP.ground - 10, 30, 420, 260); }   // he hits the ground
  if (e.deadT < 2.2 && Math.random() < dt * 3) bloodPool(cx + rand(-120, 120), rand(18, 40));
}
function endingUpdate(dt) {                       // every step (js/07c-boss.js bossUpdateDirector)
  const E = G.ending;
  if (!E) return;
  E.t += dt;
  if (finaleEndingTick(E, dt)) return;            // THE REAPER'S CURSE plays instead (js/08h-finale.js; FINALE.on = false: the old ending)
  if (E.t < ENDING.quake) {                       // the earth shakes, the hall bleeds
    const k = 1 - E.t / ENDING.quake;
    addShake(5 + 9 * k);
    bossDebris(dt, 0.6 * k);
    if (Math.random() < dt * 4) BLOOD.red = Math.max(BLOOD.red, 0.35 * k);
  }
  if (!E.rumble && E.t > 1.2) { E.rumble = 1; Sfx.bossQuake(); }
  if (!E.bright && E.t > ENDING.white) { E.bright = 1; Sfx.respawn(); }
  if (!E.toll && E.t > ENDING.endAt) { E.toll = 1; Sfx.rise(); }
}
function endingOn() { return !!(G.ending && G.ending.t >= 0); }
function endingCanLeave() { return !!(G.ending && (finaleUsed(G.ending) ? finaleCanLeave() : G.ending.t >= ENDING.keyAt)); }
function endingLeave() {                          // Enter, Space or a click on THE END: back to the main menu (in multiplayer: you leave the room)
  if (!endingCanLeave()) return false;
  G.ending = null; G.cutscene = false; FN = null;
  Sfx.music(false); showMenu();
  return true;
}
function drawEnding() {                           // over everything (js/08-draw.js render)
  const E = G.ending;
  if (!E) return;
  if (finaleBlack(E)) return;                     // before THE REAPER'S CURSE: the fight goes black
  const t = E.t;
  const white = smooth(clamp((t - ENDING.white) / ENDING.whiteIn, 0, 1)), dark = smooth(clamp((t - ENDING.endAt) / ENDING.endIn, 0, 1));
  if (white <= 0) return;
  ctx.save();
  ctx.globalAlpha = white; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (dark > 0) {                                 // the white gives way to the last screen
    ctx.globalAlpha = dark;
    const gr = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 60, VIEW_W / 2, VIEW_H / 2, 760);
    gr.addColorStop(0, '#1a0308'); gr.addColorStop(1, '#030104');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const ta = smooth(clamp((t - ENDING.endAt - 0.6) / 1.2, 0, 1));
    ctx.globalAlpha = ta;
    glow(VIEW_W / 2, VIEW_H / 2 - 20, 360, '200,12,36', 0.22 + 0.05 * Math.sin(t * 2));
    if ('letterSpacing' in ctx) ctx.letterSpacing = '10px';
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.font = `700 92px ${F_DISPLAY}`;
    ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(0,0,0,0.9)'; ctx.strokeText(ENDING.title, VIEW_W / 2 + 5, VIEW_H / 2 + 10);
    const g2 = ctx.createLinearGradient(0, VIEW_H / 2 - 70, 0, VIEW_H / 2 + 14);
    g2.addColorStop(0, '#ff4058'); g2.addColorStop(0.55, '#c0102a'); g2.addColorStop(1, '#5e0612');
    ctx.fillStyle = g2; ctx.fillText(ENDING.title, VIEW_W / 2 + 5, VIEW_H / 2 + 10);
    for (let i = 0; i < 9; i++) {                 // the letters bleed
      const x = VIEW_W / 2 - 250 + i * 62 + (i * 37 % 23), y0 = VIEW_H / 2 + 6, len = (8 + (i * 53 % 30)) * clamp((t - ENDING.endAt - 1) / 2.5, 0, 1);
      ctx.fillStyle = '#9a0a1e'; ctx.fillRect(Math.round(x), y0, 3, Math.round(len)); ctx.fillRect(Math.round(x) - 1, Math.round(y0 + len), 5, 4);
    }
    if ('letterSpacing' in ctx) ctx.letterSpacing = '6px';
    ctx.font = `600 18px ${F_DISPLAY}`; ctx.fillStyle = '#e8dcd0'; ctx.globalAlpha = ta * 0.85;
    ctx.fillText(ENDING.sub, VIEW_W / 2, VIEW_H / 2 + 72);
    if (t >= ENDING.keyAt) {
      ctx.globalAlpha = clamp((t - ENDING.keyAt) / 0.5, 0, 1) * (0.55 + 0.35 * Math.sin(t * 3));
      if ('letterSpacing' in ctx) ctx.letterSpacing = '3px';
      ctx.font = `600 13px ${F_DISPLAY}`; ctx.fillStyle = '#b9a9a0';
      ctx.fillText('PRESS ENTER OR CLICK: MAIN MENU', VIEW_W / 2, VIEW_H - 70);
    }
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  }
  ctx.restore();
}
