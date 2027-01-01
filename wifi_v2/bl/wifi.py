# Piezas del remaster «¿Cómo viaja el wifi por el aire?»: router genérico, móvil genérico, ondas por shader, plano de la casa.
import bpy, math, random
from mathutils import Vector, Matrix
from lib import *
import lib, mats

def cache(name, fn):
    return bpy.data.materials.get(name) or fn()

def router(loc=(0, 0, 0), rz=0., s=1.):
    """router genérico blanco mate con 4 antenas y leds (medidas reales en metros)"""
    root = empty('router', (0, 0, 0))
    wm = cache('routerw', lambda: pbr('routerw', (.82, .83, .85), .45, coat=.3))
    dm = cache('routerd', lambda: pbr('routerd', (.05, .05, .06), .35))
    body = prim('cube', (0, 0, .025), (.12, .08, .025), mat=wm, name='rbody'); bevel(body, .012, 4); parent(body, root)
    top = prim('cube', (0, 0, .0505), (.1, .06, .0008), mat=dm, name='rtop'); parent(top, root)
    for i, x in enumerate((-.09, -.03, .03, .09)):
        a = prim('cyl', (x, .075, .14), (.007, .007, .09), mat=dm, vertices=16, name=f'rant{i}')
        a.rotation_euler = (math.radians(-8), math.radians((i-1.5)*6), 0); parent(a, root)
        h = prim('cyl', (x, .075, .055), (.01, .01, .01), mat=dm, vertices=16, name='rhinge'); parent(h, root)
    for i in range(5):
        l = prim('cube', (-.07 + i*.035, -.0805, .03), (.004, .001, .002), mat=emissive(f'led{i}', (.2, 1., .45) if i != 2 else (.3, .6, 1.), 30.), name='led'); parent(l, root)
    root.location = loc; root.rotation_euler = (0, 0, rz); root.scale = (s, s, s)
    return root

PW, PH, PT = 7.2, 15.0, .8
def screen_mat(name='screen', strength=2.4, video=False):
    m, N, L = nodes_mat(name); p = N['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord'); sep = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], sep.inputs[0])
    r = mats._ramp(N, [(0, (0.02, 0.05, 0.20)), (.55, (0.25, 0.10, 0.45)), (1, (0.95, 0.45, 0.25))]); L.new(sep.outputs['Y'], r.inputs[0])
    ns = N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 2.5; L.new(tc.outputs['Generated'], ns.inputs['Vector'])
    if video:
        mp = N.new('ShaderNodeMapping'); L.new(tc.outputs['Generated'], mp.inputs['Vector']); L.new(mp.outputs[0], ns.inputs['Vector'])
        ns.inputs['Scale'].default_value = 1.6; ns.inputs['Detail'].default_value = 3
        m['map'] = mp.name
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[0].default_value = .45 if video else .25; L.new(r.outputs[0], mx.inputs[6]); L.new(ns.outputs['Color'], mx.inputs[7])
    L.new(mx.outputs[2], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = strength
    p.inputs['Base Color'].default_value = (0, 0, 0, 1); p.inputs['Roughness'].default_value = .25; p.inputs['Coat Weight'].default_value = .2
    return m

def phone(loc=(0, 0, 0), rot=(0, 0, 0), video=False, s=.01):
    """móvil genérico (en cm internamente; s=.01 → metros)"""
    root = empty('phone', (0, 0, 0))
    body = prim('cube', (0, 0, PT/2), (PW/2, PH/2, PT/2), mat=cache('alu', lambda: pbr('alu', (0.12, 0.12, 0.13), .28, metal=1.)))
    bv = body.modifiers.new('bev', 'BEVEL'); bv.width = .55; bv.segments = 8; bv.limit_method = 'ANGLE'; smooth_shade(body)
    blk = prim('cube', (0, 0, PT-.005), (PW/2-.12, PH/2-.12, .01), mat=cache('bezel', lambda: pbr('bezel', (0.005, 0.005, 0.006), .1, coat=1.)))
    sm = screen_mat('screen', video=video)
    scr = prim('plane', (0, 0, PT+.012), (PW/2-.32, PH/2-.32, 1), mat=sm)
    cam = prim('cyl', (0, PH/2-.75, PT+.02), (.16, .16, .01), mat=pbr('lensdot', (0.0, 0.0, 0.01), .05, coat=1.), vertices=24)
    parts = [body, blk, scr, cam]
    if video:   # icono de reproducción y barra de progreso
        pm = emissive('playbar', (1, 1, 1), 3.)
        bar = prim('cube', (0, -5.2, PT+.02), (2.8, .06, .004), mat=pm); parts.append(bar)
    for o in parts: o.parent = root
    root.location = loc; root.rotation_euler = rot; root.scale = (s, s, s)
    return root, sm

def wave_plane(center, size, col=(.35, .75, 1.), lam=.5, speed=1.2, decay=3., strength=3., name='wave', z=None, vertical=False, rings_keys=None):
    """plano con frentes de onda concéntricos (anillos brillantes que se alejan del centro y se apagan con la distancia)"""
    m = bpy.data.materials.new(name); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links
    for nd in list(N): N.remove(nd)
    out = N.new('ShaderNodeOutputMaterial')
    tc = N.new('ShaderNodeTexCoord')
    ln = N.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; L.new(tc.outputs['Object'], ln.inputs[0])
    ph = N.new('ShaderNodeValue'); ph.name = 'phase'; ph.outputs[0].default_value = 0.
    sub = N.new('ShaderNodeMath'); sub.operation = 'SUBTRACT'; L.new(ln.outputs['Value'], sub.inputs[0]); L.new(ph.outputs[0], sub.inputs[1])
    dv = N.new('ShaderNodeMath'); dv.operation = 'DIVIDE'; L.new(sub.outputs[0], dv.inputs[0]); dv.inputs[1].default_value = lam
    fr = N.new('ShaderNodeMath'); fr.operation = 'FRACT'; L.new(dv.outputs[0], fr.inputs[0])
    # banda fina: 1 cerca de fract=0.5
    d5 = N.new('ShaderNodeMath'); d5.operation = 'SUBTRACT'; d5.inputs[1].default_value = .5; L.new(fr.outputs[0], d5.inputs[0])
    ab = N.new('ShaderNodeMath'); ab.operation = 'ABSOLUTE'; L.new(d5.outputs[0], ab.inputs[0])
    band = N.new('ShaderNodeMapRange'); band.inputs['From Min'].default_value = .06; band.inputs['From Max'].default_value = 0.; L.new(ab.outputs[0], band.inputs['Value'])
    # atenuación con la distancia y solo por dentro del frente (r < phase)
    at = N.new('ShaderNodeMath'); at.operation = 'DIVIDE'; L.new(ln.outputs['Value'], at.inputs[0]); at.inputs[1].default_value = decay
    ng = N.new('ShaderNodeMath'); ng.operation = 'MULTIPLY'; ng.inputs[1].default_value = -1.; L.new(at.outputs[0], ng.inputs[0])
    ex = N.new('ShaderNodeMath'); ex.operation = 'EXPONENT'; L.new(ng.outputs[0], ex.inputs[0])
    inside = N.new('ShaderNodeMath'); inside.operation = 'LESS_THAN'; L.new(ln.outputs['Value'], inside.inputs[0]); L.new(ph.outputs[0], inside.inputs[1])
    gain = N.new('ShaderNodeValue'); gain.name = 'gain'; gain.outputs[0].default_value = strength
    m1 = N.new('ShaderNodeMath'); m1.operation = 'MULTIPLY'; L.new(band.outputs[0], m1.inputs[0]); L.new(ex.outputs[0], m1.inputs[1])
    m2 = N.new('ShaderNodeMath'); m2.operation = 'MULTIPLY'; L.new(m1.outputs[0], m2.inputs[0]); L.new(inside.outputs[0], m2.inputs[1])
    m3 = N.new('ShaderNodeMath'); m3.operation = 'MULTIPLY'; L.new(m2.outputs[0], m3.inputs[0]); L.new(gain.outputs[0], m3.inputs[1])
    em = N.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (*col, 1); L.new(m3.outputs[0], em.inputs['Strength'])
    tr = N.new('ShaderNodeBsdfTransparent'); ad = N.new('ShaderNodeAddShader'); L.new(tr.outputs[0], ad.inputs[0]); L.new(em.outputs[0], ad.inputs[1])
    L.new(ad.outputs[0], out.inputs['Surface'])
    try: m.surface_render_method = 'BLENDED'
    except Exception: pass
    o = prim('plane', center, (size, size, 1), mat=m, name=name)
    if vertical: o.rotation_euler = (math.pi/2, 0, 0)
    o.visible_shadow = False
    return o, m

def anim_phase(m, f0, f1, v0, v1):
    ph = m.node_tree.nodes['phase'].outputs[0]
    ph.default_value = v0; ph.keyframe_insert('default_value', frame=f0)
    ph.default_value = v1; ph.keyframe_insert('default_value', frame=f1)
    for fc in lib.fcurves(m.node_tree.animation_data.action):
        for k in fc.keyframe_points: k.interpolation = 'LINEAR'

def anim_gain(m, keys):
    g = m.node_tree.nodes['gain'].outputs[0]
    for f, v in keys:
        g.default_value = v; g.keyframe_insert('default_value', frame=f)

def plaster_wall():
    return cache('wallp', lambda: mats.plaster('wallp', (0.86, 0.84, 0.80), scale=3.))

def floorplan(walls_h=2.6, cut=1.2):
    """planta de una casa (muros cortados a 'cut' de altura para verla desde arriba). Salón a x<0, cocina a x>4."""
    wm = plaster_wall(); out = []
    W = [((-6, -4), (8, -4)), ((8, -4), (8, 5)), ((8, 5), (-6, 5)), ((-6, 5), (-6, -4)),   # perímetro
         ((1.5, -4), (1.5, .4)), ((1.5, 1.6), (1.5, 5)),                                   # salón | pasillo
         ((4.5, -4), (4.5, 1.2)), ((4.5, 2.4), (4.5, 5)),                                  # pasillo | cocina
         ((4.5, 1.), (8, 1.))]
    for (x0, y0), (x1, y1) in W:
        cx, cy = (x0+x1)/2, (y0+y1)/2; L_ = math.hypot(x1-x0, y1-y0)
        o = prim('cube', (cx, cy, cut/2), (L_/2 + .08, .08, cut/2), rot=(0, 0, math.atan2(y1-y0, x1-x0)), mat=wm, name='wall')
        out.append(o)
    fl = prim('plane', (1, .5, 0), (7.5, 5, 1), mat=mats.wood('parquet', (0.18, 0.10, 0.05), (0.42, 0.26, 0.14), scale=1.2, coat=.15), name='floor')
    for o in out + [fl]:
        sx, sy, sz = o.scale; o.data.transform(Matrix.Diagonal((sx, sy, sz, 1.))); o.scale = (1, 1, 1)
    return out
