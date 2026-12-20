# NO LO SABÍAS — cuernos y rupturas. Ilustraciones 2D propias (PIL) -> ffmpeg. Uso: python3 render.py segs.json out.mp4 [t...]
import sys, json, math, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont

W, H, FPS = 1080, 1920, 30
CU = (227, 163, 114); CU2 = (196, 120, 72); WH = (240, 236, 228); DIM = (140, 150, 170)
NAVY = (11, 20, 38); SEP = (214, 178, 122); PAPER = (226, 208, 170); INK = (58, 40, 26)
PINK = (255, 72, 160); CYAN = (70, 215, 255); RED = (235, 70, 60)
F = 'assets/Montserrat.ttf'; FI = 'assets/Inter.ttf'
_fc = {}
def font(sz, w='ExtraBold', fam=F):
    k = (sz, w, fam)
    if k not in _fc:
        f = ImageFont.truetype(fam, sz)
        try: f.set_variation_by_name(w)
        except Exception: pass
        _fc[k] = f
    return _fc[k]
def ease(x): x = min(max(x, 0), 1); return 1 - (1 - x) ** 3
def mix(a, b, t): t = min(max(t, 0), 1); return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))

yy, xx = np.mgrid[0:H, 0:W]
r = np.sqrt(((xx - W / 2) / W) ** 2 + ((yy - H * 0.42) / H) ** 2)
g = np.clip(1 - r * 1.6, 0, 1)[..., None]
vig = np.clip(1.15 - r * 0.9, 0.55, 1)[..., None]
def mkbg(c0, c1): return ((np.array(c0) * (1 - g) + np.array(c1) * g) * vig).astype(np.float32)
BG = {'navy': mkbg((5, 9, 18), (18, 32, 60)), 'sepia': mkbg((14, 9, 5), (62, 44, 26)),
      'neon': mkbg((10, 4, 22), (52, 16, 66)), 'red': mkbg((10, 3, 4), (56, 12, 14))}
BGC = {'navy': NAVY, 'sepia': (30, 20, 12), 'neon': (24, 8, 38), 'red': (26, 6, 8)}
rng = np.random.default_rng(3)
GRAIN = [rng.normal(0, 5, (H, W, 1)).astype(np.float32) for _ in range(4)]

CUR = {'bg': NAVY}
def text(d, xy, s, sz, col=WH, w='ExtraBold', anchor='mm', fam=F, alpha=1.0):
    if alpha <= 0: return
    c = mix(CUR['bg'], col, alpha)
    d.text(xy, s, font=font(sz, w, fam), fill=c, anchor=anchor)
def title(d, s, lt, y=330, sz=78, col=WH, t0=0):
    a = ease((lt - t0) / 0.35)
    for i, line in enumerate(s.split('\n')):
        text(d, (W / 2, y + i * (sz * 1.18) + (1 - a) * 40), line, sz, col, alpha=a)
def logo(d, cx, cy, R, a=1.0, ring=1.0):
    c = mix(CUR['bg'], CU, a)
    d.arc([cx - R, cy - R, cx + R, cy + R], -90, -90 + 360 * ring, fill=c, width=max(3, R // 9))
    rr = R * 0.22; d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=c)
def hud(d, s, y=1740, alpha=1): text(d, (W / 2, y), s, 30, DIM, 'SemiBold', fam=FI, alpha=alpha)

# ---------- iconos propios ----------
GOLD = (236, 196, 90); GREEN = (90, 210, 140)
def card(d, box, a, fill=(24, 32, 52), out=(60, 70, 96), w=3, r=22):
    if a <= 0.01: return
    d.rounded_rectangle(box, r, fill=mix(CUR['bg'], fill, a), outline=mix(CUR['bg'], out, a), width=w)
def stamp(d, cx, cy, s, a, col=RED, word='ABSUELTO'):
    if a <= 0: return
    sz = int(120 * s * (1 + (1 - a) * .6))
    f = font(sz, 'Black'); bb = d.textbbox((0, 0), word, font=f)
    tw, th = bb[2] - bb[0], bb[3] - bb[1]
    im = Image.new('RGBA', (tw + 80, th + 80), (0, 0, 0, 0)); dd = ImageDraw.Draw(im)
    c = col + (int(255 * a),)
    dd.rounded_rectangle([6, 6, tw + 74, th + 74], 18, outline=c, width=12)
    dd.text(((tw + 80) / 2, (th + 80) / 2), word, font=f, fill=c, anchor='mm')
    im = im.rotate(-8, expand=True, resample=Image.BICUBIC)
    mw = 960 * (1 + (1 - a) * .6)
    if im.width > mw: im = im.resize((int(mw), int(im.height * mw / im.width)), Image.LANCZOS)
    STAMPS.append((im, (int(cx - im.width / 2), int(cy - im.height / 2))))
STAMPS = []
def gavel(d, cx, cy, s, col, ang=0):
    # mazo: cabeza + mango, rotado
    def R(x, y):
        c, sn = math.cos(ang), math.sin(ang); return (cx + (x * c - y * sn) * s, cy + (x * sn + y * c) * s)
    d.polygon([R(-120, -55), R(120, -55), R(120, 55), R(-120, 55)], fill=col)
    d.polygon([R(-140, -70), R(-110, -70), R(-110, 70), R(-140, 70)], fill=col)
    d.polygon([R(110, -70), R(140, -70), R(140, 70), R(110, 70)], fill=col)
    d.polygon([R(-14, 55), R(14, 55), R(14, 330), R(-14, 330)], fill=col)
def block(d, cx, by, s, col):
    d.rounded_rectangle([cx - 170 * s, by - 50 * s, cx + 170 * s, by], int(14 * s), fill=col)
def scales(d, cx, cy, s, col, tilt=0):
    d.rectangle([cx - 8 * s, cy - 260 * s, cx + 8 * s, cy + 220 * s], fill=col)
    d.polygon([(cx - 120 * s, cy + 250 * s), (cx + 120 * s, cy + 250 * s), (cx + 60 * s, cy + 210 * s), (cx - 60 * s, cy + 210 * s)], fill=col)
    dy = 300 * s * math.sin(tilt)
    lx, ly, rx, ry = cx - 300 * s, cy - 230 * s + dy, cx + 300 * s, cy - 230 * s - dy
    d.line([lx, ly, rx, ry], fill=col, width=int(14 * s))
    d.ellipse([cx - 22 * s, cy - 252 * s, cx + 22 * s, cy - 208 * s], fill=col)
    for x, y in ((lx, ly), (rx, ry)):
        d.line([x, y, x - 90 * s, y + 200 * s], fill=col, width=int(5 * s)); d.line([x, y, x + 90 * s, y + 200 * s], fill=col, width=int(5 * s))
        d.chord([x - 120 * s, y + 140 * s, x + 120 * s, y + 260 * s], 0, 180, fill=col)
def person(d, cx, by, s, col, fem=False):
    hy = by - 300 * s
    if fem: d.rounded_rectangle([cx - 46 * s, hy - 44 * s, cx + 46 * s, hy + 70 * s], int(36 * s), fill=col)
    d.ellipse([cx - 38 * s, hy - 40 * s, cx + 38 * s, hy + 40 * s], fill=col)
    d.rounded_rectangle([cx - 80 * s, by - 230 * s, cx + 80 * s, by], int(50 * s), fill=col)
    if fem: d.polygon([(cx - 80 * s, by - 120 * s), (cx + 80 * s, by - 120 * s), (cx + 110 * s, by), (cx - 110 * s, by)], fill=col)
def camera(d, cx, cy, s, col):
    d.rounded_rectangle([cx - 150 * s, cy - 60 * s, cx + 110 * s, cy + 60 * s], int(16 * s), fill=col)
    d.polygon([(cx + 110 * s, cy - 30 * s), (cx + 190 * s, cy - 60 * s), (cx + 190 * s, cy + 60 * s), (cx + 110 * s, cy + 30 * s)], fill=col)
    d.rectangle([cx - 40 * s, cy - 150 * s, cx - 10 * s, cy - 60 * s], fill=col)
    d.rectangle([cx - 140 * s, cy - 170 * s, cx + 90 * s, cy - 140 * s], fill=col)
    d.ellipse([cx - 120 * s, cy - 30 * s, cx - 80 * s, cy + 10 * s], fill=RED)
def coins(d, cx, by, n, s, col):
    for k in range(n):
        y = by - k * 34 * s
        d.ellipse([cx - 120 * s, y - 30 * s, cx + 120 * s, y + 30 * s], fill=mix(col, (0, 0, 0), .35))
        d.ellipse([cx - 120 * s, y - 44 * s, cx + 120 * s, y + 16 * s], fill=col)
    text(d, (cx, by - (n - 1) * 34 * s - 14 * s), '€', int(56 * s), mix(col, (0, 0, 0), .5), 'Black')
def bars(d, a, col=(120, 110, 100), y0=520, y1=1420):
    for k in range(9):
        x = 60 + k * 120
        d.rectangle([x, y0 - 10, x + 26, y0 + (y1 - y0) * a], fill=col)
    if a >= 1: d.rectangle([0, y0, W, y0 + 40], fill=col); d.rectangle([0, y1 - 40, W, y1], fill=col)
def stadium(d, cx, by, s, col):
    d.chord([cx - 460 * s, by - 380 * s, cx + 460 * s, by + 200 * s], 180, 360, fill=col)
    d.rectangle([cx - 460 * s, by - 90 * s, cx + 460 * s, by], fill=col)
    for k in range(7):
        x = cx - 390 * s + k * 130 * s
        d.rectangle([x, by - 70 * s, x + 60 * s, by - 20 * s], fill=CUR['bg'])
def xmark(d, cx, cy, r, a, col=RED):
    c = mix(CUR['bg'], col, a); w = max(4, int(r / 4))
    d.line([cx - r, cy - r, cx + r, cy + r], fill=c, width=w); d.line([cx - r, cy + r, cx + r, cy - r], fill=c, width=w)
def check(d, cx, cy, r, a, col=GREEN):
    c = mix(CUR['bg'], col, a); w = max(4, int(r / 4))
    d.line([cx - r, cy, cx - r * .3, cy + r * .7, cx + r, cy - r * .7], fill=c, width=w, joint='curve')
def fmt(v): return f"{int(v):,}".replace(',', '.')

# ---------- extra ----------
ELLA = (255, 96, 150); EL = (70, 200, 255)
def horns(d, cx, hy, s, col):
    for sg in (-1, 1):
        x0 = cx + sg * 22 * s
        d.polygon([(x0 - 14 * s, hy - 30 * s), (x0 + 16 * s, hy - 26 * s), (x0 + sg * 40 * s, hy - 100 * s)], fill=col)
def who(d, cx, by, s, col, fem, a=1.0, hornq=0.0):
    c = mix(CUR['bg'], col, a)
    person(d, cx, by, s, c, fem)
    if hornq > 0: horns(d, cx, by - 300 * s - 18 * s, s * (0.4 + 0.6 * hornq), mix(CUR['bg'], RED, hornq))
def hbar(d, x0, y, wmax, v, q, col, label, val, hi=1.0):
    d.rounded_rectangle([x0, y, x0 + wmax, y + 70], 18, fill=mix(CUR['bg'], (34, 40, 60), q))
    ww = int(wmax * v * q)
    if ww > 20: d.rounded_rectangle([x0, y, x0 + ww, y + 70], 18, fill=mix(CUR['bg'], col, q * hi))
    text(d, (x0, y - 34), label, 40, WH, 'Bold', anchor='lm', fam=FI, alpha=q * hi)
    text(d, (x0 + wmax, y - 34), val, 46, col, 'Black', anchor='rm', alpha=q * hi)

# ---------- escenas ----------
def s_hook(d, lt, T):
    a = ease(lt / .3)
    text(d, (W / 2, 330), '¿QUIÉN PONE', 104, WH, 'Black', alpha=a)
    text(d, (W / 2, 450), 'MÁS LOS CUERNOS?', 84, RED, 'Black', alpha=a)
    q1 = ease((lt - .3) / .35); q2 = ease((lt - .6) / .35)
    who(d, 320, 1250, 1.5, ELLA, True, q1, ease((lt - 1.0) / .3))
    who(d, 760, 1250, 1.5, EL, False, q2, ease((lt - 1.4) / .3) * 0.45)
    text(d, (320, 1330), 'ELLAS', 70, ELLA, 'Black', alpha=q1)
    text(d, (760, 1330), 'ELLOS', 70, EL, 'Black', alpha=q2)
    if lt > 2.2:
        q = ease((lt - 2.2) / .35)
        card(d, [110, 1440, W - 110, 1620], q, (24, 32, 52), CU, 4)
        text(d, (W / 2, 1505), 'La encuesta más seria de EE. UU.', 44, WH, 'Black', alpha=q)
        text(d, (W / 2, 1570), 'General Social Survey', 36, CU, 'SemiBold', fam=FI, alpha=q)
    hud(d, 'PAREJAS · LO QUE DICEN LOS DATOS')

def s_datos(d, lt, T):
    a = ease(lt / .3)
    text(d, (W / 2, 330), 'GENTE CASADA', 90, WH, 'Black', alpha=a)
    text(d, (W / 2, 425), 'de 25 a 54 años', 52, CU, 'SemiBold', fam=FI, alpha=a)
    text(d, (W / 2, 520), '¿Ha sido infiel estando casado/a?', 40, DIM, 'SemiBold', fam=FI, alpha=a)
    base = 1420; hmax = 700
    for i, (lab, v, col, t0, fem) in enumerate([('ELLAS', 14, ELLA, 2.9, True), ('ELLOS', 11, EL, 5.9, False)]):
        q = ease((lt - t0) / .6); x = 300 + i * 480
        h = hmax * v / 14 * q
        d.rounded_rectangle([x - 130, base - 6, x + 130, base], 4, fill=mix(CUR['bg'], DIM, a))
        if h > 10: d.rounded_rectangle([x - 110, base - h, x + 110, base], 20, fill=mix(CUR['bg'], col, min(1, q * 1.5)))
        if q > 0: text(d, (x, base - h - 70), f'{int(round(v * q))} %', 110, col, 'Black', alpha=min(1, q * 2))
        text(d, (x, base + 70), lab, 64, col, 'Black', alpha=a)
    hud(d, 'GSS 2021-22 · ANÁLISIS INSTITUTE FOR FAMILY STUDIES (2025)')

def s_empate(d, lt, T):
    a = ease(lt / .3)
    text(d, (W / 2, 340), 'OJO', 140, GOLD, 'Black', alpha=a)
    text(d, (W / 2, 470), '14 % vs 11 %', 84, WH, 'Black', alpha=a)
    tilt = 0.12 * max(0, 1 - lt / 1.6) * math.cos(lt * 6)
    scales(d, W / 2, 1000, 1.05, mix(CUR['bg'], CU2, a), tilt)
    text(d, (W / 2 - 315, 1080 + 300 * 1.05 * math.sin(tilt)), 'ELLAS', 44, ELLA, 'Black', alpha=a)
    text(d, (W / 2 + 315, 1080 - 300 * 1.05 * math.sin(tilt)), 'ELLOS', 44, EL, 'Black', alpha=a)
    stamp(d, W / 2, 1440, 1.0, ease((lt - 2.4) / .25), GOLD, 'EMPATE')
    q = ease((lt - 2.9) / .35)
    text(d, (W / 2, 1600), 'la diferencia no es estadísticamente significativa', 34, DIM, 'SemiBold', fam=FI, alpha=q)
    hud(d, 'LO DICE EL PROPIO ESTUDIO')

def s_tendencia(d, lt, T):
    a = ease(lt / .3)
    text(d, (W / 2, 330), 'LO SORPRENDENTE', 92, WH, 'Black', alpha=a)
    text(d, (W / 2, 430), '% casados/as infieles (25-54 años)', 40, DIM, 'SemiBold', fam=FI, alpha=a)
    x0, x1, y0, y1 = 170, 930, 1300, 620   # y for 0% and 25%
    def Y(v): return y0 + (y1 - y0) * v / 25
    d.line([x0, y0, x1, y0], fill=mix(CUR['bg'], DIM, a), width=4)
    for v in (10, 20):
        d.line([x0, Y(v), x1, Y(v)], fill=mix(CUR['bg'], (40, 50, 70), a), width=2)
        text(d, (x0 - 20, Y(v)), f'{v}%', 32, DIM, 'SemiBold', anchor='rm', fam=FI, alpha=a)
    text(d, (x0 + 40, y0 + 50), 'AÑOS 90', 40, WH, 'Bold', fam=FI, alpha=a)
    text(d, (x1 - 40, y0 + 50), '2021-22', 40, WH, 'Bold', fam=FI, alpha=a)
    # hombres ~20 -> 17 -> 11 ; mujeres ~14 estable
    for pts, col, t0, lab in ((((0, 20), (.65, 17), (1, 11)), EL, 0.0, 'ELLOS'), (((0, 14), (.65, 13), (1, 14)), ELLA, 2.8, 'ELLAS')):
        q = ease((lt - t0) / 1.4)
        if q <= 0: continue
        P = [(x0 + 40 + (x1 - x0 - 80) * u, Y(v)) for u, v in pts]
        # interpolate along
        tot = q * (len(P) - 1); seg = []
        for k in range(len(P) - 1):
            if tot <= 0: break
            f = min(1, tot); seg.append(P[k]); seg.append((P[k][0] + (P[k + 1][0] - P[k][0]) * f, P[k][1] + (P[k + 1][1] - P[k][1]) * f)); tot -= 1
        d.line(seg, fill=col, width=12, joint='curve')
        e = seg[-1]; d.ellipse([e[0] - 16, e[1] - 16, e[0] + 16, e[1] + 16], fill=col)
        text(d, (P[0][0] + 10, P[0][1] - 50), lab, 44, col, 'Black', anchor='lm', alpha=min(1, q * 3))
    q = ease((lt - 1.2) / .3)
    card(d, [110, 1440, 520, 1620], q, (16, 30, 50), EL, 4)
    text(d, (315, 1500), 'ELLOS', 44, EL, 'Black', alpha=q); text(d, (315, 1565), '↓ han bajado', 40, WH, 'Bold', fam=FI, alpha=q)
    q = ease((lt - 4.0) / .3)
    card(d, [560, 1440, W - 110, 1620], q, (40, 16, 30), ELLA, 4)
    text(d, (765, 1500), 'ELLAS', 44, ELLA, 'Black', alpha=q); text(d, (765, 1565), '= igual', 40, WH, 'Bold', fam=FI, alpha=q)
    hud(d, 'GSS · INSTITUTE FOR FAMILY STUDIES (2025)')

def s_rompe(d, lt, T):
    a = ease(lt / .3)
    text(d, (W / 2, 330), '¿QUIÉN ROMPE?', 110, WH, 'Black', alpha=a)
    q = ease((lt - 1.1) / .3)
    text(d, (W / 2, 470), 'DIVORCIOS', 60, CU, 'Black', alpha=q)
    for k in range(10):
        qq = ease((lt - 1.3 - k * .1) / .25)
        if qq <= 0: continue
        r, c = divmod(k, 5); cx = 190 + c * 175; by = 860 + r * 340
        on = k < 7 and lt > 2.6
        who(d, cx, by, .78, ELLA if on else (70, 78, 100), on, qq)
    q2 = ease((lt - 2.6) / .35)
    text(d, (W / 2, 1290), '7 de cada 10 los piden ELLAS', 54, ELLA, 'Black', alpha=q2)
    q3 = ease((lt - 4.3) / .35)
    card(d, [110, 1400, W - 110, 1640], q3, (24, 32, 52), CU, 4)
    text(d, (W / 2, 1470), 'Parejas sin casar', 50, WH, 'Black', alpha=q3)
    text(d, (W / 2, 1565), 'rompen 50 / 50', 66, GOLD, 'Black', alpha=ease((lt - 5.2) / .3))
    hud(d, 'ROSENFELD · STANFORD · 2015 · EE. UU. (69 %)')

def s_motivos(d, lt, T):
    a = ease(lt / .3)
    text(d, (W / 2, 330), '¿POR QUÉ SE ACABA?', 80, WH, 'Black', alpha=a)
    text(d, (W / 2, 425), 'lo que cuentan los divorciados', 42, DIM, 'SemiBold', fam=FI, alpha=a)
    hi = lt > 3.3
    rows = [('Falta de compromiso', .75, '75 %', GOLD, 1.2), ('Infidelidad', .60, '60 %', RED, 1.4), ('Demasiadas peleas', .58, '58 %', CYAN, 1.6)]
    for i, (lab, v, s, col, t0) in enumerate(rows):
        q = ease((lt - t0) / .5)
        if q <= 0: continue
        dim = 1.0 if (not hi or i == 0) else 0.45
        if lt > 6.0: dim = 1.0 if i == 1 else 0.45
        hbar(d, 130, 620 + i * 190, W - 260, v, q, col, lab, s, dim)
    if lt > 6.0:
        q = ease((lt - 6.0) / .35)
        card(d, [90, 1220, W - 90, 1620], q, (40, 14, 20), RED, 5)
        text(d, (W / 2, 1300), 'LA GOTA QUE', 70, WH, 'Black', alpha=q)
        text(d, (W / 2, 1385), 'COLMA EL VASO', 70, WH, 'Black', alpha=q)
        q2 = ease((lt - 8.0) / .3)
        text(d, (W / 2, 1520), 'INFIDELIDAD', 100, RED, 'Black', alpha=q2)
    hud(d, 'SCOTT ET AL. 2013 · 52 DIVORCIADOS · EE. UU.')

def s_final(d, lt, T):
    a = ease(lt / .4)
    text(d, (W / 2, 360), '¿Quién es', 92, WH, 'Black', alpha=a)
    text(d, (W / 2, 470), 'más infiel hoy?', 100, CU, 'Black', alpha=a)
    for i, (lab, col, fem) in enumerate([('ELLOS', EL, False), ('ELLAS', ELLA, True)]):
        q = ease((lt - 1.6 - i * .5) / .35)
        x0 = 120 + i * 450
        card(d, [x0, 640, x0 + 390, 1160], q, mix((20, 20, 30), col, .2), col, 6, 40)
        who(d, x0 + 195, 1010, .9, col, fem, q)
        text(d, (x0 + 195, 1090), lab, 72, col, 'Black', alpha=q)
    q2 = ease((lt - 3.3) / .4)
    text(d, (W / 2, 1300), 'Te leo en comentarios', 62, WH, 'Black', alpha=q2)
    for k in range(3):
        y = 1380 + k * 50 + 12 * math.sin(lt * 5 - k)
        d.polygon([(W / 2 - 40, y), (W / 2 + 40, y), (W / 2, y + 36)], fill=mix(CUR['bg'], CU, q2 * (1 - k * .25)))
    hud(d, 'PAREJAS · CUERNOS Y RUPTURAS')

def s_brand(d, lt, T):
    q = ease(lt / .6)
    logo(d, W / 2, 820, 120, q, ring=q)
    text(d, (W / 2, 1060), 'NO LO SABÍAS', 96, WH, 'Black', alpha=q)
    text(d, (W / 2, 1150), 'El mundo tiene más historias', 40, CU, 'SemiBold', fam=FI, alpha=ease((lt - .6) / .5))

SC = dict(hook=(s_hook, 'red'), datos=(s_datos, 'navy'), empate=(s_empate, 'sepia'), tendencia=(s_tendencia, 'navy'),
          rompe=(s_rompe, 'neon'), motivos=(s_motivos, 'navy'), final=(s_final, 'red'), brand=(s_brand, 'navy'))
def frame(t, segs):
    for i, (name, a, b) in enumerate(segs):
        if a <= t < b or i == len(segs) - 1: break
    fn, bg = SC[name]; CUR['bg'] = BGC[bg]
    im = Image.fromarray(np.clip(BG[bg] + GRAIN[int(t * FPS) % 4], 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(im)
    lt = t - a
    STAMPS.clear()
    fn(d, lt, b - a)
    for st, pos in STAMPS: im.paste(st, pos, st)
    d = ImageDraw.Draw(im)
    if name != 'brand':
        logo(d, 90, 120, 26); text(d, (130, 120), 'NO LO SABÍAS', 30, WH, 'ExtraBold', anchor='lm')
    if lt < 0.12 and i > 0:
        k = (1 - lt / 0.12) * 0.35
        im = Image.blend(im, Image.new('RGB', (W, H), (255, 230, 210)), k)
    return im

if __name__ == '__main__':
    segs = json.load(open(sys.argv[1])); out = sys.argv[2]
    if len(sys.argv) > 3:
        for t in sys.argv[3:]: frame(float(t), segs).save(f'frames/t{t}.jpg', quality=85)
        sys.exit()
    END = segs[-1][2]; N = int(round(END * FPS))
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                          '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
    for f in range(N): p.stdin.write(frame(f / FPS, segs).tobytes())
    p.stdin.close(); p.wait(); print('ok', N)
