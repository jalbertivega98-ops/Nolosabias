# Importa modelos reales (Objaverse/Sketchfab, CC BY) normalizados: escala por altura, base en z=0, centrados.
import bpy, math
from mathutils import Vector, Matrix
from lib import link, empty
G='/home/user/assets/objv/glb/'
_cache={}
def load(name, height=None, width=None, loc=(0,0,0), rot_z=0., keep=None, drop=None):
    """Devuelve un empty raíz con el modelo dentro. keep/drop: funciones sobre el centro (x,y,z) de cada malla."""
    before=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=G+name+'.glb')
    new=[o for o in bpy.data.objects if o not in before]
    for o in new:
        if o.rotation_mode!='XYZ':
            q=o.rotation_quaternion.copy(); o.rotation_mode='XYZ'; o.rotation_euler=q.to_euler()
    bpy.context.view_layer.update()
    meshes=[o for o in new if o.type=='MESH']
    def ctr(o):
        bb=[o.matrix_world@Vector(c) for c in o.bound_box]; return sum(bb,Vector())/8
    if keep or drop:
        for o in list(meshes):
            c=ctr(o)
            if (keep and not keep(c)) or (drop and drop(c)):
                bpy.data.objects.remove(o); meshes.remove(o); new.remove(o)
    for o in new:
        if o.type in ('CAMERA','LIGHT'): bpy.data.objects.remove(o)
    new=[o for o in new if o.name in bpy.data.objects]
    meshes=[o for o in new if o.type=='MESH']
    bpy.context.view_layer.update()
    mn=Vector((1e9,)*3); mx=Vector((-1e9,)*3)
    for o in meshes:
        for c in o.bound_box:
            w=o.matrix_world@Vector(c); mn=Vector(map(min,mn,w)); mx=Vector(map(max,mx,w))
    size=mx-mn
    s=1.
    if height: s=height/size.z
    elif width: s=width/max(size.x,size.y)
    root=empty(name,(0,0,0))
    tops=[o for o in new if o.parent is None or o.parent not in new]
    off=Matrix.Translation(Vector((-(mn.x+mx.x)/2,-(mn.y+mx.y)/2,-mn.z)))
    for o in tops:
        o.matrix_world=off@o.matrix_world
        o.parent=root; o.matrix_parent_inverse=Matrix.Identity(4)
    root.scale=(s,s,s); root.location=loc; root.rotation_euler=(0,0,rot_z)
    for o in meshes:
        for p in o.data.polygons: p.use_smooth=p.use_smooth
    root['meshes']=len(meshes)
    return root

def set_material(root, mat):
    for o in root.children_recursive:
        if o.type=='MESH':
            o.data.materials.clear(); o.data.materials.append(mat)

def no_shadow(root):
    for o in root.children_recursive:
        try: o.visible_shadow=False
        except: pass

def dup(root, loc=None, rot=None, scale=None):
    """Copia enlazada (comparte mallas) de un modelo importado."""
    r=empty(root.name+'_d',root.location); r.scale=root.scale; r.rotation_euler=root.rotation_euler
    def rec(src,par):
        for c in src.children:
            o=c.copy(); link(o); o.parent=par; o.matrix_parent_inverse=c.matrix_parent_inverse.copy()
            rec(c,o)
    rec(root,r)
    if loc is not None: r.location=loc
    if rot is not None: r.rotation_euler=rot
    if scale is not None: r.scale=(scale,)*3
    return r

def green_bunch(width=.16, loc=(0,0,0), rot_z=0., ratio=1.):
    r=load('grape_single',width=width,loc=loc,rot_z=rot_z,keep=lambda c: c.x>1.0 and c.z<1.0)
    if ratio<1: decimate(r,ratio)
    return r

def decimate(root, ratio):
    import bmesh
    done=set()
    for o in root.children_recursive:
        if o.type=='MESH' and o.data.name not in done and len(o.data.polygons)>5000:
            m=o.modifiers.new('dec','DECIMATE'); m.ratio=ratio
            bpy.context.view_layer.objects.active=o
            dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg))
            o.modifiers.clear(); old=o.data; o.data=me; done.add(me.name)
