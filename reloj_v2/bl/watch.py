# Reloj de pulsera genérico (sin marcas) y piezas del movimiento de cuarzo. 1 unidad = 1 cm.
import bpy, bmesh, math, random
from mathutils import Vector, Matrix
from lib import *
import mats

def _m(name, fn):
    return bpy.data.materials.get(name) or fn()

def steel(): return _m('steel', lambda: mats.metal('steel', (0.78, 0.78, 0.80), .22, brushed=1., scratches=.06))
def steel_pol(): return _m('steelpol', lambda: mats.metal('steelpol', (0.85, 0.85, 0.87), .06, scratches=.02))
def brass(): return _m('brass', lambda: mats.metal('brass', (0.92, 0.70, 0.38), .28, scratches=.1))
def gold(): return _m('goldel', lambda: mats.metal('goldel', (1.0, 0.76, 0.36), .15, scratches=.04))
def copper(): return _m('copper', lambda: mats.metal('copper', (0.95, 0.52, 0.32), .3, scratches=.1))
def ruby(): return _m('ruby', lambda: pbr('ruby', (0.55, 0.02, 0.06), .05, coat=1.))

def leather():
    if bpy.data.materials.get('leather'): return bpy.data.materials['leather']
    m, N, L = nodes_mat('leather'); p = N['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord')
    vo = N.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 60; L.new(tc.outputs['Object'], vo.inputs['Vector'])
    ns = N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 6; L.new(tc.outputs['Object'], ns.inputs['Vector'])
    r = mats._ramp(N, [(0, (0.018, 0.012, 0.01)), (1, (0.05, 0.03, 0.02))]); L.new(ns.outputs['Fac'], r.inputs[0]); L.new(r.outputs[0], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = .55; p.inputs['Coat Weight'].default_value = .15
    mats._bump(N, L, p, vo.outputs['Distance'], .25)
    return m

def dial_mat():
    if bpy.data.materials.get('dial'): return bpy.data.materials['dial']
    m, N, L = nodes_mat('dial'); p = N['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord'); sep = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sep.inputs[0])
    at = N.new('ShaderNodeMath'); at.operation = 'ARCTAN2'; L.new(sep.outputs['Y'], at.inputs[0]); L.new(sep.outputs['X'], at.inputs[1])
    ml = N.new('ShaderNodeMath'); ml.operation = 'MULTIPLY'; ml.inputs[1].default_value = 400; L.new(at.outputs[0], ml.inputs[0])
    sn = N.new('ShaderNodeMath'); sn.operation = 'SINE'; L.new(ml.outputs[0], sn.inputs[0])
    ns = N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 300; L.new(tc.outputs['Object'], ns.inputs['Vector'])
    ad = N.new('ShaderNodeMath'); ad.operation = 'ADD'; L.new(sn.outputs[0], ad.inputs[0]); L.new(ns.outputs['Fac'], ad.inputs[1])
    p.inputs['Base Color'].default_value = (0.010, 0.025, 0.07, 1); p.inputs['Metallic'].default_value = .6
    p.inputs['Roughness'].default_value = .3
    try: p.inputs['Anisotropic'].default_value = .8
    except Exception: pass
    mats._bump(N, L, p, ad.outputs[0], .04)
    return m

def sapphire(): return glass('sapphire', (0.92, 0.95, 1.0), .1, .02)

def gear(name, r, teeth, th=.03, mat=None, hole=.03, spokes=4, loc=(0, 0, 0)):
    bm = bmesh.new(); n = teeth*4; verts = []
    for i in range(n):
        a = 2*math.pi*i/n; k = i % 4
        rr = r if k in (1, 2) else r*(1-1.9/teeth*1.2)
        verts.append(bm.verts.new((rr*math.cos(a), rr*math.sin(a), 0)))
    f = bm.faces.new(verts)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in ext['geom']:
        if isinstance(v, bmesh.types.BMVert): v.co.z += th
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me)); o.location = loc
    if mat: me.materials.append(mat)
    # cortes de radios: booleano con cilindros
    if spokes and r > .25:
        for s in range(spokes):
            a = 2*math.pi*(s+.5)/spokes
            c = prim('cyl', (loc[0]+r*.55*math.cos(a), loc[1]+r*.55*math.sin(a), loc[2]+th/2), (r*.28, r*.28, th*2), vertices=20)
            b = o.modifiers.new('b%d' % s, 'BOOLEAN'); b.object = c; b.operation = 'DIFFERENCE'; c.hide_render = True; c.hide_viewport = True
    bv = o.modifiers.new('bev', 'BEVEL'); bv.width = th*.2; bv.segments = 2; bv.limit_method = 'ANGLE'
    return o

def spin(o, f0, f1, turns, axis=2, interp='LINEAR'):
    r0 = o.rotation_euler[axis]
    o.rotation_euler[axis] = r0; o.keyframe_insert('rotation_euler', index=axis, frame=f0)
    o.rotation_euler[axis] = r0 + turns*2*math.pi; o.keyframe_insert('rotation_euler', index=axis, frame=f1)
    for fc in fcurves(o.animation_data.action):
        for k in fc.keyframe_points: k.interpolation = interp

def hand_mesh(name, L, w, tail=.0, mat=None, z=0.):
    """aguja en forma de bastón afilado que apunta a +Y"""
    bm = bmesh.new()
    pts = [(-w/2, -tail), (w/2, -tail), (w*.35, L*.92), (0, L), (-w*.35, L*.92)]
    vs = [bm.verts.new((x, y, 0)) for x, y in pts]; f = bm.faces.new(vs)
    ex = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in ex['geom']:
        if isinstance(v, bmesh.types.BMVert): v.co.z += .012
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me)); o.location = (0, 0, z)
    if mat: me.materials.append(mat)
    return o

R_CASE = 2.0
def case_ring(r=R_CASE, h=.7, wall=.28):
    bm = bmesh.new(); seg = 96
    rings = []
    prof = [(r-wall, 0), (r-.06, 0), (r, .08), (r, h-.1), (r-.08, h), (r-wall, h)]
    for (rr, z) in prof:
        rings.append([bm.verts.new((rr*math.cos(2*math.pi*i/seg), rr*math.sin(2*math.pi*i/seg), z)) for i in range(seg)])
    rings.append(rings[0])
    for a, b in zip(rings[:-1], rings[1:]):
        for i in range(seg):
            j = (i+1) % seg
            bm.faces.new((a[i], a[j], b[j], b[i]))
    me = bpy.data.meshes.new('case'); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new('case', me)); me.materials.append(steel()); smooth_shade(o)
    for p in me.polygons: p.use_smooth = True
    return o
def watch(loc=(0, 0, 0), rz=0., strap=True, movement=True, time=(10, 9, 20), second_ticks=None, dial=True):
    """devuelve dict de piezas. Esfera en z≈0.62, cara hacia +Z. time = (h, m, s)."""
    root = empty('watch', loc); P = {}
    def add(o): o.parent = root; return o
    case = add(case_ring()); P['back'] = add(prim('cyl', (0, 0, .05), (R_CASE-.05, R_CASE-.05, .05), mat=steel(), vertices=96))
    bez = add(prim('torus', (0, 0, .72), (1, 1, .7), mat=steel_pol(), major_radius=R_CASE-.12, minor_radius=.14, major_segments=96, minor_segments=16)); smooth_shade(bez)
    crown = add(prim('cyl', (R_CASE+.15, 0, .38), (.2, .2, .14), rot=(0, math.pi/2, 0), mat=steel_pol(), vertices=32)); bevel(crown, .03, 2)
    for sy in (1, -1):
        for sx in (1, -1):
            lug = add(prim('cube', (sx*1.05, sy*(R_CASE+.25), .35), (.18, .5, .22), mat=steel())); bevel(lug, .08, 4)
    P['case'] = case
    if dial:
        d = add(prim('cyl', (0, 0, .62), (R_CASE-.2, R_CASE-.2, .01), mat=dial_mat(), vertices=96)); P['dial'] = d
        for i in range(12):
            a = math.pi/2 - 2*math.pi*i/12; big = i % 3 == 0
            r = 1.45; ln = .32 if big else .22
            ix = add(prim('cube', (r*math.cos(a), r*math.sin(a), .645), (.045 if big else .03, ln/2, .012), rot=(0, 0, a-math.pi/2), mat=steel_pol())); P.setdefault('idx', []).append(ix)
            lm = add(prim('cube', (r*math.cos(a), r*math.sin(a), .659), (.02, ln/2-.04, .003), rot=(0, 0, a-math.pi/2), mat=emissive('lume', (.75, .95, .8), .6)))
        for i in range(60):
            if i % 5 == 0: continue
            a = math.pi/2 - 2*math.pi*i/60
            add(prim('cube', (1.72*math.cos(a), 1.72*math.sin(a), .636), (.008, .05, .003), rot=(0, 0, a-math.pi/2), mat=steel_pol()))
        h, m, s = time
        hh = add(hand_mesh('hour', .95, .12, .15, steel_pol(), .67)); hh.rotation_euler.z = -2*math.pi*((h % 12)+m/60)/12
        mm = add(hand_mesh('minute', 1.45, .09, .2, steel_pol(), .69)); mm.rotation_euler.z = -2*math.pi*(m+s/60)/60
        ss = add(hand_mesh('second', 1.6, .03, .4, pbr('redhand', (0.75, 0.04, 0.02), .3), .71)); ss.rotation_euler.z = -2*math.pi*s/60
        cap = add(prim('cyl', (0, 0, .735), (.07, .07, .02), mat=steel_pol(), vertices=24))
        P.update(hour=hh, minute=mm, second=ss)
        if second_ticks:
            f0, f1 = second_ticks; a0 = ss.rotation_euler.z; k = 0
            for f in range(f0, f1, 24):
                ss.rotation_euler.z = a0 - 2*math.pi*k/60; ss.keyframe_insert('rotation_euler', index=2, frame=f)
                ss.rotation_euler.z = a0 - 2*math.pi*(k+1)/60; ss.keyframe_insert('rotation_euler', index=2, frame=f+3)
                k += 1
    gl = add(prim('cyl', (0, 0, .78), (R_CASE-.2, R_CASE-.2, .03), mat=sapphire(), vertices=96)); P['glass'] = gl
    if strap:
        for sy in (1, -1):
            pts = []
            st = add(prim('cube', (0, sy*(R_CASE+2.2), .1), (.95, 2.0, .16), mat=leather())); bevel(st, .1, 4)
            bd = st.modifiers.new('bend', 'SIMPLE_DEFORM'); bd.deform_method = 'BEND'; bd.deform_axis = 'X'; bd.angle = 0
            # costura
            for sx in (1, -1):
                add(prim('cube', (sx*.8, sy*(R_CASE+2.2), .265), (.012, 1.9, .006), mat=pbr('stitch', (0.75, 0.68, 0.55), .8)))
        P['strap'] = True
    if movement: P.update(build_movement(root))
    root.rotation_euler.z = rz
    return root, P

def build_movement(root, z0=.08):
    """movimiento de cuarzo bajo la esfera: platina, pila de botón, cápsula de cuarzo, chip, bobina, ruedas"""
    P = {}
    def add(o): o.parent = root; return o
    plate = add(prim('cyl', (0, 0, z0+.05), (1.75, 1.75, .05), mat=pbr('pcb', (0.03, 0.22, 0.12), .4, coat=.5), vertices=64))
    bat = add(prim('cyl', (-.75, -.55, z0+.2), (.62, .62, .1), mat=steel_pol(), vertices=64)); bevel(bat, .03, 3)
    txt = add(text3d('3V', (-.75, -.55, z0+.305), .25, pbr('battxt', (.2, .2, .22), .4), rot=(0, 0, 0), extrude=.0))
    can = add(prim('cyl', (.55, -.95, z0+.18), (.13, .13, .42), rot=(0, math.pi/2, .4), mat=steel_pol(), vertices=32)); bevel(can, .04, 3)
    chip = add(prim('cube', (.5, -.2, z0+.13), (.28, .28, .04), mat=pbr('chipblk', (0.02, 0.02, 0.025), .35, coat=.6)))
    coil = add(prim('cyl', (-.2, .9, z0+.2), (.18, .18, .6), rot=(0, math.pi/2, 0), mat=copper(), vertices=32))
    core = add(prim('cube', (-.2, .9, z0+.2), (.75, .06, .06), mat=steel()))
    rot = add(prim('cyl', (.55, .95, z0+.2), (.16, .16, .1), mat=pbr('magnet', (0.15, 0.15, 0.17), .3, metal=.5), vertices=32))
    g1 = gear('g1', .45, 30, .04, brass(), loc=(.25, .45, z0+.32))
    g2 = gear('g2', .3, 20, .04, brass(), loc=(.8, .35, z0+.36))
    g3 = gear('g3', .55, 36, .04, brass(), loc=(0, 0, z0+.4))
    for g in (g1, g2, g3): g.parent = root
    for x, y in ((.25, .45), (.8, .35), (0, 0), (.55, .95)):
        add(prim('cyl', (x, y, z0+.44), (.05, .05, .02), mat=ruby(), vertices=16))
    P.update(plate=plate, battery=bat, can=can, chip=chip, coil=coil, rotor=rot, gears=[g1, g2, g3])
    return P

def quartz_mat(name='quartz', alpha=.55, rough=.04):
    if bpy.data.materials.get(name): return bpy.data.materials[name]
    m, N, L = nodes_mat(name); p = N['Principled BSDF']
    p.inputs['Base Color'].default_value = (0.92, 0.95, 1.0, 1); p.inputs['Roughness'].default_value = .04
    p.inputs['Transmission Weight'].default_value = 1.; p.inputs['IOR'].default_value = 1.54
    p.inputs['Coat Weight'].default_value = .3
    tc = N.new('ShaderNodeTexCoord'); ns = N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 3; ns.inputs['Detail'].default_value = 8
    L.new(tc.outputs['Object'], ns.inputs['Vector'])
    rr = N.new('ShaderNodeMapRange'); rr.inputs['To Min'].default_value = .02; rr.inputs['To Max'].default_value = .2; L.new(ns.outputs['Fac'], rr.inputs['Value']); L.new(rr.outputs[0], p.inputs['Roughness'])
    # brillo interno sutil para que se lea en EEVEE sin raytracing
    lw = N.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = .35
    cr = mats._ramp(N, [(0, (0.0, 0.0, 0.0)), (1, (0.35, 0.5, 0.7))]); L.new(lw.outputs['Facing'], cr.inputs[0])
    L.new(cr.outputs[0], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = .5
    m.surface_render_method = 'BLENDED'
    p.inputs['Alpha'].default_value = alpha
    return m

def quartz_crystal(loc=(0, 0, 0), r=1., h=4., tip=1.3, mat=None, name='qz'):
    """prisma hexagonal terminado en punta (cristal de cuarzo)"""
    bm = bmesh.new(); ring0, ring1 = [], []
    rnd = random.Random(3)
    for i in range(6):
        a = 2*math.pi*i/6; rr = r*(1+rnd.uniform(-.06, .06))
        ring0.append(bm.verts.new((rr*math.cos(a), rr*math.sin(a), 0)))
        ring1.append(bm.verts.new((rr*math.cos(a)*.97, rr*math.sin(a)*.97, h)))
    top = bm.verts.new((r*.08, -r*.05, h+tip))
    bm.faces.new(list(reversed(ring0)))
    for i in range(6):
        j = (i+1) % 6
        bm.faces.new((ring0[i], ring0[j], ring1[j], ring1[i]))
        bm.faces.new((ring1[i], ring1[j], top))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me)); o.location = loc
    me.materials.append(mat or quartz_mat())
    bv = o.modifiers.new('bev', 'BEVEL'); bv.width = r*.03; bv.segments = 2; bv.limit_method = 'ANGLE'
    return o

def tuning_fork(loc=(0, 0, 0), s=1., name='fork'):
    """diapasón de cuarzo con electrodos dorados (a escala grande para macro). Púas hacia +Z."""
    root = empty(name, (0, 0, 0)); q = quartz_mat('forkq', .85)
    base = prim('cube', (0, 0, .8*s), (1.2*s, .25*s, .8*s), mat=q); bevel(base, .05*s, 2); parent(base, root)
    tines = []
    for sx in (-1, 1):
        t = prim('cube', (sx*.75*s, 0, 3.6*s), (.42*s, .25*s, 2.0*s), mat=q); bevel(t, .05*s, 2)
        for e in (1, -1):
            el = prim('cube', (sx*.75*s, e*.256*s, 3.3*s), (.3*s, .006*s, 1.6*s), mat=gold()); parent(el, t)
        parent(t, root); tines.append(t)
    for sx in (-1, 1):
        for e in (1, -1):
            parent(prim('cube', (sx*.6*s, e*.256*s, .9*s), (.25*s, .006*s, .75*s), mat=gold()), root)
    root.location = loc
    return root, tines

def fork_vibrate(tines, f0, f1, amp=.08, period=3):
    """oscilación visible (muy ralentizada) de las púas: escala en X alrededor de la base desplazando"""
    for k, t in enumerate(tines):
        sx = -1 if k == 0 else 1
        x0 = t.location.x
        f = f0; ph = 0
        while f <= f1:
            t.location.x = x0 + sx*amp*(1 if ph % 2 == 0 else -1); t.keyframe_insert('location', index=0, frame=f)
            f += period/2; ph += 1
        t.location.x = x0; t.keyframe_insert('location', index=0, frame=f1+2)

def balance_wheel(loc=(0, 0, 0), r=1., name='bal'):
    root = empty(name, loc)
    rim = prim('torus', (0, 0, 0), (1, 1, 1), mat=gold(), major_radius=r, minor_radius=r*.07, major_segments=96, minor_segments=12); rim.parent = root
    for a in (0, math.pi/2):
        sp = prim('cube', (0, 0, 0), (r, r*.04, r*.03), rot=(0, 0, a), mat=gold()); sp.parent = root
    for i in range(8):
        a = 2*math.pi*i/8
        sc = prim('cyl', (r*math.cos(a), r*math.sin(a), 0), (r*.06, r*.06, r*.06), mat=gold(), vertices=12); sc.parent = root
    # espiral
    cu = bpy.data.curves.new('hair', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r*.008
    spn = cu.splines.new('POLY'); n = 200; spn.points.add(n-1)
    for i in range(n):
        t = i/(n-1); a = t*2*math.pi*9; rr = r*(.12+.5*t)
        spn.points[i].co = (rr*math.cos(a), rr*math.sin(a), r*.1, 1)
    hs = link(bpy.data.objects.new('hairspring', cu)); cu.materials.append(steel_pol()); hs.parent = root
    hub = prim('cyl', (0, 0, 0), (r*.08, r*.08, r*.15), mat=steel_pol(), vertices=16); hub.parent = root
    return root
