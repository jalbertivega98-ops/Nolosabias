# Perro tipo Pixar (GLB de Higgsfield) riggeado en Blender con pesos por cápsulas (sin pintar a mano).
# Se carga mirando a -X (de perfil), patas en z=0. Medidas en el espacio del modelo antes de escalar: ~2,2 de largo.
import bpy, math
import numpy as np
from mathutils import Vector, Matrix, Euler
from lib import link, empty

GLB = '/home/user/dog/models/perro_pixar.glb'
YAW = -55.7
YC = .15   # centro del cuerpo en Y (el modelo no está centrado)

# huesos: nombre, cabeza, cola, padre, radio de influencia (en unidades del modelo, z=0 en el centro del bbox)
BONES = [
    ('hips',   (.38, YC, .02), (-.05, YC, .0), None, .30),
    ('spine',  (-.05, YC, .0), (-.38, YC, -.02), 'hips', .30),
    ('neck',   (-.38, YC, -.02), (-.55, YC, .22), 'spine', .22),
    ('head',   (-.55, YC, .22), (-.95, YC, .42), 'neck', .30),
    ('tail1',  (.45, YC, .14), (.70, YC, .2), 'hips', .10),
    ('tail2',  (.70, YC, .2), (.92, YC, .24), 'tail1', .10),
    ('tail3',  (.92, YC, .24), (1.2, YC, .3), 'tail2', .12),
]
for side, sy in (('L', 1), ('R', -1)):
    y = YC + sy*.17
    BONES += [
        (f'fupper.{side}', (-.40, y, -.15), (-.47, y, -.38), 'spine', .11),
        (f'flower.{side}', (-.47, y, -.38), (-.56, y, -.70), f'fupper.{side}', .09),
        (f'fpaw.{side}',   (-.56, y, -.70), (-.66, y, -.79), f'flower.{side}', .09),
        (f'bupper.{side}', (.36, y, -.08), (.55, y, -.30), 'hips', .14),
        (f'blower.{side}', (.55, y, -.30), (.55, y, -.58), f'bupper.{side}', .10),
        (f'bpaw.{side}',   (.55, y, -.58), (.45, y, -.79), f'blower.{side}', .09),
    ]

def _seg_dist(P, a, b):
    a = np.array(a); b = np.array(b); ab = b-a
    t = np.clip(((P-a)@ab)/(ab@ab), 0, 1)
    return np.linalg.norm(P - (a + t[:, None]*ab), axis=1)

def load(height=.55, loc=(0, 0, 0), rz=0., name='dog'):
    """devuelve (armature_obj, mesh_obj). La raíz del rig es el objeto armature; animar sus huesos con pose()"""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=GLB)
    new = [o for o in bpy.data.objects if o not in before]
    me_o = [o for o in new if o.type == 'MESH'][0]
    for o in new:
        if o is not me_o and o.type != 'MESH': bpy.data.objects.remove(o)
    me_o.parent = None
    me_o.rotation_mode = 'XYZ'; me_o.rotation_euler = (0, 0, 0); me_o.location = (0, 0, 0); me_o.scale = (1, 1, 1)
    # aplicar el giro del GLB (Y-up → Z-up ya está en la malla importada) + deshacer la guiñada
    me = me_o.data
    q = Matrix.Rotation(math.radians(YAW), 4, 'Z')
    me.transform(q)
    n = len(me.vertices); co = np.empty(n*3, dtype=np.float32); me.vertices.foreach_get('co', co); P = co.reshape(-1, 3).astype(np.float64)
    zc = (P[:, 2].max()+P[:, 2].min())/2
    P[:, 2] -= zc; me.transform(Matrix.Translation((0, 0, -zc)))   # z=0 en el centro del bbox (como en BONES)
    hi = np.where(P[:, 2] > .2)[0]; nose = P[hi[np.argmin(P[hi, 0])]]
    dn = np.linalg.norm(P - (nose + np.array([.035, 0, 0])), axis=1)
    wet = np.clip((.075 - dn)/.04, 0, 1).astype(np.float32)
    at = me.attributes.new('wet', 'FLOAT', 'POINT'); at.data.foreach_set('value', wet)
    # armature
    arm = bpy.data.armatures.new(name+'_arm'); ao = link(bpy.data.objects.new(name+'_rig', arm))
    bpy.context.view_layer.objects.active = ao
    bpy.ops.object.mode_set(mode='EDIT')
    eb = {}
    for bn, h, t, par, r in BONES:
        b = arm.edit_bones.new(bn); b.head = h; b.tail = t
        d = (Vector(t)-Vector(h)).normalized(); b.align_roll(d.cross(Vector((0, 1, 0))))   # eje X local = -Y mundo: rot X = balanceo (+ hacia atrás / arriba), rot Z = giro lateral
        if par: b.parent = eb[par]; b.use_connect = False
        eb[bn] = b
    bpy.ops.object.mode_set(mode='OBJECT')
    # pesos por distancia a las cápsulas, con separación izquierda/derecha para las patas
    W = np.zeros((n, len(BONES)))
    for k, (bn, h, t, par, r) in enumerate(BONES):
        d = _seg_dist(P, h, t)
        w = np.exp(-(d/r)**2 * 2.)
        if '.L' in bn: w *= (P[:, 1] > YC-.02)
        if '.R' in bn: w *= (P[:, 1] < YC+.02)
        if bn.startswith('f') or bn.startswith('b'):
            w *= (P[:, 2] < -.05)   # las patas no tiran del lomo
        if bn.startswith('tail'): w *= (P[:, 0] > .42)
        if bn in ('head',): w *= (P[:, 0] < -.5)
        W[:, k] = w
    # todo vértice con algún peso; si no, al hueso más cercano
    s = W.sum(1)
    lone = s < 1e-6
    if lone.any():
        dmin = np.stack([_seg_dist(P[lone], h, t) for bn, h, t, par, r in BONES], 1)
        W[np.where(lone)[0], dmin.argmin(1)] = 1.
        s = W.sum(1)
    W /= s[:, None]
    # quedarse con las 3 influencias mayores
    idx = np.argsort(-W, axis=1)[:, :3]
    for k, (bn, *_r) in enumerate(BONES):
        vg = me_o.vertex_groups.new(name=bn)
        sel = np.where((idx == k).any(1) & (W[:, k] > .02))[0]
        if len(sel) == 0: continue
        ws = W[sel, k]
        # agrupar por peso redondeado para pocas llamadas
        wr = np.round(ws, 2)
        for val in np.unique(wr):
            ids = sel[wr == val].tolist()
            vg.add(ids, float(val), 'REPLACE')
    md = me_o.modifiers.new('arm', 'ARMATURE'); md.object = ao
    me_o.parent = ao
    # escalar y colocar: patas en z=0
    zmin = P[:, 2].min()
    s_ = height / (P[:, 2].max() - zmin)
    ao.scale = (s_, s_, s_)
    ao.location = (loc[0], loc[1], loc[2] - zmin*s_); ao['z0'] = loc[2] - zmin*s_
    ao.rotation_euler = (0, 0, rz)
    for pb in ao.pose.bones: pb.rotation_mode = 'XYZ'
    # material: nariz húmeda (brillo en la punta de la nariz, por coordenadas de objeto)
    ao['nose'] = [float(v) for v in nose]
    wet_nose(me_o)
    return ao, me_o

def nose_world(ao):
    bpy.context.view_layer.update()
    return tuple(ao.matrix_world @ Vector(ao['nose']))

def head_world(ao):
    bpy.context.view_layer.update()
    return tuple(ao.matrix_world @ Vector((-.7, YC, .45)))

def wet_nose(me_o, glossy=.04):
    """brillo húmedo en la trufa: atributo 'wet' (por vértice, sigue la deformación) × nodo 'wetness' (animable 0..1)"""
    m = me_o.data.materials[0]; N = m.node_tree.nodes; L = m.node_tree.links
    p = [nd for nd in N if nd.type == 'BSDF_PRINCIPLED'][0]
    at = N.new('ShaderNodeAttribute'); at.attribute_name = 'wet'
    wv = N.new('ShaderNodeValue'); wv.name = 'wetness'; wv.outputs[0].default_value = 1.
    mul = N.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; L.new(at.outputs['Fac'], mul.inputs[0]); L.new(wv.outputs[0], mul.inputs[1])
    rough_in = p.inputs['Roughness']
    base = rough_in.links[0].from_socket if rough_in.links else None
    mx = N.new('ShaderNodeMix'); mx.data_type = 'FLOAT'; L.new(mul.outputs[0], mx.inputs[0])
    if base: L.new(base, mx.inputs[2])
    else: mx.inputs[2].default_value = rough_in.default_value
    mx.inputs[3].default_value = glossy
    L.new(mx.outputs[0], rough_in)
    L.new(mul.outputs[0], p.inputs['Coat Weight']); p.inputs['Coat Roughness'].default_value = .03
    # un punto más oscuro y saturado cuando está mojada
    bc = p.inputs['Base Color']
    if bc.links:
        src = bc.links[0].from_socket
        dk = N.new('ShaderNodeMix'); dk.data_type = 'RGBA'; dk.blend_type = 'MULTIPLY'
        L.new(mul.outputs[0], dk.inputs[0]); L.new(src, dk.inputs[6]); dk.inputs[7].default_value = (.55, .55, .55, 1)
        L.new(dk.outputs[2], bc)
    m['wetness'] = wv.name

def set_wet(me_o, frames_vals):
    m = me_o.data.materials[0]
    from lib import knode
    knode(m.node_tree.nodes['wetness'].outputs[0], frames_vals)

def key(ao, f, **rots):
    """key(ao, f, head=(x,y,z), ...) — X: + atrás/arriba (cola arriba, cabeza baja la barbilla?), Z: lateral"""
    pb = ao.pose.bones
    for bn, r in rots.items():
        bn = bn.replace('_', '.')
        pb[bn].rotation_euler = Euler(r); pb[bn].keyframe_insert('rotation_euler', frame=f)

def wag(ao, f0, f1, amp=.45, hz=3., lift=.3):
    """cola de lado a lado entre f0 y f1"""
    pb = ao.pose.bones
    for f in range(f0, f1+1, 2):
        t = (f-f0)/24
        for bn, k in (('tail1', .5), ('tail2', .8), ('tail3', 1.)):
            pb[bn].rotation_euler = (lift*k, 0, amp*k*math.sin(2*math.pi*hz*t - (k-.5)*1.2))
            pb[bn].keyframe_insert('rotation_euler', frame=f)

def walk(ao, f0, f1, hz=1.7, amp=.32):
    """paso: patas en diagonal alternas. Solo anima patas y lomo (la traslación la pone quien llama)"""
    pb = ao.pose.bones
    for f in range(f0, f1+1, 2):
        t = (f-f0)/24; ph = 2*math.pi*hz*t
        for side, off in (('L', 0), ('R', math.pi)):
            for front, o2 in ((True, 0), (False, math.pi)):
                p = ph + off + o2
                u = ('fupper.' if front else 'bupper.') + side
                lo = ('flower.' if front else 'blower.') + side
                pw = ('fpaw.' if front else 'bpaw.') + side
                sw = amp*math.sin(p)                      # + atrás
                lift = max(0., -math.cos(p))              # fase aérea cuando vuelve hacia delante
                pb[u].rotation_euler = (sw, 0, 0)
                pb[lo].rotation_euler = ((.9 if front else -.7)*lift, 0, 0)
                pb[pw].rotation_euler = ((-.5 if front else .6)*lift, 0, 0)
                for b in (u, lo, pw): pb[b].keyframe_insert('rotation_euler', frame=f)
        pb['spine'].rotation_euler = (.02*math.sin(2*ph), 0, .04*math.sin(ph)); pb['spine'].keyframe_insert('rotation_euler', frame=f)
        pb['head'].rotation_euler = (.03*math.sin(2*ph+1), 0, 0); pb['head'].keyframe_insert('rotation_euler', frame=f)

def move(ao, frames_locs, interp='BEZIER'):
    """anima la posición del perro sobre el suelo: (frame, (x, y, z_suelo))"""
    from lib import kf
    z0 = ao['z0']
    kf(ao, 'location', [(f, (p[0], p[1], p[2] + z0)) for f, p in frames_locs], interp=interp)
