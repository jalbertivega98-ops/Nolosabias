import bpy,sys,math,time
sys.path.insert(0,'/root/work/sub2/bl')
from lib import *
import subm, sets
sc=reset()
P=subm.build(interior=False)
sets.underwater(dark=float(sys.argv[-1]))
sets.rim_lights((0,0,0),1.)
camera((62,-22,-4),(10,0,3),24,dof=(40,4.))
sc.frame_end=3
render_settings(540,960,8,1,3,f'/root/work/sub2/test/uw_{sys.argv[-1]}_')
t=time.time(); bpy.ops.render.render(animation=True); print('TIME',time.time()-t)
