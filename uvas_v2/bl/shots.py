# Planos del remaster «las 12 uvas» (24 fps). Tiempos en segundos del vídeo final (voz original).
import bpy, math, random
from mathutils import Vector
from lib import *
import mats, props, sets

SHOTS=[
 ('u01',0.00,1.70),('u02',1.70,3.35),('u03',3.35,5.30),('u04',5.30,7.00),('u05',7.00,9.30),('u06',9.30,11.60),
 ('u07',11.60,14.00),('u08',14.00,16.95),('u09',16.95,18.80),('u10',18.80,20.90),('u11',20.90,23.70),
 ('u12',23.70,25.90),('u13',25.90,28.50),('u14',28.50,31.30),('u15',31.30,34.15),('u16',34.15,35.90),('u17',35.90,39.55),
 ('u18',39.55,41.60),('u19',41.60,45.30),('u20',45.30,47.65),('u21',47.65,52.55)]
FPS=24
def frames_of(name):
    for n,a,b in SHOTS:
        if n==name: return round(b*FPS)-round(a*FPS)
REG={}
def shot(f): REG[f.__name__]=f; return f

def cam_move(n, p0, t0, p1, t1, lens=(50,50), dof=None, ease_=True):
    c=camera(p0,t0,lens[0],dof=dof)
    key_cam(c,[(1,p0,t0,lens[0]),(n,p1,t1,lens[1])])
    if dof:
        import math
        d=c.data.dof; d.focus_object=None
        for f,p,t in ((1,p0,t0),(n,p1,t1)):
            d.focus_distance=math.dist(p,t); d.keyframe_insert('focus_distance',frame=f)
    return c
def kf_focus(c,dof): pass

def drop(obj, f0, z0, z1, n_bounce=3, rest=.35):
    """Caída con rebotes (gravedad real, restitución)."""
    g=9.81; z=z0; v=0.; f=f0; dt=1/FPS; e=.45
    obj.location.z=z0; obj.keyframe_insert('location',frame=f,index=2)
    b=0
    while b<=n_bounce and f<f0+60:
        v-=g*dt; z+=v*dt; f+=1
        if z<=z1:
            z=z1; v=-v*e; b+=1
        obj.location.z=z; obj.keyframe_insert('location',frame=f,index=2)

# ---------------------------------------------------------------- 1. gancho: macro de las 12 uvas, reloj al fondo
@shot
def u01(n):
    D=sets.set_table()
    cam_move(n,(0.06,-.24,.07),(0,0,.016),(0.02,-.20,.055),(0,.005,.014),(70,75),dof=(.215,6.))
# 2. la esfera del reloj a las 23:59 en la torre (contrapicado)
@shot
def u02(n):
    D=sets.set_clockface()
    root,hh,mh=D['clock']; props.set_time(hh,mh,59)
    kf(mh,'rotation_euler',[(1,(0,0,-math.radians(354))),(n,(0,0,-math.radians(357)))])
    cam_move(n,(-1.6,-4.2,15.6),(0,0,17.3),(-.8,-3.4,16.4),(0,0,17.3),(45,55))
# 3. «como una burla»: una uva cae y rebota en el plato
@shot
def u03(n):
    D=sets.set_table(twelve=True)
    g=props.grape((0.012,-.02,.25),.0105,D['gm'])
    drop(g,6,.25,.0065+.0115,3)
    kf(g,'rotation_euler',[(6,(0,0,0)),(40,(2.5,1.2,0))])
    cam_move(n,(0.0,-.26,.05),(0,0,.02),(0.05,-.22,.045),(0,0,.02),(60,60),dof=(.255,5.))
# 4. finales del XIX: mesa burguesa con candelabro y cristal
@shot
def u04(n):
    D=sets.set_table(cloth_col=(0.42,0.33,0.22),flutes=3)
    for f in D['flames']:
        kf(f,'scale',[(k,(.004,.004,.011*(1+.15*math.sin(k*1.7)))) for k in range(1,n+1,3)])
    cam_move(n,(-.45,-.3,.17),(0,.2,.09),(-.32,-.38,.15),(0,.2,.09),(40,45),dof=(.55,3.5))
# 5. la burguesía copia de Francia: botella de cava, el corcho salta
@shot
def u05(n):
    D=sets.set_table(twelve=False,flutes=2)
    bo=D['bottle']
    cork=prim('cyl',loc=(bo.location.x,bo.location.y,.345),scale=(.0125,.0125,.014),mat=mats.wood('cork',(0.55,0.4,0.22),(0.75,0.6,0.4),20.,.8,0.),vertices=24)
    f0=int(n*.45)
    kf(cork,'location',[(1,cork.location.copy()),(f0,cork.location.copy())],interp='LINEAR')
    p=cork.location.copy()
    for k in range(1,14):
        t=k/FPS; cork.location=(p.x+.6*t,p.y-.3*t,p.z+2.5*t-4.9*t*t); cork.keyframe_insert('location',frame=f0+k)
    kf(cork,'rotation_euler',[(f0,(0,0,0)),(f0+14,(8,3,0))],interp='LINEAR')
    # espuma: burbujas que salen del cuello
    bubbles(40,lambda r:(bo.location.x+r.uniform(-.006,.006),bo.location.y+r.uniform(-.006,.006),.335),f0,f0+30,rise=(.15,.35),size=(.002,.005),wobble=.01,name='foam')
    cam_move(n,(-.05,-.32,.30),(-.16,.16,.27),(-.08,-.26,.33),(-.16,.16,.3),(55,60),dof=(.5,2.8))
# 6. uvas y champán: cava en las copas con burbujas
@shot
def u06(n):
    D=sets.set_table(twelve=True,flutes=2)
    for fl in D['flutes']:
        x,y=fl.location.x,fl.location.y
        bubbles(30,lambda r,x=x,y=y:(x+r.uniform(-.006,.006),y+r.uniform(-.006,.006),.115),1,n,rise=(.03,.06),size=(.0008,.0016),wobble=.002,life=60,name='bub')
    cam_move(n,(.34,-.32,.2),(.16,.12,.14),(.28,-.36,.18),(.16,.12,.14),(50,55),dof=(.5,2.8))
# 7. 1882, Puerta del Sol de noche (plano general)
@shot
def u07(n):
    D=sets.set_sol()
    cam_move(n,(-9,-30,2.),(0,8,9),(-5,-26,3.5),(0,8,10),(28,30))
# 8. «a comer uvas para reírse de ellos»: uvas sobre los adoquines mojados, la torre al fondo
@shot
def u08(n):
    D=sets.set_sol()
    gm=mats.grape()
    random.seed(3)
    for i in range(12):
        props.grape((random.uniform(-.25,.25),-6.4+random.uniform(-.25,.25),.011),.011,gm)
    props.bunch((0.25,-6.2,.13),26,.011,gm,seed=8,length=.12)
    cam_move(n,(-.3,-7.2,.06),(0,7,12),(.15,-7.0,.09),(0,7,14),(24,26))
# 9. 1909: viñedo al atardecer
@shot
def u09(n):
    D=sets.set_vine()
    cam_move(n,(-0.6,-2.6,.35),(1.2,-1.1,.3),(0.1,-2.9,.55),(1.4,-1.0,.3),(35,40),dof=(2.,3.))
# 10. cosecha enorme: cajas a rebosar
@shot
def u10(n):
    D=sets.set_vine()
    cam_move(n,(0.2,-3.0,.9),(1.2,-1.1,.35),(0.7,-2.6,.75),(1.3,-1.1,.35),(40,45),dof=(2.,4.))
# 11. «uvas de la suerte»: cartel en la caja
@shot
def u11(n):
    D=sets.set_vine()
    c=D['crates'][0]
    wd=bpy.data.materials['crate']
    sign=prim('cube',loc=(1.1,-1.42,.2),scale=(.2,.006,.06),rot=(0,0,.1),mat=mats.wood('signw',(0.8,0.7,0.5),(0.9,0.82,0.62),5.,.8,0.))
    t=text3d('UVAS DE LA SUERTE',(1.1+.008,-1.43,.19),.045,pbr('ink',(0.35,0.05,0.03),.6),rot=(math.pi/2,0,.1),extrude=.001)
    cam_move(n,(0.75,-2.2,.45),(1.1,-1.42,.2),(0.95,-1.9,.3),(1.1,-1.42,.2),(45,60),dof=(.55,2.))
# 12. la física: esfera del reloj, minutero llega a las 12
@shot
def u12(n):
    D=sets.set_clockface()
    root,hh,mh=D['clock']
    kf(mh,'rotation_euler',[(1,(0,0,-math.radians(356))),(n,(0,0,-math.radians(360)))])
    kf(hh,'rotation_euler',[(1,(0,0,-math.radians(359.7))),(n,(0,0,-math.radians(360)))])
    cam_move(n,(0,-5,17.3),(0,0,17.3),(0,-3.6,17.3),(0,0,17.3),(50,55))
# 13. la campana golpea: 12 campanadas en ~36 s
@shot
def u13(n):
    D=sets.set_sol()
    cam_move(n,(7,-8,1.6),(0,7,13),(4,-6,1.2),(0,7,14),(32,36))
# 14. tres segundos por uva: 12 uvas en fila
@shot
def u14(n):
    D=sets.set_slate()
    gm=mats.grape()
    for i in range(12):
        g=props.grape(((i-5.5)*.03,0,.012),.011,gm,rot=(0,0,i))
    D['spot'].data.spot_size=math.radians(50)
    cam_move(n,(-.25,-.22,.09),(-.08,0,.012),(.1,-.25,.09),(.08,0,.012),(45,45),dof=(.3,6.))
# 15. corte transversal: uva con pepitas vs sin pepitas
@shot
def u15(n):
    D=sets.set_board()
    a=sets.half_grape((-.019,0,.018+.013),.013,2,rot=(math.pi,0,.2),name='conpep')
    b=sets.half_grape((.019,0,.018+.010),.010,0,rot=(math.pi,0,-.2),name='sinpep')
    props.grape((-.06,.03,.03),.013,stem=True); props.grape((.06,.035,.028),.010,stem=True)
    cam_move(n,(0,-.12,.09),(0,0,.022),(0,-.1,.075),(0,0,.022),(32,36),dof=(.13,8.))
# 16. a los niños, cortadas: el cuchillo parte la uva en cuartos
@shot
def u16(n):
    D=sets.set_board()
    kn=D['knife']
    kn.location=(0,0,.06); kn.rotation_euler=(0,0,math.pi/2)
    g=props.grape((0,0,.018+.0115),.0115,stem=False,rot=(0,0,0))
    kf(kn,'location',[(1,(0,0,.07)),(int(n*.35),(0,0,.03)),(int(n*.55),(0,.02,.06)),(n,(0,.06,.09))])
    kf(g,'hide_render',[(1,False),(int(n*.36),True)],interp='CONSTANT')
    for k,(x,rz) in enumerate([(-1,0),(1,math.pi)]):
        h=sets.half_grape((x*.0002,0,.018+.0115),.0115,1,rot=(math.pi/2,0,rz+math.pi/2),name=f'h{k}')
        kf(h,'hide_render',[(1,True),(int(n*.36),False)],interp='CONSTANT')
        kf(h,'location',[(int(n*.36),h.location.copy()),(int(n*.7),(x*.014,0,.018+.0115))])
        kf(h,'rotation_euler',[(int(n*.36),h.rotation_euler.copy()),(int(n*.7),(math.pi,0,rz))])
    cam_move(n,(.03,-.12,.13),(0,0,.02),(.02,-.1,.11),(0,0,.02),(50,55),dof=(.17,6.))
# 17. tráquea de un niño en corte, la uva entera tiene su tamaño
@shot
def u17(n):
    D=sets.set_trachea()
    R=D['R']
    g=props.grape((0,-.06,0),R*.92,mats.grape(),rot=(0,0,0))
    kf(g,'location',[(1,(0,-.06,0)),(int(n*.6),(0,-.012,0)),(n,(0,-.008,0))])
    cam_move(n,(.06,-.05,.05),(0,-.01,0),(.035,-.03,.03),(0,-.01,0),(45,55),dof=(.065,5.))
# 18. si no te da tiempo: plato con uvas de sobra, el reloj marca las 12
@shot
def u18(n):
    D=sets.set_table()
    for g in D['grapes'][7:]: g.hide_render=True
    cam_move(n,(0.02,-.26,.06),(0,0,.015),(0.07,-.2,.085),(0,0,.015),(60,66),dof=(.24,5.5))
# 19. la suerte no está demostrada; el atragantamiento, sí: una uva bajo el foco
@shot
def u19(n):
    D=sets.set_slate()
    props.grape((0,0,.012),.011,mats.grape())
    kf(D['spot'].data,'energy',[(1,18),(int(n*.7),18),(int(n*.78),6)])
    cam_move(n,(0,-.12,.05),(0,0,.012),(0.01,-.08,.03),(0,0,.012),(55,70),dof=(.12,6.))
# 20. ¿llegas a la última uva? fuegos artificiales sobre la torre y brindis
@shot
def u20(n):
    D=sets.set_sol()
    sets.fireworks((0,8,34),2,n_burst=7)
    cam_move(n,(-2,-28,2.),(0,8,14),(2,-26,1.8),(0,8,16),(26,26))
# 21. cierre de marca: uvas desenfocadas y bokeh (el logo va en el montaje)
@shot
def u21(n):
    D=sets.set_table(bokeh=True)
    cam_move(n,(0.0,-.22,.05),(0,0,.016),(0.0,-.26,.07),(0,0,.016),(80,80),dof=(.08,1.2))
