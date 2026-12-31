"""Puts the corner together in Blender, bakes its light, and writes what the game draws.

  /opt/bpy/bin/python tools/forge/corner.py shapes                geometry only: seconds
  /opt/bpy/bin/python tools/forge/corner.py light [samples] [size] light map and volume of light: minutes
  /opt/bpy/bin/python tools/forge/corner.py target street [samples] [percent]   the same eye in Cycles, into out/forge/target
"""
import importlib
import json
import math
import os
import sys
import time
import numpy as np

sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), 'art/props']
import bpy  # noqa: E402
from kit import F, Kit, rot_y, unit  # noqa: E402
from stuff import GLASS, LIGHT, STUFF, linear, split  # noqa: E402
from world import World  # noqa: E402

OUT = 'out/forge/corner'
TILES = 'out/forge/tiles'
os.makedirs(OUT, exist_ok=True)
PEOPLE = {'officer': (2.2, 0.0, -3.4, -12), 'walker': (-6.2, 0.15, -5.2, 60)}
RANGE = 24.0  # the brightest light a light map can hold


def world():
    w = World(7)
    for m in ('street', 'housing', 'shops', 'tower', 'signs', 'skyline', 'dressing'):
        importlib.import_module(m).build(w)
    return w


# ---------------------------------------------------------------- places in the light map

def density(p):
    """Texels per meter: most where people walk, less high up and far down the street."""
    x, y, z = p
    d = math.hypot(max(0, abs(x) - 9), max(0, y - 4) * 1.0, max(0, abs(z + 3) - 12))
    return max(1.2, 44 / (1 + (d / 11) ** 1.35))


def charts(chunks, size):
    """Every flat side of every shape gets its own rectangle. Returns places (0..1) for each corner of each chunk."""
    todo = []
    for ci, (v, n, uv, f) in enumerate(chunks):
        fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
        axis = np.abs(fn).argmax(1)
        side = axis * 2 + (np.take_along_axis(fn, axis[:, None], 1)[:, 0] > 0)
        for s in np.unique(side):
            t = f[side == s]
            idx = np.unique(t)
            keep = [i for i in range(3) if i != s // 2]
            p = v[idx][:, keep]
            lo, hi = p.min(0), p.max(0)
            todo.append((ci, idx, side == s, p - lo, hi - lo, v[idx].mean(0)))
    return todo


def pack(todo, size, scale):
    """Shelves of rectangles, tallest first."""
    dims = []
    for ci, idx, tri, p, ext, mid in todo:
        d = density(mid) * scale
        w, h = np.minimum(ext * d, size - 6)
        flip = h > w
        dims.append((int(math.ceil(max(w, h))) + 1, int(math.ceil(min(w, h))) + 1, flip))
    order = sorted(range(len(todo)), key=lambda i: (-dims[i][1], -dims[i][0]))
    x = y = shelf = 0
    spot = [None] * len(todo)
    for i in order:
        w, h, _ = dims[i]
        if x + w + 2 > size:
            x, y, shelf = 0, y + shelf, 0
        shelf = max(shelf, h + 2)
        if y + h + 2 > size:
            return None, None
        spot[i] = (x + 1.5, y + 1.5)
        x += w + 2
    return dims, spot


def light_places(w: World, size):
    """Splits shared corners between sides, and gives every corner its place. Changes the kit's chunks."""
    names = [m for m in w.parts if not split(m)[0] and split(m)[1] in STUFF]
    chunks, where = [], []
    for m in names:
        for k, c in enumerate(w.parts[m]):
            chunks.append(c)
            where.append((m, k))
    todo = charts(chunks, size)
    lo, hi = 0.05, 4.0
    for _ in range(12):
        mid = (lo * hi) ** 0.5
        if pack(todo, size, mid)[0] is None:
            hi = mid
        else:
            lo = mid
    dims, spot = pack(todo, size, lo)
    print(f'light map: {len(todo)} places, {44 * lo:.0f} texels a meter at best', flush=True)
    new = {}
    for i, (ci, idx, tri, p, ext, mid) in enumerate(todo):
        v, n, uv, f = chunks[ci]
        a, b, flip = dims[i]
        q = p / np.maximum(ext, 1e-6)
        if flip:
            q = q[:, ::-1]
        l = (np.array(spot[i]) + q * (np.array([a, b]) - 1)) / size
        again = np.full(len(v), -1)
        part = new.setdefault(ci, [0, [], [], [], [], []])
        again[idx] = np.arange(len(idx)) + part[0]
        part[0] += len(idx)
        for slot, x in zip(part[1:], (v[idx], n[idx], uv[idx], l.astype(F), again[f[tri]])):
            slot.append(x)
    out = {}
    for ci, part in new.items():
        m, _ = where[ci]
        out.setdefault(m, []).append(tuple(np.concatenate(x) for x in part[1:]))
    return out


# ---------------------------------------------------------------- Blender

def to_blender(v):
    return np.stack([v[..., 0], -v[..., 2], v[..., 1]], -1)


def nodes(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.node_tree.nodes.clear()
    return m, m.node_tree.nodes, m.node_tree.links


def picture(ns, ls, name, meters=None, srgb=True, cache={}):
    path = os.path.abspath(f'{TILES}/{name}.png')
    im = cache.get(path)
    if im is None:
        im = cache[path] = bpy.data.images.load(path)
        im.colorspace_settings.name = 'sRGB' if srgb else 'Non-Color'
    t = ns.new('ShaderNodeTexImage')
    t.image = im
    uv = ns.new('ShaderNodeUVMap')
    uv.uv_map = 'uv'
    if meters:
        s = ns.new('ShaderNodeVectorMath')
        s.operation = 'SCALE'
        s.inputs['Scale'].default_value = 1 / meters
        ls.new(uv.outputs[0], s.inputs[0])
        ls.new(s.outputs[0], t.inputs[0])
    else:
        ls.new(uv.outputs[0], t.inputs[0])
    return t


def meters(tile):
    return float(np.load(f'{TILES}/{tile}.npz')['meters'])


def material(base, detail, bent=None, cache={}):
    """A surface for Cycles. `bent` (0..2) turns the first hit's normal, for the light map's three directions."""
    if (base, detail, bent) in cache:
        return cache[base, detail, bent]
    m, ns, ls = nodes(f'{base}')
    out = ns.new('ShaderNodeOutputMaterial')
    tint = ns.new('ShaderNodeVertexColor')
    tint.layer_name = 'tint'
    if base in LIGHT:
        e = ns.new('ShaderNodeEmission')
        power = ns.new('ShaderNodeAttribute')
        power.attribute_name = 'power'
        path = ns.new('ShaderNodeLightPath')
        k = ns.new('ShaderNodeMath')
        k.operation = 'MULTIPLY'
        ls.new(power.outputs['Fac'], k.inputs[0])
        if base == 'neon':
            k.inputs[1].default_value = 1
        else:  # lamps stand in for these, or light would count twice
            q = ns.new('ShaderNodeMath')
            q.operation = 'MAXIMUM'
            ls.new(path.outputs['Is Camera Ray'], q.inputs[0])
            ls.new(path.outputs['Is Glossy Ray'], q.inputs[1])
            ls.new(q.outputs[0], k.inputs[1])
            m.cycles.emission_sampling = 'NONE'
        ls.new(k.outputs[0], e.inputs['Strength'])
        ls.new((picture(ns, ls, 'prints') if base == 'lit' else tint).outputs['Color'], e.inputs['Color'])
        ls.new(e.outputs[0], out.inputs[0])
        cache[base, detail, bent] = m
        return m
    if base in GLASS:
        if base in ('pane', 'lobbyglass'):
            t, g, mx, f = ns.new('ShaderNodeBsdfTransparent'), ns.new('ShaderNodeBsdfGlossy'), ns.new('ShaderNodeMixShader'), ns.new('ShaderNodeFresnel')
            g.inputs['Roughness'].default_value = 0.02
            ls.new(f.outputs[0], mx.inputs[0])
            ls.new(t.outputs[0], mx.inputs[1])
            ls.new(g.outputs[0], mx.inputs[2])
            ls.new(mx.outputs[0], out.inputs[0])
        else:
            p = ns.new('ShaderNodeBsdfPrincipled')
            p.inputs['Base Color'].default_value = (0.01, 0.012, 0.015, 1)
            p.inputs['Roughness'].default_value = 0.05
            ls.new(p.outputs[0], out.inputs[0])
        cache[base, detail, bent] = m
        return m
    s = STUFF[base]
    mul = ns.new('ShaderNodeVectorMath')
    mul.operation = 'MULTIPLY'
    own = ns.new('ShaderNodeRGB')
    own.outputs[0].default_value = (*linear(s.get('tint', 'ffffff')), 1)
    mul2 = ns.new('ShaderNodeVectorMath')
    mul2.operation = 'MULTIPLY'
    ls.new(tint.outputs['Color'], mul.inputs[0])
    ls.new(own.outputs[0], mul.inputs[1])
    ls.new(mul.outputs[0], mul2.inputs[0])
    mul2.inputs[1].default_value = (1, 1, 1)
    tile = s['tile']
    if tile == 'prints':
        ls.new(picture(ns, ls, 'prints').outputs['Color'], mul2.inputs[1])
    elif tile:
        ls.new(picture(ns, ls, f'{tile}-color', meters(tile)).outputs['Color'], mul2.inputs[1])
    if detail:
        p = ns.new('ShaderNodeBsdfPrincipled')
        ls.new(mul2.outputs[0], p.inputs['Base Color'])
        p.inputs['Metallic'].default_value = s.get('metal', 0.0)
        a, b = s.get('rough', (1, 0))
        if tile and tile != 'prints':
            r = picture(ns, ls, f'{tile}-relief', meters(tile), False)
            sep = ns.new('ShaderNodeSeparateColor')
            ls.new(r.outputs['Color'], sep.inputs[0])
            ma = ns.new('ShaderNodeMath')
            ma.operation = 'MULTIPLY_ADD'
            ma.inputs[1].default_value, ma.inputs[2].default_value = a, b
            ls.new(sep.outputs['Blue'], ma.inputs[0])
            ls.new(ma.outputs[0], p.inputs['Roughness'])
            comb = ns.new('ShaderNodeCombineColor')
            ls.new(sep.outputs['Red'], comb.inputs[0])
            ls.new(sep.outputs['Green'], comb.inputs[1])
            comb.inputs[2].default_value = 1
            nm = ns.new('ShaderNodeNormalMap')
            nm.uv_map = 'uv'
            ls.new(comb.outputs[0], nm.inputs['Color'])
            ls.new(nm.outputs[0], p.inputs['Normal'])
        else:
            p.inputs['Roughness'].default_value = b
    else:
        p = ns.new('ShaderNodeBsdfDiffuse')
        ls.new(mul2.outputs[0], p.inputs['Color'])
        if bent is not None:
            ls.new(bend_normal(ns, ls, bent), p.inputs['Normal'])
    ls.new(p.outputs[0], out.inputs[0])
    cache[base, detail, bent] = m
    return m


BASIS = [(math.sqrt(2 / 3), 0, 1 / math.sqrt(3)), (-1 / math.sqrt(6), 1 / math.sqrt(2), 1 / math.sqrt(3)), (-1 / math.sqrt(6), -1 / math.sqrt(2), 1 / math.sqrt(3))]


def bend_normal(ns, ls, k):
    """Leans the normal one of three ways at the first hit only. The game leans the same way: t = up x n, b = n x t."""
    geo = ns.new('ShaderNodeNewGeometry')
    path = ns.new('ShaderNodeLightPath')
    n = geo.outputs['Normal']

    def vec(op, a, b=None, c=None):
        v = ns.new('ShaderNodeVectorMath')
        v.operation = op
        for i, q in enumerate((a, b, c)):
            if q is None:
                continue
            if isinstance(q, tuple):
                v.inputs[i].default_value = q
            else:
                ls.new(q, v.inputs[i])
        return v.outputs[0]
    # up is Blender's z. A hair of lean keeps floors from having no direction.
    t = vec('NORMALIZE', vec('CROSS_PRODUCT', (0.0, -0.02, 1.0), n))
    b = vec('CROSS_PRODUCT', n, t)
    x, y, z = BASIS[k]
    lean = vec('ADD', vec('ADD', vec('MULTIPLY', t, (x, x, x)), vec('MULTIPLY', b, (y, y, y))), vec('MULTIPLY', n, (z, z, z)))
    mx = ns.new('ShaderNodeMix')
    mx.data_type = 'VECTOR'
    first = ns.new('ShaderNodeMath')
    first.operation = 'LESS_THAN'
    ls.new(path.outputs['Ray Depth'], first.inputs[0])
    first.inputs[1].default_value = 0.5
    ls.new(first.outputs[0], mx.inputs['Factor'])
    ls.new(n, mx.inputs[4])
    ls.new(lean, mx.inputs[5])
    return mx.outputs[1]


def mesh(name, parts, mats, lights=None):
    """parts: [(material name, v, n, uv, f, l or None)] into one object."""
    base = 0
    V, N, U, L, T, S, C, P = [], [], [], [], [], [], [], []
    slots = {}
    for mat, v, n, uv, f, l in parts:
        _, b, tint, power = split(mat)
        slot = slots.setdefault(b, len(slots))
        V.append(v), N.append(n), U.append(uv), T.append(f + base)
        L.append(l if l is not None else np.zeros((len(v), 2), F))
        S.append(np.full(len(f), slot))
        C.append(np.tile(np.array([*linear(tint), 1], F), (len(v), 1)))
        P.append(np.full(len(v), power, F))
        base += len(v)
    V, N, U, L, T, S, C, P = (np.concatenate(q) for q in (V, N, U, L, T, S, C, P))
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(V))
    me.vertices.foreach_set('co', to_blender(V).astype(F).ravel())
    me.loops.add(len(T) * 3)
    me.loops.foreach_set('vertex_index', T.ravel().astype(np.int32))
    me.polygons.add(len(T))
    me.polygons.foreach_set('loop_start', (np.arange(len(T)) * 3).astype(np.int32))
    me.polygons.foreach_set('material_index', S.astype(np.int32))
    flat = T.ravel()
    me.uv_layers.new(name='uv').data.foreach_set('uv', U[flat].astype(F).ravel())
    if lights:
        me.uv_layers.new(name='light').data.foreach_set('uv', L[flat].astype(F).ravel())
    me.attributes.new('tint', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', C.ravel())
    me.attributes.new('power', 'FLOAT', 'POINT').data.foreach_set('value', P)
    me.update()
    me.validate()
    me.normals_split_custom_set_from_vertices(to_blender(N))
    for b in slots:
        me.materials.append(mats(b))
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


# What props call their own surfaces, as something that this file's light can bounce off. The game never sees these.
OWN = {'foam': 'black', 'bamboo': 'glaze#a08a5a', 'strap': 'black', 'net': 'glaze#24573f', 'lining': 'glaze#24573f', 'window': 'black', 'diode': 'black', 'shell': 'glaze#d0900c', 'cabin': 'glaze#6a4a10', 'lamp': 'glaze#b0b4b8', 'disc': 'steel', 'under': 'black', 'well': 'black', 'sign': 'glaze#f0dcb0', 'film': 'glaze#1c1c1e', 'lens': 'glaze#c0c4c4', 'amber': 'glaze#b0601a', 'red': 'glaze#8a1414', 'mirror': 'brushed', 'dial': 'black', 'chrome': 'brushed', 'zinc': 'steel', 'rust': 'glaze#4a2c1c',
       'plate': 'glaze#c0c0b8', 'peel': 'glaze', 'stalk': 'leaf', 'card': 'glaze#d0c8b0', 'reed': 'glaze#a88448', 'weave': 'glaze#a08048', 'cane': 'glaze#80602c', 'tube': 'black', 'soup': 'glaze#74491c',
       'noodle': 'glaze#d0b060', 'white': 'glaze#d0c8bc', 'yolk': 'glaze#e08a1c', 'pork': 'glaze#a07058', 'shoot': 'glaze#b0823c', 'nori': 'black', 'onion': 'glaze', 'stick': 'glaze#8a4a28', 'brown': 'glaze#402412',
       'green': 'glaze#163c22', 'cap': 'glaze#a02018', 'oak': 'glaze#6c5038', 'back': 'glaze#303030', 'plinth': 'black', 'strip': 'glaze#e0c090', 'key': 'glaze#303236', 'leather': 'glaze#643f2a', 'case': 'brushed',
       'glass': 'black', 'pad': 'black', 'wire': 'black'}


def prop_kit(name):
    k = World(3)
    importlib.import_module(name).build(k)
    out = {}
    for m, chunks in k.parts.items():
        base, _, tint = m.lstrip('-').partition('#')
        if base == 'screen' or base not in STUFF and base not in GLASS and base not in LIGHT:
            to = OWN.get(base, 'glaze#808080')
            m = to + '#' + tint if tint and '#' not in to else to
        out.setdefault(m, []).extend(chunks)
    k.parts = out
    return k


def scene(w: World, big, detail, bent=None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    material.__defaults__[1].clear()
    picture.__defaults__[2].clear()
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.sample_clamp_indirect = 8
    sc.cycles.sample_clamp_direct = 60
    sc.cycles.max_bounces = 5
    sc.cycles.diffuse_bounces = 4
    sc.cycles.caustics_reflective = sc.cycles.caustics_refractive = False
    sc.world = bpy.data.worlds.new('w')
    sc.world.use_nodes = True
    bg = sc.world.node_tree.nodes['Background']
    # low cloud over ten million lamps
    bg.inputs[0].default_value = (0.34, 0.36, 0.55, 1)
    bg.inputs[1].default_value = 0.035
    static = mesh('big', [(m, *c[:3], c[4], c[3]) for m, cs in big.items() for c in cs], lambda b: material(b, detail, bent), True)
    thin = [(m, *c, None) for m, cs in w.parts.items() if split(m)[0] or split(m)[1] not in STUFF for c in cs]
    mesh('thin', thin, lambda b: material(b, detail))
    for name, places in w.props.items():
        k = prop_kit(name)
        o = mesh(name, [(m, *c, None) for m, cs in k.parts.items() for c in cs], lambda b: material(b, detail))
        for i, (m, tint) in enumerate(places):
            q = o if i == 0 else o.copy()
            if i:
                sc.collection.objects.link(q)
            c = np.array([[1, 0, 0, 0], [0, 0, -1, 0], [0, 1, 0, 0], [0, 0, 0, 1.0]])
            q.matrix_world = __import__('mathutils').Matrix((c @ m @ np.linalg.inv(c)).tolist())
    # people throw shadows and block light, though the game lights them from the volume
    for name, (x, y, z, yaw) in PEOPLE.items():
        if os.path.exists(f'out/forge/people/{name}.npz'):
            q = np.load(f'out/forge/people/{name}.npz')
            r = rot_y(yaw)[:3, :3]
            mesh(name, [('rubber', q['v'] @ r.T + [x, y, z], q['n'] @ r.T, np.zeros((len(q['v']), 2), F), q['f'], None)], lambda b: material(b, detail))
    for i, l in enumerate(w.lamps):
        d = bpy.data.lights.new(f'lamp{i}', 'POINT' if l['ball'] else 'AREA')
        d.color, d.energy = l['color'], l['power']
        if l['ball']:
            d.shadow_soft_size = l['w'] / 2
        else:
            d.shape, d.size, d.size_y, d.spread = 'RECTANGLE', l['w'], l['h'], math.radians(l['spread'])
        o = bpy.data.objects.new(d.name, d)
        sc.collection.objects.link(o)
        c = np.array([[1, 0, 0, 0], [0, 0, -1, 0], [0, 1, 0, 0], [0, 0, 0, 1.0]])
        m = c @ l['m']  # an area light shines along its own -z; ours along +z
        m = m @ np.diag([-1, 1, -1, 1])
        m[:3, :3] /= np.linalg.norm(m[:3, :3], axis=0)
        o.matrix_world = __import__('mathutils').Matrix(m.tolist())
        o.visible_camera = o.visible_glossy = False
    return static


def pixels(im):
    a = np.empty(im.size[0] * im.size[1] * 4, F)
    im.pixels.foreach_get(a)
    return a.reshape(im.size[1], im.size[0], 4)


# ---------------------------------------------------------------- light

VOLUMES = [dict(low=(-15, 0.1, -34), high=(22, 7.6, 13), step=(0.5, 0.5, 0.5)), dict(low=(-13, 7.0, -48), high=(13, 48, 14), step=(1, 1.6, 1.1))]


def bake_light(w, big, size, samples):
    for k in range(3):
        t = time.time()
        o = scene(w, big, False, k)
        im = bpy.data.images.new('light', size, size, alpha=True, float_buffer=True)
        im.generated_color = (0, 0, 0, 0)
        for m in o.data.materials:
            ns = m.node_tree.nodes
            tx = ns.new('ShaderNodeTexImage')
            tx.image = im
            ns.active = tx
        o.data.uv_layers.active = o.data.uv_layers['light']
        sc = bpy.context.scene
        sc.cycles.samples = samples
        sc.render.bake.margin = 0
        bpy.ops.object.select_all(action='DESELECT')
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, use_clear=True, margin=0, uv_layer='light')
        a = pixels(im)
        np.save(f'{OUT}/light{k}.npy', a.astype(np.float16))
        print(f'light {k}: {time.time() - t:.0f} s, mean {a[..., :3][a[..., 3] > 0].mean():.3f}, p99 {np.percentile(a[..., :3][a[..., 3] > 0], 99):.2f}, covered {(a[..., 3] > 0).mean():.2f}', flush=True)
        if k == 0:
            bake_volumes(o, samples * 2)


def bake_volumes(o, samples):
    t = time.time()
    dirs = np.array([(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)], F)
    for vi, vol in enumerate(VOLUMES):
        n = [int(round((b - a) / s)) + 1 for a, b, s in zip(vol['low'], vol['high'], vol['step'])]
        ax = [np.linspace(a, b, k) for a, b, k in zip(vol['low'], vol['high'], n)]
        z, y, x = np.meshgrid(ax[2], ax[1], ax[0], indexing='ij')
        p = np.stack([x, y, z], -1).reshape(-1, 3).astype(F)
        V, N = [], []
        for d in dirs:
            a = unit(np.cross(d, (0.3, 0.5, 0.8)))
            b = np.cross(d, a)
            tri = np.stack([a, -0.5 * a + 0.87 * b, -0.5 * a - 0.87 * b]) * 0.002
            V.append((p[:, None] + tri[None]).reshape(-1, 3))
            N.append(np.repeat(d[None], len(p) * 3, 0))
        V, N = np.concatenate(V).astype(F), np.concatenate(N).astype(F)
        T = np.arange(len(V)).reshape(-1, 3)
        q = mesh('probes', [('paint', V, N, np.zeros((len(V), 2), F), T, None)], lambda b: probe_material())
        for flag in ('visible_camera', 'visible_diffuse', 'visible_glossy', 'visible_shadow', 'visible_transmission'):
            setattr(q, flag, False)
        q.data.attributes.new('catch', 'FLOAT_COLOR', 'POINT')
        q.data.color_attributes.active_color = q.data.color_attributes['catch']
        sc = bpy.context.scene
        sc.cycles.samples = samples
        bpy.ops.object.select_all(action='DESELECT')
        q.select_set(True)
        bpy.context.view_layer.objects.active = q
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS')
        c = np.empty(len(V) * 4, F)
        q.data.color_attributes['catch'].data.foreach_get('color', c)
        c = c.reshape(-1, 3, 4)[..., :3].mean(1).reshape(6, n[2], n[1], n[0], 3)
        c = heal(c)
        np.save(f'{OUT}/volume{vi}.npy', c.astype(np.float16))
        bpy.data.objects.remove(q)
        print(f'volume {vi}: {n}, {time.time() - t:.0f} s, mean {c.mean():.3f}', flush=True)


def probe_material():
    m, ns, ls = nodes('probe')
    d = ns.new('ShaderNodeBsdfDiffuse')
    d.inputs[0].default_value = (1, 1, 1, 1)
    ls.new(d.outputs[0], ns.new('ShaderNodeOutputMaterial').inputs[0])
    return m


def heal(c):
    """Points inside walls saw nothing. They take the light of their neighbors, or walls would grow dark seams."""
    dead = c.sum((0, -1)) < 0.012
    good = ~dead
    for _ in range(6):
        total, weight = np.zeros_like(c), np.zeros(good.shape, F)
        for axis in range(3):
            for s in (-1, 1):
                g = np.roll(good, s, axis)
                edge = [slice(None)] * 3
                edge[axis] = 0 if s > 0 else -1
                g[tuple(edge)] = False
                total += np.roll(c, s, axis + 1) * g[None, ..., None]
                weight += g
        fill = ~good & (weight > 0)
        c[:, fill] = (total[:, fill] / weight[fill][None, :, None])
        good = good | fill
    return c


# ---------------------------------------------------------------- for the game

def write_shapes(w, big):
    """Geometry by material and place, as plain arrays. pack.ts squeezes them."""
    blob, index = [], []
    at = 0

    def put(a):
        nonlocal at
        b = a.tobytes()
        b += b'\0' * (-len(b) % 4)
        blob.append(b)
        at += len(b)
        return at - len(b)

    def region(v):
        c = (v.min(0) + v.max(0)) / 2
        e = (v.max(0) - v.min(0)).max()
        if e > 40 or abs(c[0]) > 24 or c[2] < -60 or c[2] > 30 or c[1] > 60:
            return ('far', int(c[0] // 90), int(c[2] // 90))
        return ('near', int(c[1] > 9), int((c[2] + 48) // 12))

    def group(chunks, thin):
        """chunks: (tint, power, v, n, uv, l, f)"""
        sets = {}
        for c in chunks:
            sets.setdefault(region(c[2]), []).append(c)
        for key, cs in sets.items():
            yield key, cs

    def emit(kind, base, thin, chunks):
        for key, cs in group(chunks, thin):
            V, N, U, L, C, T = [], [], [], [], [], []
            k = 0
            for tint, power, v, n, uv, l, f in cs:
                V.append(v), N.append(n), U.append(uv), T.append(f + k)
                L.append(l if l is not None else np.zeros((len(v), 2), F))
                e = min(255, round(math.log2(1 + power) * 32))
                C.append(np.tile(np.array([int(tint[i:i + 2], 16) for i in (0, 2, 4)] + [e], np.uint8), (len(v), 1)))
                k += len(v)
            V, N, U, L, C, T = (np.concatenate(q) for q in (V, N, U, L, C, T))
            lo, hi = V.min(0), V.max(0)
            s = float(max((hi - lo).max(), 1e-3))
            q = np.round((V - lo) / s * 65535).astype(np.uint16)
            e = dict(kind=kind, base=base, thin=thin, where=key[0], count=len(V), faces=len(T), low=lo.tolist(), scale=s)
            e['position'] = put(np.c_[q, np.zeros(len(q), np.uint16)])
            e['normal'] = put(np.c_[np.round(N * 127).astype(np.int8), np.zeros(len(N), np.int8)])
            e['uv'] = put((np.round(U * 2048) / 2048).astype(F))
            e['tint'] = put(C)
            if not thin:
                e['light'] = put(np.round(np.clip(L, 0, 1) * 65535).astype(np.uint16))
            e['index'] = put(T.astype(np.uint32))
            index.append(e)

    by = {}
    for m, cs in big.items():
        _, base, tint, power = split(m)
        by.setdefault((base, False), []).extend((tint, power, *c) for c in cs)
    for m, cs in w.parts.items():
        thin, base, tint, power = split(m)
        if thin or base not in STUFF:
            by.setdefault((base, True), []).extend((tint, power, *c[:3], None, c[3]) for c in cs)
    for (base, thin), cs in by.items():
        emit('static', base, thin, cs)
    baked = [name for name in w.props if any(os.path.exists(f'{d}/{name}.glb') for d in ('public/props', 'src/lab/art/forge/assets'))]
    for name in w.props:
        if name in baked:
            continue
        k = prop_kit(name)
        by = {}
        for m, cs in k.parts.items():
            _, base, tint, power = split(m)
            by.setdefault(base, []).extend((tint, power, *c[:3], None, c[3]) for c in cs)
        for base, cs in by.items():
            emit(name, base, True, cs)
    props = {name: [[round(float(q), 5) for q in m.T.ravel()] for m, _ in places] for name, places in w.props.items()}
    stuff = {k: {**v, 'tint': v.get('tint', 'ffffff'), 'meters': meters(v['tile']) if v['tile'] and v['tile'] != 'prints' else 1} for k, v in STUFF.items()}
    lamps = []
    for l in sorted(w.lamps, key=lambda l: -l['power'] * (0 if l['m'][2, 3] < -46 or abs(l['m'][0, 3]) > 9.01 else 1))[:12]:
        m = l['m']
        lamps.append(dict(at=[round(float(q), 3) for q in m[:3, 3]], axis=[round(float(q), 3) for q in m[:3, 2]], color=[round(l['power'] * c / 100, 4) for c in l['color']]))
    info = dict(range=RANGE, lamps=lamps, shapes=index, props=props, baked=baked, people={k: v for k, v in PEOPLE.items() if os.path.exists(f'src/lab/art/forge/people/{k}.glb')}, stuff=stuff, volumes=[dict(low=v['low'], high=v['high'], size=[int(round((b - a) / s)) + 1 for a, b, s in zip(v['low'], v['high'], v['step'])]) for v in VOLUMES])
    open(f'{OUT}/shapes.bin', 'wb').write(b''.join(blob))
    json.dump(info, open(f'{OUT}/shapes.json', 'w'))
    print(f"shapes: {len(index)} pieces, {sum(e['faces'] for e in index):,} triangles, {at / 1e6:.0f} MB raw", flush=True)


def target(w, big, eye, samples, percent):
    import re
    src = open('src/lab/corner.ts').read().split('EYES')[1]
    m = re.search(eye + r": \{ at: \[([^\]]+)\], yaw: (-?[\d.]+), pitch: (-?[\d.]+)(?:, fov: (\d+))?", src)
    at, yaw, pitch, fov = [float(q) for q in m[1].split(',')], float(m[2]), float(m[3]), float(m[4] or 70)
    scene(w, big, True)
    sc = bpy.context.scene
    cam = bpy.data.objects.new('eye', bpy.data.cameras.new('eye'))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.sensor_fit = 'VERTICAL'
    cam.data.angle = math.radians(fov)
    cam.data.clip_end = 2000
    cam.location = to_blender(np.array(at)).tolist()
    cam.rotation_euler = (math.radians(90 + pitch), 0, math.radians(yaw))
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1280, 720, percent
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.exposure = 0.0
    os.makedirs('out/forge/target', exist_ok=True)
    sc.render.filepath = os.path.abspath(f'out/forge/target/{eye}.png')
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print(f'{eye}: {time.time() - t:.0f} s', flush=True)


if __name__ == '__main__':
    what, *rest = sys.argv[1:] or ['shapes']
    size = int(rest[1]) if what == 'light' and len(rest) > 1 else 4096
    began = time.time()
    w = world()
    big = light_places(w, 4096)  # places are shares of the picture, so a smaller one fits too
    print(f'built in {time.time() - began:.0f} s', flush=True)
    if what == 'shapes':
        write_shapes(w, big)
    if what == 'light':
        write_shapes(w, big)
        bake_light(w, big, size, int(rest[0]) if rest else 32)
    if what == 'target':
        target(w, big, rest[0], int(rest[1]) if len(rest) > 1 else 48, int(rest[2]) if len(rest) > 2 else 50)
