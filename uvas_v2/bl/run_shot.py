import bpy, sys, os, time
sys.path.insert(0,'/home/user/uv/bl')
argv=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
name=argv[0]; a=int(argv[1]) if len(argv)>1 else None; b=int(argv[2]) if len(argv)>2 else None
W=int(os.environ.get('RW','648')); H=int(os.environ.get('RH','1152')); S=int(os.environ.get('SMP','8'))
OUT=os.environ.get('OUT','/home/user/uv/frames')
from lib import *
import lib
lib.FPS=24
sc=reset(); sc.render.fps=24
import shots
n=shots.frames_of(name)
sc.frame_start=1; sc.frame_end=n
shots.REG[name](n)
import sets; sets.apply_scales()
import os as _o
if name in ('u01','u03','u04','u05','u06','u14','u15','u16','u17','u18','u19','u21') and 'SMP' not in _o.environ.get('KEEP',''): S=max(S,int(_o.environ.get('SMPHI','10')))
a=a or 1; b=min(b or n, n)
os.makedirs(f'{OUT}/{name}',exist_ok=True)
render_settings(W,H,S,a,b,f'{OUT}/{name}/')
t=time.time(); bpy.ops.render.render(animation=True)
print('DONE',name,a,b,'%.1fs/f'%((time.time()-t)/(b-a+1)))
