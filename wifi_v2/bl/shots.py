# Planos del remaster «¿Cómo viaja el wifi por el aire?» (audio original 58,9 s). Metros reales.
import bpy, math, random
from mathutils import Vector, Matrix, Euler
from lib import *
import lib, mats, assets, sets
from eye import ray
import wifi as W

FPS = 24
SHOTS = [('w01', 0.0, 4.6), ('w02', 4.6, 9.4), ('w03', 9.4, 15.0), ('w04', 15.0, 19.0), ('w05', 19.0, 28.05),
         ('w06', 28.05, 30.75), ('w07', 30.75, 35.85), ('w08', 35.85, 39.4), ('w09', 39.4, 47.05), ('w10', 47.05, 54.35),
         ('w11', 54.35, 58.867)]
REG = {}
def shot(f): REG[f.__name__] = f; return f
def frames_of(name):
    for n, a, b in SHOTS:
        if n == name: return round(b*FPS) - round(a*FPS)
def F(t, name):
    for n, a, b in SHOTS:
        if n == name: return max(1, round((t-a)*FPS)+1)

def cam_move(n, p0=None, t0=None, p1=None, t1=None, lens=(50, 50), dof=None, keys=None):
    ks = keys or [(1, p0, t0, lens[0]), (n, p1, t1, lens[1])]
    c = camera(ks[0][1], ks[0][2], ks[0][3], dof=dof); c.data.clip_start = .01; c.data.clip_end = 500
    key_cam(c, ks)
    if dof:
        d = c.data.dof
        for f, p, t, _ in ks:
            d.focus_distance = math.dist(p, t); d.keyframe_insert('focus_distance', frame=f)
    return c

def bake_static():
    for o in bpy.data.objects:
        if o.type != 'MESH' or o.parent or o.animation_data or o.data.users > 1: continue
        sx, sy, sz = o.scale
        if abs(sx-1)+abs(sy-1)+abs(sz-1) < 1e-4: continue
        o.data.transform(Matrix.Diagonal((sx, sy, sz, 1.))); o.scale = (1, 1, 1)

def studio_dark():
    lib.world_gradient((0.004, 0.007, 0.016), (0.008, 0.012, 0.025), (0.0, 0.0, 0.0), sun_str=0.)

ROUTER = (-1.2, 1.55, .78)      # sobre el mueble del salón
PHONE = (.35, -.95, .43)        # sobre la mesa baja

def home(night=False):
    """salón en corte: suelo de parquet, paredes de yeso, ventana con sol, sofá, planta, lámpara, mueble con router"""
    wm = W.plaster_wall()
    prim('plane', (0, 0, 0), (3.2, 2.4, 1), mat=mats.wood('parquet', (0.16, 0.09, 0.045), (0.40, 0.25, 0.13), scale=1.3, coat=.15), name='floor')
    prim('cube', (0, 2.45, 1.35), (3.25, .06, 1.35), mat=wm, name='wallb')
    # pared izquierda con ventana (dos tramos + dintel + antepecho)
    prim('cube', (-3.2, 1.55, 1.35), (.06, .85, 1.35), mat=wm, name='walll1')
    prim('cube', (-3.2, -1.75, 1.35), (.06, .65, 1.35), mat=wm, name='walll2')
    prim('cube', (-3.2, -.3, 2.4), (.06, .8, .3), mat=wm, name='walll3')
    prim('cube', (-3.2, -.3, .45), (.06, .8, .45), mat=wm, name='walll4')
    fr = pbr('frame', (.9, .9, .88), .4)
    for z in (.9, 2.1):
        prim('cube', (-3.18, -.3, z), (.05, .8, .03), mat=fr, name='wframe')
    prim('cube', (-3.18, -.3, 1.5), (.05, .02, .6), mat=fr, name='wframe')
    # rodapié
    prim('cube', (0, 2.38, .05), (3.2, .015, .05), mat=fr, name='skirting')
    # mueble bajo con el router
    prim('cube', (-1.2, 1.9, .35), (.9, .3, .35), mat=pbr('cabinet', (0.55, 0.4, 0.26), .45, coat=.3), name='cabinet')
    W.router(ROUTER, rz=math.radians(0), s=1.)
    # sofá, alfombra, planta, lámpara, cuadro
    assets.load('sofa_visja', width=2.2, loc=(.2, .2, 0), rot_z=math.radians(180))
    prim('plane', (.1, -.9, .005), (1.4, .9, 1), mat=mats.cloth('rug', (0.55, 0.5, 0.42), sheen=.6, scale=120.), name='rug')
    prim('cube', (.1, -.95, .21), (.5, .3, .21), mat=pbr('ctable', (0.09, 0.05, 0.03), .35, coat=.5), name='ctable')
    assets.load('palm_sk', height=1.5, loc=(-2.7, 2.0, 0))
    assets.load('lamp_7a', height=.45, loc=(-.6, 1.85, .7), rot_z=math.radians(200))
    prim('cube', (1.2, 2.4, 1.6), (.45, .02, .32), mat=pbr('painting', (.55, .35, .2), .6), name='painting')
    prim('cube', (1.2, 2.385, 1.6), (.5, .01, .37), mat=pbr('pframe', (.08, .06, .05), .5), name='pframe')
    # luz
    if night:
        lib.world_gradient((0.01, 0.015, 0.03), (0.006, 0.008, 0.015), (0., 0., 0.), sun_str=0.)
        light('POINT', (-.6, 1.8, 1.1), 60, (1, .75, .45), .1, name='lampl', shadow=True)
    else:
        lib.world_gradient((0.5, 0.62, 0.8), (0.35, 0.4, 0.45), (0.1, 0.1, 0.1), sun_str=0.)
        bpy.context.scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = .35
        sun = light('SUN', (0, 0, 5), 6., (1, .9, .75), 1.5, name='sun', shadow=True)
        sun.rotation_euler = (math.radians(58), 0, math.radians(-105))
        light('AREA', (1.5, -4, 2.5), 400, (1, .97, .92), 4, target=(0, .8, .8), name='fill')
        light('AREA', (-3.1, -.3, 1.5), 150, (.85, .9, 1.), 1.2, rot=(0, math.radians(90), 0), name='window')
    bake_static()

def router_waves(n, f0=1, lam=.35, col=(.35, .75, 1.), size=6., speed=1.6, strength=2.5, vertical=True, horizontal=True, decay=2.2):
    mats_ = []
    if horizontal:
        o, m = W.wave_plane(ROUTER, size, col, lam=lam, decay=decay, strength=strength, name='waveh'); mats_.append(m)
    if vertical:
        o, m = W.wave_plane((ROUTER[0], ROUTER[1]-.02, ROUTER[2]), size, col, lam=lam, decay=decay, strength=strength*.35, name='wavev', vertical=True); mats_.append(m)
    for m in mats_:
        W.anim_phase(m, f0, n, 0., speed*(n-f0)/FPS)
    return mats_

def flying_icons(f0, n_icons=7, src=ROUTER, dst=PHONE, dur=36, seed=2):
    rnd = random.Random(seed)
    cols = [(1., .25, .2), (.3, .75, 1.), (.3, .9, .45), (1., .8, .25)]
    for i in range(n_icons):
        c = prim('cube', src, (1, 1, 1), mat=emissive(f'icn{i}', rnd.choice(cols), 6.), name='icon')
        c.data.transform(Matrix.Diagonal((.05, .008, .04, 1.))); bevel(c, .012, 3)
        a = f0 + i*5
        mid = ((src[0]+dst[0])/2 + rnd.uniform(-.3, .3), (src[1]+dst[1])/2 + rnd.uniform(-.3, .3), max(src[2], dst[2]) + rnd.uniform(.3, .7))
        kf(c, 'scale', [(1, (0, 0, 0)), (a, (0, 0, 0)), (a+3, (1, 1, 1)), (a+dur-3, (1, 1, 1)), (a+dur, (0, 0, 0))])
        kf(c, 'location', [(a, src), (a+dur//2, mid), (a+dur, dst)])
        c.rotation_euler = (0, 0, rnd.uniform(0, 6.28))

# ---------------------------------------------------------------- 1. Ahora mismo te atraviesan vídeos, fotos y mensajes
@shot
def w01(n):
    sets.eevee_hq(); home()
    W.phone(PHONE, rot=(0, 0, math.radians(100)))
    router_waves(n)
    flying_icons(8)
    cam_move(n, (2.6, -4.6, 2.9), (-.2, .9, .6), (2.1, -4.0, 2.4), (-.3, .9, .7), (26, 28))

# ---------------------------------------------------------------- 2. No viaja por cables: por el aire, como la luz
@shot
def w02(n):
    sets.eevee_hq(); home()
    W.phone(PHONE, rot=(0, 0, math.radians(100)))
    router_waves(n, lam=.25, size=4., speed=1.2, strength=5.)
    c = cam_move(n, (-.55, .55, 1.05), ROUTER, (-.75, .7, .95), (ROUTER[0], ROUTER[1], ROUTER[2]+.05), (32, 38), dof=(1.1, 2.0))

# ---------------------------------------------------------------- 3. La antena empuja electrones 2.400 millones de veces por segundo
@shot
def w03(n):
    sets.eevee_hq(); studio_dark(); lib.studio_env(.8, .15, .01, 1.)
    # antena en corte, muy ampliada: tubo de plástico transparente con el conductor de cobre dentro
    cu = mats.metal('cuw', (0.95, 0.55, 0.32), rough=.25)
    rod = prim('cyl', (0, 0, 0), (.06, .06, 1.6), mat=cu, vertices=32, name='rod'); smooth_shade(rod)
    sh = prim('cyl', (0, 0, 0), (.16, .16, 1.7), mat=glass('shell', (.9, .95, 1.), .08, .1), vertices=48, name='shell'); smooth_shade(sh)
    base = prim('cyl', (0, 0, -1.85), (.22, .22, .15), mat=pbr('rb', (.05, .05, .06), .35), vertices=48, name='base')
    em = emissive('elec', (.35, .8, 1.), 12.)
    rnd = random.Random(3)
    for i in range(70):
        z0 = rnd.uniform(-1.4, 1.4); a = rnd.uniform(0, 6.28); r = rnd.uniform(0, .05)
        e = prim('sphere', (math.cos(a)*r, math.sin(a)*r, z0), (.03, .03, .03), mat=em, segments=10, ring_count=8, name='el')
        ks = []
        for f in range(1, n+1, 2):
            t = (f-1)/FPS
            ks.append((f, (math.cos(a)*r, math.sin(a)*r, z0 + .12*math.sin(t*2*math.pi*1.6 + z0*.5))))
        kf(e, 'location', ks, interp='LINEAR')
    # onda que sale de la antena (plano vertical)
    o, m = W.wave_plane((0, 0, 0), 5., (.35, .75, 1.), lam=.45, decay=2.5, strength=5., name='wv3', vertical=True)
    W.anim_phase(m, F(12.5, 'w03'), n, 0., 2.2)
    light('AREA', (2, -3, 2), 300, (1, .95, .9), 3, target=(0, 0, 0), name='key')
    light('AREA', (-3, 2, 1), 200, (.55, .7, 1.), 3, target=(0, 0, 0), name='rim')
    cam_move(n, (1.5, -2.6, .5), (0, 0, .1), (2.4, -3.8, .3), (0, 0, 0), (40, 34), dof=(3., 4))

# ---------------------------------------------------------------- 4. Onda de 12 cm que atraviesa las paredes (vista cenital)
@shot
def w04(n):
    sets.eevee_hq(); studio_dark()
    W.floorplan()
    W.router((-3.5, 2.0, 0), s=3.)
    W.phone((3.0, 2.2, .02), rot=(0, 0, math.radians(90)), s=.035)
    pts = [(-3.3 + i*.02, 2.1 + .22*math.sin(i*.02/.5*2*math.pi), .5) for i in range(int(6.3/.02))]
    ray('w12', pts, F(15.3, 'w04'), F(17.8, 'w04'), (.4, .8, 1.), .025, 8)
    light('AREA', (0, 0, 8), 900, (1, .97, .92), 8, target=(0, 0, 0), name='top', shadow=True)
    lib.world_gradient((0.15, 0.16, 0.18), (0.1, 0.1, 0.11), (0.05, 0.05, 0.05), sun_str=0.)
    cam_move(n, (-.3, -1.0, 12.5), (-.2, 1.7, 0), (.1, -.6, 11.5), (0, 1.8, 0), (30, 30))

# ---------------------------------------------------------------- 5. ¿Cómo lleva un vídeo? Cambiando la onda (el osciloscopio va en el montaje)
@shot
def w05(n):
    sets.eevee_hq(); home()
    ph, sm = W.phone(PHONE, rot=(0, 0, math.radians(100)), video=True)
    router_waves(n, lam=.3, size=5., speed=1.2, strength=3.)
    cam_move(n, (1.2, -2.2, .85), (.35, -.95, .45), (1.0, -2.0, .8), (.2, -.8, .5), (30, 32), dof=(1.5, 2.2))

# ---------------------------------------------------------------- 6. Cada cambio es un código: constelación de 16 puntos
@shot
def w06(n):
    sets.eevee_hq(); studio_dark()
    rnd = random.Random(7)
    order = list(range(16)); rnd.shuffle(order)
    for k in range(16):
        i, j = k % 4, k // 4
        x = (i-1.5)*.5; z = (j-1.5)*.5
        m = emissive(f'cst{k}', (.35, .75, 1.), .6)
        prim('sphere', (x, 0, z), (.07, .07, .07), mat=m, segments=24, ring_count=12, name='cst')
        pos = order.index(k)
        f_on = 4 + pos*4
        knode(m.node_tree.nodes['Emission'].inputs['Strength'], [(1, .6), (f_on, .6), (f_on+1, 14.), (f_on+5, 1.5)])
    gm = emissive('axes', (.3, .35, .45), 1.)
    prim('cube', (0, 0, 0), (1.1, .004, .004), mat=gm, name='ax'); prim('cube', (0, 0, 0), (.004, .004, 1.1), mat=gm, name='ax')
    cam_move(n, (0, -3.8, .1), (0, 0, 0), (.3, -3.5, .0), (0, 0, 0), (36, 36))

# ---------------------------------------------------------------- 7. Cientos de frecuencias a la vez, como carriles de una autopista
@shot
def w07(n):
    sets.eevee_hq(); home()
    W.phone(PHONE, rot=(0, 0, math.radians(100)))
    f0 = F(31.0, 'w07')
    import colorsys
    A = Vector(ROUTER) + Vector((0, 0, .06)); Bp = Vector(PHONE) + Vector((0, 0, .02))
    for k in range(40):
        col = colorsys.hsv_to_rgb(k/40*.8, .85, 1.)
        off = (k-19.5)/19.5
        pts = []
        for i in range(40):
            t = i/39
            p = A*(1-t) + Bp*t
            p.z += math.sin(math.pi*t)*.9
            side = Vector((1, .55, 0)).normalized()
            p += side*off*.16*math.sin(math.pi*t)
            pts.append(tuple(p))
        ray(f'sub{k}', pts, f0 + k//5, f0 + 26 + k//5, col, .004, 7)
    cam_move(n, (3.1, -.6, 1.5), (-.45, .3, .9), (2.8, -.9, 1.4), (-.45, .3, .95), (26, 28))

# ---------------------------------------------------------------- 8. Tu móvil escucha, descifra y reconstruye el vídeo
@shot
def w08(n):
    sets.eevee_hq(); home()
    ph, sm = W.phone(PHONE, rot=(math.radians(70), 0, 0), video=True, s=.01)
    ph.location = (PHONE[0], PHONE[1], PHONE[2]+.005)
    mp = sm.node_tree.nodes[sm['map']]
    mp.inputs['Location'].default_value = (0, 0, 0); mp.inputs['Location'].keyframe_insert('default_value', frame=1)
    mp.inputs['Location'].default_value = (.8, .3, 1.5); mp.inputs['Location'].keyframe_insert('default_value', frame=n)
    cam_move(n, (.6, -1.65, .58), (.35, -.95, .5), (.5, -1.45, .56), (.35, -.95, .51), (40, 45), dof=(.7, 2.))

# ---------------------------------------------------------------- 9. Paredes, agua y metal se comen la onda; la de 5 GHz se rinde antes
@shot
def w09(n):
    sets.eevee_hq(); studio_dark()
    W.floorplan()
    W.router((-3.5, 2.0, 0), s=2.)
    o1, m1 = W.wave_plane((-3.5, 2.0, .6), 14., (.35, .75, 1.), lam=.5, decay=3.2, strength=5., name='w24')
    o2, m2 = W.wave_plane((-3.5, 2.0, .62), 14., (1., .3, .85), lam=.32, decay=1.6, strength=6., name='w5')
    W.anim_phase(m1, 1, n, 0., 11.)
    W.anim_phase(m2, 1, n, 0., 11.)
    W.anim_gain(m2, [(1, 0.), (F(44.1, 'w09'), 0.), (F(44.5, 'w09'), 6.)])
    W.anim_gain(m1, [(1, 5.), (F(44.1, 'w09'), 5.), (F(44.5, 'w09'), 3.)])
    # agua (pecera) y metal (nevera) que absorben
    assets_ok = True
    prim('cube', (6.6, 3.8, .9), (.4, .35, .9), mat=mats.metal('fridge', (.75, .76, .78), rough=.25), name='fridge')
    light('AREA', (0, 0, 8), 900, (1, .97, .92), 8, target=(0, 0, 0), name='top', shadow=True)
    lib.world_gradient((0.15, 0.16, 0.18), (0.1, 0.1, 0.11), (0.05, 0.05, 0.05), sun_str=0.)
    cam_move(n, (1.0, -4.0, 17.), (1.0, .6, 0), (1.0, -3.6, 17.5), (1.0, .6, 0), (26, 26))

# ---------------------------------------------------------------- 10. El microondas usa casi la misma frecuencia
@shot
def w10(n):
    sets.eevee_hq()
    wm = W.plaster_wall()
    prim('plane', (0, 0, 0), (3, 3, 1), mat=mats.stone('tiles', (0.6, 0.58, 0.55), scale=1.5, rough=.4), name='kfloor')
    prim('cube', (0, 1.2, 1.3), (2.5, .05, 1.3), mat=mats.stone('ktiles', (.85, .85, .83), scale=4., rough=.25), name='kwall')
    prim('cube', (0, .9, .45), (2.2, .32, .45), mat=pbr('kcab', (.85, .84, .8), .5), name='kcab')
    prim('cube', (0, .88, .92), (2.25, .35, .025), mat=mats.stone('counter', (0.2, 0.19, 0.18), scale=3., rough=.2), name='counter')
    bake_static()
    mw = assets.load('micro_es', width=.55, loc=(-.25, .95, .945), rot_z=math.radians(0))
    # cerrar la puerta (el modelo viene con ella entreabierta): girar sus piezas sobre la bisagra
    bpy.context.view_layer.update()
    doorp = [o for o in mw.children_recursive if o.type == 'MESH' and any(o.name.startswith(k) for k in ('Door_', 'Door Box', 'Door part', 'Door side', 'Glass_', 'Handle', 'Lock', 'Parts_'))]
    hx, hy = -.19, -.09
    hw = mw.matrix_world @ Vector((hx/mw.scale.x*0+hx, hy, 0)) if False else None
    bb = [o.matrix_world @ Vector(c) for o in doorp for c in o.bound_box]
    hinge = Vector((min(b.x for b in bb), max(b.y for b in bb), 0))
    far = Vector((max(b.x for b in bb), min(b.y for b in bb), 0))
    ang = math.atan2(far.y-hinge.y, far.x-hinge.x)
    M = Matrix.Translation(hinge) @ Matrix.Rotation(-ang, 4, 'Z') @ Matrix.Translation(-hinge)
    for o in doorp: o.matrix_world = M @ o.matrix_world
    # luz interior del microondas al encenderse
    f_on = F(47.6, 'w10')
    il = light('POINT', (-.3, .9, 1.1), 0, (1, .65, .3), .05, name='mwlight')
    kf(il.data, 'energy', [(1, 0), (f_on, 0), (f_on+3, 25)])
    o, m = W.wave_plane((-.3, .85, 1.08), 3., (1., .55, .2), lam=.12, decay=.9, strength=6., name='mwwave', vertical=True)
    W.anim_phase(m, f_on, n, 0., 2.8)
    W.anim_gain(m, [(1, 0.), (f_on, 0.), (f_on+4, 6.)])
    ph, sm = W.phone((.55, .6, .945), rot=(0, 0, math.radians(-20)), video=True)
    # indicador de carga (anillo de puntos que gira) cuando se corta
    f_cut = F(52.6, 'w10')
    spin = empty('spin', (.55, .6, .955))
    for k in range(8):
        a = 2*math.pi*k/8
        d = prim('cyl', (.55 + .012*math.cos(a), .6 + .012*math.sin(a), .956), (.0025, .0025, .0005), mat=emissive(f'sp{k}', (1, 1, 1), 1. + 4*k/8), vertices=10, name='spd')
        parent(d, spin)
    kf(spin, 'scale', [(1, (0, 0, 0)), (f_cut, (0, 0, 0)), (f_cut+2, (1, 1, 1))])
    kf(spin, 'rotation_euler', [(f_cut, (0, 0, 0)), (n, (0, 0, -8.))], interp='LINEAR')
    knode(sm.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'], [(1, 1.6), (f_cut, 1.6), (f_cut+3, .25)])
    lib.world_gradient((0.4, 0.42, 0.45), (0.25, 0.25, 0.26), (0.08, 0.08, 0.08), sun_str=0.)
    light('AREA', (1.5, -2.5, 2.5), 250, (1, .95, .88), 3, target=(0, .8, 1.), name='key', shadow=True)
    light('AREA', (-2, -1, 2), 100, (.8, .85, 1.), 2, target=(0, .8, 1.), name='fill')
    cam_move(n, keys=[(1, (-.25, -.8, 1.3), (-.4, .95, 1.1), 32), (F(50.9, 'w10'), (-.05, -.75, 1.28), (-.1, .85, 1.05), 30), (n, (.7, -.15, 1.2), (.55, .6, .95), 38)])

# ---------------------------------------------------------------- 11. Cierre
@shot
def w11(n):
    sets.eevee_hq(); home(night=True)
    router_waves(n, lam=.35, size=6., speed=1.2, strength=2.5, vertical=False)
    cam_move(n, (2.6, -4.6, 2.9), (-.2, .9, .6), (2.9, -5.0, 3.1), (-.2, .9, .6), (28, 28))
