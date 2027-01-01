# Planos del remaster «¿Cómo funciona una pantalla táctil?» (audio original 64,0 s). 1 unidad = 1 cm.
import bpy, math, random
from mathutils import Vector, Matrix, Euler
from lib import *
import lib, mats, assets, sets, hand
from eye import ray, tissue_mat

FPS = 24
SHOTS = [('t01', 0.0, 1.90), ('t02', 1.90, 6.50), ('t03', 6.50, 8.80), ('t04', 8.80, 16.10), ('t05', 16.10, 22.15),
         ('t06', 22.15, 28.85), ('t07', 28.85, 31.85), ('t08', 31.85, 37.30), ('t09', 37.30, 42.30), ('t10', 42.30, 46.90),
         ('t11', 46.90, 50.55), ('t12', 50.55, 59.35), ('t13', 59.35, 64.0)]
REG = {}
def shot(f): REG[f.__name__] = f; return f
def frames_of(name):
    for n, a, b in SHOTS:
        if n == name: return round(b*FPS) - round(a*FPS)
def F(t, name):
    for n, a, b in SHOTS:
        if n == name: return max(1, round((t-a)*FPS)+1)

def cam_move(n, p0, t0, p1, t1, lens=(50, 50), dof=None):
    c = camera(p0, t0, lens[0], dof=dof); c.data.clip_start = .02
    key_cam(c, [(1, p0, t0, lens[0]), (n, p1, t1, lens[1])])
    if dof:
        d = c.data.dof
        for f, p, t in ((1, p0, t0), (n, p1, t1)):
            d.focus_distance = math.dist(p, t); d.keyframe_insert('focus_distance', frame=f)
    return c

# ---------------------------------------------------------------- decorado: mesa, móvil genérico
PW, PH, PT = 7.2, 15.0, .8
def desk(col=(0.10, 0.07, 0.05)):
    prim('plane', (0, 0, 0), (60, 60, 1), mat=mats.wood('desk', (0.06, 0.035, 0.02), (0.16, 0.09, 0.05), scale=.25))

def screen_mat(name='screen', mode='lock', strength=1.6):
    m, N, L = nodes_mat(name); p = N['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord'); sep = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], sep.inputs[0])
    r = mats._ramp(N, [(0, (0.02, 0.05, 0.20)), (.55, (0.25, 0.10, 0.45)), (1, (0.95, 0.45, 0.25))]); L.new(sep.outputs['Y'], r.inputs[0])
    ns = N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 2.5; L.new(tc.outputs['Generated'], ns.inputs['Vector'])
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[0].default_value = .25; L.new(r.outputs[0], mx.inputs[6]); L.new(ns.outputs['Color'], mx.inputs[7])
    em = mx.outputs[2]
    if mode == 'map':
        vo = N.new('ShaderNodeTexVoronoi'); vo.feature = 'DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value = 7
        mp = N.new('ShaderNodeMapping'); L.new(tc.outputs['Generated'], mp.inputs['Vector']); L.new(mp.outputs[0], vo.inputs['Vector'])
        rr = mats._ramp(N, [(0, (1.0, 0.85, 0.45)), (.03, (1.0, 0.85, 0.45)), (.045, (0.45, 0.62, 0.38)), (1, (0.55, 0.72, 0.45))])
        L.new(vo.outputs['Distance'], rr.inputs[0]); em = rr.outputs[0]
        m['mapping'] = mp.name
    L.new(em, p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = strength
    p.inputs['Base Color'].default_value = (0, 0, 0, 1); p.inputs['Roughness'].default_value = .25; p.inputs['Coat Weight'].default_value = .2
    return m

def phone(loc=(0, 0, 0), rz=0., mode='lock', icons=True):
    root = empty('phone', loc)
    body = prim('cube', (0, 0, PT/2), (PW/2, PH/2, PT/2), mat=pbr('alu', (0.12, 0.12, 0.13), .28, metal=1.))
    bv = body.modifiers.new('bev', 'BEVEL'); bv.width = .55; bv.segments = 10; bv.limit_method = 'ANGLE'
    smooth_shade(body)
    blk = prim('cube', (0, 0, PT-.005), (PW/2-.12, PH/2-.12, .01), mat=pbr('bezel', (0.005, 0.005, 0.006), .1, coat=1.))
    bv = blk.modifiers.new('bev', 'BEVEL'); bv.width = .5; bv.segments = 8; bv.limit_method = 'ANGLE'
    scr = prim('plane', (0, 0, PT+.012), (PW/2-.32, PH/2-.32, 1), mat=screen_mat('screen', mode))
    gl = prim('cube', (0, 0, PT+.03), (PW/2-.1, PH/2-.1, .015), mat=glass('phoneglass', (0.9, 0.95, 1.0), .1, .08))
    bv = gl.modifiers.new('bev', 'BEVEL'); bv.width = .5; bv.segments = 8; bv.limit_method = 'ANGLE'
    cam = prim('cyl', (0, PH/2-.75, PT+.02), (.16, .16, .01), mat=pbr('lensdot', (0.0, 0.0, 0.01), .05, coat=1.), vertices=24)
    parts = [body, blk, scr, gl, cam]
    if icons:
        rnd = random.Random(2); cols = [(0.95, .35, .25), (.25, .7, .95), (.35, .85, .4), (.95, .8, .25), (.7, .4, .95), (.95, .5, .7)]
        for i in range(4):
            for j in range(5):
                ic = prim('cube', (-2.4+i*1.6, 3.6-j*1.7, PT+.016), (.55, .55, .004), mat=emissive(f'ic{i}{j}', rnd.choice(cols), 2.2))
                b = ic.modifiers.new('bev', 'BEVEL'); b.width = .18; b.segments = 4; b.limit_method = 'ANGLE'
                parts.append(ic)
        t = text3d('12:00', (0, 5.6, PT+.016), 1.3, emissive('clocktxt', (1, 1, 1), 2.5), rot=(0, 0, 0), extrude=.0)
        parts.append(t)
    for o in parts: o.parent = root
    root.rotation_euler = (0, 0, rz)
    return root

def lights_desk(k=1.):
    world_gradient((0.02, 0.022, 0.03), (0.012, 0.012, 0.016), (0.0, 0.0, 0.0), sun_str=0.)
    light('AREA', (26, 24, 40), 30000*k, (1, .93, .85), 22, target=(0, 0, 0), name='key')
    light('AREA', (-30, -6, 16), 9000*k, (.55, .7, 1.0), 18, target=(0, 0, 3), name='rim')
    light('AREA', (0, -40, 60), 6000*k, (1, .95, .9), 10, target=(0, 0, 0), name='fill')

def place_hand(h, tip_world, f, rot):
    """coloca la mano para que la punta del índice esté en tip_world en el frame f"""
    h.rotation_euler = rot
    bpy.context.view_layer.update()
    R = Euler(rot).to_matrix(); s = h.scale.x
    off = R @ (hand.tip_offset() )
    h.location = Vector(tip_world) - off
    h.keyframe_insert('location', frame=f); h.keyframe_insert('rotation_euler', frame=f)

def hl_disc(loc, col, f_on, r=.32, strength=4., name='hl'):
    d = prim('cyl', loc, (r, r, .004), mat=emissive(name, col, strength), vertices=48)
    kf(d, 'scale', [(1, (0, 0, 0)), (f_on, (0, 0, 0)), (f_on+4, (r, r, .004))])
    return d

def ripple(center, f0, n=3, col=(0.5, .85, 1.0), r1=2.5, name='rip'):
    for i in range(n):
        t = prim('torus', center, (1, 1, 1), mat=emissive(f'{name}m{i}', col, 6), major_radius=1, minor_radius=.02, major_segments=64, minor_segments=6)
        a = f0 + i*6
        kf(t, 'scale', [(1, (0, 0, 0)), (a, (.05, .05, .05)), (a+18, (r1, r1, r1)), (a+19, (0, 0, 0))])
        m = bpy.data.materials[f'{name}m{i}']; em = [nd for nd in m.node_tree.nodes if nd.type == 'EMISSION'][0]
        knode(em.inputs[1], [(a, 8), (a+18, 0)])

POINT_DOWN = (math.radians(180-30), 0, math.radians(10))

# ---------------------------------------------------------------- 1. tu dedo no toca nada
@shot
def t01(n):
    sets.eevee_hq(); desk(); lights_desk()
    phone()
    h = hand.load_hand(19.)
    tip = Vector((.4, -1.5, PT+.05))
    place_hand(h, tip + Vector((0, -1.2, 4.0)), 1, POINT_DOWN)
    place_hand(h, tip, 30, POINT_DOWN)
    place_hand(h, tip + Vector((0, 0, .02)), n, POINT_DOWN)
    ripple(tip + Vector((0, 0, -.01)), 30)
    cam_move(n, (9, -14, 7), (0, -1.5, 1.5), (7, -11, 5), (.3, -1.5, 1.0), (50, 55), dof=(16, 4))

# ---------------------------------------------------------------- 2. no nota la presión: aprietas, y con la uña no pasa nada
@shot
def t02(n):
    sets.eevee_hq(); desk(); lights_desk()
    phone()
    h = hand.load_hand(19.)
    tip = Vector((.4, -1.5, PT+.05))
    place_hand(h, tip, 1, POINT_DOWN)
    place_hand(h, tip + Vector((0, 0, -.03)), 14, POINT_DOWN)
    place_hand(h, tip + Vector((0, 0, 1.5)), F(3.9, 't02'), POINT_DOWN)
    nail = (math.radians(180+25), 0, math.radians(10))
    place_hand(h, tip + Vector((0, 0, 1.2)), F(4.3, 't02'), nail)
    place_hand(h, tip + Vector((0, .25, .02)), F(5.0, 't02'), nail)
    place_hand(h, tip + Vector((0, .25, .02)), n, nail)
    cam_move(n, (11, -6, 3.5), (0, -1.5, 1.2), (10, -4.5, 3.0), (0, -1.5, 1.2), (60, 60), dof=(11.5, 5))

# ---------------------------------------------------------------- 3. tu electricidad: chispas alrededor de la yema
def sparks_around(center, f0, f1, k=22, seed=5, rad=.55):
    rnd = random.Random(seed); m = emissive('arc', (0.45, 0.75, 1.0), 14)
    for i in range(k):
        a = rnd.uniform(0, 2*math.pi); b = a + rnd.uniform(.3, 1.0)
        pts = []
        for j in range(8):
            t = a + (b-a)*j/7; r = rad
            pts.append((center[0]+r*math.cos(t), center[1]+r*math.sin(t), center[2]-.35+.12*math.sin(j*1.7+i)))
        f = rnd.randint(f0, max(f0+1, f1-6))
        o = ray(f'arc{i}', pts, f, f+3, (0.45, 0.75, 1.0), .012, 14)
        o.hide_render = True; o.keyframe_insert('hide_render', frame=1)
        o.hide_render = False; o.keyframe_insert('hide_render', frame=f)
        o.hide_render = True; o.keyframe_insert('hide_render', frame=f+6)

@shot
def t03(n):
    sets.eevee_hq(); desk(); lights_desk(.35)
    phone()
    h = hand.load_hand(19.)
    tip = Vector((.4, -1.5, PT+.6))
    place_hand(h, tip, 1, POINT_DOWN); place_hand(h, tip + Vector((0, 0, -.3)), n, POINT_DOWN)
    sparks_around(tip, F(7.6, 't03'), n)
    cam_move(n, (6, -5, 2.6), (.3, -1.5, 1.3), (4.5, -3.8, 2.1), (.3, -1.5, 1.2), (60, 60), dof=(7.5, 3.5))

# ---------------------------------------------------------------- 4. vista explosionada: cristal / rejilla / pantalla
def grid(nx=8, ny=16, w=PW-.8, h=PH-.8, z=0., row_col=(1.0, .55, .25), col_col=(.3, .65, 1.0), es=1.5, th=.09, name='g'):
    rows, cols = [], []
    rm = pbr(name+'rowm', (0.75, 0.45, 0.25), .3, metal=.6, emit=row_col, es=es)
    cm = pbr(name+'colm', (0.25, 0.45, 0.75), .3, metal=.6, emit=col_col, es=es)
    for j in range(ny):
        y = -h/2 + (j+.5)*h/ny
        rows.append(prim('cube', (0, y, z), (w/2, th/2, .006), mat=rm))
    for i in range(nx):
        x = -w/2 + (i+.5)*w/nx
        cols.append(prim('cube', (x, 0, z+.03), (th/2, h/2, .006), mat=cm))
    return rows, cols, rm, cm

@shot
def t04(n):
    sets.eevee_hq(); world_gradient((0.01, 0.012, 0.02), (0.004, 0.005, 0.01), (0, 0, 0), sun_str=0.)
    light('AREA', (26, 24, 40), 22000, (1, .93, .85), 22, target=(0, 0, 0), name='key')
    light('AREA', (-30, -6, 16), 8000, (.55, .7, 1.0), 18, target=(0, 0, 3), name='rim')
    base = empty('layers', (0, 0, 0))
    body = prim('cube', (0, 0, .4), (PW/2, PH/2, .4), mat=pbr('alu', (0.12, 0.12, 0.13), .28, metal=1.))
    bv = body.modifiers.new('bev', 'BEVEL'); bv.width = .55; bv.segments = 10; bv.limit_method = 'ANGLE'; smooth_shade(body)
    scr = prim('plane', (0, 0, .82), (PW/2-.32, PH/2-.32, 1), mat=screen_mat())
    gr = empty('gridL', (0, 0, .9))
    rows, cols, rm, cm = grid(z=0)
    for o in rows+cols: o.parent = gr
    gl = prim('cube', (0, 0, 1.0), (PW/2-.1, PH/2-.1, .03), mat=glass('phoneglass', (0.9, 0.95, 1.0), .1, .08))
    bv = gl.modifiers.new('bev', 'BEVEL'); bv.width = .5; bv.segments = 8; bv.limit_method = 'ANGLE'
    a, b = F(9.4, 't04'), F(11.0, 't04')
    kf(gr, 'location', [(a, (0, 0, .9)), (b, (0, 0, 3.2))]); kf(gl, 'location', [(a, (0, 0, 1.0)), (b, (0, 0, 5.6))])
    knode(rm.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'], [(1, 0), (a, 0), (b, 1.5)])
    knode(cm.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'], [(1, 0), (a, 0), (b, 1.5)])
    cam_move(n, (13, -15, 16), (0, 0, 1.5), (14, -12, 13), (0, 0, 2.8), (40, 36))

# ---------------------------------------------------------------- 5. cada cruce es un condensador: arcos de campo
def field_arcs(cx, cy, z0, z1, k=7, col=(.7, .9, 1.0), f0=1, name='fa', hi=.55, strength=5):
    out = []
    for i in range(k):
        a = 2*math.pi*i/k
        d = .25
        p0 = Vector((cx + d*math.cos(a), cy, z0)); p1 = Vector((cx, cy + d*math.sin(a) + .001, z1))
        pts = []
        for j in range(13):
            t = j/12; p = p0.lerp(p1, t); p.z += math.sin(math.pi*t)*hi*(1+.3*math.sin(a*3))
            pts.append(tuple(p))
        out.append(ray(f'{name}{i}', pts, f0+i, f0+i+14, col, .008, strength))
    return out

@shot
def t05(n):
    sets.eevee_hq(); world_gradient((0.01, 0.012, 0.02), (0.004, 0.005, 0.01), (0, 0, 0), sun_str=0.)
    light('AREA', (8, 10, 14), 4000, (1, .93, .85), 10, target=(0, 0, 0), name='key')
    rows, cols, rm, cm = grid(nx=8, ny=16, z=0, th=.16, es=2.2)
    sub = prim('plane', (0, 0, -.05), (6, 10, 1), mat=pbr('sub', (0.02, 0.025, 0.035), .65))
    # campo: arcos de las filas a las columnas en varios cruces
    xs = [-PW/2+.4+(i+.5)*(PW-.8)/8 for i in range(8)]; ys = [-PH/2+.4+(j+.5)*(PH-.8)/16 for j in range(16)]
    k = 0
    for i in range(2, 6):
        for j in range(6, 10):
            field_arcs(xs[i], ys[j], .006, .036, 5, f0=F(16.6, 't05')+k, name=f'fa{k}_', hi=.32)
            k += 1
    hl_disc((xs[3], ys[7], .05), (1, .85, .4), F(19.6, 't05'), .32)
    cam_move(n, (xs[3]+3.2, ys[7]-4.2, 2.8), (xs[3], ys[7], 0), (xs[3]+1.6, ys[7]-2.3, 1.4), (xs[3], ys[7], 0), (40, 45))

# ---------------------------------------------------------------- 6. el dedo se lleva parte del campo y la señal cae
@shot
def t06(n):
    sets.eevee_hq(); world_gradient((0.01, 0.012, 0.02), (0.004, 0.005, 0.01), (0, 0, 0), sun_str=0.)
    light('AREA', (8, 10, 14), 5000, (1, .93, .85), 10, target=(0, 0, 0), name='key')
    rows, cols, rm, cm = grid(nx=8, ny=16, z=0, th=.16, es=2.2)
    prim('plane', (0, 0, -.05), (6, 10, 1), mat=pbr('sub', (0.02, 0.025, 0.035), .65))
    gl = prim('cube', (0, 0, .25), (PW/2-.1, PH/2-.1, .03), mat=glass('phoneglass', (0.9, 0.95, 1.0), .1, .08))
    xs = [-PW/2+.4+(i+.5)*(PW-.8)/8 for i in range(8)]; ys = [-PH/2+.4+(j+.5)*(PH-.8)/16 for j in range(16)]
    cx, cy = xs[3], ys[7]
    for i in range(2, 6):
        for j in range(6, 9):
            if (i, j) != (3, 7): field_arcs(xs[i], ys[j], .006, .036, 5, f0=1, name=f'b{i}{j}_', hi=.3)
    # cruce central: el campo se desvía hacia el dedo
    ta = F(24.8, 't06'); tb = F(27.1, 't06')
    stay = field_arcs(cx, cy, .006, .036, 6, f0=1, name='st', hi=.3)
    for o in stay:
        kf(o.data, 'bevel_factor_end', [(ta, 1), (tb, .25)])
    up = []
    for i in range(6):
        a = 2*math.pi*i/6
        pts = [(cx+.25*math.cos(a), cy+.25*math.sin(a)*.3, .01), (cx+.4*math.cos(a), cy+.3*math.sin(a), .25), (cx+.25*math.cos(a), cy+.2*math.sin(a), .7)]
        up.append(ray(f'up{i}', pts, ta, tb, (.45, .8, 1.0), .01, 7))
    h = hand.load_hand(19.)
    tip = Vector((cx, cy, .32))
    place_hand(h, tip + Vector((0, -.6, 5.0)), 1, POINT_DOWN)
    place_hand(h, tip, ta + 6, POINT_DOWN); place_hand(h, tip, n, POINT_DOWN)
    hl_disc((cx, cy, .05), (1, .25, .15), tb-4, .32)
    cam_move(n, (cx+5.0, cy-6.5, 3.4), (cx, cy, .6), (cx+3.6, cy-4.8, 2.6), (cx, cy, .5), (40, 42), dof=(6.0, 6))

# ---------------------------------------------------------------- 7. una billonésima de faradio
@shot
def t07(n):
    sets.eevee_hq(); world_gradient((0.01, 0.012, 0.02), (0.004, 0.005, 0.01), (0, 0, 0), sun_str=0.)
    light('AREA', (8, 10, 14), 4000, (1, .93, .85), 10, target=(0, 0, 0), name='key')
    rows, cols, rm, cm = grid(nx=8, ny=16, z=0, th=.16, es=2.2)
    prim('plane', (0, 0, -.05), (6, 10, 1), mat=pbr('sub', (0.02, 0.025, 0.035), .65))
    xs = [-PW/2+.4+(i+.5)*(PW-.8)/8 for i in range(8)]; ys = [-PH/2+.4+(j+.5)*(PH-.8)/16 for j in range(16)]
    cx, cy = xs[3], ys[7]
    hl = prim('cyl', (cx, cy, .05), (.32, .32, .004), mat=emissive('hl', (1, .25, .15), 3.5), vertices=48)
    field_arcs(cx, cy, .006, .036, 6, f0=1, name='st', hi=.12, strength=3)
    cam_move(n, (cx+.9, cy-1.3, .8), (cx, cy, 0), (cx+.5, cy-.8, .45), (cx, cy, 0), (35, 35), dof=(1.1, 2.5))

# ---------------------------------------------------------------- 8. el chip barre los cruces: ahí está tu dedo
@shot
def t08(n):
    sets.eevee_hq(); world_gradient((0.01, 0.012, 0.02), (0.004, 0.005, 0.01), (0, 0, 0), sun_str=0.)
    light('AREA', (0, -6, 30), 9000, (1, .93, .85), 20, target=(0, 0, 0), name='key')
    rows, cols, rm, cm = grid(nx=8, ny=16, z=0, th=.14, es=.6, name='g')
    prim('plane', (0, 0, -.05), (6, 10, 1), mat=pbr('sub', (0.02, 0.025, 0.035), .65))
    # barrido: cada fila se enciende un instante, muchas veces
    hot = emissive('rowhot', (1.0, .85, .5), 9)
    sweep = prim('cube', (0, 0, .02), ((PW-.8)/2, .1, .01), mat=hot)
    period = 10
    keys = []
    for f in range(1, n+1, period):
        keys += [(f, (0, -(PH-.8)/2, .02)), (f+period-1, (0, (PH-.8)/2, .02))]
    kf(sweep, 'location', keys, interp='LINEAR')
    xs = [-PW/2+.4+(i+.5)*(PW-.8)/8 for i in range(8)]; ys = [-PH/2+.4+(j+.5)*(PH-.8)/16 for j in range(16)]
    hl_disc((xs[3], ys[7], .05), (1, .25, .15), F(35.3, 't08'), .3)
    cam_move(n, (.6, -1.5, 19), (0, 0, 0), (.4, -.8, 17), (0, 0, 0), (45, 45))

# ---------------------------------------------------------------- 9. varios dedos a la vez: zoom con dos
@shot
def t09(n):
    sets.eevee_hq(); desk(); lights_desk()
    ph = phone(mode='map', icons=False)
    m = bpy.data.materials['screen']; mp = m.node_tree.nodes[m['mapping']]
    a, b = F(40.7, 't09'), F(42.1, 't09')
    for f, s in ((1, 1.0), (a, 1.0), (b, .45), (n, .42)):
        mp.inputs['Scale'].default_value = (s, s, s); mp.inputs['Location'].default_value = ((1-s)/2, (1-s)/2, 0)
        mp.inputs['Scale'].keyframe_insert('default_value', frame=f); mp.inputs['Location'].keyframe_insert('default_value', frame=f)
    # dos toques (puntos de luz) que se separan
    for k, sgn in enumerate((-1, 1)):
        d = prim('cyl', (0, 0, PT+.06), (.45, .45, .01), mat=emissive(f'tch{k}', (.5, .85, 1.0), 3), vertices=48)
        kf(d, 'location', [(1, (sgn*.3, -sgn*.5, PT+.06)), (F(39.5, 't09'), (sgn*.3, -sgn*.5, PT+.06)), (b, (sgn*1.6, -sgn*2.6, PT+.06)), (n, (sgn*1.65, -sgn*2.7, PT+.06))])
        kf(d, 'scale', [(1, (0, 0, 0)), (F(38.2, 't09'), (0, 0, 0)), (F(38.5, 't09'), (.45, .45, .01))])
    cam_move(n, (0, -9, 22), (0, 0, 0), (0, -7, 19), (0, .2, 0), (35, 38))

# ---------------------------------------------------------------- 10. con guantes no funciona
def wool_mat():
    m, N, L = nodes_mat('wool'); p = N['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord')
    w = N.new('ShaderNodeTexWave'); w.wave_type = 'BANDS'; w.bands_direction = 'X'; w.inputs['Scale'].default_value = 3; w.inputs['Distortion'].default_value = 6; w.inputs['Detail'].default_value = 4
    L.new(tc.outputs['Object'], w.inputs['Vector'])
    ns = N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 40; ns.inputs['Detail'].default_value = 10; L.new(tc.outputs['Object'], ns.inputs['Vector'])
    r = mats._ramp(N, [(0, (0.35, 0.05, 0.06)), (1, (0.62, 0.12, 0.10))]); L.new(w.outputs['Fac'], r.inputs[0]); L.new(r.outputs[0], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = .95
    try: p.inputs['Sheen Weight'].default_value = 1.; p.inputs['Sheen Roughness'].default_value = .5
    except Exception: pass
    mx = N.new('ShaderNodeMath'); mx.operation = 'ADD'; L.new(w.outputs['Fac'], mx.inputs[0]); L.new(ns.outputs['Fac'], mx.inputs[1])
    mats._bump(N, L, p, mx.outputs[0], .8)
    return m

@shot
def t10(n):
    sets.eevee_hq(); desk(); lights_desk()
    phone()
    h = hand.load_hand(19., glove=wool_mat())
    tip = Vector((.4, -1.5, PT+.25))
    place_hand(h, tip + Vector((0, -1, 3.5)), 1, POINT_DOWN)
    place_hand(h, tip, F(44.3, 't10'), POINT_DOWN)
    place_hand(h, tip + Vector((0, 0, -.02)), n, POINT_DOWN)
    cam_move(n, (9, -10, 5), (.3, -1.5, 1.4), (7.5, -8, 4), (.3, -1.5, 1.1), (55, 58), dof=(12.5, 4.5))

# ---------------------------------------------------------------- 11. gotas de agua: toques fantasma
@shot
def t11(n):
    sets.eevee_hq(); desk(); lights_desk()
    phone()
    rnd = random.Random(8); wm = glass('drop', (0.95, 0.98, 1.0), .25, .01)
    for i in range(14):
        x, y = rnd.uniform(-2.8, 2.8), rnd.uniform(-6.5, 6.5); r = rnd.uniform(.12, .32)
        d = prim('sphere', (x, y, PT+.05), (r, r, r*.45), mat=wm, segments=24, ring_count=12); smooth_shade(d)
        if i < 6:
            g = prim('cyl', (x, y, PT+.035), (1, 1, 1), mat=emissive(f'ghost{i}', (1, .3, .2), 5), vertices=32)
            R0 = (r*1.6, r*1.6, .004); Z = (0, 0, 0)
            keys = [(1, Z)]
            f = rnd.randint(6, 20)
            while f < n-4:
                keys += [(f, Z), (f+2, R0), (f+5, Z)]; f += rnd.randint(10, 22)
            kf(g, 'scale', keys, interp='CONSTANT')
    cam_move(n, (6, -12, 9), (0, -1, 0.8), (4.5, -9.5, 7), (0, -.5, .8), (50, 55), dof=(14, 5))

def sausage(length=13.):
    r = assets.load('sausages', width=14.0)
    keep = None
    for o in list(r.children_recursive):
        if o.type == 'MESH' and '.004' in o.name: keep = o
    for o in list(r.children_recursive):
        if o.type == 'MESH' and o is not keep: bpy.data.objects.remove(o)
    bpy.context.view_layer.update()
    bb = [keep.matrix_world @ Vector(c) for c in keep.bound_box]
    c = sum(bb, Vector())/8; L = max(max(v[i] for v in bb)-min(v[i] for v in bb) for i in range(3))
    root = empty('sausage')
    mw = keep.matrix_world.copy(); keep.parent = root; keep.matrix_parent_inverse = Matrix.Identity(4)
    k = length/L
    keep.matrix_world = Matrix.Diagonal((k, k, k, 1)) @ Matrix.Translation(-c) @ mw
    return root

# ---------------------------------------------------------------- 12. Corea del Sur, invierno: una salchicha desbloquea el móvil
@shot
def t12(n):
    sets.eevee_hq()
    world_gradient((0.03, 0.04, 0.07), (0.05, 0.06, 0.09), (0.02, 0.02, 0.03), sun_str=0.)
    snow_m = pbr('snowg', (0.85, 0.88, 0.95), .7)
    g = prim('plane', (0, 0, -.02), (80, 80, 1), mat=snow_m)
    bn = assets.load('bench', width=160, loc=(0, 30, 0))
    ph = phone(loc=(0, 0, 0));
    s = sausage(13.)
    tip = Vector((.4, -1.0, PT+.15))
    a, b = F(55.0, 't12'), F(56.4, 't12')
    s.rotation_euler = (math.radians(65), 0, math.radians(15))
    kf(s, 'location', [(1, (2, -16, 9)), (a, (1.2, -9, 4)), (b, (.6, -6.4, 2.2)), (n, (.6, -6.4, 2.2))])
    # pantalla: se enciende al tocar
    scr = bpy.data.materials['screen'].node_tree.nodes['Principled BSDF']
    knode(scr.inputs['Emission Strength'], [(1, .25), (b, .25), (b+3, 1.8)])
    ripple(tip, b, col=(.6, .9, 1.0))
    snow(500, (-25, -30, 0), (25, 15, 25), size=.12, mat=emissive('snowf', (.9, .95, 1.0), 1.2), seed=3)
    for o in bpy.data.objects:
        if o.name.startswith('snow') and o.type == 'MESH':
            kf(o, 'location', [(1, o.location.copy()), (n, o.location + Vector((1.5, 0, -6)))], interp='LINEAR')
    light('AREA', (20, -30, 35), 25000, (.75, .85, 1.0), 40, target=(0, 0, 0), name='moon')
    light('POINT', (0, -4, 10), 900, (1, .8, .55), 2, name='lamp')
    cam_move(n, (12, -26, 14), (0, -3, 1), (8, -18, 9), (0, -2, 1), (45, 48), dof=(21, 5))

# ---------------------------------------------------------------- 13. cierre
@shot
def t13(n):
    sets.eevee_hq(); desk(); lights_desk(.6)
    phone()
    cam_move(n, (3, -12, 8), (0, 0, .8), (2, -10, 7), (0, 0, .8), (45, 45), dof=(3, 1.2))
