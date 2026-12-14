"""Theron's new sheets (yours, in assets/sprites/alexander/source/new/: attack1, attack2, attack3, idle, heavy .webp)
-> assets/sprites/alexander/<name>.png in the format of the game (js/05-sprites.js):
   equal frames side by side, facing right, his body in the middle of each frame, his feet SPRITE_FOOT (12) px above
   the bottom, the same size as his other animations (about 114 px from the horns to the feet before SPRITE_SCALE).
The frames of your sheets touch each other (the arcs and the blades reach into the next one), so each pixel goes to
the knight it is joined to (the shortest way through the drawing, from the armour of each knight).
The sheets used before: assets/sprites/alexander/source/attack1-old.png ...
Run:  python3 tools/theron_attacks_cut.py
"""
import os, json
import numpy as np
from PIL import Image
from scipy import ndimage
from skimage.graph import MCP_Geometric

ROOT = os.path.join(os.path.dirname(__file__), '..')
SRC = os.path.join(ROOT, 'assets/sprites/alexander/source/new')
OUT = os.path.join(ROOT, 'assets/sprites/alexander')
FOOT, BODY_H = 12, 114              # (the other sheets: feet 12 px over the bottom, about 114 px tall)
SHEETS = {'attack1': 5, 'attack2': 6, 'attack3': 5, 'idle': 6, 'heavy': 7}
MEASURE = {'heavy': [4, 5]}                 # the frames that give his size (in the others his arms and blade are above his head)
# where a blade or an arc of one frame touches the knight of the next one: in these boxes (pixels of your sheet) the bright
# pixels (the blade, the arc) belong to this frame (0 = the first); the grey armour and the dark cape stay with their knight
OWN = {
    'attack1': [((385, 60, 560, 420), 1), ((760, 150, 880, 400), 2)],
    'attack3': [((380, 250, 480, 420), 0), ((700, 60, 865, 230), 1), ((1240, 280, 1400, 380), 2)],
}


def armour_mask(a):
    r, g, b, al = [a[..., i].astype(int) for i in range(4)]
    mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b)
    return (al > 200) & (mx - mn < 40) & (mx < 200)      # grey steel and its dark outline (not the violet / red light)


def cut(name, n):
    im = np.array(Image.open(os.path.join(SRC, name + '.webp')).convert('RGBA'))
    al = im[..., 3]
    H, W = al.shape
    arm = armour_mask(im)
    arm = ndimage.binary_opening(arm, iterations=1)
    # the knights: n peaks of armour along the sheet
    col = ndimage.gaussian_filter1d(arm.sum(0).astype(float), 18)
    peaks = []
    for _ in range(n):
        x = int(np.argmax(col)); peaks.append(x)
        col[max(0, x - 150):x + 150] = 0
    peaks.sort()
    # each knight: his largest piece of armour near his peak (the seed)
    lab, nl = ndimage.label(arm)
    seeds = []
    for x in peaks:
        band = np.zeros_like(arm); band[:, max(0, x - 70):x + 70] = True
        ids, cnt = np.unique(lab[arm & band], return_counts=True)
        seeds.append(lab == ids[np.argmax(cnt)])
    # every drawn pixel goes to the knight it is closest to through the drawing
    # first through the solid drawing only (a blade tip often touches the next knight only by its soft glow)
    solid = al > 225
    cost = np.where(solid, 1.0, np.inf)
    dist = []
    for sd in seeds:
        m = MCP_Geometric(cost)
        d, _ = m.find_costs(list(zip(*np.where(sd & solid))))
        dist.append(d)
    D = np.stack(dist)
    owner = np.argmin(D, 0)
    known = np.min(D, 0) < np.inf
    # solid pieces not joined to any knight: to the knight whose middle is nearest
    lone = solid & ~known
    if lone.any():
        lab2, n2 = ndimage.label(lone, structure=np.ones((3, 3)))
        for j in range(1, n2 + 1):
            ys_, xs_ = np.where(lab2 == j)
            owner[lab2 == j] = int(np.argmin([abs(xs_.mean() - x) for x in peaks]))
        known = known | lone
    r_, g_, b_ = [im[..., c].astype(int) for c in range(3)]
    mx_, mn_ = np.maximum(np.maximum(r_, g_), b_), np.minimum(np.minimum(r_, g_), b_)
    bright = (al > 8) & (((mx_ - mn_) > 50) & (mx_ > 140) | (mn_ > 190))
    for (x0, y0, x1, y1), k_ in OWN.get(name, []):
        box = np.zeros_like(bright); box[y0:y1, x0:x1] = True
        owner[box & bright] = k_; known = known | (box & bright & solid)
        owner[box & bright & ~solid] = k_
    # the glow: it belongs to the nearest solid pixel
    _, (iy, ix) = ndimage.distance_transform_edt(~known, return_indices=True)
    fixed = np.zeros_like(known)
    for (x0, y0, x1, y1), k_ in OWN.get(name, []):
        fixed[y0:y1, x0:x1] |= bright[y0:y1, x0:x1]
    owner = np.where(fixed, owner, owner[iy, ix])
    reach = al > 8
    frames = []
    for i in range(n):
        mine = (owner == i) & reach & (al > 8)
        fr = im.copy(); fr[~mine] = 0
        a_m = armour_mask(fr) & (ndimage.label(armour_mask(fr))[0] > 0)
        ys, xs = np.where(seeds[i] | (a_m & (np.abs(np.arange(W)[None, :] - peaks[i]) < 110)))
        top, feet = ys.min(), ys.max()
        # the middle of his body: the armour in the rows of his chest and belt
        rows = (ys > top + (feet - top) * 0.25) & (ys < top + (feet - top) * 0.6)
        cx = float(np.median(xs[rows]))
        frames.append((fr, cx, top, feet))
    pick = MEASURE.get(name, range(n))
    k = BODY_H / float(np.median([frames[i][3] - frames[i][2] for i in pick]))   # one size for the whole sheet
    # the frame: wide enough for the farthest blade or arc on each side, tall enough for the highest
    ext_l = ext_r = up = down = 0
    for fr, cx, top, feet in frames:
        ys, xs = np.where(fr[..., 3] > 8)
        ext_l = max(ext_l, (cx - xs.min()) * k); ext_r = max(ext_r, (xs.max() - cx) * k)
        up = max(up, (feet - ys.min()) * k); down = max(down, (ys.max() - feet) * k)
    half = int(np.ceil(max(ext_l, ext_r))) + 4
    FW = half * 2
    FH = int(np.ceil(up)) + 4 + max(FOOT, int(np.ceil(down)) + 2)
    foot = FH - max(FOOT, int(np.ceil(down)) + 2)        # (normally 12 px over the bottom)
    strip = Image.new('RGBA', (FW * n, FH))
    for i, (fr, cx, top, feet) in enumerate(frames):
        img = Image.fromarray(fr)
        big = img.resize((max(1, round(W * k)), max(1, round(H * k))), Image.LANCZOS)
        ox = round(i * FW + half - cx * k); oy = round(foot - feet * k)
        layer = Image.new('RGBA', strip.size); layer.paste(big, (ox, oy)); strip.alpha_composite(layer)
    old = os.path.join(ROOT, 'assets/sprites/alexander/source', name + '-old.png')
    if not os.path.exists(old):
        Image.open(os.path.join(OUT, name + '.png')).save(old)
    # small crumbs far from his body (bits of a neighbour's blade) go
    arr = np.array(strip)
    for i in range(n):
        fr = arr[:, i * FW:(i + 1) * FW]
        lab3, n3 = ndimage.label(fr[..., 3] > 30, structure=np.ones((3, 3)))
        for j in range(1, n3 + 1):
            ys_, xs_ = np.where(lab3 == j)
            if len(xs_) < 70 and xs_.mean() < half - 55:   # (on his back side: bits of the frame before)
                fr[lab3 == j] = 0
    strip = Image.fromarray(arr)
    strip.save(os.path.join(OUT, name + '.png'))
    return {'frames': n, 'w': FW, 'h': FH, 'foot': FH - foot, 'scale': round(k, 4), 'centres': [round(c[1]) for c in frames]}


if __name__ == '__main__':
    import sys
    only = sys.argv[1:] or list(SHEETS)                 # python3 tools/theron_attacks_cut.py idle heavy  -> only these
    info = {name: cut(name, SHEETS[name]) for name in only}
    print(json.dumps(info, indent=1))
