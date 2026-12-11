"""
ORIOS - cuts the boss's three AI sheets (assets/sprites/orios/source) into clean animation strips.

What the AI got wrong, and what this script does about it:
  - the background inside his halo and between his arms is the same black as his face:
    every enclosed black area becomes see-through, except his face (found by its place
    under the halo, and by the two eyes in it)
  - he is not the same size in every frame (the dash frames are smaller): every frame is
    scaled so the distance from the tip of the halo to his face is the same
  - he is not at the same place in every frame: every frame is lined up on his face
  - the light changes from frame to frame: every frame gets the brightness of his idle
  - the frames of a sheet are not in a good order for an animation: ANIMS below picks
    and orders them (the laugh is built from the frames where he really laughs)
Run:  python tools/orios_cut.py      (needs: pip install pillow numpy scipy)
It writes assets/sprites/orios/<animation>.png and prints the numbers for BOSS_SPRITES (js/07c-boss.js).
"""
import os, json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', 'assets', 'sprites', 'orios', 'source')
OUT = os.path.join(HERE, '..', 'assets', 'sprites', 'orios')
BG = np.array([15., 16., 20.])                     # the colour of the sheets' background
SHEETS = {                                         # file: the two rows (y from, y to)
    'idle_dash': [(70, 360), (420, 690)],
    'jump':      [(50, 360), (420, 690)],
    'laugh':     [(70, 360), (420, 690)],
}
# the animations: (sheet, row, frame) in the order they play
ANIMS = {
    'idle':      [('idle_dash', 0, i) for i in range(8)],
    'dashStart': [('idle_dash', 1, 0)],
    'dash':      [('idle_dash', 1, i) for i in (1, 2, 3, 4)],
    'dashEnd':   [('idle_dash', 1, i) for i in (5, 6)],
    'jumpStart': [('jump', 0, 0), ('jump', 0, 1)],
    'jumpUp':    [('jump', 0, i) for i in (2, 3, 4)],
    'jumpTop':   [('jump', 0, i) for i in (5, 6, 7)],
    'jumpLand':  [('jump', 1, i) for i in (0, 1, 2, 3)],
    # the laugh: he holds his chest, bends over laughing, throws his head back, covers his mouth
    'laugh':     [('laugh', 0, 1), ('laugh', 0, 2), ('laugh', 0, 4), ('laugh', 1, 0), ('laugh', 1, 1), ('laugh', 0, 4),
                  ('laugh', 0, 5), ('laugh', 0, 3), ('laugh', 1, 2), ('laugh', 1, 3)],
}
SCALE = 1.0                                        # size of the strips compared with the sheets

def frame_centers(lum_band):
    cols = ndi.uniform_filter1d((lum_band > 150).sum(0).astype(float), 25)
    w = lum_band.shape[1] / 8
    return [int(k * w + np.argmax(cols[int(k * w):int((k + 1) * w)])) for k in range(8)]

def eye_pair(m, lum):
    R = ndi.binary_erosion(ndi.binary_fill_holes(ndi.binary_closing(m, iterations=3)), iterations=1)
    lab, k = ndi.label(R & ~m & (lum > 85))
    pts = [np.argwhere(lab == i).mean(0) for i in range(1, k + 1) if 1 <= (lab == i).sum() <= 40]
    return any(4 <= abs(a[1] - b[1]) <= 26 and abs(a[0] - b[0]) <= 6 for i, a in enumerate(pts) for b in pts[i + 1:])

def cut_sheet(name):
    im = np.array(Image.open(os.path.join(SRC, name + '.png')).convert('RGB')).astype(float)
    d = np.abs(im - BG).max(2); lum = im @ [0.3, 0.59, 0.11]
    near = d <= 10
    lab, k = ndi.label(near); sz = ndi.sum(near, lab, range(1, k + 1)); outside = lab == (np.argmax(sz) + 1)
    body = ~outside & (d > 6)
    frames = {}
    for r, (y0, y1) in enumerate(SHEETS[name]):
        xs = frame_centers(lum[y0:y1])
        sub = (~outside)[y0:y1]
        bl, bk = ndi.label(sub, structure=np.ones((3, 3)))
        owner = np.full(sub.shape, -1)
        for i, sl in enumerate(ndi.find_objects(bl), 1):
            m = bl[sl] == i
            inside = [j for j, x in enumerate(xs) if sl[1].start <= x < sl[1].stop]
            yy, xx = np.nonzero(m)
            if len(inside) <= 1:
                j = inside[0] if inside else int(np.argmin(np.abs(xs - (xx.mean() + sl[1].start))))
                owner[yy + sl[0].start, xx + sl[1].start] = j
            else:                                  # two frames touch: grow each from its own middle
                L = np.full(m.shape, -1); lm = lum[y0:y1][sl]
                for j in inside:
                    c = xs[j] - sl[1].start; s = np.zeros_like(m); s[:, max(0, c - 12):c + 13] = True; L[s & m & (lm > 120)] = j
                for _ in range(600):
                    ch = False
                    for j in inside:
                        g = ndi.binary_dilation(L == j, np.ones((3, 3), bool)) & m & (L == -1)
                        if g.any(): L[g] = j; ch = True
                    if not ch: break
                v = L[yy, xx]; nearj = np.argmin(np.abs(xx[:, None] + sl[1].start - np.array(xs)[None, :]), axis=1)
                owner[yy + sl[0].start, xx + sl[1].start] = np.where(v < 0, nearj, v)
        for j in range(8):
            fm = np.zeros(im.shape[:2], bool); fm[y0:y1] = owner == j
            frames[(r, j)] = fm
    # the black areas inside him: all see-through, except his face
    dark = ~outside & (lum < 48)
    dl, dk = ndi.label(dark)
    keep = np.zeros(dk + 1, bool)
    info = {}
    for key, fm in frames.items():
        ys, xs_ = np.nonzero(fm); top = ys.min(); tipx = xs_[ys < top + 6].mean()
        ids = np.unique(dl[fm & dark]); best = None
        for i in ids:
            if i == 0: continue
            m = (dl == i) & fm; n = m.sum()
            if n < 150: continue
            my, mx = np.nonzero(m); cy, cx = my.mean(), mx.mean()
            if not (55 <= cy - top <= 128): continue
            sl = ndi.find_objects(m.astype(int))[0]
            score = abs(cx - tipx) + 0.3 * abs(cy - top - 88) - (30 if eye_pair(m[sl], lum[sl]) else 0)
            if best is None or score < best[0]: best = (score, i, cx, cy)
        if best: keep[best[1]] = True
        info[key] = dict(top=int(top), tipx=float(tipx), face=None if not best else (best[2], best[3]))
    see_holes = dark & ~keep[dl]
    see = outside | (ndi.binary_dilation(see_holes, iterations=2) & (lum < 110) & ~keep[dl])
    alpha = np.where(see, np.clip((d - 8) / 22, 0, 1), 1.0)
    alpha = np.where(see, ndi.median_filter(alpha, 3), alpha)
    a3 = alpha[..., None]
    rgb = np.clip(np.where(a3 > 0, (im - (1 - a3) * BG) / np.maximum(a3, 1e-3), 0), 0, 255)
    out = {}
    for key, fm in frames.items():
        ys, xs_ = np.nonzero(fm)
        x0, x1, y0_, y1_ = xs_.min(), xs_.max() + 1, ys.min(), ys.max() + 1
        f = np.zeros((y1_ - y0_, x1 - x0, 4), np.float32)
        m = fm[y0_:y1_, x0:x1]
        f[..., :3] = rgb[y0_:y1_, x0:x1]; f[..., 3] = alpha[y0_:y1_, x0:x1] * 255 * m
        f[f[..., 3] < 6] = 0
        inf = info[key]
        face = inf['face']
        if face is None: face = (inf['tipx'], inf['top'] + 88)   # his hand covers his face: under the halo tip
        out[key] = dict(img=f, face=(face[0] - x0, face[1] - y0_), tip=(inf['tipx'] - x0, inf['top'] - y0_))
    return out

def body_light(f):
    a = f[..., 3] > 200; l = f[..., :3] @ np.array([0.3, 0.59, 0.11])
    m = a & (l > 70)
    return float(l[m].mean()) if m.sum() > 100 else None

def main():
    frames = {}
    for name in SHEETS:
        for (r, j), v in cut_sheet(name).items(): frames[(name, r, j)] = v
    # size: the halo tip to the face is the same in every frame (the idle decides)
    dist = {k: v['face'][1] - v['tip'][1] for k, v in frames.items()}
    ref = float(np.median([dist[('idle_dash', 0, i)] for i in range(8)]))
    light = float(np.median([body_light(frames[('idle_dash', 0, i)]['img']) for i in range(8)]))
    data = {}
    for anim, keys in ANIMS.items():
        fs = []
        for k in keys:
            v = frames[k]; f = v['img'].copy()
            s = SCALE * min(1.2, max(0.85, ref / max(1, dist[k])))
            g = body_light(f)
            if g: f[..., :3] = np.clip(f[..., :3] * min(1.15, max(0.87, light / g)), 0, 255) * (f[..., 3:] > 0)
            im = Image.fromarray(f.astype(np.uint8), 'RGBA')
            if abs(s - 1) > 0.01: im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
            fs.append((np.array(im).astype(np.float32), (v['face'][0] * s, v['face'][1] * s)))
        # one canvas for every frame: the face at the same point in each
        L = max(fx for f, (fx, fy) in fs); R = max(f.shape[1] - fx for f, (fx, fy) in fs)
        T = max(fy for f, (fx, fy) in fs); B = max(f.shape[0] - fy for f, (fx, fy) in fs)
        W = int(np.ceil(L + R)) + 4; H = int(np.ceil(T + B)) + 4
        ax, ay = int(np.ceil(L)) + 2, int(np.ceil(T)) + 2
        strip = np.zeros((H, W * len(fs), 4), np.float32)
        for i, (f, (fx, fy)) in enumerate(fs):
            ox = ax - int(round(fx)) + i * W; oy = ay - int(round(fy))
            h, w = f.shape[:2]
            reg = strip[oy:oy + h, ox:ox + w]
            reg[...] = np.where(f[..., 3:] > reg[..., 3:], f, reg)
        Image.fromarray(strip.clip(0, 255).astype(np.uint8), 'RGBA').save(os.path.join(OUT, anim + '.png'), optimize=True)
        data[anim] = dict(frames=len(fs), w=W, h=H, ax=ax, ay=ay)
    print(json.dumps(data))

if __name__ == '__main__':
    main()
