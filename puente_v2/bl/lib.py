# Utilidades comunes de escena (Blender 5.2, EEVEE)
import bpy, math, bmesh, random
from mathutils import Vector, Matrix, Euler, Quaternion
FPS=30
COPPER=(0.89,0.52,0.30)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    sc.render.engine='BLENDER_EEVEE'
    sc.render.fps=FPS
    sc.view_settings.view_transform='AgX'
    sc.view_settings.look='AgX - Medium High Contrast'
    for a,v in (('use_shadows',True),('shadow_resolution_scale',0.25),('shadow_ray_count',1),('shadow_step_count',2),('use_raytracing',False),('use_gtao',False)):
        try: setattr(sc.eevee,a,v)
        except Exception as e: print('eevee',a,e)
    w=bpy.data.worlds.new('W'); sc.world=w; w.use_nodes=True
    return sc

def link(o, coll=None):
    (coll or bpy.context.scene.collection).objects.link(o); return o

def nodes_mat(name):
    m=bpy.data.materials.new(name); m.use_nodes=True
    return m, m.node_tree.nodes, m.node_tree.links

def pbr(name, col, rough=.5, metal=0., emit=None, es=0., alpha=1., spec=.5, coat=0.):
    m,N,L=nodes_mat(name)
    p=N['Principled BSDF']
    p.inputs['Base Color'].default_value=(*col,1)
    p.inputs['Roughness'].default_value=rough
    p.inputs['Metallic'].default_value=metal
    p.inputs['Coat Weight'].default_value=coat
    if emit is not None:
        p.inputs['Emission Color'].default_value=(*emit,1); p.inputs['Emission Strength'].default_value=es
    if alpha<1:
        p.inputs['Alpha'].default_value=alpha; m.surface_render_method='BLENDED'
    return m

def emissive(name, col, strength=5.):
    m,N,L=nodes_mat(name)
    for n in list(N): N.remove(n)
    o=N.new('ShaderNodeOutputMaterial'); e=N.new('ShaderNodeEmission')
    e.inputs[0].default_value=(*col,1); e.inputs[1].default_value=strength
    L.new(e.outputs[0],o.inputs[0]); return m

def glass(name, col=(0.8,0.9,1.0), alpha=.15, rough=.05):
    alpha=max(alpha,.1)
    """Vidrio barato: transparente en el centro y reflejos en los bordes (Fresnel)."""
    m=bpy.data.materials.get(name)
    if m: return m
    m,N,L=nodes_mat(name)
    for n in list(N): N.remove(n)
    out=N.new('ShaderNodeOutputMaterial'); tr=N.new('ShaderNodeBsdfTransparent'); gl=N.new('ShaderNodeBsdfGlossy')
    gl.inputs['Roughness'].default_value=rough; gl.inputs['Color'].default_value=(*col,1)
    tr.inputs['Color'].default_value=(0.92,0.97,1.0,1)
    lw=N.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value=.5
    mx=N.new('ShaderNodeMath'); mx.operation='MAXIMUM'; L.new(lw.outputs['Fresnel'],mx.inputs[0]); mx.inputs[1].default_value=alpha
    mix=N.new('ShaderNodeMixShader'); L.new(mx.outputs[0],mix.inputs[0]); L.new(tr.outputs[0],mix.inputs[1]); L.new(gl.outputs[0],mix.inputs[2])
    L.new(mix.outputs[0],out.inputs[0])
    m.surface_render_method='BLENDED'
    try: m.use_transparency_overlap=False
    except: pass
    return m

def world_color(col, strength=1.):
    w=bpy.context.scene.world; N=w.node_tree.nodes
    N['Background'].inputs[0].default_value=(*col,1); N['Background'].inputs[1].default_value=strength

def world_volume(col=(0.1,0.35,0.55), density=0.01, aniso=0.6, absorb=None):
    w=bpy.context.scene.world; N=w.node_tree.nodes; L=w.node_tree.links
    v=N.new('ShaderNodeVolumePrincipled')
    v.inputs['Color'].default_value=(*col,1); v.inputs['Density'].default_value=density
    v.inputs['Anisotropy'].default_value=aniso
    if absorb: v.inputs['Absorption Color'].default_value=(*absorb,1)
    L.new(v.outputs[0], N['World Output'].inputs['Volume'])
    sc=bpy.context.scene
    try:
        sc.eevee.volumetric_end=300; sc.eevee.volumetric_tile_size='4'; sc.eevee.volumetric_samples=64; sc.eevee.volumetric_sample_distribution=0.9
    except Exception as e: print('vol',e)
    return v

def sky(sun_el=4., sun_rot=200., strength=.35):
    w=bpy.context.scene.world; N=w.node_tree.nodes; L=w.node_tree.links
    s=N.new('ShaderNodeTexSky')
    try: s.sky_type='MULTIPLE_SCATTERING'
    except: 
        try: s.sky_type='NISHITA'
        except: pass
    s.sun_elevation=math.radians(sun_el); s.sun_rotation=math.radians(sun_rot)
    try: s.altitude=0
    except: pass
    L.new(s.outputs[0],N['Background'].inputs[0]); N['Background'].inputs[1].default_value=strength
    return s

def light(kind, loc, energy, col=(1,1,1), size=1., target=None, rot=None, name='L', spot=45., blend=.3, shadow=False, vol=1.):
    d=bpy.data.lights.new(name,kind); d.energy=energy; d.color=col
    if kind=='AREA': d.size=size; d.shape='DISK'
    elif kind in('POINT','SPOT'): d.shadow_soft_size=size
    elif kind=='SUN': d.angle=math.radians(size)
    if kind=='SPOT': d.spot_size=math.radians(spot); d.spot_blend=blend
    try: d.use_shadow=shadow
    except: pass
    try: d.volume_factor=vol
    except: pass
    o=link(bpy.data.objects.new(name,d)); o.location=loc
    if rot: o.rotation_euler=rot
    if target is not None: aim(o,target)
    return o

def aim(o, target):
    t=Vector(target) if not hasattr(target,'location') else target.location
    d=(t-o.location); o.rotation_euler=d.to_track_quat('-Z','Y').to_euler()

def camera(loc, target, lens=35., name='Cam', dof=None):
    c=bpy.data.cameras.new(name); c.lens=lens; c.clip_start=.05; c.clip_end=2000
    c.sensor_width=36
    o=link(bpy.data.objects.new(name,c)); o.location=loc; aim(o,target)
    bpy.context.scene.camera=o
    if dof:
        c.dof.use_dof=True; c.dof.focus_distance=dof[0]; c.dof.aperture_fstop=dof[1]
    return o

def key_cam(cam, frames):
    """frames: lista (frame, loc, target, lens). Interpolación suave."""
    for f,loc,tgt,lens in frames:
        cam.location=loc; aim(cam,tgt); cam.data.lens=lens
        cam.keyframe_insert('location',frame=f); cam.keyframe_insert('rotation_euler',frame=f); cam.data.keyframe_insert('lens',frame=f)
    smooth(cam); smooth(cam.data)

def smooth(idb, interp='BEZIER', ease='AUTO'):
    ad=idb.animation_data
    if not ad or not ad.action: return
    for fc in fcurves(ad.action):
        for k in fc.keyframe_points: k.interpolation=interp

def fcurves(action):
    try:
        return list(action.fcurves)
    except AttributeError:
        out=[]
        for layer in action.layers:
            for strip in layer.strips:
                for cb in strip.channelbags: out+=list(cb.fcurves)
        return out

def linear(idb):
    ad=idb.animation_data
    if not ad or not ad.action: return
    for fc in fcurves(ad.action):
        for k in fc.keyframe_points: k.interpolation='LINEAR'

def ease(t):
    t=max(0.,min(1.,t)); return t*t*(3-2*t)

def kf(obj, path, frames_vals, index=-1, interp='BEZIER'):
    for f,v in frames_vals:
        if index>=0: getattr(obj,path)[index]=v
        else: setattr(obj,path,v)
        obj.keyframe_insert(path,frame=f,index=index)
    ad=obj.animation_data
    for fc in fcurves(ad.action):
        if fc.data_path==path:
            for k in fc.keyframe_points: k.interpolation=interp

def knode(sock, frames_vals, interp='BEZIER'):
    """Anima un socket de nodo (default_value)."""
    for f,v in frames_vals:
        sock.default_value=v; sock.keyframe_insert('default_value',frame=f)
    nt=sock.id_data
    if nt.animation_data and nt.animation_data.action:
        for fc in fcurves(nt.animation_data.action):
            for k in fc.keyframe_points: k.interpolation=interp

def mesh_obj(name, verts, faces, mat=None, smooth=True):
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.update()
    o=link(bpy.data.objects.new(name,me))
    if mat: me.materials.append(mat)
    if smooth:
        for p in me.polygons: p.use_smooth=True
    return o

def lathe(name, prof, seg=64, axis='X', mat=None, cap=False):
    """prof: lista (x, r). Superficie de revolución alrededor de X."""
    V=[];F=[]
    for i,(x,r) in enumerate(prof):
        for j in range(seg):
            a=2*math.pi*j/seg
            V.append((x, r*math.cos(a), r*math.sin(a)))
    for i in range(len(prof)-1):
        for j in range(seg):
            a=i*seg+j; b=i*seg+(j+1)%seg; c=(i+1)*seg+(j+1)%seg; d=(i+1)*seg+j
            F.append((a,b,c,d))
    if len(prof)>1 and prof[-1][0]<prof[0][0]: F=[f[::-1] for f in F]
    o=mesh_obj(name,V,F,mat)
    return o

def prim(kind, loc=(0,0,0), scale=(1,1,1), rot=(0,0,0), mat=None, name=None, **kw):
    fn={'cube':bpy.ops.mesh.primitive_cube_add,'cyl':bpy.ops.mesh.primitive_cylinder_add,'sphere':bpy.ops.mesh.primitive_uv_sphere_add,
        'cone':bpy.ops.mesh.primitive_cone_add,'torus':bpy.ops.mesh.primitive_torus_add,'plane':bpy.ops.mesh.primitive_plane_add,'ico':bpy.ops.mesh.primitive_ico_sphere_add}[kind]
    fn(location=loc, rotation=rot, **kw)
    o=bpy.context.object; o.scale=scale
    if name: o.name=name
    if mat: o.data.materials.append(mat)
    return o

def smooth_shade(o):
    for p in o.data.polygons: p.use_smooth=True

def bevel(o, w=.02, seg=3):
    m=o.modifiers.new('bev','BEVEL'); m.width=w; m.segments=seg; m.limit_method='ANGLE'; return m

def parent(child, par):
    bpy.context.view_layer.update()
    mw=child.matrix_world.copy(); child.parent=par; child.matrix_world=mw

def empty(name='E', loc=(0,0,0)):
    o=link(bpy.data.objects.new(name,None)); o.location=loc; return o

def arrow(name, length, mat, rad=.25, head=.7, headr=.55):
    """Flecha a lo largo de -Z local (punta en el origen), para apuntar hacia el casco."""
    bm=bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=headr, radius2=0, depth=head,
        matrix=Matrix.Translation((0,0,head/2))@Matrix.Rotation(math.pi,4,'X'))
    bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=rad, radius2=rad, depth=length-head,
        matrix=Matrix.Translation((0,0,head+(length-head)/2)))
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o=link(bpy.data.objects.new(name,me)); me.materials.append(mat); smooth_shade(o)
    return o

def snow(n, box_min, box_max, size=.03, mat=None, seed=1):
    """Nieve marina: puntos pequeños estáticos (la cámara da el paralaje)."""
    random.seed(seed)
    bm=bmesh.new()
    for i in range(n):
        p=Vector([random.uniform(a,b) for a,b in zip(box_min,box_max)])
        s=size*random.uniform(.5,1.4)
        bmesh.ops.create_icosphere(bm, subdivisions=1, radius=s, matrix=Matrix.Translation(p))
    me=bpy.data.meshes.new('snow'); bm.to_mesh(me); bm.free()
    o=link(bpy.data.objects.new('snow',me))
    o.visible_shadow=False
    me.materials.append(mat or emissive('snowm',(0.6,0.8,0.9),1.2))
    return o

def bubbles(n, origin_fn, f0, f1, rise=(1.,2.), size=(.04,.12), mat=None, wobble=.1, seed=3, name='bub', life=None, grow=0.):
    """Burbujas animadas con física sencilla (suben con velocidad terminal y oscilan)."""
    random.seed(seed)
    mat=mat or glass('bubm',(0.85,0.95,1.0),.35,.02)
    obs=[]
    proto=bpy.data.meshes.new(name+'_m')
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1); bm.to_mesh(proto); bm.free()
    proto.materials.append(mat)
    for p in proto.polygons: p.use_smooth=True
    for i in range(n):
        o=link(bpy.data.objects.new(f'{name}{i}',proto))
        s=random.uniform(*size); v=random.uniform(*rise)
        birth=random.uniform(f0,f1); L=life or (f1-f0)
        ph=random.uniform(0,6.28)
        o0=Vector(origin_fn(random))
        o.scale=(0,0,0); o.keyframe_insert('scale',frame=max(0,int(birth)-1))
        steps=8
        for k in range(steps+1):
            t=k/steps*L/FPS; f=birth+k/steps*L
            pos=o0+Vector((math.sin(ph+t*7)*wobble,math.cos(ph+t*5)*wobble,v*t))
            o.location=pos; o.keyframe_insert('location',frame=f)
            sc=s*(1+grow*t)
            o.scale=(sc,sc,sc*0.85) if k<steps else (0,0,0)
            o.keyframe_insert('scale',frame=f)
        obs.append(o)
    return obs

def text3d(body, loc, size=1., mat=None, rot=(math.pi/2,0,0), extrude=.02, align='CENTER'):
    cu=bpy.data.curves.new('t','FONT'); cu.body=body; cu.size=size; cu.extrude=extrude; cu.align_x=align
    try: cu.font=bpy.data.fonts.load('/home/user/uv/fonts/Montserrat.ttf')
    except: pass
    o=link(bpy.data.objects.new('txt',cu)); o.location=loc; o.rotation_euler=rot
    if mat: cu.materials.append(mat)
    return o

def render_settings(w, h, samples=8, f0=1, f1=1, out='/tmp/f_', bloom=True, motion_blur=False):
    sc=bpy.context.scene
    sc.render.resolution_x=w; sc.render.resolution_y=h; sc.render.resolution_percentage=100
    sc.eevee.taa_render_samples=samples
    sc.frame_start=f0; sc.frame_end=f1
    sc.render.filepath=out
    sc.render.image_settings.file_format='PNG'
    sc.render.image_settings.color_depth='8'
    sc.render.use_overwrite=False; sc.render.use_placeholder=True
    sc.render.use_motion_blur=motion_blur
    if motion_blur:
        try: sc.render.motion_blur_shutter=.5
        except: pass
    if bloom: setup_bloom()

FOG=None
def set_fog(col, start=5., depth=120., falloff='QUADRATIC', amount=1.):
    global FOG
    FOG=(col,amount)
    ms=bpy.context.scene.world.mist_settings; ms.start=start; ms.depth=depth; ms.falloff=falloff
    bpy.context.scene.view_layers[0].use_pass_mist=True

def setup_bloom(threshold=0.9, size=0.6, strength=0.45):
    sc=bpy.context.scene
    try:
        nt=bpy.data.node_groups.new('Comp','CompositorNodeTree'); sc.compositing_node_group=nt
        N=nt.nodes; L=nt.links
        nt.interface.new_socket('Image',in_out='OUTPUT',socket_type='NodeSocketColor')
        rl=N.new('CompositorNodeRLayers'); g=N.new('CompositorNodeGlare'); out=N.new('NodeGroupOutput')
        g.inputs['Type'].default_value='Bloom'; g.inputs['Threshold'].default_value=threshold
        g.inputs['Size'].default_value=size; g.inputs['Strength'].default_value=strength
        img=rl.outputs['Image']
        if FOG:
            mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'
            mul=N.new('ShaderNodeMath'); mul.operation='MULTIPLY'; mul.inputs[1].default_value=FOG[1]
            L.new(rl.outputs['Mist'],mul.inputs[0]); L.new(mul.outputs[0],mx.inputs['Factor'])
            L.new(img,mx.inputs['A']); mx.inputs['B'].default_value=(*FOG[0],1)
            img=mx.outputs['Result']
        L.new(img,g.inputs['Image']); L.new(g.outputs['Image'],out.inputs[0])
    except Exception as e: print('bloom off',e)

def shaft(*a,**k):
    return _shaft(*a,**k)
def _shaft(loc, length=80, r0=1.5, r1=9, tilt=(0,0), strength=.06, col=(0.55,0.85,1.0)):
    """Rayo de luz falso: cono aditivo con degradado (barato, sin volumetría)."""
    import bmesh
    bm=bmesh.new()
    bmesh.ops.create_cone(bm,cap_ends=False,segments=32,radius1=r1,radius2=r0,depth=length,matrix=Matrix.Translation((0,0,-length/2)))
    me=bpy.data.meshes.new('shaft'); bm.to_mesh(me); bm.free()
    o=link(bpy.data.objects.new('shaft',me)); o.location=loc; o.rotation_euler=(tilt[0],tilt[1],0)
    m,N,L=nodes_mat('shaftm')
    for n in list(N): N.remove(n)
    out=N.new('ShaderNodeOutputMaterial'); em=N.new('ShaderNodeEmission'); tr=N.new('ShaderNodeBsdfTransparent'); add=N.new('ShaderNodeAddShader')
    tc=N.new('ShaderNodeTexCoord'); sep=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'],sep.inputs[0])
    lw=N.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value=.5
    inv=N.new('ShaderNodeMath'); inv.operation='SUBTRACT'; inv.inputs[0].default_value=1.; L.new(lw.outputs['Facing'],inv.inputs[1])
    pw=N.new('ShaderNodeMath'); pw.operation='POWER'; L.new(inv.outputs[0],pw.inputs[0]); pw.inputs[1].default_value=2.
    m2=N.new('ShaderNodeMath'); m2.operation='MULTIPLY'; L.new(sep.outputs['Z'],m2.inputs[0]); L.new(pw.outputs[0],m2.inputs[1])
    m3=N.new('ShaderNodeMath'); m3.operation='MULTIPLY'; L.new(m2.outputs[0],m3.inputs[0]); m3.inputs[1].default_value=strength
    em.inputs[0].default_value=(*col,1); L.new(m3.outputs[0],em.inputs[1])
    L.new(em.outputs[0],add.inputs[0]); L.new(tr.outputs[0],add.inputs[1]); L.new(add.outputs[0],out.inputs[0])
    m.surface_render_method='BLENDED'
    try: m.use_backface_culling=True
    except: pass
    me.materials.append(m)
    try: o.visible_shadow=False
    except: pass
    return o

def world_gradient(top, mid, bottom, sun_dir=(0.1,0.2,1.0), sun_col=(0.5,0.8,1.0), sun_pow=6., sun_str=1.):
    w=bpy.context.scene.world; N=w.node_tree.nodes; L=w.node_tree.links
    bg=N['Background']
    tc=N.new('ShaderNodeTexCoord'); sep=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'],sep.inputs[0])
    # Generated en el mundo = dirección de vista
    mr=N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=-1; mr.inputs['From Max'].default_value=1
    L.new(sep.outputs['Z'],mr.inputs['Value'])
    cr=N.new('ShaderNodeValToRGB'); L.new(mr.outputs[0],cr.inputs[0])
    e=cr.color_ramp; e.elements[0].position=0.25; e.elements[0].color=(*bottom,1); e.elements[1].position=1.0; e.elements[1].color=(*top,1)
    el=e.elements.new(0.55); el.color=(*mid,1)
    dot=N.new('ShaderNodeVectorMath'); dot.operation='DOT_PRODUCT'; L.new(tc.outputs['Generated'],dot.inputs[0])
    dot.inputs[1].default_value=Vector(sun_dir).normalized()
    cl=N.new('ShaderNodeMath'); cl.operation='MAXIMUM'; cl.inputs[1].default_value=0; L.new(dot.outputs['Value'],cl.inputs[0])
    pw=N.new('ShaderNodeMath'); pw.operation='POWER'; L.new(cl.outputs[0],pw.inputs[0]); pw.inputs[1].default_value=sun_pow
    sc_=N.new('ShaderNodeMix'); sc_.data_type='RGBA'; sc_.blend_type='ADD'
    L.new(pw.outputs[0],sc_.inputs['Factor']); L.new(cr.outputs['Color'],sc_.inputs['A']); sc_.inputs['B'].default_value=tuple(c*sun_str for c in sun_col)+(1,)
    L.new(sc_.outputs['Result'],bg.inputs['Color']); bg.inputs['Strength'].default_value=1.

def apply_fog(col, dist=60., power=1.0, deep_col=None, skip=('snowm','shaftm')):
    """Niebla submarina en cada material: mezcla hacia el color del agua según la distancia a cámara."""
    for m in bpy.data.materials:
        if not m.use_nodes or any(m.name.startswith(s) for s in skip) or m.surface_render_method=='BLENDED': continue
        N=m.node_tree.nodes; L=m.node_tree.links
        out=[n for n in N if n.type=='OUTPUT_MATERIAL']
        if not out or not out[0].inputs['Surface'].links: continue
        out=out[0]; target=out.inputs['Surface']
        # si el material ya mezcla con transparente (corte/nivel de agua), la niebla va en la parte opaca
        for _ in range(4):
            nd=target.links[0].from_node if target.links else None
            if nd and nd.type=='MIX_SHADER' and nd.inputs[1].links and nd.inputs[1].links[0].from_node.type=='BSDF_TRANSPARENT' and nd.inputs[2].links:
                target=nd.inputs[2]
            else: break
        src=target.links[0].from_socket
        cam=N.new('ShaderNodeCameraData')
        d=N.new('ShaderNodeMath'); d.operation='DIVIDE'; L.new(cam.outputs['View Distance'],d.inputs[0]); d.inputs[1].default_value=dist
        ng=N.new('ShaderNodeMath'); ng.operation='MULTIPLY'; ng.inputs[1].default_value=-1.; L.new(d.outputs[0],ng.inputs[0])
        ex=N.new('ShaderNodeMath'); ex.operation='EXPONENT'; L.new(ng.outputs[0],ex.inputs[0])
        f=N.new('ShaderNodeMath'); f.operation='SUBTRACT'; f.inputs[0].default_value=1.; L.new(ex.outputs[0],f.inputs[1])
        em=N.new('ShaderNodeEmission'); em.inputs[0].default_value=(*col,1); em.inputs[1].default_value=1.
        # conservar transparencia: si el shader original ya mezcla con transparente, la niebla va antes
        mix=N.new('ShaderNodeMixShader'); L.new(f.outputs[0],mix.inputs[0]); L.new(src,mix.inputs[1]); L.new(em.outputs[0],mix.inputs[2])
        L.new(mix.outputs[0],target)

def studio_env(top=1.0, mid=.25, bottom=.03, strength=1.):
    """entorno brillante solo para reflejos (los rayos de cámara siguen viendo el fondo actual)"""
    w=bpy.context.scene.world; N=w.node_tree.nodes; L=w.node_tree.links
    bg=N['Background']; out=N['World Output']
    tc=N.new('ShaderNodeTexCoord'); sep=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'],sep.inputs[0])
    cr=N.new('ShaderNodeValToRGB'); mr=N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=-1; L.new(sep.outputs['Z'],mr.inputs['Value']); L.new(mr.outputs[0],cr.inputs[0])
    e=cr.color_ramp; e.elements[0].position=.3; e.elements[0].color=(bottom,bottom,bottom,1); e.elements[1].position=1.; e.elements[1].color=(top,top,top*1.02,1)
    el=e.elements.new(.52); el.color=(mid,mid,mid,1)
    # franjas de softbox
    at=N.new('ShaderNodeMath'); at.operation='ARCTAN2'; L.new(sep.outputs['Y'],at.inputs[0]); L.new(sep.outputs['X'],at.inputs[1])
    sn=N.new('ShaderNodeMath'); sn.operation='SINE'; L.new(at.outputs[0],sn.inputs[0])
    ml=N.new('ShaderNodeMath'); ml.operation='MULTIPLY'; ml.inputs[1].default_value=3.; 
    ml2=N.new('ShaderNodeMath'); ml2.operation='MULTIPLY'; L.new(at.outputs[0],ml2.inputs[0]); ml2.inputs[1].default_value=3.
    sn2=N.new('ShaderNodeMath'); sn2.operation='SINE'; L.new(ml2.outputs[0],sn2.inputs[0])
    gt=N.new('ShaderNodeMath'); gt.operation='GREATER_THAN'; L.new(sn2.outputs[0],gt.inputs[0]); gt.inputs[1].default_value=.85
    hz=N.new('ShaderNodeMath'); hz.operation='GREATER_THAN'; L.new(sep.outputs['Z'],hz.inputs[0]); hz.inputs[1].default_value=.15
    mm=N.new('ShaderNodeMath'); mm.operation='MULTIPLY'; L.new(gt.outputs[0],mm.inputs[0]); L.new(hz.outputs[0],mm.inputs[1])
    ad=N.new('ShaderNodeMix'); ad.data_type='RGBA'; ad.blend_type='ADD'; L.new(mm.outputs[0],ad.inputs['Factor']); L.new(cr.outputs['Color'],ad.inputs['A']); ad.inputs['B'].default_value=(3,3,3,1)
    env=N.new('ShaderNodeBackground'); L.new(ad.outputs['Result'],env.inputs['Color']); env.inputs['Strength'].default_value=strength
    lp=N.new('ShaderNodeLightPath'); mx=N.new('ShaderNodeMixShader')
    L.new(lp.outputs['Is Camera Ray'],mx.inputs[0]); L.new(env.outputs[0],mx.inputs[1]); L.new(bg.outputs[0],mx.inputs[2])
    L.new(mx.outputs[0],out.inputs['Surface'])
