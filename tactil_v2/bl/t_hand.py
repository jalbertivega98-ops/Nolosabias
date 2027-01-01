import bpy,sys,math
sys.path.insert(0,'/home/user/tac/bl')
from lib import *
sc=reset()
import hand, eye
h=hand.load_hand(19.)
world_gradient((0.05,0.05,0.06),(0.03,0.03,0.04),(0,0,0),sun_str=0.)
light('AREA',(40,-40,40),40000,(1,.95,.9),30,target=(0,0,10))
light('AREA',(-40,40,30),20000,(.6,.7,1),30,target=(0,0,10))
for i,(p) in enumerate([(35,0,12),(0,-35,12)]):
    c=camera(p,(0,0,10),50); c.data.clip_start=.1
    render_settings(360,640,8,1,1,'/tmp/th')
    sc.render.filepath=f'/tmp/t_hand{i}.png'; bpy.ops.render.render(write_still=True)
