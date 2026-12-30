import bpy,sys
sys.path.insert(0,'/root/work/sub2/bl')
bpy.ops.wm.read_factory_settings(use_empty=True)
import human
s=human.source_rig()
print('src mw',s.matrix_world, s.parent)
ad=s.animation_data; print('cur',ad.action, getattr(ad,'action_slot',None))
act=bpy.data.actions['Idle']; ad.action=act
print('slots',[x for x in act.slots], ad.action_slot)
sc=bpy.context.scene
for f in (0,20):
    sc.frame_set(f); print(f, s.pose.bones['mixamorig:LeftArm'].matrix.to_euler(), s.pose.bones['mixamorig:LeftArm'].rotation_quaternion)
print('rest', s.data.bones['mixamorig:LeftArm'].matrix_local.to_euler())
