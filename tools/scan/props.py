"""Scanned and photographed things from others, made light enough: python tools/scan/props.py <scans folder> <work folder> <assets folder>"""
import os, sys
import bpy
import numpy as np
SRC, WORK, OUT = sys.argv[1:4]
# name: file, triangles, pixels, degrees to turn so that its front looks south, tint
PROPS = {
    'stool': ('fit/p_stool.bar-metal.glb', 6600, 1024, 0), 'lamp': ('fit/p_light.pendant-industrial.glb', 5000, 1024, 0), 'plant': ('fit/p_plant.floor-02.glb', 12000, 1024, 0),
    'fern': ('fit/p_plant.floor-tall.glb', 13400, 1024, 0), 'planter': ('fit/p_planter.box-long.glb', 3000, 1024, 0), 'fan': ('abo/glb/B07XGQ9RM3.glb', 26000, 512, 0),
    'bin': ('abo/glb/B07YPTDRLV.glb', 5000, 1024, 0), 'cart': ('abo/glb/B07TFQM3JZ.glb', 14000, 1024, 0), 'steps': ('abo/glb/B07WQ4P35G.glb', 9000, 512, 0),
    'bench': ('abo/glb/B07L8F4XLN.glb', 4000, 512, 0),
}
def arrays(o):
    me = o.data; me.calc_loop_triangles(); k = len(me.loops)
    v = np.empty(k, np.int32); me.loops.foreach_get('vertex_index', v)
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    n = np.empty(k * 3, np.float32); me.corner_normals.foreach_get('vector', n); n = n.reshape(-1, 3)
    uv = np.empty(k * 2, np.float32); me.uv_layers[0].uv.foreach_get('vector', uv); uv = uv.reshape(-1, 2)
    t = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('loops', t)
    m = np.array(o.matrix_world); p = co[v] @ m[:3, :3].T + m[:3, 3]; n = n @ np.linalg.inv(m[:3, :3]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    p, n = p[:, [0, 2, 1]] * [1, 1, -1], n[:, [0, 2, 1]] * [1, 1, -1]
    a = np.concatenate([p, n, uv], 1).astype(np.float32); key = np.round(a * [1e4, 1e4, 1e4, 1e2, 1e2, 1e2, 1e4, 1e4]).astype(np.int32)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); a = a[first]
    return a, inv.reshape(-1)[t].reshape(-1, 3)
def image(mat, socket):
    b = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); s = b.inputs[socket]; seen = 0
    while s.is_linked and seen < 6:
        n = s.links[0].from_node; seen += 1
        if n.type == 'TEX_IMAGE': return n.image
        s = next((i for i in n.inputs if i.is_linked), None)
        if s is None: return None
def pixels(im, size):
    im = im.copy(); im.scale(size, size); a = np.empty(size * size * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(size, size, 4)[::-1]
if __name__ == '__main__':
    import cv2
    only = sys.argv[4:]
    for name, (file, tris, size, yaw) in PROPS.items():
        if only and name not in only: continue
        bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'{SRC}/{file}')
        by = {}; total = sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'); parts = {}
        for o in [o for o in bpy.data.objects if o.type == 'MESH']:
            if total > tris * 1.15: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / total; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d')
            bpy.context.view_layer.update(); a, t = arrays(o); by.setdefault(o.data.materials[0], []).append((a, t))
        for i, (mat, ps) in enumerate(by.items()):
            key = name if i == 0 else f'{name}{i + 1}'; k = 0; A, T = [], []
            for a, t in ps: A.append(a); T.append(t + k); k += len(a)
            parts[key] = (np.concatenate(A), np.concatenate(T))
            c = image(mat, 'Base Color'); r = image(mat, 'Roughness'); n = image(mat, 'Normal'); q = [cv2.IMWRITE_WEBP_QUALITY, 86]
            if c: a = pixels(c, size); clear = a[..., 3].min() < .5; cv2.imwrite(f'{OUT}/p_{key}.webp', (np.clip(a[..., [2, 1, 0, 3] if clear else [2, 1, 0]], 0, 1) * 255 + .5).astype(np.uint8), q)
            if r: a = pixels(r, size); cv2.imwrite(f'{OUT}/p_{key}_s.webp', (np.clip(np.dstack([a[..., 2], a[..., 1], np.ones(a.shape[:2])]), 0, 1) * 255 + .5).astype(np.uint8), q)
            if n: a = pixels(n, size); cv2.imwrite(f'{OUT}/p_{key}_n.jpg', (np.clip(a[..., [2, 1, 0]], 0, 1) * 255 + .5).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 90, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
            print(key, mat.name, len(parts[key][1]), 'color' if c else '-', 'rough' if r else '-', 'normal' if n else '-', flush=True)
        lo = np.min([a[:, :3].min(0) for a, _ in parts.values()], 0); hi = np.max([a[:, :3].max(0) for a, _ in parts.values()], 0); mid = np.array([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2], np.float32)
        for a, _ in parts.values(): a[:, :3] -= mid
        np.savez(f'{WORK}/prop_{name}.npz', names=list(parts), **{f'a_{k}': a for k, (a, _) in parts.items()}, **{f't_{k}': t for k, (_, t) in parts.items()}, size=hi - lo)
        print(name, 'size', np.round(hi - lo, 2))
