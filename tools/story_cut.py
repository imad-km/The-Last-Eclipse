"""The opening story (menu > Test): cuts your pictures into the strips and the map layers it uses.

  assets/story/source/
    forest.png               the forest map
    forest-lines.png         the same map with your lines: red = the floor, blue = the part in front of the hero
    theron-lantern-idle.png  Theron with his lantern, standing (10 frames)
    theron-lantern-walk.png  Theron with his lantern, walking (10 frames)
    theron-lantern-kneel.png Theron walks then kneels (10 frames): the last 4 are used (he kneels)
    angel-idle.png           Angel standing (10 frames)
    angel-talk.png           Angel talking, her hand out (10 frames)
    soldier.png              the wounded soldier sitting against the tree: head down, he lifts it to speak (8 frames)
    tree.png                 the big tree he leans on (assets/story/tree.png, half size)

What it does:
  - the checkerboard (the fake transparency of the AI pictures) becomes transparent;
  - every frame is placed with the feet of the character on the same line, his body in the middle;
  - Theron's kneeling pictures get the size of his walking ones;
  - finds where the lantern is in every frame of Theron (the light of the scene follows it);
  - assets/story/forest-front.png: the part of the map left of your blue line, drawn over the hero;
  - writes assets/story/<name>.png and tools/story_data.json.

Run:  python3 tools/story_cut.py
"""
import json, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

ROOT = os.path.join(os.path.dirname(__file__), '..')
SRC = os.path.join(ROOT, 'assets/story/source')
OUT = os.path.join(ROOT, 'assets/story')
FOOT = 10                                   # empty pixels under the feet in every frame

def load(name, checker=False):
    im = Image.open(os.path.join(SRC, name)).convert('RGBA')
    a = np.array(im).astype(np.float32)
    if checker or a[..., 3].min() > 250:    # no real transparency: the light background touching the edges goes
        rgb = a[..., :3]; mn, mx = rgb.min(2), rgb.max(2)
        light = (mn > 200) & (mx - mn < 14)
        lab, n = ndi.label(light)
        edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
        bg = np.isin(lab, edge[edge > 0])
        holes = (mn > 192) & (mx - mn < 16)                               # the squares inside closed shapes (between arm and leg)
        hl, hn = ndi.label(holes)
        for i, s in enumerate(ndi.sum(holes, hl, range(1, hn + 1)), 1):
            if s > 25: bg |= hl == i
        for _ in range(3):                                               # the light fringe left around the outline
            bg |= ndi.binary_dilation(bg, iterations=1) & (mn > 140) & (mx - mn < 26)
        a[..., 3] = np.where(bg, 0, 255)
    a[a[..., 3] < 30] = 0
    return a

def frames(a, n, keep=None):
    """the frames from left to right: cut where the columns are empty"""
    col = (a[..., 3] > 30).sum(0)
    runs, s = [], None
    for x, v in enumerate(col > 0):
        if v and s is None: s = x
        if not v and s is not None: runs.append([s, x]); s = None
    if s is not None: runs.append([s, len(col)])
    runs = [r for r in runs if r[1] - r[0] > 6]
    while len(runs) > n:                     # bits beside a frame (a spark, a tip of the cape): join to the nearest
        gaps = [runs[i + 1][0] - runs[i][1] for i in range(len(runs) - 1)]
        i = int(np.argmin(gaps)); runs[i][1] = runs[i + 1][1]; del runs[i + 1]
    if len(runs) != n: raise SystemExit(f'found {len(runs)} frames, expected {n}')
    out = []
    for x0, x1 in runs:
        f = a[:, x0:x1]
        ys = np.nonzero((f[..., 3] > 30).any(1))[0]
        out.append(f[ys.min():ys.max() + 1].copy())
    return [out[i] for i in keep] if keep else out

def scale(f, s):
    if abs(s - 1) < 1e-3: return f
    im = Image.fromarray(np.clip(f, 0, 255).astype(np.uint8), 'RGBA')
    im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    return np.array(im).astype(np.float32)

def warm(f):                                  # the lantern: bright warm pixels
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    return (f[..., 3] > 100) & (r > 190) & (g > 130) & (b < 170) & (r - b > 60)

def head_x(f):                                 # the middle of his head (the top of him): steady while he walks
    m = (f[..., 3] > 200)[:34]; ys, xs = np.nonzero(m); return float(xs.mean())
def feet_x(f):                                 # the middle of what touches the ground (feet, knee)
    m = (f[..., 3] > 200) & ~warm(f); m[:-10] = False; ys, xs = np.nonzero(m); return float(xs.mean())
def anchor(f, how, off=0.0):
    body = (f[..., 3] > 200) & ~warm(f)
    ys, xs = np.nonzero(body)
    if how == 'bbox': return (f.shape[1] / 2, float(f.shape[0]))
    if how == 'head': return (head_x(f), float(f.shape[0]))
    if how == 'feet': return (feet_x(f) + off, float(f.shape[0]))
    return (float(xs.mean()), float(f.shape[0]))

def strip(fs, how='body', off=0.0):
    anc = [anchor(f, how, off) for f in fs]
    half = int(np.ceil(max(max(ax, f.shape[1] - ax) for f, (ax, _) in zip(fs, anc)))) + 2
    up = int(np.ceil(max(ay for _, ay in anc))) + 2
    W, H = half * 2, up + FOOT
    out = np.zeros((H, W * len(fs), 4), np.float32)
    lamps = []
    for i, (f, (ax, ay)) in enumerate(zip(fs, anc)):
        x0 = int(round(i * W + half - ax)); y0 = int(round(up - ay)); h, w = f.shape[:2]
        out[y0:y0 + h, x0:x0 + w] = np.where(f[..., 3:4] > 0, f, out[y0:y0 + h, x0:x0 + w])
        wm = warm(f)
        if wm.sum() > 6:
            ys, xs = np.nonzero(wm); lamps.append([round(float(x0 - i * W + xs.mean() - half), 1), round(float(y0 + ys.mean() - up), 1)])
        else: lamps.append(None)
    return out, W, H, lamps

def save(name, arr):
    arr = arr.copy(); arr[arr[..., 3] == 0] = 0
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGBA').save(os.path.join(OUT, name + '.png'))

def front_layer():
    """the part of the map in front of the hero: left of the blue line of forest-lines.png"""
    lines = np.array(Image.open(os.path.join(SRC, 'forest-lines.png')).convert('RGB')).astype(int)
    base = Image.open(os.path.join(SRC, 'forest.png')).convert('RGBA')
    W, H = base.size
    lines = np.array(Image.fromarray(lines.astype(np.uint8)).resize((W, H), Image.NEAREST)).astype(int)
    blue = (lines[..., 2] > 150) & (lines[..., 0] < 90) & (lines[..., 1] > 100)
    red = (lines[..., 0] > 180) & (lines[..., 1] < 70) & (lines[..., 2] < 70)
    # every row: the blue line's x; left of it is in front (under the curve)
    ys, xs = np.nonzero(blue)
    pts = {}
    for y, x in zip(ys, xs): pts.setdefault(y, []).append(x)
    yb0 = min(pts)
    mask = np.zeros((H, W), bool)
    last = None
    for y in range(H):
        if y in pts: last = max(pts[y])
        if y >= yb0 and last is not None: mask[y, :last + 1] = True
    # above the line's highest point, only the hump itself (the blue curve closes on the left edge)
    mask = ndi.binary_fill_holes(mask)
    m = Image.fromarray((mask * 255).astype(np.uint8)).filter(__import__('PIL.ImageFilter', fromlist=['x']).GaussianBlur(1.2))
    front = base.copy(); front.putalpha(m)
    front.save(os.path.join(OUT, 'forest-front.png'))
    base.convert('RGB').save(os.path.join(OUT, 'forest.png'))
    ry = np.nonzero(red)[0]; rx = np.nonzero(red)[1]
    return {'w': W, 'h': H, 'floor': int(np.median(ry)), 'floorFrom': int(rx.min()), 'frontTo': int(max(max(v) for v in pts.values()))}

def grid_frames(a, n, step):                  # frames that keep their place in the grid (the soldier: only his head moves)
    m = a[..., 3] > 30
    ys = np.nonzero(m.any(1))[0]; xs = np.nonzero(m.any(0))[0]
    y0, y1, x0 = ys.min(), ys.max() + 1, xs.min()
    return [a[y0:y1, int(round(x0 + i * step)):int(round(x0 + (i + 1) * step))].copy() for i in range(n)]

def tree():
    im = Image.open(os.path.join(SRC, 'tree.png')).convert('RGBA')
    a = np.array(im); m = a[..., 3] > 30
    ys = np.nonzero(m.any(1))[0]; xs = np.nonzero(m.any(0))[0]
    im = im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    im = im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
    im.save(os.path.join(OUT, 'tree.png'))
    b = np.array(im)[..., 3] > 100
    low = b[-int(im.height * 0.12):]                                  # where the trunk meets the ground: its middle
    cols = np.nonzero(low.sum(0) > low.shape[0] * 0.6)[0]
    return {'w': im.width, 'h': im.height, 'trunk': int(np.median(cols)) if len(cols) else im.width // 2}

def main():
    data = {'foot': FOOT}
    walk = frames(load('theron-lantern-walk.png'), 10)
    idle = frames(load('theron-lantern-idle.png'), 10)
    kn = frames(load('theron-lantern-kneel.png'), 10)
    h_walk = np.median([f.shape[0] for f in walk]); h_idle = np.median([f.shape[0] for f in idle])
    s_kn = h_walk / np.median([f.shape[0] for f in kn[:6]])               # his walking frames on that sheet = his size
    kneel = [scale(f, s_kn) for f in kn[6:]]
    idle = [scale(f, h_walk / h_idle) for f in idle]
    kneel_off = (head_x(idle[0]) - feet_x(idle[0]))          # he kneels where he stood: his feet stay where the standing feet were
    for name, fs, how in [('theron-walk', walk, 'head'), ('theron-idle', idle, 'head'), ('theron-kneel', kneel, 'feet'),
                          ('angel-idle', frames(load('angel-idle.png'), 10), 'body'), ('angel-talk', frames(load('angel-talk.png'), 10), 'body'),
                          ('soldier', grid_frames(load('soldier.png'), 8, 168), 'bbox')]:
        arr, W, H, lamps = strip(fs, how, kneel_off if how == 'feet' else 0.0)
        save(name, arr)
        e = {'frames': len(fs), 'w': W, 'h': H}
        if name.startswith('theron'): e['lamp'] = lamps
        data[name] = e
        print(f'{name:13s} {len(fs):2d} frames {W}x{H}' + (f'  lamp {lamps[0]}' if name.startswith('theron') else ''))
    data['tree'] = tree(); print('tree', data['tree'])
    data['map'] = front_layer()
    print('map', data['map'])
    json.dump(data, open(os.path.join(os.path.dirname(__file__), 'story_data.json'), 'w'), indent=1)

if __name__ == '__main__':
    main()
