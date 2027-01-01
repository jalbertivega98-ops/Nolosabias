# Decorados del remaster de «las 12 uvas»
import bpy, bmesh, math, random
from mathutils import Vector, Matrix
from lib import *
import mats, props, assets

def eevee_hq():
    import os
    if os.environ.get('NORT')=='1':
        bpy.context.scene.eevee.use_raytracing=False; return
    sc=bpy.context.scene
    for a,v in (('use_raytracing',True),('use_shadows',True),('use_gtao',True)):
        try: setattr(sc.eevee,a,v)
        except Exception as e: print('ee',a,e)
    try: sc.eevee.ray_tracing_options.resolution_scale='2'
    except: pass

def apply_scales():
    """Hornea la escala de las primitivas estáticas en la malla para que las texturas procedurales (coords Object) salgan a tamaño real."""
    pref=('Plane','Cube','Cylinder','Sphere','Cone','Torus')
    for o in bpy.data.objects:
        if o.type!='MESH' or not o.name.startswith(pref) or o.animation_data or o.data.users>1: continue
        sx,sy,sz=o.scale
        if abs(sx-1)+abs(sy-1)+abs(sz-1)<1e-4: continue
        o.data.transform(Matrix.Diagonal((sx,sy,sz,1.))); o.scale=(1,1,1)
        for c in o.children: c.location=(c.location.x*sx,c.location.y*sy,c.location.z*sz)

# ---------------------------------------------------------------- A) mesa de Nochevieja
def set_table(cloth_col=(0.18,0.01,0.015), candles=True, bottle=True, flutes=2, twelve=True, bokeh=True, clock_bg=False, plate_at=(0,0,0), real_bunch=False):
    eevee_hq()
    props.table((2.4,1.6),0.,mats.cloth('mantel',cloth_col,sheen=.3),mats.wood())
    D={}
    D['plate']=props.plate(plate_at)
    gm=mats.grape()
    D['gm']=gm
    if twelve: D['grapes']=props.twelve_on_plate((plate_at[0],plate_at[1],plate_at[2]+.0065),.0105,gm)
    D['flutes']=[]
    for k in range(flutes):
        D['flutes'].append(props.flute((.13+k*.07,.10+k*.05,0),fill=.7))
    if bottle: D['bottle']=assets.load('champ_b',height=.33,loc=(-.16,.16,0),rot_z=.4,drop=lambda c: c.z<-.5)
    if real_bunch: D['bunch']=assets.green_bunch(.15,(-.12,-.05,-.004),1.2)
    if candles:
        D['flames']=[]
        for k,(x,y,h,rz) in enumerate([(-.3,.38,.22,0),(.36,.42,.18,1.)]):
            c=assets.load('candles',height=h,loc=(x,y,0),rot_z=rz)
            light('POINT',(x,y,h*.95),1.5,(1,.6,.25),.01,name=f'cand{k}')
    if clock_bg:
        root,hh,mh=props.clock((0.25,1.4,.5),.32); props.set_time(hh,mh,59.3); D['clock']=(root,hh,mh)
    if bokeh: props.bokeh_lights(70,(0,2.6,.6),(1.5,.3,.8),size=(.01,.03),strength=8)
    world_color((0.008,0.01,0.018),1.)
    D['key']=light('AREA',(-.35,-.25,.45),4,(1,.82,.62),.25,target=(0,0,0),shadow=True,name='key')
    light('AREA',(.3,.45,.3),3,(.6,.75,1.),.3,target=(0,0,.02),name='rim')
    light('AREA',(.4,-.5,.2),.6,(1,.9,.8),.6,target=(0,0,0),name='fill')
    return D

# ---------------------------------------------------------------- B) Puerta del Sol de noche (fachada genérica neoclásica con torre de reloj)
def window(x,z,w,h,depth,mats_,lit):
    wall,frame,glass_on,glass_off=mats_
    fr=prim('cube',loc=(x,-.02,z),scale=(w/2+.08,.06,h/2+.1),mat=frame); bevel(fr,.02,2)
    g=prim('plane',loc=(x,-.03-depth*0+.0,z),scale=(w/2,1,h/2),rot=(math.pi/2,0,0),mat=glass_on if lit else glass_off)
    # balcón de hierro
    prim('cube',loc=(x,-.35,z-h/2-.1),scale=(w/2+.15,.3,.04),mat=frame)
    for k in range(7):
        prim('cyl',loc=(x-w/2-.1+k*(w+.2)/6,-.6,z-h/2+.15),scale=(.012,.012,.25),mat=bpy.data.materials.get('iron') or pbr('iron',(0.02,0.02,0.02),.4,metal=.8),vertices=6)
    prim('cube',loc=(x,-.6,z-h/2+.4),scale=(w/2+.15,.015,.015),mat=bpy.data.materials['iron'])
    return g

TOWER_MIN=59.
def set_sol(ground=True, lamps=True, sky=True, facade_len=36., snow_=False, tower=True):
    """Plaza de noche con fachadas reales escaneadas (fotogrametría) y torre del reloj real."""
    eevee_hq()
    D={}
    fa=assets.load('facade_brno',width=16.3,loc=(0,14,0))
    fb=assets.load('facade_brno3',width=15.4,loc=(16.,14,0))
    assets.dup(fb,loc=(-15.8,14,0))
    assets.dup(fa,loc=(31.5,14,0)); assets.dup(fa,loc=(-31.5,14,0))
    # laterales en ángulo
    assets.dup(fb,loc=(-27,0,0),rot=(0,0,math.radians(70)))
    assets.dup(fa,loc=(27,0,0),rot=(0,0,math.radians(-70)))
    if tower:
        D['tower']=assets.load('clocktower_nm',height=20,loc=(0,7,0))
        tr,th,tm=props.clock((0,5.42,13.0),.72); props.set_time(th,tm,TOWER_MIN); D['tclock']=(tr,th,tm)
    # reloj animable (para los planos de esfera): fuera de cuadro en los generales
    root,hh,mh=props.clock((0,-60,17.3),1.45)
    props.set_time(hh,mh,59.0)
    D['clock']=(root,hh,mh)
    if sky:
        world_gradient((0.004,0.008,0.025),(0.012,0.02,0.05),(0.05,0.035,0.035),sun_dir=(0,1,.15),sun_col=(0.3,0.15,0.08),sun_pow=4,sun_str=.4)
    for x in (-16,-6,6,16):
        light('SPOT',(x,-4,1.0),12000,(1.,.62,.32),.3,target=(x*.9,14,8),spot=60,blend=.8,name='wash')
    light('SPOT',(0,-10,2.),9000,(1.,.8,.55),.4,target=(0,7,15),spot=25,blend=.6,name='towerwash')
    light('AREA',(0,-40,30),900,(0.45,0.55,1.),25,target=(0,10,6),name='moonfill')
    if ground:
        prim('plane',loc=(0,-10,0),scale=(70,40,1),mat=mats.cobble('cobble',(0.30,0.28,0.27),4.,.7))
    bn=None
    for k,(x,y,rz) in enumerate([(-3.5,-2,0),(3.5,-2,0),(-10,-3,.3),(10,-3,-.3)]):
        bn=assets.load('bench',width=1.6,loc=(x,y,0),rot_z=rz) if bn is None else assets.dup(bn,loc=(x,y,0),rot=(0,0,rz))
    if lamps:
        D['lamps']=[]
        lp=None
        for k,(x,y) in enumerate([(-7,1),(7,1),(-4,-9),(5,-11),(-12,-6),(13,-7)]):
            lp=assets.load('lamp_vic',height=5.2,loc=(x,y,0)) if lp is None else assets.dup(lp,loc=(x,y,0))
            g=prim('sphere',loc=(x,y,4.6),scale=(.25,.25,.3),mat=emissive('lampglow',(1.,.62,.28),14)); g.visible_shadow=False
            light('POINT',(x,y,4.4),1200,(1.,.6,.28),.25,name=f'gas{k}',shadow=False)
    return D

def set_clockface():
    """Esfera de reloj real de cerca sobre piedra (planos de la física)."""
    eevee_hq()
    D={}
    prim('cube',loc=(0,.3,17.3),scale=(3,.25,3),mat=mats.stone('fstone',(0.78,0.72,0.62),2.))
    root,hh,mh=props.clock((0,-.0,17.3),1.45)
    D['clock']=(root,hh,mh)
    world_gradient((0.004,0.008,0.025),(0.012,0.02,0.05),(0.05,0.035,0.035),sun_dir=(0,1,.15),sun_pow=4,sun_str=.3)
    light('SPOT',(-2.5,-4,15.5),900,(1.,.75,.45),.2,target=(0,0,17.3),spot=40,blend=.7,shadow=True,name='key')
    light('AREA',(2,-3,19),60,(.5,.6,1.),1.5,target=(0,0,17.3),name='fill')
    return D

def gas_lamp(loc,iron,k=0):
    x,y,z=loc
    prim('cyl',loc=(x,y,z+.35),scale=(.22,.22,.35),mat=iron,vertices=16)
    prim('cyl',loc=(x,y,z+2.2),scale=(.08,.08,2.),mat=iron,vertices=12)
    for a in range(3):
        prim('cyl',loc=(x+.5*math.cos(a*2.1),y+.5*math.sin(a*2.1),z+4.0),scale=(.03,.03,.45),rot=(0,0,0),mat=iron,vertices=6)
    gl=emissive(f'lampglow',(1.,.62,.28),18)
    l=prim('cyl',loc=(x,y,z+4.55),scale=(.28,.28,.38),mat=gl,vertices=6); l.visible_shadow=False
    prim('cone',loc=(x,y,z+5.1),scale=(.4,.4,.22),mat=iron,vertices=6)
    light('POINT',(x,y,z+4.55),900,(1.,.6,.28),.25,name=f'gas{k}',shadow=False)
    return l

def fireworks(center, f0, n_burst=5, seed=11, R=11., name='fw'):
    """Fuegos artificiales: chispas emisivas que se expanden y caen (física balística simple)."""
    random.seed(seed); objs=[]
    cols=[(1.,.55,.15),(1.,.85,.4),(.9,.25,.15),(.6,.8,1.)]
    proto=bpy.data.meshes.new(name+'m'); bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=1,radius=1); bm.to_mesh(proto); bm.free()
    for b in range(n_burst):
        c=Vector(center)+Vector((random.uniform(-9,9),random.uniform(-2,4),random.uniform(-3,5)))
        fb=f0+b*random.uniform(6,14); col=cols[b%len(cols)]
        m=emissive(f'{name}{b}',col,60)
        for i in range(48):
            d=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized()*random.uniform(.7,1.)*R
            o=link(bpy.data.objects.new(f'{name}{b}_{i}',proto.copy())); o.data.materials.append(m); o.visible_shadow=False
            o.scale=(0,0,0); o.location=c; o.keyframe_insert('scale',frame=fb-1); o.keyframe_insert('location',frame=fb-1)
            for k in range(1,9):
                t=k/24*3
                p=c+d*(1-math.exp(-t*2.2))+Vector((0,0,-1.2*t*t))
                s=.16*(1-k/9)
                o.location=p; o.scale=(s,s,s)
                o.keyframe_insert('location',frame=fb+k*3); o.keyframe_insert('scale',frame=fb+k*3)
            objs.append(o)
    return objs

# ---------------------------------------------------------------- C) viñedo de Alicante al atardecer
def set_vine(rows=5, crates=True, sun_el=6.):
    eevee_hq()
    D={}
    soil=mats.stone('soil',(0.36,0.22,0.12),2.,.95)
    prim('plane',loc=(0,20,0),scale=(80,80,1),mat=soil)
    sky(sun_el,165,.3)
    sun=light('SUN',(0,0,10),2.6,(1.,.72,.45),1.5,rot=(math.radians(84),0,math.radians(165)),shadow=True,name='sun')
    bark=mats.wood('bark',(0.08,0.05,0.03),(0.2,0.13,0.08),6.,.85,0.)
    leaf=pbr('leaf',(0.12,0.28,0.05),.55); lp=leaf.node_tree.nodes['Principled BSDF']; lp.inputs['Subsurface Weight'].default_value=.0
    lw=leaf.node_tree.nodes.new('ShaderNodeLayerWeight'); leaf.node_tree.links.new(lw.outputs['Facing'],lp.inputs['Emission Strength']); lp.inputs['Emission Color'].default_value=(0.15,0.25,0.02,1)
    gm=mats.grape('vgrape',(0.58,0.66,0.16))
    D['gm']=gm
    random.seed(9)
    leafme=bpy.data.meshes.new('leafm'); bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=1,radius=1); bm.to_mesh(leafme); bm.free(); leafme.materials.append(leaf)
    vp=None; random.seed(4)
    for r in range(4):
        for k in range(8):
            x=-2.4+r*1.8; y=1.5+k*1.5
            loc=(x+random.uniform(-.1,.1),y,0)
            if vp is None:
                vp=assets.load('vineplant',height=1.25,loc=loc,rot_z=random.uniform(0,6.3)); assets.decimate(vp,.12)
            else: assets.dup(vp,loc=loc,rot=(0,0,random.uniform(0,6.3)))
    if crates:
        D['crates']=[]
        wd=mats.plank('crate',(0.2,0.12,0.06),(0.42,0.28,0.15))
        for i,(cx,cy,cz,rz) in enumerate([(1.1,-1.2,0,.1),(1.75,-1.0,0,-.15),(1.4,-1.1,.36,.05),(0.4,-1.9,0,.3)]):
            D['crates'].append(crate((cx,cy,cz),rz,wd,gm,seed=i))
    return D

def crate(loc, rz, wd, gm, seed=0, w=.6, d=.4, h=.3):
    c=empty('crate',loc); c.rotation_euler=(0,0,rz)
    for sx in (-1,1):
        for z in (.05,.15,.25):
            s=prim('cube',loc=(sx*w/2,0,z),scale=(.012,d/2,.04),mat=wd); parent_keep2(s,c)
    for sy in (-1,1):
        for z in (.05,.15,.25):
            s=prim('cube',loc=(0,sy*d/2,z),scale=(w/2,.012,.04),mat=wd); parent_keep2(s,c)
    b=prim('cube',loc=(0,0,.01),scale=(w/2,d/2,.01),mat=wd); parent_keep2(b,c)
    random.seed(seed)
    global _BUNCH
    if _BUNCH is None: _BUNCH=assets.green_bunch(.2,(0,0,-50),ratio=.15)
    for i in range(9):
        x=(i%3-1)*w*.3+random.uniform(-.03,.03); y=(i//3-1)*d*.28+random.uniform(-.03,.03)
        b=assets.dup(_BUNCH,loc=(0,0,0),rot=(random.uniform(-.3,.3),random.uniform(-.3,.3),random.uniform(0,6.3)))
        b.location=(x,y,h-.1+random.uniform(0,.04)); parent_keep2(b,c)
    return c
_BUNCH=None

def parent_keep2(ch,par):
    ch.parent=par; ch.matrix_parent_inverse=Matrix.Identity(4)

# ---------------------------------------------------------------- D) tabla de cortar (corte transversal de la uva)
def half_grape(loc, r=.012, seeds=2, rot=(0,0,0), name='hg'):
    """Media uva cortada: piel (semiesfera) + cara de corte con pulpa translúcida y pepitas."""
    root=empty(name,loc); root.rotation_euler=rot
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=40,v_segments=20,radius=1.)
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z< -1e-4],context='VERTS')
    for v in bm.verts: v.co.z*=1.0; v.co.y*=1.12
    me=bpy.data.meshes.new('skin'); bm.to_mesh(me); bm.free()
    sk=link(bpy.data.objects.new(name+'s',me)); sk.scale=(r,r,r); me.materials.append(bpy.data.materials.get('grape') or mats.grape())
    for p in me.polygons: p.use_smooth=True
    parent_keep2(sk,root)
    # pulpa
    fm=flesh_mat()
    cap=prim('cyl',loc=(0,0,0),scale=(r*.985,r*1.1,r*.01),mat=fm,vertices=48); parent_keep2(cap,root)
    sm=bpy.data.materials.get('seed') or pbr('seed',(0.32,0.18,0.06),.35,coat=.6)
    for k in range(seeds):
        sd=prim('sphere',loc=((k-(seeds-1)/2)*r*.42,r*.1,r*.015),scale=(r*.18,r*.3,r*.1),mat=sm,segments=16,ring_count=8); parent_keep2(sd,root)
    return root

def flesh_mat():
    m=bpy.data.materials.get('flesh')
    if m: return m
    m,N,L=nodes_mat('flesh'); p=N['Principled BSDF']
    tc=N.new('ShaderNodeTexCoord'); g=N.new('ShaderNodeTexGradient'); g.gradient_type='SPHERICAL'
    mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,1,1); L.new(tc.outputs['Generated'],mp.inputs['Vector'])
    mp.inputs['Location'].default_value=(-.5,-.5,-.5); L.new(mp.outputs[0],g.inputs['Vector'])
    r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=(0.42,0.58,0.12,1); r.color_ramp.elements[1].color=(0.9,0.95,0.6,1); L.new(g.outputs[0],r.inputs[0])
    wv=N.new('ShaderNodeTexWave'); wv.wave_type='RINGS'; wv.inputs['Scale'].default_value=3; wv.inputs['Distortion'].default_value=4; L.new(mp.outputs[0],wv.inputs['Vector'])
    L.new(r.outputs[0],p.inputs['Base Color']); p.inputs['Roughness'].default_value=.12; p.inputs['Coat Weight'].default_value=1.
    p.inputs['Emission Color'].default_value=(0.5,0.65,0.15,1); p.inputs['Emission Strength'].default_value=.25
    ns=N.new('ShaderNodeTexVoronoi'); ns.inputs['Scale'].default_value=60; b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.35; ad=N.new('ShaderNodeMath'); L.new(ns.outputs['Distance'],ad.inputs[0]); L.new(wv.outputs['Fac'],ad.inputs[1]); L.new(ad.outputs[0],b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal'])
    return m

def set_board():
    eevee_hq()
    D={}
    prim('plane',loc=(0,0,-.001),scale=(2,2,1),mat=mats.stone('counter',(0.85,0.84,0.82),4.,.25))
    b=prim('cube',loc=(0,0,.009),scale=(.22,.14,.009),mat=mats.wood('board',(0.45,0.28,0.14),(0.75,0.55,0.35),4.,.55,0.)); bevel(b,.006,3)
    D['board']=b
    steel=mats.metal('steel',(0.8,0.8,0.82),.12,brushed=1.,scratches=.06)
    kr=assets.load('knife',width=.2,loc=(0,0,0))
    kn=empty('knife',(0.3,.2,.06)); kr.parent=kn; kr.matrix_parent_inverse.identity(); kr.location=(.06,0,-.012); kr.rotation_euler=(math.pi/2,0,math.pi)
    D['knife']=kn
    world_color((0.06,0.055,0.05),1.)
    light('AREA',(-.4,-.3,.6),8,(1,.93,.85),.5,target=(0,0,0),shadow=True,name='key')
    light('AREA',(.4,.4,.3),3,(.75,.85,1.),.4,target=(0,0,.01),name='rim')
    return D

# ---------------------------------------------------------------- E) tráquea en corte (estilo anatómico)
def set_trachea():
    eevee_hq()
    D={}
    tis=mats.skin('trach',(0.75,0.42,0.38)); tp=tis.node_tree.nodes['Principled BSDF']; tp.inputs['Roughness'].default_value=.35; tp.inputs['Coat Weight'].default_value=.5
    cart=mats.skin('cart',(0.78,0.58,0.52)); cart.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.4
    inner=mats.skin('mucosa',(0.62,0.22,0.22)); inner.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value=1.
    R=.0055; L_=.09
    # tubo con anillos de cartílago, cortado por la mitad (corte transversal: medio cilindro)
    root=empty('trachea',(0,0,0))
    def half_tube(r_out,r_in,z0,z1,mat,seg=48):
        V=[];F=[]
        for i,z in enumerate((z0,z1)):
            for j in range(seg+1):
                a=math.pi*j/seg
                V.append((r_out*math.cos(a),r_out*math.sin(a),z))
        for i,z in enumerate((z0,z1)):
            for j in range(seg+1):
                a=math.pi*j/seg
                V.append((r_in*math.cos(a),r_in*math.sin(a),z))
        n=seg+1
        for j in range(seg):
            F.append((j,j+1,n+j+1,n+j)); F.append((2*n+j+1,2*n+j,3*n+j,3*n+j+1))
            F.append((j,2*n+j,2*n+j+1,j+1)); F.append((n+j+1,3*n+j+1,3*n+j,n+j))
        F.append((0,n,3*n,2*n)); F.append((seg,2*n+seg,3*n+seg,n+seg))
        o=mesh_obj('tube',V,F,mat); return o
    k=0; z=-L_/2
    while z<L_/2:
        o=half_tube(R*1.18,R*.98,z,z+.0028,cart); parent_keep2(o,root)
        o=half_tube(R*1.06,R*.98,z+.0028,z+.0045,tis); parent_keep2(o,root)
        z+=.0045
    lin=half_tube(R*.98,R*.94,-L_/2,L_/2,inner); parent_keep2(lin,root)
    root.rotation_euler=(math.pi/2,0,0)   # eje a lo largo de Y, corte mirando a cámara (-Y?) ajustado en el plano
    D['root']=root; D['R']=R
    world_gradient((0.01,0.02,0.04),(0.02,0.04,0.07),(0.005,0.01,0.02),sun_dir=(0,0,1),sun_pow=2,sun_str=.2)
    light('AREA',(-.08,-.1,.12),.3,(1,.9,.85),.08,target=(0,0,0),shadow=True,name='key')
    light('AREA',(.1,.08,.05),.5,(.6,.8,1.),.08,target=(0,0,0),name='rim')
    return D

# ---------------------------------------------------------------- F) pizarra oscura con foco
def set_slate():
    eevee_hq()
    prim('plane',loc=(0,0,0),scale=(2,2,1),mat=mats.stone('slate',(0.07,0.075,0.08),8.,.55))
    world_color((0.003,0.003,0.005),1.)
    sp=light('SPOT',(0,-.05,.6),18,(1,.88,.7),.02,target=(0,0,0),spot=18,blend=.5,shadow=True,name='spot')
    light('AREA',(.2,.3,.1),.8,(.5,.7,1.),.2,target=(0,0,.01),name='rim')
    return {'spot':sp}
