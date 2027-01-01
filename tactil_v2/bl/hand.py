# Mano real (Realistic hand training, TyLuis, CC BY) deformada a gesto de señalar con el índice. 1 unidad = 1 cm.
import bpy, math
from mathutils import Vector, Matrix
import assets
from lib import empty

FING = {'index': (-26, -8), 'middle': (-8, 7.5), 'ring': (7.5, 23.5), 'pinky': (23.5, 70)}
KN = {'middle': 66., 'ring': 63., 'pinky': 56.}

def _bend(v, zk, R, thmax, y0=-1.):
    s = v.z - zk
    if s <= 0: return v
    dy = v.y - y0
    th = s / R; extra = 0.
    if th > thmax: extra = (th - thmax) * R; th = thmax
    yc, zc = y0 - R, zk
    r = R + dy
    ny = yc + r*math.cos(th); nz = zc + r*math.sin(th)
    # tramo recto más allá del arco
    ny += -math.sin(th)*extra*0 - extra*math.sin(th)
    nz += extra*math.cos(th)
    return Vector((v.x, ny, nz))

def _smooth(x, a, b, w=2.5):
    t = min(max((x-(a-w))/(2*w), 0), 1)*min(max(((b+w)-x)/(2*w), 0), 1)
    return t*t*(3-2*t)

def point_pose(o, curl=4.3, R=6.5):
    me = o.data
    for v in me.vertices:
        p = v.co.copy(); q = p.copy()
        for f in ('middle', 'ring', 'pinky'):
            a, b = FING[f]; w = _smooth(p.x, a, b)
            if w > 0 and p.z > KN[f]:
                nb = _bend(p, KN[f], R, curl)
                q = q.lerp(nb, w) if w < 1 else nb
        # pulgar: girarlo hacia la palma (-Y) alrededor de un eje vertical en x=-21
        if p.x < -22 and p.z > 18:
            k = min(1., (p.z-18)/20.)
            ang = math.radians(85)*k
            c = Vector((-21, -2, p.z))
            d = p - c
            rot = Matrix.Rotation(ang, 3, 'Z')
            q = c + rot @ d
            q.z -= 6*k
        v.co = q
    me.update()

def load_hand(length=19., pose=True, loc=(0, 0, 0), rot=(0, 0, 0), glove=None):
    r = assets.load('hand_train', height=length)
    if pose:
        # deformar en coordenadas originales (antes de la escala del padre)
        for o in r.children_recursive:
            if o.type == 'MESH': point_pose(o)
    if glove is not None:
        for o in r.children_recursive:
            if o.type == 'MESH':
                if o.name.startswith('Unhas'): o.hide_render = True; continue
                o.data.materials.clear(); o.data.materials.append(glove)
                m = o.modifiers.new('inflate', 'DISPLACE'); m.strength = 2.2; m.mid_level = 0
                s = o.modifiers.new('sub', 'SUBSURF'); s.levels = 1; s.render_levels = 1
    r.location = loc; r.rotation_euler = rot
    return r

def tip_offset(length=19.):
    """punta del índice en coordenadas del padre (escala incluida), con la mano sin rotar"""
    s = length/114.4
    return Vector((-17.3*s, 1.0*s, 109.0*s))
