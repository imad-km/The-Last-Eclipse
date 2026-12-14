'use strict';
// ---------------------------------------------------------------------
// 4. LEVEL  (the map)
//    The map is TWO PICTURES side by side (the ruins, then the floating
//    islands). Each was split into a far part and a near part:
//      - assets/map/sky.png   sky, moon, cathedral: it stays FIXED on the screen
//      - assets/map/map1.png, map2.png   the near parts: they move with Alexander
//    (the untouched pictures are in assets/map/source)
//    Invisible collision follows what the pictures show:
//      - MAP.floors are solid stone, from their top down to the bottom of the map
//      - between the floors there is nothing: falling there costs health
//      - MAP.platforms are thin ledges: jump up through them, S drops down
//        (only Alexander can stand on them: enemies always stay on the walkway)
//    All numbers are screen pixels (the screen is 1280 x 720, y grows down).
//    Press G in the game to SEE the collision drawn over the picture.
// ---------------------------------------------------------------------
const MAP = {
  sky: 'assets/map/sky.png',   // the far background (fixed on the screen)
  pictures: [                  // the near parts: [file, x, y, width, height] on the map
    ['assets/map/map1.png', 0, 0, 1280, 894],
    ['assets/map/map2.png', 1240, 165, 1280, 720],      // the second picture overlaps the first by 40 pixels and sits 165 lower, so its first ledge meets the walkway
  ],
  drawH: 724,                  // height of the sky picture on screen
  ground: 600,                 // y of the walkway
  floors: [                    // solid stone: [x from, x to, y of the top]
    [0, 1710, 600],            // the walkway of picture 1 + the first ledge of picture 2
    [1710, 1980, 530],         // the floating island
    [2040, 2520, 570],         // the big ledge on the right
  ],
  platforms: [                 // [x from, x to, y]
    [60, 330, 450],            // the altar with the angel statue
    [190, 335, 540],           // the altar steps
    [2250, 2300, 520],         // picture 2: the first steps of the stairs
    [2285, 2345, 490],         // the middle of the stairs
    [2335, 2520, 470],         // the terrace with the brazier
    [2102, 2245, 410],         // the ledge with the broken pillar
    // not places to stand (remove the // to bring one back):
    // [2110, 2175, 500],      // the pedestal with the candles
    // [2180, 2250, 520],      // the low wall beside it
    // [2385, 2445, 420],      // the upper stairs
    // [2430, 2520, 370],      // the top of the upper stairs
    // the two small ruins on the right are scenery behind the walkway, not places to stand:
    // [890, 985, 510],        // the broken wall
    // [1055, 1240, 530],      // the stone bench under the brazier
  ],
  lights: [                    // flickering light added on top of the picture: [x, y, radius, 'r,g,b', strength]
    [200, 414, 34, '255,190,110', 0.5], [212, 430, 26, '255,190,110', 0.4],     // candles, left of the statue
    [303, 419, 34, '255,190,110', 0.5], [315, 432, 26, '255,190,110', 0.4],     // candles, right of the statue
    [1208, 396, 95, '255,70,90', 0.5],                                           // the brazier
    [1447, 470, 80, '255,70,90', 0.45], [2325, 404, 85, '255,70,90', 0.45],      // picture 2: the two braziers
    [2135, 484, 30, '255,190,110', 0.45],                                        // picture 2: the candles
  ],
  embers: { x: 1208, y: 392 }, // sparks rise from the brazier
  moon: { x: 823, y: 96, r: 63 },   // where the moon is on the screen (the ultimate darkens it)
  camY(camX) { return 165 * smooth(clamp(camX / 1240, 0, 1)); },   // the view slides 165 pixels down while it travels from picture 1 to picture 2
};
const SPAWN = { x: 400, y: 600 };   // where Alexander starts (x of his middle, y of his feet)
const ENEMY_SPAWNS = [              // [type, x, y of the feet]
  ['axeKnight', 800, 600], ['axeKnight', 1000, 600], ['shieldKnight', 1150, 600],
  ['archer', 1225, 600],            // Eilf stands on the walkway, behind the knights
  ['axeKnight', 1540, 600],         // picture 2: on the first ledge
  ['axeKnight', 1850, 530],         // on the floating island
  ['shieldKnight', 2210, 570], ['archer', 2450, 570],   // on the big ledge
];

// ---------------------------------------------------------------------
// MORE MAPS
//    MAP (above) is the first map: the ruins. The other maps are written
//    the same way below. Walking into an exit of a map opens the next map.
//    Extra things a map can say:
//      w, h        size of the map in pixels
//      spawn       where Alexander arrives: { x of his middle, y of his feet }
//      enemies     [type, x, y of the feet], ...      ([] = nobody)
//      exits       [{ x, feet, to }]: when Alexander is at x or further right, standing at
//                  the height "feet" or higher, he goes to the map "to"
//                  (a map with no exits has no way out: you cannot return)
//      clear       true = the dead stay dead, and the exits open only when every enemy is dead
//      rain        false = no rain, no lightning, no thunder
//      music       false = the background music stops when you arrive
//      ambience    how loud the rain and wind sound is (0.42 = normal, 0 = silence)
//      quiet       true = no far bell
//      fogY        height of the drifting mist on the screen
//    The fire and mist effects of each map are in js/06b-vfx.js.
// ---------------------------------------------------------------------
Object.assign(MAP, {
  name: 'ruins', w: WORLD_W, h: WORLD_H, spawn: SPAWN, enemies: ENEMY_SPAWNS,
  rain: true, music: true, ambience: 0.42, fogY: 418,
  clear: true,                 // kill every enemy to open the way to the cave; the dead do not come back
  exits: [{ x: 2470, feet: 470, to: 'cave', hint: true }],   // the right end of the terrace with the brazier (hint: false = no arrows)
});
const CAVE = {                 // the second map: one picture as big as the screen
  name: 'cave', w: 1280, h: 720,
  sky: 'assets/map/cave.png',
  pictures: [['assets/map/cave.png', 0, 0, 1280, 720]],
  drawH: 720, ground: 610,
  floors: [
    [0, 1280, 610],            // the stone walkway
    [0, 190, 0],               // the rock and the pillar of the brazier: a wall, there is no way back
  ],
  platforms: [],
  lights: [[133, 398, 85, '255,70,90', 0.5]],       // the brazier
  embers: { x: 133, y: 394 },
  moon: null,                  // no moon down here
  spawn: { x: 290, y: 610 },
  enemies: [],                 // nobody lives here: in the middle the ground breaks (js/07d-fall.js)
  exits: [],                   // no way out
  rain: false, music: false, ambience: 0.07, quiet: true, fogY: 430,
};
// the third map: the hall of ORIOS, at the bottom of the abyss under the cave. You do not walk there:
// in the middle of the cave the ground breaks and the hero falls down (js/07d-fall.js, numbers in FALL)
const LAIR = {
  name: 'lair', w: 1280, h: 720,
  sky: 'assets/map/lair.png',
  pictures: [['assets/map/lair.png', 0, 0, 1280, 720]],
  drawH: 720, ground: 650,
  floors: [
    [0, 1280, 650],            // the old paving in front of the throne
  ],
  platforms: [],
  lights: [[640, 560, 300, '150,70,255', 0.1], [640, 470, 120, '190,120,255', 0.08]],   // the violet mist around the throne
  moon: null,
  spawn: { x: 420, y: 650 },   // where he gets up again after he falls (FALL.landX)
  enemies: [],                 // only ORIOS lives here (js/07c-boss.js)
  exits: [],                   // no way out
  rain: false, music: false, ambience: 0.05, quiet: true, fogY: 560,
};
// the training ground (main menu > Training, js/08l-training.js): the old battlefield under the blood moon
const TRAINING_MAP = {
  name: 'training', w: 1280, h: 720,
  sky: 'assets/map/training.png',
  pictures: [['assets/map/training.png', 0, 0, 1280, 720]],
  drawH: 720, ground: 625,
  floors: [
    [0, 1280, 625],            // the cracked road
  ],
  platforms: [],
  lights: [[1233, 430, 110, '255,60,70', 0.4]],      // the brazier on the right
  embers: { x: 1233, y: 420 },
  moon: null,
  spawn: { x: 200, y: 625 },
  enemies: [],                 // made from the training settings (js/08l-training.js)
  exits: [],
  rain: false, ambience: 0.12, quiet: true, fogY: 560,
};
// the arena of the Points mode (multiplayer > Mode: Points, js/08m-points.js): the walkway under the blood tree and
// three floating stones. The floors follow the red lines you painted (assets/map/source/arena-floors-red.png,
// 1665 x 937, scaled to 1280 x 720). Under the blood moon heroes jump higher here (jumpMul) to reach the stones.
const ARENA_MAP = {
  name: 'arena', w: 1280, h: 720,
  sky: 'assets/map/arena.png',
  pictures: [['assets/map/arena.png', 0, 0, 1280, 720]],
  drawH: 720, ground: 619,
  floors: [
    [0, 1280, 619],            // the walkway
  ],
  platforms: [                 // [x from, x to, y]: thin, jump up through them, S drops down
    [172, 456, 343],           // the left stone
    [447, 829, 410],           // the middle stone (the lowest)
    [823, 1108, 343],          // the right stone
  ],
  lights: [[47, 405, 90, '255,50,70', 0.5], [1237, 410, 90, '255,50,70', 0.5]],   // the two braziers
  embers: { x: 1237, y: 410 },
  moon: null,
  spawn: { x: 560, y: 619 },
  enemies: [],                 // the waves of the Points mode (js/08m-points.js)
  exits: [],
  jumpMul: 1.38,               // jump height x1.9: the stones are 210 and 280 pixels over the walkway
  rain: false, ambience: 0.14, quiet: true, fogY: 600,
};
const MAPS = { ruins: Object.assign({}, MAP), cave: CAVE, lair: LAIR, training: TRAINING_MAP, arena: ARENA_MAP };
const FIRST_MAP = 'ruins';
let MAP_COLS = COLS;                                // how many columns the map in use has
function useMap(name) {                             // MAP becomes MAPS[name]: the rest of the game always reads MAP
  const m = MAPS[name];
  if (!m) return false;
  for (const k in MAP) delete MAP[k];
  Object.assign(MAP, m);
  MAP_COLS = Math.min(COLS, Math.round((MAP.w || WORLD_W) / TILE));
  return true;
}

// collision grid, filled from MAP:  0 = air, 1 = solid, 2 = thin platform
const grid = new Uint8Array(COLS * ROWS);
const surfTop = new Float32Array(COLS);          // first thing the rain hits in each column
const shrines = [];                              // checkpoints (none on this map; push { x, y, lit: false } to add one)

function setTile(c, r, v) { if (c >= 0 && c < COLS && r >= 0 && r < ROWS) grid[r * COLS + c] = v; }
function fillTiles(c0, r0, c1, r1, v) { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) setTile(c, r, v === undefined ? 1 : v); }
function plat(c0, r, c1) { fillTiles(c0, r, c1, r, 2); }
function tileAt(c, r) {
  if (c < 0 || c >= MAP_COLS) return 1;            // the left and right ends of the map are walls
  if (r >= ROWS) return 0;                         // below the map there is nothing: a pit
  if (r < 0) r = 0;
  return grid[r * COLS + c];
}
function buildLevel() {
  grid.fill(0);
  for (const [x0, x1, y] of MAP.floors) fillTiles(Math.round(x0 / TILE), Math.round(y / TILE), Math.round(x1 / TILE) - 1, ROWS - 1);
  for (const [x0, x1, y] of MAP.platforms) plat(Math.round(x0 / TILE), Math.round(y / TILE), Math.round(x1 / TILE) - 1);
  for (let c = 0; c < COLS; c++) {
    let first = WORLD_H;
    for (let r = 0; r < ROWS; r++) if (grid[r * COLS + c] !== 0) { first = r * TILE; break; }
    surfTop[c] = first;
  }
}

// ---------------------------------------------------------------------
// collision: move something with a box (x, y, w, h) through the grid
// ---------------------------------------------------------------------
function moveEntity(e, dt) {
  // horizontal
  e.x += e.vx * dt;
  const top = Math.floor(e.y / TILE), bot = Math.floor((e.y + e.h - 0.01) / TILE);
  if (e.vx > 0) {
    const c = Math.floor((e.x + e.w) / TILE);
    for (let r = top; r <= bot; r++) if (tileAt(c, r) === 1) { e.x = c * TILE - e.w - 0.01; e.vx = 0; break; }
  } else if (e.vx < 0) {
    const c = Math.floor(e.x / TILE);
    for (let r = top; r <= bot; r++) if (tileAt(c, r) === 1) { e.x = (c + 1) * TILE + 0.01; e.vx = 0; break; }
  }
  // vertical
  const prevBottom = e.y + e.h;
  e.y += e.vy * dt;
  e.onGround = false;
  const left = Math.floor(e.x / TILE), right = Math.floor((e.x + e.w - 0.01) / TILE);
  if (e.vy >= 0) {
    const r = Math.floor((e.y + e.h) / TILE);
    for (let c = left; c <= right; c++) {
      const t = tileAt(c, r);
      if (t === 1 || (t === 2 && !e.noPlatforms && !(e.dropTimer > 0) && prevBottom <= r * TILE + 0.5)) { e.y = r * TILE - e.h; e.vy = 0; e.onGround = true; break; }
    }
  } else {
    const r = Math.floor(e.y / TILE);
    for (let c = left; c <= right; c++) if (tileAt(c, r) === 1) { e.y = (r + 1) * TILE + 0.01; e.vy = 0; break; }
  }
}
function standingOnOneWay(e) {
  const r = Math.floor((e.y + e.h + 1) / TILE), left = Math.floor(e.x / TILE), right = Math.floor((e.x + e.w - 0.01) / TILE);
  let any = false;
  for (let c = left; c <= right; c++) { const t = tileAt(c, r); if (t === 1) return false; if (t === 2) any = true; }
  return any;
}
