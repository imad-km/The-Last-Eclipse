'use strict';
// ---------------------------------------------------------------------
// 5. SPRITES  (the character animations)
//    Every animation is one PNG strip in assets/sprites: equal-size
//    frames side by side, the character facing RIGHT, his feet standing
//    SPRITE_FOOT pixels above the bottom edge and his body in the middle
//    of each frame. To replace an animation, save a new strip with the
//    same name, or change "frames" and "fps" here.
//      fps   = frames per second
//      loop  = false: play once and stay on the last frame
//      pingpong = true: play forward, then backward (smooth idle)
//    If a picture is missing, the game draws a simple figure instead.
// ---------------------------------------------------------------------
const SPRITE_DIR = 'assets/sprites/';
const SPRITE_SCALE = 0.9;      // size of Alexander on screen (1 = the size he has in the picture files)
const SPRITE_FOOT = 12;        // empty pixels under the feet in every frame

const SPRITES = {
  idle:       { src: 'alexander/idle.png',       frames: 6, fps: 6, pingpong: true },  // your new sheet (tools/theron_attacks_cut.py); the old one: source/idle-old.png
  run:        { src: 'alexander/run.png',        frames: 4, fps: 8 },                  // the 2 frames without his sword are left out (tools/fix_sprites.py)
  jump:       { src: 'alexander/jump.png',       frames: 2, fps: 7,    loop: false },
  fall:       { src: 'alexander/fall.png',       frames: 2, fps: 6 },
  dash:       { src: 'alexander/dash.png',       frames: 5, fps: 28,   loop: false },   // L
  attack1:    { src: 'alexander/attack1.png',    frames: 5, fps: 24,   loop: false },   // J, first hit (your new sheet, tools/theron_attacks_cut.py)
  attack2:    { src: 'alexander/attack2.png',    frames: 6, fps: 22,   loop: false },   // J, second hit (your new sheet)
  attack3:    { src: 'alexander/attack3.png',    frames: 5, fps: 16,   loop: false },   // J, third hit (your new sheet)
  heavy:      { src: 'alexander/heavy.png',      frames: 7, fps: 11.1, loop: false },   // K on the ground: the blow lands on frame 4 (HEAVY.a0, your new sheet)
  plunge:     { src: 'alexander/plunge.png',     frames: 1 },                           // K in the air, falling
  plungeLand: { src: 'alexander/plungeLand.png', frames: 2, fps: 9,    loop: false },   // K in the air, landing
  cast1:      { src: 'alexander/cast1.png',      frames: 2, fps: 8.3,  loop: false },   // U
  cast2:      { src: 'alexander/cast2.png',      frames: 4, fps: 8.3,  loop: false },   // I
  ult:        { src: 'alexander/ult.png',        frames: 1 },                           // O
  hurt:       { src: 'alexander/hurt.png',       frames: 1 },
  dead:       { src: 'alexander/dead.png',       frames: 5, fps: 7,    loop: false },
  emote:      { src: 'alexander/emote.png',      frames: 1, scale: 0.3722 },            // X: one big picture (it is shown zoomed), "scale" brings it to his normal size
  // the fall into the abyss (js/07d-fall.js), cut from your sheet by tools/fall_cut.py; scale: the sheet is drawn bigger than his other pictures
  fallStart:  { src: 'alexander/fallStart.png',  frames: 3,  fps: 9,  loop: false, scale: 0.82 },   // the ground breaks: he loses his balance (and his sword)
  fallSpin:   { src: 'alexander/fallSpin.png',   frames: 6,  fps: 12, loop: false, scale: 0.82 },   // he turns over in the air
  fallLoop:   { src: 'alexander/fallLoop.png',   frames: 4,  fps: 8,  pingpong: true, scale: 0.82 }, // falling head first
  fallImpact: { src: 'alexander/fallImpact.png', frames: 7,  fps: 12, loop: false, scale: 0.82 },   // the crash (his sword lands next to him in the last frame)
  fallLie:    { src: 'alexander/fallLie.png',    frames: 5,  fps: 5,  loop: false, scale: 0.82 },   // he lies there, dizzy
  fallGetUp:  { src: 'alexander/fallGetUp.png',  frames: 10, fps: 8,  loop: false, scale: 0.82 },   // he gets up and takes his sword (the last 2 frames are cut: source/fallGetUp-12frames.png)
};
// effect pictures that are not the character himself
const FX_SPRITES = {
  orb:      { src: 'fx/orb.png',      frames: 1 },   // the projectile of U
  vortex:   { src: 'fx/vortex.png',   frames: 1 },   // flash at the hand when U is thrown
  eruption: { src: 'fx/eruption.png', frames: 5 },   // tendrils under the enemies during O (small ones around Alexander during I)
  arrow:    { src: 'fx/arrow.png',    frames: 1 },   // the arrow of the archer
};
// the enemies: assets/sprites/<folder>/<animation>.png  (the folder name is set in ENEMY, js/01-settings.js)
const ENEMY_SPRITES = {
  'axe-knight': {
    idle:   { frames: 4, fps: 4 },                   // one frame that breathes (tools/fix_sprites.py)
    walk:   { frames: 5, fps: 8 },
    run:    { frames: 4, fps: 9 },                   // the frame without his axe is left out
    windup: { frames: 2, fps: 5,  loop: false },     // the axe goes up: an attack is coming
    attack: { frames: 4, fps: 9,  loop: false },     // the slam
    hurt:   { frames: 3, fps: 8,  loop: false },
    dead:   { frames: 6, fps: 7,  loop: false },
  },
  'shield-knight': {
    idle:   { frames: 4, fps: 4 },                   // one frame that breathes (tools/fix_sprites.py)
    walk:   { frames: 5, fps: 7 },
    run:    { frames: 3, fps: 7 },                   // only the frames with his mace (two had a sword)
    windup: { frames: 2, fps: 4,  loop: false },     // the mace goes up
    attack: { frames: 4, fps: 7,  loop: false },     // the slam with the ice burst
    hurt:   { frames: 3, fps: 8,  loop: false },
    dead:   { frames: 11, fps: 10, loop: false },
  },
  'archer': {                                        // Eilf
    idle:   { frames: 4, fps: 4 },                   // one frame that breathes (tools/fix_sprites.py)
    walk:   { frames: 5, fps: 8 },
    run:    { frames: 4, fps: 10 },
    windup: { frames: 4, fps: 6,  loop: false },     // he draws the bow; the arrow glows just before it flies
    attack: { frames: 2, fps: 5,  loop: false },     // release
    hurt:   { frames: 3, fps: 8,  loop: false },
    dead:   { frames: 6, fps: 7,  loop: false },
  },
};
const fxSprites = [];          // effect animations playing right now

function loadSprites() {
  const load = (s, src) => {
    const done = trackAsset(SPRITE_DIR + src);
    s.ready = false; s.img = new Image();
    s.img.onload = () => { s.ready = s.img.width > 0; done(s.ready); };
    s.img.onerror = () => done(false);
    s.img.src = SPRITE_DIR + src;
  };
  const seen = new Set();                         // every hero's animations (js/05b-heroes.js), each picture once
  const tables = [SPRITES, FX_SPRITES].concat(typeof HEROES !== 'undefined' ? Object.keys(HEROES).map(id => HEROES[id].sprites) : []);
  for (const table of tables) for (const k in table) { const s = table[k]; if (seen.has(s)) continue; seen.add(s); load(s, s.src); }
  for (const folder in ENEMY_SPRITES) for (const k in ENEMY_SPRITES[folder]) load(ENEMY_SPRITES[folder][k], folder + '/' + k + '.png');
}
function enemySprite(e, name) {                   // the animation strip of an enemy, or null if the picture is missing
  const set = ENEMY_SPRITES[e.d.sprites], s = set && set[name];
  return s && s.ready ? s : null;
}
function spriteReady(name) { const s = SPRITES[name]; return !!(s && s.ready); }
function spriteFrame(s, t) {                      // which frame to show after t seconds
  const n = Math.max(1, s.frames || 1);
  let f = Math.floor(t * (s.fps || 10));
  if (s.loop === false) return Math.min(f, n - 1);
  if (s.pingpong && n > 2) { const period = 2 * n - 2; f %= period; return f < n ? f : period - f; }
  return f % n;
}
// draws one frame. centered = false: (x, y) is the feet. centered = true: (x, y) is the middle
function drawSpriteAt(s, f, x, y, face, scale, centered, rot) {
  const n = Math.max(1, s.frames || 1), fw = s.img.width / n, fh = s.img.height, dw = fw * scale, dh = fh * scale;
  ctx.save();
  ctx.translate(Math.round(x * SS) / SS, Math.round(y * SS) / SS); ctx.scale(face, 1);
  if (rot) ctx.rotate(rot);
  ctx.imageSmoothingEnabled = scale * SS < 1 || !!rot;            // enlarged pixels stay sharp
  if (centered) ctx.drawImage(s.img, f * fw, 0, fw, fh, -dw / 2, -dh / 2, dw, dh);
  else ctx.drawImage(s.img, f * fw, 0, fw, fh, -dw / 2, -dh + (s.foot || SPRITE_FOOT) * scale, dw, dh);   // s.foot: a strip whose feet line is not 12 px above the bottom
  ctx.restore();
  ctx.imageSmoothingEnabled = true;
}
function drawSprite(s, t, x, feetY, face) { drawSpriteAt(s, spriteFrame(s, t), x, feetY, face, SPRITE_SCALE * (s.scale || 1), false); }

// plays an effect animation once at a place in the map
//   o: { life: seconds, fps, scale, face, centered, spin, t: -0.1 to start a little later }
function spawnFx(name, x, y, o) {
  const s = FX_SPRITES[name];
  if (!s || !s.ready) return false;
  fxSprites.push(Object.assign({ s, x, y, t: 0, life: 0.5, fps: 10, scale: 1, face: 1, centered: false, spin: 0 }, o));
  return true;
}
function drawFxSprites() {
  for (const f of fxSprites) {
    if (f.t < 0) continue;
    const n = f.s.frames || 1, frame = Math.min(n - 1, Math.floor(f.t * f.fps));
    ctx.globalAlpha = clamp((f.life - f.t) / 0.18, 0, 1) * clamp(f.t / 0.05 + 0.3, 0, 1);
    drawSpriteAt(f.s, frame, f.x, f.y, f.face, SPRITE_SCALE * f.scale, f.centered, f.spin ? f.t * f.spin : 0);
  }
  ctx.globalAlpha = 1;
}
