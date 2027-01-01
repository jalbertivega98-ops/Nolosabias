# Planos del remaster «Por qué tu perro te sigue al baño» (audio original 45,0 s). Metros reales.
import bpy, math, random
from mathutils import Vector, Matrix, Euler
from lib import *
import lib, mats, assets, sets
import wifi as W
import dog as D

FPS = 24
SHOTS = [('b01', 0.0, 2.81), ('b02', 2.81, 5.0), ('b03', 5.0, 8.9), ('b04', 8.9, 12.07), ('b05', 12.07, 18.35),
         ('b06', 18.35, 22.59), ('b07', 22.59, 29.94), ('b08', 29.94, 37.75), ('b09', 37.75, 44.992)]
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

# ---------------------------------------------------------------- 1. Si te sigue al baño no es pesado
@shot
def b01(n):
    sets.eevee_hq(); hallway(door_open=1.)
    p0, p1 = (0, .2, 0), (0, 3.2, 0)
    ao, mo = the_dog(p0, rz=face(p0, p1))
    walk_path(ao, 1, n, p0, p1, hz=2.0)
    D.wag(ao, 1, n, amp=.35, hz=2.5, lift=.35)
    cam_move(n, keys=[(1, (.35, -1.2, .45), (0, 1.2, .35), 24), (n, (.3, .8, .55), (0, 3.8, .5), 26)], dof=(1, 2.8))
    bake_static()

# ---------------------------------------------------------------- 2. Eres su base segura (dentro del baño, te mira)
@shot
def b02(n):
    sets.eevee_hq(); bathroom()
    p = (-.2, .4, 0)
    cam = (.7, 1.5, 1.35)
    ao, mo = the_dog(p, rz=face(p, cam))
    D.wag(ao, 1, n, amp=.4, hz=2.6, lift=.35)
    D.key(ao, 1, neck=(-.25, 0, 0), head=(-.25, 0, 0)); D.key(ao, n, neck=(-.3, 0, 0), head=(-.3, .22, 0))
    hz_ = D.head_world(ao)
    cam_move(n, cam, hz_, (.6, 1.3, 1.25), hz_, (30, 34), dof=(1, 2.8))
    bake_static()

# ---------------------------------------------------------------- 3. Hungría, 1998: una prueba pensada para bebés
@shot
def b03(n):
    sets.eevee_hq(); piv, chairs, ball = lab_room()
    p = (.1, .9, 0)
    ao, mo = the_dog(p, rz=face(p, (-1.3, 1.6)))
    D.wag(ao, 1, n, amp=.25, hz=1.5, lift=.2)
    cam_move(n, (2.0, -2.2, 2.0), (-.2, .9, .4), (1.6, -1.9, 1.7), (-.2, .9, .4), (24, 26))
    bake_static()

# ---------------------------------------------------------------- 4. El dueño salía y entraba un desconocido
@shot
def b04(n):
    sets.eevee_hq(); piv, chairs, ball = lab_room()
    p = (.1, .9, 0)
    ao, mo = the_dog(p, rz=face(p, (-1.3, 1.6)))
    # la puerta se abre (sale) y se cierra; luego se vuelve a abrir (entra otro)
    kf(piv, 'rotation_euler', [(1, (0, 0, 0)), (F(9.3, 'b04'), (0, 0, math.radians(80))), (F(10.2, 'b04'), (0, 0, 0)),
                               (F(10.6, 'b04'), (0, 0, 0)), (F(11.2, 'b04'), (0, 0, math.radians(70)))])
    # chaqueta del dueño en la silla 1 desaparece; abrigo gris en la silla 2 aparece
    jk = prim('cube', (-1.3, 1.75, .8), (1, 1, 1), mat=mats.cloth('jacket', (.12, .2, .45), sheen=.4, scale=150.), name='jacket')
    jk.data.transform(Matrix.Diagonal((.2, .06, .25, 1))); bevel(jk, .05, 4)
    kf(jk, 'scale', [(1, (1, 1, 1)), (F(9.6, 'b04'), (1, 1, 1)), (F(9.9, 'b04'), (0, 0, 0))])
    ct = prim('cube', (1.2, 1.85, .8), (1, 1, 1), mat=mats.cloth('coat', (.35, .33, .3), sheen=.4, scale=150.), name='coat')
    ct.data.transform(Matrix.Diagonal((.2, .06, .26, 1))); bevel(ct, .05, 4)
    kf(ct, 'scale', [(1, (0, 0, 0)), (F(11.3, 'b04'), (0, 0, 0)), (F(11.6, 'b04'), (1, 1, 1))])
    # luz de pasillo que entra por la puerta
    light('SPOT', (-3.2, .9, 1.9), 250, (1, .85, .6), .2, target=(-1.5, .9, 0), name='doorl', spot=60)
    D.key(ao, 1, head=(0, 0, 0)); D.key(ao, F(9.4, 'b04'), head=(0, 0, .4)); D.key(ao, F(11.2, 'b04'), head=(0, 0, .55)); D.key(ao, n, head=(-.1, 0, .55))
    cam_move(n, (1.7, -1.6, 1.3), (-1.2, 1.0, .6), (1.5, -1.4, 1.2), (-1.3, 1.0, .6), (22, 22))
    bake_static()

# ---------------------------------------------------------------- 5. Como niños: buscan al dueño, juegan más cuando está
@shot
def b05(n):
    sets.eevee_hq(); piv, chairs, ball = lab_room()
    door = (-2.2, .95, 0)
    p0 = (.1, .9, 0); p1 = (-1.75, .95, 0)
    ao, mo = the_dog(p0, rz=face(p0, door))
    fa = F(13.6, 'b05')
    walk_path(ao, 1, fa, p0, p1, hz=2.)
    D.key(ao, fa+2, neck=(0, 0, 0), head=(0, 0, 0)); D.key(ao, fa+10, neck=(.45, 0, 0), head=(.25, 0, 0)); D.key(ao, F(15.4, 'b05'), neck=(.45, 0, 0), head=(.3, 0, .2))
    # vuelve el dueño: se abre la puerta, el perro levanta la cabeza y mueve la cola; la pelota rueda
    fr = F(15.6, 'b05')
    kf(piv, 'rotation_euler', [(1, (0, 0, 0)), (fr, (0, 0, 0)), (fr+14, (0, 0, math.radians(75)))])
    light('SPOT', (-3.2, .9, 1.9), 250, (1, .85, .6), .2, target=(-1.5, .9, 0), name='doorl', spot=60)
    D.key(ao, fr, neck=(0, 0, 0), head=(-.1, 0, 0))
    D.wag(ao, fr, n, amp=.55, hz=3.2, lift=.4)
    roll_ball(ball, [(1, (-.3, -.2, .033)), (fr+6, (-.3, -.2, .033)), (n, (-1.3, .5, .033))])
    cam_move(n, (.6, -1.7, 1.0), (-1.0, .8, .35), (-.2, -1.2, .8), (-1.6, .9, .35), (24, 28), dof=(1, 2.8))
    bake_static()

# ---------------------------------------------------------------- 6. De ti vienen las cosas buenas: comida, paseos, caricias
@shot
def b06(n):
    sets.eevee_hq(); living(sun=True)
    p = (-.6, -.4, 0)
    ao, mo = the_dog(p, rz=face(p, (.5, -2.0)))
    D.wag(ao, 1, n, amp=.5, hz=3., lift=.4)
    bowl = assets.load('dogbowl_zb', width=.24, loc=(-1.0, -.95, 0))
    kib = pbr('kibble', (.35, .18, .07), .6)
    rnd = random.Random(3)
    for k in range(30):
        a = rnd.uniform(0, 6.28); r = rnd.uniform(0, .07)
        o = prim('ico', (-1.0+r*math.cos(a), -.95+r*math.sin(a), .03+rnd.uniform(0, .015)), (.011, .011, .008), mat=kib, name='Sphere_kib', subdivisions=2)
    # correa colgada (curva) y cepillo
    cu = bpy.data.curves.new('leash', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .008
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(2)
    for bp, co in zip(sp.bezier_points, ((-.3, -1.05, .0), (-.1, -1.2, .02), (.15, -1.0, .0))):
        bp.co = co; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    lo = link(bpy.data.objects.new('leash', cu)); cu.materials.append(pbr('leashm', (.25, .05, .04), .5)); cu.bevel_depth = .012
    D.key(ao, 1, head=(0, 0, 0)); D.key(ao, F(20.0, 'b06'), head=(.1, .2, .2)); D.key(ao, n, head=(0, .25, .25))
    cam_move(n, (-.1, -2.0, .7), (-.8, -.75, .22), (-.25, -1.75, .6), (-.8, -.75, .22), (30, 32), dof=(1, 2.8))
    bake_static()

# ---------------------------------------------------------------- 7. Razas de pastoreo y de compañía (campo al atardecer → sofá)
@shot
def b07(n):
    sets.eevee_hq()
    lib.world_gradient((0.3, 0.42, 0.65), (0.95, 0.62, 0.38), (0.2, 0.15, 0.1), sun_str=0.)
    g = prim('plane', (0, 0, 0), (40, 40, 1), mat=grass_mat(), name='Plane_g')
    # valla de madera
    fw = mats.wood('fence', (0.18, 0.1, 0.05), (0.38, 0.24, 0.12), scale=2.)
    for k in range(14):
        prim('cube', (-6+k*1.2, 2.2, .45), (.04, .04, .45), mat=fw, name='Cube_post')
    for z in (.35, .7):
        prim('cube', (1.8, 2.2, z), (7.8, .02, .05), mat=fw, name='Cube_rail')
    assets.load('tree_jg', height=5., loc=(4.5, 9, 0))
    assets.load('mountains_rg', height=30., loc=(0, 260, -2))
    s_ = light('SUN', (0, 0, 5), 4., (1, .72, .45), 2., name='sun', shadow=True); s_.rotation_euler = (math.radians(78), 0, math.radians(200))
    p0, p1 = (3.0, .5, 0), (-3.0, .5, 0)
    ao, mo = the_dog(p0, rz=0.)
    walk_path(ao, 1, n, p0, p1, hz=2.3, amp=.42)
    D.wag(ao, 1, n, amp=.3, hz=2., lift=.3)
    cam_move(n, keys=[(1, (3.2, -2.2, .6), (2.6, .6, .35), 30), (n, (-2.2, -2.0, .55), (-2.7, .6, .35), 30)], dof=(1, 2.8))
    bake_static()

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

# ---------------------------------------------------------------- 8. Lo que no es normal: llora, destroza, se hace pis
@shot
def b08(n):
    sets.eevee_hq(); living(sun=False)
    bpy.context.scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = .18
    p = (-.5, -.2, 0)
    ao, mo = the_dog(p, rz=face(p, (-3., -.3)))
    D.key(ao, 1, neck=(.2, 0, 0), head=(.15, 0, 0), tail1=(-.5, 0, 0), tail2=(-.3, 0, 0))
    D.key(ao, n, neck=(.3, 0, 0), head=(.2, 0, .1), tail1=(-.55, 0, 0), tail2=(-.35, 0, 0))
    # cojín destrozado + plumas, charco
    pil = assets.load('pillow_kz', width=.5, loc=(.35, -.75, 0), rot_z=math.radians(30))
    pil.rotation_euler = (math.radians(8), 0, math.radians(30))
    fm = pbr('feather', (.95, .94, .9), .7)
    rnd = random.Random(5)
    for k in range(60):
        o = prim('plane', (.35+rnd.uniform(-.8, .8), -.75+rnd.uniform(-.6, .6), .003+rnd.uniform(0, .01)), (1, 1, 1), mat=fm, name='feather')
        o.data.transform(Matrix.Diagonal((.018, .006, 1, 1))); o.rotation_euler = (rnd.uniform(-.3, .3), rnd.uniform(-.3, .3), rnd.uniform(0, 6.28))
    pud = prim('cyl', (-1.2, -.9, .002), (1, 1, 1), mat=pbr('puddle', (.55, .45, .1), .02, coat=1.), name='puddle', vertices=48)
    pud.data.transform(Matrix.Diagonal((.22, .15, .001, 1)))
    light('AREA', (1.5, -2.5, 2.0), 150, (.75, .85, 1.), 3, target=(-.3, -.5, .3), name='cool')
    cam_move(n, (1.3, -2.0, 1.1), (-.3, -.5, .25), (1.0, -1.7, .9), (-.4, -.5, .25), (26, 28), dof=(1, 2.8))
    bake_static()

# ---------------------------------------------------------------- 9. ¿Te deja ir solo al baño? (esperando en la puerta)
@shot
def b09(n):
    sets.eevee_hq(); piv = hallway(door_open=0.)
    p = (.1, 3.35, 0)
    ao, mo = the_dog(p, rz=face(p, (0, 4.5)) + math.radians(-15))
    D.key(ao, 1, neck=(-.2, 0, 0), head=(-.25, 0, 0)); D.key(ao, F(39.5, 'b09'), neck=(-.2, 0, 0), head=(-.25, .25, 0)); D.key(ao, n, neck=(-.2, 0, 0), head=(-.25, .25, 0))
    D.wag(ao, 1, n, amp=.2, hz=1.2, lift=.15)
    cam_move(n, (.45, 2.2, .5), (.0, 3.6, .45), (.5, 1.3, .8), (0, 3.6, .6), (30, 30), dof=(1, 2.8))
    bake_static()
