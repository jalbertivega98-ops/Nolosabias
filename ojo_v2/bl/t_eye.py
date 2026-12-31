import bpy,sys,os
sys.path.insert(0,'/home/user/ojo/bl')
from lib import *
import lib; sc=reset()
import eye, sets
eye.build_eye(cut=True)
eye.studio()
c=camera((4.5,-4.2,1.8),(0,.1,0),45)
render_settings(360,640,8,1,1,'/tmp/t_eye')
sc.render.filepath='/tmp/t_eye.png'; bpy.ops.render.render(write_still=True)
