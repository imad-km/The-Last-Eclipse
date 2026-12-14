'use strict';
// ---------------------------------------------------------------------
// 6. EFFECTS  (particles, sword trails, rain, thunder)
// ---------------------------------------------------------------------
const parts = [], slashes = [], shots = [], ghosts = [];
function addPart(o) { if (parts.length < 900) parts.push(o); }

function sparks(x, y, dir, n, magic) {           // hit sparks + dark blood
  if (magic) {                                    // abilities: chunky pixel sparks
    pixelBurst(x, y, n, 440, [PAL.white, PAL.pale, PAL.light, PAL.mid], 1100, dir);
    pixelBurst(x, y, Math.ceil(n / 2), 300, [PAL.blood, PAL.black], 1500, dir);
    return;
  }
  for (let i = 0; i < n; i++) {
    const a = (dir > 0 ? 0 : Math.PI) + rand(-0.9, 0.9), sp = rand(180, 620);
    addPart({ k: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80, g: 900, life: rand(0.12, 0.3), max: 0.3, color: magic ? '#c9a8ff' : '#f3efe2', w: rand(1, 2.2) });
  }
  for (let i = 0; i < n; i++) {
    const a = (dir > 0 ? 0 : Math.PI) + rand(-1.1, 1.1), sp = rand(60, 380);
    addPart({ k: 'dot', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 160, g: 1500, life: rand(0.25, 0.6), max: 0.6, color: Math.random() < 0.7 ? '#8a1220' : '#2a0508', w: rand(1.5, 3.4) });
  }
}
function dust(x, y, n, spread) {
  for (let i = 0; i < n; i++) addPart({ k: 'dust', x: x + rand(-spread, spread), y: y - rand(0, 4), vx: rand(-60, 60), vy: -rand(10, 50), g: -20, life: rand(0.3, 0.6), max: 0.6, r: rand(4, 9), color: '150,155,175' });
}
function ring(x, y, r0, r1, life, color, lw) { addPart({ k: 'ring', x, y, vx: 0, vy: 0, g: 0, r0, r1, life, max: life, color, w: lw || 3 }); }
function floatText(x, y, text, color, size) { addPart({ k: 'text', x, y, vx: rand(-20, 20), vy: -70, g: 60, life: 0.8, max: 0.8, text, color, size: size || 16 }); }
function slashLine(x, y, ang, len, color) { addPart({ k: 'line', x, y, vx: 0, vy: 0, g: 0, ang, len, life: 0.22, max: 0.22, color: color || '#f4ecff', w: 3 }); }
function splash(x, y) {
  for (let i = 0; i < 2; i++) addPart({ k: 'spark', x, y: y - 1, vx: rand(-70, 70), vy: -rand(50, 130), g: 800, life: 0.15, max: 0.15, color: '#a698c9', w: 1 });
}
// a sword trail that follows its owner.  kind: 'arc' (crescent), 'thrust', 'trail' (Theron's white one), 'streak'
function addSlash(o) { o.t = -(o.delay || 0); if (!o.life) o.life = 0.2; slashes.push(o); }

function updateFx(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.life -= dt;
    if (p.life <= 0) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt;
  }
  for (let i = slashes.length - 1; i >= 0; i--) { const s = slashes[i]; s.t += dt; if (s.t >= s.life) slashes.splice(i, 1); }
  for (let i = ghosts.length - 1; i >= 0; i--) { ghosts[i].life -= dt; if (ghosts[i].life <= 0) ghosts.splice(i, 1); }
  for (let i = fxSprites.length - 1; i >= 0; i--) { fxSprites[i].t += dt; if (fxSprites[i].t >= fxSprites[i].life) fxSprites.splice(i, 1); }
  for (const list of [waves, pslashes, bolts]) for (let i = list.length - 1; i >= 0; i--) { list[i].t += dt; if (list[i].t >= list[i].life) list.splice(i, 1); }
  updateVfx(dt);                                  // the pixel-art effect animations (js/06b-vfx.js)
}

// ---------------------------------------------------------------------
// PIXEL-ART EFFECTS (abilities I and O)
// Everything here is built from small squares on a fixed grid, in a few
// flat colours. Nothing is blurred and nothing fades: shapes break up
// into pixels when they end, like the sprites and the map.
// ---------------------------------------------------------------------
const PX = 2;                                     // one effect pixel = 2 screen pixels
const PAL = { white: '#ffffff', pale: '#e9dcff', light: '#b48cff', mid: '#7a3fe0', dark: '#3a1466', black: '#12061f', red: '#e0304a', blood: '#7a1030', rose: '#ff9aa8' };
const waves = [], pslashes = [], bolts = [], arrows = [];
function snap(v) { return Math.round(v / PX) * PX; }

function pixelBurst(x, y, n, speed, colors, grav, dir) {      // flying pixel squares
  for (let i = 0; i < n; i++) {
    const a = dir ? (dir > 0 ? 0 : Math.PI) + rand(-1.0, 1.0) : rand(0, TAU), sp = rand(speed * 0.25, speed);
    addPart({ k: 'px', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (grav ? 90 : 0), g: grav || 0, life: rand(0.25, 0.6), max: 0.6, color: colors[(Math.random() * colors.length) | 0], s: Math.random() < 0.3 ? 3 : 2, seed: (Math.random() * 100) | 0 });
  }
}
// a jagged shock ring that grows from r0 to r1.  colors = [outer, middle, inner]
//   o: { thick, spike (how jagged), squash (0.25 = flat ring on the ground), delay }
function addWave(x, y, r0, r1, life, colors, o) {
  const w = Object.assign({ x, y, r0, r1, life, colors, thick: 3, spike: 10, squash: 1, t: 0, seed: (Math.random() * 1000) | 0, sp: [] }, o);
  if (o && o.delay) w.t = -o.delay;
  for (let i = 0; i < 40; i++) w.sp.push(Math.random());
  waves.push(w);
}
// a sword cut shaped like a crescent moon, made of pixels
function addPixelSlash(x, y, ang, R, colors, o) {
  const s = Object.assign({ x, y, ang, R, colors, life: 0.22, t: 0, flip: Math.random() < 0.5 ? 1 : -1 }, o);
  if (o && o.delay) s.t = -o.delay;
  pslashes.push(s);
}
// a lightning bolt from the top of the screen down to (x, y)
function addBolt(x, y, colors) {
  const pts = []; let bx = x + rand(-40, 40), by = cam.y - 20;
  while (by < y - 30) { pts.push([bx, by]); by += rand(16, 34); bx += rand(-20, 20); }
  pts.push([x, y]);
  bolts.push({ pts, t: 0, life: 0.24, colors: colors || [PAL.mid, PAL.pale, PAL.white] });
}
function fillCells(cells, color, size) {          // draws a list of [x, y, x, y, ...] squares in one go
  if (!cells.length) return;
  ctx.fillStyle = color; ctx.beginPath();
  for (let i = 0; i < cells.length; i += 2) ctx.rect(cells[i], cells[i + 1], size, size);
  ctx.fill();
}
function drawPixelFx() {
  // shock rings
  for (const w of waves) {
    if (w.t < 0) continue;
    const q = w.t / w.life, R = lerp(w.r0, w.r1, easeOut(q)), amp = w.spike * (1 - q * 0.6);
    const n = Math.max(24, Math.ceil(TAU * R / PX)), fade = clamp((q - 0.55) / 0.45, 0, 1), m = w.sp.length;
    for (let layer = 0; layer < w.colors.length; layer++) {
      const th = layer === 0 ? w.thick : layer === 1 ? Math.max(1, w.thick - 1) : 1;
      const inward = layer === 0 ? 0 : layer === 1 ? w.thick * PX : (w.thick * 2 - 1) * PX, cells = [];
      for (let i = 0; i < n; i++) {
        if (fade > 0 && hash2(i, layer * 7 + w.seed) < fade) continue;            // breaks up into pixels at the end
        const a = i / n * TAU, u = i / n * m, i0 = Math.floor(u);
        const r = R + lerp(w.sp[i0 % m], w.sp[(i0 + 1) % m], u - i0) * amp - inward;
        if (r > 0) cells.push(snap(w.x + Math.cos(a) * r), snap(w.y + Math.sin(a) * r * w.squash));
      }
      fillCells(cells, w.colors[layer], th * PX);
    }
    if (fade < 1) {                                // dithered tail behind the ring: scattered pixels, fewer further in
      const tail = [];
      for (let i = 0; i < n; i += 2) for (let j = 1; j <= 6; j++) {
        if (hash2(i + w.seed, j) > 0.62 - j * 0.085 - fade * 0.5) continue;
        const a = i / n * TAU, u = i / n * m, i0 = Math.floor(u);
        const r = R + lerp(w.sp[i0 % m], w.sp[(i0 + 1) % m], u - i0) * amp - (w.thick * 2 + j * 2) * PX;
        if (r > 0) tail.push(snap(w.x + Math.cos(a) * r), snap(w.y + Math.sin(a) * r * w.squash));
      }
      fillCells(tail, w.colors[0], PX * 2);
    }
  }
  // crescent cuts
  for (const s of pslashes) {
    if (s.t < 0) continue;
    const q = s.t / s.life, R = s.R, off = R * 0.34, ca = Math.cos(s.ang), sa = Math.sin(s.ang);
    const a0 = lerp(-1.25, 1.25, clamp(q * 1.8 - 0.6, 0, 1)), a1 = lerp(-1.25, 1.25, Math.min(1, 0.25 + q * 4));
    const outer = [], mid = [], core = [];
    for (let wy = snap(s.y - R); wy <= s.y + R; wy += PX) for (let wx = snap(s.x - R); wx <= s.x + R; wx += PX) {
      const dx = wx + PX / 2 - s.x, dy = wy + PX / 2 - s.y, lx = dx * ca + dy * sa, ly = (dy * ca - dx * sa) * s.flip;
      if (lx <= 0) continue;
      const d = Math.hypot(lx, ly);
      if (d > R || Math.hypot(lx + off, ly) < R) continue;                         // inside the big circle, outside the shifted one
      const th = Math.atan2(ly, lx);
      if (th < a0 || th > a1) continue;
      const depth = R - d;
      (depth < PX * 1.5 ? core : depth < PX * 4.5 ? mid : outer).push(wx, wy);
    }
    fillCells(outer, s.colors[0], PX); fillCells(mid, s.colors[1], PX); fillCells(core, s.colors[2], PX);
  }
  // lightning
  for (const b of bolts) {
    if (b.life - b.t < 0.1 && ((G.time * 40) | 0) % 2) continue;                   // flickers out
    for (let layer = 0; layer < 3; layer++) {
      const wd = [5, 3, 1][layer], cells = [];
      for (let i = 0; i < b.pts.length - 1; i++) {
        const p0 = b.pts[i], p1 = b.pts[i + 1], n = Math.max(1, Math.ceil((p1[1] - p0[1]) / PX));
        for (let k = 0; k < n; k++) for (let j = 0; j < wd; j++) cells.push(snap(lerp(p0[0], p1[0], k / n)) + (j - (wd >> 1)) * PX, snap(lerp(p0[1], p1[1], k / n)));
      }
      fillCells(cells, b.colors[layer], PX);
    }
  }
}
function drawEclipse(m, e) {                      // O: a pixel shadow slides over the moon, then a red halo appears
  const sx = m.x + (1 - e) * m.r * 2.1, sy = m.y - (1 - e) * m.r * 0.5, R = m.r + 1, a = clamp((e - 0.5) * 2, 0, 1);
  const dark = [], halo = [], hot = [];
  for (let y = snap(m.y - R - 14); y <= m.y + R + 14; y += PX) for (let x = snap(m.x - R - 14); x <= m.x + R + 14; x += PX) {
    const d = Math.hypot(x + 1 - m.x, y + 1 - m.y);
    if (d <= R) { if (Math.hypot(x + 1 - sx, y + 1 - sy) <= m.r * 1.03) dark.push(x, y); }
    else if (a > 0 && d <= R + 12) { const k = (d - R) / 12; if (hash2(x, y) > k + (1 - a)) (k < 0.3 ? hot : halo).push(x, y); }
  }
  fillCells(dark, '#08040a', PX); fillCells(halo, PAL.red, PX); fillCells(hot, PAL.rose, PX);
}
function drawArrows() {                           // the archer's arrows (the tip is at a.x, a.y)
  const s = FX_SPRITES.arrow, fly = vfxSheets[VFX_USE.arrowFly];
  for (const a of arrows) {
    const sp = Math.hypot(a.vx, a.vy) || 1, face = a.vx < 0 ? -1 : 1, rot = Math.atan2(a.vy, Math.abs(a.vx));
    if (fly && fly.ready) {                       // the arrow of the effects library: it flies with streaks of speed behind it
      a.seed = a.seed || Math.random() * 1000;
      drawVfxFrame(fly, Math.floor((G.time * 1000 + a.seed) / fly.d[5]) % fly.d[4], a.x, a.y, face, 1.7, 1, Math.abs(rot) > 0.03 ? rot : 0, false);
    }
    else if (s.ready) drawSpriteAt(s, 0, a.x - a.vx / sp * 46, a.y - a.vy / sp * 46, face, 0.8, true, Math.abs(rot) > 0.03 ? rot : 0);
    else { ctx.strokeStyle = PAL.pale; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(a.x - a.vx / sp * 40, a.y - a.vy / sp * 40); ctx.stroke(); }
  }
}

function drawParts() {
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  for (const p of parts) {                        // solid particles
    const a = p.life / p.max;
    if (p.k === 'dot') { ctx.globalAlpha = Math.min(1, a * 2); ctx.fillStyle = p.color; ctx.fillRect(p.x - p.w / 2, p.y - p.w / 2, p.w, p.w); }
    else if (p.k === 'px') {                      // pixel square: it shrinks and blinks out, it never fades
      if (a < 0.3 && ((G.time * 30 + p.seed) | 0) % 2) continue;
      const s = Math.max(1, Math.round(p.s * Math.min(1, a * 2.5))) * PX;
      ctx.globalAlpha = 1; ctx.fillStyle = p.color; ctx.fillRect(snap(p.x), snap(p.y), s, s);
    }
    else if (p.k === 'dust') { ctx.globalAlpha = a * 0.22; ctx.fillStyle = 'rgb(' + p.color + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + (1 - a) * 1.6), 0, TAU); ctx.fill(); }
  }
  ctx.globalCompositeOperation = 'lighter';
  for (const p of parts) {                        // glowing particles
    const a = p.life / p.max;
    if (p.k === 'spark') { ctx.globalAlpha = a; ctx.strokeStyle = p.color; ctx.lineWidth = p.w; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); ctx.stroke(); }
    else if (p.k === 'mote') { ctx.globalAlpha = a; ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.w * (0.5 + a * 0.5), 0, TAU); ctx.fill(); }
    else if (p.k === 'ring') { ctx.globalAlpha = a; ctx.strokeStyle = 'rgb(' + p.color + ')'; ctx.lineWidth = p.w * a + 0.5; ctx.beginPath(); ctx.arc(p.x, p.y, lerp(p.r0, p.r1, easeOut(1 - a)), 0, TAU); ctx.stroke(); }
    else if (p.k === 'line') {
      const q = 1 - a, len = p.len * (0.35 + 0.65 * Math.min(1, q * 4)), w = p.w * a * 2 + 0.3;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ang); ctx.globalAlpha = Math.min(1, a * 1.6); ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.moveTo(-len / 2, 0); ctx.lineTo(0, -w); ctx.lineTo(len / 2, 0); ctx.lineTo(0, w); ctx.closePath(); ctx.fill(); ctx.restore();
    }
  }
  ctx.globalCompositeOperation = 'source-over';
  for (const p of parts) {                        // damage numbers
    if (p.k !== 'text') continue;
    ctx.globalAlpha = Math.min(1, p.life / p.max * 2.2);
    ctx.font = `700 ${p.size}px ${F_DISPLAY}`;
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(4,4,8,0.85)'; ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = p.color; ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}

function crescentPath(a0, a1, R, thick) {         // moon-shaped blade trail between two angles
  const n = 16; ctx.beginPath();
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, x = Math.cos(a) * R, y = Math.sin(a) * R; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
  for (let i = n; i >= 0; i--) { const u = i / n, a = a0 + (a1 - a0) * u, r = R - thick * Math.sin(Math.PI * u); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  ctx.closePath();
}
function drawSlashes() {
  ctx.globalCompositeOperation = 'lighter';
  for (const s of slashes) {
    if (s.t < 0) continue;
    const o = s.owner, q = s.t / s.life, alpha = 1 - q * q, c = s.color;
    ctx.save(); ctx.translate(o.x + o.w / 2 + s.face * (s.ox || 0), o.y + o.h + (s.oy || 0)); ctx.scale(s.face, 1);
    if (s.kind === 'trail') {                    // Theron's white sword trail: a soft glow, the crescent, a bright cutting edge
      const head = Math.min(1, 0.25 + q * 4.2), tail = clamp(q * 1.6 - 0.45, 0, 0.94);
      const b0 = lerp(s.a0, s.a1, tail), b1 = lerp(s.a0, s.a1, head);
      if (s.flat) ctx.scale(1, 0.32);
      let gr = ctx.createRadialGradient(0, 0, Math.max(1, s.R - s.thick * 1.6), 0, 0, s.R + 8);
      gr.addColorStop(0, rgb(c[0], c[1], c[2], 0)); gr.addColorStop(0.75, rgb(170, 150, 255, 0.09 * alpha)); gr.addColorStop(1, rgb(c[0], c[1], c[2], 0));
      ctx.fillStyle = gr; crescentPath(b0, b1, s.R + 6, s.thick * 1.6); ctx.fill();
      gr = ctx.createRadialGradient(0, 0, Math.max(1, s.R - s.thick), 0, 0, s.R);
      gr.addColorStop(0, rgb(c[0], c[1], c[2], 0)); gr.addColorStop(0.6, rgb(c[0], c[1], c[2], 0.2 * alpha)); gr.addColorStop(1, rgb(255, 255, 255, 0.7 * alpha));
      ctx.fillStyle = gr; crescentPath(b0, b1, s.R, s.thick); ctx.fill();
      ctx.strokeStyle = rgb(255, 255, 255, 0.85 * alpha); ctx.lineWidth = 1.1; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, s.R, lerp(b0, b1, 0.3), b1, b1 < b0); ctx.stroke();
    } else if (s.kind === 'streak') {            // a white line falling with him (the plunge)
      const len = s.R, gr = ctx.createLinearGradient(0, -len, 0, 0);
      gr.addColorStop(0, rgb(c[0], c[1], c[2], 0)); gr.addColorStop(1, rgb(255, 255, 255, 0.8 * alpha));
      ctx.fillStyle = gr; ctx.fillRect(-2, -len, 4, len); ctx.fillStyle = rgb(c[0], c[1], c[2], 0.25 * alpha); ctx.fillRect(-7, -len * 0.7, 14, len * 0.7);
    } else if (s.kind === 'thrust') {
      const len = s.R * (0.45 + 0.55 * Math.min(1, q * 5));
      const gr = ctx.createLinearGradient(0, 0, len, 0);
      gr.addColorStop(0, rgb(c[0], c[1], c[2], 0)); gr.addColorStop(0.6, rgb(c[0], c[1], c[2], 0.6 * alpha)); gr.addColorStop(1, rgb(255, 255, 255, alpha));
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(0, -1); ctx.lineTo(len * 0.7, -9 * alpha - 2); ctx.lineTo(len, 0); ctx.lineTo(len * 0.7, 9 * alpha + 2); ctx.lineTo(0, 1); ctx.closePath(); ctx.fill();
    } else {
      const head = Math.min(1, 0.3 + q * 5), tail = clamp(q * 1.7 - 0.5, 0, 0.92);
      const gr = ctx.createRadialGradient(0, 0, Math.max(1, s.R - s.thick), 0, 0, s.R);
      gr.addColorStop(0, rgb(c[0], c[1], c[2], 0)); gr.addColorStop(0.5, rgb(c[0], c[1], c[2], 0.6 * alpha)); gr.addColorStop(1, rgb(255, 255, 255, alpha));
      const b0 = lerp(s.a0, s.a1, tail), b1 = lerp(s.a0, s.a1, head);
      ctx.fillStyle = gr; crescentPath(b0, b1, s.R, s.thick); ctx.fill();
      ctx.strokeStyle = rgb(255, 255, 255, 0.9 * alpha); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, s.R, b0, b1, b1 < b0); ctx.stroke();   // bright cutting edge
    }
    ctx.restore();
  }
  ctx.globalCompositeOperation = 'source-over';
}
function drawShots() {                            // U: the flying dark orb (a code-drawn crescent if the picture is missing)
  const orb = FX_SPRITES.orb;
  if (orb.ready) {
    for (const s of shots) {
      glow(s.x, s.y, 50, '150,90,255', 0.28 + 0.08 * Math.sin(s.t * 40));
      drawSpriteAt(orb, 0, s.x - s.face * 18, s.y, s.face, SPRITE_SCALE, true);
    }
    return;
  }
  ctx.globalCompositeOperation = 'lighter';
  for (const s of shots) {
    const pulse = 1 + Math.sin(s.t * 40) * 0.06;
    ctx.save(); ctx.translate(s.x, s.y); ctx.scale(s.face, 1);
    let gr = ctx.createRadialGradient(0, 0, 2, 0, 0, 46);
    gr.addColorStop(0, 'rgba(170,120,255,0.35)'); gr.addColorStop(1, 'rgba(170,120,255,0)');
    ctx.fillStyle = gr; ctx.fillRect(-46, -46, 92, 92);
    ctx.translate(-12, 0);
    gr = ctx.createRadialGradient(0, 0, 16, 0, 0, 34 * pulse);
    gr.addColorStop(0, 'rgba(170,120,255,0)'); gr.addColorStop(0.7, 'rgba(190,150,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,1)');
    ctx.fillStyle = gr; crescentPath(-1.15, 1.15, 34 * pulse, 15); ctx.fill();
    ctx.restore();
  }
  ctx.globalCompositeOperation = 'source-over';
}
function drawGhosts() {                           // dash after-images
  ctx.globalCompositeOperation = 'lighter';
  for (const g of ghosts) {
    if (g.sprite) { ctx.globalAlpha = (g.life / g.max) * 0.3; drawSprite(SPRITES.dash, g.t, g.x, g.y, g.face); continue; }
    ctx.save(); ctx.translate(g.x, g.y); ctx.scale(g.face, 1); ctx.rotate(0.45);
    ctx.globalAlpha = (g.life / g.max) * 0.5; ctx.fillStyle = '#7b4fe0';
    ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-15, -30); ctx.quadraticCurveTo(-11, -62, 5, -67); ctx.quadraticCurveTo(14, -60, 10, -48); ctx.lineTo(12, -20); ctx.lineTo(8, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

// ---- weather ----
const rain = { drops: [], back: [], motes: [], wind: -230 };
const storm = { next: 9, flash: 0, thunderIn: 0, close: false };
function respawnDrop(d) { d.x = cam.x - 150 + Math.random() * (VIEW_W + 650); d.y = cam.y - rand(20, 280); }
function initWeather() {
  for (let i = 0; i < 230; i++) { const d = { x: 0, y: 0, sp: rand(950, 1350), len: rand(0.014, 0.024) }; respawnDrop(d); d.y = cam.y + rand(-300, VIEW_H); rain.drops.push(d); }
  const R = mulberry32(5);
  for (let i = 0; i < 150; i++) rain.back.push({ x: R() * (VIEW_W + 60), y: R() * (VIEW_H + 60), sp: 560 + R() * 260, len: 8 + R() * 8 });
  for (let i = 0; i < 44; i++) rain.motes.push({ x: R() * VIEW_W, y: R() * VIEW_H, z: 0.3 + R() * 0.9, ph: R() * TAU, s: 1 + R() * 1.6 });
}
function updateWeather(dt) {
  rain.wind = -230 + Math.sin(G.time * 0.17) * 90;
  const vx0 = cam.x - 20, vx1 = cam.x + VIEW_W + 20;
  const wet = MAP.rain !== false;                 // a map with a roof (the cave) has no rain and no storm
  if (wet) for (const d of rain.drops) {
    d.x += rain.wind * dt; d.y += d.sp * dt;
    const c = Math.floor(d.x / TILE), sy = (c >= 0 && c < COLS) ? surfTop[c] : WORLD_H;
    if (d.y >= sy) {
      if (d.x > vx0 && d.x < vx1 && sy > cam.y && sy < cam.y + VIEW_H && d.y - sy < 40 && Math.random() < 0.6) splash(d.x, sy);
      respawnDrop(d);
    } else if (d.y > cam.y + VIEW_H + 40 || d.x < cam.x - 220 || d.x > cam.x + VIEW_W + 720) respawnDrop(d);
  }
  if (wet) storm.next -= dt; else { storm.flash = 0; storm.thunderIn = 0; }
  if (storm.next <= 0) {                          // lightning, then thunder a moment later
    storm.next = rand(12, 26); storm.flash = 1;
    storm.thunderIn = rand(0.25, 1.5); storm.close = storm.thunderIn < 0.75;
  }
  if (storm.flash > 0) storm.flash = Math.max(0, storm.flash - dt * 2.4);
  if (storm.thunderIn > 0) { storm.thunderIn -= dt; if (storm.thunderIn <= 0) Sfx.thunder(storm.close); }
  if (G.mode === 'play' && !MAP.quiet) { G.bellT -= dt; if (G.bellT <= 0) { G.bellT = rand(30, 55); Sfx.farBell(); } }
  if (MAP.embers && Math.random() < dt * 12) {                      // sparks from the brazier
    const b = MAP.embers;
    addPart({ k: 'mote', x: b.x + rand(-12, 12), y: b.y + rand(-6, 6), vx: rand(-14, 10) + rain.wind * 0.05, vy: -rand(22, 60), g: -10, life: rand(0.7, 1.5), max: 1.5, color: Math.random() < 0.5 ? '#ff6a7c' : '#ffb07a', w: rand(1.2, 2.2) });
  }
}
function resetWeather() {                         // after a map change: fresh rain around the new view, no lightning left over
  storm.flash = 0; storm.thunderIn = 0; storm.next = rand(9, 20);
  for (const d of rain.drops) { respawnDrop(d); d.y = cam.y + rand(-300, VIEW_H); }
}
function drawRainBack() {                         // far rain, behind the ground
  if (MAP.rain === false) return;
  const t = G.time, W = VIEW_W + 60, H = VIEW_H + 60, wx = rain.wind * 0.55;
  ctx.strokeStyle = 'rgba(190,176,230,0.13)'; ctx.lineWidth = 1; ctx.beginPath();
  for (const d of rain.back) {
    let x = (d.x + t * wx - cam.x * 0.5) % W; if (x < 0) x += W; x -= 30;
    const y = (d.y + t * d.sp) % H - 30;
    ctx.moveTo(x, y); ctx.lineTo(x - wx / d.sp * d.len, y - d.len);
  }
  ctx.stroke();
}
function drawRainFront() {                        // near rain, in world space
  if (MAP.rain === false) return;
  ctx.strokeStyle = 'rgba(204,190,238,0.30)'; ctx.lineWidth = 1.15; ctx.beginPath();
  for (const d of rain.drops) { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - rain.wind * d.len, d.y - d.sp * d.len); }
  ctx.stroke();
}
function drawMotes() {                            // drifting ash
  const W = VIEW_W + 40, H = VIEW_H + 40, t = G.time;
  ctx.fillStyle = '#e3c9e6';
  for (const m of rain.motes) {
    let x = (m.x - cam.x * m.z * 0.6 + t * rain.wind * 0.08 * m.z + Math.sin(t * 0.7 + m.ph) * 14) % W; if (x < 0) x += W;
    let y = (m.y - cam.y * m.z * 0.3 + t * 9 * m.z + Math.cos(t * 0.5 + m.ph) * 10) % H; if (y < 0) y += H;
    ctx.globalAlpha = 0.12 + 0.22 * (0.5 + 0.5 * Math.sin(t * 1.3 + m.ph));
    ctx.fillRect(x - 20, y - 20, m.s, m.s);
  }
  ctx.globalAlpha = 1;
}
