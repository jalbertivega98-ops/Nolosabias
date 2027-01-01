# Geometría de la escena de las uvas: uvas, racimos, plato, copas, botella, reloj, fachada, farolas, viñedo, tráquea.
import bpy, bmesh, math, random
from mathutils import Vector, Matrix
from lib import *
import mats

_GM={}
def grape_mesh(seg=32):
    if 'g' in _GM: return _GM['g']
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=seg//2,radius=1.)
    for v in bm.verts:
        z=v.co.z
        v.co.z*=1.18                       # algo ovalada
        v.co.x*=1+.04*z; v.co.y*=1+.04*z
    me=bpy.data.meshes.new('grape'); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth=True
    _GM['g']=me; return me

def grape(loc, r=.011, mat=None, rot=None, name='uva', stem=True):
    o=link(bpy.data.objects.new(name,grape_mesh())); o.location=loc; o.scale=(r,r,r)
    if rot: o.rotation_euler=rot
    else: o.rotation_euler=(random.uniform(-.5,.5),random.uniform(-.5,.5),random.uniform(0,6.28))
    if not o.data.materials: o.data.materials.append(mat or mats.grape())
    if stem:
        st=prim('cyl',loc=(0,0,1.1),scale=(.05,.05,.08),mat=stem_mat(),vertices=8); parent_keep(st,o)
    return o

def parent_keep(ch,par):
    ch.parent=par; ch.matrix_parent_inverse=Matrix.Identity(4)

_SM={}
def stem_mat():
    if 's' not in _SM: _SM['s']=pbr('stem',(0.25,0.2,0.08),.7)
    return _SM['s']

def twelve_on_plate(center, r=.011, mat=None, seed=4):
    """12 uvas sueltas en un plato pequeño (círculo + centro)."""
    random.seed(seed); gs=[]
    cx,cy,cz=center
    pos=[(0,0)]+[(math.cos(a)*r*2.1,math.sin(a)*r*2.1) for a in [i*2*math.pi/5 for i in range(5)]]+[(math.cos(a)*r*4.0,math.sin(a)*r*4.0) for a in [i*2*math.pi/6+.3 for i in range(6)]]
    for k,(x,y) in enumerate(pos):
        z=cz+r*1.0+(r*.5 if k==0 else 0)
        gs.append(grape((cx+x,cy+y,z),r*random.uniform(.92,1.06),mat))
    return gs

def bunch(base, n=40, r=.011, mat=None, seed=2, length=.12):
    """Racimo colgante: cono invertido de uvas alrededor de un raquis."""
    random.seed(seed); gs=[]
    bx,by,bz=base
    for i in range(n):
        t=(i/n)**.8; h=-length*t
        rad=(1-t)*length*.38+r*.5
        a=i*2.4
        gs.append(grape((bx+math.cos(a)*rad*random.uniform(.6,1),by+math.sin(a)*rad*random.uniform(.6,1),bz+h),r*random.uniform(.9,1.08),mat,stem=False))
    st=prim('cyl',loc=(bx,by,bz+.015),scale=(.0025,.0025,.03),mat=stem_mat(),vertices=8)
    return gs

def plate(loc, R=.075, mat=None, rim=None):
    prof=[(0,0),(R*.55,0),(R*.62,.004),(R*.9,.010),(R,.014),(R*1.0,.0155),(R*.9,.0125),(R*.62,.0065),(0,.0065)]
    V=[];F=[];seg=96
    for i,(r,z) in enumerate(prof):
        for j in range(seg):
            a=2*math.pi*j/seg; V.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(len(prof)-1):
        for j in range(seg):
            a=i*seg+j;b=i*seg+(j+1)%seg;c=(i+1)*seg+(j+1)%seg;d=(i+1)*seg+j; F.append((a,b,c,d))
    o=mesh_obj('plate',V,F,mat or mats.porcelain()); o.location=loc
    if rim is not False:
        t=prim('torus',loc=(loc[0],loc[1],loc[2]+.0145),mat=rim or mats.metal('goldrim',(1,.75,.38),.18),major_radius=R*.985,minor_radius=.0016,major_segments=96,minor_segments=8)
    return o

def flute(loc, h=.22, mat=None, fill=.0, liq=None):
    """Copa de cava (flauta)."""
    prof=[(0,0),(.035,0),(.036,.003),(.006,.008),(.004,.09),(.006,.1),(.02,.115),(.027,.16),(.028,h),(.0265,h),(.0255,.16),(.019,.117),(0,.108)]
    V=[];F=[];seg=64
    for i,(r,z) in enumerate(prof):
        for j in range(seg):
            a=2*math.pi*j/seg; V.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(len(prof)-1):
        for j in range(seg):
            a=i*seg+j;b=i*seg+(j+1)%seg;c=(i+1)*seg+(j+1)%seg;d=(i+1)*seg+j; F.append((a,b,c,d))
    o=mesh_obj('flute',V,F,mat or mats.crystal()); o.location=loc
    if fill>0:
        top=.112+(h-.115)*fill
        lp=[(0,.11),(.018,.117),(.0245,.16),(.0255,top),(0,top)]
        V=[];F=[]
        for i,(r,z) in enumerate(lp):
            for j in range(seg):
                a=2*math.pi*j/seg; V.append((r*math.cos(a),r*math.sin(a),z))
        for i in range(len(lp)-1):
            for j in range(seg):
                a=i*seg+j;b=i*seg+(j+1)%seg;c=(i+1)*seg+(j+1)%seg;d=(i+1)*seg+j; F.append((a,b,c,d))
        q=mesh_obj('cava',V,F,liq or mats.liquid()); q.location=loc; parent_keep(q,o); q.location=(0,0,0)
    return o

def bottle(loc, mat=None, label=None, foil=None):
    prof=[(0,0),(.037,0),(.038,.01),(.038,.19),(.034,.23),(.018,.27),(.0145,.29),(.0145,.32),(.016,.325),(.016,.33),(0,.33)]
    o=lathe_z('bottle',prof,mat or pbr('bottleglass',(0.02,0.07,0.03),.08,coat=1.))
    o.location=loc
    lb=lathe_z('label',[(.0385,.07),(.0385,.15)],label or pbr('label',(0.92,0.86,0.7),.6),cap=False); parent_keep(lb,o)
    fo=lathe_z('foil',[(.0147,.255),(.0185,.268),(.0152,.29),(.0152,.322),(.0165,.327),(.0165,.335),(0,.336)],foil or mats.metal('foil',(1,.78,.4),.3,scratches=.2)); parent_keep(fo,o)
    return o

def lathe_z(name,prof,mat,seg=64,cap=False):
    V=[];F=[]
    for i,(r,z) in enumerate(prof):
        for j in range(seg):
            a=2*math.pi*j/seg; V.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(len(prof)-1):
        for j in range(seg):
            a=i*seg+j;b=i*seg+(j+1)%seg;c=(i+1)*seg+(j+1)%seg;d=(i+1)*seg+j; F.append((a,b,c,d))
    return mesh_obj(name,V,F,mat)

def table(size=(2.,1.2), top_z=0., cloth_mat=None, wood_mat=None):
    t=prim('cube',loc=(0,0,top_z-.02),scale=(size[0]/2,size[1]/2,.02),mat=wood_mat or mats.wood()); bevel(t,.006,3)
    if cloth_mat:
        c=prim('plane',loc=(0,0,top_z+.0005),scale=(size[0]*.18,size[1]*.48,1),mat=cloth_mat)
    return t

# ---------- reloj
def clock_face_mat(name='clockface', hours_col=(0.03,0.03,0.03)):
    """Esfera de reloj procedural: fondo marfil + marcas horarias (romanas simplificadas en barras)."""
    m,N,L=nodes_mat(name); p=N['Principled BSDF']
    tc=N.new('ShaderNodeTexCoord'); sep=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'],sep.inputs[0])
    # coordenadas polares
    at=N.new('ShaderNodeMath'); at.operation='ARCTAN2'; L.new(sep.outputs['Y'],at.inputs[0]); L.new(sep.outputs['X'],at.inputs[1])
    vx=N.new('ShaderNodeCombineXYZ'); L.new(sep.outputs['X'],vx.inputs[0]); L.new(sep.outputs['Y'],vx.inputs[1])
    ln=N.new('ShaderNodeVectorMath'); ln.operation='LENGTH'; L.new(vx.outputs[0],ln.inputs[0])
    # 60 marcas de minuto y 12 de hora
    def ticks(n,width):
        mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'; L.new(at.outputs[0],mu.inputs[0]); mu.inputs[1].default_value=n/(2*math.pi)
        fr=N.new('ShaderNodeMath'); fr.operation='PINGPONG'; L.new(mu.outputs[0],fr.inputs[0]); fr.inputs[1].default_value=.5
        lt=N.new('ShaderNodeMath'); lt.operation='LESS_THAN'; L.new(fr.outputs[0],lt.inputs[0]); lt.inputs[1].default_value=width
        return lt
    def band(r0,r1):
        a=N.new('ShaderNodeMath'); a.operation='GREATER_THAN'; L.new(ln.outputs[0],a.inputs[0]); a.inputs[1].default_value=r0
        b=N.new('ShaderNodeMath'); b.operation='LESS_THAN'; L.new(ln.outputs[0],b.inputs[0]); b.inputs[1].default_value=r1
        c=N.new('ShaderNodeMath'); c.operation='MULTIPLY'; L.new(a.outputs[0],c.inputs[0]); L.new(b.outputs[0],c.inputs[1]); return c
    t12=ticks(12,.05); t60=ticks(60,.06)
    b12=band(.70,.88); b60=band(.86,.9); ring=band(.92,.95)
    m1=N.new('ShaderNodeMath'); m1.operation='MULTIPLY'; L.new(t12.outputs[0],m1.inputs[0]); L.new(b12.outputs[0],m1.inputs[1])
    m2=N.new('ShaderNodeMath'); m2.operation='MULTIPLY'; L.new(t60.outputs[0],m2.inputs[0]); L.new(b60.outputs[0],m2.inputs[1])
    s1=N.new('ShaderNodeMath'); s1.operation='MAXIMUM'; L.new(m1.outputs[0],s1.inputs[0]); L.new(m2.outputs[0],s1.inputs[1])
    s2=N.new('ShaderNodeMath'); s2.operation='MAXIMUM'; L.new(s1.outputs[0],s2.inputs[0]); L.new(ring.outputs[0],s2.inputs[1])
    ns=N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=12; ns.inputs['Detail'].default_value=8; L.new(tc.outputs['Object'],ns.inputs['Vector'])
    bg=_r=N.new('ShaderNodeValToRGB'); e=bg.color_ramp; e.elements[0].color=(0.62,0.56,0.42,1); e.elements[1].color=(0.85,0.8,0.66,1); L.new(ns.outputs['Fac'],bg.inputs[0])
    mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; L.new(s2.outputs[0],mx.inputs['Factor']); L.new(bg.outputs[0],mx.inputs['A']); mx.inputs['B'].default_value=(*hours_col,1)
    L.new(mx.outputs['Result'],p.inputs['Base Color'])
    p.inputs['Roughness'].default_value=.45
    p.inputs['Emission Color'].default_value=(1,.85,.6,1)
    m['emit_sock']=1
    return m

def clock(loc, R=1., face_mat=None, frame_mat=None, hand_mat=None, rot=(math.pi/2,0,0), name='clock'):
    """Reloj de esfera con aro dorado y agujas (devuelve raíz, aguja horas, aguja minutos)."""
    root=empty(name,loc); root.rotation_euler=rot
    f=prim('cyl',loc=(0,0,0),scale=(R*.95,R*.95,.01*R),mat=face_mat or clock_face_mat(),vertices=96); parent_keep(f,root)
    ring=prim('torus',loc=(0,0,.01*R),mat=frame_mat or mats.metal('brass',(0.95,0.68,0.32),.25),major_radius=R*.98,minor_radius=R*.045,major_segments=96,minor_segments=16); parent_keep(ring,root)
    hm=hand_mat or mats.metal('hand',(0.03,0.03,0.035),.35,scratches=.05)
    hh=empty(name+'_hh',(0,0,.03*R)); parent_keep(hh,root)
    h=hand_mesh(R*.5,R*.075,R*.012,hm); parent_keep(h,hh)
    mh=empty(name+'_mh',(0,0,.045*R)); parent_keep(mh,root)
    mm=hand_mesh(R*.76,R*.05,R*.012,hm); parent_keep(mm,mh)
    mk=hand_mat or bpy.data.materials['hand']
    nums=['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI']
    for k in range(60):
        a=k/60*2*math.pi
        big=k%5==0
        t=prim('cube',loc=(math.sin(a)*R*.86,math.cos(a)*R*.86,.012*R),scale=(R*(.012 if big else .005),R*(.05 if big else .025),R*.004),rot=(0,0,-a),mat=mk); parent_keep(t,root)
        if big:
            cu=bpy.data.curves.new('n','FONT'); cu.body=nums[k//5]; cu.size=R*.15; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.extrude=R*.003
            try: cu.font=bpy.data.fonts.get('Mont') or bpy.data.fonts.load('/home/user/uv/fonts/Montserrat.ttf')
            except: pass
            cu.materials.append(mk)
            no=link(bpy.data.objects.new('num',cu)); no.location=(math.sin(a)*R*.68,math.cos(a)*R*.68,.012*R); no.rotation_euler=(0,0,0); parent_keep(no,root)
    cap=prim('cyl',loc=(0,0,.06*R),scale=(R*.06,R*.06,R*.02),mat=frame_mat or bpy.data.materials['brass'],vertices=32); parent_keep(cap,root)
    return root,hh,mh

def set_time(hh,mh,minutes_after_11):
    """minutos desde las 11:00 (60 = 12:00). Agujas giran en -Z local (sentido horario visto de frente)."""
    hh.rotation_euler=(0,0,-math.radians((11*60+minutes_after_11)/720*360))
    mh.rotation_euler=(0,0,-math.radians(minutes_after_11/60*360))

def bokeh_lights(n, center, spread, cols=((1,.75,.4),(1,.55,.25),(1,.9,.7)), size=(.02,.06), strength=30, seed=7, name='bk'):
    random.seed(seed)
    bm=bmesh.new()
    for i in range(n):
        p=Vector(center)+Vector([random.uniform(-s,s) for s in spread])
        bmesh.ops.create_icosphere(bm,subdivisions=1,radius=random.uniform(*size),matrix=Matrix.Translation(p))
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o=link(bpy.data.objects.new(name,me))
    me.materials.append(emissive(name+'m',cols[0],strength))
    o.visible_shadow=False
    return o

def hand_mesh(L,w,t,mat):
    """Aguja de reloj clásica: cola, cuerpo afilado y punta de lanza, con grosor."""
    pts=[(0,-L*.18),(w*.5,-L*.15),(w*.45,0),(w*.28,L*.72),(w*.9,L*.8),(0,L),(-w*.9,L*.8),(-w*.28,L*.72),(-w*.45,0),(-w*.5,-L*.15)]
    n=len(pts); V=[(x,y,0) for x,y in pts]+[(x,y,t) for x,y in pts]
    F=[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    o=mesh_obj('hand',V,F,mat,smooth=False); return o
