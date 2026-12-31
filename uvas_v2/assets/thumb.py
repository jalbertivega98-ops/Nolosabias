import bpy, sys, os, math
from mathutils import Vector
argv=sys.argv[sys.argv.index('--')+1:]
out=argv[0]; files=argv[1:]
for f in files:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene; sc.render.engine='BLENDER_EEVEE'
    sc.view_settings.view_transform='AgX'
    try: bpy.ops.import_scene.gltf(filepath=f)
    except Exception as e: print('FAIL',f,e); continue
    obs=[o for o in sc.objects if o.type=='MESH']
    bpy.context.view_layer.update()
    mn=Vector((1e9,)*3); mx=Vector((-1e9,)*3)
    for o in obs:
        for c in o.bound_box:
            w=o.matrix_world@Vector(c); mn=Vector(map(min,mn,w)); mx=Vector(map(max,mx,w))
    ctr=(mn+mx)/2; size=max(mx-mn)
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.5,.5,.55,1)
    ld=bpy.data.lights.new('s','SUN'); ld.energy=3; lo=bpy.data.objects.new('s',ld); sc.collection.objects.link(lo); lo.rotation_euler=(.8,.2,.6)
    cd=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cd); sc.collection.objects.link(co); sc.camera=co
    d=Vector((1,-1.6,.8)).normalized()*size*1.6
    co.location=ctr+d; co.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); cd.lens=45; cd.clip_end=size*20; cd.clip_start=size/1000
    sc.render.resolution_x=360; sc.render.resolution_y=360; sc.eevee.taa_render_samples=4
    n=os.path.basename(f)[:-4]
    sc.render.filepath=f'{out}/{n}.png'; bpy.ops.render.render(write_still=True)
    print('OK',n,'faces',sum(len(o.data.polygons) for o in obs),'size',tuple(round(x,2) for x in (mx-mn)))
