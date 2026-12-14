"""The main menu scene (js/08k-menu-scene.js): the camp in the ruins and the knight sitting by the fire.
  assets/menu/source/camp-bg.webp    -> assets/menu/camp.jpg       (the picture)
  assets/menu/source/knight-sit.webp -> assets/menu/knight-sit.png (6 frames in a row, every one the same size, feet at the bottom)
Run:  python3 tools/menu_cut.py
"""
import os
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), '..')
SRC, OUT = os.path.join(ROOT, 'assets/menu/source'), os.path.join(ROOT, 'assets/menu')

Image.open(os.path.join(SRC, 'camp-bg.webp')).convert('RGB').save(os.path.join(OUT, 'camp.jpg'), quality=93)

im = np.array(Image.open(os.path.join(SRC, 'knight-sit.webp')).convert('RGBA'))
al = im[..., 3]
xs = np.where((al > 40).sum(0) > 0)[0]
runs, s0, prev = [], xs[0], xs[0]
for x in xs[1:]:
    if x - prev > 2:
        runs.append((s0, prev)); s0 = x
    prev = x
runs.append((s0, prev))
ys = np.where((al > 40).sum(1) > 0)[0]
top, bot = int(ys.min()) - 4, int(ys.max()) + 4
W = max(r[1] - r[0] for r in runs) + 9
strip = Image.new('RGBA', (W * len(runs), bot - top))
for i, (a, b) in enumerate(runs):       # each frame from the left edge of its body: he does not move, he breathes
    strip.alpha_composite(Image.fromarray(np.ascontiguousarray(im[top:bot, a - 4:a - 4 + W])), (i * W, 0))
strip.save(os.path.join(OUT, 'knight-sit.png'))
print('frames', len(runs), 'w', W, 'h', bot - top, 'feet at', bot - top - 4)
