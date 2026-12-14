'use strict';
// ---------------------------------------------------------------------
// 10. MAIN LOOP
// ---------------------------------------------------------------------
function startGame() {
  Sfx.init(); Sfx.menuMusic(false); Sfx.setMusic(SETTINGS.music); Sfx.music(true);
  G.mode = 'play'; G.helpT = 0; G.showHelp = true;
  clearInput();
  try { canvas.focus({ preventScroll: true }); } catch (e) {}
}
function setPaused(on) {
  if (NET.on) { if (G.mode === 'play' && on) { G.netMenu = true; clearInput(); } return; }   // multiplayer: a menu over the game, the game goes on for the others
  if (on && G.mode === 'play') { G.mode = 'paused'; clearInput(); Sfx.pause(true); }
  else if (!on && G.mode === 'paused') { G.mode = 'play'; clearInput(); Sfx.pause(false); }
}

window.addEventListener('keydown', e => {
  if (G.mode === 'story') { if (!e.ctrlKey && !e.metaKey && !e.altKey) storyKey(e); return; }   // the opening story: Enter = next line, Esc = skip
  if (pauseKey(e)) return;                        // the pause menu is open: Resume / Settings / Exit (js/08i-pause.js)
  if (e.ctrlKey || e.metaKey || e.altKey || G.mode === 'loading' || G.mode === 'splash' || G.mode === 'menu' || G.mode === 'select' || G.mode === 'net' || G.mode === 'profile') return;   // the menu, the hero screen, the lobby and the name screen have their own keys
  const k = (e.key || '').toLowerCase(), act = actionOf(e);
  if (act) e.preventDefault();                    // stop the page from scrolling on Space / arrows
  if (G.mode === 'title') { if (!e.repeat && (act || k === 'enter')) startGame(); return; }
  if (G.ending) {                                 // THE END (js/07e-reaper.js): Enter or Space goes back to the main menu
    if (e.repeat) return;
    if (finaleKey(e)) return;                     // the last cinematic: Enter = next line, Esc = straight to THE END (js/08h-finale.js)
    if (k === 'enter' || k === ' ') { e.preventDefault(); if (endingCanLeave()) setTimeout(endingLeave, 0); return; }   // after this key (the menu must not take it too)
    if (G.mode === 'paused' && k === 'escape') { setPaused(false); return; }
    if (k === 'm') Sfx.toggleMute();
    return;
  }
  if (!e.repeat) {
    if (G.mode === 'play' && tutorialKeyDown(k)) return;               // Enter: skip the tutorial (js/08j-tutorial.js)
    if (k === 'q' && G.mode === 'paused') { setPaused(false); Sfx.music(false); showMenu(); return; }   // back to the main menu
    if (NET.on && G.mode === 'play') {                                  // multiplayer: Esc opens the menu, the game does not stop
      if (k === 'escape') { G.netMenu = !G.netMenu; clearInput(); return; }
      if (k === 'q' && G.netMenu) { netLeaveGame(); return; }
      if (k === 'r') return;                                            // no restart: the others are still playing
      if (G.netMenu && act) return;
    }
    if (k === 'escape') { setPaused(G.mode === 'play'); return; }   // the pause menu (P does nothing)
    if (k === 'm') { Sfx.toggleMute(); return; }
    if (k === 'g') { G.debug = !G.debug; return; }                // developer view: collision boxes
    if (k === 'h') { G.showHelp = !(G.showHelp && G.helpT < 34); G.helpT = 0; return; }
    if (k === 'r' && G.mode === 'play') { restartGame(); return; }
  }
  if (!act) return;
  if (G.mode === 'paused') return;
  Sfx.init();
  heldKeys.set(e.code || 'k:' + k, act); refreshDown();
  if (!e.repeat && act in buf) { buf[act] = BUF_TIME[act]; tutorialAct(act); }
});
window.addEventListener('keyup', e => {
  heldKeys.delete(e.code || 'k:' + (e.key || '').toLowerCase()); refreshDown();
});
window.addEventListener('blur', () => { clearInput(); setPaused(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearInput(); setPaused(true); } });
canvas.addEventListener('pointerdown', () => {
  try { window.focus(); canvas.focus({ preventScroll: true }); } catch (err) {}
  if (G.mode === 'title') startGame();
  else if (G.mode === 'paused') setPaused(false);
  else if (G.ending) { if (!finaleClick()) endingLeave(); }   // the last cinematic: the next line; THE END: a click goes back to the main menu
  else if (G.mode === 'play') Sfx.init();
});
canvas.addEventListener('click', () => { if (G.mode === 'play' || G.mode === 'title') Sfx.init(); });   // browsers only allow sound after a click
window.addEventListener('resize', fitCanvas);

// one physics step (called up to 240 times per second, so fast moves never skip a ledge)
function step(dt) {
  for (const k in buf) if (buf[k] > 0) buf[k] -= dt;
  if (G.travel) {                                 // on the way to the next map the keys do nothing: he walks on by himself
    down.up = down.down = down.left = false; down.right = !G.travel.arrived;
    for (const k in buf) buf[k] = 0;
  } else if (G.cutscene || G.introLock || G.netMenu) {   // ORIOS makes his entrance, the hero is arriving, or the multiplayer menu is open: the keys wait
    down.up = down.down = down.left = down.right = false;
    for (const k in buf) buf[k] = 0;
  }
  bossUpdateDirector(dt);                         // the boss of the cave (js/07c-boss.js)
  updatePlayer(dt);
  const scene = player.state === 'emote' && !NET.on;                   // X: the enemies, their arrows and every effect wait until the scene is over (not in multiplayer)
  G.enemyScale = (player.state === 'ult' ? 0.12 : scene || G.introLock ? 0 : 1) * diff().speed;   // the enemies wait while the hero arrives (js/08e-intro.js)   // the world slows down during Eclipse; the difficulty makes enemies slower or faster
  const follow = NET.on && !NET.host;                                  // multiplayer, not the leader: the enemies move where the leader says (js/08f-net.js)
  for (const e of enemies) { if (follow) netEnemyTick(e, dt); else updateEnemy(e, dt * G.enemyScale); }
  updateShots(scene ? 0 : dt); alexUpdate(scene ? 0 : dt); if (!follow) updateArrows(dt * G.enemyScale); updateShrines(dt); updateFx(scene ? 0 : dt);
  G.eclipse = approach(G.eclipse, player.state === 'ult' ? 1 : 0, dt * (player.state === 'ult' ? 2.6 : 0.8));
  const dying = player.state === 'dead' && player.t > 1.2;
  G.fade = dying ? Math.min(1, G.fade + dt * 1.4) : Math.max(0, G.fade - dt * 1.2);
  if (G.travel) updateTravel(dt); else checkExits();                   // the exits of the map (js/07-actors.js)
  introUpdate(dt);                                                     // the start of a game (js/08e-intro.js)
  tutorialUpdate(dt);                                                  // Singleplayer: the tutorial after the arrival (js/08j-tutorial.js)
  trainingUpdate(dt);                                                  // Training: endless energy / health, the waves (js/08l-training.js)
  pointsUpdate(dt);                                                    // multiplayer Points: the levels of the arena (js/08m-points.js)
  fallUpdate(dt);                                                      // the ground of the cave breaks (js/07d-fall.js)
  potionsUpdate(scene ? 0 : dt);                                       // the red and blue potions (js/07f-potions.js)
  netTick(dt);                                                         // multiplayer: send and receive (js/08f-net.js)
  G.sealMsg = Math.max(0, (G.sealMsg || 0) - dt);
  if (G.banner) { G.banner.t += dt; if (G.banner.t >= G.banner.life) G.banner = null; }   // "THE WAY IS OPEN"
  G.helpT += dt;
}

let lastTs = 0;
const perf = { sum: 0, n: 0 };
function frame(ts) {
  requestAnimationFrame(frame);
  const raw = Math.max(0, (ts - lastTs) / 1000); lastTs = ts;
  let dt = Math.min(0.05, raw);
  if (G.mode === 'loading') { updateLoading(); return; }             // nothing of the game is drawn until every file is here
  if (G.mode === 'story') { storyFrame(dt); return; }                // the opening story is a scene of its own (js/08g-story.js)
  pauseSync();                                    // the pause menu shows while the game is paused (js/08i-pause.js)
  if (menuScene.cv && !menuScene.cv.parentElement.hidden) menuSceneFrame(dt);   // the camp by the fire behind the main menu (js/08k-menu-scene.js)
  if (G.mode === 'splash') return;                // "press any key" (js/08b-menu.js)
  if (G.mode === 'menu' || G.mode === 'select' || G.mode === 'net' || G.mode === 'profile') return;   // the main menu, the hero screen, the lobby and the name screen cover the screen
  if (G.intro && G.intro.phase === 'loading') introLoading(dt);          // the loading screen goes on even if the game is paused
  if (G.mode === 'paused') { render(); return; }
  G.time += dt;
  if (SS > 1 && G.time > 1 && raw < 0.25) {                       // automatic quality: slow computer -> lower resolution
    perf.sum += raw; perf.n++;
    if (perf.n >= 60) { if (perf.sum / perf.n > 0.028) setRenderScale(1); perf.sum = 0; perf.n = 0; }
  }
  G.flash = Math.max(0, G.flash - dt * 2.6); G.hurtFx = Math.max(0, G.hurtFx - dt * 1.8);
  const zoomTo = G.mode === 'play' && G.zoomAt ? G.zoomAt.z : G.mode === 'play' && player.state === 'emote' ? EMOTE.zoom : 1;      // X (or ORIOS's entrance): the view glides close, and back when the scene is over
  G.zoom = lerp(G.zoom, zoomTo, 1 - Math.exp(-(zoomTo > 1 ? 11 : 9) * dt)); if (Math.abs(G.zoom - zoomTo) < 0.004) G.zoom = zoomTo;
  updateWeather(dt);
  if (G.mode === 'play') {
    if (G.slow > 0) { G.slow -= dt; dt *= 0.35; }                   // slow motion after a perfect dodge
    if (G.hitstop > 0) { G.hitstop -= dt; updateFx(dt * 0.15); }    // tiny freeze when a hit lands
    else { let rem = dt; while (rem > 1e-5) { const h = Math.min(rem, 1 / 240); step(h); rem -= h; } }
  } else {
    updateFx(dt); G.fade = Math.max(0, G.fade - dt * 0.8);
  }
  updateCamera(dt, false);
  render();
}

// the loading screen (the #loading box in index.html): it stays until every picture, sound and font has arrived
const loadBox = document.getElementById('loading'), loadFill = document.getElementById('loading-fill'), loadNote = document.getElementById('loading-note');
let loadStart = 0;
function updateLoading() {
  if (!loadStart) loadStart = performance.now();
  const part = ASSETS.total ? ASSETS.done / ASSETS.total : 1;
  if (loadFill) loadFill.style.width = Math.round(part * 100) + '%';
  if (loadNote) loadNote.textContent = ASSETS.done + ' / ' + ASSETS.total;
  if (ASSETS.done >= ASSETS.total || performance.now() - loadStart > 20000) {
    G.fade = 1; G.fontEpoch++;
    if (loadBox) loadBox.hidden = true;
    showSplash();                                                    // "press any key", then the menu fades in with its music (js/08b-menu.js)
  }
}

// keeps your place if the page is republished while you play
function snapshot() {
  return { v: 3, hero: HERO.id, x: player.x, y: player.y, hp: player.hp, energy: player.energy, sx: player.spawnX, sy: player.spawnY, lit: shrines.map(s => s.lit), map: MAP.name };
}
let booted = false;
function boot(data) {
  if (booted) return; booted = true;
  buildLevel(); buildArt(); loadSprites(); loadVfx(); loadBoss(); loadFall(); loadPotions();
  useHero((data && data.hero) || SETTINGS.hero);                     // the hero chosen last time (the hero screen asks again)
  resetPlayer(true); spawnEnemies();
  if (data && data.v === 3 && data.map && data.map !== MAP.name && MAPS[data.map]) { setMap(data.map); spawnEnemies(); }   // he was on another map
  if (data && data.v === 3 && data.x >= 0 && data.x <= WORLD_W - player.w && data.y >= 0 && data.y <= MAP.ground - player.h) {
    player.spawnX = data.sx; player.spawnY = data.sy;
    (data.lit || []).forEach((v, i) => { if (shrines[i]) shrines[i].lit = !!v; });
    player.x = data.x; player.y = data.y; player.hp = player.hpGhost = clamp(data.hp || CFG.maxHp, 1, CFG.maxHp); player.energy = clamp(data.energy || 0, 0, CFG.maxEnergy);
  }
  updateCamera(0, true); initWeather(); fitCanvas();
  if (document.fonts && document.fonts.load) {                      // the fonts count for loading too
    for (const f of ['400 172px "Jacquard 24"', '400 16px "Pixelify Sans"', '600 16px "Pixelify Sans"', '700 16px "Pixelify Sans"']) {
      const done = trackAsset('font ' + f);
      document.fonts.load(f).then(() => { G.fontEpoch++; done(true); }, () => done(false));
      setTimeout(() => done(true), 6000);
    }
  }
  requestAnimationFrame(ts => { lastTs = ts; frame(ts); });
}
// handy in the browser console while you develop:  GAME.player.hp = 100
window.GAME = { NET, netWorld, foesLeft, BOSS, bossDir, FALL, fall, fallReset, HEROES, useHero, hero: () => HERO, lances, rifts, MAPS, useMap, setMap, checkExits, player, enemies, shrines, cam, MAP, CFG, LIGHT, HEAVY, ENEMY, SPRITES, FX_SPRITES, ENEMY_SPRITES, ASSETS, arrows, waves, pslashes, bolts, spawnFx, DIFFICULTY, SETTINGS, EMOTE, ART, vfx, vfxList, vfxSheets, VFX_DATA, VFX_USE, VFX_AMBIENT, G, Sfx, buf, down, step, render, tileAt, setRenderScale, restart: restartGame };

const hot = window.claude && window.claude.hot;
try { if (hot && hot.snapshot) hot.snapshot(snapshot); } catch (e) {}
if (hot && hot.ready) { try { hot.ready(boot); } catch (e) { boot({}); } setTimeout(() => boot({}), 1500); }
else boot((hot && hot.data) || {});
