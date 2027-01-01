# Planos del remaster «La nariz de tu perro no dice si está enfermo» (audio original 48,0 s). Metros reales.
import bpy, math, random
from mathutils import Vector, Matrix, Euler
from lib import *
import lib, mats, assets, sets
import wifi as W
import dog as D

FPS = 24
SHOTS = [('n01', 0.0, 2.77), ('n02', 2.77, 5.55), ('n03', 5.55, 10.05), ('n04', 10.05, 15.65), ('n05', 15.65, 25.2),
         ('n06', 25.2, 29.1), ('n07', 29.1, 35.95), ('n08', 35.95, 40.6), ('n09', 40.6, 48.042)]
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

# ---------------------------------------------------------------- 1. Una nariz seca no significa que esté enfermo
@shot
def n01(n):
    sets.eevee_hq(); living()
    ao, mo = the_dog((-.2, -.5, 0), rz=math.radians(-25))
    D.set_wet(mo, [(1, 0.)])
    D.wag(ao, 1, n, amp=.3, hz=1.6, lift=.25)
    D.key(ao, 1, head=(0, 0, 0)); D.key(ao, n, head=(.05, 0, .25))
    nz = D.nose_world(ao)
    cam_move(n, (nz[0]-1.5, nz[1]-1.6, .75), (nz[0]+.25, nz[1]+.15, .45), (nz[0]-.55, nz[1]-.55, .58), (nz[0]+.05, nz[1], .5), (30, 45), dof=(1, 2.8))
    bake_static()

# ---------------------------------------------------------------- 2. Y una húmeda tampoco significa que esté sano
@shot
def n02(n):
    sets.eevee_hq(); living()
    ao, mo = the_dog((-.2, -.5, 0), rz=math.radians(-25))
    D.set_wet(mo, [(1, 1.)])
    D.key(ao, 1, head=(0, 0, .25)); D.key(ao, n, head=(-.05, 0, .35))
    nz = D.nose_world(ao)
    cam_move(n, (nz[0]-.42, nz[1]-.36, nz[2]+.05), (nz[0]+.06, nz[1]+.03, nz[2]-.02), (nz[0]-.34, nz[1]-.29, nz[2]+.03), (nz[0]+.06, nz[1]+.03, nz[2]-.02), (55, 60), dof=(1, 2.8))
    light('AREA', (nz[0]+.2, nz[1]-.5, nz[2]+.5), 25, (1, .97, .92), .3, target=nz, name='spec')
    bake_static()

# ---------------------------------------------------------------- 3. Moco + lametones (macro de la trufa)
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

@shot
def n03(n):
    sets.eevee_hq()
    lm = macro_set()
    knode(lm.node_tree.nodes['wet'].outputs[0], [(1, 0.), (F(6.6, 'n03'), 0.), (F(8.4, 'n03'), 1.)])
    # glándulas que sueltan moco: gotas que nacen
    droplets(90, (0, -.2, 0), 1.1, .015, .05, f0=F(6.0, 'n03'), f1=F(8.8, 'n03'), seed=3)
    # lametón: una lengua (cápsula rosada) barre la superficie
    tg = prim('cube', (-1.8, 0, .45), (1, 1, 1), mat=pbr('tongue', (.75, .22, .28), .35, coat=.6), name='tongueo')
    tg.data.transform(Matrix.Diagonal((.9, .8, .12, 1))); bevel(tg, .11, 6)
    sub = tg.modifiers.new('s', 'SUBSURF'); sub.levels = 2; sub.render_levels = 3
    kf(tg, 'location', [(1, (-3.2, -.3, .5)), (F(7.9, 'n03'), (-3.2, -.3, .5)), (F(9.0, 'n03'), (3.2, .0, .5)), (n, (4., .0, .5))])
    cam_move(n, (0, -1.9, .95), (0, -.3, .3), (.15, -1.6, .75), (0, -.2, .32), (45, 50), dof=(1, 11.))

# ---------------------------------------------------------------- 4. La humedad atrapa las moléculas de olor
@shot
def n04(n):
    sets.eevee_hq()
    lm = macro_set()
    knode(lm.node_tree.nodes['wet'].outputs[0], [(1, 1.)])
    droplets(90, (0, -.2, 0), 1.1, .015, .05, seed=3)
    rnd = random.Random(8)
    cols = [(1., .55, .15), (.35, .75, 1.), (.5, .95, .4), (1., .35, .55)]
    for i in range(26):
        tgt = tuple(on_nose(rnd.uniform(-.8, .8), rnd.uniform(-.9, .2), .03)[0])
        start = (tgt[0]+rnd.uniform(-1.5, 1.5), tgt[1]+rnd.uniform(-.3, 1.5), tgt[2]+rnd.uniform(1.2, 2.2))
        m = molecule(start, rnd.choice(cols), s=.05, seed=i)
        a = int(rnd.uniform(1, n*.55)); b = a + int(rnd.uniform(30, 50))
        kf(m, 'location', [(1, start), (a, start), (b, tgt)])
        kf(m, 'rotation_euler', [(1, (0, 0, 0)), (b, (rnd.uniform(-3, 3), rnd.uniform(-3, 3), rnd.uniform(-3, 3)))])
        kf(m, 'scale', [(b, (1, 1, 1)), (b+6, (.8, .8, .8))])
    cam_move(n, (.2, -1.9, 1.05), (0, -.3, .3), (-.15, -1.6, .85), (0, -.2, .35), (42, 46), dof=(1, 11.))

# ---------------------------------------------------------------- 5. 2020: la punta fría detecta el calor a 1,5 m
@shot
def n05(n):
    sets.eevee_hq()
    # habitación a oscuras, vista «térmica»: todo azul frío, la taza caliente naranja
    lib.world_gradient((0.004, 0.008, 0.02), (0.003, 0.005, 0.012), (0., 0., 0.), sun_str=0.)
    fl = prim('plane', (0, 0, 0), (4, 3, 1), mat=pbr('fl_dark', (.05, .07, .12), .6), name='Plane_fl')
    prim('cube', (0, 2.2, 1.2), (4, .05, 1.2), mat=pbr('wl_dark', (.04, .06, .1), .8), name='Cube_wl')
    ao, mo = the_dog((.9, 0, 0), rz=math.radians(0))
    D.set_wet(mo, [(1, 1.)])
    # la taza a 1,5 m delante de la nariz
    nz = D.nose_world(ao)
    mug = (nz[0]-1.5, nz[1]+.0, 0)
    assets.load('mug_fb', height=.11, loc=mug)
    hot = emissive('hot', (1., .35, .05), 4.)
    halo = prim('sphere', (mug[0], mug[1], .06), (.085, .085, .085), mat=hot, name='halo', segments=32, ring_count=16)
    halo.visible_shadow = False
    hm = bpy.data.materials.new('halo2'); hm.use_nodes = True; N = hm.node_tree.nodes; L = hm.node_tree.links
    N.remove(N['Principled BSDF'])
    lw = N.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = .35
    em = N.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (1., .4, .08, 1); em.inputs['Strength'].default_value = 6.
    tr = N.new('ShaderNodeBsdfTransparent'); mx = N.new('ShaderNodeMixShader')
    inv = N.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1.; L.new(lw.outputs['Facing'], inv.inputs[1])
    L.new(inv.outputs[0], mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(em.outputs[0], mx.inputs[2])
    L.new(mx.outputs[0], N['Material Output'].inputs['Surface'])
    halo.data.materials[0] = hm
    light('POINT', (mug[0], mug[1], .15), 25, (1., .45, .12), .05, name='mugl')
    # ondas de calor que viajan hacia la nariz
    for k in range(7):
        a = F(17.0, 'n05') + k*14
        r = prim('torus', (mug[0], mug[1], .08), (1, 1, 1), mat=emissive(f'wave{k}', (1., .45, .12), 3.), name='hw', major_radius=.1, minor_radius=.006)
        r.rotation_euler = (0, math.radians(90), 0)
        kf(r, 'location', [(a, (mug[0]+.05, mug[1], .1)), (a+40, (nz[0]-.03, nz[1], nz[2]))])
        kf(r, 'scale', [(1, (0, 0, 0)), (a, (0, 0, 0)), (a+2, (.5, .5, .5)), (a+36, (1.4, 1.4, 1.4)), (a+40, (0, 0, 0))])
    # punta de la nariz fría (azul)
    cold = prim('sphere', nz, (1, 1, 1), mat=emissive('cold', (.2, .6, 1.), 8.), name='cold', segments=24, ring_count=12)
    cold.data.transform(Matrix.Diagonal((.025, .025, .025, 1)))
    kf(cold, 'scale', [(1, (0, 0, 0)), (F(18.0, 'n05'), (0, 0, 0)), (F(18.6, 'n05'), (1, 1, 1))])
    # cinta métrica en el suelo
    tape = pbr('tape', (1., .8, .1), .4)
    t = prim('cube', (mug[0], nz[1]-.25, .003), (1, 1, 1), mat=tape, name='tape')
    t.data.transform(Matrix.Translation(((nz[0]-mug[0])/2, 0, 0)) @ Matrix.Diagonal(((nz[0]-mug[0])/2, .02, .002, 1)))
    for k in range(7):
        x = mug[0] + (nz[0]-mug[0])*k/6
        prim('cube', (x, nz[1]-.25, .005), (.004, .03, .003), mat=pbr('tick', (.05, .05, .05), .5), name='tick')
    kf(t, 'scale', [(1, (0, 1, 1)), (F(21.9, 'n05'), (0, 1, 1)), (F(22.8, 'n05'), (1, 1, 1))])
    # el perro gira la cabeza hacia la taza
    D.key(ao, 1, head=(0, 0, .6)); D.key(ao, F(19.5, 'n05'), head=(0, 0, .6)); D.key(ao, F(21.0, 'n05'), head=(.05, 0, -.05))
    light('AREA', (1.5, -2, 2.5), 60, (.45, .6, 1.), 3, target=(.5, 0, .3), name='moon')
    light('AREA', (-1, 2, 2), 30, (.3, .4, 1.), 3, target=(.5, 0, .3), name='rim')
    cam_move(n, (1.6, -.8, .62), (-.6, 0, .13), (1.4, -.62, .55), (-.6, 0, .13), (26, 28))
    bake_static()

# ---------------------------------------------------------------- 6. Seca al despertar, con calefacción, al sol: normal
@shot
def n06(n):
    sets.eevee_hq(); living(radiator=True)
    ao, mo = the_dog((-2.3, -.3, 0), rz=math.radians(50))
    D.set_wet(mo, [(1, .0)])
    D.wag(ao, 1, n, amp=.35, hz=1.8, lift=.2)
    D.key(ao, 1, head=(0, .0, 0)); D.key(ao, F(27.0, 'n06'), head=(0, .25, .1)); D.key(ao, n, head=(0, .25, .1))
    cam_move(n, (-.6, -2.4, .75), (-2.3, -.2, .4), (-.9, -2.0, .65), (-2.35, -.25, .4), (30, 34), dof=(1, 2.8))
    bake_static()

# ---------------------------------------------------------------- 7. Lo único fiable: el termómetro (38–39 °C)
THERMO_VALS = [36.8, 37.0, 37.3, 37.6, 37.8, 38.0, 38.1, 38.3, 38.4, 38.5, 38.6]
@shot
def n07(n):
    sets.eevee_hq(); living()
    ao, mo = the_dog((.5, .3, 0), rz=math.radians(-40))
    D.wag(ao, 1, n, amp=.25, hz=1.5, lift=.2)
    prim('cube', (-.3, -1.2, .21), (.5, .3, .21), mat=pbr('ctable', (0.09, 0.05, 0.03), .35, coat=.5), name='ctable')
    root = assets.load('thermo_bc', width=.13, loc=(-.35, -1.25, .42), rot_z=math.radians(10))
    root.rotation_euler = (0, 0, math.radians(10))
    bpy.context.view_layer.update()
    # lectura digital: textos 3D sobre la pantalla, uno visible en cada tramo
    disp = [o for o in bpy.data.objects if 'Display' in o.name and o.type == 'MESH']
    bb = [disp[0].matrix_world @ Vector(c) for c in disp[0].bound_box]
    c = sum(bb, Vector())/8; zt = max(v.z for v in bb)
    lcd = emissive('lcd', (.05, .06, .05), 1.)
    step = (n-F(30.2, 'n07'))//len(THERMO_VALS)
    for k, v in enumerate(THERMO_VALS):
        t = text3d(f'{v:.1f}'.replace('.', ','), (c.x-.0022, c.y, zt+.0004), size=.0062, mat=pbr('digits', (.015, .015, .02), .6), rot=(0, 0, math.radians(-80)), extrude=.00015)
        a = F(30.2, 'n07') + k*step; b = a + step if k < len(THERMO_VALS)-1 else n+1
        t.hide_render = True; t.keyframe_insert('hide_render', frame=1)
        t.hide_render = False; t.keyframe_insert('hide_render', frame=a)
        if b <= n: t.hide_render = True; t.keyframe_insert('hide_render', frame=b)
    cam_move(n, (c.x-.13, c.y-.05, zt+.09), (c.x, c.y+.01, zt), (c.x-.1, c.y-.035, zt+.07), (c.x, c.y+.01, zt), (55, 60), dof=(1, 2.8))
    light('AREA', (c.x+.3, c.y+.2, zt+.5), 30, (1, .97, .92), .5, target=(c.x, c.y, zt), name='tk')
    bake_static()

# ---------------------------------------------------------------- 8. Lo que sí merece una visita
@shot
def n08(n):
    sets.eevee_hq(); living(sun=False)
    bpy.context.scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = .15
    ao, mo = the_dog((-.2, -.5, 0), rz=math.radians(90))
    D.set_wet(mo, [(1, .5)])
    D.key(ao, 1, head=(.05, 0, 0)); D.key(ao, n, head=(.1, .1, 0))
    nz = D.nose_world(ao)
    cam_move(n, (nz[0]-.02, nz[1]-.45, nz[2]+.05), nz, (nz[0]-.01, nz[1]-.33, nz[2]+.03), nz, (55, 60), dof=(1, 2.0))
    light('AREA', (nz[0]+.4, nz[1]-.4, nz[2]+.5), 30, (1, .9, .8), .4, target=nz, name='k2')
    bake_static()

# ---------------------------------------------------------------- 9. ¿Te despierta con la nariz fría? (dormitorio, mañana)
@shot
def n09(n):
    sets.eevee_hq()
    wm = W.plaster_wall()
    prim('plane', (0, 0, 0), (3, 3, 1), mat=mats.wood('parquet', (0.16, 0.09, 0.045), (0.40, 0.25, 0.13), scale=1.3, coat=.15), name='floor')
    prim('cube', (0, 2.0, 1.35), (3, .06, 1.35), mat=wm, name='wallb')
    prim('cube', (2.2, 0, 1.35), (.06, 3, 1.35), mat=wm, name='wallr')
    prim('cube', (-2.3, 0, 1.35), (.06, 3, 1.35), mat=wm, name='walll')
    prim('cube', (-2.26, -.2, 1.5), (.01, .45, .32), mat=art_mat(seed=3), name='painting')
    prim('cube', (-2.27, -.2, 1.5), (.01, .5, .37), mat=pbr('pframe', (.08, .06, .05), .5), name='pframe')
    assets.load('bed_th', width=2.0, loc=(.3, .95, 0), rot_z=0.)
    assets.load('lamp_7a', height=.45, loc=(-1.05, 1.72, .5), rot_z=math.radians(200))
    prim('cube', (-1.05, 1.7, .25), (.25, .22, .25), mat=pbr('nstand', (0.55, 0.4, 0.26), .45, coat=.3), name='nstand')
    lib.world_gradient((0.5, 0.6, 0.75), (0.35, 0.38, 0.42), (0.1, 0.1, 0.1), sun_str=0.)
    bpy.context.scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = .3
    s_ = light('SUN', (0, 0, 5), 4., (1, .85, .65), 1.5, name='sun', shadow=True); s_.rotation_euler = (math.radians(70), 0, math.radians(-130))
    light('AREA', (-1.5, -1.5, 2.2), 250, (1, .95, .88), 3, target=(0, .4, .5), name='fill')
    # el perro al lado de la cama, se acerca a la cara (cámara = tú, tumbado en la almohada)
    ao, mo = the_dog((-1.2, .9, 0), rz=math.radians(-155))
    D.set_wet(mo, [(1, 1.)])
    D.wag(ao, 1, n, amp=.45, hz=3., lift=.35)
    D.move(ao, [(1, (-1.45, .55, 0)), (F(42.5, 'n09'), (-1.08, 1.0, 0))])
    D.key(ao, 1, neck=(-.25, 0, 0), head=(-.1, 0, 0)); D.key(ao, F(42.5, 'n09'), neck=(-.45, 0, 0), head=(-.2, .2, 0))
    D.key(ao, F(44.0, 'n09'), neck=(-.45, 0, 0), head=(-.15, -.15, 0))
    cam = (.05, 1.4, .6)
    cam_move(n, cam, (-1.3, 1.0, .3), (.02, 1.4, .59), (-1.15, 1.1, .37), (26, 28), dof=(1, 2.8))
    bake_static()
