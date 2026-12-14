'use strict';
// ---------------------------------------------------------------------
// 6b. VFX  (pixel-art effect animations)
//    The pictures are in assets/vfx: the free pack "PVFX Foundry" (353
//    effects, CC0 licence, see assets/vfx/README.md). The list of all of
//    them is js/06a-vfx-data.js. Open vfx-gallery.html to SEE them all.
//
//    Play any effect anywhere with one line:
//        vfx('fire/fire-pillar', x, y);
//    (x, y) = the point the effect grows from: the ground under it for
//    ground effects, the middle for hits. Options, all optional:
//        { face: -1        mirrored (effects are drawn for someone facing right)
//          scale: 3        size (2 = normal: one effect pixel = 2 screen pixels)
//          delay: 0.1      start a little later (seconds)
//          fromHit: true   skip the build-up, start at the moment of the hit
//          hitIn: 0.2      start now so that the hit comes 0.2 s from now
//          life: 1         for looping effects: how long it stays (seconds)
//          speed: 1.5      play faster
//          back: true      behind the characters
//          at: () => [x, y]      follow something
//          keep: () => true      stop as soon as this says false }
//
//    VFX_USE says which effect the game plays at which moment.
//    Change a name there to try another effect.
// ---------------------------------------------------------------------
const VFX_DIR = 'assets/vfx/';
const VFX_SCALE = 2;

const VFX_USE = {
  // moving
  step:       'movement/footstep-puff_slate',   // every footstep while running
  skid:       'movement/skid-dust_slate',       // turning around at full speed
  jump:       'movement/footstep-puff_slate',   // W: two small puffs, left and right
  land:       'smoke/landing-dust_slate',       // landing
  landHard:   'smoke/dust-puff_slate',          // landing from high up; enemy weapons hitting the floor
  dashGround: 'smoke/dash-dust_slate',          // L on the ground
  dashAir:    'movement/air-dash-burst_void',   // L in the air
  perfect:    'impacts/magic-hit',              // dashing through an attack
  // fighting
  hit:        'impacts/hit-spark_void',         // J lands
  hitHeavy:   'impacts/crit-hit_void',          // third J hit and K land
  hitMagic:   'impacts/magic-hit',              // U, I and O land
  hitArmor:   'impacts/metal-clang',            // any blade on the shield knight
  block:      'impacts/block-guard',            // the shield knight ignores a light hit while he swings
  guardBreak: 'ui/guard-break',                 // K breaks his swing
  blood:      'shadow/blood-slash',             // Alexander is hit; an enemy dies
  // K
  charge:     'status/power-up-aura_void',      // the wind-up
  crack:      'nature/fissure_slate',           // the strike: the ground cracks open in front of him...
  slam:       'impacts/ground-slam_slate',      // ...stones fly...
  darkFire:   'fire/ground-flames_violet',      // ...and dark fire burns in the crack
  crater:     'impacts/crater-impact_slate',    // K in the air: the landing
  ring:       'impacts/shockwave-ring_void',    // ...and the ring around it
  // U, I, O
  cast:       'shadow/shadow-cast',             // darkness gathers before U and I
  orbHit:     'projectiles/shadow-bolt-impact', // the orb of U hits
  burst:      'shadow/shadow-burst',            // I: the blast
  spikes:     'shadow/shadow-spikes',           // I: black spikes from the ground
  circle:     'arcane/magic-circle',            // O: the circle under him
  claw:       'melee/shadow-claw',              // O: every cut
  boom:       'explosions/shadow-explosion',    // O: the end, on every enemy
  pillar:     'fire/fire-pillar_violet',        // O: the end, dark fire under every enemy
  // life and death
  deathBlood: 'shadow/blood-nova',              // Alexander dies
  respawn:    'ui/respawn-shimmer',             // he comes back
  ready:      'ui/level-up_void',               // the energy bar is full
  poof:       'impacts/death-poof',             // a dead enemy disappears...
  wisp:       'shadow/ghost-wisp',              // ...and his soul rises
  rise:       'shadow/grave-rise',              // an enemy comes back
  warn:       'telegraphs/attack-glint',        // an enemy is about to strike
  stun:       'status/stun-stars',              // a stunned enemy
  arrowHit:   'projectiles/arrow-impact',       // an arrow sticks in the stone
  potionHealRise: 'arcane/portal-summon_ember', // a red potion comes out of the floor (js/07f-potions.js)
  potionManaRise: 'arcane/portal-summon',       // a blue one
  potionHealTake: 'fire/fire-cast',             // you drink a red one
  potionManaTake: 'ice/ice-cast',               // you drink a blue one
  arrowFly:   'projectiles/arrow-flight',       // an arrow in the air (its picture, with the streaks of its speed)
  arrowLaunch: 'wind/shock-cone',               // the arrow leaves the bow: a cone of air
  arrowSpark: 'impacts/hit-spark',              // ...and a spark on the string
  // ALEX_VFX: the moves of Alex (js/07b-alex.js)
  alexStep:       'arcane/blink-dash_void',       // L: the streak of Shadow Step
  alexStepPuff:   'shadow/shadow-step',           // L: a puff of shadow where he was (also every jump of his ultimate)
  alexStepCut:    'melee/quickdraw-slash_void',   // L: an enemy he passes through
  alexCut:        'melee/quickdraw-slash_void',   // J: first and second cut
  alexAirCut:     'melee/spin-slash_void',        // J in the air
  alexRiftHit:    'shadow/bone-spike-erupt',      // K: the rift throws an enemy up
  alexLanceFlash: 'impacts/shockwave-ring_void',  // U: the lance leaves his hand
  alexMark:       'status/target-mark',           // U: the mark on an enemy
  alexBurst:      'shadow/void-implosion',        // a mark bursts
  alexGuard:      'scifi/energy-shield_void',     // I: the guard
  alexParry:      'impacts/parry',                // I: a blow is caught
  alexCounter:    'melee/spin-slash_void',        // I: his answer
  alexSweep:      'melee/greatsword-sweep_void',  // I and O: the wide cut around him
  alexUltOpen:    'shadow/void-rift',             // O: he melts into the dark
  alexUltCut:     'melee/quickdraw-slash_void',   // O: every cut
  // the start of a game: the hero arrives (js/08e-intro.js)
  introRing:      'impacts/shockwave-ring_void',  // the ring on the ground
  introNova:      'arcane/teleport-in',           // the light he steps out of
  // ORIOS, the boss of the cave (js/07c-boss.js)
  bossRift:       'shadow/blood-nova',            // THE REAPER: a geyser of blood where he will rise             // the rift he comes out of
  bossPortal:     'arcane/portal-summon_ember',         // the cold light he rises in
  bossNova:       'shadow/blood-nova',   // the blast of pale light when he is out
  rockFall:       'nature/rockfall',              // stones falling while the cave shakes
  bossGlint:      'telegraphs/attack-glint',      // the glint before his dash
  bossDashBurst:  'impacts/blood-splat',      // the start of his dash
  bossLandRing:   'impacts/shockwave-ring_ember',       // he lands after a jump
  bossLaughRing:  'shadow/blood-nova',            // his laugh: the blood whirls out of him
  bossBlood:      'impacts/blood-splat',           // blood spurts (hit, landing)
  bossBloodNova:  'shadow/blood-nova',
  bossBloodSlash: 'shadow/blood-slash',
  bossMist:       'shadow/crimson-mist',
  // more effects of the gallery on the moments of the game
  jumpLaunch:     'movement/super-jump-launch',   // W: a small rush of air under him
  landRing:       'impacts/shockwave-ring_void',  // landing from high up: a ring on the stone
  dashLines:      'movement/speed-lines',         // L: lines of speed around him
  comboFlash:     'ui/combo-flash',               // the third J hit lands
  castSigil:      'shadow/hex-sigil',             // U and I: a sigil under his feet
  novaCore:       'explosions/implosion',         // I: the dark pulls in before it bursts
  ultRoar:        'impacts/shockwave-ring_void',  // O: the wave when the Eclipse opens
  rebirth:        'holy/resurrect',               // he comes back to life
  soulHarvest:    'shadow/soul-harvest',          // an enemy dies: his soul is torn out
  alert:          'telegraphs/danger-exclamation',// an enemy sees you
  healPlus:       'ui/heal-plus',                 // a red potion: crosses rise
  manaPlus:       'ui/mana-pickup',               // a blue potion: a blue burst
  potionGlint:    'ui/treasure-glint',            // a potion on the ground glints now and then
  bossRoar:       'telegraphs/boss-roar-wave',    // THE REAPER laughs: the wave of it
  // the fall into the abyss (js/07d-fall.js)
  fallCrater:     'impacts/crater-impact_slate',   // he hits the stone of the hall
  fallRing:       'impacts/shockwave-ring_void',
  fallBoom:       'explosions/shadow-explosion',
};

// effects that always play on the map: [effect, x, y, { scale, alpha, front: true = over the characters }]
const VFX_AMBIENT = [
  ['ambient/candle-flame', 201, 419, { scale: 1 }], ['ambient/candle-flame', 213, 433, { scale: 1, shift: 0.4 }],     // the candles of the altar
  ['ambient/candle-flame', 304, 424, { scale: 1, shift: 0.7 }], ['ambient/candle-flame', 316, 436, { scale: 1, shift: 0.2 }],
  ['ambient/wall-torch_crimson', 1208, 410, { scale: 3 }],                                                           // the brazier
  ['ambient/rising-embers_crimson', 1208, 396, { scale: 2, alpha: 0.8 }],
  ['ambient/wall-torch_crimson', 1447, 487, { scale: 2, shift: 0.3 }], ['ambient/wall-torch_crimson', 2325, 426, { scale: 2, shift: 0.6 }],   // picture 2: the two braziers
  ['ambient/candle-flame', 2127, 487, { scale: 1, shift: 0.1 }], ['ambient/candle-flame', 2134, 480, { scale: 1, shift: 0.5 }], ['ambient/candle-flame', 2143, 486, { scale: 1, shift: 0.8 }],   // and its candles
];
for (let x = 0; x < 1700; x += 256) VFX_AMBIENT.push(['shadow/crimson-mist', x, MAP.ground + 6, { scale: 2, alpha: 0.4, front: true }]);   // blood mist creeping over the walkway
VFX_AMBIENT.push(                                                                                                   // more of the gallery: dust in the air, fireflies at the statue, the fog
  ['ambient/dust-motes', 420, 470, { scale: 2, alpha: 0.6 }], ['ambient/dust-motes', 980, 450, { scale: 2, alpha: 0.6, shift: 0.5 }], ['ambient/dust-motes', 1640, 460, { scale: 2, alpha: 0.6, shift: 0.2 }],
  ['ambient/dust-motes', 2200, 430, { scale: 2, alpha: 0.6, shift: 0.7 }],
  ['ambient/fireflies', 250, 470, { scale: 2, alpha: 0.8 }], ['ambient/fireflies', 1250, 520, { scale: 2, alpha: 0.7, shift: 0.4 }],
  ['ambient/fog-bank', 700, 560, { scale: 3, alpha: 0.25 }], ['ambient/fog-bank', 1900, 540, { scale: 3, alpha: 0.25, shift: 0.6 }],
);
const VFX_FIRES = [{ x: 1208, y: 396, reach: 520 }, { x: 1447, y: 477, reach: 360 }, { x: 2325, y: 370, reach: 360 }];   // fires you can hear when Alexander is near

// every map has its own fires and mist: MAP.ambient and MAP.fires. The two lists above belong to the ruins, here is the cave:
MAP.ambient = MAPS.ruins.ambient = VFX_AMBIENT; MAP.fires = MAPS.ruins.fires = VFX_FIRES;
MAPS.cave.ambient = [
  ['ambient/wall-torch_crimson', 133, 415, { scale: 2 }],                    // the brazier on the pillar
  ['ambient/rising-embers_crimson', 133, 400, { scale: 2, alpha: 0.8 }],
  ['smoke/ash-drift', 640, 360, { scale: 3, alpha: 0.35 }],                  // ash falling in the dark
  ['ambient/dust-motes', 420, 480, { scale: 2, alpha: 0.5 }], ['ambient/dust-motes', 900, 470, { scale: 2, alpha: 0.5, shift: 0.5 }],
];
MAPS.cave.fires = [{ x: 133, y: 400, reach: 420 }];
MAPS.training.ambient = [                                                     // the training ground: the brazier, red leaves, fog
  ['ambient/wall-torch_crimson', 1233, 440, { scale: 2 }],
  ['ambient/rising-embers_crimson', 1233, 420, { scale: 2, alpha: 0.8 }],
  ['ambient/falling-leaves', 300, 300, { scale: 2.4, alpha: 0.6 }], ['ambient/falling-leaves', 980, 280, { scale: 2.4, alpha: 0.6, shift: 0.5 }],
  ['ambient/fog-bank', 400, 600, { scale: 3, alpha: 0.3 }], ['ambient/fog-bank', 1000, 590, { scale: 3, alpha: 0.3, shift: 0.5 }],
];
MAPS.arena.ambient = [                                                        // the arena of the Points mode: the two braziers, red leaves from the trees, fog on the walkway
  ['ambient/wall-torch_crimson', 47, 425, { scale: 2 }], ['ambient/wall-torch_crimson', 1237, 428, { scale: 2, shift: 0.4 }],
  ['ambient/rising-embers_crimson', 47, 405, { scale: 2, alpha: 0.8 }], ['ambient/rising-embers_crimson', 1237, 408, { scale: 2, alpha: 0.8, shift: 0.5 }],
  ['ambient/falling-leaves', 230, 180, { scale: 1.8, alpha: 0.45 }], ['ambient/falling-leaves', 780, 230, { scale: 2, alpha: 0.4, shift: 0.5 }],
  ['ambient/fog-bank', 320, 600, { scale: 3, alpha: 0.28 }], ['ambient/fog-bank', 960, 595, { scale: 3, alpha: 0.28, shift: 0.5 }],
  ['ambient/magic-motes', 640, 380, { scale: 2, alpha: 0.4 }],
];
MAPS.arena.fires = [{ x: 47, y: 405, reach: 360 }, { x: 1237, y: 408, reach: 360 }];
MAPS.lair.ambient = [                                                         // the hall of ORIOS: violet sparks around the throne, mist on the floor
  ['ambient/portal-idle_void', 640, 470, { scale: 2.4, alpha: 0.25 }],       // the dark gate behind the throne
  ['smoke/ash-drift', 640, 340, { scale: 3, alpha: 0.3 }],
  ['ambient/rising-embers_crimson', 330, 640, { scale: 2, alpha: 0.6 }], ['ambient/rising-embers_crimson', 950, 640, { scale: 2, alpha: 0.6, shift: 0.5 }],
  ['ambient/magic-motes', 640, 600, { scale: 3, alpha: 0.7 }],
  ['ambient/magic-motes', 300, 640, { scale: 2, alpha: 0.5, shift: 0.5 }], ['ambient/magic-motes', 1000, 640, { scale: 2, alpha: 0.5, shift: 0.2 }],
];
MAPS.lair.fires = [];

const vfxSheets = {};            // every effect picture loaded so far
const vfxList = [];              // effects playing right now
let vfxSkidCd = 0;

function vfxSheet(id, track) {                    // loads an effect picture the first time it is needed
  let s = vfxSheets[id];
  if (s) return s;
  let d = VFX_DATA[id];
  const cut = id.lastIndexOf('_');
  if (!d && cut > 0) {                            // a colour variant: family/effect_variant
    const base = VFX_DATA[id.slice(0, cut)];
    if (base && (' ' + (base[8] || '') + ' ').indexOf(' ' + id.slice(cut + 1) + ' ') >= 0) d = base;
  }
  if (!d) return (vfxSheets[id] = { id, ready: false, failed: true });   // no such effect
  s = vfxSheets[id] = { id, d, img: new Image(), ready: false, failed: false, cols: Math.min(8, d[4]), dur: d[4] * d[5] / 1000, hit: (d[7] || 0) / 1000, loop: d[6] === 1 };
  const done = track ? trackAsset(VFX_DIR + id + '.png') : null;
  s.img.onload = () => { s.ready = s.img.width > 0; if (done) done(s.ready); };
  s.img.onerror = () => { s.failed = true; if (done) done(false); };
  s.img.src = VFX_DIR + id + '.png';
  return s;
}
function loadVfx() {                              // the effects the game uses are loaded before the game starts
  for (const k in VFX_USE) vfxSheet(VFX_USE[k], true);
  for (const a of VFX_AMBIENT) vfxSheet(a[0], true);
  for (const n in MAPS) for (const a of MAPS[n].ambient || []) vfxSheet(a[0], true);   // the other maps too
}
function vfxReady(name) { const s = vfxSheets[VFX_USE[name] || name]; return !!(s && s.ready); }
function vfxClear() { vfxList.length = 0; }

// plays an effect. name = a key of VFX_USE, or any 'family/effect' of js/06a-vfx-data.js
// gives back the playing effect, or null if its picture is missing (or still loading: then it plays next time)
function vfx(name, x, y, o) {
  const s = vfxSheet(VFX_USE[name] || name);
  if (!s.ready) return null;
  const f = { s, x, y, t: 0, age: 0, wait: 0, face: 1, scale: VFX_SCALE, alpha: 1, rot: 0, speed: 1, life: 0, back: false, add: false, vx: 0, vy: 0, at: null, keep: null, cut: -1 };
  if (o) {
    Object.assign(f, o);
    if (o.fromHit) f.t = s.hit;
    if (o.hitIn !== undefined) { f.t = s.hit - o.hitIn * f.speed; if (f.t < 0) { f.wait = -f.t / f.speed; f.t = 0; } }
    if (o.delay) f.wait += o.delay;
  }
  if (vfxList.length > 160) vfxList.shift();
  vfxList.push(f);
  return f;
}
function updateVfx(dt) {
  for (let i = vfxList.length - 1; i >= 0; i--) {
    const f = vfxList[i];
    if (f.keep && !f.keep()) { if (f.wait > 0) { vfxList.splice(i, 1); continue; } f.keep = null; f.cut = f.age; }   // told to stop: fade out quickly
    if (f.wait > 0) { f.wait -= dt; continue; }
    f.t += dt * f.speed; f.age += dt; f.x += f.vx * dt; f.y += f.vy * dt;
    const done = f.s.loop ? f.age >= (f.life || f.s.dur) : f.t >= f.s.dur;
    if (done || (f.cut >= 0 && f.age >= f.cut + 0.12)) vfxList.splice(i, 1);
  }
  vfxSkidCd = Math.max(0, vfxSkidCd - dt);
  if (G.mode === 'play' && player.state !== 'dead') {            // fire crackles when Alexander is near it
    for (const fire of MAP.fires || VFX_FIRES) {
      const near = clamp(1 - Math.abs(pcx() - fire.x) / fire.reach, 0, 1);
      if (near > 0 && Math.random() < dt * 11 * near) Sfx.crackle(panOf(fire.x), near);
    }
  }
}
function drawVfxFrame(s, frame, x, y, face, scale, alpha, rot, add) {
  if (alpha <= 0.01) return;
  const d = s.d, w = d[0], h = d[1];
  ctx.save();
  ctx.translate(Math.round(x * SS) / SS, Math.round(y * SS) / SS); ctx.scale(face, 1);
  if (rot) ctx.rotate(rot);
  ctx.imageSmoothingEnabled = false;              // pixels stay sharp
  ctx.globalAlpha = alpha;
  if (add) ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(s.img, (frame % s.cols) * w, Math.floor(frame / s.cols) * h, w, h, -d[2] * scale, -d[3] * scale, w * scale, h * scale);
  ctx.restore();
  ctx.imageSmoothingEnabled = true;
}
function drawVfx(back) {                          // back = true: the ones behind the characters
  for (const f of vfxList) {
    if (f.wait > 0 || !!f.back !== back) continue;
    let x = f.x, y = f.y;
    if (f.at) { const p = f.at(); x = p[0]; y = p[1]; }
    const s = f.s, n = s.d[4], k = Math.floor(f.t * 1000 / s.d[5]);
    let a = f.alpha;
    if (s.loop) a *= clamp(((f.life || s.dur) - f.age) / 0.15, 0, 1) * clamp(f.age / 0.06, 0.3, 1);
    if (f.cut >= 0) a *= clamp(1 - (f.age - f.cut) / 0.12, 0, 1);
    drawVfxFrame(s, s.loop ? k % n : Math.min(n - 1, k), x, y, f.face, f.scale, a, f.rot, f.add);
  }
}
function drawVfxAmbient(front) {                  // candles, brazier, mist
  for (const [id, x, y, o] of MAP.ambient || VFX_AMBIENT) {
    if (!!o.front !== front) continue;
    const s = vfxSheets[id];
    if (!s || !s.ready) continue;
    const k = Math.floor((G.time + (o.shift || 0)) * 1000 / s.d[5]) % s.d[4];
    drawVfxFrame(s, k, x, y, o.face || 1, o.scale || VFX_SCALE, o.alpha === undefined ? 1 : o.alpha, 0, o.add);
  }
}

// ---------------------------------------------------------------------
// the moments of the game. Each one is called from js/07-actors.js.
// They answer true when the pixel effect played (if its picture is
// missing, the game falls back to the older code-drawn effect).
// ---------------------------------------------------------------------
// ---- Alexander: moving ----
function fxStep() { const p = player; return !!vfx('step', pcx() - p.face * 4, pfeet(), { face: p.face }); }
function fxSkid() {                               // he turns around at full speed
  if (vfxSkidCd > 0) return;
  vfxSkidCd = 0.4;
  const dir = sign(player.vx) || 1;
  if (vfx('skid', pcx() + dir * 16, pfeet(), { face: dir, life: 0.42 })) Sfx.skid();
}
function fxJump() { const x = pcx(), y = pfeet(); vfx('jumpLaunch', x, y + 2, { scale: 1.6, alpha: 0.7 }); vfx('jump', x - 4, y, { face: 1 }); return !!vfx('jump', x + 4, y, { face: -1 }); }
function fxLand(hard) { const x = pcx(), y = pfeet(); if (hard) { vfx('landHard', x, y); vfx('landRing', x, y - 2, { scale: 1.6, alpha: 0.7 }); } return !!vfx('land', x, y); }
function fxDash() {
  const p = player;
  vfx('dashLines', 0, 0, { at: () => [pcx(), pcy()], face: p.dashDir, life: CFG.dashTime + 0.05, scale: 1.6, alpha: 0.75 });
  if (p.onGround) return !!vfx('dashGround', pcx() - p.dashDir * 12, pfeet(), { face: p.dashDir });
  return !!vfx('dashAir', pcx() - p.dashDir * 8, pcy(), { face: p.dashDir });
}
function fxPerfect() { return !!vfx('perfect', pcx(), pcy(), { scale: 3 }); }

// ---- Alexander: K ----
function fxHeavyCharge() {                        // dark flames lick up around him while he winds up
  const p = player;
  return !!vfx('charge', 0, 0, { at: () => [pcx(), pfeet() + 2], life: HEAVY.a0 + 0.08, keep: () => p.state === 'heavy' && !p.fired });
}
function fxHeavyStrike() {                        // the ground breaks in front of him and dark fire burns in the crack
  const p = player, f = p.face, x = pcx(), y = pfeet();
  if (!p.onGround) return false;
  const ok = vfx('crack', x + f * 14, y + 2, { face: f, speed: 1.5 });
  vfx('slam', x + f * 64, y, { delay: 0.03 });
  vfx('darkFire', x + f * 118, y + 2, { delay: 0.2, life: 0.95 });
  vfx('darkFire', x + f * 176, y + 2, { delay: 0.27, life: 0.8, face: -1 });
  if (ok) { Sfx.rockBreak(); Sfx.flame(0.2); }
  return !!ok;
}
function fxPlungeLand() {                         // K in the air: a crater where he lands
  const x = pcx(), y = pfeet();
  vfx('ring', x, y - 2, { scale: 3 });
  return !!vfx('crater', x, y + 2, { fromHit: true });
}

// ---- Alexander: U, I, O ----
function fxCast1() { const p = player; vfx('castSigil', pcx(), pfeet() + 4, { scale: 1.6, back: true, alpha: 0.85 }); return !!vfx('cast', 0, 0, { at: () => [pcx() + p.face * 30, p.y + p.h * 0.34], hitIn: 0.12, keep: () => p.state === 'cast1' }); }
function fxOrbHit(x, y, face) { return !!vfx('orbHit', x, y, { face }); }
function fxCast2() { const p = player; vfx('castSigil', pcx(), pfeet() + 4, { scale: 2.4, back: true }); vfx('novaCore', 0, 0, { at: () => [pcx(), pcy()], scale: 1.6, alpha: 0.8 }); return !!vfx('cast', 0, 0, { at: () => [pcx(), pcy()], hitIn: 0.24, scale: 3, back: true, keep: () => p.state === 'cast2' }); }
function fxNova(onGround) {
  const x = pcx(), y = pcy(), g = pfeet();
  vfx('burst', x, y, { scale: 3 });
  if (onGround) {
    vfx('spikes', x, g + 2, {});
    vfx('spikes', x - 150, g + 2, { delay: 0.07, face: -1 });
    vfx('spikes', x + 150, g + 2, { delay: 0.07 });
  }
}
function fxUltStart() { vfx('ultRoar', pcx(), pcy(), { scale: 4.5, alpha: 0.85 }); vfx('ultRoar', pcx(), pfeet() - 4, { scale: 3, alpha: 0.6, delay: 0.12 }); vfx('castSigil', pcx(), pfeet() + 6, { scale: 3.4, back: true, delay: 0.1 }); return !!vfx('circle', pcx(), pfeet() + 6, { scale: 3, back: true }); }
function fxUltSlash(e, i) { return !!vfx('claw', e.x + e.w / 2 + rand(-14, 14), e.y + e.h * 0.42 + rand(-12, 12), { face: i % 2 ? -1 : 1, scale: 3 }); }
function fxUltFinale(list) {
  for (const e of list) {                         // on every enemy still standing
    const x = e.x + e.w / 2;
    vfx('boom', x, e.y + e.h * 0.45, { scale: 3 });
    vfx('pillar', x, e.y + e.h + 2, { hitIn: 0.02, scale: 3 });
  }
  if (!list.length) for (const dx of [-215, 215]) vfx('pillar', clamp(pcx() + dx, 40, WORLD_W - 40), cam.groundY + 2, { hitIn: 0.06, scale: 3, face: dx < 0 ? -1 : 1 });   // nobody left: one on each side of him
  vfx('boom', pcx(), pcy(), { scale: 3, back: true });
}

// ---- Alexander: life and death ----
function fxHurt(dir) { return !!vfx('blood', pcx(), pcy() - 6, { face: dir || 1 }); }
function fxDeath() { return !!vfx('deathBlood', pcx(), pcy(), { scale: 3 }); }
function fxRespawn() { vfx('rebirth', pcx(), pfeet(), { scale: 2.6, alpha: 0.9 }); if (vfx('respawn', pcx(), pfeet(), { scale: 3 })) Sfx.respawn(); }
function fxUltReady() { return !!vfx('ready', 0, 0, { at: () => [pcx(), pfeet()] }); }

// ---- enemies ----
function fxHit(e, x, y, dir, heavy, magic) {      // something hit an enemy
  if (magic) vfx('hitMagic', x, y, { scale: 3 });
  else if (heavy) { vfx('hitHeavy', x, y, { face: dir }); vfx('comboFlash', x, y - 6, { scale: 2, alpha: 0.85 }); }
  else vfx('hit', x, y, { rot: ((Math.random() * 4) | 0) * Math.PI / 2 });
  if (e.d.armor && !magic) { vfx('hitArmor', x - dir * 8, y + 6, { face: dir }); Sfx.clang(panOf(x)); }
}
function fxBlock(e, dir) {                        // the shield knight shrugs a light hit off
  const x = e.x + e.w / 2 - dir * (e.w / 2 + 6), y = e.y + e.h * 0.45;
  vfx('block', x, y, { face: dir });
  Sfx.clang(panOf(x));
}
function fxGuardBreak(e) {                        // K stops his swing
  const x = e.x + e.w / 2;
  if (!vfx('guardBreak', x, e.y + e.h * 0.4, { scale: 3 })) return;
  floatText(x, e.y - 30, 'GUARD BREAK', '#ffd9a0', 15);
  Sfx.guardBreak(panOf(x));
}
function fxKill(e, x, y, dir) { vfx('blood', x, y, { face: dir, scale: 3 }); vfx('soulHarvest', x, y - 10, { scale: 1.8, alpha: 0.85, delay: 0.12 }); }
function fxStun(e) {                              // stars turn over his head while he cannot move
  if (e.fxStun && vfxList.indexOf(e.fxStun) >= 0) { e.fxStun.life = e.fxStun.age + e.stunT; return; }
  e.fxStun = vfx('stun', 0, 0, { at: () => [e.x + e.w / 2, e.y - 14], life: e.stunT, keep: () => e.state === 'stun' && !e.dead });
}
function fxSoul(e) {                              // the body is gone: a puff, then his soul floats up
  const x = e.x + e.w / 2, y = e.y + e.h;
  vfx('poof', x, y - 24, { scale: 3 });
  vfx('wisp', x, y - 34, { delay: 0.18, life: 1.5, vy: -44 });
  Sfx.soul(panOf(x));
}
function fxRise(e) {                              // an enemy comes back out of the ground
  if (!vfx('rise', e.spawnX, e.spawnY + 2, { scale: 3 })) return false;
  Sfx.rise(panOf(e.spawnX));
  return true;
}
function fxAlert(e) {                             // an enemy sees you: a red "!" over his head (not again for a while)
  if ((e.alertT || 0) > G.time) return;
  e.alertT = G.time + 6;
  vfx('alert', 0, 0, { at: () => [e.x + e.w / 2, e.y - 22], scale: 1.6, keep: () => !e.dead });
}
function fxWarn(e) {                              // red star over an enemy: its flash comes just before he strikes
  return !!vfx('warn', 0, 0, { at: () => [e.x + e.w / 2 + e.face * e.w * 0.2, e.y - 12], hitIn: Math.max(0.05, e.d.windup / diff().speed - 0.2), keep: () => e.state === 'windup' && !e.dead });
}
function fxEnemySlam(e) {                         // his weapon reaches the floor
  const d = e.d;
  vfx(d.armor ? 'slam' : 'landHard', e.x + e.w / 2 + e.face * d.reachW * 0.72, e.y + e.h, { delay: d.active });
}
function fxArrowLaunch(e, x, y, ang) {             // the archer lets go: a cone of air in front of the bow, a spark on the string
  const f = e.face || 1;
  vfx('arrowLaunch', x - f * 6, y, { face: f, rot: ang || 0, scale: 1.15, alpha: 0.9 });
  vfx('arrowSpark', x - f * 10, y, { face: f, scale: 0.7, alpha: 0.8, speed: 1.4 });
}
function fxArrowStick(a) {                        // an arrow sticks in the stone
  const dir = sign(a.vx) || 1;
  if (!vfx('arrowHit', a.x, a.y, { face: dir, rot: Math.atan2(a.vy, Math.abs(a.vx)), fromHit: true })) return false;
  Sfx.arrowStick(panOf(a.x));
  return true;
}
