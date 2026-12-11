"""
FIX SPRITES - repairs the frame-to-frame mistakes of AI-made animation strips.

AI pictures are made one by one, so the frames of one animation do not agree:
the character slides left and right, gets lighter and darker, his weapon
changes or vanishes, his edges are full of loose dots. This tool:

  1. CLEAN EDGES   makes the outline sharp (pixel art) and removes loose dots,
                   but keeps the soft glow of magic and trails
  2. SAME LIGHT    gives every frame of a character the brightness of his idle
  3. NO SLIDING    for walk and run: the head stays at the same place in every
                   frame, so the body does not jump left and right
  4. CALM IDLE     the idle is made from ONE good frame that "breathes"
                   (the chest goes down 1, 2, 1 pixels): it can never flicker
  5. BAD FRAMES    frames listed in KEEP are the only ones used (for example the
                   run frames where the sword is missing are left out)

It reads the untouched pictures in assets/sprites/_original/<character>/
and writes the repaired ones to assets/sprites/<character>/.
Run it again after you change a picture or this list:
    python tools/fix_sprites.py
It needs Python 3 with:  pip install pillow numpy scipy
After a change of KEEP or IDLE, write the new number of frames in
js/05-sprites.js (Alexander, enemies) or js/05b-heroes.js (Alex). The tool prints them.
"""
import os, sys, shutil
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sprites')
ORIG = os.path.join(ROOT, '_original')

# how many frames each strip has in _original (the strips are cut in equal parts)
FRAMES = {
    'alexander': dict(idle=4, run=6, jump=2, fall=2, dash=5, attack1=3, attack2=4, attack3=3, heavy=6, plunge=1, plungeLand=2, cast1=2, cast2=4, ult=1, hurt=1, dead=5, emote=1),
    'alex': dict(idle=5, run=5, walk=5, jump=2, fall=3, dash=5, attack1=2, attack2=2, attack3=3, attackAir=5, heavy=6, plunge=1, plungeLand=2, cast1=3, cast2=1, parry=2, counter=2, ult=4, ultStrike=1, hurt=3, dead=4, emote=2),
    'axe-knight': dict(idle=4, walk=5, run=5, windup=2, attack=4, hurt=3, dead=6),
    'shield-knight': dict(idle=4, walk=5, run=5, windup=2, attack=4, hurt=3, dead=11),
    'archer': dict(idle=4, walk=5, run=4, windup=4, attack=2, hurt=3, dead=6),
}
# IDLE: which original idle frame is the good one; the new idle is 4 frames made from it
IDLE = {'alexander': 0, 'alex': 0, 'axe-knight': 0, 'shield-knight': 0, 'archer': 0}
BREATH = [0, 1, 2, 1]            # how many pixels the chest goes down in each new idle frame
# KEEP: the only frames used (counted from 0). Everything not listed keeps all its frames.
KEEP = {
    ('alexander', 'run'): [0, 1, 3, 5],         # frames 2 and 4: the sword is gone
    ('alex', 'run'): [0, 1, 3, 4],              # frame 2: no sword
    ('axe-knight', 'run'): [0, 1, 2, 3],        # frame 4: no axe
    ('shield-knight', 'run'): [1, 2, 3],        # frames 0 and 4: a sword instead of his mace
}
STEADY = ('walk', 'run')         # animations where the head is kept in place (NO SLIDING)
SAME_LIGHT = (0.88, 1.14)        # the most a frame may be made darker / lighter

def load(ch, a):
    im = np.array(Image.open(os.path.join(ORIG, ch, a + '.png')).convert('RGBA')).astype(np.float32)
    n = FRAMES[ch][a]; fw = im.shape[1] // n
    return [im[:, k * fw:(k + 1) * fw].copy() for k in range(n)]

def is_glow(f):                  # magic, trails, sparks: coloured pixels that must stay soft
    rgb = f[..., :3]; sat = rgb.max(2) - rgb.min(2)
    return (sat > 55) & (rgb.max(2) > 90)

def clean_edges(f):
    a = f[..., 3]; glow = is_glow(f)
    soft = (a > 0) & (a < 255) & ~glow
    a[soft & (a >= 110)] = 255
    a[soft & (a < 110)] = 0
    solid = a > 0
    n = ndi.convolve(solid.astype(np.int32), np.ones((3, 3), np.int32), mode='constant') - solid
    a[solid & (n <= 1) & ~glow] = 0                        # loose single dots
    lab, k = ndi.label(a > 0, structure=np.ones((3, 3)))
    if k > 1:                                              # tiny islands far from the body
        sz = ndi.sum(a > 0, lab, range(1, k + 1)); main = np.argmax(sz) + 1
        near = ndi.binary_dilation(lab == main, iterations=6)
        for i in range(1, k + 1):
            if i != main and sz[i - 1] < 6 and not (near & (lab == i)).any(): a[lab == i] = 0
    f[..., 3] = a
    f[a == 0, :3] = 0
    return f

def body_light(f):
    m = (f[..., 3] > 200) & ~is_glow(f)
    if m.sum() < 50: return None
    return float((f[..., :3][m] @ np.array([0.3, 0.59, 0.11])).mean())

def relight(f, target):
    cur = body_light(f)
    if not cur or not target: return f
    g = min(max(target / cur, SAME_LIGHT[0]), SAME_LIGHT[1])
    if abs(g - 1) < 0.01: return f
    m = f[..., 3] > 0
    f[..., :3][m] = np.clip(f[..., :3][m] * g, 0, 255)
    return f

def head_x(f):
    a = f[..., 3] > 128; ys, xs = np.nonzero(a)
    top = ys.min(); band = a[top:top + 16]
    hy, hx = np.nonzero(band)
    return float(np.median(hx))

def breathe(base, d):            # the chest goes down d pixels, the hips and feet stay
    a = base[..., 3] > 0; ys = np.nonzero(a.any(1))[0]
    top, bot = ys.min(), ys.max(); cut = int(top + 0.52 * (bot - top))
    out = np.zeros_like(base); out[cut:] = base[cut:]
    for y in range(0, cut):
        off = d * (cut - y) / max(1, cut - top)
        src = int(round(y - off))
        if 0 <= src < base.shape[0]: out[y] = base[src]
    return out

def strip(frames, pad=0):
    h = frames[0].shape[0]; w = frames[0].shape[1] + 2 * pad
    out = np.zeros((h, w * len(frames), 4), np.float32)
    for k, f in enumerate(frames): out[:, k * w + pad:k * w + pad + f.shape[1]] = f
    return out

def shift_x(f, dx):
    out = np.zeros_like(f)
    if dx > 0: out[:, dx:] = f[:, :-dx]
    elif dx < 0: out[:, :dx] = f[:, -dx:]
    else: out = f.copy()
    return out

def main():
    if not os.path.isdir(ORIG):                            # first run: keep the untouched pictures
        os.makedirs(ORIG)
        for ch in FRAMES: shutil.copytree(os.path.join(ROOT, ch), os.path.join(ORIG, ch))
        print('untouched pictures saved in assets/sprites/_original')
    counts = {}
    for ch, anims in FRAMES.items():
        base = clean_edges(load(ch, 'idle')[IDLE[ch]])
        target = body_light(base)
        for a in anims:
            fr = load(ch, a)
            if (ch, a) in KEEP: fr = [fr[i] for i in KEEP[(ch, a)]]
            if a == 'idle':
                fr = [breathe(base, d) for d in BREATH]
            else:
                fr = [relight(clean_edges(f), target) for f in fr]
            pad = 0
            if a in STEADY and len(fr) > 1:
                hx = [head_x(f) for f in fr]; mid = float(np.median(hx))
                shifts = [int(round(mid - x)) for x in hx]
                pad = max(abs(s) for s in shifts)
                fr = [shift_x(np.pad(f, ((0, 0), (pad, pad), (0, 0))), s) for f, s in zip(fr, shifts)]
                pad = 0
            Image.fromarray(strip(fr, pad).astype(np.uint8), 'RGBA').save(os.path.join(ROOT, ch, a + '.png'), optimize=True)
            counts[(ch, a)] = len(fr)
    print('frames now (write these in js/05-sprites.js and js/05b-heroes.js if they changed):')
    for (ch, a), n in counts.items():
        if n != FRAMES[ch][a]: print('  %-14s %-8s %d frames (was %d)' % (ch, a, n, FRAMES[ch][a]))

if __name__ == '__main__':
    main()
