import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile
SR = 48000; OFF = .25; DUR = 1492 / 30
n = int(DUR * SR); t = np.arange(n) / SR
T = lambda x: x + OFF
def ss(a, b, x):
    k = np.clip((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k)
def win(x, a, b, f=.3): return ss(a - f, a, x) * (1 - ss(b, b + f, x))
rng = np.random.default_rng(7)
lp = lambda x, fc, o=2: sosfilt(butter(o, fc, 'low', fs=SR, output='sos'), x)
# pad: D minor-ish progression, airy
pad = np.zeros(n); chords = [[146.8, 220, 293.7, 349.2], [116.5, 233.1, 293.7, 349.2], [130.8, 196, 261.6, 329.6], [110, 220, 277.2, 329.6]]
i = 0
while i * 6 < DUR:
    a = i * 6.; b = a + 6.6; m = (t >= a) & (t < b); tt = t[m] - a
    env = np.minimum(1, tt / 1.5) * np.minimum(1, np.maximum(0, b - a - tt) / 1.5)
    for f in chords[i % 4]:
        for d in (-.25, .25): pad[m] += env * (2 * ((tt * f * (1 + d / 100)) % 1) - 1) * .06
    i += 1
pad = lp(pad, 1100, 4) * (.7 + .3 * win(t, T(23.7), T(36), .8) - .3 * win(t, T(13.5), T(18.3), .3))
# pulse (soft kick) on beats except MRI
kick = np.zeros(n)
for b in np.arange(T(5.9), T(43.7), 60 / 96):
    if T(13.5) < b < T(18.3): continue
    k = int(b * SR); L = int(.18 * SR); tt = np.arange(L) / SR
    if k + L < n: kick[k:k + L] += np.sin(2 * np.pi * (50 + 60 * np.exp(-tt * 35)) * tt) * np.exp(-tt * 20) * .55
# MRI hum (gradient coil knocking)
mri = win(t, T(13.5), T(18.3), .2) * (np.sign(np.sin(2 * np.pi * 7.5 * t)) * .5 + .5) * np.sin(2 * np.pi * 620 * t) * .12
# cracks: sharp clicks + body
fx = np.zeros(n)
def crack(t0, amp=1.):
    k = int(t0 * SR); L = int(.09 * SR)
    if k < 0 or k + L >= n: return
    tt = np.arange(L) / SR; s = rng.standard_normal(L) * np.exp(-tt * 140) + .6 * np.sin(2 * np.pi * 1800 * tt) * np.exp(-tt * 90) + .5 * np.sin(2 * np.pi * 220 * tt) * np.exp(-tt * 45)
    fx[k:k + L] += amp * s
for j in range(4): crack(T(.42 + j * .13), .9)
crack(T(12.3), 1.2); crack(T(17.45), 1.0)
x = T(25.6)
while x < T(31.4): crack(x + .33 * 1.15, .55); x += 1.15
# bubble "bloop"
for c in (12.3, 17.45):
    k = int(T(c) * SR); L = int(.35 * SR); tt = np.arange(L) / SR
    fx[k:k + L] += .35 * np.sin(2 * np.pi * (300 + 500 * tt) * tt) * np.exp(-tt * 12)
# whooshes at section changes
for c in [5.9, 6.9, 13.45, 18.85, 23.7, 24.6, 36.2, 40.2, 43.85, 46.05]:
    k = int(T(c) * SR) - int(.35 * SR); L = int(.7 * SR)
    if k < 0 or k + L > n: continue
    e = np.sin(np.pi * np.arange(L) / L) ** 2; s = sosfilt(butter(2, [700, 4500], 'band', fs=SR, output='sos'), rng.standard_normal(L))
    fx[k:k + L] += .3 * e * s
for c, amp in [(0.0, .8), (1.6, .7), (32.6, .6), (46.05, .7)]:
    k = int(T(c) * SR); L = int(1.2 * SR); tt = np.arange(L) / SR
    if k + L <= n: fx[k:k + L] += amp * np.sin(2 * np.pi * (40 + 30 * np.exp(-tt * 8)) * tt) * np.exp(-tt * 3.5)
fade = 1 - ss(DUR - 1.2, DUR, t)
music = (pad * .6 + kick * .7 + mri) * fade; music = music / np.abs(music).max() * .45
fxs = fx / np.abs(fx).max() * .7
wavfile.write('/home/user/nud/audio/music.wav', SR, (np.stack([music] * 2, 1) * 32767).astype(np.int16))
wavfile.write('/home/user/nud/audio/fx.wav', SR, (np.stack([fxs] * 2, 1) * 32767).astype(np.int16))
