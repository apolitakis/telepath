"""One object, one set of pictures. Blender unwraps it and measures edges, hollows and what the sky sees; the paint, wear and dirt are laid on here, texel by texel, in meters.

    Skin(...)  every texel of an object: where it is, which way it faces, what it is made of
"""
import hashlib
import math
import os
import sys
import time
import numba
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
from kit import unit  # noqa: E402
from stuff import linear, split  # noqa: E402

F = np.float32


@numba.njit(parallel=True, fastmath=True, cache=True)
def _clouds(table, p, octaves, rough):
    out = np.empty(len(p), np.float32)
    for k in numba.prange(len(p)):
        total, much, a, f = 0.0, 0.0, 1.0, 1.0
        for o in range(octaves):
            qx, qy, qz = p[k, 0] * f + 17.3 * o, p[k, 1] * f + 17.3 * o, p[k, 2] * f + 17.3 * o
            ix, iy, iz = math.floor(qx), math.floor(qy), math.floor(qz)
            x, y, z = qx - ix, qy - iy, qz - iz
            x, y, z = x * x * (3 - 2 * x), y * y * (3 - 2 * y), z * z * (3 - 2 * z)
            x0, y0, z0, x1, y1, z1 = int(ix) & 63, int(iy) & 63, int(iz) & 63, int(ix + 1) & 63, int(iy + 1) & 63, int(iz + 1) & 63
            c00 = table[x0, y0, z0] * (1 - x) + table[x1, y0, z0] * x
            c10 = table[x0, y1, z0] * (1 - x) + table[x1, y1, z0] * x
            c01 = table[x0, y0, z1] * (1 - x) + table[x1, y0, z1] * x
            c11 = table[x0, y1, z1] * (1 - x) + table[x1, y1, z1] * x
            total += a * ((c00 * (1 - y) + c10 * y) * (1 - z) + (c01 * (1 - y) + c11 * y) * z)
            much += a
            a *= rough
            f *= 2.0
        out[k] = min(1.0, max(0.0, (total / much - 0.5) * 1.7 + 0.5))
    return out


@numba.njit(parallel=True, fastmath=True, cache=True)
def _scratches(P, G, at, n, t, b, long, wide, much):
    out = np.zeros(len(P), np.float32)
    for k in numba.prange(len(P)):
        for i in range(len(at)):
            dx, dy, dz = P[k, 0] - at[i, 0], P[k, 1] - at[i, 1], P[k, 2] - at[i, 2]
            x = dx * t[i, 0] + dy * t[i, 1] + dz * t[i, 2]
            if abs(x) >= long[i]:
                continue
            y = dx * b[i, 0] + dy * b[i, 1] + dz * b[i, 2] + 0.02 * x * x / long[i]
            if abs(y) > 4 * wide[i] or abs(dx * n[i, 0] + dy * n[i, 1] + dz * n[i, 2]) > 0.01:
                continue
            out[k] = max(out[k], math.exp(-((y / wide[i]) ** 2)) * (1 - (x / long[i]) ** 2) * much[i])
    return out


def soup(kit, thin=True):
    """A Kit as triangles: points welded, a normal per corner, a material number per triangle."""
    v, n, f, m, names, at = [], [], [], [], [], 0
    for i, name in enumerate(kit.parts):
        a, b, _, c = kit.arrays(name)
        v.append(a), n.append(b), f.append(c + at), m.append(np.full(len(c), i)), names.append(name)
        at += len(a)
    v, n, f, m = np.concatenate(v), np.concatenate(n), np.concatenate(f), np.concatenate(m)
    return weld(v, n[f], f, m) + (names,)


def weld(v, nc, f, m):
    _, first, inv = np.unique(np.round(v, 5), axis=0, return_index=True, return_inverse=True)
    v, f = v[first], inv.ravel()[f]
    area = np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1)
    ok = (area > 1e-10) & (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])
    return v, nc[ok], f[ok], m[ok]


def to_b(v):
    return np.stack([v[..., 0], -v[..., 2], v[..., 1]], -1)


def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    return sc


def one_sided(ma):
    """In the game a face seen from behind is gone, so a sheet wound the wrong way has to show as a hole here too."""
    t = ma.node_tree
    out, way = t.nodes['Material Output'], t.nodes.new('ShaderNodeNewGeometry')
    both, gone = t.nodes.new('ShaderNodeMixShader'), t.nodes.new('ShaderNodeBsdfTransparent')
    t.links.new(way.outputs['Backfacing'], both.inputs[0])
    t.links.new(t.nodes['Principled BSDF'].outputs[0], both.inputs[1])
    t.links.new(gone.outputs[0], both.inputs[2])
    t.links.new(both.outputs[0], out.inputs['Surface'])


def mesh(name, v, f, nc=None, uv=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata(to_b(v).tolist(), [], f.tolist())
    if uv is not None:
        me.uv_layers.new(name='uv').data.foreach_set('uv', np.asarray(uv, F).ravel())
    me.polygons.foreach_set('use_smooth', np.ones(len(f), bool))
    if nc is not None:
        me.normals_split_custom_set(to_b(unit(nc)).reshape(-1, 3).tolist())
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def unwrap(v, f, size, angle=62, gap=3, seams=None, big=None, split=None):
    """Smart islands, all at the same scale. seams: edges (pairs) to cut instead, for cloth. big: scale per triangle's material. split: long things are cut every so many meters, or they rule the picture."""
    fresh()
    if split:
        cell = np.floor(v[f].mean(1) / split).astype(int) @ np.array([1, 1000, 1000000])
        u, inv = np.unique(np.stack([f, np.broadcast_to(cell[:, None], f.shape)], -1).reshape(-1, 2), axis=0, return_inverse=True)
        v, f = v[u[:, 0]], inv.reshape(f.shape)
    o = mesh('u', v, f)
    o.data.uv_layers.new(name='uv')
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    if seams is None:
        bpy.ops.uv.smart_project(angle_limit=math.radians(angle), island_margin=0.0, area_weight=0.6, correct_aspect=False)
    else:
        bpy.ops.object.mode_set(mode='OBJECT')
        cut = {tuple(sorted(e)) for e in seams}
        for e in o.data.edges:
            e.use_seam = tuple(sorted(e.vertices)) in cut
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=0.0)
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.average_islands_scale()
    if big is not None:
        bpy.ops.object.mode_set(mode='OBJECT')
        uv = np.empty(len(f) * 6, F)
        o.data.uv_layers[0].data.foreach_get('uv', uv)
        o.data.uv_layers[0].data.foreach_set('uv', (uv.reshape(-1, 3, 2) * big[:, None, None]).astype(F).ravel())
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(rotate=True, rotate_method='CARDINAL', margin_method='FRACTION', margin=gap / size, shape_method='CONCAVE' if len(f) < 6000 else 'CONVEX' if len(f) < 60000 else 'AABB')
    bpy.ops.object.mode_set(mode='OBJECT')
    uv = np.empty(len(f) * 6, F)
    o.data.uv_layers[0].data.foreach_get('uv', uv)
    return uv.reshape(-1, 3, 2)


def raster(uv, size):
    """Which triangle covers each texel, and where in it."""
    tri = np.full((size, size), -1, np.int32)
    p = uv * size - 0.5
    lo = np.clip(np.floor(p.min(1)).astype(int), 0, size - 1)
    hi = np.clip(np.ceil(p.max(1)).astype(int), 0, size - 1)
    a, b, c = p[:, 0], p[:, 1], p[:, 2]
    det = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])
    best = np.full((size, size), -9.0, F)
    for i in np.flatnonzero(np.abs(det) > 1e-9):
        x = np.arange(lo[i, 0], hi[i, 0] + 1)
        y = np.arange(lo[i, 1], hi[i, 1] + 1)[:, None]
        w1 = ((x - a[i, 0]) * (c[i, 1] - a[i, 1]) - (y - a[i, 1]) * (c[i, 0] - a[i, 0])) / det[i]
        w2 = ((b[i, 0] - a[i, 0]) * (y - a[i, 1]) - (b[i, 1] - a[i, 1]) * (x - a[i, 0])) / det[i]
        # Half a texel over the edge still counts, unless somebody covers it properly.
        inside = np.minimum(np.minimum(w1, w2), 1 - w1 - w2)
        reach = 0.75 * math.sqrt(max(((b[i] - a[i]) ** 2).sum(), ((c[i] - a[i]) ** 2).sum(), ((c[i] - b[i]) ** 2).sum())) / abs(det[i])
        s = slice(lo[i, 1], hi[i, 1] + 1), slice(lo[i, 0], hi[i, 0] + 1)
        now = np.minimum(inside, 0)
        win = (inside > -reach) & (now > best[s])
        best[s][win] = now[win]
        tri[s][win] = i
    return tri


class Skin:
    def __init__(self, v, nc, f, m, names, uv, size, bevel=0.0025, near=0.02, wide=0.35, samples=12, extra=None, high=None, reach=0.02):
        """extra: things that shade this one but aren't painted: (v, f). high: (v, f, nc) with the fine shape."""
        t0 = time.time()
        self.v, self.f, self.nc, self.uv, self.size, self.names = v, f, nc, uv, size, names
        tri = raster(uv, size)
        self.where = np.nonzero(tri >= 0)
        t = tri[self.where]
        self.index = np.full((size + 1, size + 1), -1, np.int32)
        self.index[self.where] = np.arange(len(t))
        px = np.stack([self.where[1], self.where[0]], 1).astype(F)
        p = uv[t] * size - 0.5
        a, e1, e2 = p[:, 0], p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]
        det = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]
        d = px - a
        w1 = np.clip((d[:, 0] * e2[:, 1] - d[:, 1] * e2[:, 0]) / det, -0.2, 1.2)
        w2 = np.clip((e1[:, 0] * d[:, 1] - e1[:, 1] * d[:, 0]) / det, -0.2, 1.2)
        self.w = np.stack([1 - w1 - w2, w1, w2], 1).astype(F)
        self.tri = t
        self.mat = m[t]
        q = v[f[t]]
        self.P = (q * self.w[:, :, None]).sum(1).astype(F)
        self.G = unit((nc[t] * self.w[:, :, None]).sum(1)).astype(F)
        q1, q2 = q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]
        du = (q1 * e2[:, 1:] - q2 * e1[:, 1:]) / det[:, None]
        dv = (q2 * e1[:, :1] - q1 * e2[:, :1]) / det[:, None]
        self.step = np.stack([np.linalg.norm(du, axis=1), np.linalg.norm(dv, axis=1)], 1).astype(F)
        self.T = unit(du - self.G * (du * self.G).sum(1)[:, None]).astype(F)
        self.B = unit(dv - self.G * (dv * self.G).sum(1)[:, None]).astype(F)
        print(f'{len(f)} triangles, {len(t) / size ** 2:.0%} of the picture used, {1 / np.median(self.step):.0f} texels a meter, {time.time() - t0:.0f} s', flush=True)
        # Measuring takes a minute, painting takes seconds: keep what was measured for the next try.
        key = hashlib.sha1(b''.join(np.ascontiguousarray(x).tobytes() for x in (v.astype(F), nc.astype(F), f, uv)) + repr((size, bevel, near, wide, samples, extra, reach)).encode() + (high[0].tobytes() if high else b'')).hexdigest()[:16]
        kept = f'out/forge/props/{key}.npz'
        if os.path.exists(kept):
            n1, m1, m2 = np.load(kept).values()
        else:
            n1, m1, m2 = self.measure(bevel, near, wide, samples, extra, high, reach)
            os.makedirs('out/forge/props', exist_ok=True)
            np.savez(kept, n1.astype(np.float16), m1.astype(np.float16), m2.astype(np.float16))
        self.N = unit(n1).astype(F)
        self.hollow, self.edge, self.sky = m1.T
        self.ao, self.under = m2[:, 0], m2[:, 1]
        self.edge = np.clip((1 - self.edge) * 1.6 - 0.75, 0, 1)
        self.hollow = np.clip(1 - self.hollow, 0, 1)
        print(f'measured after {time.time() - t0:.0f} s', flush=True)
        k = len(t)
        self.color = np.full((k, 3), 0.5, F)
        self.rough, self.metal, self.high = np.full(k, 0.6, F), np.zeros(k, F), np.zeros(k, F)
        self.glow = None

    def measure(self, bevel, near, wide, samples, extra, high, reach):
        sc = fresh()
        o = mesh('low', self.v, self.f, self.nc, self.uv)
        if extra is not None:
            mesh('extra', np.array(extra[0], float), np.array(extra[1]))
        target = o
        size = self.size
        out = []
        im = bpy.data.images.new('b', size, size, alpha=False, float_buffer=True)
        im.colorspace_settings.name = 'Non-Color'
        def material(build):
            ma = bpy.data.materials.new('m')
            ma.use_nodes = True
            t = ma.node_tree
            t.nodes.clear()
            build(t, t.nodes.new('ShaderNodeOutputMaterial'))
            i = t.nodes.new('ShaderNodeTexImage')
            i.image = im
            t.nodes.active = i
            return ma
        def ao(t, distance, inside=False, up=None):
            a = t.nodes.new('ShaderNodeAmbientOcclusion')
            a.samples, a.inside = 1, inside
            a.inputs['Distance'].default_value = distance
            if up is not None:
                g = t.nodes.new('ShaderNodeCombineXYZ')
                g.inputs[2].default_value = up
                t.links.new(g.outputs[0], a.inputs['Normal'])
            return a.outputs['AO']
        def rgb(*make):
            def build(t, end):
                c, e = t.nodes.new('ShaderNodeCombineColor'), t.nodes.new('ShaderNodeEmission')
                for i, k in enumerate(make):
                    t.links.new(k(t), c.inputs[i])
                t.links.new(c.outputs[0], e.inputs[0])
                t.links.new(e.outputs[0], end.inputs['Surface'])
            return build
        def rounded(t, end):
            d, b = t.nodes.new('ShaderNodeBsdfDiffuse'), t.nodes.new('ShaderNodeBevel')
            b.samples, b.inputs['Radius'].default_value = 8, bevel
            t.links.new(b.outputs[0], d.inputs['Normal'])
            t.links.new(d.outputs[0], end.inputs['Surface'])
        fine = None
        if high is not None:
            fine = mesh('high', high[0], high[1], high[2])
        jobs = [('NORMAL', rounded, 8), ('EMIT', rgb(lambda t: ao(t, near), lambda t: ao(t, near * 0.4, True), lambda t: ao(t, 3.0, up=1.0)), samples), ('EMIT', rgb(lambda t: ao(t, wide), lambda t: ao(t, 3.0, up=-1.0)), samples)]
        for kind, build, spp in jobs:
            o.data.materials.clear()
            o.data.materials.append(material(build))
            sc.cycles.samples = spp
            bpy.ops.object.select_all(action='DESELECT')
            use = fine is not None and kind == 'NORMAL'
            if fine is not None:
                fine.hide_render = not use
                fine.data.materials.clear()
                fine.data.materials.append(o.data.materials[0])
                if use:
                    fine.select_set(True)
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
            im.pixels.foreach_set(np.zeros(size * size * 4, F))
            more = dict(use_selected_to_active=True, cage_extrusion=reach, max_ray_distance=reach * 2.5) if use else dict(use_selected_to_active=False)
            bpy.ops.object.bake(type=kind, margin=3, normal_space='OBJECT', use_clear=True, **more)
            px = np.empty(size * size * 4, F)
            im.pixels.foreach_get(px)
            q = px.reshape(size, size, 4)[self.where][:, :3]
            if kind == 'NORMAL':
                q = q * 2 - 1
                bad = np.linalg.norm(q, axis=1) < 0.5
                q = np.stack([q[:, 0], q[:, 2], -q[:, 1]], 1)
                q[bad] = self.G[bad]
            else:
                q = self.soft(q, 2)
            out.append(q)
        return out

    # reading the surface

    def soft(self, x, times=1):
        """Averages with the neighbors in the picture, inside islands only."""
        i, j = self.where
        ns = [self.index[i, j + 1], self.index[i + 1, j], self.index[i, j - 1], self.index[i - 1, j]]
        for _ in range(times):
            total, count = x * 1.0, np.ones(len(x), F)
            for n in ns:
                ok = n >= 0
                total[ok] += x[n[ok]]
                count += ok
            x = total / (count[:, None] if x.ndim > 1 else count)
        return x.astype(F)

    def noise(self, size, seed=0, octaves=4, rough=0.55, stretch=(1, 1, 1), at=None):
        """Clouds around 0.5, about 0 to 1, with lumps of the given size in meters."""
        table = np.random.default_rng(seed).random((64, 64, 64), dtype=F)
        p = np.ascontiguousarray((self.P if at is None else at) / (np.array(stretch, F) * size), dtype=F)
        return _clouds(table, p, octaves, F(rough))

    def of(self, *bases):
        """1 where the material's name starts with one of these."""
        ok = [any(split(n)[1] == b or n.lstrip('-').startswith(b) for b in bases) for n in self.names]
        return np.array(ok, F)[self.mat]

    def near(self, at, r):
        return np.exp(-((self.P - np.array(at, F)) ** 2).sum(1) / (r * r))

    def near_rest(self, at, r):
        """The same, on somebody before they took their pose."""
        return np.exp(-((self.R - np.array(at, F)) ** 2).sum(1) / (r * r))

    def runs(self, source, length, seed=0, grid=0.0015, wander=0.35):
        """What rain washes down from the marked places, on whatever faces sideways."""
        out = np.zeros(len(self.P), F)
        rng = np.random.default_rng(seed)
        for axis, side in ((2, 0), (0, 2)):
            for sign in (1, -1):
                on = (self.G[:, axis] * sign > 0.55)
                if not on.any():
                    continue
                x, y = self.P[:, side], self.P[:, 1]
                x0, y0 = x.min(), y.min()
                w, h = int((x.max() - x0) / grid) + 2, int((y.max() - y0) / grid) + 2
                ix, iy = ((x - x0) / grid).astype(int), ((y - y0) / grid).astype(int)
                img = np.zeros((h, w), F)
                np.maximum.at(img, (iy[on], ix[on]), source[on])
                keep = math.exp(-grid / length) * (1 - 0.10 * rng.random(w).astype(F) ** 6)
                keep = np.clip(keep, 0, 0.9995)
                thick = 0.25 + 0.75 * rng.random(w).astype(F) ** 2
                thick = np.convolve(thick, [0.25, 0.5, 0.25], 'same')
                flow = np.zeros(w, F)
                for row in range(h - 1, -1, -1):
                    flow = np.maximum(flow * keep, img[row] * thick)
                    if row % 6 == 0:
                        s = rng.random(w) * wander
                        flow = flow * (1 - s) + 0.5 * s * (np.roll(flow, 1) + np.roll(flow, -1))
                    img[row] = flow
                img = 0.25 * np.roll(img, 1, 1) + 0.5 * img + 0.25 * np.roll(img, -1, 1)
                out[on] = img[iy[on], ix[on]]
        return out

    # laying things on

    def lay(self, mask, color=None, rough=None, metal=None, up=None):
        """Covers what is there as far as the mask says. Colors as '#rrggbb', linear numbers or one per texel."""
        k = np.broadcast_to(np.clip(np.asarray(mask, F), 0, 1), self.rough.shape)
        if color is not None:
            c = np.array(linear(color.lstrip('#')), F) if isinstance(color, str) else np.asarray(color, F)
            self.color += (c - self.color) * k[:, None]
        if rough is not None:
            self.rough += (rough - self.rough) * k
        if metal is not None:
            self.metal += (metal - self.metal) * k
        if up is not None:
            self.high += up * k

    def tone(self, much, mask=1.0):
        """Darker or lighter: much per texel, 1 leaves it."""
        self.color *= (1 + (np.asarray(much, F) - 1) * mask)[..., None] if np.ndim(much) or np.ndim(mask) else 1 + (much - 1) * mask

    def stamp(self, picture, at, right, up, wide, depth=0.03, rough=0.5, wear=None, color=None, glow=0.0, metal=0.0, steep=0.5):
        """A label. picture: RGBA in 0..1 (or a mask with a color), its middle at a point."""
        h, w = picture.shape[:2]
        r, u = unit(np.array(right, float)), unit(np.array(up, float))
        d = self.P - np.array(at, F)
        x, y = d @ r / wide + 0.5, 0.5 - d @ u / (wide * h / w)
        on = (x > 0) & (x < 1) & (y > 0) & (y < 1) & (np.abs(d @ np.cross(r, u)) < depth) & (self.G @ np.cross(r, u) > steep)
        if not on.any():
            return
        fx, fy = x[on] * w - 0.5, y[on] * h - 0.5
        i, j = np.clip(fy.astype(int), 0, h - 2), np.clip(fx.astype(int), 0, w - 2)
        ty, tx = np.clip(fy - i, 0, 1)[:, None], np.clip(fx - j, 0, 1)[:, None]
        pic = picture if picture.ndim == 3 else picture[:, :, None]
        c = (pic[i, j] * (1 - tx) + pic[i, j + 1] * tx) * (1 - ty) + (pic[i + 1, j] * (1 - tx) + pic[i + 1, j + 1] * tx) * ty
        a = c[:, 3] if c.shape[1] == 4 else c[:, 0]
        k = np.zeros(len(self.P), F)
        k[on] = a * (wear[on] if wear is not None else 1)
        if color is None:
            col = self.color.copy()
            col[on] = np.where(c[:, :3] < 0.04045, c[:, :3] / 12.92, ((c[:, :3] + 0.055) / 1.055) ** 2.4)
            color = col
        if isinstance(color, str):
            color = np.array(linear(color.lstrip('#')), F)
        self.lay(k, color, rough, metal)
        if glow:
            if self.glow is None:
                self.glow = np.zeros((len(self.P), 3), F)
            self.glow += (np.broadcast_to(color, self.glow.shape) * glow - self.glow) * k[:, None]

    def wrap(self, picture, m, y0, y1, mask, turn=0.0, rough=0.3, metal=0.0):
        """A label around a thing that m has put in its place. In its own axes it stands upright, and the middle of the picture looks toward +z, turned by so many degrees."""
        on = mask > 0.5
        if not on.any():
            return
        h, w = picture.shape[:2]
        d = ((self.P[on] - m[:3, 3]) @ np.linalg.inv(m[:3, :3]).T).astype(F)
        u = (0.5 + (np.arctan2(d[:, 0], d[:, 2]) - math.radians(turn)) / (2 * math.pi)) % 1.0
        t = np.clip((y1 - d[:, 1]) / (y1 - y0), 0, 1)
        # A texel covers more than a pixel of the picture, so look at a copy that fits.
        x, y = u * w - 0.5, t * h - 0.5
        j, i = np.floor(x).astype(int), np.clip(np.floor(y).astype(int), 0, h - 2)
        tx, ty = (x - j)[:, None], np.clip(y - i, 0, 1)[:, None]
        c = (picture[i, j % w] * (1 - tx) + picture[i, (j + 1) % w] * tx) * (1 - ty) + (picture[i + 1, j % w] * (1 - tx) + picture[i + 1, (j + 1) % w] * tx) * ty
        full = np.zeros((len(mask), 4), F)
        full[on] = c
        self.lay(full[:, 3], np.where(full[:, :3] < 0.04045, full[:, :3] / 12.92, ((full[:, :3] + 0.055) / 1.055) ** 2.4), rough, metal)

    def shoot(self, eye, lamps, hidden=None, samples=32, world=(0.01, 0.011, 0.013), bounces=8, ior=1.38):
        """What somebody at `eye` sees of every texel, with everything standing in its own light: shadows, mirrors, and drinks you can look through.
        lamps: (at, aim, wide, deep, color, watts). hidden: a Kit that throws shade and lets light through but isn't painted."""
        from denoise import denoise
        t0 = time.time()
        pics = {k: self.spread(x) for k, x in dict(color=self.color, normal=self.normals() * 0.5 + 0.5, rest=np.stack([np.clip(self.rough, 0.04, 1), np.clip(self.metal, 0, 1), getattr(self, 'clear', np.zeros(len(self.P), F))], 1)).items()}
        sc = fresh()
        o = mesh('it', self.v, self.f, self.nc, self.uv)
        o.data.materials.clear()
        ma = bpy.data.materials.new('it')
        ma.use_nodes = True
        t = ma.node_tree
        b = t.nodes['Principled BSDF']
        b.inputs['IOR'].default_value = ior
        def image(k):
            im = bpy.data.images.new(k, self.size, self.size, alpha=False, float_buffer=True)
            im.colorspace_settings.name = 'Non-Color'
            im.pixels.foreach_set(np.concatenate([pics[k][::-1], np.ones((self.size, self.size, 1), F)], -1).astype(F).ravel())
            n = t.nodes.new('ShaderNodeTexImage')
            n.image = im
            return n.outputs[0]
        t.links.new(image('color'), b.inputs['Base Color'])
        q = t.nodes.new('ShaderNodeSeparateColor')
        t.links.new(image('rest'), q.inputs[0])
        for i, k in enumerate(('Roughness', 'Metallic', 'Transmission Weight')):
            t.links.new(q.outputs[i], b.inputs[k])
        n = t.nodes.new('ShaderNodeNormalMap')
        t.links.new(image('normal'), n.inputs['Color'])
        t.links.new(n.outputs[0], b.inputs['Normal'])
        end = t.nodes.new('ShaderNodeTexImage')
        im = end.image = bpy.data.images.new('shot', self.size, self.size, alpha=False, float_buffer=True)
        im.colorspace_settings.name = 'Non-Color'
        t.nodes.active = end
        o.data.materials.append(ma)
        for i, name in enumerate(hidden.parts if hidden else ()):
            v, nn, _, f = hidden.arrays(name)
            h = mesh(f'hidden{i}', v, f, nn[f])
            mh = bpy.data.materials.new(name)
            mh.use_nodes = True
            bh = mh.node_tree.nodes['Principled BSDF']
            _, base, tint, power = split(name)
            bh.inputs['Base Color'].default_value = (*linear(tint), 1)
            bh.inputs['Roughness'].default_value = 0.1 if base.startswith(('juice', 'milk', 'tin')) else 0.5
            bh.inputs['Metallic'].default_value = float(base.startswith(('tin', 'steel', 'brushed')))
            bh.inputs['Transmission Weight'].default_value = float(base.startswith('juice'))
            bh.inputs['IOR'].default_value = 1.38
            h.data.materials.append(mh)
        from mathutils import Vector
        for at, aim, wide, deep, col, watts in lamps:
            l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'AREA'))
            l.data.shape, l.data.size, l.data.size_y, l.data.energy, l.data.color = 'RECTANGLE', wide, deep, watts, col
            l.location = to_b(np.array(at, float)).tolist()
            l.rotation_euler = Vector(to_b(np.array(aim, float)).tolist()).to_track_quat('-Z', 'Y').to_euler()
            sc.collection.objects.link(l)
        cam = bpy.data.objects.new('c', bpy.data.cameras.new('c'))
        cam.location = to_b(np.array(eye, float)).tolist()
        sc.collection.objects.link(cam)
        sc.camera = cam
        sc.world = bpy.data.worlds.new('w')
        sc.world.use_nodes = True
        sc.world.node_tree.nodes['Background'].inputs[0].default_value = (*world, 1)
        c = sc.cycles
        c.samples, c.max_bounces, c.transmission_bounces, c.diffuse_bounces, c.glossy_bounces = samples, bounces + 2, bounces, 3, 3
        c.sample_clamp_indirect, c.caustics_reflective, c.caustics_refractive = 4, False, True
        sc.render.bake.view_from = 'ACTIVE_CAMERA'
        sc.render.bake.margin = 0
        bpy.ops.object.select_all(action='DESELECT')
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type='COMBINED', margin=0, use_clear=True)
        px = np.empty(self.size * self.size * 4, F)
        im.pixels.foreach_get(px)
        got = px.reshape(self.size, self.size, 4)[self.where][:, :3]
        flat = self.spread(got)
        clean = denoise(flat, pics['color'].astype(F), (pics['normal'] * 2 - 1).astype(F))[::-1]
        print(f'lit from inside after {time.time() - t0:.0f} s, middle {np.median(got.max(1)):.2f}, bright {np.percentile(got.max(1), 97):.2f}', flush=True)
        return np.maximum(clean[self.where], 0)

    # writing it out

    def spread(self, x, fill=0.0, rounds=None):
        """From texels to a picture, with the islands' rims pushed outward so that small copies don't bleed."""
        s = self.size
        x = x.reshape(len(x), -1)
        img = np.full((s, s, x.shape[1]), fill, F)
        img[self.where] = x
        from scipy.ndimage import distance_transform_edt
        hole = np.ones((s, s), bool)
        hole[self.where] = False
        i, j = distance_transform_edt(hole, return_distances=False, return_indices=True)
        return img[i, j][::-1]

    def normals(self):
        """The rounded edges plus everything laid on, as the low shape's normal map."""
        i, j = self.where
        h = self.high
        def slope(a, b):
            up, down = np.where(a >= 0, h[a], h), np.where(b >= 0, h[b], h)
            return (up - down) / np.maximum((a >= 0).astype(F) + (b >= 0), 1)
        sx = np.clip(slope(self.index[i, j + 1], self.index[i, j - 1]) / np.maximum(self.step[:, 0], 1e-6), -2, 2)
        sy = np.clip(slope(self.index[i + 1, j], self.index[i - 1, j]) / np.maximum(self.step[:, 1], 1e-6), -2, 2)
        n = unit(self.N - self.T * sx[:, None] - self.B * sy[:, None])
        t = np.stack([(n * self.T).sum(1), (n * self.B).sum(1), np.maximum((n * self.G).sum(1), 0.05)], 1)
        return unit(t)

    def pictures(self):
        """Color (sRGB), normal, and shadow-rough-metal, as bytes."""
        c = np.clip(self.color, 0, 1)
        c = np.where(c < 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
        orm = np.stack([self.ao, np.clip(self.rough, 0.04, 1), np.clip(self.metal, 0, 1)], 1)
        out = {'color': self.spread(c), 'normal': self.spread(self.normals() * 0.5 + 0.5), 'orm': self.spread(orm)}
        if self.glow is not None:
            g = np.clip(self.glow, 0, 1)
            out['glow'] = self.spread(np.where(g < 0.0031308, g * 12.92, 1.055 * g ** (1 / 2.4) - 0.055))
        out = {k: Image.fromarray((np.clip(x, 0, 1) * 255 + 0.5).astype(np.uint8)) for k, x in out.items()}
        # Where the game may change the color: how much bare paint shows.
        if getattr(self, 'mask', None) is not None:
            out['color'].putalpha(Image.fromarray((np.clip(self.spread(self.mask)[..., 0], 0, 1) * 255 + 0.5).astype(np.uint8)))
        return out
