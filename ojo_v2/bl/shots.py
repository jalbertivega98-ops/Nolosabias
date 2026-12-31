# Planos del remaster «¿Cómo funciona el ojo humano?» (audio original 66,5 s)
import bpy, math, random
from mathutils import Vector, Matrix
from lib import *
import lib, mats, assets, eye, sets
from eye import ray, tissue_mat

FPS = 24
SHOTS = [('o01', 0.0, 3.40), ('o02', 3.40, 4.60), ('o03', 4.60, 10.0), ('o04', 10.0, 13.2), ('o05', 13.2, 17.9),
         ('o06', 17.9, 24.2), ('o07', 24.2, 26.9), ('o08', 26.9, 30.3), ('o09', 30.3, 33.0), ('o10', 33.0, 37.0),
         ('o11', 37.0, 41.5), ('o12', 41.5, 43.2), ('o13', 43.2, 46.6), ('o14', 46.6, 50.1), ('o15', 50.1, 55.9),
         ('o16', 55.9, 61.6), ('o17', 61.6, 66.54)]
REG = {}
def shot(f): REG[f.__name__] = f; return f
def frames_of(name):
    for n, a, b in SHOTS:
        if n == name: return round(b*FPS) - round(a*FPS)
def F(t, name):
    """segundo absoluto del audio → frame dentro del plano"""
    for n, a, b in SHOTS:
        if n == name: return max(1, round((t-a)*FPS)+1)

def cam_move(n, p0, t0, p1, t1, lens=(50, 50), dof=None, roll=None):
    c = camera(p0, t0, lens[0], dof=dof)
    key_cam(c, [(1, p0, t0, lens[0]), (n, p1, t1, lens[1])])
    if dof:
        d = c.data.dof
        for f, p, t in ((1, p0, t0), (n, p1, t1)):
            d.focus_distance = math.dist(p, t); d.keyframe_insert('focus_distance', frame=f)
    return c

def roll_cam(c, frames_deg):
    """añade giro sobre el eje de visión: usa un hijo-cámara de un empty que sigue a la cámara"""
    cam = c.data; holder = c
    nc = link(bpy.data.objects.new('CamRoll', cam)); nc.parent = holder
    bpy.context.scene.camera = nc
    for f, d in frames_deg:
        nc.rotation_euler = (0, 0, math.radians(d)); nc.keyframe_insert('rotation_euler', frame=f)
    smooth(nc)
    return nc

def real_eye(loc=(0, 0, 0), d=2.4, rot=(0, 0, 0)):
    """ojo escaneado (Dessen, CC BY) mirando a -Y"""
    r = assets.load('eye_dessen', height=d)
    r.location = (loc[0], loc[1], loc[2]-d/2); r.rotation_euler = rot
    return r

def cut_eye(**kw):
    e = eye.build_eye(cut=True, **kw)
    for o in eye.vessels():
        bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
        if sum(v.x for v in bb)/8 > -0.02: bpy.data.objects.remove(o)
        else: o.parent = e
    return e

def cornea_y(h):
    rc, yc = .855, -.475
    return yc - math.sqrt(max(rc*rc - h*h, 0))

def focus_rays(hs, f0, f1, focus=(1.075, 0.), x=.02, y0=-4.5, src=None, name='r', col=(1.0, .86, .55), stagger=2, width=.0055):
    """rayos que entran por la córnea, se doblan en córnea y cristalino y convergen en el foco (y, z)"""
    out = []
    for i, h in enumerate(hs):
        p0 = (x, y0, h) if src is None else (x, src[0], src[1])
        yc = cornea_y(h*.95)
        h1 = h if src is None else src[1] + (h-src[1])*1.0
        p1 = (x, yc, h)
        p2 = (x, -.86, h*.86)
        p3 = (x, -.56, h*.66)
        fy, fz = focus
        p4 = (x, fy, fz)
        pts = [p0, p1, p2, p3, p4]
        out.append(ray(f'{name}{i}', pts, f0+i*stagger, f1+i*stagger, col, width))
    return out

def dark_world(c=(0.004, 0.007, 0.016)):
    world_gradient((0.002, 0.004, 0.010), c, (0.0, 0.0, 0.0), sun_str=0.)

# ---------------------------------------------------------------- 1. gancho: un ojo real nos mira… y el mundo gira
@shot
def o01(n):
    sets.eevee_hq(); dark_world()
    e = real_eye()
    light('AREA', (2.5, -4, 2.5), 120, (1, .95, .88), 2.5, target=(0, 0, 0), name='key')
    light('AREA', (-3, -1, 1.5), 60, (0.55, 0.75, 1.0), 1.5, target=(0, 0, 0), name='rim')
    light('POINT', (0.6, -3.5, 0.9), 8, (1, 1, 1), .05, name='catch')
    kf(e, 'rotation_euler', [(1, (0.05, 0, 0.12)), (14, (0.05, 0, 0.12)), (18, (-.04, 0, -.05)), (40, (-.04, 0, -.05)), (44, (0, 0, 0))])
    c = cam_move(n, (0.25, -5.6, 0.35), (0, 0, 0), (0.05, -4.3, 0.1), (0, 0, 0), (60, 60), dof=None)
    roll_cam(c, [(1, 0), (F(1.9, 'o01'), 0), (F(3.2, 'o01'), 180)])

# ---------------------------------------------------------------- 2. ¿cómo funciona? giramos alrededor del ojo cortado
@shot
def o02(n):
    sets.eevee_hq(); cut_eye(); eye.studio()
    cam_move(n, (1.2, -6.5, 1.0), (0, -.2, 0), (5.2, -3.6, 1.6), (0, .2, 0), (45, 42))

# ---------------------------------------------------------------- 3. la luz entra por la córnea
@shot
def o03(n):
    sets.eevee_hq(); cut_eye(); eye.studio(key=330)
    focus_rays([.5, .3, .1, -.1, -.3, -.5], 6, 40, stagger=3)
    cam_move(n, (3.6, -2.6, .9), (0, -.6, 0), (3.0, -2.2, .6), (0, -.35, 0), (40, 46))

# ---------------------------------------------------------------- 4. la pupila es un agujero
@shot
def o04(n):
    sets.eevee_hq(); dark_world()
    e = real_eye()
    light('AREA', (2.5, -4, 2.5), 110, (1, .95, .88), 2.5, target=(0, 0, 0), name='key')
    light('AREA', (-3, -1, 1.5), 50, (0.55, 0.75, 1.0), 1.5, target=(0, 0, 0), name='rim')
    cam_move(n, (0.0, -5.0, 0.0), (0, 0, 0), (0.0, -2.55, 0.0), (0, 0, 0), (60, 70), dof=(2.6, 8))

# ---------------------------------------------------------------- 5. el iris abre y cierra la pupila
@shot
def o05(n):
    sets.eevee_hq(); dark_world()
    e = real_eye()
    pup = prim('cyl', (0, -1.205, 0), (.2, .2, .004), (math.pi/2, 0, 0), pbr('pupil', (0.004, 0.004, 0.004), .3, coat=1.), 'pupil', vertices=64)
    # tamaño de la pupila según la luz: poca luz → grande; mucha → pequeña
    t_dim, t_bright = F(15.3, 'o05'), F(16.6, 'o05')
    kf(pup, 'scale', [(1, (.19, .19, .004)), (t_dim, (.19, .19, .004)), (t_dim+14, (.29, .29, .004)), (t_bright, (.29, .29, .004)), (t_bright+10, (.16, .16, .004))])
    key = light('AREA', (2.5, -4, 2.5), 110, (1, .95, .88), 2.5, target=(0, 0, 0), name='key')
    kf(key.data, 'energy', [(1, 110), (t_dim, 110), (t_dim+8, 45), (t_bright, 45), (t_bright+5, 380)])
    light('AREA', (-3, -1, 1.5), 40, (0.55, 0.75, 1.0), 1.5, target=(0, 0, 0), name='rim')
    cam_move(n, (0.35, -3.6, 0.2), (0, 0, 0), (0.15, -3.2, 0.1), (0, 0, 0), (75, 75))

# ---------------------------------------------------------------- 6. el cristalino cambia de forma
@shot
def o06(n):
    sets.eevee_hq(); cut_eye(); eye.studio(key=330)
    ln = eye.EYE['lens']; cil = eye.EYE['ciliary']
    tc = F(22.3, 'o06')
    kf(ln, 'scale', [(1, (1, .17, 1)), (F(20.6, 'o06'), (1, .17, 1)), (tc, (.92, .27, .92)), (n, (.92, .27, .92))])
    kf(cil, 'scale', [(1, (1, 1, 1)), (F(20.6, 'o06'), (1, 1, 1)), (tc, (.94, 1, .94)), (n, (.94, 1, .94))])
    focus_rays([.35, .15, -.15, -.35], 4, 30, stagger=2, name='far')
    near = focus_rays([.3, .1, -.1, -.3], tc-6, tc+18, src=(-3.2, 0.0), name='near', col=(.6, .85, 1.0))
    for o in near: o.hide_render = True; o.keyframe_insert('hide_render', frame=1); o.hide_render = False; o.keyframe_insert('hide_render', frame=tc-6)
    cam_move(n, (2.3, -1.7, .55), (0, -.7, 0), (2.0, -1.5, .45), (0, -.62, 0), (50, 55))

# ---------------------------------------------------------------- 7. la luz llega a la retina
@shot
def o07(n):
    sets.eevee_hq(); cut_eye(); eye.studio(key=300)
    focus_rays([.45, .2, -.05, -.3], 1, 20, stagger=2)
    rm = bpy.data.materials['retina']; p = rm.node_tree.nodes['Principled BSDF']
    knode(p.inputs['Emission Strength'], [(1, .04), (22, .04), (30, .5), (n, .3)])
    cam_move(n, (3.2, -1.2, .9), (0, .5, 0), (2.6, .2, .7), (0, .8, 0), (40, 42))

# ---------------------------------------------------------------- 8-10. al microscopio: bastones y conos
def retina_cells(n_x=16, n_y=24, seed=7):
    rnd = random.Random(seed)
    rod_m = cell_mat('rod', (0.62, 0.40, 0.62), (0.8, 0.85, 1.0))
    cm = [cell_mat('cone_r', (0.72, 0.52, 0.58), (1.0, 0.12, 0.08)),
          cell_mat('cone_g', (0.72, 0.52, 0.58), (0.15, 1.0, 0.25)),
          cell_mat('cone_b', (0.72, 0.52, 0.58), (0.15, 0.35, 1.0))]
    rod_proto = None; cone_proto = [None]*3
    base = pbr('rpe', (0.18, 0.05, 0.04), .5, coat=.3)
    prim('plane', (0, 2.2, -.05), (6, 6, 1), mat=tissue_mat_()).name = 'Plane_rpe'
    cells = []
    for i in range(n_x):
        for j in range(n_y):
            x = (i - n_x/2)*.24 + rnd.uniform(-.05, .05); y = j*.24 + rnd.uniform(-.05, .05) - .5
            if rnd.random() < .22:
                k = rnd.choice((0, 0, 1, 1, 2))
                h = rnd.uniform(.75, .95)
                st = prim('cyl', (x, y, h*.35), (.05, .05, h*.35), mat=cm[k], vertices=12)
                cn = prim('cone', (x, y, h*.7+.12), (.1, .1, .24), mat=cm[k], vertices=16, radius1=1, radius2=.35)
                cells += [st, cn]
            else:
                h = rnd.uniform(1.1, 1.4)
                st = prim('cyl', (x, y, h/2), (.038, .038, h/2), mat=rod_m, vertices=12)
                tp = prim('sphere', (x, y, h), (.038, .038, .05), mat=rod_m, segments=12, ring_count=6)
                tilt = (rnd.uniform(-.08, .08), rnd.uniform(-.08, .08), 0)
                st.rotation_euler = tilt; tp.rotation_euler = tilt
                cells += [st, tp]
    return rod_m, cm

def cell_mat(name, col, emit):
    m, N, L = nodes_mat(name); p = N['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord'); w = N.new('ShaderNodeTexWave'); w.wave_type = 'BANDS'; w.bands_direction = 'Z'
    w.inputs['Scale'].default_value = 40; w.inputs['Distortion'].default_value = 2.5; w.inputs['Detail'].default_value = 3
    L.new(tc.outputs['Generated'], w.inputs['Vector'])
    ns = N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 25; L.new(tc.outputs['Object'], ns.inputs['Vector'])
    r = mats._ramp(N, [(0, tuple(c*.82 for c in col)), (1, col)]); L.new(w.outputs['Fac'], r.inputs[0]); L.new(r.outputs[0], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = .3; p.inputs['Coat Weight'].default_value = .7
    p.inputs['Emission Color'].default_value = (*emit, 1); p.inputs['Emission Strength'].default_value = 0.
    lw = N.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = .3
    mats._bump(N, L, p, w.outputs['Fac'], .12)
    return m

def tissue_mat_():
    return eye.tissue_mat('rpe', (0.20, 0.05, 0.04), (0.35, 0.10, 0.07), 6)

def micro_world():
    world_gradient((0.01, 0.005, 0.02), (0.03, 0.01, 0.035), (0.0, 0.0, 0.0), sun_str=0.)
    apply_fog((0.05, 0.015, 0.06), dist=7.)

def sparks(n, f0, f1, seed=3, col=(0.6, 0.9, 1.0)):
    rnd = random.Random(seed); m = emissive('spark', col, 25)
    for i in range(n):
        x = rnd.uniform(-1.6, 1.6); y = rnd.uniform(-.3, 4.5)
        s = prim('sphere', (x, y, 1.3), (.025, .025, .025), mat=m, segments=8, ring_count=4)
        a = rnd.randint(f0, max(f0+1, f1-12))
        kf(s, 'location', [(a, (x, y, 1.4)), (a+12, (x, y, -.05))], interp='LINEAR')
        kf(s, 'scale', [(a-1, (0, 0, 0)), (a, (.025, .025, .025)), (a+12, (.025, .025, .025)), (a+13, (0, 0, 0))], interp='CONSTANT')

@shot
def o08(n):
    sets.eevee_hq(); retina_cells(); micro_world()
    light('AREA', (0, -2, 4), 260, (1, .9, .95), 4, target=(0, 1.5, 0), name='key')
    light('AREA', (3, 4, 1), 120, (.5, .6, 1.0), 3, target=(0, 1.5, .5), name='rim')
    sparks(60, 4, n)
    cam_move(n, (0.25, -1.6, 2.1), (0, 1.6, .5), (0.1, -1.0, 1.55), (0, 1.8, .6), (32, 32), dof=(2.6, 2.8))

@shot
def o09(n):
    sets.eevee_hq(); rod_m, cm = retina_cells(seed=8); micro_world()
    p = rod_m.node_tree.nodes['Principled BSDF']; knode(p.inputs['Emission Strength'], [(1, 0), (10, 0), (26, .14), (n, .14)])
    k = light('AREA', (0, -2, 4), 200, (1, .9, .95), 4, target=(0, 1.5, 0), name='key')
    kf(k.data, 'energy', [(1, 200), (10, 200), (24, 50)])
    light('AREA', (3, 4, 1), 60, (.5, .6, 1.0), 3, target=(0, 1.5, .5), name='rim')
    cam_move(n, (-.6, -1.4, 1.1), (0, 1.5, .9), (-.45, -1.0, 1.05), (0, 1.8, .9), (30, 30), dof=(2.6, 2.4))

@shot
def o10(n):
    sets.eevee_hq(); rod_m, cm = retina_cells(seed=9); micro_world()
    t = [F(34.4, 'o10'), F(35.2, 'o10'), F(35.9, 'o10')]
    for m, f in zip(cm, t):
        p = m.node_tree.nodes['Principled BSDF']; knode(p.inputs['Emission Strength'], [(1, 0), (f-2, 0), (f+3, 4.0), (n, 3.2)])
    light('AREA', (0, -2, 4), 150, (1, .9, .95), 4, target=(0, 1.5, 0), name='key')
    light('AREA', (3, 4, 1), 60, (.5, .6, 1.0), 3, target=(0, 1.5, .5), name='rim')
    cam_move(n, (0.4, -1.5, 1.05), (0, 1.4, .8), (0.25, -1.05, .98), (0, 1.7, .8), (32, 32), dof=(2.6, 2.6))

# ---------------------------------------------------------------- 11. como en una cámara antigua: la imagen llega del revés
@shot
def o11(n):
    sets.eevee_hq(); dark_world()
    e = cut_eye()
    eye.studio(key=320)
    tr = assets.load('tree_jg', height=2.4, loc=(0, -4.3, -1.2))
    light('AREA', (3, -6.5, 3), 400, (1, .9, .75), 3, target=(0, -4.3, 0), name='treekey')
    top, bot = (-4.3, 1.05), (-4.3, -1.05)
    for k, (src, dst, col) in enumerate(((top, (1.07, -.24), (1.0, .85, .5)), (bot, (1.07, .24), (.55, .85, 1.0)))):
        for i, dz in enumerate((-.14, 0, .14)):
            yc = cornea_y(abs(src[1]*.15+dz))
            pts = [(.03, src[0], src[1]), (.03, yc, src[1]*.15+dz), (.03, -.72, dz*.35), (.03, dst[0], dst[1]+dz*.25)]
            ray(f'x{k}{i}', pts, 4+k*8+i*2, 34+k*8+i*2, col, .007)
    img = assets.load('tree_jg', height=.42, loc=(0, 0, 0)); assets.set_material(img, emissive('treeimg', (1.0, .75, .4), 5))
    img.location = (-.02, .98, .21); img.rotation_euler = (0, math.pi, 0)
    s0 = img.scale.x; kf(img, 'scale', [(1, (0, 0, 0)), (44, (0, 0, 0)), (54, (s0, s0, s0))])
    cam_move(n, (14.5, -1.6, .2), (0, -1.6, .0), (13.8, -1.45, .2), (0, -1.45, 0), (45, 46))

# ---------------------------------------------------------------- 12. tu cerebro le da la vuelta
@shot
def o12(n):
    sets.eevee_hq(); dark_world()
    b = assets.load('brain_versal', height=2.0, loc=(0, 0, -1.0))
    bm = eye.tissue_mat('brain', (0.70, 0.36, 0.38), (0.92, 0.62, 0.62), 6, .3)
    p = bm.node_tree.nodes['Principled BSDF']; p.inputs['Emission Color'].default_value = (1.0, .5, .3, 1)
    knode(p.inputs['Emission Strength'], [(1, .04), (12, .04), (22, .5), (n, .3)])
    assets.set_material(b, bm)
    kf(b, 'rotation_euler', [(1, (0, 0, -.5)), (n, (0, 0, .1))], interp='LINEAR')
    light('AREA', (3, -4, 3), 300, (1, .95, .9), 3, target=(0, 0, 0), name='key')
    light('AREA', (-3, 3, 2), 200, (.5, .7, 1.0), 2, target=(0, 0, 0), name='rim')
    cam_move(n, (0, -6.2, .8), (0, 0, .1), (0, -5.6, .6), (0, 0, .1), (40, 40))

# ---------------------------------------------------------------- 13-14. el punto ciego: fondo de ojo
def fundus(seed=4):
    m, N, L = nodes_mat('fundus'); p = N['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord')
    ns = N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 12; ns.inputs['Detail'].default_value = 8
    L.new(tc.outputs['Object'], ns.inputs['Vector'])
    r = mats._ramp(N, [(.35, (0.55, 0.12, 0.04)), (.65, (0.85, 0.30, 0.08))]); L.new(ns.outputs['Fac'], r.inputs[0])
    # mácula más oscura en el centro (eje +Y)
    vec = N.new('ShaderNodeVectorMath'); vec.operation = 'DISTANCE'; vec.inputs[1].default_value = (0.0, 1.08, 0.0)
    L.new(tc.outputs['Object'], vec.inputs[0])
    mr = N.new('ShaderNodeMapRange'); mr.inputs[1].default_value = .05; mr.inputs[2].default_value = .3; L.new(vec.outputs['Value'], mr.inputs[0])
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = (0.25, 0.05, 0.02, 1)
    L.new(mr.outputs[0], mx.inputs[0]); L.new(r.outputs[0], mx.inputs[7])
    L.new(mx.outputs[2], p.inputs['Base Color']); L.new(mx.outputs[2], p.inputs['Emission Color'])
    p.inputs['Emission Strength'].default_value = .35; p.inputs['Roughness'].default_value = .6; p.inputs['Coat Weight'].default_value = 0.
    mats._bump(N, L, p, ns.outputs['Fac'], .15)
    sph = prim('sphere', (0, 0, 0), (1.1, 1.1, 1.1), mat=m, segments=128, ring_count=96); smooth_shade(sph)
    # papila óptica (disco pálido), desplazada hacia la nariz (-X)
    th, ph = 162., 180.
    dpos = Vector((1.07*math.sin(math.radians(th))*math.cos(math.radians(ph)), -1.07*math.cos(math.radians(th)), 0))
    disc = prim('cyl', dpos, (.12, .12, .006), mat=eye.tissue_mat('disc', (0.95, 0.78, 0.50), (1.0, 0.92, 0.70), 30, .4), vertices=48)
    disc.rotation_euler = (-dpos).to_track_quat('Z', 'Y').to_euler()
    cup = prim('cyl', dpos*.997, (.05, .05, .008), mat=eye.tissue_mat('cup', (1.0, .95, .85), (1, 1, .95), 30, .4), vertices=32)
    cup.rotation_euler = disc.rotation_euler
    ves = eye.vessels(R=1.068, disc=(th, ph), n=12, seed=seed, width=.0055, a0=0, a1=360, mat=pbr('vesm', (0.30, 0.02, 0.02), .3, coat=.6))
    return dpos, disc

@shot
def o13(n):
    sets.eevee_hq(); world_color((0, 0, 0))
    dpos, disc = fundus()
    light('SPOT', (0, -.6, 0), 40, (1, .92, .8), .05, target=(0, 1, 0), spot=70, blend=.6, name='oph')
    cam_move(n, (0, -.55, 0), (0, 1, 0), (-.1, -.3, 0), (dpos.x*.6, 1, 0), (32, 36))

@shot
def o14(n):
    sets.eevee_hq(); world_color((0, 0, 0))
    dpos, disc = fundus(seed=5)
    light('SPOT', (-.1, -.4, 0), 40, (1, .92, .8), .05, target=dpos, spot=60, blend=.6, name='oph')
    t = (dpos.x, dpos.y, dpos.z)
    cam_move(n, (-.15, -.2, 0), t, (-.25, .25, 0), t, (38, 46))

def round_glasses(loc):
    met = pbr('brass', (0.80, 0.62, 0.32), .25, metal=1.)
    root = empty('glasses', loc)
    for sx in (-1, 1):
        rim = prim('torus', (sx*.026, 0, 0), (1, 1, 1), (math.pi/2, 0, 0), met, major_radius=.021, minor_radius=.0012, major_segments=64, minor_segments=8)
        lens = prim('cyl', (sx*.026, 0, 0), (.0205, .0205, .0006), (math.pi/2, 0, 0), bpy.data.materials.get('cornea_g') or glass('lensg', (0.9, 0.95, 1.0), .22, .02), vertices=48)
        tmp = prim('cyl', (sx*.047, .05, 0), (.0009, .0009, .05), (math.pi/2, 0, 0), met, vertices=8)
        ear = prim('torus', (sx*.047, .1, -.012), (1, 1, 1), (0, math.pi/2, 0), met, major_radius=.012, minor_radius=.0009, major_segments=32, minor_segments=6)
        for o in (rim, lens, tmp, ear): o.parent = root
    br = prim('torus', (0, 0, .006), (1, 1, 1), (math.pi/2, 0, 0), met, major_radius=.006, minor_radius=.0011, major_segments=24, minor_segments=6)
    br.parent = root
    root.rotation_euler = (0, 0, math.radians(-18))
    return root

# ---------------------------------------------------------------- 15. 1896: el psicólogo y sus gafas
@shot
def o15(n):
    sets.eevee_hq(); world_color((0.004, 0.003, 0.002))
    tb = prim('cube', (0, 0, -.02), (1.2, .7, .02), mat=mats.wood('desk', scale=3.))
    h = round_glasses((0, .06, .055))
    # libro viejo debajo
    bk = prim('cube', (.05, .08, .015), (.16, .11, .015), (0, 0, .2), mats.wood('cover', (0.12, 0.03, 0.02), (0.25, 0.07, 0.04), scale=8.))
    pg = prim('cube', (.05, .08, .015), (.155, .105, .013), (0, 0, .2), pbr('pages', (0.82, 0.74, 0.58), .8))
    try:
        cd = assets.load('candles', height=.28, loc=(-.32, .22, 0))
    except Exception as ex: print('candles', ex)
    light('POINT', (-.32, .22, .3), 6, (1.0, .62, .3), .05, name='flame', shadow=True)
    light('AREA', (.6, -.8, .6), 6, (1.0, .78, .55), .8, target=(0, 0, .15), name='key')
    light('AREA', (-.5, .8, .5), 4, (.5, .6, .9), .6, target=(0, 0, .2), name='rim')
    cam_move(n, (.45, -.75, .22), (0, .06, .06), (.12, -.30, .12), (0, .06, .06), (40, 58), dof=(.45, 2.8))

# ---------------------------------------------------------------- 16. el mundo boca abajo… y vuelta a la normalidad
@shot
def o16(n):
    sets.eevee_hq()
    sky(sun_el=22, sun_rot=150, strength=.10)
    light('SUN', (0, 0, 10), 4.0, (1, .88, .72), 1, rot=(math.radians(58), 0, math.radians(-35)), name='sun', shadow=True)
    # calle de fachadas reales escaneadas a ambos lados
    fa = assets.load('facade_brno', width=16.3, loc=(0, 0, 0)); fb = assets.load('facade_brno3', width=15.4, loc=(0, 0, 0))
    k = 0
    for side, rz in ((1, math.radians(90)), (-1, math.radians(-90))):
        for j, y in enumerate((4, 20, 36, 52)):
            src = (fa, fb)[(j+k) % 2]; w = 16.3 if src is fa else 15.4
            assets.dup(src, loc=(side*7.5, y+w/2-8, 0), rot=(0, 0, rz))
        k += 1
    fa.location = (0, 60, 0); fb.location = (0, -200, 0)
    light('AREA', (0, 20, 30), 3000, (1, .85, .7), 30, target=(0, 20, 0), name='bounce')
    prim('plane', loc=(0, 30, 0), scale=(8, 45, 1), mat=mats.cobble('cobble', (0.34, 0.30, 0.26), 10., .05))
    prim('plane', loc=(0, 30, .02), scale=(1.6, 45, 1), mat=mats.stone('kerb') if hasattr(mats, 'stone') else None).hide_render = True
    lp = None
    for j, (x, y) in enumerate(((-5.6, 8), (5.6, 16), (-5.6, 24), (5.6, 32), (-5.6, 40))):
        lp = assets.load('lamp_vic', height=5.2, loc=(x, y, 0)) if lp is None else assets.dup(lp, loc=(x, y, 0))
    bn = assets.load('bench', width=1.6, loc=(-5.2, 12, 0), rot_z=math.radians(-90)); assets.dup(bn, loc=(5.2, 28, 0), rot=(0, 0, math.radians(90)))
    c = cam_move(n, (0.6, -6, 1.65), (0, 20, 2.2), (0.6, 2, 1.65), (0, 28, 2.4), (28, 28))
    roll_cam(c, [(1, 180), (F(57.3, 'o16'), 180), (F(59.6, 'o16'), 0)])

# ---------------------------------------------------------------- 17. cierre
@shot
def o17(n):
    sets.eevee_hq(); dark_world()
    e = real_eye()
    light('AREA', (2.5, -4, 2.5), 90, (1, .95, .88), 2.5, target=(0, 0, 0), name='key')
    light('AREA', (-3, -1, 1.5), 60, (0.55, 0.75, 1.0), 1.5, target=(0, 0, 0), name='rim')
    cam_move(n, (0.6, -3.6, .3), (0, 0, 0), (0.4, -3.3, .2), (0, 0, 0), (60, 60), dof=(1.0, 1.4))
