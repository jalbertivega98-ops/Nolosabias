import bpy,sys,math,time,os
sys.path.insert(0,'/root/work/sub2/bl')
from lib import *
import subm, sets
sc=reset()
opt=sys.argv[-1]
P=subm.build(interior=('int' in opt))
fc=sets.underwater(dark=0., shafts=('shaft' in opt), snow_n=(1500 if 'snow' in opt else 1))
if 'rim' in opt: sets.rim_lights((0,0,0),1.)
if 'fog' in opt: apply_fog(fc,55.)
c=camera((62,-22,-4),(10,0,3),24)
render_settings(540,960,int(os.environ.get('SMP','8')),1,1,f'/tmp/p_',bloom=('bloom' in opt))
bpy.ops.render.render(animation=True)
sc.frame_start=2; sc.frame_end=4
t=time.time(); bpy.ops.render.render(animation=True); print('T',opt,(time.time()-t)/3)
