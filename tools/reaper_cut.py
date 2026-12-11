"""
REAPER CUT - makes the animations of THE REAPER (the boss) from your three AI sheets.

  assets/sprites/reaper/source/idle-dash-sheet.png  idle (9 frames), dash (7 + 6 frames)  - transparent, with two labels
  assets/sprites/reaper/source/jump-sheet.png       jump (9 frames)                       - dark grey background, with a label
  assets/sprites/reaper/source/laugh-sheet.png      laugh / blood roar (3 rows of 6)      - a checkerboard painted by the AI

It writes assets/sprites/reaper/<animation>.png and tools/reaper_data.json (the numbers of
BOSS_SPRITES in js/07c-boss.js).

What it repairs:
  - the labels written on the sheets ("IDLE ANIMATION (10 FRAMES)", "JUMP (10 FRAMES)") are taken out
  - the dark background of the jump sheet is taken away
  - the checkerboard the AI painted behind the laugh is taken away, and the blood aura keeps its
    soft transparency (the light of the checkerboard is taken out of the red)
  - the three sheets were drawn at three different sizes: every frame gets the same size
  - every frame stands on his feet at the same place (the middle of his body over the same point)
  - the same light in every frame
  - he looks the same way in every animation (the AI drew some looking left, some right: FLIP)
Run:  python tools/reaper_cut.py        (pip install pillow numpy scipy)
"""
import os, sys, json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from fall_cut import cut_sheet                     # the same cutting as the fall sheets

SRC = os.path.join(HERE, '..', 'assets', 'sprites', 'reaper', 'source')
OUT = os.path.join(HERE, '..', 'assets', 'sprites', 'reaper')
STAND = 250            # his height standing (pixels in the game, before BOSS.scale): about 2.4 heroes
FACE_TO_FEET = 200     # BOSS.faceToFeet: the anchor ay of every strip is this many pixels above his feet
PAD = 8                # pixels under his feet (dust, shadows)

# the AI drew the idle, the laugh and the jump looking LEFT, and the dash looking RIGHT. Every picture of
# the game looks right (the game turns it when he looks left), so these are turned around:
FLIP = ('idle', 'jumpStart', 'jumpUp', 'jumpTop', 'jumpLand', 'laugh')
# animation: [(sheet, row, frame), ...], fps, loop, pingpong
ANIMS = {
    'idle':      dict(f=[('id', 0, k) for k in range(9)], fps=7, loop=True, pingpong=True),
    'dashStart': dict(f=[('id', 1, 0), ('id', 1, 1)], fps=6, loop=False),
    'dash':      dict(f=[('id', 1, k) for k in range(2, 7)] + [('id', 2, k) for k in range(0, 4)], fps=16, loop=True),
    'dashEnd':   dict(f=[('id', 2, 4), ('id', 2, 5)], fps=6, loop=False),
    'jumpStart': dict(f=[('j', 0, k) for k in range(0, 3)], fps=9.4, loop=False),
    'jumpUp':    dict(f=[('j', 0, 3), ('j', 0, 4)], fps=8, loop=True),
    'jumpTop':   dict(f=[('j', 0, 5), ('j', 0, 6)], fps=6, loop=True, pingpong=True),
    'jumpLand':  dict(f=[('j', 0, 7), ('j', 0, 8)], fps=5, loop=False),
    'laugh':     dict(f=[('l', r, k) for r in range(3) for k in range(6)], fps=7.5, loop=False),
}

def laugh_rgba():                                  # the painted checkerboard goes, the blood stays (soft)
    im = np.array(Image.open(os.path.join(SRC, 'laugh-sheet.png')).convert('RGB')).astype(float)
    mx, mn = im.max(2), im.min(2)
    bg = (mn > 205) & (mx - mn < 16)
    k = np.ones((21, 21)); w = ndi.convolve(bg.astype(float), k, mode='nearest')
    B = np.stack([ndi.convolve(im[..., c] * bg, k, mode='nearest') for c in range(3)], -1) / np.maximum(w, 1e-6)[..., None]
    B = np.where(w[..., None] > 0.5, B, 240.0); B = np.maximum(B, im)
    lum = im @ [0.3, 0.59, 0.11]
    solid = ndi.binary_fill_holes(ndi.binary_closing(lum < 140, iterations=2)) & ~bg
    a = np.clip(np.max((B - im) / np.maximum(B, 1), axis=2) * 1.15, 0, 1)
    a[solid] = 1; a[bg & ~solid] = 0
    col = np.where(a[..., None] > 0.01, np.clip((im - B * (1 - a[..., None])) / np.maximum(a[..., None], 1e-3), 0, 255), 0)
    col[solid] = im[solid]
    return np.dstack([col, a * 255]).astype(np.float32)

def jump_rgba():                                   # the flat dark grey goes; the label too
    im = np.array(Image.open(os.path.join(SRC, 'jump-sheet.png')).convert('RGB')).astype(float)
    bgc = np.median(im[200:220, 1880:1920].reshape(-1, 3), 0)
    d = np.sqrt(((im - bgc) ** 2).sum(-1))
    filled = ndi.binary_fill_holes(ndi.binary_closing(ndi.binary_opening(d > 9, iterations=1), iterations=2))
    a = np.where(filled, 1.0, 0.0)
    edge = filled & ~ndi.binary_erosion(filled, iterations=2); a[edge] = np.clip((d[edge] - 3) / 12, 0, 1)
    col = np.where(a[..., None] > 0, np.clip((im - bgc * (1 - a[..., None])) / np.maximum(a[..., None], 1e-3), 0, 255), 0)
    a[:100, :380] = 0
    return np.dstack([col, a * 255]).astype(np.float32)

def idle_dash_rgba():                              # already see-through: only the two labels go
    a = np.array(Image.open(os.path.join(SRC, 'idle-dash-sheet.png')).convert('RGBA')).astype(np.float32)
    a[:62, :430, 3] = 0; a[425:485, :430, 3] = 0
    return a

def tidy(f):                                       # no faint dirt, no lonely specks far from him
    f[..., 3][f[..., 3] < 16] = 0
    m = f[..., 3] > 0
    lab, n = ndi.label(m, structure=np.ones((3, 3)))
    if n > 1:
        sz = ndi.sum(m, lab, range(1, n + 1)); main = np.argmax(sz) + 1
        near = ndi.binary_dilation(lab == main, iterations=20)
        for i in range(1, n + 1):
            if i != main and sz[i - 1] < 30 and not (near & (lab == i)).any(): f[lab == i, 3] = 0
    f[f[..., 3] == 0, :3] = 0
    return f

def body(f):                                       # the solid middle of him (no thin rags, no sword)
    m = (f[..., 3] > 200) & ((f[..., :3] @ np.array([0.3, 0.59, 0.11])) < 150)
    core = ndi.binary_erosion(m, iterations=4)
    return core if core.sum() > 200 else m

def feet_y(f):
    m = f[..., 3] > 170
    lab, n = ndi.label(m, structure=np.ones((3, 3)))
    sz = ndi.sum(m, lab, range(1, n + 1)); main = lab == (np.argmax(sz) + 1)
    return float(np.nonzero(main)[0].max() + 1)

def light(f):
    m = f[..., 3] > 220
    return float((f[..., :3][m] @ np.array([0.3, 0.59, 0.11])).mean()) if m.sum() > 100 else None

def scaled(f, s):
    if abs(s - 1) < 0.01: return f
    h, w = f.shape[:2]; W, H = max(1, round(w * s)), max(1, round(h * s))
    a = f[..., 3:4] / 255.0
    pm = np.concatenate([f[..., :3] * a, f[..., 3:4]], -1)            # scale premultiplied: no dark fringes
    chans = [np.array(Image.fromarray(pm[..., c].astype(np.float32), 'F').resize((W, H), Image.LANCZOS)) for c in range(4)]
    out = np.stack(chans, -1); out[..., 3] = np.clip(out[..., 3], 0, 255)
    al = np.maximum(out[..., 3:4] / 255.0, 1e-4)
    out[..., :3] = np.where(out[..., 3:4] > 0.5, np.clip(out[..., :3] / al, 0, 255), 0)
    return out

def main():
    sheets = {'id': (idle_dash_rgba(), [9, 7, 6], None), 'j': (jump_rgba(), [9], None),
              'l': (laugh_rgba(), [6, 6, 6], [0, 337, 676, 1024])}     # the blood of the laugh rows touches: cut at these heights
    F = {}
    for key, (rgba, counts, cuts) in sheets.items():
        if cuts: rows = [cut_sheet(rgba[cuts[i]:cuts[i + 1]], [counts[i]])[0] for i in range(len(counts))]
        else: rows = cut_sheet(rgba, counts)
        for r, row in enumerate(rows):
            for k, f in enumerate(row): F[(key, r, k)] = tidy(f)
    # the three sheets have three sizes: the standing frames decide
    ref = {'id': ('id', 0, 0), 'j': ('j', 0, 0), 'l': ('l', 0, 0)}
    for key, fk in ref.items():
        f = F[fk]; ys = np.nonzero(f[..., 3] > 170)[0]; h = ys.max() - ys.min() + 1
        s = STAND / h
        print('sheet %-3s standing %d px -> x%.3f' % (key, h, s))
        for k in list(F):
            if k[0] == key: F[k] = scaled(F[k], s)
    target = np.median([light(F[k]) for k in F if light(F[k])])
    for k in F:                                    # the same light everywhere (a little only)
        L = light(F[k])
        if L:
            g = min(max(target / L, 0.9), 1.12)
            m = F[k][..., 3] > 0; F[k][..., :3][m] = np.clip(F[k][..., :3][m] * g, 0, 255)
    data = {}
    for name, A in ANIMS.items():
        fr = [F[k][:, ::-1].copy() if name in FLIP else F[k] for k in A['f']]
        anc = []
        for f in fr:
            ys, xs = np.nonzero(body(f)); anc.append((float(xs.mean()), feet_y(f)))
        left = max(x for x, _ in anc); right = max(f.shape[1] - x for f, (x, _) in zip(fr, anc))
        up = max(y for _, y in anc); down = max(f.shape[0] - y for f, (_, y) in zip(fr, anc))
        half = int(np.ceil(max(left, right))) + 2
        W = 2 * half; foot = int(np.ceil(up)) + 2; H = foot + max(PAD, int(np.ceil(down)) + 1)
        strip = np.zeros((H, W * len(fr), 4), np.float32)
        for i, (f, (x, y)) in enumerate(zip(fr, anc)):
            ox = int(round(half - x)) + i * W; oy = int(round(foot - y))
            x0, y0 = max(ox, i * W), max(oy, 0)
            x1, y1 = min(ox + f.shape[1], (i + 1) * W), min(oy + f.shape[0], H)
            strip[y0:y1, x0:x1] = f[y0 - oy:y1 - oy, x0 - ox:x1 - ox]
        Image.fromarray(strip.clip(0, 255).astype(np.uint8), 'RGBA').save(os.path.join(OUT, name + '.png'))
        data[name] = dict(frames=len(fr), fps=A['fps'], loop=A['loop'], pingpong=bool(A.get('pingpong')), w=W, h=H, ax=half, ay=foot - FACE_TO_FEET)
        print('%-10s %2d frames  %dx%d  feet at %d' % (name, len(fr), W, H, foot))
    json.dump(data, open(os.path.join(HERE, 'reaper_data.json'), 'w'), indent=1)
    print('written: tools/reaper_data.json')

if __name__ == '__main__':
    main()
