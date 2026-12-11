'use strict';
// ---------------------------------------------------------------------
// 5. ART
//    The map pictures (MAP.sky and MAP.pictures) are loaded and scaled once
//    to the canvas size with hard pixel edges (no blur), then copied to the
//    screen every frame. Fog and the dark screen corners are generated once.
// ---------------------------------------------------------------------
const ART = { map: null, sky: null, layers: [], fog: null, vignette: null, maps: {} };   // maps: the pictures of every map, by name
const FOG_W = 1024, FOG_H = 340;
const mapImg = new Image();
let mapState = 'loading';                         // 'loading' | 'ready' | 'missing'

function scaledCopy(img, w, h) {                  // a picture scaled once to w x h screen pixels, pixels kept sharp
  const c = makeCanvas(Math.round(w * SS), Math.round(h * SS)), g = c.getContext('2d');
  g.imageSmoothingEnabled = (w * SS) / img.width < 1;
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
const mapFiles = [];                              // the sky + the near pictures
function buildMapCanvas() {
  for (const f of mapFiles) {
    if (!f.ok || f.built === SS) continue;        // already scaled for this screen quality
    const A = ART.maps[f.map] || (ART.maps[f.map] = { sky: null, layers: [] });
    if (f.sky) A.sky = scaledCopy(f.img, VIEW_W, f.drawH);
    else A.layers[f.i] = { canvas: scaledCopy(f.img, f.w, f.h), x: f.x, y: f.y, w: f.w, h: f.h };
    f.built = SS;
  }
  pickMapArt();
}
function pickMapArt() {                           // ART.sky and ART.layers = the pictures of the map in use
  const A = ART.maps[MAP.name] || { sky: null, layers: [] };
  ART.sky = A.sky; ART.layers = A.layers;
  ART.map = ART.sky;
}
function loadMap() {
  const add = (f, src) => {
    const done = trackAsset(src);
    f.img = new Image(); f.ok = false; f.src = src;
    f.img.onload = () => { f.ok = true; mapState = 'ready'; buildMapCanvas(); done(true); };
    f.img.onerror = () => { mapState = 'missing'; MAP.src = src; done(false); };
    f.img.src = src; mapFiles.push(f);
  };
  for (const name in MAPS) {                      // the pictures of every map are loaded before the game starts
    const m = MAPS[name];
    add({ sky: true, map: name, drawH: m.drawH }, m.sky);
    m.pictures.forEach(([src, x, y, w, h], i) => add({ i, x, y, w, h, map: name }, src));
  }
}

function softBlobs(c, W, count, seed, yFn, rFn, colFn, sx, sy) {   // horizontally seamless soft blobs (fog)
  const g = c.getContext('2d'), R = mulberry32(seed);
  for (let i = 0; i < count; i++) {
    const x = R() * W, y = yFn(R), r = rFn(R), col = colFn(R);
    for (const dx of [-W, 0, W]) {
      g.setTransform(sx, 0, 0, sy, x + dx, y);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
      gr.addColorStop(0, rgb(col[0], col[1], col[2], col[3])); gr.addColorStop(1, rgb(col[0], col[1], col[2], 0));
      g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2);
    }
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
}
function fadeEdges(c, top, bottom) {             // make the top / bottom of a texture melt away
  const g = c.getContext('2d'); g.globalCompositeOperation = 'destination-out';
  if (top) { const gr = g.createLinearGradient(0, 0, 0, top); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, c.width, top); }
  if (bottom) { const gr = g.createLinearGradient(0, c.height - bottom, 0, c.height); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = gr; g.fillRect(0, c.height - bottom, c.width, bottom); }
  g.globalCompositeOperation = 'source-over';
}
function buildFog() {                             // lavender mist that drifts over the picture
  const c = makeCanvas(FOG_W, FOG_H);
  softBlobs(c, FOG_W, 46, 77, R => 80 + R() * 200, R => 50 + R() * 90, R => [168, 142, 216, 0.04 + R() * 0.07], 2.2, 0.6);
  fadeEdges(c, 70, 90);
  return c;
}
function buildVignette() {
  const c = makeCanvas(VIEW_W, VIEW_H), g = c.getContext('2d');
  let gr = g.createRadialGradient(VIEW_W / 2, VIEW_H * 0.48, 260, VIEW_W / 2, VIEW_H * 0.48, 860);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.6, 'rgba(4,2,8,0.16)'); gr.addColorStop(1, 'rgba(2,0,6,0.62)');
  g.fillStyle = gr; g.fillRect(0, 0, VIEW_W, VIEW_H);
  return c;
}
function setRenderScale(s) {                      // 1.5 = sharp (default), 1 = faster
  SS = s; canvas.width = Math.round(VIEW_W * SS); canvas.height = Math.round(VIEW_H * SS);
  buildMapCanvas();
}
function buildArt() {
  ART.fog = buildFog(); ART.vignette = buildVignette();
  loadMap();
}
