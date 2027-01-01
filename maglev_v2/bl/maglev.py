# Piezas del remaster «¿Cómo flota un tren maglev?»: tren genérico (no copia de ningún modelo comercial), viga en T, guía en U, bobinas.
# Ejes: el tren avanza por +X. Cara superior de la viga en z=0.
import bpy, math, random
from mathutils import Vector, Matrix
from lib import *
import lib, mats

BW = 1.40      # media anchura del ala de la viga
BODY_W = 1.85  # media anchura de la caja
BODY_Z0, BODY_Z1 = .22, 3.55

def box(loc, scale, mat=None, name='box'):
    """cubo con la escala horneada en la malla (texturas procedurales a tamaño real)"""
    o = prim('cube', loc, (1, 1, 1), mat=mat, name=name)
    o.data.transform(Matrix.Diagonal((scale[0], scale[1], scale[2], 1.)))
    return o

def _mat_cache(name, fn):
    return bpy.data.materials.get(name) or fn()

def paint():
    """pintura blanca perla con franja azul y franja gris bajo ventanas (coords Object z)"""
    def mk():
        m, N, L = nodes_mat('paint'); p = N['Principled BSDF']
        tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sp.inputs[0])
        r = N.new('ShaderNodeValToRGB'); cr = r.color_ramp; cr.interpolation = 'CONSTANT'
        cr.elements[0].position = 0; cr.elements[0].color = (.32, .34, .37, 1)
        cr.elements[1].position = (.9-BODY_Z0)/(BODY_Z1-BODY_Z0); cr.elements[1].color = (.86, .87, .88, 1)
        e = cr.elements.new((1.25-BODY_Z0)/(BODY_Z1-BODY_Z0)); e.color = (.04, .18, .55, 1)
        e = cr.elements.new((1.45-BODY_Z0)/(BODY_Z1-BODY_Z0)); e.color = (.86, .87, .88, 1)
        mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = BODY_Z0; mr.inputs['From Max'].default_value = BODY_Z1
        L.new(sp.outputs['Z'], mr.inputs['Value']); L.new(mr.outputs[0], r.inputs[0]); L.new(r.outputs[0], p.inputs['Base Color'])
        p.inputs['Roughness'].default_value = .22; p.inputs['Coat Weight'].default_value = .8; p.inputs['Coat Roughness'].default_value = .05
        return m
    return _mat_cache('paint', mk)

def win_mat():
    def mk():
        return pbr('tgl', (0.01, 0.012, 0.018), .05, spec=1., coat=1.)
    return _mat_cache('tgl', mk)

def concrete():
    def mk():
        m, N, L = nodes_mat('concrete'); p = N['Principled BSDF']
        tc = N.new('ShaderNodeTexCoord')
        n1 = N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = .35; n1.inputs['Detail'].default_value = 6; L.new(tc.outputs['Object'], n1.inputs['Vector'])
        n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 60; n2.inputs['Detail'].default_value = 4; L.new(tc.outputs['Object'], n2.inputs['Vector'])
        r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (.42, .41, .39, 1); r.color_ramp.elements[1].color = (.66, .65, .62, 1)
        L.new(n1.outputs['Fac'], r.inputs[0]); L.new(r.outputs[0], p.inputs['Base Color'])
        p.inputs['Roughness'].default_value = .85
        bm = N.new('ShaderNodeBump'); bm.inputs['Strength'].default_value = .08; L.new(n2.outputs['Fac'], bm.inputs['Height']); L.new(bm.outputs[0], p.inputs['Normal'])
        return m
    return _mat_cache('concrete', mk)

def steel_dark():
    return _mat_cache('steeld', lambda: mats.metal('steeld', (0.25, 0.26, 0.28), rough=.35, scratches=.1))

def copper():
    return _mat_cache('copper', lambda: mats.metal('copper', (0.95, 0.52, 0.3), rough=.28, brushed=1., scratches=.08))

def body_profile(n=40, w=BODY_W, z0=BODY_Z0, z1=BODY_Z1, p=3.2):
    """sección de la caja: superelipse (ancha y redondeada), base plana"""
    zc = (z0+z1)/2; h = (z1-z0)/2; pts = []
    for i in range(n):
        a = 2*math.pi*i/n
        c, s = math.cos(a), math.sin(a)
        y = w*math.copysign(abs(c)**(2/p), c); z = zc + h*math.copysign(abs(s)**(2/p), s)
        if z < z0+.05: z = z0+.05 - (z0+.05-z)*.2
        pts.append((y, z))
    return pts

def train(name='train', length=40., nose=13., tail=True, lower_nose=.55):
    """tren genérico: caja extruida con morro largo y afilado; faldones que abrazan la viga; ventanas"""
    prof = body_profile()
    n = len(prof)
    xs = []
    # morro delantero: de x=length/2 (punta) hacia atrás; cola igual más corta
    L2 = length/2
    steps = 26
    for i in range(steps+1):
        t = i/steps; xs.append((L2 + nose*(1-t), t))            # 0 = punta, 1 = sección completa
    xs.append((-L2, 1.))
    if tail:
        for i in range(1, steps+1):
            t = 1-i/steps; xs.append((-L2 - nose*.7*(1-t), t))
    V = []; F = []
    zc0 = BODY_Z0
    for (x, t) in xs:
        e = math.sin(t*math.pi/2)                  # 0 en la punta, 1 en la sección completa
        sy = .08 + .92*math.sqrt(e)
        sz = .06 + .94*e**.8
        for (y, z) in prof:
            zz = zc0 + (z-zc0)*sz
            V.append((x, y*sy, zz))
    rings = len(xs)
    for r in range(rings-1):
        for j in range(n):
            a = r*n+j; b = r*n+(j+1) % n; c = (r+1)*n+(j+1) % n; d = (r+1)*n+j
            F.append((a, d, c, b))
    # tapas
    V.append((xs[0][0]+.05, 0, zc0+.12)); tip = len(V)-1
    for j in range(n): F.append((j, (j+1) % n, tip))
    V.append((xs[-1][0]-.05, 0, zc0+.12)); tl = len(V)-1; base = (rings-1)*n
    for j in range(n): F.append((base+(j+1) % n, base+j, tl))
    o = mesh_obj(name, V, F, paint())
    sub = o.modifiers.new('s', 'SUBSURF'); sub.levels = 1; sub.render_levels = 1
    root = empty(name+'_root'); parent(o, root)
    # ventanas: banda oscura ligeramente por fuera de la caja
    wl = length - 2
    for sgn in (-1, 1):
        for k in range(int(wl/2.2)):
            x = -wl/2 + 1.1 + k*2.2
            w = box((x, sgn*(BODY_W*.985), 2.15), (.75, .03, .36), mat=win_mat(), name=f'{name}w')
            bevel(w, .08, 3); parent(w, root)
        # puertas
        for x in ((-L2+4, L2-4) if length > 12 else ()):
            d = box((x, sgn*BODY_W*.975, 1.75), (.6, .02, 1.0), mat=pbr('doorline', (.1, .11, .12), .4), name=f'{name}d'); parent(d, root)
    # parabrisas
    if nose < 1: ws = None
    else:
      ws = prim('sphere', (L2+nose*.35, 0, 2.05), (nose*.32, 1.05, .55), mat=win_mat(), name=f'{name}ws', segments=32, ring_count=16)
      ws.rotation_euler = (0, math.radians(14), 0); smooth_shade(ws); parent(ws, root)
    # faldones en C que abrazan el ala de la viga, con electroimanes
    sk = steel_dark()
    skirts = []
    for sgn in (-1, 1):
        wall = box((0, sgn*1.56, -.33), (L2, .06, .62), mat=paint(), name=f'{name}sk'); parent(wall, root)
        lip = box((0, sgn*1.28, -.84), (L2, .33, .11), mat=sk, name=f'{name}lip'); parent(lip, root)
        skirts += [wall, lip]
    return root, o

def magnets_row(root, length, name='em', col=(0.2, 0.6, 1.0), glow=None):
    """electroimanes sobre el labio del faldón (debajo del raíl de acero)"""
    out = []
    for sgn in (-1, 1):
        for k in range(int(length/1.2)):
            x = -length/2 + .6 + k*1.2
            core = box((x, sgn*1.2, -.685), (.5, .2, .045), mat=steel_dark(), name=f'{name}c'); parent(core, root)
            coil = box((x, sgn*1.2, -.69), (.42, .23, .035), mat=glow or copper(), name=f'{name}w'); parent(coil, root)
            out.append(coil)
    return out

def tbeam(length=400., x0=-200., pillars=25., mat=None, stator_glow=None, coils=False, coil_mat=None):
    """viga en T de hormigón con raíles de acero bajo el ala y pilares"""
    m = mat or concrete()
    root = empty('beam')
    cx = x0 + length/2
    top = box((cx, 0, -.225), (length/2, BW, .225), mat=m, name='beamtop'); parent(top, root)
    web = box((cx, 0, -1.45), (length/2, .55, 1.0), mat=m, name='beamweb'); parent(web, root)
    st = steel_dark()
    for sgn in (-1, 1):
        r = box((cx, sgn*1.2, -.53), (length/2, .22, .075), mat=st, name='rail'); parent(r, root)
        g = box((cx, sgn*1.45, -.08), (length/2, .04, .1), mat=st, name='guide'); parent(g, root)
    if pillars:
        k = 0; x = x0 + pillars/2
        while x < x0+length:
            p = box((x, 0, -6.5), (.75, .75, 4.6), mat=m, name='pillar'); parent(p, root)
            cap = box((x, 0, -2.2), (1.1, 1.0, .25), mat=m, name='pcap'); parent(cap, root)
            x += pillars; k += 1
    return root

def coil_strip(x0, x1, pitch=.3, y=1.2, z=-.60, name='coil', mats_fn=None):
    """bobinas del estator largo bajo el raíl (vistas desde abajo). mats_fn(i)->material"""
    objs = []; i = 0; x = x0
    while x < x1:
        for sgn in (-1, 1):
            m = mats_fn(i) if mats_fn else copper()
            c = box((x, sgn*y, z), (pitch*.32, .2, .03), mat=m, name=name); objs.append(c)
        x += pitch; i += 1
    return objs

def ground(size=4000., col=(0.16, 0.2, 0.07)):
    """campo verde con manchas (textura procedural a gran escala)"""
    m, N, L = nodes_mat('field'); p = N['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord'); ns = N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = .02; ns.inputs['Detail'].default_value = 10
    L.new(tc.outputs['Object'], ns.inputs['Vector'])
    ns2 = N.new('ShaderNodeTexNoise'); ns2.inputs['Scale'].default_value = .6; ns2.inputs['Detail'].default_value = 8; L.new(tc.outputs['Object'], ns2.inputs['Vector'])
    r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (col[0]*.5, col[1]*.55, col[2]*.4, 1); r.color_ramp.elements[1].color = (col[0]*1.6, col[1]*1.35, col[2]*.9, 1)
    mx = N.new('ShaderNodeMath'); mx.operation = 'MULTIPLY_ADD'; mx.inputs[1].default_value = .6; L.new(ns.outputs['Fac'], mx.inputs[0]); L.new(ns2.outputs['Fac'], mx.inputs[2])
    mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .4; mr.inputs['From Max'].default_value = 1.1; L.new(mx.outputs[0], mr.inputs['Value'])
    L.new(mr.outputs[0], r.inputs[0]); L.new(r.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .95
    bm = N.new('ShaderNodeBump'); bm.inputs['Strength'].default_value = .3; L.new(ns2.outputs['Fac'], bm.inputs['Height']); L.new(bm.outputs[0], p.inputs['Normal'])
    g = prim('plane', (0, 0, -11), (size, size, 1), mat=m, name='ground')
    return g

def trees(n, xr, yr, seed=3, z=-11):
    """árboles sencillos (copas de icosferas desplazadas) para dar escala y paralaje"""
    rnd = random.Random(seed)
    lm = bpy.data.materials.get('leaf') or pbr('leaf', (0.05, 0.12, 0.03), .8)
    bm = bpy.data.materials.get('bark') or pbr('bark', (0.08, 0.05, 0.03), .9)
    tx = bpy.data.textures.get('leaft') or bpy.data.textures.new('leaft', 'CLOUDS'); tx.noise_scale = .8
    base = prim('ico', (0, 0, -100), (1, 1, 1), mat=lm, subdivisions=2, name='crown')
    ds = base.modifiers.new('d', 'DISPLACE'); ds.texture = tx; ds.strength = .5
    tr = prim('cyl', (0, 0, -100), (.15, .15, 1), mat=bm, vertices=8, name='trunk')
    out = []
    for i in range(n):
        x = rnd.uniform(*xr); y = rnd.uniform(*yr)
        if abs(y) < 8: continue
        s = rnd.uniform(2.2, 4.5)
        c = base.copy(); c.data = base.data; bpy.context.collection.objects.link(c)
        c.location = (x, y, z + s*1.6); c.scale = (s, s, s*1.2)
        t = tr.copy(); bpy.context.collection.objects.link(t); t.location = (x, y, z + s*.6); t.scale = (.25*s/3, .25*s/3, s*.6)
        out.append(c)
    return out

def ubeam(length=600., x0=-300.):
    """guía en U (tipo japonés) de hormigón, sobre terraplén"""
    m = concrete(); root = empty('ubeam'); cx = x0+length/2
    base = box((cx, 0, -.35), (length/2, 2.6, .35), mat=m, name='ubase'); parent(base, root)
    for sgn in (-1, 1):
        w = box((cx, sgn*2.35, .7), (length/2, .25, 1.1), mat=m, name='uwall'); parent(w, root)
        # bobinas en las paredes (placas oscuras)
        k = 0
        pm = bpy.data.materials.get('upan') or pbr('upan', (0.1, 0.1, 0.11), .4)
        pn = box((cx, sgn*2.09, .9), (length/2, .01, .45), mat=pm, name='upanel'); parent(pn, root)
    emb = box((cx, 0, -4), (length/2, 4.5, 3.3), mat=m, name='embank'); parent(emb, root)
    return root
