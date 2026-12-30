# Plano a plano del vídeo (24 fps). Cada función construye la escena de su plano con fotogramas 1..n.
import bpy, math, random, json
from mathutils import Vector, Euler
from lib import *
import subm, sets, fx, human
FPS=24
TL=json.load(open('/root/work/sub2/orig/submarino/audio/tl.json'))
SHOTS=[  # nombre, inicio, fin (s)
 ('s01',0.0,2.6),('s02',2.6,TL['onboard']),('s03',TL['onboard'],TL['question']),
 ('s04',TL['question'],8.9),('s05',8.9,TL['vents']),('s06',TL['vents'],12.0),('s07',12.0,TL['flood']),
 ('s08',TL['flood'],TL['archi']),('s09',TL['archi'],19.5),('s10',19.5,TL['planes']),('s11',TL['planes'],25.0),
 ('s12',25.0,TL['trim']),('s13',TL['trim'],TL['m100']),('s14',TL['m100'],TL['inner']),('s15',TL['inner'],37.2),
 ('s16',37.2,TL['hatch']),('s17',TL['hatch'],41.9),('s18',41.9,TL['shrink']),('s19',TL['shrink'],45.9),
 ('s20',45.9,TL['motor']),('s21',TL['motor'],TL['steam']),('s22',TL['steam'],TL['conv']),('s23',TL['conv'],TL['snorkel']),
 ('s24',TL['snorkel'],TL['air']),('s25',TL['air'],TL['electro']),('s26',TL['electro'],TL['co2']),('s27',TL['co2'],TL['scrub']),
 ('s28',TL['scrub'],TL['water']),('s29',TL['water'],TL['m300']),('s30',TL['m300'],TL['listen']),('s31',TL['listen'],TL['sound']),
 ('s32',TL['sound'],78.3),('s33',78.3,TL['ping']),('s34',TL['ping'],TL['blow']),('s35',TL['blow'],TL['rise']),
 ('s36',TL['rise'],TL['food']),('s37',TL['food'],89.3),('s38',89.3,TL['brand']),('s39',TL['brand'],TL['end']),
]
def frames_of(name):
    for n,a,b in SHOTS:
        if n==name: return round(b*FPS)-round(a*FPS)
REG={}
def shot(f):
    REG[f.__name__]=f; return f

# ---------- utilidades ----------
def uw_sub(dark=0.3, cut=False, interior=False, conv=False, shafts=True, rim=1., snow_n=1500, warm=True):
    P=subm.build(cutaway=cut, interior=interior or cut, conventional=conv)
    fc=sets.underwater(dark=dark, shafts=shafts, snow_n=snow_n)
    sets.rim_lights((0,0,0),rim*(1-0.6*dark),warm)
    return P,fc
def sub_cruise(P, n, speed=3.0, spin=True):
    r=P['root']; x0=r.location.x
    kf(r,'location',[(1,x0),(n,x0+speed*n/FPS)],index=0,interp='LINEAR')
    if spin and 'rotor' in P:
        kf(P['rotor'],'rotation_euler',[(1,0),(n,n/FPS*6)],index=0,interp='LINEAR')
    if 'turbrot' in P:
        kf(P['turbrot'],'rotation_euler',[(1,0),(n,n/FPS*12)],index=0,interp='LINEAR')
def finish(fc, dist=55.):
    apply_fog(fc, dist)
def headmod(turn_frames):
    """Gestos de cabeza: lista (frame, yaw, pitch) en grados -> interpolación."""
    def m(f,name):
        if name!='Head' and name!='Neck': return None
        k=0.6 if name=='Head' else 0.4
        pts=turn_frames
        if f<=pts[0][0]: y,p=pts[0][1],pts[0][2]
        elif f>=pts[-1][0]: y,p=pts[-1][1],pts[-1][2]
        else:
            for (a,ya,pa),(b,yb,pb) in zip(pts,pts[1:]):
                if a<=f<=b:
                    t=ease((f-a)/(b-a)); y=ya+(yb-ya)*t; p=pa+(pb-pa)*t; break
        from mathutils import Quaternion
        return Euler((math.radians(p*k),math.radians(y*k),0)).to_quaternion()
    return m
def person(name, loc, rot, n, action='Idle', heads=None, beard=True, speed=1., offset=0, cap=True):
    a=human.make_person(name,beard=beard,hat=not cap and False,action=None,loc=loc,rot=rot)
    if not cap:
        for o in list(bpy.data.objects):
            if o.parent==a and o.parent_type=='BONE': o.hide_render=True
    human.retarget(a,action,speed,offset,frames=(1,n),mods=headmod(heads) if heads else None)
    return a
def ring_section(person_on=True, n=48, heads=None, compress=None):
    """Rodaja del casco resistente (acero + cuadernas) con tripulante dentro. Eje X."""
    steel=pbr('rsteel',(0.5,0.52,0.55),.35,.9)
    cutface=pbr('rcut',(0.75,0.45,0.3),.4,.8,emit=(0.9,0.4,0.2),es=.3)
    root=empty('ring')
    rr=3.75; t=.22
    import bmesh
    bm=bmesh.new()
    seg=96
    for (x,ro,ri) in [(-2.5,rr+t,rr),(2.5,rr+t,rr)]:
        pass
    # tubo con caras
    def tube(x0,x1,ro,ri,mat,name):
        V=[];F=[]
        for i,x in enumerate((x0,x1)):
            for r in (ro,ri):
                for j in range(seg):
                    a=2*math.pi*j/seg; V.append((x,r*math.cos(a),r*math.sin(a)))
        def idx(i,k,j): return i*2*seg+k*seg+j%seg
        for j in range(seg):
            F.append((idx(0,0,j),idx(0,0,j+1),idx(1,0,j+1),idx(1,0,j)))   # exterior
            F.append((idx(0,1,j),idx(1,1,j),idx(1,1,j+1),idx(0,1,j+1)))   # interior
            F.append((idx(1,0,j),idx(1,0,j+1),idx(1,1,j+1),idx(1,1,j)))   # cara de corte +x
            F.append((idx(0,0,j),idx(0,1,j),idx(0,1,j+1),idx(0,0,j+1)))   # -x
        o=mesh_obj(name,V,F,mat); return o
    hull=tube(-2.6,1.2,rr+t,rr,steel,'rhull'); parent(hull,root)
    for x in (-2.0,0.6):
        fr=tube(x-.08,x+.08,rr,rr-.35,steel,'rframe'); parent(fr,root)
    face=prim('cube',(1.21,0,0),(.001,.001,.001),mat=cutface)  # placeholder material slot
    deck=prim('cube',(-1,0,-1.25),(2.2,3.25,.05),mat=pbr('rdeck',(0.08,0.085,0.09),.4,.5)); parent(deck,root)
    light('AREA',(-0.5,0,3.0),220,(1.0,0.85,0.7),size=2.5,rot=(0,0,0),name='inL',shadow=True)
    light('AREA',(6,-4,4),1800,(0.4,0.75,1.0),size=6,target=(0,0,0),name='rimR')
    light('AREA',(5,6,-3),900,(1.0,0.55,0.3),size=5,target=(0,0,0),name='rimW')
    if compress:
        for i,(f,s) in enumerate(compress):
            root.scale=(1,s,s); root.keyframe_insert('scale',frame=f)
    if person_on:
        a=person('crew',(-.6,0,-1.2),math.radians(70),n,'Idle',heads or [(1,0,0),(n,0,-25)])
        return root,a
    return root,None

# ---------- planos ----------
@shot
def s01(n):
    P,fc=uw_sub(0.45)
    sub_cruise(P,n,2.0)
    fx.radial_arrows((2,0,0),[6,14,22],13,5.6,4,n,per_ring=9,length=3.0)
    c=camera((16,-14,-2.5),(8,0,1.5),22)
    key_cam(c,[(1,(18,-13,-3.5),(10,0,1.5),22),(n,(14,-11.5,-1.0),(10,0,2.0),26)])
    finish(fc,60)
@shot
def s02(n):
    sets.underwater(dark=0.6,shafts=False,snow_n=500,snow_box=((-20,-20,-20),(20,20,20)))
    root,a=ring_section(True,n,[(1,0,0),(n*0.4,0,-28),(n,10,-30)])
    fx.radial_arrows((0,0,0),[-1.8,0.2],9.5,4.25,3,n,per_ring=12,length=2.6,scale=.8)
    c=camera((9.5,-4.0,0.6),(-0.6,0,-0.1),18)
    key_cam(c,[(1,(10.5,-4.4,0.5),(-0.6,0,-0.2),17),(n,(8.6,-3.4,0.8),(-0.6,0,0.1),20)])
    finish((0.006,0.03,0.05),40)
@shot
def s03(n):
    sets.interior(16,1.0,periscope=False)
    person('cmd',(-0.5,-0.3,-1.2),math.radians(74),n,'Idle',[(1,45,0),(n*0.4,45,0),(n*0.8,-5,-4),(n,-5,-4)])
    person('crew2',(-4.2,1.8,-1.2),math.radians(170),n,'Idle',None,beard=False,offset=20)
    c=camera((2.6,-1.2,.55),(-0.5,-0.3,.55),30,dof=(3.1,2.2))
    key_cam(c,[(1,(3.2,-1.4,.45),(-0.5,-0.3,.5),30),(n,(2.2,-1.0,.6),(-0.5,-0.3,.6),36)])
@shot
def s04(n):
    sets.sunset(4.,200.,.7,4.)
    oc=sets.ocean_surface(400,0.,1.4,1.2,1.,11,f0=1,f1=n)
    P=subm.build(interior=False); P['root'].location=(0,0,-1.2)
    sub_cruise(P,n,3.)
    c=camera((60,-22,1.2),(0,10,2.5),30)
    key_cam(c,[(1,(64,-24,1.0),(0,8,2.5),30),(n,(56,-20,1.6),(0,8,3.0),32)])
@shot
def s05(n):
    sets.sunset(4.,200.,.7,4.)
    sets.ocean_surface(300,0.,1.2,1.1,1.,11,f0=40,f1=40+n)
    P=subm.build(interior=False); P['root'].location=(0,0,-1.2)
    sub_cruise(P,n,1.5)
    a=person('cmd',(21.5,0.,R_top()-1.2),math.radians(40),n,'Idle',[(1,-30,5),(n,10,0)])
    kf(a.parent or a,'location',[(1,21.5),(n,21.5+1.5*n/FPS)],index=0,interp='LINEAR')
    c=camera((30,-9,9.2),(21.5,0,9.6),40)
    key_cam(c,[(1,(26.5,-5.5,10.0),(22.3,0,10.3),38),(n,(25.6,-4.6,10.2),(22.8,0,10.45),44)])
def R_top(): return subm.R+5.6
@shot
def s06(n):
    sets.sunset(4.,200.,.6,4.)
    sets.ocean_surface(300,0.,1.0,1.0,1.,11,f0=80,f1=80+n)
    P=subm.build(interior=False); P['root'].location=(0,0,-1.6)
    vents=[(x,y) for x in (34,36,38,40) for y in (-.8,.8)]
    fx.ballistic(600,lambda r:(lambda v:(v[0]+r.uniform(-.15,.15),v[1]+r.uniform(-.15,.15),subm.r_of(v[0])-1.6))(r.choice(vents)),1,n,
        lambda r:(r.uniform(-.8,.8),r.uniform(-.8,.8),r.uniform(7,13)),life=(18,30),size=(.02,.05),drag=.5,grow=1.)
    c=camera((44,-7,2.2),(36,0,4),26)
    key_cam(c,[(1,(45,-8,1.8),(36,0,3.5),26),(n,(43,-6.5,2.4),(36,0,5),24)])
@shot
def s07(n):
    sets.sunset(4.,200.,.6,4.)
    sets.ocean_surface(400,0.,1.0,1.0,1.,11,f0=120,f1=120+n)
    P=subm.build(interior=False); r=P['root']
    kf(r,'location',[(1,-1.6),(n,-3.2)],index=2)
    vents=[(x,y) for x in (34,36,38,40,-36,-38) for y in (-.8,.8)]
    fx.ballistic(600,lambda r:(lambda v:(v[0]+r.uniform(-.2,.2),v[1]+r.uniform(-.2,.2),subm.r_of(v[0])-1.8))(r.choice(vents)),1,n,
        lambda r:(r.uniform(-1.,1.),r.uniform(-1.,1.),r.uniform(6,12)),life=(18,30),size=(.04,.09),drag=.5,grow=1.)
    c=camera((55,-55,45),(0,0,0),30)
    key_cam(c,[(1,(48,-46,30),(4,0,0),30),(n,(40,-40,25),(4,0,0),32)])
@shot
def s08(n):
    P,fc=uw_sub(0.1,cut=True,interior=True)
    r=P['root']; r.location=(0,0,-6)
    kf(r,'location',[(1,-6),(n,-11)],index=2)
    subm.set_cut([(1,0.)])
    w=P['ballast'][0]
    knode(w['level'],[(1,-4.5),(n,4.5)])
    fx.ballistic(120,lambda r:(r.uniform(34,44),r.uniform(-1.5,1.5),subm.r_of(39)+0.2),1,n,lambda r:(r.uniform(-.4,.4),r.uniform(-.4,.4),r.uniform(1.5,3)),life=(30,50),size=(.06,.18),g=-2.,drag=1.5,grow=.5,mat=glass('bubm',(0.85,0.95,1.0),.35,.02),name='bub')
    sets.ocean_surface(300,4.,0.8,1.0,1.,10,f0=1,f1=n)
    c=camera((38,-16,-6),(38,0,-6.5),30)
    key_cam(c,[(1,(48,-26,-7),(38,0,-5),30),(n,(45,-23,-10),(38,0,-8.5),30)])
    finish(fc,70)
@shot
def s09(n):
    P,fc=uw_sub(0.3)
    sub_cruise(P,n,1.0)
    r=P['root']; kf(r,'location',[(1,0),(n*0.5,0.25),(n,0)],index=2)
    w=fx.arrow('wArr',18,fx.copper_mat(),1.6,5.,3.6); w.location=(6,0,-23.0)
    b=fx.arrow('bArr',18,fx.blue_mat(),1.6,5.,3.6); b.location=(6,0,23.0); b.rotation_euler=(math.pi,0,0)
    for o in (w,b):
        o.scale=(0,0,0); o.keyframe_insert('scale',frame=6); o.scale=(1,1,1); o.keyframe_insert('scale',frame=16)
        parent(o,r)
    c=camera((52,-34,-2),(4,0,1),24)
    key_cam(c,[(1,(60,-40,-2),(4,0,0),22),(n,(54,-36,0),(4,0,0),22)])
    finish(fc,70)
@shot
def s10(n):
    P,fc=uw_sub(0.3)
    sub_cruise(P,n,1.0)
    w=fx.arrow('wArr',18,fx.copper_mat(),1.6,5.,3.6); w.location=(6,0,-23.0)
    b=fx.arrow('bArr',18,fx.blue_mat(),1.6,5.,3.6); b.location=(6,0,23.0); b.rotation_euler=(math.pi,0,0)
    parent(w,P['root']); parent(b,P['root'])
    c=camera((-30,-34,-18),(4,0,0),22)
    key_cam(c,[(1,(-36,-40,-22),(4,0,0),20),(n*0.5,(-8,-52,-18),(5,0,0),20),(n,(20,-50,-16),(6,0,0),20)])
    finish(fc,75)
@shot
def s11(n):
    P,fc=uw_sub(0.3)
    sub_cruise(P,n,1.5)
    for f in P['fins']:
        kf(f,'rotation_euler',[(1,0),(int(n*0.3),0),(int(n*0.75),math.radians(20)),(n,math.radians(20))],index=2)
    for b in P['bow']:
        kf(b,'rotation_euler',[(1,0),(int(n*0.3),0),(int(n*0.75),math.radians(16)),(n,math.radians(16))],index=1)
    c=camera((-58,-11,4),(-42,0,0),26)
    key_cam(c,[(1,(-60,-12,5),(-42,0,0),26),(n,(-55,-13,2),(-41,0,0.5),24)])
    finish(fc,60)
@shot
def s12(n):
    P,fc=uw_sub(0.35)
    r=P['root']
    for f in P['fins']: f.rotation_euler[2]=math.radians(20)
    kf(r,'rotation_euler',[(1,0),(n,math.radians(9))],index=1)
    kf(r,'location',[(1,0),(n,4*n/FPS)],index=0,interp='LINEAR')
    kf(r,'location',[(1,0),(n,-6)],index=2)
    c=camera((75,-30,-4),(5,0,-2),28)
    key_cam(c,[(1,(70,-35,2),(0,0,0),28),(n,(78,-28,-6),(14,0,-5),28)])
    finish(fc,75)
@shot
def s13(n):
    P,fc=uw_sub(0.35,cut=True,interior=True)
    subm.set_cut([(1,0.)])
    r=P['root']; kf(r,'rotation_euler',[(1,math.radians(6)),(n,0)],index=1)
    tf,ta=P['trim']
    knode(tf['level'],[(1,tf['z1']),(n,tf['z0']+.2)]); knode(ta['level'],[(1,ta['z0']+.2),(n,ta['z1'])])
    subm.anim_flow(P['trimpipe'],1,n,-.06,10.)
    for w in P['ballast']: knode(w['level'],[(1,5.)])
    c=camera((0,-62,-14),(0,0,-1.5),30)
    key_cam(c,[(1,(6,-62,-15),(0,0,-1.5),30),(n,(-4,-58,-11),(0,0,-1.5),30)])
    finish(fc,90)
@shot
def s14(n):
    P,fc=uw_sub(0.45,interior=True)
    sub_cruise(P,n,1.)
    subm.set_fade([(1,1.),(int(n*0.25),1.),(int(n*0.8),0.0)])
    for w in P['ballast']: knode(w['level'],[(1,5.)])
    c=camera((30,-24,9),(2,0,0),26)
    key_cam(c,[(1,(32,-25,10),(4,0,0),26),(n,(22,-20,6),(1,0,0),26)])
    finish(fc,70)
@shot
def s15(n):
    sets.underwater(dark=0.6,shafts=False,snow_n=500,snow_box=((-20,-20,-20),(20,20,20)))
    root,a=ring_section(True,n,[(1,25,-10),(n,30,-25)])
    fx.radial_arrows((0,0,0),[-1.5,0.4],8.5,4.25,2,n,per_ring=14,length=2.4,scale=.7)
    c=camera((6,2.6,-0.2),(-0.6,0,0.3),16)
    key_cam(c,[(1,(6.5,3.0,-0.4),(-0.6,0,0.2),16),(n,(5.4,2.0,0.1),(-0.6,0,0.4),18)])
    finish((0.006,0.03,0.05),40)
@shot
def s16(n):
    sets.interior(16,0.35,periscope=False)
    light('AREA',(0,0,3.2),500,(0.75,0.85,1.0),size=8,rot=(0,0,0),name='white')
    a=person('cmd',(5,0,-1.2),math.radians(-90),n,'Walk',[(1,0,0)])
    kf(a.parent or a,'location',[(1,5.),(n,5-1.45*n/FPS)],index=0,interp='LINEAR')
    c=camera((-4.5,-0.4,.5),(3,0,.4),30,dof=(6,2.8))
    key_cam(c,[(1,(-4.5,-0.4,.5),(4,0,.45),30),(n,(-4.0,-0.5,.55),(1.5,0,.5),30)])
@shot
def s17(n):
    sets.interior(16,0.8,hatch=True)
    person('cmd',(3.6,-0.5,-1.2),math.radians(60),n,'Idle',[(1,0,10),(n*0.4,0,-45),(n,0,-50)])
    c=camera((2.6,-1.6,0.05),(4.5,0,3.5),18)
    key_cam(c,[(1,(2.5,-1.7,-0.1),(4.4,0,3.4),18),(n,(2.8,-1.4,0.15),(4.5,0,3.55),20)])
@shot
def s18(n):
    P,fc=uw_sub(0.5,shafts=True)
    sub_cruise(P,n,0.6,spin=False)
    hm=pbr('hatchx',(0.03,0.035,0.04),.5,.3)
    h=prim('cyl',(10,0,subm.R+0.02),(.32,.32,.05),mat=hm,vertices=48); parent(h,P['root'])
    t=prim('torus',(10,0,subm.R+0.04),(1,1,1),mat=hm,major_radius=.36,minor_radius=.05,major_segments=48,minor_segments=8); parent(t,P['root'])
    big=fx.arrow('hArr',3.,fx.copper_mat(),.2,.8,.5)
    big.location=(10,0,subm.R+9); big.keyframe_insert('location',frame=1)
    big.location=(10,0,subm.R+.15); big.keyframe_insert('location',frame=int(n*0.45))
    big.location=(10,0,subm.R+.4); big.keyframe_insert('location',frame=int(n*0.7))
    big.location=(10,0,subm.R+.15); big.keyframe_insert('location',frame=n)
    parent(big,P['root'])
    fx.radial_arrows((10,0,0),[-1.2,1.2],subm.R+7,subm.R+.6,1,n,per_ring=6,length=2.,scale=.6,sides=lambda a:math.sin(a)>0.3)
    c=camera((14.5,-4.2,subm.R+2.4),(10,0,subm.R+.6),22)
    key_cam(c,[(1,(15,-4.6,subm.R+2.8),(10,0,subm.R+1.),22),(n,(13.4,-3.4,subm.R+1.9),(10.2,0,subm.R+.4),26)])
    finish(fc,50)
@shot
def s19(n):
    sets.underwater(dark=0.6,shafts=False,snow_n=500,snow_box=((-20,-20,-20),(20,20,20)))
    root,a=ring_section(True,n,[(1,0,-30),(n,15,-20)],compress=[(1,1.),(int(n*0.6),0.93),(n,0.92)])
    fx.radial_arrows((0,0,0),[-1.8,0.2],9.,4.25,2,n,per_ring=12,length=2.6,scale=.8)
    c=camera((7.5,-1.2,3.2),(-0.6,0,-0.3),20)
    key_cam(c,[(1,(8.0,-1.4,3.5),(-0.6,0,-0.3),19),(n,(7.0,-0.9,2.9),(-0.6,0,-0.3),21)])
    finish((0.006,0.03,0.05),40)
@shot
def s20(n):
    P,fc=uw_sub(0.45,cut=True,interior=True)
    subm.set_cut([(1,0.)])
    cp=P['comp']
    knode(cp['level'],[(1,cp['z1']),(n,cp['z0']+.35)])
    fx.ballistic(140,lambda r:(r.uniform(0,4),r.uniform(-.5,.5),-subm.R-0.2),1,n,lambda r:(r.uniform(-1,1),r.uniform(-1,1),r.uniform(-4,-2)),life=(20,40),size=(.05,.14),g=-1.5,drag=1.2,grow=.4,mat=glass('bubm',(0.85,0.95,1.0),.35,.02),name='bub')
    c=camera((4,-12,-5.5),(2,0,-2.4),24)
    key_cam(c,[(1,(5.5,-12.5,-5.5),(2,0,-2.4),24),(n,(1.,-11,-4.8),(2,0,-2.4),26)])
    finish(fc,60)
@shot
def s21(n):
    P,fc=uw_sub(0.5,cut=True,interior=True,shafts=False)
    subm.set_cut([(1,0.)])
    for p in P['pipes']: subm.anim_flow(p,1,n,.05,10.)
    knode(P['core'].data.materials[0].node_tree.nodes['Emission'].inputs[1],[(1,6.),(int(n*0.4),22.),(n,18.)])
    light('POINT',(-11,-1.8,0.2),900,(0.3,0.65,1.0),size=.8,name='cher')
    c=camera((-6,-11,1.5),(-10,0,0.3),24)
    key_cam(c,[(1,(-4,-12,2.0),(-9.5,0,0.4),24),(n,(-8,-9.5,1.0),(-10.5,0,0.2),24)])
    finish(fc,60)
@shot
def s22(n):
    P,fc=uw_sub(0.5,cut=True,interior=True,shafts=False)
    subm.set_cut([(1,0.)])
    for p in P['pipes']: subm.anim_flow(p,1,n,.05,10.)
    kf(P['turbrot'],'rotation_euler',[(1,0),(n,n/FPS*14)],index=0,interp='LINEAR')
    kf(P['rotor'],'rotation_euler',[(1,0),(n,n/FPS*5)],index=0,interp='LINEAR')
    knode(P['core'].data.materials[0].node_tree.nodes['Emission'].inputs[1],[(1,18.)])
    c=camera((-18,-10,1.5),(-22,0,.3),24)
    key_cam(c,[(1,(-17,-10.5,1.5),(-21,0,.3),24),(n,(-41,-11,1.0),(-46,0,0),26)])
    finish(fc,60)
@shot
def s23(n):
    P,fc=uw_sub(0.4,cut=True,interior=True,conv=True,shafts=False)
    subm.set_cut([(1,0.)])
    nd=P['batmat'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength']
    knode(nd,[(1,0.),(int(n*0.5),3.),(n,3.)])
    c=camera((-2,-11,-0.5),(-8,0,-2),22)
    key_cam(c,[(1,(0,-11.5,-0.2),(-7,0,-2),22),(n,(-6,-10.5,-1.0),(-8.5,0,-2),24)])
    finish(fc,60)
@shot
def s24(n):
    sets.sunset(4.,200.,.6,4.)
    sets.ocean_surface(300,0.,1.0,1.0,1.,11,f0=200,f1=200+n)
    P=subm.build(interior=False); P['root'].location=(0,0,-14.5)
    hm=P['hm']
    mast=prim('cyl',(22.5,0,0),(.3,.3,3.),mat=hm,vertices=24)
    head=prim('cube',(22.5,0,0),(.5,.3,.35),mat=hm); bevel(head,.08,3)
    kf(mast,'location',[(1,-6.),(int(n*0.5),0.6)],index=2)
    kf(head,'location',[(1,-2.8),(int(n*0.5),3.9)],index=2)
    fx.ballistic(60,lambda r:(22.5+r.uniform(-.15,.15),r.uniform(-.1,.1),4.3),int(n*0.55),n,lambda r:(r.uniform(.6,1.2),r.uniform(-.2,.2),r.uniform(.8,1.4)),life=(18,30),size=(.12,.22),g=0.,drag=.6,grow=2.2,mat=pbr('smoke',(0.55,0.55,0.58),.9,0.,alpha=.25),name='smoke')
    c=camera((30,-9,1.6),(22.5,0,1.8),32)
    key_cam(c,[(1,(31,-10,1.2),(22.5,0,1.5),32),(n,(29,-8,2.0),(22.5,0,2.6),36)])
def lab_cell(n, close=False):
    sets.studio()
    g=glass('cellg',(0.8,0.9,1.0),.12)
    tank=prim('cube',(0,0,1.0),(1.1,.6,1.0),mat=g); bevel(tank,.04,3)
    wm=pbr('cellw',(0.2,0.5,0.85),.05,0.,emit=(0.05,0.2,0.45),es=.4,alpha=.28)
    prim('cube',(0,0,.85),(1.05,.55,.85),mat=wm)
    el=pbr('elec',(0.15,0.16,0.18),.3,.9)
    for x in (-.55,.55):
        prim('cube',(x,0,.95),(.05,.35,.8),mat=el)
        prim('cyl',(x,0,2.05),(.04,.04,.3),mat=el)
    prim('cube',(0,0,2.4),(.75,.05,.05),mat=pbr('wire',(0.8,0.3,0.1),.3,.8))
    # H2 (cátodo, izquierda) el doble que O2 (ánodo, derecha)
    fx.ballistic(140*(3 if close else 1),lambda r:(-.55+r.uniform(-.06,.06),r.uniform(-.3,.3),r.uniform(.25,1.5)),1,n,lambda r:(r.uniform(-.05,.05),0,.0),life=(24,40),size=(.03,.06) if close else (.015,.035),g=-1.2,drag=2.,grow=.2,mat=glass('bubh',(0.95,1,1),.5,.02),name='h2')
    fx.ballistic(70*(3 if close else 1),lambda r:(.55+r.uniform(-.06,.06),r.uniform(-.3,.3),r.uniform(.25,1.5)),1,n,lambda r:(r.uniform(-.05,.05),0,.0),life=(24,40),size=(.03,.06) if close else (.015,.035),g=-1.2,drag=2.,grow=.2,mat=glass('bubh',(0.95,1,1),.5,.02),name='o2',seed=9)
    light('POINT',(0,-.2,1.0),40,(0.3,0.7,1.0),size=.3,name='cellL')
    if close:
        c=camera((-0.5,-3.4,1.5),(-0.2,0,1.1),38); key_cam(c,[(1,(-0.7,-3.6,1.4),(-0.2,0,1.05),36),(n,(-0.4,-3.1,1.6),(-0.2,0,1.2),42)])
    else:
        c=camera((1.6,-4.2,2.0),(0,0,1.1),32); key_cam(c,[(1,(2.2,-4.4,2.2),(0,0,1.1),32),(n,(0.8,-3.8,1.8),(0,0,1.1),34)])
@shot
def s25(n): lab_cell(n,False)
@shot
def s26(n): lab_cell(n,True)
@shot
def s27(n):
    sets.studio(glow=(0.3,0.5,0.8))
    a=person('cmd',(0,0,0),math.radians(25),n,'Idle',[(1,10,0),(n,-5,5)])
    # CO2 exhalado: partículas grises que salen de la boca
    if False: fx.ballistic(90,lambda r:(r.uniform(-.03,.03),-0.18,1.66+r.uniform(-.02,.02)),int(n*0.25),n,lambda r:(r.uniform(-.2,.2),r.uniform(-.9,-.5),r.uniform(-.05,.15)),life=(30,50),size=(.006,.016),g=-.05,drag=1.2,grow=1.5,mat=pbr('co2m',(0.6,0.62,0.66),.6,0.,emit=(0.6,0.65,0.7),es=.6),name='co2')
    c=camera((0.9,-1.4,1.68),(0,-.1,1.6),55,dof=(1.6,2.4))
    key_cam(c,[(1,(1.0,-1.5,1.7),(0,-.15,1.6),52),(n,(0.7,-1.2,1.66),(0,-.25,1.6),60)])
@shot
def s28(n):
    sets.studio()
    st=pbr('scr_st',(0.55,0.58,0.62),.35,.85)
    col=prim('cyl',(0,0,1.6),(.6,.6,1.6),mat=st,vertices=48)
    for z in (.7,1.3,1.9,2.5):
        prim('torus',(0,0,z),(1,1,1),mat=pbr('band',(0.2,0.8,0.6),.3,.2,emit=(0.1,0.9,0.6),es=2.),major_radius=.61,minor_radius=.04,major_segments=48,minor_segments=6)
    prim('cyl',(-1.6,0,.8),(.12,.12,1.),(0,math.pi/2,0),mat=st,vertices=16)
    prim('cyl',(1.5,0,2.6),(.1,.1,.9),(0,math.pi/2,0),mat=st,vertices=16)
    co2=pbr('co2m',(0.6,0.62,0.66),.6,0.,emit=(0.6,0.65,0.7),es=.8)
    fx.ballistic(160,lambda r:(-3.2+r.uniform(-.3,.3),r.uniform(-.25,.25),.8+r.uniform(-.2,.2)),1,n,lambda r:(r.uniform(2.2,2.8),r.uniform(-.1,.1),r.uniform(-.05,.05)),life=(24,30),size=(.03,.06),g=0.,drag=.01,grow=0.,mat=co2,name='co2in')
    fx.ballistic(50,lambda r:(.7,r.uniform(-.06,.06),2.6+r.uniform(-.06,.06)),int(n*0.3),n,lambda r:(r.uniform(2.,2.5),0,0),life=(20,28),size=(.04,.07),g=0.,drag=.01,grow=0.,mat=pbr('co2c',(0.7,0.4,0.3),.5,0.,emit=(1.0,0.5,0.25),es=1.),name='co2out',seed=4)
    c=camera((2.2,-5.0,2.2),(0,0,1.6),28)
    key_cam(c,[(1,(3.0,-5.2,2.0),(0,0,1.5),28),(n,(1.0,-4.6,2.4),(0,0,1.7),30)])
@shot
def s29(n):
    sets.studio()
    g=glass('dg',(0.85,0.9,1.0),.15)
    fl=prim('sphere',(-.9,0,.9),(.6,.6,.6),mat=g,segments=48,ring_count=24)
    prim('sphere',(-.9,0,.85),(.55,.55,.45),mat=pbr('seaw',(0.15,0.4,0.55),.05,0.,emit=(0.05,0.25,0.4),es=.5,alpha=.6),segments=32,ring_count=16)
    prim('cyl',(-.9,0,.15),(.65,.65,.15),mat=pbr('heater',(0.2,0.05,0.02),.4,.3,emit=(1.0,0.3,0.05),es=4.))
    cu=bpy.data.curves.new('coil','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.05
    sp=cu.splines.new('POLY'); pts=[(-.9,0,1.5),(-.9,0,2.2),(-.3,0,2.3)]+[(0+.25*math.cos(t),.25*math.sin(t),2.2-t*.12) for t in [i*.4 for i in range(25)]]+[(.25,0,.9),(.9,0,.9)]
    sp.points.add(len(pts)-1)
    for i,p in enumerate(pts): sp.points[i].co=(*p,1)
    co=link(bpy.data.objects.new('coil',cu)); cu.materials.append(g)
    cup=prim('cyl',(.95,0,.35),(.3,.3,.35),mat=g,vertices=48)
    prim('cyl',(.95,0,.2),(.27,.27,.2),mat=pbr('fresh',(0.6,0.85,1.0),.05,0.,emit=(0.3,0.6,0.9),es=.6,alpha=.5),vertices=32)
    fx.ballistic(90,lambda r:(-.9+r.uniform(-.25,.25),r.uniform(-.25,.25),1.0),1,n,lambda r:(0,0,r.uniform(.6,1.)),life=(20,30),size=(.02,.05),g=0.,drag=.3,grow=1.5,mat=fx.fade_mat('steam',(0.9,0.95,1.0),1.2),name='vap')
    fx.ballistic(14,lambda r:(.9,0,.85),1,n,lambda r:(0,0,0),life=(10,14),size=(.03,.04),g=9.81,drag=.1,grow=0.,mat=pbr('drop',(0.6,0.85,1.0),.05,0.,emit=(0.3,0.6,1.0),es=1.),name='drop')
    c=camera((0.6,-4.0,1.5),(0,0,1.1),32)
    key_cam(c,[(1,(1.2,-4.2,1.4),(0,0,1.1),32),(n,(-0.2,-3.8,1.7),(0,0,1.2),34)])
@shot
def s30(n):
    P,fc=uw_sub(0.95,shafts=False,rim=0.9,snow_n=600)
    sub_cruise(P,n,1.5)
    knode(P['sonar_em'],[(1,0.),(int(n*0.55),0.),(n,0.4)])
    subm.set_cut([(1,-50.)])
    # el sónar se ve a través del casco: mostrar solo la proa en corte suave
    c=camera((70,-28,4),(30,0,0),30)
    key_cam(c,[(1,(78,-32,6),(30,0,0),30),(n,(66,-24,3),(34,0,0),32)])
    finish(fc,45)
@shot
def s31(n):
    sets.interior(16,0.12)
    a=person('sonar',(0,1.75,-1.2),math.radians(180),n,'Idle',[(1,0,10),(n,8,14)],beard=False)
    # cascos de sónar
    bpy.context.view_layer.update()
    hmesh=[o for o in bpy.data.objects if o.parent==a and 'Wolf3D_Head' in o.name][0]
    vs=[hmesh.matrix_world@v.co for v in hmesh.data.vertices]
    from mathutils import Vector as V_
    hc=V_((sum(v.x for v in vs)/len(vs),sum(v.y for v in vs)/len(vs),(max(v.z for v in vs)+min(v.z for v in vs))/2)); hw=(max(v.x for v in vs)-min(v.x for v in vs))/2
    hp=hc-V_((0,0,0.06))
    band=prim('torus',(hc.x,hc.y,hc.z),(1,1,1),(math.pi/2,0,0),mat=pbr('hp',(0.03,0.03,0.035),.4,.4),major_radius=hw+.035,minor_radius=.012,major_segments=32,minor_segments=6)
    cups=[prim('cyl',(hc.x+s*(hw+.025),hc.y,hc.z-.02),(.045,.045,.022),(0,math.pi/2,0),mat=pbr('hpc',(0.05,0.05,0.06),.5,.2),vertices=24) for s in (-1,1)]
    for o in [band]+cups:
        bpy.context.view_layer.update(); mw=o.matrix_world.copy(); o.parent=a; o.parent_type='BONE'; o.parent_bone='Head'; o.matrix_world=mw
    light('AREA',(0,2.6,1.2),150,(0.2,0.9,0.7),size=1.0,target=(0,1.75,0.5),name='songlow')
    c=camera((1.05,2.3,0.5),(0,1.8,0.42),40,dof=(1.15,2.0))
    key_cam(c,[(1,(1.15,2.32,0.48),(0,1.8,0.42),38),(n,(0.9,2.25,0.52),(0,1.8,0.44),46)])
@shot
def s32(n):
    P,fc=uw_sub(0.7,shafts=False,rim=1.6,snow_n=800)
    sub_cruise(P,n,1.0)
    P['root'].location.z=-40
    ship=prim('cube',(160,30,0),(14,2.5,1.5),mat=pbr('ship',(0.01,0.01,0.012),.5,0.)); bevel(ship,.5,3)
    fx.ring_plane((160,30,-2),150,1,n,(0.3,0.9,1.0),14.,45.,.04,4.)
    c=camera((60,-90,-30),(90,0,-25),24)
    key_cam(c,[(1,(55,-92,-34),(85,0,-25),24),(n,(65,-85,-28),(95,0,-22),24)])
    finish(fc,120)
@shot
def s33(n):
    P,fc=uw_sub(0.8,shafts=False,rim=0.6,snow_n=800)
    sub_cruise(P,n,1.0)
    knode(P['sonar_em'],[(1,0.12),(n,0.3)])
    fx.ring_plane((95,6,10),70,1,n,(0.3,0.9,1.0),9.,30.,.05,4.,fade_r=90)
    c=camera((62,-14,2),(46,0,0),26)
    key_cam(c,[(1,(64,-15,3),(46,0,0),26),(n,(59,-12,1),(46,0,0),28)])
    finish(fc,60)
@shot
def s34(n):
    P,fc=uw_sub(0.8,shafts=False,rim=0.6,snow_n=800)
    sub_cruise(P,n,1.0)
    fx.ping_sphere((46,0,0),2,n,110,(1.0,0.4,0.15),3.)
    knode(P['sonar_em'],[(1,0.8),(8,0.15)])
    c=camera((140,-120,40),(20,0,0),24)
    key_cam(c,[(1,(130,-110,36),(20,0,0),24),(n,(150,-130,44),(20,0,0),24)])
    finish(fc,150)
@shot
def s35(n):
    P,fc=uw_sub(0.35,cut=True,interior=True)
    subm.set_cut([(1,0.)])
    r=P['root']; kf(r,'location',[(1,0),(n,5)],index=2)
    w=P['ballast'][0]; knode(w['level'],[(1,4.5),(n,-4.)])
    for b in P['air']:
        m=b.data.materials[0]
    fx.ballistic(220,lambda r:(r.uniform(34,44),r.uniform(-1.5,1.5),-subm.r_of(39)+.3),1,n,lambda r:(r.uniform(-.5,.5),r.uniform(-.5,.5),r.uniform(-3,-1)),life=(30,50),size=(.08,.25),g=-3.,drag=1.2,grow=.8,mat=glass('bubm',(0.85,0.95,1.0),.35,.02),name='bub')
    pp=subm.flow_pipe('airline',[(31,0,1.6),(31,0,3.0),(38,0,3.0),(38,0,2.0)],(0.9,0.95,1.0),r,rad=.12)
    subm.anim_flow(pp,1,n,.08,12.)
    c=camera((40,-15,-4),(38,0,0),28)
    key_cam(c,[(1,(42,-16,-5),(38,0,-.5),28),(n,(37,-14,-1),(38,0,2.5),28)])
    finish(fc,60)
@shot
def s36(n):
    sets.sunset(4.,200.,.6,4.)
    sets.ocean_surface(400,0.,1.2,1.2,1.,11,f0=300,f1=300+n)
    P=subm.build(interior=False); r=P['root']
    r.rotation_euler[1]=math.radians(-18)
    kf(r,'location',[(1,-16),(int(n*0.7),1.5),(n,0.5)],index=2)
    kf(r,'location',[(1,0),(n,6)],index=0)
    fx.ballistic(420,lambda r:(r.uniform(15,45),r.uniform(-5,5),0.3),int(n*0.25),n,lambda r:(r.uniform(-3,3),r.uniform(-4,4),r.uniform(6,14)),life=(22,34),size=(.06,.16),drag=.5,grow=1.2)
    c=camera((60,-38,2.),(28,0,3),30)
    key_cam(c,[(1,(62,-40,1.5),(30,0,2),30),(n,(58,-35,2.5),(28,0,5),30)])
@shot
def s37(n):
    sets.sunset(4.5,200.,.7,4.)
    sets.ocean_surface(500,0.,1.2,1.0,1.,11,f0=360,f1=360+n)
    P=subm.build(interior=False); P['root'].location=(0,0,-1.2)
    sub_cruise(P,n,3.)
    c=camera((-30,-40,25),(5,0,0),28)
    key_cam(c,[(1,(-25,-35,18),(5,0,0),28),(n,(-45,-60,42),(10,0,0),28)])
@shot
def s38(n):
    sets.interior(10,0.15)
    light('AREA',(0,0,3.0),380,(1.0,0.78,0.55),size=4,rot=(0,0,0),name='galley',shadow=True)
    wood=pbr('shelf',(0.25,0.17,0.1),.6,0.)
    for z in (-0.6,0.2,1.0,1.8):
        prim('cube',(-1.5,2.4,z),(2.2,.45,.04),mat=wood)
    can=pbr('can',(0.75,0.72,0.65),.3,.9)
    random.seed(4)
    for i in range(7):
        prim('cyl',(-3.2+random.random()*3.4,2.4+random.uniform(-.15,.15),-0.6+0.12+random.choice([0,0.8])),(.06,.06,.11),mat=can,vertices=16)
    for i in range(2):
        prim('cube',(-2.5+i*1.2,2.4,1.0+.15),(.2,.2,.15),mat=pbr('box',(0.6,0.45,0.25),.7,0.))
    person('cmd',(-.4,0.6,-1.2),math.radians(200),n,'Idle',[(1,-20,-10),(n*0.5,10,-15),(n,25,-10)])
    c=camera((1.2,-0.9,.6),(-0.6,1.2,.45),30,dof=(2.6,2.4))
    key_cam(c,[(1,(1.4,-1.1,.55),(-0.6,1.2,.4),30),(n,(1.0,-0.7,.62),(-0.7,1.4,.5),34)])
@shot
def s39(n):
    sets.sunset(3.,205.,.8,4.)
    sets.ocean_surface(500,0.,1.0,1.0,1.,11,f0=420,f1=420+n)
    P=subm.build(interior=False); P['root'].location=(-60,60,-1.2)
    sub_cruise(P,n,2.)
    c=camera((0,-60,6),(-20,60,4),30)
    key_cam(c,[(1,(0,-60,5),(-20,60,4),30),(n,(5,-55,9),(-25,60,6),32)])
