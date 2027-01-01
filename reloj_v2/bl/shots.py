# Planos del remaster «¿Por qué un reloj de cuarzo es tan exacto?» (audio original 51,1 s). 1 unidad = 1 cm.
import bpy, math, random
from mathutils import Vector, Matrix, Euler
from lib import *
import lib, mats, assets, sets, watch as W
from eye import ray

FPS = 24
SHOTS = [('r01', 0.0, 2.35), ('r02', 2.35, 6.0), ('r03', 6.0, 8.3), ('r04', 8.3, 10.1), ('r05', 10.1, 12.4),
         ('r06', 12.4, 16.0), ('r07', 16.0, 22.2), ('r08', 22.2, 25.6), ('r09', 25.6, 32.8), ('r10', 32.8, 36.4),
         ('r11', 36.4, 42.3), ('r12', 42.3, 46.5), ('r13', 46.5, 51.136)]
REG = {}
def shot(f): REG[f.__name__] = f; return f
def frames_of(name):
    for n, a, b in SHOTS:
        if n == name: return round(b*FPS) - round(a*FPS)
def F(t, name):
    for n, a, b in SHOTS:
        if n == name: return max(1, round((t-a)*FPS)+1)

def cam_move(n, p0, t0, p1, t1, lens=(50, 50), dof=None, keys=None):
    ks = keys or [(1, p0, t0, lens[0]), (n, p1, t1, lens[1])]
    c = camera(ks[0][1], ks[0][2], ks[0][3], dof=dof); c.data.clip_start = .01
    key_cam(c, ks)
    if dof:
        d = c.data.dof
        for f, p, t, _ in ks:
            d.focus_distance = math.dist(p, t); d.keyframe_insert('focus_distance', frame=f)
    return c

def desk():
    prim('plane', (0, 0, 0), (40, 40, 1), mat=mats.wood('desk', (0.07, 0.04, 0.02), (0.2, 0.11, 0.05), scale=.3))

def desk_lights(k=1.):
    world_gradient((0.03, 0.03, 0.04), (0.015, 0.015, 0.02), (0, 0, 0), sun_str=0.); studio_env(.9*k+.2, .2, .03)
    light('AREA', (14, 16, 18), 5000*k, (1, .9, .78), 14, target=(0, 0, 0), name='key')
    light('AREA', (-16, 4, 8), 1800*k, (.55, .7, 1.0), 10, target=(0, 0, .5), name='rim')
    light('AREA', (0, -20, 25), 900*k, (1, .95, .9), 8, target=(0, 0, 0), name='fill')

def studio(k=1., warm=False):
    world_gradient((0.012, 0.014, 0.02), (0.006, 0.007, 0.01), (0, 0, 0), sun_str=0.); studio_env(.7, .15, .02)
    light('AREA', (10, 12, 14), 4000*k, (1, .9, .78) if warm else (1, .95, .9), 10, target=(0, 0, 2), name='key')
    light('AREA', (-12, 6, 6), 2500*k, (.5, .7, 1.0), 8, target=(0, 0, 2), name='rim')
    light('AREA', (0, -14, 3), 600*k, (1, 1, 1), 8, target=(0, 0, 2), name='fill')
    prim('plane', (0, 0, 0), (300, 300, 1), mat=pbr('floor', (0.012, 0.013, 0.016), .6))

# ---------------------------------------------------------------- 1. el reloj sobre la mesa
@shot
def r01(n):
    sets.eevee_hq(); desk(); desk_lights()
    W.watch(time=(10, 9, 20), second_ticks=(8, n), movement=False)
    cam_move(n, (3.5, -9, 6.5), (0, -.2, .5), (2.4, -6.2, 4.6), (0, 0, .6), (55, 60), dof=True and (10, 4))

# ---------------------------------------------------------------- 2. la esfera se levanta: dentro, el cuarzo vibra
@shot
def r02(n):
    sets.eevee_hq(); desk(); desk_lights()
    root, P = W.watch(time=(10, 9, 22))
    a, b = F(2.7, 'r02'), F(3.9, 'r02')
    for o in list(root.children):
        if o.location.z >= .6:
            z = o.location.z
            kf(o, 'location', [(a, (o.location.x, o.location.y, z)), (b, (o.location.x, o.location.y, z+9))], index=-1)
    # brillo del cuarzo dentro de la cápsula
    can = P['can']
    hl = prim('sphere', can.location + Vector((0, 0, .02)), (.0, .0, .0), mat=emissive('qglow', (.55, .8, 1.0), 3), segments=16, ring_count=8)
    hl.parent = root
    kf(hl, 'scale', [(1, (0, 0, 0)), (F(4.3, 'r02'), (0, 0, 0)), (F(4.7, 'r02'), (.1, .1, .1)), (n, (.12, .12, .12))])
    cx = can.location
    cam_move(n, None, None, None, None, dof=(8, 3.5),
             keys=[(1, (2.4, -6.2, 4.6), (0, 0, .6), 60), (b, (1.6, -4.0, 3.4), (.2, -.5, .3), 60), (n, (.9, -1.7, 2.2), (cx.x, cx.y, cx.z), 60)])

# ---------------------------------------------------------------- 3. el cristal de cuarzo
@shot
def r03(n):
    sets.eevee_hq(); studio()
    q = W.quartz_crystal((0, 0, 0), .9, 3.4, 1.2)
    q.rotation_euler = (math.radians(12), 0, 0)
    kf(q, 'rotation_euler', [(1, (math.radians(12), 0, 0)), (n, (math.radians(12), 0, math.radians(70)))], interp='LINEAR')
    for i, (x, y, s, rz) in enumerate(((-1.8, 1.2, .5, .5), (1.6, 1.8, .6, -.4), (2.4, -.4, .35, 1.2))):
        c = W.quartz_crystal((x, y, 0), s, s*3.2, s*1.1, name=f'qs{i}'); c.rotation_euler = (math.radians(-15 + i*12), math.radians(10), rz)
    cam_move(n, (0, -11, 3.4), (0, 0, 2.2), (0, -9, 3.0), (0, 0, 2.3), (55, 58), dof=(9.5, 3.5))

# ---------------------------------------------------------------- 4. si lo aprietas, electricidad
def charges(sign, pos, f0, col, name):
    t = text3d(sign, pos, .9, emissive(name+'m', col, 5), rot=(math.pi/2, 0, 0), extrude=.05)
    kf(t, 'scale', [(1, (0, 0, 0)), (f0, (0, 0, 0)), (f0+4, (1.2, 1.2, 1.2)), (f0+7, (1, 1, 1))])
    return t

@shot
def r04(n):
    sets.eevee_hq(); studio()
    q = W.quartz_crystal((0, 0, 1.6), .8, 3.6, 1.0); q.rotation_euler = (0, math.radians(90), 0); q.location = (-2.3, 0, 1.6)
    # mordazas de acero
    for sz in (1, -1):
        j = prim('cube', (-.3, 0, 1.6 + sz*1.9), (2.6, 1.5, .28), mat=W.steel()); bevel(j, .06, 3)
        kf(j, 'location', [(1, (-.3, 0, 1.6 + sz*1.9)), (F(8.9, 'r04'), (-.3, 0, 1.6 + sz*1.05))])
    f = F(9.2, 'r04')
    for k, x in enumerate((-1.6, -.3, 1.0)):
        charges('+', (x, -.9, 3.05), f+k*2, (1, .35, .25), f'pl{k}')
        charges('−', (x, -.9, -.2), f+k*2, (.35, .65, 1), f'mi{k}')
    l = light('POINT', (0, -1.5, 1.6), 0, (.55, .8, 1.0), .3, name='zap')
    kf(l.data, 'energy', [(1, 0), (f, 0), (f+2, 60), (n, 20)])
    cam_move(n, (3, -10, 3.4), (-.3, 0, 1.5), (2.2, -8.2, 2.8), (-.3, 0, 1.5), (45, 48), dof=(9.5, 4))

# ---------------------------------------------------------------- 5. si le das electricidad, se dobla
def wire(name, pts, col=(0.9, 0.5, 0.3)):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .045; cu.bevel_resolution = 3
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts)-1)
    for i, p in enumerate(pts):
        bp = sp.bezier_points[i]; bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    o = link(bpy.data.objects.new(name, cu)); cu.materials.append(W.copper()); return o

@shot
def r05(n):
    sets.eevee_hq(); studio()
    q = W.quartz_crystal((0, 0, .3), .7, 3.8, .9)
    bd = q.modifiers.new('bend', 'SIMPLE_DEFORM'); bd.deform_method = 'BEND'; bd.deform_axis = 'Y'
    q.modifiers.move(len(q.modifiers)-1, 0)
    a = F(11.0, 'r05')
    for f, ang in ((1, 0), (a, 0), (a+6, 24), (a+10, 18), (a+14, 22), (n, 21)):
        bd.angle = math.radians(ang); bd.keyframe_insert('angle', frame=f)
    # pila genérica
    bat = prim('cyl', (3.4, 1.2, 1.5), (.75, .75, 1.5), mat=pbr('batbody', (0.05, 0.05, 0.06), .35, coat=.6), vertices=48); bevel(bat, .05, 3)
    band = prim('cyl', (3.4, 1.2, 2.6), (.76, .76, .4), mat=W.copper(), vertices=48)
    tipb = prim('cyl', (3.4, 1.2, 3.08), (.25, .25, .1), mat=W.steel_pol(), vertices=24)
    t = text3d('+', (3.4, .43, 2.0), .6, emissive('batp', (1, .6, .4), 2), extrude=.0)
    wire('w1', [(3.4, 1.2, 3.18), (2.2, .8, 4.6), (.6, .2, 4.2), (0, 0, 3.7)])
    wire('w2', [(3.4, 1.2, 0.0), (2.0, .6, .05), (.6, .1, .3), (0, 0, .5)])
    for f0 in (a-2, a+4, a+10):
        p = prim('sphere', (3.4, 1.2, 3.18), (.12, .12, .12), mat=emissive('spark', (.6, .85, 1.0), 12), segments=12, ring_count=6)
        kf(p, 'location', [(1, (3.4, 1.2, 3.18)), (f0, (3.4, 1.2, 3.18)), (f0+8, (0, 0, 3.7))], interp='LINEAR')
        kf(p, 'scale', [(1, (0, 0, 0)), (f0, (.12, .12, .12)), (f0+8, (.12, .12, .12)), (f0+9, (0, 0, 0))], interp='CONSTANT')
    cam_move(n, (1.5, -11, 3.2), (1.3, 0, 2.2), (1.2, -9.5, 2.9), (1.2, 0, 2.2), (45, 47), dof=(10.5, 4))

# ---------------------------------------------------------------- 6. el diapasón de cuarzo dentro de su cápsula
def capsule(loc, r=2.4, h=8.5):
    tube = prim('cyl', loc, (r, r, h/2), mat=W.steel_pol(), vertices=64)
    sol = tube.modifiers.new('sol', 'SOLIDIFY'); sol.thickness = .12
    bm = tube.data
    # quitar tapas
    import bmesh
    b = bmesh.new(); b.from_mesh(bm)
    caps = [f for f in b.faces if abs(f.normal.z) > .9]
    bmesh.ops.delete(b, geom=caps, context='FACES'); b.to_mesh(bm); b.free()
    cut = prim('cube', (loc[0], loc[1]-r, loc[2]), (r*1.2, r, h), mat=None); cut.hide_render = True; cut.hide_viewport = True
    bo = tube.modifiers.new('cut', 'BOOLEAN'); bo.object = cut; bo.operation = 'DIFFERENCE'
    smooth_shade(tube)
    return tube

@shot
def r06(n):
    sets.eevee_hq(); studio(.6)
    fr, tines = W.tuning_fork((0, 0, 0), 1.)
    cap = capsule((0, 0, 3.0), 2.3, 7.0); cap.rotation_euler = (0, 0, 0)
    for x in (-.6, .6):
        pin = prim('cyl', (x, 0, -1.5), (.07, .07, 1.6), mat=W.steel_pol(), vertices=16)
    cam_move(n, (5.5, -9.5, 6.5), (0, 0, 2.6), (2.6, -8.5, 3.6), (0, 0, 2.8), (40, 44), dof=(10, 3))

# ---------------------------------------------------------------- 7. empujones eléctricos y vibración constante
@shot
def r07(n):
    sets.eevee_hq(); studio(.9)
    fr, tines = W.tuning_fork((0, 0, 0), 1.)
    W.fork_vibrate(tines, F(17.0, 'r07'), n, amp=.06, period=3)
    chip = prim('cube', (5.5, 0, .5), (1.2, 1.2, .3), mat=pbr('chipblk', (0.02, 0.02, 0.025), .35, coat=.6)); bevel(chip, .04, 2)
    for i in range(6):
        for s in (1, -1):
            prim('cube', (5.5 + s*1.35, -1 + i*.4, .3), (.18, .06, .04), mat=W.gold())
    prim('plane', (3, 0, .01), (6, 4, 1), mat=pbr('pcbg', (0.02, 0.16, 0.09), .45, coat=.4))
    for e, y in ((1, .3), (-1, -.3)):
        wire(f'fw{e}', [(4.3, y, .5), (2.6, y*2, .4), (1.2, y*1.2, .6), (e*.6, .3*e, 1.0)])
    # pulsos viajando del chip al diapasón
    a = F(16.2, 'r07')
    for k in range(10):
        f0 = a + k*12
        if f0 > n-10: break
        p = prim('sphere', (4.3, .3, .5), (1, 1, 1), mat=emissive('pulse', (.55, .85, 1.0), 14), segments=12, ring_count=6)
        kf(p, 'location', [(1, (4.3, .3, .5)), (f0, (4.3, .3, .5)), (f0+5, (2.6, .6, .4)), (f0+10, (.6, .3, 1.0))], interp='LINEAR')
        kf(p, 'scale', [(1, (0, 0, 0)), (f0, (.1, .1, .1)), (f0+10, (.1, .1, .1)), (f0+11, (0, 0, 0))], interp='CONSTANT')
    cam_move(n, (3.5, -12, 5.5), (2.0, 0, 2.2), (1.0, -9.5, 4.2), (.6, 0, 2.6), (40, 42), dof=(10.5, 4))

# ---------------------------------------------------------------- 8. 2^15: el chip
@shot
def r08(n):
    sets.eevee_hq(); studio(.8)
    prim('plane', (0, 0, .01), (12, 12, 1), mat=pbr('pcbg', (0.02, 0.16, 0.09), .45, coat=.4))
    chip = prim('cube', (0, 0, .35), (2.2, 2.2, .3), mat=pbr('chipblk', (0.02, 0.02, 0.025), .4, coat=.5)); bevel(chip, .06, 3)
    for i in range(12):
        for s in (1, -1):
            prim('cube', (-1.92 + i*.35, s*2.45, .15), (.08, .3, .04), mat=W.gold())
            prim('cube', (s*2.45, -1.92 + i*.35, .15), (.3, .08, .04), mat=W.gold())
    prim('cyl', (-1.6, -1.6, .66), (.15, .15, .01), mat=pbr('dot', (.05, .05, .06), .6), vertices=24)
    t = text3d('÷2', (0, .2, .655), 1.3, pbr('laser', (0.12, 0.12, 0.13), .6), rot=(0, 0, 0), extrude=.0)
    rnd = random.Random(2)
    for i in range(40):
        x = rnd.choice((-1, 1))*rnd.uniform(3, 11); y = rnd.uniform(-11, 11)
        prim('cube', (x, y, .02), (rnd.uniform(.5, 3), .06, .01), mat=W.copper())
    cam_move(n, (3, -9, 7), (0, 0, 0), (1.5, -6, 5), (0, 0, 0), (45, 50), dof=(9, 5))

# ---------------------------------------------------------------- 9. divide entre dos, quince veces
@shot
def r09(n):
    sets.eevee_hq(); studio(.6)
    prim('plane', (0, 0, 0), (30, 30, 1), mat=pbr('die', (0.08, 0.085, 0.1), .25, metal=.8))
    rnd = random.Random(4)
    for i in range(120):
        x, y = rnd.uniform(-14, 14), rnd.uniform(-6, 6)
        prim('cube', (x, y, .02), (rnd.uniform(.2, 1.6), rnd.uniform(.05, .3), .02), mat=W.gold() if i % 3 else W.copper())
    N = 16
    for k in range(N):
        x = -12 + k*1.6
        base = prim('cube', (x, 0, .1), (.6, .6, .1), mat=pbr('tilebase', (0.03, 0.03, 0.035), .3))
        t = prim('cube', (x, 0, .22), (.5, .5, .02), mat=emissive(f'tile{k}', (1, .75, .4) if k < N-1 else (1, .3, .2), 6))
        per = 2**k
        keys = [(1, (.5, .5, .02) if True else 0)]
        on = True; f = 1; keys = []
        while f <= n:
            keys.append((f, (.5, .5, .02) if on else (0, 0, 0))); on = not on; f += per
        if len(keys) == 1: keys.append((n, keys[0][1]))
        kf(t, 'scale', keys, interp='CONSTANT')
    cam_move(n, (-12, -5, 4.2), (-11, 0, 0), (12, -5, 4.2), (11, 0, 0), (40, 40), dof=(6.6, 4))

# ---------------------------------------------------------------- 10. el motorcito: tic
@shot
def r10(n):
    sets.eevee_hq(); studio(.8, warm=True)
    coil = prim('cyl', (-2.2, 0, 1.2), (.8, .8, 2.0), rot=(0, math.pi/2, 0), mat=W.copper(), vertices=48)
    cm = bpy.data.materials['copper']; cp = cm.node_tree.nodes['Principled BSDF']
    cp.inputs['Emission Color'].default_value = (1, .45, .15, 1)
    # núcleo en U del estator
    for o in ((-2.2, 0, 1.2, 2.6, .3, .3), (0.6, .9, 1.2, .4, 1.0, .3), (0.6, -.9, 1.2, .4, 1.0, .3)):
        prim('cube', o[:3], o[3:], mat=W.steel())
    rot = empty('rotor', (1.4, 0, 1.2))
    for s, col in ((1, (0.6, 0.05, 0.04)), (-1, (0.05, 0.12, 0.5))):
        h = prim('cyl', (0, s*.22, 0), (.6, .6, .35), mat=pbr(f'mag{s}', col, .35, metal=.3), vertices=48)
        h.scale = (.6, .3, .35); parent(h, rot)
    g1 = W.gear('mg1', 1.3, 40, .12, W.brass(), loc=(1.4, 0, 1.75)); parent(g1, rot)
    g2 = W.gear('mg2', 2.2, 60, .12, W.brass(), loc=(4.2, .6, 1.9))
    hand = W.hand_mesh('sec', 4.5, .2, 1.0, pbr('redhand', (0.75, 0.04, 0.02), .3), 2.2); hand.location = (4.2, .6, 2.2)
    ticks = [F(33.3, 'r10') + 24*i for i in range(4)]
    rk, gk, hk, ek = [], [], [], []
    for i, f in enumerate(ticks):
        if f > n: break
        rk += [(f, (0, 0, math.pi*i)), (f+4, (0, 0, math.pi*(i+1)))]
        gk += [(f, (0, 0, -math.pi*i/6)), (f+4, (0, 0, -math.pi*(i+1)/6))]
        hk += [(f, (0, 0, -2*math.pi*i/60*5)), (f+4, (0, 0, -2*math.pi*(i+1)/60*5))]
        ek += [(f-1, 0), (f, 6), (f+5, 0)]
    kf(rot, 'rotation_euler', [(1, (0, 0, 0))] + rk)
    kf(g2, 'rotation_euler', [(1, (0, 0, 0))] + gk)
    kf(hand, 'rotation_euler', [(1, (0, 0, 0))] + hk)
    knode(cp.inputs['Emission Strength'], [(1, 0)] + ek)
    rootm = empty('motor', (0, 0, 0))
    for o in list(bpy.data.objects):
        if o.parent is None and o.type in ('MESH', 'EMPTY') and o.name not in ('motor',) and not o.name.startswith('Plane'):
            parent(o, rootm)
    rootm.rotation_euler.z = math.pi/2
    cam_move(n, (-1.5, -4.5, 12), (-.4, 1.2, 1.2), (-1.2, -3.6, 10.5), (-.4, 1.2, 1.2), (30, 32), dof=(12, 6))

# ---------------------------------------------------------------- 11. antes: el reloj mecánico
@shot
def r11(n):
    sets.eevee_hq(); studio(.9, warm=True)
    prim('cyl', (0, 0, .1), (6, 6, .1), mat=mats.metal('platine', (0.8, 0.8, 0.78), .35, scratches=.1), vertices=96)
    b = W.balance_wheel((0, 0, 1.3), 1.6)
    keys = []
    per = 10
    for i, f in enumerate(range(1, n+per, per)):
        keys.append((f, (0, 0, math.radians(220 if i % 2 == 0 else -220))))
    kf(b, 'rotation_euler', keys)
    specs = [(-3.2, 2.0, 1.2, 36, -1.), (3.0, 2.6, 1.0, 30, .6), (3.4, -2.2, 1.6, 48, -.4), (-3.0, -2.6, .9, 24, .9), (0, 3.9, .8, 22, -1.3)]
    for i, (x, y, r, t, sp) in enumerate(specs):
        g = W.gear(f'mg{i}', r, t, .12, W.brass(), loc=(x, y, .25)); W.spin(g, 1, n, sp*.15)
        prim('cyl', (x, y, .45), (.12, .12, .05), mat=W.ruby(), vertices=16)
    # rueda de escape (ancla simplificada)
    esc = W.gear('esc', .8, 15, .1, W.steel_pol(), loc=(1.9, -.4, .9)); W.spin(esc, 1, n, .4)
    cam_move(n, (2.5, -9, 8.5), (0, 0, .8), (1.2, -6.5, 6), (0, 0, 1.0), (40, 45), dof=(10.5, 3.5))

# ---------------------------------------------------------------- 12. uno de cuarzo barato: 15 s en un mes
@shot
def r12(n):
    sets.eevee_hq(); desk(); desk_lights()
    W.watch(time=(10, 10, 5), second_ticks=(5, n), movement=False)
    cam_move(n, (0, -1.2, 9.5), (0, 0, .6), (0, -.8, 7.2), (0, 0, .6), (50, 50), dof=(8.5, 4))

# ---------------------------------------------------------------- 13. cierre
@shot
def r13(n):
    sets.eevee_hq(); desk(); desk_lights(.5)
    W.watch(time=(10, 10, 10), second_ticks=(5, n), movement=False)
    cam_move(n, (2.5, -6.5, 4.5), (0, 0, .6), (2.2, -6, 4.2), (0, 0, .6), (45, 45), dof=(1.5, 1.2))
