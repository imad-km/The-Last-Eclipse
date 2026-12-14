// =====================================================================
//  THE LAST ECLIPSE  -  2D dark fantasy action game
//  Pure HTML5 Canvas + Web Audio. No game engine, no libraries.
//
//  The files (they load in this order, see index.html):
//    js/01-settings.js   numbers you can tune + keyboard
//    js/02-audio.js      every sound effect (made by code)
//    js/03-level.js      the map picture and its floor / ledges
//    js/04-art.js        loads the map picture, fog, dark corners
//    js/05-sprites.js    the character animations (assets/sprites)
//    js/05b-heroes.js    the two heroes: Alexander and Alex (stats, moves, animations)
//    js/06-effects.js    particles, sword trails, rain
//    js/07-actors.js     Alexander and the enemies (the game rules)
//    js/07b-alex.js      the moves of Alex (L, K, U, I, O)
//    js/07c-boss.js      THE REAPER, the boss at the bottom of the abyss
//    js/08-draw.js       draws the world, the characters, the HUD
//    js/08b-menu.js      the main menu and its settings
//    js/08c-select.js    the hero screen (after Singleplayer)
//    js/08d-hud.js       the HUD (pixel art)
//    js/08e-intro.js     the start of a game: loading screen, fade in, the hero arrives
//    js/09-main.js       keyboard events + the main loop
//  All files share the same global names, so the order matters.
// =====================================================================
'use strict';

// ---------------------------------------------------------------------
// 1. SETTINGS
// ---------------------------------------------------------------------
const VIEW_W = 1280, VIEW_H = 720;       // logical screen size (16:9)
let SS = 1.5;                             // render scale -> the canvas is 1920x1080 (drops to 1 on slow computers)
const TILE = 10;                          // size of one collision cell, in pixels
const COLS = 252, ROWS = 89;              // the map is two pictures side by side: 2520 x 890 (the view scrolls with Alexander)
const WORLD_W = COLS * TILE, WORLD_H = ROWS * TILE;
// fonts (the files are in assets/fonts, declared in css/style.css)
const F_TITLE = '"Jacquard 24", "Pixelify Sans", Georgia, serif';             // big gothic titles
const F_DISPLAY = '"Pixelify Sans", "Trebuchet MS", Verdana, sans-serif';     // labels and numbers
const F_BODY = '"Pixelify Sans", "Trebuchet MS", Verdana, sans-serif';        // small text

const CFG = {
  // movement (pixels per second)
  gravity: 2100, maxFall: 920, fastFallMul: 1.6,
  runSpeed: 300, groundAccel: 2800, groundDecel: 3400, airAccel: 2000, airDecel: 700,
  jumpVel: 790, jumpCut: 0.45, coyote: 0.10,
  // dash (L)
  dashSpeed: 740, dashTime: 0.18, dashCooldown: 0.45,
  // health and energy
  maxHp: 100, maxEnergy: 100, startEnergy: 100, energyRegen: 1.5, hurtInvuln: 0.9,
  energyLight: 7, energyHeavy: 12, energyKill: 10, energyPerfect: 18, healOnKill: 6,
  // U - Shadow Orb (flying dark orb)
  cost1: 25, cd1: 0.5, dmg1: 26,
  // I - Umbral Burst (explosion around Alexander)
  cost2: 40, cd2: 1.5, dmg2: 38, radius2: 185,
  // O - Eclipse (ultimate, needs a full bar)
  costUlt: 100, ultSlashes: 6, ultSlashDmg: 14, ultFinalDmg: 70,
  // falling between the islands: this much health is lost, then he is put back on the last safe stone
  pitDamage: 15,
};
// X - a short scene: the view zooms on Alexander, he takes his pose and says the words, then everything goes on
const TRAVEL = { out: 0.5, dark: 0.4 };   // going to the next map: seconds for the screen to go dark, seconds it stays dark
const EMOTE = {
  time: 2,             // seconds until he can move again
  zoom: 2.5,           // how close the view goes (1 = normal)
  text: 'Ohhh....',    // the words over his head
  cooldown: 1,         // seconds before X works again
};
// DIFFICULTY (main menu > Settings; in multiplayer the leader chooses it in the lobby)
//   enemies: hp = their health, dmg = the damage they do, speed = how fast they move, wind up and shoot,
//            cool = the wait between two attacks (x), sight = how far they see you (x), volley = arrows per shot
//   boss (THE REAPER, js/07e-reaper.js):
//            hp, dmg, cool = the wait before he uses an attack again (x), think = the pause between two moves (x),
//            attack = how often a move is an attack, combo = how often he chains a second attack at once,
//            firstUlt / ultCool = seconds before his first Blood Harvest / between two, walk = his walking speed (x),
//            warn = how long the warnings last (x), moves = the attacks he knows, slashes = crescents per Dark Slash,
//            spikeSides = 2: his spikes run both ways, ultR = the size of his Blood Harvest (x)
//   (hp, dmg, speed, cool, sight are for the enemies; THE REAPER has his own numbers in boss, his health is not changed by hp)
//   adds = the enemies that come out of the blood with him (more in multiplayer: addsMp)
//   potions (js/07f-potions.js): placed = how many wait on the maps, drop = the chance a killed enemy leaves one
//            (dropMax per map), boss = in his hall: one every `every` seconds (at most `max`), and a red one
//            when his health falls under each of the `marks`
const DIFFICULTY = {
  easy: {
    label: 'Easy', note: 'Enemies fall in a few blows, hit softly and slowly. THE REAPER uses only some of his attacks, with long warnings. Only 3 potions.',
    hp: 0.45, dmg: 0.45, speed: 0.82, cool: 1.7, sight: 0.8, volley: 1,
    boss: { hp: 0.7, dmg: 0.6, cool: 1.5, think: 1.35, attack: 0.6, combo: 0, firstUlt: 22, ultCool: 34, walk: 0.8, warn: 1.4,
            moves: ['melee', 'slash', 'spikes', 'ult'], slashes: 1, spikeSides: 1, ultR: 0.85 },
    adds: [], addsMp: [],
    potions: { placed: 2, drop: 0, dropMax: 0, boss: { every: 0, max: 0, marks: [0.4] } },   // 2 on the maps, 1 in his hall
  },
  medium: {
    label: 'Medium', note: 'The game as it is meant to be played. Potions on the maps, sometimes from enemies, a few in the boss hall.',
    hp: 1, dmg: 1, speed: 1, cool: 1, sight: 1, volley: 1,
    boss: { hp: 1, dmg: 1, cool: 1, think: 1, attack: 0.8, combo: 0.2, firstUlt: 12, ultCool: 24, walk: 1, warn: 1,
            moves: ['melee', 'heavy', 'slash', 'spikes', 'ult'], slashes: 1, spikeSides: 1, ultR: 1 },
    adds: [], addsMp: [],
    potions: { placed: 4, drop: 0.14, dropMax: 2, boss: { every: 26, max: 3, marks: [0.5] } },
  },
  hard: {
    label: 'Hard', note: 'Enemies have twice the health, hit harder, faster and more often; archers shoot two arrows. THE REAPER chains his attacks and his servants rise with him; many potions in his hall.',
    hp: 2, dmg: 1.6, speed: 1.2, cool: 0.45, sight: 1.5, volley: 2,
    boss: { hp: 1.45, dmg: 1.3, cool: 0.6, think: 0.6, attack: 0.95, combo: 0.55, firstUlt: 7, ultCool: 16, walk: 1.35, warn: 0.8,
            moves: ['melee', 'heavy', 'slash', 'spikes', 'ult'], slashes: 2, spikeSides: 2, ultR: 1.15 },
    adds: ['axeKnight', 'archer', 'axeKnight'], addsMp: ['shieldKnight'],
    potions: { placed: 5, drop: 0.2, dropMax: 3, boss: { every: 12, max: 8, marks: [0.75, 0.5, 0.25] } },   // most of them in his hall
  },
};
// what the player chose in Settings (remembered by the browser)
const SETTINGS = { difficulty: 'medium', music: true, hero: 'alexander' };   // hero: who you chose on the hero screen
function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem('alexander.settings') || '{}');
    if (DIFFICULTY[s.difficulty]) SETTINGS.difficulty = s.difficulty;
    if (typeof s.music === 'boolean') SETTINGS.music = s.music;
    if (typeof s.hero === 'string') SETTINGS.hero = s.hero;
  } catch (e) {}
}
function saveSettings() { try { localStorage.setItem('alexander.settings', JSON.stringify(SETTINGS)); } catch (e) {} }
function diff() { if (G.points) return pointsDiff(); const n = typeof NET !== 'undefined' && NET.on && NET.diff ? NET.diff : G.training ? G.training.level : SETTINGS.difficulty; return DIFFICULTY[n] || DIFFICULTY.medium; }   // multiplayer: the leader's choice; training: its own level
loadSettings();

// J - light combo (3 hits). Times are in seconds from the start of the swing.
//   a0..a1 = the moment the blade can hit, cancel = when the next action may start
const LIGHT = [
  { total: 0.30, a0: 0.05, a1: 0.15, cancel: 0.19, dmg: 12, step: 150, range: 78,  h: 66, kx: 150, ky: 0,    stun: 0.28, arc: [-2.1, 0.9], R: 74 },
  { total: 0.30, a0: 0.05, a1: 0.15, cancel: 0.19, dmg: 14, step: 170, range: 82,  h: 70, kx: 170, ky: 0,    stun: 0.28, arc: [1.3, -1.9], R: 78 },
  { total: 0.48, a0: 0.11, a1: 0.24, cancel: 0.40, dmg: 22, step: 260, range: 100, h: 84, kx: 380, ky: -220, stun: 0.45, arc: [-2.7, 1.2], R: 96 },
];
// Theron's sword trails (js/06-effects.js 'trail'): a soft white crescent that sweeps along the path of his blade in the frames.
//   a0 -> a1: the angles it sweeps (0 = in front of him, -1.57 = straight up, 1.57 = straight down, 3.14 = behind him)
//   R: how far from his chest, thick: how wide, delay: seconds after the key, life: how long it shows, oy: the height of its middle over his feet
const SWORD_TRAILS = {
  on: true,
  light: [
    { a0: 2.6,  a1: -0.7, R: 58,  thick: 13, delay: 0.06, life: 0.17, oy: -46 },   // J1: low behind, under, up in front (a rising cut: frames 3-4)
    { a0: -2.4, a1: 0.9,  R: 60,  thick: 14, delay: 0.07, life: 0.18, oy: -48 },   // J2: over his head, down in front (frames 3-5)
    { a0: -1.5, a1: 0.8,  R: 70,  thick: 19, delay: 0.11, life: 0.2,  oy: -46 },   // J3: from high in front down through the enemy (frame 3)
  ],
  heavy:  { a0: -1.9, a1: 1.3,  R: 78,  thick: 22, delay: 0,    life: 0.24, oy: -48 },   // K: over his head, down into the ground
  plungeLand: { a0: 0.25, a1: 2.89, R: 84, thick: 10, delay: 0, life: 0.22, oy: -4 },  // K in the air: a flat white arc where he lands
  color: [228, 222, 255],                  // the white of the trail (a little violet at its soft edge)
};
// K - heavy thrust on the ground, plunging strike in the air
const HEAVY = { total: 0.70, a0: 0.27, a1: 0.41, dmg: 34, lunge: 460, range: 124, h: 76, kx: 520, ky: -260, stun: 0.6 };
const PLUNGE = { hover: 0.14, speed: 1150, dmg: 30, width: 210, recover: 0.28 };

const ENEMY = {
  // the red knight with the axe: the normal enemy
  axeKnight: {
    w: 30, h: 76, hp: 60, walk: 46, run: 120, sight: 380, range: 66,
    windup: 0.50, active: 0.14, recover: 0.55, cooldown: 0.5, dmg: 12, reachW: 76, reachH: 70, lunge: 170,
    kb: 1, stunMul: 1, armor: false, scale: 1.25,
    sprites: 'axe-knight', spriteScale: 0.8, deathTime: 0.9,
  },
  // the blue knight with the shield: big, armored, slow. Light hits do not stop his swing
  shieldKnight: {
    w: 46, h: 104, hp: 150, walk: 34, run: 84, sight: 420, range: 96,
    windup: 0.78, active: 0.18, recover: 0.85, cooldown: 0.7, dmg: 24, reachW: 114, reachH: 98, lunge: 230,
    kb: 0.45, stunMul: 0.6, armor: true, scale: 1.7,
    sprites: 'shield-knight', spriteScale: 1.12, deathTime: 1.15,
  },
  // Eilf, the hooded archer: keeps his distance, draws his bow (the warning), then shoots an aimed arrow
  archer: {
    w: 28, h: 74, hp: 45, walk: 50, run: 135, sight: 520, range: 430,
    windup: 0.80, active: 0.05, recover: 0.65, cooldown: 1.1, dmg: 10, reachW: 0, reachH: 0, lunge: 0,
    kb: 1.1, stunMul: 1.1, armor: false, scale: 1.2,
    sprites: 'archer', spriteScale: 0.82, deathTime: 0.9,
    ranged: true, keepAway: 190, arrowSpeed: 600,
  },
};

// ---------------------------------------------------------------------
// small helpers
// ---------------------------------------------------------------------
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const sign = v => v < 0 ? -1 : v > 0 ? 1 : 0;
const approach = (v, target, step) => v < target ? Math.min(v + step, target) : Math.max(v - step, target);
const easeOut = t => 1 - (1 - t) * (1 - t);
const smooth = t => t * t * (3 - 2 * t);
const TAU = Math.PI * 2;
function mulberry32(a) {            // seeded random numbers (same map decoration every time)
  return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function hash2(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function overlap(ax, ay, aw, ah, bx, by, bw, bh) { return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by; }
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
function rgb(r, g, b, a) { return a === undefined ? `rgb(${r | 0},${g | 0},${b | 0})` : `rgba(${r | 0},${g | 0},${b | 0},${a})`; }

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W * SS; canvas.height = VIEW_H * SS;
function fitCanvas() {
  const s = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = Math.max(160, Math.floor(VIEW_W * s)) + 'px';
  canvas.style.height = Math.max(90, Math.floor(VIEW_H * s)) + 'px';
}

// every picture, sound and font registers here, so the loading screen knows when all of them have arrived
const ASSETS = { total: 0, done: 0, failed: [] };
function trackAsset(name) {
  ASSETS.total++;
  let settled = false;
  return ok => { if (settled) return; settled = true; ASSETS.done++; if (!ok) ASSETS.failed.push(name); };
}

// shared game state
const G = {
  mode: 'loading',      // 'loading' | 'menu' | 'select' (the hero screen) | 'play' | 'paused'   ('title' is the old start screen, no longer shown)
  time: 0, hitstop: 0, slow: 0, eclipse: 0, flash: 0, hurtFx: 0, fade: 1,
  zoom: 1,              // how close the view is right now (X makes it grow, then it comes back to 1)
  travel: null,         // set while Alexander goes from one map to the next (js/07-actors.js)
  viewX0: 0, viewX1: VIEW_W, viewY0: 0,   // the part of the map on screen (set by render)
  enemyScale: 1, helpT: 0, showHelp: true, kills: 0, bellT: 18, fontEpoch: 0, debug: false,
  reduced: !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches),
};

// ---------------------------------------------------------------------
// 2. INPUT
//    W A S D = move / jump / drop     J = attack     K = heavy attack
//    L = dash     U = ability 1     I = ability 2     O = ultimate
//    Keys are read by position, so the same hand position also works on
//    AZERTY keyboards (ZQSD), and the printed letters W A S D work too.
// ---------------------------------------------------------------------
const CODE_MAP = {
  KeyW: 'up', ArrowUp: 'up', Space: 'up', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyS: 'down', ArrowDown: 'down',
  KeyJ: 'light', KeyK: 'heavy', KeyL: 'dash', KeyU: 'a1', KeyI: 'a2', KeyO: 'ult',
};
const KEY_MAP = { w: 'up', a: 'left', s: 'down', d: 'right', j: 'light', k: 'heavy', l: 'dash', u: 'a1', i: 'a2', o: 'ult' };
const BUF_TIME = { up: 0.12, down: 0.12, light: 0.20, heavy: 0.20, dash: 0.14, a1: 0.18, a2: 0.18, ult: 0.18, emote: 0.2 };
const down = { up: false, down: false, left: false, right: false };   // keys held right now
const buf = { up: 0, down: 0, light: 0, heavy: 0, dash: 0, a1: 0, a2: 0, ult: 0, emote: 0 };   // "just pressed" memory (input buffer)
const heldKeys = new Map();
function actionOf(e) { return CODE_MAP[e.code] || KEY_MAP[(e.key || '').toLowerCase()] || null; }
function refreshDown() {
  down.up = down.down = down.left = down.right = false;
  for (const a of heldKeys.values()) if (a in down) down[a] = true;
}
function clearInput() { heldKeys.clear(); refreshDown(); for (const k in buf) buf[k] = 0; }
