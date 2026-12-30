import bpy,sys,math,time
sys.path.insert(0,'/root/work/sub2/bl')
from lib import *
import subm, sets
sc=reset()
P=subm.build(interior=False)
fc=sets.underwater(dark=0.)
sets.rim_lights((0,0,0),1.)
apply_fog(fc,55.)
c=camera((62,-22,-4),(10,0,3),24,dof=(40,4.))
key_cam(c,[(1,(62,-22,-4),(10,0,3),24),(12,(58,-20,-3),(10,0,3),24)])
render_settings(540,960,8,1,2,f'/root/work/sub2/test/uw2_')
t=time.time(); bpy.ops.render.render(animation=True); t1=time.time()-t
sc.frame_start=3; sc.frame_end=8
t=time.time(); bpy.ops.render.render(animation=True); print('FIRST2',t1,'NEXT6',(time.time()-t)/6)
sc.render.resolution_x=1080; sc.render.resolution_y=1920; sc.frame_start=9; sc.frame_end=11
t=time.time(); bpy.ops.render.render(animation=True); print('FULLHD',(time.time()-t)/3)
