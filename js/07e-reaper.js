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
  slash:  { at: 5, speed: 640, life: 1.4, w: 100, h: 100, y: 55 },     // y: how high above the floor it flies (jump over it)               // the frame the crescent leaves, its speed (px/s)
  spikes: { at: 4, from: 70, step: 76, n: 8, every: 0.07, w: 56, h: 136, warn: 0.32 },   // spike i rises at from + i*step in front of him
  ult:    { at: 10, r: 360, h: 170 },                                       // the frame it erupts, its radius
  cool:   { melee: 1.1, heavy: 2.8, slash: 3.2, spikes: 4.5, ult: 24 },    // seconds before he uses the same attack again
  firstUlt: 12,                    // seconds of fight before his first Blood Harvest
  attackChance: 0.8,               // when he thinks: how often he attacks (else he dashes, jumps or laughs)
  walk: 120,                       // how fast he walks at you between two moves
};
const REAPER_MOVES = { melee: 1, heavy: 1, slash: 1, spikes: 1, ult: 1 };
const reaperHaz = [];              // things that hurt: crescents, spikes, the circle of his ult

function reaperAuth() { return !NET.on || NET.host; }                   // who decides the blows (alone: you; multiplayer: the leader)
function reaperDmg(k) { return Math.max(1, Math.round(REAPER.dmg[k] * diff().dmg)); }
function reaperReset() { reaperHaz.length = 0; }

// ---- choosing an attack (from bossThink) ----
function reaperChoose(e, dist) {
  if (Math.random() > REAPER.attackChance) return false;
  const cd = e.cd || (e.cd = {}), ft = e.fightT || 0, low = e.hp < e.maxHp * 0.85;
  const opt = [];
  if (ft > REAPER.firstUlt && !(cd.ult > 0)) opt.push(['ult', low ? 4 : 1.5]);
  if (dist < 210 && !(cd.melee > 0)) opt.push(['melee', 4]);
  if (dist < 320 && !(cd.heavy > 0)) opt.push(['heavy', 3]);
  if (dist > 170 && !(cd.slash > 0)) opt.push(['slash', 2.6]);
  if (dist > 140 && dist < 700 && !(cd.spikes > 0)) opt.push(['spikes', 2.2]);
  if (!opt.length) return false;
  let r = Math.random() * opt.reduce((a, o) => a + o[1], 0), pick = opt[0][0];
  for (const [k, w] of opt) { if ((r -= w) <= 0) { pick = k; break; } }
  bossFacePlayer(e);
  cd[pick] = REAPER.cool[pick];
  bossStart(e, pick);
  return true;
}
function reaperClock(e, dt) {                    // cooldowns and how long the fight lasts (the leader)
  if (bossDir.phase !== 'fight') return;
  e.fightT = (e.fightT || 0) + dt;
  if (e.cd) for (const k in e.cd) e.cd[k] -= dt;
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
        reaperHaz.push({ k: 'cres', x: cx + F * 70, y: g - REAPER.slash.y, vx: F * REAPER.slash.speed, face: F, t: 0, life: REAPER.slash.life, hits: new Set() });
      }
      break;
    }
    case 'spikes': {                               // red cracks run along the floor, then the spikes come up one after the other
      const S = REAPER.spikes;
      if (!e.fx1) {
        e.fx1 = 1; Sfx.reaperWarn(panOf(cx));
        const hit = new Set();
        for (let i = 0; i < S.n; i++) {
          const x = cx + F * (S.from + i * S.step);
          if (x < 20 || x > (MAP.w || VIEW_W) - 20) break;
          reaperHaz.push({ k: 'spike', x, delay: S.at / s.fps + i * S.every, warn: S.warn + S.at / s.fps + i * S.every, t: 0, life: 0.6, h: S.h * rand(0.85, 1.15), w: S.w, hits: hit, dmg: reaperDmg('spikes'), dir: F, seed: Math.random() * 100 });
        }
      }
      if (!e.fx2 && f >= S.at) { e.fx2 = 1; Sfx.reaperSpikes(panOf(cx)); addShake(10); bloodBurst(cx + F * 40, g - 6, 20, 360, 320); }
      break;
    }
    case 'ult': {                                  // Blood Harvest: the blood gathers, a red circle warns, then everything erupts
      const U = REAPER.ult, at = U.at / s.fps;
      if (!e.fx1) {
        e.fx1 = 1; Sfx.reaperCharge(); BLOOD.red = Math.max(BLOOD.red, 0.4);
        reaperHaz.push({ k: 'ring', x: cx, r: U.r, t: 0, life: at, hits: new Set() });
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
        addWave(cx, g - 2, 30, U.r * 1.3, 0.7, [PAL.black, '#5e0612', '#ff3248'], { thick: 5, spike: 10, squash: 0.18 });
        bloodBurst(cx, g - 60, 90, 900, 500);
        for (let i = 0; i < 22; i++) {             // spikes all around him (the blow itself is one, below)
          const x = cx + (i % 2 ? 1 : -1) * rand(30, U.r);
          reaperHaz.push({ k: 'spike', x, delay: Math.abs(x - cx) / U.r * 0.18, warn: 0, t: 0, life: 0.75, h: U.h * rand(0.6, 1.2), w: rand(40, 70), hits: null, dmg: 0, dir: 1, seed: Math.random() * 100 });
        }
        for (let i = 0; i < 6; i++) bloodPool(cx + rand(-U.r, U.r), rand(16, 34));
        if (auth) reaperHit({ x: cx - U.r, y: g - U.h, w: U.r * 2, h: U.h }, reaperDmg('ult'), 0, e.hitSet, true);
      }
      break;
    }
  }
  if (auth && e.animT >= len) { bossStart(e, 'idle'); e.next = rand(0.5, 1.0); }   // the others wait for the leader to say it is over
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

// ---- his death ----
function bossDie(e) {
  if (e.dead) return;
  e.dead = true; e.deadT = 0; e.vx = 0; G.kills++;
  bossStart(e, 'idle'); e.dead = true;
  bossDir.won = true; bossDir.phase = 'won';
  reaperHaz.length = 0;
  const cx = bossCx(e), g = MAP.ground;
  Sfx.bossScream(); Sfx.reaperUlt(); Sfx.bloodSplash(0);
  addShake(30); G.flash = Math.max(G.flash, 0.5); BLOOD.red = 1; BLOOD.rain = 3.5;
  vfx('bossBloodNova', cx, g - 120, { scale: 2.4 });
  addWave(cx, g - 120, 30, 420, 0.8, ['#3e0409', '#9a0a1e', '#ff3248'], { thick: 4, spike: 12 });
  bloodBurst(cx, g - 120, 90, 800, 450);
  for (let i = 0; i < 10; i++) bloodPool(cx + rand(-260, 260), rand(20, 46));
  Sfx.bossMusic(false);
  G.banner = { text: 'THE REAPER HAS FALLEN', sub: 'his blood returns to the earth', t: 0, life: 5.5 };
}
function bossDeadTick(e, dt) {                    // he sinks back into the pool of his blood, then it is quiet
  e.deadT += dt; e.animT += dt * 0.25;            // his last breath: the idle, slowed down
  e.flash = Math.max(0, e.flash - dt);
  e.rise = smooth(clamp((e.deadT - 0.8) / 2.2, 0, 1));
  e.alpha = 1 - clamp((e.deadT - 2.6) / 0.6, 0, 1);
  if (e.alpha > 0 && Math.random() < dt * 40) bloodDrop(bossCx(e) + rand(-70, 70), MAP.ground - rand(0, 30), rand(-90, 90), -rand(120, 420), 2);
  if (e.deadT < 2.5 && Math.random() < dt * 4) bloodPool(bossCx(e) + rand(-60, 60), rand(18, 40));
  for (let i = e.trail.length - 1; i >= 0; i--) { e.trail[i].life -= dt; if (e.trail[i].life <= 0) e.trail.splice(i, 1); }
}
