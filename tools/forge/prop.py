"""Takes one object through the bake and writes it for any scene.

    python tools/forge/prop.py cooler [2048] [all | blind] [shell | inside | again]     public/props/cooler.glb and cooler-far.glb, and a picture of it in out/forge/look
"""
import importlib.util
import json
import os
import subprocess
import sys
import pickle
import time
import numpy as np
from PIL import Image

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


def sparse(v, nc, f, uv, tris, share, grow):
    """A crown from afar: most leaves go, the ones that stay get larger. tris: how many triangles make a leaf. Its two sides stay together."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    n, of = connected_components(coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), (len(v), len(v))), False)
    mine = of[f[:, 0]]
    many = np.bincount(mine, minlength=n)
    ids, first = np.unique(mine, return_index=True)
    leaf = ids[many[ids] == tris][np.argsort(first[many[ids] == tris])]
    half = len(leaf) // 2
    keep = np.random.default_rng(1).random(half) < share
    stays = np.ones(n, bool)
    stays[leaf[:half][~keep]] = stays[leaf[half:][~keep]] = False
    on = np.zeros(n, bool)
    on[leaf] = True
    size = np.maximum(np.bincount(of, minlength=n), 1)
    c = np.stack([np.bincount(of, v[:, k], n) for k in range(3)], 1) / size[:, None]
    big = np.where(on[of][:, None], c[of] + (v - c[of]) * grow, v)
    t, crown = stays[mine], on[mine]
    return [(big, nc[t & q], f[t & q], uv[t & q]) for q in (crown, ~crown)]


def picture(path, parts, eye, at, lens=60, size=(1100, 800), samples=20, sided=False):
    """The low shape with its baked pictures, lit like a street at night. parts: (v, nc, f, uv, pics, glow)."""
    sc = bake.fresh()
    for v, nc, f, uv, pics, glow in parts:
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
            i.image.alpha_mode = 'CHANNEL_PACKED'
            i.image.colorspace_settings.name = 'sRGB' if k in ('color', 'glow') else 'Non-Color'
            if k == 'color':
                t.links.new(i.outputs[0], b.inputs['Base Color'])
            elif k == 'glow':
                t.links.new(i.outputs[0], b.inputs['Emission Color'])
                b.inputs['Emission Strength'].default_value = glow
            elif k == 'normal':
                n = t.nodes.new('ShaderNodeNormalMap')
                t.links.new(i.outputs[0], n.inputs['Color'])
                t.links.new(n.outputs[0], b.inputs['Normal'])
            else:
                q = t.nodes.new('ShaderNodeSeparateColor')
                t.links.new(i.outputs[0], q.inputs[0])
                t.links.new(q.outputs[1], b.inputs['Roughness'])
                t.links.new(q.outputs[2], b.inputs['Metallic'])
        if not sided:
            bake.one_sided(ma)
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


def make(m, size, build, paint, back=False, scale='SCALE'):
    """One set of pictures: the shape from build, painted by paint. back: what faces away only throws shade and isn't kept."""
    w = World(3)
    told = build(w)
    hidden = None
    if back:
        from goods import behind
        hidden = behind(w)
        # what stands inside something clear is only seen through it
        for k in [k for k in w.parts if k.startswith(getattr(m, 'HIDE', ()))]:
            hidden.parts.setdefault(k, []).extend(w.parts.pop(k))
    v, nc, f, mat, names = bake.soup(w)
    # the other side of a thin sheet, like a leaf, is named `twin-` and shares its picture. What got the same material after `twin` comes later in the list, and has one side
    far_side = np.array([n.startswith('twin-') for n in names])[mat]
    twins = None
    if far_side.any():
        of = np.array([next((j for j, q in enumerate(names) if n == 'twin-' + q), -1) for n in names])
        twins = (nc[far_side], f[far_side], np.concatenate([np.nonzero(mat == of[k])[0][:np.sum(mat == k)] for k in np.nonzero(of >= 0)[0]]))
        new = np.cumsum(~far_side) - 1
        twins = (*twins[:2], new[twins[2]])
        nc, f, mat = nc[~far_side], f[~far_side], mat[~far_side]
    print('from', v.min(0).round(3), 'to', v.max(0).round(3))
    table = getattr(m, scale, {})
    big = np.array([next((table[k] for k in (q, q.rstrip('0123456789')) if k in table), 1.0) for q in (n.lstrip('-').split('#')[0] for n in names)])[mat]
    uv = bake.unwrap(v, f, size, big=big if (big != 1).any() else None, split=getattr(m, 'SPLIT', None), gap=getattr(m, 'GAP', 3))
    s = bake.Skin(v, nc, f, mat, names, uv, size, bevel=getattr(m, 'BEVEL', 0.0015), near=getattr(m, 'NEAR', 0.02), extra=getattr(m, 'BEHIND', None) if not back else None)
    paint(s, told, hidden)
    seen, own = getattr(s, 'seen', None), s.glow
    if seen is not None:
        s.glow = None
    pics = s.pictures()
    if seen is not None:
        pics |= {'seen': s.spread(seen).astype(np.float16), 'own': s.spread(own if own is not None else np.zeros((len(s.P), 1))).astype(np.float16)}
    if twins:
        nc, f, uv = np.concatenate([nc, twins[0]]), np.concatenate([f, twins[1]]), np.concatenate([uv, uv[twins[2]][:, ::-1]])
    return v, nc, f, uv, pics


def film(pics, much):
    """Light as a camera keeps it: bright things bend toward white late, and nothing is cut off."""
    if 'seen' not in pics:
        return pics
    x = pics['seen'].astype(np.float32) * much
    top = np.maximum(x.max(-1, keepdims=True), 1e-5)
    x = np.clip(x * (1 - np.exp(-top)) / top + pics['own'], 0, 1)
    x = np.where(x < 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)
    return {k: q for k, q in pics.items() if k not in ('seen', 'own')} | {'glow': Image.fromarray((x * 255 + 0.5).astype(np.uint8))}


def main():
    """A prop can have a second set of pictures for what stands inside it, lit from in there: inside(w), paint(s, told) and shine(s, hidden). PANES are sheets of glass, corner by corner. panes(w) builds bent ones."""
    name = sys.argv[1]
    size = next((int(a) for a in sys.argv[2:] if a.isdigit()), 2048)
    t0 = time.time()
    m = load(name)
    glow = getattr(m, 'GLOW', 4.0)
    parts = []
    if 'inside' not in sys.argv and 'again' not in sys.argv:
        parts.append((name, *make(m, size, m.build, lambda s, told, hidden: m.age(s, told) if told is not None else m.age(s)), glow))
    if hasattr(m, 'inside') and 'shell' not in sys.argv and 'again' not in sys.argv:
        def paint(s, told, hidden):
            m.paint(s, told)
            m.shine(s, hidden)
        parts.append(('inside', *make(m, int(size * getattr(m, 'INSIDE', 1)), m.inside, paint, True, 'SCALE_IN'), getattr(m, 'GLOW_IN', 1.0)))
    os.makedirs('public/props', exist_ok=True)
    os.makedirs(TMP, exist_ok=True)
    near, far = [], []
    # Both halves are kept, so that either can be painted again on its own.
    os.makedirs('out/forge/parts', exist_ok=True)
    for p in parts:
        with open(f"out/forge/parts/{name}-{'inside' if p[0] == 'inside' else 'shell'}.pkl", 'wb') as f:
            pickle.dump(p[:-1], f)
    for half, place, much in (('shell', 0, glow), ('inside', 1, getattr(m, 'GLOW_IN', 1.0))):
        kept = f'out/forge/parts/{name}-{half}.pkl'
        if (half == 'shell' or hasattr(m, 'inside')) and not any((p[0] == 'inside') == (half == 'inside') for p in parts) and os.path.exists(kept):
            with open(kept, 'rb') as f:
                parts.insert(place, (*pickle.load(f), much))
    parts = [(*p[:-2], film(p[-2], getattr(m, 'EXPOSE', 0.55)), p[-1]) for p in parts]
    for called, v, nc, f, uv, pics, much in parts:
        # What the eye forgives gets smaller.
        half = pics | {'orm': pics['orm'].resize([q // 2 for q in pics['orm'].size])}
        if called == 'inside' or pics['normal'].size[0] > 2048:
            half['normal'] = pics['normal'].resize([q // 2 for q in pics['normal'].size])
        if called == 'inside':
            half['color'] = pics['color'].resize([q // 4 for q in pics['color'].size])
        p, n, u, g = glb.corners(v, nc, f, uv)
        near.append((called, [(p, n, u, g)], half, much))
        crown = None
        if hasattr(m, 'LEAVES') and called != 'inside':
            # leaves go around the simplifier, which takes them for crumbs and throws them all away
            crown, rest = (glb.corners(*q) for q in sparse(v, nc, f, uv, *m.LEAVES))
            p, n, u, g = rest
        used, h = fewer(p, n, u, g, getattr(m, 'FAR', 0.2), getattr(m, 'OFF', 0.02))
        p, n, u = p[used], n[used], u[used]
        if crown:
            h = np.concatenate([h, crown[3] + len(p)])
            p, n, u = (np.concatenate([a, b]) for a, b in zip((p, n, u), crown))
        print(f'{called}: {len(g)} triangles for the far one, {len(h)} after', flush=True)
        far.append((called, [(p, n, u, h)], {k: glb.shrink(x, [q // (8 if k != 'glow' and called == 'inside' else 4) for q in pics['color'].size]) for k, x in pics.items()}, much))
    for i, pane in enumerate(getattr(m, 'PANES', ())):
        q = np.array(pane, np.float32)
        n = np.round(np.cross(q[1] - q[0], q[3] - q[0]) / np.linalg.norm(np.cross(q[1] - q[0], q[3] - q[0])) * 127).astype(np.int8)
        near.append(('pane', [(q, np.tile(n, (4, 1)), np.array([[0, 0], [1, 0], [1, 1], [0, 1]], np.float32), np.array([[0, 1, 2], [0, 2, 3]], np.uint32))], None, 0))
    if hasattr(m, 'panes'):
        w = World(3)
        m.panes(w)
        v, nc, f, _, _ = bake.soup(w)
        lo, hi = v.min(0), v.max(0)
        uv = np.stack([0.1 + 0.8 * (v[:, 2] - lo[2]) / (hi[2] - lo[2]), (v[:, 1] - lo[1]) / (hi[1] - lo[1])], 1)[f]
        p, n, u, g = glb.corners(v, nc, f, uv)
        for list_, share in ((near, 0.5), (far, 0.06)):
            used, h = fewer(p, n, u, g, share, 0.02)
            list_.append(('pane', [(p[used], n[used], u[used], h)], None, 0))
    for end, list_ in (('', near), ('-far', far)):
        called, meshes, pics, much = list_[0]
        size_ = glb.write(f'public/props/{name}{end}.glb', called, meshes, pics, glow=much, more=list_[1:])
        print(f"{name}{end}: {sum(len(q[3]) for p in list_ for q in p[1])} triangles, {size_ / 1e6:.2f} MB; {time.time() - t0:.0f} s", flush=True)
    for i, (eye, at, lens) in enumerate([] if 'blind' in sys.argv else m.EYES if 'all' in sys.argv else m.EYES[:1]):
        picture(f'out/forge/look/{name}-{i}.png', [(v, nc, f, uv, pics, much) for _, v, nc, f, uv, pics, much in parts], eye, at, lens)
    print(f'done after {time.time() - t0:.0f} s')


if __name__ == '__main__':
    main()
