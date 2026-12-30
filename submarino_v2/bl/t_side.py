import bpy,sys,math
sys.path.insert(0,'/root/work/sub2/bl')
from lib import *
import subm
sc=reset()
P=subm.build(interior=False)
world_color((0.3,0.35,0.4),1.)
light('SUN',(0,0,50),4.,size=3,rot=(math.radians(30),math.radians(-20),0),name='sun')
c=camera((0,-200,0),(0,0,0),35); c.data.type='ORTHO'; c.data.ortho_scale=110
render_settings(1080,540,4,1,1,'/root/work/sub2/test/side_',bloom=False)
bpy.ops.render.render(animation=True)
c.location=(0,0,200); c.rotation_euler=(0,0,0)
sc.render.filepath='/root/work/sub2/test/top_'; bpy.ops.render.render(animation=True)
