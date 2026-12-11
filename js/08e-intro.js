'use strict';
// ---------------------------------------------------------------------
// 8e. THE START OF A GAME  (after the hero screen)
//    1. loading   a black screen with "Loading..." (the #gameload box in index.html)
//                 until every picture, sound and font is ready
//    2. reveal    the map fades in, the view glides back a little; your hero is not there yet
//    3. spawn     a beam of light falls from the sky onto the place where he starts;
//                 when it hits the ground he appears in a burst of light, the ground shakes
//    4. you play
//    The times are in INTRO. R or the main menu during it end it at once.
// ---------------------------------------------------------------------
const INTRO = {
  minLoad: 1.1,          // seconds the loading screen stays at least
  reveal: 1.6,           // seconds of the map fading in before the hero comes
  fall: 0.85,            // seconds the beam takes to reach the ground
  settle: 0.5,           // seconds after the impact before the keys work
  colors: {              // the beam of each hero: [edge, middle, core]
    alexander: ['#5e0d18', '#d23a45', '#ffe2e2'],
    alex:      ['#2c1250', '#8f5bff', '#efe6ff'],
  },
};
const gameLoadEl = document.getElementById('gameload'), gameLoadFill = document.getElementById('gameload-fill'), gameLoadNote = document.getElementById('gameload-note');

function beginGame() {                            // from the hero screen: a new game with the loading screen and the arrival
  Sfx.init(); Sfx.menuMusic(false);
  restartGame();
  G.mode = 'play'; G.showHelp = true; G.helpT = 0;
  clearInput();
  try { canvas.focus({ preventScroll: true }); } catch (e) {}
  G.intro = { phase: 'loading', t: 0, hit: false, parts: 0 };
  G.introLock = true; player.hidden = true; player.invuln = 99; G.fade = 1;
  if (gameLoadNote) gameLoadNote.textContent = HERO.name + '  -  ' + HERO.title;
  if (gameLoadFill) gameLoadFill.style.width = '0%';
  if (gameLoadEl) { gameLoadEl.hidden = false; gameLoadEl.classList.remove('out'); }
}
function introAbort() {                           // R, the menu: no more intro
  if (!G.intro && !G.introLock) return;
  G.intro = null; G.introLock = false; G.zoomAt = null;
  player.hidden = false; player.invuln = Math.min(player.invuln, 1);
  if (gameLoadEl) gameLoadEl.hidden = true;
}
function introReady() {                           // is everything here?
  const fonts = !document.fonts || document.fonts.status === 'loaded';
  const map = !!(ART.sky && ART.layers && ART.layers.length);
  const hero = !!(SPRITES.idle && SPRITES.idle.ready);
  return ASSETS.done >= ASSETS.total && fonts && map && hero;
}
// the loading part runs even while the game is paused (a click elsewhere must not leave you on a black screen)
function introLoading(dt) {
  const I = G.intro;
  if (!I || I.phase !== 'loading') return;
  I.t += dt;
  const part = ASSETS.total ? ASSETS.done / ASSETS.total : 1;
  const shown = Math.min(part, I.t / INTRO.minLoad);
  if (gameLoadFill) gameLoadFill.style.width = Math.round(shown * 100) + '%';
  G.fade = 1;
  if ((introReady() && I.t >= INTRO.minLoad) || I.t > 25) {
    I.phase = 'reveal'; I.t = 0;
    if (gameLoadEl) { gameLoadEl.classList.add('out'); setTimeout(() => { if (!G.intro || G.intro.phase !== 'loading') gameLoadEl.hidden = true; }, 400); }
    Sfx.setMusic(SETTINGS.music); Sfx.music(true);                // the music of the ruins comes in with the picture
  }
}
function introUpdate(dt) {                        // every step (js/09-main.js), after the fade of the game
  const I = G.intro;
  if (!I) return;
  if (I.phase === 'loading') { G.fade = 1; return; }
  I.t += dt;
  const p = player, x = pcx(), feet = pfeet();
  if (I.phase === 'reveal') {                     // the map comes out of the dark, the view glides back
    const k = clamp(I.t / INTRO.reveal, 0, 1);
    G.fade = 1 - smooth(clamp(I.t / (INTRO.reveal * 0.85), 0, 1));
    G.zoomAt = { x, y: feet - 70, z: 1 + 0.14 * (1 - smooth(k)) };
    if (I.t >= INTRO.reveal) { I.phase = 'spawn'; I.t = 0; G.zoomAt = null; G.fade = 0; Sfx.heroSpawn(HERO.id); }
  } else if (I.phase === 'spawn') {
    const col = INTRO.colors[HERO.id] || INTRO.colors.alexander;
    if (!I.hit) {                                 // light gathers on the ground while the beam falls
      if (Math.random() < 0.9) { const a = rand(Math.PI, TAU), r = rand(50, 140); addPart({ k: 'px', x: x + Math.cos(a) * r, y: feet + Math.sin(a) * r * 0.5, vx: -Math.cos(a) * r * 2.2, vy: -Math.sin(a) * r * 1.1, g: 0, life: 0.4, max: 0.4, color: Math.random() < 0.5 ? col[1] : col[2], s: 2, seed: (Math.random() * 100) | 0 }); }
      if (I.t >= INTRO.fall) {                    // the impact: he is here
        I.hit = true; I.hitT = 0;
        p.hidden = false; p.flash = 0.35; p.blink = 0;
        G.flash = Math.max(G.flash, G.reduced ? 0.15 : 0.45); addShake(12); G.hitstop = Math.max(G.hitstop, 0.06);
        vfx('respawn', x, feet, { scale: 3 });
        vfx('landHard', x, feet, { scale: 3 });
        vfx('introRing', x, feet - 4, { scale: 3 });
        vfx('introNova', x, feet + 2, { scale: 3 });
        addWave(x, feet - 2, 16, 360, 0.5, [PAL.black, col[0], col[1]], { thick: 3, spike: 6, squash: 0.18 });
        addWave(x, feet - 46, 10, 170, 0.4, [col[0], col[1], col[2]], { thick: 3, spike: 10 });
        pixelBurst(x, feet - 40, 34, 520, [col[2], col[1], col[0], '#ffffff'], 900);
        for (let i = 0; i < 16; i++) addPart({ k: 'dust', x: x + rand(-50, 50), y: feet - rand(0, 6), vx: rand(-160, 160), vy: -rand(10, 60), g: -10, life: rand(0.5, 0.9), max: 0.9, r: rand(8, 16), color: '150,140,165' });
      }
    } else if (I.t >= INTRO.fall + INTRO.settle) {
      G.intro = null; G.introLock = false;        // your turn
      p.invuln = 1; G.helpT = 0;
      refreshDown();
    }
  }
}
function drawIntroWorld() {                       // the beam of light (in the world, before the HUD)
  const I = G.intro;
  if (!I || I.phase !== 'spawn') return;
  const x = Math.round(pcx() / 2) * 2, feet = pfeet(), col = INTRO.colors[HERO.id] || INTRO.colors.alexander;
  const top = cam.y - 30;
  let head, width, alpha = 1;
  if (!I.hit) { const k = clamp(I.t / INTRO.fall, 0, 1); head = lerp(top, feet, k * k); width = 12 + 14 * k; }
  else { const k = clamp((I.t - INTRO.fall) / 0.4, 0, 1); head = feet; width = 28 + 44 * k; alpha = 1 - k; }
  if (alpha <= 0.01) return;
  const rgb = HERO.id === 'alex' ? '160,110,255' : '230,60,80';
  glow(x, head, 90 * alpha + 30, rgb, 0.55 * alpha);                  // the light where it hits
  ctx.globalAlpha = alpha * 0.35; ctx.fillStyle = col[1]; ctx.fillRect(x - width, top, width * 2, head - top);   // a wide faint halo around it
  ctx.globalAlpha = alpha;
  const band = (w, c) => { const ww = Math.max(2, Math.round(w / 2) * 2); ctx.fillStyle = c; ctx.fillRect(x - ww / 2, top, ww, head - top); };
  band(width, col[0]); band(width * 0.62, col[1]); band(width * 0.26, col[2]);
  // a bright head on the beam, and sparks falling with it
  ctx.fillStyle = col[2]; ctx.fillRect(x - width / 2 - 2, Math.round(head / 2) * 2 - 4, width + 4, 4);
  ctx.globalAlpha = 1;
  if (!I.hit && Math.random() < 0.8) addPart({ k: 'px', x: x + rand(-width, width), y: head - rand(0, 40), vx: rand(-40, 40), vy: rand(-60, 20), g: 400, life: 0.35, max: 0.35, color: col[Math.random() < 0.5 ? 1 : 2], s: 2, seed: (Math.random() * 100) | 0 });
}
