# Planos del remaster «¿Cómo aguanta un puente colgante?» (audio original 57,9 s). Metros reales.
import bpy, math, random
from mathutils import Vector, Matrix, Euler
from lib import *
import lib, mats, assets, sets
from eye import ray
import bridge as B

FPS = 24
SHOTS = [('p01', 0.0, 4.15), ('p02', 4.15, 9.95), ('p03', 9.95, 13.85), ('p04', 13.85, 22.0), ('p05', 22.0, 24.85),
         ('p06', 24.85, 34.5), ('p07', 34.5, 42.65), ('p08', 42.65, 45.15), ('p09', 45.15, 53.45), ('p10', 53.45, 57.867)]
REG = {}
def shot(f): REG[f.__name__] = f; return f
def frames_of(name):
    for n, a, b in SHOTS:
        if n == name: return round(b*FPS) - round(a*FPS)
def F(t, name):
    for n, a, b in SHOTS:
        if n == name: return max(1, round((t-a)*FPS)+1)

def cam_move(n, p0=None, t0=None, p1=None, t1=None, lens=(50, 50), dof=None, keys=None, lin=False):
    ks = keys or [(1, p0, t0, lens[0]), (n, p1, t1, lens[1])]
    c = camera(ks[0][1], ks[0][2], ks[0][3], dof=dof); c.data.clip_start = .05; c.data.clip_end = 12000
    key_cam(c, ks)
    if lin: linear(c)
    if dof:
        d = c.data.dof
        for f, p, t, _ in ks:
            d.focus_distance = math.dist(p, t); d.keyframe_insert('focus_distance', frame=f)
    return c

def phys_sky(elev=8., rot=200., strength=.1, sun_e=4.):
    w = bpy.context.scene.world; N = w.node_tree.nodes; L = w.node_tree.links
    bg = N['Background']
    sk = N.new('ShaderNodeTexSky'); sk.sky_type = 'MULTIPLE_SCATTERING'
    sk.sun_elevation = math.radians(elev); sk.sun_rotation = math.radians(rot)
    L.new(sk.outputs['Color'], bg.inputs['Color']); bg.inputs['Strength'].default_value = strength
    e = math.radians(elev); r = math.radians(rot)
    d = Vector((math.sin(r)*math.cos(e), -math.cos(r)*math.cos(e), math.sin(e)))
    warm = max(0, min(1, (14-elev)/14))
    sun = light('SUN', (0, 0, 10), sun_e*(1-.5*warm), (1, .95-.3*warm, .88-.5*warm), .6, name='sun', shadow=True)
    sun.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    return sk, sun

def studio_dark():
    lib.world_gradient((0.004, 0.007, 0.016), (0.008, 0.012, 0.025), (0.0, 0.0, 0.0), sun_str=0.)

def hills():
    for (x, y, w, rz) in ((-HS-950, 300, 1400, 0.), (HS+950, 300, 1400, 2.), (-HS-200, 2200, 2600, 1.), (HS+900, 2600, 2400, 3.), (0, 4200, 3600, .5)):
        assets.load('mountains_rg', width=w, loc=(x, y, -60), rot_z=rz)

HS = B.HALF + B.SIDE

def scene_bridge(ship=True, n_cars=60, nframes=100):
    hm, cm, tm = B.full_bridge()
    # accesos: tablero sobre pilas hasta la costa
    pm = B.tower_mat()
    for sgn in (-1, 1):
        B.deck(HS, HS+700, name='appr') if sgn > 0 else B.deck(-HS-700, -HS, name='appr')
        for k in range(1, 15):
            x = sgn*(HS + k*50)
            prim('cube', (x, 0, (B.DECK-8)/2), (3, B.WY*.8, (B.DECK-8)/2), mat=pm, name='pier')
    B.water(); hills()
    B.cars(n_cars, -HS, HS, nframes=nframes)
    if ship:
        s = assets.load('cargo_hd', width=180, loc=(-300, -260, 0), rot_z=math.radians(8))
        s.keyframe_insert('location', index=0, frame=1); s.location.x = -300 + 6*nframes/24; s.keyframe_insert('location', index=0, frame=nframes); linear(s)
    return hm, cm, tm

# ---------------------------------------------------------------- 1. Gancho: más de un kilómetro, dos cables
@shot
def p01(n):
    sets.eevee_hq(); phys_sky(6, 235, sun_e=5.)
    hm, cm, tm = scene_bridge(nframes=n)
    g = F(2.3, 'p01')
    B.anim_front(cm, [(1, 2000.)], gain_keys=[(1, 0.), (g, 0.), (g+6, 6.), (n, 3.)])
    cam_move(n, (-700, -120, 78), (200, 0, 150), (-640, -100, 90), (300, 0, 150), (22, 23))

# ---------------------------------------------------------------- 2. La carretera cuelga de las péndolas
@shot
def p02(n):
    sets.eevee_hq(); phys_sky(6, 235, sun_e=5.)
    hm, cm, tm = scene_bridge(nframes=n, n_cars=90)
    f0, f1 = F(7.1, 'p02'), F(9.6, 'p02')
    B.anim_front(hm, [(1, -30.), (f0, -30.), (f1, 700.)], gain_keys=[(1, 0.), (f0, 8.), (n, 8.)])
    cam_move(n, (-60, -70, 64), (40, 0, 90), (-20, -55, 62), (120, 0, 100), (24, 26))

# ---------------------------------------------------------------- 3. Todas tiran de los cables principales, que pasan por las torres
@shot
def p03(n):
    sets.eevee_hq(); phys_sky(6, 235, sun_e=5.)
    hm, cm, tm = scene_bridge(nframes=n)
    B.anim_front(hm, [(1, 2000.)], gain_keys=[(1, 6.), (n, 4.)])
    B.anim_front(cm, [(1, 0.), (F(12.6, 'p03'), 660.)], gain_keys=[(1, 8.), (n, 8.)])
    cam_move(n, (420, -420, 150), (640, 0, 180), (460, -360, 200), (640, 0, 215), (30, 34))

# ---------------------------------------------------------------- 4. El cable por dentro: miles de alambres
@shot
def p04(n):
    sets.eevee_hq(); studio_dark(); lib.studio_env(.9, .2, .02, 1.)
    fl = prim('plane', (0, 0, -.5), (30, 30, 1), mat=pbr('floor', (0.02, 0.025, 0.035), .3))
    R = .46; wire = .025
    # funda del cable (corta) vista de lado, y su sección llena de alambres
    st = mats.metal('cablesteel', (0.6, 0.62, 0.65), rough=.3, brushed=1.)
    jacket = prim('cyl', (-2.0, 0, 0), (R, R, 2.0), rot=(0, math.pi/2, 0), mat=st, vertices=64, name='jacket'); smooth_shade(jacket)
    # alambres en empaquetado hexagonal dentro del círculo, agrupados por anillos para animarlos
    wm = mats.metal('wire', (0.78, 0.8, 0.83), rough=.2)
    groups = {}
    a = 2*wire*1.02
    rows = int(R/(a*.866))+1
    for j in range(-rows, rows+1):
        for i in range(-rows-1, rows+2):
            y = (i + (.5 if j % 2 else 0))*a; z = j*a*.866
            r = math.hypot(y, z)
            if r > R-wire: continue
            ring = int(r/(R/10))
            groups.setdefault(ring, []).append((y, z))
    f0 = F(15.7, 'p04'); f1 = F(18.6, 'p04')
    import bmesh
    for ring, pts in groups.items():
        bm = bmesh.new()
        for y, z in pts:
            bmesh.ops.create_cone(bm, cap_ends=True, segments=10, radius1=wire, radius2=wire, depth=.5,
                                  matrix=Matrix.Translation((.25, y, z)) @ Matrix.Rotation(math.pi/2, 4, 'Y'))
        me = bpy.data.meshes.new(f'wires{ring}'); bm.to_mesh(me); bm.free()
        o = link(bpy.data.objects.new(f'wires{ring}', me)); me.materials.append(wm)
        fr = f0 + int((f1-f0)*ring/10)
        o.scale = (0, 1, 1); o.keyframe_insert('scale', frame=fr)
        o.scale = (1, 1, 1); o.keyframe_insert('scale', frame=fr+6)
    light('AREA', (2.5, -3, 3), 500, (1, .95, .9), 3, target=(0, 0, 0), name='key', shadow=True)
    light('AREA', (-3, 3, 2), 300, (.55, .7, 1.), 3, target=(0, 0, 0), name='rim')
    cam_move(n, keys=[(1, (-1.2, -3.2, .9), (-1.6, 0, 0), 35), (f0, (1.6, -1.6, .5), (0, 0, 0), 40), (n, (1.35, -.55, .25), (.2, 0, 0), 45)])

# ---------------------------------------------------------------- 5. Más de tres vueltas a la Tierra
@shot
def p05(n):
    sets.eevee_hq(); studio_dark()
    e = assets.load('earth_sosn', height=2.0, loc=(0, 0, -1.0))
    e.rotation_euler.z = 0; e.keyframe_insert('rotation_euler', index=2, frame=1); e.rotation_euler.z = math.radians(30); e.keyframe_insert('rotation_euler', index=2, frame=n); linear(e)
    sun = light('SUN', (0, 0, 10), 4., (1, .97, .92), 1., name='sun'); sun.rotation_euler = (math.radians(60), 0, math.radians(-40))
    pts = []
    for i in range(400):
        t = i/399*3.15*2*math.pi
        tilt = math.radians(18 + 10*math.sin(t*.33))
        p = Vector((math.cos(t), math.sin(t), 0))*1.06
        p = Matrix.Rotation(tilt, 3, 'X') @ Matrix.Rotation(t*.02, 3, 'Z') @ p
        pts.append(tuple(p))
    ray('wirearound', pts, F(22.3, 'p05'), F(24.6, 'p05'), (1., .62, .3), .008, 6)
    cam_move(n, (0, -5.2, 1.6), (0, 0, 0), (0, -4.6, 1.2), (0, 0, 0), (45, 48))

# ---------------------------------------------------------------- 6. Torres que empujan y anclajes que aguantan
@shot
def p06(n):
    sets.eevee_hq(); phys_sky(5, 235, sun_e=4.5)
    hm, cm, tm = scene_bridge(nframes=n, ship=False)
    B.anim_front(hm, [(1, 2000.)], gain_keys=[(1, 2.), (n, 2.)])
    B.anim_front(cm, [(1, 2000.)], gain_keys=[(1, 3.), (n, 3.)])
    B.anim_front(tm, [(1, 300.), (F(26.3, 'p06'), 240.), (F(28.4, 'p06'), -10.)], gain_keys=[(1, 0.), (F(26.3, 'p06'), 2.5), (n, 2.5)])
    # cable que se abre en hilos dentro del anclaje (cara frontal abierta)
    ax = B.HALF + B.SIDE
    f0 = F(29.0, 'p06')
    for sgn in (-1, 1):
        for k in range(16):
            a = 2*math.pi*k/16
            y0 = sgn*B.WY; z0 = 24.
            pts = [(ax-10, y0, z0+8), (ax+2, y0, z0+1)]
            for i in range(1, 6):
                s = i/5
                pts.append((ax+2+s*30, y0 + math.cos(a)*s*6, z0 + math.sin(a)*s*5 - s*8))
            ray(f'str{sgn}{k}', pts, f0, f0+30, (1., .6, .25), .25, 6)
    cam_move(n, keys=[(1, (420, -330, 120), (640, 0, 150), 28), (F(28.4, 'p06'), (520, -300, 60), (760, 0, 60), 28), (n, (860, -170, 50), (1000, 0, 20), 30)])

# ---------------------------------------------------------------- 7. Tacoma 1940: el viento lo retuerce y cae
@shot
def p07(n):
    sets.eevee_hq(); phys_sky(18, 200, sun_e=3.); bpy.context.scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = .06
    B.water(); hills()
    L_ = 840.; H_ = 130.; Z_ = 60.; W_ = 6.
    tm = B.tower_mat()
    for x in (-L_/2, L_/2):
        for sgn in (-1, 1):
            prim('cube', (x, sgn*W_, H_/2), (3, 2, H_/2), mat=tm, name='tleg')
        prim('cube', (x, 0, H_-3), (2.5, W_, 2.5), mat=tm, name='tport')
        prim('cube', (x, 0, Z_-4), (2.5, W_, 2.), mat=tm, name='tport')
    cz = lambda x: Z_+4 + (H_-Z_-4)*(2*x/L_)**2
    st = B.steel_paint()
    for sgn in (-1, 1):
        B.cable_curve(f'tc{sgn}', [(x, sgn*W_, cz(x)) for x in [(-L_/2 + i*L_/60) for i in range(61)]], .3, st)
    # tablero por tramos: cada tramo gira sobre su eje longitudinal (modo de torsión con un nodo en el centro)
    NS = 56; seg = L_/NS
    f_fall = F(41.6, 'p07'); f_start = F(37.4, 'p07')
    gm = pbr('girder', (.25, .26, .27), .5, metal=.4)
    rm = B.asphalt()
    wind0 = F(34.6, 'p07')
    for i in range(NS):
        x = -L_/2 + (i+.5)*seg
        e = empty(f'sg{i}', (x, 0, Z_))
        r = prim('cube', (x, 0, Z_), (seg/2*.98, W_, .25), mat=rm, name='sroad'); parent(r, e)
        for sgn in (-1, 1):
            g = prim('cube', (x, sgn*W_, Z_-1.1), (seg/2*.98, .2, 1.2), mat=gm, name='sgird'); parent(g, e)
            h = prim('cube', (x, sgn*W_, (Z_+cz(x))/2), (.08, .08, (cz(x)-Z_)/2), mat=st, name='shang'); parent(h, e)
        ph = math.sin(2*math.pi*(x/L_))                 # antisimétrico: nodo en el centro
        e.rotation_mode = 'XYZ'
        for f in range(1, f_fall+1, 2):
            t = (f-f_start)/FPS
            A = 0 if f < f_start else min(1, t/2.5)*math.radians(26)
            e.rotation_euler.x = A*ph*math.sin(t*2*math.pi*.45) if f >= f_start else 0
            e.keyframe_insert('rotation_euler', index=0, frame=f)
        if abs(x) < L_*.32:
            e.keyframe_insert('location', frame=f_fall)
            rnd = random.Random(i)
            for k in range(1, n-f_fall+1, 2):
                tt = k/FPS
                e.location = (x + rnd.uniform(-2, 2)*tt, rnd.uniform(-3, 3)*tt, max(-8, Z_ - 4.9*tt*tt*1.3))
                e.keyframe_insert('location', frame=f_fall+k)
                e.rotation_euler.x += rnd.uniform(-.08, .08); e.rotation_euler.y = rnd.uniform(-.05, .05)*tt
                e.keyframe_insert('rotation_euler', frame=f_fall+k)
    # viento
    rnd = random.Random(9)
    for k in range(18):
        y0 = -160; x0 = rnd.uniform(0, 420); z0 = rnd.uniform(40, 120)
        pts = [(x0 + i*3, y0 + i*18, z0 + 3*math.sin(i*.6)) for i in range(20)]
        f0 = wind0 + rnd.randint(0, 60)
        ray(f'wind{k}', pts, f0, f0+24, (.75, .85, 1.), .15, 1.5)
    cam_move(n, (-330, -30, 88), (200, 0, 50), (-325, -34, 86), (200, 0, 44), (20, 20))

# ---------------------------------------------------------------- 8. Túnel de viento
@shot
def p08(n):
    sets.eevee_hq(); studio_dark(); lib.studio_env(.6, .1, .01, .9)
    import bridge as Bm
    old = (Bm.DECK,)
    # maqueta: un tramo corto del tablero a escala 1:100 sobre un soporte
    s = .01
    root = empty('model')
    objs = Bm.deck(-300, 300, panel=15., name='mdeck')
    for o in objs: parent(o, root)
    root.scale = (s, s, s); root.location = (0, 0, -Bm.DECK*s)
    stand = prim('cube', (0, 0, -.5), (.1, .1, .4), mat=pbr('stand', (.1, .1, .11), .4))
    wall = prim('cube', (0, 0, -1), (6, 6, .05), mat=pbr('tfloor', (.03, .035, .04), .85))
    rnd = random.Random(4)
    for k in range(18):
        y0 = -3; z0 = rnd.uniform(-.25, .25); x0 = rnd.uniform(-1.2, 1.2)
        pts = []
        for i in range(50):
            y = y0 + i*.12
            z = z0
            dy = abs(y)
            if dy < .35: z = z0 + math.copysign(.12*(1-dy/.35)**.5, z0 if z0 != 0 else 1)
            z += .03*math.sin(i*.9+k) * (1 if y > .3 else 0)
            pts.append((x0, y, z))
        f0 = 1 + rnd.randint(0, 20)
        ray(f'tw{k}', pts, f0, f0+30, (.55, .85, 1.), .004, 3)
    light('AREA', (2, -3, 3), 400, (1, .95, .9), 3, target=(0, 0, 0), name='key', shadow=True)
    light('AREA', (-3, 2, 2), 300, (.55, .7, 1.), 3, target=(0, 0, 0), name='rim')
    cam_move(n, (1.25, -1.05, .38), (0, 0, -.03), (1.05, -1.2, .3), (0, 0, -.03), (30, 32))

# ---------------------------------------------------------------- 9. Las torres no son paralelas: la Tierra es curva
@shot
def p09(n):
    sets.eevee_hq(); studio_dark()
    R = 40.
    e = assets.load('earth_sosn', height=2*R, loc=(0, 0, -2*R))
    sun = light('SUN', (0, 0, 10), 4., (1, .97, .92), 1., name='sun'); sun.rotation_euler = (math.radians(50), 0, math.radians(-30))
    tm = pbr('schem_t', (.85, .85, .88), .4)
    ang = math.radians(9)
    cen = Vector((0, 0, -R))
    for sgn in (-1, 1):
        a = sgn*ang
        base = cen + Vector((math.sin(a), 0, math.cos(a)))*R
        t = prim('cube', tuple(base + Vector((math.sin(a), 0, math.cos(a)))*4), (.5, .5, 4), rot=(0, a, 0), mat=tm, name='stow')
        top = base + Vector((math.sin(a), 0, math.cos(a)))*8
        ray(f'toc{sgn}', [tuple(top), tuple(cen)], F(47.5, 'p09'), F(50.0, 'p09'), (1., .62, .3), .06, 5)
    # cable entre las torres
    B.cable_curve('schc', [tuple(cen + Vector((math.sin(u), 0, math.cos(u)))*(R+7.8 - 3.5*math.cos(u/ang*math.pi/2)**0)) for u in [(-ang + 2*ang*i/30) for i in range(31)]], .08, tm)
    cam_move(n, keys=[(1, (0, -26, 6), (0, 0, 3), 40), (F(48.9, 'p09'), (0, -60, -8), (0, 0, -12), 35), (n, (0, -95, -22), (0, 0, -25), 35)])

# ---------------------------------------------------------------- 10. Cierre: el puente de noche
@shot
def p10(n):
    sets.eevee_hq(); phys_sky(-1.5, 235, strength=.12, sun_e=.6)
    hm, cm, tm = scene_bridge(nframes=n)
    lm = emissive('lamp', (1., .75, .45), 30.)
    for x in range(-int(HS), int(HS), 40):
        for sgn in (-1, 1):
            prim('sphere', (x, sgn*(B.WY+1.2), B.DECK+9), (.5, .5, .5), mat=lm, name='lamp', segments=8, ring_count=6)
    B.anim_front(cm, [(1, 2000.)], gain_keys=[(1, 1.5), (n, 1.5)])
    cam_move(n, (900, -1400, 200), (0, 0, 100), (980, -1300, 170), (0, 0, 90), (30, 30))
