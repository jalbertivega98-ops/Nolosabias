import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile
SR = 48000; OFF = .25; DUR = 1728 / 30
n = int(DUR * SR); t = np.arange(n) / SR
T = lambda x: x + OFF
def ss(a, b, x):
    k = np.clip((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k)
def ssf(a, b, x): k = min(1, max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k)
def win(x, a, b, f=.3): return ss(a - f, a, x) * (1 - ss(b, b + f, x))
rng = np.random.default_rng(11)
lp = lambda x, fc, o=2: sosfilt(butter(o, fc, 'low', fs=SR, output='sos'), x)
pad = np.zeros(n); chords = [[110, 164.8, 220, 261.6], [87.3, 130.8, 220, 261.6], [98, 146.8, 196, 246.9], [82.4, 123.5, 196, 246.9]]
i = 0
while i * 6 < DUR:
    a = i * 6.; b = a + 6.6; m = (t >= a) & (t < b); tt = t[m] - a
    env = np.minimum(1, tt / 1.5) * np.minimum(1, np.maximum(0, b - a - tt) / 1.5)
    for f in chords[i % 4]:
        for d in (-.25, .25): pad[m] += env * (2 * ((tt * f * (1 + d / 100)) % 1) - 1) * .06
    i += 1
depth = np.clip(.15 * ss(T(22), T(27.5), t) + .45 * ss(T(30.8), T(36), t) + .4 * ss(T(46.2), T(49.4), t), 0, 1)
pad = lp(pad, 1400, 4) * .8 + lp(pad, 400, 4) * .4  # darker
water = lp(rng.standard_normal(n), 300, 2) * .25 * (.6 + .4 * np.sin(2 * np.pi * .1 * t))
def BEAT(x): return 72 if x < T(10.4) else 72 - 42 * ssf(T(10.4), T(13.6), x) if x < T(14.4) else 38 if x < T(46) else 60
beats = []; ph = 0; x = 0
while x < DUR:
    p0 = ph; ph += BEAT(x) / 60 / 30; x += 1 / 30
    if int(ph) > int(p0): beats.append(x)
hb = np.zeros(n)
def thump(t0, amp, f=55):
    k = int(t0 * SR); L = int(.22 * SR)
    if k + L >= n: return
    tt = np.arange(L) / SR; hb[k:k + L] += amp * np.sin(2 * np.pi * (f + 40 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 22)
for b in beats:
    foc = .35 + .65 * float(win(np.array(b), T(10.7), T(14.6), .5)) + .2
    thump(b, .9 * foc); thump(b + .17, .6 * foc, 48)
fx = np.zeros(n)
for c in [3.85, 6.8, 10.9, 14.85, 16.85, 22.05, 30.9, 36.4, 41.4, 46.25, 49.65, 53.2]:
    k = int(T(c) * SR) - int(.35 * SR); L = int(.7 * SR)
    if k < 0 or k + L > n: continue
    e = np.sin(np.pi * np.arange(L) / L) ** 2; fx[k:k + L] += .3 * e * sosfilt(butter(2, [500, 3500], 'band', fs=SR, output='sos'), rng.standard_normal(L))
for c, amp in [(0.0, .8), (1.9, .7), (6.8, .5), (26.2, .7), (33.3, .6), (46.25, .8), (50.7, .6)]:
    k = int(T(c) * SR); L = int(1.2 * SR); tt = np.arange(L) / SR
    if k + L <= n: fx[k:k + L] += amp * np.sin(2 * np.pi * (40 + 30 * np.exp(-tt * 8)) * tt) * np.exp(-tt * 3.5)
# bubbles
for _ in range(60):
    c = rng.uniform(0, DUR - .3); k = int(c * SR); L = int(.08 * SR); tt = np.arange(L) / SR; f0 = rng.uniform(400, 1400)
    fx[k:k + L] += .08 * np.sin(2 * np.pi * (f0 + 3000 * tt) * tt) * np.exp(-tt * 40)
fade = 1 - ss(DUR - 1.2, DUR, t)
music = (pad * .6 + water + hb * .9) * fade; music = music / np.abs(music).max() * .45
fxs = fx / np.abs(fx).max() * .6
wavfile.write('audio/music.wav', SR, (np.stack([music] * 2, 1) * 32767).astype(np.int16))
wavfile.write('audio/fx.wav', SR, (np.stack([fxs] * 2, 1) * 32767).astype(np.int16))
