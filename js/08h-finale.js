'use strict';
// ---------------------------------------------------------------------
// 8h. THE LAST CINEMATIC: THE REAPER'S CURSE (after the last blow on THE REAPER)
//    1  THE REAPER AWAKENS: he lies dead a little away from Theron, the hall is silent, his blood smokes. He pushes
//       himself up on his arms and laughs: "You think... I will die alone?" His arm of shadow reaches Theron's chest:
//       his curse goes into him, black and violet, over the armour. "Take my curse... and suffer my fate!" He falls
//       back, the earth shakes, and his death of the fight plays: his blood rises and takes him, ash.
//    2  THERON FALLS: he fights it, goes down on one knee, his sword leaves his hand, he falls on the stone.
//       The curse goes on. The view goes slowly to his face.
//    3  HER TRUE FORM: a white light above him. The girl of the forest comes down from it with her wings,
//       her crown, her golden-white light. He lifts his head: "You... It's you..." "You're... an angel?" "Yes."
//    4  THE END: she comes near, her hand to him, her wings open, the view goes close, everything white.
//       THE END - THERON WILL RETURN...  (Enter / click: the main menu)
//    It plays in the hall, in a game alone; the keys of the game wait. In multiplayer the old ending plays (the earth
//    shakes, white, THE END !), without Angel.
//    Keys: Enter / Space / J = the next line, Esc = straight to THE END.
//    The pictures: assets/finale/ (your sheets in source/, cut by tools/finale_cut.py).
//    FINALE.on = false brings back the old ending (the earth shakes, white, THE END !).
// ---------------------------------------------------------------------
const FINALE = {
  on: true,
  startAt: 3.0,          // seconds after his death: his fall plays and the earth shakes hard, then black...
  blackIn: 0.9,          // ...that takes this long, then the cinematic
  floor: 650,            // the floor of the hall (MAP.ground of the lair)
  theronX: 500,          // where Theron stands (the middle of his body)
  reaperX: 760,          // THE REAPER lies on his right (the middle of his body), a little away from him
  angelX: 612,           // where she comes down (on the side of Theron's head)
  angelHover: 24,        // how high her feet float over the floor
  scale: { theron: 0.49, reaper: 0.8, angel: 0.6 },   // the sheets -> the size of the game (Theron 103 px; THE REAPER lying as long as he is tall; Angel a little smaller than Theron)
  quake: 2.6,            // seconds the earth shakes hard when he dies in the fight (before the cinematic)
  hall: 0.56,            // how bright the hall is (1 = as in the fight); her light brings it up to hallLit
  hallLit: 0.8,
  heaven: { x: 582, y: 205 },   // where the white light opens above him
  typeSpeed: 30,         // letters per second
  title: 'THE END',
  sub: 'THERON WILL RETURN...',
  keyAt: 7.2,            // seconds on THE END before Enter / click works
  colors: { theron: '#c9a8ff', reaper: '#ff5a6e', angel: '#fff1c4' },
  names: { theron: 'Theron', reaper: 'The Reaper', angel: 'Angel' },
};
// the pictures (tools/finale_cut.py writes their sizes in tools/finale_data.json): ax, ay = the feet (Angel: her crown)
const FINALE_SPR = {
  'theron-curse':    { frames: 10, w: 153, h: 223, ax: 76, ay: 218 },   // standing; the curse; down on one knee (3-9: the smoke moves)
  'theron-collapse': { frames: 10, w: 151, h: 195, ax: 75, ay: 190 },   // he holds his head, falls, the sword leaves his hand (4-9 used)
  'theron-lying':    { frames: 10, w: 152, h: 108, ax: 76, ay: 103 },   // on the floor; he lifts his head
  'reaper-wake':     { frames: 4, w: 335, h: 203, ax: 167, ay: 177 },   // dead on the floor; blood; up on his arms (3) - his boots stay still
  'reaper-death':    { frames: 20, w: 552, h: 269, ax: 276, ay: 256, src: 'assets/sprites/reaper/death.png' },   // his death of the fight (10-19: his blood takes him)
  'angel-fly':       { frames: 10, w: 138, h: 177, ax: 91, ay: 43, feet: 130 },   // her wings beat (anchored on her crown; feet = crown to feet)
};
// the faces in the dialogue box: [picture, x, y, size] (from the first frame of each)
const FINALE_FACES = { theron: ['theron-curse', 52, 8, 46], reaper: ['reaper-wake', 3 * 335 + 64, 42, 56], angel: ['angel-fly', 66, 38, 46] };
// THE REAPER: where his face is in each picture of reaper-wake (the light of his eyes), and his shoulder up on his arms (frame 3):
// his arm of shadow comes out of it (he leans on his hands)
const REAPER_FACE = [[87, 150], [85, 135], [90, 105], [92, 70]];
const REAPER_SHOULDER = [100, 125];
const FINALE_IMG = {};
let FN = null;                                      // the cinematic while it plays

function finaleLoad() {
  for (const n in FINALE_SPR) {
    if (FINALE_IMG[n]) continue;
    const im = new Image(); im.onload = () => { im.ok = true; }; im.onerror = () => { im.bad = true; }; im.src = FINALE_SPR[n].src || 'assets/finale/' + n + '.png'; FINALE_IMG[n] = im;
  }
}
function finaleReady() { return Object.values(FINALE_IMG).every(im => im.ok || im.bad); }
function finaleOn() { return !!(G.ending && G.ending.fin && G.ending.fin === FN); }

// ---- from js/07e-reaper.js: his death ----
function finaleUsed(E) {                           // the cinematic plays alone (in multiplayer: the old ending, THE END without Angel)
  if (E.cine === undefined) E.cine = FINALE.on && !NET.on;
  return E.cine;
}
function finaleEndingTick(E, dt) {                 // every step after his death (endingUpdate); true = the cinematic takes care of it
  if (!finaleUsed(E)) return false;
  if (!E.fin) {
    if (E.t < FINALE.quake) {                     // the earth shakes hard while he falls, the hall bleeds
      const k = 1 - E.t / FINALE.quake;
      addShake(7 + 12 * k);
      bossDebris(dt, 0.9 * k);
      if (Math.random() < dt * 5) BLOOD.red = Math.max(BLOOD.red, 0.4 * k);
    }
    if (!E.rumble && E.t > 0.9) { E.rumble = 1; Sfx.bossQuake(); }
    if (E.t >= FINALE.startAt && (finaleReady() || E.t > FINALE.startAt + 5)) finaleStart(E);
    return true;
  }
  if (E.fin !== FN) return true;
  finaleUpdate(dt);
  return true;
}
function finaleBlack(E) {                          // before the cinematic: the fight goes black (drawEnding)
  if (!finaleUsed(E) || E.fin) return false;
  const k = smooth(clamp((E.t - (FINALE.startAt - FINALE.blackIn)) / FINALE.blackIn, 0, 1));
  if (k > 0) { ctx.save(); ctx.globalAlpha = k; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, VIEW_W, VIEW_H); ctx.restore(); }
  return true;
}
function finaleCanLeave() { return !!(FN && FN.end && FN.end.t >= FINALE.keyAt); }

// ---- start ----
function finaleStart(E) {
  finaleLoad();
  const fl = FINALE.floor;
  FN = E.fin = {
    t: 0, dt: 0, fade: 1, fadeTo: 1, fadeSpeed: 1, white: 0, whiteTo: 0, whiteSpeed: 0.3, box: 0, letter: 0, vign: 0, flash: 0, flashCol: '170,90,255',
    cam: { x: 575, y: 585, z: 1.55, tx: 575, ty: 585, tz: 1.55, k: 1 }, shake: 0,
    theron: { x: FINALE.theronX, anim: 'stand', t: 0, dark: 0, darkTo: 0, prev: null, lastF: -1, veins: [], veinT: 0 },
    reaper: { x: FINALE.reaperX, f: 0, target: 0, speed: 3, alpha: 1, eyes: 0, eyesTo: 0, laugh: 0, dying: false, dieT: 0, gone: false },
    angel: { x: FINALE.angelX, y: fl - 250, ty: fl - 250, tx: FINALE.angelX, shown: false, alpha: 0, white: 0, t: 0, fps: 9, hand: 0, handTo: 0, lastF: 0 },
    light: 0, lightTo: 0, tendril: 0, tendrilTo: 0, reach: 0, reachTo: 0,
    say: null, lastSay: null, parts: [], skip: false, end: null,
  };
  clearInput();
  FN.gen = finaleScript();
}

// ---- the script (a generator: one step per game step) ----
function* finWait(s) { const end = FN.t + s; while (FN.t < end) yield; }
function finCam(x, y, z, k) { const c = FN.cam; c.tx = x; c.ty = y; c.tz = z; c.k = k || 1.2; }
function finTheron(anim) { const T = FN.theron; T.prev = { name: finTheronPic(), f: finTheronFrame(), t: 0 }; T.anim = anim; T.t = 0; }
function* finSay(who, text, extra, style) {
  FN.say = { who, text, shown: 0, typed: false, hold: 1.2 + text.length * 0.05 + (extra || 0), style: style || '' };
  while (FN.say && (!FN.say.typed || FN.say.hold > 0)) yield;
  FN.say = null;
}
function* finaleScript() {
  const F = FN, T = F.theron, R = F.reaper, A = F.angel, fl = FINALE.floor;
  // ---- 1: THE REAPER AWAKENS ----
  F.fadeTo = 0; F.fadeSpeed = 0.5;
  finCam(625, 600, 1.9, 1); F.cam.x = 625; F.cam.y = 600; F.cam.z = 1.9;
  yield* finWait(0.9); Sfx.storyHeart();
  yield* finWait(0.9); Sfx.storyHeart();
  yield* finWait(1.2);                            // silence
  R.eyesTo = 1; R.target = 1; R.speed = 1.2;      // his eyes light up, his blood smokes
  finCam(R.x - 60, 612, 2.4, 0.9);
  yield* finWait(1.1);
  R.target = 3; R.speed = 2.2;                    // he pushes himself up on his arms...
  yield* finWait(0.7);
  Sfx.bossLaugh(); R.laugh = 2.6;                 // ...and laughs
  finCam(R.x - 70, 610, 2.8, 1.1);
  yield* finWait(2.3);
  yield* finSay('reaper', 'You think... I will die alone?', 0.5);
  finCam(620, 600, 2.3, 1);
  yield* finWait(0.6);
  F.reachTo = 1; Sfx.finaleReach();               // his arm of shadow reaches for Theron's chest
  yield* finWait(1.3);
  F.tendrilTo = 1; T.darkTo = 0.6; F.flash = 0.25; F.flashCol = '140,60,255';   // it touches him: the curse goes into him
  Sfx.finaleCurse(); F.shake = 0.8;
  yield* finWait(2.6);
  Sfx.finaleWhisper();
  yield* finSay('reaper', 'Take my curse... and suffer my fate!', 0.6, 'whisper');
  F.tendrilTo = 0; F.reachTo = 0; R.target = 0; R.speed = 4.5;   // he falls back
  finCam(R.x - 40, 608, 2.4, 0.9);
  yield* finWait(0.8);
  Sfx.finaleFall(0.3); F.shake = 0.6;
  yield* finWait(0.3);
  R.eyesTo = 0; R.dying = true; R.dieT = 0;       // he dies: the earth shakes, his blood rises and takes him
  Sfx.bossScream(); Sfx.bossQuake(); Sfx.bloodSplash(0.3); F.quake = 2.4; F.flash = 0.3; F.flashCol = '200,20,40';
  finaleBlood(R.x, 40);
  yield* finWait(1.2);
  Sfx.finaleDust();
  yield* finWait(1.8);
  finCam(560, 606, 2.3, 0.6);
  yield* finWait(1.0);
  // ---- 2: THERON FALLS ----
  finTheron('curse'); T.darkTo = 0.85; Sfx.finaleGroan();   // he fights it, he goes down on one knee
  finCam(T.x + 6, 626, 3.0, 0.9);
  yield* finWait(1.6); Sfx.storyHeart();
  yield* finWait(1.1); Sfx.finaleGroan();
  yield* finWait(0.9);
  finTheron('collapse');                          // the sword leaves his hand, he falls
  yield* finWait(1.5);
  finTheron('lying');
  finCam(T.x + 24, 630, 3.9, 0.3);                // the curse goes on; the view goes slowly to his face
  F.vign = 0.6;
  for (let i = 0; i < 3; i++) { yield* finWait(1.25 + i * 0.25); Sfx.storyHeart(); }
  yield* finWait(1.2);
  // ---- 3: HER TRUE FORM ----
  F.lightTo = 1; Sfx.finaleLight();               // a white light above him
  finCam(570, 410, 1.45, 0.5);
  yield* finWait(2.0);
  A.shown = true; A.white = 1; A.y = A.ty = fl - 330; Sfx.finaleChoir();   // she is in the light
  finaleBurst(A.x, A.y - 70, 40, true);
  T.darkTo = 0.4;                                 // her light holds the curse back
  yield* finWait(0.8);
  A.ty = fl - FINALE.angelHover;                  // she comes down slowly
  while (A.y < A.ty - 2) { finCam(A.x - 40, clamp(A.y - 40, 440, 610), lerp(1.6, 2.3, clamp((A.y - (fl - 330)) / 300, 0, 1)), 0.9); yield; }
  yield* finWait(0.6);
  finCam(560, 625, 2.3, 0.9);
  finTheron('lift');                              // he opens his eyes, lifts his head
  yield* finWait(2.8);
  yield* finSay('theron', "You... It's you...", 0.3);
  finCam(A.x - 10, A.y - 60, 2.8, 1.1);           // he looks at her wings
  yield* finSay('theron', "You're... an angel?", 0.3);
  finCam(560, 625, 2.3, 1);
  yield* finSay('angel', 'Yes.', 1.0);
  // ---- 4: THE END ----
  A.tx = T.x + 62; A.ty = fl - FINALE.angelHover + 8; A.fps = 4.5; A.handTo = 1;   // she comes near, her hand to him, her wings open slowly
  finCam(T.x + 42, 615, 3.6, 0.22);
  yield* finWait(3.4);
  F.whiteTo = 1; F.whiteSpeed = 0.28;             // everything goes white
  while (F.white < 0.999) yield;
  yield* finWait(0.6);
  finaleToEnd();
}
function finaleToEnd() {
  const F = FN; if (!F || F.end) return;
  F.gen = null; F.say = null; F.white = 1; F.whiteTo = 1;
  F.end = { t: 0 };
  Sfx.finaleEnd();
}

// ---- keys (js/09-main.js), only while it plays ----
function finaleKey(e) {                            // true = taken
  if (!finaleOn()) return false;
  const F = FN, k = (e.key || '').toLowerCase();
  if (F.end) return F.end.t < FINALE.keyAt && (k === 'enter' || k === ' ');   // THE END: Enter works when the hint shows
  e.preventDefault();
  if (k === 'escape') { if (!F.skip) { F.skip = true; F.say = null; F.whiteTo = 1; F.whiteSpeed = 1.6; } return true; }
  if (k === 'm') { Sfx.toggleMute(); return true; }
  if (k === 'enter' || k === ' ' || k === 'j') { finaleNext(); return true; }
  return true;
}
function finaleClick() {                           // a click: the next line (true = taken)
  if (!finaleOn()) return false;
  if (FN.end) return FN.end.t < FINALE.keyAt;
  finaleNext(); return true;
}
function finaleNext() {
  const s = FN.say;
  if (s && !s.typed) { s.shown = s.text.length; s.typed = true; }
  else if (s) s.hold = 0;
}

// ---- every step ----
function finaleUpdate(dt) {
  const F = FN; if (!F) return;
  F.t += dt; F.dt = dt;
  if (F.skip && F.white >= 0.999 && !F.end) finaleToEnd();
  if (F.gen && !F.skip) { const r = F.gen.next(); if (r.done) F.gen = null; }
  if (!FN) return;
  if (F.end) { F.end.t += dt; finaleParts(dt); return; }
  const c = F.cam, k = 1 - Math.exp(-c.k * dt);
  c.x = lerp(c.x, c.tx, k); c.y = lerp(c.y, c.ty, k); c.z = lerp(c.z, c.tz, k);
  F.fade = approach(F.fade, F.fadeTo, dt * F.fadeSpeed);
  F.white = approach(F.white, F.whiteTo, dt * F.whiteSpeed);
  F.box = approach(F.box, F.say ? 1 : 0, dt * 5);
  F.letter = approach(F.letter, 1, dt * 1.2);
  F.flash = Math.max(0, F.flash - dt * 1.5);
  F.shake = Math.max(0, F.shake - dt);
  F.light = approach(F.light, F.lightTo, dt * 0.4);
  F.tendril = approach(F.tendril, F.tendrilTo, dt * 1.6);
  F.reach = approach(F.reach, F.reachTo, dt * (F.reachTo > F.reach ? 1.1 : 2.2));
  // the words, letter by letter
  const say = F.say;
  if (say) {
    if (!say.typed) {
      const n = Math.min(say.text.length, say.shown + dt * FINALE.typeSpeed * (say.style === 'whisper' ? 0.7 : 1));
      if (Math.floor(n / 2) !== Math.floor(say.shown / 2) && say.text[Math.floor(n)] !== ' ') { if (say.who === 'reaper') Sfx.finaleBlip(); else Sfx.storyBlip(say.who); }
      say.shown = n; if (n >= say.text.length) say.typed = true;
    } else say.hold -= dt;
  }
  // THE REAPER
  const R = F.reaper;
  R.f = approach(R.f, R.target, dt * R.speed);
  R.eyes = approach(R.eyes, R.eyesTo, dt * 1.2);
  R.laugh = Math.max(0, R.laugh - dt);
  F.quake = Math.max(0, (F.quake || 0) - dt);
  if (F.quake > 0) F.shake = Math.max(F.shake, 0.25 + 0.6 * F.quake / 2.4);
  const rw = FINALE.scale.reaper * 128;            // half the length of his body
  if (R.dying && !R.gone) {
    R.dieT += dt;
    const f = finReaperDeathFrame();
    R.alpha = f >= 19 ? Math.max(0, 1 - (R.dieT - 10 / FINALE_DEATH_FPS) / 0.5) : 1;
    if (R.alpha <= 0) R.gone = true;
    if (Math.random() < dt * 70) {                // ash and embers fly from him
      const x = R.x + rand(-rw, rw), y = FINALE.floor - rand(0, 40);
      F.parts.push(Math.random() < 0.7 ? { k: 'ash', x, y, vx: rand(-14, 22), vy: -rand(20, 70), life: rand(1.4, 2.6), max: 2.6, r: rand(1, 2.4), rot: rand(0, TAU), vr: rand(-3, 3) }
        : { k: 'ember', x, y, vx: rand(-10, 10), vy: -rand(30, 90), life: rand(0.8, 1.6), max: 1.6 });
    }
    if (f >= 12 && f <= 16 && Math.random() < dt * 30) F.parts.push({ k: 'blood', x: R.x + rand(-rw, rw), y: FINALE.floor - rand(0, 10), vx: rand(-60, 60), vy: -rand(120, 300), life: 1.2, max: 1.2 });
  } else if (!R.dying) {                           // his blood smokes around him, red embers rise
    if (Math.random() < dt * 10) F.parts.push({ k: 'smoke', x: R.x + rand(-rw, rw * 0.8), y: FINALE.floor - rand(0, 30), vx: rand(-6, 6), vy: -rand(6, 18), life: rand(1.5, 2.5), max: 2.5, r: rand(5, 10), red: true });
    if (Math.random() < dt * (R.laugh > 0 ? 16 : 5)) { const p = R.laugh > 0 ? finReaperFace() : { x: R.x + rand(-rw, rw), y: FINALE.floor - 10 }; F.parts.push({ k: 'ember', x: p.x + rand(-20, 20), y: p.y + rand(-10, 20), vx: rand(-15, 15), vy: -rand(20, 60), life: rand(0.6, 1.2), max: 1.2 }); }
  }
  // the curse: from his hand into Theron's chest
  if (F.tendril > 0.05) {
    const h = finReaperShoulder(), ch = finTheronChest();
    for (let i = 0; i < 2; i++) if (Math.random() < dt * 30 * F.tendril) F.parts.push({ k: 'flow', x: h.x, y: h.y, tx: ch.x, ty: ch.y, life: rand(0.5, 0.8), max: 0.8, a: rand(0, TAU), w: rand(8, 20) });
  }
  // Theron
  const T = F.theron;
  T.t += dt;
  if (T.prev) { T.prev.t += dt; if (T.prev.t > 0.2) T.prev = null; }
  T.dark = approach(T.dark, T.darkTo, dt * 0.35);
  const tf = finTheronFrame();
  if (T.anim === 'collapse' && tf !== T.lastF) {
    if (tf === 6) Sfx.fallSword(0.1);
    if (tf === 8) { Sfx.finaleFall(0); F.shake = 0.35; finaleDust(T.x + 10, 26); }
  }
  T.lastF = tf;
  if (T.dark > 0.02) {                            // the black smoke leaves him, violet wisps run over his armour
    const b = finTheronBox();
    if (Math.random() < dt * 16 * T.dark) F.parts.push({ k: 'smoke', x: rand(b.x0, b.x1), y: rand(b.y0, b.y1), vx: rand(-8, 8), vy: -rand(10, 28), life: rand(1.2, 2.2), max: 2.2, r: rand(2, 4) });
    if (Math.random() < dt * 16 * T.dark) F.parts.push({ k: 'wisp', x: rand(b.x0, b.x1), y: rand(b.y0, b.y1), vx: rand(-6, 6), vy: -rand(18, 40), life: rand(0.6, 1.1), max: 1.1 });
    T.veinT -= dt;
    if (T.veinT <= 0) { T.veinT = 0.09; T.veins = finVeins(b, Math.round(2 + 5 * T.dark)); }
  }
  // Angel
  const A = F.angel;
  A.t += dt;
  if (A.shown) {
    A.alpha = Math.min(1, A.alpha + dt * 1.2); A.white = Math.max(0, A.white - dt * 0.45);
    A.y = approach(A.y, A.ty, dt * Math.max(14, Math.abs(A.ty - A.y) * 0.55));
    A.x = approach(A.x, A.tx, dt * Math.max(6, Math.abs(A.tx - A.x) * 0.8));
    A.hand = approach(A.hand, A.handTo, dt * 0.6);
    const af = finAngelFrame();
    if (af === 0 && A.lastF !== 0) Sfx.finaleWing(clamp((A.x - c.x) / 400, -0.7, 0.7));
    A.lastF = af;
    if (Math.random() < dt * 10) F.parts.push({ k: 'gold', x: A.x + rand(-40, 40), y: A.y - rand(10, 130), vx: rand(-8, 8), vy: rand(-12, 12), life: rand(1.2, 2.4), max: 2.4 });
    if (Math.random() < dt * 1.6) F.parts.push({ k: 'feather', x: A.x + rand(-50, 50), y: A.y - rand(60, 120), vx: rand(-10, 10), vy: rand(10, 22), life: rand(4, 6), max: 6, rot: rand(0, TAU), vr: rand(-1.5, 1.5), sw: rand(0, TAU) });
    if (A.hand > 0.3 && Math.random() < dt * 18 * A.hand) {
      const h = finAngelHand(), hd = finTheronHead();
      F.parts.push({ k: 'beam', x: h.x, y: h.y, tx: hd.x, ty: hd.y, life: rand(0.7, 1.1), max: 1.1, a: rand(0, TAU), w: rand(4, 10) });
    }
  }
  if (F.light > 0.05 && Math.random() < dt * 26 * F.light) F.parts.push({ k: 'gold', x: FINALE.heaven.x + rand(-150, 150), y: FINALE.heaven.y + rand(-60, 200), vx: rand(-5, 5), vy: rand(10, 30), life: rand(2, 4), max: 4 });
  if (Math.random() < dt * 4) F.parts.push({ k: 'dust', x: c.x + rand(-500, 500) / c.z, y: c.y + rand(-300, 300) / c.z, vx: rand(-4, 4), vy: rand(-3, 3), life: rand(3, 6), max: 6 });
  finaleParts(dt);
}
function finaleParts(dt) {
  const P = FN.parts;
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i];
    p.life -= dt;
    if (p.life <= 0) { P.splice(i, 1); continue; }
    if (p.k === 'flow' || p.k === 'beam') {       // they run along a curve from one to the other
      const u = 1 - p.life / p.max;
      p.px = lerp(p.x, p.tx, u * u) + Math.sin(p.a + u * 9) * p.w * (1 - u);
      p.py = lerp(p.y, p.ty, u) - Math.sin(u * Math.PI) * (p.k === 'flow' ? 24 : 16) + Math.cos(p.a + u * 7) * p.w * 0.4 * (1 - u);
      continue;
    }
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.k === 'smoke') { p.r += dt * 5; p.vx *= 1 - dt * 0.6; }
    if (p.k === 'blood') { p.vy += 900 * dt; if (p.y > FINALE.floor + 4) p.life = 0; }
    if (p.k === 'ash' || p.k === 'feather') { p.rot += p.vr * dt; p.vx += Math.sin(FN.t * 1.3 + p.y * 0.05) * 10 * dt; }
    if (p.k === 'feather') p.x += Math.sin(FN.t * 1.6 + p.sw) * 12 * dt;
  }
  if (P.length > 900) P.splice(0, P.length - 900);
}
function finaleBurst(x, y, n, holy) {
  for (let i = 0; i < n; i++) { const an = rand(0, TAU), sp = rand(40, 220); FN.parts.push({ k: holy ? 'gold' : 'wisp', x, y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp * 0.7, life: rand(0.8, 1.8), max: 1.8 }); }
  if (holy) for (let i = 0; i < 10; i++) FN.parts.push({ k: 'feather', x: x + rand(-40, 40), y: y + rand(-30, 30), vx: rand(-40, 40), vy: rand(-20, 20), life: rand(3, 5), max: 5, rot: rand(0, TAU), vr: rand(-2, 2), sw: rand(0, TAU) });
}
function finaleBlood(x, n) {                        // his blood bursts up from the floor
  const rw = FINALE.scale.reaper * 128;
  for (let i = 0; i < n; i++) FN.parts.push({ k: 'blood', x: x + rand(-rw, rw), y: FINALE.floor - rand(0, 20), vx: rand(-90, 90), vy: -rand(150, 420), life: 1.4, max: 1.4 });
}
function finaleDust(x, w) {
  for (let i = 0; i < 16; i++) FN.parts.push({ k: 'smoke', x: x + rand(-w * 1.5, w * 1.5), y: FINALE.floor - rand(0, 6), vx: rand(-30, 30), vy: -rand(4, 16), life: rand(0.8, 1.4), max: 1.4, r: rand(3, 6), dust: true });
}

// ---- where things are ----
function finTheronPic() {
  const T = FN.theron;
  return T.anim === 'stand' || T.anim === 'curse' ? 'theron-curse' : T.anim === 'collapse' ? 'theron-collapse' : 'theron-lying';
}
function finTheronFrame() {
  const T = FN.theron, t = T.t;
  if (T.anim === 'stand') return 0;
  if (T.anim === 'curse') { const f = t * 5; return f < 3 ? Math.floor(f) : 3 + Math.floor((t - 0.6) * 7) % 7; }
  if (T.anim === 'collapse') return Math.min(9, 4 + Math.floor(t * 5));
  if (T.anim === 'lift') return Math.min(9, Math.floor(t * 4));
  return 0;                                        // lying, head down
}
function finTheronBox() {                          // the part of the screen his body covers (world)
  const T = FN.theron, fl = FINALE.floor;
  if (T.anim === 'stand') return { x0: T.x - 18, x1: T.x + 16, y0: fl - 92, y1: fl - 10 };
  if (T.anim === 'curse') return { x0: T.x - 22, x1: T.x + 18, y0: fl - 74, y1: fl - 8 };
  return { x0: T.x - 32, x1: T.x + 30, y0: fl - 34, y1: fl - 4 };
}
function finTheronChest() { const T = FN.theron; return { x: T.x + 10, y: FINALE.floor - (T.anim === 'stand' ? 58 : 44) }; }
function finTheronHead() { const T = FN.theron, f = finTheronFrame(); return { x: T.x + 24, y: FINALE.floor - (T.anim === 'lift' ? 18 + f * 1.6 : 18) }; }
const FINALE_DEATH_FPS = 7;                         // his death of the fight, from its 11th picture (he lies, his blood rises)
function finReaperDeathFrame() { return Math.min(19, 10 + Math.floor(FN.reaper.dieT * FINALE_DEATH_FPS)); }
function finReaperFace() { const R = FN.reaper, p = REAPER_FACE[clamp(Math.round(R.f), 0, 3)], s = FINALE.scale.reaper, d = FINALE_SPR['reaper-wake']; return { x: R.x + (p[0] - d.ax) * s, y: FINALE.floor + (p[1] - d.ay) * s }; }
function finReaperShoulder() { const R = FN.reaper, s = FINALE.scale.reaper, d = FINALE_SPR['reaper-wake']; return { x: R.x + (REAPER_SHOULDER[0] - d.ax) * s, y: FINALE.floor + (REAPER_SHOULDER[1] - d.ay) * s }; }
function finAngelFrame() { const A = FN.angel; return Math.floor(A.t * A.fps) % 10; }
function finAngelCrownY() { const A = FN.angel; return A.y - FINALE_SPR['angel-fly'].feet * FINALE.scale.angel + Math.sin(A.t * 2.1) * 3; }
function finAngelHand() { const A = FN.angel, cy = finAngelCrownY(); return { x: A.x - 30 * FINALE.scale.angel - 6 * A.hand, y: cy + 62 * FINALE.scale.angel }; }
function finVeins(b, n) {                          // short broken lines of the curse inside his body
  const out = [];
  for (let i = 0; i < n; i++) {
    let x = rand(b.x0 + 4, b.x1 - 4), y = rand(b.y0 + 4, b.y1 - 4); const pts = [[x, y]];
    for (let j = 0; j < 4; j++) { x += rand(-6, 6); y += rand(-7, 4); pts.push([x, y]); }
    out.push(pts);
  }
  return out;
}

// ---- drawing (js/08-draw.js render: the whole screen while it plays) ----
function finaleRender() {
  if (!finaleOn()) return false;
  const F = FN;
  ctx.setTransform(SS, 0, 0, SS, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (F.end) { finaleDrawEnd(); drawNetScreen(); return true; }
  const c = F.cam, z = c.z;
  const vx = clamp(c.x, VIEW_W / 2 / z, 1280 - VIEW_W / 2 / z), vy = clamp(c.y, VIEW_H / 2 / z, 720 + 80 - VIEW_H / 2 / z);
  const sh = F.shake > 0 ? F.shake * 4 : 0, ox = rand(-sh, sh), oy = rand(-sh, sh);
  const x0 = vx - VIEW_W / 2 / z + ox / z, y0 = vy - VIEW_H / 2 / z + oy / z;
  ctx.setTransform(SS * z, 0, 0, SS * z, -x0 * z * SS, -y0 * z * SS);
  const fl = FINALE.floor, T = F.theron, R = F.reaper, A = F.angel;
  // the hall, dark; her light brings it back
  const hall = ART.sky;
  if (hall) {
    ctx.imageSmoothingEnabled = true;
    ctx.filter = `brightness(${lerp(FINALE.hall, FINALE.hallLit, F.light)}) saturate(${1 - 0.3 * F.light})`;
    ctx.drawImage(hall, 0, 0, 1280, 720);
    ctx.filter = 'none';
    ctx.fillStyle = '#010002'; ctx.fillRect(-20, 719, 1320, 120);   // under the picture: the same black as its bottom edge (when the view goes low)
  }
  // the light from above (behind them)
  if (F.light > 0.01) finaleDrawHeaven(F.light);
  // the low mist
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 4; i++) {
    const x = ((F.t * (8 + i * 3) + i * 380) % 1600) - 160, y = fl + 4 - i * 5;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 240);
    g.addColorStop(0, 'rgba(120,70,190,0.12)'); g.addColorStop(1, 'rgba(120,70,190,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 240, y - 50, 480, 100);
  }
  ctx.globalAlpha = 1;
  // THE REAPER
  if (!R.gone) {                                  // his blood under him
    ctx.save(); ctx.translate(R.x, fl + 1); ctx.scale(1, 0.18);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 150);
    g.addColorStop(0, `rgba(90,4,16,${0.6 * R.alpha})`); g.addColorStop(1, 'rgba(90,4,16,0)');
    ctx.fillStyle = g; ctx.fillRect(-150, -150, 300, 300); ctx.restore();
  }
  if (R.alpha > 0.01) {
    const jit = R.laugh > 0 ? Math.sin(F.t * 38) * 1.2 : 0, sc = FINALE.scale.reaper;
    if (R.dying) {                                 // his death of the fight (its pictures look right: turned to face Theron)
      const k = clamp(R.dieT / 0.3, 0, 1);
      if (k < 1) finDraw('reaper-wake', 0, R.x, fl, 1, sc, 1 - k);
      finDraw('reaper-death', finReaperDeathFrame(), R.x, fl, -1, sc, R.alpha * k);
    } else finDraw('reaper-wake', Math.round(R.f), R.x + jit, fl, 1, sc, R.alpha);
  }
  // Theron (with the picture he leaves, melting away)
  const tn = finTheronPic(), tf = finTheronFrame();
  if (T.prev) finDraw(T.prev.name, T.prev.f, T.x, fl, 1, FINALE.scale.theron, 1 - T.prev.t / 0.2);
  finDraw(tn, tf, T.x, fl, 1, FINALE.scale.theron, 1);
  if (T.dark > 0.02) {                            // the curse darkens him
    finDraw(tn, tf, T.x, fl, 1, FINALE.scale.theron, T.dark * (0.28 + 0.08 * Math.sin(F.t * 5)), 'brightness(0.3) sepia(1) hue-rotate(225deg) saturate(5)');
    ctx.save(); ctx.lineCap = 'round';
    for (const v of T.veins) {
      ctx.strokeStyle = `rgba(8,0,16,${0.7 * T.dark})`; ctx.lineWidth = 1.6; ctx.beginPath(); v.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'lighter';
    for (const v of T.veins) {
      ctx.strokeStyle = `rgba(170,70,255,${0.55 * T.dark})`; ctx.lineWidth = 0.7; ctx.beginPath(); v.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
    }
    ctx.restore();
  }
  // Angel
  if (A.shown && A.alpha > 0.01) {
    const cy = finAngelCrownY(), s = FINALE.scale.angel;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    storyGlow(A.x, cy + 50 * s, 120, '255,236,190', 0.22 * A.alpha);     // her golden-white light
    storyGlow(A.x, cy + 4, 30, '255,245,210', 0.35 * A.alpha);            // over her crown
    ctx.restore();
    finDraw('angel-fly', finAngelFrame(), A.x, cy, -1, s, A.alpha, A.white > 0.02 ? `brightness(${1 + A.white * 2.2})` : null);
  }
  // the light: glows, the curse, the particles
  ctx.globalCompositeOperation = 'lighter';
  if (R.alpha > 0.01 && R.eyes > 0.01) { const p = finReaperFace(); storyGlow(p.x, p.y, 16 + 6 * Math.sin(F.t * 9), '255,40,60', (0.35 + (R.laugh > 0 ? 0.25 * Math.abs(Math.sin(F.t * 11)) : 0)) * R.eyes * R.alpha); }
  ctx.globalCompositeOperation = 'source-over';
  if (F.reach > 0.01) finaleDrawArm();
  ctx.globalCompositeOperation = 'lighter';
  if (F.tendril > 0.02) finaleDrawCurse();
  if (T.dark > 0.02) { const ch = finTheronChest(), b = finTheronBox(); storyGlow(ch.x, ch.y, 34, '150,50,255', 0.25 * T.dark * (0.8 + 0.2 * Math.sin(F.t * 6))); storyGlow((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 60, '120,60,220', 0.12 * T.dark); }
  if (A.shown) { const b = finTheronBox(); storyGlow((b.x0 + b.x1) / 2 + 10, (b.y0 + b.y1) / 2, 70, '255,230,185', 0.16 * A.alpha); }   // her light on him
  if (A.hand > 0.05) { const h = finAngelHand(); storyGlow(h.x, h.y, 18, '255,240,200', 0.6 * A.hand); storyGlow(h.x, h.y, 6, '255,255,255', 0.9 * A.hand); }
  finaleDrawParts();
  ctx.globalCompositeOperation = 'source-over';
  // the screen
  ctx.setTransform(SS, 0, 0, SS, 0, 0);
  const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 200, VIEW_W / 2, VIEW_H / 2, 760);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(2,0,6,${0.6 + 0.3 * F.vign - 0.25 * F.light})`);
  ctx.fillStyle = vg; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (F.flash > 0) { ctx.fillStyle = `rgba(${F.flashCol},${F.flash * 0.6})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
  const bar = 62 * smooth(F.letter);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, VIEW_W, bar); ctx.fillRect(0, VIEW_H - bar, VIEW_W, bar);
  finaleBox();
  if (F.white > 0.001) {                          // white: first the light burns in, then everything is white
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,236,200,${0.7 * Math.min(1, F.white * 1.6)})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = `rgba(255,252,244,${Math.pow(smooth(F.white), 1.6)})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (F.fade > 0.001) { ctx.fillStyle = `rgba(0,0,0,${F.fade})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
  if (F.t < 7 && !F.skip) storyText('ESC  skip', VIEW_W - 70, 36, 12, '#8d84a8', Math.min(1, (7 - F.t)) * 0.7 * (1 - F.fade));
  drawNetScreen();
  return true;
}
function finDraw(name, f, x, y, face, s, alpha, filter) {   // a picture: its anchor (feet, or her crown) at x, y
  const im = FINALE_IMG[name], d = FINALE_SPR[name];
  if (!im || !im.ok || alpha <= 0) return;
  ctx.save(); ctx.globalAlpha = clamp(alpha, 0, 1);
  if (filter) ctx.filter = filter;
  ctx.translate(x, y); ctx.scale(face, 1);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(im, f * d.w, 0, d.w, d.h, -d.ax * s, -d.ay * s, d.w * s, d.h * s);
  ctx.restore();
}
function finaleDrawHeaven(k) {                      // the white light above Theron: a soft sun and rays down to him
  const x = FINALE.heaven.x, y = FINALE.heaven.y, T = FN.t;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  storyGlow(x, y, 300 * k + 40, '255,240,205', 0.34 * k);
  storyGlow(x, y, 90, '255,250,230', 0.7 * k);
  storyGlow(x, y, 26 + 4 * Math.sin(T * 3), '255,255,255', 0.95 * k);
  for (let i = 0; i < 12; i++) {                    // a crown of thin rays around it
    const a = i * TAU / 12 + T * 0.15, len = (70 + 30 * Math.sin(T * 1.3 + i * 2)) * k;
    ctx.strokeStyle = `rgba(255,246,220,${0.25 * k})`; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 20, y + Math.sin(a) * 20); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.stroke();
  }
  for (let i = 0; i < 7; i++) {                     // the rays down to him
    const sway = Math.sin(T * 0.4 + i * 1.7) * 18, top = x + (i - 3) * 14 + sway * 0.3, bot = x - 40 + (i - 3) * 62 + sway;
    const w0 = 6 + (i % 3) * 4, w1 = 34 + (i % 2) * 24;
    const a = (0.12 + 0.06 * Math.sin(T * 0.9 + i * 2.3)) * k;
    const g = ctx.createLinearGradient(0, y, 0, FINALE.floor);
    g.addColorStop(0, `rgba(255,246,220,${a})`); g.addColorStop(1, `rgba(255,236,190,${a * 0.15})`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(top - w0, y); ctx.lineTo(top + w0, y); ctx.lineTo(bot + w1, FINALE.floor); ctx.lineTo(bot - w1, FINALE.floor); ctx.closePath(); ctx.fill();
  }
  storyGlow(FN.theron.x + 10, FINALE.floor - 10, 140, '255,232,190', 0.14 * k);   // where the light falls
  ctx.restore();
}
function finArmPoint(u) {                            // a point of his arm of shadow (u: 0 = his shoulder, 1 = Theron's chest)
  const h = finReaperShoulder(), ch = finTheronChest(), t = FN.t;
  const mx = (h.x + ch.x) / 2, my = Math.min(h.y, ch.y) - 22;
  const x = (1 - u) * (1 - u) * h.x + 2 * (1 - u) * u * mx + u * u * ch.x, y = (1 - u) * (1 - u) * h.y + 2 * (1 - u) * u * my + u * u * ch.y;
  return { x: x + Math.sin(t * 4 + u * 9) * 2.2 * u, y: y + Math.cos(t * 3.3 + u * 7) * 2 * u };
}
function finaleDrawArm() {                           // THE REAPER's arm of shadow: black smoke that reaches, a claw at the end
  const F = FN, k = smooth(F.reach), n = 40, a = Math.min(1, k * 3);
  const pts = []; for (let i = 0; i <= n; i++) pts.push(finArmPoint((i / n) * k));
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let pass = 0; pass < 3; pass++) {             // a violet glow, the black arm, a thin violet vein inside
    ctx.globalCompositeOperation = pass === 1 ? 'source-over' : 'lighter';
    for (let i = 0; i < n; i++) {
      const u = i / n, w = lerp(13, 4.5, u) + Math.sin(F.t * 6 + i * 0.7) * 0.8;
      ctx.lineWidth = pass === 0 ? w + 4 : pass === 1 ? w : Math.max(0.6, w * 0.12);
      ctx.strokeStyle = pass === 0 ? `rgba(140,50,255,${0.22 * a})` : pass === 1 ? `rgba(8,2,14,${0.92 * a})` : `rgba(190,110,255,${0.55 * a * (0.6 + 0.4 * Math.sin(F.t * 9 - i * 0.5))})`;
      ctx.beginPath(); ctx.moveTo(pts[i].x, pts[i].y); ctx.lineTo(pts[i + 1].x, pts[i + 1].y); ctx.stroke();
    }
  }
  for (let i = 0; i < 6; i++) {                     // black smoke leaves it
    const u = ((F.t * 0.6 + i / 6) % 1) * k, p = finArmPoint(u);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.35 * a * (1 - u / Math.max(k, 0.01));
    const g = ctx.createRadialGradient(p.x, p.y - 6, 0, p.x, p.y - 6, 9); g.addColorStop(0, 'rgba(10,3,18,0.8)'); g.addColorStop(1, 'rgba(10,3,18,0)');
    ctx.fillStyle = g; ctx.fillRect(p.x - 9, p.y - 15, 18, 18); ctx.globalAlpha = 1;
  }
  // the claw: four fingers open toward his chest
  const tip = finArmPoint(k), back = finArmPoint(Math.max(0, k - 0.08)), an = Math.atan2(tip.y - back.y, tip.x - back.x);
  ctx.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) {
    ctx.globalCompositeOperation = pass ? 'source-over' : 'lighter';
    ctx.strokeStyle = pass ? 'rgba(10,2,16,0.95)' : 'rgba(190,110,255,0.6)'; ctx.lineWidth = pass ? 2.4 : 4.5;
    for (let i = 0; i < 4; i++) {
      const a = an + (i - 1.5) * 0.42, open = 0.6 + 0.4 * (1 - F.tendril), len = 11 + (i === 1 || i === 2 ? 3 : 0);
      const mx = tip.x + Math.cos(a) * len * 0.55, my = tip.y + Math.sin(a) * len * 0.55;
      ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.quadraticCurveTo(mx, my, tip.x + Math.cos(a + (i - 1.5) * 0.25 * open) * len, tip.y + Math.sin(a + (i - 1.5) * 0.25 * open) * len); ctx.stroke();
    }
  }
  ctx.restore();
}
function finaleDrawCurse() {                         // where it touches him: violet light and black lightning over the armour
  const F = FN, ch = finTheronChest(), k = F.tendril;
  ctx.save(); ctx.lineCap = 'round';
  storyGlow(ch.x, ch.y, 30, '170,50,255', 0.55 * k);
  storyGlow(ch.x, ch.y, 8, '235,200,255', 0.7 * k);
  for (let i = 0; i < 5; i++) {
    let x = ch.x, y = ch.y; const a0 = F.t * 2 + i * 1.3;
    ctx.strokeStyle = `rgba(180,90,255,${0.5 * k})`; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let j = 0; j < 4; j++) { x += Math.cos(a0 + j * 0.9 + Math.sin(F.t * 13 + i)) * 6; y += Math.sin(a0 + j * 1.1) * 7; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  ctx.restore();
}
function finaleDrawParts() {                         // (in 'lighter': what shines)
  for (const p of FN.parts) {
    const fade = Math.min(1, (p.max - p.life) / 0.25) * Math.min(1, p.life / 0.5);
    if (p.k === 'ember') { ctx.fillStyle = `rgba(255,${60 + 60 * fade | 0},60,${0.85 * fade})`; ctx.fillRect(p.x, p.y, 1.6, 1.6); }
    else if (p.k === 'wisp') { ctx.fillStyle = `rgba(170,80,255,${0.75 * fade})`; ctx.fillRect(p.x, p.y, 1.3, 2.6); }
    else if (p.k === 'gold') { storyGlow(p.x, p.y, 5, '255,226,160', 0.3 * fade); ctx.fillStyle = `rgba(255,248,220,${0.9 * fade})`; ctx.fillRect(p.x - 0.7, p.y - 0.7, 1.5, 1.5); }
    else if (p.k === 'dust') { ctx.fillStyle = `rgba(190,160,230,${0.25 * fade})`; ctx.fillRect(p.x, p.y, 1.2, 1.2); }
    else if ((p.k === 'flow' || p.k === 'beam') && p.px !== undefined) {
      const col = p.k === 'flow' ? '160,60,255' : '255,236,190';
      storyGlow(p.px, p.py, p.k === 'flow' ? 6 : 7, col, 0.5 * fade);
      ctx.fillStyle = p.k === 'flow' ? `rgba(220,180,255,${fade})` : `rgba(255,255,240,${fade})`; ctx.fillRect(p.px - 0.8, p.py - 0.8, 1.7, 1.7);
    }
  }
  ctx.globalCompositeOperation = 'source-over';
  for (const p of FN.parts) {                         // what is not light: smoke, ash, feathers
    const fade = Math.min(1, (p.max - p.life) / 0.3) * Math.min(1, p.life / 0.6);
    if (p.k === 'smoke') {
      ctx.globalAlpha = (p.dust ? 0.5 : 0.75) * fade;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      g.addColorStop(0, p.dust ? 'rgba(80,70,95,0.35)' : p.red ? 'rgba(110,8,24,0.35)' : 'rgba(12,4,20,0.5)'); g.addColorStop(1, 'rgba(12,4,20,0)');
      ctx.fillStyle = g; ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }
    else if (p.k === 'blood') { ctx.globalAlpha = 0.9 * fade; ctx.fillStyle = '#8a0a1c'; ctx.fillRect(p.x - 1, p.y - 1, 2.2, 2.6); }
    else if (p.k === 'ash') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = 0.85 * fade; ctx.fillStyle = Math.floor(p.r * 10) % 3 ? '#140508' : '#5a0d16'; ctx.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r); ctx.restore(); }
    else if (p.k === 'feather') {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = 0.9 * fade;
      ctx.fillStyle = '#f4f1ea'; ctx.beginPath(); ctx.ellipse(0, 0, 4.2, 1.5, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#b9b3c6'; ctx.fillRect(-4.5, -0.25, 9, 0.5);
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
}
function finaleBox() {                               // the dialogue: like the opening story's
  const F = FN;
  if (F.box <= 0.01) return;
  const say = F.say || F.lastSay;
  if (F.say) F.lastSay = F.say;
  if (!say) return;
  const a = smooth(F.box), W = 820, H = 118, x = (VIEW_W - W) / 2, y = VIEW_H - 62 - H - 14 + (1 - a) * 18, col = FINALE.colors[say.who];
  const edge = say.who === 'reaper' ? '200,40,60' : say.who === 'angel' ? '255,225,160' : '150,110,220';
  ctx.save(); ctx.globalAlpha = a;
  const g = ctx.createLinearGradient(0, y, 0, y + H);
  g.addColorStop(0, 'rgba(18,12,30,0.92)'); g.addColorStop(1, 'rgba(8,6,14,0.95)');
  ctx.fillStyle = g; ctx.fillRect(x, y, W, H);
  ctx.strokeStyle = `rgba(${edge},0.55)`; ctx.lineWidth = 1.5; ctx.strokeRect(x + 0.75, y + 0.75, W - 1.5, H - 1.5);
  ctx.strokeStyle = `rgba(${edge},0.18)`; ctx.strokeRect(x + 5, y + 5, W - 10, H - 10);
  for (const [cx, cy] of [[x, y], [x + W, y], [x, y + H], [x + W, y + H]]) { ctx.fillStyle = `rgb(${edge})`; ctx.fillRect(cx - 3, cy - 3, 6, 6); }
  const fc = FINALE_FACES[say.who], im = FINALE_IMG[fc[0]], fx = x + 16, fy = y + 16, fs = H - 32;
  ctx.fillStyle = '#050309'; ctx.fillRect(fx, fy, fs, fs);
  if (im && im.ok) { ctx.imageSmoothingEnabled = false; ctx.drawImage(im, fc[1], fc[2], fc[3], fc[3], fx, fy, fs, fs); }
  ctx.strokeStyle = col; ctx.globalAlpha = a * 0.7; ctx.strokeRect(fx - 0.5, fy - 0.5, fs + 1, fs + 1); ctx.globalAlpha = a;
  const tx = fx + fs + 20;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '3px';
  ctx.font = `700 15px ${F_DISPLAY}`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillStyle = col; ctx.fillText(FINALE.names[say.who].toUpperCase(), tx, y + 18);
  if ('letterSpacing' in ctx) ctx.letterSpacing = say.style === 'whisper' ? '2px' : '0.5px';
  ctx.font = `${say.style === 'whisper' ? 'italic ' : ''}400 20px ${F_BODY}`; ctx.fillStyle = say.style === 'whisper' ? '#d8b8e8' : '#efe8f6';
  const lines = storyWrap(say.text.slice(0, Math.floor(say.shown)), W - (tx - x) - 30);
  lines.forEach((ln, i) => ctx.fillText(ln, tx + (say.style === 'whisper' ? Math.sin(F.t * 7 + i) * 0.8 : 0), y + 46 + i * 26));
  if (say.typed && F.say) {
    ctx.fillStyle = `rgba(${edge},${0.5 + 0.5 * Math.sin(F.t * 6)})`;
    const ax = x + W - 26, ay = y + H - 24 + Math.sin(F.t * 5) * 2;
    ctx.beginPath(); ctx.moveTo(ax - 6, ay); ctx.lineTo(ax + 6, ay); ctx.lineTo(ax, ay + 7); ctx.closePath(); ctx.fill();
  }
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.restore();
}
function finaleDrawEnd() {                           // white; THE END; the curse creeps in from the edges; THERON WILL RETURN...
  const t = FN.end.t, W = VIEW_W, H = VIEW_H;
  ctx.fillStyle = '#fffcf4'; ctx.fillRect(0, 0, W, H);
  const warm = ctx.createRadialGradient(W / 2, H / 2 - 30, 40, W / 2, H / 2, 700);
  warm.addColorStop(0, 'rgba(255,236,190,0.35)'); warm.addColorStop(1, 'rgba(230,220,235,0)');
  ctx.fillStyle = warm; ctx.fillRect(0, 0, W, H);
  // the curse is not gone: dark violet smoke at the edges
  const dk = smooth(clamp((t - 3) / 3, 0, 1));
  if (dk > 0) {
    for (let i = 0; i < 40; i++) {
      const side = i % 4, u = ((i * 0.618) % 1) * (side < 2 ? W : H), wob = Math.sin(t * 0.7 + i) * 24;
      const x = side === 0 ? u : side === 1 ? u : side === 2 ? -20 + wob : W + 20 + wob;
      const y = side === 0 ? -20 + wob : side === 1 ? H + 20 + wob : u;
      const r = (70 + (i * 37) % 60) * (0.6 + 0.4 * dk);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(30,6,44,${0.4 * dk})`); g.addColorStop(1, 'rgba(30,6,44,0)');
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const ta = smooth(clamp((t - 0.6) / 1.8, 0, 1));
  if (ta > 0) {
    ctx.globalAlpha = ta;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '18px';
    ctx.font = `700 84px ${F_DISPLAY}`;
    ctx.shadowColor = 'rgba(255,200,120,0.7)'; ctx.shadowBlur = 26;
    const g = ctx.createLinearGradient(0, H / 2 - 80, 0, H / 2);
    g.addColorStop(0, '#3a2a44'); g.addColorStop(1, '#16101e');
    ctx.fillStyle = g; ctx.fillText(FINALE.title, W / 2 + 9, H / 2 - 40);
    ctx.shadowBlur = 0;
    const lw = 280 * smooth(clamp((t - 1.4) / 1.6, 0, 1));
    ctx.fillStyle = 'rgba(170,130,70,0.7)'; ctx.fillRect(W / 2 - lw, H / 2 + 14, lw * 2, 1.5);
  }
  const txt = FINALE.sub, n = Math.min(txt.length, Math.floor(Math.max(0, t - 3.4) * 11));
  if (n > 0) {
    ctx.globalAlpha = 1;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '8px';
    ctx.font = `700 26px ${F_DISPLAY}`;
    ctx.shadowColor = 'rgba(140,40,220,0.8)'; ctx.shadowBlur = 16;
    ctx.fillStyle = '#4a1670'; ctx.fillText(txt.slice(0, n), W / 2 + 4, H / 2 + 64);
    ctx.shadowBlur = 0;
  }
  if (t >= FINALE.keyAt) {
    ctx.globalAlpha = clamp((t - FINALE.keyAt) / 0.5, 0, 1) * (0.55 + 0.35 * Math.sin(t * 3));
    if ('letterSpacing' in ctx) ctx.letterSpacing = '3px';
    ctx.font = `600 13px ${F_DISPLAY}`; ctx.fillStyle = '#6d5f78';
    ctx.fillText('PRESS ENTER OR CLICK: MAIN MENU', W / 2, H - 70);
  }
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.restore();
}
