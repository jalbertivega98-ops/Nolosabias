# Ojo anatómico procedural en sección (1 unidad = 1 cm; delante = -Y) + escenas del remaster «¿Cómo funciona el ojo?»
import bpy, bmesh, math, random
from mathutils import Vector, Matrix
from lib import *
import mats, assets

# ----------------------------------------------------------------- geometría: revolución parcial alrededor de Y
def revolve(name, prof, a0=90., a1=270., seg=72, mat=None, cap_mat=None, closed=True):
    """prof: lista (rho, y) cerrada (polígono). Gira de a0 a a1 grados (x = rho cos, z = rho sin). Con corte, tapa las dos caras."""
    full = abs(a1-a0) >= 359.9
    n = seg if full else seg+1
    bm = bmesh.new(); rings = []
    for i in range(n):
        ph = math.radians(a0 + (a1-a0)*i/seg)
        rings.append([bm.verts.new((r*math.cos(ph), y, r*math.sin(ph))) for r,y in prof])
    m = len(prof)
    for i in range(seg):
        A = rings[i]; B = rings[(i+1) % n]
        for j in range(m if closed else m-1):
            a, b = A[j], A[(j+1) % m]; c, d = B[(j+1) % m], B[j]
            if len({a,b,c,d}) < 3: continue
            try: bm.faces.new((a,b,c,d) if len({a,b,c,d})==4 else tuple(dict.fromkeys((a,b,c,d))))
            except ValueError: pass
    if not full and closed:
        for R, rev in ((rings[0], True), (rings[-1], False)):
            vs = list(dict.fromkeys(R))
            if rev: vs = vs[::-1]
            try: f = bm.faces.new(vs); f.material_index = 1
            except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = p.material_index == 0
    o = link(bpy.data.objects.new(name, me))
    if mat: me.materials.append(mat)
    if cap_mat or mat: me.materials.append(cap_mat or mat)
    return o

def arc(R, t0, t1, n, yc=0.):
    """arco de esfera: theta medido desde -Y. Devuelve (rho, y)."""
    return [(R*math.sin(math.radians(t0+(t1-t0)*i/n)), yc - R*math.cos(math.radians(t0+(t1-t0)*i/n))) for i in range(n+1)]

def ellipse(rc, yc, a, b, n=40, half=True):
    """elipse en el plano (rho,y) con centro en el eje: media elipse rho>=0."""
    pts = []
    for i in range(n+1):
        t = -math.pi/2 + math.pi*i/n
        pts.append((rc + a*math.cos(t), yc + b*math.sin(t)))
    return pts

# ----------------------------------------------------------------- materiales
def _p(N): return N['Principled BSDF']
def sclera_mat():
    m, N, L = nodes_mat('sclera'); p = _p(N)
    tc = N.new('ShaderNodeTexCoord')
    # venitas: voronoi distance-to-edge distorsionado
    ns = N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 3; ns.inputs['Detail'].default_value = 6
    L.new(tc.outputs['Object'], ns.inputs['Vector'])
    mx = N.new('ShaderNodeMix'); mx.data_type = 'VECTOR'; mx.inputs['Factor'].default_value = .35
    L.new(tc.outputs['Object'], mx.inputs[4]); L.new(ns.outputs['Color'], mx.inputs[5])
    vo = N.new('ShaderNodeTexVoronoi'); vo.feature = 'DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value = 5
    L.new(mx.outputs[1], vo.inputs['Vector'])
    r = mats._ramp(N, [(0, (0.55, 0.06, 0.05)), (.025, (0.75, 0.32, 0.28)), (.06, (0.86, 0.80, 0.74)), (1, (0.90, 0.86, 0.80))])
    L.new(vo.outputs['Distance'], r.inputs[0])
    # rosado hacia atrás
    sep = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sep.inputs[0])
    mr = N.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -1.2; mr.inputs[2].default_value = 1.2
    L.new(sep.outputs['Y'], mr.inputs[0])
    mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.inputs[7].default_value = (0.78, 0.45, 0.40, 1)
    L.new(mr.outputs[0], mix.inputs[0]); L.new(r.outputs[0], mix.inputs[6])
    L.new(mix.outputs[2], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = .28; p.inputs['Coat Weight'].default_value = .6; p.inputs['Coat Roughness'].default_value = .05
    p.inputs['Subsurface Weight'].default_value = .0
    mats._bump(N, L, p, ns.outputs['Fac'], .05)
    return m

def tissue_mat(name='tissue', col=(0.72, 0.28, 0.26), col2=(0.92, 0.62, 0.55), scale=18., rough=.35, fib=False):
    m, N, L = nodes_mat(name); p = _p(N)
    tc = N.new('ShaderNodeTexCoord')
    if fib:
        w = N.new('ShaderNodeTexWave'); w.wave_type = 'RINGS'; w.inputs['Scale'].default_value = scale*.6; w.inputs['Distortion'].default_value = 4
        L.new(tc.outputs['Object'], w.inputs['Vector']); src = w.outputs['Fac']
    else:
        ns = N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = scale; ns.inputs['Detail'].default_value = 8; ns.inputs['Roughness'].default_value = .6
        L.new(tc.outputs['Object'], ns.inputs['Vector']); src = ns.outputs['Fac']
    r = mats._ramp(N, [(.3, col), (.7, col2)]); L.new(src, r.inputs[0]); L.new(r.outputs[0], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = rough; p.inputs['Coat Weight'].default_value = .5; p.inputs['Coat Roughness'].default_value = .1
    p.inputs['Emission Color'].default_value = (*col, 1); p.inputs['Emission Strength'].default_value = .04
    mats._bump(N, L, p, src, .25)
    return m

def iris_mat(name='iris', c1=(0.10, 0.045, 0.015), c2=(0.42, 0.24, 0.08), c3=(0.03, 0.018, 0.01)):
    m, N, L = nodes_mat(name); p = _p(N)
    tc = N.new('ShaderNodeTexCoord'); sep = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sep.inputs[0])
    # coordenadas polares en el plano XZ
    at = N.new('ShaderNodeMath'); at.operation = 'ARCTAN2'; L.new(sep.outputs['Z'], at.inputs[0]); L.new(sep.outputs['X'], at.inputs[1])
    ln = N.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'
    cx = N.new('ShaderNodeCombineXYZ'); L.new(sep.outputs['X'], cx.inputs[0]); L.new(sep.outputs['Z'], cx.inputs[1]); L.new(cx.outputs[0], ln.inputs[0])
    cp = N.new('ShaderNodeCombineXYZ'); mul = N.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = 14
    L.new(at.outputs[0], mul.inputs[0]); L.new(mul.outputs[0], cp.inputs[0]); m2 = N.new('ShaderNodeMath'); m2.operation = 'MULTIPLY'; m2.inputs[1].default_value = 1.6
    L.new(ln.outputs['Value'], m2.inputs[0]); L.new(m2.outputs[0], cp.inputs[1])
    ns = N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 3.5; ns.inputs['Detail'].default_value = 10; ns.inputs['Distortion'].default_value = .4
    L.new(cp.outputs[0], ns.inputs['Vector'])
    r = mats._ramp(N, [(.35, c1), (.55, c2), (.75, (0.62, 0.42, 0.16))]); L.new(ns.outputs['Fac'], r.inputs[0])
    # anillo oscuro exterior y collarete
    mr = N.new('ShaderNodeMapRange'); mr.inputs[1].default_value = .5; mr.inputs[2].default_value = .62; L.new(ln.outputs['Value'], mr.inputs[0])
    mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'; L.new(mr.outputs[0], mix.inputs[0]); L.new(r.outputs[0], mix.inputs[6]); mix.inputs[7].default_value = (*c3, 1)
    L.new(mix.outputs[2], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = .5
    mats._bump(N, L, p, ns.outputs['Fac'], .5)
    return m

def gel_mat(name='lens', col=(0.95, 0.86, 0.62), alpha=.35, emit=.15, rings=False):
    m, N, L = nodes_mat(name); p = _p(N)
    p.inputs['Base Color'].default_value = (*col, 1); p.inputs['Roughness'].default_value = .08; p.inputs['Coat Weight'].default_value = 1
    p.inputs['Emission Color'].default_value = (*col, 1); p.inputs['Emission Strength'].default_value = emit
    if rings:
        tc = N.new('ShaderNodeTexCoord'); w = N.new('ShaderNodeTexWave'); w.wave_type = 'RINGS'; w.rings_direction = 'SPHERICAL'
        w.inputs['Scale'].default_value = 6; w.inputs['Distortion'].default_value = .6
        L.new(tc.outputs['Object'], w.inputs['Vector'])
        r = mats._ramp(N, [(0, (0.98, 0.9, 0.7)), (1, (0.85, 0.65, 0.35))]); L.new(w.outputs['Fac'], r.inputs[0]); L.new(r.outputs[0], p.inputs['Base Color'])
        L.new(r.outputs[0], p.inputs['Emission Color'])
    if alpha < 1:
        lw = N.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = .4
        mx = N.new('ShaderNodeMapRange'); mx.inputs[3].default_value = alpha; mx.inputs[4].default_value = 1
        L.new(lw.outputs['Facing'], mx.inputs[0]); L.new(mx.outputs[0], p.inputs['Alpha'])
        m.surface_render_method = 'BLENDED'
    return m

def nerve_mat():
    return tissue_mat('nerve', (0.80, 0.70, 0.52), (0.95, 0.88, 0.72), 30, .4, fib=False)

# ----------------------------------------------------------------- ojo completo
EYE = {}
def build_eye(cut=True, lens_b=.17, pupil=.22, loc=(0, 0, 0), name='eye', iris_col=None):
    a0, a1 = (90., 270.) if cut else (0., 360.)
    seg = 64 if cut else 96
    par = empty(name, loc)
    sc_m = sclera_mat(); cap_white = tissue_mat('scl_cap', (0.86, 0.80, 0.74), (0.95, 0.92, 0.86), 40, .5, fib=True)
    th0, th1 = 35., 180.
    prof = arc(1.2, th0, th1, 48) + arc(1.13, th1, th0, 48)
    scl = revolve(name+'_sclera', prof, a0, a1, seg, sc_m, cap_white)
    # coroides (marrón oscuro) + retina (rosa anaranjado)
    cho = revolve(name+'_choroid', arc(1.13, 40, 180, 40) + arc(1.105, 180, 40, 40), a0, a1, seg,
                  tissue_mat('choroid', (0.16, 0.04, 0.03), (0.30, 0.08, 0.05), 25), tissue_mat('choroid_c', (0.22, 0.05, 0.04), (0.34, 0.10, 0.06), 25))
    ret_m = tissue_mat('retina', (0.85, 0.32, 0.18), (0.98, 0.55, 0.30), 14, .3)
    ret = revolve(name+'_retina', arc(1.105, 42, 180, 40) + arc(1.08, 180, 42, 40), a0, a1, seg, ret_m, ret_m)
    # córnea
    rc, yc = .855, -.475
    tmax = math.degrees(math.asin(.688/rc))
    cprof = [(rc*math.sin(math.radians(t)), yc - rc*math.cos(math.radians(t))) for t in [tmax*i/24 for i in range(25)]]
    cprof = cprof + [(r*.94, y+.04) for r, y in cprof[::-1]]
    cor = revolve(name+'_cornea', cprof, a0, a1, seg, None)
    gm = glass('cornea_g', (0.9, 0.95, 1.0), .28, .03)
    cor.data.materials.clear(); cor.data.materials.append(bpy.data.materials['cornea_g']); cor.data.materials.append(gel_mat('cornea_cap', (0.85, 0.92, 0.98), .55, .3))
    # iris (anillo)
    ir_m = iris_mat() if iris_col is None else iris_mat('iris2', *iris_col)
    ir = revolve(name+'_iris', [(pupil, -.975), (.64, -.985), (.64, -.955), (pupil, -.95)], a0, a1, seg, ir_m, tissue_mat('iris_cap', (0.12, 0.05, 0.03), (0.30, 0.15, 0.06), 40))
    # cristalino
    lens_m = gel_mat('lens', alpha=.45); lens_c = gel_mat('lens_cap', alpha=1, emit=.35, rings=True)
    ln = revolve(name+'_lens', ellipse(0, 0, .46, 1., 40), a0, a1, seg, lens_m, lens_c)
    ln.location = (0, -.70, 0); ln.scale = (1, lens_b, 1)
    # cuerpo ciliar + zónulas
    cil_m = tissue_mat('ciliary', (0.36, 0.08, 0.06), (0.55, 0.16, 0.12), 30, fib=True)
    cil = revolve(name+'_ciliary', [(.56+.08*math.cos(t), -.80+.17*math.sin(t)) for t in [2*math.pi*i/24 for i in range(24)]], a0, a1, seg, cil_m, cil_m)
    # nervio óptico
    nv = revolve(name+'_nerve', [(0.001, 1.06), (.15, 1.06), (.19, 1.6), (.19, 3.2), (0.001, 3.2)], a0, a1, seg, nerve_mat(), tissue_mat('nerve_c', (0.88, 0.80, 0.62), (0.97, 0.92, 0.78), 60))
    nv.rotation_euler = (math.radians(-16), 0, 0)
    # pupila negra (fondo) para la vista entera
    for o in (scl, cho, ret, cor, ir, ln, cil, nv):
        o.parent = par
    EYE.update(par=par, lens=ln, iris=ir, retina=ret, cornea=cor, sclera=scl, ciliary=cil, nerve=nv)
    return par

def ray(name, pts, f0, f1, col=(1.0, 0.86, 0.55), width=.012, strength=8., hold=None):
    """rayo de luz como curva poligonal que crece de f0 a f1"""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = width; cu.bevel_resolution = 2
    sp = cu.splines.new('POLY'); sp.points.add(len(pts)-1)
    for i, p in enumerate(pts): sp.points[i].co = (*p, 1)
    o = link(bpy.data.objects.new(name, cu))
    m = bpy.data.materials.get('raym_%s' % str(col)) or emissive('raym_%s' % str(col), col, strength)
    cu.materials.append(m)
    cu.bevel_factor_end = 0; cu.keyframe_insert('bevel_factor_end', frame=f0)
    cu.bevel_factor_end = 1; cu.keyframe_insert('bevel_factor_end', frame=f1)
    o.visible_shadow = False
    return o

def studio(dark=(0.004, 0.008, 0.02), key=400., rim_col=(0.55, 0.75, 1.0)):
    world_gradient((0.002, 0.004, 0.012), dark, (0.0, 0.0, 0.0), sun_str=0.)
    light('AREA', (3, -4, 3), key, (1, .96, .9), 3, target=(0, 0, 0), name='key', shadow=False)
    light('AREA', (-3, 3, 2), key*.8, rim_col, 2, target=(0, 0, 0), name='rim')
    light('AREA', (0, 2, -3), key*.3, (1, .7, .6), 2, target=(0, 0, 0), name='under')

def vessels(R=1.072, disc=(164., 270.), n=7, seed=4, width=.006, mat=None, a0=90., a1=270., name='ves'):
    """vasos retinianos: ramas que salen del disco óptico por la cara interna (theta desde -Y, phi alrededor de Y)"""
    rnd = random.Random(seed)
    mat = mat or tissue_mat('vessel', (0.32, 0.02, 0.02), (0.5, 0.04, 0.03), 40, .25)
    objs = []
    def P(th, ph):
        t, p = math.radians(th), math.radians(ph)
        return (R*math.sin(t)*math.cos(p), -R*math.cos(t), R*math.sin(t)*math.sin(p))
    def branch(th, ph, dth, dph, w, depth, k):
        pts = [P(th, ph)]
        for i in range(18):
            th += dth + rnd.uniform(-1.2, 1.2); ph += dph/max(math.sin(math.radians(th)), .15) + rnd.uniform(-3, 3)
            if th < 45: break
            pts.append(P(th, ph))
            if depth < 2 and i in (5, 11) and rnd.random() < .8:
                branch(th, ph, dth*rnd.uniform(.6, 1.2), dph + rnd.choice((-1, 1))*rnd.uniform(4, 9), w*.65, depth+1, k*10+i)
        cu = bpy.data.curves.new(f'{name}{k}', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = w; cu.bevel_resolution = 1
        sp = cu.splines.new('POLY'); sp.points.add(len(pts)-1)
        for j, p in enumerate(pts): sp.points[j].co = (*p, 1)
        cu.materials.append(mat); o = link(bpy.data.objects.new(f'{name}{k}', cu)); objs.append(o)
    th0, ph0 = disc
    for i in range(n):
        ph = ph0 + 360*i/n + rnd.uniform(-15, 15)
        dph = rnd.uniform(-2, 2)
        branch(th0, ph, -3.2, dph, width, 0, i)
    return objs
