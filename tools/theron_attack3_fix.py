"""Theron's third J hit (assets/sprites/alexander/attack3.png, 3 frames of 184 x 112):
  frame 2 had no sword in his hands  -> the blade of frame 1, raised in his hands (the wind-up before the slash)
  frame 3 had two blades (a violet ghost blade pointing back and the real one) -> the ghost blade is removed
The sheet before the fix: assets/sprites/alexander/source/attack3-before-fix.png
Run:  python3 tools/theron_attack3_fix.py
"""
import os, math
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.join(os.path.dirname(__file__), '..')
P = os.path.join(ROOT, 'assets/sprites/alexander/attack3.png')
BK = os.path.join(ROOT, 'assets/sprites/alexander/source/attack3-before-fix.png')
os.makedirs(os.path.dirname(BK), exist_ok=True)
if not os.path.exists(BK):
    Image.open(P).save(BK)
a = np.array(Image.open(BK).convert('RGBA')).astype(np.int32)
FW = 184
f0, f1, f2 = a[:, 0:FW].copy(), a[:, FW:2 * FW].copy(), a[:, 2 * FW:3 * FW].copy()
H = a.shape[0]

# ---- the blade of frame 1: a band along the sword, from the hands to the tip ----
A, B = np.array([110.0, 62.0]), np.array([158.0, 103.0])
d = B - A; L = np.linalg.norm(d); u = d / L; n = np.array([-u[1], u[0]])
yy, xx = np.mgrid[0:H, 0:FW]
rel = np.stack([xx - A[0], yy - A[1]], -1)
t = rel @ u; s = rel @ n
band = (t > L * 0.14) & (t < L + 4) & (np.abs(s) < 7.5) & (f0[..., 3] > 0)
blade = np.zeros_like(f0); blade[band] = f0[band]

# ---- frame 2: the blade raised in his hands (pointing up and forward), drawn over him ----
hands = np.array([124.0, 54.0])
old = math.atan2(u[1], u[0]); new = math.radians(-38)
r = new - old; c, sn = math.cos(r), math.sin(r)
# inverse map: for each new pixel q, source p = A + R(-r) (q - hands) + (A_offset)
img = Image.fromarray(blade.astype(np.uint8))
start = A + u * (L * 0.14)                          # where the cut blade begins (it goes into his hands)
inv = (c, sn, start[0] - c * hands[0] - sn * hands[1],
       -sn, c, start[1] + sn * hands[0] - c * hands[1])
rot = np.array(img.transform((FW, H), Image.AFFINE, inv, resample=Image.NEAREST)).astype(np.int32)
out1 = f1.copy()
m = rot[..., 3] > 0
body = f1[..., 3] > 200
handzone = (np.hypot(xx - hands[0], yy - hands[1]) < 6)
put = m & (~body | ~handzone)                       # over the body, except his hands stay on top of the grip
out1[put] = rot[put]

# ---- frame 3: the violet ghost blade on the left goes ----
r_, g_, b_, al = f2[..., 0], f2[..., 1], f2[..., 2], f2[..., 3]
zone = (xx < 92) & (yy > 40) & (yy < 104)
violet = zone & (al > 0) & (b_ > r_ + 12) & ((r_ + g_ + b_) / 3 > 70)
halo = zone & (al > 0) & (al < 230) & (b_ >= r_)
grow = ndimage.binary_dilation(violet, iterations=2) & zone & (al > 0) & (b_ > r_ - 6) & ((r_ + g_ + b_) / 3 > 50)
gone = violet | halo | grow
out2 = f2.copy(); out2[gone] = 0
out2[(xx < 58) & (yy >= 47) & (yy <= 68)] = 0   # the dark line the ghost blade left in the air (nothing of the knight is there)
# the ghost blade was over his back leg: the back leg of frame 1 (it stands in the same place) fills the hole
r0, g0, b0, a0 = f0[..., 0], f0[..., 1], f0[..., 2], f0[..., 3]
legzone = (xx >= 50) & (xx <= 84) & (yy >= 68) & (yy <= 99)
steel = (a0 > 0) & (np.abs(r0 - b0) < 34) & (r0 - g0 < 34)          # armour and its dark outline, not the red sword
fill = legzone & steel & (out2[..., 3] == 0)
out2[fill] = f0[fill]
# what is left of the ghost: pieces of its outline that do not touch the knight
lab, nlab = ndimage.label(out2[..., 3] > 0, structure=np.ones((3, 3)))
sizes = ndimage.sum(np.ones_like(lab), lab, range(1, nlab + 1))
main = int(np.argmax(sizes)) + 1
for i, sz in enumerate(sizes, 1):
    if i == main:
        continue
    ys_, xs_ = np.where(lab == i)
    if sz < 25 or (xs_.mean() < 66 and ys_.mean() > 44):
        out2[lab == i] = 0

res = np.concatenate([f0, out1, out2], 1).astype(np.uint8)
Image.fromarray(res).save(P)
print('attack3 fixed:', 'frame 2 blade pixels', int(put.sum()), '| frame 3 removed', int(gone.sum()))
