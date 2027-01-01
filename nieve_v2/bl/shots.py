# Planos del remaster «¿Por qué cada copo de nieve es distinto?» (audio original 61,7 s)
import bpy, math, random
from mathutils import Vector, Matrix, Euler
from lib import *
import lib, mats, assets, sets, props, snow as S
from eye import ray

FPS = 24
SHOTS = [('n01', 0.0, 2.3), ('n02', 2.3, 7.3), ('n03', 7.3, 11.05), ('n04', 11.05, 17.0), ('n05', 17.0, 23.9),
         ('n06', 23.9, 29.6), ('n07', 29.6, 33.9), ('n08', 33.9, 42.15), ('n09', 42.15, 47.65), ('n10', 47.65, 52.6),
         ('n11', 52.6, 56.9), ('n12', 56.9, 61.667)]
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
    c = camera(ks[0][1], ks[0][2], ks[0][3], dof=dof); c.data.clip_start = .01
    key_cam(c, ks)
    if dof:
        d = c.data.dof
        for f, p, t, _ in ks:
            d.focus_distance = math.dist(p, t); d.keyframe_insert('focus_distance', frame=f)
    return c

def night_sky(k=1.):
    world_gradient((0.01*k, 0.02*k, 0.06*k), (0.02*k, 0.035*k, 0.08*k), (0.005, 0.008, 0.02), sun_str=0.)
    studio_env(.6, .15, .02)

def bokeh_flakes(n=160, box=((-8, 4, -6), (8, 20, 10)), seed=2, f1=100, fall=6):
    m = emissive('bokehm', (.8, .9, 1.0), 1.5)
    return S.falling(n, box[0], box[1], 1, f1, .05, m, seed, fall=fall)

def backlight(k=1.):
    light('AREA', (0, 8, 4), 3000*k, (.6, .8, 1.0), 6, target=(0, 0, 0), name='back')
    light('AREA', (6, -6, 6), 1200*k, (1, .95, .9), 6, target=(0, 0, 0), name='key')
    light('AREA', (-6, -4, -3), 600*k, (.5, .7, 1.0), 6, target=(0, 0, 0), name='fill')

# ---------------------------------------------------------------- 1. copo héroe
@shot
def n01(n):
    sets.eevee_hq(); night_sky(); backlight()
    f = S.snowflake('hero', 2.0, seed=7)
    f.rotation_euler = (math.radians(70), 0, 0)
    kf(f, 'rotation_euler', [(1, (math.radians(70), 0, 0)), (n, (math.radians(76), math.radians(8), math.radians(25)))], interp='LINEAR')
    for i, (x, y, z, s) in enumerate(((-2.6, 5, 2.5, .6), (2.9, 7, -2.8, .8), (3.2, 3, 3.6, .4), (-3.4, 6, -3.2, .5))):
        g = S.snowflake(f'bg{i}', s, seed=20+i, loc=(x, y, z)); g.rotation_euler = (math.radians(60+i*9), i*.3, i)
    bokeh_flakes(f1=n)
    cam_move(n, (0, -12, .3), (0, 0, 0), (0, -10.5, .25), (0, 0, 0), (50, 52), dof=(12, 2.8))

# ---------------------------------------------------------------- 2. dentro de una nube, una mota de polvo
def cloud_mat(name='cloudm', col=(0.72, 0.78, 0.88), alpha=.22):
    if bpy.data.materials.get(name): return bpy.data.materials[name]
    m, N, L = nodes_mat(name); p = N['Principled BSDF']
    p.inputs['Base Color'].default_value = (*col, 1); p.inputs['Roughness'].default_value = 1.
    lw = N.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = .85
    ns = N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 1.2; ns.inputs['Detail'].default_value = 6
    tc = N.new('ShaderNodeTexCoord'); L.new(tc.outputs['Object'], ns.inputs['Vector'])
    ml = N.new('ShaderNodeMath'); ml.operation = 'MULTIPLY'; L.new(lw.outputs['Facing'], ml.inputs[0])
    inv = N.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1; L.new(lw.outputs['Facing'], inv.inputs[1])
    L.new(inv.outputs[0], ml.inputs[0]); L.new(ns.outputs['Fac'], ml.inputs[1])
    mk = N.new('ShaderNodeMath'); mk.operation = 'MULTIPLY'; mk.inputs[1].default_value = alpha*2; L.new(ml.outputs[0], mk.inputs[0])
    L.new(mk.outputs[0], p.inputs['Alpha']); m.surface_render_method = 'BLENDED'
    p.inputs['Emission Color'].default_value = (*col, 1); p.inputs['Emission Strength'].default_value = .25
    return m

def puffs(n, box_min, box_max, r=(1.5, 4), seed=1, mat=None):
    rnd = random.Random(seed); out = []
    for i in range(n):
        p = [rnd.uniform(a, b) for a, b in zip(box_min, box_max)]; s = rnd.uniform(*r)
        o = prim('ico', p, (s, s, s*.8), mat=mat or cloud_mat(), subdivisions=3); smooth_shade(o); o.visible_shadow = False
        out.append(o)
    return out

def dust(loc, r=.25):
    d = prim('ico', loc, (r, r, r), mat=pbr('dust', (0.25, 0.16, 0.09), .9), subdivisions=4, name='dust')
    ds = d.modifiers.new('disp', 'DISPLACE'); tx = bpy.data.textures.new('dustt', 'CLOUDS'); tx.noise_scale = .4; ds.texture = tx; ds.strength = r*.5
    return d

@shot
def n02(n):
    sets.eevee_hq()
    world_gradient((0.35, 0.40, 0.5), (0.22, 0.26, 0.34), (0.1, 0.12, 0.16), sun_str=0.)
    light('SUN', (0, 0, 10), 2.5, (1, .97, .92), 3, rot=(math.radians(35), 0, math.radians(30)), name='sun')
    puffs(70, (-16, -2, -9), (16, 34, 9), (2.5, 6), seed=3)
    puffs(14, (-6, -14, -5), (6, -4, 5), (1.2, 2.5), seed=5, mat=cloud_mat('cloudnear', alpha=.2))
    d = dust((0, 0, 0), .22)
    kf(d, 'rotation_euler', [(1, (0, 0, 0)), (n, (.6, .3, 1.2))], interp='LINEAR')
    light('POINT', (.8, -1, .8), 20, (1, .9, .8), .2, name='dustkey')
    # microgotas / vapor
    S.falling(300, (-6, -6, -6), (6, 8, 6), 1, n, .02, emissive('vapor', (.8, .9, 1.0), .6), seed=4, fall=1.5)
    cam_move(n, (0, -16, 2), (0, 0, 0), (0, -2.0, .3), (0, 0, 0), (40, 45), dof=(16, 3))

# ---------------------------------------------------------------- 3. el vapor se congela directamente sobre ella
@shot
def n03(n):
    sets.eevee_hq()
    world_gradient((0.3, 0.35, 0.45), (0.18, 0.22, 0.3), (0.08, 0.1, 0.14), sun_str=0.); studio_env(.7, .2, .05)
    light('SUN', (0, 0, 10), 2.5, (1, .97, .92), 3, rot=(math.radians(35), 0, math.radians(30)), name='sun')
    light('AREA', (0, 5, 2), 400, (.6, .8, 1.0), 3, target=(0, 0, 0), name='back')
    puffs(24, (-12, 6, -8), (12, 30, 8), (2, 5), seed=3)
    d = dust((0, 0, 0), .22)
    a, b = F(8.2, 'n03'), F(10.6, 'n03')
    pl = S.plate('seed', .9, S.ice_mat('ice2', glow=.9)); pl.rotation_euler = (math.radians(75), 0, 0)
    kf(pl, 'scale', [(1, (0, 0, 0)), (a, (.2, .2, .2)), (b, (1, 1, 1))])
    kf(pl, 'rotation_euler', [(1, (math.radians(75), 0, 0)), (n, (math.radians(75), 0, math.radians(40)))], interp='LINEAR')
    rnd = random.Random(6); vm = emissive('vap2', (.6, .85, 1.0), 4)
    for i in range(40):
        p0 = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))).normalized()*rnd.uniform(3, 5)
        f0 = rnd.randint(1, b-12)
        o = prim('ico', tuple(p0), (.06, .06, .06), mat=vm, subdivisions=1)
        kf(o, 'location', [(1, tuple(p0)), (f0, tuple(p0)), (f0+12, tuple(p0.normalized()*.5))], interp='LINEAR')
        kf(o, 'scale', [(1, (.06, .06, .06)), (f0+12, (.06, .06, .06)), (f0+13, (0, 0, 0))], interp='CONSTANT')
    cam_move(n, (0, -6, .6), (0, 0, 0), (0, -4.2, .4), (0, 0, 0), (45, 48), dof=(6, 3))

# ---------------------------------------------------------------- 4. moléculas de agua formando hexágonos
@shot
def n04(n):
    sets.eevee_hq(); night_sky(.8); backlight(1.2)
    om = pbr('oxy', (0.75, 0.08, 0.06), .25, coat=.6); hm = pbr('hyd', (0.92, 0.92, 0.95), .25, coat=.6)
    bm_ = pbr('hbond', (0.4, 0.7, 1.0), .3, emit=(0.4, 0.7, 1.0), es=1.5)
    a = 1.2; pts = {}
    # panal hexagonal: red de vértices
    for i in range(-5, 6):
        for j in range(-6, 7):
            for k, off in enumerate(((0, 0), (a*math.sqrt(3)/2, a/2))):
                x = i*a*math.sqrt(3) + off[0]; y = j*a*1.0*3/2*0 + j*a + off[1]*0
    # construir hexágonos explícitamente
    centers = []
    for i in range(-4, 5):
        for j in range(-4, 5):
            cx = i*a*math.sqrt(3) + (j % 2)*a*math.sqrt(3)/2; cy = j*a*1.5
            centers.append((cx, cy))
    verts = {}
    for cx, cy in centers:
        for k in range(6):
            ang = math.pi/6 + k*math.pi/3
            v = (round(cx + a*math.cos(ang), 3), round(cy + a*math.sin(ang), 3)); verts[v] = k % 2
    edges = set()
    for cx, cy in centers:
        vs = [(round(cx + a*math.cos(math.pi/6 + k*math.pi/3), 3), round(cy + a*math.sin(math.pi/6 + k*math.pi/3), 3)) for k in range(6)]
        for k in range(6): edges.add(tuple(sorted((vs[k], vs[(k+1) % 6]))))
    rnd = random.Random(1)
    g0 = F(12.5, 'n04')
    for v, par in verts.items():
        z = .25 if par else -.25
        d = math.hypot(*v)
        o = prim('sphere', (v[0], v[1], z), (.32, .32, .32), mat=om, segments=24, ring_count=12); smooth_shade(o)
        f = g0 + int(d*6)
        kf(o, 'scale', [(1, (0, 0, 0)), (f, (0, 0, 0)), (f+6, (.32, .32, .32))])
    for e in edges:
        p0 = Vector((*e[0], .25 if verts[e[0]] else -.25)); p1 = Vector((*e[1], .25 if verts[e[1]] else -.25))
        mid = (p0+p1)/2; dvec = p1-p0
        # enlace covalente O-H (la H cerca de un extremo) y enlace de hidrógeno (resto, fino y brillante)
        h = p0 + dvec*.3
        hs = prim('sphere', tuple(h), (.16, .16, .16), mat=hm, segments=16, ring_count=8)
        bo = prim('cyl', tuple(p0 + dvec*.67), (.035, .035, dvec.length*.22), mat=bm_, vertices=8)
        bo.rotation_euler = dvec.to_track_quat('Z', 'Y').to_euler()
        f = g0 + int(mid.length*6) + 4
        kf(hs, 'scale', [(1, (0, 0, 0)), (f, (0, 0, 0)), (f+6, (.16, .16, .16))])
        kf(bo, 'scale', [(1, (0, 0, 0)), (f+3, (0, 0, 0)), (f+9, (.035, .035, dvec.length*.22))])
    cam_move(n, (0, -3.5, 5.5), (0, 0, 0), (0, -9, 17), (0, 0, 0), (40, 38), dof=(6.5, 5))

# ---------------------------------------------------------------- 5. placas, agujas, estrellas según el frío
@shot
def n05(n):
    sets.eevee_hq(); night_sky(); backlight()
    fs = [F(18.7, 'n05'), F(20.3, 'n05'), F(21.8, 'n05')]
    p = S.plate('pl', .9, loc=(0, 0, 3.0)); p.rotation_euler = (math.radians(70), 0, .2)
    ndl = []
    for i in range(3):
        nd = S.needle(f'nd{i}', 2.2 - i*.4, .09, loc=(i*.18-.18, 0, 0)); nd.rotation_euler = (math.radians(20+i*10), math.radians(70), i*.4); ndl.append(nd)
    st = S.snowflake('star', 1.1, seed=11, loc=(0, 0, -3.0)); st.rotation_euler = (math.radians(70), 0, 0)
    for o, f in ((p, fs[0]), (st, fs[2])):
        s = tuple(o.scale); kf(o, 'scale', [(1, (0, 0, 0)), (f, (0, 0, 0)), (f+6, s)])
        kf(o, 'rotation_euler', [(1, tuple(o.rotation_euler)), (n, (o.rotation_euler.x, o.rotation_euler.y, o.rotation_euler.z + 1.2))], interp='LINEAR')
    for nd in ndl:
        s = tuple(nd.scale); kf(nd, 'scale', [(1, (0, 0, 0)), (fs[1], (0, 0, 0)), (fs[1]+6, s)])
    cam_move(n, (0, -11, 0), (0, 0, 0), (0, -10, 0), (0, 0, 0), (40, 40))

# ---------------------------------------------------------------- 6. casi una hora cayendo, cruzando aire distinto
@shot
def n06(n):
    sets.eevee_hq()
    world_gradient((0.25, 0.32, 0.45), (0.15, 0.2, 0.3), (0.05, 0.07, 0.1), sun_str=0.); studio_env(.6, .2, .05)
    light('SUN', (0, 0, 10), 2.2, (1, .95, .88), 3, rot=(math.radians(30), 0, math.radians(20)), name='sun')
    cols = [(0.7, 0.78, 0.9), (0.85, 0.8, 0.75), (0.6, 0.7, 0.85), (0.8, 0.82, 0.88)]
    for k in range(4):
        z = -k*12
        puffs(12, (-14, -6, z-4), (14, 24, z+3), (2.5, 5), seed=10+k, mat=cloud_mat(f'cl{k}', cols[k], .3))
    f = S.snowflake('trav', .6, seed=5)
    kf(f, 'location', [(1, (0, 0, 2)), (n, (1, 0, -40))], interp='LINEAR')
    kf(f, 'rotation_euler', [(1, (1.1, 0, 0)), (n, (1.5, .6, 4))], interp='LINEAR')
    rnd = random.Random(3)
    for i in range(30):
        o = S.snowflake(f'fl{i}', rnd.uniform(.2, .45), seed=40+i, loc=(rnd.uniform(-5, 5), rnd.uniform(-2, 8), rnd.uniform(-44, 6)))
        o.rotation_euler = (rnd.uniform(0, 3), rnd.uniform(0, 3), rnd.uniform(0, 3))
        kf(o, 'location', [(1, tuple(o.location)), (n, tuple(o.location + Vector((0, 0, -rnd.uniform(18, 26)))))], interp='LINEAR')
    cam_move(n, (0, -5, 3.4), (0, 0, 1.6), (1, -5, -38.6), (1, 0, -40.4), (40, 40), dof=(5.1, 3))
    c = bpy.context.scene.camera
    for fc in fcurves(c.animation_data.action):
        for k in fc.keyframe_points: k.interpolation = 'LINEAR'

# ---------------------------------------------------------------- 7. los seis brazos crecen a la vez
@shot
def n07(n):
    sets.eevee_hq(); night_sky(); backlight()
    stages = 14
    for s in range(stages):
        rc = .2 + 1.9*(s+1)/stages
        o = S.snowflake(f'st{s}', 2.1, seed=9, rcut=rc); o.rotation_euler = (math.radians(80), 0, 0)
        f0 = 1 + int(s*(n-20)/stages); f1 = 1 + int((s+1)*(n-20)/stages)
        o.hide_render = True; o.keyframe_insert('hide_render', frame=1)
        o.hide_render = False; o.keyframe_insert('hide_render', frame=f0 if s else 1)
        if s < stages-1:
            o.hide_render = True; o.keyframe_insert('hide_render', frame=f1)
    bokeh_flakes(f1=n, seed=5)
    cam_move(n, (0, -9, .2), (0, 0, 0), (0, -8.5, .2), (0, 0, 0), (45, 45))

# ---------------------------------------------------------------- 8. la luz rebota en millones de caras: blanco
@shot
def n08(n):
    sets.eevee_hq(); night_sky(.6); backlight(.8)
    rnd = random.Random(7); im = S.ice_mat('ice3', glow=.35)
    for i in range(140):
        p = Vector((rnd.uniform(-3, 3), rnd.uniform(-2, 2), rnd.uniform(-1.5, 1.5)))
        if p.length > 3: continue
        k = rnd.random()
        o = S.snowflake(f'pf{i}', rnd.uniform(.25, .5), seed=100+i, mat=im, loc=tuple(p)) if k < .5 else S.plate(f'pp{i}', rnd.uniform(.15, .3), im, tuple(p))
        o.rotation_euler = (rnd.uniform(0, 3.1), rnd.uniform(0, 3.1), rnd.uniform(0, 3.1))
    # rayo blanco entra, se separa en colores que rebotan y sale blanco
    a = F(36.7, 'n08'); b = F(39.2, 'n08'); c = F(40.5, 'n08')
    ray('in', [(-9, -3, 4), (-1.5, -.5, .8)], 1, a, (1, 1, 1), .04, 10)
    cols = [(1, .2, .15), (1, .6, .1), (1, 1, .2), (.2, 1, .3), (.2, .6, 1), (.55, .25, 1)]
    for k, col in enumerate(cols):
        pts = [(-1.5, -.5, .8)]; p = Vector((-1.5, -.5, .8))
        for j in range(5):
            p = p + Vector((rnd.uniform(.3, 1.2), rnd.uniform(-.6, .6), rnd.uniform(-.8, .8))); pts.append(tuple(p))
        pts.append((2.2, -.4, 1.2))
        ray(f'c{k}', pts, a, b, col, .02, 9)
    ray('out', [(2.2, -.4, 1.2), (9, -4, 4.5)], c, c+14, (1, 1, 1), .05, 12)
    cam_move(n, (0, -11, 2.5), (0, 0, .3), (0, -8.5, 2), (0, 0, .3), (40, 44), dof=(11, 5))

# ---------------------------------------------------------------- 9. hasta un 90 % aire: aísla del frío
@shot
def n09(n):
    sets.eevee_hq(); night_sky(.7); backlight(.5)
    box = prim('cube', (0, 0, 1.5), (2.5, 2.5, 1.5), mat=glass('boxg', (0.85, 0.92, 1.0), .1, .2))
    rnd = random.Random(9); im = S.ice_mat('ice4', glow=.5)
    objs = []
    for i in range(110):
        p = (rnd.uniform(-2.3, 2.3), rnd.uniform(-2.3, 2.3), rnd.uniform(.1, 2.9))
        o = S.snowflake(f'sf{i}', rnd.uniform(.3, .55), seed=300+i, mat=im, loc=p); o.rotation_euler = (rnd.uniform(0, 3), rnd.uniform(0, 3), rnd.uniform(0, 3))
        objs.append(o)
    # indicador de aire: niebla azulada que llena los huecos
    air = prim('cube', (0, 0, 1.5), (2.45, 2.45, 1.45), mat=cloud_mat('airm', (0.25, 0.5, 1.0), .08))
    kf(air, 'scale', [(1, (0, 0, 0)), (F(43.5, 'n09'), (0, 0, 0)), (F(44.5, 'n09'), (2.45, 2.45, 1.45))])
    prim('plane', (0, 0, 0), (40, 40, 1), mat=mats.wood('desk', (0.05, 0.03, 0.015), (0.14, 0.08, 0.04), scale=.3))
    cam_move(n, (6, -9, 6), (0, 0, 1.4), (4.5, -7, 4.6), (0, 0, 1.4), (38, 42), dof=(11, 6))

# ---------------------------------------------------------------- 10. tras una nevada, todo queda en silencio
@shot
def n10(n):
    sets.eevee_hq()
    fa = assets.load('facade_brno', width=16.3, loc=(0, 14, 0)); fb = assets.load('facade_brno3', width=15.4, loc=(16., 14, 0))
    assets.dup(fb, loc=(-15.8, 14, 0)); assets.dup(fb, loc=(-27, 0, 0), rot=(0, 0, math.radians(70))); assets.dup(fa, loc=(27, 0, 0), rot=(0, 0, math.radians(-70)))
    world_gradient((0.01, 0.02, 0.05), (0.03, 0.045, 0.09), (0.03, 0.035, 0.05), sun_str=0.)
    light('AREA', (0, -40, 30), 1500, (0.45, 0.55, 1.), 25, target=(0, 10, 6), name='moonfill')
    for x in (-16, -6, 6, 16):
        light('SPOT', (x, -4, 1.0), 9000, (1., .62, .32), .3, target=(x*.9, 14, 8), spot=60, blend=.8, name='wash')
    lp = None
    for k, (x, y) in enumerate([(-7, 1), (7, 1), (-4, -9), (5, -11), (-12, -6), (13, -7)]):
        lp = assets.load('lamp_vic', height=5.2, loc=(x, y, 0)) if lp is None else assets.dup(lp, loc=(x, y, 0))
        g = prim('sphere', (x, y, 4.6), (.25, .25, .3), mat=emissive('lampglow', (1., .62, .28), 14)); g.visible_shadow = False
        light('POINT', (x, y, 4.4), 1200, (1., .6, .28), .25, name=f'gas{k}', shadow=False)
    bn = assets.load('bench', width=1.6, loc=(-3.5, -2, 0)); assets.dup(bn, loc=(3.5, -2, 0))
    S.snowify_all()
    g = prim('plane', (0, -10, 0), (70, 40, 1), mat=S.snow_mat())
    d = g.modifiers.new('sub', 'SUBSURF'); d.levels = 4; d.render_levels = 4; d.subdivision_type = 'SIMPLE'
    ds = g.modifiers.new('disp', 'DISPLACE'); tx = bpy.data.textures.new('snowd', 'CLOUDS'); tx.noise_scale = 3; ds.texture = tx; ds.strength = .25
    S.falling(1500, (-20, -20, 0), (20, 14, 14), 1, n, .025, emissive('flk', (.85, .9, 1.0), 1.4), seed=3, fall=4)
    cam_move(n, (0, -24, 2.2), (0, 6, 4), (0, -20, 2.0), (0, 6, 4.2), (32, 34))

# ---------------------------------------------------------------- 11. si cruje al pisarla: más de 10 bajo cero
@shot
def n11(n):
    sets.eevee_hq()
    world_gradient((0.02, 0.03, 0.06), (0.03, 0.045, 0.08), (0.03, 0.035, 0.05), sun_str=0.); studio_env(.2, .06, .01)
    light('AREA', (-6, 8, 6), 500, (.55, .7, 1.0), 6, target=(0, 0, 0), name='rim')
    light('SPOT', (7, -2, 1.3), 2500, (1, .7, .45), .3, target=(0, 0, 0), spot=50, blend=.7, name='lampk')
    blk = prim('cube', (0, 0, -.5), (8, 8, .5), mat=S.snow_mat('snowfoot'))
    sb = blk.modifiers.new('sub', 'SUBSURF'); sb.levels = 5; sb.render_levels = 5; sb.subdivision_type = 'SIMPLE'
    ds = blk.modifiers.new('disp', 'DISPLACE'); tx = bpy.data.textures.new('snowd2', 'CLOUDS'); tx.noise_scale = .5; ds.texture = tx; ds.strength = .15
    steps = [(-.6, -2.6, F(53.2, 'n11')), (.6, -1.0, F(54.2, 'n11')), (-.6, .6, F(55.2, 'n11')), (.6, 2.2, F(56.2, 'n11'))]
    for k, (x, y, f) in enumerate(steps):
        sole = prim('sphere', (x, y, .6), (.45, .7, .3), segments=32, ring_count=16); heel = prim('sphere', (x, y-1.0, .6), (.38, .42, .3), segments=32, ring_count=16)
        for c in (sole, heel):
            c.hide_render = True; c.hide_viewport = True
            kf(c, 'location', [(1, (c.location.x, c.location.y, .6)), (f, (c.location.x, c.location.y, .6)), (f+3, (c.location.x, c.location.y, .12))], interp='LINEAR')
            b = blk.modifiers.new(f'b{k}{c.name}', 'BOOLEAN'); b.object = c; b.operation = 'DIFFERENCE'; b.solver = 'FLOAT'
        # polvo de nieve que salta
        for j in range(8):
            a = 2*math.pi*j/8
            p = prim('ico', (x, y, .02), (.05, .05, .05), mat=S.snow_mat(), subdivisions=1)
            kf(p, 'location', [(1, (x, y, .02)), (f+2, (x, y, .02)), (f+10, (x + .9*math.cos(a), y + .9*math.sin(a) - .3, .02))])
            kf(p, 'scale', [(1, (0, 0, 0)), (f+2, (.05, .05, .05)), (f+10, (.04, .04, .04)), (f+11, (0, 0, 0))], interp='CONSTANT')
    cam_move(n, (2.2, -6.5, 2.2), (0, -.8, 0), (1.8, -4.8, 2.6), (0, .8, 0), (35, 38), dof=(6.5, 4))

# ---------------------------------------------------------------- 12. cierre
@shot
def n12(n):
    sets.eevee_hq(); night_sky(.7); backlight(.6)
    f = S.snowflake('end', 1.6, seed=13); f.rotation_euler = (math.radians(75), 0, 0)
    kf(f, 'rotation_euler', [(1, (math.radians(75), 0, 0)), (n, (math.radians(75), 0, 1.0))], interp='LINEAR')
    bokeh_flakes(f1=n, seed=8)
    cam_move(n, (0, -9, .2), (0, 0, 0), (0, -9.5, .2), (0, 0, 0), (45, 45), dof=(3, 1.2))
