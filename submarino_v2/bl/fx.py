# Efectos: flechas de presión, partículas balísticas, ondas de sonido
import bpy, math, random, bmesh
from mathutils import Vector, Matrix
from lib import *
FPS=24
def fade_mat(name, col, strength=4., blend=True):
    """Material emisivo cuya intensidad sigue el alfa del color del objeto (animable por objeto)."""
    m,N,L=nodes_mat(name)
    for n in list(N): N.remove(n)
    out=N.new('ShaderNodeOutputMaterial'); em=N.new('ShaderNodeEmission'); tr=N.new('ShaderNodeBsdfTransparent'); mix=N.new('ShaderNodeMixShader')
    oi=N.new('ShaderNodeObjectInfo')
    lw=N.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value=.35
    mul=N.new('ShaderNodeMath'); mul.operation='MULTIPLY'; L.new(oi.outputs['Alpha'],mul.inputs[0]); mul.inputs[1].default_value=1.
    em.inputs[0].default_value=(*col,1); em.inputs[1].default_value=strength
    L.new(mul.outputs[0],mix.inputs[0]); L.new(tr.outputs[0],mix.inputs[1]); L.new(em.outputs[0],mix.inputs[2]); L.new(mix.outputs[0],out.inputs[0])
    m.surface_render_method='BLENDED' if blend else 'DITHERED'
    return m

def copper_mat():
    m=bpy.data.materials.get('arrowm')
    if m: return m
    return pbr('arrowm',(0.85,0.38,0.16),.28,.85,emit=(1.0,0.42,0.15),es=0.35,coat=.6)

def blue_mat():
    m=bpy.data.materials.get('arrowb')
    if m: return m
    return pbr('arrowb',(0.15,0.5,0.9),.28,.4,emit=(0.2,0.65,1.0),es=0.6,coat=.6)

def radial_arrows(center, axis_x_positions, radius_from, radius_to, f0, f1, per_ring=10, length=3.2, mat=None, phase=0.3, pulse=True, sides=None, scale=1.):
    mat=mat or copper_mat()
    proto=arrow('arrow_proto',length*scale,mat,.22*scale,.8*scale,.55*scale)
    proto.hide_render=True; proto.hide_viewport=True
    obs=[]
    for xi,x in enumerate(axis_x_positions):
        for k in range(per_ring):
            a=2*math.pi*(k+0.5*(xi%2))/per_ring
            if sides and not sides(a): continue
            d=Vector((0,math.cos(a),math.sin(a)))
            o=link(bpy.data.objects.new('arr',proto.data))
            # flecha apunta por -Z local hacia el origen: orientar +Z hacia afuera
            o.rotation_euler=d.to_track_quat('Z','X').to_euler()
            c=Vector(center)+Vector((x,0,0))
            st=f0+(xi*0.25+k*0.05)*phase*FPS*0.4
            o.location=c+d*radius_from; o.keyframe_insert('location',frame=st)
            o.location=c+d*radius_to; o.keyframe_insert('location',frame=st+FPS*0.9)
            if pulse:
                t=st+FPS*0.9
                while t<f1:
                    o.location=c+d*(radius_to+0.35); o.keyframe_insert('location',frame=t+FPS*0.25)
                    o.location=c+d*radius_to; o.keyframe_insert('location',frame=t+FPS*0.5)
                    t+=FPS*0.5
            o.scale=(0,0,0); o.keyframe_insert('scale',frame=st-1)
            o.scale=(1,1,1); o.keyframe_insert('scale',frame=st+4)
            obs.append(o)
    return obs

def ballistic(n, emit, f0, f1, vel, life=(20,40), size=(.08,.25), g=9.81, mat=None, name='spray', seed=7, drag=0.6, grow=1.5):
    """Partículas con trayectoria balística (física coherente: gravedad y rozamiento)."""
    random.seed(seed)
    mat=mat or pbr('spraym',(0.92,0.96,1.0),.45,0.,emit=(0.85,0.92,1.0),es=.35)
    me=bpy.data.meshes.new(name+'m'); bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1); bm.to_mesh(me); bm.free()
    me.materials.append(mat)
    for p in me.polygons: p.use_smooth=True
    obs=[]
    for i in range(n):
        o=link(bpy.data.objects.new(name,me)); o.visible_shadow=False
        b=random.uniform(f0,f1); L=random.uniform(*life)
        p0=Vector(emit(random)); v=Vector(vel(random)); s=random.uniform(*size)
        o.scale=(0,0,0); o.keyframe_insert('scale',frame=b-1)
        steps=6
        for k in range(steps+1):
            t=k/steps*L/FPS
            # rozamiento lineal: x = v/k (1-e^-kt), con gravedad
            e=(1-math.exp(-drag*t))/drag
            pos=p0+v*e+Vector((0,0,-g*(t-e)/drag))
            o.location=pos; o.keyframe_insert('location',frame=b+k/steps*L)
            sc=s*(1+grow*k/steps) if k<steps else 0
            o.scale=(sc,sc,sc); o.keyframe_insert('scale',frame=b+k/steps*L)
        obs.append(o)
    return obs

def rings(center, normal, f0, period, count, r_max, speed_frames, col=(0.3,0.9,1.0), strength=6., thick=.12, name='ring', sphere=False):
    """Frentes de onda que se expanden (toros o esferas) y se desvanecen."""
    m=fade_mat(name+'m',col,strength)
    objs=[]
    for i in range(count):
        if sphere:
            o=prim('sphere',center,(1,1,1),mat=m,segments=48,ring_count=24,name=name)
        else:
            o=prim('torus',center,(1,1,1),mat=m,major_radius=1,minor_radius=thick,major_segments=96,minor_segments=8,name=name)
            o.rotation_euler=Vector(normal).to_track_quat('Z','Y').to_euler()
        o.visible_shadow=False
        st=f0+i*period
        o.scale=(.01,.01,.01); o.keyframe_insert('scale',frame=st)
        o.color=(1,1,1,0); o.keyframe_insert('color',frame=st-1)
        o.color=(1,1,1,1); o.keyframe_insert('color',frame=st+2)
        o.scale=(r_max,)*3 if sphere else (r_max,r_max,r_max*0+1); o.keyframe_insert('scale',frame=st+speed_frames)
        o.color=(1,1,1,0); o.keyframe_insert('color',frame=st+speed_frames)
        linear(o); objs.append(o)
    return objs

def ring_plane(center, size, f0, f1, col=(0.3,0.9,1.0), spacing=12., speed=40., width=.035, strength=4., rot=(math.pi/2,0,0), fade_r=None):
    """Frentes de onda dibujados por shader en un plano (grosor constante, coste mínimo)."""
    o=prim('plane',center,(size,size,1),rot,name='waves'); o.visible_shadow=False
    m,N,L=nodes_mat('wavesm')
    for n in list(N): N.remove(n)
    out=N.new('ShaderNodeOutputMaterial'); em=N.new('ShaderNodeEmission'); tr=N.new('ShaderNodeBsdfTransparent'); add=N.new('ShaderNodeAddShader')
    tc=N.new('ShaderNodeTexCoord'); ln=N.new('ShaderNodeVectorMath'); ln.operation='LENGTH'; L.new(tc.outputs['Object'],ln.inputs[0])
    sc=N.new('ShaderNodeMath'); sc.operation='MULTIPLY'; sc.inputs[1].default_value=size; L.new(ln.outputs['Value'],sc.inputs[0])
    t=N.new('ShaderNodeValue'); t.label='t'
    sub=N.new('ShaderNodeMath'); sub.operation='SUBTRACT'; L.new(sc.outputs[0],sub.inputs[0]); L.new(t.outputs[0],sub.inputs[1])
    dv=N.new('ShaderNodeMath'); dv.operation='DIVIDE'; L.new(sub.outputs[0],dv.inputs[0]); dv.inputs[1].default_value=spacing
    fr=N.new('ShaderNodeMath'); fr.operation='FRACT'; L.new(dv.outputs[0],fr.inputs[0])
    band=N.new('ShaderNodeMapRange'); band.inputs['From Min'].default_value=1-width; band.inputs['From Max'].default_value=1.
    L.new(fr.outputs[0],band.inputs['Value'])
    # solo dentro del radio ya recorrido y con atenuación
    inside=N.new('ShaderNodeMath'); inside.operation='LESS_THAN'; L.new(sc.outputs[0],inside.inputs[0]); L.new(t.outputs[0],inside.inputs[1])
    att=N.new('ShaderNodeMapRange'); att.inputs['From Min'].default_value=0; att.inputs['From Max'].default_value=fade_r or size; att.inputs['To Min'].default_value=1; att.inputs['To Max'].default_value=0
    L.new(sc.outputs[0],att.inputs['Value'])
    m1=N.new('ShaderNodeMath'); m1.operation='MULTIPLY'; L.new(band.outputs[0],m1.inputs[0]); L.new(inside.outputs[0],m1.inputs[1])
    m2=N.new('ShaderNodeMath'); m2.operation='MULTIPLY'; L.new(m1.outputs[0],m2.inputs[0]); L.new(att.outputs[0],m2.inputs[1])
    m3=N.new('ShaderNodeMath'); m3.operation='MULTIPLY'; L.new(m2.outputs[0],m3.inputs[0]); m3.inputs[1].default_value=strength
    em.inputs[0].default_value=(*col,1); L.new(m3.outputs[0],em.inputs[1])
    L.new(em.outputs[0],add.inputs[0]); L.new(tr.outputs[0],add.inputs[1]); L.new(add.outputs[0],out.inputs[0])
    m.surface_render_method='BLENDED'; o.data.materials.append(m)
    knode(t.outputs[0],[(f0,0.),(f1,(f1-f0)/FPS*speed)],'LINEAR')
    return o

def ping_sphere(center, f0, f1, r_max, col=(1.0,0.4,0.15), strength=3.):
    o=prim('sphere',center,(1,1,1),segments=64,ring_count=32,name='ping'); o.visible_shadow=False
    m,N,L=nodes_mat('pingm')
    for n in list(N): N.remove(n)
    out=N.new('ShaderNodeOutputMaterial'); em=N.new('ShaderNodeEmission'); tr=N.new('ShaderNodeBsdfTransparent'); add=N.new('ShaderNodeAddShader')
    lw=N.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value=.15
    pw=N.new('ShaderNodeMath'); pw.operation='POWER'; L.new(lw.outputs['Facing'],pw.inputs[0]); pw.inputs[1].default_value=4.
    oi=N.new('ShaderNodeObjectInfo')
    m1=N.new('ShaderNodeMath'); m1.operation='MULTIPLY'; L.new(pw.outputs[0],m1.inputs[0]); L.new(oi.outputs['Alpha'],m1.inputs[1])
    m2=N.new('ShaderNodeMath'); m2.operation='MULTIPLY'; L.new(m1.outputs[0],m2.inputs[0]); m2.inputs[1].default_value=strength
    em.inputs[0].default_value=(*col,1); L.new(m2.outputs[0],em.inputs[1])
    L.new(em.outputs[0],add.inputs[0]); L.new(tr.outputs[0],add.inputs[1]); L.new(add.outputs[0],out.inputs[0])
    m.surface_render_method='BLENDED'; o.data.materials.append(m)
    o.scale=(.5,.5,.5); o.keyframe_insert('scale',frame=f0); o.scale=(r_max,)*3; o.keyframe_insert('scale',frame=f1)
    o.color=(1,1,1,1); o.keyframe_insert('color',frame=f0); o.color=(1,1,1,0.15); o.keyframe_insert('color',frame=f1)
    linear(o)
    return o
