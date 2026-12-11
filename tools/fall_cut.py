"""
FALL CUT - makes the fall animations of the two heroes from your AI sheets.

  assets/sprites/_original/alexander/fall-sheet.png   (dark background, 3 rows: 13, 12, 12 frames)
  assets/sprites/_original/alex/fall-sheet.png        (transparent, 2 rows: 13, 14 frames)

It writes, for each hero, into assets/sprites/<hero>/:
  fallStart.png   the ground breaks: he loses his balance (and his sword)
  fallSpin.png    he turns over in the air
  fallLoop.png    falling head first (loops)
  fallImpact.png  he crashes into the ground
  fallLie.png     he lies there, dizzy
  fallGetUp.png   he gets up and takes his sword(s) again
and tools/fall_data.json (frame sizes, where the swords lie) for js/05-sprites.js / js/05b-heroes.js.

What it repairs (the AI drew every frame on its own):
  - the background of Alexander's sheet (dark, not see-through) is taken away
  - frames where the AI made a mistake are left out (ALEX: the sword that comes back for one
    frame in the air, the green face, the frame where he lies the other way round, the
    swords on the ground that jump from place to place, the frame where both swords vanish)
  - every frame is put at the right place: in the air on the middle of the body, on the
    ground on his feet / knees, and for Alexander on his sword lying on the ground, so the
    sword does not move while he gets up
  - same light in every frame, sharp edges, no loose dots (tools/fix_sprites.py)
Run:  python tools/fall_cut.py        (pip install pillow numpy scipy)
"""
import os, sys, json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from fix_sprites import clean_edges, body_light, relight          # the same repairs as the other strips

SPR = os.path.join(HERE, '..', 'assets', 'sprites')
FOOT = 12                                                         # feet 12 px above the bottom (all strips)

# r = row of the sheet, then the frames used (counted from 0)
HEROES = {
    'alexander': dict(
        rows=[13, 12, 12], dark_bg=True, stand=139,
        anims={
            'fallStart':  dict(f=[(0, 0), (0, 1), (0, 2)], fps=9, loop=False, air=True),
            'fallSpin':   dict(f=[(0, k) for k in range(3, 9)], fps=12, loop=False, air=True),
            'fallLoop':   dict(f=[(0, k) for k in range(9, 13)], fps=8, loop=True, pingpong=True, air=True),
            'fallImpact': dict(f=[(1, k) for k in range(0, 7)], fps=12, loop=False),
            'fallLie':    dict(f=[(1, k) for k in range(7, 12)], fps=5, loop=False),
            'fallGetUp':  dict(f=[(2, k) for k in range(0, 12)], fps=8, loop=False),
        },
        # frames lined up on the sword lying on the ground (it must not move)
        sword_group=[(1, 6), (1, 7), (1, 8), (1, 9), (1, 10), (1, 11)] + [(2, k) for k in range(0, 9)],
        feet_chain=[(2, 9), (2, 10), (2, 11)],                    # sword in his hand again: lined up on his feet
    ),
    'alex': dict(
        rows=[13, 14], dark_bg=False, stand=110,
        anims={
            'fallStart':  dict(f=[(0, 0)], fps=1, loop=False, air=True),
            'fallSpin':   dict(f=[(0, 1), (0, 3)], fps=8, loop=False, air=True),            # 0.2: a sword is back in his hand
            'fallLoop':   dict(f=[(0, 5), (0, 6)], fps=6, loop=True, pingpong=True, air=True),  # 0.4: green face
            'fallImpact': dict(f=[(0, 7), (0, 8), (0, 9)], fps=10, loop=False),
            'fallLie':    dict(f=[(0, 10), (0, 11)], fps=3, loop=False),                    # 0.12: a sword lies there
            'fallGetUp':  dict(f=[(1, k) for k in (1, 2, 3, 4, 5, 8, 10, 11, 12, 13)], fps=8, loop=False),
            # left out: 1.0 lies the other way round, 1.6 and 1.7 the sword jumps around, 1.9 both swords gone
        },
        sword_group=[],
        feet_chain=[(1, k) for k in (1, 2, 3, 4, 5, 8, 10, 11, 12, 13)],
    ),
}

# ---------------- the background of Alexander's sheet ----------------
def remove_dark_bg(im):
    im = im.astype(float); H, W, _ = im.shape
    med = np.median(im.reshape(-1, 3), 0)
    cand = np.sqrt(((im - med) ** 2).sum(-1)) < 14
    yy, xx = np.mgrid[0:H, 0:W]; X = xx / W; Y = yy / H
    A = np.stack([np.ones_like(X), X, Y, X * X, Y * Y, X * Y], -1)
    bg = np.zeros_like(im)
    for c in range(3):                                            # a smooth surface through the background
        coef, *_ = np.linalg.lstsq(A[cand], im[..., c][cand], rcond=None); bg[..., c] = A @ coef
    d = np.sqrt(((im - bg) ** 2).sum(-1))
    core = ndi.binary_closing(ndi.binary_opening(d > 10, iterations=1), iterations=2)
    filled = ndi.binary_fill_holes(core)
    lab, n = ndi.label(filled & ~core)
    for i in range(1, n + 1):                                     # real gaps (between arm and body) stay open
        r = lab == i
        if r.sum() >= 40 and np.median(d[r]) < 8: filled[r] = False
    soft = np.clip((d - 4) / 10, 0, 1)
    edge = filled & ~ndi.binary_erosion(filled, iterations=2)
    alpha = np.where(filled, 1.0, 0.0); alpha[edge] = soft[edge]
    a3 = np.clip(alpha, 1e-3, 1)[..., None]
    rgb = np.where(alpha[..., None] > 0, np.clip((im - bg * (1 - a3)) / a3, 0, 255), 0)
    return np.dstack([rgb, alpha * 255]).astype(np.float32)

# ---------------- cutting the sheet into frames ----------------
def bands_of(al):
    rows = np.where(al.any(1))[0]; bands = []; start = prev = rows[0]
    for y in rows[1:]:
        if y - prev > 25: bands.append((start, prev)); start = y
        prev = y
    bands.append((start, prev)); return bands

def cut_sheet(rgba, counts, cuts_out=None):      # cuts_out (a list): gets the x where each row was cut
    al = rgba[..., 3] > 24
    bands = bands_of(al); assert len(bands) == len(counts), (bands, counts)
    out = []
    for (y0, y1), cnt in zip(bands, counts):
        band = al[y0:y1 + 1]; prof = band.sum(0).astype(float)
        sm = np.convolve(prof, np.ones(5) / 5, 'same')
        xs = np.where(prof > 0)[0]; L, R = xs[0], xs[-1]
        occ = sm > 2.5; segs = []; x = L
        while x <= R:
            if occ[x]:
                a = x
                while x <= R and occ[x]: x += 1
                segs.append([a, x])
            else: x += 1
        mass = lambda g: prof[g[0]:g[1]].sum()
        def merge_one(i):
            if i == 0: j = 1
            elif i == len(segs) - 1: j = i - 1
            else: j = i - 1 if segs[i][0] - segs[i - 1][1] < segs[i + 1][0] - segs[i][1] else i + 1
            a, b = sorted([i, j]); segs[a] = [segs[a][0], segs[b][1]]; del segs[b]
        while True:                                               # dust and swirls join the nearest frame
            med = np.median([mass(g) for g in segs]); small = [i for i in range(len(segs)) if mass(segs[i]) < 0.15 * med]
            if not small: break
            merge_one(small[0])
        while len(segs) > cnt: merge_one(min(range(len(segs)), key=lambda i: mass(segs[i])))
        while len(segs) < cnt:                                    # two frames touching: cut where they meet
            i = max(range(len(segs)), key=lambda i: segs[i][1] - segs[i][0])
            a, b = segs[i]; w = b - a; lo = a + int(w * 0.3); hi = a + int(w * 0.7)
            j = lo + int(np.argmin(sm[lo:hi])); segs[i:i + 1] = [[a, j], [j, b]]
        cuts = [(segs[k][1] + segs[k + 1][0]) // 2 for k in range(cnt - 1)]
        if cuts_out is not None: cuts_out.append(cuts)
        lab, n = ndi.label(band)
        com = ndi.center_of_mass(band, lab, range(1, n + 1))
        byx = np.searchsorted(cuts, np.arange(band.shape[1]), side='right')[None, :].repeat(band.shape[0], 0)
        segmap = np.full(band.shape, -1)
        for i in range(1, n + 1):
            r = lab == i; ks = byx[r]
            vals, cn = np.unique(ks, return_counts=True)
            if len(vals) > 1 and np.sort(cn)[-2] > 0.2 * r.sum(): segmap[r] = ks
            else: segmap[r] = np.searchsorted(cuts, com[i - 1][1])
        row = []
        for k in range(cnt):
            m = segmap == k; ys, xs2 = np.where(m)
            sub = rgba[y0:y1 + 1].copy(); sub[..., 3] = np.where(m, sub[..., 3], 0)
            row.append(sub[ys.min():ys.max() + 1, xs2.min():xs2.max() + 1].copy())
        out.append(row)
    return out

# ---------------- where each frame is put ----------------
def purple(f):
    r, g, b, a = f[..., 0], f[..., 1], f[..., 2], f[..., 3]
    return (a > 120) & (b > g + 40) & (r > g + 15) & (b > 120)

def main_body(f):
    m = f[..., 3] > 120
    lab, n = ndi.label(m, structure=np.ones((3, 3)))
    if n == 0: return m
    sz = ndi.sum(m, lab, range(1, n + 1)); return lab == (np.argmax(sz) + 1)

def com(f):
    ys, xs = np.nonzero(main_body(f) & ~purple(f)); return float(xs.mean()), float(ys.mean())

def bottom(f):
    ys, xs = np.nonzero(main_body(f)); return float(ys.max() + 1)

def feet_x(f, band=14):                                           # middle of what touches the ground (no blade)
    m = main_body(f) & ~purple(f); ys, xs = np.nonzero(m); b = ys.max()
    sel = ys >= b - band; return float(xs[sel].mean())

def blade_x(f):
    ys, xs = np.nonzero(purple(f)); return float(xs.mean()) if len(xs) > 40 else None

def blade_ends(f):                                                # the two ends of the purple blade
    ys, xs = np.nonzero(purple(f)); P = np.stack([xs, ys], 1).astype(float); c = P.mean(0)
    u, s, vt = np.linalg.svd(P - c, full_matrices=False); d = vt[0]
    t = (P - c) @ d; a, b = c + d * t.min(), c + d * t.max()
    return a, b

def main():
    report = {}
    for hero, H in HEROES.items():
        src = np.array(Image.open(os.path.join(SPR, '_original', hero, 'fall-sheet.png')).convert('RGBA')).astype(np.float32)
        rgba = remove_dark_bg(src[..., :3]) if H['dark_bg'] else src
        rows = cut_sheet(rgba, H['rows'])
        F = {}
        for r, row in enumerate(rows):
            for k, f in enumerate(row): F[(r, k)] = clean_edges(f)
        used = sorted({fk for a in H['anims'].values() for fk in a['f']})
        target = np.median([body_light(F[k]) for k in used if body_light(F[k])])
        for k in used: F[k] = relight(F[k], target)
        # anchor = the point of the frame that stands at the hero's x and on his feet line
        anc = {}
        lift = H['stand'] * 0.5
        for name, a in H['anims'].items():
            for fk in a['f']:
                cx, cy = com(F[fk])
                anc[fk] = [cx, cy + lift] if a.get('air') else [cx, bottom(F[fk])]
        g = H['sword_group']
        if g:                                                     # the sword on the ground stays where it fell
            base = blade_x(F[g[0]]) - anc[g[0]][0]
            for fk in g[1:]: anc[fk][0] = blade_x(F[fk]) - base
        ch = H['feet_chain']
        if ch:                                                    # knees and feet stay where they are
            prev = None
            if g: prev = g[-1]
            for fk in ch:
                if prev is None: prev = fk; continue
                off = feet_x(F[prev]) - anc[prev][0]
                anc[fk][0] = feet_x(F[fk]) - off; prev = fk
        info = {}
        for name, a in H['anims'].items():
            fr = [F[k] for k in a['f']]; ax = [anc[k] for k in a['f']]
            left = max(x for x, _ in ax); right = max(f.shape[1] - x for f, (x, _) in zip(fr, ax))
            up = max(y for _, y in ax); down = max(f.shape[0] - y for f, (_, y) in zip(fr, ax))
            half = int(np.ceil(max(left, right))) + 2
            W = 2 * half; Ht = int(np.ceil(up)) + 2 + max(FOOT, int(np.ceil(down)) + 1)
            foot_y = Ht - FOOT
            if down > FOOT: foot_y = Ht - int(np.ceil(down)) - 1
            strip = np.zeros((Ht, W * len(fr), 4), np.float32)
            for i, (f, (x, y)) in enumerate(zip(fr, ax)):
                ox = int(round(half - x)) + i * W; oy = int(round(foot_y - y))
                strip[oy:oy + f.shape[0], ox:ox + f.shape[1]] = f
            Image.fromarray(strip.clip(0, 255).astype(np.uint8), 'RGBA').save(os.path.join(SPR, hero, name + '.png'))
            info[name] = dict(frames=len(fr), w=W, h=Ht, foot=Ht - foot_y, fps=a['fps'], loop=a['loop'], pingpong=bool(a.get('pingpong')))
            print('%-10s %-11s %2d frames  %dx%d  feet %d px above the bottom' % (hero, name, len(fr), W, Ht, Ht - foot_y))
        # where the sword lies when it lands (Alexander: in the last frame of fallImpact), from his feet point
        if hero == 'alexander':
            fk = H['anims']['fallImpact']['f'][-1]; p, q = blade_ends(F[fk]); x0, y0 = anc[fk]
            info['swordLies'] = dict(ax=round(p[0] - x0, 1), ay=round(p[1] - y0, 1), bx=round(q[0] - x0, 1), by=round(q[1] - y0, 1))
        else:                                                     # Alex: the purple sword lies where he takes it in his getup frame 6
            fk = (1, 8); p, q = blade_ends(F[fk]); x0, y0 = anc[fk]
            info['swordLies'] = dict(ax=round(p[0] - x0, 1), ay=round(p[1] - y0, 1), bx=round(q[0] - x0, 1), by=round(q[1] - y0, 1))
        report[hero] = info
    json.dump(report, open(os.path.join(HERE, 'fall_data.json'), 'w'), indent=1)
    print('written: tools/fall_data.json')

if __name__ == '__main__':
    main()
