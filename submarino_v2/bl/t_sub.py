import bpy,sys,math,time
sys.path.insert(0,'/root/work/sub2/bl')
from lib import *
import subm
sc=reset()
cut=sys.argv[-1]=='cut'
P=subm.build(cutaway=cut)
world_color((0.004,0.02,0.035),1.)
world_volume((0.1,0.4,0.6),0.012,0.5)
light('SUN',(0,0,50),3.,(0.6,0.85,1.0),size=3,rot=(math.radians(15),math.radians(-10),0),name='sun')
light('AREA',(-40,-40,20),40000,(0.4,0.7,1.0),size=20,target=(0,0,0),name='rim')
light('AREA',(30,-30,-10),15000,(1.0,0.6,0.35),size=15,target=(0,0,0),name='key')
snow(800,(-60,-60,-20),(60,30,25),.04)
if cut:
    subm.set_cut([(1,0.)])
    for w in P['ballast']: knode(w['level'],[(1,1.)])
    for p in P['pipes']: subm.anim_flow(p,1,30)
    camera((-2,-75,10),(-2,0,0),35)
else:
    camera((70,-55,14),(0,0,1),35)
render_settings(540,960,8,1,1,f'/root/work/sub2/test/sub_{sys.argv[-1]}_')
t=time.time(); bpy.ops.render.render(animation=True); print('TIME',time.time()-t)
