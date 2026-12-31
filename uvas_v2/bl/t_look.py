import bpy, sys, os, time, math
sys.path.insert(0,'/home/user/uv/bl')
from lib import *
import lib, mats, props
sc=reset()
RT=os.environ.get('RT','1')=='1'
try:
    sc.eevee.use_raytracing=RT; sc.eevee.ray_tracing_options.resolution_scale='2'; sc.eevee.use_shadows=True
    sc.eevee.use_gtao=True; sc.eevee.fast_gi_method='GLOBAL_ILLUMINATION'
except Exception as e: print('ee',e)
# mesa
props.table((1.6,1.0),0.,mats.cloth('mantel',(0.18,0.01,0.015),sheen=.3),mats.wood())
pl=props.plate((0,0,0))
gm=mats.grape()
props.twelve_on_plate((0,0,.0065),.0105,gm)
fl=props.flute((.13,.09,0),fill=.7)
bo=props.bottle((-.14,.12,0))
# reloj de fondo desenfocado
root,hh,mh=props.clock((0.25,1.3,.45),.3)
props.set_time(hh,mh,59)
props.bokeh_lights(70,(0,2.4,.6),(1.4,.3,.7),size=(.01,.03),strength=8)
world_color((0.01,0.012,0.02),1.)
key=light('AREA',(-.35,-.25,.45),4,(1,.82,.62),.25,target=(0,0,0),shadow=True,name='key')
rim=light('AREA',(.3,.45,.3),3,(.6,.75,1.),.3,target=(0,0,.02),name='rim')
fill=light('AREA',(.4,-.5,.2),.6,(1,.9,.8),.6,target=(0,0,0),name='fill')
cam=camera((0.03,-.36,.11),(0,0.03,.03),55,dof=(.36,2.2))
render_settings(int(os.environ.get('RW','648')),int(os.environ.get('RH','1152')),int(os.environ.get('SMP','16')),1,1,'/home/user/uv/test/look_',bloom=True)
t=time.time(); bpy.ops.render.render(write_still=True);
bpy.data.images['Render Result'].save_render('/home/user/uv/test/look_%s.png'%('rt' if RT else 'no'))
print('TIME %.1f'%(time.time()-t))
