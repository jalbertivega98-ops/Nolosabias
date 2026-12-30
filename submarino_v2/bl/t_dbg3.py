import bpy,sys
sys.path.insert(0,'/root/work/sub2/bl')
bpy.ops.wm.read_factory_settings(use_empty=True)
import human
sc=bpy.context.scene; sc.frame_start=1; sc.frame_end=2
a=human.make_person('cmd',action='Idle')
sc.frame_set(1)
for o in bpy.data.objects:
    if o.type=='MESH' and not o.hide_render: print(o.name, tuple(round(x,2) for x in o.matrix_world.translation), tuple(round(x,3) for x in o.dimensions), o.parent and o.parent.name, o.parent_bone)
print(a.matrix_world)
