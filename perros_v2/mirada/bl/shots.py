# Planos del remaster «Lo que pasa cuando tu perro te mira a los ojos» (audio original 65,0 s). Metros reales.
import bpy, math, random
from mathutils import Vector, Matrix, Euler
from lib import *
import lib, mats, assets, sets
import wifi as W
import dog as D

FPS = 24
SHOTS = [('o01', 0.0, 4.9), ('o02', 4.9, 10.45), ('o03', 10.45, 15.2), ('o04', 15.2, 17.8), ('o05', 17.8, 27.0),
         ('o06', 27.0, 33.4), ('o07', 33.4, 38.6), ('o08', 38.6, 45.6), ('o09', 45.6, 50.1), ('o10', 50.1, 56.8),
         ('o11', 56.8, 65.024)]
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
    c = camera(ks[0][1], ks[0][2], ks[0][3], dof=dof); c.data.clip_start = .005; c.data.clip_end = 300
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

DOGH = .72

def art_mat(seed=0):
    """cuadro abstracto (óleo): ondas de color + pinceladas"""
    m = bpy.data.materials.new(f'art{seed}'); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links
    p = N['Principled BSDF']; tc = N.new('ShaderNodeTexCoord')
    wv = N.new('ShaderNodeTexWave'); wv.inputs['Scale'].default_value = 1.2 + seed*.3; wv.inputs['Distortion'].default_value = 6.
    wv.inputs['Detail'].default_value = 4.; L.new(tc.outputs['Object'], wv.inputs['Vector'])
    cr = N.new('ShaderNodeValToRGB'); e = cr.color_ramp.elements
    e[0].color = (.05, .12, .25, 1); e[1].color = (.9, .6, .3, 1); e.new(.5).color = (.75, .78, .72, 1)
    L.new(wv.outputs['Fac'], cr.inputs['Fac']); L.new(cr.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = .55
    return m           # altura total del perro (m)

def living(night=False, sun=True, radiator=False):
    """salón cálido: parquet, paredes de yeso, ventana con sol, sofá, alfombra, planta, lámpara"""
    wm = W.plaster_wall()
    prim('plane', (0, 0, 0), (3.2, 2.4, 1), mat=mats.wood('parquet', (0.16, 0.09, 0.045), (0.40, 0.25, 0.13), scale=1.3, coat=.15), name='floor')
    prim('cube', (0, 2.45, 1.35), (3.25, .06, 1.35), mat=wm, name='wallb')
    prim('cube', (-3.2, 1.55, 1.35), (.06, .85, 1.35), mat=wm, name='walll1')
    prim('cube', (-3.2, -1.75, 1.35), (.06, .65, 1.35), mat=wm, name='walll2')
    prim('cube', (-3.2, -.3, 2.4), (.06, .8, .3), mat=wm, name='walll3')
    prim('cube', (-3.2, -.3, .45), (.06, .8, .45), mat=wm, name='walll4')
    fr = pbr('frame', (.9, .9, .88), .4)
    for z in (.9, 2.1):
        prim('cube', (-3.18, -.3, z), (.05, .8, .03), mat=fr, name='wframe')
    prim('cube', (-3.18, -.3, 1.5), (.05, .02, .6), mat=fr, name='wframe')
    prim('cube', (0, 2.38, .05), (3.2, .015, .05), mat=fr, name='skirting')
    prim('cube', (-1.2, 1.9, .35), (.9, .3, .35), mat=pbr('cabinet', (0.55, 0.4, 0.26), .45, coat=.3), name='cabinet')
    assets.load('sofa_visja', width=2.2, loc=(.9, .9, 0), rot_z=math.radians(180))
    prim('plane', (.1, -.4, .005), (1.5, 1.0, 1), mat=mats.cloth('rug', (0.3, 0.26, 0.21), sheen=.6, scale=120.), name='rug')
    assets.load('palm_sk', height=1.5, loc=(-2.7, 2.0, 0))
    assets.load('lamp_7a', height=.45, loc=(-.6, 1.85, .7), rot_z=math.radians(200))
    prim('cube', (1.2, 2.4, 1.6), (.45, .02, .32), mat=art_mat(), name='painting')
    prim('cube', (1.2, 2.385, 1.6), (.5, .01, .37), mat=pbr('pframe', (.08, .06, .05), .5), name='pframe')
    if radiator:
        assets.load('radiator_th', width=1.0, loc=(-3.05, 1.2, .12), rot_z=math.radians(90))
    if night:
        lib.world_gradient((0.01, 0.015, 0.03), (0.006, 0.008, 0.015), (0., 0., 0.), sun_str=0.)
        light('POINT', (-.6, 1.8, 1.1), 60, (1, .75, .45), .1, name='lampl', shadow=True)
    else:
        lib.world_gradient((0.5, 0.62, 0.8), (0.35, 0.4, 0.45), (0.1, 0.1, 0.1), sun_str=0.)
        bpy.context.scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = .35
        if sun:
            s_ = light('SUN', (0, 0, 5), 6., (1, .88, .7), 1.5, name='sun', shadow=True)
            s_.rotation_euler = (math.radians(62), 0, math.radians(-100))
        light('AREA', (1.5, -4, 2.5), 350, (1, .97, .92), 4, target=(0, .3, .5), name='fill')
        light('AREA', (-3.1, -.3, 1.5), 150, (.85, .9, 1.), 1.2, rot=(0, math.radians(90), 0), name='window')

def the_dog(loc=(0, 0, 0), rz=0., h=DOGH):
    ao, mo = D.load(height=h, loc=loc, rz=rz)
    return ao, mo

def leather_mat(name='leather'):
    """piel de la trufa en macro: cúpulas de Voronoi (F1) con surcos, negro pizarra, película húmeda animable ('wet')"""
    m = bpy.data.materials.new(name); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links
    p = N['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord')
    vo = N.new('ShaderNodeTexVoronoi'); vo.feature = 'F1'; vo.inputs['Scale'].default_value = 9.; vo.inputs['Randomness'].default_value = .8
    L.new(tc.outputs['Object'], vo.inputs['Vector'])
    mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .1; mr.inputs['From Max'].default_value = .62
    mr.inputs['To Min'].default_value = 1.; mr.inputs['To Max'].default_value = 0.; mr.interpolation_type = 'SMOOTHSTEP'
    L.new(vo.outputs['Distance'], mr.inputs['Value'])
    no = N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 60.; L.new(tc.outputs['Object'], no.inputs['Vector'])
    ad = N.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; L.new(no.outputs['Fac'], ad.inputs[0]); ad.inputs[1].default_value = .12; L.new(mr.outputs['Result'], ad.inputs[2])
    bump = N.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = .8; bump.inputs['Distance'].default_value = .03
    L.new(ad.outputs[0], bump.inputs['Height']); L.new(bump.outputs['Normal'], p.inputs['Normal'])
    cr = N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (.006, .005, .005, 1); cr.color_ramp.elements[1].color = (.045, .036, .036, 1)
    cr.color_ramp.elements[0].position = .15
    L.new(mr.outputs['Result'], cr.inputs['Fac']); L.new(cr.outputs['Color'], p.inputs['Base Color'])
    wv = N.new('ShaderNodeValue'); wv.name = 'wet'; wv.outputs[0].default_value = 0.
    rr = N.new('ShaderNodeMapRange'); L.new(wv.outputs[0], rr.inputs['Value']); rr.inputs['To Min'].default_value = .6; rr.inputs['To Max'].default_value = .12
    L.new(rr.outputs['Result'], p.inputs['Roughness'])
    L.new(wv.outputs[0], p.inputs['Coat Weight']); p.inputs['Coat Roughness'].default_value = .03
    return m

SPH_C = Vector((0, 0, -2.6)); SPH_R = 3.0
def on_nose(x, y, lift=0.):
    """punto de la superficie de la trufa (esfera grande) encima de (x, y)"""
    z = SPH_C.z + math.sqrt(max(0., SPH_R**2 - x*x - y*y))
    nrm = (Vector((x, y, z)) - SPH_C).normalized()
    return Vector((x, y, z)) + nrm*lift, nrm

def droplets(n, center, spread, rmin, rmax, f0=1, f1=None, seed=4, name='drop'):
    rnd = random.Random(seed); g = pbr('dropg', (.02, .018, .018), .02, coat=1.)
    out = []
    for i in range(n):
        r = rnd.uniform(rmin, rmax)
        loc, nrm = on_nose(center[0]+rnd.uniform(-spread, spread), center[1]+rnd.uniform(-spread, spread*.6))
        o = prim('sphere', loc, (r, r, r*.45), mat=g, name=name, segments=24, ring_count=12)
        o.rotation_euler = nrm.to_track_quat('Z', 'Y').to_euler()
        if f1:
            a = f0 + int((f1-f0)*i/n)
            kf(o, 'scale', [(1, (0, 0, 0)), (a, (0, 0, 0)), (a+8, (r, r, r*.45))])
        out.append(o)
    return out

def molecule(loc, col, s=1., seed=0):
    rnd = random.Random(seed)
    root = empty('mol', loc)
    m = pbr(f'molm{seed}', col, .25, coat=.5)
    wm = pbr('molw', (.9, .9, .92), .3)
    atoms = [(0, 0, 0)]
    for k in range(rnd.randint(2, 4)):
        a = rnd.uniform(0, 6.28); b = rnd.uniform(-1, 1)
        atoms.append((math.cos(a)*.9, math.sin(a)*.9, b*.6))
    for i, a in enumerate(atoms):
        r = (.5 if i == 0 else .34)*s
        o = prim('sphere', (loc[0]+a[0]*s, loc[1]+a[1]*s, loc[2]+a[2]*s), (r, r, r), mat=m if i == 0 else wm, name='atom', segments=20, ring_count=10)
        parent(o, root)
    return root

# ================================================================ decorados
def bathroom():
    """baño real (Evanz, CC BY) montado a escala 1:1; puerta en x≈-0.45, y≈-0.9 (pared sur)"""
    r = assets.load('bath_ev', width=5.46, keep=lambda c: c.y > -3. and -3. < c.x < 3.2)
    bpy.context.view_layer.update()
    lib.world_gradient((0.5, 0.55, 0.6), (0.3, 0.32, 0.34), (0.1, 0.1, 0.1), sun_str=0.)
    bpy.context.scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = .3
    light('AREA', (0, 1.0, 2.5), 300, (1, .96, .9), 1.5, rot=(0, 0, 0), name='ceil', shadow=True)
    light('AREA', (1.5, -1.5, 1.8), 120, (1, .95, .9), 2., target=(0, .5, .5), name='fill')
    return r

def hallway(door_open=1.):
    """pasillo con la puerta del baño al fondo (puerta de madera real, 7ASSAN)"""
    wm = W.plaster_wall()
    prim('plane', (0, 0, 0), (1.0, 4, 1), mat=mats.wood('parquet', (0.16, 0.09, 0.045), (0.40, 0.25, 0.13), scale=1.3, coat=.15), name='floor')
    prim('cube', (-1.0, 0, 1.3), (.05, 4, 1.3), mat=wm, name='wl')
    prim('cube', (1.0, 0, 1.3), (.05, 4, 1.3), mat=wm, name='wr')
    # pared del fondo con hueco de puerta (0.9 x 2.05)
    prim('cube', (-.7, 4, 1.3), (.3, .05, 1.3), mat=wm, name='wb1'); prim('cube', (.7, 4, 1.3), (.3, .05, 1.3), mat=wm, name='wb2')
    prim('cube', (0, 4, 2.35), (.4, .05, .25), mat=wm, name='wb3')
    # baño iluminado detrás
    prim('plane', (0, 5, .002), (1.2, 1, 1), mat=pbr('tile', (.85, .86, .88), .25, coat=.4), name='Plane_tile')
    prim('cube', (0, 6, 1.3), (1.2, .05, 1.3), mat=pbr('tilew', (.45, .55, .58), .3), name='Cube_tw')
    light('AREA', (0, 5, 2.4), 90, (1, .95, .88), 1., rot=(0, 0, 0), name='bathl')
    d = assets.load('door_7a', height=2.05, loc=(0, 4, 0))
    bpy.context.view_layer.update()
    # girar la hoja alrededor de la bisagra (lado x=-0.45)
    piv = empty('hinge', (-.45, 4, 0)); parent(d, piv)
    piv.rotation_euler = (0, 0, math.radians(-95*door_open))
    prim('cube', (0, 2.38, .05), (1.0, .015, .05), mat=pbr('frame', (.9, .9, .88), .4), name='skirting').location = (-.985, 0, .05)
    for k in range(3):
        prim('cube', (.98, -1.5+k*1.6, 1.6), (.01, .3, .22), mat=art_mat(seed=k), name='painting')
    lib.world_gradient((0.5, 0.55, 0.6), (0.3, 0.32, 0.34), (0.1, 0.1, 0.1), sun_str=0.)
    bpy.context.scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = .25
    light('AREA', (0, 1, 2.5), 180, (1, .9, .78), 1.5, rot=(0, 0, 0), name='hall', shadow=True)
    return piv

def lab_room():
    """sala de la prueba (1998): paredes lisas, dos sillas, juguetes, puerta"""
    wm = pbr('labwall', (.62, .6, .55), .7)
    prim('plane', (0, 0, 0), (2.5, 2.5, 1), mat=mats.wood('parquet', (0.1, 0.055, 0.03), (0.26, 0.15, 0.08), scale=1.3, coat=.1), name='floor')
    prim('cube', (0, 2.5, 1.4), (2.5, .05, 1.4), mat=wm, name='Cube_w1')
    prim('cube', (-2.5, 0, 1.4), (.05, 2.5, 1.4), mat=wm, name='Cube_w2')
    d = assets.load('door_7a', height=2.05, loc=(-2.45, 1.2, 0), rot_z=math.radians(90))
    bpy.context.view_layer.update()
    piv = empty('hinge', (-2.45, .75, 0)); parent(d, piv)
    # sillas sencillas (madera)
    wood = pbr('chairw', (0.28, 0.15, 0.07), .45, coat=.3)
    chairs = []
    for k, (x, y, rz) in enumerate(((-1.3, 1.6, -20), (1.2, 1.7, 25))):
        root = empty(f'chair{k}', (x, y, 0))
        parts = [prim('cube', (x, y, .45), (.22, .22, .025), mat=wood, name='seat'),
                 prim('cube', (x, y+.2, .75), (.22, .025, .3), mat=wood, name='back')]
        for sx in (-.19, .19):
            for sy in (-.19, .19):
                parts.append(prim('cube', (x+sx, y+sy, .22), (.02, .02, .22), mat=wood, name='leg'))
        for p_ in parts: parent(p_, root)
        root.rotation_euler = (0, 0, math.radians(rz)); chairs.append(root)
    # juguetes
    assets.load('teddy_sa', height=.25, loc=(.6, .3, 0), rot_z=math.radians(-30))
    ball = prim('sphere', (-.3, -.2, .033), (.033, .033, .033), mat=felt_mat(), name='ballb', segments=32, ring_count=16)
    lib.world_gradient((0.5, 0.55, 0.6), (0.3, 0.32, 0.34), (0.1, 0.1, 0.1), sun_str=0.)
    bpy.context.scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = .3
    light('AREA', (0, 0, 2.75), 140, (1, .95, .88), 2., rot=(0, 0, 0), name='ceil', shadow=True)
    prim('plane', (0, 0, 2.8), (2.5, 2.5, 1), mat=pbr('ceilm', (.8, .8, .78), .8), name='Plane_ceil')
    light('AREA', (2, -2.5, 1.8), 70, (.9, .95, 1.), 2., target=(0, .5, .5), name='fill')
    return piv, chairs, ball

def felt_mat():
    m = bpy.data.materials.new('felt'); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links
    p = N['Principled BSDF']; p.inputs['Base Color'].default_value = (.75, .85, .08, 1); p.inputs['Roughness'].default_value = .9
    p.inputs['Sheen Weight'].default_value = 1.; p.inputs['Sheen Tint'].default_value = (.9, 1., .5, 1)
    return m

def roll_ball(ball, frames_locs, r=.033):
    """anima una pelota rodando: posición + giro coherente"""
    kf(ball, 'location', frames_locs)
    d = 0.; rots = [(frames_locs[0][0], (0, 0, 0))]
    for (f0, a), (f1, b) in zip(frames_locs, frames_locs[1:]):
        d += math.dist(a, b); ang = d/r
        dx, dy = b[0]-a[0], b[1]-a[1]
        rots.append((f1, (-ang*dy/max(1e-6, math.hypot(dx, dy)), ang*dx/max(1e-6, math.hypot(dx, dy)), 0)))
    kf(ball, 'rotation_euler', rots)

def walk_path(ao, f0, f1, p0, p1, hz=1.7, amp=.32):
    D.move(ao, [(f0, p0), (f1, p1)], interp='LINEAR')
    D.walk(ao, f0, f1, hz=hz, amp=amp)

def face(p_from, p_to):
    """rz para que el perro (mira a -X) mire de p_from hacia p_to"""
    a = math.atan2(p_to[1]-p_from[1], p_to[0]-p_from[0])
    return a - math.pi

def grass_mat():
    m = bpy.data.materials.new('grass'); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links
    p = N['Principled BSDF']; tc = N.new('ShaderNodeTexCoord')
    no = N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 3.; no.inputs['Detail'].default_value = 8.
    L.new(tc.outputs['Object'], no.inputs['Vector'])
    cr = N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (.06, .1, .02, 1); cr.color_ramp.elements[1].color = (.25, .3, .06, 1)
    L.new(no.outputs['Fac'], cr.inputs['Fac']); L.new(cr.outputs['Color'], p.inputs['Base Color'])
    n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 400.; L.new(tc.outputs['Object'], n2.inputs['Vector'])
    bm = N.new('ShaderNodeBump'); bm.inputs['Strength'].default_value = .6; L.new(n2.outputs['Fac'], bm.inputs['Height']); L.new(bm.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Roughness'].default_value = .85
    return m

def macro_set():
    # fondo: pelo dorado desenfocado
    lib.world_gradient((0.35, 0.2, 0.08), (0.18, 0.09, 0.035), (0.05, 0.025, 0.01), sun_str=0.)
    lm = leather_mat()
    sp = prim('sphere', tuple(SPH_C), (SPH_R, SPH_R, SPH_R), mat=lm, name='Sphere_leather', segments=160, ring_count=80)
    smooth_shade(sp)
    # fosas nasales: dos hendiduras oscuras en el borde
    for sx in (-1, 1):
        loc, nrm = on_nose(sx*1.05, .55, -.02)
        o = prim('sphere', tuple(loc), (.38, .14, .12), mat=pbr('nostril', (0., 0., 0.), .9), name='nost')
        o.rotation_euler = (0, 0, math.radians(sx*-28))
    light('AREA', (1.4, -1.2, 1.9), 160, (1, .95, .9), 1.0, target=(0, 0, .3), name='key')
    light('AREA', (-1.6, .9, 1.0), 50, (.8, .8, .85), 1.4, target=(0, 0, .3), name='rim')
    return lm

import props

def mw(ao, p):
    bpy.context.view_layer.update()
    return tuple(ao.matrix_world @ Vector(p))

EYE = (-.8, D.YC, .56)       # entre los ojos (espacio del modelo)

def hormone_particles(src_fn_list, f0, f1, n=40, col=(1., .35, .6), seed=2, rise=.6):
    """partículas rosas (oxitocina) que brotan y suben"""
    rnd = random.Random(seed)
    m = emissive('oxy', col, 6.)
    for i in range(n):
        src = rnd.choice(src_fn_list)
        a = f0 + int((f1-f0-30)*i/n)
        p0 = (src[0]+rnd.uniform(-.08, .08), src[1]+rnd.uniform(-.08, .08), src[2]+rnd.uniform(-.05, .05))
        p1 = (p0[0]+rnd.uniform(-.2, .2), p0[1]+rnd.uniform(-.2, .2), p0[2]+rise*rnd.uniform(.6, 1.2))
        o = prim('ico', p0, (1, 1, 1), mat=m, name='oxyp', subdivisions=2)
        r = rnd.uniform(.006, .014); o.data.transform(Matrix.Diagonal((r, r, r, 1)))
        kf(o, 'scale', [(1, (0, 0, 0)), (a, (0, 0, 0)), (a+4, (1, 1, 1)), (a+26, (1, 1, 1)), (a+32, (0, 0, 0))])
        kf(o, 'location', [(a, p0), (a+32, p1)])

def gauge(loc, f_keys, col=(1., .35, .6), h=.5, name='g'):
    """tubo de vidrio con líquido que sube (f, nivel 0..1)"""
    tube = prim('cyl', (loc[0], loc[1], loc[2]+h/2), (1, 1, 1), mat=glass('tubeg', (.9, .95, 1.), alpha=.12, rough=.05), name='tube', vertices=32)
    tube.data.transform(Matrix.Diagonal((.045, .045, h/2, 1)))
    base = prim('cyl', (loc[0], loc[1], loc[2]+.01), (1, 1, 1), mat=pbr('gbase', (.08, .08, .09), .3, metal=.8), name='gbase', vertices=32)
    base.data.transform(Matrix.Diagonal((.06, .06, .012, 1)))
    liq = prim('cyl', (loc[0], loc[1], loc[2]+.02), (1, 1, 1), mat=emissive(f'liq{name}', col, 2.5), name='liq', vertices=32)
    liq.data.transform(Matrix.Translation((0, 0, .5)) @ Matrix.Diagonal((.037, .037, 1., 1)))
    kf(liq, 'scale', [(f, (1, 1, max(.001, v*(h-.03)))) for f, v in f_keys])
    return liq

# ---------------------------------------------------------------- 1. Cuando te mira fijamente a los ojos
@shot
def o01(n):
    sets.eevee_hq(); living()
    p = (-.3, -.3, 0)
    ao, mo = the_dog(p, rz=0.)
    e = mw(ao, EYE)
    cam_end = (e[0]+.32, e[1]-.5, e[2]+.02)
    ao.rotation_euler = (0, 0, face(p, cam_end) - .5)
    e = mw(ao, EYE)
    D.key(ao, 1, neck=(-.05, 0, 0), head=(-.08, 0, 0)); D.key(ao, n, neck=(-.05, 0, 0), head=(-.1, 0, .0))
    D.wag(ao, 1, n, amp=.2, hz=1.2, lift=.2)
    c0 = (e[0]+1.2, e[1]-1.9, .95)
    cam_move(n, c0, e, (e[0]+.32, e[1]-.5, e[2]+.02), e, (32, 45), dof=(1, 2.2))
    bake_static()

# ---------------------------------------------------------------- 2. Japón 2015: la oxitocina, hormona del apego
@shot
def o02(n):
    sets.eevee_hq(); living()
    p = (-.3, -.3, 0)
    ao, mo = the_dog(p, rz=face(p, (.6, -1.5)))
    D.key(ao, 1, neck=(-.25, 0, 0), head=(-.35, 0, 0)); D.key(ao, n, neck=(-.25, 0, 0), head=(-.35, .15, 0))
    D.wag(ao, 1, n, amp=.3, hz=1.6, lift=.25)
    h = mw(ao, (-.55, D.YC, .35))
    hormone_particles([h], F(7.6, 'o02'), n, n=45, rise=.7)
    # molécula grande (esquemática) flotando
    m = molecule((h[0]+.35, h[1]-.15, h[2]+.45), (1., .35, .6), s=.045, seed=7)
    kf(m, 'scale', [(1, (0, 0, 0)), (F(6.8, 'o02'), (0, 0, 0)), (F(7.4, 'o02'), (1, 1, 1))])
    kf(m, 'rotation_euler', [(1, (0, 0, 0)), (n, (.5, .3, 2.5))])
    cam_move(n, (h[0]+1.3, h[1]-1.6, .9), (h[0], h[1], .45), (h[0]+1.0, h[1]-1.3, .85), (h[0]+.1, h[1], .5), (30, 32), dof=(1, 2.8))
    bake_static()

# ---------------------------------------------------------------- 3. A los dos les sube; cuanto más se miran, más
@shot
def o03(n):
    sets.eevee_hq(); living()
    p = (-.3, -.3, 0)
    ao, mo = the_dog(p, rz=face(p, (.6, -1.5)))
    D.wag(ao, 1, n, amp=.35, hz=2., lift=.3)
    D.key(ao, 1, neck=(-.25, 0, 0), head=(-.35, .15, 0))
    gauge((.35, -.55, 0), [(1, .15), (F(11.5, 'o03'), .15), (F(12.6, 'o03'), .5), (F(13.2, 'o03'), .5), (F(14.8, 'o03'), .92)], name='a', h=.55)
    gauge((.65, -.75, 0), [(1, .15), (F(11.5, 'o03'), .15), (F(12.6, 'o03'), .45), (F(13.2, 'o03'), .45), (F(14.8, 'o03'), .85)], col=(1., .55, .25), name='b', h=.55)
    cam_move(n, (.9, -2.3, .75), (.05, -.4, .35), (.75, -2.0, .7), (.1, -.4, .35), (28, 30), dof=(1, 2.8))
    bake_static()

# ---------------------------------------------------------------- 4. Con lobos criados por personas, no pasaba nada
@shot
def o04(n):
    sets.eevee_hq()
    lib.world_gradient((0.5, 0.58, 0.7), (0.62, 0.66, 0.72), (0.3, 0.3, 0.32), sun_str=0.)
    bpy.context.scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = .6
    prim('plane', (0, 0, 0), (30, 30, 1), mat=mats.stone('snowg', (.88, .9, .95), scale=2., rough=.6), name='Plane_snow')
    rnd = random.Random(3)
    for k in range(14):
        x = rnd.uniform(-9, 9); y = rnd.uniform(4, 16)
        assets.load('tree_jg', height=rnd.uniform(4, 7), loc=(x, y, 0), rot_z=rnd.uniform(0, 6.28))
    w = assets.load('wolf_hk', height=.85, loc=(0, .3, 0), rot_z=math.radians(-20))
    s_ = light('SUN', (0, 0, 5), 2.5, (.9, .95, 1.), 3., name='sun', shadow=True); s_.rotation_euler = (math.radians(55), 0, math.radians(30))
    gauge((.75, -.2, 0), [(1, .15), (n, .16)], name='w', h=.55)
    cam_move(n, (1.2, -2.6, .85), (.2, .2, .45), (1.0, -2.2, .75), (.25, .2, .45), (32, 34), dof=(1, 2.8))
    bake_static()

# ---------------------------------------------------------------- 5. 2022: al reencontrarte se le llenan los ojos de lágrimas
@shot
def o05(n):
    sets.eevee_hq(); piv = hallway(door_open=0.)
    # el dueño vuelve: se abre la puerta (al fondo), entra luz; el perro corre hacia ella y mueve la cola
    kf(piv, 'rotation_euler', [(1, (0, 0, 0)), (F(19.0, 'o05'), (0, 0, 0)), (F(20.2, 'o05'), (0, 0, math.radians(-90)))])
    p0 = (0, 1.2, 0); p1 = (0, 2.9, 0)
    ao, mo = the_dog(p0, rz=face(p0, (0, 4.5)))
    f1 = F(21.6, 'o05')
    D.move(ao, [(1, p0), (F(19.6, 'o05'), p0), (f1, p1)])
    D.walk(ao, F(19.6, 'o05'), f1, hz=2.4, amp=.4)
    D.wag(ao, F(19.8, 'o05'), n, amp=.6, hz=3.4, lift=.45)
    # la mirada: luz de la puerta en los ojos + brillo que crece (ojos vidriosos)
    fc = F(22.9, 'o05')
    c_back = (.45, .2, .6)
    e_end = mw(ao, EYE)  # posición de reposo; se recalcula con el perro ya llegado
    rz_end = face(p1, (.2, 2.2)) - .5
    kf(ao, 'rotation_euler', [(1, (0, 0, face(p0, (0, 4.5)))), (f1, (0, 0, face(p0, (0, 4.5)))), (f1+14, (0, 0, rz_end))])
    D.key(ao, f1+14, neck=(-.05, 0, 0), head=(-.1, 0, 0)); D.key(ao, n, neck=(-.05, 0, 0), head=(-.1, .15, 0))
    # ojos en la pose final
    bpy.context.scene.frame_set(f1+14)
    ex, ey, ez = mw(ao, EYE)
    bpy.context.scene.frame_set(1)
    dx, dy = .2-ex, 2.2-ey; L_ = math.hypot(dx, dy); dx, dy = dx/L_, dy/L_
    cA = (ex+dx*.9, ey+dy*.9, ez+.02); cB = (ex+dx*.5, ey+dy*.5, ez)
    glint = light('AREA', (ex+dx*.5+.1, ey+dy*.5, ez+.35), 0, (1, .97, .9), .12, target=(ex, ey, ez), name='glint')
    glint.data.energy = 0.; glint.data.keyframe_insert('energy', frame=fc)
    glint.data.energy = 6.; glint.data.keyframe_insert('energy', frame=fc+36)
    cam_move(n, keys=[(1, (.5, -.6, .55), (0, 2.5, .4), 24), (f1, (.35, 1.6, .5), (0, 3.6, .45), 28),
                      (f1+14, cA, (ex, ey, ez), 40), (n, cB, (ex, ey, ez), 55)], dof=(1, 2.2))
    bake_static()

# ---------------------------------------------------------------- 6. Mientras te mira, te huele: 300 millones de receptores
def scent_stream(target, f0, f1, n=60, col=(.55, .85, 1.), spread=.5, seed=4, side=0.):
    rnd = random.Random(seed); m = emissive(f'sc{seed}', col, 4.)
    for i in range(n):
        a = f0 + int((f1-f0-24)*i/n)
        st = (target[0]+rnd.uniform(.3, .8)*(1 if side >= 0 else -1) if side else target[0]+rnd.uniform(-spread, spread),
              target[1]-rnd.uniform(.4, .9), target[2]+rnd.uniform(-.2, .25))
        if side: st = (target[0]+rnd.uniform(-.15, .15), target[1]+side*rnd.uniform(.35, .7), target[2]+rnd.uniform(-.1, .15))
        o = prim('ico', st, (1, 1, 1), mat=m, name='scp', subdivisions=1)
        r = rnd.uniform(.003, .007); o.data.transform(Matrix.Diagonal((r, r, r, 1)))
        kf(o, 'location', [(a, st), (a+24, target)])
        kf(o, 'scale', [(1, (0, 0, 0)), (a, (0, 0, 0)), (a+3, (1, 1, 1)), (a+22, (1, 1, 1)), (a+24, (0, 0, 0))])

@shot
def o06(n):
    sets.eevee_hq(); living(sun=False)
    bpy.context.scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = .22
    p = (-.3, -.3, 0)
    ao, mo = the_dog(p, rz=face(p, (-.3, -2.)))
    D.set_wet(mo, [(1, 1.)])
    nz = D.nose_world(ao)
    scent_stream(nz, 1, n, n=90)
    light('AREA', (nz[0]+.5, nz[1]-.6, nz[2]+.6), 40, (1, .95, .9), .4, target=nz, name='k')
    cam_move(n, (nz[0]+.62, nz[1]-.3, nz[2]+.06), nz, (nz[0]+.5, nz[1]-.24, nz[2]+.05), nz, (45, 50), dof=(1, 2.8))
    bake_static()

# ---------------------------------------------------------------- 7. Cada fosa huele por separado: en estéreo
@shot
def o07(n):
    sets.eevee_hq(); living(sun=False)
    bpy.context.scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = .2
    p = (-.3, -.3, 0)
    ao, mo = the_dog(p, rz=face(p, (-2.5, -.3)))
    nz = D.nose_world(ao)
    scent_stream((nz[0], nz[1]-.02, nz[2]), 1, n, n=70, col=(1., .4, .25), seed=5, side=-1.)
    scent_stream((nz[0], nz[1]+.02, nz[2]), 1, n, n=20, col=(.5, .85, 1.), seed=6, side=1.)
    D.key(ao, 1, head=(0, 0, 0)); D.key(ao, F(36.6, 'o07'), head=(0, 0, 0)); D.key(ao, F(37.6, 'o07'), head=(0, 0, .45))
    light('AREA', (nz[0], nz[1], nz[2]+1.5), 60, (1, .95, .9), .8, target=nz, name='top')
    cam_move(n, (nz[0]+.35, nz[1]+.05, nz[2]+1.0), (nz[0]+.1, nz[1], nz[2]), (nz[0]+.3, nz[1]+.04, nz[2]+.8), (nz[0]+.1, nz[1], nz[2]), (35, 38))
    bake_static()

# ---------------------------------------------------------------- 8. Mide el tiempo por tu olor, que se va apagando
@shot
def o08(n):
    sets.eevee_hq(); living()
    # reloj de pared que gira rápido, sol que cruza la sala, rastro de olor que se apaga
    root, hh, mh = props.clock((-.4, 2.38, 1.75), R=.2, rot=(math.radians(90), 0, 0))
    bpy.data.objects.get('painting') and None
    kf(mh, 'rotation_euler', [(1, (0, 0, 0)), (n, (0, 0, -math.radians(360*6)))], interp='LINEAR')
    kf(hh, 'rotation_euler', [(1, (0, 0, 0)), (n, (0, 0, -math.radians(180)))], interp='LINEAR')
    sun = bpy.data.objects['sun']
    kf(sun, 'rotation_euler', [(1, (math.radians(50), 0, math.radians(-130))), (n, (math.radians(80), 0, math.radians(-60)))])
    knode(sun.data.node_tree.nodes['Emission'].inputs['Strength'] if sun.data.node_tree else None, []) if False else None
    sun.data.energy = 6.; sun.data.keyframe_insert('energy', frame=1); sun.data.energy = 1.5; sun.data.keyframe_insert('energy', frame=n)
    # rastro de olor del dueño: motas doradas sobre el sofá que se van apagando
    rnd = random.Random(9); gm = emissive('scentg', (1., .75, .35), 5.)
    knode(gm.node_tree.nodes['Emission'].inputs['Strength'] if 'Emission' in gm.node_tree.nodes else gm.node_tree.nodes[1].inputs[1], [(1, 6.), (n, .0)])
    for k in range(80):
        p0 = (rnd.uniform(-.2, 1.9), rnd.uniform(.3, 1.2), rnd.uniform(.4, 1.2))
        o = prim('ico', p0, (1, 1, 1), mat=gm, name='scg', subdivisions=1)
        r = rnd.uniform(.006, .012); o.data.transform(Matrix.Diagonal((r, r, r, 1)))
        kf(o, 'location', [(1, p0), (n, (p0[0]+rnd.uniform(-.1, .1), p0[1]+rnd.uniform(-.1, .1), p0[2]+rnd.uniform(.05, .2)))])
    p = (-.2, -.7, 0)
    ao, mo = the_dog(p, rz=face(p, (-.4, 2.3)))
    D.key(ao, 1, neck=(-.1, 0, 0), head=(-.15, 0, 0)); D.key(ao, n, neck=(-.1, 0, 0), head=(-.2, .15, .1))
    cam_move(n, (1.6, -2.6, 1.1), (.1, .4, .8), (1.4, -2.3, 1.05), (.1, .4, .85), (24, 26))
    bake_static()

# ---------------------------------------------------------------- 9. Algunos avisan de que te baja el azúcar
@shot
def o09(n):
    sets.eevee_hq(); living(night=True)
    bpy.context.scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.
    p = (.3, -.4, 0)
    ao, mo = the_dog(p, rz=face(p, (1.2, -1.5)))
    # alerta: cabeza arriba y abajo (empuja), cola tiesa
    ks = []
    for k, t in enumerate((45.9, 46.4, 46.9, 47.4, 47.9, 48.4, 48.9, 49.4)):
        D.key(ao, F(t, 'o09'), neck=(-.35 if k % 2 == 0 else .05, 0, 0), head=(-.2 if k % 2 == 0 else .1, 0, 0))
    D.key(ao, 1, tail1=(.5, 0, 0), tail2=(.3, 0, 0), tail3=(.2, 0, 0))
    light('AREA', (1.5, -2.2, 1.5), 60, (.7, .8, 1.), 2, target=(.3, -.4, .35), name='tv')
    cam_move(n, (1.3, -1.9, .75), (.2, -.3, .35), (1.1, -1.65, .65), (.2, -.3, .38), (30, 34), dof=(1, 2.8))
    bake_static()

# ---------------------------------------------------------------- 10. Su nariz es única, como tu huella dactilar
@shot
def o10(n):
    sets.eevee_hq()
    lm = macro_set()
    knode(lm.node_tree.nodes['wet'].outputs[0], [(1, .6)])
    cam_move(n, (.3, -1.8, 1.2), (0, -.2, .3), (-.1, -1.5, 1.0), (0, -.2, .35), (42, 45), dof=(1, 11.))

# ---------------------------------------------------------------- 11. ¿Qué hace tu perro que nunca has entendido?
@shot
def o11(n):
    sets.eevee_hq(); living()
    p = (-.3, -.3, 0); cam = (.35, -1.35, .52)
    ao, mo = the_dog(p, rz=face(p, cam) - .5)
    D.key(ao, 1, neck=(-.05, 0, 0), head=(-.08, 0, 0))
    D.key(ao, F(58.2, 'o11'), neck=(-.05, 0, 0), head=(-.08, .45, 0))
    D.key(ao, F(59.6, 'o11'), neck=(-.05, 0, 0), head=(-.08, -.35, 0))
    D.key(ao, F(60.6, 'o11'), neck=(-.05, 0, 0), head=(-.08, .1, 0))
    D.wag(ao, 1, n, amp=.35, hz=2., lift=.3)
    e = mw(ao, EYE)
    cam_move(n, cam, e, (cam[0]+.1, cam[1]-.25, cam[2]+.05), e, (38, 36), dof=(1, 2.4))
    bake_static()
