"""
FIX VFX EDGES - some effect sheets have art that touches the edge of its frame
(the light of the magic circle under the hero during O, the top of the fire
pillars): in the game it stops in a hard straight line, like cut with scissors.

This gives each listed effect more room on the cut sides and lets the edge
pixels go on into that room while they fade away, so the light rises and
dissolves instead of stopping flat. Every colour version of the effect gets the
same treatment, and its numbers in js/06a-vfx-data.js are updated (frame size,
pivot). The untouched sheets are kept in assets/vfx/_original/.
Run:  python tools/fix_vfx_edges.py      (needs: pip install pillow numpy)
"""
import os, re, shutil
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
VFX = os.path.join(HERE, '..', 'assets', 'vfx')
DATA = os.path.join(HERE, '..', 'js', '06a-vfx-data.js')
# effect: pixels to add on each cut side (top, bottom, left, right)
FIX = {
    'arcane/magic-circle': dict(top=44),                     # the beam of light under the hero during O
    'fire/fire-pillar':    dict(top=22),                     # the dark fire under the enemies at the end of Eclipse
    'impacts/ground-slam': dict(top=14, left=12, right=12),  # K of Alex, the boss landing
    'shadow/shadow-cast':  dict(left=8, right=16, bottom=6), # the cast of U
}

def extend(sheet, w, h, n, add):
    cols = min(8, n); rows = (n + cols - 1) // cols
    t, b, l, r = add.get('top', 0), add.get('bottom', 0), add.get('left', 0), add.get('right', 0)
    W, H = w + l + r, h + t + b
    out = np.zeros((rows * H, cols * W, 4), np.float32)
    for k in range(n):
        fr = sheet[(k // cols) * h:(k // cols + 1) * h, (k % cols) * w:(k % cols + 1) * w].astype(np.float32)
        big = np.zeros((H, W, 4), np.float32)
        big[t:t + h, l:l + w] = fr
        def fade(i, m): return (1 - i / m) ** 1.6                          # 1 at the old edge, 0 at the new one
        for i in range(1, t + 1):  big[t - i, l:l + w] = fr[0] * [1, 1, 1, fade(i, t)]
        for i in range(1, b + 1):  big[t + h - 1 + i, l:l + w] = fr[-1] * [1, 1, 1, fade(i, b)]
        for i in range(1, l + 1):  big[:, l - i] = big[:, l] * [1, 1, 1, fade(i, l)]
        for i in range(1, r + 1):  big[:, l + w - 1 + i] = big[:, l + w - 1] * [1, 1, 1, fade(i, r)]
        out[(k // cols) * H:(k // cols + 1) * H, (k % cols) * W:(k % cols + 1) * W] = big
    return out.clip(0, 255).astype(np.uint8), W, H, l, t

def main():
    src = open(DATA, encoding='utf8').read()
    for base, add in FIX.items():
        m = re.search(r"'" + re.escape(base) + r"': \[([^\]]*)\]", src)
        parts = [p.strip() for p in m.group(1).split(',')]
        w, h, px, py, n = (int(parts[i]) for i in range(5))
        # already fixed once? the numbers of the untouched sheet are in a comment: start from them again
        mo = re.search(r"// fixed edges, was \[(\d+),(\d+),(\d+),(\d+)\]", src[m.end():m.end() + 80])
        if mo: w, h, px, py = (int(mo.group(i)) for i in range(1, 5))
        variants = parts[8].strip("' ").split() if len(parts) > 8 and parts[8].strip("' ") else []
        orig_dir = os.path.join(VFX, '_original', os.path.dirname(base))
        os.makedirs(orig_dir, exist_ok=True)
        for v in [''] + ['_' + x for x in variants]:
            f = os.path.join(VFX, base + v + '.png')
            if not os.path.exists(f): continue
            keep = os.path.join(VFX, '_original', base + v + '.png')
            if not os.path.exists(keep): shutil.copy(f, keep)               # always start from the untouched sheet
            sheet = np.array(Image.open(keep).convert('RGBA'))
            out, W, H, l, t = extend(sheet, w, h, n, add)
            Image.fromarray(out, 'RGBA').save(f, optimize=True)
        # the new numbers in the data file (the untouched ones stay in the comment after the line)
        new = [str(W), str(H), str(px + l), str(py + t)] + parts[4:]
        line_old = m.group(0)
        line_new = "'" + base + "': [" + ','.join(new) + "]"
        src = src.replace(line_old, line_new, 1)
        if not mo:
            i = src.index(line_new) + len(line_new)
            j = src.index('\n', i)
            src = src[:j] + '  // fixed edges, was [%d,%d,%d,%d]' % (w, h, px, py) + src[j:]
        print('%-22s %dx%d -> %dx%d, pivot (%d,%d) -> (%d,%d), %d sheet(s)' % (base, w, h, W, H, px, py, px + l, py + t, 1 + len(variants)))
    open(DATA, 'w', encoding='utf8').write(src)

if __name__ == '__main__':
    main()
