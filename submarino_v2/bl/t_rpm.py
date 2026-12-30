import bpy,sys,math,time
bpy.ops.wm.read_factory_settings(use_empty=True)
f=sys.argv[-1]
bpy.ops.import_scene.gltf(filepath=f'/root/work/sub2/dl/{f}.glb')
for o in bpy.data.objects:
    if o.type in('MESH','ARMATURE'): print(o.name,o.type,tuple(round(v,2) for v in o.dimensions),len(o.data.vertices) if o.type=='MESH' else len(o.data.bones))
arm=[o for o in bpy.data.objects if o.type=='ARMATURE']
if arm: print([b.name for b in arm[0].data.bones][:30])
for a in bpy.data.actions: print('ACT',a.name,a.frame_range)
sc=bpy.context.scene
mn=[min((o.matrix_world@v.co).z for v in o.data.vertices) for o in bpy.data.objects if o.type=='MESH']
mx=[max((o.matrix_world@v.co).z for v in o.data.vertices) for o in bpy.data.objects if o.type=='MESH']
print('Z',min(mn),max(mx))
h=max(mx)
cam=bpy.data.cameras.new('c'); cam.lens=50; co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co
co.location=(0,-h*2.6,h*0.55); co.rotation_euler=(math.radians(90),0,0)
for loc,en in [((1.5,-2,2.5),400),((-2,-1,2),150),((0,2,2.5),200)]:
    L=bpy.data.lights.new('k','AREA'); L.energy=en; L.size=1.5
    lo=bpy.data.objects.new('k',L); sc.collection.objects.link(lo); lo.location=loc
    c=lo.constraints.new('TRACK_TO'); e=bpy.data.objects.new('t',None); sc.collection.objects.link(e); e.location=(0,0,h*.6); c.target=e
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.05,.05,.06,1)
sc.render.engine=sys.argv[-2]
sc.render.resolution_x=540; sc.render.resolution_y=960
if sc.render.engine=='CYCLES': sc.cycles.samples=16
sc.view_settings.view_transform='AgX'
sc.render.filepath=f'/root/work/sub2/test/{f}_{sc.render.engine}.png'
t=time.time(); bpy.ops.render.render(write_still=True); print('TIME',time.time()-t)
