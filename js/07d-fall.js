'use strict';
// ---------------------------------------------------------------------
// 7d. THE FALL  (from the cave down to the hall of ORIOS)
//    Walk to the middle of the cave: the ground shakes, cracks run along
//    the stone, and the floor gives way under the hero. He cries out
//    ("Aaaaaa") and loses his sword(s), the view follows him down through
//    the abyss (assets/map/abyss.png), and he crashes into ORIOS's hall
//    (assets/map/lair.png). He lies there, dizzy, gets up and takes his
//    sword(s) again. Two seconds later ORIOS comes (js/07c-boss.js).
//    The keys wait during the whole scene. Every number is in FALL.
//    The animations are cut from your sheets by tools/fall_cut.py.
// ---------------------------------------------------------------------
const FALL = {
  map: 'cave', x: 660,          // in the cave, when the middle of the hero reaches this x, the ground breaks
  to: 'lair',                   // the map at the bottom (js/03-level.js)
  landX: 420,                   // where he crashes in the hall
  rumble: 1.7,                  // seconds of shaking and cracking before the floor gives way
  drop: 1.05,                   // seconds from the break until the cave is dark (he falls out of sight)
  abyss: 3.4,                   // seconds of the fall through the abyss
  holeW: 270,                   // how wide the hole in the cave floor is
  speed: 2300,                  // how fast he comes down into the hall (pixels per second)
  lieHold: 0.35,                // he stays down a moment longer after his "dizzy" animation
  zoom: 1.28,                   // how close the view goes while the cave shakes
  abyssSize: 1.5,               // in the abyss the view is closer: the hero is drawn this much bigger
};
// where his sword(s) fall in the hall (from his feet, in the pixels of his fall pictures: tools/fall_data.json)
//   guard = where the blade starts, tip = its end, until = the frame of an animation where he has it in his hand again
const FALL_SWORDS = {
  alexander: [{ kind: 'violet', len: 46, guard: [-3.5, -20.7], tip: [41.5, -9.6], land: 0.5, until: ['fallImpact', 6] }],   // lies under him from his crash on
  alex: [
    { kind: 'violet', len: 44, guard: [14, -4], tip: [50, -2], land: 0.3, until: ['fallGetUp', 5] },       // he picks it up when he kneels
    { kind: 'steel', len: 44, guard: [-16, -5], tip: [-52, -1], land: 0.5, until: ['fallGetUp', 6] },     // and the other one when he stands up
  ],
};

const ABYSS = { img: null, ok: false };
function loadFall() {                            // the picture of the abyss (the maps load their own pictures)
  const src = 'assets/map/abyss.png', done = trackAsset(src);
  ABYSS.img = new Image();
  ABYSS.img.onload = () => { ABYSS.ok = true; done(true); };
  ABYSS.img.onerror = () => done(false);
  ABYSS.img.src = src;
}

const fall = { phase: 'none', t: 0, anim: 'idle', hx: 0, open: 0, cracks: [], rocks: [], swords: [], fx: [], crater: null, cut: 0, ghosts: [] };
function fallBusy() { return fall.phase !== 'none' && fall.phase !== 'done'; }
function fallReset() {                           // a new game, or the main menu
  if (player.state === 'fallScene') setState('normal');
  fall.phase = 'none'; fall.t = 0; fall.anim = 'idle'; fall.open = 0; fall.cut = 0;
  fall.cracks = []; fall.rocks = []; fall.swords = []; fall.fx = []; fall.crater = null; fall.ghosts = []; fall.edge = null;
}
function fallSprite(name) {                      // the animation, or the nearest one that is there if your pictures are missing
  if (spriteReady(name)) return name;
  const near = { fallStart: 'fall', fallSpin: 'fall', fallLoop: 'fall', fallImpact: 'hurt', fallLie: 'dead', fallGetUp: 'idle' }[name];
  return near && spriteReady(near) ? near : name;
}
function fallLen(name) {                         // how long an animation plays (seconds)
  const s = SPRITES[name];
  return s && s.fps ? (s.frames || 1) / s.fps : 0.5;
}
function fallFrame() { const s = SPRITES[player.anim]; return s ? spriteFrame(s, player.animT) : 0; }
function fallSay(phase) { fall.phase = phase; fall.t = 0; }
function fallScale() { const s = SPRITES[player.anim]; return SPRITE_SCALE * (s && s.scale || 1); }

// ---- the hero during the scene (called by updatePlayer instead of the usual moves) ----
function fallPlayerStep(dt) {
  const p = player, a = fallSprite(fall.anim);
  p.vx = 0;
  if (a !== p.anim) { p.anim = a; p.animT = 0; } else p.animT += dt;
}
function fallPlay(name) { fall.anim = name; }

// ---- every step (js/09-main.js) ----
function fallUpdate(dt) {
  if (G.mode !== 'play') return;
  const p = player;
  if (fall.phase === 'none') {
    if (MAP.name === FALL.to) { fall.phase = 'done'; return; }        // already down there (for example after a restart of the hall)
    if (MAP.name === FALL.map && !G.travel && !G.introLock) {
      if (NET.on) netFallCheck();                // multiplayer: the leader breaks the ground for everybody (js/08f-net.js)
      else if (p.state === 'normal' && p.onGround && pcx() >= FALL.x) fallBegin();
    }
    return;
  }
  fall.t += dt;
  fallUpdateBits(dt);
  const T = fall.t;
  switch (fall.phase) {
    case 'rumble': {                             // the cave shakes, the cracks run, he looks around
      addShake(2 + 7 * clamp(T / FALL.rumble, 0, 1));
      G.letterbox = Math.min(1, T / 0.5);
      G.zoomAt = T > 0.25 ? { x: fall.hx, y: p.y + p.h * 0.35, z: FALL.zoom } : null;
      fallDebris(dt, 0.6 + T / FALL.rumble);
      p.face = Math.floor(T / 0.45) % 2 ? -fall.face : fall.face;      // he looks left and right
      if (T > 0.3 && !fall.said) { fall.said = true; floatText(pcx(), p.y - 30, '?!', '#e9dcff', 22); }
      for (const at of [0.35, 0.8, 1.15, 1.45]) if (T >= at && fall.cut < at) {      // a crack: a dry sound and a puff of stone dust
        const cx = fall.hx + rand(-150, 150);
        Sfx.fallCrack(panOf(cx));
        for (let i = 0; i < 5; i++) addPart({ k: 'dust', x: cx + rand(-14, 14), y: MAP.ground - rand(0, 4), vx: rand(-40, 40), vy: -rand(20, 60), g: -10, life: rand(0.6, 1), max: 1, r: rand(8, 14), color: '70,58,82' });
        pixelBurst(cx, MAP.ground - 2, 8, 220, ['#2a2230', '#5a4a66'], 900);
      }
      fall.cut = T;
      if (T >= FALL.rumble) fallBreak();
      break;
    }
    case 'drop': {                               // the floor gives way: he falls into the dark
      fall.open = smooth(clamp(T / 0.22, 0, 1));
      G.letterbox = Math.max(0, 1 - T / 0.2);                              // the black bars go away: the hole must be seen
      G.zoomAt = { x: fall.hx, y: MAP.ground - 40, z: 1.3 };
      addShake(T < 0.4 ? 14 : 6);
      p.vy += 1900 * dt; p.y += p.vy * dt;
      if (fall.anim === 'fallStart' && p.animT >= fallLen(p.anim)) fallLetGo();
      if (fall.anim === 'fallSpin' && p.animT >= fallLen(p.anim)) fallPlay('fallLoop');
      if (T > 0.12 && !fall.cried) { fall.cried = true; Sfx.fallScream(HERO.id === 'alex' ? 1 : 0); }
      if (Math.random() < dt * 40) fallRock(fall.hx + rand(-FALL.holeW / 2, FALL.holeW / 2), MAP.ground + rand(-4, 8), rand(-60, 60), rand(-60, 80), rand(4, 11));
      G.fade = Math.max(G.fade, smooth(clamp((T - (FALL.drop - 0.38)) / 0.38, 0, 1)));
      if (T >= FALL.drop) { fallSay('abyss'); G.fade = 1; G.zoomAt = null; G.letterbox = 1; Sfx.fallWind(); fall.fx = []; fall.rocks = []; }
      break;
    }
    case 'abyss': {                              // the long fall (drawn by fallRender)
      if (fall.anim !== 'fallLoop' && p.animT >= fallLen(p.anim)) fallPlay(fall.anim === 'fallStart' ? 'fallSpin' : 'fallLoop');
      G.fade = Math.max(0, 1 - T / 0.35);
      fallAbyssFx(dt);
      if (T >= FALL.abyss - 0.12) G.flash = Math.max(G.flash, 0.95);
      if (T >= FALL.abyss) fallArrive();
      break;
    }
    case 'land': {                               // he comes down from the top of the hall
      p.y += FALL.speed * dt;
      if (Math.random() < dt * 60) fall.ghosts.push({ x: pcx(), y: pfeet(), a: 0.35, t: p.animT, anim: p.anim });
      if (pfeet() >= MAP.ground) fallCrash();
      break;
    }
    case 'impact': {
      if (p.animT >= fallLen(p.anim) && p.anim === fall.anim) { fallSay('lie'); fallPlay('fallLie'); }
      break;
    }
    case 'lie': {
      if (T >= fallLen('fallLie') + FALL.lieHold) { fallSay('getup'); fallPlay('fallGetUp'); }
      break;
    }
    case 'getup': {
      if (T > 0.05 && p.anim === fall.anim && p.animT >= fallLen(p.anim)) fallEnd();
      break;
    }
    case 'done': {                               // the black bars leave until ORIOS brings them back
      if (MAP.name === FALL.to && (bossDir.phase === 'none' || bossDir.phase === 'wait')) G.letterbox = Math.max(0, (G.letterbox || 0) - dt * 1.5);
      break;
    }
  }
}
function fallBegin(hx) {                         // the middle of the cave: the scene starts (hx: where the hole opens, given by the leader in multiplayer)
  const p = player;
  fallReset();
  fallSay('rumble');
  fall.hx = hx !== undefined ? hx : clamp(pcx(), FALL.holeW / 2 + 200, (MAP.w || VIEW_W) - FALL.holeW / 2 - 20);
  if (NET.on) {                                  // everybody stands over the hole, about 1 m apart
    p.x = fall.hx + fallOffset() - p.w / 2; p.y = MAP.ground - p.h; p.onGround = true;
    if (p.state === 'dead') p.hp = Math.max(1, Math.round(CFG.maxHp * 0.3));
  }
  fall.face = p.face || 1; fall.said = false; fall.cried = false;
  setState('fallScene'); p.vx = p.vy = 0; endCombo(); fallPlay('idle');
  p.invuln = 99;                                 // nothing can hurt him during the scene
  G.cutscene = true;
  Sfx.fallRumble();
  fall.cracks = fallMakeCracks(fall.hx, MAP.ground);
}
function fallBreak() {                           // the floor gives way
  const p = player;
  fallSay('drop');
  p.face = fall.face; p.vy = -240;               // the shock lifts him a little
  fallPlay('fallStart');
  Sfx.fallBreak(); G.flash = Math.max(G.flash, 0.35); addShake(24);
  const x0 = fall.hx, y0 = MAP.ground;
  for (let i = 0; i < 26; i++) fallRock(x0 + rand(-FALL.holeW / 2, FALL.holeW / 2), y0 + rand(-6, 10), rand(-140, 140), rand(-320, 40), rand(4, 14));
  for (let i = 0; i < 18; i++) addPart({ k: 'dust', x: x0 + rand(-FALL.holeW * 0.6, FALL.holeW * 0.6), y: y0 - rand(0, 10), vx: rand(-90, 90), vy: -rand(30, 110), g: -10, life: rand(0.8, 1.4), max: 1.4, r: rand(14, 26), color: '70,58,82' });
  vfx('fallRing', x0, y0 - 6, { scale: 3, alpha: 0.7 });
  pixelBurst(x0, y0, 30, 420, ['#2a2230', '#5a4a66', '#8a7a96'], 900);
}
function fallLetGo() {                           // the sword(s) leave his hands
  const p = player;
  fallPlay('fallSpin');
  fall.swords = (FALL_SWORDS[HERO.id] || FALL_SWORDS.alexander).map((d, i) => ({
    d, mode: 'fly', x: pcx() + (i ? -1 : 1) * 26, y: p.y + 30, vx: (i ? -1 : 1) * rand(110, 170), vy: -rand(380, 460),
    ang: rand(0, TAU), va: (i ? -1 : 1) * rand(9, 12), hide: false, side: i ? -1 : 1,
  }));
}
function fallArrive() {                          // the bottom: ORIOS's hall
  const p = player;
  arriveAt(FALL.to);                             // the new map (this also resets the boss: he comes later)
  fallSay('land');
  setState('fallScene'); fallPlay('fallLoop');
  p.face = 1; p.invuln = 99; p.onGround = false;
  const landX = FALL.landX + fallOffset();       // multiplayer: side by side, about 1 m apart
  p.x = landX - p.w / 2; p.y = -300 - p.h;       // high above the top of the screen
  p.spawnX = landX; p.safeX = p.x;
  G.cutscene = true; G.letterbox = 1; G.flash = Math.max(G.flash, 0.9); G.fade = 0;
  fall.rocks = []; fall.fx = []; fall.ghosts = [];
  const sc = SPRITE_SCALE * ((SPRITES.fallImpact && SPRITES.fallImpact.scale) || 1);
  for (const s of fall.swords) {                 // the swords fall after him and land where his pictures need them
    const gx = landX + s.d.guard[0] * sc, gy = MAP.ground + s.d.guard[1] * sc;
    const tx = landX + s.d.tip[0] * sc, ty = MAP.ground + s.d.tip[1] * sc;
    s.mode = 'path'; s.t = 0; s.t1 = (MAP.ground + 300) / FALL.speed + s.d.land; s.hide = false;   // he needs this long to reach the stone, then land = seconds after his crash
    s.x0 = gx + s.side * 90; s.y0 = -160; s.x1 = gx; s.y1 = gy; s.a1 = Math.atan2(ty - gy, tx - gx); s.a0 = s.a1 + s.side * TAU * 3;
    s.x = s.x0; s.y = s.y0; s.ang = s.a0;
  }
}
function fallCrash() {                           // he hits the stone
  const p = player, x = pcx(), y = MAP.ground;
  p.y = y - p.h; p.vy = 0; p.onGround = true;
  fallSay('impact'); fallPlay('fallImpact');
  Sfx.fallImpact();
  addShake(30); G.flash = Math.max(G.flash, 0.45); G.hitstop = 0.06;
  vfx('fallCrater', x, y + 4, { scale: 3, back: true, alpha: 0.35 });
  vfx('fallRing', x, y - 10, { scale: 3 });
  vfx('fallBoom', x, y - 30, { scale: 2.2, alpha: 0.85 });                          // the dark power of the fall bursts out
  addWave(x, y - 2, 20, 680, 0.6, [PAL.black, '#3a2f4a', '#9a7ad8'], { thick: 4, spike: 8, squash: 0.16 });
  pixelBurst(x, y - 10, 44, 560, ['#2a2230', '#5a4a66', '#b48cff'], 900);
  for (let i = 0; i < 18; i++) fallRock(x + rand(-40, 40), y - rand(0, 20), rand(-380, 380), -rand(200, 620), rand(3, 9));
  for (let i = 0; i < 22; i++) addPart({ k: 'dust', x: x + rand(-70, 70), y: y - rand(0, 12), vx: rand(-260, 260), vy: -rand(20, 120), g: -10, life: rand(0.9, 1.6), max: 1.6, r: rand(14, 30), color: '70,58,82' });
  fall.crater = { x, y, cracks: fallMakeCracks(x, y, true) };
  fall.ghosts = [];
}
function fallEnd() {                             // he stands again: the keys work, ORIOS comes 2 s later (BOSS.spawnDelay)
  const p = player;
  fallSay('done');
  fall.swords = [];
  setState('normal'); p.invuln = 0.6; p.onGround = true; p.anim = 'idle'; p.animT = 0;
  G.cutscene = false; G.zoomAt = null; refreshDown();
}

// ---- small things: cracks, falling stones, swords, the effects of the abyss ----
function fallMakeCracks(x0, y0, round) {         // lines along the stone, from the middle outwards
  const out = [];
  for (const side of [-1, 1]) for (let n = 0; n < (round ? 2 : 1); n++) {
    const pts = [[x0 + side * rand(0, 8), y0 + (round ? rand(-2, 4) : 1)]];
    const len = round ? rand(70, 130) : FALL.holeW / 2 + rand(150, 200);
    let x = pts[0][0], y = pts[0][1], L = 0;
    while (L < len) {
      const dx = rand(10, 20), dy = round ? rand(-5, 6) : rand(-4, 6);
      x += side * dx; y = clamp(y + dy, y0 - (round ? 14 : 0), y0 + (round ? 26 : 30)); L += dx;   // in the cave: along the front of the walkway
      pts.push([x, y]);
      if (Math.random() < 0.3) {                 // a small branch
        const b = [[x, y]]; let bx = x, by = y;
        for (let k = 0; k < 3; k++) { bx += side * rand(4, 10); by += round ? rand(-6, 8) : rand(6, 16); b.push([bx, by]); }
        out.push({ pts: b, at: L / len, w: 1 });
      }
    }
    out.push({ pts, at: 0, w: round ? 2 : 3 });
  }
  return out;
}
function fallDebris(dt, k) {                     // stones and dust fall from the roof of the cave while it shakes
  if (Math.random() < dt * 26 * k) addPart({ k: 'px', x: rand(cam.x + 200, cam.x + VIEW_W), y: cam.y + rand(-10, 30), vx: rand(-20, 20), vy: rand(60, 220), g: 1100, life: rand(0.8, 1.3), max: 1.3, color: Math.random() < 0.6 ? '#4a3f45' : '#7a6a66', s: Math.random() < 0.4 ? 3 : 2, seed: (Math.random() * 100) | 0 });
  if (Math.random() < dt * 3 * k) fallRock(rand(cam.x + 220, cam.x + VIEW_W - 40), cam.y - 10, rand(-20, 20), rand(40, 160), rand(3, 7));
}
function fallRock(x, y, vx, vy, s) { fall.rocks.push({ x, y, vx, vy, s, a: rand(0, TAU), va: rand(-8, 8), life: 3 }); }
function fallUpdateBits(dt) {
  for (let i = fall.rocks.length - 1; i >= 0; i--) {
    const r = fall.rocks[i];
    r.vy += 1800 * dt; r.x += r.vx * dt; r.y += r.vy * dt; r.a += r.va * dt; r.life -= dt;
    if (MAP.name === FALL.to && r.y > MAP.ground && r.vy > 0) {               // in the hall the stones bounce on the floor
      r.y = MAP.ground; r.vy *= -0.3; r.vx *= 0.6; r.va *= 0.5;
      if (Math.abs(r.vy) < 40) { r.vy = 0; r.life = Math.min(r.life, 0.6); }
    }
    if (r.life <= 0 || r.y > VIEW_H + 200) fall.rocks.splice(i, 1);
  }
  for (const s of fall.swords) {
    if (s.mode === 'fly') { s.vy += 1500 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.ang += s.va * dt; }
    else if (s.mode === 'path') {
      s.t += dt; const k = clamp(s.t / s.t1, 0, 1), e = k * k;
      s.x = lerp(s.x0, s.x1, k); s.y = lerp(s.y0, s.y1, e); s.ang = lerp(s.a0, s.a1, 1 - (1 - k) * (1 - k));
      if (k >= 1) {                                // it lands on the stone
        s.mode = 'lie'; Sfx.fallSword(panOf(s.x));
        addPart({ k: 'dust', x: s.x, y: s.y, vx: 0, vy: -20, g: -10, life: 0.6, max: 0.6, r: 12, color: '70,58,82' });
        for (let i = 0; i < 6; i++) addPart({ k: 'spark', x: s.x + Math.cos(s.ang) * 20, y: s.y, vx: rand(-160, 160), vy: -rand(60, 200), g: 900, life: 0.3, max: 0.3, color: '#d9c8ff', w: 1.4 });
      }
    }
    if (s.mode !== 'fly' && !s.hide) {             // he has it in his hand again: from now on his picture shows it
      const order = ['fallImpact', 'fallLie', 'fallGetUp'], cur = order.indexOf(fall.anim), need = order.indexOf(s.d.until[0]);
      if (fall.phase === 'done' || (cur > need && cur >= 0) || (cur === need && fallFrame() >= s.d.until[1])) s.hide = true;
    }
  }
  for (let i = fall.ghosts.length - 1; i >= 0; i--) { const g = fall.ghosts[i]; g.a -= dt * 2.2; if (g.a <= 0) fall.ghosts.splice(i, 1); }
}
function fallAbyssFx(dt) {                       // the abyss: wind lines, stones and sparks that pass him (screen pixels)
  const R = Math.random;
  if (R() < dt * 70) fall.fx.push({ k: 'line', x: rand(0, VIEW_W), y: VIEW_H + 40, vy: -rand(1700, 2700), len: rand(40, 150), a: rand(0.08, 0.28), w: R() < 0.3 ? 2 : 1 });
  if (R() < dt * 9) fall.fx.push({ k: 'rock', x: rand(-40, VIEW_W + 40), y: VIEW_H + 60, vy: -rand(380, 900), vx: rand(-30, 30), s: rand(4, 12), a: rand(0, TAU), va: rand(-5, 5) });
  if (R() < dt * 1.3) fall.fx.push({ k: 'big', x: R() < 0.5 ? rand(-60, 260) : rand(VIEW_W - 260, VIEW_W + 60), y: VIEW_H + 140, vy: -rand(1500, 2100), vx: 0, s: rand(26, 50), a: rand(0, TAU), va: rand(-2, 2) });
  if (R() < dt * 25) fall.fx.push({ k: 'ember', x: rand(0, VIEW_W), y: VIEW_H + 10, vy: -rand(200, 520), vx: rand(-20, 20), s: R() < 0.3 ? 3 : 2, a: rand(0.4, 0.9) });
  for (let i = fall.fx.length - 1; i >= 0; i--) {
    const f = fall.fx[i];
    f.y += f.vy * dt; if (f.vx) f.x += f.vx * dt; if (f.va) f.a += f.va * dt;
    if (f.y < -200) fall.fx.splice(i, 1);
  }
}

// ---- drawing ----
function fallSwordShape(x, y, ang, kind, len, alpha, sc) {   // a sword drawn by code: blade, guard, grip, pommel
  const L = len * (sc || 0.75), w = Math.max(3, L * 0.11);
  ctx.save(); ctx.globalAlpha *= alpha === undefined ? 1 : alpha;
  ctx.translate(x, y); ctx.rotate(ang);
  const vio = kind === 'violet';
  if (vio) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(150,90,255,0.22)'; ctx.fillRect(-2, -w * 1.6, L + 4, w * 3.2); ctx.globalCompositeOperation = 'source-over'; }
  ctx.beginPath(); ctx.moveTo(0, -w / 2); ctx.lineTo(L - w * 1.4, -w / 2); ctx.lineTo(L, 0); ctx.lineTo(L - w * 1.4, w / 2); ctx.lineTo(0, w / 2); ctx.closePath();
  const gr = ctx.createLinearGradient(0, -w / 2, 0, w / 2);
  if (vio) { gr.addColorStop(0, '#6a46c4'); gr.addColorStop(0.45, '#e6d4ff'); gr.addColorStop(0.6, '#b58cff'); gr.addColorStop(1, '#4a2f96'); }
  else { gr.addColorStop(0, '#7b7f8c'); gr.addColorStop(0.45, '#f1f2f6'); gr.addColorStop(0.6, '#c2c5cf'); gr.addColorStop(1, '#5b5e69'); }
  ctx.fillStyle = gr; ctx.fill();
  ctx.lineWidth = 1; ctx.strokeStyle = '#120a1c'; ctx.stroke();
  ctx.fillStyle = '#2b2633'; ctx.fillRect(-2, -w * 1.7, 4, w * 3.4);           // the guard
  ctx.fillStyle = '#6d6478'; ctx.fillRect(-2, -w * 1.7, 4, 1);
  ctx.fillStyle = '#3a2a22'; ctx.fillRect(-L * 0.26, -w * 0.32, L * 0.26 - 2, w * 0.64);   // the grip
  ctx.fillStyle = '#4a4552'; ctx.beginPath(); ctx.arc(-L * 0.27, 0, w * 0.55, 0, TAU); ctx.fill();   // the pommel
  ctx.restore();
}
function drawFallBack() {                        // under the characters: the cracks, the hole in the cave, the crater in the hall
  if (fall.phase === 'none' && !fall.crater) return;
  if (MAP.name === FALL.map && (fall.phase === 'rumble' || fall.phase === 'drop')) {
    const k = fall.phase === 'rumble' ? clamp(fall.t / (FALL.rumble - 0.15), 0, 1) : 1;
    fallDrawCracks(fall.cracks, k, 0.7 + 0.3 * Math.sin(G.time * 14));
    if (fall.phase === 'drop' && fall.open > 0) fallDrawHole(fall.hx, MAP.ground, FALL.holeW * fall.open);
  }
  if (MAP.name === FALL.to && fall.crater) {
    const c = fall.crater;
    ctx.save(); ctx.fillStyle = 'rgba(6,3,10,0.55)'; ctx.beginPath(); ctx.ellipse(c.x, c.y + 4, 70, 14, 0, 0, TAU); ctx.fill(); ctx.restore();
    fallDrawCracks(c.cracks, 1, 0.7 + 0.3 * Math.sin(G.time * 2));
  }
}
function fallDrawCracks(list, k, glowA) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const c of list) {
    const q = clamp((k - c.at) / Math.max(0.05, 1 - c.at), 0, 1);
    if (q <= 0) continue;
    const n = Math.max(2, Math.ceil(c.pts.length * q));
    ctx.beginPath(); ctx.moveTo(c.pts[0][0], c.pts[0][1]);
    for (let i = 1; i < n; i++) ctx.lineTo(c.pts[i][0], c.pts[i][1]);
    ctx.strokeStyle = '#050208'; ctx.lineWidth = c.w + 2; ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(150,90,255,${0.35 * glowA})`; ctx.lineWidth = c.w + 4; ctx.stroke();   // the light from below, through the crack
    ctx.strokeStyle = `rgba(200,150,255,${0.85 * glowA})`; ctx.lineWidth = Math.max(1, c.w * 0.6); ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
}
function fallDrawHole(cx, y, w) {                // the floor is gone: a jagged black mouth
  if (!fall.edge) { fall.edge = []; for (let i = 0; i <= 18; i++) fall.edge.push(rand(-6, 5)); }
  const L = cx - w / 2, n = fall.edge.length - 1, bottom = VIEW_H + 40;
  ctx.save();
  ctx.beginPath(); ctx.moveTo(L - 10, bottom);
  for (let i = 0; i <= n; i++) ctx.lineTo(L + w * i / n, y + fall.edge[i] * (i === 0 || i === n ? 0.2 : 1));
  ctx.lineTo(L + w + 10, bottom); ctx.closePath();
  const gr = ctx.createLinearGradient(0, y, 0, bottom);
  gr.addColorStop(0, '#0c0614'); gr.addColorStop(0.3, '#050209'); gr.addColorStop(1, '#000000');
  ctx.fillStyle = gr; ctx.fill();
  ctx.globalCompositeOperation = 'lighter';               // a cold violet light deep down
  const gl = ctx.createRadialGradient(cx, bottom, 10, cx, bottom, w * 0.7);
  gl.addColorStop(0, 'rgba(120,60,220,0.35)'); gl.addColorStop(1, 'rgba(120,60,220,0)');
  ctx.fillStyle = gl; ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.beginPath();                                        // the broken lip of the stone
  for (let i = 0; i <= n; i++) { const px = L + w * i / n, py = y + fall.edge[i] * (i === 0 || i === n ? 0.2 : 1); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
  ctx.strokeStyle = '#4a3d58'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}
function fallDrawRock(r, x, y, a) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(r.a); ctx.globalAlpha *= a === undefined ? 1 : a;
  const s = r.s;
  ctx.fillStyle = '#231c2a'; ctx.beginPath(); ctx.moveTo(-s, -s * 0.4); ctx.lineTo(-s * 0.2, -s * 0.8); ctx.lineTo(s * 0.9, -s * 0.3); ctx.lineTo(s * 0.6, s * 0.7); ctx.lineTo(-s * 0.7, s * 0.6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a4a66'; ctx.fillRect(-s * 0.6, -s * 0.6, s * 0.9, Math.max(1, s * 0.22));
  ctx.restore();
}
function drawFallFront() {                       // over the characters: stones, swords, the trail of his fall into the hall
  if (fall.phase === 'none' || fall.phase === 'abyss') return;
  for (const g of fall.ghosts) { const s = SPRITES[g.anim]; if (s && s.ready) { ctx.save(); ctx.globalAlpha = g.a; drawSprite(s, g.t, g.x, g.y, 1); ctx.restore(); } }
  if (fall.phase === 'land') {                   // a streak of light above him
    const x = pcx(), y = player.y;
    const gr = ctx.createLinearGradient(0, y - 260, 0, y + 40);
    gr.addColorStop(0, 'rgba(180,130,255,0)'); gr.addColorStop(1, 'rgba(200,160,255,0.45)');
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gr; ctx.fillRect(x - 14, y - 260, 28, 300); ctx.restore();
  }
  for (const r of fall.rocks) fallDrawRock(r, r.x, r.y);
  const sc = SPRITE_SCALE * ((SPRITES.fallImpact && SPRITES.fallImpact.scale) || 1);
  for (const s of fall.swords) if (!s.hide) fallSwordShape(s.x, s.y, s.ang, s.d.kind, s.d.len, 1, sc);
}
function fallRender() {                          // the abyss is a scene of its own: true = drawn, the map is not
  if (fall.phase !== 'abyss') return false;
  const T = fall.t, k = clamp(T / FALL.abyss, 0, 1), p = player;
  const shake = 3 + 3 * k;
  ctx.fillStyle = '#030106'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save(); ctx.translate(rand(-shake, shake), rand(-shake, shake));
  const Z = 1.5, dw = VIEW_W * Z, dh = VIEW_H * Z;
  const travel = dh - VIEW_H + 420;              // the view goes down the picture, then on into the dark
  const pan = travel * Math.pow(k, 1.3);
  const ox = (VIEW_W - dw) / 2 + Math.sin(T * 0.9) * 14, oy = -pan;
  if (ABYSS.ok) { ctx.imageSmoothingEnabled = false; ctx.drawImage(ABYSS.img, ox, oy, dw, dh); ctx.imageSmoothingEnabled = true; }
  const by = oy + dh;                            // the bottom of the picture melts into the dark
  const gr = ctx.createLinearGradient(0, by - 240, 0, by);
  gr.addColorStop(0, 'rgba(3,1,6,0)'); gr.addColorStop(1, 'rgba(3,1,6,1)');
  ctx.fillStyle = gr; ctx.fillRect(-20, by - 240, VIEW_W + 40, 240);
  if (by < VIEW_H + 20) { ctx.fillStyle = '#030106'; ctx.fillRect(-20, by - 1, VIEW_W + 40, VIEW_H - by + 40); }
  ctx.fillStyle = `rgba(40,12,70,${0.12 + 0.25 * k})`; ctx.fillRect(-20, -20, VIEW_W + 40, VIEW_H + 40);   // the violet haze grows

  for (const f of fall.fx) if (f.k === 'rock') fallDrawRock(f, f.x, f.y, 0.85);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const f of fall.fx) {
    if (f.k === 'line') { ctx.fillStyle = `rgba(215,195,255,${f.a})`; ctx.fillRect(f.x, f.y, f.w, f.len); }
    else if (f.k === 'ember') { ctx.fillStyle = `rgba(190,120,255,${f.a})`; ctx.fillRect(Math.round(f.x), Math.round(f.y), f.s, f.s); }
  }
  ctx.restore();

  // the hero, in the middle, falling
  const hx = VIEW_W / 2 + Math.sin(T * 1.3) * 26;
  let hy = T < 0.6 ? lerp(-60, 420, 1 - Math.pow(1 - T / 0.6, 2)) : 420 + (T - 0.6) * 16;
  if (T > FALL.abyss - 0.55) hy += Math.pow((T - (FALL.abyss - 0.55)) / 0.55, 2) * 760;   // the last moment: he drops out of sight
  glow(hx, hy - 90, 170, '160,100,255', 0.22);
  const sp = SPRITES[p.anim], big = FALL.abyssSize;
  if (sp && sp.ready) {
    const f = spriteFrame(sp, p.animT), sz = SPRITE_SCALE * (sp.scale || 1) * big;
    for (let i = 3; i >= 1; i--) { ctx.save(); ctx.globalAlpha = 0.28 / i; drawSpriteAt(sp, f, hx, hy - i * 40, p.face, sz, false); ctx.restore(); }   // the trail of his fall
    drawSpriteAt(sp, f, hx, hy, p.face, sz, false);
  }
  drawFallPeers(hx, hy, big);                    // multiplayer: the friends fall next to you (js/08f-net.js)
  const sc = fallScale() * big;
  for (const s of fall.swords) {                 // his sword(s) tumble beside him
    const sx = hx + s.side * (130 + Math.sin(T * 1.7 + s.side) * 20), sy = hy - 190 + Math.cos(T * 1.3 + s.side) * 30;
    fallSwordShape(sx, sy, T * s.va, s.d.kind, s.d.len, 1, sc);
  }
  for (const f of fall.fx) if (f.k === 'big') { ctx.save(); ctx.filter = 'blur(3px)'; fallDrawRock(f, f.x, f.y, 0.9); ctx.restore(); }   // stones close to the eye
  ctx.restore();

  ctx.drawImage(ART.vignette, 0, 0, VIEW_W, VIEW_H);
  const lb = G.letterbox || 0;
  if (lb > 0.01) { const h = Math.round(56 * smooth(lb)); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, VIEW_W, h); ctx.fillRect(0, VIEW_H - h, VIEW_W, h); }
  if (G.flash > 0.01) { ctx.fillStyle = `rgba(235,225,255,${Math.min(0.9, G.flash)})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
  if (G.fade > 0.01) { ctx.fillStyle = `rgba(2,2,5,${G.fade})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
  if (G.mode === 'paused') { ctx.fillStyle = 'rgba(3,3,7,0.6)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H); drawCenterText('Paused', 'P or click: continue     Q: main menu', 1); }
  drawNetScreen();
  return true;
}
function fallAirborne() { return fall.phase === 'drop' || fall.phase === 'land' || fall.phase === 'abyss'; }
