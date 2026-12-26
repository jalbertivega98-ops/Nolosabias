import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile
SR = 48000; OFF = .25; DUR = 1446 / 30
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
pad = lp(pad, 1500, 4)
hb = np.zeros(n)
def breath(c, L, amp, up):
    k = int(c * SR); m = int(L * SR)
    if k < 0 or k + m > n: return
    e = np.sin(np.pi * np.arange(m) / m) ** 1.5; f = sosfilt(butter(2, [700, 4000] if up else [300, 2500], 'band', fs=SR, output='sos'), rng.standard_normal(m))
    hb[k:k + m] += amp * e * f
for c in [T(2.9), T(30.0), T(31.6)]: breath(c, 1.1, .5, 0)
x = T(20.9)
while x < T(32.5): breath(x, 1.6, .18, 1); breath(x + 1.8, 1.8, .22, 0); x += 3.6
x = T(33.2)
while x < T(36.8): breath(x, .35, .35, 1); breath(x + .38, .35, .35, 0); x += .76
water = np.zeros(n)
fx = np.zeros(n)
for c in [2.8, 4.1, 8.8, 11.5, 13.4, 17.8, 20.9, 25.0, 29.4, 33.1, 36.9, 42.2, 44.6]:
    k = int(T(c) * SR) - int(.35 * SR); L = int(.7 * SR)
    if k < 0 or k + L > n: continue
    e = np.sin(np.pi * np.arange(L) / L) ** 2; fx[k:k + L] += .3 * e * sosfilt(butter(2, [500, 3500], 'band', fs=SR, output='sos'), rng.standard_normal(L))
for c, amp in [(0.0, .8), (2.8, .6), (10.4, .6), (20.2, .7), (35.0, .6), (44.6, .7)]:
    k = int(T(c) * SR); L = int(1.2 * SR); tt = np.arange(L) / SR
    if k + L <= n: fx[k:k + L] += amp * np.sin(2 * np.pi * (40 + 30 * np.exp(-tt * 8)) * tt) * np.exp(-tt * 3.5)
# bubbles
for _ in range(0):
    c = rng.uniform(0, DUR - .3); k = int(c * SR); L = int(.08 * SR); tt = np.arange(L) / SR; f0 = rng.uniform(400, 1400)
    fx[k:k + L] += .08 * np.sin(2 * np.pi * (f0 + 3000 * tt) * tt) * np.exp(-tt * 40)
fade = 1 - ss(DUR - 1.2, DUR, t)
music = (pad * .6 + water + hb * .9) * fade; music = music / np.abs(music).max() * .45
fxs = fx / np.abs(fx).max() * .6
wavfile.write('audio/music.wav', SR, (np.stack([music] * 2, 1) * 32767).astype(np.int16))
wavfile.write('audio/fx.wav', SR, (np.stack([fxs] * 2, 1) * 32767).astype(np.int16))
