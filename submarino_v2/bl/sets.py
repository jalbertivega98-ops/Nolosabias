# Entornos: bajo el agua, superficie al atardecer, interior, estudio
import bpy, math, random
from lib import *
from mathutils import Vector
def underwater(dark=0., snow_box=((-80,-70,-25),(80,40,30)), snow_n=1500, shafts=True, fogdist=55.):
    """dark 0..1: 0 = aguas someras (azul), 1 = 300 m (negro)."""
    k=1-dark
    top=(0.05*k+0.004,0.32*k+0.01,0.48*k+0.02); mid=(0.012*k+0.002,0.09*k+0.006,0.16*k+0.012); bot=(0.001,0.006*k+0.002,0.014*k+0.004)
    world_gradient(top,mid,bot,(0.15,0.3,1.0),(0.45,0.8,1.0),8.,1.2*k)
    global FOGC
    FOGC=mid
    if shafts and k>0.2:
        light('SUN',(0,0,60),2.5*k,(0.55,0.85,1.0),size=2,rot=(math.radians(12),math.radians(-8),0),name='sun')
        random.seed(5)
        for i,(x,y) in enumerate([(-38,18),(-12,22),(8,12),(30,20),(52,8),(-25,-5),(20,-12)]):
            shaft((x,y,60),110,random.uniform(1,3),random.uniform(6,14),(math.radians(random.uniform(-10,4)),math.radians(random.uniform(-8,8))),strength=0.035*k)
    snow(snow_n,*snow_box,size=.035,mat=emissive('snowm',(0.55,0.75,0.85),0.8+1.5*k))
    return mid
FOGC=(0.01,0.08,0.14)

def rim_lights(target=(0,0,0), k=1., warm=True):
    light('AREA',(-45,40,25),90000*k,(0.35,0.7,1.0),size=25,target=target,name='rim')
    light('AREA',(50,-45,30),50000*k,(1.0,0.62,0.38) if warm else (0.7,0.85,1.0),size=18,target=target,name='key',shadow=False)
    light('AREA',(0,-30,-35),12000*k,(0.2,0.5,0.8),size=30,target=target,name='fill')

def ocean_surface(size=400, z=0., wave=1.6, choppy=1.2, time_scale=1., res=12, mat=None, f0=1, f1=100):
    bpy.ops.mesh.primitive_plane_add(size=2,location=(0,0,z))
    o=bpy.context.object; o.name='ocean'
    m=o.modifiers.new('ocean','OCEAN')
    m.geometry_mode='GENERATE'; m.size=1; m.spatial_size=120; m.resolution=7
    m.repeat_x=m.repeat_y=5
    m.wave_scale=wave*1.6; m.choppiness=choppy; m.wind_velocity=14; m.wave_scale_min=0.02
    m.use_normals=True
    m.time=f0/FPS*time_scale
    m.keyframe_insert('time',frame=f0); m.time=f1/FPS*time_scale; m.keyframe_insert('time',frame=f1)
    linear(o)
    dg=bpy.context.evaluated_depsgraph_get(); ev=o.evaluated_get(dg)
    bb=[ev.matrix_world@Vector(c) for c in ev.bound_box]
    cx=(min(v.x for v in bb)+max(v.x for v in bb))/2; cy=(min(v.y for v in bb)+max(v.y for v in bb))/2
    print('OCEAN extent',max(v.x for v in bb)-min(v.x for v in bb))
    o.location.x-=cx; o.location.y-=cy
    if mat is None:
        mat,N,L=nodes_mat('sea')
        p=N['Principled BSDF']
        p.inputs['Base Color'].default_value=(0.004,0.02,0.03,1); p.inputs['Roughness'].default_value=.12
        p.inputs['Specular IOR Level'].default_value=.6
        p.inputs['Transmission Weight'].default_value=0.0
        p.inputs['Subsurface Weight'].default_value=0.0
    o.data.materials.append(mat)
    for pl in o.data.polygons: pl.use_smooth=True
    # mar lejano plano hasta el horizonte
    far=prim('plane',(0,0,z-0.4),(20000,20000,1),mat=mat,name='farsea')
    return o

def sunset(el=3.5, rot=215., strength=.6, sun=4.):
    """Cielo de atardecer (degradado propio) + sol cálido rasante."""
    sd=Vector((math.cos(math.radians(rot)),math.sin(math.radians(rot)),math.sin(math.radians(el)))).normalized()
    w=bpy.context.scene.world; N=w.node_tree.nodes; L=w.node_tree.links
    bg=N['Background']
    tc=N.new('ShaderNodeTexCoord'); sep=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'],sep.inputs[0])
    mr=N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=-0.3; mr.inputs['From Max'].default_value=1
    L.new(sep.outputs['Z'],mr.inputs['Value'])
    cr=N.new('ShaderNodeValToRGB'); L.new(mr.outputs[0],cr.inputs[0]); e=cr.color_ramp
    e.elements[0].position=0.0; e.elements[0].color=(0.05,0.03,0.04,1)
    e.elements[1].position=1.0; e.elements[1].color=(0.03,0.06,0.16,1)
    for pos,c in ((0.215,(1.0,0.42,0.14)),(0.25,(0.95,0.55,0.3)),(0.33,(0.55,0.35,0.4)),(0.5,(0.18,0.16,0.32))):
        el_=e.elements.new(pos); el_.color=(*c,1)
    dot=N.new('ShaderNodeVectorMath'); dot.operation='DOT_PRODUCT'; L.new(tc.outputs['Generated'],dot.inputs[0]); dot.inputs[1].default_value=sd
    cl=N.new('ShaderNodeMath'); cl.operation='MAXIMUM'; cl.inputs[1].default_value=0; L.new(dot.outputs['Value'],cl.inputs[0])
    p1=N.new('ShaderNodeMath'); p1.operation='POWER'; L.new(cl.outputs[0],p1.inputs[0]); p1.inputs[1].default_value=12.
    p2=N.new('ShaderNodeMath'); p2.operation='POWER'; L.new(cl.outputs[0],p2.inputs[0]); p2.inputs[1].default_value=900.
    a1=N.new('ShaderNodeMix'); a1.data_type='RGBA'; a1.blend_type='ADD'; L.new(p1.outputs[0],a1.inputs['Factor']); L.new(cr.outputs['Color'],a1.inputs['A']); a1.inputs['B'].default_value=(1.2,0.5,0.15,1)
    a2=N.new('ShaderNodeMix'); a2.data_type='RGBA'; a2.blend_type='ADD'; L.new(p2.outputs[0],a2.inputs['Factor']); L.new(a1.outputs['Result'],a2.inputs['A']); a2.inputs['B'].default_value=(30,18,8,1)
    L.new(a2.outputs['Result'],bg.inputs['Color']); bg.inputs['Strength'].default_value=1.
    s=light('SUN',(0,0,50),sun,(1.0,0.55,0.28),size=1.,name='sunL',shadow=True)
    s.rotation_euler=(-sd).to_track_quat('-Z','Y').to_euler()
    s.rotation_euler=Vector(sd).to_track_quat('Z','Y').to_euler()
    light('SUN',(0,0,50),0.6,(0.4,0.5,0.9),size=10.,rot=(0,0,0),name='skyfill')
    return s

TEX='/root/work/sub2/tex/'
def img_emit(name, file, strength=2.5):
    m,N,L=nodes_mat(name)
    for n in list(N): N.remove(n)
    out=N.new('ShaderNodeOutputMaterial'); em=N.new('ShaderNodeEmission'); t=N.new('ShaderNodeTexImage')
    t.image=bpy.data.images.load(TEX+file); em.inputs[1].default_value=strength
    L.new(t.outputs[0],em.inputs[0]); L.new(em.outputs[0],out.inputs[0]); return m

def interior(length=16., red=1.0, x0=0., hatch=False, periscope=True):
    """Sala de control dentro del casco resistente (cilindro Ø7,5 m), eje X. Suelo en z=-1.2."""
    rr=3.75
    wall=pbr('iwall',(0.32,0.34,0.36),.5,.35)
    floorm=pbr('ifloor',(0.08,0.085,0.09),.35,.6)
    pipe=pbr('ipipe',(0.5,0.45,0.38),.35,.85)
    cons=pbr('icons',(0.06,0.065,0.07),.4,.4)
    # casco interior (normales hacia dentro)
    o=lathe('ihull',[(x0+length/2,rr),(x0-length/2,rr)],64,mat=wall)
    for x in range(int(-length/2),int(length/2)+1,2):
        prim('torus',(x0+x,0,0),(1,1,1),(0,math.pi/2,0),mat=wall,major_radius=rr-.05,minor_radius=.1,major_segments=64,minor_segments=6)
    prim('cube',(x0,0,-1.25),(length/2,3.2,.05),mat=floorm)
    # mamparo del fondo con puerta estanca
    prim('cyl',(x0-length/2,0,0),(rr,rr,.05),(0,math.pi/2,0),mat=wall,vertices=48)
    prim('cyl',(x0+length/2,0,0),(rr,rr,.05),(0,math.pi/2,0),mat=wall,vertices=48)
    # tuberías del techo
    for i,(y,z,r) in enumerate([(-1.2,3.2,.09),(-.8,3.4,.06),(.6,3.35,.08),(1.1,3.15,.11),(1.6,2.9,.05),(-1.7,2.85,.07)]):
        prim('cyl',(x0,y,z),(r,r,length/2),(0,math.pi/2,0),mat=pipe,vertices=16)
    # consolas a ambos lados
    screens=['sonar.png','nav.png','ballast.png','alarm.png','nav.png','sonar.png']
    smats={f:img_emit('scr_'+f,f,2.2) for f in set(screens)}
    k=0
    for side in (-1,1):
        for i in range(3):
            x=x0-4.5+i*3.2
            c=prim('cube',(x,side*2.55,-.45),(1.2,.55,.8),mat=cons); bevel(c,.03,2)
            c2=prim('cube',(x,side*2.85,.75),(1.2,.3,.45),(side*math.radians(-18),0,0),mat=cons); bevel(c2,.03,2)
            s=prim('plane',(x,side*2.52,.75),(1.0,.36,1),(math.radians(90+side*-18)*1,0,0 if side<0 else math.pi),mat=smats[screens[k%6]]); k+=1
            # botones
            prim('cube',(x,side*2.1,.37),(1.0,.25,.02),(side*math.radians(12),0,0),mat=emissive('btn',(1.0,.25,.1),1.5))
    # periscopio
    if periscope: prim('cyl',(x0+1.5,0,1.0),(.28,.28,2.4),mat=pipe,vertices=24)
    if periscope: prim('cube',(x0+1.5,-.35,.45),(.18,.16,.22),mat=cons)
    # luces: combate (rojo) + pantallas
    for x in (x0-5,x0,x0+5):
        light('AREA',(x,0,3.2),260*red,(1.0,0.12,0.06),size=2.,rot=(0,0,0),name='redL')
    light('AREA',(x0,-2.3,.9),60,(0.3,0.8,1.0),size=1.5,target=(x0,0,1),name='scrL')
    light('AREA',(x0,2.3,.9),60,(0.3,0.8,1.0),size=1.5,target=(x0,0,1),name='scrL2')
    world_color((0.0,0.0,0.0),0.)
    if hatch:
        # escotilla en el techo con escala
        ring=prim('torus',(x0+4.5,0,3.55),(1,1,1),mat=pipe,major_radius=.38,minor_radius=.07,major_segments=48,minor_segments=8)
        lid=prim('cyl',(x0+4.5,0,3.62),(.34,.34,.04),mat=pbr('hatchm',(0.55,0.57,0.6),.35,.9),vertices=48)
        prim('cyl',(x0+4.5,0,3.5),(.05,.05,.12),(math.pi/2,0,0),mat=pipe)
        prim('torus',(x0+4.5,0,3.5),(1,1,1),mat=pbr('wheel',(0.7,0.15,0.1),.4,.3),major_radius=.22,minor_radius=.025,major_segments=32,minor_segments=6)
        for z in [i*.3-1.1 for i in range(15)]:
            prim('cyl',(x0+4.5,.25,z),(.02,.02,.25),(math.pi/2,0,0),mat=pipe,vertices=8)
        for y in (-.25,.25):
            prim('cyl',(x0+4.5,y,1.2),(.03,.03,2.4),mat=pipe,vertices=8)
        light('SPOT',(x0+4.5,0,3.3),200,(1,.85,.7),size=.2,rot=(0,0,0),spot=60,name='hatchL')

def studio(top=(0.02,0.07,0.12), floor=True, glow=(0.2,0.6,1.0)):
    world_gradient(top,(0.008,0.02,0.035),(0.002,0.004,0.008),(0.,0.3,1.),glow,4.,0.25)
    if floor:
        f=prim('plane',(0,0,0),(40,40,1),mat=pbr('stfloor',(0.015,0.02,0.025),.18,.3))
    light('AREA',(-3,-4,5),900,(0.55,0.8,1.0),size=4,target=(0,0,1),name='stkey',shadow=True)
    light('AREA',(4,2,3),500,(1.0,0.6,0.35),size=3,target=(0,0,1),name='strim')
    light('AREA',(0,5,4),400,(0.3,0.6,1.0),size=5,target=(0,0,1),name='stback')
