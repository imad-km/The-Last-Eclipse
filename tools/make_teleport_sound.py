"""The sound of Angel's teleportation (the opening story): made here, smooth and wide (no "pixel" sound).

  2.3 s of charge: a soft chord swells, a shimmer rises an octave, air and a low rumble grow;
  then the flash: a deep soft boom, bells of light, a breath of air, and a long reverb tail.
Writes assets/story/sounds/teleport.mp3 (the flash is at 2.3 s: js/08g-story.js starts it with the charge).
Run:  python3 tools/make_teleport_sound.py
      python3 tools/make_teleport_sound.py appear 1.1 4.5   -> appear.mp3: the same sound, shorter (Angel arrives, her flash at 1.1 s)
"""
import os, sys, subprocess
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt

NAME = sys.argv[1] if len(sys.argv) > 1 else 'teleport'
SR, LEN, HIT = 44100, float(sys.argv[3]) if len(sys.argv) > 3 else 7.0, float(sys.argv[2]) if len(sys.argv) > 2 else 2.3
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets/story/sounds/' + NAME + '.mp3')
t = np.arange(int(SR * LEN)) / SR
rng = np.random.default_rng(7)
L = np.zeros_like(t); R = np.zeros_like(t)

def add(sig, pan=0.0, gain=1.0):
    global L, R
    L += sig * gain * np.sqrt(0.5 * (1 - pan)); R += sig * gain * np.sqrt(0.5 * (1 + pan))

charge = np.clip(t / HIT, 0, 1)
pre = np.where(t < HIT, charge ** 2.2, 0) * np.where(t < HIT, 1, 0)
after = np.where(t >= HIT, 1, 0)
# the chord that swells (A minor add9), each note a little detuned left/right: wide and soft
for f, g in [(110, 0.5), (164.81, 0.35), (220, 0.32), (261.63, 0.22), (329.63, 0.2), (493.88, 0.12)]:
    env = pre + after * np.exp(-(t - HIT).clip(0) * 1.6) * 0.6
    add(np.sin(2 * np.pi * (f - 0.35) * t + rng.uniform(0, 6)) * env, -0.5, g * 0.22)
    add(np.sin(2 * np.pi * (f + 0.35) * t + rng.uniform(0, 6)) * env, 0.5, g * 0.22)
# the shimmer that rises an octave, trembling faster and faster
ph = 2 * np.pi * np.cumsum(880 * 2 ** charge) / SR
trem = 0.6 + 0.4 * np.sin(2 * np.pi * np.cumsum(5 + 12 * charge) / SR)
add(np.sin(ph) * trem * pre, 0.3, 0.07); add(np.sin(ph * 1.5) * trem * pre, -0.3, 0.04)
# air that grows brighter (noise through a lowpass that opens)
noise = rng.standard_normal(len(t))
air = np.zeros_like(t); blk = 2048
for i in range(0, len(t), blk):
    fc = 300 + 7000 * (charge[i] ** 2); sos = butter(2, min(fc, 18000) / (SR / 2), 'low', output='sos')
    air[i:i + blk] = sosfilt(sos, noise[i:i + blk])
add(air * pre * 0.9, 0.0, 0.09)
# the rumble under it
add(np.sin(2 * np.pi * np.cumsum(40 + 30 * charge) / SR) * pre, 0, 0.25)
# the flash: a deep soft boom
d = (t - HIT).clip(0)
boom = np.sin(2 * np.pi * np.cumsum(np.where(t >= HIT, 32 + 60 * np.exp(-d * 6), 0)) / SR) * np.exp(-d * 2.6) * after
add(boom, 0, 0.75)
click = sosfilt(butter(2, 2500 / (SR / 2), 'low', output='sos'), noise) * np.exp(-d * 60) * after
add(click, 0, 0.25)
# bells of light
for f, dec, pan in [(1318.5, 1.6, -0.6), (1760, 1.3, 0.5), (2093, 1.1, -0.2), (2637, 0.9, 0.7), (3520, 0.7, -0.7), (880, 2.0, 0.1)]:
    add(np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * np.exp(-d / dec) * after * (1 - np.exp(-d * 200)), pan, 0.06)
# a breath of air
whoosh = sosfilt(butter(2, [2000 / (SR / 2), 9000 / (SR / 2)], 'band', output='sos'), noise) * np.exp(-d * 4) * after
add(whoosh, 0, 0.22)
# the reverb: a long soft tail
ir_t = np.arange(int(SR * 3.0)) / SR
irL = rng.standard_normal(len(ir_t)) * np.exp(-ir_t * 2.2); irR = rng.standard_normal(len(ir_t)) * np.exp(-ir_t * 2.2)
sos = butter(2, 5000 / (SR / 2), 'low', output='sos'); irL = sosfilt(sos, irL); irR = sosfilt(sos, irR)
irL /= np.abs(irL).sum() ** 0.5 * 30; irR /= np.abs(irR).sum() ** 0.5 * 30
wetL = fftconvolve(L, irL)[:len(t)]; wetR = fftconvolve(R, irR)[:len(t)]
L = L * 0.75 + wetL * 0.9; R = R * 0.75 + wetR * 0.9
fade = np.clip((LEN - t) / 1.2, 0, 1); L *= fade; R *= fade
st = np.stack([L, R], 1); st *= 0.89 / np.abs(st).max()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '192k', OUT], input=st.astype(np.float32).tobytes(), check=True)
print(NAME + '.mp3', LEN, 's, flash at', HIT)
