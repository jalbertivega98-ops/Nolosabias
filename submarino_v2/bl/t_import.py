import bpy, sys
bpy.ops.wm.read_factory_settings(use_empty=True)
for f in ['Soldier','Michelle']:
    bpy.ops.import_scene.gltf(filepath=f'/root/work/sub2/dl/{f}.glb')
for o in bpy.data.objects: print(o.name,o.type,tuple(round(v,2) for v in o.dimensions), o.parent.name if o.parent else '')
for a in bpy.data.actions: print('ACT',a.name,a.frame_range)
for m in bpy.data.materials: print('MAT',m.name)
for i in bpy.data.images: print('IMG',i.name,i.size[:])
