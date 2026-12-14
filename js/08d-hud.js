'use strict';
// ---------------------------------------------------------------------
// 9b. THE HUD  (health, energy, the four ability slots)
//    Hand-made pixel art: everything sits on a grid of 2 pixels, flat colours,
//    no blur, no soft glow, no gradient. Stone frames lit from the top left.
//      - a portrait of the hero you play (HEROES.<id>.face in js/05b-heroes.js)
//      - health: blood red, the part just lost stays pale for a moment
//      - energy: four violet chambers of 25
//      - K L U I O: stone slots with pixel icons (ICONS below), the cost on a tab,
//        the cooldown falls from the top, the ultimate's frame is circled by light when ready
//    HUD_STYLE = 'classic' brings back the first HUD (drawHUDClassic in js/08-draw.js).
// ---------------------------------------------------------------------
const HUD_STYLE = 'pixel';
const HC = {                     // the colours of the HUD
  ink: '#0a0710', well: '#140b12',
  stoneD: '#29232f', stone: '#463e52', stoneL: '#746a86',
  bone: '#e4dac4', boneD: '#a89f8a', dim: '#4f4a44',
  blood: ['#5e0d18', '#9e1c2b', '#d23a45', '#ff9a94'],     // shade, main, light, spark
  violet: ['#2c1250', '#5a2bb0', '#8f5bff', '#d7c6ff'],
  red: '#ff6070',
};
const ev = v => Math.round(v / 2) * 2;           // to the 2-pixel grid
function hr(x, y, w, h, c) { if (w <= 0 || h <= 0) return; ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }

// a stone frame: dark outline with cut corners, a rim lit on the top and left, shaded on the bottom and right
function pxBox(x, y, w, h, fill, rim) {
  const r = rim || [HC.stoneL, HC.stone, HC.stoneD];
  hr(x + 2, y, w - 4, h, HC.ink); hr(x, y + 2, w, h - 4, HC.ink);
  hr(x + 2, y + 2, w - 4, h - 4, r[1]);
  hr(x + 2, y + 2, w - 4, 2, r[0]); hr(x + 2, y + 2, 2, h - 4, r[0]);
  hr(x + 2, y + h - 4, w - 4, 2, r[2]); hr(x + w - 4, y + 4, 2, h - 6, r[2]);
  hr(x + 4, y + 4, w - 8, h - 8, fill);
}
// light that runs around a frame (the ultimate is ready): n short dashes
function pxChase(x, y, w, h, n, col, t) {
  const per = 2 * (w + h) - 8;
  for (let k = 0; k < n; k++) {
    let d = ev(((t * 90 + k * per / n) % per + per) % per);
    for (let j = 0; j < 6; j += 2) {
      let q = (d + j) % per, px, py;
      if (q < w - 2) { px = x + q; py = y; }
      else if ((q -= w - 2) < h - 2) { px = x + w - 2; py = y + q; }
      else if ((q -= h - 2) < w - 2) { px = x + w - 2 - q; py = y + h - 2; }
      else { q -= w - 2; px = x; py = y + h - 2 - q; }
      hr(px, py, 2, 2, col);
    }
  }
}

// ---- pixel icons, 16 x 16. '#' = the icon colour, '+' = its shade ----
const ICON_ART = {
  lance: [
    '................', '.........######.', '..........#####.', '...........####.', '..........#####.', '.........###.##.',
    '........###...#.', '.......###......', '......###.......', '.....###........', '....###.........', '...###..........',
    '..###...........', '.###............', '.##.............', '................'],
  guard: [
    '................', '##............##', '###..........###', '.###........###.', '..###......###..', '...###....###...',
    '....###..###....', '.....######.....', '......####......', '.....######.....', '..+.###..###.+..', '..++++....++++..',
    '...++......++...', '..++++....++++..', '.##..........##.', '................'],
  step: [
    '................', '..............##', '.............###', '............###.', '++++.......###..', '..........###...',
    '+++++....###....', '........###.....', '++++...###......', '......###.......', '....+.##........', '.....++.........',
    '....+.++........', '...+............', '..+.............', '................'],
  heavy: [
    '.......##.......', '......####......', '...##########...', '......+##+......', '.......##.......', '.......##.......',
    '.......##.......', '.......##.......', '.......##.......', '.......##.......', '.......##.......', '..+....##....+..',
    '...+...##...+...', '.+..+..##..+..+.', '....+++##+++....', '################'],          // K: the heavy strike (a great sword driven into the ground)
  rift: [
    '................', '........#.......', '.......##.......', '.......#........', '......##........', '.......##.......',
    '........##......', '.......##.......', '......##........', '.......##.......', '........#.......', '..+....##....+..',
    '...+..##+...+...', '.+..+.#..+.+..+.', '....+++##+++....', '################'],           // K for Edrik: Rift Cleave (the ground split open)
};
const ICON_FN = {                                 // icons drawn by a rule: (x, y) -> 0 empty, 1 colour, 2 shade
  dash(x, y) { for (let k = 0; k < 3; k++) { const a = Math.abs(y + 0.5 - 8), d = x + 0.5 - (1.5 + k * 4.6) - (4 - a); if (a <= 4.5 && d >= 0 && d < 2.2) return 1; } return 0; },
  edge(x, y) { const X = x + 0.5, Y = y + 0.5; return Math.hypot(X - 8, Y - 8) <= 6.8 && Math.hypot(X - 10.8, Y - 6.8) > 5.6 ? 1 : 0; },
  burst(x, y) {
    const dx = x + 0.5 - 8, dy = y + 0.5 - 8, r = Math.hypot(dx, dy);
    if (r <= 2.4) return 1;
    if (r >= 4.2 && r <= 7.6 && (Math.abs(dx) < 0.9 || Math.abs(dy) < 0.9 || Math.abs(Math.abs(dx) - Math.abs(dy)) < 1)) return r > 6 ? 2 : 1;
    return 0;
  },
  eclipse(x, y) { const r = Math.hypot(x + 0.5 - 8, y + 0.5 - 8), s = Math.hypot(x + 0.5 - 9.4, y + 0.5 - 6.8); return r >= 5.6 && r <= 7.4 ? 1 : r < 5 && s > 4.2 ? 2 : 0; },
  reaper(x, y) {
    const X = x + 0.5, Y = y + 0.5;
    if (Math.hypot(X - 7, Y - 8) <= 7 && Math.hypot(X - 3.6, Y - 8) > 6.2) return 1;
    for (let k = 0; k < 3; k++) if (X < 7.5 && Math.abs((Y - (3.5 + k * 4.5)) - (X - 1.5) * 0.45) < 0.62) return 2;
    return 0;
  },
};
const iconCache = {};
function iconCanvas(name, col, shade) {           // made once per icon and colour
  const key = name + col + shade;
  if (iconCache[key]) return iconCache[key];
  const c = makeCanvas(16, 16), g = c.getContext('2d'), art = ICON_ART[name], fn = ICON_FN[name] || ICON_FN.eclipse;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const v = art ? (art[y][x] === '#' ? 1 : art[y][x] === '+' ? 2 : 0) : fn(x, y);
    if (v) { g.fillStyle = v === 1 ? col : shade; g.fillRect(x, y, 1, 1); }
  }
  return (iconCache[key] = c);
}
function drawPxIcon(name, x, y, col, shade) {
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(iconCanvas(name, col, shade), x, y, 32, 32);
  ctx.imageSmoothingEnabled = true;
}

// the HUD's own pixel font for numbers and keys: 3 x 5 cells, drawn at 2 or 3 pixels per cell (always sharp)
const GLYPHS = {
  0: '###|#.#|#.#|#.#|###', 1: '.#.|##.|.#.|.#.|###', 2: '###|..#|###|#..|###', 3: '###|..#|.##|..#|###', 4: '#.#|#.#|###|..#|..#',
  5: '###|#..|###|..#|###', 6: '###|#..|###|#.#|###', 7: '###|..#|.#.|.#.|.#.', 8: '###|#.#|###|#.#|###', 9: '###|#.#|###|..#|###',
  '/': '..#|..#|.#.|#..|#..', L: '#..|#..|#..|#..|###', K: '#.#|#.#|##.|#.#|#.#', J: '..#|..#|..#|#.#|###', A: '.#.|#.#|###|#.#|#.#', D: '##.|#.#|#.#|#.#|##.', W: '#.#|#.#|#.#|###|#.#', U: '#.#|#.#|#.#|#.#|###', I: '###|.#.|.#.|.#.|###', O: '###|#.#|#.#|#.#|###',
};
function pxNumWidth(text, s) { return String(text).length * 4 * s - s; }
function pxNum(text, x, y, col, s, align) {      // y = top. align: 'left' | 'center' | 'right'
  text = String(text); s = s || 2;
  const w = pxNumWidth(text, s);
  let cx = align === 'center' ? ev(x - w / 2) : align === 'right' ? x - w : x;
  for (const ch of text) {
    const g = GLYPHS[ch];
    if (g) g.split('|').forEach((row, ry) => { for (let rx = 0; rx < 3; rx++) if (row[rx] === '#') { hr(cx + rx * s + s, y + ry * s + s, s, s, HC.ink); } });
    if (g) g.split('|').forEach((row, ry) => { for (let rx = 0; rx < 3; rx++) if (row[rx] === '#') hr(cx + rx * s, y + ry * s, s, s, col); });
    cx += 4 * s;
  }
  return w;
}

// pixel text: a hard 2-pixel shadow under it, never a blur
function pxText(text, x, y, col, size, weight, align, spacing) {
  setFont(weight || 700, size || 12, F_DISPLAY, spacing === undefined ? 1 : spacing);
  ctx.textAlign = align || 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = HC.ink; ctx.fillText(text, x + 2, y + 2);
  ctx.fillStyle = col; ctx.fillText(text, x, y);
}

// a bar: frame, well, fill with a lit top row and a shaded bottom row
function pxBar(x, y, w, h, frac, ghost, pal, chambers, t) {
  pxBox(x, y, w, h, HC.well);
  const ix = x + 4, iy = y + 4, iw = w - 8, ih = h - 8;
  const fw = ev(iw * clamp(frac, 0, 1)), gw = ev(iw * clamp(ghost, 0, 1));
  if (gw > fw) { hr(ix + fw, iy, gw - fw, ih, HC.bone); hr(ix + fw, iy + ih - 2, gw - fw, 2, HC.boneD); }
  if (fw > 0) {
    hr(ix, iy, fw, ih, pal[1]);
    hr(ix, iy, fw, 2, pal[2]);
    hr(ix, iy + ih - 2, fw, 2, pal[0]);
    hr(ix + fw - 2, iy, 2, ih - 2, pal[2]);                       // the bright edge where it ends
  }
  if (chambers) for (let i = 1; i < chambers; i++) { const cx = ix + ev(iw * i / chambers) - 2; hr(cx, iy, 2, ih, HC.ink); hr(cx, iy - 2, 2, 2, HC.stoneL); }
  return { ix, iy, iw, ih, fw };
}

function drawPortrait(x, y) {
  const p = player, f = HERO.face, sp = SPRITES.idle, full = p.energy >= CFG.maxEnergy, T = G.time;
  pxBox(x, y, 60, 60, '#1b1222');
  if (f && sp && sp.ready) {
    ctx.save(); ctx.beginPath(); ctx.rect(x + 6, y + 6, 48, 48); ctx.clip();
    hr(x + 6, y + 6, 48, 48, '#241730');                            // the back of the niche
    hr(x + 6, y + 40, 48, 14, '#1b1222');
    ctx.imageSmoothingEnabled = false;
    if (p.flash > 0) ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(sp.img, f.x, f.y, f.size, f.size, x + 6, y + 6, 48, 48);
    ctx.globalCompositeOperation = 'source-over';
    ctx.imageSmoothingEnabled = true;
    if (p.state === 'dead') { ctx.globalAlpha = 0.55; hr(x + 6, y + 6, 48, 48, HC.ink); ctx.globalAlpha = 1; }
    ctx.restore();
  }
  // a stone gem under the portrait: red, violet when the ultimate is ready
  const gx = x + 24, gy = y + 54, gem = full ? HC.violet : HC.blood, blink = full && Math.floor(T * 4) % 2 === 0;
  hr(gx + 4, gy - 2, 4, 2, HC.ink); hr(gx + 2, gy, 8, 2, HC.ink); hr(gx, gy + 2, 12, 4, HC.ink); hr(gx + 2, gy + 6, 8, 2, HC.ink); hr(gx + 4, gy + 8, 4, 2, HC.ink);
  hr(gx + 4, gy, 4, 2, gem[2]); hr(gx + 2, gy + 2, 8, 4, gem[1]); hr(gx + 4, gy + 6, 4, 2, gem[0]); hr(gx + 4, gy + 2, 2, 2, blink ? '#ffffff' : gem[3]);
  if (full) pxChase(x, y, 60, 60, 2, HC.violet[3], T);
}

function drawPixelHUD() {
  const p = player, T = G.time, full = p.energy >= CFG.maxEnergy;
  ctx.save();
  const X = 18, Y = 14;
  drawPortrait(X, Y);
  // name, with a small dash of stone after it
  pxText(HERO.name.toUpperCase(), X + 74, Y + 12, HC.bone, 13, 700, 'left', 3);
  // health
  const hpLow = p.hp / CFG.maxHp < 0.3 && p.state !== 'dead';
  const b = pxBar(X + 70, Y + 18, 320, 20, p.hp / CFG.maxHp, p.hpGhost / CFG.maxHp, HC.blood, 0, T);
  for (let i = 1; i < 10; i++) hr(b.ix + ev(b.iw * i / 10) - 2, b.iy + b.ih - 4, 2, 4, HC.ink);   // a notch every 10 health
  if (hpLow && Math.floor(T * 6) % 2 === 0) for (let xx = b.ix; xx < b.ix + b.fw; xx += 4) hr(xx, b.iy + 2, 2, 2, HC.blood[3]);   // low health: the bar beats
  const hpw = pxNum(Math.ceil(p.hp), X + 400, Y + 21, hpLow ? HC.blood[3] : HC.bone, 3);
  pxNum('/' + CFG.maxHp, X + 406 + hpw, Y + 27, HC.boneD, 2);
  // energy: four chambers
  const e = pxBar(X + 70, Y + 40, 244, 16, p.energy / CFG.maxEnergy, 0, HC.violet, 4, T);
  if (full) { const bx = ev((T * 140) % (e.iw + 40)) - 20; for (let k = 0; k < 4; k += 2) { const xx = e.ix + bx + k; if (xx >= e.ix && xx < e.ix + e.fw - 2) hr(xx, e.iy, 2, e.ih, HC.violet[3]); } }
  if (p.denyFlash > 0 && Math.floor(T * 16) % 2 === 0) { hr(X + 72, Y + 40, 240, 2, HC.red); hr(X + 72, Y + 54, 240, 2, HC.red); }
  if (full) { if (Math.floor(T * 2.5) % 3) pxText(HERO.ultReady || 'ULTIMATE READY', X + 326, Y + 53, HC.violet[3], 12, 700, 'left', 2); }
  else if (p.denyFlash > 0) pxText('NOT ENOUGH ENERGY', X + 326, Y + 53, HC.red, 12, 700, 'left', 2);

  // the five slots: K L U I O
  const ic = HERO.icons || ['dash', 'edge', 'burst', 'eclipse'];
  const tk = typeof tutorialKey === 'function' ? tutorialKey() : null;   // the key the tutorial asks for (js/08j-tutorial.js)
  const slots = [
    { key: 'K', icon: HERO.iconK || 'heavy', cd: 0, ok: true },
    { key: 'L', icon: ic[0], cd: p.dashCd / CFG.dashCooldown, ok: true },
    { key: 'U', icon: ic[1], cost: CFG.cost1, cd: p.cd1 / CFG.cd1, ok: p.energy >= CFG.cost1 },
    { key: 'I', icon: ic[2], cost: CFG.cost2, cd: p.cd2 / CFG.cd2, ok: p.energy >= CFG.cost2 },
    { key: 'O', icon: ic[3], cost: CFG.costUlt, cd: 0, ok: full, ult: true },
  ];
  const S = 48, gap = 16, x0 = ev(VIEW_W / 2 - (S * slots.length + gap * (slots.length - 1)) / 2), y0 = VIEW_H - 86;
  slots.forEach((s, i) => {
    const x = x0 + i * (S + gap), ready = s.ok && s.cd <= 0;
    const rim = s.ult && s.ok ? [HC.violet[3], HC.violet[1], HC.violet[0]] : null;
    pxBox(x, y0, S, S, s.ult && s.ok ? '#1c1030' : HC.well, rim);
    const col = !s.ok ? HC.dim : s.ult ? HC.violet[3] : HC.bone, sh = !s.ok ? '#34302c' : s.ult ? HC.violet[2] : HC.boneD;
    drawPxIcon(s.icon, x + 8, y0 + 8, col, sh);
    if (s.cd > 0) {                               // the cooldown falls from the top
      const h = ev(40 * clamp(s.cd, 0, 1));
      ctx.globalAlpha = 0.78; hr(x + 4, y0 + 4, 40, h, HC.ink); ctx.globalAlpha = 1;
      if (h > 0 && h < 40) hr(x + 4, y0 + 4 + h, 40, 2, HC.stoneL);
    }
    if (s.ult && s.ok) pxChase(x, y0, S, S, 3, '#ffffff', T * 1.3);
    if (tk === s.key) { pxChase(x - 4, y0 - 4, S + 8, S + 8, 4, '#ffd98a', T * 1.6); if (Math.floor(T * 3) % 2) hr(x + 22, y0 - 14, 4, 4, '#ffd98a'); }   // the tutorial points at it
    // the key on a small stone under the slot
    pxBox(x + 14, y0 + S - 2, 20, 18, ready ? HC.stone : HC.stoneD);
    pxNum(s.key, x + 24, y0 + S + 2, ready ? HC.bone : HC.boneD, 2, 'center');
    if (s.cost) {                                 // the cost on a tab in the corner
      const tw = pxNumWidth(s.cost, 2) + 8;
      hr(x + S - tw - 2, y0 - 8, tw + 4, 18, HC.ink); hr(x + S - tw, y0 - 6, tw, 14, s.ok ? HC.violet[1] : HC.stoneD);
      pxNum(s.cost, x + S - tw + 4, y0 - 4, s.ok ? HC.violet[3] : HC.boneD, 2);
    }
  });
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.restore();
}

// on a map to clear: how many enemies are left (under the energy bar), and the big messages
function drawFoesLeft() {
  const n = foesLeft();
  if (!MAP.clear || n <= 0) return;
  const x = 88, y = 80;
  for (const [dx, dy, w, h] of [[2, 0, 8, 2], [0, 2, 12, 6], [2, 8, 2, 2], [8, 8, 2, 2], [4, 10, 4, 2]]) hr(x + dx, y + dy, w, h, HC.blood[2]);   // a small skull
  hr(x + 2, y + 4, 2, 2, HC.ink); hr(x + 8, y + 4, 2, 2, HC.ink);
  pxText('ENEMIES', x + 18, y + 10, HC.boneD, 11, 700, 'left', 2);
  pxNum(n, x + 90, y + 1, HC.bone, 2);
  // near the sealed exit: say why it does not open
  const a = Math.min(1, Math.max((G.sealNear || 0) * 1.6 - 0.4, G.sealMsg > 0 ? 1 : 0));
  if (a > 0.02) {
    ctx.save(); ctx.globalAlpha = a;
    const W = 420, bx = ev(VIEW_W / 2 - W / 2), by = 112;
    pxBox(bx, by, W, 52, '#150b10', [HC.blood[2], HC.blood[1], HC.blood[0]]);
    pxText('THE WAY IS SEALED', VIEW_W / 2, by + 24, HC.blood[3], 15, 700, 'center', 5);
    pxText((n === 1 ? 'KILL THE LAST ENEMY' : 'KILL THE ' + n + ' ENEMIES LEFT') + ' TO OPEN IT', VIEW_W / 2, by + 42, HC.boneD, 10, 600, 'center', 2);
    ctx.restore();
  }
}
function drawBanner() {
  const b = G.banner;
  if (!b || b.t >= b.life) return;
  const a = clamp(b.t / 0.3, 0, 1) * clamp((b.life - b.t) / 0.6, 0, 1);
  ctx.save(); ctx.globalAlpha = a;
  for (let i = 0; i < 5; i++) { ctx.globalAlpha = a * 0.13 * (i + 1); hr(0, 196 + i * 6, VIEW_W, 6, '#000000'); hr(0, 304 - (i + 1) * 6, VIEW_W, 6, '#000000'); }
  ctx.globalAlpha = a * 0.7; hr(0, 226, VIEW_W, 48, '#000000'); ctx.globalAlpha = a;
  pxText(b.text, VIEW_W / 2, 258, HC.bone, 30, 700, 'center', 8);
  if (b.sub) pxText(b.sub.toUpperCase(), VIEW_W / 2, 282, HC.boneD, 11, 600, 'center', 3);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.restore();
}
function drawHUD() {
  if (HUD_STYLE === 'classic') drawHUDClassic(); else drawPixelHUD();
  drawFoesLeft();
  drawPointsHud();                                // multiplayer Points: the level and everybody's points (js/08m-points.js)
  drawBanner();
  drawHelpPanel();
  drawTutorial();                                 // the tutorial box (js/08j-tutorial.js)
}
