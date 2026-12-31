"""Takes one object through the bake and writes it for any scene.

    python tools/forge/prop.py cooler [2048] [all]     public/props/cooler.glb and cooler-far.glb, and a picture of it in out/forge/look
"""
import importlib.util
import json
import os
import subprocess
import sys
import time
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy  # noqa: E402
import bake  # noqa: E402
import glb  # noqa: E402
from world import World  # noqa: E402

TMP = 'out/forge/props'


def load(name):
    spec = importlib.util.spec_from_file_location(name, f'art/props/{name}.py')
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def fewer(p, n, uv, f, share, error=0.02):
    """meshoptimizer drops triangles and keeps the seams."""
    os.makedirs(TMP, exist_ok=True)
    a = f'{TMP}/fewer-{os.getpid()}'
    np.c_[p, n.astype(np.float32)[:, :3] / 127, uv].astype(np.float32).tofile(a + '.v')
    f.astype(np.uint32).tofile(a + '.i')
    subprocess.run(['node', f'{HERE}/fewer.mjs', a, str(share), str(error)], check=True)
    g = np.fromfile(a + '.o', np.uint32).reshape(-1, 3)
    for e in 'vio':
        os.remove(f'{a}.{e}')
    used, inv = np.unique(g, return_inverse=True)
    return used, inv.reshape(-1, 3)


def picture(path, v, nc, f, uv, pics, eye, at, lens=60, size=(1100, 800), samples=20):
    """The low shape with its baked pictures, lit like a street at night."""
    sc = bake.fresh()
    o = bake.mesh('it', v, f, nc, uv)
    ma = bpy.data.materials.new('m')
    ma.use_nodes = True
    t = ma.node_tree
    b = t.nodes['Principled BSDF']
    for k in ('color', 'normal', 'orm', 'glow'):
        if k not in pics:
            continue
        pics[k].save(f'{TMP}/{os.getpid()}-{k}.png')
        i = t.nodes.new('ShaderNodeTexImage')
        i.image = bpy.data.images.load(os.path.abspath(f'{TMP}/{os.getpid()}-{k}.png'))
        i.image.pack()
        os.remove(f'{TMP}/{os.getpid()}-{k}.png')
        i.image.colorspace_settings.name = 'sRGB' if k in ('color', 'glow') else 'Non-Color'
        if k == 'color':
            t.links.new(i.outputs[0], b.inputs['Base Color'])
        elif k == 'glow':
            t.links.new(i.outputs[0], b.inputs['Emission Color'])
            b.inputs['Emission Strength'].default_value = 4
        elif k == 'normal':
            n = t.nodes.new('ShaderNodeNormalMap')
            t.links.new(i.outputs[0], n.inputs['Color'])
            t.links.new(n.outputs[0], b.inputs['Normal'])
        else:
            q = t.nodes.new('ShaderNodeSeparateColor')
            t.links.new(i.outputs[0], q.inputs[0])
            t.links.new(q.outputs[1], b.inputs['Roughness'])
            t.links.new(q.outputs[2], b.inputs['Metallic'])
    o.data.materials.append(ma)
    lights(sc, eye, at, lens, size, samples)
    sc.render.filepath = os.path.abspath(path)
    bpy.ops.render.render(write_still=True)


def lights(sc, eye, at, lens, size, samples):
    from mathutils import Vector
    at_b = Vector(bake.to_b(np.array(at, float)).tolist())
    far = np.linalg.norm(np.array(eye) - np.array(at))
    for d, col, power, big in (((0.7, 0.9, 0.8), (1, 0.86, 0.7), 34, 0.5), ((-1.1, 0.3, 0.5), (0.35, 0.62, 1), 16, 0.7), ((0.5, 0.2, -0.9), (1, 0.25, 0.4), 22, 0.4), ((-0.2, 1.4, 0.2), (0.75, 0.85, 1), 14, 1.2)):
        l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'AREA'))
        l.data.energy, l.data.color, l.data.size = power * far * far, col, big * far
        l.location = at_b + Vector(bake.to_b(np.array(d, float)).tolist()) * far
        l.rotation_euler = (at_b - l.location).to_track_quat('-Z', 'Y').to_euler()
        sc.collection.objects.link(l)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c'))
    cam.data.lens, cam.data.clip_start = lens, 0.01
    cam.location = bake.to_b(np.array(eye, float)).tolist()
    cam.rotation_euler = (at_b - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.collection.objects.link(cam)
    sc.camera = cam
    sc.world = bpy.data.worlds.new('w')
    sc.world.use_nodes = True
    sc.world.node_tree.nodes['Background'].inputs[0].default_value = (0.02, 0.022, 0.03, 1)
    sc.cycles.samples, sc.cycles.use_denoising = samples, True
    sc.view_settings.view_transform = 'AgX'
    sc.render.resolution_x, sc.render.resolution_y = size


def main():
    name = sys.argv[1]
    size = next((int(a) for a in sys.argv[2:] if a.isdigit()), 2048)
    t0 = time.time()
    m = load(name)
    w = World(3)
    m.build(w)
    v, nc, f, mat, names = bake.soup(w)
    print(name, 'from', v.min(0).round(3), 'to', v.max(0).round(3))
    big = np.array([getattr(m, 'SCALE', {}).get(n.lstrip('-').split('#')[0], 1.0) for n in names])[mat]
    uv = bake.unwrap(v, f, size, big=big if (big != 1).any() else None, split=getattr(m, 'SPLIT', None))
    s = bake.Skin(v, nc, f, mat, names, uv, size, bevel=getattr(m, 'BEVEL', 0.0015), near=getattr(m, 'NEAR', 0.02), extra=getattr(m, 'BEHIND', None))
    m.age(s)
    pics = s.pictures()
    p, n, u, g = glb.corners(v, nc, f, uv)
    os.makedirs('public/props', exist_ok=True)
    os.makedirs(TMP, exist_ok=True)
    # The page that holds the game takes 60 MB in all, so what the eye forgives gets smaller.
    pics['orm'] = pics['orm'].resize((size // 2, size // 2))
    whole = glb.write(f'public/props/{name}.glb', name, [(p, n, u, g)], pics, {'color': 82, 'normal': 80, 'orm': 76})
    used, h = fewer(p, n, u, g, getattr(m, 'FAR', 0.2))
    small = {k: x.resize((size // 4, size // 4)) for k, x in pics.items()}
    far = glb.write(f'public/props/{name}-far.glb', name, [(p[used], n[used], u[used], h)], small)
    json.dump({'triangles': len(g), 'far': len(h), 'bytes': whole, 'farBytes': far, 'texels a meter': round(float(1 / np.median(s.step)))}, open(f'{TMP}/{name}.json', 'w'))
    print(f'{len(g)} triangles, {whole / 1e6:.2f} MB; far {len(h)}, {far / 1e6:.2f} MB; {time.time() - t0:.0f} s', flush=True)
    for i, (eye, at, lens) in enumerate(m.EYES if 'all' in sys.argv else m.EYES[:1]):
        picture(f'out/forge/look/{name}-{i}.png', v, nc, f, uv, pics, eye, at, lens)
    print(f'done after {time.time() - t0:.0f} s')


if __name__ == '__main__':
    main()
