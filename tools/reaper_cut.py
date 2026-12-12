"""
REAPER CUT - makes the animations of THE REAPER (the boss) from your three AI sheets.

  assets/sprites/reaper/source/idle-dash-sheet.png  idle (9 frames), dash (7 + 6 frames)  - transparent, with two labels
  assets/sprites/reaper/source/jump-sheet.png       jump (9 frames)                       - dark grey background, with a label
  assets/sprites/reaper/source/laugh-sheet.png      laugh / blood roar (3 rows of 6)      - a checkerboard painted by the AI
  assets/sprites/reaper/source/fight1-sheet.png     melee attack (10), Dark Slash (8)     - transparent, with two labels
  assets/sprites/reaper/source/fight2-sheet.png     heavy blood swing (10), ground spikes (10) - transparent
  assets/sprites/reaper/source/ult-sheet.png        Blood Harvest, his ultimate (3 rows of 7)  - transparent
  assets/sprites/reaper/source/death-sheet.png      his death: he falls, then his blood takes him (4 rows of 5) - transparent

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
from skimage.graph import MCP_Geometric

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from fall_cut import cut_sheet                     # the same cutting as the fall sheets

SRC = os.path.join(HERE, '..', 'assets', 'sprites', 'reaper', 'source')
OUT = os.path.join(HERE, '..', 'assets', 'sprites', 'reaper')
STAND = 250            # his height standing (pixels in the game, before BOSS.scale): about 2.4 heroes
FACE_TO_FEET = 200     # BOSS.faceToFeet: the anchor ay of every strip is this many pixels above his feet
PAD = 8                # pixels under his feet (dust, shadows)
FEATHER = 14           # where two frames of a sheet touch, the edge between them fades over this many pixels

# the AI drew the idle, the laugh and the jump looking LEFT, and the dash looking RIGHT. Every picture of
# the game looks right (the game turns it when he looks left), so these are turned around:
FLIP = ('idle', 'jumpStart', 'jumpUp', 'jumpTop', 'jumpLand', 'laugh', 'melee', 'slash', 'heavy', 'spikes', 'ult', 'death')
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
    # his attacks (js/07e-reaper.js)
    'melee':     dict(f=[('f1', 0, k) for k in range(10)], fps=12, loop=False),            # the sword comes down
    'slash':     dict(f=[('f1', 1, k) for k in range(8)], fps=10, loop=False),             # Dark Slash: a crescent of blood
    'heavy':     dict(f=[('f2', 0, k) for k in range(10)], fps=11, loop=False),            # the big blood swing
    'spikes':    dict(f=[('f2', 1, k) for k in range(10)], fps=10, loop=False),            # fist in the ground: blood spikes
    'ult':       dict(f=[('u', r, k) for r in range(3) for k in range(7)], fps=9, loop=False),   # Blood Harvest
    'death':     dict(f=[('d', r, k) for r in range(4) for k in range(5)], fps=8, loop=False),   # he falls, his blood takes him (js/07e-reaper.js)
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

def plain_rgba(name, labels=()):                  # already see-through: only the labels go
    a = np.array(Image.open(os.path.join(SRC, name)).convert('RGBA')).astype(np.float32)
    for (x0, y0, x1, y1) in labels: a[y0:y1, x0:x1, 3] = 0
    a[..., :3][a[..., 3] == 0] = 0
    return a

def cut_bodies(rgba, count):                     # big effects overlap the next frame: every piece goes to the body it is nearest to
    al = rgba[..., 3] > 24
    lum = rgba[..., :3] @ np.array([0.3, 0.59, 0.11])
    core = ndi.binary_erosion((rgba[..., 3] > 200) & (lum < 110), iterations=3)   # the dark solid bodies (the blood is not dark)
    ys, xs = np.nonzero(core)
    if len(xs) < count * 50: return None
    x = xs.astype(float)
    c = np.linspace(np.percentile(x, 2), np.percentile(x, 98), count)
    for _ in range(60):                            # where the bodies are: 1D k-means on their dark pixels
        k = np.argmin(np.abs(x[:, None] - c[None, :]), 1)
        c = np.array([x[k == i].mean() if (k == i).any() else c[i] for i in range(count)])
    body = np.full(al.shape, -1); body[ys, xs] = np.argmin(np.abs(x[:, None] - c[None, :]), 1)
    for i in range(count):                         # only his trunk counts as his body (a raised arm can be nearer the next frame)
        lab, n = ndi.label(body == i, structure=np.ones((3, 3)))
        if n > 1:
            sz = ndi.sum(lab > 0, lab, range(1, n + 1)); body[(lab > 0) & (lab != np.argmax(sz) + 1)] = -1
    dist = np.stack([ndi.distance_transform_edt(body != i) for i in range(count)], 0)   # how far every pixel is from each body
    own = np.argmin(dist, 0)
    comp, m = ndi.label(al, structure=np.ones((3, 3)))
    weight = np.zeros((count,) + al.shape, np.float32)   # how much of every pixel goes to each frame (0 to 1)
    loose = []
    for ci, sl in enumerate(ndi.find_objects(comp), start=1):
        r = comp[sl] == ci
        ks = np.unique(body[sl][r & (body[sl] >= 0)])
        if len(ks) == 1: weight[ks[0]][sl][r] = 1                      # one body inside: the whole piece is his
        elif len(ks) == 0: loose.append((ci, sl))  # no body inside: decided below
        else:                                    # two bodies touch through blood or a blade: every pixel goes to the body it is joined to
            cost = np.where(r, 1.0, np.inf)      # by the shortest way THROUGH the picture (a blade follows the arm that holds it)
            geo = []
            for k in ks:
                mcp = MCP_Geometric(cost)
                d, _ = mcp.find_costs(list(zip(*np.nonzero(r & (body[sl] == k)))))
                geo.append(np.where(np.isfinite(d), d, 1e9))
            geo = np.stack(geo, 0)
            best = geo.min(0)
            soft = [np.clip(0.5 + (np.min(np.delete(geo, j, 0), 0) - geo[j]) / FEATHER, 0, 1) for j in range(len(ks))]   # a soft edge where two meet: no straight cut
            tot = np.maximum(sum(soft), 1e-6)
            for j, k in enumerate(ks): weight[k][sl][r] = (soft[j] / tot)[r]
    for _ in range(3):                           # a loose piece (a raised arm, a blade, a wisp) goes to the frame whose picture it is nearest to
        if not loose: break
        near = np.stack([ndi.distance_transform_edt(weight[i] < 0.5) for i in range(count)], 0)
        rest = []
        for ci, sl in loose:
            r = comp[sl] == ci
            d = near[:, sl[0], sl[1]][:, r].min(1)
            order = np.sort(d)
            if order[0] > 40 and _ < 2: rest.append((ci, sl)); continue    # far from everything: wait until its neighbours are placed
            weight[int(np.argmin(d))][sl][r] = 1
        loose = rest
    frames = []
    for i in range(count):
        w = weight[i]
        sub = rgba.copy(); sub[..., 3] = sub[..., 3] * w
        yy, xx = np.nonzero(sub[..., 3] > 8)
        frames.append(sub[yy.min():yy.max() + 1, xx.min():xx.max() + 1].copy())
    return frames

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

def prune(f):                                      # pieces of the next frame's blood or blade left floating beside him: gone
    m = ndi.binary_dilation(f[..., 3] > 40, iterations=2)
    lab, n = ndi.label(m, structure=np.ones((3, 3)))
    if n < 2: return f
    sz = ndi.sum(m, lab, range(1, n + 1)); main = np.argmax(sz) + 1
    near = ndi.binary_dilation(lab == main, iterations=6)
    keep = np.zeros(m.shape, bool)
    for i in range(1, n + 1):
        if i == main or sz[i - 1] > 0.3 * sz[main - 1] or (near & (lab == i)).sum() > 0.5 * sz[i - 1]: keep |= lab == i
    keep = ndi.binary_dilation(keep, iterations=1)
    f[..., 3] = np.where(keep, f[..., 3], 0)
    f[f[..., 3] == 0, :3] = 0
    yy, xx = np.nonzero(f[..., 3] > 8)
    return f[yy.min():yy.max() + 1, xx.min():xx.max() + 1].copy()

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

DEATH_ROWS = [0, 224, 382, 551, 724]              # the 4 rows of the death sheet (cut between them)
DEATH_COLS = 5
def death_cells():                                 # the death sheet: each picture stays in its square of the grid, so he falls
    a = plain_rgba('death-sheet.png')              # where the AI drew him falling (no centring on his body: the last ones have none)
    cw = a.shape[1] / DEATH_COLS
    first = a[DEATH_ROWS[0]:DEATH_ROWS[1], 0:int(round(cw))]
    ys, xs = np.nonzero(body(first)); cx = float(xs.mean())                 # the middle of him standing, in his square
    out = {}
    for r in range(4):
        band = a[DEATH_ROWS[r]:DEATH_ROWS[r + 1]]
        ground = float(np.nonzero((band[..., 3] > 40).any(1))[0].max() + 1)  # the floor of this row: where he kneels, lies, bleeds
        for k in range(DEATH_COLS):
            x0, x1 = int(round(k * cw)), int(round((k + 1) * cw))
            cell = band[:, x0:x1].copy()
            cell[..., 3][cell[..., 3] < 16] = 0; cell[cell[..., 3] == 0, :3] = 0
            out[('d', r, k)] = (cell, (cx, ground))
    return out

def main():
    sheets = {'id': (idle_dash_rgba(), [9, 7, 6], None), 'j': (jump_rgba(), [9], None),
              'l': (laugh_rgba(), [6, 6, 6], [0, 337, 676, 1024]),     # the blood of the laugh rows touches: cut at these heights
              'f1': (plain_rgba('fight1-sheet.png', [(20, 30, 400, 110), (20, 490, 380, 570)]), [10, 8], [0, 470, 1024]),
              'f2': (plain_rgba('fight2-sheet.png'), [10, 10], [0, 362, 724]),
              'u': (plain_rgba('ult-sheet.png'), [7, 7, 7], [0, 241, 482, 724])}
    F = {}
    for key, (rgba, counts, cuts) in sheets.items():
        if cuts and key in ('f1', 'f2', 'u'): rows = [cut_bodies(rgba[cuts[i]:cuts[i + 1]], counts[i]) or cut_sheet(rgba[cuts[i]:cuts[i + 1]], [counts[i]])[0] for i in range(len(counts))]
        elif cuts: rows = [cut_sheet(rgba[cuts[i]:cuts[i + 1]], [counts[i]])[0] for i in range(len(counts))]
        else: rows = cut_sheet(rgba, counts)
        for r, row in enumerate(rows):
            for k, f in enumerate(row): F[(key, r, k)] = prune(tidy(f)) if key in ('f1', 'f2', 'u') else tidy(f)
<<<<<<< HEAD
    # the three sheets have three sizes: the standing frames decide
    ref = {'id': ('id', 0, 0), 'j': ('j', 0, 0), 'l': ('l', 0, 0), 'f1': ('f1', 0, 0), 'f2': ('f2', 0, 0), 'u': ('u', 0, 0)}
=======
    ANC = {}                                       # pictures with their own anchor (the death): (x, feet) in the picture
    for k, (cell, anc) in death_cells().items(): F[k] = cell; ANC[k] = anc
    # the sheets have different sizes: the standing frames decide
    ref = {'id': ('id', 0, 0), 'j': ('j', 0, 0), 'l': ('l', 0, 0), 'f1': ('f1', 0, 0), 'f2': ('f2', 0, 0), 'u': ('u', 0, 0), 'd': ('d', 0, 0)}
>>>>>>> dd294c4 ( added sound effect for Aaaa sound effect and other sound + animation dead for the boss)
    for key, fk in ref.items():
        f = F[fk]; ys = np.nonzero(f[..., 3] > 170)[0]; h = ys.max() - ys.min() + 1
        s = STAND / h
        print('sheet %-3s standing %d px -> x%.3f' % (key, h, s))
        for k in list(F):
            if k[0] == key:
                F[k] = scaled(F[k], s)
                if k in ANC: ANC[k] = (ANC[k][0] * s, ANC[k][1] * s)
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
        for k, f in zip(A['f'], fr):
            if k in ANC: x, y = ANC[k]; anc.append((f.shape[1] - x if name in FLIP else x, y)); continue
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
