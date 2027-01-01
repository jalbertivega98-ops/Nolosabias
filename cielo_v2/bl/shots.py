# Planos del remaster «¿Por qué el cielo es azul?» (audio original 55,9 s). Paisajes en metros.
import bpy, math, random
from mathutils import Vector, Matrix, Euler
from lib import *
import lib, mats, assets, sets
from eye import ray

FPS = 24
SHOTS = [('c01', 0.0, 1.6), ('c02', 1.6, 5.35), ('c03', 5.35, 10.65), ('c04', 10.65, 14.25), ('c05', 14.25, 21.6),
         ('c06', 21.6, 30.65), ('c07', 30.65, 43.35), ('c08', 43.35, 50.9), ('c09', 50.9, 55.936)]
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
    c = camera(ks[0][1], ks[0][2], ks[0][3], dof=dof); c.data.clip_start = .01; c.data.clip_end = 5000
    key_cam(c, ks)
    if dof:
        d = c.data.dof
        for f, p, t, _ in ks:
            d.focus_distance = math.dist(p, t); d.keyframe_insert('focus_distance', frame=f)
    return c

def phys_sky(elev=45., rot=200., strength=.1, keys=None):
    """cielo físico (dispersión múltiple) + sol a juego. keys: [(frame, elev)] para animar la altura del sol"""
    w = bpy.context.scene.world; N = w.node_tree.nodes; L = w.node_tree.links
    bg = N['Background']
    sk = N.new('ShaderNodeTexSky'); sk.sky_type = 'MULTIPLE_SCATTERING'
    sk.sun_elevation = math.radians(elev); sk.sun_rotation = math.radians(rot)
    try: sk.sun_disc = True
    except Exception: pass
    L.new(sk.outputs['Color'], bg.inputs['Color']); bg.inputs['Strength'].default_value = strength
    sun = light('SUN', (0, 0, 10), 4., (1, .96, .9), .6, name='sun')
    def place(e):
        e = math.radians(e); r = math.radians(rot)
        d = Vector((math.sin(r)*math.cos(e), math.cos(r)*math.cos(e)*-1, math.sin(e)))
        sun.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    place(elev)
    if keys:
        for f, e in keys:
            sk.sun_elevation = math.radians(e); sk.keyframe_insert('sun_elevation', frame=f)
            place(e); sun.keyframe_insert('rotation_euler', frame=f)
            warm = max(0, min(1, (12-e)/12))
            sun.data.color = (1, .96-.45*warm, .9-.7*warm); sun.data.keyframe_insert('color', frame=f)
            sun.data.energy = 4*(1-.75*warm); sun.data.keyframe_insert('energy', frame=f)
    return sk, sun

def land(dec=.12):
    f = assets.load('path_fields', width=40., loc=(0, 0, 0))
    if dec < 1: assets.decimate(f, dec)
    g = prim('plane', (0, 0, -.05), (400, 400, 1), mat=pbr('farground', (0.12, 0.13, 0.06), .9))
    return f

def sun_dir(elev, rot):
    e = math.radians(elev); r = math.radians(rot)
    return Vector((math.sin(r)*math.cos(e), -math.cos(r)*math.cos(e), math.sin(e)))

# ---------------------------------------------------------------- 1. el cielo azul
@shot
def c01(n):
    sets.eevee_hq(); phys_sky(50, 160); land()
    cam_move(n, (0, -14, 1.6), (0, 10, 1.5), (0, -13, 1.6), (0, 10, 9), (28, 26))

# ---------------------------------------------------------------- 2. la luz blanca lleva todos los colores
SPEC = [(0.55, 0.15, 1.0), (0.2, 0.35, 1.0), (0.1, 0.8, 1.0), (0.2, 1.0, 0.3), (1.0, 0.95, 0.15), (1.0, 0.55, 0.1), (1.0, 0.12, 0.08)]
@shot
def c02(n):
    sets.eevee_hq()
    world_gradient((0.01, 0.012, 0.02), (0.005, 0.006, 0.01), (0, 0, 0), sun_str=0.); studio_env(.6, .15, .02)
    import bmesh
    bm = bmesh.new(); h = 2.
    tri = [(-1.2, -.7), (1.2, -.7), (0, 1.38)]
    b0 = [bm.verts.new((x, -h/2, y)) for x, y in tri]; b1 = [bm.verts.new((x, h/2, y)) for x, y in tri]
    bm.faces.new(b0); bm.faces.new(list(reversed(b1)))
    for i in range(3):
        j = (i+1) % 3; bm.faces.new((b0[i], b1[i], b1[j], b0[j]))
    me = bpy.data.meshes.new('prism'); bm.to_mesh(me); bm.free()
    pr = link(bpy.data.objects.new('prism', me)); me.materials.append(glass('prismg', (0.9, 0.95, 1.0), .12, .02))
    bv = pr.modifiers.new('bev', 'BEVEL'); bv.width = .03; bv.segments = 2
    pr.location = (0, 0, 1.2)
    prim('plane', (0, 0, 0), (40, 40, 1), mat=pbr('tbl', (0.02, 0.02, 0.025), .4))
    light('AREA', (3, -4, 6), 300, (1, 1, 1), 4, target=(0, 0, 1), name='k')
    a, b = F(2.3, 'c02'), F(3.4, 'c02')
    ray('white', [(-9, 0, 1.0), (-.6, 0, 1.55)], 1, a, (1, 1, 1), .06, 12)
    for k, col in enumerate(SPEC):
        ang = math.radians(-6 - k*5.0)
        p1 = Vector((.6, 0, 1.5)); p2 = p1 + Vector((math.cos(ang), 0, math.sin(ang)))*9
        ray(f'sp{k}', [(-.6, 0, 1.55), tuple(p1), tuple(p2)], a, b, col, .035, 6)
    cam_move(n, (1.5, -9, 2.2), (.5, 0, 1.2), (1.0, -7.5, 1.9), (.8, 0, 1.0), (32, 34), dof=(9, 5))

# ---------------------------------------------------------------- 3. el azul rebota en las moléculas del aire
def wave(name, p0, p1, col, f0, f1, amp=.12, cyc=8, width=.025, strength=9):
    p0 = Vector(p0); p1 = Vector(p1); d = p1-p0; L = d.length
    up = Vector((0, 0, 1)) if abs(d.normalized().z) < .9 else Vector((1, 0, 0))
    side = d.cross(up).normalized()
    pts = [tuple(p0 + d*(i/80) + side*amp*math.sin(2*math.pi*cyc*i/80)) for i in range(81)]
    return ray(name, pts, f0, f1, col, width, strength)

@shot
def c03(n):
    sets.eevee_hq()
    world_gradient((0.02, 0.05, 0.12), (0.01, 0.025, 0.06), (0, 0, 0.01), sun_str=0.); studio_env(.6, .15, .02)
    light('AREA', (4, -6, 6), 400, (1, 1, 1), 5, target=(0, 0, 0), name='k')
    light('AREA', (-5, 5, 2), 250, (.5, .7, 1.0), 5, target=(0, 0, 0), name='r')
    nm = pbr('nitro', (0.35, 0.45, 0.85), .25, coat=.8); om = pbr('oxy', (0.85, 0.2, 0.18), .25, coat=.8)
    rnd = random.Random(2); mols = []
    for i in range(26):
        p = Vector((rnd.uniform(-5, 5), rnd.uniform(-1, 6), rnd.uniform(-3, 3)))
        m = om if i % 5 == 0 else nm; e = empty(f'mol{i}', tuple(p)); e.rotation_euler = (rnd.random()*3, rnd.random()*3, rnd.random()*3)
        for s in (-1, 1):
            a = prim('sphere', tuple(p + Vector((0, 0, s*.17))), (.22, .22, .22), mat=m, segments=24, ring_count=12); smooth_shade(a); parent(a, e)
        kf(e, 'location', [(1, tuple(p)), (n, tuple(p + Vector((rnd.uniform(-.4, .4), rnd.uniform(-.4, .4), rnd.uniform(-.4, .4)))))])
        mols.append(p)
    # rojo pasa recto; azul choca y sale en todas direcciones
    wave('red', (-9, 0, .8), (9, 0, .5), (1, .15, .1), 1, 60, cyc=5)
    hit = Vector((.2, 0, -.2))
    wave('blue', (-9, 0, -.6), tuple(hit), (.25, .45, 1), 8, 40, cyc=12)
    for k in range(7):
        ang = rnd.uniform(0, 2*math.pi); el = rnd.uniform(-.8, .8)
        p2 = hit + Vector((math.cos(ang)*math.cos(el), math.sin(ang)*math.cos(el), math.sin(el)))*rnd.uniform(5, 8)
        wave(f'bs{k}', tuple(hit), tuple(p2), (.25, .45, 1), 40+k*3, 80+k*3, cyc=8)
    g = prim('sphere', tuple(hit), (.35, .35, .35), mat=emissive('flash', (.4, .6, 1), 8))
    kf(g, 'scale', [(1, (0, 0, 0)), (39, (0, 0, 0)), (41, (.5, .5, .5)), (48, (0, 0, 0))])
    cam_move(n, (0, -11, 1.2), (0, 0, 0), (0, -9.5, .9), (.2, 0, 0), (35, 38), dof=(11, 6))

# ---------------------------------------------------------------- 4. te llega azul desde todas partes
@shot
def c04(n):
    sets.eevee_hq(); phys_sky(55, 160); land()
    cam = Vector((0, -12, 1.6)); rnd = random.Random(4)
    for k in range(40):
        ang = rnd.uniform(0, 2*math.pi); el = math.radians(rnd.uniform(12, 80))
        p = cam + Vector((math.cos(ang)*math.cos(el), math.sin(ang)*math.cos(el), math.sin(el)))*rnd.uniform(60, 120)
        f0 = rnd.randint(1, n-30)
        ray(f'b{k}', [tuple(p), tuple(cam + (p-cam).normalized()*4)], f0, f0+22, (.35, .6, 1.0), .12, 8)
    cam_move(n, tuple(cam), (0, 20, 20), tuple(cam + Vector((0, 0, -.1))), (4, 20, 24), (20, 18))

# ---------------------------------------------------------------- 5. ¿por qué no violeta?
@shot
def c05(n):
    sets.eevee_hq()
    world_gradient((0.01, 0.012, 0.02), (0.005, 0.006, 0.01), (0, 0, 0), sun_str=0.); studio_env(.5, .12, .02)
    light('AREA', (3, -6, 6), 500, (1, 1, 1), 6, target=(0, 0, 1), name='k')
    prim('plane', (0, 0, 0), (40, 40, 1), mat=pbr('tbl', (0.02, 0.02, 0.025), .35))
    scat = [1.0, .8, .62, .45, .33, .25, .18]      # cuánto rebota (1/λ^4 aprox.)
    seen = [.25, .75, .6, .4, .3, .22, .16]          # lo que llega a tus ojos (menos violeta del sol + ojo)
    a, b = F(17.3, 'c05'), F(19.6, 'c05')
    for k, col in enumerate(SPEC):
        x = -3 + k*1.0
        bar = prim('cube', (x, 0, 0), (.38, .38, 1), mat=pbr(f'bar{k}', col, .3, emit=col, es=1.2)); bevel(bar, .05, 3)
        h0, h1 = scat[k]*4, seen[k]*4
        kf(bar, 'scale', [(1, (.38, .38, .001)), (12, (.38, .38, h0/2)), (a, (.38, .38, h0/2)), (b, (.38, .38, h1/2))])
        kf(bar, 'location', [(1, (x, 0, 0)), (12, (x, 0, h0/2)), (a, (x, 0, h0/2)), (b, (x, 0, h1/2))])
    # el ojo (modelo real) aparece al hablar de la sensibilidad
    e = assets.load('eye_dessen', width=1.6, loc=(4.6, 1.5, 3.4)); e.rotation_euler = (math.radians(90), 0, math.radians(200))
    f = F(19.3, 'c05'); kf(e, 'scale', [(1, (0, 0, 0)), (f, (0, 0, 0)), (f+8, tuple([e.scale.x]*3))])
    cam_move(n, (0.4, -13, 3.2), (.3, 0, 1.6), (0.6, -11.5, 3.0), (.6, 0, 1.8), (30, 31), dof=(13, 6))

# ---------------------------------------------------------------- 6. el atardecer: 40 veces más aire
@shot
def c06(n):
    sets.eevee_hq()
    phys_sky(14, 180, keys=[(1, 14), (F(25.9, 'c06'), 4), (n, -.5)]); land()
    cam_move(n, (0, -14, 1.5), (0, 10, 3.2), (0, -12.5, 1.4), (0, 10, 2.2), (28, 30))

# ---------------------------------------------------------------- 7. nubes blancas… y grises
def vol_cloud(name, loc, size, col_keys, dens_keys, seed=0):
    """cúmulo hecho de bolas desplazadas: blanco al sol, base gris; se oscurece con col_keys"""
    rnd = random.Random(seed*7+3)
    m = bpy.data.materials.new(name+'m'); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links
    bs = N['Principled BSDF']; bs.inputs['Roughness'].default_value = 1.
    tr = N.new('ShaderNodeBsdfTranslucent'); mx = N.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .35
    L.new(bs.outputs[0], mx.inputs[1]); L.new(tr.outputs[0], mx.inputs[2])
    # base más gris: gradiente por altura en coords de objeto
    tc = N.new('ShaderNodeTexCoord'); sep = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], sep.inputs[0])
    ramp = N.new('ShaderNodeValToRGB'); L.new(sep.outputs['Z'], ramp.inputs[0])
    ramp.color_ramp.elements[0].position = .15; ramp.color_ramp.elements[0].color = (.55, .58, .64, 1)
    ramp.color_ramp.elements[1].position = .6; ramp.color_ramp.elements[1].color = (1, 1, 1, 1)
    tint = N.new('ShaderNodeMix'); tint.data_type = 'RGBA'; tint.blend_type = 'MULTIPLY'; tint.inputs[0].default_value = 1.
    L.new(ramp.outputs[0], tint.inputs[6]); knode(tint.inputs[7], col_keys)
    L.new(tint.outputs[2], bs.inputs['Base Color']); L.new(tint.outputs[2], tr.inputs['Color'])
    em = N.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = .12; L.new(tint.outputs[2], em.inputs['Color'])
    ad = N.new('ShaderNodeAddShader'); L.new(mx.outputs[0], ad.inputs[0]); L.new(em.outputs[0], ad.inputs[1])
    L.new(ad.outputs[0], N['Material Output'].inputs['Surface'])
    e = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(e); e.location = loc
    sx, sy, sz = size
    tx = bpy.data.textures.new(name+'t', 'CLOUDS'); tx.noise_scale = 3.5
    for k in range(24):
        a = rnd.uniform(0, 2*math.pi); rr = rnd.uniform(0, .75)
        p = Vector((math.cos(a)*rr*sx, math.sin(a)*rr*sy*.6, 0))
        r0 = rnd.uniform(.25, .55) * sz * (1.25 - rr*.5)
        p.z = r0*.35 + (1-rr)*sz*.35
        o = prim('ico', tuple(p + Vector(loc)), (r0*1.15, r0, r0*.9), subdivisions=4, mat=m, name=f'{name}p{k}')
        ds = o.modifiers.new('d', 'DISPLACE'); ds.texture = tx; ds.strength = .5; ds.mid_level = .5; ds.texture_coords = 'GLOBAL'
        smooth_shade(o); o.visible_shadow = False; parent(o, e)
    return e

@shot
def c07(n):
    sets.eevee_hq(); sk, sun = phys_sky(40, 150); land()
    try:
        sc = bpy.context.scene.eevee; sc.volumetric_tile_size = '8'; sc.volumetric_samples = 64; sc.use_volume_custom_range = True; sc.volumetric_start = 20; sc.volumetric_end = 220; sc.volumetric_sample_distribution = .6; sc.use_volumetric_shadows = True
    except Exception as e: print('vol', e)
    g = F(39.7, 'c07'); g2 = F(41.5, 'c07')
    W, G = (0.95, 0.95, 0.97, 1), (0.22, 0.23, 0.26, 1)
    rnd = random.Random(1)
    for i, (x, y, z, s) in enumerate(((-16, 60, 24, 14), (12, 75, 28, 18), (34, 90, 22, 12), (-38, 100, 30, 20), (0, 120, 34, 22), (22, 55, 20, 10))):
        vol_cloud(f'cl{i}', (x, y, z), (s, s*.8, s*.55), [(1, W), (g, W), (g2, G)], [(1, 30), (g, 30), (g2, 60)], seed=i)
    kf(sun.data, 'energy', [(1, 4), (g, 4), (g2, 1.2)])
    bg = bpy.context.scene.world.node_tree.nodes['Background']
    knode(bg.inputs['Strength'], [(1, .25), (g, .25), (g2, .08)])
    cam_move(n, (0, -14, 1.7), (0, 60, 22), (0, -13, 1.7), (3, 60, 25), (24, 24))

# ---------------------------------------------------------------- 8. Marte: cielo caramelo y atardeceres azules
@shot
def c08(n):
    sets.eevee_hq()
    t = assets.load('mars_land', width=60., loc=(0, 0, 0))
    r = assets.load('perseverance', width=3.0, loc=(1.2, -2.5, 0.0), rot_z=math.radians(-35))
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    hit = bpy.context.scene.ray_cast(dg, Vector((1.2, -2.5, 60)), Vector((0, 0, -1)))
    # el rayo puede chocar con el propio rover: repetir ocultándolo
    for o in r.children_recursive: o.hide_viewport = True
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    hit = bpy.context.scene.ray_cast(dg, Vector((1.2, -2.5, 60)), Vector((0, 0, -1)))
    for o in r.children_recursive: o.hide_viewport = False
    gz = hit[1].z if hit[0] else 0.
    r.location.z = gz
    print('mars ground', gz)
    # apoyar el rover en el terreno aprox.
    w = bpy.context.scene.world; N = w.node_tree.nodes; L = w.node_tree.links
    bg = N['Background']
    tc = N.new('ShaderNodeTexCoord'); sep = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], sep.inputs[0])
    cr = N.new('ShaderNodeValToRGB'); mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -1; L.new(sep.outputs['Z'], mr.inputs['Value']); L.new(mr.outputs[0], cr.inputs[0])
    e = cr.color_ramp; e.elements[0].position = .45; e.elements[0].color = (0.55, 0.32, 0.18, 1); e.elements[1].color = (0.32, 0.2, 0.13, 1)
    # halo azul alrededor del sol (solo al atardecer)
    sd = sun_dir(3, 180)
    dot = N.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'; L.new(tc.outputs['Generated'], dot.inputs[0]); dot.inputs[1].default_value = sd
    pw = N.new('ShaderNodeMath'); pw.operation = 'POWER'; cl = N.new('ShaderNodeMath'); cl.operation = 'MAXIMUM'; cl.inputs[1].default_value = 0
    L.new(dot.outputs['Value'], cl.inputs[0]); L.new(cl.outputs[0], pw.inputs[0]); pw.inputs[1].default_value = 18
    mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'ADD'
    halo = N.new('ShaderNodeMath'); halo.operation = 'MULTIPLY'; L.new(pw.outputs[0], halo.inputs[0])
    L.new(halo.outputs[0], mix.inputs['Factor']); L.new(cr.outputs['Color'], mix.inputs['A']); mix.inputs['B'].default_value = (0.35, 0.6, 1.4, 1)
    dark = N.new('ShaderNodeMix'); dark.data_type = 'RGBA'; dark.blend_type = 'MULTIPLY'; L.new(mix.outputs['Result'], dark.inputs['A'])
    L.new(dark.outputs['Result'], bg.inputs['Color'])
    s1 = F(47.9, 'c08'); s2 = F(48.9, 'c08')
    knode(halo.inputs[1], [(1, 0), (s1, 0), (s2, 3.0)])
    knode(dark.inputs['Factor'], [(1, 0), (s1, 0), (s2, 1)])
    dark.inputs['B'].default_value = (0.12, 0.08, 0.08, 1)
    sun = light('SUN', (0, 0, 10), 3., (1, .85, .7), 1., name='sun'); sun.rotation_euler = (math.radians(50), 0, math.radians(30))
    kf(sun.data, 'energy', [(1, 3), (s1, 3), (s2, .6)])
    kf(sun, 'rotation_euler', [(1, (math.radians(50), 0, math.radians(30))), (s1, (math.radians(50), 0, math.radians(30))), (s2, (math.radians(86), 0, math.radians(180)))])
    cam_move(n, (-4, -12, gz+2.2), (1, -2, gz+1.0), (-2.5, -9.5, gz+1.8), (1, -1.5, gz+1.6), (30, 30))

# ---------------------------------------------------------------- 9. cierre
@shot
def c09(n):
    sets.eevee_hq(); phys_sky(6, 180, strength=.18); land()
    cam_move(n, (0, -14, 1.5), (0, 10, 3.0), (0, -13.6, 1.5), (0, 10, 3.2), (28, 28))
