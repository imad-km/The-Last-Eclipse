'use strict';
// ---------------------------------------------------------------------
// 8k. THE MAIN MENU SCENE: the camp in the ruins (assets/menu/camp.jpg), the knight sitting by the fire
//    (assets/menu/knight-sit.png: one still picture, its first frame), the fire that moves, its sparks, smoke and light,
//    the violet glow of his sword, the fog in the valley, a far lightning now and then.
//    Drawn on #menu-scene (index.html), behind the words of the menu, only while the menu is open.
//    The pictures come from assets/menu/source/ (cut by tools/menu_cut.py).
//    Positions are in the pixels of the picture (1344 x 756).
// ---------------------------------------------------------------------
const MENU_SCENE = {
  w: 1344, h: 756,
  fire: { x: 987, y: 646 },                       // the foot of the fire
  knight: { x: 1110, feet: 648, scale: 0.55, frame: 0, w: 244, h: 399, feetY: 395 },   // frame: which picture of the sheet (he does not move)
  sword: { x: 1208, y: 585 },                     // the middle of the blade
};
const menuScene = {
  cv: document.getElementById('menu-scene'), g: null, bg: new Image(), knight: new Image(),
  t: 0, parts: [], flash: 0, nextFlash: 6, lastW: 0, lastH: 0,
};
menuScene.g = menuScene.cv ? menuScene.cv.getContext('2d') : null;
menuScene.bg.src = 'assets/menu/camp.jpg';
menuScene.knight.src = 'assets/menu/knight-sit.png';
for (const id of ['fire/campfire', 'crafting/campfire-sparks', 'ambient/magic-motes', 'ambient/fog-bank', 'ambient/rising-embers']) vfxSheet(id);

function menuSceneFrame(dt) {                      // every frame while the main menu is open (js/09-main.js)
  const M = menuScene, cv = M.cv, g = M.g;
  if (!cv || !g) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
  if (!W || !H) return;
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  dt = Math.min(dt, 0.05);
  M.t += dt;
  const S = MENU_SCENE, F = S.fire, t = M.t;
  // the picture covers the screen (like CSS cover), the camp stays in view on the right
  const s = Math.max(W / S.w, H / S.h), ox = (W - S.w * s) * 0.62, oy = (H - S.h * s) / 2;
  g.setTransform(s, 0, 0, s, ox, oy);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (M.bg.complete && M.bg.naturalWidth) g.drawImage(M.bg, 0, 0, S.w, S.h);
  else { g.fillStyle = '#07070b'; g.fillRect(0, 0, S.w, S.h); }
  const fl = 0.82 + 0.1 * Math.sin(t * 11.3) + 0.06 * Math.sin(t * 23.7 + 1.3) + 0.04 * Math.sin(t * 5.1);   // the flicker of the fire
  // a far lightning in the clouds
  M.nextFlash -= dt;
  if (M.nextFlash <= 0) { M.flash = 1; M.nextFlash = 7 + Math.random() * 9; }
  if (M.flash > 0) {
    M.flash = Math.max(0, M.flash - dt * 2.4);
    const k = M.flash * (0.6 + 0.4 * Math.sin(M.flash * 40));
    const lg = g.createRadialGradient(420, 120, 10, 420, 120, 520);
    lg.addColorStop(0, `rgba(170,175,220,${0.22 * k})`); lg.addColorStop(1, 'rgba(170,175,220,0)');
    g.globalCompositeOperation = 'lighter'; g.fillStyle = lg; g.fillRect(0, 0, S.w, 460); g.globalCompositeOperation = 'source-over';
  }
  // fog drifting in the valley
  for (let i = 0; i < 5; i++) {
    const x = ((t * (6 + i * 2) + i * 260) % 1000) - 100, y = 470 + (i % 3) * 22;
    const fg = g.createRadialGradient(x, y, 0, x, y, 190);
    fg.addColorStop(0, 'rgba(120,128,138,0.10)'); fg.addColorStop(1, 'rgba(120,128,138,0)');
    g.fillStyle = fg; g.fillRect(x - 190, y - 60, 380, 120);
  }
  menuSheet('ambient/fog-bank', 420 + Math.sin(t * 0.1) * 40, 470, 2.4, 0.22, t, false);
  // the light of the fire on the stones, the knight and the walls
  g.globalCompositeOperation = 'lighter';
  menuGlow(F.x, F.y - 30, 300, '255,120,40', 0.16 * fl);
  menuGlow(F.x, F.y - 30, 130, '255,170,80', 0.22 * fl);
  menuGlow(S.knight.x - 30, S.knight.feet - 80, 120, '255,140,60', 0.065 * (0.92 + 0.08 * Math.sin(t * 1.7)));
  g.globalCompositeOperation = 'source-over';
  // the knight: still, by the fire
  const K = S.knight;
  if (M.knight.complete && M.knight.naturalWidth) {
    const f = K.frame;
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(M.knight, f * K.w, 0, K.w, K.h, K.x - K.w * K.scale / 2, K.feet - K.feetY * K.scale, K.w * K.scale, K.h * K.scale);
    g.globalCompositeOperation = 'lighter';           // the fire lights his left side
    g.globalAlpha = 0.14 * (0.92 + 0.08 * Math.sin(t * 1.7));   // (a slow, soft light on him: he stays calm)
    g.filter = 'sepia(1) saturate(4) hue-rotate(-18deg) brightness(0.9)';
    g.drawImage(M.knight, f * K.w, 0, K.w * 0.5, K.h, K.x - K.w * K.scale / 2, K.feet - K.feetY * K.scale, K.w * 0.5 * K.scale, K.h * K.scale);
    g.filter = 'none'; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  // the sword: a slow violet glow and its motes
  g.globalCompositeOperation = 'lighter';
  menuGlow(S.sword.x, S.sword.y, 60, '150,90,255', 0.12 + 0.06 * Math.sin(t * 1.6));
  menuSheet('ambient/magic-motes', S.sword.x - 6, S.sword.y + 30, 1.3, 0.55, t, true);
  // the fire itself: the moving flames over the painted ones, sparks, rising embers
  menuSheet('fire/campfire', F.x, F.y + 2, 1.75, 0.95, t, true);
  menuSheet('fire/campfire', F.x - 10, F.y + 2, 1.2, 0.5, t + 0.37, true, -1);
  menuSheet('crafting/campfire-sparks', F.x, F.y - 12, 1.6, 0.8, t, true);
  menuGlow(F.x, F.y - 26, 42, '255,210,120', 0.35 * fl);
  g.globalCompositeOperation = 'source-over';
  // particles: embers up into the night, smoke
  if (Math.random() < dt * 22) M.parts.push({ k: 'ember', x: F.x + (Math.random() - 0.5) * 30, y: F.y - 30, vx: (Math.random() - 0.5) * 16, vy: -40 - Math.random() * 70, life: 1.2 + Math.random() * 1.8, max: 3, ph: Math.random() * 6 });
  if (Math.random() < dt * 4) M.parts.push({ k: 'smoke', x: F.x + (Math.random() - 0.5) * 16, y: F.y - 70, vx: 4 + Math.random() * 6, vy: -18 - Math.random() * 10, life: 4, max: 4, r: 10 });
  for (let i = M.parts.length - 1; i >= 0; i--) {
    const p = M.parts[i];
    p.life -= dt; if (p.life <= 0) { M.parts.splice(i, 1); continue; }
    p.x += (p.vx + (p.k === 'ember' ? Math.sin(t * 3 + p.ph) * 14 : 0)) * dt; p.y += p.vy * dt;
    const a = Math.min(1, p.life / 0.6) * Math.min(1, (p.max - p.life) / 0.3);
    if (p.k === 'ember') {
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = `rgba(255,${150 + 80 * (p.life / p.max) | 0},70,${0.9 * a})`; g.fillRect(p.x, p.y, 2, 2);
      menuGlow(p.x + 1, p.y + 1, 6, '255,140,50', 0.25 * a);
    } else {
      p.r += dt * 8;
      g.globalCompositeOperation = 'source-over';
      const sg = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      sg.addColorStop(0, `rgba(70,70,78,${0.16 * a})`); sg.addColorStop(1, 'rgba(70,70,78,0)');
      g.fillStyle = sg; g.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }
  }
  if (M.parts.length > 220) M.parts.splice(0, M.parts.length - 220);
  g.globalCompositeOperation = 'source-over';
  if (Math.random() < dt * 3) Sfx.crackle && Sfx.crackle(0.3, 0.35);      // the fire crackles (when the sound is on)
}
function menuGlow(x, y, r, col, a) {
  const g = menuScene.g, gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
}
function menuSheet(id, x, y, scale, alpha, t, add, face) {   // an effect of the library, looping
  const s = vfxSheets[id];
  if (!s || !s.ready) return;
  const g = menuScene.g, d = s.d, n = d[4], f = Math.floor(t * 1000 / d[5]) % n;
  g.save();
  g.globalAlpha = alpha; if (add) g.globalCompositeOperation = 'lighter';
  g.translate(x, y); g.scale(face || 1, 1);
  g.imageSmoothingEnabled = false;
  g.drawImage(s.img, (f % s.cols) * d[0], Math.floor(f / s.cols) * d[1], d[0], d[1], -d[2] * scale, -d[3] * scale, d[0] * scale, d[1] * scale);
  g.restore();
}
