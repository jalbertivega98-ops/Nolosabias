# Planos del remaster «¿Cómo flota un tren maglev?» (audio original 54,5 s). Metros; el tren avanza por +X.
import bpy, math, random
from mathutils import Vector, Matrix, Euler
from lib import *
import lib, mats, assets, sets
from eye import ray
import maglev as mg

FPS = 24
SHOTS = [('m01', 0.0, 3.0), ('m02', 3.0, 4.65), ('m03', 4.65, 9.4), ('m04', 9.4, 14.6), ('m05', 14.6, 17.0),
         ('m06', 17.0, 23.5), ('m07', 23.5, 27.0), ('m08', 27.0, 34.5), ('m09', 34.5, 38.05), ('m10', 38.05, 42.45),
         ('m11', 42.45, 47.6), ('m12', 47.6, 50.15), ('m13', 50.15, 54.549)]
REG = {}
def shot(f): REG[f.__name__] = f; return f
def frames_of(name):
    for n, a, b in SHOTS:
        if n == name: return round(b*FPS) - round(a*FPS)
def F(t, name):
    for n, a, b in SHOTS:
        if n == name: return max(1, round((t-a)*FPS)+1)

def cam_move(n, p0=None, t0=None, p1=None, t1=None, lens=(50, 50), dof=None, keys=None, lin=False):
    ks = keys or [(1, p0, t0, lens[0]), (n, p1, t1, lens[1])]
    c = camera(ks[0][1], ks[0][2], ks[0][3], dof=dof); c.data.clip_start = .02; c.data.clip_end = 6000
    key_cam(c, ks)
    if lin: linear(c)
    if dof:
        d = c.data.dof
        for f, p, t, _ in ks:
            d.focus_distance = math.dist(p, t); d.keyframe_insert('focus_distance', frame=f)
        if lin: linear(c.data)
    return c

def phys_sky(elev=12., rot=200., strength=.1, sun_e=4.):
    w = bpy.context.scene.world; N = w.node_tree.nodes; L = w.node_tree.links
    bg = N['Background']
    sk = N.new('ShaderNodeTexSky'); sk.sky_type = 'MULTIPLE_SCATTERING'
    sk.sun_elevation = math.radians(elev); sk.sun_rotation = math.radians(rot)
    L.new(sk.outputs['Color'], bg.inputs['Color']); bg.inputs['Strength'].default_value = strength
    e = math.radians(elev); r = math.radians(rot)
    d = Vector((math.sin(r)*math.cos(e), -math.cos(r)*math.cos(e), math.sin(e)))
    warm = max(0, min(1, (14-elev)/14))
    sun = light('SUN', (0, 0, 10), sun_e*(1-.5*warm), (1, .95-.3*warm, .88-.5*warm), .6, name='sun', shadow=True)
    sun.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    return sk, sun

def moving(o, x0, x1, n, f0=1):
    o.location.x = x0; o.keyframe_insert('location', index=0, frame=f0)
    o.location.x = x1; o.keyframe_insert('location', index=0, frame=n)
    linear(o)

def landscape(length=1400., x0=-200., mountains=True, n_trees=260, seed=3):
    mg.ground()
    mg.trees(n_trees, (x0, x0+length), (-160, 160), seed=seed)
    if mountains:
        for i, (x, y, w, rz) in enumerate(((x0+200, 900, 1300, 0.), (x0+900, 1100, 1600, 1.2), (x0+1500, 950, 1200, 2.5), (x0+500, -1200, 1500, .7))):
            m = assets.load('mountains_rg', width=w, loc=(x, y, -40), rot_z=rz)

def studio_dark(key=600.):
    lib.world_gradient((0.004, 0.007, 0.016), (0.008, 0.012, 0.025), (0.0, 0.0, 0.0), sun_str=0.)

def pole_mat(name, col):
    m = bpy.data.materials.get(name)
    if m: return m
    return pbr(name, col, .35, coat=.6)

def bar_magnet(name, loc, L=1.0, T=.26, rz=0.):
    """imán de barra: mitad roja (N), mitad azul (S), letras grabadas; N hacia +X local"""
    root = empty(name, (0, 0, 0))
    r = prim('cube', (L/4, 0, 0), (L/4, T/2, T/2), mat=pole_mat('poleN', (0.65, 0.03, 0.02)), name=name+'N'); bevel(r, .03, 3); parent(r, root)
    b = prim('cube', (-L/4, 0, 0), (L/4, T/2, T/2), mat=pole_mat('poleS', (0.02, 0.12, 0.5)), name=name+'S'); bevel(b, .03, 3); parent(b, root)
    wm = bpy.data.materials.get('letw') or pbr('letw', (.95, .95, .95), .4)
    for ch, x in (('N', L*.36), ('S', -L*.36)):
        t = text3d(ch, (x, 0, T/2+.001), .18, mat=wm, rot=(0, 0, math.pi/2), extrude=.004); t.data.align_y = 'CENTER'; parent(t, root)
    root.location = loc; root.rotation_euler = (0, 0, rz)
    return root

def glow_mat(name, col, s=6.):
    return bpy.data.materials.get(name) or emissive(name, col, s)

# ---------------------------------------------------------------- 1. Gancho: tren a toda velocidad sobre la viga
@shot
def m01(n):
    sets.eevee_hq(); phys_sky(9, 235, sun_e=4.5)
    mg.tbeam(1600, -300); landscape(1600, -300)
    tr, body = mg.train(length=40)
    v = 60.  # m/s aparente
    moving(tr, 0, v*n/FPS, n)
    # cámara que viaja con el tren: empieza por delante, abajo a la izquierda, y el tren la adelanta
    def P(f, dx, y, z): return Vector((v*(f-1)/FPS + dx, y, z))
    ks = [(1, tuple(P(1, 62, -13, 2.2)), tuple(P(1, 22, 0, 1.4)), 26), (n, tuple(P(n, 18, -12, 1.2)), tuple(P(n, 2, 0, 1.4)), 24)]
    c = cam_move(n, keys=ks, lin=True)

# ---------------------------------------------------------------- 2. El hueco: ni una rueda
@shot
def m02(n):
    sets.eevee_hq(); phys_sky(4, 90, sun_e=5.)          # sol bajo detrás del tren (hacia -X)
    mg.tbeam(900, -600, pillars=25); landscape(900, -600, n_trees=140)
    tr, body = mg.train(length=40)
    v = 22.
    moving(tr, -75, -40, n)
    cam_move(n, (0, -.7, .15), (-40, 0, .4), (0, -.75, .18), (-40, 0, .45), (62, 66))
    bl = light('AREA', (-90, 0, .12), 20000, (1, .78, .5), 3, target=(0, 0, .12), name='gapbk')

# ---------------------------------------------------------------- 3. Imanes de barra: se repelen / se atraen
@shot
def m03(n):
    sets.eevee_hq(); studio_dark()
    lib.studio_env(.9, .2, .02, 1.)
    tab = prim('cube', (0, 0, -.1), (6, 4, .1), mat=mats.wood('table', dark=(0.05, 0.025, 0.012), light=(0.16, 0.08, 0.035), scale=1.5, coat=.08));
    light('AREA', (2.5, -3, 4), 900, (1, .95, .88), 3, target=(0, 0, 0), name='key', shadow=True)
    light('AREA', (-3, 3, 2.5), 500, (.6, .75, 1.), 2.5, target=(0, 0, 0), name='rim')
    f_rep0, f_rep1 = F(6.5, 'm03'), F(7.4, 'm03')
    f_flip0, f_flip1 = F(7.7, 'm03'), F(8.2, 'm03'); f_snap = F(8.6, 'm03')
    A = bar_magnet('magA', (-.6, 0, .13), rz=0.)           # N hacia +X (derecha)
    B = bar_magnet('magB', (1.3, 0, .13), rz=math.pi)      # N hacia -X: N frente a N
    kf(B, 'location', [(1, (1.3, 0, .13)), (f_rep0, (.58, 0, .13)), (f_rep0+5, (1.25, 0, .13)), (f_flip0, (1.2, 0, .13))])
    kf(B, 'rotation_euler', [(1, (0, 0, math.pi)), (f_flip0, (0, 0, math.pi)), (f_flip1, (0, 0, 0))])
    kf(B, 'location', [(f_flip1, (1.2, 0, .13)), (f_snap, (.4, 0, .13))])
    rep_col = (1., .35, .25)
    for face, sx, nm in ((-.1, 1, 'frA'), (.58-.5, -1, 'frB')):
        for k in range(9):
            ph = math.pi*k/8
            pts = []
            for i in range(9):
                u_ = i/8*1.4
                r = .2*u_**1.4
                pts.append((face + sx*.09*u_, r*math.cos(ph), .13 + r*math.sin(ph)*.9))
            ray(f'{nm}{k}', pts, f_rep0-3, f_rep0+3, rep_col, .004, 7)
    for o in [o for o in bpy.data.objects if o.name.startswith('fr')]:
        kf(o, 'scale', [(1, (1, 1, 1)), (f_rep0+7, (1, 1, 1)), (f_rep0+11, (0, 0, 0))])
    att = emissive('attm', (.4, .8, 1.), 0.)
    cam_move(n, (1.7, -2.0, 1.15), (0.25, 0, .12), (1.45, -1.8, .95), (0.1, 0, .12), (30, 32), dof=(2.5, 3.5))

def section_faces(body, L2):
    me = body.data; me.materials.append(pbr('shell', (.55, .56, .58), .5))
    for p in me.polygons:
        if p.center.x > L2-.005 and p.normal.x > .5: p.material_index = 1
    # interior de la cabina (hueco oscuro dentro de la carcasa) y suelo
    prof = mg.body_profile(n=48, w=mg.BODY_W-.09, z0=mg.BODY_Z0+.35, z1=mg.BODY_Z1-.09)
    V = [(L2+.004, y, z) for y, z in prof]; V.append((L2+.004, 0, (mg.BODY_Z0+mg.BODY_Z1)/2))
    c = len(V)-1; Fc = [(i, (i+1) % (c), c) for i in range(c)]
    cab = mesh_obj('cabin', V, Fc, sec_mat(), smooth=False); parent(cab, body)
    fl = mg.box((L2+.006, 0, mg.BODY_Z0+.42), (.002, mg.BODY_W-.15, .05), mat=pbr('floorc', (.3, .3, .32), .6), name='floorc'); parent(fl, body)
    for sy in (-1.05, -.55, .55, 1.05):
        st = mg.box((L2+.007, sy, mg.BODY_Z0+.85), (.002, .2, .35), mat=pbr('seatc', (.08, .12, .3), .7), name='seatc'); parent(st, body)
    for m in body.modifiers:
        if m.type == 'SUBSURF': body.modifiers.remove(m)
    bev = body.modifiers.new('b', 'BEVEL'); bev.width = .03; bev.segments = 2; bev.limit_method = 'ANGLE'

def sec_mat():
    return bpy.data.materials.get('secm') or pbr('secm', (0.12, 0.13, 0.15), .6)

# ---------------------------------------------------------------- 4. Sección: el tren abraza la viga y los electroimanes tiran hacia arriba
def section_scene(n, lift_keys=None, glow_keys=None, cam=None, gap_close=None):
    sets.eevee_hq(); studio_dark()
    lib.studio_env(.7, .12, .01, .9)
    root = empty('S')
    beam = mg.tbeam(3, -3, pillars=0)
    tr, body = mg.train(length=3, nose=0.01, tail=False)
    for c in list(tr.children): c.location.x -= 1.5
    section_faces(body, 1.5)
    body.location.x -= 1.5
    gm = bpy.data.materials.get('emglow') or emissive('emglow', (.1, .45, 1.), 0.)
    coils = mg.magnets_row(tr, 6, glow=gm)
    if glow_keys:
        em = gm.node_tree.nodes.get('Emission')
        sock = em.inputs['Strength'] if em else None
        if sock: knode(sock, glow_keys)
    if lift_keys:
        kf(tr, 'location', [(f, (0, 0, z)) for f, z in lift_keys])
    key = light('AREA', (6, -5, 4), 350, (1, .95, .9), 4, target=(0, 0, 0), name='key', shadow=True)
    light('AREA', (-4, 4, 1), 500, (.5, .7, 1.), 3, target=(0, 0, -.5), name='rim')
    return tr, coils

@shot
def m04(n):
    up0, up1 = F(12.2, 'm04'), F(13.2, 'm04')
    tr, coils = section_scene(n, lift_keys=[(1, -.12), (up0, -.12), (up1, 0.)], glow_keys=[(1, 0.), (F(11.9, 'm04'), 0.), (F(12.3, 'm04'), 4.)])
    # flechas de fuerza hacia arriba (aparecen con el brillo)
    am = bpy.data.materials.get('arrowb') or emissive('arrowb', (.3, .7, 1.), 8.)
    for sgn in (-1, 1):
        a = lib.arrow(f'ar{sgn}', .5, am, rad=.05, head=.15, headr=.11)
        a.location = (-.2, sgn*1.2, -.2); a.rotation_euler = (math.pi, 0, 0)
        kf(a, 'scale', [(1, (0, 0, 0)), (F(12.0, 'm04'), (0, 0, 0)), (F(12.5, 'm04'), (1, 1, 1))])
    cam_move(n, keys=[(1, (10, -2.5, 2.8), (0, 0, .9), 30), (F(11.5, 'm04'), (7.5, -1.6, .4), (0, -.9, -.4), 32), (n, (5.5, -1.3, -.1), (0, -1.1, -.55), 40)])

# ---------------------------------------------------------------- 5. Si se acercan demasiado: ¡clac!
@shot
def m05(n):
    snap = F(16.15, 'm05')
    tr, coils = section_scene(n, lift_keys=[(1, 0.), (F(15.2, 'm05'), 0.01), (snap-3, .03), (snap, .06)], glow_keys=[(1, 4.), (snap-1, 8.), (snap+1, 0.)])
    # destello rojo del golpe
    rm = emissive('clac', (1., .15, .08), 0.)
    for sgn in (-1, 1):
        p = prim('cube', (-.1, sgn*1.2, -.607), (3, .24, .004), mat=rm, name='clacln'); p.visible_shadow = False
    knode(rm.node_tree.nodes['Emission'].inputs['Strength'], [(1, 0.), (snap-1, 0.), (snap, 40.), (snap+10, 3.)])
    c = cam_move(n, keys=[(1, (3.4, -2.9, -.35), (0, -1.2, -.62), 45), (snap, (2.6, -2.3, -.5), (0, -1.2, -.62), 60), (n, (2.5, -2.2, -.52), (0, -1.2, -.62), 62)])
    # sacudida de cámara
    for k in range(6):
        f = snap + k
        c.location.z = -.5 + (.03 if k % 2 == 0 else -.03)*(1-k/6); c.keyframe_insert('location', index=2, frame=f)

# ---------------------------------------------------------------- 6. Sensores: miden el hueco y lo mantienen en 1 cm
@shot
def m06(n):
    sets.eevee_hq(); studio_dark(); lib.studio_env(.7, .12, .01, .9)
    mg.tbeam(4, -4, pillars=0)
    tr, body = mg.train(length=4, nose=.01, tail=False)
    for c in list(tr.children): c.location.x -= 2
    section_faces(body, 2.)
    body.location.x -= 2
    gm = emissive('emglow', (.1, .45, 1.), 4.)
    mg.magnets_row(tr, 8, glow=gm)
    # hueco que oscila y se amortigua
    ks = []
    for f in range(1, n+1, 2):
        t = (f-1)/FPS
        ks.append((f, (0, 0, .045*math.exp(-t*.7)*math.sin(t*7.))))
    kf(tr, 'location', ks, interp='LINEAR')
    # sensor (caja pequeña) y pulsos que suben al raíl
    sm = pbr('sensor', (.05, .05, .06), .3)
    pm = emissive('pulse', (.4, 1., .6), 10.)
    for sgn in (-1, 1):
        s = prim('cube', (-.6, sgn*1.2, -.63), (.08, .06, .02), mat=sm, name='sensor'); parent(s, tr)
        for k in range(14):
            f0 = 1 + k*11
            d = prim('cyl', (-.6, sgn*1.2, -.615), (.05, .05, .002), mat=pm, name='pls', vertices=24); d.visible_shadow = False
            parent(d, tr)
            d.scale = (0, 0, 0); d.keyframe_insert('scale', frame=max(1, f0-1))
            d.scale = (.04, .04, .002); d.keyframe_insert('scale', frame=f0)
            d.scale = (.9, .9, .002); d.keyframe_insert('scale', frame=f0+8)
            d.scale = (0, 0, 0); d.keyframe_insert('scale', frame=f0+9)
    light('AREA', (6, -5, 4), 350, (1, .95, .9), 4, target=(0, 0, 0), name='key', shadow=True)
    light('AREA', (-4, 4, 1), 500, (.5, .7, 1.), 3, target=(0, 0, -.5), name='rim')
    cam_move(n, (4.6, -1.7, -.15), (0, -1.1, -.6), (4.0, -1.5, -.3), (0, -1.15, -.6), (42, 48))

# ---------------------------------------------------------------- 7. La vía está llena de bobinas
def coil_mats(pattern_keys=None):
    """materiales N (rojo) y S (azul) cuya intensidad se anima para hacer correr los polos"""
    return None

@shot
def m07(n):
    sets.eevee_hq(); phys_sky(8, 235, sun_e=3.5)
    mg.tbeam(500, -100, pillars=25); landscape(500, -100, n_trees=120, mountains=True)
    cm = mats.metal('coilcu', (0.95, 0.5, 0.28), rough=.3, brushed=1.)
    mg.coil_strip(-20, 120, pitch=.5, y=1.2, z=-.612, mats_fn=lambda i: cm)
    light('AREA', (20, -3, -2), 300, (1, .8, .6), 6, target=(30, -1.2, -.6), name='fill')
    cam_move(n, (-1, -2.4, -1.15), (25, -1.0, -.62), (6, -2.3, -1.1), (32, -1.0, -.62), (28, 32))

# ---------------------------------------------------------------- 8. Los polos corren por la vía y arrastran al tren
@shot
def m08(n):
    sets.eevee_hq(); studio_dark()
    lib.studio_env(.5, .08, .01, .8)
    mg.tbeam(120, -40, pillars=0)
    tr, body = mg.train(length=30, nose=8)
    pitch = .6
    # cada bobina con su material animado: onda que avanza a la velocidad del tren
    v = 4.5
    x0, x1 = -25, 60
    red = (1., .12, .06); blue = (.1, .35, 1.)
    objs = mg.coil_strip(x0, x1, pitch=pitch, y=1.2, z=-.612, name='pc', mats_fn=lambda i: mg.copper())
    # polos: materiales compartidos por fase (6 fases) para no crear cientos
    phases = 6
    pm = []
    for ph in range(phases):
        m = emissive(f'ph{ph}', (1, 1, 1), 0.); pm.append(m)
    for k, o in enumerate(objs):
        i = k//2
        o.data = o.data.copy(); o.data.materials.clear(); o.data.materials.append(pm[i % phases])
    # fase ph: color rojo/azul alterno, brillo con seno que avanza
    for ph, m in enumerate(pm):
        em = m.node_tree.nodes['Emission']
        for f in range(1, n+1, 2):
            t = (f-1)/FPS
            s = math.sin(2*math.pi*(ph/phases) - t*2*math.pi*v/(phases*pitch))
            em.inputs['Strength'].default_value = 14*max(0, abs(s))**2 if f > F(28.0, 'm08') else 0.
            em.inputs['Strength'].keyframe_insert('default_value', frame=f)
            c = red if s > 0 else blue
            em.inputs['Color'].default_value = (*c, 1); em.inputs['Color'].keyframe_insert('default_value', frame=f)
    f_go = F(29.2, 'm08')
    tr.location.x = 0; tr.keyframe_insert('location', index=0, frame=1); tr.keyframe_insert('location', index=0, frame=f_go)
    tr.location.x = v*(n-f_go)/FPS; tr.keyframe_insert('location', index=0, frame=n)
    # flechas: tira por delante, empuja por detrás
    am = emissive('arr_pull', (1., .5, .2), 8.)
    a1 = lib.arrow('apull', 1.2, am, rad=.08, head=.3, headr=.2); a1.rotation_euler = (0, -math.pi/2, 0); parent(a1, tr); a1.location = (17, -2.2, -.2)
    a2 = lib.arrow('apush', 1.2, am, rad=.08, head=.3, headr=.2); a2.rotation_euler = (0, -math.pi/2, 0); parent(a2, tr); a2.location = (-14.5, -2.2, -.2)
    for a in (a1, a2):
        kf(a, 'scale', [(1, (0, 0, 0)), (F(31.8, 'm08'), (0, 0, 0)), (F(32.3, 'm08'), (1, 1, 1))])
    light('AREA', (0, -8, 5), 900, (1, .95, .9), 6, target=(0, 0, 0), name='key', shadow=True)
    def P(f, dx, y, z): return (dx + (v*max(0, f-f_go)/FPS), y, z)
    cam_move(n, keys=[(1, (30, -4.2, -2.3), (18, -1.2, -.7), 26), (f_go, (30, -4.6, -2.0), (17, -1.2, -.5), 26), (n, (36, -5.5, -1.6), (22, -1.0, -.3), 24)])

# ---------------------------------------------------------------- 9. Un motor eléctrico desenrollado
@shot
def m09(n):
    sets.eevee_hq(); studio_dark(); lib.studio_env(.8, .15, .01, 1.)
    mot = assets.load('emotor_tk', height=1.1, loc=(-1.35, .9, 0), rot_z=math.radians(-50))
    fl = prim('plane', (0, 0, 0), (20, 20, 1), mat=pbr('floor', (0.03, 0.035, 0.045), .35))
    N_ = 14; R = .6; f0, f1 = F(35.5, 'm09'), F(37.2, 'm09')
    cu = mg.copper(); core = mg.steel_dark()
    for i in range(N_):
        a = 2*math.pi*i/N_ - math.pi/2
        e = empty(f'cl{i}')
        c = prim('cube', (0, 0, 0), (.08, .07, .11), mat=cu, name=f'co{i}'); bevel(c, .025, 2); parent(c, e)
        k = prim('cube', (0, 0, -.14), (.05, .05, .06), mat=core, name=f'ck{i}'); parent(k, e)
        ring = Vector((.9 + R*math.cos(a), 0, .85 + R*math.sin(a)))
        line = Vector((-1.5 + i*.23, -.5, .13))
        e.location = ring; e.rotation_euler = (0, -(a + math.pi/2), 0)
        e.keyframe_insert('location', frame=f0); e.keyframe_insert('rotation_euler', frame=f0)
        e.location = line; e.rotation_euler = (0, 0, 0)
        e.keyframe_insert('location', frame=f1); e.keyframe_insert('rotation_euler', frame=f1)
    light('AREA', (1, -4, 4), 900, (1, .95, .9), 3, target=(0, 0, .5), name='key', shadow=True)
    light('AREA', (-3, 3, 2), 500, (.55, .7, 1.), 3, target=(0, 0, .5), name='rim')
    cam_move(n, (-0.4, -4.4, 1.5), (-.3, 0, .6), (-0.1, -4.9, 1.3), (-.1, 0, .45), (28, 28), dof=(4.5, 5))

# ---------------------------------------------------------------- 10. El aire: morro alargado
@shot
def m10(n):
    sets.eevee_hq(); studio_dark(); lib.studio_env(.6, .1, .01, .9)
    mg.tbeam(80, -60, pillars=0)
    tr, body = mg.train(length=30, nose=13)
    L2 = 15.; nose = 13.
    def half_w(x):
        if x > L2+nose: return 0
        if x < L2: return mg.BODY_W
        t = 1-(x-L2)/nose; e = math.sin(t*math.pi/2); return mg.BODY_W*(.08+.92*math.sqrt(e))
    rnd = random.Random(5)
    cols = [(.5, .85, 1.), (.7, .95, 1.)]
    for k in range(22):
        y0 = rnd.uniform(-2.8, 2.8); z0 = rnd.uniform(.3, 4.6)
        pts = []
        for i in range(60):
            x = L2+nose+14 - i*.8
            w = half_w(x)+.35
            yy = y0
            zz = z0
            if abs(y0) < w and z0 < mg.BODY_Z1*.95:
                push = max(0., w-abs(y0))
                top = max(0., (mg.BODY_Z1+.3) - z0)
                if push < top: yy = math.copysign(abs(y0)+push, y0 if y0 != 0 else 1)
                else: zz = z0 + top*(0.2 + .8*min(1, (L2+nose-x)/nose + .3))
            pts.append((x, yy, zz))
        f0 = F(38.3, 'm10') + rnd.randint(0, 20)
        ray(f'st{k}', pts, f0, f0+28, cols[k % 2], .012, 5)
    light('AREA', (25, -8, 7), 900, (1, .95, .9), 5, target=(20, 0, 1.5), name='key', shadow=True)
    light('AREA', (22, 8, 3), 600, (.5, .7, 1.), 4, target=(20, 0, 1.5), name='rim')
    cam_move(n, (40, -9, 4.5), (24, 0, 1.6), (36, -11, 3.5), (22, 0, 1.8), (30, 32))

# ---------------------------------------------------------------- 11. Maglev japonés en guía en U: 603 km/h
@shot
def m11(n):
    sets.eevee_hq(); phys_sky(5, 260, sun_e=3.5)
    mg.ubeam(2000, -400)
    landscape(2000, -400, n_trees=320, seed=8)
    tr, body = mg.train(length=50, nose=15)
    tr.location.z = .25
    v = 85.
    moving(tr, 0, v*n/FPS, n)
    def P(f, dx, y, z): return (v*(f-1)/FPS + dx, y, z)
    cam_move(n, keys=[(1, P(1, 75, -15, 6), P(1, 22, 0, 1.6), 28), (n, P(n, 38, -13, 3), P(n, 8, 0, 1.6), 26)], lin=True)

# ---------------------------------------------------------------- 12. Más rápido que un avión al despegar
@shot
def m12(n):
    sets.eevee_hq(); phys_sky(5, 250, sun_e=3.5)
    mg.ground()
    rw = prim('plane', (0, 60, -10.98), (900, 24, 1), mat=mats.stone('asphalt', (0.12, 0.12, 0.13), scale=.8, rough=.7))
    lm = emissive('rwl', (1., .85, .6), 20.)
    for k in range(-40, 40):
        for yy in (37, 83):
            prim('cube', (k*15, yy, -10.9), (.25, .25, .06), mat=lm, name='rwl')
    pl = assets.load('plane_yos7', width=36, loc=(0, 60, -11), rot_z=math.radians(90))
    # avión despegando: avanza y rota el morro hacia arriba
    f_rot = F(48.4, 'm12')
    pv = 75.
    pl.rotation_mode = 'XYZ'
    kf(pl, 'location', [(1, (-60, 60, -11)), (f_rot, (-60 + pv*(f_rot-1)/FPS, 60, -11)), (n, (-60 + pv*(n-1)/FPS, 60, -6))], interp='LINEAR')
    kf(pl, 'rotation_euler', [(1, (0, 0, math.radians(90))), (f_rot, (0, 0, math.radians(90))), (n, (0, math.radians(-9), math.radians(90)))])
    # viga en T en primer plano con el tren, más rápido que el avión
    mg.tbeam(2000, -600, pillars=25)
    tr, body = mg.train(length=40)
    tv = 165.
    moving(tr, -260, -260 + tv*n/FPS, n)
    mg.trees(80, (-600, 800), (100, 300), seed=11)
    for i, (x, y, w) in enumerate(((0, 1000, 1500), (900, 1200, 1600))):
        assets.load('mountains_rg', width=w, loc=(x, y, -40))
    cam_move(n, (-40, -22, -5), (10, 40, -6), (-20, -22, -4.5), (40, 40, -5), (26, 26))

# ---------------------------------------------------------------- 13. Cierre: el tren se aleja en el crepúsculo
@shot
def m13(n):
    sets.eevee_hq(); phys_sky(1.5, 250, strength=.08, sun_e=2.)
    mg.tbeam(1500, -300, pillars=25); landscape(1500, -300, n_trees=200, seed=12)
    tr, body = mg.train(length=40)
    tl = emissive('taill', (1., .08, .05), 30.)
    for sgn in (-1, 1):
        l = prim('sphere', (-20 - 9.1 + .4, sgn*.6, .9), (.12, .12, .08), mat=tl, name='tail'); parent(l, tr)
    moving(tr, 20, 20 + 30*n/FPS, n)
    cam_move(n, (-30, -4, 2.5), (10, 0, 1.5), (-32, -4, 3.5), (40, 0, 1.2), (30, 30))
