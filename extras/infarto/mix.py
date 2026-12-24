import numpy as np, subprocess
from scipy.signal import butter, sosfilt
from scipy.io import wavfile
SR = 48000; OFF = .25; DUR = 1518 / 30
n = int(DUR * SR); t = np.arange(n) / SR
T = lambda x: x + OFF
def BEAT(x):
    return 72 if x < T(16.9) else 88 if x < T(25) else 112 if x < T(31.6) else 80 if x < T(36.6) else 128 if x < T(46.2) else 76
def ss(a, b, x):
    k = np.clip((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k)
def win(x, a, b, f=.3): return ss(a - f, a, x) * (1 - ss(b, b + f, x))
rng = np.random.default_rng(3)
lp = lambda x, fc, o=2: sosfilt(butter(o, fc, 'low', fs=SR, output='sos'), x)
hp = lambda x, fc, o=2: sosfilt(butter(o, fc, 'high', fs=SR, output='sos'), x)

# --- pad (Am F C G), detuned saws, lowpassed
pad = np.zeros(n)
chords = [[110, 220, 261.6, 329.6], [87.3, 174.6, 220, 261.6], [65.4, 130.8, 196, 261.6], [98, 196, 246.9, 293.7]]
i = 0
while i * 6.0 < DUR:
    a = i * 6.0; b = a + 6.6; m = (t >= a) & (t < b); tt = t[m] - a
    env = np.minimum(1, tt / 1.5) * np.minimum(1, np.maximum(0, (b - a - tt)) / 1.5)
    for f in chords[i % 4]:
        for d in (-.2, .2): pad[m] += env * (2 * ((tt * f * (1 + d / 100)) % 1) - 1) * .07
    i += 1
pad = lp(pad, 900, 4)
# tension rises in symptoms, calmer at end
pad *= .6 + .5 * win(t, T(36.6), T(46.3), .8) + .3 * win(t, T(25), T(31.5), .6)

# --- heartbeat: integrate phase like the renderer (dt=1/30)
beats = []; ph = 0; x = 0
while x < DUR:
    p0 = ph; ph += BEAT(x) / 60 / 30; x += 1 / 30
    if int(ph) > int(p0): beats.append(x)
hb = np.zeros(n)
def thump(t0, amp, f=55):
    k = int(t0 * SR); L = int(.22 * SR)
    if k + L >= n: return
    tt = np.arange(L) / SR; s = np.sin(2 * np.pi * (f + 40 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 22)
    hb[k:k + L] += amp * s
for b in beats:
    focus = .35 + .65 * (win(b, T(3.8), T(16.8), .5) + win(b, T(36.6), T(48), .5) + .6 * win(b, T(25), T(31.6), .5))
    thump(b, .9 * focus); thump(b + .17, .6 * focus, 48)

# --- whooshes at section changes
wh = np.zeros(n)
for c in [3.75, 6.65, 10.95, 16.85, 17.55, 22.35, 25.05, 31.65, 36.55, 42.95, 46.5]:
    k = int(T(c) * SR) - int(.35 * SR); L = int(.7 * SR)
    if k < 0 or k + L > n: continue
    tt = np.arange(L) / L; env = np.sin(np.pi * tt) ** 2
    s = rng.standard_normal(L); s = sosfilt(butter(2, [400 + 2500 * 0.5, 4000], 'band', fs=SR, output='sos'), s)
    wh[k:k + L] += .35 * env * s
# low hit on 112 and +37%
for c, amp in [(13.55, .9), (43.45, 1.0), (0.0, .7)]:
    k = int(T(c) * SR); L = int(1.2 * SR); tt = np.arange(L) / SR
    if k + L > n: continue
    wh[k:k + L] += amp * np.sin(2 * np.pi * (40 + 30 * np.exp(-tt * 8)) * tt) * np.exp(-tt * 3.5)

music = pad * .55 + hb * .9 + wh * .8
music = music / (np.abs(music).max() + 1e-9) * .5
wavfile.write('/home/user/inf/audio/music.wav', SR, (np.stack([music, music], 1) * 32767).astype(np.int16))
print('beats', len(beats))
