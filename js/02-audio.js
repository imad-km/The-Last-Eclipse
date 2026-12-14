'use strict';
// ---------------------------------------------------------------------
// 3. SOUND
//    Two kinds of sound live here:
//    - recorded files from assets/sounds (the FILES table below)
//    - sounds made by code: filtered noise + oscillators + reverb (the recipes)
// ---------------------------------------------------------------------
const Sfx = (() => {
  let ac = null, master = null, sfxBus = null, ambBus = null, revIn = null, noiseBuf = null;
  let storyAmb = null;                       // the forest of the opening story (api.storyAmbience)
  let muted = false, lastHit = 0;
  const NOISE_BOOST = 2.4;                   // band-limited noise is quiet, lift it
  const AMBIENT_LEVEL = 0.42;                // rain + wind + drone
  let ambLevel = AMBIENT_LEVEL;              // the level the map in use asks for (the cave is almost silent)
  // the mix: volume of every sound effect (1 = as written in its recipe)
  const LEVEL = {
    step: 2, jump: 2.5, land: 1.2, swing: 1.6, heavyCharge: 2.2, heavySwing: 1.8, plungeFall: 1.1, slam: 0.65, hit: 1.1, dash: 1.1,
    cast1: 1.9, projHit: 2, cast2Charge: 1, nova: 0.72, ultStart: 1.2, ultSlash: 1.5, ultEnd: 0.6, ultReady: 2, perfect: 1.4,
    hurt: 1.4, death: 1, deny: 1.6, growl: 2.2, bow: 1.5, bowDraw: 2, enemySwing: 2, enemyDie: 1.7, shrine: 1.2, farBell: 1, thunder: 1.3,
    // the sounds of the pixel effects (js/06b-vfx.js)
    skid: 1.1, rockBreak: 0.6, flame: 1, crackle: 3, clang: 1, guardBreak: 0.75, soul: 2.2, rise: 2.2, respawn: 2, arrowStick: 1.1,
    // Alex (js/07b-alex.js) and the hero screen
    alexStepCut: 1.4, alexLance: 1.6, alexMark: 1.3, alexGuard: 1.5, alexCounter: 1.3, alexRift: 0.9,
    alexUltStart: 1.2, alexUltCut: 1.5, alexUltEnd: 0.7, heroSelect: 1.4, heroSpawn: 1.2,
    // THE REAPER, the boss (js/07c-boss.js)
    bossQuake: 1.3, bossRise: 1.1, bossScream: 1.2, bossLaugh: 1.5, bossLaugh2: 1.5, bossCharge: 1.2, bossDash: 1.3, bossLand: 1.2, bossHit: 1.1,
    // the fall into the abyss (js/07d-fall.js)
    bloodSplash: 1.3,
    // THE REAPER fights (js/07e-reaper.js)
    storyStep: 0.7, storyGroan: 1, storyBreath: 0.9, storyLastBreath: 1, storyBlip: 0.8, storyCricket: 0.5, storyOwl: 0.7, storyLantern: 0.6,
    storyKneel: 0.9, storyHeart: 1, storyRune: 0.9, storyCharge: 1.1, storyFlash: 1.2, storyTitle: 1, storyChime: 0.8,   // the opening story (js/08g-story.js)
    finaleCurse: 1.2, finaleReach: 1, finaleWhisper: 1.2, finaleGroan: 1, finaleFall: 1.2, finaleDust: 1, finaleLight: 1, finaleChoir: 1, finaleWing: 0.9, finaleEnd: 1, finaleBlip: 0.8,   // the last cinematic (js/08h-finale.js)
    potionAppear: 1, potionBounce: 0.8, potionHeal: 1.2, potionMana: 1.2,   // the potions (js/07f-potions.js)
    chat: 1, pointsLevel: 1.2, pointsClear: 1.2, pointsKill: 1,             // the lobby chat, the Points mode (js/08m-points.js)
    reaperWarn: 1.2, reaperSwing: 1.4, reaperHeavy: 1.3, reaperSlash: 1.3, reaperSpikes: 1.3, reaperStab: 0.9, reaperCharge: 1.2, reaperUlt: 1.3,
    fallRumble: 1.3, fallCrack: 1.2, fallBreak: 1.3, fallScream: 1.5, fallWind: 1.1, fallImpact: 1.4, fallSword: 1.1,
  };
  let level = 1;

  // ---- recorded sounds (assets/sounds) ----------------------------------
  // A file listed here REPLACES the code-made sound with the same name.
  //   volume: 0 to 1      start: seconds to skip at the beginning of the file
  // To use another file: put it in assets/sounds and change "src".
  // To go back to the code-made sound: delete the line.
  const SOUND_DIR = 'assets/sounds/';
  const FILES = {
    dash:        { src: 'dash.mp3',          volume: 0.55, start: 0.07 },   // L
    swing0:      { src: 'sword_fight_1.mp3', volume: 0.7,  start: 0.08 },   // J, first hit
    swing1:      { src: 'sword_fight_2.mp3', volume: 0.65, start: 0.10 },   // J, second hit
    swing2:      { src: 'sword_fight_1.mp3', volume: 0.75, start: 0.02 },   // J, third hit (a slower swing, so it starts earlier in the file)
    orbFire:     { src: 'u.mp3',             volume: 0.4,  start: 0 },      // U: the moment the orb leaves his hand
    cast2Charge: { src: 'i.mp3',             volume: 0.42, start: 0.16 },   // I: starts with the key; "start" is set so its blast lands on the burst
    heavySwing:  { src: 'k.mp3',             volume: 0.4,  start: 0 },      // K: the moment he strikes after the wind-up
    hurt:        { src: 'damage.mp3',        volume: 0.6,  start: 0.02 },   // Alexander takes damage
    enemyDie:    { src: 'enemy_dead.mp3',    volume: 0.34, start: 0.03 },   // an enemy dies
    emote:       { src: 'sound_X.mp3',       volume: 1,    start: 0.1 },    // X: his voice, together with the words over his head
    projHit:     { src: 'orb_hit.mp3',       volume: 0.5,  start: 0 },      // U: the orb hits an enemy        Pixabay: "Elemental Magic Spell Impact Outgoing" (cut to 1.5 s)
    ultEnd:      { src: 'ult_end.mp3',       volume: 0.8,  start: 0 },      // O: the last great blow          Pixabay: "Supernatural Explosion" (cut to 2.5 s)
    // ultStart: { src: 'ult.mp3',           volume: 0.5,  start: 0 },      // O: put a file named ult.mp3 in assets/sounds and remove the // at the start of this line
  };
  // while a file above is in use, these code-made sounds stay silent (they would play twice otherwise)
  const SILENCED_BY = { cast1: 'orbFire', nova: 'cast2Charge', ultSlash: 'ultStart', ultEnd: 'ultStart' };
  // ---- recorded sounds of ONE hero ----------------------------------------
  // While that hero is played, a line here is used INSTEAD of the line with the same name in FILES
  // (or instead of the code-made sound). A file that is not there is not an error: the usual sound plays.
  //   own: true = if the file is not there, use the code-made sound (not the FILES line), so Alex never speaks with Alexander's voice
  // The names after "Pixabay:" are the sounds of pixabay.com/sound-effects/search/fantasy battle/ that fit each moment:
  // download one, rename it as written in "src" and put it in assets/sounds/alex/ (see assets/sounds/alex/README.txt).
  const HERO_FILES = {
    alexander: {
      heroSelect:   { src: 'select_alexander.mp3', volume: 0.6, start: 0 },   // chosen on the hero screen   Pixabay: "Fantasy sword unsheath SFX - type 02"
      bossReact:    { src: 'sound_X.mp3', volume: 1, start: 0.1 },              // "Ohhh...." when ORIOS appears: his own X voice
      fallScream:   { src: 'scream_fall.mp3', volume: 1, start: 0, own: true },  // "Aaaaaa" when the ground breaks (your own recording; until then a code-made voice)
    },
    alex: {
      heroSelect:   { src: 'alex/select.mp3',    volume: 0.6,  start: 0 },    // chosen on the hero screen   Pixabay: "Fantasy sword unsheath SFX - type 01"
      swing0:       { src: 'alex/swing_1.mp3',   volume: 0.7,  start: 0 },    // J, first cut                Pixabay: "swordraw"
      swing1:       { src: 'alex/swing_2.mp3',   volume: 0.7,  start: 0 },    // J, second cut               Pixabay: "sworddraw2"
      swing2:       { src: 'alex/swing_3.mp3',   volume: 0.75, start: 0 },    // J, third cut                Pixabay: "My Sword Hit 1.wav"
      heavySwing:   { src: 'alex/heavy.mp3',     volume: 0.5,  start: 0 },    // K, the blade hits the stone Pixabay: "A massive axe impact hitting metal (1)"
      alexLance:    { src: 'alex/lance.mp3',     volume: 0.6,  start: 0 },    // U, the lance leaves his hand Pixabay: "dagger_drawn2"
      alexCounter:  { src: 'alex/counter.mp3',   volume: 0.7,  start: 0 },    // I, he catches a blow        Pixabay: "Sword Block - The Ballad of Blades"
      alexUltStart: { src: 'alex/ult_start.mp3', volume: 0.55, start: 0 },    // O, he vanishes              Pixabay: "Battle Start"
      alexUltEnd:   { src: 'alex/ult_end.mp3',   volume: 0.6,  start: 0 },    // O, the last blow            Pixabay: "A massive axe impact hitting metal (2)"
      emote:        { src: 'alex/voice_X.mp3',   volume: 1,    start: 0, own: true },   // X, his voice (your own recording)
      bossReact:    { src: 'alex/voice_ohh.mp3', volume: 1,    start: 0, own: true },   // "Ohhh...." when ORIOS appears (your own recording; until then a code-made voice)
      fallScream:   { src: 'alex/voice_fall.mp3', volume: 1,   start: 0, own: true },   // "Aaaaaa" when the ground breaks (your own recording; until then a code-made voice)
    },
  };
  for (const id in HERO_FILES) for (const k in HERO_FILES[id]) {   // loaded like FILES, but a missing file only means "not yet"
    const f = HERO_FILES[id][k]; f.pool = []; f.next = 0; f.ok = typeof Audio !== 'undefined';
    if (!f.ok) continue;
    const done = trackAsset(SOUND_DIR + f.src);
    const a = new Audio(); a.preload = 'auto';
    a.addEventListener('error', () => { f.ok = false; done(true); }, { once: true });
    a.addEventListener('canplaythrough', () => {     // the file is there: two more players, so fast repeats can overlap
      done(true);
      for (let i = 0; i < 2; i++) { const b = new Audio(); b.preload = 'auto'; b.src = a.src; f.pool.push(b); }
    }, { once: true });
    setTimeout(() => done(true), 8000);
    a.src = SOUND_DIR + f.src; f.pool.push(a);
  }
  let heroFiles = null;                      // the HERO_FILES of the hero being played
  // ---- recorded sounds of ORIOS (assets/sounds/orios/, see its README.txt) ----
  // Missing files are fine: the code-made sound with the same name plays.
  const EXTRA_FILES = {
    bossLaugh:  { src: 'orios/laugh.mp3',  volume: 0.85, start: 0 },    // his laugh (2.6 s, cut from your recording: the start of it)
    bossLaugh2: { src: 'orios/laugh2.mp3', volume: 0.85, start: 0 },    // his second laugh (2 s, the middle of it); the two take turns
    bossQuake:  { src: 'orios/quake.mp3',  volume: 0.7,  start: 0 },    // the earthquake before he comes
    bossScream: { src: 'orios/spawn.mp3',  volume: 0.75, start: 0 },    // the moment he appears
    bossDash:   { src: 'orios/dash.mp3',   volume: 0.6,  start: 0 },    // his dash
    bossLand:   { src: 'orios/land.mp3',   volume: 0.6,  start: 0 },    // he lands after a jump
    // the fall into the abyss (assets/sounds/fall/, see its README.txt)
    fallRumble: { src: 'fall/rumble.mp3',  volume: 0.7,  start: 0 },    // the cave shakes before the ground breaks
    fallBreak:  { src: 'fall/break.mp3',   volume: 0.75, start: 0 },    // the ground gives way
    fallWind:   { src: 'fall/wind.mp3',    volume: 0.6,  start: 0 },    // the wind of the fall through the abyss
    fallImpact: { src: 'fall/impact.mp3',  volume: 0.8,  start: 0 },    // he crashes into the hall
  };
  for (const k in EXTRA_FILES) {
    const f = EXTRA_FILES[k]; f.pool = []; f.next = 0; f.ok = typeof Audio !== 'undefined';
    if (!f.ok) continue;
    const done = trackAsset(SOUND_DIR + f.src);
    const a = new Audio(); a.preload = 'auto';
    a.addEventListener('error', () => { f.ok = false; done(true); }, { once: true });
    a.addEventListener('canplaythrough', () => { done(true); for (let i = 0; i < 2; i++) { const b = new Audio(); b.preload = 'auto'; b.src = a.src; f.pool.push(b); } }, { once: true });
    setTimeout(() => done(true), 8000);
    a.src = SOUND_DIR + f.src; f.pool.push(a);
  }
  const MUSIC = { src: 'sound_background.mp3', volume: 0.32 };      // background loop, medium volume
  const MENU_MUSIC = { src: 'hide.mp3', volume: 0.5 };   // the main menu: "Hide" - Dorian Concept (slowed + reverb); before: Great_Grey_Wolf_Sif.mp3 (if this file is missing, the menu plays MUSIC instead)
  let unlocked = false;                      // browsers allow sound only after the first click or key
  function watchLoading(a, name) {           // tells the loading screen when this sound has arrived (or failed)
    const done = trackAsset(name);
    a.addEventListener('canplaythrough', () => done(true), { once: true });
    a.addEventListener('error', () => done(false), { once: true });
    setTimeout(() => done(true), 8000);      // never keep the player waiting for a sound
  }
  for (const k in FILES) {                   // three players per sound, so fast repeats can overlap
    const f = FILES[k]; f.pool = []; f.next = 0; f.ok = typeof Audio !== 'undefined';
    for (let i = 0; f.ok && i < 3; i++) {
      const a = new Audio(); a.preload = 'auto';
      a.addEventListener('error', () => { f.ok = false; });
      if (i === 0) watchLoading(a, SOUND_DIR + f.src);
      a.src = SOUND_DIR + f.src; f.pool.push(a);
    }
  }
  function fileReady(key) { const f = FILES[key]; return !!(f && f.ok && f.pool[0] && f.pool[0].readyState >= 2); }
  let music = null;
  if (MUSIC && typeof Audio !== 'undefined') {
    music = new Audio(); music.preload = 'auto'; music.loop = true; music.volume = MUSIC.volume;
    watchLoading(music, SOUND_DIR + MUSIC.src);
    music.addEventListener('error', () => { music = null; });
    music.src = SOUND_DIR + MUSIC.src;
  }
  let musicOn = true;                        // Settings > Music in the main menu
  let menuTrack = null, menuWanted = false;
  if (MENU_MUSIC && typeof Audio !== 'undefined') {
    menuTrack = new Audio(); menuTrack.preload = 'auto'; menuTrack.loop = true; menuTrack.volume = MENU_MUSIC.volume;
    const done = trackAsset(SOUND_DIR + MENU_MUSIC.src);
    menuTrack.addEventListener('canplaythrough', () => done(true), { once: true });
    menuTrack.addEventListener('error', () => { menuTrack = null; done(true); if (menuWanted) playMenuMusic(true); }, { once: true });   // no such file: not an error, the menu uses MUSIC
    setTimeout(() => done(true), 8000);
    menuTrack.src = SOUND_DIR + MENU_MUSIC.src;
  }
  // ---- ORIOS's music: starts when he appears, loops, fades away when you leave ----
  const BOSS_MUSIC = { src: 'orios/music.mp3', volume: 0.5 };          // "Vordt of the Boreal Valley", trimmed so it loops without a silent gap
  let bossTrack = null, bossWanted = false, bossFade = 0;
  if (typeof Audio !== 'undefined') {
    bossTrack = new Audio(); bossTrack.preload = 'auto'; bossTrack.loop = true; bossTrack.volume = 0;
    const done = trackAsset(SOUND_DIR + BOSS_MUSIC.src);
    bossTrack.addEventListener('canplaythrough', () => done(true), { once: true });
    bossTrack.addEventListener('error', () => { bossTrack = null; done(true); }, { once: true });
    setTimeout(() => done(true), 8000);
    bossTrack.src = SOUND_DIR + BOSS_MUSIC.src;
  }
  function bossMusicFade(to, sec, then) {    // the volume glides to "to" in "sec" seconds
    if (!bossTrack) return;
    clearInterval(bossFade);
    const from = bossTrack.volume, t0 = performance.now();
    bossFade = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / (sec * 1000));
      if (bossTrack) bossTrack.volume = clamp(from + (to - from) * k, 0, 1);
      if (k >= 1) { clearInterval(bossFade); bossFade = 0; if (then) then(); }
    }, 40);
  }
  function bossMusicApply() {                // plays if he is there, the music is on, the sound is not muted and the game runs
    if (!bossTrack) return;
    const on = bossWanted && musicOn && !muted && G.mode === 'play';
    if (on) {
      if (bossTrack.paused) { try { const pr = bossTrack.play(); if (pr && pr.catch) pr.catch(() => {}); } catch (e) {} }
      bossMusicFade(BOSS_MUSIC.volume, 1.5);
    } else if (!bossTrack.paused) {
      if (bossWanted) { clearInterval(bossFade); try { bossTrack.pause(); } catch (e) {} }   // pause / mute: stop at once, go on later
      else bossMusicFade(0, 1.2, () => { if (!bossWanted && bossTrack) { try { bossTrack.pause(); bossTrack.currentTime = 0; } catch (e) {} } });
    }
  }
  let mapMusic = true, fadeTimer = 0;        // mapMusic: false on a map without music (the cave)
  function stopMusicFade() { if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = 0; } if (music) music.volume = MUSIC.volume; }
  function setMapMusic(on) {                 // the map says if the background music plays; turning it off fades it out
    mapMusic = !!on;
    if (!music) return;
    if (mapMusic) { stopMusicFade(); if (G.mode === 'play') playMusic(true); return; }
    if (music.paused || fadeTimer) return;
    const from = music.volume, t0 = performance.now();
    fadeTimer = setInterval(() => {
      const k = (performance.now() - t0) / 900;
      if (!music || k >= 1) { clearInterval(fadeTimer); fadeTimer = 0; if (music) { try { music.pause(); } catch (e) {} music.volume = MUSIC.volume; } return; }
      music.volume = from * (1 - k) * (1 - k);
    }, 40);
  }
  function playMenuMusic(on) {               // the music of the main menu
    if (on && fadeTimer) stopMusicFade();
    menuWanted = !!on;
    const a = menuTrack || music;
    if (!a) return;
    try { if (on && !muted && musicOn) { const pr = a.play(); if (pr && pr.catch) pr.catch(() => {}); } else a.pause(); } catch (e) {}
  }
  // browsers only let a page make sound after the first click or key: try again then
  const inMenu = () => G.mode === 'menu' || G.mode === 'select';         // the hero screen keeps the menu music
  const retryMenuMusic = () => { if (menuWanted && inMenu()) playMenuMusic(true); };
  window.addEventListener('pointerdown', retryMenuMusic, true); window.addEventListener('keydown', retryMenuMusic, true);
  document.addEventListener('visibilitychange', () => { if (!inMenu()) return; if (document.hidden) { const a = menuTrack || music; if (a) { try { a.pause(); } catch (e) {} } } else retryMenuMusic(); });
  function playMusic(on) {
    if (!music) return;
    if (on && !mapMusic) on = false;         // this map has no music: nothing may start it again (pause, mute, settings)
    if (on && fadeTimer) stopMusicFade();
    try { if (on && !muted && musicOn) { const pr = music.play(); if (pr && pr.catch) pr.catch(() => {}); } else music.pause(); } catch (e) {}
  }
  function playFile(key) { return playEntry(FILES[key]); }
  function playEntry(f) {                    // true = the recorded sound took care of it
    if (!f || !f.ok || !f.pool.length) return false;
    const a = f.pool[f.next];
    if (a.readyState < 2) return false;      // still loading: use the code-made sound this time
    if (muted) return true;
    f.next = (f.next + 1) % f.pool.length;
    try { a.currentTime = f.start || 0; a.volume = f.volume; const pr = a.play(); if (pr && pr.catch) pr.catch(() => {}); }
    catch (e) { return false; }
    return true;
  }

  function makeNoise(sec) {
    const n = Math.floor(ac.sampleRate * sec), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function makeImpulse(sec, decay) {        // a generated "stone hall" reverb
    const n = Math.floor(ac.sampleRate * sec), b = ac.createBuffer(2, n, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch); let lp = 0;
      for (let i = 0; i < n; i++) {
        const t = i / n, w = (Math.random() * 2 - 1) * Math.pow(1 - t, decay);
        lp += (w - lp) * (0.2 + 0.6 * (1 - t));
        d[i] = lp;
      }
    }
    return b;
  }

  function init() {
    unlocked = true;
    if (ac) { if (ac.state === 'suspended' && G.mode !== 'paused') ac.resume().catch(() => {}); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      master = ac.createGain(); master.gain.value = muted ? 0 : 0.9;
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -6; comp.knee.value = 6; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.2;   // only tames the loudest hits
      master.connect(comp); comp.connect(ac.destination);
      sfxBus = ac.createGain(); sfxBus.gain.value = 0.85; sfxBus.connect(master);
      ambBus = ac.createGain(); ambBus.gain.value = 0.0001; ambBus.connect(master);
      const conv = ac.createConvolver(); conv.buffer = makeImpulse(2.8, 2.2);
      revIn = ac.createGain(); const revOut = ac.createGain(); revOut.gain.value = 0.55;
      revIn.connect(conv); conv.connect(revOut); revOut.connect(master);
      noiseBuf = makeNoise(2.5);
      startAmbient();
      if (ac.state === 'suspended') ac.resume().catch(() => {});
    } catch (err) { ac = null; }
  }

  function env(g, t0, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + Math.max(0.01, d));
  }
  function envHold(g, t0, a, peak, hold, end, rel) {   // rises, stays (going to peak * end), then fades out
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + a);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, peak * end), t0 + a + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + hold + Math.max(0.02, rel));
  }
  function route(node, o) {
    let n = node;
    if (o.pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = clamp(o.pan, -1, 1); n.connect(p); n = p; }
    n.connect(sfxBus);
    if (o.rev) { const s = ac.createGain(); s.gain.value = o.rev; n.connect(s); s.connect(revIn); }
  }
  // a burst of filtered noise: whooshes, impacts, cloth, rain splashes
  function noise(o) {
    const t0 = ac.currentTime + (o.t || 0), a = o.a === undefined ? 0.005 : o.a;
    const src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ac.createBiquadFilter(); f.type = o.type || 'bandpass'; f.Q.value = o.q === undefined ? 1 : o.q;
    f.frequency.setValueAtTime(o.f0, t0);
    if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t0 + (o.ft || o.dur));
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t0 + o.dur);
    const g = ac.createGain(), pk = o.gain * level * (f.type === 'highpass' ? 1 : NOISE_BOOST);
    if (o.hold) envHold(g, t0, a, pk, o.hold, o.end === undefined ? 0.8 : o.end, o.dur - a - o.hold); else env(g, t0, a, pk, o.dur - a);
    src.connect(f); f.connect(g); route(g, o);
    src.start(t0, Math.random() * 2); src.stop(t0 + o.dur + 0.05);
  }
  // a pitched tone: thumps, rings, growls, bells
  function tone(o) {
    const t0 = ac.currentTime + (o.t || 0), a = o.a === undefined ? 0.005 : o.a;
    const osc = ac.createOscillator(); osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f0, t0);
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(o.f1, t0 + (o.ft || o.dur));
    if (o.detune) osc.detune.value = o.detune;
    let n = osc;
    if (o.lp) {
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(o.lp, t0);
      if (o.lp1) f.frequency.exponentialRampToValueAtTime(o.lp1, t0 + o.dur);
      n.connect(f); n = f;
    }
    if (o.trem) {                               // tremolo = the "growl"
      const l = ac.createOscillator(); l.frequency.value = o.trem;
      const lg = ac.createGain(); lg.gain.value = 0.45;
      const tg = ac.createGain(); tg.gain.value = 0.55;
      l.connect(lg); lg.connect(tg.gain); n.connect(tg); n = tg;
      l.start(t0); l.stop(t0 + o.dur + 0.05);
    }
    const g = ac.createGain(); env(g, t0, a, o.gain * level, o.dur - a);
    n.connect(g); route(g, o);
    osc.start(t0); osc.stop(t0 + o.dur + 0.05);
  }
  // a voice: a buzzing tone shaped by three formants (the "ah" of a laugh), with vibrato and breath
  function voice(o) {
    const t0 = ac.currentTime + (o.t || 0), dur = o.dur;
    const osc = ac.createOscillator(); osc.type = o.type || 'sawtooth';
    osc.frequency.setValueAtTime(o.f0, t0);
    if (o.fpath) for (const [ft, fv] of o.fpath) osc.frequency.exponentialRampToValueAtTime(fv, t0 + ft);   // the pitch follows a path: [[seconds, Hz], ...]
    else osc.frequency.exponentialRampToValueAtTime(o.f1 || o.f0 * 0.86, t0 + dur);
    const vib = ac.createOscillator(); vib.frequency.value = o.vib || 6.5;
    const vg = ac.createGain(); vg.gain.value = o.f0 * (o.vibDepth || 0.025); vib.connect(vg); vg.connect(osc.frequency);
    const g = ac.createGain();
    if (o.hold) envHold(g, t0, o.a || 0.014, o.gain * level, o.hold, o.end === undefined ? 0.6 : o.end, dur - (o.a || 0.014) - o.hold);
    else env(g, t0, o.a || 0.014, o.gain * level, dur);
    for (const [f, q, amp] of [[o.F1 || 760, 7, 1], [o.F2 || 1180, 9, 0.55], [o.F3 || 2600, 11, 0.22]]) {
      const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
      const ga = ac.createGain(); ga.gain.value = amp * 4; osc.connect(bp); bp.connect(ga); ga.connect(g);
    }
    route(g, o);
    osc.start(t0); osc.stop(t0 + dur + 0.05); vib.start(t0); vib.stop(t0 + dur + 0.05);
    noise({ t: o.t, dur: dur * 0.8, a: 0.01, gain: o.gain * 0.12, type: 'bandpass', f0: 1700, q: 1.3, pan: o.pan, rev: o.rev, hold: o.hold ? o.hold * 0.8 : 0, end: 0.5 });
  }
  function bell(f, gain, t, pan) {
    [1, 2.0, 2.76, 4.07, 5.4, 6.8].forEach((m, i) => tone({ t: t || 0, type: 'sine', f0: f * m, dur: 3.4 / (1 + i * 0.6), a: 0.004, gain: gain / (1 + i * 0.9), rev: 0.8, pan }));
  }

  // ---- ambience: rain, wind and a low drone that never stop ----
  function loopNoise(type, freq, q, gain) {
    const src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ac.createGain(); g.gain.value = gain;
    src.connect(f); f.connect(g); g.connect(ambBus); src.start(0, Math.random() * 2);
    return { f, g };
  }
  function lfo(rate, depth, param) {
    const o = ac.createOscillator(); o.frequency.value = rate;
    const g = ac.createGain(); g.gain.value = depth;
    o.connect(g); g.connect(param); o.start();
  }
  function startAmbient() {
    loopNoise('highpass', 1800, 0.4, 0.075);                       // rain hiss
    const body = loopNoise('bandpass', 700, 0.6, 0.065);           // rain on stone
    lfo(0.13, 0.02, body.g.gain);
    const wind = loopNoise('bandpass', 420, 2.4, 0.085);           // wind
    lfo(0.07, 220, wind.f.frequency); lfo(0.11, 0.045, wind.g.gain);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;   // dark drone in D minor
    const pad = ac.createGain(); pad.gain.value = 0.5; lp.connect(pad); pad.connect(ambBus);
    const send = ac.createGain(); send.gain.value = 0.5; pad.connect(send); send.connect(revIn);
    [[36.71, 'sine', 0.12], [73.42, 'sawtooth', 0.03], [110, 'sine', 0.07], [146.83, 'triangle', 0.045], [174.61, 'sine', 0.035]].forEach(([f, type, g], i) => {
      const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = i % 2 ? 6 : -5;
      const og = ac.createGain(); og.gain.value = g; o.connect(og); og.connect(lp); o.start();
      lfo(0.05 + i * 0.023, g * 0.45, og.gain);
    });
    ambBus.gain.setValueAtTime(0.0001, ac.currentTime);
    ambBus.gain.exponentialRampToValueAtTime(Math.max(0.0001, ambLevel), ac.currentTime + 3.5);
  }

  // ---- the sound effects ----
  const R = {
    step() {
      noise({ dur: 0.07, gain: 0.10, type: 'lowpass', f0: rand(500, 900), q: 0.7 });
      noise({ dur: 0.05, gain: 0.03, type: 'highpass', f0: 3500, q: 0.5 });        // wet stone
    },
    jump() {
      noise({ dur: 0.14, a: 0.02, gain: 0.12, type: 'bandpass', f0: 500, f1: 1400, q: 0.9 });
      tone({ type: 'sine', f0: 160, f1: 240, dur: 0.09, gain: 0.05 });
    },
    land(hard) {
      tone({ type: 'sine', f0: 120, f1: 48, dur: 0.14, gain: hard ? 0.4 : 0.2 });
      noise({ dur: 0.1, gain: hard ? 0.25 : 0.11, type: 'lowpass', f0: 600, f1: 200 });
    },
    swing(i) {                                   // J combo: three different whooshes
      const p = [1, 1.14, 0.82][i];
      noise({ dur: [0.16, 0.16, 0.25][i], a: 0.03, gain: [0.30, 0.32, 0.42][i], type: 'bandpass', f0: 700 * p, f1: 3200 * p, ft: 0.07, f2: 900 * p, q: 1.6, rev: 0.12 });
      noise({ dur: 0.1, a: 0.02, gain: 0.07, type: 'highpass', f0: 5000, q: 0.5 });
      if (i === 2) tone({ type: 'triangle', f0: 2600, f1: 2350, dur: 0.24, gain: 0.03, rev: 0.4 });
    },
    heavyCharge() {
      noise({ dur: 0.28, a: 0.24, gain: 0.14, type: 'bandpass', f0: 300, f1: 900, q: 2 });
      tone({ type: 'sawtooth', f0: 70, f1: 110, dur: 0.28, a: 0.2, gain: 0.07, lp: 500 });
    },
    heavySwing() {
      noise({ dur: 0.34, a: 0.04, gain: 0.55, type: 'bandpass', f0: 350, f1: 1800, ft: 0.1, f2: 300, q: 1.3, rev: 0.25 });
      tone({ type: 'sine', f0: 110, f1: 45, dur: 0.3, gain: 0.3 });
    },
    plungeFall() { noise({ dur: 0.4, a: 0.05, gain: 0.3, type: 'bandpass', f0: 2400, f1: 500, q: 1.2 }); },
    slam() {
      tone({ type: 'sine', f0: 140, f1: 36, dur: 0.5, gain: 0.8, rev: 0.3 });
      noise({ dur: 0.4, gain: 0.55, type: 'lowpass', f0: 1500, f1: 150, q: 0.8, rev: 0.4 });
      noise({ dur: 0.08, gain: 0.35, type: 'highpass', f0: 2200, q: 0.5 });
    },
    hit(heavy, pan) {                            // blade meets enemy
      const now = ac.currentTime; if (now - lastHit < 0.03) return; lastHit = now;
      noise({ dur: 0.07, gain: heavy ? 0.52 : 0.42, type: 'highpass', f0: 1800, q: 0.6, pan });
      noise({ dur: heavy ? 0.22 : 0.13, gain: heavy ? 0.5 : 0.3, type: 'lowpass', f0: 900, f1: 180, q: 1, pan, rev: 0.15 });
      tone({ type: 'sine', f0: heavy ? 150 : 190, f1: 50, dur: heavy ? 0.22 : 0.12, gain: heavy ? 0.42 : 0.3, pan });
      tone({ type: 'square', f0: rand(1500, 2100), f1: 900, dur: 0.06, gain: 0.05, pan, lp: 4000 });
    },
    dash() {
      noise({ dur: 0.24, a: 0.02, gain: 0.36, type: 'bandpass', f0: 1200, f1: 5200, ft: 0.08, f2: 700, q: 0.9, rev: 0.2 });
      tone({ type: 'sine', f0: 260, f1: 90, dur: 0.2, gain: 0.12 });
    },
    cast1() {                                    // U: Shadow Orb
      tone({ type: 'sawtooth', f0: 330, f1: 990, dur: 0.26, a: 0.02, gain: 0.10, lp: 900, lp1: 4200, rev: 0.4 });
      tone({ type: 'sawtooth', f0: 333, f1: 1000, dur: 0.26, a: 0.02, gain: 0.08, lp: 900, lp1: 4200, detune: 14, rev: 0.4 });
      noise({ t: 0.1, dur: 0.3, a: 0.02, gain: 0.3, type: 'bandpass', f0: 900, f1: 4200, ft: 0.12, f2: 1400, q: 1.4, rev: 0.3 });
      tone({ t: 0.1, type: 'sine', f0: 1320, f1: 1980, dur: 0.35, gain: 0.06, rev: 0.6 });
    },
    orbFire() {},                                // U release: only the recorded file (the code-made U sound is cast1)
    bowDraw(pan) {                               // the archer pulls the string: creak
      tone({ type: 'sawtooth', f0: 110, f1: 190, dur: 0.5, a: 0.3, gain: 0.05, lp: 900, pan, trem: 22 });
      noise({ dur: 0.45, a: 0.3, gain: 0.05, type: 'bandpass', f0: 1800, f1: 2600, q: 3, pan });
    },
    bow(pan) {                                   // string snap + the arrow leaving
      tone({ type: 'triangle', f0: 340, f1: 150, dur: 0.14, gain: 0.3, pan });
      tone({ type: 'sine', f0: 900, f1: 500, dur: 0.06, gain: 0.12, pan });
      noise({ dur: 0.28, a: 0.02, gain: 0.3, type: 'bandpass', f0: 2600, f1: 5200, ft: 0.08, f2: 1500, q: 1.4, pan, rev: 0.2 });
    },
    projHit(pan) {
      tone({ type: 'sine', f0: 1480, dur: 0.35, gain: 0.08, rev: 0.6, pan });
      tone({ type: 'sine', f0: 2217, dur: 0.25, gain: 0.05, rev: 0.6, pan });
    },
    cast2Charge() {                              // I: Umbral Burst, the inhale...
      noise({ dur: 0.26, a: 0.24, gain: 0.25, type: 'lowpass', f0: 300, f1: 2400, q: 2 });
      tone({ type: 'sawtooth', f0: 55, f1: 160, dur: 0.26, a: 0.22, gain: 0.12, lp: 700 });
    },
    nova() {                                     // ...and the blast
      tone({ type: 'sine', f0: 130, f1: 32, dur: 0.9, gain: 0.8, rev: 0.4 });
      noise({ dur: 0.7, gain: 0.6, type: 'lowpass', f0: 1400, f1: 120, q: 0.8, rev: 0.5 });
      noise({ dur: 0.12, gain: 0.4, type: 'highpass', f0: 2500, q: 0.5 });
      tone({ type: 'triangle', f0: 196, dur: 1.4, gain: 0.05, rev: 0.8 });
    },
    ultStart() {                                 // O: Eclipse, the moon goes dark
      noise({ dur: 0.55, a: 0.5, gain: 0.35, type: 'bandpass', f0: 300, f1: 5000, q: 2.2, rev: 0.3 });
      tone({ type: 'sawtooth', f0: 49, f1: 98, dur: 0.6, a: 0.45, gain: 0.2, lp: 300, lp1: 1800 });
      [146.83, 174.61, 220].forEach(f => tone({ type: 'triangle', f0: f, dur: 1.7, a: 0.4, gain: 0.06, rev: 0.9 }));
    },
    ultSlash(i) {
      noise({ dur: 0.12, a: 0.01, gain: 0.4, type: 'bandpass', f0: 1500 + i * 250, f1: 6000, ft: 0.04, f2: 1200, q: 1.8, rev: 0.3 });
      tone({ type: 'triangle', f0: 2200 + i * 180, f1: 1800, dur: 0.18, gain: 0.05, rev: 0.5 });
    },
    ultEnd() {
      tone({ type: 'sine', f0: 90, f1: 26, dur: 1.6, gain: 0.9, rev: 0.5 });
      noise({ dur: 1.2, gain: 0.7, type: 'lowpass', f0: 2000, f1: 90, q: 0.8, rev: 0.6 });
      noise({ dur: 0.1, gain: 0.5, type: 'highpass', f0: 3000, q: 0.5 });
      bell(110, 0.16);
    },
    ultReady() {
      tone({ type: 'sine', f0: 587.3, dur: 0.5, gain: 0.07, rev: 0.7 });
      tone({ t: 0.09, type: 'sine', f0: 880, dur: 0.7, gain: 0.07, rev: 0.7 });
    },
    perfect() {
      tone({ type: 'sine', f0: 1175, dur: 0.4, gain: 0.09, rev: 0.7 });
      tone({ t: 0.05, type: 'sine', f0: 1760, dur: 0.5, gain: 0.07, rev: 0.7 });
      noise({ dur: 0.2, a: 0.02, gain: 0.12, type: 'highpass', f0: 6000, q: 0.5 });
    },
    hurt() {
      tone({ type: 'sawtooth', f0: 240, f1: 95, dur: 0.26, gain: 0.22, lp: 900 });
      tone({ type: 'sine', f0: 130, f1: 50, dur: 0.2, gain: 0.4 });
      noise({ dur: 0.12, gain: 0.3, type: 'lowpass', f0: 1200, f1: 300 });
    },
    death() {
      bell(98, 0.2);
      tone({ type: 'sawtooth', f0: 110, f1: 36, dur: 1.6, gain: 0.2, lp: 500, rev: 0.6 });
    },
    deny() {                                     // not enough energy
      tone({ type: 'triangle', f0: 150, dur: 0.07, gain: 0.16 });
      tone({ t: 0.09, type: 'triangle', f0: 118, dur: 0.09, gain: 0.16 });
    },
    growl(pan, big) {                            // enemy is about to strike
      tone({ type: 'sawtooth', f0: big ? 62 : 88, f1: big ? 44 : 64, dur: big ? 0.62 : 0.42, a: 0.08, gain: big ? 0.2 : 0.15, lp: 420, pan, trem: 28 });
    },
    enemySwing(pan, big) {
      noise({ dur: big ? 0.3 : 0.2, a: 0.03, gain: big ? 0.4 : 0.26, type: 'bandpass', f0: 400, f1: 1500, ft: 0.08, f2: 350, q: 1.2, pan });
    },
    enemyDie(pan) {
      tone({ type: 'sawtooth', f0: 170, f1: 38, dur: 0.8, gain: 0.18, lp: 700, pan, rev: 0.5, trem: 18 });
      noise({ dur: 0.7, a: 0.05, gain: 0.14, type: 'highpass', f0: 2500, q: 0.5, pan, rev: 0.4 });
    },
    shrine() { bell(293.66, 0.1); bell(440, 0.06, 0.14); },
    farBell() { bell(146.83, 0.035); },
    thunder(close) {
      if (close) noise({ dur: 0.2, gain: 0.3, type: 'bandpass', f0: 1800, f1: 300, q: 0.7, rev: 0.6 });
      noise({ dur: 3.4, a: 0.05, gain: close ? 0.85 : 0.5, type: 'lowpass', f0: 420, f1: 60, q: 0.7, rev: 0.7 });
      noise({ t: 0.3, dur: 2.6, a: 0.3, gain: close ? 0.5 : 0.3, type: 'lowpass', f0: 160, f1: 50, q: 0.7, rev: 0.5 });
    },
    // ---- the sounds of the pixel effects (js/06b-vfx.js) ----
    skid() {                                     // boots scrape the wet stone when he turns around
      noise({ dur: 0.17, a: 0.01, gain: 0.16, type: 'bandpass', f0: 2600, f1: 900, q: 1.2 });
      noise({ dur: 0.1, gain: 0.05, type: 'highpass', f0: 4500, q: 0.5 });
    },
    rockBreak() {                                // K: the ground cracks open, pieces fall back
      tone({ type: 'sine', f0: 120, f1: 38, dur: 0.4, gain: 0.6, rev: 0.3 });
      noise({ dur: 0.09, gain: 0.5, type: 'bandpass', f0: 2400, f1: 700, q: 0.8 });
      noise({ dur: 0.5, a: 0.02, gain: 0.4, type: 'lowpass', f0: 1100, f1: 160, q: 0.8, rev: 0.35 });
      for (let i = 0; i < 6; i++) noise({ t: 0.1 + i * 0.05 + rand(0, 0.03), dur: 0.05, gain: 0.14, type: 'bandpass', f0: rand(700, 2200), q: 3 });
    },
    flame(t) {                                   // dark fire catches (t = seconds from now)
      noise({ t: t || 0, dur: 0.75, a: 0.12, gain: 0.3, type: 'bandpass', f0: 300, f1: 1400, ft: 0.2, f2: 500, q: 0.8, rev: 0.3 });
      noise({ t: t || 0, dur: 0.6, a: 0.1, gain: 0.08, type: 'highpass', f0: 3000, q: 0.5 });
      tone({ t: t || 0, type: 'sine', f0: 90, f1: 60, dur: 0.5, a: 0.08, gain: 0.2 });
    },
    crackle(pan, near) {                         // one small pop of a fire (many of them make the brazier crackle)
      noise({ dur: rand(0.012, 0.03), a: 0.001, gain: 0.05 * (near || 1) * rand(0.4, 1), type: 'bandpass', f0: rand(1800, 5200), q: 2.5, pan });
    },
    clang(pan) {                                 // blade on armour
      [1, 1.51, 2.36, 3.47].forEach((m, i) => tone({ type: i ? 'sine' : 'triangle', f0: 1250 * m, dur: 0.32 / (1 + i * 0.5), a: 0.002, gain: 0.11 / (1 + i * 0.6), pan, rev: 0.35 }));
      noise({ dur: 0.04, gain: 0.3, type: 'highpass', f0: 3800, q: 0.5, pan });
    },
    guardBreak(pan) {                            // the shield knight's swing is broken
      [1, 1.47, 2.09, 2.9].forEach((m, i) => tone({ type: i ? 'sine' : 'triangle', f0: 620 * m, f1: 560 * m, dur: 0.5 / (1 + i * 0.4), a: 0.002, gain: 0.14 / (1 + i * 0.5), pan, rev: 0.4 }));
      noise({ dur: 0.12, gain: 0.45, type: 'bandpass', f0: 3000, f1: 900, q: 0.8, pan });
      tone({ type: 'sine', f0: 150, f1: 45, dur: 0.3, gain: 0.4, pan });
    },
    soul(pan) {                                  // a body turns to smoke and his soul rises
      noise({ dur: 0.2, gain: 0.12, type: 'lowpass', f0: 900, f1: 300, pan });
      tone({ t: 0.15, type: 'sine', f0: 420, f1: 880, dur: 1.0, a: 0.35, gain: 0.05, pan, rev: 0.8 });
      noise({ t: 0.15, dur: 0.9, a: 0.35, gain: 0.05, type: 'bandpass', f0: 1200, f1: 3200, q: 4, pan, rev: 0.6 });
    },
    rise(pan) {                                  // an enemy claws his way back out of the ground
      tone({ type: 'sawtooth', f0: 48, f1: 86, dur: 0.7, a: 0.3, gain: 0.16, lp: 380, pan, trem: 20 });
      noise({ dur: 0.6, a: 0.2, gain: 0.2, type: 'lowpass', f0: 500, f1: 180, q: 0.8, pan, rev: 0.3 });
      for (let i = 0; i < 4; i++) noise({ t: 0.12 + i * 0.09 + rand(0, 0.04), dur: 0.05, gain: 0.1, type: 'bandpass', f0: rand(600, 1600), q: 3, pan });
    },
    respawn() {                                  // Alexander comes back
      [392, 587.3, 784].forEach((f, i) => tone({ t: i * 0.09, type: 'sine', f0: f, dur: 0.7, a: 0.01, gain: 0.06, rev: 0.8 }));
      noise({ dur: 0.5, a: 0.3, gain: 0.06, type: 'highpass', f0: 5000, q: 0.5, rev: 0.5 });
    },
    bossReact() {                                // "Ohhh...." when ORIOS appears (Alexander uses sound_X.mp3, Alex his own file or this): a low, falling "oh"
      voice({ f0: 150, f1: 104, dur: 1.25, a: 0.12, gain: 0.13, F1: 470, F2: 820, F3: 2500, vib: 5, vibDepth: 0.02, rev: 0.55 });
      voice({ t: 0.02, f0: 75, f1: 52, dur: 1.2, a: 0.14, gain: 0.05, F1: 420, F2: 760, vib: 4, rev: 0.5 });
      noise({ dur: 1.0, a: 0.25, gain: 0.025, type: 'bandpass', f0: 600, f1: 380, q: 1.5, rev: 0.4 });
    },
    emote() {                                    // X (only heard if sound_X.mp3 is missing): a low sigh
      tone({ type: 'sine', f0: 230, f1: 150, dur: 0.7, a: 0.08, gain: 0.12, lp: 900, rev: 0.4 });
      noise({ dur: 0.6, a: 0.1, gain: 0.04, type: 'bandpass', f0: 700, f1: 400, q: 2, rev: 0.3 });
    },
    arrowStick(pan) {                            // an arrow hits the stone and quivers
      tone({ type: 'triangle', f0: 260, f1: 110, dur: 0.09, gain: 0.25, pan });
      noise({ dur: 0.03, gain: 0.25, type: 'highpass', f0: 2500, q: 0.5, pan });
      tone({ t: 0.02, type: 'sine', f0: 620, f1: 540, dur: 0.18, gain: 0.04, pan, trem: 38 });
    },
    // ---- Alex (used until his recorded files are in assets/sounds/alex) ----
    alexStepCut(pan) {                           // L: a quick cut while he passes through
      noise({ dur: 0.09, a: 0.005, gain: 0.32, type: 'bandpass', f0: 3200, f1: 1400, q: 2, pan });
      tone({ type: 'triangle', f0: 1900, f1: 1500, dur: 0.12, gain: 0.04, pan, rev: 0.3 });
    },
    alexLance() {                                // U: the spear of shadow leaves his hand
      noise({ dur: 0.22, a: 0.01, gain: 0.34, type: 'bandpass', f0: 1800, f1: 6000, ft: 0.06, f2: 1600, q: 1.6, rev: 0.25 });
      tone({ type: 'sawtooth', f0: 520, f1: 1400, dur: 0.16, gain: 0.05, lp: 2600, rev: 0.3 });
    },
    alexMark(pan) {                              // a mark bursts
      tone({ type: 'sine', f0: 880, f1: 220, dur: 0.3, gain: 0.12, pan, rev: 0.5 });
      noise({ dur: 0.18, gain: 0.3, type: 'lowpass', f0: 2400, f1: 300, q: 0.8, pan, rev: 0.3 });
    },
    alexGuard() {                                // I: he raises both blades
      [1, 1.5, 2.25].forEach((m, i) => tone({ type: i ? 'sine' : 'triangle', f0: 980 * m, dur: 0.26 / (1 + i * 0.4), a: 0.002, gain: 0.07 / (1 + i * 0.5), rev: 0.35 }));
      noise({ dur: 0.12, a: 0.02, gain: 0.12, type: 'bandpass', f0: 2200, f1: 900, q: 1.4 });
    },
    alexCounter() {                              // I: steel on steel, then his answer
      [1, 1.51, 2.36, 3.47].forEach((m, i) => tone({ type: i ? 'sine' : 'triangle', f0: 1400 * m, dur: 0.45 / (1 + i * 0.5), a: 0.002, gain: 0.13 / (1 + i * 0.6), rev: 0.45 }));
      noise({ dur: 0.05, gain: 0.4, type: 'highpass', f0: 3500, q: 0.5 });
      noise({ t: 0.08, dur: 0.3, a: 0.02, gain: 0.45, type: 'bandpass', f0: 600, f1: 3600, ft: 0.08, f2: 700, q: 1.3, rev: 0.3 });
    },
    alexRift() {                                 // K: the ground splits and the rift runs ahead
      tone({ type: 'sine', f0: 100, f1: 34, dur: 0.6, gain: 0.55, rev: 0.3 });
      noise({ dur: 0.55, a: 0.02, gain: 0.4, type: 'lowpass', f0: 1300, f1: 140, q: 0.8, rev: 0.4 });
      for (let i = 0; i < 5; i++) noise({ t: 0.05 + i * 0.07, dur: 0.06, gain: 0.12, type: 'bandpass', f0: rand(500, 1800), q: 3 });
    },
    alexUltStart() {                             // O: he melts into the dark
      noise({ dur: 0.45, a: 0.35, gain: 0.3, type: 'bandpass', f0: 4000, f1: 300, q: 2, rev: 0.4 });
      tone({ type: 'sawtooth', f0: 98, f1: 49, dur: 0.6, a: 0.3, gain: 0.16, lp: 600, rev: 0.4 });
      [196, 233.08, 293.66].forEach(f => tone({ type: 'triangle', f0: f, dur: 1.4, a: 0.3, gain: 0.05, rev: 0.9 }));
    },
    alexUltCut(i) {                              // O: one cut
      noise({ dur: 0.1, a: 0.005, gain: 0.42, type: 'bandpass', f0: 2000 + i * 200, f1: 7000, ft: 0.03, f2: 1500, q: 2, rev: 0.3 });
      tone({ type: 'triangle', f0: 2400 + i * 150, f1: 2000, dur: 0.16, gain: 0.05, rev: 0.5 });
    },
    alexUltEnd() {                               // O: the last blow on everybody
      tone({ type: 'sine', f0: 120, f1: 30, dur: 1.3, gain: 0.85, rev: 0.5 });
      noise({ dur: 1, gain: 0.65, type: 'lowpass', f0: 2600, f1: 100, q: 0.8, rev: 0.6 });
      noise({ dur: 0.08, gain: 0.5, type: 'highpass', f0: 3200, q: 0.5 });
      bell(130.81, 0.14);
    },
    // ---- ORIOS (until his recorded files are in assets/sounds/orios) ----
    bossQuake() {                                // the cave shakes: a long deep rumble, stones crumbling
      noise({ dur: 3.2, a: 0.4, gain: 0.9, type: 'lowpass', f0: 110, f1: 60, q: 0.7, rev: 0.4 });
      tone({ type: 'sine', f0: 34, f1: 28, dur: 3.2, a: 0.5, gain: 0.5, trem: 9 });
      noise({ t: 0.3, dur: 2.6, a: 0.3, gain: 0.3, type: 'bandpass', f0: 260, f1: 140, q: 1.2, rev: 0.5 });
      for (let i = 0; i < 14; i++) noise({ t: 0.2 + rand(0, 2.8), dur: rand(0.04, 0.1), gain: rand(0.06, 0.16), type: 'bandpass', f0: rand(500, 2400), q: 3, rev: 0.3, pan: rand(-0.8, 0.8) });
    },
    bossRise() {                                 // something comes up from below: a rising rush and a cold choir
      noise({ dur: 1.3, a: 1.1, gain: 0.35, type: 'bandpass', f0: 180, f1: 3200, q: 1.6, rev: 0.6 });
      [220, 233.08, 329.63, 349.23].forEach((f, i) => tone({ t: 0.2 + i * 0.06, type: 'sine', f0: f, dur: 2.2, a: 0.7, gain: 0.045, rev: 0.95, trem: 5 + i }));
    },
    bossScream() {                               // he appears: a ghost's scream, high, then low
      voice({ f0: 620, f1: 280, dur: 1.1, a: 0.06, gain: 0.16, F1: 900, F2: 1650, F3: 3000, vib: 9, vibDepth: 0.05, rev: 0.9 });
      voice({ f0: 155, f1: 70, dur: 1.2, a: 0.08, gain: 0.14, F1: 420, F2: 900, vib: 5, rev: 0.8 });
      noise({ dur: 0.9, a: 0.05, gain: 0.25, type: 'bandpass', f0: 2600, f1: 900, q: 1.5, rev: 0.7 });
    },
    bossLaugh(pan) {                             // his laugh: "ha ha ha ha", falling, with a deep second voice and an echo
      let t = 0.02;
      const n = 7;
      for (let i = 0; i < n; i++) {
        const last = i === n - 1, f = 235 - i * 13 + rand(-5, 5), d = last ? 0.5 : 0.11 + rand(0, 0.03);
        voice({ t, f0: f, f1: f * (last ? 0.62 : 0.84), dur: d, gain: 0.2, F1: 780, F2: 1200, vib: 7, pan, rev: 0.75 });
        voice({ t, f0: f / 2, f1: f * (last ? 0.3 : 0.4), dur: d, gain: 0.12, F1: 520, F2: 950, vib: 5, pan, rev: 0.6 });
        voice({ t: t + 0.19, f0: f * 1.01, f1: f * 0.8, dur: d, gain: 0.05, F1: 780, F2: 1200, pan: -(pan || 0) - 0.4, rev: 1 });   // the echo in the cave
        t += d + 0.065 + rand(0, 0.03);
      }
    },
    bossLaugh2(pan) { R.bossLaugh(pan); },       // used only if laugh2.mp3 is missing
    bossCharge() {                               // he gathers himself before a dash
      noise({ dur: 0.35, a: 0.3, gain: 0.25, type: 'bandpass', f0: 600, f1: 3600, q: 2.5, rev: 0.4 });
      tone({ type: 'sine', f0: 880, f1: 1760, dur: 0.35, a: 0.3, gain: 0.04, rev: 0.7 });
    },
    bossDash() {                                 // the dash: a cold rush of air
      noise({ dur: 0.5, a: 0.03, gain: 0.5, type: 'bandpass', f0: 500, f1: 3400, ft: 0.12, f2: 400, q: 1, rev: 0.4 });
      voice({ f0: 330, f1: 220, dur: 0.35, a: 0.05, gain: 0.05, F1: 600, F2: 1000, rev: 0.8 });
    },
    bossLand() {                                 // he comes down: a heavy thump, stones
      tone({ type: 'sine', f0: 100, f1: 30, dur: 0.7, gain: 0.8, rev: 0.4 });
      noise({ dur: 0.6, gain: 0.5, type: 'lowpass', f0: 1200, f1: 120, q: 0.8, rev: 0.5 });
      for (let i = 0; i < 6; i++) noise({ t: 0.08 + i * 0.06 + rand(0, 0.04), dur: 0.05, gain: 0.12, type: 'bandpass', f0: rand(600, 2000), q: 3 });
    },
    bossHit(pan) {                               // a blade through THE REAPER: a wet cut, a low thud
      noise({ dur: 0.16, a: 0.002, gain: 0.32, type: 'bandpass', f0: 1100, f1: 380, q: 1.6, pan, rev: 0.35 });
      tone({ type: 'sine', f0: 140, f1: 70, dur: 0.18, gain: 0.22, pan });
      noise({ t: 0.05, dur: 0.12, gain: 0.12, type: 'lowpass', f0: 700, f1: 250, q: 3, pan, rev: 0.3 });
    },
    bloodSplash(pan) {                           // blood hits the stone: a heavy splash, then drops
      noise({ dur: 0.45, a: 0.004, gain: 0.5, type: 'lowpass', f0: 1500, f1: 200, q: 1.2, pan, rev: 0.45 });
      tone({ type: 'sine', f0: 110, f1: 45, dur: 0.3, gain: 0.25, pan });
      for (let i = 0; i < 7; i++) tone({ t: 0.08 + i * 0.07 + rand(0, 0.05), type: 'sine', f0: rand(700, 1300), f1: rand(250, 450), dur: 0.06, gain: 0.05, pan: (pan || 0) + rand(-0.4, 0.4), rev: 0.5 });
    },
    // ---- the opening story (js/08g-story.js) ----
    storyStep(pan) {                             // a step on wet leaves and earth
      noise({ dur: 0.09, a: 0.004, gain: 0.22, type: 'bandpass', f0: rand(500, 800), f1: 250, q: 1.4, pan, rev: 0.15 });
      noise({ t: 0.015, dur: 0.06, gain: 0.08, type: 'highpass', f0: 2600, q: 0.8, pan });
      tone({ type: 'sine', f0: 90, f1: 55, dur: 0.07, gain: 0.08, pan });
    },
    storyLantern(pan) {                          // the lantern swings on its ring: a small metal creak
      tone({ type: 'triangle', f0: rand(1800, 2200), f1: rand(1500, 1700), dur: 0.12, a: 0.02, gain: 0.025, pan, rev: 0.3 });
    },
    storyGroan(pan) {                            // the wounded man groans
      voice({ f0: 110, f1: 82, dur: 1.3, a: 0.25, gain: 0.11, F1: 520, F2: 860, vib: 4, pan, rev: 0.5 });
      noise({ dur: 1.2, a: 0.3, gain: 0.05, type: 'bandpass', f0: 600, f1: 400, q: 1.5, pan, rev: 0.4 });
    },
    storyBreath(pan) {                           // his short, hard breath
      noise({ dur: 0.45, a: 0.18, gain: 0.07, type: 'bandpass', f0: 900, f1: 1400, q: 1.2, pan });
      noise({ t: 0.6, dur: 0.6, a: 0.05, gain: 0.06, type: 'bandpass', f0: 1200, f1: 600, q: 1.2, pan });
    },
    storyLastBreath(pan) {                       // his last breath goes out
      noise({ dur: 1.8, a: 0.05, gain: 0.08, type: 'bandpass', f0: 1100, f1: 300, q: 1.2, pan, rev: 0.5 });
      voice({ t: 0.05, f0: 96, f1: 60, dur: 1.2, a: 0.05, gain: 0.05, F1: 480, F2: 800, pan, rev: 0.6 });
    },
    storyBlip(who) {                             // a letter of the dialogue: each one has his own voice
      if (who === 'theron') voice({ f0: rand(92, 104), f1: rand(84, 92), dur: 0.07, a: 0.008, gain: 0.05, F1: 460, F2: 900 });
      else if (who === 'angel') { voice({ f0: rand(300, 340), f1: rand(280, 300), dur: 0.06, a: 0.008, gain: 0.035, F1: 700, F2: 1500 }); tone({ type: 'sine', f0: rand(1500, 1800), f1: 1500, dur: 0.05, gain: 0.008, rev: 0.6 }); }
      else voice({ f0: rand(84, 96), f1: rand(70, 80), dur: 0.08, a: 0.01, gain: 0.04, F1: 420, F2: 800 });
    },
    storyCricket(pan) {                          // the night of the forest
      for (let i = 0; i < 3 + Math.floor(Math.random() * 3); i++) tone({ t: i * 0.075, type: 'triangle', f0: 4200, f1: 4400, dur: 0.035, a: 0.004, gain: 0.012, pan });
    },
    storyOwl(pan) {
      for (const t of [0, 0.42, 0.62]) tone({ t, type: 'sine', f0: 390, f1: 350, dur: 0.32, a: 0.06, gain: 0.03, pan, rev: 1 });
    },
    storyKneel(pan) {                            // armour on the ground
      noise({ dur: 0.16, a: 0.004, gain: 0.25, type: 'bandpass', f0: 700, f1: 300, q: 1.2, pan, rev: 0.2 });
      tone({ type: 'triangle', f0: 620, f1: 540, dur: 0.18, gain: 0.04, pan, rev: 0.4 });
    },
    storyHeart() {                               // he closes his eyes: his heart
      tone({ type: 'sine', f0: 62, f1: 40, dur: 0.16, gain: 0.35 }); tone({ t: 0.24, type: 'sine', f0: 56, f1: 38, dur: 0.14, gain: 0.25 });
    },
    storyRune(pan) {                             // a rune lights up
      tone({ type: 'sine', f0: rand(700, 1100), f1: rand(1200, 1500), dur: 0.5, a: 0.02, gain: 0.04, pan, rev: 1 });
    },
    storyChime() {                               // Angel's magic in the air
      for (const [i, f] of [[0, 1175], [1, 1397], [2, 1760], [3, 2349]]) tone({ t: i * 0.09, type: 'sine', f0: f, f1: f, dur: 1, a: 0.01, gain: 0.03, rev: 1 });
    },
    storyCharge() {                              // the circle fills with power
      noise({ dur: 2.2, a: 1.8, gain: 0.3, type: 'bandpass', f0: 300, f1: 2600, q: 2, rev: 0.7 });
      tone({ type: 'sine', f0: 55, f1: 110, dur: 2.2, a: 1.6, gain: 0.35, trem: 8 });
      voice({ f0: 147, f1: 294, dur: 2.1, a: 1.4, gain: 0.06, F1: 700, F2: 1150, vib: 6, rev: 1 });
      voice({ f0: 220, f1: 440, dur: 2.1, a: 1.4, gain: 0.04, F1: 800, F2: 1600, vib: 7, pan: 0.3, rev: 1 });
    },
    storyFlash() {                               // he is gone: a bright crack, then the light rings away
      tone({ type: 'sine', f0: 140, f1: 30, dur: 1.2, gain: 0.7, rev: 0.6 });
      noise({ dur: 0.5, a: 0.002, gain: 0.6, type: 'bandpass', f0: 4000, f1: 400, q: 0.7, rev: 0.9 });
      for (const [i, f] of [[0, 880], [1, 1320], [2, 1760], [3, 2640]]) tone({ t: 0.05 + i * 0.06, type: 'sine', f0: f, f1: f * 0.98, dur: 1.8, a: 0.01, gain: 0.04, rev: 1 });
    },
    storyTitle() {                               // "BEYOND THE FOREST...": a deep note in the dark
      tone({ type: 'sine', f0: 49, f1: 46, dur: 3.5, a: 0.6, gain: 0.35, rev: 0.8 });
      tone({ type: 'sine', f0: 98, f1: 97, dur: 3.5, a: 0.8, gain: 0.1, rev: 1 });
    },
    // ---- the last cinematic: THE REAPER'S CURSE (js/08h-finale.js) ----
    finaleCurse() {                              // the curse goes into Theron: a black wind that rises, a growl under it
      noise({ dur: 2.8, a: 1.6, gain: 0.32, type: 'bandpass', f0: 180, f1: 1400, q: 2.2, rev: 0.7 });
      noise({ t: 0.4, dur: 2.2, a: 1.2, gain: 0.12, type: 'highpass', f0: 2500, q: 0.5, rev: 0.8 });
      tone({ type: 'sawtooth', f0: 46, f1: 38, dur: 3, a: 1.2, gain: 0.16, lp: 300, trem: 11 });
      tone({ type: 'sine', f0: 92, f1: 61, dur: 2.6, a: 1, gain: 0.16, rev: 0.6 });
      for (let i = 0; i < 6; i++) tone({ t: 0.5 + i * 0.32, type: 'sine', f0: rand(600, 900), f1: rand(300, 400), dur: 0.7, a: 0.05, gain: 0.025, rev: 1, pan: rand(-0.7, 0.7) });
    },
    finaleReach() {                              // his arm of shadow comes out: a slow dark breath
      noise({ dur: 1.2, a: 0.6, gain: 0.16, type: 'bandpass', f0: 250, f1: 700, q: 1.4, rev: 0.6 });
      tone({ type: 'sine', f0: 70, f1: 55, dur: 1.2, a: 0.5, gain: 0.12, rev: 0.5 });
    },
    finaleWhisper() {                            // "Take my curse...": a breath of many voices, close to the ear
      for (let i = 0; i < 5; i++) noise({ t: i * 0.05, dur: 2.4, a: 0.25, gain: 0.09, type: 'bandpass', f0: rand(900, 1400), f1: rand(1800, 2600), f2: rand(700, 1000), q: 5, rev: 0.9, pan: rand(-0.8, 0.8) });
      voice({ f0: 70, f1: 58, dur: 2.2, a: 0.3, gain: 0.03, F1: 400, F2: 900, vib: 4, rev: 1 });
    },
    finaleGroan() {                              // Theron fights it: a low groan through his helmet
      voice({ f0: 104, fpath: [[0.35, 118], [1.1, 86]], dur: 1.2, a: 0.08, gain: 0.07, F1: 480, F2: 920, F3: 2300, vib: 5, vibDepth: 0.04, rev: 0.5 });
      noise({ dur: 0.9, a: 0.1, gain: 0.05, type: 'bandpass', f0: 900, q: 1.5, rev: 0.4 });
    },
    finaleFall(pan) {                            // his armour hits the stone
      tone({ type: 'sine', f0: 110, f1: 40, dur: 0.35, gain: 0.45, pan });
      noise({ dur: 0.25, gain: 0.3, type: 'lowpass', f0: 900, f1: 200, pan });
      for (let i = 0; i < 7; i++) noise({ t: 0.03 + rand(0, 0.45), dur: rand(0.03, 0.07), gain: rand(0.06, 0.14), type: 'bandpass', f0: rand(1800, 4200), q: 4, rev: 0.4, pan });
      tone({ t: 0.05, type: 'triangle', f0: 760, f1: 700, dur: 0.4, gain: 0.04, pan, rev: 0.5 });
    },
    finaleDust() {                               // THE REAPER turns to ash: a dry hiss, a last sigh
      noise({ dur: 3, a: 0.4, gain: 0.16, type: 'highpass', f0: 3000, q: 0.4, rev: 0.6 });
      for (let i = 0; i < 26; i++) noise({ t: rand(0, 2.6), dur: rand(0.01, 0.03), gain: rand(0.03, 0.09), type: 'bandpass', f0: rand(2500, 6000), q: 3, pan: rand(-0.6, 0.6) });
      voice({ t: 0.2, f0: 62, f1: 44, dur: 2.2, a: 0.2, gain: 0.04, F1: 380, F2: 760, vib: 3, rev: 1 });
    },
    finaleLight() {                              // the white light above him: it rises and shines
      noise({ dur: 3.5, a: 2.6, gain: 0.12, type: 'bandpass', f0: 2000, f1: 7000, q: 3, rev: 1 });
      for (const [i, f] of [[0, 523.25], [1, 659.25], [2, 783.99], [3, 1046.5], [4, 1318.5]]) tone({ t: 0.6 + i * 0.35, type: 'sine', f0: f, dur: 3.5, a: 1.2, gain: 0.035, rev: 1, pan: (i - 2) * 0.3 });
      bell(1568, 0.05, 2.4, 0.2);
    },
    finaleChoir() {                              // her true form: a soft choir, far away
      for (const [f, pan] of [[261.63, -0.4], [329.63, 0.4], [392, -0.2], [523.25, 0.3], [659.25, 0]]) {
        voice({ f0: f, f1: f * 1.003, dur: 7.5, a: 2.5, gain: 0.02, F1: 800, F2: 1150, F3: 2800, vib: 5, vibDepth: 0.008, rev: 1, pan });
      }
      tone({ type: 'sine', f0: 130.81, dur: 7.5, a: 3, gain: 0.08, rev: 1 });
    },
    finaleWing(pan) {                            // one beat of her wings
      noise({ dur: 0.45, a: 0.12, gain: 0.1, type: 'bandpass', f0: 380, f1: 900, q: 0.8, pan, rev: 0.3 });
      noise({ t: 0.05, dur: 0.3, a: 0.08, gain: 0.04, type: 'highpass', f0: 2600, q: 0.5, pan });
    },
    finaleBlip(who) {                            // a letter of THE REAPER's words: deep, broken
      voice({ f0: rand(52, 60), f1: rand(44, 50), dur: 0.09, a: 0.01, gain: 0.06, F1: 360, F2: 720, rev: 0.5 });
    },
    finaleEnd() {                                // THE END: a deep note and a far bell
      tone({ type: 'sine', f0: 65.4, f1: 65, dur: 5, a: 0.8, gain: 0.3, rev: 0.8 });
      tone({ type: 'sine', f0: 130.8, dur: 5, a: 1.2, gain: 0.08, rev: 1 });
      bell(523.25, 0.06, 0.3, 0);
    },
    // ---- the potions (js/07f-potions.js) ----
    potionAppear(pan) {                          // a potion comes: a soft rising shimmer
      for (let i = 0; i < 4; i++) tone({ t: i * 0.06, type: 'sine', f0: 880 * Math.pow(1.26, i), f1: 900 * Math.pow(1.26, i), dur: 0.35, a: 0.01, gain: 0.05, pan, rev: 1 });
      noise({ dur: 0.5, a: 0.2, gain: 0.08, type: 'bandpass', f0: 3000, f1: 6000, q: 2, pan, rev: 0.8 });
    },
    potionBounce(pan) {                          // the bottle hits the stone: a little glass knock
      tone({ type: 'triangle', f0: 1900, f1: 1600, dur: 0.08, gain: 0.08, pan, rev: 0.3 });
      noise({ dur: 0.05, gain: 0.08, type: 'highpass', f0: 3000, q: 1, pan });
    },
    potionHeal(pan) {                            // you drink a red one: the cork, a gulp, a warm chord
      noise({ dur: 0.04, a: 0.002, gain: 0.25, type: 'bandpass', f0: 900, q: 3, pan });
      voice({ t: 0.06, f0: 180, f1: 130, dur: 0.16, a: 0.02, gain: 0.06, F1: 400, F2: 900, pan });
      for (const [i, f] of [[0, 392], [1, 494], [2, 587], [3, 784]]) tone({ t: 0.12 + i * 0.05, type: 'sine', f0: f, f1: f, dur: 0.7, a: 0.02, gain: 0.07, pan, rev: 0.9 });
    },
    potionMana(pan) {                            // you drink a blue one: the cork, a gulp, a cold bright chime
      noise({ dur: 0.04, a: 0.002, gain: 0.25, type: 'bandpass', f0: 900, q: 3, pan });
      voice({ t: 0.06, f0: 180, f1: 130, dur: 0.16, a: 0.02, gain: 0.06, F1: 400, F2: 900, pan });
      for (const [i, f] of [[0, 1047], [1, 1319], [2, 1568], [3, 2093]]) tone({ t: 0.12 + i * 0.045, type: 'triangle', f0: f, f1: f * 1.01, dur: 0.6, a: 0.005, gain: 0.05, pan, rev: 1 });
      noise({ t: 0.12, dur: 0.5, a: 0.05, gain: 0.07, type: 'bandpass', f0: 4000, f1: 8000, q: 2, pan, rev: 0.8 });
    },
    // ---- the lobby chat and the Points mode (js/08f-net.js, js/08m-points.js) ----
    chat() {                                     // a message from a friend in the lobby: a small soft blip
      tone({ type: 'sine', f0: 880, f1: 880, dur: 0.09, a: 0.004, gain: 0.05 });
      tone({ t: 0.07, type: 'sine', f0: 1320, f1: 1320, dur: 0.12, a: 0.004, gain: 0.04, rev: 0.4 });
    },
    pointsKill(pan) {                            // points for a kill: a bright coin
      tone({ type: 'square', f0: 988, f1: 988, dur: 0.06, gain: 0.03, lp: 3000, pan });
      tone({ t: 0.06, type: 'square', f0: 1319, f1: 1319, dur: 0.16, gain: 0.03, lp: 3000, pan, rev: 0.4 });
    },
    pointsLevel() {                              // a new level begins: a deep horn and a drum
      tone({ type: 'sawtooth', f0: 98, f1: 110, dur: 1.1, a: 0.12, gain: 0.12, lp: 700, rev: 0.6 });
      tone({ t: 0.05, type: 'sawtooth', f0: 147, f1: 165, dur: 1.0, a: 0.12, gain: 0.07, lp: 900, rev: 0.6 });
      tone({ type: 'sine', f0: 90, f1: 38, dur: 0.5, gain: 0.45 });
      noise({ dur: 0.3, gain: 0.25, type: 'lowpass', f0: 500, f1: 120, q: 0.7, rev: 0.4 });
    },
    pointsClear() {                              // the level is cleared: a rising chord
      [392, 494, 587, 784, 988].forEach((f, i) => tone({ t: i * 0.07, type: 'triangle', f0: f, f1: f, dur: 0.9, a: 0.01, gain: 0.06, rev: 0.9 }));
      noise({ t: 0.2, dur: 0.8, a: 0.2, gain: 0.05, type: 'highpass', f0: 5000, q: 0.5, rev: 0.6 });
    },
    // ---- THE REAPER fights (js/07e-reaper.js) ----
    reaperWarn(pan) {                            // the glint before a blow: a cold ring, a breath
      tone({ type: 'sine', f0: 1320, f1: 1760, dur: 0.28, a: 0.02, gain: 0.05, pan, rev: 0.8 });
      noise({ dur: 0.25, a: 0.12, gain: 0.12, type: 'bandpass', f0: 900, f1: 2600, q: 3, pan, rev: 0.4 });
    },
    reaperSwing(pan) {                           // his sword cuts the air: a heavy whoosh, wet at the end
      noise({ dur: 0.32, a: 0.03, gain: 0.55, type: 'bandpass', f0: 380, f1: 2400, ft: 0.12, f2: 500, q: 1.2, pan, rev: 0.35 });
      tone({ type: 'sine', f0: 160, f1: 60, dur: 0.25, gain: 0.25, pan });
      noise({ t: 0.12, dur: 0.18, gain: 0.15, type: 'lowpass', f0: 1200, f1: 300, q: 2, pan, rev: 0.4 });
    },
    reaperHeavy(pan) {                           // the big blood swing: a roar of air, then the stone shakes
      noise({ dur: 0.55, a: 0.05, gain: 0.7, type: 'bandpass', f0: 260, f1: 1900, ft: 0.2, f2: 300, q: 1, pan, rev: 0.45 });
      tone({ type: 'sine', f0: 110, f1: 32, dur: 0.7, gain: 0.7, pan, rev: 0.3 });
      noise({ t: 0.1, dur: 0.5, gain: 0.35, type: 'lowpass', f0: 900, f1: 120, q: 0.9, pan, rev: 0.5 });
      R.bloodSplash(pan);
    },
    reaperSlash(pan) {                           // Dark Slash: the crescent leaves the blade with a hiss
      noise({ dur: 0.6, a: 0.02, gain: 0.45, type: 'bandpass', f0: 2400, f1: 600, q: 1.5, pan, rev: 0.5 });
      tone({ type: 'sawtooth', f0: 220, f1: 90, dur: 0.4, gain: 0.07, pan, rev: 0.6 });
      voice({ f0: 110, f1: 80, dur: 0.4, a: 0.03, gain: 0.05, F1: 500, F2: 900, pan, rev: 0.8 });
    },
    reaperSpikes(pan) {                          // his fist hits the ground: a deep punch, the floor splits
      tone({ type: 'sine', f0: 90, f1: 26, dur: 0.8, gain: 0.9, pan, rev: 0.4 });
      noise({ dur: 0.35, a: 0.002, gain: 0.7, type: 'bandpass', f0: 1400, f1: 200, q: 0.8, pan, rev: 0.5 });
      R.fallCrack(pan);
    },
    reaperStab(pan) {                            // one spike of blood comes out of the stone
      noise({ dur: 0.12, a: 0.002, gain: 0.3, type: 'bandpass', f0: 1800, f1: 500, q: 2, pan, rev: 0.3 });
      tone({ type: 'sine', f0: 240, f1: 90, dur: 0.12, gain: 0.12, pan });
    },
    reaperCharge() {                             // Blood Harvest: the blood flows into him, a low choir rises
      noise({ dur: 1.2, a: 0.9, gain: 0.4, type: 'bandpass', f0: 200, f1: 1600, q: 1.5, rev: 0.6 });
      tone({ type: 'sine', f0: 40, f1: 70, dur: 1.2, a: 1, gain: 0.5, trem: 9 });
      voice({ f0: 98, f1: 147, dur: 1.15, a: 0.8, gain: 0.08, F1: 520, F2: 900, vib: 5, rev: 0.9 });
      voice({ f0: 147, f1: 220, dur: 1.15, a: 0.8, gain: 0.05, F1: 700, F2: 1150, vib: 6, pan: 0.3, rev: 1 });
    },
    reaperUlt() {                                // the eruption: a blast, the stone breaks, the blood falls back
      tone({ type: 'sine', f0: 80, f1: 20, dur: 1.4, gain: 1, rev: 0.5 });
      noise({ dur: 0.35, a: 0.002, gain: 0.9, type: 'bandpass', f0: 1600, f1: 180, q: 0.7, rev: 0.7 });
      noise({ t: 0.04, dur: 1.6, a: 0.02, gain: 0.7, type: 'lowpass', f0: 1500, f1: 80, q: 0.7, rev: 0.7 });
      for (let i = 0; i < 16; i++) noise({ t: 0.05 + rand(0, 0.6), dur: rand(0.05, 0.12), gain: rand(0.08, 0.2), type: 'bandpass', f0: rand(800, 2400), q: 2, rev: 0.4, pan: rand(-0.9, 0.9) });
    },
    // ---- the fall into the abyss (js/07d-fall.js), until the files of assets/sounds/fall are there ----
    fallRumble() {                               // the cave starts to shake: deep rumble, stones grinding
      noise({ dur: 2.6, a: 0.5, hold: 1.4, end: 1, gain: 0.8, type: 'lowpass', f0: 90, f1: 60, q: 0.7, rev: 0.4 });
      tone({ type: 'sine', f0: 31, f1: 27, dur: 2.6, a: 0.6, gain: 0.45, trem: 8 });
      noise({ t: 0.4, dur: 2.0, a: 0.6, gain: 0.25, type: 'bandpass', f0: 220, f1: 160, q: 1.2, rev: 0.5 });
      for (let i = 0; i < 12; i++) noise({ t: 0.2 + rand(0, 2.0), dur: rand(0.04, 0.09), gain: rand(0.05, 0.13), type: 'bandpass', f0: rand(500, 2200), q: 3, rev: 0.3, pan: rand(-0.8, 0.8) });
    },
    fallCrack(pan) {                             // the stone splits: a dry crack
      noise({ dur: 0.16, a: 0.002, gain: 0.55, type: 'bandpass', f0: 2600, f1: 700, q: 1.2, pan, rev: 0.45 });
      tone({ type: 'triangle', f0: 190, f1: 55, dur: 0.25, gain: 0.3, pan, rev: 0.3 });
      for (let i = 0; i < 4; i++) noise({ t: 0.03 + i * 0.035 + rand(0, 0.02), dur: 0.03, gain: 0.18, type: 'bandpass', f0: rand(1500, 3800), q: 4, pan });
    },
    fallBreak() {                                // the ground gives way: a huge crack, then everything crumbles down
      noise({ dur: 0.3, a: 0.002, gain: 0.9, type: 'bandpass', f0: 1800, f1: 260, q: 0.8, rev: 0.6 });
      tone({ type: 'sine', f0: 75, f1: 26, dur: 1.2, gain: 0.9, rev: 0.4 });
      noise({ t: 0.05, dur: 1.8, a: 0.02, gain: 0.75, type: 'lowpass', f0: 900, f1: 90, q: 0.7, rev: 0.6 });
      for (let i = 0; i < 22; i++) noise({ t: 0.08 + rand(0, 1.6), dur: rand(0.03, 0.09), gain: rand(0.08, 0.2), type: 'bandpass', f0: rand(400, 2600), q: 3, rev: 0.4, pan: rand(-0.9, 0.9) });
    },
    fallScream(kind) {                           // "Aaaaaaa": a long cry that rises, holds and falls away (kind 1 = Alex, a younger voice)
      const b = kind ? 1.3 : 1;
      const path = [[0.25, 196 * b], [0.9, 206 * b], [1.8, 182 * b], [2.9, 128 * b]];
      voice({ f0: 150 * b, fpath: path, dur: 2.9, a: 0.09, hold: 2.1, end: 0.55, gain: 0.2, F1: 820, F2: 1240, F3: 2650, vib: 6, vibDepth: 0.035, rev: 0.6 });
      voice({ f0: 75 * b, fpath: path.map(([t, f]) => [t, f / 2]), dur: 2.9, a: 0.1, hold: 2.0, end: 0.5, gain: 0.08, F1: 620, F2: 1050, vib: 5, rev: 0.5 });
      voice({ t: 0.35, f0: 196 * b, fpath: [[0.6, 205 * b], [1.5, 180 * b], [2.6, 125 * b]], dur: 2.6, a: 0.3, hold: 1.6, end: 0.4, gain: 0.04, F1: 820, F2: 1240, pan: -0.4, rev: 1 });   // the echo in the abyss
    },
    fallWind() {                                 // falling through the abyss: the rush of the air
      noise({ dur: 3.6, a: 0.5, hold: 2.5, end: 1, gain: 0.5, type: 'bandpass', f0: 320, f1: 1300, q: 0.8, rev: 0.25 });
      noise({ dur: 3.6, a: 0.8, hold: 2.3, end: 1.2, gain: 0.14, type: 'highpass', f0: 2400, q: 0.5 });
      tone({ type: 'sine', f0: 42, f1: 55, dur: 3.6, a: 0.7, gain: 0.25, trem: 13 });
    },
    fallImpact() {                               // he crashes into the stone of the hall
      tone({ type: 'sine', f0: 95, f1: 24, dur: 1.0, gain: 1, rev: 0.45 });
      noise({ dur: 0.3, a: 0.002, gain: 0.8, type: 'bandpass', f0: 1600, f1: 220, q: 0.8, rev: 0.6 });
      noise({ t: 0.02, dur: 1.3, a: 0.01, gain: 0.7, type: 'lowpass', f0: 1300, f1: 90, q: 0.7, rev: 0.6 });
      tone({ type: 'triangle', f0: 620, f1: 410, dur: 0.22, gain: 0.08, rev: 0.4 });   // his armor on the stone
      for (let i = 0; i < 14; i++) noise({ t: 0.05 + rand(0, 0.9), dur: rand(0.03, 0.08), gain: rand(0.08, 0.2), type: 'bandpass', f0: rand(500, 2600), q: 3, rev: 0.4, pan: rand(-0.8, 0.8) });
    },
    fallSword(pan) {                             // his sword falls on the stone
      tone({ type: 'triangle', f0: 1250, f1: 1180, dur: 0.5, gain: 0.07, pan, rev: 0.6 });
      tone({ type: 'sine', f0: 1880, f1: 1820, dur: 0.35, gain: 0.04, pan, rev: 0.6 });
      noise({ dur: 0.06, gain: 0.25, type: 'highpass', f0: 3000, q: 0.6, pan });
      noise({ t: 0.12, dur: 0.04, gain: 0.12, type: 'highpass', f0: 3400, q: 0.6, pan });
    },
    heroSpawn(id) {                              // the hero appears at the start of a game: light falls, then the impact
      noise({ dur: 0.9, a: 0.8, gain: 0.25, type: 'bandpass', f0: 400, f1: 4200, q: 1.6, rev: 0.6 });
      [293.66, 440, 587.33].forEach((f, i) => tone({ t: 0.1 + i * 0.07, type: 'sine', f0: id === 'alex' ? f * 1.06 : f, dur: 1.6, a: 0.6, gain: 0.045, rev: 0.95 }));
      tone({ t: 0.85, type: 'sine', f0: 130, f1: 34, dur: 0.8, gain: 0.85, rev: 0.4 });
      noise({ t: 0.85, dur: 0.6, gain: 0.55, type: 'lowpass', f0: 1800, f1: 120, q: 0.8, rev: 0.5 });
      noise({ t: 0.85, dur: 0.1, gain: 0.4, type: 'highpass', f0: 3000, q: 0.5 });
      bell(146.83, 0.1, 0.9);
    },
    heroSelect(id) {                             // the hero screen: a blade leaves its sheath
      noise({ dur: 0.35, a: 0.02, gain: 0.22, type: 'bandpass', f0: 2600, f1: 5200, q: 3, rev: 0.3 });
      tone({ t: 0.25, type: 'triangle', f0: id === 'alex' ? 1760 : 1320, dur: 0.6, gain: 0.05, rev: 0.7 });
    },
  };

  const api = {
    init,
    toggleMute() {
      muted = !muted;
      if (ac) master.gain.setTargetAtTime(muted ? 0 : 0.9, ac.currentTime, 0.03);
      if (muted) for (const k in FILES) for (const a of FILES[k].pool) { try { a.pause(); } catch (e) {} }
      playMusic(!muted && G.mode === 'play');
      bossMusicApply();
      return muted;
    },
    bossMusic(on) {                                          // js/07c-boss.js: he appeared (true) / he is gone (false)
      if (!!on === bossWanted && (!on || (bossTrack && !bossTrack.paused))) return;
      bossWanted = !!on;
      if (on && bossTrack) { try { bossTrack.currentTime = 0; } catch (e) {} bossTrack.volume = 0; }
      bossMusicApply();
    },
    bossMusicPlaying: () => !!bossTrack && !bossTrack.paused,
    music: playMusic,
    setMusic(v) { musicOn = !!v; if (!musicOn) { playMusic(false); if (menuTrack) { try { menuTrack.pause(); } catch (e) {} } } else if (G.mode === 'play') playMusic(true); else if (inMenu()) playMenuMusic(menuWanted); bossMusicApply(); },   // only the music, not the effects
    menuMusic: playMenuMusic,
    mapMusic: setMapMusic,
    mapMusicOn: () => mapMusic,
    menuMusicPlaying: () => { const a = menuTrack || music; return !!a && !a.paused; },
    musicPlaying: () => !!music && !music.paused,
    files: FILES,
    isMuted: () => muted,
    pause(p) { playMusic(!p); bossMusicApply(); if (!ac) return; try { (p ? ac.suspend() : ac.resume()).catch(() => {}); } catch (e) {} },
    context: () => ac,
    storyAmbience(on) {                                     // the forest of the opening story: wind in the trees, no rain (js/08g-story.js)
      if (!ac) return;
      if (on && !storyAmb) {
        const bus = ac.createGain(); bus.gain.value = 0.0001; bus.connect(master);
        const mk = (type, freq, q, gain) => { const src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true; const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = ac.createGain(); g.gain.value = gain; src.connect(f); f.connect(g); g.connect(bus); src.start(0, Math.random() * 2); return { src, f, g }; };
        const w1 = mk('bandpass', 380, 1.8, 0.09), w2 = mk('lowpass', 220, 0.7, 0.07), leaves = mk('highpass', 3500, 0.5, 0.012);
        const l1 = ac.createOscillator(), lg1 = ac.createGain(); l1.frequency.value = 0.06; lg1.gain.value = 180; l1.connect(lg1); lg1.connect(w1.f.frequency); l1.start();
        const l2 = ac.createOscillator(), lg2 = ac.createGain(); l2.frequency.value = 0.09; lg2.gain.value = 0.05; l2.connect(lg2); lg2.connect(w1.g.gain); l2.start();
        bus.gain.exponentialRampToValueAtTime(0.9, ac.currentTime + 2.5);
        storyAmb = { bus, nodes: [w1.src, w2.src, leaves.src, l1, l2] };
        ambBus.gain.cancelScheduledValues(ac.currentTime); ambBus.gain.setTargetAtTime(0.0001, ac.currentTime, 0.3);   // no rain in the forest
      } else if (!on && storyAmb) {
        const a = storyAmb; storyAmb = null;
        a.bus.gain.setTargetAtTime(0.0001, ac.currentTime, 0.4);
        setTimeout(() => { for (const n of a.nodes) { try { n.stop(); } catch (e) {} } try { a.bus.disconnect(); } catch (e) {} }, 2500);
        ambBus.gain.cancelScheduledValues(ac.currentTime); ambBus.gain.setTargetAtTime(Math.max(0.0001, ambLevel), ac.currentTime, 0.8);
      }
    },
    setAmbient(v) { ambLevel = v; if (ac) { ambBus.gain.cancelScheduledValues(ac.currentTime); ambBus.gain.setTargetAtTime(v, ac.currentTime, 0.05); } },   // 0 = no rain/wind, 0.42 = default
    output: () => master,
    setHero(id) { heroFiles = HERO_FILES[id] || null; },   // js/05b-heroes.js: the hero being played
    selectSound(id) {                                       // the hero screen: the sound of choosing "id" (works before the game sound starts)
      const hf = HERO_FILES[id] && HERO_FILES[id].heroSelect;
      if (hf && playEntry(hf)) return;                       // his own file (select_alexander.mp3, alex/select.mp3)
      if (playFile(id === 'alex' ? 'swing1' : 'swing0')) return;   // until then: a sword sound of the game
      if (!ac || !unlocked) return;
      try { level = LEVEL.heroSelect || 1; R.heroSelect(id); } catch (e) {}
    },
    heroFileReady(id, key) { const f = HERO_FILES[id] && HERO_FILES[id][key]; return !!(f && f.ok && f.pool[0] && f.pool[0].readyState >= 2); },
  };
  for (const k in R) api[k] = (...a) => {
    if (!unlocked) return;
    const fk = k === 'swing' ? 'swing' + (a[0] || 0) : k;
    const hf = heroFiles && heroFiles[fk];
    if (hf && playEntry(hf)) return;                                     // this hero's own recorded file
    if (hf && hf.own) { if (ac) { try { level = LEVEL[k] || 1; R[k](...a); } catch (e) {} } return; }
    if (EXTRA_FILES[fk] && playEntry(EXTRA_FILES[fk])) return;           // ORIOS's recorded files
    if (SILENCED_BY[k] && fileReady(SILENCED_BY[k])) return;             // a recorded file already covers this moment
    if (playFile(fk)) return;                                            // a recorded file, if there is one
    if (!ac) return;
    try { level = LEVEL[k] || 1; R[k](...a); } catch (e) {}              // otherwise the code-made sound
  };
  return api;
})();
