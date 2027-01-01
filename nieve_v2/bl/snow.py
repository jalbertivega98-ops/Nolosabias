# Copos de nieve procedurales, hielo, nieve sobre superficies. Para el remaster «¿Por qué cada copo de nieve es distinto?»
import bpy, bmesh, math, random
from mathutils import Vector, Matrix
from lib import *
import mats

def ice_mat(name='ice', glow=1.1, tint=(0.82, 0.92, 1.0)):
    if bpy.data.materials.get(name): return bpy.data.materials[name]
    m, N, L = nodes_mat(name); p = N['Principled BSDF']
    p.inputs['Base Color'].default_value = (*tint, 1); p.inputs['Roughness'].default_value = .05
    p.inputs['Transmission Weight'].default_value = 1.; p.inputs['IOR'].default_value = 1.31; p.inputs['Coat Weight'].default_value = .5
    lw = N.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = .4
    cr = mats._ramp(N, [(0, (0, 0, 0)), (1, (0.55, 0.75, 1.0))]); L.new(lw.outputs['Facing'], cr.inputs[0])
    L.new(cr.outputs[0], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = glow
    p.inputs['Alpha'].default_value = .45; m.surface_render_method = 'BLENDED'
    return m

def _seg(bm, a, b, w, th, z=0.):
    """rectángulo fino de a a b (2D) con grosor th"""
    a = Vector((*a, 0)); b = Vector((*b, 0)); d = (b-a);
    if d.length < 1e-6: return
    n = Vector((-d.y, d.x, 0)).normalized()*w/2
    vs = [a+n, b+n*0.35, b-n*0.35, a-n]
    bot = [bm.verts.new((v.x, v.y, z-th/2)) for v in vs]; top = [bm.verts.new((v.x, v.y, z+th/2)) for v in vs]
    bm.faces.new(list(reversed(bot))); bm.faces.new(top)
    for i in range(4):
        j = (i+1) % 4; bm.faces.new((bot[i], bot[j], top[j], top[i]))

def _hexplate(bm, r, th, z=0.):
    bot = [bm.verts.new((r*math.cos(i*math.pi/3), r*math.sin(i*math.pi/3), z-th/2)) for i in range(6)]
    top = [bm.verts.new((r*math.cos(i*math.pi/3), r*math.sin(i*math.pi/3), z+th/2)) for i in range(6)]
    bm.faces.new(list(reversed(bot))); bm.faces.new(top)
    for i in range(6):
        j = (i+1) % 6; bm.faces.new((bot[i], bot[j], top[j], top[i]))

def flake_arm(seed, R=1., kind='dendrite'):
    """lista de segmentos (a, b, w) de un brazo a lo largo de +X"""
    rnd = random.Random(seed); segs = [((0, 0), (R, 0), R*.07)]
    if kind == 'dendrite':
        nb = rnd.randint(6, 10)
        for i in range(nb):
            t = .2 + .75*(i+rnd.random()*.5)/nb; L = R*(.36*(1-t)**.8+.05)*rnd.uniform(.6, 1.3)
            x = R*t; ang = math.radians(60)
            for s in (1, -1):
                b = (x + L*math.cos(ang), s*L*math.sin(ang)); segs.append(((x, 0), b, R*.045))
    elif kind == 'sector':
        for i in range(3):
            t = .3 + .22*i; L = R*.3*(1-t+.3)
            for s in (1, -1): segs.append(((R*t, 0), (R*t + L*.5, s*L*.87), R*.12))
    return segs

def snowflake(name='flake', R=1., seed=1, kind='dendrite', th=None, mat=None, loc=(0, 0, 0), grow=None, rcut=None):
    """grow=(f0,f1): anima el crecimiento (escala de cada brazo desde el centro)"""
    th = th or R*.03
    bm = bmesh.new()
    _hexplate(bm, R*.16, th*1.3)
    arm = flake_arm(seed, R, kind)
    for k in range(6):
        rot = Matrix.Rotation(k*math.pi/3, 2)
        for a, b, w in arm:
            a2, b2 = Vector(a), Vector(b)
            if rcut is not None:
                if a2.length >= rcut: continue
                if b2.length > rcut:
                    d = b2-a2; lo, hi = 0., 1.
                    for _ in range(20):
                        mid = (lo+hi)/2
                        if (a2+d*mid).length > rcut: hi = mid
                        else: lo = mid
                    b2 = a2+d*lo
            _seg(bm, tuple(rot @ a2), tuple(rot @ b2), w, th)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me)); o.location = loc
    me.materials.append(mat or ice_mat())
    bv = o.modifiers.new('bev', 'BEVEL'); bv.width = th*.3; bv.segments = 1; bv.limit_method = 'ANGLE'
    if grow:
        kf(o, 'scale', [(1, (.02, .02, 1)), (grow[0], (.02, .02, 1)), (grow[1], (1, 1, 1))])
    return o

def plate(name='plate', R=1., mat=None, loc=(0, 0, 0)):
    bm = bmesh.new(); _hexplate(bm, R, R*.08)
    _hexplate(bm, R*.75, R*.1);
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me)); o.location = loc; me.materials.append(mat or ice_mat())
    return o

def needle(name='needle', L=2., r=.12, mat=None, loc=(0, 0, 0)):
    o = prim('cyl', loc, (r, r, L/2), vertices=6, mat=mat or ice_mat())
    o.name = name; return o

def snow_mat(name='snowm2', sparkle=True):
    if bpy.data.materials.get(name): return bpy.data.materials[name]
    m, N, L = nodes_mat(name); p = N['Principled BSDF']
    p.inputs['Base Color'].default_value = (0.86, 0.9, 0.97, 1); p.inputs['Roughness'].default_value = .55
    p.inputs['Subsurface Weight'].default_value = .4; p.inputs['Subsurface Radius'].default_value = (0.5, 0.7, 1.0)
    tc = N.new('ShaderNodeTexCoord')
    ns = N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 2.; ns.inputs['Detail'].default_value = 8; L.new(tc.outputs['Object'], ns.inputs['Vector'])
    mats._bump(N, L, p, ns.outputs['Fac'], .25)
    if sparkle:
        vo = N.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 300; L.new(tc.outputs['Object'], vo.inputs['Vector'])
        gt = N.new('ShaderNodeMath'); gt.operation = 'LESS_THAN'; gt.inputs[1].default_value = .04; L.new(vo.outputs['Distance'], gt.inputs[0])
        L.new(gt.outputs[0], p.inputs['Emission Strength']); p.inputs['Emission Color'].default_value = (1, 1, 1, 1)
    return m

def snowify(mat, thresh=.55, amount=1.):
    """añade nieve a las caras que miran hacia arriba de un material existente"""
    if mat is None or not mat.use_nodes or mat.get('snowy'): return
    N = mat.node_tree.nodes; L = mat.node_tree.links
    out = [n for n in N if n.type == 'OUTPUT_MATERIAL']
    if not out or not out[0].inputs['Surface'].links: return
    out = out[0]; src = out.inputs['Surface'].links[0].from_socket
    sp = N.new('ShaderNodeBsdfPrincipled'); sp.inputs['Base Color'].default_value = (0.85, 0.89, 0.96, 1); sp.inputs['Roughness'].default_value = .6
    geo = N.new('ShaderNodeNewGeometry'); sep = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Normal'], sep.inputs[0])
    ns = N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 1.5
    add = N.new('ShaderNodeMath'); add.operation = 'ADD'; L.new(sep.outputs['Z'], add.inputs[0])
    sc = N.new('ShaderNodeMath'); sc.operation = 'MULTIPLY'; sc.inputs[1].default_value = .25; L.new(ns.outputs['Fac'], sc.inputs[0]); L.new(sc.outputs[0], add.inputs[1])
    mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = thresh; mr.inputs['From Max'].default_value = thresh+.15; mr.inputs['To Max'].default_value = amount
    L.new(add.outputs[0], mr.inputs['Value'])
    mx = N.new('ShaderNodeMixShader'); L.new(mr.outputs[0], mx.inputs[0]); L.new(src, mx.inputs[1]); L.new(sp.outputs[0], mx.inputs[2])
    L.new(mx.outputs[0], out.inputs['Surface']); mat['snowy'] = 1

def snowify_all(skip=()):
    for m in bpy.data.materials:
        if m.name in skip or m.name.startswith(('lamp', 'raym', 'snow', 'ice')): continue
        snowify(m)

def falling(n, box_min, box_max, f0, f1, size=.02, mat=None, seed=1, drift=(0, 0), fall=None, name='fall'):
    """nieve cayendo: nube de partículas que baja en bloque y se repite (dos capas desfasadas)"""
    objs = []
    h = box_max[2]-box_min[2]
    for layer in range(2):
        o = snow(n, box_min, box_max, size, mat, seed+layer); o.name = f'{name}{layer}'
        z0 = layer*h
        kf(o, 'location', [(f0, (0, 0, z0)), (f1, (drift[0], drift[1], z0 - (fall or h)))], interp='LINEAR')
        objs.append(o)
    return objs
