'use strict';
// ---------------------------------------------------------------------
// 9. DRAWING
// ---------------------------------------------------------------------
function setFont(weight, size, family, spacing, g) {
  g = g || ctx;
  g.font = `${weight} ${size}px ${family}`;
  if ('letterSpacing' in g) g.letterSpacing = (spacing || 0.01) + 'px';   // never exactly 0: at 0 the pixel font joins "fi" into one sign that reads like "A"
}
// ---- the map picture ----
function drawFogBand(y, alpha, par, speed, cx) {
  const off = (((cx * par + G.time * speed) % FOG_W) + FOG_W) % FOG_W;
  ctx.globalAlpha = alpha;
  for (let x = -off; x < VIEW_W; x += FOG_W) ctx.drawImage(ART.fog, x, y);
  ctx.globalAlpha = 1;
}
function drawMap(cx, cy) {                         // the picture, plus a little life on top of it
  const T = G.time;
  ctx.fillStyle = '#07040c'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (!ART.sky) {
    setFont(600, 17, F_DISPLAY, 3); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#b79cf2';
    ctx.fillText(mapState === 'missing' ? 'MAP PICTURE NOT FOUND: ' + MAP.src.toUpperCase() : 'LOADING THE MAP', VIEW_W / 2, VIEW_H / 2 - 150);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    return;
  }
  ctx.imageSmoothingEnabled = G.zoom < 1.001;               // zoomed in: big sharp pixels, no blur
  ctx.drawImage(ART.sky, 0, 0, VIEW_W, MAP.drawH);          // the far background does not move: sky, moon, cathedral
  const m = MAP.moon;                                       // (a map under the ground has no moon)
  if (m) glow(m.x, m.y, m.r * 2.6, '255,60,90', 0.09 + 0.04 * Math.sin(T * 0.8));
  if (m && G.eclipse > 0.01) drawEclipse(m, G.eclipse);
  ctx.save(); ctx.translate(-cx, -cy);
  for (const L of ART.layers)                               // the near pictures move with Alexander
    if (L && L.x - cx < VIEW_W && L.x + L.w - cx > 0) ctx.drawImage(L.canvas, L.x, L.y, L.w, L.h);
  ctx.imageSmoothingEnabled = true;
  for (const [x, y, r, col, a] of MAP.lights)       // candles and brazier flicker
    glow(x, y, r * (0.92 + 0.08 * Math.sin(T * 9 + x)), col, a * (0.78 + 0.22 * Math.sin(T * 13 + x * 0.7) * Math.sin(T * 5.3 + y)));
  ctx.restore();
  if (storm.flash > 0 && !G.reduced) {            // lightning lights the whole scene for a moment
    const f = storm.flash * (0.65 + 0.35 * Math.sin(T * 55));
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(150,130,220,${0.16 * f})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H); ctx.globalCompositeOperation = 'source-over';
  }
  drawRainBack();
}
function drawDebug() {                            // G: show the collision on top of the picture
  const snap = v => Math.round(v / TILE) * TILE;
  ctx.fillStyle = 'rgba(255,60,80,0.28)';
  for (const [x0, x1, y] of MAP.floors) ctx.fillRect(snap(x0), snap(y), snap(x1) - snap(x0), WORLD_H - snap(y));
  ctx.strokeStyle = '#ffd84a'; ctx.fillStyle = '#ffd84a'; ctx.lineWidth = 2; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  setFont(600, 13, F_BODY, 0);
  for (const [x0, x1, y] of MAP.platforms) {
    ctx.beginPath(); ctx.moveTo(snap(x0), snap(y)); ctx.lineTo(snap(x1), snap(y)); ctx.stroke();
    ctx.fillText(`x ${x0} to ${x1}, y ${y}`, snap(x0), snap(y) - 6);
  }
  ctx.fillText('ground y ' + MAP.ground, 8, snap(MAP.ground) + 16);
  ctx.strokeStyle = ctx.fillStyle = '#5dff9a'; ctx.lineWidth = 2;      // green: the way to the next map
  for (const ex of MAP.exits || []) {
    ctx.beginPath(); ctx.moveTo(ex.x, ex.feet + 8); ctx.lineTo(ex.x, ex.feet - 150); ctx.stroke();
    ctx.fillText('to ' + ex.to, ex.x - 54, ex.feet - 156);
  }
  ctx.lineWidth = 1; ctx.strokeStyle = '#66ccff'; ctx.strokeRect(player.x, player.y, player.w, player.h);
  ctx.strokeStyle = '#ff6666'; for (const e of enemies) if (!e.dead) ctx.strokeRect(e.x, e.y, e.w, e.h);
}
function drawExitHints() {                        // small arrows that show the way to the next map, when Alexander is near
  const sealed = foesLeft() > 0;
  G.sealNear = 0;
  for (const ex of MAP.exits || []) {
    if (ex.hint === false) continue;
    const near = clamp(1 - (ex.x - pcx()) / 560, 0, 1) * clamp(1 - Math.abs(pfeet() - ex.feet) / 260, 0, 1);
    if (sealed) { drawExitSeal(ex, near); continue; }
    if (near <= 0.02 || G.travel) continue;
    const x0 = Math.min(ex.x + 4, (MAP.w || WORLD_W) - 46), y0 = ex.feet - 52;
    for (let i = 0; i < 3; i++) {                 // three > that light up one after the other
      const a = near * (0.25 + 0.6 * Math.max(0, Math.sin(G.time * 5 - i * 0.9)));
      ctx.fillStyle = `rgba(240,225,255,${a})`;
      for (let k = 0; k < 4; k++) { ctx.fillRect(x0 + i * 13 + k * 2, y0 - 8 + k * 2, 3, 3); ctx.fillRect(x0 + i * 13 + k * 2, y0 + 6 - k * 2, 3, 3); }
    }
  }
}
function drawExitSeal(ex, near) {                 // the way is sealed: a wall of red runes, and how many enemies are left
  const T = G.time, x = Math.round(Math.min(ex.x + 14, (MAP.w || WORLD_W) - 24) / 2) * 2, foot = ex.feet;
  const a = 0.55 + 0.45 * near;
  for (let i = 0; i < 9; i++) {                   // runes stacked one above the other, flickering
    const y = foot - 12 - i * 14, f = 0.5 + 0.5 * Math.sin(T * 4 + i * 1.7);
    ctx.globalAlpha = a * (0.45 + 0.55 * f) * (1 - i / 11);
    ctx.fillStyle = i % 2 ? '#d23a45' : '#9e1c2b';
    ctx.fillRect(x - 4, y - 4, 8, 2); ctx.fillRect(x - 2, y - 8, 4, 10); ctx.fillRect(x + (i % 2 ? 2 : -4), y - 8, 2, 2);
  }
  ctx.globalAlpha = a * 0.5; ctx.fillStyle = '#ff6070'; ctx.fillRect(x - 1, foot - 132, 2, 130);
  ctx.globalAlpha = 1;
  G.sealNear = Math.max(G.sealNear || 0, near);   // the HUD shows the message (js/08d-hud.js)
}
function drawShadow(o) {                          // a soft dark spot under the feet
  if (!o.onGround) return;
  ctx.fillStyle = 'rgba(4,2,8,0.42)'; ctx.beginPath(); ctx.ellipse(o.x + o.w / 2, o.y + o.h + 1, o.w * 0.75, 3.5, 0, 0, TAU); ctx.fill();
}

// ---- decoration ----
function glow(x, y, r, color, a) {
  ctx.globalCompositeOperation = 'lighter';
  const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${color},${a})`); gr.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.globalCompositeOperation = 'source-over';
}
function drawShrine(s) {                          // checkpoint: a stone with a moon on top
  const x = s.x, y = s.y, pulse = 0.75 + 0.25 * Math.sin(G.time * 3);
  ctx.fillStyle = '#262936'; ctx.fillRect(x - 17, y - 8, 34, 8); ctx.fillRect(x - 12, y - 16, 24, 8);
  ctx.fillStyle = s.lit ? '#3a3552' : '#2b2e3c'; ctx.beginPath(); ctx.moveTo(x - 7, y - 16); ctx.lineTo(x - 5, y - 70); ctx.lineTo(x + 5, y - 70); ctx.lineTo(x + 7, y - 16); ctx.fill();
  ctx.fillStyle = 'rgba(150,162,200,0.4)'; ctx.fillRect(x + 4, y - 68, 2, 52); ctx.fillRect(x - 17, y - 8, 34, 1.2);
  if (s.lit) glow(x, y - 86, 80, '170,130,255', 0.45 * pulse);
  ctx.fillStyle = s.lit ? '#efe6ff' : '#3a3d4c';
  ctx.beginPath(); ctx.arc(x, y - 86, 13, 0.6, TAU - 0.6); ctx.arc(x + 5, y - 86, 10.5, TAU - 0.9, 0.9, true); ctx.closePath(); ctx.fill();
}

// ---- Alexander: his sprite animation, or a code-drawn figure if a picture is missing ----
function drawAlexander() {
  if (player.hidden) return;                      // not arrived yet (js/08e-intro.js)
  const p = player, cx = pcx(), fy = pfeet(), T = G.time, st = p.state, t = p.t;
  if (p.blink > 0 && Math.floor(T * 28) % 2 === 0) ctx.globalAlpha = 0.4;
  if (p.alpha !== undefined && p.alpha < 1) ctx.globalAlpha *= p.alpha;   // Alex fades into the dark during his ultimate
  const sp = SPRITES[p.anim];
  if (sp && sp.ready) {
    drawSprite(sp, p.animT, cx, fy, p.face);
    if (p.flash > 0) {                            // white flash when he is hit
      ctx.globalCompositeOperation = 'lighter'; drawSprite(sp, p.animT, cx, fy, p.face); drawSprite(sp, p.animT, cx, fy, p.face); ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = 1;
    return;
  }

  // pose
  const run = clamp(Math.abs(p.vx) / CFG.runSpeed, 0, 1);
  let lean = 0, crouch = 0, legs = 0, sword = 1.15, reach = 0, back = 0.08, up = 0, shine = 0, cast = 0;
  if (st === 'normal') {
    if (p.onGround) {
      if (run > 0.15) { lean = 0.13 * run; legs = Math.sin(p.runPhase) * 0.75 * run; sword = 2.25 + Math.sin(p.runPhase * 2) * 0.06; back = 0.65 * run; crouch = Math.abs(Math.sin(p.runPhase)) * 1.5; }
      else { sword = 1.15 + Math.sin(T * 1.6) * 0.03; crouch = 0.8 + Math.sin(T * 1.6) * 0.8; back = 0.08 + Math.sin(T * 1.1) * 0.05; }
    } else { lean = 0.08; legs = p.vy < 0 ? 0.55 : -0.35; sword = p.vy < 0 ? 2.1 : 0.5; back = 0.3 * run; up = clamp(p.vy / 700, -0.4, 1); }
  } else if (st === 'attack') {
    const a = p.atk, q = clamp((t - a.a0 * 0.3) / (a.a1 - a.a0 * 0.3), 0, 1);
    sword = lerp(a.arc[0], a.arc[1], easeOut(q)); lean = 0.18; reach = 5; crouch = 2; back = 0.4; shine = 1;
  } else if (st === 'heavy') {
    if (t < HEAVY.a0) { const q = t / HEAVY.a0; sword = lerp(1.15, -2.6, easeOut(q)); lean = -0.14 * q; crouch = 5 * q; shine = q; }
    else { const q = clamp((t - HEAVY.a0) / 0.07, 0, 1); sword = lerp(-2.6, 0.04, q); lean = 0.34; reach = 11; crouch = 4; back = 0.8; shine = 1; }
  } else if (st === 'plunge') { sword = Math.PI / 2; reach = 3; legs = 0.4; up = p.phase === 1 ? 1 : 0.2; shine = 1; if (p.phase === 2) { crouch = 9; up = 0; } }
  else if (st === 'dash') { lean = 0.5; sword = 2.6; back = 1; legs = 0.8; }
  else if (st === 'cast1') { sword = 2.4; lean = 0.1; cast = 1; back = 0.3; }
  else if (st === 'cast2') { cast = 2; if (p.fired) { sword = -1.35; up = 0.6; } else { sword = 1.5; crouch = 7; } shine = 1; }
  else if (st === 'ult') { sword = -Math.PI / 2; cast = 2; shine = 1; up = 0.5 + Math.sin(T * 22) * 0.2; back = 0.3; }
  else if (st === 'hurt') { lean = -0.35; sword = 2.4; legs = -0.3; }
  else if (st === 'dead') { lean = -1.45 * easeOut(clamp(t / 0.5, 0, 1)); sword = 2.7; }

  const white = p.flash > 0;
  const C = c => white ? '#ffffff' : c;
  ctx.save(); ctx.translate(cx, fy); ctx.scale(p.face * p.h / 62, p.h / 62); ctx.rotate(lean);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const wob = Math.sin(T * 3.2 + p.x * 0.02) * 2;

  // cloak (behind the body) - purple
  const tx = -10 - back * 20, ty = -10 - up * 18 - back * 8 + crouch;
  ctx.fillStyle = C('#24113f'); ctx.beginPath();
  ctx.moveTo(5, -49 + crouch); ctx.lineTo(-5, -50 + crouch);
  ctx.quadraticCurveTo(-13 - back * 8, -36 - up * 4 + crouch, tx + wob, ty);
  ctx.lineTo(tx + 5, ty - 6); ctx.lineTo(tx + 8 + wob, ty + 3); ctx.lineTo(tx + 12, ty - 7); ctx.lineTo(4 - back * 4, -14 - up * 6 + crouch);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = C('rgba(150,105,240,0.5)'); ctx.lineWidth = 1; ctx.beginPath();
  ctx.moveTo(-5, -50 + crouch); ctx.quadraticCurveTo(-13 - back * 8, -36 - up * 4 + crouch, tx + wob, ty); ctx.stroke();

  // legs
  for (const k of [-1, 1]) {
    const s = legs * k, fx = k * 3.5 + s * 13, lift = Math.max(0, -s) * 6;
    ctx.strokeStyle = C('#110e19'); ctx.lineWidth = 5.5; ctx.beginPath();
    ctx.moveTo(0, -27 + crouch); ctx.lineTo(fx / 2 + 3, (-27 + crouch - lift) / 2 - 1); ctx.lineTo(fx, -lift - 1); ctx.stroke();
    ctx.strokeStyle = C('#0a0810'); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(fx, -lift - 1.5); ctx.lineTo(fx + 5, -lift - 1.5); ctx.stroke();
  }

  ctx.translate(0, crouch);
  // tunic
  ctx.fillStyle = C('#4b2591'); ctx.beginPath(); ctx.moveTo(-7, -49); ctx.lineTo(7, -49); ctx.lineTo(8, -31); ctx.lineTo(9, -19); ctx.lineTo(-8, -19); ctx.lineTo(-8, -31); ctx.closePath(); ctx.fill();
  if (!white) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(-8, -49, 8, 30);
    ctx.fillStyle = '#0d0b14'; ctx.fillRect(-8, -32, 17, 3);
    ctx.fillStyle = '#9a8552'; ctx.fillRect(2, -32.5, 3.4, 4);
    ctx.strokeStyle = 'rgba(190,160,255,0.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(7, -49); ctx.lineTo(8, -31); ctx.lineTo(9, -19); ctx.stroke();
  }
  // mantle + hood
  ctx.fillStyle = C('#341a68'); ctx.beginPath(); ctx.moveTo(-9, -51); ctx.lineTo(9, -51); ctx.lineTo(11, -43); ctx.lineTo(0, -40); ctx.lineTo(-10, -43); ctx.closePath(); ctx.fill();
  ctx.fillStyle = C('#2c1557'); ctx.beginPath(); ctx.moveTo(-8, -63); ctx.lineTo(-15 - back * 6, -58 - up * 4); ctx.lineTo(-8, -54); ctx.closePath(); ctx.fill();
  ctx.fillStyle = C('#3d1e78'); ctx.beginPath(); ctx.moveTo(-8, -50); ctx.bezierCurveTo(-11, -62, -4, -69, 3, -68); ctx.bezierCurveTo(9, -67, 11, -60, 9, -56); ctx.lineTo(7, -50); ctx.closePath(); ctx.fill();
  if (!white) {
    ctx.fillStyle = '#0b0911'; ctx.beginPath(); ctx.ellipse(5, -58, 3.6, 5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#d8d0c4'; ctx.beginPath(); ctx.ellipse(5.8, -56.4, 2.5, 3.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#0b0911'; ctx.fillRect(4, -59.6, 5, 1.6);
    ctx.fillStyle = '#cfa8ff'; ctx.fillRect(6.4, -59.4, 1.9, 1.2);
    ctx.strokeStyle = 'rgba(170,130,255,0.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-4, -67); ctx.bezierCurveTo(1, -69.5, 9, -67, 10.5, -60); ctx.stroke();
  }
  // off hand (casting)
  if (cast === 1) {
    ctx.strokeStyle = C('#3d1e78'); ctx.lineWidth = 4.4; ctx.beginPath(); ctx.moveTo(-1, -45); ctx.lineTo(14, -43); ctx.stroke();
    glow(18, -43, 22, '190,150,255', 0.8);
  } else if (cast === 2) {
    ctx.strokeStyle = C('#3d1e78'); ctx.lineWidth = 4.4; ctx.beginPath(); ctx.moveTo(-2, -45); ctx.lineTo(-10, p.fired || st === 'ult' ? -58 : -38); ctx.stroke();
  }
  // sword arm + sword
  const dx = Math.cos(sword), dy = Math.sin(sword), sx = 3, sy = -45, hx = sx + dx * (9 + reach), hy = sy + dy * (9 + reach);
  ctx.strokeStyle = C('#3d1e78'); ctx.lineWidth = 4.6; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(hx, hy); ctx.stroke();
  if (shine > 0 && !white) { ctx.strokeStyle = `rgba(170,120,255,${0.35 * shine})`; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(hx + dx * 4, hy + dy * 4); ctx.lineTo(hx + dx * 42, hy + dy * 42); ctx.stroke(); }
  ctx.strokeStyle = C('#dfe3ee'); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(hx + dx * 2, hy + dy * 2); ctx.lineTo(hx + dx * 42, hy + dy * 42); ctx.stroke();
  ctx.strokeStyle = C('#ffffff'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(hx + dx * 4, hy + dy * 4); ctx.lineTo(hx + dx * 40, hy + dy * 40); ctx.stroke();
  ctx.strokeStyle = C('#9a8552'); ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(hx - dy * 5, hy + dx * 5); ctx.lineTo(hx + dy * 5, hy - dx * 5); ctx.stroke();
  ctx.fillStyle = C('#15101f'); ctx.beginPath(); ctx.arc(hx, hy, 2.5, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;

}

// ---- enemies: their sprite animation, or a code-drawn figure if a picture is missing ----
function drawEmoteBubble() {                      // X: the words over Alexander's head, written letter by letter
  const p = player;
  if (p.state !== 'emote') return;
  const t = p.t, text = p.emoteLine || HERO.emoteText || EMOTE.text, n = clamp(Math.floor((t - 0.1) / 0.06), 0, text.length);
  const a = clamp(t / 0.12, 0, 1) * clamp((EMOTE.time - t) / 0.15, 0, 1);
  if (a <= 0.01) return;
  setFont(600, 11, F_BODY, 0.5); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const w = Math.ceil(ctx.measureText(text).width) + 16, h = 21;
  const x = Math.round(clamp(pcx() - w / 2, G.viewX0 + 4, G.viewX1 - w - 4)), y = Math.round(Math.max(p.y - 32 - h, G.viewY0 + 4));   // always fully on screen, also at the ends of the map
  const mid = Math.round(clamp(pcx(), x + 9, x + w - 9));
  const plate = (px, py, pw, ph, col) => { ctx.fillStyle = col; ctx.fillRect(px + 2, py, pw - 4, ph); ctx.fillRect(px, py + 2, pw, ph - 4); ctx.fillRect(px + 1, py + 1, pw - 2, ph - 2); };   // a box with cut corners
  ctx.globalAlpha = a;
  plate(x - 1, y - 1, w + 2, h + 2, '#d9d2c2'); plate(x, y, w, h, '#0d0b16');
  for (let i = 0; i < 4; i++) {                    // the little tail that points at him
    ctx.fillStyle = '#d9d2c2'; ctx.fillRect(mid - 5 + i, y + h + i, 10 - 2 * i, 1);
    if (i < 3) { ctx.fillStyle = '#0d0b16'; ctx.fillRect(mid - 4 + i, y + h - 1 + i, 8 - 2 * i, 1); }
  }
  ctx.fillStyle = '#ece5d6'; ctx.fillText(text.slice(0, n), x + 8, y + h / 2 + 0.5);
  ctx.globalAlpha = 1; ctx.textBaseline = 'alphabetic';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
}
function drawEnemyHp(e) {                         // small health bar after a hit: pixel bar, dark rim, lit top row
  if (e.dead || e.showHp <= 0) return;
  const w = Math.round(20 * e.d.scale) * 2, x = Math.round((e.x + e.w / 2 - w / 2) / 2) * 2, y = Math.round((e.y - 16) / 2) * 2;
  const f = Math.round(w * clamp(e.hp / (e.maxHp || e.d.hp), 0, 1) / 2) * 2;
  ctx.globalAlpha = Math.min(1, e.showHp);
  ctx.fillStyle = '#0a0710'; ctx.fillRect(x - 2, y - 2, w + 4, 8); ctx.fillRect(x - 4, y, w + 8, 4);   // rim with cut corners
  ctx.fillStyle = '#2a1018'; ctx.fillRect(x, y, w, 4);
  if (f > 0) { ctx.fillStyle = '#9e1c2b'; ctx.fillRect(x, y, f, 4); ctx.fillStyle = '#d23a45'; ctx.fillRect(x, y, f, 2); }
  ctx.globalAlpha = 1;
}
function drawEnemy(e) {
  if (e.boss) { drawBoss(e); return; }            // ORIOS (js/07c-boss.js)
  const d = e.d, sp = enemySprite(e, e.dead ? 'dead' : e.anim);
  if (!sp) { drawEnemyByCode(e); return; }
  const cx = e.x + e.w / 2, fy = e.y + e.h, k = d.spriteScale || 1;
  let alpha = 1;
  if (e.dead) { alpha = clamp((d.deathTime + 0.6 - e.deadT) / 0.5, 0, 1); if (alpha <= 0) return; }   // the death animation plays, then the body fades
  else if (e.born > 0) alpha = 1 - e.born / 0.7;
  const f = spriteFrame(sp, e.dead ? e.deadT : e.animT);
  ctx.globalAlpha = alpha;
  drawSpriteAt(sp, f, cx, fy, e.face, k, false);
  if (e.flash > 0) {                              // white flash when hit
    ctx.globalCompositeOperation = 'lighter'; drawSpriteAt(sp, f, cx, fy, e.face, k, false); drawSpriteAt(sp, f, cx, fy, e.face, k, false); ctx.globalCompositeOperation = 'source-over';
  }
  ctx.globalAlpha = 1;
  if (!e.dead && e.state === 'windup' && !vfxReady('warn')) {   // red glint = an attack is coming (only if the pixel star of js/06b-vfx.js is missing)
    const q = clamp(e.t / d.windup, 0, 1);
    if (q > 0.25) {
      const gx = cx + e.face * e.w * 0.2, gy = e.y - 12, r = 6 + 10 * Math.abs(Math.sin(q * 9));
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,90,100,0.95)';
      ctx.beginPath(); ctx.moveTo(gx - r, gy); ctx.lineTo(gx, gy - 1.8); ctx.lineTo(gx + r, gy); ctx.lineTo(gx, gy + 1.8); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(gx, gy - r); ctx.lineTo(gx + 1.8, gy); ctx.lineTo(gx, gy + r); ctx.lineTo(gx - 1.8, gy); ctx.closePath(); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  drawEnemyHp(e);
}
function drawEnemyByCode(e) {                     // simple figure, only used if the enemy pictures are missing
  const d = e.d, big = d.armor, T = G.time;
  let alpha = 1;
  if (e.dead) { alpha = 1 - e.deadT / 0.55; if (alpha <= 0) return; }
  else if (e.born > 0) alpha = 1 - e.born / 0.7;
  const cx = e.x + e.w / 2, fy = e.y + e.h, white = e.flash > 0;
  const C = c => white ? '#ffffff' : c;
  const legs = Math.sin(e.walk) * 0.5 * clamp(Math.abs(e.vx) / 50, 0, 1);
  let lean = 0.2, arm = 1.05, eye = 0.5, warn = 0;
  if (e.state === 'windup') { const q = clamp(e.t / d.windup, 0, 1); arm = lerp(1.05, -2.35, easeOut(q)) + (q > 0.5 ? Math.sin(T * 70) * 0.05 : 0); lean = 0.2 - 0.3 * q; eye = 1; warn = q; }
  else if (e.state === 'attack') { const q = clamp(e.t / d.active, 0, 1); arm = lerp(-2.35, 1.1, easeOut(q)); lean = 0.44; eye = 1; }
  else if (e.state === 'stun') { lean = -0.28; arm = 2.1; eye = 0.2; }
  else if (e.state === 'chase') eye = 0.8;
  if (e.dead) lean = -0.6 * (1 - alpha);

  ctx.save(); ctx.translate(cx, fy + (e.dead ? (1 - alpha) * 8 : 0)); ctx.scale(e.face * d.scale, d.scale); ctx.globalAlpha = alpha; ctx.rotate(lean);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const k of [-1, 1]) {
    const fx = k * 4 + legs * k * 11;
    ctx.strokeStyle = C('#0d0e13'); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(fx / 2 + 2, -12); ctx.lineTo(fx, -1); ctx.stroke();
  }
  ctx.fillStyle = C(big ? '#1a1b24' : '#15161d'); ctx.beginPath();                               // ragged body
  ctx.moveTo(-9, -44); ctx.lineTo(8, -47); ctx.lineTo(11, -24); ctx.lineTo(9, -8); ctx.lineTo(5, -14); ctx.lineTo(1, -6); ctx.lineTo(-4, -13); ctx.lineTo(-9, -7); ctx.lineTo(-12, -26); ctx.closePath(); ctx.fill();
  if (!white) { ctx.strokeStyle = 'rgba(110,120,155,0.45)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-9, -44); ctx.lineTo(8, -47); ctx.stroke(); }
  if (big) {                                      // big enemy: shoulder plate + horns
    ctx.fillStyle = C('#2a2c38'); ctx.beginPath(); ctx.moveTo(-12, -47); ctx.lineTo(12, -50); ctx.lineTo(13, -40); ctx.lineTo(-11, -38); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = C('#8f8a80'); ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-1, -57); ctx.quadraticCurveTo(-7, -62, -6, -68); ctx.moveTo(9, -58); ctx.quadraticCurveTo(15, -62, 14, -68); ctx.stroke();
  }
  ctx.fillStyle = C('#1b1c25'); ctx.beginPath(); ctx.arc(4, -51, 8, 0, TAU); ctx.fill();           // hood
  ctx.fillStyle = C('#b9b3a6'); ctx.beginPath(); ctx.ellipse(7, -50, 4.4, 6, 0.15, 0, TAU); ctx.fill();   // bone mask
  if (!white) {
    ctx.fillStyle = '#0a0a0e'; ctx.fillRect(7.2, -53.2, 3.2, 2.6); ctx.fillRect(7, -46.4, 3.4, 1);
    ctx.fillStyle = `rgba(255,60,70,${eye})`; ctx.fillRect(8, -52.6, 1.8, 1.5);
    if (eye > 0.7) glow(9, -52, 9, '255,50,60', 0.5);
  }
  const sx = 4, sy = -41, dx = Math.cos(arm), dy = Math.sin(arm), hx = sx + dx * 10, hy = sy + dy * 10, L = big ? 40 : 34;
  ctx.strokeStyle = C('#101117'); ctx.lineWidth = 4.2; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(hx, hy); ctx.stroke();
  ctx.strokeStyle = C(big ? '#6d6f7c' : '#7a6f66'); ctx.lineWidth = big ? 5 : 2.8; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + dx * L, hy + dy * L); ctx.stroke();
  if (warn > 0.3) {                               // red glint = an attack is coming
    const gx = hx + dx * L, gy = hy + dy * L, r = 5 + 9 * Math.abs(Math.sin(warn * 9));
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,90,100,0.9)';
    ctx.beginPath(); ctx.moveTo(gx - r, gy); ctx.lineTo(gx, gy - 1.6); ctx.lineTo(gx + r, gy); ctx.lineTo(gx, gy + 1.6); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(gx, gy - r); ctx.lineTo(gx + 1.6, gy); ctx.lineTo(gx, gy + r); ctx.lineTo(gx - 1.6, gy); ctx.closePath(); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  drawEnemyHp(e);
}

// ---- HUD ----
function slantBar(x, y, w, h, k) { ctx.beginPath(); ctx.moveTo(x + k, y); ctx.lineTo(x + w + k, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath(); }
function octagon(x, y, s, c) { ctx.beginPath(); ctx.moveTo(x + c, y); ctx.lineTo(x + s - c, y); ctx.lineTo(x + s, y + c); ctx.lineTo(x + s, y + s - c); ctx.lineTo(x + s - c, y + s); ctx.lineTo(x + c, y + s); ctx.lineTo(x, y + s - c); ctx.lineTo(x, y + c); ctx.closePath(); }
function drawIcon(kind, cx, cy, col) {
  ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (kind === 'dash') { ctx.lineWidth = 2.6; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(cx - 12 + i * 8, cy - 8); ctx.lineTo(cx - 4 + i * 8, cy); ctx.lineTo(cx - 12 + i * 8, cy + 8); ctx.stroke(); } }
  else if (kind === 'edge') { ctx.beginPath(); ctx.arc(cx - 4, cy, 14, -1.15, 1.15); ctx.arc(cx - 11, cy, 13.5, 0.9, -0.9, true); ctx.closePath(); ctx.fill(); }
  else if (kind === 'step') {                     // Alex, L: a blade and the streak behind it
    ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(cx - 14, cy + 9); ctx.lineTo(cx + 13, cy - 8); ctx.stroke();
    ctx.lineWidth = 1.6; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(cx - 15, cy - 4 + i * 6); ctx.lineTo(cx - 4, cy - 4 + i * 6); ctx.stroke(); }
  }
  else if (kind === 'lance') {                    // Alex, U: a spear
    ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(cx - 14, cy + 10); ctx.lineTo(cx + 8, cy - 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 15, cy - 11); ctx.lineTo(cx + 3, cy - 7); ctx.lineTo(cx + 11, cy + 1); ctx.closePath(); ctx.fill();
  }
  else if (kind === 'guard') {                    // Alex, I: two crossed blades
    ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(cx - 12, cy + 12); ctx.lineTo(cx + 12, cy - 12); ctx.moveTo(cx + 12, cy + 12); ctx.lineTo(cx - 12, cy - 12); ctx.stroke();
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - 9, cy + 4); ctx.lineTo(cx - 4, cy + 9); ctx.moveTo(cx + 9, cy + 4); ctx.lineTo(cx + 4, cy + 9); ctx.stroke();
  }
  else if (kind === 'reaper') {                   // Alex, O: a crescent and three cuts
    ctx.beginPath(); ctx.arc(cx - 2, cy, 13, -1.2, 1.2); ctx.arc(cx - 9, cy, 12.5, 0.95, -0.95, true); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 1.8; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(cx - 14, cy + i * 7 - 3); ctx.lineTo(cx - 4, cy + i * 7 + 3); ctx.stroke(); }
  }
  else if (kind === 'burst') { ctx.beginPath(); ctx.arc(cx, cy, 4.6, 0, TAU); ctx.fill(); ctx.lineWidth = 2.2; for (let i = 0; i < 8; i++) { const a = i * TAU / 8; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 8.5, cy + Math.sin(a) * 8.5); ctx.lineTo(cx + Math.cos(a) * 15, cy + Math.sin(a) * 15); ctx.stroke(); } }
  else { ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(cx, cy, 13, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(cx + 2.5, cy - 1.5, 8.5, 0, TAU); ctx.fill(); }
}
function drawHUDClassic() {                       // the first HUD (HUD_STYLE = 'classic' in js/08d-hud.js brings it back)
  const p = player, T = G.time, full = p.energy >= CFG.maxEnergy;
  ctx.save(); ctx.textBaseline = 'alphabetic';
  // emblem
  const ex = 58, ey = 54;
  ctx.fillStyle = 'rgba(6,6,10,0.8)'; ctx.strokeStyle = '#8d8676'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(ex, ey - 28); ctx.lineTo(ex + 28, ey); ctx.lineTo(ex, ey + 28); ctx.lineTo(ex - 28, ey); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(141,134,118,0.4)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ex, ey - 22); ctx.lineTo(ex + 22, ey); ctx.lineTo(ex, ey + 22); ctx.lineTo(ex - 22, ey); ctx.closePath(); ctx.stroke();
  if (full) glow(ex, ey, 34, '160,110,255', 0.35 + 0.15 * Math.sin(T * 5));
  ctx.fillStyle = full ? '#e9dcff' : '#b9b2a2';
  ctx.beginPath(); ctx.arc(ex - 2, ey, 11, 0.7, TAU - 0.7); ctx.arc(ex + 3, ey, 9, TAU - 1.0, 1.0, true); ctx.closePath(); ctx.fill();
  // name
  setFont(700, 14, F_DISPLAY, 3); ctx.textAlign = 'left'; ctx.fillStyle = '#b9b2a2'; ctx.fillText(HERO.name.toUpperCase(), 100, 31);
  // health
  const hx = 98, hy = 39, hw = 320, hh = 15, k = 7;
  slantBar(hx, hy, hw, hh, k); ctx.fillStyle = 'rgba(6,6,10,0.78)'; ctx.fill();
  const gw = hw * p.hpGhost / CFG.maxHp, fw = hw * p.hp / CFG.maxHp;
  if (gw > fw + 0.5) { slantBar(hx, hy, gw, hh, k); ctx.fillStyle = 'rgba(232,223,200,0.8)'; ctx.fill(); }
  if (fw > 0.5) {
    const gr = ctx.createLinearGradient(0, hy, 0, hy + hh); gr.addColorStop(0, '#c9303f'); gr.addColorStop(1, '#6a0e1a');
    slantBar(hx, hy, fw, hh, k); ctx.fillStyle = gr; ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(hx + k, hy + 1.5, Math.max(0, fw - 4), 2);
    if (p.hp / CFG.maxHp < 0.3) { slantBar(hx, hy, fw, hh, k); ctx.fillStyle = `rgba(255,200,200,${0.25 + 0.25 * Math.sin(T * 9)})`; ctx.fill(); }
  }
  slantBar(hx, hy, hw, hh, k); ctx.strokeStyle = '#8d8676'; ctx.lineWidth = 1.2; ctx.stroke();
  setFont(600, 15, F_BODY, 0); ctx.fillStyle = '#d9d2c2'; ctx.fillText(String(Math.ceil(p.hp)), hx + hw + 18, hy + 13);
  // energy
  const qx = 98, qy = 61, qw = 250, qh = 8, qk = 4, ew = qw * p.energy / CFG.maxEnergy;
  slantBar(qx, qy, qw, qh, qk); ctx.fillStyle = 'rgba(6,6,10,0.78)'; ctx.fill();
  if (ew > 0.5) {
    const gr = ctx.createLinearGradient(qx, 0, qx + qw, 0); gr.addColorStop(0, '#4a2a9c'); gr.addColorStop(1, '#b08cff');
    slantBar(qx, qy, ew, qh, qk); ctx.fillStyle = gr; ctx.fill();
    if (full) { slantBar(qx, qy, ew, qh, qk); ctx.fillStyle = `rgba(255,255,255,${0.22 + 0.22 * Math.sin(T * 6)})`; ctx.fill(); }
  }
  ctx.fillStyle = 'rgba(6,6,10,0.7)'; for (let i = 1; i < 4; i++) ctx.fillRect(qx + qw * i / 4 + qk / 2 - 0.6, qy, 1.2, qh);
  slantBar(qx, qy, qw, qh, qk); ctx.lineWidth = 1.1;
  ctx.strokeStyle = p.denyFlash > 0 ? `rgba(255,90,100,${0.5 + p.denyFlash})` : full ? '#c9a8ff' : '#6f6a5e'; ctx.stroke();
  if (full) { setFont(700, 12, F_DISPLAY, 2); ctx.fillStyle = `rgba(214,190,255,${0.7 + 0.3 * Math.sin(T * 6)})`; ctx.fillText(HERO.ultReady || 'ECLIPSE READY', qx + qw + 16, qy + 8.5); }
  else if (p.denyFlash > 0) { setFont(700, 12, F_DISPLAY, 2); ctx.fillStyle = `rgba(255,120,130,${Math.min(1, p.denyFlash * 3)})`; ctx.fillText('NOT ENOUGH ENERGY', qx + qw + 16, qy + 8.5); }

  // ability bar
  const ic = HERO.icons || ['dash', 'edge', 'burst', 'eclipse'];   // each hero has his own icons (js/05b-heroes.js)
  const slots = [
    { key: 'L', icon: ic[0], cd: p.dashCd / CFG.dashCooldown, ok: true },
    { key: 'U', icon: ic[1], cost: CFG.cost1, cd: p.cd1 / CFG.cd1, ok: p.energy >= CFG.cost1 },
    { key: 'I', icon: ic[2], cost: CFG.cost2, cd: p.cd2 / CFG.cd2, ok: p.energy >= CFG.cost2 },
    { key: 'O', icon: ic[3], cost: CFG.costUlt, cd: 0, ok: full, ult: true },
  ];
  const S = 50, gap = 18, x0 = VIEW_W / 2 - (S * 4 + gap * 3) / 2, y0 = VIEW_H - 88;
  slots.forEach((s, i) => {
    const x = x0 + i * (S + gap), ready = s.ok && s.cd <= 0;
    octagon(x, y0, S, 9); ctx.fillStyle = 'rgba(6,6,10,0.8)'; ctx.fill();
    if (s.ult && s.ok) { glow(x + S / 2, y0 + S / 2, 46, '160,110,255', 0.3 + 0.15 * Math.sin(T * 5)); }
    drawIcon(s.icon, x + S / 2, y0 + S / 2, !s.ok ? '#4c4942' : s.ult ? '#efe6ff' : '#d9d2c2');
    if (s.cd > 0) { ctx.save(); octagon(x, y0, S, 9); ctx.clip(); ctx.fillStyle = 'rgba(4,4,8,0.72)'; ctx.fillRect(x, y0 + S * (1 - clamp(s.cd, 0, 1)), S, S); ctx.restore(); }
    octagon(x, y0, S, 9); ctx.lineWidth = s.ult && s.ok ? 2 : 1.3;
    ctx.strokeStyle = !s.ok ? '#3d3a35' : s.ult ? '#c9a8ff' : ready ? '#a39c8b' : '#6f6a5e'; ctx.stroke();
    setFont(700, 16, F_DISPLAY, 0); ctx.textAlign = 'center'; ctx.fillStyle = s.ok ? '#d9d2c2' : '#6f6a5e'; ctx.fillText(s.key, x + S / 2, y0 + S + 19);
    if (s.cost) { setFont(600, 13, F_BODY, 0); ctx.textAlign = 'right'; ctx.fillStyle = s.ok ? '#cdb8ff' : '#5a5466'; ctx.fillText(String(s.cost), x + S - 5, y0 + 12); }
  });

  ctx.restore();
}
function drawHelpPanel() {                        // the H panel and "sound off" (the same with both HUD styles)
  ctx.save(); ctx.textBaseline = 'alphabetic';
  // controls panel (H)
  const ha = G.showHelp ? clamp((34 - G.helpT) / 2, 0, 1) : 0;
  ctx.textAlign = 'right';
  if (ha > 0.01) {
    const mv = HERO.moves;                       // the moves of the hero you play (js/05b-heroes.js)
    const rows = [['A  D', 'move'], ['W', 'jump'], ['S', 'drop down, fall faster'], ['J', mv.j], ['K', mv.k], ['L', mv.l], ['U', mv.u], ['I', mv.i], ['O', mv.o + ', needs a full bar'], ['P  M  R  H', 'pause, mute, restart, hide this']];
    const px = VIEW_W - 336, py = 22, lh = 19;
    ctx.globalAlpha = ha;
    ctx.fillStyle = 'rgba(5,5,9,0.5)'; ctx.fillRect(px - 14, py - 4, 334, rows.length * lh + 14);
    rows.forEach((r, i) => {
      setFont(700, 13, F_DISPLAY, 1); ctx.textAlign = 'right'; ctx.fillStyle = '#d9d2c2'; ctx.fillText(r[0], px + 72, py + 15 + i * lh);
      setFont(400, 14, F_BODY, 0); ctx.textAlign = 'left'; ctx.fillStyle = '#a7a094'; ctx.fillText(r[1], px + 86, py + 15 + i * lh);
    });
    ctx.globalAlpha = 1;
  } else { setFont(400, 14, F_BODY, 0); ctx.fillStyle = 'rgba(167,160,148,0.6)'; ctx.fillText('H  controls', VIEW_W - 26, 34); }
  if (Sfx.isMuted()) { setFont(400, 14, F_BODY, 0); ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(167,160,148,0.7)'; ctx.fillText('sound off (M)', VIEW_W - 26, VIEW_H - 22); }
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.restore();
}
let titleCache = null, titleKey = '';
function buildTitle() {                           // the static part of the title screen, drawn once
  const c = makeCanvas(VIEW_W * SS, VIEW_H * SS), g = c.getContext('2d'), mid = VIEW_W / 2;
  g.scale(SS, SS);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  setFont(400, 172, F_TITLE, 2, g);
  g.shadowColor = 'rgba(143,91,255,0.6)'; g.shadowBlur = 44 * SS; g.fillStyle = '#ece5d6'; g.fillText('The Last Eclipse', mid, 240); g.shadowBlur = 0;
  g.strokeStyle = 'rgba(217,210,194,0.4)'; g.lineWidth = 1; g.beginPath(); g.moveTo(mid - 250, 268); g.lineTo(mid - 16, 268); g.moveTo(mid + 16, 268); g.lineTo(mid + 250, 268); g.stroke();
  g.fillStyle = '#8f5bff'; g.beginPath(); g.moveTo(mid, 261); g.lineTo(mid + 7, 268); g.lineTo(mid, 275); g.lineTo(mid - 7, 268); g.closePath(); g.fill();
  setFont(600, 16, F_DISPLAY, 7, g); g.fillStyle = '#b79cf2'; g.fillText('KNIGHT OF THE BLOOD MOON', mid + 3, 305);
  const L = [['A  D', 'move'], ['W', 'jump'], ['S', 'drop down, fall faster'], ['L', 'dash through attacks']];
  const R = [['J', 'sword combo'], ['K', 'heavy strike'], ['U', 'Shadow Orb'], ['I', 'Umbral Burst'], ['O', 'Eclipse, the ultimate']];
  const col = (rows, x) => rows.forEach((r, i) => {
    setFont(700, 17, F_DISPLAY, 1, g); g.textAlign = 'right'; g.fillStyle = '#ece5d6'; g.fillText(r[0], x, 372 + i * 30);
    setFont(400, 17, F_BODY, 0, g); g.textAlign = 'left'; g.fillStyle = '#a7a094'; g.fillText(r[1], x + 18, 372 + i * 30);
  });
  col(L, mid - 190); col(R, mid + 110);
  setFont(400, 15, F_BODY, 0, g); g.textAlign = 'center'; g.fillStyle = 'rgba(167,160,148,0.85)';
  g.fillText('Hit enemies to fill the violet bar. It powers U, I and O.', mid, 548);
  return c;
}
function drawTitle() {
  const key = SS + '|' + G.fontEpoch;
  if (!titleCache || titleKey !== key) { titleCache = buildTitle(); titleKey = key; }
  ctx.save();
  ctx.fillStyle = 'rgba(5,3,10,0.56)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.drawImage(titleCache, 0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  setFont(700, 20, F_DISPLAY, 6); ctx.fillStyle = `rgba(236,229,214,${0.55 + 0.45 * Math.sin(G.time * 3)})`; ctx.fillText('CLICK TO BEGIN', VIEW_W / 2 + 3, 618);
  if (ASSETS.failed.length) {                     // tells you which file did not load
    setFont(400, 13, F_BODY, 0); ctx.fillStyle = '#ff8a94';
    ctx.fillText('Missing file: ' + ASSETS.failed.slice(0, 3).join(', ') + (ASSETS.failed.length > 3 ? ' and ' + (ASSETS.failed.length - 3) + ' more' : ''), VIEW_W / 2, 690);
  }
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.restore();
}
function drawCenterText(big, small, alpha) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  setFont(400, 120, F_TITLE, 2); ctx.fillStyle = '#ece5d6'; ctx.fillText(big, VIEW_W / 2, 345);
  if (small) { setFont(400, 17, F_BODY, 0); ctx.fillStyle = '#a7a094'; ctx.fillText(small, VIEW_W / 2, 386); }
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.restore();
}

// ---- one whole frame ----
function render() {
  ctx.setTransform(SS, 0, 0, SS, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  if (fallRender()) return;                        // the fall through the abyss is a scene of its own (js/07d-fall.js)
  if (finaleRender()) return;                      // THE REAPER'S CURSE, the last cinematic (js/08h-finale.js)
  const cx = Math.round(clamp(cam.x + cam.sx, -14, (MAP.w || WORLD_W) - VIEW_W + 14) * SS) / SS;   // the screen may shake a little past the edge
  const cy = Math.round(clamp(cam.y + cam.sy, -14, (MAP.h || WORLD_H) - VIEW_H + 14) * SS) / SS;
  const p = player;
  const z = G.zoom;                                // X: the view goes close to Alexander (1 = normal)
  if (z > 1.001) {                                 // the point in the middle of the zoomed view: his chest (or G.zoomAt: the boss), kept far enough from the screen edges
    const zx = G.zoomAt ? G.zoomAt.x : pcx(), zy = G.zoomAt ? G.zoomAt.y : p.y + p.h * 0.3;
    const fx = clamp(zx - cx, VIEW_W / 2 / z, VIEW_W - VIEW_W / 2 / z), fy = clamp(zy - cy, VIEW_H / 2 / z, VIEW_H - VIEW_H / 2 / z);
    ctx.setTransform(SS * z, 0, 0, SS * z, SS * (VIEW_W / 2 - fx * z), SS * (VIEW_H / 2 - fy * z));
    G.viewX0 = cx + fx - VIEW_W / 2 / z; G.viewX1 = cx + fx + VIEW_W / 2 / z; G.viewY0 = cy + fy - VIEW_H / 2 / z;   // the part of the map that is on screen now
  } else { G.viewX0 = cx; G.viewX1 = cx + VIEW_W; G.viewY0 = cy; }

  drawMap(cx, cy);
  ctx.save(); ctx.translate(-cx, -cy);
  drawVfxAmbient(false);                          // candle flames, the fire in the brazier
  drawExitHints();
  drawPotions(); drawPotionGlow();               // the potions on the floor, the glow of the one you drank (js/07f-potions.js)
  drawFallBack();                                 // the cracks and the hole of the cave, the crater in the hall (js/07d-fall.js)
  drawBloodBack();                                // THE REAPER's pools of blood (js/07c-boss.js)
  for (const s of shrines) drawShrine(s);
  if (G.debug) drawDebug();
  ctx.restore();
  if (G.eclipse > 0.01) { ctx.fillStyle = `rgba(4,2,9,${0.5 * G.eclipse})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
  ctx.save(); ctx.translate(-cx, -cy);
  for (const e of enemies) if (!e.dead) drawShadow(e);
  if (p.state !== 'dead' && !p.hidden && !fallAirborne()) drawShadow(p);
  drawVfx(true);                                  // pixel effects that lie on the ground behind everybody
  for (const e of enemies) drawEnemy(e);
  drawGhosts(); drawPeers(); drawAlexander(); drawFallFront(); drawBloodFront(); drawIntroWorld(); drawShots(); drawAlexFx(); drawArrows(); drawFxSprites(); drawVfx(false); drawPixelFx(); drawSlashes(); drawParts(); drawVfxAmbient(true); drawRainFront(); drawEmoteBubble(); drawNameTags();   // drawPeers / drawNameTags: the other players and the names in multiplayer (js/08f-net.js)
  ctx.restore();

  drawFogBand(MAP.fogY || 418, 0.26, 1.1, 14, cx);
  drawMotes();
  ctx.setTransform(SS, 0, 0, SS, 0, 0);            // the zoom ends here: the dark corners and the HUD are never zoomed
  ctx.drawImage(ART.vignette, 0, 0, VIEW_W, VIEW_H);
  if (G.eclipse > 0.01) { ctx.fillStyle = `rgba(70,0,24,${0.22 * G.eclipse})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
  const low = p.hp / CFG.maxHp < 0.3 && p.state !== 'dead' ? 0.25 + 0.12 * Math.sin(G.time * 5) : 0;
  const red = Math.max(G.hurtFx * 0.55, low);
  if (red > 0.01) {
    const gr = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 240, VIEW_W / 2, VIEW_H / 2, 760);
    gr.addColorStop(0, 'rgba(150,10,24,0)'); gr.addColorStop(1, `rgba(150,10,24,${red})`);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (storm.flash > 0 && !G.reduced) { ctx.fillStyle = `rgba(200,210,255,${0.07 * storm.flash})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
  if (G.flash > 0.01) { ctx.fillStyle = `rgba(245,240,255,${Math.min(0.85, G.flash)})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
  if (G.fade > 0.01) { ctx.fillStyle = `rgba(2,2,5,${G.fade})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }

  if (G.mode === 'title') drawTitle();
  else {
    if (!G.cutscene && !(G.introLock && player.hidden)) drawHUD();   // no HUD while ORIOS makes his entrance, or before the hero arrives
    drawBossScreen();
    if (p.state === 'dead') drawCenterText('Fallen', 'the moon calls you back', clamp((p.t - 0.5) / 0.6, 0, 1));
    if (G.mode === 'paused') { ctx.fillStyle = 'rgba(3,3,7,0.6)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H); drawCenterText('Paused', 'P or click: continue     Q: main menu', 1); }
    drawNetScreen();                              // multiplayer: messages, the game menu, a lost connection (js/08f-net.js)
    drawEnding();                                 // THE REAPER is dead: white, then THE END (js/07e-reaper.js)
  }
}
