'use strict';
// ---------------------------------------------------------------------
// 7c. THE REAPER  (the boss at the bottom of the abyss; in the code he is still called "orios")
//    In the cave the ground breaks and the hero falls into ORIOS's hall
//    (js/07d-fall.js). Two seconds after he gets up the ground starts to shake, the
//    hall bleeds, a pool of blood opens and THE REAPER rises from it, screams, and the view
//    closes in on him while he laughs and his name appears. Then the view
//    goes to your hero, who says "Ohhh...." by himself (the X scene). Then his big
//    health bar comes in and he fights: he walks at you, dashes through you,
//    leaps over you, laughs at you, and attacks (js/07e-reaper.js): his sword,
//    a big blood swing, Dark Slash, spikes of blood, and Blood Harvest.
//    He can die (BOSS.canDie): then he sinks back into his blood.
//    He is made of blood: it drips from his blade and his rags, pools under him,
//    sprays when he dashes, splashes when he lands, rains when he laughs,
//    spurts when he is hit, and his name bleeds on the screen.
//    The pictures: assets/sprites/reaper, cut by tools/reaper_cut.py.
// ---------------------------------------------------------------------
const BOSS = {
  name: 'THE REAPER',
  dir: 'reaper',               // his pictures: assets/sprites/reaper (the old ghost ORIOS is still in assets/sprites/orios)
  map: 'lair',                 // where he lives: the hall at the bottom of the abyss (it was the cave)
  spawnDelay: 2,               // seconds after the hero has got up from his fall
  spawnX: 880,                 // where he rises (middle of his body), in front of the throne
  hp: 1500, canDie: true,      // canDie: false = your blows stop at 1 health
  scale: 1,                    // size of his pictures on screen (1 = as cut: about 2.4 times the heroes)
  faceToFeet: 200,             // the anchor of his pictures: this many pixels above his feet (tools/reaper_cut.py)
  hover: 0,                    // how high he bobs (he walks: no floating)
  blood: { drips: 9, pools: 40, rainLife: 1 },   // drops per second from his blade and rags, most pools on the floor at once, blood rain when he laughs (1 = as long as the laugh)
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
ENEMY.orios = { w: 90, h: 215, hp: BOSS.hp, walk: 70, run: 0, sight: 9999, range: 0, windup: 0, active: 0, recover: 0, cooldown: 0, dmg: 0,
  reachW: 0, reachH: 0, lunge: 0, kb: 0, stunMul: 0, armor: false, scale: 2.2, sprites: null, spriteScale: 1, deathTime: 1.5, boss: true };

// his animations (made by tools/reaper_cut.py from your three sheets): every frame stands on his feet;
// ax = the middle of his body, ay = BOSS.faceToFeet pixels above his feet
const BOSS_SPRITES = {
  idle:      { frames: 9 , fps: 7, loop: true, pingpong: true, w: 208, h: 261, ax: 104, ay: 53 },   // standing, his cloak moving
  dashStart: { frames: 2 , fps: 6, loop: false, w: 210, h: 206, ax: 105, ay: -2 },   // he leans in
  dash:      { frames: 9 , fps: 16, loop: true, w: 342, h: 222, ax: 171, ay: 14 },   // he runs at you
  dashEnd:   { frames: 2 , fps: 6, loop: false, w: 384, h: 207, ax: 192, ay: -1 },   // he stops
  jumpStart: { frames: 3 , fps: 9.4, loop: false, w: 208, h: 260, ax: 104, ay: 52 },   // he crouches
  jumpUp:    { frames: 2 , fps: 8, loop: true, w: 198, h: 242, ax: 99, ay: 34 },   // going up
  jumpTop:   { frames: 2 , fps: 6, loop: true, pingpong: true, w: 210, h: 237, ax: 105, ay: 29 },   // the top of the jump
  jumpLand:  { frames: 2 , fps: 5, loop: false, w: 254, h: 278, ax: 127, ay: 70 },   // he lands (dust)
  laugh:     { frames: 18, fps: 7.5, loop: false, w: 250, h: 287, ax: 125, ay: 79 },   // he laughs, the blood whirls around him
  melee:     { frames: 10, fps: 12, loop: false, w: 240, h: 294, ax: 120, ay: 86 },   // attack: the sword comes down (js/07e-reaper.js)
  slash:     { frames: 8 , fps: 10, loop: false, w: 380, h: 338, ax: 190, ay: 130 },   // Dark Slash: he throws a crescent of blood
  heavy:     { frames: 10, fps: 11, loop: false, w: 342, h: 324, ax: 171, ay: 116 },   // the big blood swing
  spikes:    { frames: 10, fps: 10, loop: false, w: 292, h: 337, ax: 146, ay: 129 },   // fist in the ground: blood spikes run at you
  ult:       { frames: 21, fps: 9, loop: false, w: 436, h: 289, ax: 218, ay: 81 },   // Blood Harvest: spikes of blood all around him
<<<<<<< HEAD
=======
  death:     { frames: 20, fps: 8, loop: false, w: 552, h: 269, ax: 276, ay: 56 },   // he falls, then his blood takes him (js/07e-reaper.js)
>>>>>>> dd294c4 ( added sound effect for Aaaa sound effect and other sound + animation dead for the boss)
};
function loadBoss() {
  for (const k in BOSS_SPRITES) {
    const s = BOSS_SPRITES[k], done = trackAsset('assets/sprites/' + BOSS.dir + '/' + k + '.png');
    s.img = new Image(); s.ready = false;
    s.img.onload = () => { s.ready = true; done(true); };
    s.img.onerror = () => done(false);
    s.img.src = 'assets/sprites/' + BOSS.dir + '/' + k + '.png';
  }
}

// ---- his blood: drops that fall and splash, pools on the floor, rain when he laughs ----
const BLOOD = { drops: [], pools: [], rain: 0, red: 0 };
const BLOOD_COL = ['#ff3248', '#d0122c', '#9a0a1e', '#5e0612'];
function bloodDrop(x, y, vx, vy, s) { if (BLOOD.drops.length < 500) BLOOD.drops.push({ x, y, vx, vy, s: s || 2, c: BLOOD_COL[(Math.random() * 3) | 0], life: 3 }); }
function bloodBurst(x, y, n, speed, up, dir) {   // a spray of drops (dir: mostly that way; up: how much upwards)
  for (let i = 0; i < n; i++) {
    const a = dir ? (dir > 0 ? 0 : Math.PI) + rand(-0.9, 0.9) : rand(0, TAU), sp = rand(0.25, 1) * speed;
    bloodDrop(x + rand(-6, 6), y + rand(-6, 6), Math.cos(a) * sp, Math.sin(a) * sp * 0.6 - rand(0.3, 1) * (up || 0), Math.random() < 0.35 ? 3 : 2);
  }
}
function bloodPool(x, r, y) {                    // a dark red pool on the stone: it spreads, stays, then dries away
  if (BLOOD.pools.length >= BOSS.blood.pools) BLOOD.pools.shift();
  BLOOD.pools.push({ x, y: y === undefined ? MAP.ground + rand(-2, 5) : y, r, k: 0, t: 0, life: rand(7, 11), seed: Math.random() * 100 });
}
function bloodReset() { BLOOD.drops.length = 0; BLOOD.pools.length = 0; BLOOD.rain = 0; BLOOD.red = 0; }
function bloodUpdate(dt) {
  if (BLOOD.rain > 0) {                          // blood rain over the hall
    BLOOD.rain -= dt;
    for (let i = 0; i < dt * 90; i++) bloodDrop(rand(cam.x - 40, cam.x + VIEW_W + 40), cam.y - rand(0, 60), rand(-20, 20), rand(300, 520), Math.random() < 0.3 ? 3 : 2);
  }
  BLOOD.red = Math.max(0, BLOOD.red - dt * 0.9);
  for (let i = BLOOD.drops.length - 1; i >= 0; i--) {
    const b = BLOOD.drops[i];
    b.vy += 1500 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.y >= MAP.ground + 2 && b.vy > 0) {     // it hits the floor: a tiny splash, sometimes a pool
      if (b.s >= 3 && Math.random() < 0.35) bloodPool(b.x, rand(5, 11));
      for (let k = 0; k < 2; k++) addPart({ k: 'px', x: b.x, y: MAP.ground, vx: rand(-60, 60), vy: -rand(40, 110), g: 1100, life: 0.25, max: 0.25, color: b.c, s: 2, seed: 0 });
      BLOOD.drops.splice(i, 1); continue;
    }
    if (b.life <= 0) BLOOD.drops.splice(i, 1);
  }
  for (let i = BLOOD.pools.length - 1; i >= 0; i--) {
    const p = BLOOD.pools[i]; p.t += dt; p.k = Math.min(1, p.k + dt * 3);
    if (p.t >= p.life) BLOOD.pools.splice(i, 1);
  }
}
function drawBloodBack() {                       // the pools: under everybody
  if (!BLOOD.pools.length) return;
  for (const p of BLOOD.pools) {
    const fade = clamp((p.life - p.t) / 2, 0, 1), r = p.r * (0.4 + 0.6 * easeOut(p.k));
    ctx.globalAlpha = 0.85 * fade;
    ctx.fillStyle = '#3e0409'; ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 1.15, r * 0.26 + 1, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7a0a18'; ctx.beginPath(); ctx.ellipse(p.x - r * 0.1, p.y - 0.5, r * 0.85, r * 0.17 + 0.6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff5a6a'; ctx.globalAlpha = 0.5 * fade; ctx.fillRect(Math.round(p.x - r * 0.4), Math.round(p.y - r * 0.12), Math.max(2, Math.round(r * 0.35)), 1);   // the wet shine
  }
  ctx.globalAlpha = 1;
}
function drawBloodFront() {                      // the drops: over everybody
  drawReaperHaz();                               // his crescents and spikes (js/07e-reaper.js)
  if (!BLOOD.drops.length) return;
  for (const b of BLOOD.drops) {
    ctx.fillStyle = b.c;
    const x = Math.round(b.x), y = Math.round(b.y), len = Math.min(7, 1 + Math.abs(b.vy) / 160);
    ctx.fillRect(x, y - len, b.s, len + b.s);
  }
}
function bossBleed(e, x, y, dir, heavy) {        // he is hit: blood spurts out of him
  bloodBurst(x, y, heavy ? 26 : 14, heavy ? 520 : 360, 160, dir);
  vfx('bossBlood', x, y, { face: dir || 1, scale: heavy ? 1.5 : 1.1, alpha: 0.9 });
  if (heavy) { bloodPool(x + (dir || 1) * rand(20, 60), rand(10, 18)); BLOOD.red = Math.max(BLOOD.red, 0.25); }
}
function bossFxDash(e) {                         // the dash starts: a burst of blood behind him
  const cx = bossCx(e), g = MAP.ground;
  Sfx.bossDash(); addShake(5);
  vfx('bossDashBurst', cx - e.face * 30, g - 40, { face: -e.face, scale: 1.4, alpha: 0.85 });
  bloodBurst(cx - e.face * 30, g - 60, 18, 420, 200, -e.face);
}
function bossFxJump(e) {
  const cx = bossCx(e), g = MAP.ground;
  Sfx.bossDash(); vfx('landHard', cx, g, { scale: 3 });
  bloodBurst(cx, g - 10, 16, 380, 320); bloodPool(cx, rand(16, 24));
}
function bossFxLand(e) {                         // he lands: the floor shakes, the blood splashes everywhere
  const x = bossCx(e), g = MAP.ground;
  Sfx.bossLand(); Sfx.bloodSplash(panOf(x)); addShake(14);
  vfx('bossLandRing', x, g - 4, { scale: 2.2, alpha: 0.7 });
  vfx('bossBlood', x + 20, g - 30, { face: 1, scale: 1.6, alpha: 0.9 }); vfx('bossBlood', x - 20, g - 30, { face: -1, scale: 1.6, alpha: 0.9 });
  vfx('bossBloodNova', x, g - 40, { scale: 2.4 });
  addWave(x, g - 2, 16, 420, 0.5, [PAL.black, '#5e0612', '#ff3248'], { thick: 3, spike: 6, squash: 0.18 });
  bloodBurst(x, g - 20, 46, 640, 420);
  for (let i = 0; i < 4; i++) bloodPool(x + rand(-90, 90), rand(14, 30));
  BLOOD.red = Math.max(BLOOD.red, 0.35);
}
function bossFxLaugh(e) {                        // he laughs: the blood whirls, rains on the hall, the screen turns red
  const x = bossCx(e);
  addShake(5); e.scare = 0.5;
  vfx('bossLaughRing', x, e.y + 60, { scale: 3.2 }); vfx('bossMist', x - 120, MAP.ground + 6, { scale: 2.5, alpha: 0.8 });
  bloodBurst(x, e.y + 80, 30, 520, 260);
  BLOOD.rain = (e.laughLen || 2.2) * BOSS.blood.rainLife; BLOOD.red = Math.max(BLOOD.red, 0.6);
}

// ---- the arrival: wait -> quake -> rise -> reveal -> fight ----
const bossDir = { phase: 'none', t: 0, boss: null, seen: false, bar: 0, title: 0, letter: 0 };
function bossReset() {
  bossDir.phase = 'none'; bossDir.t = 0; bossDir.boss = null; bossDir.seen = false; bossDir.bar = 0; bossDir.title = 0; bossDir.letter = 0;
  G.cutscene = false; G.zoomAt = null; G.letterbox = 0; bossDir.crack = bossDir.rift = false; bossDir.won = false; G.ending = null; bloodReset(); reaperReset();
  Sfx.bossMusic(false);                          // his music fades away
}
function bossEntity() {
  const d = ENEMY.orios, x = BOSS.spawnX;
  const e = { type: 'orios', boss: true, d, w: d.w, h: d.h, spawnX: x, spawnY: MAP.ground, x: x - d.w / 2, y: MAP.ground - d.h, vx: 0, vy: 0,
    face: -1, hp: Math.round(BOSS.hp * RB().hp), maxHp: Math.round(BOSS.hp * RB().hp), hpGhost: Math.round(BOSS.hp * RB().hp), dead: false, deadT: 0, flash: 0, showHp: 0, onGround: true, mark: 0,
    state: 'rise', t: 0, anim: 'idle', animT: 0, alpha: 0, rise: 1, next: 1.2, laughCd: rand(4, 7),
    inner: 0, innerNext: 0.6, cracks: [], trail: [], trailT: 0, target: 0, born: 0, stunT: 0, atkCd: 0, turnCd: 0, fleeCd: 0, fightT: 0, cd: {} };
  return e;
}
function bossUpdateDirector(dt) {               // called every step (js/09-main.js)
  if (MAP.name !== BOSS.map) { if (bossDir.phase !== 'none') bossReset(); return; }
  bloodUpdate(dt); reaperHazUpdate(dt); endingUpdate(dt);
  const D = bossDir;
  if (D.phase === 'none') { if (fallBusy()) return; D.phase = 'wait'; D.t = 0; }   // the hero is still falling or getting up
  D.t += dt;
  if (D.phase === 'wait' && D.t >= BOSS.spawnDelay) { D.phase = 'quake'; D.t = 0; G.cutscene = true; Sfx.bossQuake(); }
  if (D.phase === 'quake') {
    addShake(6 + 5 * Math.min(1, D.t / 0.8));
    G.letterbox = Math.min(1, D.t / 0.6);
    bossDebris(dt, 1);
    if (D.t > 0.4 && Math.random() < dt * 10) bloodDrop(BOSS.spawnX + rand(-50, 50), MAP.ground - 2, rand(-80, 80), -rand(150, 420), 2);   // the stone starts to bleed
    if (D.t > 0.6 && Math.random() < dt * 6) bloodPool(BOSS.spawnX + rand(-70, 70), rand(10, 26));
    if (D.t > 0.5 && !D.crack) { D.crack = true; vfx('crack', BOSS.spawnX - 40, MAP.ground + 2, { speed: 0.8 }); vfx('crack', BOSS.spawnX + 40, MAP.ground + 2, { face: -1, speed: 0.8 }); }
    if (D.t > 0.9 && !D.rift) {                  // a geyser of blood
      D.rift = true; vfx('bossRift', BOSS.spawnX, MAP.ground - 40, { scale: 3 }); Sfx.bossRise(); Sfx.bloodSplash(0);
      bloodBurst(BOSS.spawnX, MAP.ground - 10, 60, 420, 900); bloodPool(BOSS.spawnX, 70); BLOOD.red = 0.7;
    }
    if (D.t > 1.35 && Math.random() < dt * 4) BLOOD.red = Math.max(BLOOD.red, 0.45);   // the hall pulses red
    if (D.t >= 1.7) {
      D.phase = 'rise'; D.t = 0; D.boss = bossEntity(); enemies.push(D.boss);
      Sfx.bossMusic(true);                        // he is here: his music (assets/sounds/orios/music.mp3)
      vfx('bossPortal', BOSS.spawnX, MAP.ground + 4, { scale: 3, back: true });
      bloodPool(BOSS.spawnX, 95);
    }
  }
  if (D.phase === 'rise') {
    addShake(4);
    bossDebris(dt, 0.5);
    const e = D.boss; e.rise = 1 - smooth(clamp(D.t / 1.0, 0, 1)); e.alpha = smooth(clamp(D.t / 0.8, 0, 1));
    if (Math.random() < dt * 30) bloodDrop(BOSS.spawnX + rand(-60, 60), MAP.ground - 4, rand(-60, 60), -rand(200, 520), 2);   // he comes up through the blood
    if (D.t >= 1.0) {                            // he is out: a scream, a blast of light, the view comes close
      D.phase = 'reveal'; D.t = 0; e.rise = 0; e.alpha = 1;
      Sfx.bossScream();
      const fx = e.x + e.w / 2, fy = e.y + e.h * 0.45;
      vfx('bossNova', fx, fy, { scale: 3.2 }); vfx('bossBloodSlash', fx, fy, { scale: 3 });
      addWave(fx, fy, 20, 520, 0.6, ['#3e0409', '#9a0a1e', '#ff3248'], { thick: 4, spike: 14 });
      addWave(fx, MAP.ground - 2, 20, 640, 0.55, [PAL.black, '#5e0612', '#d0122c'], { thick: 3, spike: 6, squash: 0.16 });
      pixelBurst(fx, fy, 40, 600, BLOOD_COL, 600);
      bloodBurst(fx, fy, 70, 760, 380); Sfx.bloodSplash(0);
      G.flash = 0.3; BLOOD.red = 1; addShake(22);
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
  if (D.phase === 'won') D.bar = Math.max(0, D.bar - dt * 0.6);   // he is dead: his bar empties away
}
function bossBeginFight(e) {                    // the show is over: your turn
  const D = bossDir;
  D.phase = 'fight'; D.t = 0; D.seen = true; G.zoomAt = null; G.cutscene = false;
  bossStart(e, 'idle'); e.next = 1; refreshDown();
  reaperSpawnAdds();                             // Hard: his servants rise from the blood (js/07e-reaper.js)
}
function bossAfterRespawn() {                   // you came back after falling: he is still there, no long show this time
  const D = bossDir;
  if (MAP.name !== BOSS.map || !D.seen) { if (MAP.name === BOSS.map) { D.phase = 'none'; G.cutscene = false; G.zoomAt = null; } return; }
  reaperReset();
  if (D.won) return;                             // you killed him: he stays dead
  D.boss = bossEntity(); D.boss.alpha = 0; D.boss.rise = 0; bossStart(D.boss, 'idle'); D.boss.state = 'appear';
  Sfx.bossMusic(true);
  enemies.push(D.boss); D.phase = 'fight';
  reaperSpawnAdds();                             // Hard: his servants again
}
function bossDebris(dt, k) {                     // stones and dust fall from the roof of the cave
  if (Math.random() < dt * 30 * k) addPart({ k: 'px', x: rand(cam.x + 200, cam.x + VIEW_W), y: cam.y + rand(-10, 30), vx: rand(-20, 20), vy: rand(60, 220), g: 1100, life: rand(0.8, 1.3), max: 1.3, color: Math.random() < 0.6 ? '#4a3f45' : '#7a6a66', s: Math.random() < 0.4 ? 3 : 2, seed: (Math.random() * 100) | 0 });
  if (Math.random() < dt * 6 * k) addPart({ k: 'dust', x: rand(cam.x + 220, cam.x + VIEW_W), y: MAP.ground - rand(0, 6), vx: rand(-40, 40), vy: -rand(10, 40), g: -10, life: rand(0.6, 1.1), max: 1.1, r: rand(8, 16), color: '120,105,110' });
  if (Math.random() < dt * 4 * k) bloodDrop(rand(cam.x + 200, cam.x + VIEW_W), cam.y + rand(-10, 20), rand(-10, 10), rand(60, 200), 2);   // blood drips from the roof
}

// ---- his moves ----
function bossStart(e, s) { e.state = s; e.t = 0; e.laughed = false; e.fx1 = e.fx2 = 0; e.hitSet = null; if (REAPER_MOVES[s] && e.anim === s) e.animT = 0; bossSetAnim(e, s === 'appear' || s === 'rise' ? 'idle' : s === 'jumpAir' ? 'jumpUp' : s); }
function bossSetAnim(e, a) {                     // a new animation: it blends in from the pose he had (no jump between two pictures)
  if (a === e.anim) return;
  e.blend = 0;
  if (e.anim && BOSS_SPRITES[e.anim] && BOSS_SOFT[e.anim] && BOSS_SOFT[a]) { const fi = bossFrameInfo(e.anim, e.animT); e.prevAnim = e.anim; e.prevF = fi.u > 0.5 ? fi.f1 : fi.f0; e.blend = 0.12; }
  e.anim = a; e.animT = 0;
}
const bossCx = e => e.x + e.w / 2;
function bossTX(e) { return NET.on && NET.host ? netNearestX(bossCx(e)) : pcx(); }   // multiplayer: the nearest player (js/08f-net.js)
function bossFacePlayer(e) { const d = bossTX(e) - bossCx(e); if (Math.abs(d) > 10) e.face = d > 0 ? 1 : -1; }
function bossClampX(x) { return clamp(x, BOSS.arena[0], Math.min(BOSS.arena[1], (MAP.w || WORLD_W) - 20)); }
function bossThink(e) {                          // what next?
  const dx = bossTX(e) - bossCx(e), dist = Math.abs(dx), r = Math.random();
  if (bossDir.phase === 'fight' && reaperChoose(e, dist)) return;     // an attack (js/07e-reaper.js)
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
  bossFxLaugh(e);
}
function updateBoss(e, dt) {                     // from updateEnemy (js/07-actors.js)
  e.t += dt; e.animT += dt; e.blend = Math.max(0, (e.blend || 0) - dt);
  if (e.dead) { bossDeadTick(e, dt); return; }   // he sinks back into his blood (js/07e-reaper.js)
  e.flash = Math.max(0, e.flash - dt); e.showHp = Math.max(0, e.showHp - dt); e.laughCd -= dt;
  reaperClock(e, dt);
  if (e.hpGhost > e.hp) e.hpGhost = Math.max(e.hp, e.hpGhost - e.maxHp * 0.25 * dt); else e.hpGhost = e.hp;
  if (e.scare > 0) { e.scare -= dt; if (e.scare > 0.42 || (e.scare < 0.3 && e.scare > 0.24)) G.flash = Math.max(G.flash, 0.22); }
  const ground = MAP.ground;
  if (REAPER_MOVES[e.state]) bossAttackTick(e, dt);   // melee, heavy, slash, spikes, ult (js/07e-reaper.js)
  switch (e.state) {
    case 'rise': e.anim = 'idle'; break;
    case 'appear': e.alpha = Math.min(1, e.t / 0.6); if (!e.appeared) { e.appeared = true; vfx('bossPortal', bossCx(e), ground + 4, { scale: 3, back: true }); } if (e.t >= 0.6) { bossStart(e, 'idle'); e.next = 1; } break;
    case 'idle': {
      bossFacePlayer(e);
      const dx = bossTX(e) - bossCx(e), dist = Math.abs(dx), dir = sign(dx) || 1;
      const want = dist > 170 ? dir * REAPER.walk * RB().walk : dist < 70 ? -dir * 60 : 0;   // he walks at you, slowly (js/07e-reaper.js)
      e.vx = approach(e.vx, want, 300 * dt);
      e.next -= dt;
      if (!G.cutscene && e.next <= 0) { e.next = rand(BOSS.think[0], BOSS.think[1]) * RB().think; bossThink(e); }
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
      if (Math.random() < 0.8) { const a = rand(0, TAU), r = rand(60, 120); addPart({ k: 'px', x: bossCx(e) + Math.cos(a) * r, y: e.y + 60 + Math.sin(a) * r, vx: -Math.cos(a) * r * 3, vy: -Math.sin(a) * r * 3, g: 0, life: 0.3, max: 0.3, color: Math.random() < 0.5 ? '#ff3248' : '#9a0a1e', s: 2, seed: (Math.random() * 100) | 0 }); }   // the blood gathers into him
      if (e.t >= 0.38) { bossStart(e, 'dash'); bossFxDash(e); }
      break;
    }
    case 'dash': {
      e.vx = e.face * BOSS.dashSpeed;
      e.trailT -= dt;
      if (e.trailT <= 0) { e.trailT = 0.035; e.trail.push({ anim: 'dash', f: Math.floor(e.animT * BOSS_SPRITES.dash.fps) % 4, x: bossCx(e), y: e.y + e.h, face: e.face, life: 0.3 }); }
      bossDashBlood(e, dt);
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
        bossStart(e, 'jumpAir'); bossFxJump(e);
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
        bossStart(e, 'jumpLand'); bossFxLand(e);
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
  if (Math.random() < dt * 10 * e.alpha) addPart({ k: 'px', x: bossCx(e) + rand(-60, 60), y: e.y + rand(20, e.h), vx: rand(-10, 10), vy: -rand(30, 80), g: -10, life: rand(0.6, 1.1), max: 1.1, color: Math.random() < 0.6 ? '#ff3248' : '#7a0a18', s: 1, seed: (Math.random() * 100) | 0 });   // red embers
  if (e.alpha > 0.5 && e.state !== 'jumpAir') {                       // blood drips from his blade and his rags
    const cx = bossCx(e), feet = e.y + e.h, k = BOSS.blood.drips * dt;
    if (Math.random() < k * 0.55) bloodDrop(cx + e.face * rand(70, 92), feet - rand(30, 60), rand(-6, 6), rand(0, 40), 2);   // the blade in his hand (in front of him)
    if (Math.random() < k * 0.45) bloodDrop(cx + rand(-55, 55), feet - rand(20, 90), rand(-10, 10), rand(0, 30), Math.random() < 0.3 ? 3 : 2);
    if (Math.random() < dt * 0.5) bloodPool(cx + rand(-50, 50), rand(8, 16));
  }
}
function bossDashBlood(e, dt) {                  // he runs: blood sprays behind him and smears the floor
  const cx = bossCx(e), g = MAP.ground;
  if (Math.random() < dt * 40) bloodDrop(cx - e.face * rand(20, 60), g - rand(30, 140), -e.face * rand(80, 260), -rand(0, 120), Math.random() < 0.4 ? 3 : 2);
  if (Math.random() < dt * 14) bloodPool(cx - e.face * rand(10, 40), rand(10, 20));
  if (Math.random() < 0.5) addPart({ k: 'dust', x: cx - e.face * 40, y: g - 2, vx: -e.face * rand(40, 120), vy: -rand(10, 40), g: -10, life: 0.5, max: 0.5, r: rand(8, 14), color: '110,10,24' });
}
function bossHurt(e, dmg, kx, heavy, magic) {    // from hitEnemy: he feels it, but he does not flinch
  const floor = BOSS.canDie ? 0 : 1;
  e.hp = Math.max(floor, e.hp - dmg); e.flash = 0.12; e.showHp = 3;
  const ex = bossCx(e), ey = e.y + e.h * 0.45;
  floatText(ex + rand(-20, 20), e.y - 10, String(dmg), magic ? '#c9a8ff' : heavy ? '#ffe9c2' : '#f2efe6', heavy ? 24 : 18);
  pixelBurst(ex, ey, heavy ? 14 : 8, 380, BLOOD_COL, 900, sign(kx) || player.face);
  bossBleed(e, ex, ey, sign(kx) || player.face, heavy);
  fxHit(e, ex, ey, sign(kx) || player.face, heavy, magic);
  Sfx.hit(heavy, panOf(ex)); Sfx.bossHit(panOf(ex));
  e.inner = Math.max(e.inner, 0.18);
  if (e.hp <= 0) bossDie(e);                     // js/07e-reaper.js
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
  if (f0 === f1 || !BOSS_SOFT[name]) return { f0, f1, u: 0 };       // fast moves: one clean picture at a time (no double image)
  return { f0, f1, u: smooth(clamp((u - 0.72) / 0.28, 0, 1)) };     // slow ones melt into the next picture only at the very end
}
const BOSS_SOFT = { idle: 1, laugh: 1 };          // the animations that melt from picture to picture
function bossPose(e) {                           // squash, stretch, lean, shiver and ripple for what he is doing now
  const T = G.time, t = e.t, br = Math.sin(T * 2.4);
  const o = { sx: 1 - 0.012 * br, sy: 1 + 0.02 * br, rot: 0, jx: 0, wave: 3, trail: 0 };
  if (REAPER_MOVES[e.state]) { o.sx = o.sy = 1; o.wave = 0; return o; }   // his attacks: the pictures as drawn, nothing bends the blade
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
function drawBossSprite(name, f, cx, feet, face, alpha, mode, pose, over) {   // over: a canvas with this one frame painted another way (red)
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
  const top = -BOSS.faceToFeet * k - s.ay * k, x0 = -s.ax * k, img = over || s.img, sx0 = over ? 0 : f * s.w;
  if (!P.wave && !P.trail) ctx.drawImage(img, sx0, 0, s.w, s.h, x0, top, s.w * k, s.h * k);
  else {
    const bh = Math.ceil(s.h / BOSS_STRIPS);
    for (let i = 0; i < BOSS_STRIPS; i++) {
      const y = i * bh, h = Math.min(bh, s.h - y);
      if (h <= 0) break;
      const foot = s.ay + BOSS.faceToFeet, rel = clamp((y + h / 2 - s.ay - 30) / (foot - s.ay - 30), 0, 1);
      const w = Math.pow(rel, 1.4) * (1 - 0.8 * smooth(clamp((rel - 0.8) / 0.2, 0, 1)));   // the head stays still, the rags move most, the feet stay on the floor
      const off = (Math.sin(T * 3.1 + i * 0.55) * P.wave - P.trail) * w;
      ctx.drawImage(img, sx0, y, s.w, h, Math.round((x0 + off) * 2) / 2, top + y * k, s.w * k, h * k + 0.6);
    }
  }
  ctx.restore();
  ctx.imageSmoothingEnabled = true;
}
function drawBoss(e) {                            // from drawEnemy (js/08-draw.js)
  if (e.alpha <= 0.01) return;
  const T = G.time, cx = bossCx(e), life = e.dead ? clamp(1 - e.deadT / 0.8, 0, 1) : 1;   // life: his glow dies with him
  const bob = e.state === 'jumpAir' ? 0 : Math.sin(T * 2.3) * BOSS.hover - BOSS.hover;
  const feet = e.y + e.h + bob + e.rise * 140;
  const pose = bossPose(e);
  // the blood vortex on the ground under him: red drops turning
  const ga = e.alpha * life * clamp(1 - (MAP.ground - (e.y + e.h)) / 200, 0, 1);
  if (ga > 0.02) {
    ctx.globalAlpha = ga * 0.85;
    for (let i = 0; i < 32; i++) {
      const a = T * 1.4 + i * TAU / 32, r = 70 + 10 * Math.sin(T * 3 + i);
      const x = Math.round((cx + Math.cos(a) * r) / 2) * 2, y = Math.round((MAP.ground - 2 + Math.sin(a) * 10) / 2) * 2;
      ctx.fillStyle = i % 3 ? '#9a0a1e' : '#ff3248'; ctx.fillRect(x, y, i % 4 ? 2 : 4, 2);
    }
    ctx.globalAlpha = 1;
  }
  // a red aura around him, and his eyes in the hood
  glow(cx, feet - 120 * BOSS.scale, 150, '200,12,36', (0.16 + 0.07 * Math.sin(T * 2.6)) * e.alpha * life);
  glow(cx + e.face * 8, feet - 222 * BOSS.scale, 26, '255,40,60', (0.35 + 0.25 * Math.sin(T * 7)) * e.alpha * life);
  if (e.rise > 0) { ctx.save(); ctx.beginPath(); ctx.rect(cx - 400, MAP.ground - 1200, 800, 1200 + 4); ctx.clip(); }   // he rises out of the pool of blood: nothing under the floor shows
  // after-images of a dash or a jump
  for (const g of e.trail) { const red = bossTinted(g.anim, g.f, '#5a0610'); if (red) drawBossSprite(g.anim, g.f, g.x, g.y, g.face, (g.life / 0.3) * 0.2 * e.alpha, null, { sx: 1, sy: 1, rot: 0, jx: 0, wave: 0, trail: 0 }, red); }   // blood-red after-images
  // the picture: the last pose melting away, this frame, and the next frame coming in
  const fi = bossFrameInfo(e.anim, e.animT);
  const bl = e.blend > 0 && e.prevAnim ? e.blend / 0.12 : 0;
  if (bl > 0) drawBossSprite(e.prevAnim, e.prevF, cx, feet, e.face, e.alpha * bl, null, pose);
  drawBossSprite(e.anim, fi.f0, cx, feet, e.face, e.alpha * (bl > 0 ? 1 - bl * 0.5 : 1), null, pose);
  if (fi.u > 0.02) drawBossSprite(e.anim, fi.f1, cx, feet, e.face, e.alpha * fi.u, null, pose);
  // the blood inside him: a red glow that breathes, a pulse now and then, white when he is hit
  const breath = 0.05 + 0.035 * Math.sin(T * 3.1);
  const pulse = e.inner > 0 ? Math.sin(Math.PI * (1 - e.inner / 0.32)) * 0.2 : 0;
  const ff = fi.u > 0.5 ? fi.f1 : fi.f0;
  const red = bossTinted(e.anim, ff, '#c0102a');
  if (red) drawBossSprite(e.anim, ff, cx, feet, e.face, (breath + pulse) * e.alpha * life, 'lighter', pose, red);
  if (e.flash > 0) drawBossSprite(e.anim, ff, cx, feet, e.face, 0.8 * e.alpha, 'lighter', pose);
  // veins of blood running through his rags
  ctx.globalCompositeOperation = 'lighter';
  for (const c of e.cracks) {
    const cells = [];
    for (let i = 0; i < c.pts.length - 1; i++) { const [x0, y0] = c.pts[i], [x1, y1] = c.pts[i + 1], n = 6; for (let k = 0; k <= n; k++) cells.push(snap(lerp(x0, x1, k / n)), snap(lerp(y0, y1, k / n) + bob)); }
    ctx.globalAlpha = e.alpha * life; fillCells(cells, '#ff2a40', PX);
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  if (e.rise > 0) {                              // the surface of the pool he comes out of
    ctx.restore();
    ctx.globalAlpha = e.alpha;
    ctx.fillStyle = '#5e0612'; ctx.beginPath(); ctx.ellipse(cx, MAP.ground + 1, 95, 12, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#d0122c'; ctx.beginPath(); ctx.ellipse(cx, MAP.ground, 70 + 6 * Math.sin(T * 8), 5, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  }
}
const bossTintCv = document.createElement('canvas'), bossTintCtx = bossTintCv.getContext('2d');
function bossTinted(name, f, color) {            // one frame painted in one colour (his blood glow)
  const s = BOSS_SPRITES[name];
  if (!s || !s.ready) return null;
  if (bossTintCv.width !== s.w || bossTintCv.height !== s.h) { bossTintCv.width = s.w; bossTintCv.height = s.h; }
  const g = bossTintCtx;
  g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, s.w, s.h);
  g.drawImage(s.img, f * s.w, 0, s.w, s.h, 0, 0, s.w, s.h);
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = color; g.fillRect(0, 0, s.w, s.h);
  g.globalCompositeOperation = 'source-over';
  return bossTintCv;
}

// ---- on the screen (not in the world): black bands, his name, his health bar ----
function drawBossScreen() {
  const D = bossDir, lb = G.letterbox || 0;
  if (BLOOD.red > 0.01 && MAP.name === BOSS.map) {   // the hall pulses red (his entrance, his laugh, a heavy blow)
    const gr = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 200, VIEW_W / 2, VIEW_H / 2, 760);
    gr.addColorStop(0, `rgba(120,0,16,${0.12 * BLOOD.red})`); gr.addColorStop(1, `rgba(150,0,20,${0.55 * BLOOD.red})`);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (lb > 0.01) { const h = ev(56 * smooth(lb)); hr(0, 0, VIEW_W, h, '#000000'); hr(0, VIEW_H - h, VIEW_W, h, '#000000'); }
  if (D.title > 0.01) {                          // his name, big, letter after letter
    ctx.save(); ctx.globalAlpha = D.title;
    const n = Math.ceil(BOSS.name.length * D.letter), text = BOSS.name.slice(0, n);
    for (let i = 0; i < 6; i++) { ctx.globalAlpha = D.title * 0.12 * (i + 1); hr(0, VIEW_H - 250 + i * 8, VIEW_W, 8, '#000000'); hr(0, VIEW_H - 74 - (i + 1) * 8, VIEW_W, 8, '#000000'); }   // a dark band behind it, in steps
    ctx.globalAlpha = D.title * 0.75; hr(0, VIEW_H - 202, VIEW_W, 80, '#000000'); ctx.globalAlpha = D.title;
    setFont(700, 92, F_DISPLAY, 18); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';   // his name, written in blood
    const by = VIEW_H - 124;
    ctx.fillStyle = '#000000'; ctx.fillText(text, VIEW_W / 2 + 6, by + 6);
    const gr = ctx.createLinearGradient(0, by - 70, 0, by + 4);
    gr.addColorStop(0, '#ff5a6a'); gr.addColorStop(0.35, '#d0122c'); gr.addColorStop(0.75, '#8a0a1c'); gr.addColorStop(1, '#4a0610');
    ctx.fillStyle = gr; ctx.fillText(text, VIEW_W / 2, by);
    const tw = ctx.measureText(BOSS.name).width, L = VIEW_W / 2 - tw / 2, R = L + tw * D.letter;
    const R0 = mulberry32(7);                    // the blood runs down from the letters
    for (let i = 0; i < 13; i++) {
      const x = Math.round((L + (i + 0.2 + R0() * 0.6) * tw / 13) / 2) * 2, len = Math.round((8 + R0() * 40) * clamp((D.t - 0.7 - R0() * 0.8) / 1.6, 0, 1)), w = R0() < 0.4 ? 6 : 4;
      if (x > R || len < 2) continue;
      hr(x, by - 6, w, len, '#8a0a1c'); hr(x + 2, by - 6, 2, len, '#c0102a');
      hr(x - 2, by - 6 + len, w + 4, 6, '#8a0a1c'); hr(x, by - 6 + len + 6, w, 2, '#5e0612'); hr(x, by - 6 + len, 2, 2, '#ff5a6a');   // the round drop at its end
    }
    const w = ev(380 * D.letter);
    hr(VIEW_W / 2 - w, VIEW_H - 92, w * 2, 2, '#9a0a1e');
    hr(VIEW_W / 2 - 4, VIEW_H - 96, 8, 2, '#ff3248'); hr(VIEW_W / 2 - 2, VIEW_H - 98, 4, 6, '#ff3248');
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.restore();
  }
  const e = D.boss;
  if ((D.phase === 'fight' || D.phase === 'won') && e && D.bar > 0) {   // the big health bar, at the top of the screen
    const W = 640, x = ev(VIEW_W / 2 - W / 2), y = 96, a = D.bar;
    ctx.save(); ctx.globalAlpha = Math.min(1, a * 1.5);
    pxText(BOSS.name, x + 4, y - 6, '#ff5a6a', 16, 700, 'left', 6);
    const pal = ['#3e0409', '#8a0a1c', '#d0122c', '#ff5a6a'];
    const fill = Math.min(a, e.hp / e.maxHp), ghost = Math.min(a, e.hpGhost / e.maxHp);
    const b = pxBar(x, y, W, 22, fill, ghost, pal, 0, G.time);
    for (let i = 1; i < 10; i++) hr(b.ix + ev(b.iw * i / 10) - 2, b.iy + b.ih - 4, 2, 4, HC.ink);
    for (const ox of [x - 10, x + W + 2]) {      // a small diamond at each end
      hr(ox + 2, y + 6, 4, 2, HC.ink); hr(ox, y + 8, 8, 6, HC.ink); hr(ox + 2, y + 14, 4, 2, HC.ink);
      hr(ox + 2, y + 8, 4, 6, '#9a0a1e'); hr(ox + 2, y + 8, 2, 2, '#ff5a6a');
    }
    ctx.restore();
  }
}
