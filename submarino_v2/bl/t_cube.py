import bpy,time,sys
bpy.ops.wm.read_factory_settings(use_empty=False)
sc=bpy.context.scene
sc.render.engine='BLENDER_EEVEE'; sc.eevee.taa_render_samples=int(sys.argv[-1])
sc.render.resolution_x=1080; sc.render.resolution_y=1920
sc.render.filepath='/tmp/cube_'; sc.frame_start=1; sc.frame_end=6
t=time.time(); bpy.ops.render.render(animation=True); print('TIME',(time.time()-t)/6)
