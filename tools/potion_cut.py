"""The potions: cuts your sheet into the two strips of the game.

  assets/sprites/items/source/potions-sheet.png   your sheet: row 1 the blue potion (mana), row 2 the orange one (life),
                                                  10 frames each, on black

What it does:
  - the black becomes transparent; the soft glow around the bottles stays soft (its colour is kept, only
    how much it covers changes), the bottle itself stays solid;
  - the orange potion is turned red (life is red in the game: the health bar, the hearts);
  - every frame keeps its place in its square of the grid (the bottle moves a little from frame to frame:
    that is its animation), all frames get the same size;
  - writes assets/sprites/items/potion-mana.png and potion-heal.png (10 frames side by side).

Run:  python3 tools/potion_cut.py
"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.join(os.path.dirname(__file__), '..')
SRC = os.path.join(ROOT, 'assets/sprites/items/source/potions-sheet.png')
OUT = os.path.join(ROOT, 'assets/sprites/items')
ROWS = {'mana': (110, 372), 'heal': (466, 722)}   # the two rows of the sheet
N, STEP, X0, CELL = 10, 125.4, 6, 128               # 10 frames, every 125.4 px from x = 6, each 128 wide
RED_SHIFT = -26                                     # degrees: orange -> red

def rgba_from_black(rgb):
    mx = rgb.max(2)
    lab, n = ndi.label(mx <= 20)
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    bg = np.isin(lab, edge[edge > 0])                  # the black that touches the outside, and the glow over it
    near = ndi.distance_transform_edt(~bg) <= 14       # the wisps of glow and smoke around the bottle
    soft = bg | (near & (mx < 100))
    a = np.where(soft, np.clip((mx - 5) / 70.0, 0, 1), 1.0)
    col = np.where(soft[..., None], np.clip(rgb / np.maximum(a[..., None], 1e-3), 0, 255), rgb)   # the glow keeps its colour
    return np.concatenate([col, a[..., None] * 255], -1)

def hue_shift(rgba, deg):
    rgb = rgba[..., :3] / 255.0
    mx, mn = rgb.max(-1), rgb.min(-1); d = mx - mn
    h = np.zeros_like(mx)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    m = d > 1e-6
    hr = m & (mx == r); hg = m & (mx == g) & ~hr; hb = m & ~hr & ~hg
    h[hr] = ((g - b)[hr] / d[hr]) % 6; h[hg] = (b - r)[hg] / d[hg] + 2; h[hb] = (r - g)[hb] / d[hb] + 4
    h = (h * 60 + deg) % 360
    s = np.where(mx > 0, d / np.maximum(mx, 1e-6), 0); v = mx
    c = v * s; x = c * (1 - np.abs((h / 60) % 2 - 1)); z = v - c
    k = (h // 60).astype(int)
    lut = [(c, x, 0 * c), (x, c, 0 * c), (0 * c, c, x), (0 * c, x, c), (x, 0 * c, c), (c, 0 * c, x)]
    out = np.zeros_like(rgb)
    for i, (R, G, B) in enumerate(lut):
        sel = k == i
        out[..., 0][sel] = (R + z)[sel]; out[..., 1][sel] = (G + z)[sel]; out[..., 2][sel] = (B + z)[sel]
    res = rgba.copy(); res[..., :3] = out * 255
    return res

def main():
    rgb = np.array(Image.open(SRC).convert('RGB')).astype(np.float32)
    for name, (y0, y1) in ROWS.items():
        band = rgba_from_black(rgb[y0:y1])
        if name == 'heal': band = hue_shift(band, RED_SHIFT)
        cells = [band[:, int(round(X0 + i * STEP)):int(round(X0 + i * STEP)) + CELL] for i in range(N)]
        alpha = np.max([c[..., 3] for c in cells], 0) > 10            # the same box for every frame
        ys, xs = np.nonzero(alpha)
        ya, yb, xa, xb = max(0, ys.min() - 2), ys.max() + 3, max(0, xs.min() - 2), xs.max() + 3
        cells = [c[ya:yb, xa:xb] for c in cells]
        h, w = cells[0].shape[:2]
        strip = np.concatenate(cells, 1)
        strip[strip[..., 3] < 3] = 0
        Image.fromarray(np.clip(strip, 0, 255).astype(np.uint8), 'RGBA').save(os.path.join(OUT, f'potion-{name}.png'))
        print(f'potion-{name}.png  {N} frames of {w}x{h}')

if __name__ == '__main__':
    main()
