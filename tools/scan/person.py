"""Gathers a person's parts, fits them to one skeleton and writes one .glb with everything in it."""
import io, json, struct
import bpy, cv2
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import relief as R
import wear as W

def webp(a, q):
    from PIL import Image
    f = io.BytesIO(); Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f, 'WEBP', quality=q, alpha_quality=45, method=6); return f.getvalue()
def srgb(a): a = np.clip(a, 0, 1); return np.where(a <= .0031308, a * 12.92, 1.055 * np.power(np.maximum(a, 1e-6), 1 / 2.4) - .055)

class Person:
    def __init__(self, h, name): self.h, self.name, self.body, self.parts, self.materials, self.mesh = h, name, W.Body(h), [], {}, name
    def material(self, name, **k): self.materials[name] = k
    def add(self, material, p, t, uv, w=None, color=(1, 1, 1), n=None, only=None):
        """w: bones per corner, else the nearest part of the body decides."""
        p, t = np.asarray(p, float), np.asarray(t, int); w = self.body.weights(p, only=only) if w is None else (np.eye(len(self.h.names))[self.h.names.index(w)][None].repeat(len(p), 0) if isinstance(w, str) else w)
        if n is None:
            # Corners doubled for the picture's sake still share one normal.
            _, first, back = np.unique((p * 20000).round(), axis=0, return_index=True, return_inverse=True); back = back.ravel(); n = W.normals(p[first], back[t])[back]
        self.parts.append(dict(m=material, mesh=self.mesh, p=p, t=t, uv=np.asarray(uv, float), n=n, w=w, c=np.broadcast_to(np.asarray(color, float), (len(p), 3)).copy()))
    def shade(self, rays=20, far=.35, seed=1, deep=.85):
        """How much sky each corner sees past the rest of the person. Kept in the corners' colors."""
        # What comes off casts no shade.
        out = lambda q: q['m'].startswith(('hair', 'lash', 'eyes')) or q['mesh'] in ('helmet', 'glasses')
        P = np.concatenate([q['p'] for q in self.parts if not out(q)]); k = 0; T = []
        for q in self.parts:
            if not out(q): T.append(q['t'] + k); k += len(q['p'])
        T = np.concatenate(T); sc = bpy.context.scene; me = bpy.data.meshes.new('ao'); me.vertices.add(len(P)); me.vertices.foreach_set('co', W.B(P).astype(np.float32).ravel()); me.loops.add(T.size); me.loops.foreach_set('vertex_index', T.astype(np.int32).ravel()); me.polygons.add(len(T)); me.polygons.foreach_set('loop_start', np.arange(0, T.size, 3, dtype=np.int32)); me.update()
        me.color_attributes.active_color = me.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); o = bpy.data.objects.new('ao', me); sc.collection.objects.link(o); sc.render.engine = 'CYCLES'; sc.cycles.samples = rays; sc.world = sc.world or bpy.data.worlds.new('w'); sc.world.light_settings.distance = far
        for x in bpy.data.objects: x.select_set(False)
        o.select_set(True); bpy.context.view_layer.objects.active = o; me.materials.append(bpy.data.materials.new('x')); bpy.ops.object.bake(type='AO', target='VERTEX_COLORS'); a = np.empty(len(P) * 4, np.float32); me.color_attributes['ao'].data.foreach_get('color', a); a = a.reshape(-1, 4)[:, 0]; bpy.data.objects.remove(o, do_unlink=True)
        k = 0
        for q in self.parts:
            if out(q): continue
            v = a[k:k + len(q['p'])].copy(); k += len(q['p']); _, back = np.unique((q['p'] * 20000).round(), axis=0, return_inverse=True); back = back.ravel(); v = (np.bincount(back, v) / np.bincount(back))[back]
            for _ in range(2): s = np.zeros(len(v)); c = np.zeros(len(v)); [(np.add.at(s, q['t'][:, i], v[q['t'][:, j]]), np.add.at(c, q['t'][:, i], 1)) for i, j in ((0, 1), (1, 2), (2, 0))]; v = v * .5 + s / np.maximum(c, 1) * .5
            q['c'] *= (1 - deep + deep * np.clip(v * 1.15, 0, 1))[:, None]
    def write(self, path, rigid=False):
        h = self.h; blob, views, acc = bytearray(), [], []
        def view(b, target=None):
            while len(blob) % 4: blob.append(0)
            v = {'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(b)}; blob.extend(b)
            if target: v['target'] = target
            views.append(v); return len(views) - 1
        def put(a, comp, typ, target=34962, norm=False, mm=False):
            d = {'bufferView': view(a.tobytes(), target), 'componentType': comp, 'count': len(a), 'type': typ}
            if norm: d['normalized'] = True
            if mm: d['min'], d['max'] = a.min(0).tolist(), a.max(0).tolist()
            acc.append(d); return len(acc) - 1
        images, textures, mats, order = [], [], [], sorted({q['m'] for q in self.parts}); seen = {}
        def picture(a, q):
            key = id(a)
            if key not in seen: images.append({'bufferView': view(webp(a, q) if isinstance(a, np.ndarray) else a), 'mimeType': 'image/webp'}); textures.append({'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': len(images) - 1}}}); seen[key] = len(textures) - 1
            return {'index': seen[key]}
        for name in order:
            k = self.materials[name]; m = {'name': k.get('as', name), 'pbrMetallicRoughness': {'metallicFactor': k.get('metal', 1. if 'orm' in k else 0.), 'roughnessFactor': k.get('rough', 1.)}}; pbr = m['pbrMetallicRoughness']
            if 'color' in k: pbr['baseColorTexture'] = picture(k['color'], 80)
            if 'tint' in k: pbr['baseColorFactor'] = [*k['tint'], 1][:4]
            if 'orm' in k: pbr['metallicRoughnessTexture'] = picture(k['orm'], 68); m['occlusionTexture'] = picture(k['orm'], 68)
            if 'normal' in k: m['normalTexture'] = {**picture(k['normal'], 70), 'scale': k.get('bump', 1.)}
            if 'glow' in k: m['emissiveTexture'] = picture(k['glow'], 80); m['emissiveFactor'] = [1, 1, 1]
            if k.get('cut'): m['alphaMode'] = 'MASK'; m['alphaCutoff'] = k['cut']
            if k.get('blend'): m['alphaMode'] = 'BLEND'
            if k.get('both'): m['doubleSided'] = True
            mats.append(m)
        meshes = list(dict.fromkeys(q['mesh'] for q in self.parts)); prims = {m: [] for m in meshes}
        for mesh, name in [(a, b) for a in meshes for b in order if any(q['mesh'] == a and q['m'] == b for q in self.parts)]:
            qs = [q for q in self.parts if q['m'] == name and q['mesh'] == mesh]; k = 0; T = []
            for q in qs: T.append(q['t'] + k); k += len(q['p'])
            p, n, uv, w, c = (np.concatenate([q[x] for q in qs]) for x in ('p', 'n', 'uv', 'w', 'c')); T = np.concatenate(T); j = np.argsort(-w, 1)[:, :4]; v = np.take_along_axis(w, j, 1); v /= v.sum(1, keepdims=True); j[v < 1e-3] = 0
            b = np.round(v * 255).astype(int); b[:, 0] += 255 - b.sum(1)
            prims[mesh].append({'attributes': {'POSITION': put(p.astype('<f4'), 5126, 'VEC3', mm=True), 'NORMAL': put(n.astype('<f4'), 5126, 'VEC3'), 'TEXCOORD_0': put(uv.astype('<f4'), 5126, 'VEC2'), 'COLOR_0': put((np.clip(np.c_[c, np.ones(len(c))], 0, 1) * 65535 + .5).astype('<u2'), 5123, 'VEC4', norm=True), 'JOINTS_0': put(j.astype('u1'), 5121, 'VEC4'), 'WEIGHTS_0': put(b.astype('u1'), 5121, 'VEC4', norm=True)}, 'indices': put(T.astype('<u4').ravel(), 5125, 'SCALAR', 34963), 'material': order.index(name)})
        if rigid: [q['attributes'].pop(k) for x in prims.values() for q in x for k in ('JOINTS_0', 'WEIGHTS_0')]
        names = [] if rigid else h.names; at = {n: h.bones[n]['head'] if n != 'Root' else np.zeros(3) for n in names}; nodes = []
        for n in names: up = h.bones[n]['parent']; nodes.append({'name': n, 'translation': (at[n] - (at[up] if up else 0)).tolist(), 'children': [names.index(c) for c in names if h.bones[c]['parent'] == n]})
        for x in nodes:
            if not x['children']: del x['children']
        inv = np.zeros((len(names), 16), '<f4'); inv[:, [0, 5, 10, 15]] = 1
        for i, n in enumerate(names): inv[i, 12:15] = -at[n]
        ib = 0 if rigid else put(inv, 5126, 'MAT4', None); one = len(nodes); nodes += [{'name': m, 'mesh': i} | ({} if rigid else {'skin': 0}) for i, m in enumerate(meshes)]; js = {'asset': {'version': '2.0', 'copyright': 'See docs/CREDITS.md'}, 'extensionsUsed': ['EXT_texture_webp'], 'extensionsRequired': ['EXT_texture_webp'], 'scene': 0, 'scenes': [{'nodes': ([] if rigid else [names.index('Root')]) + list(range(one, len(nodes)))}], 'nodes': nodes, 'meshes': [{'name': m, 'primitives': prims[m]} for m in meshes], **({} if rigid else {'skins': [{'joints': list(range(len(names))), 'skeleton': names.index('Root'), 'inverseBindMatrices': ib}]}), 'materials': mats, 'textures': textures, 'images': images, 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}], 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': 0}]}
        while len(blob) % 4: blob.append(0)
        js['buffers'][0]['byteLength'] = len(blob); j = json.dumps(js, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(blob)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(blob), b'BIN\0') + bytes(blob))
        print(f"{self.name}: {sum(len(q['t']) for q in self.parts) / 1000:.0f}k triangles, {len(blob) / 1e6:.1f} MB before packing", {m: sum(len(q['t']) for q in self.parts if q['m'] == m) for m in order})

def collapse(p, t, uv, ratio, hold=None):
    """Fewer triangles for the same surface. hold: corners that should stay, 0 to 1. Returns corners, triangles, uv."""
    # Joined where the picture is cut, or the seams would open.
    _, first, back = np.unique((p * 20000).round(), axis=0, return_index=True, return_inverse=True); back = back.ravel(); g = back[t]; ok = (g[:, 0] != g[:, 1]) & (g[:, 1] != g[:, 2]) & (g[:, 0] != g[:, 2]); g, corner = g[ok], t[ok]; me = bpy.data.meshes.new('f'); me.from_pydata(p[first].tolist(), [], g.tolist())
    if len(me.polygons) != len(g): me.validate()
    l = me.uv_layers.new(); order = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', order)
    if len(order) == corner.size: l.uv.foreach_set('vector', uv[corner.ravel()].astype(np.float32).ravel())
    ob = bpy.data.objects.new('f', me); bpy.context.scene.collection.objects.link(ob); d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, ratio)
    if hold is not None:
        v = ob.vertex_groups.new(name='loose'); [v.add([int(i)], float(1 - w), 'REPLACE') for i, w in enumerate(hold[first])]; d.vertex_group = 'loose'; d.vertex_group_factor = 1.
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); r = e.to_mesh(); r.calc_loop_triangles(); vi = np.empty(len(r.loops), np.int32); r.loops.foreach_get('vertex_index', vi); w = np.empty(len(vi) * 2, np.float32); r.uv_layers[0].uv.foreach_get('vector', w); w = w.reshape(-1, 2).astype(float); q = np.array([v.co for v in r.vertices]); T = np.array([c.loops for c in r.loop_triangles]).reshape(-1, 3); e.to_mesh_clear(); bpy.data.objects.remove(ob, do_unlink=True)
    if not len(T): return q[:0], T, w[:0]
    _, f1, b1 = np.unique(np.c_[vi, (w * 20000).round()], axis=0, return_index=True, return_inverse=True); return q[vi[f1]], b1.ravel()[T], w[f1]

def slim(o, much):
    """Plates are fine grids, flat for the most part: fewer triangles for the same shape. much: how many to keep, by material."""
    from scipy.spatial import cKDTree
    for i, x in enumerate(o.parts):
        if x['m'] not in much or len(x['t']) < 60: continue
        p, T, uv = collapse(x['p'], x['t'], x['uv'], much[x['m']])
        # A corner takes its light from the old corner that had the same place on the picture too.
        k = cKDTree(np.c_[x['p'], x['uv'] * .2]).query(np.c_[p, uv * .2])[1]; o.parts[i] = dict(x, p=p, t=T, uv=uv, n=x['n'][k], w=x['w'][k], c=x['c'][k])

def far(o, most=15000, px=1024):
    """The same person for a distance: fewer triangles, smaller pictures, same bones."""
    from scipy.spatial import cKDTree
    q = Person.__new__(Person); q.h, q.name, q.body, q.parts, q.materials, q.mesh = o.h, o.name, o.body, [], {}, o.name; small = {}
    for n, m in o.materials.items():
        q.materials[n] = dict(m)
        for k in ('color', 'normal', 'orm', 'glow'):
            if k in m: a = m[k]; size = min(a.shape[0], px if a.shape[0] >= 2048 else px // 2); small.setdefault(id(a), cv2.resize(a.astype(np.float32), (size, size), interpolation=cv2.INTER_AREA)); q.materials[n][k] = small[id(a)]
    # Hair has a wider, thinner cut of its own, and brows keep every third hair.
    few = getattr(o, 'few', None); q.parts += [dict(x, mesh=next(y['mesh'] for y in o.parts if y['m'] == 'hair')) for x in few.parts] if few else []; most -= sum(len(x['t']) for x in q.parts)
    for x in o.parts:
        if x['m'] == 'hair brow': q.parts.append(dict(x, t=x['t'][(x['t'][:, 0] // 8) % 3 == 0]))
    parts = [x for x in o.parts if not x['m'].startswith('hair')]; total = sum(len(x['t']) for x in parts)
    for x in parts:
        n = len(x['t']); want = max(n * most / total, 8)
        p, T, uv = collapse(x['p'], x['t'], x['uv'], want / n)
        if not len(T): continue
        i = cKDTree(x['p']).query(p)[1]; q.parts.append(dict(m=x['m'], mesh=x['mesh'], p=p, t=T, uv=uv, n=x['n'][i], w=x['w'][i], c=x['c'][i]))
    return q

class Plates:
    """Plates share one atlas. Each has a drawing of its own, or another plate's."""
    def __init__(self, person, material, grain, size=2048, thread=None, **age): self.thread, self.hard = thread, False; self.o, self.m, self.grain, self.size, self.age, self.todo = person, material, grain, size, age, []
    def put(self, p, name, draw=None, w=None, base=None, only=None, tint=(1, 1, 1), **age): self.todo.append((p, name, draw, w, base or {}, only, tint, {**age, 'mesh': self.o.mesh}))
    def tuck(self, p, f, gap=.004, reach=.045, skip=()):
        """Presses cloth down under the plates that lie on it."""
        from scipy.spatial import cKDTree
        A, N, D = [], [], []
        for q, name, *_ in self.todo:
            if name in skip: continue
            i = q[2:-2, 2:-2]; h, w = i.shape[:2]; n = W.unit(np.cross(np.gradient(i, axis=1), np.gradient(i, axis=0))); deep = np.linalg.norm(q[0, w // 2] - q[1, w // 2]); out = i - q.reshape(-1, 3).mean(0); n *= np.sign((n * out).sum()); A.append(i.reshape(-1, 3)); N.append(n.reshape(-1, 3)); D.append(np.full(h * w, .012))
        A, N, D = map(np.concatenate, (A, N, D)); p = p.copy()
        for _ in range(3):
            d, i = cKDTree(A).query(p); e = p - A[i]; high = (e * N[i]).sum(1); side = np.linalg.norm(e - N[i] * high[:, None], axis=1); bad = (d < reach) & (high > -(D[i] + gap)) & (side < .012); p[bad] -= N[i][bad] * (high + D[i] + gap)[bad][:, None]; q = W.smooth(p, f, 1); near = d < reach * 1.3; p[near] = q[near]
        return p
    def place(self, px, wh):
        """Rows of falling height. Gives nothing back if they don't fit."""
        g, n, x, y, row, out = 6, self.size, 0, 0, 0, {}
        for k, (w, h) in sorted(wh.items(), key=lambda q: -q[1][1]):
            w, h = max(16, int(w * 1000 * px)), max(16, int(h * 1000 * px))
            if x + w + 2 * g > n: x = 0; y += row; row = 0
            if w + 2 * g > n or y + h + 2 * g > n: return None
            out[k] = x + g, y + g, w, h; x += w + 2 * g; row = max(row, h + 2 * g)
        return out
    def woven(self, f, px, mm=270):
        """Lays a scanned cloth over a drawing, so that a pocket has the threads of the coat it's on."""
        from relief import wrap
        k = max(8, int(mm * px)); g, n = (cv2.resize(a, (k, k), interpolation=cv2.INTER_AREA) for a in self.thread); hw = f['color'].shape[:2]; f['color'] = np.clip(f['color'] * wrap(g, hw, (0, 0))[..., None], 0, 1); q = f['normal'] + wrap(n, hw, (0, 0)) * [1, 1, 0]; f['normal'] = q / np.linalg.norm(q, axis=-1, keepdims=True)
    def close(self, glow=(1, .45, .1), **k):
        from concurrent.futures import ThreadPoolExecutor
        size = self.size; wh = {}
        for p, name, *_ in self.todo:
            if name not in wh: i = p[3:-3, 3:-3]; wh[name] = np.linalg.norm(np.diff(i, axis=1), axis=-1).sum(1).max(), np.linalg.norm(np.diff(i, axis=0), axis=-1).sum(0).max()
        px = next(q for q in np.arange(4, .2, -.02) if self.place(q, wh)); at = self.place(px, wh); n = (size, size); color, normal, orm, light = np.full((*n, 3), .05, np.float32), np.zeros((*n, 3), np.float32), np.ones((*n, 3), np.float32) * [1, .5, 0], np.zeros((*n, 3), np.float32); normal[..., 2] = 1; first = {}
        for q in self.todo: first.setdefault(q[1], q)
        def draw(i, name):
            _, _, d, _, base, _, _, age = first[name]; shine = age.get('glow', (1, 1, 1)); age = {k: v for k, v in age.items() if k not in ('mesh', 'glow', 'hole', 'away')}; s = R.Sheet(*wh[name], px, **base); s.w, s.h = at[name][2:]; s.__init__(s.w / px / 1000 + 1e-7, s.h / px / 1000 + 1e-7, px, **base)
            if d: d(s)
            f = R.finish(s, self.grain, seed=i + 1, **{**self.age, **age}); self.thread and self.woven(f, px); x, y, w0, h0 = at[name]; g = 5; pad = lambda a: cv2.copyMakeBorder(np.asarray(a, np.float32), g, g, g, g, cv2.BORDER_REPLICATE).reshape(s.h + 2 * g, s.w + 2 * g, -1); here = np.s_[y - g:y + s.h + g, x - g:x + s.w + g]; color[here], normal[here], orm[here], light[here] = (pad(f[k]) for k in ('color', 'normal', 'orm', 'glow')); light[here] *= np.array(shine)
        with ThreadPoolExecutor(4) as ex: list(ex.map(lambda a: draw(*a), enumerate(first)))
        for p, name, _, w, _, only, tint, age in self.todo:
            self.o.mesh = age['mesh']
            h, wn = p.shape[:2]; q, t, uv = grid(p, at[name], size); fn = W.normals(q, t); out = p[h // 2, wn // 2] - p[-1].mean(0) * .5 - p[0].mean(0) * .5; mid = np.ravel_multi_index((h // 2, wn // 2), (h, wn)); out = W.unit(p[h // 2, wn // 2] - p[h // 2, 0]) + W.unit(p[h // 2, wn // 2] - p[h // 2, -1]) if name in ('belt', 'collar') else out
            # Closed shapes say what they face away from, or that they are tubes.
            away = age.get('away')
            if away is not None: c = q.reshape(h, wn, 3)[:, :-1].mean(1).repeat(wn, 0) if isinstance(away, str) else away; out = np.ones(3); fn = ((fn * (q - c)).sum(1).sum() * np.ones_like(fn))
            # Round holes, for wheels: the corners nearest the rim move onto it. Each is a z, a y and a radius.
            for z, y, rad in age.get('hole', ()):
                e = q[:, [2, 1]] - [z, y]; d = np.linalg.norm(e, axis=1); step = np.linalg.norm(np.diff(p[h // 2], axis=0), axis=1).max(); near = np.abs(d - rad) < step * .6; q = q.copy(); on = np.flatnonzero(near); q[on, 2], q[on, 1] = z + e[on, 0] / d[on] * rad, y + e[on, 1] / d[on] * rad
                d = np.linalg.norm(q[t].mean(1)[:, [2, 1]] - [z, y], axis=1); t = t[d > rad * .995]
            # A hard plate moves as one piece, with its bones' shares the same all over.
            if callable(w): w = w(q)
            elif w is None and self.hard: w = self.o.body.weights(q, only=only).mean(0)[None].repeat(len(q), 0)
            self.o.add(self.m, q, t if (fn[mid] * out).sum() > 0 else t[:, ::-1], uv, w, tint, only=only)
        self.o.mesh = self.o.name; self.o.material(self.m, color=srgb(color), normal=normal * .5 + .5, orm=orm, **({'glow': srgb(light * np.array(glow))} if light.any() else {}), **k); print(f'{self.m}: {px:.2f} pixels per millimeter, {len(first)} drawings on {len(self.todo)} plates')

def grid(p, r, size):
    h, w = p.shape[:2]; x, y, rw, rh = r
    spread = lambda n: np.clip(np.r_[-.006, -.004, -.002, np.linspace(0, 1, n - 6), 1.002, 1.004, 1.006], -.01, 1.01)
    U, V = np.meshgrid(spread(w), spread(h)); uv = np.stack([(x + U * rw) / size, (y + V * rh) / size], -1).reshape(-1, 2); i = np.arange(h * w).reshape(h, w); q = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); return p.reshape(-1, 3), np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]), uv
