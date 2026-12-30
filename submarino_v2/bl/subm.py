# Submarino nuclear tipo Suffren (99,5 m, Ø 8,8 m) modelado proceduralmente, con modo corte.
import bpy, math, bmesh
from mathutils import Vector, Matrix
from lib import *
R=4.4; HALF=49.75
def r_of(x):
    if x>32:
        u=min(1.,(x-32)/17.75); return R*max(0.,1-u**2.3)**(1/2.3)
    if x<-22:
        t=min(1.,(-22-x)/27.75); return R*(1-0.70*t**1.7)
    return R
def profile(n=140, x0=-HALF, x1=HALF):
    pts=[]
    for i in range(n+1):
        x=x0+(x1-x0)*i/n
        pts.append((x, r_of(x)))
    return pts

CUT=[]   # sockets de corte (valor Y del plano)
FADE=[]  # sockets de desvanecimiento
def cut_wrap(m, inner=(0.22,0.24,0.27), root=None, use_fade=False):
    """Añade corte por plano Y (lo que quede con y < cut se vuelve invisible) y cara interior clara."""
    N=m.node_tree.nodes; L=m.node_tree.links
    out=N['Material Output']; src=out.inputs['Surface'].links[0].from_socket
    tc=N.new('ShaderNodeTexCoord'); tc.object=root
    sep=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'],sep.inputs[0])
    val=N.new('ShaderNodeValue'); val.outputs[0].default_value=-50.; val.label='cut'
    cmp=N.new('ShaderNodeMath'); cmp.operation='GREATER_THAN'; L.new(sep.outputs['Y'],cmp.inputs[0]); L.new(val.outputs[0],cmp.inputs[1])
    if inner is not None:
        geo=N.new('ShaderNodeNewGeometry')
        inn=N.new('ShaderNodeBsdfPrincipled'); inn.inputs['Base Color'].default_value=(*inner,1); inn.inputs['Roughness'].default_value=.6
        mixb=N.new('ShaderNodeMixShader'); L.new(geo.outputs['Backfacing'],mixb.inputs[0]); L.new(src,mixb.inputs[1]); L.new(inn.outputs[0],mixb.inputs[2])
        srcb=mixb.outputs[0]
    else: srcb=src
    tr=N.new('ShaderNodeBsdfTransparent')
    fac=cmp.outputs[0]
    if use_fade:
        fv=N.new('ShaderNodeValue'); fv.outputs[0].default_value=1.; fv.label='fade'
        mul=N.new('ShaderNodeMath'); mul.operation='MULTIPLY'; L.new(cmp.outputs[0],mul.inputs[0]); L.new(fv.outputs[0],mul.inputs[1]); fac=mul.outputs[0]
        FADE.append(fv.outputs[0])
    mix=N.new('ShaderNodeMixShader'); L.new(fac,mix.inputs[0]); L.new(tr.outputs[0],mix.inputs[1]); L.new(srcb,mix.inputs[2])
    L.new(mix.outputs[0],out.inputs['Surface'])
    m.surface_render_method='DITHERED'
    try: m.use_backface_culling=False
    except: pass
    CUT.append(val.outputs[0])
    return m

def set_cut(frames_vals):
    for s in CUT: knode(s, frames_vals)
def set_fade(frames_vals):
    for s in FADE: knode(s, frames_vals)

def hull_material(root):
    m,N,L=nodes_mat('hull')
    p=N['Principled BSDF']
    p.inputs['Base Color'].default_value=(0.022,0.026,0.03,1); p.inputs['Roughness'].default_value=.62
    p.inputs['Specular IOR Level'].default_value=.45
    tc=N.new('ShaderNodeTexCoord'); tc.object=root
    br=N.new('ShaderNodeTexBrick'); br.inputs['Scale'].default_value=2.4; br.inputs['Mortar Size'].default_value=.012
    br.inputs['Color1'].default_value=(1,1,1,1); br.inputs['Color2'].default_value=(.82,.82,.82,1); br.inputs['Mortar'].default_value=(0,0,0,1)
    br.offset=.5
    mp=N.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(math.pi/2,0,0)
    L.new(tc.outputs['Object'],mp.inputs[0]); L.new(mp.outputs[0],br.inputs['Vector'])
    bump=N.new('ShaderNodeBump'); bump.inputs['Strength'].default_value=.12; bump.inputs['Distance'].default_value=.02
    L.new(br.outputs['Fac'],bump.inputs['Height']); L.new(bump.outputs[0],p.inputs['Normal'])
    # variación tonal de losetas
    mix=N.new('ShaderNodeMix'); mix.data_type='RGBA'; mix.inputs['Factor'].default_value=.5
    mix.inputs['A'].default_value=(0.024,0.027,0.031,1); mix.inputs['B'].default_value=(0.028,0.031,0.036,1)
    L.new(br.outputs['Color'],mix.inputs['Factor']); L.new(mix.outputs['Result'],p.inputs['Base Color'])
    return m

def build(cutaway=False, interior=True, root_loc=(0,0,0), conventional=False):
    CUT.clear(); FADE.clear()
    root=empty('SUB',root_loc)
    hm=hull_material(root)
    if cutaway or True: cut_wrap(hm, root=root, use_fade=True)
    # casco ligero
    hull=lathe('hull', profile(), 96, mat=hm); parent(hull,root)
    # proa: cerrar la punta
    # vela (torreta)
    bm=bmesh.new()
    plan=[]
    for i in range(40):
        a=2*math.pi*i/40
        x=math.cos(a); y=math.sin(a)
        xx=5.5*x if x>0 else 5.5*x; yy=1.05*y*(1-0.35*max(0,-x))
        plan.append((xx,yy))
    vs=[bm.verts.new((x,y,R-1.0)) for x,y in plan]
    f=bm.faces.new(vs)
    ext=bmesh.ops.extrude_face_region(bm,geom=[f])
    top=[e for e in ext['geom'] if isinstance(e,bmesh.types.BMVert)]
    for v in top: v.co.z=R+5.6; v.co.x*=0.92
    me=bpy.data.meshes.new('sail'); bm.to_mesh(me); bm.free()
    sail=link(bpy.data.objects.new('sail',me)); sail.location=(20,0,0); me.materials.append(hm)
    b=bevel(sail,.35,4); b.limit_method='NONE'
    sub=sail.modifiers.new('sub','SUBSURF'); sub.levels=1; sub.render_levels=2
    smooth_shade(sail); parent(sail,root)
    # mástiles retraídos (detalles en lo alto de la vela)
    for i,(dx,h) in enumerate([(2.2,.9),(1.2,1.3),(0.2,.6)]):
        o=prim('cyl',(20+dx,0,R+5.6+h/2),(.1,.1,h/2),mat=hm,vertices=12); parent(o,root)
    # timones en X
    fins=[]
    for k,ang in enumerate((45,135,225,315)):
        piv=empty(f'finpiv{k}',(-41.5,0,0)); piv.rotation_euler=(math.radians(ang),0,0); parent(piv,root)
        rr=r_of(-41.5)
        fin=prim('cube',(0,0,0),(1,1,1),mat=hm,name=f'fin{k}')
        me=fin.data
        for v in me.vertices:
            # caja: cuerda X 5 -> 3, envergadura Z 0..3.6, espesor .35
            z=(v.co.z+1)/2*3.6; chord=5.0-1.8*(z/3.6)
            v.co.x=v.co.x*chord/2 - (z/3.6)*0.9; v.co.y*=0.18*(1-0.5*z/3.6); v.co.z=z
        bevel(fin,.08,3); smooth_shade(fin)
        fin.parent=piv; fin.location=(0,0,rr-0.6)
        fins.append(fin)
    # timones de proa (retráctiles)
    bow=[]
    for s in (-1,1):
        piv=empty(f'bowpiv{s}',(37,s*(r_of(37)-0.3),-0.6)); parent(piv,root)
        f=prim('cube',(0,0,0),(1,1,1),mat=hm,name='bowfin')
        for v in f.data.vertices:
            yy=(v.co.y+1)/2*2.4; ch=2.4-0.8*yy/2.4
            v.co.x*=ch/2; v.co.z*=0.12; v.co.y=s*yy
        if s<0: f.data.flip_normals()
        bevel(f,.06,3); f.parent=piv; f.location=(0,0,0); bow.append(f)
    # hidrojet (pump-jet): tobera
    shroud=lathe('shroud',[(-50.3,1.75),(-49.2,2.05),(-47.4,2.1),(-46.3,1.95),(-46.35,1.8),(-47.5,1.85),(-49.2,1.8),(-50.25,1.6)],64,mat=hm); parent(shroud,root)
    cone=lathe('tailcone',[(-49.75,r_of(-49.75)),(-50.6,.9),(-51.2,.35),(-51.4,0.01)],48,mat=hm); parent(cone,root)
    # cierre de proa
    # cúpula del sónar (brillo exterior animable)
    dome=lathe('sonar_dome',[(x,r_of(x)+0.03) for x in [43+0.35*i for i in range(20)]],64)
    dm,N,L=nodes_mat('domem')
    for nd in list(N): N.remove(nd)
    o_=N.new('ShaderNodeOutputMaterial'); em=N.new('ShaderNodeEmission'); tr=N.new('ShaderNodeBsdfTransparent'); ad=N.new('ShaderNodeAddShader')
    em.inputs[0].default_value=(0.2,0.85,1.0,1); em.inputs[1].default_value=0.
    L.new(em.outputs[0],ad.inputs[0]); L.new(tr.outputs[0],ad.inputs[1]); L.new(ad.outputs[0],o_.inputs[0]); dm.surface_render_method='BLENDED'
    dome.data.materials.append(dm); parent(dome,root); dome.visible_shadow=False
    rotor=None
    parts={'root':root,'sonar':dome,'sonar_em':em.inputs[1],'hull':hull,'sail':sail,'fins':fins,'bow':bow,'hm':hm}
    if interior: parts.update(build_interior(root, conventional))
    return parts

def build_interior(root, conventional=False):
    """Estructura interna para planos en corte: casco resistente, cuadernas, tanques, reactor, turbinas, eje."""
    P={}
    for x in (-36,-22,-10,4,18,32):
        light('POINT',(x,0,2.2),350,(1.0,0.78,0.55),size=1.,name='intL')
    steel=cut_wrap(pbr('steel',(0.3,0.32,0.35),.4,.8),inner=(.2,.21,.23),root=root)
    paint=cut_wrap(pbr('paint',(0.22,0.23,0.25),.55,.1),inner=(0.18,0.19,0.2),root=root)
    rr=3.75
    ph=lathe('presshull',[(-31.6,0.01),(-31.4,1.6),(-30.9,2.8),(-30.2,rr)]+[(x,rr) for x in range(-29,33,3)]+[(32.6,2.8),(33.1,1.6),(33.3,.01)],80,mat=steel)
    # ordenar perfil
    parent(ph,root); P['press']=ph
    fr=prim('torus',(-29,0,0),(1,1,1),(0,math.pi/2,0),mat=steel,major_radius=rr-.05,minor_radius=.12,major_segments=72,minor_segments=8,name='frames')
    arr=fr.modifiers.new('arr','ARRAY'); arr.count=40; arr.use_relative_offset=False; arr.use_constant_offset=True
    arr.constant_offset_displace=(0,0,1.55)  # eje local Z = -X mundo tras rotar
    parent(fr,root); P['frames']=fr
    # cubiertas
    deck=prim('cube',(1,0,-1.2),(31,3.3,.06),mat=paint,name='deck'); parent(deck,root)
    deck2=prim('cube',(14,0,1.25),(9,3.0,.05),mat=paint,name='deck2'); parent(deck2,root)
    # mamparos
    for x in (-18,-4,8,24):
        b=prim('cyl',(x,0,0),(rr-.1,rr-.1,.06),(0,math.pi/2,0),mat=paint,vertices=48,name='bulk'); parent(b,root)
    # tanques de lastre (agua animable)
    P['ballast']=[]
    for (x0,x1) in ((33.4,44.5),(-41.5,-31.3)):
        prof=[(x0+(x1-x0)*i/24, max(.2,r_of(x0+(x1-x0)*i/24)-.35)) for i in range(25)]
        w=water_body(f'tank{x0}',prof,root); P['ballast'].append(w)
    # reactor
    if not conventional:
        rv=prim('cyl',(-11,0,-.1),(1.3,1.3,1.9),mat=cut_wrap(pbr('rvessel',(0.75,0.5,0.12),.4,.6),inner=(0.35,0.22,0.06),root=root),vertices=48,name='reactor'); parent(rv,root)
        core=prim('cyl',(-11,0,-.1),(.8,.8,1.1),mat=cut_wrap(emissive('core',(0.25,0.6,1.0),18.),inner=None,root=root),vertices=32,name='core'); parent(core,root)
        sg=prim('cyl',(-6.8,1.0,.3),(.75,.75,2.2),mat=cut_wrap(pbr('sgm',(0.6,0.62,0.66),.3,.9),root=root),vertices=32,name='steamgen'); parent(sg,root)
        P['core']=core; P['sg']=sg
        # tuberías primario (rojo) y vapor (blanco)
        P['pipes']=[]
        for pts,col,nm in [([(-11,0,1.8),(-11,.6,2.4),(-6.8,.9,2.4),(-6.8,1.0,2.2)],(1.0,.35,.15),'prim'),
                           ([(-6.8,1.0,2.5),(-6.8,.2,3.0),(-14,0,3.0),(-20,0,2.2),(-21.5,0,.8)],(0.9,0.95,1.0),'steam')]:
            P['pipes'].append(flow_pipe(nm,pts,col,root))
        # turbinas
        tb=prim('cyl',(-23,0,.2),(1.4,1.4,2.6),(0,math.pi/2,0),mat=steel,vertices=48,name='turbine'); parent(tb,root)
        rot=empty('turbrot',(-23,0,.2)); parent(rot,root)
        for i in range(3):
            disc=prim('cyl',(-24.2+i*1.2,0,.2),(1.25,1.25,.05),(0,math.pi/2,0),mat=cut_wrap(pbr('blade',(0.8,0.6,0.35),.3,1.),root=root),vertices=36,name='blades')
            parent(disc,rot)
        P['turbrot']=rot
    else:
        bat=cut_wrap(pbr('bat',(0.1,0.12,0.15),.5,.2,emit=(0.1,0.9,0.5),es=0.),root=root)
        P['batmat']=bat
        for i in range(10):
            for j in range(3):
                c=prim('cube',(-14+i*1.4,-1.2+j*1.2,-2.0),(.55,.5,.6),mat=bat,name='cell'); parent(c,root); bevel(c,.05,2)
    # eje
    sh=prim('cyl',(-37,0,.0),(.28,.28,13),(0,math.pi/2,0),mat=steel,vertices=24,name='shaft'); parent(sh,root)
    rotor=empty('rotor',(-48,0,0)); parent(rotor,root)
    for i in range(7):
        bl=prim('cube',(-48,0,0),(.12,.5,1.5),mat=steel,name='rblade')
        bl.rotation_euler=(2*math.pi*i/7,math.radians(25),0)
        bl.location=Vector((-48,0,0))+Matrix.Rotation(2*math.pi*i/7,3,'X')@Vector((0,0,1.0))
        parent(bl,rotor)
    P['rotor']=rotor
    # sala de control: consolas
    cm=cut_wrap(pbr('console',(0.08,0.09,0.1),.4,.3),root=root)
    scr=cut_wrap(emissive('screen',(0.2,0.8,1.0),4.),inner=None,root=root)
    for i in range(5):
        c=prim('cube',(10+i*2.2,1.8,-.4),(.8,.5,.75),mat=cm,name='cons'); parent(c,root)
        s=prim('cube',(10+i*2.2,1.42,-.1),(.6,.02,.3),mat=scr,name='scr'); parent(s,root)
    # sónar de proa
    son=prim('sphere',(45.0,0,0),(2.6,2.8,2.8),mat=cut_wrap(pbr('sonar',(0.1,0.12,0.14),.5,0.,emit=(0.2,0.8,1.0),es=0.),root=root),segments=48,ring_count=24,name='sonar')
    parent(son,root); P['sonar_int']=son
    # tanques de trimado y compensación
    P['trim']=[water_box('trimF',(28,0,-2.4),(1.4,1.2,.7),root),water_box('trimA',(-27,0,-2.4),(1.4,1.2,.7),root)]
    P['comp']=water_box('comp',(2,0,-2.5),(2.2,1.6,.65),root)
    P['trimpipe']=flow_pipe('trimp',[(28,0,-3.1),(28,0,-3.35),(-27,0,-3.35),(-27,0,-3.1)],(0.3,0.7,1.0),root,rad=.18)
    # botellas de aire a alta presión
    P['air']=[]
    for i in range(6):
        b=prim('cyl',(30.5+(i%3)*.7,-1.6+(i//3)*3.2,1.6),(.3,.3,1.0),mat=cut_wrap(pbr('airb',(0.75,0.78,0.8),.25,.9),root=root),vertices=24,name='airbot')
        parent(b,root); P['air'].append(b)
    return P

WATER=[]
def water_material(name, root, level=-10.):
    m,N,L=nodes_mat(name)
    p=N['Principled BSDF']
    p.inputs['Base Color'].default_value=(0.05,0.35,0.75,1); p.inputs['Roughness'].default_value=.08
    p.inputs['Emission Color'].default_value=(0.05,0.35,0.9,1); p.inputs['Emission Strength'].default_value=1.2
    p.inputs['Alpha'].default_value=.85
    out=N['Material Output']
    tc=N.new('ShaderNodeTexCoord'); tc.object=root
    sep=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'],sep.inputs[0])
    lv=N.new('ShaderNodeValue'); lv.outputs[0].default_value=level; lv.label='level'
    below=N.new('ShaderNodeMath'); below.operation='LESS_THAN'; L.new(sep.outputs['Z'],below.inputs[0]); L.new(lv.outputs[0],below.inputs[1])
    tr=N.new('ShaderNodeBsdfTransparent'); mix=N.new('ShaderNodeMixShader')
    L.new(below.outputs[0],mix.inputs[0]); L.new(tr.outputs[0],mix.inputs[1]); L.new(p.outputs[0],mix.inputs[2])
    L.new(mix.outputs[0],out.inputs['Surface'])
    m.surface_render_method='DITHERED'
    return m, lv.outputs[0]

def water_body(name, prof, root, level=-10.):
    m,lv=water_material(name+'_w',root,level)
    o=lathe(name,prof,48,mat=m); parent(o,root)
    # tapas
    me=o.data; bm=bmesh.new(); bm.from_mesh(me)
    bm.verts.ensure_lookup_table(); seg=48
    for ring in (0,len(prof)-1):
        vs=[bm.verts[ring*seg+j] for j in range(seg)]
        try: bm.faces.new(vs)
        except Exception: pass
    bm.to_mesh(me); bm.free()
    cut_wrap(m,inner=None,root=root)
    return {'obj':o,'level':lv}

def water_box(name, loc, size, root):
    shell=prim('cube',loc,(size[0]+.05,size[1]+.05,size[2]+.05),mat=cut_wrap(glass(name+'g',(0.7,0.8,0.9),.12),root=root),name=name+'shell'); parent(shell,root)
    m,lv=water_material(name+'_w',root,loc[2]+size[2]*0.0)
    cut_wrap(m,inner=None,root=root)
    o=prim('cube',loc,size,mat=m,name=name); parent(o,root)
    return {'obj':o,'level':lv,'z0':loc[2]-size[2],'z1':loc[2]+size[2]}

def flow_pipe(name, pts, col, root, rad=.14):
    """Tubería con flujo animado (bandas emisivas que avanzan)."""
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=rad; cu.bevel_resolution=4
    sp=cu.splines.new('POLY'); sp.points.add(len(pts)-1)
    for i,p in enumerate(pts): sp.points[i].co=(*p,1)
    cu.use_fill_caps=True
    o=link(bpy.data.objects.new(name,cu)); parent(o,root)
    m,N,L=nodes_mat(name+'m')
    p=N['Principled BSDF']; p.inputs['Base Color'].default_value=(.3,.3,.32,1); p.inputs['Metallic'].default_value=.8; p.inputs['Roughness'].default_value=.3
    uv=N.new('ShaderNodeTexCoord'); wav=N.new('ShaderNodeTexWave'); wav.inputs['Scale'].default_value=1.2; wav.wave_profile='SAW'
    wav.bands_direction='X'
    off=N.new('ShaderNodeValue'); off.label='flow'
    add=N.new('ShaderNodeVectorMath'); add.operation='ADD'
    cmb=N.new('ShaderNodeCombineXYZ'); L.new(off.outputs[0],cmb.inputs[0])
    try: cu.use_uv_as_generated=True
    except: pass
    L.new(uv.outputs['Generated'],add.inputs[0]); L.new(cmb.outputs[0],add.inputs[1]); L.new(add.outputs[0],wav.inputs['Vector'])
    ramp=N.new('ShaderNodeMapRange'); ramp.inputs['From Min'].default_value=.6; ramp.inputs['From Max'].default_value=1.
    L.new(wav.outputs['Fac'],ramp.inputs['Value'])
    emv=N.new('ShaderNodeValue'); emv.outputs[0].default_value=0.; emv.label='on'
    mul=N.new('ShaderNodeMath'); mul.operation='MULTIPLY'; L.new(ramp.outputs[0],mul.inputs[0]); L.new(emv.outputs[0],mul.inputs[1])
    p.inputs['Emission Color'].default_value=(*col,1)
    L.new(mul.outputs[0],p.inputs['Emission Strength'])
    cu.materials.append(m); cut_wrap(m,inner=None,root=root)
    return {'obj':o,'flow':off.outputs[0],'on':emv.outputs[0]}

def anim_flow(pipe, f0, f1, speed=.04, strength=8.):
    knode(pipe['on'],[(f0,strength),(f1,strength)])
    knode(pipe['flow'],[(f0,0.),(f1,-(f1-f0)*speed)],'LINEAR')
