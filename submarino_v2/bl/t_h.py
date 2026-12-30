import bpy,sys,math,time
sys.path.insert(0,'/root/work/sub2/bl')
bpy.ops.wm.read_factory_settings(use_empty=True)
import human
sc=bpy.context.scene; sc.frame_start=1; sc.frame_end=30
a=human.make_person('cmd',beard=True,action='Idle')
h=1.85
cam=bpy.data.cameras.new('c'); cam.lens=50; co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co
co.location=(0.6,-2.6,1.5); co.rotation_euler=(math.radians(88),0,math.radians(8))
for loc,en,col in [((1.5,-2,2.5),400,(1,.85,.7)),((-2,-1,2),150,(.5,.7,1)),((0,2,2.5),300,(1,1,1))]:
    L=bpy.data.lights.new('k','AREA'); L.energy=en; L.size=1.5; L.color=col
    lo=bpy.data.objects.new('k',L); sc.collection.objects.link(lo); lo.location=loc
    c=lo.constraints.new('TRACK_TO'); e=bpy.data.objects.new('t',None); sc.collection.objects.link(e); e.location=(0,0,1.1); c.target=e
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.03,.035,.045,1)
sc.render.engine='BLENDER_EEVEE'
sc.render.resolution_x=540; sc.render.resolution_y=960
sc.view_settings.view_transform='AgX'
sc.render.filepath='/root/work/sub2/test/h_'
sc.render.image_settings.file_format='PNG'
sc.frame_end=3; sc.eevee.taa_render_samples=int(sys.argv[-1])
t=time.time(); bpy.ops.render.render(animation=True); print('TIME',(time.time()-t)/3)
