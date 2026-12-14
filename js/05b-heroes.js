'use strict';
// ---------------------------------------------------------------------
// 5b. HEROES  (who you can play: chosen on the hero screen after Singleplayer)
//    alexander  the knight of the blood moon (all the numbers of js/01-settings.js)
//    alex       the hooded shadow swordsman (assets/sprites/alex)
//    Every hero has:
//      sprites   his animation strips (same rules as SPRITES in js/05-sprites.js)
//      cfg       numbers that REPLACE the ones of CFG (js/01-settings.js) while he is played
//      light, heavy, plunge   his J combo, his K, his K in the air (same fields as LIGHT, HEAVY, PLUNGE)
//      moves     the names shown on the hero screen, in the HUD and in the H panel
//      stats     the bars on the hero screen (1 to 5)
//    useHero('alex') makes him the one you play. The rest of the game reads
//    SPRITES, CFG, LIGHT, HEAVY and PLUNGE as before, and HERO.id where the two differ.
// ---------------------------------------------------------------------
const BASE_CFG = Object.assign({}, CFG);                       // Alexander's numbers, kept to come back to them
const BASE_LIGHT = LIGHT.map(a => Object.assign({}, a));
const BASE_HEAVY = Object.assign({}, HEAVY), BASE_PLUNGE = Object.assign({}, PLUNGE);
const ALEXANDER_SPRITES = Object.assign({}, SPRITES);          // the same animations as before

// Alex: cut from his sprite sheet (the original sheet is assets/sprites/alex/source-sheet.webp).
// Every strip faces right, feet 12 pixels above the bottom, like Alexander's.
const ALEX_SCALE = 1.06;       // makes him as tall as Alexander on screen
const ALEX_SPRITES = {
  idle:       { src: 'alex/idle.png',       frames: 4, fps: 4 },                    // one frame that breathes (tools/fix_sprites.py)
  run:        { src: 'alex/run.png',        frames: 4, fps: 10 },                   // the frame without his sword is left out
  walk:       { src: 'alex/walk.png',       frames: 5, fps: 8 },                    // used on the hero screen
  jump:       { src: 'alex/jump.png',       frames: 2, fps: 7,  loop: false },
  fall:       { src: 'alex/fall.png',       frames: 3, fps: 7 },
  dash:       { src: 'alex/dash.png',       frames: 5, fps: 30, loop: false },      // L: Shadow Step
  attack1:    { src: 'alex/attack1.png',    frames: 2, fps: 10, loop: false },      // J, first cut
  attack2:    { src: 'alex/attack2.png',    frames: 2, fps: 10, loop: false },      // J, second cut
  attack3:    { src: 'alex/attack3.png',    frames: 3, fps: 9,  loop: false },      // J, third cut (the violet sweep)
  attackAir:  { src: 'alex/attackAir.png',  frames: 5, fps: 16, loop: false },      // J in the air
  heavy:      { src: 'alex/heavy.png',      frames: 6, fps: 9,  loop: false },      // K: Rift Cleave
  plunge:     { src: 'alex/plunge.png',     frames: 1 },                            // K in the air, falling
  plungeLand: { src: 'alex/plungeLand.png', frames: 2, fps: 8,  loop: false },      // K in the air, landing
  cast1:      { src: 'alex/cast1.png',      frames: 3, fps: 10, loop: false },      // U: Phantom Lance
  cast2:      { src: 'alex/cast2.png',      frames: 1 },                            // I: Mirror Guard, the stance
  parry:      { src: 'alex/parry.png',      frames: 2, fps: 10, loop: false },      // I: the blow is caught
  counter:    { src: 'alex/counter.png',    frames: 2, fps: 9,  loop: false },      // I: the answer
  ult:        { src: 'alex/ult.png',        frames: 4, fps: 18 },                   // O: Night Reaper, between the cuts
  ultStrike:  { src: 'alex/ultStrike.png',  frames: 1 },                            // O: every cut
  hurt:       { src: 'alex/hurt.png',       frames: 3, fps: 10, loop: false },
  dead:       { src: 'alex/dead.png',       frames: 4, fps: 6,  loop: false },
  emote:      { src: 'alex/emote.png',      frames: 2, fps: 2 },                    // X
  // the fall into the abyss (js/07d-fall.js), cut from your sheet by tools/fall_cut.py; size: that sheet is drawn a little bigger
  fallStart:  { src: 'alex/fallStart.png',  frames: 1,  fps: 1,  loop: false, size: 0.98 },   // the ground breaks: his swords fly out of his hands
  fallSpin:   { src: 'alex/fallSpin.png',   frames: 2,  fps: 8,  loop: false, size: 0.98 },   // he turns over in the air
  fallLoop:   { src: 'alex/fallLoop.png',   frames: 2,  fps: 6,  size: 0.98 },                // falling head first
  fallImpact: { src: 'alex/fallImpact.png', frames: 3,  fps: 10, loop: false, size: 0.98 },   // the crash
  fallLie:    { src: 'alex/fallLie.png',    frames: 2,  fps: 3,  loop: false, size: 0.98 },   // he lies there
  fallGetUp:  { src: 'alex/fallGetUp.png',  frames: 10, fps: 8,  loop: false, size: 0.98 },   // he gets up and takes his two swords
};
for (const k in ALEX_SPRITES) ALEX_SPRITES[k].scale = ALEX_SCALE * (ALEX_SPRITES[k].size || 1);

const HEROES = {
  alexander: {
    id: 'alexander', name: 'Theron', title: 'Knight of the Blood Moon',
    text: 'A heavy blade and the power of the moon. Slow to start, terrible when the bar is full.',
    sprites: ALEXANDER_SPRITES,
    cfg: {}, light: null, heavy: null, plunge: null,
    moves: { j: 'sword combo', k: 'heavy strike, plunge in the air', l: 'dash through attacks', u: 'Shadow Orb', i: 'Umbral Burst', o: 'Eclipse' },
    icons: ['dash', 'edge', 'burst', 'eclipse'],          // the four slots of the ability bar: L U I O
    ultReady: 'ECLIPSE READY',
    face: { x: 32, y: 2, size: 48 },                      // the part of his first idle frame shown in the HUD portrait
    emoteText: null,                                      // null = EMOTE.text ("Ohhh....")
    stats: { Power: 5, Speed: 3, Magic: 5, Defense: 3 },
  },
  alex: {
    id: 'alex', name: 'Edrik', title: 'Blade of the Violet Night',
    text: 'Fast and sharp. He marks his prey, catches their blows and answers, then cuts through all of them at once.',
    sprites: ALEX_SPRITES,
    cfg: {
      maxHp: 90, runSpeed: 330, jumpVel: 810,
      dashSpeed: 940, dashTime: 0.17, dashCooldown: 0.55,                       // L: Shadow Step
      cost1: 20, cd1: 0.45, dmg1: 20,                                           // U: Phantom Lance
      cost2: 35, cd2: 1.4, dmg2: 44, radius2: 170,                              // I: Mirror Guard
      costUlt: 100, ultSlashDmg: 32, ultFinalDmg: 52,                           // O: Night Reaper
    },
    // J: quicker and lighter than Alexander's
    light: [
      { total: 0.25, a0: 0.04, a1: 0.13, cancel: 0.16, dmg: 10, step: 175, range: 86,  h: 66, kx: 140, ky: 0,    stun: 0.26, arc: [-2.1, 0.9], R: 74 },
      { total: 0.26, a0: 0.04, a1: 0.13, cancel: 0.16, dmg: 12, step: 185, range: 90,  h: 70, kx: 160, ky: 0,    stun: 0.26, arc: [1.3, -1.9], R: 78 },
      { total: 0.40, a0: 0.10, a1: 0.24, cancel: 0.33, dmg: 20, step: 290, range: 116, h: 84, kx: 360, ky: -200, stun: 0.42, arc: [-2.7, 1.2], R: 96 },
    ],
    heavy: { total: 0.70, a0: 0.33, a1: 0.45, dmg: 30, lunge: 380, range: 118, h: 80, kx: 420, ky: -220, stun: 0.55 },
    plunge: { dmg: 28 },
    moves: { j: 'three quick cuts', k: 'Rift Cleave, plunge in the air', l: 'Shadow Step, cuts what it passes', u: 'Phantom Lance', i: 'Mirror Guard', o: 'Night Reaper' },
    icons: ['step', 'lance', 'guard', 'reaper'], iconK: 'rift',
    ultReady: 'NIGHT REAPER READY',
    face: { x: 29, y: 1, size: 48 },
    emoteText: 'Hmm....',
    stats: { Power: 3, Speed: 5, Magic: 4, Defense: 4 },
    // numbers of his moves that are not in CFG (used by js/07b-alex.js)
    kit: {
      stepDmg: 12, stepEnergy: 4,                  // L: every enemy he passes through
      lanceSpeed: 1150, lanceLife: 0.75,           // U
      markTime: 5, markDmg: 22,                    // U marks the enemies it pierces; his next blade hit on them bursts the mark
      riftDmg: 18, riftSpeed: 820, riftReach: 380, // K: the rift that runs along the ground
      guardTime: 0.6, counterEnergy: 20, whiffDmg: 14, whiffRadius: 110,   // I
      ultTargets: 7,                               // O: how many enemies he visits
    },
  },
};
let HERO = HEROES.alexander;

// makes "id" the hero you play (called by the hero screen, before a new game starts)
function useHero(id) {
  const h = HEROES[id] || HEROES.alexander;
  HERO = h;
  for (const k in SPRITES) delete SPRITES[k];
  Object.assign(SPRITES, h.sprites);
  for (const k in BASE_CFG) CFG[k] = BASE_CFG[k];
  Object.assign(CFG, h.cfg || {});
  LIGHT.length = 0;
  for (const a of (h.light || BASE_LIGHT)) LIGHT.push(Object.assign({}, a));
  Object.assign(HEAVY, BASE_HEAVY, h.heavy || {});
  Object.assign(PLUNGE, BASE_PLUNGE, h.plunge || {});
  if (typeof player !== 'undefined') { player.atk = LIGHT[0]; player.combo = 0; }
  Sfx.setHero(h.id);
  return h;
}
