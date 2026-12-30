import bpy, time, math
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
bpy.ops.import_scene.gltf(filepath='/root/work/sub2/dl/Soldier.glb')
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
arm.animation_data.action=bpy.data.actions['Idle']
sc.frame_set(10)
# floor + wall
bpy.ops.mesh.primitive_plane_add(size=20); fl=bpy.context.object
m=bpy.data.materials.new('f'); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.05,.06,.07,1); fl.data.materials.append(m)
bpy.ops.mesh.primitive_plane_add(size=20,location=(0,3,0),rotation=(math.pi/2,0,0)); fl.data.materials and bpy.context.object.data.materials.append(m)
L=bpy.data.lights.new('k','AREA'); L.energy=300; L.color=(1,.25,.2); L.size=2
lo=bpy.data.objects.new('k',L); sc.collection.objects.link(lo); lo.location=(2,-2,3); lo.rotation_euler=(.8,0,.6)
L2=bpy.data.lights.new('r','AREA'); L2.energy=200; L2.color=(.3,.6,1); L2.size=1
lo2=bpy.data.objects.new('r',L2); sc.collection.objects.link(lo2); lo2.location=(-2,1,2.5); lo2.rotation_euler=(-.8,0,-2.5)
cam=bpy.data.cameras.new('c'); cam.lens=45; co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co
co.location=(0.8,-3.2,1.55); co.rotation_euler=(math.radians(88),0,math.radians(14))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.01,.015,.02,1)
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=32; sc.cycles.use_denoising=True
sc.render.resolution_x=1080; sc.render.resolution_y=1920
sc.cycles.max_bounces=4; sc.view_settings.view_transform='AgX'
sc.render.filepath='/root/work/sub2/test/speed.png'
t=time.time(); bpy.ops.render.render(write_still=True); print('TIME',time.time()-t)
