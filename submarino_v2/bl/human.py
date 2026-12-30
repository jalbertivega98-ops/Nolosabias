# Personajes: avatar Ready Player Me (ejemplo de three.js) con uniforme naval y animación Mixamo retargeteada.
import bpy, math
from mathutils import Matrix, Quaternion, Vector
DL='/root/work/sub2/dl/'
_src=None
def _import(path):
    before=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    return [o for o in bpy.data.objects if o not in before]
def source_rig():
    global _src
    if _src: return _src
    objs=_import(DL+'Soldier.glb')
    arm=[o for o in objs if o.type=='ARMATURE'][0]
    for o in objs:
        if o is not arm: o.hide_render=True; o.hide_viewport=True
    for o in objs:
        if o.name.startswith('Icosphere'): bpy.data.objects.remove(o)
    _src=arm; return arm

def tint_image(img, rgb, keep=0.15):
    """Recolorea una textura a un tono (mantiene la luminancia)."""
    import numpy as np
    px=np.array(img.pixels[:],dtype=np.float32).reshape(-1,4)
    lum=(px[:,0]*.3+px[:,1]*.59+px[:,2]*.11)
    lum=np.clip(lum/ max(lum.mean(),1e-4)*.5,0,1.5)
    for c in range(3): px[:,c]=px[:,c]*keep+lum*rgb[c]*(1-keep)
    new=bpy.data.images.new(img.name+'_t',img.size[0],img.size[1],alpha=True)
    new.pixels[:]=px.ravel().tolist(); new.pack(); return new

NAVY=(0.05,0.08,0.19)
def make_person(name='cmd', beard=True, hat=False, outfit=NAVY, loc=(0,0,0), rot=0.0, action='Idle', speed=1.0, offset=0, scale=1.0, shirt=None):
    objs=_import(DL+'rpm.glb')
    for o in list(objs):
        if o.name.startswith('Icosphere'): bpy.data.objects.remove(o); objs.remove(o)
    arm=[o for o in objs if o.type=='ARMATURE'][0]
    arm.name=name
    for o in objs:
        if o.type!='MESH': continue
        n=o.name
        if ('Headwear' in n and not hat) or ('Beard' in n and not beard): o.hide_render=True; o.hide_viewport=True
        for slot in o.material_slots:
            m=slot.material
            if not m: continue
            if any(k in n for k in ('Outfit_Top','Outfit_Bottom')) or (shirt and 'Outfit_Top' in n):
                m=m.copy(); slot.material=m
                for nd in m.node_tree.nodes:
                    if nd.type=='TEX_IMAGE' and nd.image and 'ormal' not in nd.image.name and 'etal' not in nd.image.name and 'ough' not in nd.image.name:
                        if nd.image.colorspace_settings.name=='sRGB':
                            nd.image=tint_image(nd.image, outfit, keep=0.0)
    # raíz
    root=arm.parent or arm
    root.rotation_mode='XYZ'; root.location=loc; root.rotation_euler=(0,0,rot); root.scale=(scale,)*3
    if not hat: add_cap(arm)
    if action: retarget(arm, action, speed, offset)
    return arm

def retarget(tgt, action, speed=1.0, offset=0, frames=None, mods=None):
    """Copia la animación Mixamo (Soldier.glb) al avatar comparando rotaciones en espacio mundo.
    mods(f, name) -> Quaternion extra local opcional (gestos propios)."""
    src=source_rig()
    act=bpy.data.actions[action]
    src.animation_data.action=act
    try: src.animation_data.action_slot=act.slots[0]
    except Exception as e: print('slot',e)
    sc=bpy.context.scene
    a0,a1=act.frame_range; L=a1-a0
    f0,f1=frames or (sc.frame_start, sc.frame_end)
    bpy.context.view_layer.update()
    mw_t=tgt.matrix_world.to_3x3().normalized().to_quaternion(); mw_s=mw_t@Quaternion((0,0,1),math.pi)@src.matrix_world.to_3x3().normalized().to_quaternion()
    restT={b.name: mw_t@b.bone.matrix_local.to_quaternion() for b in tgt.pose.bones}
    restS={b.name: mw_s@b.bone.matrix_local.to_quaternion() for b in src.pose.bones}
    for b in tgt.pose.bones: b.rotation_mode='QUATERNION'
    Y=Vector((0,1,0)); C={}
    for b in tgt.pose.bones:
        sn='mixamorig:'+b.name
        if sn in restS:
            dT=restT[b.name]@Y; dS=restS[sn]@Y
            al=dT.rotation_difference(dS)
            C[b.name]=restS[sn].inverted()@(al@restT[b.name])
    for f in range(f0,f1+1):
        t=a0+((f-f0)*speed+offset)%L
        sc.frame_set(int(t), subframe=t-int(t))
        W={}
        for b in tgt.pose.bones:
            sn='mixamorig:'+b.name
            brw=restT[b.name]
            if b.parent:
                pw=W[b.parent.name]; prw=restT[b.parent.name]
                base=pw@prw.inverted()@brw
            else:
                base=brw
            if sn in src.pose.bones:
                s=src.pose.bones[sn]
                sw=mw_s@s.matrix.to_quaternion()
                tw=sw@C[b.name]
                q=base.inverted()@tw
            else:
                q=Quaternion()
            if mods:
                e=mods(f,b.name)
                if e is not None: q=q@e
            W[b.name]=base@q
            b.rotation_quaternion=q
            b.keyframe_insert('rotation_quaternion',frame=f)

def mat(name, col, rough=.5, metal=0., emit=None, es=0.):
    m=bpy.data.materials.get(name)
    if m: return m
    m=bpy.data.materials.new(name); m.use_nodes=True
    p=m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value=(*col,1); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal
    if emit: p.inputs['Emission Color'].default_value=(*emit,1); p.inputs['Emission Strength'].default_value=es
    return m

def add_cap(arm):
    """Gorra naval azul marino con emblema dorado, anclada al hueso de la cabeza."""
    bpy.context.view_layer.update()
    hm=[o for o in bpy.data.objects if o.parent==arm and 'Wolf3D_Head' in o.name][0]
    vs=[hm.matrix_world@v.co for v in hm.data.vertices]
    ztop=max(v.z for v in vs)
    topv=[v for v in vs if v.z>ztop-0.06]
    cx=sum(v.x for v in topv)/len(topv); cy=sum(v.y for v in topv)/len(topv)
    ys=[v.y for v in vs if v.z>ztop-0.12]
    c=Vector((cx,cy+0.004,ztop-0.055))
    navy=mat('cap_navy',(0.02,0.03,0.07),.7)
    gold=mat('cap_gold',(0.9,0.62,0.2),.3,1.)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1,segments=32,ring_count=16,location=c)
    crown=bpy.context.object; crown.scale=(0.098,0.112,0.072)
    bm_cut=[v for v in crown.data.vertices if v.co.z< -0.05]
    import bmesh
    bm=bmesh.new(); bm.from_mesh(crown.data)
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z< -0.15],context='VERTS'); bm.to_mesh(crown.data); bm.free()
    crown.data.materials.append(navy)
    sol=crown.modifiers.new('s','SOLIDIFY'); sol.thickness=0.08
    bpy.ops.object.shade_smooth()
    # visera
    bpy.ops.mesh.primitive_cylinder_add(radius=1,depth=1,vertices=32,location=c+Vector((0,-0.095,-0.012)))
    vis=bpy.context.object; vis.scale=(0.075,0.06,0.005); vis.rotation_euler=(math.radians(-12),0,0)
    vis.data.materials.append(navy)
    # emblema
    bpy.ops.mesh.primitive_cylinder_add(radius=1,depth=1,vertices=24,location=c+Vector((0,-0.106,0.022)),rotation=(math.radians(75),0,0))
    em=bpy.context.object; em.scale=(0.018,0.018,0.004); em.data.materials.append(gold)
    bpy.context.view_layer.update()
    for o in (crown,vis,em):
        mw=o.matrix_world.copy()
        o.parent=arm; o.parent_type='BONE'; o.parent_bone='Head'
        o.matrix_world=mw
    return crown
