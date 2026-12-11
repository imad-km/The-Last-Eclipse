'use strict';
// ---------------------------------------------------------------------
// 7c. ORIOS  (the boss at the bottom of the abyss)
//    In the cave the ground breaks and the hero falls into ORIOS's hall
//    (js/07d-fall.js). Two seconds after he gets up the ground starts to shake, the
//    hall cracks open and ORIOS rises from a rift, screams, and the view
//    closes in on him while he laughs and his name appears. Then the view
//    goes to your hero, who says "Ohhh...." by himself (the X scene). Then his big
//    health bar comes in and he moves: he hovers, dashes through you,
//    leaps over you and laughs at you at random moments.
//    For now he does not fight back (no damage to you) and he cannot die:
//    your blows take his health down to 1 (BOSS.canDie = true changes that).
//    The pictures: assets/sprites/orios, cut by tools/orios_cut.py.
// ---------------------------------------------------------------------
const BOSS = {
  name: 'ORIOS',
  map: 'lair',                 // where he lives: the hall at the bottom of the abyss (it was the cave)
  spawnDelay: 2,               // seconds after the hero has got up from his fall
  spawnX: 880,                 // where he rises (middle of his body), in front of the throne
  hp: 1500, canDie: false,
  scale: 1,                    // size of his pictures on screen (1 = as cut: about twice Alexander)
  faceToFeet: 178,             // pixels from his face to the ground under him (in the pictures)
  hover: 5,                    // how high he bobs while he floats
  arena: [90, 1190],           // he stays between these x (the rubble on both sides)
  dashSpeed: 1350, dashTime: 0.7,
  jumpTime: 0.9, jumpGravity: 2100,
  laughEvery: [7, 13],         // seconds between two laughs (random in between)
  // his two laughs (assets/sounds/orios/laugh.mp3 and laugh2.mp3, cut from your recording):
  // the sound to play and how long it lasts; the laugh animation is stretched to the same length
  react: { text: 'Ohhh....', sound: 'bossReact' },   // after his entrance the view goes to your hero by itself (like X): these words in the box, this voice
  laughs: [{ sound: 'bossLaugh', len: 2.56 }, { sound: 'bossLaugh2', len: 2.01 }],
  think: [0.8, 1.7],           // seconds he waits before his next move
};
ENEMY.orios = { w: 80, h: 190, hp: BOSS.hp, walk: 70, run: 0, sight: 9999, range: 0, windup: 0, active: 0, recover: 0, cooldown: 0, dmg: 0,
  reachW: 0, reachH: 0, lunge: 0, kb: 0, stunMul: 0, armor: false, scale: 2.2, sprites: null, spriteScale: 1, deathTime: 1.5, boss: true };

// his animations (made by tools/orios_cut.py): ax, ay = where his face is in every frame
const BOSS_SPRITES = {
  idle:      { frames: 8,  fps: 6,  loop: true,  pingpong: true, w: 177, h: 269, ax: 107, ay: 84 },
  dashStart: { frames: 1,  fps: 1,  loop: false, w: 167, h: 239, ax: 97,  ay: 84 },
  dash:      { frames: 4,  fps: 14, loop: true,  w: 260, h: 234, ax: 194, ay: 84 },
  dashEnd:   { frames: 2,  fps: 6,  loop: false, w: 189, h: 245, ax: 123, ay: 84 },
  jumpStart: { frames: 2,  fps: 7,  loop: false, w: 167, h: 250, ax: 114, ay: 84 },
  jumpUp:    { frames: 3,  fps: 10, loop: true,  w: 181, h: 285, ax: 114, ay: 84 },
  jumpTop:   { frames: 3,  fps: 7,  loop: true,  pingpong: true, w: 179, h: 245, ax: 114, ay: 84 },
  jumpLand:  { frames: 4,  fps: 9,  loop: false, w: 197, h: 245, ax: 128, ay: 84 },
  laugh:     { frames: 10, fps: 5.5, loop: false, w: 212, h: 284, ax: 124, ay: 84 },
};
function loadBoss() {
  for (const k in BOSS_SPRITES) {
    const s = BOSS_SPRITES[k], done = trackAsset('assets/sprites/orios/' + k + '.png');
    s.img = new Image(); s.ready = false;
    s.img.onload = () => { s.ready = true; done(true); };
    s.img.onerror = () => done(false);
    s.img.src = 'assets/sprites/orios/' + k + '.png';
  }
}

// ---- the arrival: wait -> quake -> rise -> reveal -> fight ----
const bossDir = { phase: 'none', t: 0, boss: null, seen: false, bar: 0, title: 0, letter: 0 };
function bossReset() {
  bossDir.phase = 'none'; bossDir.t = 0; bossDir.boss = null; bossDir.seen = false; bossDir.bar = 0; bossDir.title = 0; bossDir.letter = 0;
  G.cutscene = false; G.zoomAt = null; G.letterbox = 0; bossDir.crack = bossDir.rift = false;
  Sfx.bossMusic(false);                          // his music fades away
}
function bossEntity() {
  const d = ENEMY.orios, x = BOSS.spawnX;
  const e = { type: 'orios', boss: true, d, w: d.w, h: d.h, spawnX: x, spawnY: MAP.ground, x: x - d.w / 2, y: MAP.ground - d.h, vx: 0, vy: 0,
    face: -1, hp: BOSS.hp, maxHp: BOSS.hp, hpGhost: BOSS.hp, dead: false, deadT: 0, flash: 0, showHp: 0, onGround: true, mark: 0,
    state: 'rise', t: 0, anim: 'idle', animT: 0, alpha: 0, rise: 1, next: 1.2, laughCd: rand(4, 7),
    inner: 0, innerNext: 0.6, cracks: [], trail: [], trailT: 0, target: 0, born: 0, stunT: 0, atkCd: 0, turnCd: 0, fleeCd: 0 };
  return e;
}
function bossUpdateDirector(dt) {               // called every step (js/09-main.js)
  if (MAP.name !== BOSS.map) { if (bossDir.phase !== 'none') bossReset(); return; }
  const D = bossDir;
  if (D.phase === 'none') { if (fallBusy()) return; D.phase = 'wait'; D.t = 0; }   // the hero is still falling or getting up
  D.t += dt;
  if (D.phase === 'wait' && D.t >= BOSS.spawnDelay) { D.phase = 'quake'; D.t = 0; G.cutscene = true; Sfx.bossQuake(); }
  if (D.phase === 'quake') {
    addShake(6 + 5 * Math.min(1, D.t / 0.8));
    G.letterbox = Math.min(1, D.t / 0.6);
    bossDebris(dt, 1);
    if (D.t > 0.5 && !D.crack) { D.crack = true; vfx('crack', BOSS.spawnX - 40, MAP.ground + 2, { speed: 0.8 }); vfx('crack', BOSS.spawnX + 40, MAP.ground + 2, { face: -1, speed: 0.8 }); }
    if (D.t > 0.9 && !D.rift) { D.rift = true; vfx('bossRift', BOSS.spawnX, MAP.ground - 60, { life: 1.6, scale: 3 }); Sfx.bossRise(); G.flash = Math.max(G.flash, 0.35); }
    if (D.t > 1.35 && Math.random() < dt * 4) G.flash = Math.max(G.flash, 0.25);   // flashes of cold light
    if (D.t >= 1.7) {
      D.phase = 'rise'; D.t = 0; D.boss = bossEntity(); enemies.push(D.boss);
      Sfx.bossMusic(true);                        // he is here: his music (assets/sounds/orios/music.mp3)
      vfx('bossPortal', BOSS.spawnX, MAP.ground + 4, { scale: 3, back: true });
    }
  }
  if (D.phase === 'rise') {
    addShake(4);
    bossDebris(dt, 0.5);
    const e = D.boss; e.rise = 1 - smooth(clamp(D.t / 1.0, 0, 1)); e.alpha = smooth(clamp(D.t / 0.8, 0, 1));
    if (D.t >= 1.0) {                            // he is out: a scream, a blast of light, the view comes close
      D.phase = 'reveal'; D.t = 0; e.rise = 0; e.alpha = 1;
      Sfx.bossScream();
      const fx = e.x + e.w / 2, fy = e.y + e.h * 0.45;
      vfx('bossNova', fx, fy, { scale: 3 });
      addWave(fx, fy, 20, 520, 0.6, ['#3a3f5a', '#d8def5', '#ffffff'], { thick: 4, spike: 14 });
      addWave(fx, MAP.ground - 2, 20, 640, 0.55, [PAL.black, '#3a3f5a', '#8a93b8'], { thick: 3, spike: 6, squash: 0.16 });
      pixelBurst(fx, fy, 40, 600, ['#ffffff', '#d8def5', '#8a93b8'], 600);
      G.flash = 0.7; addShake(22);
      bossStart(e, 'laugh'); bossLaughSound(e, 0, 0);   // the first, longer laugh for his entrance
    }
  }
  if (D.phase === 'reveal') {
    const e = D.boss;
    G.zoomAt = { x: e.x + e.w / 2, y: e.y + 10, z: 1.9 };
    D.title = clamp((D.t - 0.5) / 0.6, 0, 1) * clamp((3.1 - D.t) / 0.4, 0, 1);
    D.letter = clamp((D.t - 0.5) / 1.2, 0, 1);
    if (D.t >= 3.1) {                            // his name fades: now your hero sees him ("Ohhh...." by itself, as with X)
      D.phase = 'react'; D.t = 0; G.zoomAt = null; bossStart(e, 'idle');
      player.emoteCd = 0;
      if (!startEmote(BOSS.react)) bossBeginFight(e);      // (not standing on the ground: no scene)
    }
  }
  if (D.phase === 'react' && (player.state !== 'emote' || D.t > EMOTE.time + 1)) bossBeginFight(D.boss);
  if (D.phase === 'fight') {
    D.bar = Math.min(1, D.bar + dt * 1.2);
    G.letterbox = Math.max(0, (G.letterbox || 0) - dt * 2);
  }
}
function bossBeginFight(e) {                    // the show is over: your turn
  const D = bossDir;
  D.phase = 'fight'; D.t = 0; D.seen = true; G.zoomAt = null; G.cutscene = false;
  bossStart(e, 'idle'); e.next = 1; refreshDown();
}
function bossAfterRespawn() {                   // you came back after falling: he is still there, no long show this time
  const D = bossDir;
  if (MAP.name !== BOSS.map || !D.seen) { if (MAP.name === BOSS.map) { D.phase = 'none'; G.cutscene = false; G.zoomAt = null; } return; }
  D.boss = bossEntity(); D.boss.alpha = 0; D.boss.rise = 0; bossStart(D.boss, 'idle'); D.boss.state = 'appear';
  Sfx.bossMusic(true);
  enemies.push(D.boss); D.phase = 'fight';
}
function bossDebris(dt, k) {                     // stones and dust fall from the roof of the cave
  if (Math.random() < dt * 30 * k) addPart({ k: 'px', x: rand(cam.x + 200, cam.x + VIEW_W), y: cam.y + rand(-10, 30), vx: rand(-20, 20), vy: rand(60, 220), g: 1100, life: rand(0.8, 1.3), max: 1.3, color: Math.random() < 0.6 ? '#4a3f45' : '#7a6a66', s: Math.random() < 0.4 ? 3 : 2, seed: (Math.random() * 100) | 0 });
  if (Math.random() < dt * 6 * k) addPart({ k: 'dust', x: rand(cam.x + 220, cam.x + VIEW_W), y: MAP.ground - rand(0, 6), vx: rand(-40, 40), vy: -rand(10, 40), g: -10, life: rand(0.6, 1.1), max: 1.1, r: rand(8, 16), color: '120,105,110' });
  if (Math.random() < dt * 1.5 * k) vfx('rockFall', rand(cam.x + 260, cam.x + VIEW_W - 40), MAP.ground + 2, { scale: 2 });
}

// ---- his moves ----
function bossStart(e, s) { e.state = s; e.t = 0; e.laughed = false; bossSetAnim(e, s === 'appear' || s === 'rise' ? 'idle' : s === 'jumpAir' ? 'jumpUp' : s); }
function bossSetAnim(e, a) {                     // a new animation: it blends in from the pose he had (no jump between two pictures)
  if (a === e.anim) return;
  if (e.anim && BOSS_SPRITES[e.anim]) { const fi = bossFrameInfo(e.anim, e.animT); e.prevAnim = e.anim; e.prevF = fi.u > 0.5 ? fi.f1 : fi.f0; e.blend = 0.16; }
  e.anim = a; e.animT = 0;
}
const bossCx = e => e.x + e.w / 2;
function bossTX(e) { return NET.on && NET.host ? netNearestX(bossCx(e)) : pcx(); }   // multiplayer: the nearest player (js/08f-net.js)
function bossFacePlayer(e) { const d = bossTX(e) - bossCx(e); if (Math.abs(d) > 10) e.face = d > 0 ? 1 : -1; }
function bossClampX(x) { return clamp(x, BOSS.arena[0], Math.min(BOSS.arena[1], (MAP.w || WORLD_W) - 20)); }
function bossThink(e) {                          // what next?
  const dx = bossTX(e) - bossCx(e), dist = Math.abs(dx), r = Math.random();
  if (e.laughCd <= 0 && r < 0.5) { bossStart(e, 'laugh'); return; }
  if (dist > 380) { if (r < 0.55) bossStartDash(e); else bossStartJump(e); }
  else if (r < 0.5) bossStartJump(e); else bossStartDash(e);
}
function bossStartDash(e) {
  bossFacePlayer(e);
  const dir = e.face;
  let target = bossClampX(bossTX(e) + dir * rand(220, 330));            // right through you, to your other side
  if (Math.abs(target - bossCx(e)) < 200) target = bossClampX(bossCx(e) - dir * 420);   // no room: away from you
  e.target = target; e.face = sign(target - bossCx(e)) || dir;
  bossStart(e, 'dashStart'); Sfx.bossCharge();
  vfx('bossGlint', 0, 0, { at: () => [bossCx(e) + e.face * 10, e.y - 12], life: 0.35, keep: () => e.state === 'dashStart' });
}
function bossStartJump(e) {
  bossFacePlayer(e);
  e.target = bossClampX(bossTX(e) + rand(-70, 70));
  bossStart(e, 'jumpStart');
}
function bossLaughSound(e, i, pan) {              // plays laugh i, and makes the laugh animation last exactly as long
  const L = BOSS.laughs[i % BOSS.laughs.length];
  Sfx[L.sound](pan);
  e.laughLen = L.len; e.laughNo = i;
  BOSS_SPRITES.laugh.fps = BOSS_SPRITES.laugh.frames / Math.max(0.6, L.len - 0.15);
}
function bossLaughNow(e) {                       // the laugh: sound, a cold flicker, the ground trembles
  bossLaughSound(e, (e.laughNo || 0) + 1, panOf(bossCx(e)));    // the two laughs take turns
  e.laughCd = rand(BOSS.laughEvery[0], BOSS.laughEvery[1]);
  e.scare = 0.5; addShake(5);
  vfx('bossLaughRing', bossCx(e), e.y + 30, { scale: 3 });
}
function updateBoss(e, dt) {                     // from updateEnemy (js/07-actors.js)
  e.t += dt; e.animT += dt; e.blend = Math.max(0, (e.blend || 0) - dt);
  if (e.dead) { e.alpha = Math.max(0, e.alpha - dt * 0.7); return; }   // only when BOSS.canDie is true
  e.flash = Math.max(0, e.flash - dt); e.showHp = Math.max(0, e.showHp - dt); e.laughCd -= dt;
  if (e.hpGhost > e.hp) e.hpGhost = Math.max(e.hp, e.hpGhost - BOSS.hp * 0.25 * dt); else e.hpGhost = e.hp;
  if (e.scare > 0) { e.scare -= dt; if (e.scare > 0.42 || (e.scare < 0.3 && e.scare > 0.24)) G.flash = Math.max(G.flash, 0.22); }
  const ground = MAP.ground;
  switch (e.state) {
    case 'rise': e.anim = 'idle'; break;
    case 'appear': e.alpha = Math.min(1, e.t / 0.6); if (!e.appeared) { e.appeared = true; vfx('bossPortal', bossCx(e), ground + 4, { scale: 3, back: true }); } if (e.t >= 0.6) { bossStart(e, 'idle'); e.next = 1; } break;
    case 'idle': {
      bossFacePlayer(e);
      const dx = bossTX(e) - bossCx(e), dist = Math.abs(dx), dir = sign(dx) || 1;
      const want = dist < 220 ? -dir * 80 : dist > 440 ? dir * 90 : 0;     // he keeps a cruel distance
      e.vx = approach(e.vx, want, 300 * dt);
      e.next -= dt;
      if (!G.cutscene && e.next <= 0) { e.next = rand(BOSS.think[0], BOSS.think[1]); bossThink(e); }
      break;
    }
    case 'laugh': {
      e.vx = approach(e.vx, 0, 600 * dt);
      if (!e.laughed) { e.laughed = true; if (bossDir.phase === 'fight') bossLaughNow(e); }
      if (e.t >= (e.laughLen || 2.1) + 0.1 && bossDir.phase === 'fight') { bossStart(e, 'idle'); e.next = rand(0.4, 0.9); }   // ends with the sound
      break;
    }
    case 'dashStart': {
      e.vx = approach(e.vx, -e.face * 60, 900 * dt);
      if (Math.random() < 0.8) { const a = rand(0, TAU), r = rand(60, 120); addPart({ k: 'px', x: bossCx(e) + Math.cos(a) * r, y: e.y + 60 + Math.sin(a) * r, vx: -Math.cos(a) * r * 3, vy: -Math.sin(a) * r * 3, g: 0, life: 0.3, max: 0.3, color: Math.random() < 0.5 ? '#ffffff' : '#a8b0d0', s: 2, seed: (Math.random() * 100) | 0 }); }
      if (e.t >= 0.38) { bossStart(e, 'dash'); Sfx.bossDash(); vfx('bossDashBurst', bossCx(e) - e.face * 30, e.y + 90, { face: e.face, scale: 3 }); addShake(5); }
      break;
    }
    case 'dash': {
      e.vx = e.face * BOSS.dashSpeed;
      e.trailT -= dt;
      if (e.trailT <= 0) { e.trailT = 0.035; e.trail.push({ anim: 'dash', f: Math.floor(e.animT * BOSS_SPRITES.dash.fps) % 4, x: bossCx(e), y: e.y + e.h, face: e.face, life: 0.3 }); }
      if (Math.random() < 0.6) addPart({ k: 'dust', x: bossCx(e) - e.face * 40, y: ground - 2, vx: -e.face * rand(40, 120), vy: -rand(10, 40), g: -10, life: 0.5, max: 0.5, r: rand(8, 14), color: '170,175,200' });
      const left = e.target - bossCx(e);
      if (Math.abs(left) < 30 || sign(left) !== e.face || e.t >= BOSS.dashTime) { e.vx = e.face * 300; bossStart(e, 'dashEnd'); }
      break;
    }
    case 'dashEnd': {
      e.vx = approach(e.vx, 0, 1800 * dt);
      if (e.t >= 0.4) { bossStart(e, 'idle'); e.next = rand(0.5, 1.1); }
      break;
    }
    case 'jumpStart': {
      e.vx = approach(e.vx, 0, 900 * dt);
      if (e.t >= 0.32) {
        const T = BOSS.jumpTime;
        e.vx = (e.target - bossCx(e)) / T; e.vy = -0.5 * BOSS.jumpGravity * T; e.onGround = false;
        e.face = sign(e.vx) || e.face;
        bossStart(e, 'jumpAir'); Sfx.bossDash();
        vfx('landHard', bossCx(e), ground, { scale: 3 });
      }
      break;
    }
    case 'jumpAir': {
      e.vy += BOSS.jumpGravity * dt;
      const a = Math.abs(e.vy) < 260 ? 'jumpTop' : e.vy < 0 ? 'jumpUp' : 'jumpTop';
      bossSetAnim(e, a);
      e.trailT -= dt;
      if (e.trailT <= 0) { e.trailT = 0.06; e.trail.push({ anim: e.anim, f: Math.floor(e.animT * BOSS_SPRITES[e.anim].fps) % BOSS_SPRITES[e.anim].frames, x: bossCx(e), y: e.y + e.h, face: e.face, life: 0.25 }); }
      e.y += e.vy * dt;
      if (e.y + e.h >= ground && e.vy > 0) {     // he lands: the ground shakes, a ring of cold light runs along it
        e.y = ground - e.h; e.vy = 0; e.onGround = true; e.vx = 0;
        bossStart(e, 'jumpLand'); Sfx.bossLand(); addShake(12);
        const x = bossCx(e);
        vfx('slam', x, ground, { scale: 3 }); vfx('bossLandRing', x, ground - 4, { scale: 3 });
        addWave(x, ground - 2, 16, 380, 0.45, [PAL.black, '#3a3f5a', '#d8def5'], { thick: 3, spike: 6, squash: 0.18 });
        for (let i = 0; i < 18; i++) addPart({ k: 'px', x: x + rand(-60, 60), y: ground - 4, vx: rand(-260, 260), vy: -rand(120, 420), g: 1300, life: rand(0.4, 0.8), max: 0.8, color: Math.random() < 0.5 ? '#6a5a60' : '#d8def5', s: 2, seed: (Math.random() * 100) | 0 });
      }
      break;
    }
    case 'jumpLand': {
      if (e.t >= 0.45) { bossStart(e, 'idle'); e.next = rand(0.5, 1.2); }
      break;
    }
  }
  // move (he floats: no gravity unless he jumps), and stay in the cave
  e.x += e.vx * dt;
  const cx = bossCx(e), lo = BOSS.arena[0], hi = Math.min(BOSS.arena[1], (MAP.w || WORLD_W) - 20);
  if (cx < lo) { e.x = lo - e.w / 2; e.vx = Math.max(0, e.vx); }
  if (cx > hi) { e.x = hi - e.w / 2; e.vx = Math.min(0, e.vx); }
  if (e.state !== 'jumpAir') { e.y = ground - e.h; e.onGround = true; }
  bossAlive(e, dt);
}
function bossAlive(e, dt) {                      // always alive with light: flashes inside him, small lightning in his robe, motes rising
  e.innerNext -= dt;
  if (e.innerNext <= 0) { e.inner = 0.32; e.innerNext = rand(0.45, 1.5); }
  e.inner = Math.max(0, e.inner - dt);
  if (Math.random() < dt * 3.5) {
    const pts = []; let px = bossCx(e) + rand(-30, 30), py = e.y + rand(40, 150);
    for (let i = 0; i < 4; i++) { pts.push([px, py]); px += rand(-14, 14); py += rand(4, 16); }
    e.cracks.push({ pts, life: 0.09 });
  }
  for (let i = e.cracks.length - 1; i >= 0; i--) { e.cracks[i].life -= dt; if (e.cracks[i].life <= 0) e.cracks.splice(i, 1); }
  for (let i = e.trail.length - 1; i >= 0; i--) { e.trail[i].life -= dt; if (e.trail[i].life <= 0) e.trail.splice(i, 1); }
  if (Math.random() < dt * 14 * e.alpha) addPart({ k: 'px', x: bossCx(e) + rand(-60, 60), y: e.y + rand(20, e.h), vx: rand(-10, 10), vy: -rand(30, 80), g: -10, life: rand(0.6, 1.1), max: 1.1, color: Math.random() < 0.6 ? '#e6ebff' : '#8a93b8', s: 1, seed: (Math.random() * 100) | 0 });
}
function bossHurt(e, dmg, kx, heavy, magic) {    // from hitEnemy: he feels it, but he does not flinch
  const floor = BOSS.canDie ? 0 : 1;
  e.hp = Math.max(floor, e.hp - dmg); e.flash = 0.12; e.showHp = 3;
  const ex = bossCx(e), ey = e.y + e.h * 0.45;
  floatText(ex + rand(-20, 20), e.y - 10, String(dmg), magic ? '#c9a8ff' : heavy ? '#ffe9c2' : '#f2efe6', heavy ? 24 : 18);
  pixelBurst(ex, ey, heavy ? 14 : 8, 380, ['#ffffff', '#d8def5', '#8a93b8'], 900, sign(kx) || player.face);
  fxHit(e, ex, ey, sign(kx) || player.face, heavy, magic);
  Sfx.hit(heavy, panOf(ex)); Sfx.bossHit(panOf(ex));
  e.inner = Math.max(e.inner, 0.18);
  if (e.hp <= 0) { e.dead = true; e.deadT = 0; G.kills++; }
}

// ---- drawing ----
//    He is never a still picture: the frames melt into each other, the lower part of
//    his robe ripples like cloth in the wind (and trails behind him in a dash), he
//    breathes, crouches before he jumps or dashes, stretches when he rises, squashes
//    when he lands, leans into his dash, and his shoulders shake when he laughs.
const BOSS_STRIPS = 26;                          // the picture is drawn in thin slices, so the robe can ripple
function bossFrameInfo(name, t) {                // the frame now, the next one, and how far between them (0 to 1)
  const s = BOSS_SPRITES[name], n = s.frames, p = t * s.fps, i = Math.floor(p), u = p - i;
  const at = k => {
    if (n === 1) return 0;
    if (s.pingpong) { const per = 2 * n - 2, m = ((k % per) + per) % per; return m < n ? m : per - m; }
    return s.loop ? k % n : Math.min(k, n - 1);
  };
  const f0 = at(i), f1 = at(i + 1);
  return { f0, f1, u: f0 === f1 ? 0 : smooth(u) };
}
function bossPose(e) {                           // squash, stretch, lean, shiver and ripple for what he is doing now
  const T = G.time, t = e.t, br = Math.sin(T * 2.4);
  const o = { sx: 1 - 0.012 * br, sy: 1 + 0.02 * br, rot: 0, jx: 0, wave: 3, trail: 0 };
  switch (e.state) {
    case 'dashStart': { const k = smooth(clamp(t / 0.38, 0, 1)); o.sx = 1 + 0.08 * k; o.sy = 1 - 0.1 * k; o.rot = -0.12 * k; o.wave = 5; o.jx = Math.sin(T * 60) * 1.5 * k; break; }
    case 'dash': o.sx = 1.07; o.sy = 0.95; o.rot = 0.2; o.wave = 6; o.trail = 26; break;
    case 'dashEnd': { const k = 1 - easeOut(clamp(t / 0.4, 0, 1)); o.rot = 0.2 * k - 0.05 * Math.sin(t * 16) * k; o.trail = 14 * k; o.wave = 5; break; }
    case 'jumpStart': { const k = smooth(clamp(t / 0.32, 0, 1)); o.sx = 1 + 0.1 * k; o.sy = 1 - 0.14 * k; o.wave = 4; break; }
    case 'jumpAir': { const k = clamp(Math.abs(e.vy) / 1000, 0, 1); o.sx = 1 - 0.06 * k; o.sy = 1 + 0.1 * k; o.rot = clamp(e.vx / 3000, -0.12, 0.12) * e.face; o.wave = 7; o.trail = e.vy < 0 ? 0 : -10; break; }
    case 'jumpLand': { const d = Math.exp(-t * 7) * Math.cos(t * 18); o.sx = 1 + 0.1 * d; o.sy = 1 - 0.15 * d; o.wave = 6; break; }
    case 'laugh': { const k = e.anim === 'laugh' ? 1 : 0; o.jx = Math.sin(T * 34) * 1.6 * k; o.rot = Math.sin(T * 11) * 0.035 * k; o.sy += Math.abs(Math.sin(T * 17)) * 0.015 * k; o.wave = 4; break; }
  }
  return o;
}
function drawBossSprite(name, f, cx, feet, face, alpha, mode, pose) {
  const s = BOSS_SPRITES[name];
  if (!s || !s.ready || alpha <= 0.01) return;
  const k = BOSS.scale, P = pose || { sx: 1, sy: 1, rot: 0, jx: 0, wave: 0, trail: 0 }, T = G.time;
  ctx.save();
  ctx.translate(Math.round((cx + P.jx) * SS) / SS, Math.round(feet * SS) / SS);   // everything turns and squashes around his feet
  ctx.scale(face, 1);
  if (P.rot) ctx.rotate(P.rot);
  ctx.scale(P.sx, P.sy);
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = alpha;
  if (mode) ctx.globalCompositeOperation = mode;
  const top = -BOSS.faceToFeet * k - s.ay * k, x0 = -s.ax * k, sx0 = f * s.w;
  if (!P.wave && !P.trail) ctx.drawImage(s.img, sx0, 0, s.w, s.h, x0, top, s.w * k, s.h * k);
  else {
    const bh = Math.ceil(s.h / BOSS_STRIPS);
    for (let i = 0; i < BOSS_STRIPS; i++) {
      const y = i * bh, h = Math.min(bh, s.h - y);
      if (h <= 0) break;
      const rel = clamp((y + h / 2 - s.ay - 30) / (s.h - s.ay - 30), 0, 1), w = Math.pow(rel, 1.4);   // the head stays still, the hem moves most
      const off = (Math.sin(T * 3.1 + i * 0.55) * P.wave - P.trail) * w;
      ctx.drawImage(s.img, sx0, y, s.w, h, Math.round((x0 + off) * 2) / 2, top + y * k, s.w * k, h * k + 0.6);
    }
  }
  ctx.restore();
  ctx.imageSmoothingEnabled = true;
}
function drawBoss(e) {                            // from drawEnemy (js/08-draw.js)
  if (e.alpha <= 0.01) return;
  const T = G.time, cx = bossCx(e);
  const bob = e.state === 'jumpAir' ? 0 : Math.sin(T * 2.3) * BOSS.hover - BOSS.hover;
  const feet = e.y + e.h + bob + e.rise * 140;
  const pose = bossPose(e);
  // the cold vortex on the ground under him: pixel dots turning
  const ga = e.alpha * clamp(1 - (MAP.ground - (e.y + e.h)) / 200, 0, 1);
  if (ga > 0.02) {
    ctx.globalAlpha = ga * 0.8;
    for (let i = 0; i < 28; i++) {
      const a = T * 1.6 + i * TAU / 28, r = 64 + 8 * Math.sin(T * 3 + i);
      const x = Math.round((cx + Math.cos(a) * r) / 2) * 2, y = Math.round((MAP.ground - 2 + Math.sin(a) * 9) / 2) * 2;
      ctx.fillStyle = i % 3 ? '#8a93b8' : '#e6ebff'; ctx.fillRect(x, y, i % 4 ? 2 : 4, 2);
    }
    ctx.globalAlpha = 1;
  }
  // his halo shines a little
  glow(cx, feet - BOSS.faceToFeet * BOSS.scale - 40, 90, '220,228,255', (0.12 + 0.05 * Math.sin(T * 3)) * e.alpha);
  // after-images of a dash or a jump
  for (const g of e.trail) drawBossSprite(g.anim, g.f, g.x, g.y, g.face, (g.life / 0.3) * 0.35 * e.alpha, 'lighter', { sx: 1, sy: 1, rot: 0, jx: 0, wave: 0, trail: 0 });
  // the picture: the last pose melting away, this frame, and the next frame coming in
  const fi = bossFrameInfo(e.anim, e.animT);
  const bl = e.blend > 0 && e.prevAnim ? e.blend / 0.16 : 0;
  if (bl > 0) drawBossSprite(e.prevAnim, e.prevF, cx, feet, e.face, e.alpha * bl, null, pose);
  drawBossSprite(e.anim, fi.f0, cx, feet, e.face, e.alpha * (bl > 0 ? 1 - bl * 0.5 : 1), null, pose);
  if (fi.u > 0.02) drawBossSprite(e.anim, fi.f1, cx, feet, e.face, e.alpha * fi.u, null, pose);
  // the light inside him: always breathing, and a flash now and then
  const breath = 0.1 + 0.06 * Math.sin(T * 3.1);
  const flash = e.inner > 0 ? Math.sin(Math.PI * (1 - e.inner / 0.32)) * 0.75 : 0;
  drawBossSprite(e.anim, fi.u > 0.5 ? fi.f1 : fi.f0, cx, feet, e.face, (breath + flash + (e.flash > 0 ? 0.8 : 0)) * e.alpha, 'lighter', pose);
  // small lightning running through his robe
  ctx.globalCompositeOperation = 'lighter';
  for (const c of e.cracks) {
    const cells = [];
    for (let i = 0; i < c.pts.length - 1; i++) { const [x0, y0] = c.pts[i], [x1, y1] = c.pts[i + 1], n = 6; for (let k = 0; k <= n; k++) cells.push(snap(lerp(x0, x1, k / n)), snap(lerp(y0, y1, k / n) + bob)); }
    ctx.globalAlpha = e.alpha; fillCells(cells, '#ffffff', PX);
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

// ---- on the screen (not in the world): black bands, his name, his health bar ----
function drawBossScreen() {
  const D = bossDir, lb = G.letterbox || 0;
  if (lb > 0.01) { const h = ev(56 * smooth(lb)); hr(0, 0, VIEW_W, h, '#000000'); hr(0, VIEW_H - h, VIEW_W, h, '#000000'); }
  if (D.title > 0.01) {                          // his name, big, letter after letter
    ctx.save(); ctx.globalAlpha = D.title;
    const n = Math.ceil(BOSS.name.length * D.letter), text = BOSS.name.slice(0, n);
    for (let i = 0; i < 6; i++) { ctx.globalAlpha = D.title * 0.12 * (i + 1); hr(0, VIEW_H - 250 + i * 8, VIEW_W, 8, '#000000'); hr(0, VIEW_H - 74 - (i + 1) * 8, VIEW_W, 8, '#000000'); }   // a dark band behind it, in steps
    ctx.globalAlpha = D.title * 0.75; hr(0, VIEW_H - 202, VIEW_W, 80, '#000000'); ctx.globalAlpha = D.title;
    setFont(700, 104, F_DISPLAY, 26); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';   // the pixel font: the gothic one made the O look like a V
    ctx.fillStyle = '#000000'; ctx.fillText(text, VIEW_W / 2 + 6, VIEW_H - 120 + 6);
    ctx.fillStyle = '#e6ebff'; ctx.fillText(text, VIEW_W / 2, VIEW_H - 120);
    const w = ev(360 * D.letter);
    hr(VIEW_W / 2 - w, VIEW_H - 100, w * 2, 2, '#8a93b8');
    hr(VIEW_W / 2 - 4, VIEW_H - 104, 8, 2, '#e6ebff'); hr(VIEW_W / 2 - 2, VIEW_H - 106, 4, 6, '#e6ebff');
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.restore();
  }
  const e = D.boss;
  if (D.phase === 'fight' && e && D.bar > 0) {   // the big health bar, at the top of the screen
    const W = 640, x = ev(VIEW_W / 2 - W / 2), y = 96, a = D.bar;
    ctx.save(); ctx.globalAlpha = Math.min(1, a * 1.5);
    pxText(BOSS.name, x + 4, y - 6, '#e6ebff', 16, 700, 'left', 6);
    const pal = ['#3a3f5a', '#8a93b8', '#d8def5', '#ffffff'];
    const fill = Math.min(a, e.hp / e.maxHp), ghost = Math.min(a, e.hpGhost / e.maxHp);
    const b = pxBar(x, y, W, 22, fill, ghost, pal, 0, G.time);
    for (let i = 1; i < 10; i++) hr(b.ix + ev(b.iw * i / 10) - 2, b.iy + b.ih - 4, 2, 4, HC.ink);
    for (const ox of [x - 10, x + W + 2]) {      // a small diamond at each end
      hr(ox + 2, y + 6, 4, 2, HC.ink); hr(ox, y + 8, 8, 6, HC.ink); hr(ox + 2, y + 14, 4, 2, HC.ink);
      hr(ox + 2, y + 8, 4, 6, '#8a93b8'); hr(ox + 2, y + 8, 2, 2, '#ffffff');
    }
    ctx.restore();
  }
}
