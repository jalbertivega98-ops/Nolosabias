import bpy,sys
sys.path.insert(0,'/root/work/sub2/bl')
bpy.ops.wm.read_factory_settings(use_empty=True)
import human
sc=bpy.context.scene; sc.frame_start=1; sc.frame_end=3
a=human.make_person('cmd',action='Idle')
s=human.source_rig()
print('tgt mw', a.matrix_world.to_euler(), a.parent, 'anim', a.animation_data and a.animation_data.action, a.animation_data and a.animation_data.action_slot)
sc.frame_set(2)
def d(arm,pb):
    m=arm.matrix_world@pb.matrix
    return (m.to_3x3().normalized()@__import__('mathutils').Vector((0,1,0))).normalized()
for n in ('LeftArm','LeftForeArm','Spine','Head'):
    print(n, 'tgt',d(a,a.pose.bones[n]), 'src', d(s,s.pose.bones['mixamorig:'+n]))
from mathutils import Vector
def r(arm,b): return ((arm.matrix_world@b.matrix_local).to_3x3().normalized()@Vector((0,1,0))).normalized(), (arm.matrix_world@b.head_local)
for n in ('LeftArm','LeftForeArm','LeftUpLeg','LeftFoot'):
    print('REST',n,'tgt',r(a,a.data.bones[n]),'src',r(s,s.data.bones['mixamorig:'+n]))
print('toe', r(a,a.data.bones['LeftToeBase']), r(s,s.data.bones['mixamorig:LeftToeBase']))
