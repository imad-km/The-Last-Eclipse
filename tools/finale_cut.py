"""Cuts the sheets of the last cinematic (THE REAPER'S CURSE, js/08h-finale.js).

  assets/finale/source/  your sheets (transparent, the frames in one row)
  assets/finale/         the strips the game uses: every frame the same size, the feet (or the crown) at the same place
  tools/finale_data.json the sizes and anchors (copied into FINALE_SPR in js/08h-finale.js)

Run:  python3 tools/finale_cut.py
"""
import os, json
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), '..')
SRC = os.path.join(ROOT, 'assets/finale/source')
OUT = os.path.join(ROOT, 'assets/finale')

# name: (file, frames, how to keep the frames still: 'cell' = where you drew them in their box, 'crown' = her golden crown)
SHEETS = {
    'theron-curse':    ('theron-curse.webp', 10, 'cell'),      # standing, the curse takes him, he goes down on one knee
    'theron-collapse': ('theron-collapse.webp', 10, 'cell'),   # he holds his head, falls, the sword leaves his hand
    'theron-lying':    ('theron-lying.webp', 10, 'cell'),      # on the floor, he lifts his head (he sees her)
    'reaper-rise':     ('reaper-rise.png', 12, 'cell'),        # on the floor -> on his knees -> standing (played both ways)
    'angel-fly':       ('angel-fly.webp', 10, 'crown'),        # her true form, her wings beating
    'reaper-wake':     ('reaper-wake.webp', 4, 'boots'),       # on the floor, dead; blood; he pushes himself up on his arms (his boots do not move)
}


def splits(alpha, n):
    """Where one frame ends and the next begins: the emptiest column near each 1/n of the sheet."""
    cols = (alpha > 30).sum(0).astype(float)
    W = alpha.shape[1]
    xs = np.where(cols > 0)[0]
    runs, s0, prev = [], xs[0], xs[0]
    for x in xs[1:]:
        if x - prev > 2:
            runs.append((s0, prev)); s0 = x
        prev = x
    runs.append((s0, prev))
    if len(runs) == n:                               # the frames do not touch: cut in the middle of the gaps
        return [0] + [int((runs[i][1] + runs[i + 1][0]) // 2) for i in range(n - 1)] + [W]
    cuts = [0]
    for k in range(1, n):
        c = round(k * W / n)
        lo, hi = max(1, c - 28), min(W - 1, c + 28)
        win = cols[lo:hi]
        best = np.where(win == win.min())[0]
        cuts.append(lo + int(best[np.argmin(np.abs(best + lo - c))]))
    cuts.append(W)
    return cuts


def keep_main(a, x0, x1):
    """Inside one cell: drop what belongs to the neighbours (a sword tip that comes in from the next box)."""
    from scipy import ndimage
    m = a[..., 3] > 8
    lab, n = ndimage.label(m, structure=np.ones((3, 3)))
    if n <= 1:
        return a
    sizes = ndimage.sum(m, lab, range(1, n + 1))
    big = sizes.max()
    out = a.copy()
    for i, s in enumerate(sizes, 1):
        ys, xs = np.where(lab == i)
        touches_edge = xs.min() == 0 or xs.max() == a.shape[1] - 1
        if s < big * 0.5 and touches_edge and s > 30:      # a piece of the next frame cut by the line
            out[lab == i] = 0
    return out


def crown(a):
    r, g, b, al = [a[..., i].astype(int) for i in range(4)]
    m = (al > 120) & (r > 190) & (g > 140) & (b < 120) & (r - b > 90)
    ys, xs = np.where(m)
    if len(xs) < 5:
        return None
    return float(np.median(xs)), float(ys.min())


def main():
    data = {}
    for name, (fn, n, mode) in SHEETS.items():
        im = np.array(Image.open(os.path.join(SRC, fn)).convert('RGBA'))
        al = im[..., 3]
        ys = np.where((al > 30).sum(1) > 0)[0]
        top, bot = int(ys.min()), int(ys.max())
        cuts = splits(al, n)
        cells = [keep_main(im[:, cuts[i]:cuts[i + 1]], cuts[i], cuts[i + 1]) for i in range(n)]
        if mode == 'cell':
            cw = max(c.shape[1] for c in cells)
            H = bot - top + 1 + 8
            ax, ay = cw // 2, bot - top + 4          # the feet: the bottom of the sheet, the middle of the box
            strip = Image.new('RGBA', (cw * n, H))
            for i, c in enumerate(cells):
                # every box is put so that its middle is at the middle of the frame
                off = (cw - c.shape[1]) // 2
                strip.alpha_composite(Image.fromarray(c[top - 4:bot + 5]), (i * cw + off, 0))
            data[name] = {'frames': n, 'w': cw, 'h': H, 'ax': ax, 'ay': ay}
        elif mode == 'boots':                        # he lies with his head on the left: his boots (the right end) stay on the same spot
            info = []
            for c in cells:
                yy, xx = np.where(c[..., 3] > 60)
                right = xx.max(); bootsBot = yy[xx >= right - 40].max()
                info.append((xx.min(), right, yy.min(), bootsBot))
            back = max(r - l for l, r, _, _ in info) + 8
            up = max(b - t for _, _, t, b in info) + 6
            cw, H = back + 8, up + 26                 # (room under the floor for the blood mist)
            ax, ay = cw - 8 - 160, up                 # the anchor: the middle of his body lying (160 px before his boots), the floor
            strip = Image.new('RGBA', (cw * n, H))
            for i, c in enumerate(cells):
                l, r, t, b = info[i]
                crop = np.ascontiguousarray(c[t:b + 25, l:r + 1])
                strip.alpha_composite(Image.fromarray(crop), (int(i * cw + (cw - 8) - (r - l)), int(ay - (b - t))))
            data[name] = {'frames': n, 'w': int(cw), 'h': int(H), 'ax': int(ax), 'ay': int(ay)}
        else:                                        # the crown stays still: her body does not jump between frames
            pts = [crown(c) for c in cells]
            boxes = []
            for c in cells:
                yy, xx = np.where(c[..., 3] > 8)
                boxes.append((xx.min(), xx.max(), yy.min(), yy.max()))
            cx = [p[0] for p in pts]; cy = [p[1] for p in pts]
            left = max(cx[i] - boxes[i][0] for i in range(n)); right = max(boxes[i][1] - cx[i] for i in range(n))
            up = max(cy[i] - boxes[i][2] for i in range(n)); down = max(boxes[i][3] - cy[i] for i in range(n))
            cw, H = int(np.ceil(left + right)) + 8, int(np.ceil(up + down)) + 8
            ax, ay = int(round(left)) + 4, int(round(up)) + 4  # the anchor: her crown
            strip = Image.new('RGBA', (cw * n, H))
            for i, c in enumerate(cells):
                bx0, bx1, by0, by1 = boxes[i]
                x0 = int(round(ax - (cx[i] - bx0))); y0 = int(round(ay - (cy[i] - by0)))
                if x0 < 0 or y0 < 0:
                    raise SystemExit('anchor outside: ' + name)
                strip.alpha_composite(Image.fromarray(np.ascontiguousarray(c[by0:by1 + 1, bx0:bx1 + 1])), (i * cw + x0, y0))
            feet = max(int(round(boxes[i][3] - cy[i])) for i in range(n))
            data[name] = {'frames': n, 'w': cw, 'h': H, 'ax': ax, 'ay': ay, 'feet': feet}
        strip.save(os.path.join(OUT, name + '.png'))
        print(name, data[name], 'cuts', cuts)
    json.dump(data, open(os.path.join(os.path.dirname(__file__), 'finale_data.json'), 'w'), indent=1)


if __name__ == '__main__':
    main()
