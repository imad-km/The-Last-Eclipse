'use strict';
// ---------------------------------------------------------------------
// 7. ALEXANDER  (player logic)
// ---------------------------------------------------------------------
const player = {
  w: 30, h: 84,         // the body box used for walls and for getting hit (the sprite is drawn around it)
  x: 0, y: 0, vx: 0, vy: 0, face: 1, onGround: false, dropTimer: 0,
  hp: CFG.maxHp, hpGhost: CFG.maxHp, energy: CFG.startEnergy,
  state: 'normal',      // normal attack heavy plunge dash cast1 cast2 ult hurt dead
  t: 0, phase: 0, fired: false,
  coyote: 0, jumping: false, airDash: false, dashCd: 0, dashDir: 1, ghostT: 0,
  combo: 0, comboTimer: 0, atk: LIGHT[0], atkIndex: 0, hits: new Set(), ultHits: 0,
  invuln: 0, blink: 0, flash: 0, cd1: 0, cd2: 0, denyFlash: 0, fullFlash: 0,
  anim: 'idle', animT: 0, runPhase: 0, stepDist: 60, emoteCd: 0,
  spawnX: SPAWN.x, spawnY: SPAWN.y,
};
const enemies = [];
const cam = { x: 0, y: 0, look: 0, groundY: SPAWN.y, shake: 0, sx: 0, sy: 0 };

const pcx = () => player.x + player.w / 2;
const pcy = () => player.y + player.h / 2;
const pfeet = () => player.y + player.h;
function panOf(x) { return clamp((x - (cam.x + VIEW_W / 2)) / (VIEW_W / 2), -1, 1) * 0.7; }
function addShake(n) { cam.shake = Math.max(cam.shake, G.reduced ? n * 0.3 : n); }
function setState(s) { const p = player; p.state = s; p.t = 0; p.phase = 0; p.fired = false; p.animT = 0; p.anim2 = null; p.alpha = 1; }   // anim2: an animation that replaces the usual one (Alex)
function endCombo() { player.combo = 0; player.comboTimer = 0; }

function resetPlayer(fresh) {
  const p = player;
  p.x = p.spawnX - p.w / 2; p.y = p.spawnY - p.h; p.vx = p.vy = 0; p.face = 1;
  p.hp = p.hpGhost = CFG.maxHp; p.safeX = p.x; p.safeY = p.y;
  p.energy = fresh ? CFG.startEnergy : Math.max(p.energy, 50);
  p.invuln = 1; p.blink = 0; p.flash = 0; p.cd1 = p.cd2 = p.dashCd = 0; p.dropTimer = 0; p.emoteCd = 0;
  p.jumping = false; p.airDash = false; p.onGround = false; p.coyote = 0; p.hits.clear();
  endCombo(); setState('normal');
  cam.groundY = p.spawnY;
}
function gainEnergy(n) {
  const p = player, before = p.energy;
  p.energy = Math.min(CFG.maxEnergy, p.energy + n);
  if (before < CFG.maxEnergy && p.energy >= CFG.maxEnergy) { p.fullFlash = 1; Sfx.ultReady(); fxUltReady(); }
}
function deny() { player.denyFlash = 0.4; Sfx.deny(); }

// ---- starting actions ----
function doJump() {
  const p = player;
  if (p.state !== 'normal') setState('normal');
  p.vy = -CFG.jumpVel * (MAP.jumpMul || 1); p.onGround = false; p.coyote = 0; p.jumping = true; buf.up = 0;
  Sfx.jump(); if (!fxJump()) dust(pcx(), pfeet(), 3, 8);
}
function tryDash(move) {
  const p = player;
  if (p.dashCd > 0 || (!p.onGround && p.airDash)) return false;
  buf.dash = 0;
  p.dashDir = move || p.face; p.face = p.dashDir;
  if (!p.onGround) p.airDash = true; else if (!vfxReady('dashGround')) dust(pcx(), pfeet(), 4, 8);
  setState('dash'); endCombo(); p.jumping = false; p.ghostT = 0;
  p.dashCd = CFG.dashCooldown;
  p.invuln = Math.max(p.invuln, CFG.dashTime + 0.05);         // you cannot be hit while dashing
  p.vx = p.dashDir * CFG.dashSpeed; p.vy = 0;
  Sfx.dash(); fxDash();
  if (HERO.id === 'alex') alexStepStart();          // Alex: Shadow Step (js/07b-alex.js)
  return true;
}
function startLight(move) {
  const p = player, i = p.combo, a = LIGHT[i];
  if (move) p.face = move;
  setState('attack'); p.atkIndex = i; p.atk = a; p.combo = (i + 1) % LIGHT.length; p.comboTimer = 0; p.hits.clear();
  if (p.onGround) p.vx = p.face * a.step;
  else if (SPRITES.attackAir) p.anim2 = 'attackAir';          // a hero with an air animation uses it for J in the air
  if (HERO.id === 'alex') alexOnLight(i, !p.onGround);
  Sfx.swing(i);
  swordTrail(SWORD_TRAILS.light[i]);              // Theron: the white trail of the blade (js/06-effects.js)
  if (!spriteReady('attack' + (i + 1))) addSlash({ owner: p, face: p.face, ox: 2, oy: -40, kind: 'arc', a0: a.arc[0], a1: a.arc[1], R: a.R, thick: i === 2 ? 38 : 28, color: [170, 120, 255], delay: a.a0 * 0.4, life: i === 2 ? 0.28 : 0.22 });
}
function startHeavy(move) {
  const p = player;
  endCombo(); p.hits.clear();
  if (!p.onGround) { setState('plunge'); p.jumping = false; Sfx.heavyCharge(); return; }   // in the air K is a plunging strike
  if (move) p.face = move;
  setState('heavy'); p.vx = -p.face * 70;
  Sfx.heavyCharge(); fxHeavyCharge();
}
function startCast1(move) {
  if (HERO.id === 'alex') return alexStartCast1(move);      // Alex: Phantom Lance
  const p = player;
  if (p.cd1 > 0) return false;
  if (p.energy < CFG.cost1) { deny(); return false; }
  p.energy -= CFG.cost1; p.cd1 = CFG.cd1; if (move) p.face = move;
  setState('cast1'); endCombo(); p.jumping = false;
  Sfx.cast1(); fxCast1();
  return true;
}
function startCast2(move) {
  if (HERO.id === 'alex') return alexStartCast2(move);      // Alex: Mirror Guard
  const p = player;
  if (p.cd2 > 0) return false;
  if (p.energy < CFG.cost2) { deny(); return false; }
  p.energy -= CFG.cost2; p.cd2 = CFG.cd2; if (move) p.face = move;
  setState('cast2'); endCombo(); p.jumping = false;
  p.invuln = Math.max(p.invuln, 0.5);
  Sfx.cast2Charge(); fxCast2();
  return true;
}
function startUlt() {
  if (HERO.id === 'alex') return alexStartUlt();            // Alex: Night Reaper
  const p = player;
  if (p.energy < CFG.costUlt) { deny(); return false; }
  p.energy = 0; setState('ult'); endCombo(); p.jumping = false; p.ultHits = 0;
  p.invuln = Math.max(p.invuln, 2.2); p.vx *= 0.3; p.vy = 0;
  Sfx.ultStart(); fxUltStart();
  return true;
}
function startEmote(line) {                       // X: a short scene. The view zooms on him, he says his words, the enemies wait
  const p = player;                               // line (optional) = { text, sound }: other words and voice for this one time (ORIOS's entrance)
  if (!p.onGround || p.emoteCd > 0) return false;
  setState('emote'); endCombo(); p.jumping = false; p.vx = 0;
  p.invuln = Math.max(p.invuln, EMOTE.time + 0.4);            // nothing can hurt him during the scene
  p.emoteCd = EMOTE.time + EMOTE.cooldown;
  p.emoteLine = line && line.text || null;
  if (line && line.sound && Sfx[line.sound]) Sfx[line.sound](); else Sfx.emote();
  return true;
}
// reads the buffered key presses and starts the first action that is possible
function tryActions(move, allowJump) {
  const p = player;
  if (buf.dash > 0 && tryDash(move)) return true;
  if (buf.ult > 0) { buf.ult = 0; if (startUlt()) return true; }
  if (buf.a2 > 0) { buf.a2 = 0; if (startCast2(move)) return true; }
  if (buf.a1 > 0) { buf.a1 = 0; if (startCast1(move)) return true; }
  if (buf.heavy > 0) { buf.heavy = 0; startHeavy(move); return true; }
  if (buf.light > 0) { buf.light = 0; startLight(move); return true; }
  if (allowJump && buf.up > 0 && (p.onGround || p.coyote > 0)) { doJump(); return true; }
  return false;
}

// ---- dealing damage ----
function strikeRect(x, y, w, h, o) {
  const p = player; let n = 0;
  for (const e of enemies) {
    if (e.dead || p.hits.has(e) || !overlap(x, y, w, h, e.x, e.y, e.w, e.h)) continue;
    p.hits.add(e); n++;
    const dir = o.radial ? (sign(e.x + e.w / 2 - pcx()) || p.face) : p.face;
    hitEnemy(e, o.dmg, dir * o.kx, o.ky, o.stun, o.heavy, false);
    if (HERO.id === 'alex') alexDetonate(e);              // a blade hit bursts the mark of his lance
    gainEnergy(o.energy || 0);
  }
  if (n) { G.hitstop = Math.max(G.hitstop, o.heavy ? 0.10 : 0.055); addShake(o.heavy ? 9 : 4); }
  return n;
}
function strikeFront(o) {                         // the box in front of Alexander
  const p = player, x0 = p.face > 0 ? pcx() - 8 : pcx() + 8 - o.range;
  return strikeRect(x0, p.y + p.h / 2 - o.h / 2 - 6, o.range, o.h, o);
}
function fireCrescent() {
  const p = player;
  const hy = p.y + p.h * 0.34;                    // hand height
  shots.push({ x: pcx() + p.face * 30, y: hy, vx: p.face * 780, face: p.face, life: 0.95, t: 0, pierce: 3, hits: new Set() });
  p.vx -= p.face * 110;
  ring(pcx() + p.face * 26, hy, 6, 34, 0.22, '200,160,255', 3);
  spawnFx('vortex', pcx() + p.face * 34, hy, { life: 0.24, centered: true, scale: 0.75, spin: 10, face: p.face });
  Sfx.orbFire();
}
function novaBurst() {
  const p = player, x = pcx(), y = pcy();
  for (const e of enemies) {
    if (e.dead) continue;
    const dx = e.x + e.w / 2 - x, dy = e.y + e.h / 2 - y;
    if (Math.hypot(dx, dy) < CFG.radius2 + e.w / 2) hitEnemy(e, CFG.dmg2, (sign(dx) || p.face) * 560, -420, 0.75, true, true);
  }
  // pixel-art burst: two jagged shock rings, a flat ring racing along the ground, flying pixels, small tendrils
  addWave(x, y, 16, CFG.radius2, 0.38, [PAL.dark, PAL.light, PAL.white], { thick: 3, spike: 12 });
  addWave(x, y, 8, CFG.radius2 * 0.72, 0.34, [PAL.black, PAL.mid, PAL.pale], { thick: 2, spike: 8, delay: 0.05 });
  pixelBurst(x, y, 36, 540, [PAL.white, PAL.pale, PAL.light, PAL.mid, PAL.dark], 900);
  if (Math.abs(pfeet() - cam.groundY) < 30) {
    addWave(x, pfeet() - 2, 20, CFG.radius2 * 1.05, 0.42, [PAL.black, PAL.dark, PAL.mid], { thick: 2, spike: 5, squash: 0.2 });
    for (const dx of [-150, -84, 84, 150]) spawnFx('eruption', x + dx + rand(-12, 12), pfeet(), { life: 0.5, fps: 11, scale: 0.5 + Math.random() * 0.15, t: -Math.abs(dx) / 1100 });
  }
  fxNova(Math.abs(pfeet() - cam.groundY) < 30);
  Sfx.nova(); addShake(14); G.hitstop = Math.max(G.hitstop, 0.06); G.flash = Math.max(G.flash, 0.1);
}
function ultTargets() {
  const out = [], x = pcx(), y = pcy();
  for (const e of enemies) if (!e.dead && Math.abs(e.x + e.w / 2 - x) < 620 && Math.abs(e.y + e.h / 2 - y) < 360) out.push(e);
  return out;
}
function ultSlashWave(i) {
  if (i === 0) {                                  // dark tendrils burst from the ground under every enemy in reach
    for (const e of ultTargets()) spawnFx('eruption', e.x + e.w / 2, e.y + e.h, { life: 1.05, fps: 5.8, scale: 1.1 });
    for (const dx of [-125, 125]) spawnFx('eruption', pcx() + dx, cam.groundY, { life: 1.05, fps: 5.8, scale: 0.85 });
  }
  for (const e of ultTargets()) {                 // a pixel crescent cuts every enemy, from a new side each time
    hitEnemy(e, CFG.ultSlashDmg, 0, 0, 0.6, false, true);
    fxUltSlash(e, i);
    addPixelSlash(e.x + e.w / 2 + rand(-10, 10), e.y + e.h * 0.45, (i % 2 ? 0 : Math.PI) + rand(-0.9, 0.9), rand(62, 84), [PAL.mid, PAL.pale, PAL.white]);
  }
  for (let k = 0; k < 2; k++) addPixelSlash(pcx() + rand(-260, 260), pcy() + rand(-120, 40), rand(0, TAU), rand(60, 96), [PAL.dark, PAL.mid, PAL.light], { delay: k * 0.04 });
  Sfx.ultSlash(i); addShake(6);
}
function ultFinale() {
  const p = player, struck = ultTargets();        // everyone in reach, before the blow lands
  fxUltFinale(struck);
  for (const e of ultTargets()) hitEnemy(e, CFG.ultFinalDmg, (sign(e.x + e.w / 2 - pcx()) || p.face) * 620, -500, 1.0, true, true);
  // pixel-art finale: lightning on every enemy, a huge jagged ring, a blood-red ring behind it
  for (const e of ultTargets()) { addBolt(e.x + e.w / 2, e.y + e.h); pixelBurst(e.x + e.w / 2, e.y + e.h * 0.5, 16, 480, [PAL.white, PAL.pale, PAL.light, PAL.red], 900); }
  for (const dx of [-230, 210]) addBolt(clamp(pcx() + dx + rand(-40, 40), 20, WORLD_W - 20), cam.groundY, [PAL.dark, PAL.light, PAL.pale]);   // two more strike the ground beside him
  addWave(pcx(), pcy(), 30, 640, 0.6, [PAL.dark, PAL.light, PAL.white], { thick: 4, spike: 18 });
  addWave(pcx(), pcy(), 20, 430, 0.5, [PAL.blood, PAL.red, PAL.rose], { thick: 3, spike: 12, delay: 0.05 });
  addWave(pcx(), cam.groundY - 2, 30, 700, 0.55, [PAL.black, PAL.dark, PAL.mid], { thick: 3, spike: 6, squash: 0.16 });
  pixelBurst(pcx(), pcy(), 44, 700, [PAL.white, PAL.pale, PAL.light, PAL.mid, PAL.red], 700);
  G.flash = G.reduced ? 0.2 : 0.55; addShake(26); G.hitstop = Math.max(G.hitstop, 0.12);
  Sfx.ultEnd();
}
function plungeLand() {
  const p = player;
  p.phase = 2; p.t = 0;
  strikeRect(pcx() - PLUNGE.width / 2, pfeet() - 54, PLUNGE.width, 60, { dmg: PLUNGE.dmg, kx: 300, ky: -260, stun: 0.55, heavy: true, energy: CFG.energyHeavy, radial: true });
  if (!fxPlungeLand()) { ring(pcx(), pfeet() - 4, 10, PLUNGE.width / 2, 0.3, '220,200,255', 4); dust(pcx(), pfeet(), 12, 50); }
  Sfx.slam(); addShake(11);
  for (let i = slashes.length - 1; i >= 0; i--) if (slashes[i].kind === 'streak' && slashes[i].owner === p) slashes.splice(i, 1);   // the falling line ends on the ground
  swordTrail(SWORD_TRAILS.plungeLand, true);
}
function swordTrail(t, flat) {                    // Theron's white sword trail (SWORD_TRAILS in js/01-settings.js)
  if (!SWORD_TRAILS.on || HERO.id !== 'alexander' || !t) return;
  const p = player;
  addSlash({ owner: p, face: p.face, ox: 4, oy: t.oy, kind: 'trail', a0: t.a0, a1: t.a1, R: t.R, thick: t.thick, color: SWORD_TRAILS.color, delay: t.delay, life: t.life, flat: !!flat });
}
function onLand(vy) {
  const p = player;
  if (p.state === 'plunge' && p.phase === 1) { plungeLand(); return; }
  if (vy > 260) { Sfx.land(vy > 800); if (!fxLand(vy > 800)) dust(pcx(), pfeet(), vy > 800 ? 8 : 4, 10); }
}

// ---- taking damage ----
function hurtPlayer(dmg, dir) {
  const p = player;
  if (HERO.id === 'alex' && p.state === 'cast2' && alexParry(dir)) return true;   // Alex's Mirror Guard caught it: no damage
  if (p.state === 'dead' || p.invuln > 0 || p.state === 'ult') return false;
  p.hp = Math.max(0, p.hp - dmg); p.invuln = CFG.hurtInvuln; p.blink = CFG.hurtInvuln; p.flash = 0.16;
  if (G.training && G.training.infHealth) p.hp = CFG.maxHp;   // training: endless health (you still see the hit)
  floatText(pcx(), p.y - 8, '-' + dmg, '#ff6b78', 20);
  sparks(pcx(), pcy(), dir || 1, 6, false); fxHurt(dir);
  Sfx.hurt(); addShake(10); G.hitstop = Math.max(G.hitstop, 0.08); G.hurtFx = 1;
  endCombo(); p.jumping = false;
  if (p.hp <= 0) { setState('dead'); p.vx = dir * 200; p.vy = -260; Sfx.death(); fxDeath(); return true; }
  setState('hurt'); p.vx = dir * 300; p.vy = -280;
  return true;
}
function fellInPit() {                            // he fell between the islands: lose some health, come back on the last safe stone
  const p = player;
  p.x = p.safeX; p.y = p.safeY; p.vx = p.vy = 0; p.onGround = false; p.jumping = false; endCombo();
  updateCamera(0, false);
  if (p.state === 'dead') return;
  p.hp = Math.max(0, p.hp - CFG.pitDamage); p.flash = 0.16;
  floatText(pcx(), p.y - 8, '-' + CFG.pitDamage, '#ff6b78', 20);
  Sfx.hurt(); G.hurtFx = 1;
  if (p.hp <= 0) { setState('dead'); Sfx.death(); fxDeath(); return; }
  setState('normal'); p.invuln = 1.2; p.blink = 1.2;
  vfx('respawn', pcx(), pfeet(), { scale: 3 });
}
function perfectDodge() {                         // dashing through an attack gives energy
  gainEnergy(CFG.energyPerfect);
  floatText(pcx(), player.y - 16, 'PERFECT', '#e9dcff', 17);
  Sfx.perfect(); G.slow = 0.28; fxPerfect();
}
function respawnPlayer() {
  resetPlayer(false);
  if (!NET.on) { spawnEnemies(); bossAfterRespawn(); }  // in multiplayer the world goes on for the others
  shots.length = 0; slashes.length = 0; ghosts.length = 0; fxSprites.length = 0; arrows.length = 0; waves.length = 0; pslashes.length = 0; bolts.length = 0; vfxClear(); alexClear();
  updateCamera(0, true);
  fxRespawn();
}
function restartGame() {
  G.travel = null; bossReset(); introAbort(); fallReset(); tutorialStop();
  const first = G.training ? 'training' : G.points ? 'arena' : FIRST_MAP;   // a new game always starts on the first map (training: on the training ground; Points: the arena)
  if (MAP.name !== first) setMap(first);
  else Sfx.setAmbient(MAP.ambience === undefined ? 0.42 : MAP.ambience);   // its rain again (the menu silences it)
  for (const s of shrines) s.lit = false;
  player.spawnX = (MAP.spawn || SPAWN).x; player.spawnY = (MAP.spawn || SPAWN).y;
  resetPlayer(true); spawnEnemies();
  shots.length = 0; slashes.length = 0; ghosts.length = 0; fxSprites.length = 0; arrows.length = 0; waves.length = 0; pslashes.length = 0; bolts.length = 0; parts.length = 0; vfxClear(); alexClear();
  G.fade = 1; G.hitstop = 0; G.slow = 0; G.kills = 0; G.banner = null; G.sealMsg = 0; G.ending = null;
  G.slain = {}; G.opened = {};                    // a new game: every enemy is back
  spawnEnemies();
  potReset(); potionsForMap();                    // ...and every potion (js/07f-potions.js)
  netPlace();                                     // multiplayer: next to the others (js/08f-net.js)
  updateCamera(0, true);
  resetWeather();
}

// ---------------------------------------------------------------------
// going from one map to the next  (the exits are written in js/03-level.js)
//    the screen goes dark, the map is swapped, the screen comes back
// ---------------------------------------------------------------------
function setMap(name) {                           // swaps the map: collision, pictures, music, rain sound
  if (!useMap(name)) return false;
  buildLevel(); pickMapArt();
  Sfx.mapMusic(MAP.music !== false);              // a map with music: false stops the background music
  Sfx.setAmbient(MAP.ambience === undefined ? 0.42 : MAP.ambience);
  return true;
}
function checkExits() {                           // is Alexander standing in an exit of this map?
  const p = player;
  if (G.travel || p.state === 'dead' || !MAP.exits) return;
  for (const ex of MAP.exits) {
    if (pcx() >= ex.x && pfeet() <= ex.feet + 8 && MAPS[ex.to]) {
      if (foesLeft() > 0) { G.sealMsg = 0.4; return; }          // sealed: every enemy must die first
      if (NET.on) { if (NET.host) netTravel(ex); else netAskExit(); return; }   // multiplayer: everybody goes together (the leader decides)
      startTravel(ex); return;
    }
  }
}
function startTravel(ex) {
  G.travel = { to: ex.to, t: 0, arrived: false };
  player.invuln = Math.max(player.invuln, TRAVEL.out + TRAVEL.dark + 0.5);   // nothing can hurt him on the way
  if (MAPS[ex.to].music === false) Sfx.mapMusic(false);                      // the music fades out while the screen goes dark
}
function updateTravel(dt) {
  const tr = G.travel;
  tr.t += dt;
  G.fade = Math.min(1, tr.t / TRAVEL.out);
  if (!tr.arrived && tr.t >= TRAVEL.out + TRAVEL.dark * 0.5) { arriveAt(tr.to); tr.arrived = true; }
  if (tr.arrived && tr.t >= TRAVEL.out + TRAVEL.dark) { G.travel = null; refreshDown(); }   // the keys work again, the screen comes back
}
function arriveAt(name) {                         // Alexander appears on the new map
  if (!setMap(name)) return;
  bossReset();                                    // the boss of a map starts again (js/07c-boss.js)
  const p = player, s = MAP.spawn || SPAWN;
  p.spawnX = s.x; p.spawnY = s.y;
  p.x = p.spawnX - p.w / 2; p.y = p.spawnY - p.h; p.vx = p.vy = 0; p.face = 1;
  p.safeX = p.x; p.safeY = p.y; p.onGround = false; p.jumping = false; p.airDash = false; p.dropTimer = 0; p.coyote = 0; p.hits.clear();
  endCombo(); setState('normal'); p.invuln = 0.8; p.blink = 0;
  cam.groundY = p.spawnY; cam.shake = 0;
  spawnEnemies(); potionsForMap();
  shots.length = 0; slashes.length = 0; ghosts.length = 0; fxSprites.length = 0; arrows.length = 0; waves.length = 0; pslashes.length = 0; bolts.length = 0; parts.length = 0; vfxClear(); alexClear();
  G.hitstop = 0; G.slow = 0; G.eclipse = 0;
  netPlace();                                     // multiplayer: next to the others
  updateCamera(0, true);
  resetWeather();
}

function playerAnimName() {
  const p = player;
  if (p.anim2 && SPRITES[p.anim2]) return p.anim2;           // Alex: air cut, parry, counter, the cuts of his ultimate
  switch (p.state) {
    case 'attack': return 'attack' + (p.atkIndex + 1);
    case 'plunge': return p.phase === 2 ? 'plungeLand' : 'plunge';
    case 'normal': return !p.onGround ? (p.vy < 0 ? 'jump' : 'fall') : (Math.abs(p.vx) > 40 ? 'run' : 'idle');
    default: return p.state;
  }
}

function updatePlayer(dt) {
  const p = player;
  p.invuln = Math.max(0, p.invuln - dt); p.blink = Math.max(0, p.blink - dt); p.flash = Math.max(0, p.flash - dt);
  p.dashCd = Math.max(0, p.dashCd - dt); p.cd1 = Math.max(0, p.cd1 - dt); p.cd2 = Math.max(0, p.cd2 - dt); p.emoteCd = Math.max(0, p.emoteCd - dt);
  p.dropTimer = Math.max(0, p.dropTimer - dt); p.denyFlash = Math.max(0, p.denyFlash - dt); p.fullFlash = Math.max(0, p.fullFlash - dt);
  if (p.hpGhost > p.hp) p.hpGhost = Math.max(p.hp, p.hpGhost - 45 * dt); else p.hpGhost = p.hp;
  if (p.state !== 'dead') gainEnergy(CFG.energyRegen * dt);
  p.t += dt;
  if (p.state === 'fallScene') { fallPlayerStep(dt); return; }   // the fall into the abyss moves him by itself (js/07d-fall.js)
  const move = (down.right ? 1 : 0) - (down.left ? 1 : 0);
  let gravityOn = true;

  switch (p.state) {
    case 'normal': {
      if (move) p.face = move;
      const acc = p.onGround ? (move ? CFG.groundAccel : CFG.groundDecel) : (move ? CFG.airAccel : CFG.airDecel);
      if (p.onGround && move && p.vx * move < -200) fxSkid();        // turning around at full speed
      p.vx = approach(p.vx, move * CFG.runSpeed, acc * dt);
      if (p.combo !== 0) { p.comboTimer -= dt; if (p.comboTimer <= 0) p.combo = 0; }   // too slow = the combo starts again
      tryActions(move, true);
      break;
    }
    case 'attack': {                              // J: light combo
      const a = p.atk;
      if (p.onGround) p.vx = approach(p.vx, 0, 1500 * dt);
      else p.vx = approach(p.vx, move * CFG.runSpeed * 0.8, CFG.airAccel * 0.6 * dt);
      if (p.t >= a.a0 && p.t <= a.a1) strikeFront({ range: a.range, h: a.h, dmg: a.dmg, kx: a.kx, ky: a.ky, stun: a.stun, heavy: p.atkIndex === 2, energy: CFG.energyLight });
      if (p.t >= a.cancel) { if (tryActions(move, true)) break; }
      else if (buf.dash > 0 && tryDash(move)) break;
      if (p.t >= a.total) { setState('normal'); p.comboTimer = 0.38; }
      break;
    }
    case 'heavy': {                               // K: wind up, then a long thrust
      if (p.onGround) p.vx = approach(p.vx, 0, (p.t < HEAVY.a0 ? 900 : 1700) * dt);
      if (!p.fired && p.t >= HEAVY.a0) {
        p.fired = true; p.vx = p.face * HEAVY.lunge; Sfx.heavySwing(); addShake(3);
        if (HERO.id === 'alex') alexRiftStart(); else { fxHeavyStrike(); swordTrail(SWORD_TRAILS.heavy); }   // Alex: Rift Cleave
        if (!spriteReady('heavy')) addSlash({ owner: p, face: p.face, ox: 6, oy: -36, kind: 'thrust', R: HEAVY.range + 14, color: [170, 120, 255], life: 0.24 });
      }
      if (p.t >= HEAVY.a0 && p.t <= HEAVY.a1) strikeFront({ range: HEAVY.range, h: HEAVY.h, dmg: HEAVY.dmg, kx: HEAVY.kx, ky: HEAVY.ky, stun: HEAVY.stun, heavy: true, energy: CFG.energyHeavy });
      if (p.t > HEAVY.a1 && buf.dash > 0 && tryDash(move)) break;
      if (p.t >= HEAVY.total) setState('normal');
      break;
    }
    case 'plunge': {                              // K in the air
      if (p.phase === 0) {
        gravityOn = false; p.vx = approach(p.vx, 0, 1800 * dt); p.vy = -40;
        if (p.t >= PLUNGE.hover) { p.phase = 1; p.vy = PLUNGE.speed; Sfx.plungeFall(); if (HERO.id === 'alexander' && SWORD_TRAILS.on) addSlash({ owner: p, face: p.face, ox: 0, oy: -30, kind: 'streak', R: 110, color: SWORD_TRAILS.color, life: 0.4 }); }
      } else if (p.phase === 1) {
        gravityOn = false; p.vx = 0; p.vy = PLUNGE.speed;
        strikeRect(p.x - 12, p.y + 10, p.w + 24, p.h + 14, { dmg: PLUNGE.dmg, kx: 260, ky: -200, stun: 0.5, heavy: true, energy: CFG.energyHeavy });
      } else { p.vx = 0; if (p.t >= PLUNGE.recover) setState('normal'); }
      break;
    }
    case 'dash': {                                // L
      gravityOn = false; p.vy = 0; p.vx = p.dashDir * CFG.dashSpeed;
      p.ghostT -= dt;
      if (p.ghostT <= 0) { p.ghostT = 0.028; ghosts.push({ x: pcx(), y: pfeet(), face: p.face, life: 0.26, max: 0.26, t: p.animT, sprite: spriteReady('dash') }); }
      if (HERO.id === 'alex') alexDashTick();                 // Shadow Step cuts what it passes through
      if (p.t >= CFG.dashTime) { setState('normal'); p.vx = p.dashDir * CFG.runSpeed; }
      break;
    }
    case 'cast1': {                               // U: Shadow Orb
      if (HERO.id === 'alex') { gravityOn = alexCast1(dt); break; }   // Alex: Phantom Lance
      if (p.onGround) p.vx = approach(p.vx, 0, 2000 * dt);
      else { p.vx = approach(p.vx, 0, 600 * dt); if (p.vy > 60) p.vy = 60; }
      if (!p.fired && p.t >= 0.12) { p.fired = true; fireCrescent(); }
      if (p.t >= 0.32) setState('normal');
      break;
    }
    case 'cast2': {                               // I: Umbral Burst
      if (HERO.id === 'alex') { gravityOn = alexCast2(dt); break; }   // Alex: Mirror Guard
      p.vx = approach(p.vx, 0, 2200 * dt);
      if (!p.fired) {
        gravityOn = false; p.vy = approach(p.vy, 0, 3000 * dt);
        if (Math.random() < 0.6) { const a = rand(0, TAU), r = rand(60, 120); addPart({ k: 'px', x: pcx() + Math.cos(a) * r, y: pcy() + Math.sin(a) * r, vx: -Math.cos(a) * r * 4, vy: -Math.sin(a) * r * 4, g: 0, life: 0.24, max: 0.24, color: Math.random() < 0.5 ? PAL.light : PAL.mid, s: 2, seed: (Math.random() * 100) | 0 }); }
        if (p.t >= 0.24) { p.fired = true; novaBurst(); }
      }
      if (p.t >= 0.56) setState('normal');
      break;
    }
    case 'ult': {                                 // O: Eclipse
      if (HERO.id === 'alex') { gravityOn = alexUlt(dt); break; }     // Alex: Night Reaper
      gravityOn = false; p.vx = approach(p.vx, 0, 2400 * dt); p.vy = p.t < 0.5 ? -36 : 0;
      if (p.t < 0.5 && Math.random() < 0.7) { const a = rand(0, TAU), r = rand(90, 170); addPart({ k: 'px', x: pcx() + Math.cos(a) * r, y: pcy() + Math.sin(a) * r, vx: -Math.cos(a) * r * 2.4, vy: -Math.sin(a) * r * 2.4, g: 0, life: 0.4, max: 0.4, color: Math.random() < 0.5 ? PAL.pale : PAL.light, s: 2, seed: (Math.random() * 100) | 0 }); }
      else if (p.t >= 0.5 && Math.random() < 0.5) addPart({ k: 'px', x: pcx() + rand(-26, 26), y: pfeet() - rand(0, 20), vx: rand(-20, 20), vy: -rand(90, 220), g: 0, life: 0.45, max: 0.45, color: Math.random() < 0.5 ? PAL.light : PAL.mid, s: 2, seed: (Math.random() * 100) | 0 });   // dark power rises from him
      while (p.ultHits < CFG.ultSlashes && p.t >= 0.5 + p.ultHits * 0.11) ultSlashWave(p.ultHits++);
      if (!p.fired && p.t >= 1.3) { p.fired = true; ultFinale(); }
      if (p.t >= 1.75) setState('normal');
      break;
    }
    case 'emote': {                               // X: he stands in his pose until the scene is over
      p.vx = approach(p.vx, 0, 3000 * dt);
      if (p.t >= EMOTE.time) setState('normal');
      break;
    }
    case 'hurt': {
      p.vx = approach(p.vx, 0, 500 * dt);
      if (p.t >= 0.28) setState('normal');
      break;
    }
    case 'dead': {
      p.vx = approach(p.vx, 0, 900 * dt);
      if (p.t >= 2.3) { respawnPlayer(); return; }
      break;
    }
  }

  if (p.jumping) {                                // letting go of W early = lower jump
    if (p.vy >= 0) p.jumping = false;
    else if (!down.up) { p.vy *= CFG.jumpCut; p.jumping = false; }
  }
  if (gravityOn) {
    const ff = (down.down && p.vy > 0 && p.state === 'normal') ? CFG.fastFallMul : 1;
    p.vy = Math.min(p.vy + CFG.gravity * ff * dt, CFG.maxFall * ff);
  }
  if (buf.down > 0 && p.onGround && p.state === 'normal' && standingOnOneWay(p)) { p.dropTimer = 0.22; buf.down = 0; }   // S drops through thin platforms
  const wasGround = p.onGround, vyBefore = p.vy;
  moveEntity(p, dt);
  if (p.onGround) { if (!wasGround) onLand(vyBefore); p.coyote = CFG.coyote; p.airDash = false; }
  else p.coyote = Math.max(0, p.coyote - dt);
  if (p.y > WORLD_H + 60) { fellInPit(); return; }
  if (p.onGround && p.state !== 'dead' && p.state !== 'hurt') {   // remember the last place with stone under both feet and a little more on each side
    const r = Math.floor((p.y + p.h + 1) / TILE);
    if (tileAt(Math.floor((p.x - 12) / TILE), r) !== 0 && tileAt(Math.floor((p.x + p.w + 12) / TILE), r) !== 0) { p.safeX = p.x; p.safeY = p.y; }
  }

  if (p.state === 'normal' && p.onGround && Math.abs(p.vx) > 60) {   // footsteps
    p.runPhase += Math.abs(p.vx) * dt * 0.068; p.stepDist += Math.abs(p.vx) * dt;
    if (p.stepDist > 92) { p.stepDist = 0; Sfx.step(); if (!fxStep() && Math.random() < 0.5) dust(pcx() - p.face * 8, pfeet(), 1, 3); }
  } else p.stepDist = 60;

  const a = playerAnimName();
  if (a !== p.anim) { p.anim = a; p.animT = 0; } else p.animT += dt;
}

function updateShots(dt) {
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i]; s.t += dt; s.life -= dt; s.x += s.vx * dt;
    let gone = s.life <= 0 || tileAt(Math.floor(s.x / TILE), Math.floor(s.y / TILE)) === 1, struck = false;
    for (const e of enemies) {
      if (gone || e.dead || s.hits.has(e) || !overlap(s.x - 20, s.y - 28, 40, 56, e.x, e.y, e.w, e.h)) continue;
      s.hits.add(e);
      hitEnemy(e, CFG.dmg1, s.face * 240, -120, 0.4, false, true);
      if (s.hits.size === 1) Sfx.projHit(panOf(s.x));   // its sound once per orb, even when it goes through several
      addShake(4); G.hitstop = Math.max(G.hitstop, 0.04);
      struck = true; fxOrbHit(s.x + s.face * 8, s.y, s.face);
      if (--s.pierce <= 0) gone = true;
    }
    if (Math.random() < 0.5) addPart({ k: 'mote', x: s.x - s.face * 10, y: s.y + rand(-22, 22), vx: -s.face * rand(20, 120), vy: rand(-30, 30), g: 0, life: 0.3, max: 0.3, color: '#b48cff', w: 2 });
    if (gone) {
      if (!struck) fxOrbHit(s.x, s.y, s.face);
      ring(s.x, s.y, 6, 40, 0.25, '200,160,255', 3);
      for (let k = 0; k < 8; k++) { const a = rand(0, TAU), sp = rand(80, 320); addPart({ k: 'spark', x: s.x, y: s.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 0, life: 0.25, max: 0.25, color: '#c9a8ff', w: 1.6 }); }
      shots.splice(i, 1);
    }
  }
}
function updateShrines(dt) {
  const p = player;
  for (const s of shrines) {
    if (!s.lit && p.state !== 'dead' && overlap(p.x, p.y, p.w, p.h, s.x - 26, s.y - 96, 52, 96)) {
      s.lit = true; p.spawnX = s.x; p.spawnY = s.y;
      if (p.hp < CFG.maxHp) { floatText(pcx(), p.y - 26, '+' + Math.round(CFG.maxHp - p.hp), '#9fe0b0', 17); p.hp = CFG.maxHp; }
      floatText(s.x, s.y - 112, 'CHECKPOINT', '#e9dcff', 15);
      ring(s.x, s.y - 86, 8, 90, 0.6, '200,170,255', 4); Sfx.shrine();
    }
    if (s.lit && Math.random() < dt * 5) addPart({ k: 'mote', x: s.x + rand(-10, 10), y: s.y - 80 + rand(-8, 8), vx: rand(-8, 8), vy: -rand(14, 34), g: 0, life: 1.1, max: 1.1, color: '#b48cff', w: 1.7 });
  }
}

// ---------------------------------------------------------------------
// 8. ENEMIES   patrol -> chase -> wind up (red glint = warning) -> attack
// ---------------------------------------------------------------------
function resetEnemy(e) {
  e.x = e.spawnX - e.w / 2; e.y = e.spawnY - e.h; e.vx = e.vy = 0; e.face = Math.random() < 0.5 ? -1 : 1;
  e.maxHp = Math.round(e.d.hp * diff().hp); e.hp = e.maxHp; e.state = 'patrol'; e.t = 0; e.homeX = e.spawnX; e.dead = false; e.deadT = 0; e.flash = 0;
  e.atkCd = 0; e.stunT = 0; e.lost = 0; e.turnCd = 0; e.showHp = 0; e.hitDone = false; e.perfect = false;
  e.onGround = false; e.walk = Math.random() * 6; e.born = 0; e.anim = 'idle'; e.animT = 0; e.flee = 0; e.fleeCd = 0;
  e.poofed = false; e.fxStun = null; e.mark = 0; e.markFx = null;   // mark: Alex's lance (js/07b-alex.js)
  e.noPlatforms = true;                           // enemies never stand on the thin ledges: they stay on the walkway
}
function spawnEnemies() {
  enemies.length = 0;
  (MAP.name === 'training' ? trainingSpawnList() : MAP.name === 'arena' ? pointsSpawnList() : MAP.enemies || ENEMY_SPAWNS).forEach(([type, x, y], idx) => {
    if (MAP.clear && slainSet().has(idx)) return;   // on a map to clear, the dead stay dead (even after you die)
    const d = ENEMY[type], e = { type, d, w: d.w, h: d.h, spawnX: x, spawnY: y, roam: 150, idx };
    if (MAP.name === 'arena') e.arena = true;     // Points: they always see you and never rise again
    resetEnemy(e); enemies.push(e);
  });
}
// ---- a map to clear (MAP.clear in js/03-level.js): every enemy must die before its exits open ----
function slainSet() { G.slain = G.slain || {}; return G.slain[MAP.name] || (G.slain[MAP.name] = new Set()); }
function foesLeft() { return MAP.clear ? enemies.filter(e => !e.dead && !e.boss).length : 0; }
function markSlain(e) {                           // an enemy died for good
  if (!MAP.clear || e.idx === undefined || e.boss) return;
  slainSet().add(e.idx);
  if (foesLeft() === 0 && !(G.opened || {})[MAP.name]) {          // the last one: the way opens
    (G.opened = G.opened || {})[MAP.name] = true;
    G.banner = { text: 'THE WAY IS OPEN', sub: 'the cave awaits at the end of the terrace', t: 0, life: 3.6 };
    Sfx.rise(); Sfx.respawn();
    for (const ex of MAP.exits || []) { vfx('respawn', ex.x + 10, ex.feet, { scale: 3 }); vfx('introRing', ex.x + 10, ex.feet - 4, { scale: 2 }); }
  }
}
function canAdvance(e, dir) {                     // is there floor (and no wall) ahead?
  const c = Math.floor((dir > 0 ? e.x + e.w + 4 : e.x - 4) / TILE);
  if (tileAt(c, Math.floor((e.y + e.h - 4) / TILE)) === 1) return false;
  return tileAt(c, Math.floor((e.y + e.h + 2) / TILE)) !== 0;
}
function hitEnemy(e, dmg, kx, ky, stun, heavy, magic) {
  if (e.dead) return;
  if (NET.on && !NET.host) { netClientHit(e, dmg, kx, ky, stun, heavy, magic); return; }   // multiplayer: the leader deals the damage (js/08f-net.js)
  if (e.boss) { bossHurt(e, dmg, kx, heavy, magic); return; }   // ORIOS (js/07c-boss.js)
  if (G.points) pointsHit(e, Math.min(dmg, Math.max(0, e.hp)), e.hp - dmg <= 0);   // Points: who hit, how much (js/08m-points.js)
  e.hp -= dmg; e.flash = 0.12; e.showHp = 3;
  const ex = e.x + e.w / 2, ey = e.y + e.h * 0.4;
  floatText(ex + rand(-8, 8), e.y - 6, String(dmg), magic ? '#c9a8ff' : heavy ? '#ffe9c2' : '#f2efe6', heavy ? 22 : 16);
  sparks(ex, ey, sign(kx) || player.face, heavy ? 14 : 8, magic);
  fxHit(e, ex, ey, sign(kx) || player.face, heavy, magic);
  Sfx.hit(heavy, panOf(ex));
  if (e.hp <= 0) {                                // dead: energy + a little health back
    e.dead = true; e.deadT = 0; e.vx = kx * 0.4; G.kills++; markSlain(e);
    for (let i = 0; i < 18; i++) addPart({ k: 'dot', x: ex + rand(-e.w / 2, e.w / 2), y: e.y + rand(0, e.h), vx: rand(-90, 90) + kx * 0.2, vy: -rand(40, 260), g: 500, life: rand(0.4, 0.9), max: 0.9, color: Math.random() < 0.5 ? '#16171e' : '#6b0f1b', w: rand(2, 4.5) });
    Sfx.enemyDie(panOf(ex)); fxKill(e, ex, ey, sign(kx) || player.face);
    potionDrop(e);                                // sometimes he leaves a potion (js/07f-potions.js)
    if (NET.by) { netReward(NET.by); return; }                     // a friend's blow: his energy and health, not yours
    gainEnergy(CFG.energyKill);
    if (player.state !== 'dead' && player.hp < CFG.maxHp) { player.hp = Math.min(CFG.maxHp, player.hp + CFG.healOnKill); floatText(pcx(), player.y - 22, '+' + CFG.healOnKill, '#9fe0b0', 15); }
    return;
  }
  if (e.d.armor && !heavy && (e.state === 'windup' || e.state === 'attack')) { fxBlock(e, sign(kx) || player.face); return; }   // the shield knight shrugs off light hits mid-swing
  if (e.d.armor && heavy && (e.state === 'windup' || e.state === 'attack')) fxGuardBreak(e);                                   // ...but a heavy hit breaks his swing
  e.state = 'stun'; e.t = 0; e.stunT = stun * e.d.stunMul; e.anim = 'hurt'; e.animT = 0;
  if (e.stunT >= 0.35) fxStun(e);
  e.vx = kx * e.d.kb;
  if (ky) { e.vy = ky * e.d.kb; e.onGround = false; }
}
function fireArrow(e, t) {                        // the archer shoots at where Alexander (t: the player he aims at) is right now
  t = t || player;
  const d = e.d, ox = e.x + e.w / 2 + e.face * 24, oy = e.y + e.h * 0.4;
  const dx = Math.max(40, (t.x + t.w / 2 - ox) * e.face);         // never backwards
  const ang = clamp(Math.atan2(t.y + t.h / 2 - oy, dx), -0.75, 0.75);
  const n = diff().volley || 1;                   // Hard: two arrows, a little apart
  for (let i = 0; i < n; i++) {
    const a = clamp(ang + (n > 1 ? (i - (n - 1) / 2) * 0.13 : 0), -0.85, 0.85);
    arrows.push({ x: ox, y: oy, vx: Math.cos(a) * d.arrowSpeed * e.face, vy: Math.sin(a) * d.arrowSpeed, dmg: Math.round(d.dmg * diff().dmg), life: 2.4, perfect: false });
  }
  fxArrowLaunch(e, ox, oy, ang);                  // the arrow leaves the bow: a burst of air (js/06b-vfx.js)
  Sfx.bow(panOf(ox));
}
function updateArrows(dt) {
  const p = player;
  for (let i = arrows.length - 1; i >= 0; i--) {
    const a = arrows[i]; a.life -= dt; a.x += a.vx * dt; a.y += a.vy * dt;
    let gone = a.life <= 0 || a.x < -80 || a.x > WORLD_W + 80 || a.y < -300;
    if (!gone && tileAt(Math.floor(a.x / TILE), Math.floor(a.y / TILE)) === 1) { gone = true; if (!fxArrowStick(a)) pixelBurst(a.x, a.y, 6, 170, [PAL.pale, PAL.light, PAL.mid], 600); }   // stuck in the stone
    if (!gone && overlap(a.x - 7, a.y - 7, 14, 14, p.x, p.y, p.w, p.h)) {
      if (hurtPlayer(a.dmg, sign(a.vx) || 1)) { gone = true; pixelBurst(a.x, a.y, 8, 230, [PAL.white, PAL.pale, PAL.light], 700); }
      else if (p.state === 'dash' && !a.perfect) { a.perfect = true; perfectDodge(); }                                 // dashing through an arrow counts
    }
    if (!gone && NET.on && NET.host) for (const q of NET.peers.values()) {      // multiplayer: the arrow can hit a friend (he takes the damage in his game)
      if (q.m !== MAP.name || q.hid || q.st === 'dead' || !overlap(a.x - 7, a.y - 7, 14, 14, q.x, q.y, q.w, q.h)) continue;
      netHurtPeer(q, a.dmg, sign(a.vx) || 1); gone = true; pixelBurst(a.x, a.y, 8, 230, [PAL.white, PAL.pale, PAL.light], 700); break;
    }
    if (gone) arrows.splice(i, 1);
  }
}
function enemyAnimName(e) {                       // which animation fits what the enemy is doing
  if (e.state === 'windup' || e.state === 'attack') return e.state;
  if (e.state === 'stun') return 'hurt';
  const v = Math.abs(e.vx);
  return v > e.d.walk + 14 ? 'run' : v > 6 ? 'walk' : 'idle';
}
function updateEnemy(e, dt) {
  if (e.boss) { updateBoss(e, dt); return; }      // ORIOS has his own moves (js/07c-boss.js)
  if (!e.dead && tutorialHolds(e)) {              // the tutorial: he waits where he stands (js/08j-tutorial.js)
    e.vx = 0; e.anim = 'idle'; e.animT += dt; e.flash = Math.max(0, e.flash - dt);
    e.vy = Math.min(e.vy + CFG.gravity * dt, CFG.maxFall); moveEntity(e, dt);
    return;
  }
  const d = e.d, p = enemyTarget(e);              // the player he goes for (alone: you; in multiplayer: the nearest, js/08f-net.js)
  if (e.dead) {
    e.deadT += dt; e.flash = Math.max(0, e.flash - dt);
    if (!e.poofed && e.deadT > d.deathTime + 0.3) { e.poofed = true; fxSoul(e); }   // the body fades: a puff, and his soul rises
    if (e.deadT < 3) { e.vx = approach(e.vx, 0, 900 * dt); e.vy = Math.min(e.vy + CFG.gravity * dt, CFG.maxFall); moveEntity(e, dt); }   // the body still falls to the ground
    if (!MAP.clear && !e.add && !e.arena && e.deadT > 14 && Math.abs(pcx() - e.spawnX) > 380 && p.state !== 'dead') {   // they rise again when you walk away (not on a map to clear)
      resetEnemy(e); e.born = 0.7;
      if (!fxRise(e)) for (let i = 0; i < 14; i++) addPart({ k: 'dust', x: e.spawnX + rand(-16, 16), y: e.spawnY - rand(0, e.h), vx: rand(-40, 40), vy: -rand(10, 60), g: -20, life: rand(0.4, 0.8), max: 0.8, r: rand(6, 12), color: '70,45,105' });
    }
    return;
  }
  e.flash = Math.max(0, e.flash - dt); e.atkCd = Math.max(0, e.atkCd - dt);
  e.turnCd = Math.max(0, e.turnCd - dt); e.showHp = Math.max(0, e.showHp - dt); e.born = Math.max(0, e.born - dt); e.fleeCd = Math.max(0, e.fleeCd - dt);
  e.t += dt;
  const ex = e.x + e.w / 2, dx = p.x + p.w / 2 - ex, adx = Math.abs(dx), dy = p.y + p.h - (e.y + e.h);
  const sees = p.state !== 'dead' && adx < (e.add || e.arena ? 3000 : d.sight * diff().sight) && Math.abs(dy) < (d.ranged ? 230 : 150);   // THE REAPER's servants always see you
  switch (e.state) {
    case 'patrol': {
      const blocked = !canAdvance(e, e.face), far = Math.abs(ex - e.homeX) > e.roam && sign(ex - e.homeX) === e.face;
      if ((blocked || far) && e.turnCd <= 0) { e.face = -e.face; e.turnCd = 0.5; }
      e.vx = canAdvance(e, e.face) ? approach(e.vx, e.face * d.walk, 600 * dt) : approach(e.vx, 0, 900 * dt);
      if (sees) { e.state = 'chase'; e.t = 0; e.lost = 0; fxAlert(e); }
      break;
    }
    case 'chase': {
      if (sees) e.lost = 0; else { e.lost += dt; if (e.lost > 1.6) { e.state = 'patrol'; e.homeX = ex; e.t = 0; break; } }
      if (d.ranged) {                             // the archer: step back if Alexander is too close, otherwise shoot
        const away = dx > 0 ? -1 : 1;
        if (e.flee > 0) {
          e.flee -= dt; e.face = away;
          if (canAdvance(e, away) && adx < d.keepAway * 1.7) e.vx = approach(e.vx, away * d.run, 900 * dt);
          else { e.flee = 0; e.vx = approach(e.vx, 0, 1200 * dt); }
          break;
        }
        if (adx > 8) e.face = -away;
        if (sees && adx < d.keepAway && e.fleeCd <= 0 && canAdvance(e, away)) { e.flee = 0.7; e.fleeCd = 2.4; break; }
        if (sees && adx < d.range && e.atkCd <= 0) { e.state = 'windup'; e.t = 0; e.vx = 0; Sfx.bowDraw(panOf(ex)); fxWarn(e); break; }
        if (sees && adx > d.range * 0.9 && canAdvance(e, e.face)) e.vx = approach(e.vx, e.face * d.run, 900 * dt);
        else e.vx = approach(e.vx, 0, 1200 * dt);
        break;
      }
      if (adx > 8) e.face = dx > 0 ? 1 : -1;
      if (sees && adx < d.range && Math.abs(dy) < 80 && e.atkCd <= 0) {
        e.state = 'windup'; e.t = 0; e.vx = 0; Sfx.growl(panOf(ex), d.armor); fxWarn(e); break;
      }
      if (sees && adx > d.range * 0.75 && canAdvance(e, e.face)) e.vx = approach(e.vx, e.face * d.run, 900 * dt);
      else e.vx = approach(e.vx, 0, 1200 * dt);
      break;
    }
    case 'windup': {
      e.vx = approach(e.vx, 0, 1500 * dt);
      if (d.ranged) {                             // he keeps aiming at Alexander while he draws
        if (adx > 8) e.face = dx > 0 ? 1 : -1;
        if (e.t >= d.windup) { e.state = 'attack'; e.t = 0; fireArrow(e, p); }
        break;
      }
      if (e.t >= d.windup) {
        e.state = 'attack'; e.t = 0; e.hitDone = false; e.perfect = false; e.vx = e.face * d.lunge;
        Sfx.enemySwing(panOf(ex), d.armor); fxEnemySlam(e);
        if (!enemySprite(e, 'attack')) addSlash({ owner: e, face: e.face, ox: 0, oy: -e.h * 0.62, kind: 'arc', a0: -2.0, a1: 0.9, R: d.reachW + 4, thick: d.armor ? 30 : 20, color: [200, 50, 70], life: 0.2 });
      }
      break;
    }
    case 'attack': {
      e.vx = approach(e.vx, 0, 900 * dt);
      if (!d.ranged && e.t <= d.active && !e.hitDone) {
        const hx = e.face > 0 ? ex - 6 : ex + 6 - d.reachW;
        if (overlap(hx, e.y + e.h - d.reachH, d.reachW, d.reachH, p.x, p.y, p.w, p.h)) {
          if (p !== player) { netHurtPeer(p, Math.round(d.dmg * diff().dmg), e.face); e.hitDone = true; }   // a friend: his game takes the blow
          else if (hurtPlayer(Math.round(d.dmg * diff().dmg), e.face)) e.hitDone = true;
          else if (p.state === 'dash' && !e.perfect) { e.perfect = true; perfectDodge(); }
        }
      }
      if (e.t >= d.active + d.recover) { e.state = 'chase'; e.t = 0; e.lost = 0; e.atkCd = d.cooldown * diff().cool; }
      break;
    }
    case 'stun': {
      e.vx = approach(e.vx, 0, 700 * dt);
      if (e.t >= e.stunT) { e.state = 'chase'; e.t = 0; e.lost = 0; }
      break;
    }
  }
  e.walk += Math.abs(e.vx) * dt * 0.08;
  e.vy = Math.min(e.vy + CFG.gravity * dt, CFG.maxFall);
  moveEntity(e, dt);
  const a = enemyAnimName(e);
  if (a !== e.anim) { e.anim = a; e.animT = 0; } else e.animT += dt;
  if (e.y > WORLD_H + 300) { e.dead = true; e.deadT = 1; markSlain(e); }   // fell into a pit
}

// ---------------------------------------------------------------------
// camera: follows Alexander, looks a little ahead, shakes on impact
// ---------------------------------------------------------------------
function updateCamera(dt, snap) {
  const p = player;
  cam.look = snap ? p.face * 90 : lerp(cam.look, p.face * 90, 1 - Math.exp(-2.5 * dt));
  const tx = clamp(pcx() + cam.look - VIEW_W / 2, 0, (MAP.w || WORLD_W) - VIEW_W);
  const feet = pfeet();
  if (p.onGround || snap) cam.groundY = feet;
  let fy = cam.groundY;
  if (feet > fy) fy = feet; else if (feet < fy - 190) fy = feet + 190;
  const ty = MAP.camY ? MAP.camY(tx) : clamp(fy - 580, 0, (MAP.h || WORLD_H) - VIEW_H);   // this map says how high the view is at every place
  if (snap) { cam.x = tx; cam.y = ty; }
  else { cam.x = lerp(cam.x, tx, 1 - Math.exp(-7 * dt)); cam.y = lerp(cam.y, ty, 1 - Math.exp(-5 * dt)); }
  cam.shake *= Math.exp(-10 * dt); if (cam.shake < 0.2) cam.shake = 0;
  cam.sx = (Math.random() * 2 - 1) * cam.shake; cam.sy = (Math.random() * 2 - 1) * cam.shake;
}
