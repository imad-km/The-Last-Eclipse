'use strict';
// ---------------------------------------------------------------------
// 8g. THE OPENING STORY (main menu > Singleplayer, before the game)
//    A scene of its own, on its own map (the dark forest): the game, its maps and multiplayer are not touched.
//    1  The dying soldier: Theron walks through the dark forest with his lantern, hears a groan, kneels by a
//       wounded soldier, who speaks of the Reaper and dies.
//    2  The girl: in front of him, out of the night, a girl comes by a teleportation (Angel - no wings: a girl of the forest).
//    3  "Close your eyes": a purple circle under him, runes, light, and he is gone. She looks at the empty place.
//       Black. "BEYOND THE FOREST..." - then the game begins (the ruins, Theron at his place, the usual arrival).
//    Keys: Enter / Space / J = the next line of the dialogue, Esc = skip the whole story.
//    The pictures: assets/story/ (cut by tools/story_cut.py from your sheets in assets/story/source/).
// ---------------------------------------------------------------------
const STORY = {
  floor: 642,            // y of the forest floor (your red line)
  scale: 0.5,            // the size of the characters (Theron as tall as in the game)
  walk: 74,              // Theron's walking speed (px/s)
  theronStart: 46,       // he comes from behind the rocks on the left (your blue line: forest-front.png)
  stopHear: 300,         // where he hears the groan
  kneelAt: 462,          // where he kneels (by the soldier's feet)
  soldierX: 548,         // the middle of the soldier
  tree: { dx: 62, scale: 0.64, sink: 6 },   // the big tree he leans on: its trunk this far right of him, its size, how deep its roots go under the floor
  angelX: 1072,          // the girl, under the big tree
  angelCall: 760,        // where Theron is when she comes (her teleportation)
  angelArrive: 1.7,      // seconds of light before she is there (assets/story/sounds/appear.mp3, your whoosh, is loudest at 1.7 s)
  theronAngel: 918,      // where Theron stops in front of her
  darkness: 0.955,       // how dark the forest is (1 = black)
  lantern: 215,          // the light of the lantern (radius)
  mapLight: 0.78,        // the forest picture itself is drawn this bright (1 = as painted)
  rain: 420,             // raindrops falling at once (over the whole forest)
  typeSpeed: 34,         // letters per second in the dialogue
  title: 'BEYOND THE FOREST...',
  colors: { theron: '#c9a8ff', angel: '#eef0ff', soldier: '#d9b98a' },
  names: { theron: 'Theron', angel: 'Angel', soldier: 'Soldier' },
};
// the pictures (tools/story_cut.py writes the numbers in tools/story_data.json)
const STORY_SPR = {
  foot: 10,
  'theron-walk': { frames: 10, w: 196, h: 221, fps: 9, lamp: [[41.4, -86.4], [42.9, -86.4], [40.6, -83.4], [34.6, -89.2], [43, -86.4], [39.6, -87.8], [43.7, -85.8], [36.5, -83.9], [33.8, -75.9], [42.1, -82.8]] },
  'theron-idle': { frames: 10, w: 180, h: 222, fps: 6, lamp: [[40.3, -85.3], [43.2, -85.4], [41.1, -86.6], [39.7, -87.1], [43.5, -83.3], [42, -82.9], [42.1, -83.7], [43, -84.7], [42, -84.1], [41.7, -84.7]] },
  'theron-kneel': { frames: 4, w: 174, h: 180, fps: 8, lamp: [[45.5, -68], [56.7, -48.5], [58.4, -29.5], [49.5, -27.1]] },
  'angel-idle': { frames: 10, w: 76, h: 198, fps: 6 },
  'angel-talk': { frames: 10, w: 128, h: 194, fps: 8 },
  soldier: { frames: 8, w: 172, h: 143, fps: 6 },  // sitting against the tree, facing left: 0 head down ... 3 head up ... 7 head down
};
const STORY_FACES = {                              // the heads shown in the dialogue box: [picture, x, y, size] in the first frame
  theron: ['theron-idle', 58, 2, 64], angel: ['angel-idle', 13, 6, 52], soldier: ['soldier', 3 * 172 + 99, 1, 48],   // (the soldier: his 4th frame, head up)
};
const STORY_TREE = { w: 823, h: 467, trunk: 451 };   // assets/story/tree.png (tools/story_cut.py)
const STORY_IMG = {};
// your sounds (assets/story/sounds/): the rain and its thunder, Theron's steps, a wolf far away, the teleportation
const STORY_SND_FILES = { rain: 'rain.mp3', thunder: 'thunder.mp3', walk: 'walk.mp3', wolf: 'wolf.mp3', teleport: 'teleport.mp3', appear: 'appear.mp3' };
const STORY_VOL = { rain: 0.55, thunder: 0.8, walk: 0.75, wolf: 0.5, teleport: 0.9, appear: 0.8 };
const STORY_SND = {};
function storySndLoad() {
  for (const k in STORY_SND_FILES) {
    if (STORY_SND[k]) continue;
    const a = new Audio(); a.preload = 'auto'; a.src = 'assets/story/sounds/' + STORY_SND_FILES[k];
    a.addEventListener('canplaythrough', () => { a.ok = true; }); a.addEventListener('error', () => { a.bad = true; });
    a.want = 0; a.vol = 0; STORY_SND[k] = a;
  }
}
function storySndOk(k) { const a = STORY_SND[k]; return !!(a && !a.bad && (a.ok || a.readyState >= 3)); }
function storyPlay(k, vol) {                       // once
  const a = STORY_SND[k]; if (!a || a.bad) return false;
  try { a.loop = false; a.currentTime = 0; a.want = vol === undefined ? STORY_VOL[k] : vol; a.vol = a.want; a.volume = Sfx.isMuted() ? 0 : a.vol; const pr = a.play(); if (pr && pr.catch) pr.catch(() => {}); } catch (e) { return false; }
  return true;
}
function storyLoopSnd(k, on, vol) {                // a loop that fades in and out (the rain, the steps)
  const a = STORY_SND[k]; if (!a || a.bad) return false;
  a.loop = true; a.want = on ? (vol === undefined ? STORY_VOL[k] : vol) : 0;
  if (on && a.paused) { try { const pr = a.play(); if (pr && pr.catch) pr.catch(() => {}); } catch (e) {} }
  return true;
}
function storySndUpdate(dt) {                      // the fades, and M (mute)
  const mute = Sfx.isMuted();
  for (const k in STORY_SND) {
    const a = STORY_SND[k];
    if (!a.loop) { if (!a.paused) a.volume = mute ? 0 : clamp(a.vol, 0, 1); continue; }
    a.vol = approach(a.vol, a.want, dt * (a.want > a.vol ? 1.2 : 2.5));
    a.volume = mute ? 0 : clamp(a.vol, 0, 1);
    if (a.vol <= 0.001 && a.want === 0 && !a.paused) a.pause();
  }
}
function storySndStop() { for (const k in STORY_SND) { const a = STORY_SND[k]; a.want = 0; if (!a.loop) { try { a.pause(); } catch (e) {} } } }
let S = null;                                     // the story being played

function storyLoad() {                            // the pictures load the first time the story starts
  const files = ['forest', 'forest-front', 'tree', 'theron-walk', 'theron-idle', 'theron-kneel', 'angel-idle', 'angel-talk', 'soldier'];
  for (const n of files) {
    if (STORY_IMG[n]) continue;
    const im = new Image(); im.onload = () => { im.ok = true; }; im.src = 'assets/story/' + n + '.png'; STORY_IMG[n] = im;
  }
  storySndLoad();
  for (const v of ['arcane/magic-circle', 'arcane/blink-out', 'arcane/portal-summon_void', 'explosions/arcane-burst', 'arcane/teleport-in']) vfxSheet(v);
}
function storyReady() { return Object.values(STORY_IMG).every(im => im.ok) && (Object.keys(STORY_SND).every(k => storySndOk(k) || STORY_SND[k].bad) || S.t > 6); }   // (the sounds wait 6 s at most)

// ---- start, keys, end ----
function storyStart() {
  Sfx.init(); Sfx.menuMusic(false);
  hideMenu();
  storyLoad();
  G.mode = 'story'; clearInput();
  try { canvas.focus({ preventScroll: true }); } catch (e) {}
  S = {
    t: 0, dt: 0, fade: 1, fadeTo: 1, fadeSpeed: 1, box: 0, letter: 0, vign: 0, flash: 0, flashCol: '200,160,255', hint: 0, waitLoad: true,
    cam: { x: 220, y: 520, z: 1.75, tx: 220, ty: 520, tz: 1.75, k: 2.2 },
    theron: { x: STORY.theronStart, face: 1, anim: 'idle', t: 0, rev: false, hidden: false, alpha: 1, white: 0, lastF: -1 },
    angel: { x: STORY.angelX, face: -1, anim: 'idle', t: 0, cast: false, shown: false, alpha: 0, white: 0 },   // (not there yet: she comes by a teleportation)
    soldier: { x: STORY.soldierX, alive: true, t: 0, anim: 'idle', breath: 1.5, dim: 0 },
    say: null, title: null, magic: null, parts: [], fog: [], rain: [], speaker: null, skip: false, done: false, lightning: 0,
  };
  for (let i = 0; i < STORY.rain; i++) S.rain.push(storyDrop(true));
  for (let i = 0; i < 9; i++) S.fog.push({ x: rand(-200, 1400), y: rand(470, 690), r: rand(160, 300), v: rand(6, 16) * (Math.random() < 0.5 ? -1 : 1), a: rand(0.05, 0.11) });
  S.gen = storyScript();
}
function storyKey(e) {                            // the keys during the story (js/09-main.js)
  const k = (e.key || '').toLowerCase();
  e.preventDefault();
  if (e.repeat || !S) return;
  if (k === 'escape') { storySkip(); return; }
  if (k === 'm') { Sfx.toggleMute(); return; }
  if (k === 'enter' || k === ' ' || k === 'j') {
    const s = S.say;
    if (s && !s.typed) { s.shown = s.text.length; s.typed = true; }   // the whole line at once
    else if (s) s.hold = 0;                                            // the next line
  }
}
function storySkip() { if (!S || S.skip || S.done) return; S.skip = true; S.fadeTo = 1; S.fadeSpeed = 2.2; }
function storyFinish() {                          // the game begins: the ruins, Theron at his place
  if (!S) return;
  S.done = true;
  Sfx.storyAmbience(false);
  for (const k in STORY_SND) { const a = STORY_SND[k]; if (a.loop) a.want = 0; }   // the rain and the steps fade away
  setTimeout(() => { if (!S) for (const k in STORY_SND) { try { STORY_SND[k].pause(); } catch (e) {} } }, 1800);
  const fadeOut = () => { if (S) return; let left = false; for (const k in STORY_SND) { const a = STORY_SND[k]; if (a.loop && !a.paused) { a.vol = Math.max(0, a.vol - 0.04); a.volume = a.vol; if (a.vol > 0) left = true; } } if (left) setTimeout(fadeOut, 40); };
  fadeOut();
  try { localStorage.setItem('alexander.story1', '1'); } catch (e) {}   // seen (Singleplayer plays it every time; Esc skips it)
  S = null;
  useHero('alexander');
  beginGame();                                    // the loading screen, the map, the arrival of the hero (js/08e-intro.js)
  tutorialArm();                                  // then the tutorial (js/08j-tutorial.js)
}

// ---- the script: one step per frame (a generator) ----
function* storyWait(s) { const end = S.t + s; while (S.t < end) yield; }
function* storyWalk(x, speed) {
  const a = S.theron; a.face = x >= a.x ? 1 : -1; storyAnim('walk');
  S.stepsFile = storyLoopSnd('walk', true);       // your steps (the code-made ones if the file is not there)
  while (Math.abs(a.x - x) > 0.5) { a.x = approach(a.x, x, (speed || STORY.walk) * S.dt); yield; }
  a.x = x; storyAnim('idle');
  storyLoopSnd('walk', false);
}
function storyAnim(name, rev) { const a = S.theron; if (a.anim === name && !rev) return; a.anim = name; a.t = 0; a.rev = !!rev; }
function* storyKneel(down) {
  storyAnim('kneel', !down); if (down) Sfx.storyKneel(0);
  yield* storyWait(4 / STORY_SPR['theron-kneel'].fps + 0.15);
  if (!down) storyAnim('idle');
}
function* storySay(who, text, extra) {            // a line of the dialogue: typed letter by letter, then it waits
  S.say = { who, text, shown: 0, typed: false, hold: 1.1 + text.length * 0.045 + (extra || 0), blip: 0 };
  S.speaker = who;
  if (who === 'angel') { S.angel.anim = 'talk'; S.angel.t = 0; }
  if (who === 'soldier') { S.soldier.anim = 'talk'; S.soldier.t = 0; }   // he lifts his head to speak
  while (S.say && (!S.say.typed || S.say.hold > 0)) yield;
  if (who === 'angel' && !S.angel.cast) { S.angel.anim = 'lower'; S.angel.t = 0; }   // her hand goes back down
  if (who === 'soldier') { S.soldier.anim = 'lower'; S.soldier.t = 0; }  // ...and lets it fall again
  S.say = null;
}
function storyCam(x, y, z, k) { const c = S.cam; c.tx = x; c.ty = y; c.tz = z; c.k = k || 2.2; }
function* storyScript() {
  while (!storyReady()) yield;                    // the pictures first
  S.waitLoad = false;
  Sfx.storyAmbience(true);
  storyLoopSnd('rain', true);                     // your rain, and its thunder with a flash of lightning
  if (storyPlay('thunder')) S.flashAt = S.t + 0.3;
  S.wolfAt = S.t + 5.5;                           // a wolf, far away
  S.fadeTo = 0; S.fadeSpeed = 0.5; S.hint = 6;
  // ---- 1: the dying soldier ----
  yield* storyWait(1.2);
  yield* storyWalk(STORY.stopHear);
  Sfx.storyGroan(-0.1); S.soldier.breathing = true;
  S.mark = { t: 0 };                              // a "?" over Theron
  storyCam(400, 540, 1.75, 1.4);
  yield* storyWait(1.6);
  S.mark = null;
  yield* storyWalk(STORY.kneelAt, 62);
  storyCam(500, 568, 2.15, 1.5);
  yield* storyKneel(true);
  yield* storyWait(0.6);
  yield* storySay('theron', 'What happened to you?');
  Sfx.storyBreath(0);
  yield* storySay('soldier', 'The... Reaper...', 0.4);
  yield* storySay('theron', 'The Reaper? Where is he?');
  Sfx.storyBreath(0);
  yield* storySay('soldier', 'He... slaughtered everyone... beyond the forest...', 0.6);
  S.soldier.alive = false; S.soldier.breathing = false; Sfx.storyLastBreath(0);   // he dies: his head falls, he does not move again
  { const m = storySoldierMouth(); storyPuff(m.x, m.y); }
  S.wolfAt = S.t + 1.8;                           // ...and a wolf answers, far away
  storyCam(520, 575, 2.35, 0.6);
  yield* storyWait(2.4);
  storyCam(560, 540, 1.75, 1.2);
  yield* storyKneel(false);
  yield* storyWait(0.7);
  // ---- 2: the girl: she comes out of the night, in front of him (a teleportation) ----
  yield* storyWalk(STORY.angelCall);
  storyCam((STORY.angelCall + STORY.angelX) / 2 + 20, 548, 1.85, 1.6);
  S.arrive = { x: STORY.angelX, t: 0 };
  S.appFile = storyPlay('appear');                // the sound of her coming (assets/story/sounds/appear.mp3)
  if (!S.appFile) Sfx.storyChime();
  yield* storyWait(STORY.angelArrive);
  const an = S.angel;
  an.shown = true; an.seen = true; an.white = 1; an.t = 0;
  S.flash = 0.3; S.flashCol = '200,160,255'; if (!S.appFile) Sfx.storyFlash();
  storyBurst(an.x, STORY.floor - 50, 36);
  S.mark = { t: 0, ch: '!' };                     // "!" over Theron
  yield* storyWait(1.7);
  S.mark = null;
  S.arrive = null;
  yield* storyWalk(STORY.theronAngel, 60);
  storyCam(990, 548, 2.0, 1.4);
  yield* storyWait(0.6);
  yield* storySay('theron', 'What are you doing out here?');
  yield* storySay('angel', "I've been waiting for you.");
  yield* storySay('theron', 'Waiting for me?');
  yield* storySay('angel', 'I can help you find the Reaper.');
  yield* storySay('theron', 'How can you help me?');
  yield* storySay('angel', 'Close your eyes.', 0.3);
  // ---- 3: the teleportation ----
  S.vign = 0.0001; Sfx.storyHeart();
  yield* storyWait(0.7); Sfx.storyHeart();
  S.angel.cast = true; S.angel.anim = 'talk'; Sfx.storyChime();
  storyCam(960, 560, 2.1, 1.2);
  S.magic = { x: S.theron.x, t: 0, flash: -1, runes: 0 };
  S.telFile = storyPlay('teleport');             // the sound of the spell (assets/story/sounds/teleport.mp3: your whoosh, 0.6 s later, so it is loudest on the flash at 2.3 s)
  if (!S.telFile) Sfx.storyCharge();
  yield* storyWait(2.3);
  S.magic.flash = 0; S.flash = 1; S.flashCol = '225,190,255'; if (!S.telFile) Sfx.storyFlash(); S.theron.hidden = true;
  storyBurst(S.magic.x, STORY.floor - 50, 70);
  yield* storyWait(0.5);
  S.vign = 0; S.angel.cast = false; S.angel.anim = 'idle';
  storyCam(1010, 556, 2.2, 0.8);                  // she looks at the empty place
  yield* storyWait(3.0);
  S.fadeTo = 1; S.fadeSpeed = 0.6;
  yield* storyWait(2.0);
  // ---- BEYOND THE FOREST... ----
  S.title = { t: 0 }; Sfx.storyTitle();
  yield* storyWait(4.6);
  storyFinish();
}

// ---- every frame ----
function storyFrame(dt) {
  if (!S) return;
  G.time += dt; S.dt = dt; S.t += dt;
  if (S.skip && S.fade >= 0.99) { storyFinish(); return; }
  if (!S.skip && S.gen) { const r = S.gen.next(); if (!S) return; if (r.done) S.gen = null; }
  storyUpdate(dt);
  storyRender();
}
function storyUpdate(dt) {
  const c = S.cam, k = 1 - Math.exp(-c.k * dt);
  c.x = lerp(c.x, c.tx, k); c.y = lerp(c.y, c.ty, k); c.z = lerp(c.z, c.tz, k);
  if (!S.say && S.theron.anim === 'walk') { c.tx = clamp(S.theron.x + 70, 0, 1280); }   // the view goes with him
  S.fade = approach(S.fade, S.fadeTo, dt * S.fadeSpeed);
  storySndUpdate(dt);
  if (S.wolfAt && S.t >= S.wolfAt) { S.wolfAt = 0; storyPlay('wolf'); }
  if (S.flashAt && S.t >= S.flashAt) { S.flashAt = 0; S.lightning = 1; }
  S.lightning = Math.max(0, S.lightning - dt * (S.lightning > 0.6 ? 1.2 : 2.6));
  for (const r of S.rain) {                       // the rain falls; on the floor it splashes
    r.x += r.vx * dt; r.y += r.vy * dt;
    if (r.y >= r.floor) {
      if (Math.random() < 0.5) S.parts.push({ k: 'splash', x: r.x, y: r.floor, vx: rand(-25, 25), vy: -rand(30, 70), life: 0.25, max: 0.25 });
      Object.assign(r, storyDrop(false));
    }
  }
  S.flash = Math.max(0, S.flash - dt * 1.1);
  S.hint = Math.max(0, S.hint - dt);
  S.box = approach(S.box, S.say ? 1 : 0, dt * 5);
  S.letter = approach(S.letter, S.title || S.waitLoad ? 0 : 1, dt * 1.5);
  if (S.vign > 0) S.vign = Math.min(1, S.vign + dt * 1.2);
  if (S.mark) S.mark.t += dt;
  // Theron: his animation, his steps
  const a = S.theron, spr = STORY_SPR['theron-' + a.anim];
  a.t += dt;
  const f = storyTheronFrame();
  if (a.anim === 'walk' && f !== a.lastF && (f === 2 || f === 7) && !S.stepsFile) Sfx.storyStep(storyPan(a.x));
  if (a.anim === 'walk' && f !== a.lastF && f === 4 && Math.random() < 0.35) Sfx.storyLantern(storyPan(a.x));
  a.lastF = f;
  // the girl: she comes (a pillar of light, then her, white, then herself)
  const an = S.angel;
  an.t += dt;
  if (an.shown) { an.alpha = Math.min(1, an.alpha + dt * 4); an.white = Math.max(0, an.white - dt * 0.9); }
  const ar = S.arrive;
  if (ar) {
    ar.t += dt;
    const g = clamp(ar.t / STORY.angelArrive, 0, 1);
    if (ar.t < STORY.angelArrive) for (let i = 0; i < 1 + g * 3; i++) if (Math.random() < dt * 30) {   // the sparks turn and fall into the place where she will be
      const a0 = rand(0, TAU), r = rand(40, 90);
      S.parts.push({ k: 'spark', x: ar.x + Math.cos(a0) * r, y: STORY.floor - 50 + Math.sin(a0) * r * 0.6, vx: -Math.cos(a0) * r * 1.4, vy: -Math.sin(a0) * r * 0.84, life: 0.7, max: 0.7 });
    }
    if (ar.t < STORY.angelArrive && Math.random() < dt * 5) S.parts.push({ k: 'rune', x: ar.x + rand(-40, 40), y: STORY.floor - rand(0, 20), vx: 0, vy: -rand(20, 45), life: rand(0.8, 1.3), max: 1.3, g: Math.floor(rand(0, 6)) });
  }
  // the soldier breathes, then not
  const s = S.soldier;
  s.t += dt;
  if (!s.alive) s.dim = Math.min(1, s.dim + dt * 0.5);
  if (s.breathing) { s.breath -= dt; if (s.breath <= 0) { s.breath = rand(1.8, 2.6); const m = storySoldierMouth(); storyPuff(m.x, m.y); if (Math.random() < 0.5) Sfx.storyBreath(storyPan(s.x)); } }
  // the dialogue: letter by letter
  const say = S.say;
  if (say) {
    if (!say.typed) {
      const n = Math.min(say.text.length, say.shown + dt * STORY.typeSpeed);
      if (Math.floor(n / 2) !== Math.floor(say.shown / 2) && say.text[Math.floor(n)] !== ' ') Sfx.storyBlip(say.who);
      say.shown = n; if (n >= say.text.length) say.typed = true;
    } else say.hold -= dt;
  }
  // the forest lives: crickets, an owl, leaves, motes, fireflies
  if (Math.random() < dt * 0.9) Sfx.storyCricket(rand(-0.8, 0.8));
  if (Math.random() < dt * 0.05) Sfx.storyOwl(rand(-0.9, 0.9));
  if (Math.random() < dt * 2.2) S.parts.push({ k: 'leaf', x: rand(-50, 1330), y: rand(-20, 300), vx: rand(-18, -4), vy: rand(16, 34), life: rand(8, 14), max: 14, r: rand(1.6, 3), rot: rand(0, TAU), vr: rand(-2, 2), col: Math.random() < 0.5 ? '#3a1e36' : '#2a2030' });
  if (Math.random() < dt * 3) S.parts.push({ k: 'fly', x: rand(0, 1280), y: rand(520, 640), vx: rand(-10, 10), vy: rand(-8, 8), life: rand(3, 6), max: 6, ph: rand(0, TAU) });
  if (!a.hidden && Math.random() < dt * 4) { const l = storyLamp(); S.parts.push({ k: 'ember', x: l.x + rand(-3, 3), y: l.y - 4, vx: rand(-8, 8), vy: -rand(14, 34), life: rand(0.6, 1.2), max: 1.2 }); }
  if (S.angel.seen && Math.random() < dt * 5) S.parts.push({ k: 'mote', x: S.angel.x + rand(-30, 30), y: STORY.floor - rand(0, 110), vx: rand(-6, 6), vy: -rand(6, 18), life: rand(1.5, 3), max: 3 });
  // the magic
  const m = S.magic;
  if (m) {
    m.t += dt;
    if (m.flash < 0) {
      const g = clamp(m.t / 2.2, 0, 1);
      for (let i = 0; i < 1 + g * 4; i++) if (Math.random() < dt * 30) {
        const an = rand(0, TAU), r = rand(30, 78) * (0.6 + g * 0.4);
        S.parts.push({ k: 'spark', x: m.x + Math.cos(an) * r, y: STORY.floor - 3 + Math.sin(an) * r * 0.26, vx: -Math.sin(an) * 30, vy: -rand(40, 140), life: rand(0.6, 1.2), max: 1.2, spin: an, r0: r, cx: m.x });
      }
      if (Math.random() < dt * (2 + g * 6)) { S.parts.push({ k: 'rune', x: m.x + rand(-60, 60), y: STORY.floor - rand(0, 30), vx: 0, vy: -rand(20, 50), life: rand(1, 1.6), max: 1.6, g: Math.floor(rand(0, 6)) }); if (Math.random() < 0.3) Sfx.storyRune(storyPan(m.x)); }
      if (S.angel.cast && Math.random() < dt * 22) {   // her magic runs from her hand to the circle
        const h = storyHand();
        S.parts.push({ k: 'stream', x: h.x, y: h.y, tx: m.x, ty: STORY.floor - 40, life: rand(0.5, 0.8), max: 0.8, a: rand(0, TAU) });
      }
    } else m.flash += dt;
  }
  for (let i = S.parts.length - 1; i >= 0; i--) {
    const p = S.parts[i];
    p.life -= dt;
    if (p.life <= 0) { S.parts.splice(i, 1); continue; }
    if (p.k === 'stream') { const u = 1 - p.life / p.max; p.px = lerp(p.x, p.tx, u * u) + Math.sin(p.a + u * 8) * 10 * (1 - u); p.py = lerp(p.y, p.ty, u) - Math.sin(u * Math.PI) * 30; continue; }
    if (p.k === 'spark' && p.cx !== undefined) { p.spin += dt * 2.2; p.x = p.cx + Math.cos(p.spin) * p.r0 * (p.life / p.max); }
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.k === 'leaf') { p.rot += p.vr * dt; p.vx += Math.sin(S.t * 0.7 + p.y * 0.02) * 6 * dt; }
    if (p.k === 'puff') { p.vx *= 1 - dt * 0.8; p.vy *= 1 - dt * 0.8; p.r += dt * 6; }
    if (p.k === 'splash') p.vy += 500 * dt;
    if (p.k === 'fly') { p.vx += Math.sin(S.t * 1.3 + p.ph) * 12 * dt; p.vy += Math.cos(S.t * 1.1 + p.ph) * 10 * dt; }
  }
  for (const fg of S.fog) { fg.x += fg.v * dt; if (fg.x < -400) fg.x = 1680; if (fg.x > 1680) fg.x = -400; }
}
function storyDrop(any) {                         // a raindrop (anywhere at the start, then from the top)
  return { x: rand(-120, 1320), y: any ? rand(-40, 700) : rand(-60, -10), vx: -70 + rand(-10, 10), vy: rand(640, 820), len: rand(9, 16), floor: STORY.floor + rand(-6, 10) };
}
function storyPan(x) { return clamp((x - S.cam.x) / 640, -1, 1) * 0.7; }
function storyPuff(x, y) { for (let i = 0; i < 6; i++) S.parts.push({ k: 'puff', x: x + rand(-3, 3), y: y + rand(-2, 2), vx: -rand(8, 22), vy: -rand(4, 14), life: rand(1, 1.6), max: 1.6, r: rand(2, 4) }); }
function storyBurst(x, y, n) {
  for (let i = 0; i < n; i++) { const an = rand(0, TAU), sp = rand(60, 320); S.parts.push({ k: 'spark', x, y: y + rand(-40, 40), vx: Math.cos(an) * sp, vy: Math.sin(an) * sp * 0.7 - 60, life: rand(0.6, 1.4), max: 1.4 }); }
  for (let i = 0; i < 26; i++) S.parts.push({ k: 'mote', x: x + rand(-40, 40), y: y + rand(-80, 40), vx: rand(-14, 14), vy: rand(10, 30), life: rand(2, 3.5), max: 3.5, col: '200,160,255' });
}
function storyTheronFrame() {
  const a = S.theron, spr = STORY_SPR['theron-' + a.anim];
  if (a.anim === 'kneel') { const f = Math.min(spr.frames - 1, Math.floor(a.t * spr.fps)); return a.rev ? spr.frames - 1 - f : f; }
  return Math.floor(a.t * spr.fps) % spr.frames;
}
function storyLamp() {                            // where the lantern is (world)
  const a = S.theron, spr = STORY_SPR['theron-' + a.anim], l = spr.lamp[storyTheronFrame()] || spr.lamp[0];
  return { x: a.x + l[0] * STORY.scale * a.face, y: STORY.floor + l[1] * STORY.scale };
}
function storySoldierFrame() {                    // head down and breathing; he lifts it to speak (1-2), it moves while he speaks (2-3-4-3), it falls (5-6-7); dead: down and still
  const s = S.soldier, f = s.t * STORY_SPR.soldier.fps;
  if (s.anim === 'talk') { if (f < 2) return 1 + Math.floor(f); return [2, 3, 4, 3][Math.floor((f - 2) / 2.2) % 4]; }
  if (s.anim === 'lower') { if (f >= 3) { s.anim = s.alive ? 'idle' : 'dead'; s.t = 0; return 7; } return 5 + Math.floor(f); }
  if (s.anim === 'dead') return f < 1.5 ? 7 : 0;
  return [7, 0, 0, 7, 6, 7][Math.floor(s.t * 2.2) % 6];   // he breathes, his head low
}
function storySoldierMouth() {                    // where his breath comes out (his face, turned left)
  const f = storySoldierFrame(), up = f >= 2 && f <= 4;
  return { x: S.soldier.x + (up ? 11 : 9), y: STORY.floor - (up ? 57 : 51) };
}
function storyAngelTalkFrame() {                  // her talking: the hand rises (0-2), stays up and moves a little while she speaks (2-3-4-3), then goes down (5-6)
  const an = S.angel, f = an.t * STORY_SPR['angel-talk'].fps;
  if (an.anim === 'lower') { if (f >= 2) { an.anim = 'idle'; an.t = 0; return 6; } return 5 + Math.floor(f); }
  if (f < 2) return Math.floor(f);
  return [2, 3, 4, 3][Math.floor((f - 2) / 1.7) % 4];
}
function storyHand() { return { x: S.angel.x + S.angel.face * 44 * STORY.scale, y: STORY.floor - 98 * STORY.scale }; }

// ---- drawing ----
function storyDraw(name, f, x, face, alpha, filter) {   // a character: its feet on the floor at x
  const im = STORY_IMG[name], spr = STORY_SPR[name];
  if (!im || !im.ok) return;
  const s = STORY.scale, w = spr.w, h = spr.h;
  ctx.save(); ctx.globalAlpha = alpha === undefined ? 1 : alpha;
  if (filter) ctx.filter = filter;
  ctx.translate(x, STORY.floor); ctx.scale(face, 1);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(im, f * w, 0, w, h, -w * s / 2, -(h - STORY_SPR.foot) * s, w * s, h * s);
  ctx.restore();
}
function storyView() {                            // the camera: where the screen looks in the forest
  const c = S.cam, z = c.z;
  const x = clamp(c.x, VIEW_W / 2 / z, 1280 - VIEW_W / 2 / z), y = clamp(c.y, VIEW_H / 2 / z, 720 - VIEW_H / 2 / z);
  return { z, x0: x - VIEW_W / 2 / z, y0: y - VIEW_H / 2 / z };
}
function storyRender() {
  const v = storyView(), T = S.t;
  ctx.setTransform(SS, 0, 0, SS, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (S.waitLoad) { storyText('...', VIEW_W / 2, VIEW_H / 2, 18, '#6f6688', 0.6); return; }
  ctx.setTransform(SS * v.z, 0, 0, SS * v.z, -v.x0 * v.z * SS, -v.y0 * v.z * SS);
  const W = (lx, ly) => [(lx - v.x0) * v.z, (ly - v.y0) * v.z];   // world -> screen
  // the forest
  if (STORY_IMG.forest.ok) { ctx.imageSmoothingEnabled = true; ctx.filter = `brightness(${STORY.mapLight})`; ctx.drawImage(STORY_IMG.forest, 0, 0, 1280, 720); ctx.filter = 'none'; }
  for (const fg of S.fog) {                       // the mist that drifts between the trees
    const g = ctx.createRadialGradient(fg.x, fg.y, 0, fg.x, fg.y, fg.r);
    g.addColorStop(0, `rgba(120,118,150,${fg.a})`); g.addColorStop(1, 'rgba(120,118,150,0)');
    ctx.fillStyle = g; ctx.fillRect(fg.x - fg.r, fg.y - fg.r, fg.r * 2, fg.r * 2);
  }
  // the big tree, the soldier leans on it
  const tr = STORY_IMG.tree;
  if (tr && tr.ok) {
    const T2 = STORY.tree, k = T2.scale, tx = S.soldier.x + T2.dx;
    ctx.filter = `brightness(${STORY.mapLight})`;
    ctx.drawImage(tr, tx - STORY_TREE.trunk * k, STORY.floor + T2.sink - STORY_TREE.h * k, STORY_TREE.w * k, STORY_TREE.h * k);
    ctx.filter = 'none';
  }
  // the magic circle under Theron
  const m = S.magic;
  if (m) storyDrawCircle(m);
  // the soldier, the girl, Theron
  const s = S.soldier, sf = storySoldierFrame();
  storyDraw('soldier', sf, s.x, 1, 1, s.dim > 0 ? `brightness(${1 - 0.35 * s.dim}) saturate(${1 - 0.6 * s.dim})` : null);
  const an = S.angel;
  if (an.shown) {                                 // (white for a moment when she comes)
    const fl = an.white > 0.02 ? `brightness(${1 + an.white * 3}) saturate(${1 - an.white * 0.6})` : null;
    if (an.cast) storyDraw('angel-talk', 3, an.x, an.face, an.alpha, fl);
    else if (an.anim === 'talk' || an.anim === 'lower') storyDraw('angel-talk', storyAngelTalkFrame(), an.x, an.face, an.alpha, fl);
    else storyDraw('angel-idle', Math.floor(an.t * STORY_SPR['angel-idle'].fps) % 10, an.x, an.face, an.alpha, fl);
  }
  const a = S.theron;
  if (!a.hidden) {
    const f = storyTheronFrame(), name = 'theron-' + a.anim;
    const glowUp = m && m.flash < 0 ? clamp(m.t / 2.2, 0, 1) : 0;
    storyDraw(name, f, a.x, a.face, 1, glowUp > 0.05 ? `brightness(${1 + glowUp * 0.8}) saturate(${1 - glowUp * 0.3})` : null);
  }
  // in front: the rocks on the left (your blue line)
  if (STORY_IMG['forest-front'].ok) { ctx.filter = `brightness(${STORY.mapLight})`; ctx.drawImage(STORY_IMG['forest-front'], 0, 0, 1280, 720); ctx.filter = 'none'; }
  // the low mist in front of everybody
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 4; i++) {
    const x = ((T * (10 + i * 4) + i * 420) % 1700) - 200, y = STORY.floor + 6 - i * 6;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 260);
    g.addColorStop(0, 'rgba(110,105,140,0.10)'); g.addColorStop(1, 'rgba(110,105,140,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 260, y - 60, 520, 120);
  }
  ctx.globalAlpha = 1;
  // the night: everything dark but the lantern and what it touches
  storyDarkness(v, W);
  storyDrawRain(v);
  // what shines: the lantern, the girl, the magic, the little lights
  ctx.globalCompositeOperation = 'lighter';
  if (!a.hidden) {
    const l = storyLamp(), fl = 0.85 + 0.15 * Math.sin(T * 9.3) * Math.sin(T * 3.1 + 1);
    storyGlow(l.x, l.y, 46, '255,170,80', 0.42 * fl);
    storyGlow(l.x, l.y, 12, '255,230,170', 0.7 * fl);
    storyGlow(l.x, STORY.floor + 2, 60, '255,150,60', 0.12 * fl);
  }
  if (an.seen) storyGlow(an.x, STORY.floor - 50, 54, '170,140,255', 0.10 + 0.04 * Math.sin(T * 1.7));
  if (S.arrive) storyDrawArrive(S.arrive);
  if (an.white > 0.02) storyGlow(an.x, STORY.floor - 50, 70, '220,190,255', 0.45 * an.white);
  if (an.cast) { const h = storyHand(); storyGlow(h.x, h.y, 22, '200,150,255', 0.55 + 0.2 * Math.sin(T * 12)); }
  if (m) storyDrawMagicLight(m);
  storyDrawParts();
  ctx.globalCompositeOperation = 'source-over';
  if (S.mark && !a.hidden) {                      // "?" over Theron: he heard something
    const k = clamp(S.mark.t / 0.25, 0, 1) * clamp((1.6 - S.mark.t) / 0.3, 0, 1);
    storyText(S.mark.ch || '?', a.x + 4, STORY.floor - 128 * STORY.scale * 2 + Math.sin(S.mark.t * 6) * 2, 22, '#e9dcff', k, true);
  }
  if (S.say && S.speaker) storySpeaker(S.speaker);
  // the screen: bars, the dialogue, the white of the magic, black, the title
  ctx.setTransform(SS, 0, 0, SS, 0, 0);
  if (S.vign > 0) {                               // he closes his eyes: the edges close in
    const g = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 120, VIEW_W / 2, VIEW_H / 2, 700);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${0.85 * S.vign})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  const bar = 62 * S.letter;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, VIEW_W, bar); ctx.fillRect(0, VIEW_H - bar, VIEW_W, bar);
  if (S.flash > 0) { ctx.fillStyle = `rgba(${S.flashCol},${S.flash * 0.85})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
  storyBox();
  if (S.fade > 0) { ctx.fillStyle = `rgba(0,0,0,${S.fade})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
  if (S.title) storyTitle();
  if (S.hint > 0 && !S.title) storyText('ESC  skip', VIEW_W - 70, 36, 12, '#8d84a8', Math.min(1, S.hint) * 0.8);
}
function storyDrawRain(v) {                       // the rain: barely seen in the dark, silver where the lantern lights it
  const a = S.theron, l = a.hidden ? null : storyLamp(), m = S.magic, ar = S.arrive, light = (x, y) => {
    let k = 0;
    if (l) k = Math.max(k, 1 - Math.hypot(x - l.x, y - l.y) / 170);
    if (m) k = Math.max(k, (1 - Math.hypot(x - m.x, y - (STORY.floor - 60)) / 220) * (m.flash < 0 ? clamp(m.t / 2.2, 0, 1) : Math.max(0, 1 - m.flash)));
    if (ar) k = Math.max(k, (1 - Math.hypot(x - ar.x, y - (STORY.floor - 60)) / 180) * storyArriveLight(ar));
    return k;
  };
  const x0 = v.x0 - 30, x1 = v.x0 + VIEW_W / v.z + 30, y0 = v.y0 - 30, y1 = v.y0 + VIEW_H / v.z + 30;
  const dim = new Path2D(), lit = new Path2D(), bright = new Path2D();
  for (const r of S.rain) {
    if (r.x < x0 || r.x > x1 || r.y < y0 || r.y > y1) continue;
    const k = light(r.x, r.y), path = k > 0.55 ? bright : k > 0.15 ? lit : dim;
    path.moveTo(r.x, r.y); path.lineTo(r.x - r.vx * r.len / r.vy, r.y - r.len);
  }
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = `rgba(150,160,190,${0.13 + 0.3 * S.lightning})`; ctx.stroke(dim);
  ctx.strokeStyle = 'rgba(205,200,215,0.32)'; ctx.stroke(lit);
  ctx.strokeStyle = 'rgba(255,236,205,0.55)'; ctx.stroke(bright);
  for (const p of S.parts) if (p.k === 'splash') {                // the little splashes, seen near the light
    const k = light(p.x, p.y); if (k <= 0.05) continue;
    ctx.fillStyle = `rgba(235,225,210,${0.7 * k * (p.life / p.max)})`; ctx.fillRect(p.x, p.y, 1.2, 1.2);
  }
}
function storyGlow(x, y, r, col, a) {
  if (a <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
let storyDarkCv = null;
function storyDarkness(v, W) {                    // a black sheet with holes of light
  if (!storyDarkCv) { storyDarkCv = document.createElement('canvas'); storyDarkCv.width = VIEW_W; storyDarkCv.height = VIEW_H; }
  const d = storyDarkCv.getContext('2d'), T = S.t, z = v.z;
  d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, VIEW_W, VIEW_H);
  d.fillStyle = `rgba(4,3,10,${STORY.darkness})`; d.fillRect(0, 0, VIEW_W, VIEW_H);
  d.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, a) => { const [sx, sy] = W(x, y), R = r * z; const g = d.createRadialGradient(sx, sy, 0, sx, sy, R); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.45, `rgba(0,0,0,${a * 0.75})`); g.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = g; d.fillRect(sx - R, sy - R, R * 2, R * 2); };
  const a = S.theron;
  if (!a.hidden) { const l = storyLamp(), fl = 1 + 0.05 * Math.sin(T * 8.7) + 0.03 * Math.sin(T * 23); hole(l.x, l.y + 10, STORY.lantern * fl, 1); }
  if (S.angel.seen) hole(S.angel.x, STORY.floor - 50, 95, 0.55);
  if (S.arrive) { const g = storyArriveLight(S.arrive); hole(S.arrive.x, STORY.floor - 60, 70 + 150 * g, 0.8 * g); }
  const m = S.magic;
  if (m) { const g = m.flash < 0 ? clamp(m.t / 2.2, 0, 1) : Math.max(0, 1 - m.flash / 2.5); hole(m.x, STORY.floor - 60, 120 + 220 * g, 0.95 * g + 0.2); hole(S.angel.x, STORY.floor - 60, 90 * g, 0.6 * g); }
  hole(640, -200, 640, 0.08);                     // a little of the sky
  if (S.lightning > 0) { d.fillStyle = `rgba(0,0,0,${0.55 * S.lightning})`; d.fillRect(0, 0, VIEW_W, VIEW_H); }   // lightning: the forest for a moment
  ctx.save(); ctx.setTransform(SS, 0, 0, SS, 0, 0); ctx.drawImage(storyDarkCv, 0, 0, VIEW_W, VIEW_H); ctx.restore();
}
function storyDrawCircle(m) {                      // on the floor: the circle of Angel's spell (an effect of the library + runes drawn here)
  const T = S.t, g = m.flash < 0 ? smooth(clamp(m.t / 1.4, 0, 1)) : Math.max(0, 1 - m.flash / 1.4), y = STORY.floor;
  const sh = vfxSheets['arcane/magic-circle'];
  if (sh && sh.ready) {
    const fr = m.flash < 0 ? Math.min(7, Math.floor(m.t / 0.16)) : Math.min(19, 8 + Math.floor(m.flash / 0.08));
    drawVfxFrame(sh, fr, m.x, y + 6, 1, 1.9, 1, 0, true);
  }
  if (g <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.translate(m.x, y - 1); ctx.scale(1, 0.27);
  const R = 82 * g;
  ctx.strokeStyle = `rgba(190,140,255,${0.75 * g})`; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
  ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, R * 0.78, 0, TAU); ctx.stroke();
  ctx.beginPath();                                // a star inside
  for (let i = 0; i <= 6; i++) { const an = T * 0.6 + i * TAU * 2 / 6 * 1.5; const px = Math.cos(an) * R * 0.76, py = Math.sin(an) * R * 0.76; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
  ctx.stroke();
  for (let i = 0; i < 12; i++) {                  // the runes turn
    const an = -T * 0.9 + i * TAU / 12, rx = Math.cos(an) * R * 0.89, ry = Math.sin(an) * R * 0.89;
    ctx.save(); ctx.translate(rx, ry); ctx.rotate(an + Math.PI / 2);
    ctx.fillStyle = `rgba(230,200,255,${0.9 * g})`;
    storyRuneShape(i % 6, 5);
    ctx.restore();
  }
  ctx.restore();
}
function storyRuneShape(n, s) {                    // six little runes made of strokes
  const L = [[[-1, -1, 1, 1], [1, -1, -1, 1]], [[0, -1.2, 0, 1.2], [-1, -0.4, 1, -0.4]], [[-1, 1, 0, -1.2], [0, -1.2, 1, 1]], [[-1, -1, -1, 1], [-1, 0, 1, -1], [-1, 0, 1, 1]], [[0, -1.2, 0, 1.2], [-1, -1, 1, 1]], [[-1, 1, -1, -1], [-1, -1, 1, -1], [1, -1, 1, 1]]][n];
  for (const [x0, y0, x1, y1] of L) {
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) * s;
    ctx.save(); ctx.translate(x0 * s, y0 * s); ctx.rotate(Math.atan2(dy, dx)); ctx.fillRect(0, -0.8, len, 1.6); ctx.restore();
  }
}
function storyDrawMagicLight(m) {                  // the pillar of light, then the flash
  const T = S.t, y = STORY.floor;
  if (m.flash < 0) {
    const g = clamp(m.t / 2.2, 0, 1);
    storyGlow(m.x, y - 40, 110 * g + 20, '170,110,255', 0.35 * g);
    const pw = 26 + 18 * g, ph = 260 * g;
    const gr = ctx.createLinearGradient(0, y - ph, 0, y);
    gr.addColorStop(0, 'rgba(190,140,255,0)'); gr.addColorStop(1, `rgba(200,160,255,${0.35 * g * (0.8 + 0.2 * Math.sin(T * 18))})`);
    ctx.fillStyle = gr; ctx.fillRect(m.x - pw / 2, y - ph, pw, ph);
    const sh = vfxSheets['arcane/portal-summon_void'];
    if (sh && sh.ready && m.t > 0.9) drawVfxFrame(sh, Math.min(sh.d[4] - 1, 8 + Math.floor((m.t - 0.9) / 0.09) % 6), m.x, y + 4, 1, 1.25, 0.75 * g, 0, true);
  } else {
    const k = Math.max(0, 1 - m.flash / 1.2);
    storyGlow(m.x, y - 60, 260, '210,170,255', 0.6 * k);
    const sh = vfxSheets['arcane/blink-out'];
    if (sh && sh.ready && m.flash < sh.d[4] * 0.06) drawVfxFrame(sh, Math.floor(m.flash / 0.06), m.x, y + 2, 1, 2.0, 1, 0, true);
    const sb = vfxSheets['explosions/arcane-burst'];
    if (sb && sb.ready && m.flash < sb.d[4] * 0.05) drawVfxFrame(sb, Math.floor(m.flash / 0.05), m.x, y - 50, 1, 2.3, 0.9, 0, true);
  }
}
function storyArriveLight(ar) {                   // how bright her coming is: it grows, flashes, goes
  const A = STORY.angelArrive;
  return ar.t < A ? smooth(clamp(ar.t / A, 0, 1)) : Math.max(0, 1 - (ar.t - A) / 1.3);
}
function storyDrawArrive(ar) {                     // her teleportation (in 'lighter'): a pillar of light and an effect of the library
  const A = STORY.angelArrive, y = STORY.floor, g = storyArriveLight(ar);
  storyGlow(ar.x, y - 50, 60 + 90 * g, '170,110,255', 0.4 * g);
  if (ar.t < A) {                                 // the thin pillar that comes down
    const ph = 230 * g, pw = 6 + 16 * g;
    const gr = ctx.createLinearGradient(0, y - ph, 0, y);
    gr.addColorStop(0, 'rgba(190,140,255,0)'); gr.addColorStop(1, `rgba(215,180,255,${0.4 * g})`);
    ctx.fillStyle = gr; ctx.fillRect(ar.x - pw / 2, y - ph, pw, ph);
    const mc = vfxSheets['arcane/magic-circle'];
    if (mc && mc.ready) drawVfxFrame(mc, Math.min(7, Math.floor(ar.t / 0.14)), ar.x, y + 4, 1, 1.15, 0.8, 0, true);
  } else storyGlow(ar.x, y - 50, 150, '220,190,255', 0.5 * g);
  const sh = vfxSheets['arcane/teleport-in'], st = ar.t - (A - 0.5);   // its big pillar (frame 8) when she is there
  if (sh && sh.ready && st >= 0) { const f = Math.floor(st / 0.06); if (f < sh.d[4]) drawVfxFrame(sh, f, ar.x, y + 2, 1, 1.7, 1, 0, true); }
}
function storyDrawParts() {                        // (in 'lighter': light on the dark)
  for (const p of S.parts) {
    const k = clamp(p.life / p.max, 0, 1), fade = Math.min(1, (p.max - p.life) / 0.25) * Math.min(1, p.life / 0.4);
    if (p.k === 'ember') { ctx.fillStyle = `rgba(255,${150 + 80 * k | 0},80,${0.9 * fade})`; ctx.fillRect(p.x, p.y, 1.6, 1.6); }
    else if (p.k === 'fly') { const b = 0.5 + 0.5 * Math.sin(S.t * 3 + p.ph); storyGlow(p.x, p.y, 6, '190,230,140', 0.35 * b * fade); ctx.fillStyle = `rgba(230,255,190,${0.8 * b * fade})`; ctx.fillRect(p.x, p.y, 1.4, 1.4); }
    else if (p.k === 'mote') { const c = p.col || '170,150,255'; ctx.fillStyle = `rgba(${c},${0.65 * fade})`; ctx.fillRect(p.x, p.y, 1.5, 1.5); }
    else if (p.k === 'spark') { ctx.fillStyle = `rgba(215,175,255,${0.95 * fade})`; ctx.fillRect(p.x - 1, p.y - 1, 2.2, 2.2); }
    else if (p.k === 'stream') { if (p.px !== undefined) { storyGlow(p.px, p.py, 7, '200,150,255', 0.5 * fade); ctx.fillStyle = `rgba(240,220,255,${fade})`; ctx.fillRect(p.px - 1, p.py - 1, 2, 2); } }
    else if (p.k === 'rune') { ctx.save(); ctx.translate(p.x, p.y); ctx.fillStyle = `rgba(220,190,255,${0.85 * fade})`; storyRuneShape(p.g, 3.2); ctx.restore(); }
  }
  ctx.globalCompositeOperation = 'source-over';
  for (const p of S.parts) {                       // what is not light: leaves, breath
    const fade = Math.min(1, (p.max - p.life) / 0.3) * Math.min(1, p.life / 0.6);
    if (p.k === 'leaf') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = 0.8 * fade; ctx.fillStyle = p.col; ctx.fillRect(-p.r, -p.r * 0.45, p.r * 2, p.r * 0.9); ctx.restore(); }
    else if (p.k === 'puff') { ctx.globalAlpha = 0.18 * fade; ctx.fillStyle = '#c9c6d8'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
}
function storySpeaker(who) {                      // a little light over the one who speaks
  const T = S.t, sc = STORY.scale;
  const pos = who === 'theron' ? [S.theron.x, STORY.floor - (S.theron.anim === 'kneel' ? 178 : 222) * sc] : who === 'angel' ? [S.angel.x, STORY.floor - 200 * sc] : [S.soldier.x + 19, STORY.floor - 70];
  const y = pos[1] - 10 + Math.sin(T * 4) * 2;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  storyGlow(pos[0], y, 10, '200,170,255', 0.5);
  ctx.fillStyle = 'rgba(235,220,255,0.9)';
  ctx.beginPath(); ctx.moveTo(pos[0] - 4, y - 3); ctx.lineTo(pos[0] + 4, y - 3); ctx.lineTo(pos[0], y + 3); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function storyBox() {                             // the dialogue: a dark box, the face, the name, the words
  if (S.box <= 0.01) return;
  const say = S.say || S.lastSay;
  if (S.say) S.lastSay = S.say;
  if (!say) return;
  const a = smooth(S.box), W = 820, H = 118, x = (VIEW_W - W) / 2, y = VIEW_H - 62 - H - 14 + (1 - a) * 18;
  ctx.save(); ctx.globalAlpha = a;
  const g = ctx.createLinearGradient(0, y, 0, y + H);
  g.addColorStop(0, 'rgba(18,12,30,0.92)'); g.addColorStop(1, 'rgba(8,6,14,0.95)');
  ctx.fillStyle = g; ctx.fillRect(x, y, W, H);
  ctx.strokeStyle = 'rgba(150,110,220,0.55)'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 0.75, y + 0.75, W - 1.5, H - 1.5);
  ctx.strokeStyle = 'rgba(150,110,220,0.18)'; ctx.strokeRect(x + 5, y + 5, W - 10, H - 10);
  for (const [cx, cy] of [[x, y], [x + W, y], [x, y + H], [x + W, y + H]]) { ctx.fillStyle = '#b48cff'; ctx.fillRect(cx - 3, cy - 3, 6, 6); }
  // the face
  const fc = STORY_FACES[say.who], im = STORY_IMG[fc[0]], fx = x + 16, fy = y + 16, fs = H - 32;
  ctx.fillStyle = '#050309'; ctx.fillRect(fx, fy, fs, fs);
  if (im && im.ok) { ctx.imageSmoothingEnabled = false; ctx.drawImage(im, fc[1], fc[2], fc[3], fc[3], fx, fy, fs, fs); }
  ctx.strokeStyle = STORY.colors[say.who]; ctx.globalAlpha = a * 0.7; ctx.strokeRect(fx - 0.5, fy - 0.5, fs + 1, fs + 1); ctx.globalAlpha = a;
  // the name and the words
  const tx = fx + fs + 20;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '3px';
  ctx.font = `700 15px ${F_DISPLAY}`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillStyle = STORY.colors[say.who]; ctx.fillText(STORY.names[say.who].toUpperCase(), tx, y + 18);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0.5px';
  ctx.font = `400 20px ${F_BODY}`; ctx.fillStyle = '#efe8f6';
  const text = say.text.slice(0, Math.floor(say.shown));
  const lines = storyWrap(text, W - (tx - x) - 30);
  lines.forEach((ln, i) => ctx.fillText(ln, tx, y + 46 + i * 26));
  if (say.typed && S.say) {                       // done: the little arrow for "next"
    ctx.fillStyle = `rgba(200,170,255,${0.5 + 0.5 * Math.sin(S.t * 6)})`;
    const ax = x + W - 26, ay = y + H - 24 + Math.sin(S.t * 5) * 2;
    ctx.beginPath(); ctx.moveTo(ax - 6, ay); ctx.lineTo(ax + 6, ay); ctx.lineTo(ax, ay + 7); ctx.closePath(); ctx.fill();
  }
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.restore();
}
function storyWrap(text, max) {
  const out = []; let line = '';
  for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > max && line) { out.push(line); line = w; } else line = t; }
  if (line) out.push(line);
  return out;
}
function storyText(t, x, y, size, col, a, bold) {
  ctx.save(); ctx.globalAlpha = a; ctx.font = `${bold ? 700 : 400} ${size}px ${F_DISPLAY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = col; ctx.fillText(t, x, y); ctx.restore();
}
function storyTitle() {                            // "BEYOND THE FOREST..."
  const t = (S.title.t += S.dt), txt = STORY.title, n = Math.min(txt.length, Math.floor(t * 14));
  const out = clamp((4.4 - t) / 0.8, 0, 1);
  ctx.save();
  ctx.globalAlpha = out;
  const g = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 0, VIEW_W / 2, VIEW_H / 2, 420);
  g.addColorStop(0, 'rgba(90,50,150,0.18)'); g.addColorStop(1, 'rgba(90,50,150,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '10px';
  ctx.font = `700 40px ${F_DISPLAY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(170,120,255,0.8)'; ctx.shadowBlur = 18;
  ctx.fillStyle = '#e6dcff'; ctx.fillText(txt.slice(0, n), VIEW_W / 2, VIEW_H / 2);
  ctx.shadowBlur = 0;
  const lw = 260 * smooth(clamp((t - 0.6) / 1.4, 0, 1));
  ctx.fillStyle = 'rgba(180,140,255,0.55)'; ctx.fillRect(VIEW_W / 2 - lw, VIEW_H / 2 + 38, lw * 2, 1.5);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.restore();
}
