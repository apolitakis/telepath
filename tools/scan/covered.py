"""The car under a cover, a scan from Poly Haven, made small enough for the street: covered.py <model.gltf> <out.glb>"""
import sys, bpy, numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=sys.argv[1])
for i in bpy.data.images: i.scale(1024, 1024)
o = [o for o in bpy.data.objects if o.type == 'MESH']; p = np.array([o_.matrix_world @ v.co for o_ in o for v in o_.data.vertices]); print('size', np.ptp(p, 0), 'from', p.min(0))
bpy.ops.export_scene.gltf(filepath=sys.argv[2], export_format='GLB', export_image_format='WEBP', export_image_quality=78)
