# NO LO SABÍAS — GTA 6 y Bonnie & Clyde. Ilustraciones 2D propias (PIL) -> ffmpeg. Uso: python3 render.py segs.json out.mp4 [t...]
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

# ---------- ilustraciones propias ----------
def man(d, cx, by, s, col, era='old'):
    # by = base (pies); s escala (altura ~ 520*s)
    hx, hy = cx, by - 470 * s
    d.ellipse([hx - 42*s, hy - 50*s, hx + 42*s, hy + 50*s], fill=col)
    d.polygon([(cx - 95*s, by - 400*s), (cx + 95*s, by - 400*s), (cx + 80*s, by - 170*s), (cx - 80*s, by - 170*s)], fill=col)
    d.rounded_rectangle([cx - 98*s, by - 410*s, cx + 98*s, by - 330*s], int(30*s), fill=col)
    d.polygon([(cx - 78*s, by - 175*s), (cx - 5*s, by - 175*s), (cx - 20*s, by), (cx - 70*s, by)], fill=col)
    d.polygon([(cx + 78*s, by - 175*s), (cx + 5*s, by - 175*s), (cx + 20*s, by), (cx + 70*s, by)], fill=col)
    d.rectangle([hx - 16*s, hy + 40*s, hx + 16*s, hy + 70*s], fill=col)
    if era == 'old':  # sombrero fedora
        d.ellipse([hx - 80*s, hy - 50*s, hx + 80*s, hy - 22*s], fill=col)
        d.rounded_rectangle([hx - 48*s, hy - 95*s, hx + 48*s, hy - 35*s], int(16*s), fill=col)
    else:  # gorra hacia atrás / pelo corto
        d.pieslice([hx - 46*s, hy - 58*s, hx + 46*s, hy + 10*s], 180, 360, fill=col)
def woman(d, cx, by, s, col, era='old'):
    hx, hy = cx, by - 455 * s
    if era != 'old':  # melena larga
        d.rounded_rectangle([hx - 52*s, hy - 50*s, hx + 52*s, hy + 120*s], int(40*s), fill=col)
    d.ellipse([hx - 38*s, hy - 46*s, hx + 38*s, hy + 46*s], fill=col)
    d.rectangle([hx - 13*s, hy + 36*s, hx + 13*s, hy + 66*s], fill=col)
    d.polygon([(cx - 70*s, by - 385*s), (cx + 70*s, by - 385*s), (cx + 48*s, by - 250*s), (cx - 48*s, by - 250*s)], fill=col)
    d.rounded_rectangle([cx - 74*s, by - 392*s, cx + 74*s, by - 330*s], int(26*s), fill=col)
    if era == 'old':  # falda años 30 + boina
        d.polygon([(cx - 48*s, by - 255*s), (cx + 48*s, by - 255*s), (cx + 82*s, by - 80*s), (cx - 82*s, by - 80*s)], fill=col)
        d.rectangle([cx - 40*s, by - 85*s, cx - 20*s, by], fill=col); d.rectangle([cx + 20*s, by - 85*s, cx + 40*s, by], fill=col)
        d.ellipse([hx - 60*s, hy - 62*s, hx + 44*s, hy - 18*s], fill=col)
        d.ellipse([hx - 6*s, hy - 74*s, hx + 8*s, hy - 60*s], fill=col)
    else:  # vaqueros
        d.polygon([(cx - 50*s, by - 255*s), (cx + 50*s, by - 255*s), (cx + 46*s, by), (cx + 12*s, by), (cx, by - 150*s), (cx - 12*s, by), (cx - 46*s, by)], fill=col)
def car30(d, cx, cy, s, col, win=(0, 0, 0), wheel=None):
    wheel = wheel or col
    d.rounded_rectangle([cx - 260*s, cy - 60*s, cx + 260*s, cy + 40*s], int(30*s), fill=col)       # carrocería
    d.polygon([(cx - 120*s, cy - 60*s), (cx - 90*s, cy - 150*s), (cx + 90*s, cy - 150*s), (cx + 130*s, cy - 60*s)], fill=col)  # cabina
    d.polygon([(cx - 100*s, cy - 70*s), (cx - 78*s, cy - 135*s), (cx - 8*s, cy - 135*s), (cx - 8*s, cy - 70*s)], fill=win)
    d.polygon([(cx + 8*s, cy - 70*s), (cx + 8*s, cy - 135*s), (cx + 78*s, cy - 135*s), (cx + 110*s, cy - 70*s)], fill=win)
    for wx in (-170, 170):
        d.pieslice([cx + (wx - 85)*s, cy - 40*s, cx + (wx + 85)*s, cy + 110*s], 180, 360, fill=col)  # guardabarros
        d.ellipse([cx + (wx - 58)*s, cy + 2*s, cx + (wx + 58)*s, cy + 118*s], fill=(20, 14, 10))
        d.ellipse([cx + (wx - 22)*s, cy + 38*s, cx + (wx + 22)*s, cy + 82*s], fill=wheel)
    d.ellipse([cx + 236*s, cy - 50*s, cx + 266*s, cy - 20*s], fill=(255, 230, 160))
def palm(d, x, by, s, col):
    pts = [(x + math.sin(k / 10) * 40 * s * (k / 10), by - k * 60 * s) for k in range(11)]
    d.line(pts, fill=col, width=int(22 * s))
    tx, ty = pts[-1]
    for a in range(0, 360, 45):
        rad = math.radians(a + 10)
        ex, ey = tx + math.cos(rad) * 190 * s, ty + math.sin(rad) * 70 * s + abs(math.cos(rad)) * 60 * s
        d.line([tx, ty, (tx + ex) / 2, ty - 30 * s, ex, ey], fill=col, width=int(16 * s), joint='curve')
def pistol(d, x, y, s, col):
    d.rounded_rectangle([x, y, x + 230*s, y + 48*s], int(10*s), fill=col)
    d.polygon([(x + 150*s, y + 40*s), (x + 225*s, y + 40*s), (x + 250*s, y + 150*s), (x + 190*s, y + 160*s)], fill=col)
    d.arc([x + 110*s, y + 30*s, x + 170*s, y + 100*s], 0, 180, fill=col, width=int(10*s))
def bars(d, a, col=(120, 110, 100)):
    for k in range(9):
        x = 60 + k * 120
        d.rectangle([x, -10 + (1 - a) * -1900, x + 26, H * a], fill=col)
    if a >= 1: d.rectangle([0, 520, W, 560], fill=col); d.rectangle([0, 1380, W, 1420], fill=col)
def neon_couple(d, cx, by, s, a=1):
    man(d, cx - 80*s, by, s, mix(CUR['bg'], CYAN, a), 'new'); woman(d, cx + 80*s, by, s, mix(CUR['bg'], PINK, a), 'new')
def old_couple(d, cx, by, s, a=1, col=SEP):
    man(d, cx - 85*s, by, s, mix(CUR['bg'], col, a), 'old'); woman(d, cx + 85*s, by, s, mix(CUR['bg'], col, a), 'old')
def sun(d, cx, cy, R, a=1):
    for k in range(10):
        c = mix(PINK, (255, 190, 80), k / 9)
        y0 = cy - R + k * 2 * R / 10
        d.chord([cx - R, cy - R, cx + R, cy + R], 0, 360, fill=None)
    d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=mix(CUR['bg'], (255, 130, 110), a))
    for k in range(5):
        y = cy + 10 + k * R * .18
        d.rectangle([cx - R, y, cx + R, y + 6 + k * 3], fill=CUR['bg'])
def counter(v): return f"{int(v):,}".replace(',', '.')

# ---------- escenas ----------
def s_hook(d, lt, T):
    q = ease(lt / .6)
    sun(d, W/2, 1000, 260, q)
    palm(d, 150, 1500, 1.2, mix(CUR['bg'], (40, 10, 50), 1)); palm(d, 930, 1500, 1.0, (40, 10, 50))
    d.rectangle([0, 1440, W, H], fill=(16, 6, 26))
    neon_couple(d, W/2, 1450, 1.15, q)
    title(d, 'JASON Y LUCÍA', lt, y=300, sz=86)
    text(d, (W/2, 410), 'GTA 6', 54, PINK, 'Black', alpha=ease(lt / .5))
    if lt > 2.6:
        a = ease((lt - 2.6) / .5)
        d.rounded_rectangle([110, 1560, W - 110, 1700], 26, fill=mix(CUR['bg'], (40, 14, 50), a), outline=mix(CUR['bg'], CU, a), width=5)
        text(d, (W/2, 1630), '¿una pareja real de 1930?', 52, CU, 'Black', alpha=a)
    hud(d, 'TEORÍA · ILUSTRACIÓN PROPIA, NO OFICIAL', y=1790)

def s_origen(d, lt, T):
    text(d, (W/2, 330), 'ENERO 1930', 110, SEP, 'Black', alpha=ease(lt / .4))
    text(d, (W/2, 450), 'DALLAS, TEXAS', 52, WH, 'ExtraBold', alpha=ease((lt - 1.6) / .4))
    for i, (n, age, t0, x) in enumerate([('BONNIE PARKER', '19', 3.0, 290), ('CLYDE BARROW', '20', 5.1, 790)]):
        a = ease((lt - t0) / .5)
        if a <= 0: continue
        d.rounded_rectangle([x - 230, 620 + (1-a)*60, x + 230, 1380 + (1-a)*60], 20, fill=mix(CUR['bg'], PAPER, a))
        d.rectangle([x - 200, 650 + (1-a)*60, x + 200, 1160 + (1-a)*60], fill=mix(CUR['bg'], (120, 96, 66), a))
        (woman if i == 0 else man)(d, x, 1160 + (1-a)*60, .95, mix(CUR['bg'], (50, 34, 22), a), 'old')
        text(d, (x, 1230 + (1-a)*60), n, 40, INK, 'Black', alpha=a)
        text(d, (x, 1310 + (1-a)*60), age + ' años', 52, (150, 60, 30), 'Black', alpha=a)
    hud(d, 'ESTADOS UNIDOS · GRAN DEPRESIÓN')

def s_carcel(d, lt, T):
    # se conocen -> él a la cárcel -> ella le cuela una pistola
    if lt < 2.0:
        a = ease(lt / .4)
        old_couple(d, W/2, 1350, 1.2, a)
        text(d, (W/2, 380), 'Se conocen', 90, WH, 'Black', alpha=a)
        text(d, (W/2, 490), 'en casa de una amiga', 50, SEP, 'ExtraBold', alpha=a)
    else:
        a = ease((lt - 2.0) / .35)
        man(d, W/2, 1350, 1.2, (150, 120, 90), 'old')
        bars(d, a)
        d.rectangle([0, 300, W, 560], fill=CUR['bg']); d.rectangle([0, 1690, W, 1880], fill=CUR['bg'])
        text(d, (W/2, 380), 'Semanas después:', 64, WH, 'Black', alpha=a)
        text(d, (W/2, 480), 'CÁRCEL', 110, RED, 'Black', alpha=a)
        if lt > 5.1:
            b = ease((lt - 5.1) / .7)
            pistol(d, -300 + 560 * b, 1460, 1.3, SEP)
            text(d, (W/2, 1740), 'ella le cuela una pistola', 52, SEP, 'Black', alpha=b)
    hud(d, 'MARZO 1930 · FUGA DE LA CÁRCEL DE WACO', y=1830)

ROUTE = [('TEXAS', 330, 1250), ('OKLAHOMA', 420, 930), ('MISURI', 720, 860), ('IOWA', 640, 600), ('LUISIANA', 760, 1300), ('NUEVO MÉXICO', 170, 980)]
def s_huida(d, lt, T):
    if lt < 4.25:
        a = ease(lt / .4)
        text(d, (W/2, 420), '1932', 150, SEP, 'Black', alpha=a)
        text(d, (W/2, 560), 'sale libre… y huyen juntos', 54, WH, 'Black', alpha=ease((lt - 1.4) / .4))
        x = -400 + (lt / 4.25) * (W + 800)
        d.rectangle([0, 1330, W, 1350], fill=(60, 46, 30))
        car30(d, x, 1210, 1.0, SEP, win=(30, 20, 12))
    else:
        l2 = lt - 4.25
        a = ease(l2 / .4)
        text(d, (W/2, 330), 'Robos y huida', 84, WH, 'Black', alpha=a)
        text(d, (W/2, 430), 'tiendas · gasolineras · bancos', 44, SEP, 'ExtraBold', alpha=ease((l2 - .3) / .4))
        d.rounded_rectangle([90, 520, W - 90, 1500], 30, outline=mix(CUR['bg'], (90, 70, 50), a), width=4)
        for gx in range(90, W - 90, 150): d.line([gx, 520, gx, 1500], fill=mix(CUR['bg'], (50, 38, 26), a), width=2)
        for gy in range(520, 1500, 150): d.line([90, gy, W - 90, gy], fill=mix(CUR['bg'], (50, 38, 26), a), width=2)
        n = len(ROUTE); prog = ease((l2 - .4) / (T - 4.25 - 1.0)) * (n - 1)
        pts = [(x, y) for _, x, y in ROUTE]
        for i in range(n - 1):
            f = min(max(prog - i, 0), 1)
            if f <= 0: break
            (x0, y0), (x1, y1) = pts[i], pts[i + 1]
            xe, ye = x0 + (x1 - x0) * f, y0 + (y1 - y0) * f
            L = math.hypot(xe - x0, ye - y0); k = 0
            while k < L:
                u = k / max(L, 1); d.line([x0 + (xe - x0) * u, y0 + (ye - y0) * u, x0 + (xe - x0) * min(u + 14 / max(L, 1), 1), y0 + (ye - y0) * min(u + 14 / max(L, 1), 1)], fill=RED, width=7); k += 28
        for i, (nm, x, y) in enumerate(ROUTE):
            q = ease((prog - i + .3) / .4)
            if q <= 0: continue
            d.ellipse([x - 18, y - 18, x + 18, y + 18], fill=mix(CUR['bg'], SEP, q))
            text(d, (x, y + 50), nm, 34, WH, 'ExtraBold', alpha=q)
        i = min(int(prog), n - 2); f = prog - i
        cx = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f; cy = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f
        car30(d, cx, cy - 40, .32, CU, win=(30, 20, 12))
        text(d, (W/2, 1610), 'cruzar de estado despistaba a la policía', 42, SEP, 'ExtraBold', alpha=ease((l2 - 2.5) / .4))
    hud(d, 'LA BANDA BARROW · 1932–1934', y=1790)

def s_fama(d, lt, T):
    if lt < 6.3:
        a = ease(lt / .4)
        text(d, (W/2, 330), '¿Cómo se hicieron', 72, WH, 'Black', alpha=a)
        text(d, (W/2, 420), 'famosos?', 96, CU, 'Black', alpha=a)
        b = ease((lt - 1.6) / .5)
        # carrete
        cx, cy = W/2, 820
        d.ellipse([cx - 170, cy - 170, cx + 170, cy + 170], fill=mix(CUR['bg'], (40, 30, 22), b), outline=mix(CUR['bg'], SEP, b), width=8)
        for k in range(6):
            an = k * math.pi / 3 + lt * .8
            d.ellipse([cx + math.cos(an) * 95 - 40, cy + math.sin(an) * 95 - 40, cx + math.cos(an) * 95 + 40, cy + math.sin(an) * 95 + 40], fill=mix(CUR['bg'], (14, 10, 6), b))
        d.rectangle([cx + 100, cy + 120, cx + 520, cy + 200], fill=mix(CUR['bg'], (70, 50, 30), b))
        text(d, (W/2, 1120), '1933 · un carrete sin revelar', 48, SEP, 'ExtraBold', alpha=b)
        c = ease((lt - 3.9) / .5)
        if c > 0:
            fx, fy = W/2, 1460
            d.rectangle([fx - 230, fy - 260, fx + 230, fy + 200], fill=mix(CUR['bg'], PAPER, c))
            d.rectangle([fx - 205, fy - 235, fx + 205, fy + 140], fill=mix(CUR['bg'], (130, 104, 72), c))
            woman(d, fx, fy + 140, .78, mix(CUR['bg'], (46, 30, 20), c), 'old')
            hx, hy = fx, fy + 140 - 455 * .78
            d.line([hx + 20, hy + 10, hx + 70, hy - 4], fill=mix(CUR['bg'], (46, 30, 20), c), width=8)  # puro
            d.ellipse([hx + 66, hy - 10, hx + 78, hy + 2], fill=mix(CUR['bg'], (255, 120, 60), c))
            pistol(d, fx + 40, fy - 80, .45, mix(CUR['bg'], (46, 30, 20), c))
    else:
        l2 = lt - 6.3; a = ease(l2 / .4)
        # periódico
        px0, py0 = 110, 420
        d.rectangle([px0, py0 + (1 - a) * 80, W - px0, 1480 + (1 - a) * 80], fill=mix(CUR['bg'], PAPER, a))
        oy = (1 - a) * 80
        text(d, (W/2, 500 + oy), 'THE DAILY HERALD', 46, INK, 'Black', alpha=a)
        d.line([px0 + 30, 545 + oy, W - px0 - 30, 545 + oy], fill=mix(CUR['bg'], INK, a), width=4)
        text(d, (W/2, 630 + oy), 'BONNIE & CLYDE', 84, INK, 'Black', alpha=a)
        text(d, (W/2, 720 + oy), 'LA PAREJA MÁS BUSCADA', 46, (120, 40, 20), 'Black', alpha=a)
        d.rectangle([px0 + 40, 780 + oy, W - px0 - 40, 1240 + oy], fill=mix(CUR['bg'], (150, 126, 92), a))
        old_couple(d, W/2, 1240 + oy, .85, a, col=(56, 38, 24))
        for k in range(4):
            d.rectangle([px0 + 40, 1280 + k * 45 + oy, W - px0 - 40 - (k % 2) * 160, 1300 + k * 45 + oy], fill=mix(CUR['bg'], (170, 150, 120), a))
        b = ease((l2 - 2.0) / .4)
        text(d, (W/2, 330), 'CELEBRIDADES', 92, CU, 'Black', alpha=b)
        c = ease((l2 - 3.3) / .4)
        if c > 0:
            d.rounded_rectangle([100, 1550, W - 100, 1690], 24, fill=mix(CUR['bg'], (70, 12, 12), c), outline=mix(CUR['bg'], RED, c), width=5)
            text(d, (W/2, 1620), 'su banda mató a varios policías', 46, WH, 'Black', alpha=c)
    hud(d, 'FOTOS HALLADAS EN JOPLIN, MISURI · ABRIL 1933', y=1790)

def s_paralelo(d, lt, T):
    a = ease(lt / .4)
    title(d, '¿Te suena?', lt, y=300, sz=96, col=CU)
    d.rectangle([0, 470, W/2 - 4, 1250], fill=mix(CUR['bg'], (46, 32, 18), a))
    d.rectangle([W/2 + 4, 470, W, 1250], fill=mix(CUR['bg'], (40, 10, 54), a))
    old_couple(d, W/4, 1220, .95, a)
    neon_couple(d, 3*W/4, 1220, .95, a)
    text(d, (W/4, 520), '1930', 44, SEP, 'Black', alpha=a); text(d, (3*W/4, 520), 'GTA 6', 44, PINK, 'Black', alpha=a)
    items = [('Pareja', .8), ('Delincuencia', 1.5), ('Confianza ciega', 2.3), ('Sobrevivir juntos', 3.3)]
    for i, (s, t0) in enumerate(items):
        q = ease((lt - t0) / .35)
        y = 1340 + i * 95
        if q <= 0: continue
        d.line([250, y, 275, y + 25, 320, y - 25], fill=mix(CUR['bg'], CU, q), width=9)
        text(d, (350, y), s, 56, WH, 'Black', anchor='lm', alpha=q)
    hud(d, 'JASON Y LUCÍA: ILUSTRACIÓN PROPIA, NO OFICIAL', y=1790)

def s_giro(d, lt, T):
    if lt < 1.26:
        q = ease(lt / .25)
        text(d, (W/2, 900), 'PERO…', 170, RED, 'Black', alpha=q)
        text(d, (W/2, 1060), 'aquí viene el giro', 60, WH, 'Black', alpha=q)
        return
    l2 = lt - 1.26
    a = ease(l2 / .35)
    text(d, (W/2, 330), '23 MAYO 1934', 100, RED, 'Black', alpha=a)
    text(d, (W/2, 440), 'carretera de Luisiana', 54, WH, 'ExtraBold', alpha=a)
    # carretera
    d.polygon([(0, 1320), (W, 1320), (W, 1480), (0, 1480)], fill=mix(CUR['bg'], (40, 30, 28), a))
    for k in range(6): d.rectangle([k * 220 + 20, 1395, k * 220 + 130, 1405], fill=mix(CUR['bg'], (200, 180, 120), a))
    car30(d, W/2, 1240, 1.05, mix(CUR['bg'], SEP, a), win=(20, 10, 8))
    # agentes (6)
    for k in range(6):
        q = ease((l2 - .9 - k * .15) / .3)
        if q <= 0: continue
        x = 110 + k * 172
        man(d, x, 900, .45, mix(CUR['bg'], (90, 96, 110), q), 'old')
    text(d, (W/2, 960), '6 agentes · emboscada', 46, DIM, 'ExtraBold', alpha=ease((l2 - 1.2) / .4))
    if lt > 5.0:
        b = ease((lt - 5.0) / .3); n = int(min(100, (lt - 5.0) / 1.2 * 100))
        rr = np.random.default_rng(7)
        for k in range(n):
            x = W/2 + rr.uniform(-250, 250); y = 1240 + rr.uniform(-140, 30)
            d.ellipse([x - 7, y - 7, x + 7, y + 7], fill=(15, 8, 6)); d.ellipse([x - 3, y - 3, x + 3, y + 3], fill=(200, 190, 170))
        text(d, (W/2, 1640), '+100 disparos', 110, WH, 'Black', alpha=b)
    hud(d, 'CERCA DE GIBSLAND · PARROQUIA DE BIENVILLE', y=1790)

def s_muerte(d, lt, T):
    a = ease(lt / .4)
    text(d, (W/2, 420), 'Murieron', 110, WH, 'Black', alpha=a)
    text(d, (W/2, 550), 'juntos', 140, RED, 'Black', alpha=a)
    for i, (nm, age, t0, x) in enumerate([('BONNIE', '23', 1.5, 300), ('CLYDE', '25', 3.4, 780)]):
        q = ease((lt - t0) / .4)
        if q <= 0: continue
        (woman if i == 0 else man)(d, x, 1350, 1.0, mix(CUR['bg'], (110, 80, 60), q), 'old')
        text(d, (x, 1450), nm, 52, WH, 'Black', alpha=q)
        text(d, (x, 1560), age + ' años', 74, RED, 'Black', alpha=q)
    hud(d, '23 DE MAYO DE 1934', y=1790)

def s_poema(d, lt, T):
    a = ease(lt / .4)
    text(d, (W/2, 330), 'Lo había escrito', 76, WH, 'Black', alpha=a)
    text(d, (W/2, 430), 'en un poema', 76, CU, 'Black', alpha=a)
    d.rectangle([150, 560 + (1-a)*60, W - 150, 1500 + (1-a)*60], fill=mix(CUR['bg'], PAPER, a))
    oy = (1 - a) * 60
    for k in range(13): d.line([190, 640 + k * 64 + oy, W - 190, 640 + k * 64 + oy], fill=mix(CUR['bg'], (190, 170, 140), a), width=2)
    text(d, (W/2, 700 + oy), '"The Trail\'s End"', 44, INK, 'ExtraBold', fam=FI, alpha=a)
    text(d, (W/2, 820 + oy), 'Some day they\'ll go', 52, (40, 30, 70), 'SemiBold', fam=FI, alpha=ease((lt - .6) / .5))
    text(d, (W/2, 890 + oy), 'down together…', 52, (40, 30, 70), 'SemiBold', fam=FI, alpha=ease((lt - .9) / .5))
    text(d, (W/2, 1010 + oy), '— Bonnie Parker', 40, INK, 'SemiBold', fam=FI, alpha=ease((lt - 1.2) / .5))
    b = ease((lt - 2.5) / .4)
    text(d, (W/2, 1220 + oy), '«Algún día', 76, (140, 30, 20), 'Black', alpha=b)
    text(d, (W/2, 1320 + oy), 'caerán juntos»', 76, (140, 30, 20), 'Black', alpha=b)

FILMS = ['Bonnie y Clyde (1967)', 'La huida', 'Amor a quemarropa', 'Thelma y Louise', 'Un romance muy peligroso']
def s_rockstar(d, lt, T):
    a = ease(lt / .4)
    text(d, (W/2, 330), 'Lo que dice Rockstar', 70, WH, 'Black', alpha=a)
    text(d, (W/2, 420), 'películas de parejas a la fuga', 46, DIM, 'ExtraBold', alpha=a)
    for i, f in enumerate(FILMS):
        q = ease((lt - .6 - i * .35) / .4)
        if q <= 0: continue
        y = 560 + i * 140
        hi = i == 0
        d.rounded_rectangle([130, y, W - 130, y + 110], 18, fill=mix(CUR['bg'], (70, 40, 26) if hi else (24, 32, 52), q), outline=mix(CUR['bg'], CU if hi else (60, 70, 96), q), width=5 if hi else 2)
        for k in range(6): d.rectangle([150, y + 12 + k * 16, 170, y + 22 + k * 16], fill=mix(CUR['bg'], NAVY, q))
        text(d, (W/2 + 10, y + 55), f, 46 if hi else 40, CU if hi else WH, 'Black' if hi else 'ExtraBold', alpha=q)
    if lt > 5.9:
        b = ease((lt - 5.9) / .4)
        d.rounded_rectangle([100, 1330, W - 100, 1560], 26, fill=mix(CUR['bg'], (40, 14, 50), b), outline=mix(CUR['bg'], PINK, b), width=5)
        text(d, (W/2, 1395), '¿Jason y Lucía = Bonnie y Clyde?', 46, WH, 'Black', alpha=b)
        text(d, (W/2, 1490), 'NUNCA LO HA DICHO', 64, PINK, 'Black', alpha=b)
    hud(d, 'GAME INFORMER · ENTREVISTA A ROCKSTAR, NOV 2026', y=1790)

def s_final(d, lt, T):
    q = ease(lt / .6)
    sun(d, W/2, 1080, 300, q)
    d.rectangle([0, 1300, W, H], fill=(16, 6, 26))
    old_couple(d, W/2 - 230, 1310, .9, q * .55, col=SEP)
    neon_couple(d, W/2 + 220, 1310, .9, q)
    a = ease((lt - .2) / .4)
    text(d, (W/2, 330), '¿Y si Rockstar', 80, WH, 'Black', alpha=a)
    text(d, (W/2, 430), 'nos dio una pista', 80, WH, 'Black', alpha=a)
    text(d, (W/2, 530), 'desde el principio?', 80, CU, 'Black', alpha=a)
    if lt > 4.3:
        b = ease((lt - 4.3) / .3)
        text(d, (W/2, 1500), '¿CASUALIDAD', 96, WH, 'Black', alpha=b)
        text(d, (W/2, 1610), 'O INSPIRACIÓN?', 96, PINK, 'Black', alpha=b)
        text(d, (W/2, 1730), 'Te leo en comentarios', 40, DIM, 'SemiBold', fam=FI, alpha=b)

def s_brand(d, lt, T):
    q = ease(lt / .6)
    logo(d, W/2, 820, 120, q, ring=q)
    text(d, (W/2, 1060), 'NO LO SABÍAS', 96, WH, 'Black', alpha=q)
    text(d, (W/2, 1150), 'El mundo tiene más historias', 40, CU, 'SemiBold', fam=FI, alpha=ease((lt - .6) / .5))

SC = dict(hook=(s_hook, 'neon'), origen=(s_origen, 'sepia'), carcel=(s_carcel, 'sepia'), huida=(s_huida, 'sepia'), fama=(s_fama, 'sepia'),
          paralelo=(s_paralelo, 'navy'), giro=(s_giro, 'red'), muerte=(s_muerte, 'red'), poema=(s_poema, 'sepia'), rockstar=(s_rockstar, 'navy'),
          final=(s_final, 'neon'), brand=(s_brand, 'navy'))

def frame(t, segs):
    for i, (name, a, b) in enumerate(segs):
        if a <= t < b or i == len(segs) - 1: break
    fn, bg = SC[name]; CUR['bg'] = BGC[bg]
    im = Image.fromarray(np.clip(BG[bg] + GRAIN[int(t * FPS) % 4], 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(im)
    lt = t - a
    fn(d, lt, b - a)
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
