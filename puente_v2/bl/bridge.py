# Puente colgante genérico (proporciones de un gran puente real, sin copiar diseño ni colores) y piezas para los planos.
# Ejes: el puente va a lo largo de X; el agua está en z=0; metros reales.
import bpy, bmesh, math, random
from mathutils import Vector, Matrix
from lib import *
import lib, mats

HALF = 640.      # medio vano central
SIDE = 340.      # vano lateral
TOP = 227.       # altura de las torres
DECK = 67.       # altura del tablero
WY = 14.         # media anchura del tablero (ejes de los cables)
SAG_Z = DECK + 4.

def cache(name, fn):
    return bpy.data.materials.get(name) or fn()

def tower_mat():
    return cache('towerm', lambda: mats.stone('towerm', (0.70, 0.69, 0.66), scale=.08, rough=.7))

def steel_paint():
    def mk():
        return pbr('steelp', (0.42, 0.45, 0.48), .45, metal=.3, coat=.2)
    return cache('steelp', mk)

def cable_z(x):
    ax = abs(x)
    if ax <= HALF: return SAG_Z + (TOP - SAG_Z)*(ax/HALF)**2
    t = (ax-HALF)/SIDE                              # vano lateral: de la torre al anclaje con algo de flecha
    return TOP + (22 - TOP)*t - 30*math.sin(math.pi*t)

def tension_mat(name, base, glow_col, axis='X', invert=False):
    """material con un frente de brillo que avanza por |coordenada| según el valor 'front' (animable)"""
    m, N, L = nodes_mat(name); p = N['Principled BSDF']
    if isinstance(base, tuple):
        p.inputs['Base Color'].default_value = (*base, 1); p.inputs['Metallic'].default_value = .6; p.inputs['Roughness'].default_value = .35
    tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sp.inputs[0])
    ab = N.new('ShaderNodeMath'); ab.operation = 'ABSOLUTE'; L.new(sp.outputs[axis], ab.inputs[0])
    fr = N.new('ShaderNodeValue'); fr.name = 'front'; fr.outputs[0].default_value = -1e5
    if invert:   # el frente avanza desde valores altos hacia bajos (p. ej. de arriba abajo)
        d = N.new('ShaderNodeMath'); d.operation = 'SUBTRACT'; L.new(ab.outputs[0], d.inputs[0]); L.new(fr.outputs[0], d.inputs[1])
    else:
        d = N.new('ShaderNodeMath'); d.operation = 'SUBTRACT'; L.new(fr.outputs[0], d.inputs[0]); L.new(ab.outputs[0], d.inputs[1])
    sm = N.new('ShaderNodeMapRange'); sm.inputs['From Min'].default_value = 0; sm.inputs['From Max'].default_value = 25; L.new(d.outputs[0], sm.inputs['Value'])
    st = N.new('ShaderNodeValue'); st.name = 'gain'; st.outputs[0].default_value = 0.
    mul = N.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; L.new(sm.outputs[0], mul.inputs[0]); L.new(st.outputs[0], mul.inputs[1])
    p.inputs['Emission Color'].default_value = (*glow_col, 1); L.new(mul.outputs[0], p.inputs['Emission Strength'])
    return m

def anim_front(m, keys, gain_keys=None):
    fr = m.node_tree.nodes['front'].outputs[0]
    for f, v in keys:
        fr.default_value = v; fr.keyframe_insert('default_value', frame=f)
    if gain_keys:
        g = m.node_tree.nodes['gain'].outputs[0]
        for f, v in gain_keys:
            g.default_value = v; g.keyframe_insert('default_value', frame=f)

def boxes_mesh(name, boxes, mat):
    """muchas cajas orientadas en una sola malla. boxes: (p0, p1, w, h) = segmento de p0 a p1 con sección w×h"""
    bm = bmesh.new()
    for p0, p1, w, h in boxes:
        p0 = Vector(p0); p1 = Vector(p1); d = p1-p0; L_ = d.length
        if L_ < 1e-4: continue
        q = d.to_track_quat('Z', 'Y')
        M = Matrix.Translation((p0+p1)/2) @ q.to_matrix().to_4x4() @ Matrix.Diagonal((w, h, L_, 1.))
        bmesh.ops.create_cube(bm, size=1., matrix=M)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me)); me.materials.append(mat)
    return o

def cable_curve(name, pts, r, mat):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 3
    sp = cu.splines.new('POLY'); sp.points.add(len(pts)-1)
    for i, p in enumerate(pts): sp.points[i].co = (*p, 1)
    o = link(bpy.data.objects.new(name, cu)); cu.materials.append(mat)
    return o

def towers(xs=(-HALF, HALF), mat=None, top=TOP):
    m = mat or tower_mat(); out = []
    for x in xs:
        legs = []
        for sgn in (-1, 1):
            # pata troncopiramidal
            bm = bmesh.new()
            v = []
            for z, w, d in ((-5, 12, 16), (top, 7, 9.5)):
                for yy, xx in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                    v.append(bm.verts.new((x + xx*d/2, sgn*WY + yy*w/2, z)))
            for f in ((0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)):
                bm.faces.new([v[i] for i in f])
            me = bpy.data.meshes.new('leg'); bm.to_mesh(me); bm.free()
            o = link(bpy.data.objects.new('leg', me)); me.materials.append(m); legs.append(o)
            # silla del cable en lo alto
            s = prim('cube', (x, sgn*WY, top+2.5), (5, 3.5, 2.5), mat=steel_paint(), name='saddle'); out.append(s)
        for z, hh in ((DECK-8, 6), (120, 5), (175, 5), (top-6, 7)):
            b = prim('cube', (x, 0, z), (4.0, WY, hh/2), mat=m, name='portal'); out.append(b)
        out += legs
    return out

def deck(x0=-HALF-SIDE, x1=HALF+SIDE, mat=None, panel=15., name='deck'):
    """tablero: losa, barandillas y celosía lateral (cajas en una malla)"""
    st = mat or steel_paint()
    L_ = x1-x0; cx = (x0+x1)/2
    road = prim('cube', (cx, 0, DECK+.3), (L_/2, WY+1, .5), mat=asphalt(), name='road')
    out = [road]
    bx = []
    n = int(L_/panel)
    for sgn in (-1, 1):
        y = sgn*(WY+.6)
        bx.append(((x0, y, DECK), (x1, y, DECK), 1.0, .9))               # cordón superior
        bx.append(((x0, y, DECK-7.6), (x1, y, DECK-7.6), 1.0, .9))       # cordón inferior
        for i in range(n+1):
            x = x0 + i*panel
            bx.append(((x, y, DECK-7.6), (x, y, DECK), .6, .6))
            if i < n:
                bx.append(((x, y, DECK-7.6), (x+panel, y, DECK), .45, .45) if i % 2 == 0 else ((x, y, DECK), (x+panel, y, DECK-7.6), .45, .45))
        bx.append(((x0, sgn*(WY+1.2), DECK+1.3), (x1, sgn*(WY+1.2), DECK+1.3), .15, .15))   # barandilla
    # vigas transversales inferiores
    for i in range(0, n+1, 2):
        x = x0 + i*panel
        bx.append(((x, -WY-.6, DECK-7.6), (x, WY+.6, DECK-7.6), .5, .5))
    out.append(boxes_mesh(name+'_truss', bx, st))
    return out

def asphalt():
    def mk():
        m, N, L = nodes_mat('asphalt'); p = N['Principled BSDF']
        tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sp.inputs[0])
        # líneas de carril: |y| cerca de 0, 7 (discontinuas en x)
        ab = N.new('ShaderNodeMath'); ab.operation = 'ABSOLUTE'; L.new(sp.outputs['Y'], ab.inputs[0])
        md = N.new('ShaderNodeMath'); md.operation = 'PINGPONG'; md.inputs[1].default_value = 3.5; L.new(ab.outputs[0], md.inputs[0])
        ln = N.new('ShaderNodeMath'); ln.operation = 'LESS_THAN'; ln.inputs[1].default_value = .12; L.new(md.outputs[0], ln.inputs[0])
        dx = N.new('ShaderNodeMath'); dx.operation = 'PINGPONG'; dx.inputs[1].default_value = 6.; L.new(sp.outputs['X'], dx.inputs[0])
        dd = N.new('ShaderNodeMath'); dd.operation = 'LESS_THAN'; dd.inputs[1].default_value = 3.; L.new(dx.outputs[0], dd.inputs[0])
        mm = N.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'; L.new(ln.outputs[0], mm.inputs[0]); L.new(dd.outputs[0], mm.inputs[1])
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(mm.outputs[0], mx.inputs[0])
        mx.inputs[6].default_value = (.045, .045, .05, 1); mx.inputs[7].default_value = (.8, .78, .7, 1)
        L.new(mx.outputs[2], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .8
        return m
    return cache('asphalt', mk)

def main_cables(mat, x0=-HALF-SIDE, x1=HALF+SIDE, r=.46, step=8.):
    out = []
    for sgn in (-1, 1):
        pts = []
        x = x0
        while x <= x1+.1:
            pts.append((x, sgn*WY, cable_z(x)+.5)); x += step
        out.append(cable_curve(f'main{sgn}', pts, r, mat))
    return out

def hangers(mat, x0=-HALF-SIDE+20, x1=HALF+SIDE-20, pitch=15.2, r=.12):
    bx = []
    x = -HALF + pitch/2
    xs = []
    while x < HALF: xs.append(x); x += pitch
    x = HALF + pitch
    while x < HALF+SIDE-30: xs += [x, -x]; x += pitch
    for x in xs:
        for sgn in (-1, 1):
            zt = cable_z(x)
            if zt - DECK < 1.5: continue
            bx.append(((x, sgn*WY, DECK+.5), (x, sgn*WY, zt), r*2, r*2))
    return boxes_mesh('hangers', bx, mat)

def anchorages(xs=(-HALF-SIDE, HALF+SIDE)):
    m = cache('anchm', lambda: mats.stone('anchm', (0.55, 0.54, 0.5), scale=.15, rough=.85))
    out = []
    for x in xs:
        sgn = 1 if x > 0 else -1
        b = prim('cube', (x + sgn*25, 0, 12), (40, 30, 26), mat=m, name='anch'); out.append(b)
    return out

def water(size=8000.):
    def mk():
        m, N, L = nodes_mat('water'); p = N['Principled BSDF']
        p.inputs['Base Color'].default_value = (.01, .035, .05, 1); p.inputs['Roughness'].default_value = .06
        p.inputs['Specular IOR Level'].default_value = .6
        tc = N.new('ShaderNodeTexCoord')
        n1 = N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = .06; n1.inputs['Detail'].default_value = 6; L.new(tc.outputs['Object'], n1.inputs['Vector'])
        n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = .8; n2.inputs['Detail'].default_value = 4; L.new(tc.outputs['Object'], n2.inputs['Vector'])
        ad = N.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = .5; L.new(n2.outputs['Fac'], ad.inputs[0]); L.new(n1.outputs['Fac'], ad.inputs[2])
        bm = N.new('ShaderNodeBump'); bm.inputs['Strength'].default_value = .25; bm.inputs['Distance'].default_value = .5
        L.new(ad.outputs[0], bm.inputs['Height']); L.new(bm.outputs[0], p.inputs['Normal'])
        return m
    return prim('plane', (0, 0, 0), (size, size, 1), mat=cache('water', mk), name='water')

def cars(n, x0, x1, seed=4, speed=25., nframes=100):
    rnd = random.Random(seed)
    cols = [(.6, .02, .02), (.02, .05, .3), (.8, .8, .8), (.03, .03, .03), (.3, .32, .35)]
    hm = emissive('headl', (1, .95, .85), 20.); tm = emissive('taill', (1, .05, .03), 12.)
    out = []
    for i in range(n):
        lane = rnd.choice((-10.5, -7, -3.5, 3.5, 7, 10.5))
        d = 1 if lane < 0 else -1
        x = rnd.uniform(x0, x1)
        body = prim('cube', (x, lane, DECK+1.3), (2.2, .9, .6), mat=pbr(f'car{i}', rnd.choice(cols), .3, coat=.8), name='car')
        cab = prim('cube', (x-.2*d, lane, DECK+2.0), (1.2, .8, .4), mat=pbr('cwin', (.02, .02, .03), .1, coat=1.), name='cab'); parent(cab, body)
        for sy in (-.6, .6):
            h = prim('cube', (x+2.2*d, lane+sy, DECK+1.3), (.05, .15, .08), mat=hm, name='hl'); parent(h, body)
            t = prim('cube', (x-2.2*d, lane+sy, DECK+1.35), (.05, .15, .08), mat=tm, name='tl'); parent(t, body)
        body.rotation_euler.z = 0 if d > 0 else math.pi
        if d < 0:
            pass
        body.keyframe_insert('location', index=0, frame=1)
        body.location.x = x + d*speed*rnd.uniform(.8, 1.2)*nframes/24; body.keyframe_insert('location', index=0, frame=nframes)
        linear(body); out.append(body)
    return out

def full_bridge(tension=False):
    """puente entero. Devuelve los materiales de tensión de péndolas, cables y torres"""
    hm = tension_mat('hangm', (.5, .52, .55), (1., .55, .2), 'X')
    cm = tension_mat('cablem', (.55, .57, .6), (1., .55, .2), 'X')
    tm = tension_mat('towerglow', None, (.1, .4, 1.), 'Z', invert=True)
    tp = tm.node_tree.nodes['Principled BSDF']
    # la torre conserva el aspecto de hormigón: copiar la textura de piedra encima sería costoso; color liso claro
    tp.inputs['Base Color'].default_value = (.66, .65, .62, 1); tp.inputs['Roughness'].default_value = .75
    towers(mat=tm); deck(); main_cables(cm); hangers(hm); anchorages()
    return hm, cm, tm
