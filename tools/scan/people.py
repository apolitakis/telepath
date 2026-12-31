"""The people of the city: python tools/scan/people.py <scans> <pictures of surfaces> <out folder> <who ...>"""
import glob, hashlib, importlib.util, os, sys, time
import bpy, cv2
import numpy as np
import wear as W
from human import Human, Source
from person import Person, Plates, far, srgb
SCANS, ART, OUT = sys.argv[1:4]
ARA = f'{SCANS}/np/ara3d-data/package/assets'; MPFB = os.path.dirname(importlib.util.find_spec('anny').origin) + '/data/mpfb2'; FONT = f'{SCANS}/fonts'
unit, V = W.unit, lambda *a: np.array(a, float)
linear = lambda a: np.where(a <= .04045, a / 12.92, np.power((a + .055) / 1.055, 2.4))
def read(p): return cv2.cvtColor(cv2.imread(p, cv2.IMREAD_COLOR), cv2.COLOR_BGR2RGB).astype(np.float32) / 255

def cloth(o, name, scan, size, rough=(1., 0.), tint=(1, 1, 1), bump=1., px=1024):
    """A scanned cloth as a material whose places are meters over size."""
    c, n, s = (cv2.resize(read(f'{ART}/{scan}{x}'), (px, px), interpolation=cv2.INTER_AREA) for x in ('.webp', '_n.jpg', '_s.webp')); o.material(name, color=c, normal=n[..., :], orm=np.stack([s[..., 0], np.clip(s[..., 1] * rough[0] + rough[1], 0, 1), np.zeros((px, px), np.float32)], -1), tint=tint, bump=bump); o.materials[name]['size'] = size
def lay(o, name, p, f, color=(1, 1, 1), most=None, w=None, only=None, turn=False):
    """Cloth in place: flattened for its picture, thinned to most triangles."""
    if most: p, f = thin(p, f, most)
    vi, t, uv = W.cloth_uv(p, f); q = p[vi]; o.add(name, q, t, uv / o.materials[name]['size'], w, color, only=only); return q
def thin(p, f, most):
    t = W.tris(f)
    if len(t) <= most: return p, t
    me = bpy.data.meshes.new('t'); me.from_pydata(p.tolist(), [], t.tolist()); ob = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(ob); m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = most / len(t); e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = e.to_mesh(); out = np.array([v.co for v in q.vertices]), np.array([list(x.vertices) for x in q.polygons]); e.to_mesh_clear(); bpy.data.objects.remove(ob, do_unlink=True); return out
def proxy(o, h, wear, material, color=(1, 1, 1), keep=None, puff=0.):
    q = h.wear(wear) if isinstance(wear, str) else wear; a, b, t = [], [], []; at = {}
    for f, g in zip(q['f'], q['ft']):
        if keep is not None and not keep[f].all(): continue
        ids = []
        for x, y in zip(f, g):
            if (x, y) not in at: at[x, y] = len(a); a.append(x); b.append(y)
            ids.append(at[x, y])
        t += [(ids[0], ids[i], ids[i + 1]) for i in range(1, len(ids) - 1) if len({ids[0], ids[i], ids[i + 1]}) == 3]
    uv = q['uv'][b].copy(); uv[:, 1] = 1 - uv[:, 1]; p = q['p'][a]; o.add(material, p, t, uv, q['w'][a], color)
    if puff: o.parts[-1]['p'] = p + o.parts[-1]['n'] * puff

def hung(p, f, b, **k):
    """The same cloth hangs the same way every time, so it's only worked out once."""
    d = hashlib.sha1(open(W.__file__, 'rb').read()[:0] + p.tobytes() + repr(sorted((n, v.tobytes() if isinstance(v, np.ndarray) else v) for n, v in k.items() if n != 'solid')).encode()).hexdigest()[:16]; at = f'/tmp/hung-{d}.npy'
    if not os.path.exists(at): np.save(at, W.hang(p, f, b, **k))
    return np.load(at)
def arms_of(h, s): return [f'hand_{s}'] + [n for n in h.names if n.endswith('_' + s) and n.split('_')[0] in ('thumb', 'index', 'middle', 'ring', 'pinky')]
def suit(o, ease=.012, along=.13, round_=.08, bend=.25, levels=2, neck=.05, cuff=.93, ankle=.86, hold=None, seed=1):
    b, h = o.body, o.h; nk = b.bone('neck_01'); cuts = [(nk[0] + [0, neck, 0], (0, 1, -.25), ['neck_01', 'head', 'spine_03', 'clavicle_l', 'clavicle_r'])]
    for s in 'lr': f = b.bone('lowerarm_' + s); cuts.append((f[0] + (f[1] - f[0]) * cuff, unit(f[1] - f[0]), ['lowerarm_' + s, *arms_of(h, s)])); c = b.bone('calf_' + s); cuts.append((c[0] + (c[1] - c[0]) * ankle, unit(c[1] - c[0]), ['calf_' + s, 'foot_' + s, 'ball_' + s]))
    p, f = W.shell(b, cuts, ease, levels); pin = np.zeros(len(p)); [pin.__setitem__(r, 1) for r in W.rims(f)]
    if hold: pin = np.maximum(pin, hold(p))
    return hung(p, f, b, along=along, round_=round_, bend=bend, pin=pin, seed=seed), f

# ---------- heads ----------

# Where the skins keep head, hands and neck, and where they go in a person's own picture: left, top, right, bottom, of 1.
SKIN = [((.635, .165, .995, .865), (0., 0., 1., .527), True), ((0., .785, .77, 1.), (0., .53, 1., .815), False), ((0., 0., .76, .19), (0., .82, .76, 1.), False)]
def skin_uv(uv):
    """Moves places from the whole body's picture to the person's own. Gives -1 where the skin isn't kept."""
    v = np.c_[uv[:, 0], 1 - uv[:, 1]]; out = np.full(uv.shape, -1.); 
    for (a, b, c, d), (e, f, g, h), turned in SKIN:
        k = (v[:, 0] >= a) & (v[:, 0] <= c) & (v[:, 1] >= b) & (v[:, 1] <= d); x, y = (v[k, 0] - a) / (c - a), (v[k, 1] - b) / (d - b)
        if turned: x, y = y, 1 - x
        out[k] = np.c_[e + x * (g - e), f + y * (h - f)]
    return out
def skin(o, name, size=2048, tone=(1, 1, 1), rough=.44, makeup=None):
    a = read(f'{ARA}/textures/skin_{name}.jpg'); n = a.shape[0]; full = np.zeros((size, size, 3), np.float32) + a[100, 1000]; r = np.random.default_rng(5)
    for (x0, y0, x1, y1), (e, f, g, h), turned in SKIN:
        c = a[int(y0 * n):int(y1 * n), int(x0 * n):int(x1 * n)]; c = np.rot90(c) if turned else c; w, t = int((g - e) * size), int((h - f) * size); full[int(f * size):int(f * size) + t, int(e * size):int(e * size) + w] = cv2.resize(c, (w, t), interpolation=cv2.INTER_LANCZOS4)
    # Pores: small pits at random, larger where a face has them, over what the photograph already shows.
    lum = full.mean(-1); fine = lum - cv2.GaussianBlur(lum, (0, 0), 5); dots = np.zeros((size, size), np.float32); k = r.integers(0, size, (90000, 2)); dots[k[:, 0], k[:, 1]] = r.uniform(.4, 1, len(k)); pores = cv2.GaussianBlur(dots, (0, 0), 1.3) * 9; cells = cv2.GaussianBlur(r.normal(size=(size, size)).astype(np.float32), (0, 0), 2.2) * 3; high = fine * 5.5 - pores * .55 + cells * .22; gy, gx = np.gradient(high); nn = np.stack([-gx * .9, gy * .9, np.ones_like(gx)], -1); nn /= np.linalg.norm(nn, axis=-1, keepdims=True)
    red = np.clip((full[..., 0] - full[..., 1]) * 3 - .75, 0, 1); hairy = np.clip((.42 - cv2.GaussianBlur(lum, (0, 0), 14)) * 5, 0, 1); ro = np.clip(rough + cells * .05 - red * .10 + hairy * .3 + fine * .6, .2, .9); c = linear(full) * np.array(tone, np.float32) * (1 - np.clip(pores, 0, 1) * .10)[..., None] * (1 + cv2.GaussianBlur(r.normal(size=(size, size)).astype(np.float32), (0, 0), 30)[..., None] * 2.0 * np.array([.5, 1, 1], np.float32))
    o.material('skin', color=srgb(c), normal=nn * .5 + .5, orm=np.stack([np.ones_like(ro), ro, np.zeros_like(ro)], -1), bump=.55)
def gloss(o, h, p, t, uv):
    """Skin shines where a face is oily: forehead, nose, cheekbones, chin and lips. The photograph doesn't say so."""
    e = h.wear('eyes_high-poly')['p']; m = e.mean(0); wide = np.abs(e[:, 0] - m[0]).mean(); orm = o.materials['skin']['orm']; size = orm.shape[0]; w = np.zeros(len(p))
    for x, y, r, k in ((0, .048, .034, 1.), (0, .012, .012, .8), (0, -.030, .011, 1.), (1.15, -.026, .017, 1.), (-1.15, -.026, .017, 1.), (0, -.066, .015, 1.2), (0, -.098, .013, .6), (1., .013, .008, .6), (-1., .013, .008, .6)):
        near = np.exp(-(((p[:, 0] - m[0] - x * wide) ** 2 + (p[:, 1] - m[1] - y) ** 2) / r ** 2)) * (p[:, 2] > m[2] - .03); w = np.maximum(w, near * k)
    spot = np.zeros((size, size), np.float32)
    for q, k in zip(uv[t], w[t].mean(1)):
        if k > .02: cv2.fillConvexPoly(spot, np.round(np.c_[q[:, 0] * size, q[:, 1] * size] * 16).astype(np.int32), float(k), cv2.LINE_8, 4)
    spot = cv2.GaussianBlur(spot, (0, 0), 9); orm[..., 1] = np.clip(orm[..., 1] - spot * .17, .20, .95)
def strands(o, h, p, t, uv, rim=600, over=420, seed=3):
    """Single wet hairs: some lie on the skin along the hairline, some stand off the rest, so that hair doesn't end like a cap."""
    r = np.random.default_rng(seed); tree = surface(p, t.tolist()); face = surface(h.P, [list(dict.fromkeys(map(int, q))) for q in h.part('body')[0]]); eye = h.wear('eyes_high-poly')['p'].mean(0); hit = lambda s, q, d: (lambda a: (Y1(a[0]), Y1(a[1])) if a[0] is not None else (None, None))(s.find_nearest(W.Vector(W.B(q)), d))
    q = p[t]; du, dv = uv[t[:, 1]] - uv[t[:, 0]], uv[t[:, 2]] - uv[t[:, 0]]; det = du[:, 0] * dv[:, 1] - du[:, 1] * dv[:, 0]; flow = unit(((q[:, 1] - q[:, 0]) * -dv[:, :1] + (q[:, 2] - q[:, 0]) * du[:, :1]) * np.sign(det)[:, None]); flow = flow * np.where((flow * [0, -1, -.4]).sum(1) < 0, -1, 1)[:, None]; fine = np.isfinite(flow).all(1) & (np.abs(det) > 1e-9)
    # Hairline: corners of the hair close to the face's skin, in front of the ears and above the brows.
    line = [i for i in range(len(p)) if p[i, 1] > eye[1] + .012 and p[i, 2] > eye[2] - .10 and (lambda a: a is not None and np.linalg.norm(a - p[i]) < .009)(hit(face, p[i], .02)[0])]; P, T, U = [], [], []; at = 0
    def ribbon(line_, normal, wide):
        nonlocal at
        L = np.array(line_); d = unit(np.gradient(L, axis=0)); s = unit(np.cross(d, np.array(normal))) * (wide * np.array([1, 1, 1, .9, .75, .55, .3, .1])[:len(L), None] if len(L) == 8 else wide); n = len(L); P.append(np.stack([L - s, L + s], 1).reshape(-1, 3)); i = np.arange(n - 1) * 2; f = np.concatenate([np.stack([i, i + 1, i + 3], -1), np.stack([i, i + 3, i + 2], -1)]); T.append(f + at); U.append(np.zeros((2 * n, 2))); at += 2 * n
    if line:
        for tuft in range(rim // 3):
            i = r.choice(line); a, n = hit(face, p[i], .03); down = unit(np.array([(p[i, 0] - eye[0]) * 3 + r.normal(0, .25), -.75 + r.normal(0, .2), .1])); curl = r.normal(0, .5)
            for k in range(3):
                q0 = a + np.array([r.normal(0, .0012), .004, 0]); d = unit(down + r.normal(0, .10, 3)); pts, ns = [], []; step = r.uniform(.0012, .0038)
                for j in range(8):
                    c, n = hit(face, q0, .03)
                    if c is None: break
                    pts.append(c + n * (.0007 if j else -.0005)); ns.append(n); d = unit(d + np.cross(n, d) * curl * .12 + r.normal(0, .05, 3)); q0 = c + d * step
                if len(pts) == 8: ribbon(pts, ns, r.uniform(.00022, .00042))
    good = np.flatnonzero(fine)
    for i in r.choice(good, over):
        a = q[i].mean(0); d = flow[i]; pts, ns = [], []; step, lift = r.uniform(.004, .009), r.uniform(.0008, .0030)
        for j in range(8):
            c, n = hit(tree, a, .03)
            if c is None: break
            n = n * np.sign(n @ (c - eye + [0, -.01, .08])); pts.append(c + n * (lift * np.sin(j / 7 * 2.6) + .0003)); ns.append(n); d = unit(d + r.normal(0, .06, 3) - n * (d @ n)); a = c + d * step
        if len(pts) == 8: ribbon(pts, ns, r.uniform(.00025, .0005))
    # Under the hair the skin is dark with roots, so its edge fades instead of ending in a line.
    k = next(x for x in o.parts if x['m'] == 'skin'); from scipy.spatial import cKDTree
    d = cKDTree(np.concatenate([q.mean(1), p])).query(k['p'])[0]; w = np.clip(1.25 - d / .011, 0, 1) * (k['p'][:, 1] > eye[1] - .03) * (k['p'][:, 2] < eye[2] + .06); a = o.materials['skin']['color']; n = a.shape[0]; m = np.zeros((n, n), np.float32)
    for c, z in zip(k['uv'][k['t']], w[k['t']].mean(1)):
        if z > .02: cv2.fillConvexPoly(m, np.round(c * n * 16).astype(np.int32), float(z), cv2.LINE_8, 4)
    m = cv2.GaussianBlur(m, (0, 0), 7) * (.75 + .25 * np.clip(cv2.GaussianBlur(r.normal(size=(n, n)).astype(np.float32), (0, 0), 1.2) * 4, -1, 1)); dark = srgb(np.array(o.materials['hair']['shade'], np.float32) * 1.4); o.materials['skin']['color'] = a * (1 - m[..., None] * .8) + dark * m[..., None] * .8
    if P: o.material('hair strand', tint=o.materials['hair']['shade'], rough=.30, both=True); o.add('hair strand', np.concatenate(P), np.concatenate(T), np.concatenate(U), 'head')
def rounded(p, f, uv):
    """Rounds a head once more. f: quads, uv: a place per corner of each."""
    me = bpy.data.meshes.new('h'); me.from_pydata(p.tolist(), [], [list(map(int, dict.fromkeys(q))) for q in f]); l = me.uv_layers.new(); l.uv.foreach_set('vector', np.concatenate([[uv[i, q.tolist().index(v)] for v in dict.fromkeys(q.tolist())] for i, q in enumerate(f)]).astype(np.float32).ravel()); ob = bpy.data.objects.new('h', me); bpy.context.scene.collection.objects.link(ob); m = ob.modifiers.new('s', 'SUBSURF'); m.levels = 1; m.uv_smooth = 'PRESERVE_BOUNDARIES'; e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = e.to_mesh(); n = len(q.loops); vi = np.empty(n, np.int32); q.loops.foreach_get('vertex_index', vi); w = np.empty(n * 2, np.float32); q.uv_layers[0].uv.foreach_get('vector', w); w = w.reshape(-1, 2).astype(float); P = np.array([v.co for v in q.vertices]); q.calc_loop_triangles(); T = np.array([t.loops for t in q.loop_triangles]); e.to_mesh_clear(); bpy.data.objects.remove(ob, do_unlink=True)
    _, first, back = np.unique(np.c_[vi, (w * 30000).round()], axis=0, return_index=True, return_inverse=True); return P[vi[first]], back.ravel()[T], w[first]
def head(o, h, below, hands=True, fine=True):
    """The head and neck down to a height, and the hands up to the wrist."""
    f, ft = h.part('body'); uv = h.src.UV[ft]; new = skin_uv(uv.reshape(-1, 2)).reshape(uv.shape); ok = (new >= 0).all((1, 2)); y = h.P[f][:, :, 1]; names = np.array(h.names); who = names[o.body.who[f]]; up = ok & (y.min(1) > below) & np.isin(who, ['head', 'neck_01', 'spine_03', 'clavicle_l', 'clavicle_r', 'upperarm_l', 'upperarm_r']).all(1)
    p, t, q = rounded(h.P, f[up], new[up]) if fine else (None, None, None); used = np.unique(t); at = np.full(len(p), -1); at[used] = np.arange(len(used)); o.add('skin', p[used], at[t], q[used], only=['head', 'neck_01', 'spine_03', 'clavicle_l', 'clavicle_r']); gloss(o, h, p[used], at[t], q[used])
    if hands:
        k = np.zeros(len(f), bool)
        for s in 'lr': k |= np.isin(who, [f'lowerarm_{s}', *arms_of(h, s)]).all(1)
        k &= ok
        for s in 'lr': a = o.body.bone('lowerarm_' + s); k &= ~(np.isin(who, [f'lowerarm_{s}']).any(1) & (((h.P[f].mean(1) - (a[0] + (a[1] - a[0]) * .72)) @ unit(a[1] - a[0])) < 0))
        key = {}; T, U, I = [], [], []
        for a, b in zip(f[k], new[k]):
            ids = []
            for v, w in zip(a, b):
                c = (int(v), round(float(w[0]), 5), round(float(w[1]), 5))
                if c not in key: key[c] = len(I); I.append(v); U.append(w)
                ids.append(key[c])
            T += [(ids[0], ids[1], ids[2]), (ids[0], ids[2], ids[3])]
        T = np.array(T); T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; o.add('skin', h.P[I], T, U, h.W[I])
def rgba(path, shade=None, size=None):
    a = cv2.cvtColor(cv2.imread(path, cv2.IMREAD_UNCHANGED), cv2.COLOR_BGRA2RGBA).astype(np.float32) / 255
    if size: a = cv2.resize(a, (size, size), interpolation=cv2.INTER_AREA)
    # The color runs on under the holes, so that edges don't pick up the background.
    m = a[..., 3:] ** 2 + 1e-4; c = cv2.GaussianBlur(a[..., :3] * m, (0, 0), 12) / cv2.GaussianBlur(m, (0, 0), 12)[..., None]; a[..., :3] = a[..., :3] * a[..., 3:] + c * (1 - a[..., 3:])
    if shade is not None:
        l = linear(a[..., :3]).mean(-1); a[..., :3] = srgb((np.clip(l / (np.average(l, weights=a[..., 3]) + 1e-6), 0, 3) ** .7)[..., None] * np.array(shade, np.float32))
    return a
def features(o, h, eyes='darkbrown', brow='eyebrow001', lash='eyelashes02', hair=None, shade=(.012, .010, .010), size=1024):
    o.material('eyes', color=np.where(rgba(f'{ARA}/textures/eyes_{eyes}.png')[..., 3:] > .5, rgba(f'{ARA}/textures/eyes_{eyes}.png')[..., :3], .8)[::2, ::2], rough=.06, metal=0.); q = h.wear('eyes_high-poly'); a = rgba(f'{ARA}/textures/eyes_{eyes}.png')[..., 3]; n = a.shape[0]
    solid = [i for i, t in enumerate(q['ft']) if a[np.clip(((1 - q['uv'][t][:, 1]) * n).astype(int), 0, n - 1), np.clip((q['uv'][t][:, 0] * n).astype(int), 0, n - 1)].mean() > .5]; q['f'], q['ft'] = [q['f'][i] for i in solid], [q['ft'][i] for i in solid]; proxy(o, h, q, 'eyes')
    for m, n, cut in (('lash', f'eyelashes_{lash}', .35), ('lash brow', f'eyebrows_{brow}', .25)): o.material(m, color=rgba(f'{ARA}/textures/{n}.png', tuple(x * .35 for x in shade)), rough=.7, cut=cut, both=True); proxy(o, h, n, m)
    if hair:
        a = rgba(f'{ARA}/textures/hair_{hair}.png', shade, size); l = a[..., :3].mean(-1); gy, gx = np.gradient(cv2.GaussianBlur(l, (0, 0), .8)); nn = np.stack([-gx * 24, np.zeros_like(gx), np.ones_like(gx)], -1); nn /= np.linalg.norm(nn, axis=-1, keepdims=True); o.material('hair', color=a, normal=nn * .5 + .5, rough=.36, cut=.45, both=True, shade=tuple(np.array(shade) * (.55 if max(shade) < .1 else .9))); proxy(o, h, 'hair_' + hair, 'hair'); g = [x for x in o.parts if x['m'] == 'hair']; strands(o, h, np.concatenate([x['p'] for x in g]), np.concatenate([x['t'] for x in g]), np.concatenate([x['uv'] for x in g]), **(dict(rim=0, over=0) if hair.startswith('short') else {}))

# ---------- coats ----------

def rain_on(o, name, tint, rough=.32, size=.42, px=1024, scan='plastic', drops=1.3, weave=.0):
    """A coated cloth with rain standing on it, as a picture that repeats every size meters."""
    import relief as R
    s = R.Sheet(size, size, px / size / 1000 + 1e-6, (1, 1, 1), rough=rough); g = read(f'{ART}/{scan}_s.webp')[..., 1]; f = R.finish(s, cv2.resize(g, (512, 512)), rain=drops, wear=0., seed=4, dim=.10); n = min(s.h, px); cut = lambda a: cv2.resize(a[:n, :n], (px, px))
    r = cut(f['orm']); r[..., 2] = 0; o.material(name, color=srgb(np.clip(cut(f['color']), 0, 1) * .9), normal=cut(f['normal']) * .5 + .5, orm=r, tint=tint, both=True, bump=.55); o.materials[name]['size'] = size
def without(p, f, at, gone):
    """Leaves out the faces that `gone` names, from their middles as seen from `at`."""
    k = gone(np.array([p[list(q)].mean(0) for q in f]) - at); return [q for q, x in zip(f, k) if not x]
def coat(o, length=.62, flare=.10, ease=.022, along=.07, round_=.05, hem=.22, bend=.35, collar=(.035, .055), cuff=.97, levels=2, waist=None, seed=2, steps=80, neck=(.030, -.30), spread=1.):
    """A coat to the knee or so. length: how far it reaches below the hip. hem: how much wider than it hangs its lower edge is cut."""
    b, h = o.body, o.h; J = b.bone; nk, hip = J('neck_01')[0], J('pelvis')[0][1] + .02; trunk = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r', 'ball_l', 'ball_r']
    cuts = [(nk + [0, neck[0], 0], (0, 1, neck[1]), ['neck_01', 'head', 'spine_03', 'clavicle_l', 'clavicle_r']), (V(0, hip, 0), (0, -1, 0), trunk)]
    for s in 'lr': f = J('lowerarm_' + s); cuts.append((f[0] + (f[1] - f[0]) * cuff, unit(f[1] - f[0]), ['lowerarm_' + s, *arms_of(h, s)]))
    p, f = W.shell(b, cuts, ease, levels); loops = W.rims(f); low = min(loops, key=lambda l: p[l][:, 1].mean()); top = max(loops, key=lambda l: p[l][:, 1].mean()); step = .016; n = int(length / step); mid = p[low].mean(0); wide = unit((p[low] - mid) * [1, 0, 1]); first = len(p)
    ring = p[low]; oval = mid + (ring - mid) * [1, 0, 1]
    p, f, _ = W.grow(p, f, low, [lambda q, i=i: q * [1, 0, 1] + [0, hip - step * i, 0] + wide * (flare * (i / n) ** 1.1 + .012 * min(i / 6, 1)) for i in range(1, n + 1)])
    # The collar stands up, then falls over itself.
    ct = p[top].mean(0); cw = unit((p[top] - ct) * [1, .15, 1]); up, fall = collar; rows = [lambda q, i=i: q + [0, up * i / 3, 0] + cw * .004 * i for i in range(1, 4)] + [lambda q, i=i: q + [0, up - fall * (i / 4) ** 1.3, 0] + cw * (.012 + .020 * np.sin(min(i / 2.2, 1) * np.pi / 2) + .004 * i) * spread for i in range(1, 5)]
    p, f, _ = W.grow(p, f, top, rows if fall else rows[:3]); y = p[:, 1]; r = np.where(np.arange(len(p)) >= first, round_ + hem * np.clip((hip - y) / length, 0, 1) ** .8, round_); al = np.where((np.arange(len(p)) >= first), 0., along); pin = np.zeros(len(p)); pin[top] = 1; pin[np.arange(len(p)) > len(p) - len(top) * len(rows if fall else rows[:3]) - 1] = 1
    for l in loops:
        if l is not low and l is not top: pin[l] = .9
    if waist: k = np.exp(-((y - waist) / .02) ** 2); r = r * (1 - k); pin = np.maximum(pin, (k > .6) * .97)
    return hung(p, f, b, along=al, round_=r, bend=bend, pin=pin, seed=seed, steps=steps), f, top
def legs(o, name, color, most=9000, top=.98, along=.12, round_=.07, seed=3, ankle=.90):
    """Trousers, of which only what a coat leaves open is kept."""
    p, f = suit(o, along=along, round_=round_, levels=1, ankle=ankle, seed=seed); y = p[:, 1]; f = [q for q in f if max(y[v] for v in q) < o.h.tall * top and all(abs(p[v][0]) < .30 for v in q)]; used = np.unique(np.concatenate([np.array(q) for q in f])); at = {v: i for i, v in enumerate(used)}; q, g = W.rounder(p[used], [[at[v] for v in x] for x in f]); lay(o, name, q, g, color, most)
def surface(p, f): return W.BVHTree.FromPolygons([W.Vector(v) for v in W.B(p)], [list(map(int, t)) for t in W.tris(f)])

DARK, PALE, SIGN = (.030, .032, .036), (.55, .54, .50), (.62, .17, .02)
def guard(S, chief=False):
    h = Human(S, gender=0, age=51, muscle=.60, weight=.50, height=.70, race={'caucasian': .55, 'asian': .45}, seed=52, shape={'head/head-age-incr': .25}) if chief else Human(S, gender=1, age=34, muscle=.72, weight=.58, height=.57, race={'asian': .7, 'caucasian': .3}, seed=3); o = Person(h, 'officer' if chief else 'guard'); b = o.body; J = lambda n: b.bone(n)
    cloth(o, 'cloth', 'canvas', .30, (1.0, -.12), (.115, .120, .135), 1.); cloth(o, 'rubber', 'rubber', .35, (.8, 0.), (.55, .55, .55), .7, 512)
    p, f = suit(o, along=.13, round_=.07, bend=.22, neck=.02 if chief else .05); more = .010 if chief else 0.
    if chief: rain_on(o, 'coat', (.030, .032, .038), .30); pc, fc, _ = coat(o, .46, .10, .026, .06, .05, hem=.30, collar=(.004, .0), seed=15); fc = without(pc, fc, J('neck_01')[0], lambda m: (m[:, 1] > -.03) & (np.hypot(m[:, 0], m[:, 2]) < .13)); p = W.under(p, f, pc, fc, .008)
    P = Plates(o, 'armor', read(f'{ART}/paint_s.webp')[::2, ::2, 1], 2048, rain=.8); chest = ['spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r', 'pelvis']
    lo, hi = J('spine_01')[0], J('neck_01')[0]; at = lambda t: lo + (hi - lo) * t; c0, c1 = V(0, lo[1], .0), V(0, hi[1], .0); L = c1[1] - c0[1]
    dark, web = dict(color=DARK, rough=.46), dict(color=(.028, .029, .030), rough=.85)
    # Vest: webbing over the whole trunk, hard plates on top of it.
    def vest(s): s.weave(12, .7); [s.groove([(x, 0), (x, 1)], 1.2, 1.) for x in np.linspace(.04, .96, 13)]
    if not chief: P.put(W.plate(b, chest, c1, c0, (0, 0, 1), (88, 88), (0.16, 0.90), .030, .012, (34, 22), .04, 2.), 'vest front', vest, base=web, rain=0, wear=.2); P.put(W.plate(b, chest, c1, c0, (0, 0, -1), (88, 88), (0.10, 0.90), .030, .012, (34, 22), .04, 2.), 'vest front')
    def front(s):
        s.lift(s.box(.07, .05, .93, .60, 22), 2.6, .7).lift(s.box(.30, .66, .70, .95, 14), 2.0, .6); s.groove([(.5, .05), (.5, .60)], 1.6, 1.8).groove([(.07, .34), (.38, .34), (.46, .42), (.54, .42), (.62, .34), (.93, .34)], 1.8, 2.); s.vent(.36, .72, .64, .90, 5)
        s.paint([(.10, .44), (.31, .44), (.31, .54), (.10, .54)], PALE, .5).write('夜警', JP, .205, .49, 31, (.03, .03, .03)); s.write('07', LATIN, .80, .49, 34, PALE); [s.bolt(x, y) for x in (.11, .89) for y in (.10, .56)]; s.paint([(.62, .115), (.88, .115), (.88, .135), (.62, .135)], SIGN)
        [s.paint([(.62 + i * .044, .15), (.64 + i * .044, .15), (.625 + i * .044, .20), (.605 + i * .044, .20)], SIGN) for i in range(6)]
    P.put(W.plate(b, chest, c1, c0, (0, 0, 1), (52, 52), (0.08, 0.64), .045 + more, .016, (34, 30), .13, 2.2, bulge=.010, taper=(.86, 1.), lift=lambda u, v: .010 * np.exp(-(u / .16) ** 2) * (1 - v)), 'chest', front, base=dark)
    def rear(s): s.lift(s.box(.10, .08, .90, .92, 26), 2.6, .7).lift(s.box(.36, .16, .64, .84, 8), 3., .6); s.vent(.40, .22, .60, .55, 9); s.write('NIGHT WATCH', LATIN, .5, .66, 13, PALE); [s.bolt(x, y) for x in (.16, .84) for y in (.14, .86)]
    P.put(W.plate(b, chest, c1, c0, (0, 0, -1), (50, 50), (0.05, 0.64), .045 + more, .016, (30, 28), .12, 2.2, bulge=.006), 'back', rear, base=dark)
    def belly(s): [s.groove([(0, y), (1, y)], 2.4, 2.2) for y in (.33, .66)]; [s.lift(s.box(.08, y, .92, y + .22, 8), 1.6, .5) for y in (.055, .39, .72)]
    if not chief: P.put(W.plate(b, chest, c1, c0, (0, 0, 1), (46, 46), (0.63, 0.95), .040, .012, (26, 16), .08, 2.), 'belly', belly, base=dark)
    def groin(s): s.lift(s.box(.14, .10, .86, .80, 14), 2.2, .7).groove([(.14, .42), (.86, .42)], 1.6, 1.6)
    if not chief: P.put(W.plate(b, ['pelvis', 'spine_01', 'thigh_l', 'thigh_r'], V(0, J('pelvis')[0][1] + .06, 0), V(0, J('pelvis')[0][1] - .14, .02), (0, 0, 1), (30, 30), (.0, .98), .034, .010, (18, 18), .16, 2., taper=(1.1, .55)), 'groin', groin, base=dark, w='pelvis')
    for k, s in () if chief else ((1, 'l'), (-1, 'r')): P.put(W.plate(b, ['pelvis', 'spine_01', 'thigh_' + s], V(k * .03, J('pelvis')[0][1] + .04, 0), V(k * .06, J('pelvis')[0][1] - .20, 0), V(k, 0, .15), (46, 46), (0, 1), .034, .010, (20, 20), .16, 2.2, bulge=.008, taper=(1., .9)), 'hip', lambda d: d.lift(d.box(.10, .08, .90, .90, 16), 2.2, .7).groove([(.10, .5), (.90, .5)], 1.6, 1.6).bolt(.2, .2).bolt(.8, .2), base=dark)
    # Belt with pouches.
    hip0, hip1 = V(0, J('pelvis')[0][1] - .02, 0), V(0, J('pelvis')[0][1] + .14, 0); trunk = ['pelvis', 'spine_01', 'thigh_l', 'thigh_r']
    def belt(s): s.weave(8, .5); s.lift(s.box(.46, .1, .54, .9, 6), 3., .5, (.10, .10, .105), .35, .8); s.groove([(.5, .1), (.5, .9)], 1.4, 1.5); [s.lift(s.box(x, .15, x + .02, .85, 3), 2.2, .4, (.06, .06, .06), .5, .3) for x in (.2, .3, .7, .8)]
    P.put(W.plate(b, trunk, hip1, hip0, (0, 0, 1), (179.5, 179.5), (.0, .28) if chief else (.22, .50), .030 + more * 1.4, .010, (64, 8), 0., 1.6), 'belt', belt, base=web, w='pelvis', rain=.3, wear=.3); hull = b.hull(trunk)
    def pouch(s): s.lift(s.box(.03, .02, .97, .46, 10), 2.4, .8).groove([(.03, .47), (.97, .47)], 1.6, 1.6).lift(s.box(.40, .36, .60, .58, 5), 2.2, .5, (.05, .05, .05), .5); s.groove([(.08, .06), (.92, .06), (.92, .94), (.08, .94)], .9, .7, True)
    for i, (deg, w, tall, deep) in enumerate(((-64, .085, .13, .035), (150, .13, .12, .045)) if chief else ((52, .085, .13, .035), (84, .10, .15, .045), (-58, .075, .12, .03), (-92, .11, .16, .05), (150, .13, .12, .045), (-150, .13, .12, .045))):
        d = V(np.sin(np.radians(deg)), 0, np.cos(np.radians(deg))); y = hip0[1] + (.10 if chief else .055); q = hull.ray_cast(W.Vector(W.B(V(0, y, 0))), W.Vector(W.B(d)), .5); r = q[3] if q[0] is not None else .17; P.put(W.block(V(0, y - .03, 0) + d * (r + .034 + more), np.cross([0, 1, 0], d), (0, 1, 0), (w, tall, deep), puff=.006), 'pouch' if tall < .14 else 'pouch wide', pouch, base=web, w='pelvis', rain=.3, wear=.3)
    # Arms and legs. The outside of an arm faces out and up.
    for s, k in (('l', 1), ('r', -1)):
        ua, la, th, ca = (J(n + s) for n in ('upperarm_', 'lowerarm_', 'thigh_', 'calf_')); out = V(k, .55, -.05)
        def pauldron(d): d.lift(d.box(.10, .08, .90, .66, 16), 2.4, .7).lift(d.box(.16, .74, .84, .94, 8), 1.8, .6).groove([(.10, .36), (.9, .36)], 1.6, 1.6); d.paint([(.16, .43), (.84, .43), (.84, .50), (.16, .50)], SIGN if s == 'l' else PALE); d.bolt(.2, .18).bolt(.8, .18)
        P.put(W.plate(b, ['upperarm_' + s, 'clavicle_' + s, 'lowerarm_' + s], ua[0] - (ua[1] - ua[0]) * .10, ua[1], out, (84, 84), (.0, .56), .036 + more, .014, (28, 22), .16, 2.2, bulge=.010, taper=(1.02, .84)), 'pauldron ' + s, pauldron, base=dark, only=['upperarm_' + s])
        def fore(d): d.lift(d.box(.12, .08, .88, .92, 14), 2.2, .6).lift(d.box(.34, .16, .66, .66, 8), 2.4, .5).groove([(.12, .74), (.88, .74)], 1.6, 1.6).bolt(.24, .84).bolt(.76, .84); d.vent(.40, .24, .60, .42, 4)
        P.put(W.plate(b, ['lowerarm_' + s], la[0], la[1], out * V(1, 1, 1) + V(0, 0, .15), (92, 92), (.10, .92), .030 + more, .010, (26, 24), .12, 2., taper=(1.04, .92)), 'forearm', fore, base=dark, only=['lowerarm_' + s])
        def elbow(d): d.lift(d.ring(.5, .5, 26), 2.6, .7).lift(d.ring(.5, .5, 13), 1.6, .5).bolt(.5, .5, 4)
        P.put(W.plate(b, ['lowerarm_' + s, 'upperarm_' + s], ua[0] + (ua[1] - ua[0]) * .86, la[0] + (la[1] - la[0]) * .16, V(k * .35, .1, -1), (62, 62), (0, 1), .030 + more, .010, (18, 16), .2, 2., bulge=.012), 'elbow', elbow, base=dark)
        def thigh(d): d.lift(d.box(.10, .06, .90, .62, 18), 2.4, .7).lift(d.box(.18, .70, .82, .94, 10), 2., .6).groove([(.10, .30), (.45, .30), (.55, .38), (.90, .38)], 1.7, 1.7).bolt(.18, .13).bolt(.82, .13); d.write('N-07', LATIN, .5, .50, 15, PALE)
        if not chief: P.put(W.plate(b, ['thigh_' + s], th[0], th[1], V(k * .55, 0, 1), (66, 66), (.24, .80), .040, .014, (26, 26), .14, 2.2, bulge=.006, taper=(1., .9)), 'thigh', thigh, base=dark, only=['thigh_' + s])
        def knee(d): d.lift(d.box(.16, .14, .84, .86, 24), 3., .9).lift(d.box(.28, .36, .72, .64, 10), 2.2, .6).groove([(.16, .28), (.84, .28)], 1.5, 1.4).groove([(.16, .72), (.84, .72)], 1.5, 1.4)
        P.put(W.plate(b, ['thigh_' + s, 'calf_' + s], th[0] + (th[1] - th[0]) * .84, ca[0] + (ca[1] - ca[0]) * .18, V(k * .08, 0, 1), (64, 64), (0, 1), .038, .014, (24, 22), .22, 2.2, bulge=.018), 'knee', knee, base=dict(color=(.045, .047, .05), rough=.6))
        def shin(d): d.lift(d.box(.14, .05, .86, .95, 16), 2.2, .7).lift([(.40, .10), (.60, .10), (.56, .86), (.44, .86)], 3., .8).groove([(.14, .66), (.86, .66)], 1.6, 1.7).bolt(.24, .14).bolt(.76, .14).bolt(.24, .86).bolt(.76, .86)
        P.put(W.plate(b, ['calf_' + s], ca[0], ca[1], V(k * .10, 0, 1), (84, 84), (.16, .93), .030, .012, (28, 30), .10, 2.2, taper=(.96, .88), lift=lambda u, v: .012 * np.exp(-(u / .2) ** 2) * (1 - v * .5)), 'shin', shin, base=dark, only=['calf_' + s])
        for t0, t1, bone, off in () if chief else ((.52, .60, 'thigh_' + s, .026), (.40, .46, 'calf_' + s, .020), (.62, .70, 'lowerarm_' + s, .018)): x = J(bone); P.put(W.plate(b, [bone], x[0], x[1], V(0, 0, -1) if 'arm' not in bone else -out, (110, 110), (t0, t1), off, .004, (28, 7), 0., 1.4), 'strap', lambda d: d.weave(6, .5), base=web, only=[bone], rain=0, wear=.1)
    # Boots and gloves.
    o.material('boots', color=linearless(f'{ARA}/textures/outfit_shoes03.jpg', 1.5), rough=.38, metal=0.); proxy(o, h, 'shoes_shoes03', 'boots')
    hf, _ = h.part('body'); hand = np.isin(b.who, [h.names.index(n) for s in 'lr' for n in arms_of(h, s)]); near = np.zeros(len(h.P), bool)
    for s in 'lr': a = J('lowerarm_' + s); near |= ((h.P - (a[0] + (a[1] - a[0]) * .80)) @ unit(a[1] - a[0]) > 0) & np.isin(b.who, [h.names.index('lowerarm_' + s), *np.nonzero([n in arms_of(h, s) for n in h.names])[0]])
    gf = hf[near[hf].all(1)]; used, back = np.unique(gf, return_inverse=True); g = h.P[used]; gt = back.reshape(gf.shape); g = g + W.normals(g, W.tris(gt)) * .0028; g = W.smooth(g, gt, 2); vi, t, uv = W.cloth_uv(g, gt); o.add('rubber', g[vi], t, uv / .35, h.W[used][vi], (.42, .42, .44))
    for s, k in (('l', 1), ('r', -1)):
        x = J('hand_' + s); m1 = J('middle_01_' + s)[0]; ax = unit(m1 - x[0]); up = unit(np.cross(ax, V(0, 0, 1)) * -k); up = up if up[1] > 0 or up[0] * k > 0 else -up
        P.put(W.block(x[0] + (m1 - x[0]) * .62 + up * .012, np.cross(up, ax) * 1, ax, (.066, .058, .010), (10, 8), .2, .005), 'hand', lambda d: d.lift(d.box(.12, .12, .88, .88, 8), 1.8, .5).groove([(.12, .5), (.88, .5)], 1.4, 1.2), base=dark, w='hand_' + s)
    # Head: a hood of cloth, a hard collar, and the helmet.
    e = h.wear('eyes_high-poly')['p'].mean(0); c = V(0, e[1] + .012, J('head')[0][2] + .028); size = V(.098, .134, .122)
    hd = 'head'; nk = ['neck_01', 'spine_03', 'head', 'clavicle_l', 'clavicle_r']; n0, n1 = J('neck_01')
    o.mesh = 'helmet' if chief else 'guard'
    hoodf = hf[(np.isin(b.who[hf], [h.names.index(n) for n in ('neck_01', 'head', 'spine_03')]).all(1)) & (h.P[hf][:, :, 1].max(1) < e[1] - .02)]; used, back = np.unique(hoodf, return_inverse=True); g = h.P[used]; gt = back.reshape(hoodf.shape); g = g + W.normals(g, W.tris(gt)) * .006; vi, t, uv = W.cloth_uv(g, gt); o.add('cloth', g[vi], t, uv / .30, h.W[used][vi], (.8, .8, .8))
    o.mesh = o.name; P.put(W.plate(b, nk, V(0, n0[1] + (.05 if chief else .10), n0[2] + .02), V(0, n0[1] - .045, n0[2] + .012), (0, 0, 1), (168, 168), (.26, .88), .030, .010, (44, 10), .04, 2.4, least=.078, lift=lambda u, v: .010 * v), 'collar', lambda d: d.groove([(0, .5), (1, .5)], 1.8, 1.8).lift(d.box(.40, .16, .60, .84, 8), 2.2, .6), base=dark, w='spine_03')
    o.mesh = 'helmet' if chief else 'guard'
    helm = dict(color=(.036, .038, .042), rough=.34); B = lambda *a, **k: W.dome(c, size, *a, **k)
    def crown(d): d.groove([(.36, 0), (.36, 1)], 1.6, 1.8).groove([(.64, 0), (.64, 1)], 1.6, 1.8); d.lift(d.box(.40, .12, .60, .96, 8), 2.4, .7); d.write('07', LATIN, .24, .80, 26, PALE); d.paint([(.70, .72), (.82, .72), (.82, .75), (.70, .75)], SIGN); d.bolt(.10, .92).bolt(.90, .92)
    P.put(B((-100, 100), (22, 84), (44, 22), .004, .008, corner=.02, shape=lambda a, e: .006 * np.exp(-((e - 26) / 6) ** 2) * (np.abs(a) < 80)), 'crown', crown, base=helm, w=hd)
    P.put(B((92, 268), (-34, 84), (36, 30), .001, .008, corner=.03, shape=lambda a, e: .004 * np.cos(np.radians(e * 2))), 'nape', lambda d: d.lift(d.box(.12, .42, .88, .92, 18), 2.4, .7).lift(d.box(.38, .10, .62, .86, 8), 2., .6).vent(.42, .52, .58, .82, 6).write('夜警', JP, .25, .66, 30, PALE), base=helm, w=hd)
    P.put(B((-96, 96), (72, 90), (30, 6), .003, .008, corner=0.), 'cap', None, base=helm, w=hd)
    # The visor is dark glass, with a thin line of light that breathes.
    def visor(d): d.light([(.10, .60), (.90, .60), (.90, .655), (.10, .655)]); d.groove([(.08, .10), (.92, .10), (.92, .90), (.08, .90)], .8, .6, True)
    P.put(B((-84, 84), (-10, 25), (48, 14), -.002, .006, corner=.05, shape=lambda a, e: .012 * np.cos(np.radians(a)) ** 2), 'visor', visor, base=dict(color=(.004, .004, .005), rough=.05), w=hd, wear=.05, rain=1.3)
    def jaw(d): d.groove([(.5, 0), (.5, .3)], 1.5, 1.5).lift([(.32, .16), (.68, .16), (.60, .92), (.40, .92)], 3.2, .8).vent(.42, .34, .58, .80, 5); [d.lift(d.box(x, .20, x + .13, .66, 8), 2., .6).vent(x + .02, .28, x + .11, .58, 4) for x in (.12, .75)]
    P.put(B((-86, 86), (-58, -10), (46, 22), .004, .008, corner=.04, shape=lambda a, e: .016 * np.exp(-(a / 34) ** 2) * np.exp(-((e + 30) / 22) ** 2)), 'jaw', jaw, base=helm, w=hd)
    for k in (1, -1):
        x = c + V(k * (size[0] + .002), -.012, -.004); q, t, uv = W.rod(x, x + V(k * .016, 0, 0), .034, 24, r2=.029); o.add('rubber', q, t, uv, hd, (.5, .5, .5)); P.put(W.block(x + V(k * .012, 0, 0), V(0, 0, -k), (0, 1, 0), (.040, .040, .008), (10, 10), .3), 'ear', lambda d: d.lift(d.ring(.5, .5, 13), 1.8, .5).bolt(.5, .5, 4), base=helm, w=hd)
        P.put(W.block(c + V(k * .055, -.082, .098), unit(V(1, 0, -k * .55)), unit(V(0, 1, -.35)), (.040, .040, .022), (12, 12), .3), 'filter', lambda d: [d.lift(d.ring(.5, .5, r), 1.5, .4) if i % 2 == 0 else d.groove([*d.ring(.5, .5, r)], 1.2, 1.4, True) for i, r in enumerate((17, 14, 11, 8, 5))], base=dict(color=(.02, .02, .021), rough=.6), w=hd)
    q, t, uv = W.rod(c + V(-.100, .02, -.03), c + V(-.106, .17, -.055), .0032, 8, r2=.0016); o.add('rubber', q, t, uv, hd, (.5, .5, .5))
    # Radio on the shoulder, cable to the helmet.
    o.mesh = o.name; lay(o, 'cloth', P.tuck(p, f, skip=('belt', 'pouch', 'pouch wide')), f, most=16000 if chief else 34000)
    if chief:
        p2, f2 = P.tuck(pc, fc, reach=.055, skip=('pouch', 'pouch wide', 'shin', 'knee')), fc
        for l in W.rims(fc): p2, f2 = W.hem(p2, f2, l, .02, .003)
        lay(o, 'coat', p2, f2, most=34000); skin(o, 'middleage_caucasian_female', tone=(.84, .80, .78), rough=.46); head(o, h, n0[1] - .03, hands=False); features(o, h, 'grey', 'eyebrow002', 'eyelashes01', 'culturalibre_hair_05' if False else 'short04', (.20, .20, .205))
        for q in o.parts:
            if q['m'] == 'hair': q['mesh'] = 'hair'
    P.close(); return o

def linearless(path, bright=1.): return srgb(np.clip(linear(read(path)) * bright, 0, 1))
def font(name): return sorted(glob.glob(f'{FONT}/node_modules/@fontsource/{name.split("-*")[0]}/files/{name}-normal*.woff2'))
LATIN, JP, BRUSH = font('noto-sans-jp-*-900'), font('noto-sans-jp-*-700'), font('yuji-boku-*-400')

def passer(S):
    h = Human(S, gender=0, age=26, muscle=.45, weight=.40, height=.52, race={'asian': .9, 'caucasian': .1}, seed=11, shape={'eyes/l-eye-scale-incr': .15, 'eyes/r-eye-scale-incr': .15, 'expression/units/asian/eye-left-closure': .16, 'expression/units/asian/eye-right-closure': .16}); o = Person(h, 'passer'); b = o.body; J = b.bone; e = h.wear('eyes_high-poly')['p'].mean(0)
    skin(o, 'young_asian_female', tone=(.92, .90, .90)); head(o, h, J('neck_01')[0][1] - .05); features(o, h, 'darkbrown', 'eyebrow006', 'eyelashes02', 'bob01', (.013, .011, .012))
    rain_on(o, 'coat', (.33, .31, .27), .28); cloth(o, 'cloth', 'weave', .30, (1., 0.), (.10, .10, .115), 1., 512)
    p, f, top = coat(o, .50, .07, .020, collar=(.026, .042)); near = surface(p, f); p2, f2 = p, f
    for l in W.rims(f): p2, f2 = W.hem(p2, f2, l, .02, .003)
    lay(o, 'coat', p2, f2, most=42000); legs(o, 'cloth', (1, 1, 1), 8000, .37)
    P = Plates(o, 'trim', read(f'{ART}/plastic_s.webp')[..., 1], 1024, rain=.8, wear=0.); lo, hi = V(0, J('pelvis')[0][1] - .46, 0), V(0, J('neck_01')[0][1] + .005, 0); body = dict(color=(.30, .28, .24), rough=.30)
    def placket(d): d.groove([(.12, 0), (.12, 1)], .8, .6).groove([(.88, 0), (.88, 1)], .8, .6); [d.lift(d.ring(.5, y, 6.5), 1.8, .4, (.10, .10, .10), .3, .7) for y in np.linspace(.08, .92, 8)]
    P.put(W.plate(b, [], hi, lo, (0, 0, 1), (11, 11), (.10, .97), .004, .004, (7, 60), 0., 1.0, near=near), 'placket', placket, base=body)
    def flap(d): d.groove([(.06, .12), (.94, .12), (.94, .90), (.06, .90)], .8, .6, True).lift(d.ring(.5, .74, 6.5), 1.8, .4, (.10, .10, .10), .3, .7)
    for k in (1, -1): y = J('pelvis')[0][1] - .06; P.put(W.plate(b, [], V(0, y + .05, 0), V(0, y - .05, 0), V(k * .75, 0, 1), (22, 22), (0, .8), .005, .004, (12, 8), .12, 1.0, near=near), 'flap', flap, base=body, w='pelvis')
    face = b.hull(['head', 'neck_01']); chin = J('head')[0][1]
    def mask(d): [d.groove([(.16, y), (.84, y)], 2.2, 1.3) for y in (.32, .47, .62)]; d.groove([(.03, .06), (.97, .06), (.97, .94), (.03, .94)], 1., .7, True); d.write('静', JP, .22, .80, 11, (.30, .30, .30))
    P.put(W.plate(b, ['head'], V(0, e[1] - .012, e[2] - .058), V(0, e[1] - .118, e[2] - .062), (0, 0, 1), (60, 60), (.06, .98), .0035, .002, (30, 24), .10, 1.8, near=face, taper=(.86, .80), lift=lambda u, v: .004 * (1 - u * u) + .016 * np.exp(-(u / .22) ** 2 - ((v - .14) / .30) ** 2)), 'mask', mask, base=dict(color=(.020, .020, .022), rough=.75), w='head', rain=0)
    P.close(); o.material('boots', color=linearless(f'{ARA}/textures/outfit_shoes03.jpg', 1.4), rough=.34, metal=0.); proxy(o, h, 'shoes_shoes03', 'boots'); return o

def shirt(o, name, color, ease=.010, along=.05, round_=.05, neck=.028, cuff=.95, tail=.10, collar=(.030, .034), seed=4, most=16000, levels=2, near=None):
    """A shirt or jacket: a short coat without a flare."""
    p, f, top = coat(o, tail, .0, ease, along, round_, hem=.04, collar=collar, cuff=cuff, seed=seed, levels=levels, steps=60); p2, f2 = p, f
    for l in W.rims(f): p2, f2 = W.hem(p2, f2, l, .012, .002)
    return p2, f2, lambda q: lay(o, name, q, f2, color, most)
def pants(o, name, color=(1, 1, 1), most=16000, top=.03, along=.07, round_=.05, seed=6, ankle=.93, levels=2, over=None):
    """The lower half of a suit, up to the belt."""
    p, f = suit(o, ease=.010, along=along, round_=round_, ankle=ankle, seed=seed, levels=levels)
    if over: p = W.under(p, f, *over, gap=.012, reach=.09)
    y = o.body.bone('pelvis')[0][1] + top; f = [q for q in f if max(p[v][1] for v in q) < y and all(abs(p[v][0]) < .30 for v in q)]; used = np.unique(np.concatenate([np.array(q) for q in f])); at = np.full(len(p), -1); at[used] = np.arange(len(used)); lay(o, name, p[used], [[at[v] for v in q] for q in f], color, most)
def shoes(o, h, kind, bright=1., rough=.35): o.material('boots', color=linearless(f'{ARA}/textures/outfit_shoes{kind}.jpg', bright), rough=rough, metal=0.); proxy(o, h, f'shoes_shoes{kind}', 'boots')
def soft_plate(color, rough=.8, **k): return dict(color=color, rough=rough)

def cook(S):
    """The old hand behind the counter: rolled sleeves, a wet apron, a cloth round the head."""
    h = Human(S, gender=1, age=66, muscle=.50, weight=.66, height=.50, race={'asian': 1.}, seed=21, shape={'head/head-age-incr': .35, 'nose/nose-width1-incr': .3, 'cheek/l-cheek-volume-incr': .3, 'cheek/r-cheek-volume-incr': .25}); o = Person(h, 'cook'); b = o.body; J = b.bone; e = h.wear('eyes_high-poly')['p'].mean(0)
    skin(o, 'old_asian_male', tone=(.74, .76, .78), rough=.50); head(o, h, J('neck_01')[0][1] - .09); arms_bare(o, h, .10); features(o, h, 'darkbrown', 'eyebrow011', 'eyelashes01', 'short04', (.10, .10, .10)); cloth(o, 'cloth', 'weave', .30, (1., 0.), (1, 1, 1), 1., 512); cloth(o, 'canvas', 'canvas', .30, (1., 0.), (1, 1, 1), 1., 512)
    p, f, put_on = shirt(o, 'cloth', (.42, .41, .38), cuff=.12, along=.09, round_=.08, collar=(.006, 0)); pants(o, 'canvas', (.05, .052, .06)); near = surface(p, f); shoes(o, h, '04')
    P = Plates(o, 'trim', read(f'{ART}/canvas_s.webp')[..., 1], 1024, rain=0, wear=0., under=(.1, .1, .1)); y = J('pelvis')[0][1]; navy = dict(color=(.018, .026, .050), rough=.85)
    def apron(d): d.groove([(.03, .02), (.97, .02), (.97, .98), (.03, .98)], 1., .7, True).groove([(.28, .40), (.72, .40), (.72, .66), (.28, .66)], 1., .8, True); d.write('夜光', BRUSH, .5, .20, 60, (.42, .40, .36)); d.rough *= .8
    P.put(W.plate(b, ['pelvis', 'spine_01', 'spine_02', 'thigh_l', 'thigh_r'], V(0, y + .30, 0), V(0, y - .42, .03), (0, 0, 1), (70, 70), (0, 1), .040, .003, (30, 34), .05, 3.4, taper=(.72, 1.), lift=lambda u, v: .010 * np.sin(u * 7) * v ** 1.5 + .012 * v), 'apron', apron, base=navy)
    P.put(W.plate(b, ['pelvis', 'spine_01', 'spine_02'], V(0, y + .13, 0), V(0, y + .08, 0), (0, 0, 1), (179.5, 179.5), (0, 1), .046, .003, (60, 5), 0., 2.), 'tie', lambda d: d.groove([(0, .5), (1, .5)], 1, .5), base=navy)
    P.put(W.dome(V(0, e[1] + .020, J('head')[0][2] + .020), (.088, .12, .108), (-179.5, 179.5), (17, 40), (60, 9), .004, .003, corner=0., shape=lambda a, q: .0035 * np.sin(np.radians(a * 5) + q * .4)), 'band', lambda d: [d.groove([(0, y0), (1, y0 + .1)], 2., 1.) for y0 in (.25, .5, .72)] and d.write('夜', BRUSH, .5, .5, 24, (.35, .02, .02)), base=dict(color=(.40, .39, .36), rough=.9), w='head')
    put_on(P.tuck(p, f, reach=.07)); P.close(); return o

def clerk(S):
    """An office worker on the way home: suit, tie, wet shoulders, glasses."""
    h = Human(S, gender=1, age=39, muscle=.45, weight=.44, height=.60, race={'african': .85, 'caucasian': .15}, seed=33); o = Person(h, 'clerk'); b = o.body; J = b.bone; e = h.wear('eyes_high-poly')['p']; e0 = e.mean(0)
    skin(o, 'young_african_male', tone=(.80, .78, .80), rough=.38); head(o, h, J('neck_01')[0][1] - .09); features(o, h, 'darkbrown', 'eyebrow009', 'eyelashes01', 'culturalibre_hair_02', (.012, .010, .010)); cloth(o, 'cloth', 'weave', .22, (1., 0.), (1, 1, 1), .8, 512); shoes(o, h, '04', 1.2, .25)
    p, f, top = coat(o, .13, .006, .016, .05, .035, hem=.03, collar=(.002, 0), cuff=.97, seed=8, neck=(-.004, -.50)); near = surface(p, f)
    # Open in front, where the shirt shows.
    f = without(p, f, J('neck_01')[0], lambda m: (m[:, 1] > -.10) & (np.abs(m[:, 0]) < .045) & (m[:, 2] > 0)); p2, f2 = p, f
    for l in W.rims(f): p2, f2 = W.hem(p2, f2, l, .015, .003)
    o.materials['cloth']['both'] = True; lay(o, 'cloth', p2, f2, (.040, .043, .055), 26000); pants(o, 'cloth', (.040, .043, .055), along=.05, round_=.04, over=(p, f))
    P = Plates(o, 'trim', read(f'{ART}/weave_s.webp')[..., 1], 1024, rain=0, wear=0., under=(.1, .1, .1)); y0, y1 = J('pelvis')[0][1], J('neck_01')[0][1]; wool, white = dict(color=(.040, .043, .055), rough=.8), dict(color=(.50, .50, .52), rough=.7)
    # The open front: a white wedge of shirt, a tie, and lapels that lie on it.
    top_y, low_y = y1 + .002, y0 + .20
    def on(points, name, draw, base, off, wide=(12, 24)):
        """A flat piece of cloth laid on the front, between two lines of points."""
        l, r = (np.array(q, float) for q in points); v = np.linspace(0, 1, wide[1]); u = np.linspace(0, 1, wide[0]); q = np.stack([[(1 - a) * np.array([np.interp(t, np.linspace(0, 1, len(l)), l[:, k]) for k in (0, 1)]) + a * np.array([np.interp(t, np.linspace(0, 1, len(r)), r[:, k]) for k in (0, 1)]) for a in u] for t in v]); z = np.zeros(q.shape[:2])
        for i in np.ndindex(z.shape): hit = near.ray_cast(W.Vector(W.B(V(*q[i], .6))), W.Vector(W.B(V(0, 0, -1))), 1.); z[i] = Y1(hit[0])[2] if hit[0] is not None else 0
        z = W.gaussian_filter(np.where(z == 0, np.median(z[z > 0]), z), 1.2, mode='nearest') + off; P.put(W.rim(np.dstack([q, z]), np.array([0, 0, 1.]), .003), name, draw, base=base)
    m = low_y; on([[(-.052, top_y - .004), (-.045, (top_y + m) / 2), (-.004, m)], [(.052, top_y - .004), (.045, (top_y + m) / 2), (.004, m)]], 'shirt', lambda d: d.groove([(.44, 0), (.44, 1)], .8, .5).groove([(.56, 0), (.56, 1)], .8, .5), white, .003)
    on([[(-.016, top_y - .012), (-.020, top_y - .035), (-.030, m + .06), (-.012, m)], [(.016, top_y - .012), (.020, top_y - .035), (.030, m + .06), (.012, m)]], 'tie', lambda d: [d.paint([(0, t), (1, t + .05), (1, t + .062), (0, t + .012)], (.25, .20, .12)) for t in np.linspace(0, .95, 14)] and d.groove([(0, .085), (1, .085)], 2., 1.5), dict(color=(.16, .012, .022), rough=.5), .009, (8, 24))
    for k in (1, -1): on([[(k * .050, top_y), (k * .046, top_y - .10), (k * .004, m - .01)][::1], [(k * .085, top_y - .01), (k * .118, top_y - .12), (k * .008, m - .012)]][::k], f'lapel {k}', lambda d: d.groove([(.0, .30), (1., .36)], 1.6, 1.6).groove([(.06, 0), (.06, 1)], .7, .5), wool, .010)
    P.put(W.plate(b, ['neck_01', 'head', 'spine_03'], V(0, y1 + .060, J('neck_01')[0][2] + .010), V(0, y1 - .020, J('neck_01')[0][2] + .004), (0, 0, 1), (178, 178), (0, 1), .007, .003, (40, 6), 0., 1.6, least=.055), 'neckband', lambda d: d.groove([(0, .8), (1, .8)], .8, .6), base=white, w='neck_01')
    c = J('neck_01')[0][2]; q = W.plate(b, ['neck_01', 'head', 'spine_03'], V(0, y1 + .050, c - .004), V(0, y1 - .030, c - .010), (0, 0, -1), (128, 128), (0, 1), .016, .004, (44, 10), 0., 1.6, least=.062)
    v = np.linspace(0, 1, q.shape[0])[:, None, None]; q = q + unit((q - V(0, 0, c - .008)) * [1, 0, 1]) * .034 * v ** 1.6; P.put(q, 'collar', lambda d: d.groove([(0, .90), (1, .90)], .7, .5), base=wool, w='spine_03')
    for i in range(2): on([[(.010, m - .03 - i * .10), (.010, m - .046 - i * .10)], [(.026, m - .03 - i * .10), (.026, m - .046 - i * .10)]], 'button', lambda d: d.lift(d.ring(.5, .5, 6), 1., .4), dict(color=(.02, .02, .02), rough=.4), .004, (6, 6))
    glasses(o, h, (.02, .02, .022)); P.close(); return o
Y1 = lambda v: V(v[0], v[2], -v[1])
def glasses(o, h, color, r=.021, tall=.8):
    """Thin frames in front of the eyes."""
    q = h.wear('eyes_high-poly')['p']; o.material('frame', tint=color, rough=.3, metal=.6); l, m = q[q[:, 0] > 0], q[q[:, 0] < 0]; ends = []
    for s, side in ((1, l), (-1, m)):
        c = side.mean(0) * [1, 1, 0] + [s * .002, -.003, side[:, 2].max() + .013]; a = np.linspace(0, 2 * np.pi, 29); ring = np.stack([c[0] + np.cos(a) * r * (1 + .10 * np.cos(2 * a)), c[1] + np.sin(a) * r * tall, c[2] - np.abs(np.cos(a) * r * (np.cos(a) * s > 0)) * .28], -1)
        for u, v in zip(ring, ring[1:]): p, t, uv = W.rod(u - (v - u) * .2, v + (v - u) * .2, .0011, 6); o.add('frame', p, t, uv, 'head')
        ends.append(c - [s * r, 0, 0]); ear = V(s * (abs(c[0]) + r + .024), c[1] + .004, c[2] - .095); p, t, uv = W.rod(c + [s * r * 1.05, .005, -.005], ear, .0012, 6); o.add('frame', p, t, uv, 'head')
    p, t, uv = W.rod(ends[0], ends[1], .0012, 6); o.add('frame', p, t, uv, 'head')
def arms_bare(o, h, start):
    """Forearms from just below the elbow, for rolled sleeves. The skin's picture has no arms, so they take a plain part of the neck."""
    f, ft = h.part('body'); J = o.body.bone; T = []
    for s in 'lr':
        a = J('lowerarm_' + s); d = unit(a[1] - a[0]); who = np.isin(o.body.who[f], [h.names.index(n) for n in ('lowerarm_' + s, 'upperarm_' + s, *arms_of(h, s))]).all(1); t = ((h.P[f] - a[0]) @ d) / np.linalg.norm(a[1] - a[0]); T.append(f[who & (t.max(1) > start - .15) & (t.min(1) < .80)])
    f = np.concatenate(T); used, back = np.unique(f, return_inverse=True); p = h.P[used]; g = back.reshape(f.shape); vi, t, uv = W.cloth_uv(p, g); o.add('skin', p[vi], t, np.c_[.30 + np.mod(uv[:, 0], .16) , .86 + np.mod(uv[:, 1], .06)], h.W[used][vi])

def courier(S):
    """Fast, young, and listening to something: a padded vest with a hood, earphones, cropped hair with one bleached side."""
    h = Human(S, gender=.62, age=21, muscle=.55, weight=.42, height=.56, race={'caucasian': .55, 'asian': .45}, seed=44, shape={'expression/units/asian/mouth-corner-puller': .15}); o = Person(h, 'courier'); b = o.body; J = b.bone; e = h.wear('eyes_high-poly')['p'].mean(0)
    skin(o, 'young_caucasian_male2', tone=(.92, .88, .86)); head(o, h, J('neck_01')[0][1] - .09); features(o, h, 'grey', 'eyebrow008', 'eyelashes02', 'bob02', (.42, .40, .36)); cloth(o, 'cloth', 'canvas', .26, (1., 0.), (1, 1, 1), 1., 512); rain_on(o, 'shell', (1, 1, 1), .30, .36, 512); shoes(o, h, '05', .75, .5)
    q, g = suit(o, ease=.012, along=.10, round_=.08, seed=9); p, f, top = coat(o, .13, -.01, .034, .12, .07, hem=-.02, collar=(.050, .070), cuff=.02, bend=.5, seed=12)
    arm = [b.names.index('lowerarm_l'), b.names.index('lowerarm_r'), b.names.index('upperarm_l'), b.names.index('upperarm_r')]; near = surface(p, f)
    # Padded: seams pull it in every 9 cm.
    n = W.normals(p, W.tris(f)); w = b.weights(p); trunk = 1 - w[:, arm].sum(1); puff = np.abs(np.sin((p[:, 1] - .02 * np.abs(p[:, 0])) / .085 * np.pi)) ** .55; n *= np.sign((n * (p - p.mean(0)) * [1, 0, 1]).sum(1).mean()); p = p + n * ((puff - .75) * .018 * np.clip(trunk * 2, 0, 1))[:, None]; p2, f2 = p, f
    for l in W.rims(f): p2, f2 = W.hem(p2, f2, l, .03, .012, snug=.68 if abs(p[l][:, 0].mean()) > .2 else 1.)
    # A ribbed band holds each sleeve above the elbow, and hides where the padding ends.
    for l in W.rims(f):
        c = p[l]; m = c.mean(0)
        if abs(m[0]) < .2: continue
        s = 'l' if m[0] > 0 else 'r'; axis = np.linalg.svd(c - m)[2][2]; axis = axis * np.sign(axis @ (J('upperarm_' + s)[1] - J('upperarm_' + s)[0])); u = unit(np.cross(axis, [0, 0, 1.])); v = np.cross(axis, u); th = np.linspace(0, 2 * np.pi, 97); off = c - m; R = np.median(np.hypot(off @ u, off @ v)) * .90; k = np.linspace(0, 2 * np.pi, 15)
        rad = R + .009 * np.sin(k)[:, None] + .0016 * np.sign(np.sin(th * 48))[None] * (np.sin(k)[:, None] > .1); q0 = m + axis * .010 + axis * (.036 * np.cos(k))[:, None, None] + rad[..., None] * (np.cos(th)[None, :, None] * u + np.sin(th)[None, :, None] * v); i = np.arange(15 * 97).reshape(15, 97); z = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); t = np.concatenate([z[:, [0, 1, 2]], z[:, [0, 2, 3]]]); fn = W.normals(q0.reshape(-1, 3), t); t = t if (fn[3 * 97 + 5] * (q0[3, 5] - m)).sum() > 0 else t[:, ::-1]
        o.add('cloth', q0.reshape(-1, 3), t, np.stack(np.broadcast_arrays(th[None] * R / .26, k[:, None] * .1), -1).reshape(-1, 2), None, (.028, .029, .032), only=['upperarm_' + s, 'lowerarm_' + s])
    lay(o, 'shell', p2, f2, (.33, .075, .010), 28000); lay(o, 'cloth', W.under(q, g, p, f, .010), g, (.050, .054, .058), 24000); near = surface(p2, f2)
    P = Plates(o, 'trim', read(f'{ART}/plastic_s.webp')[..., 1], 1024, rain=.5, wear=.5); lo, hi = J('pelvis')[0][1] - .10, J('neck_01')[0][1] + .01; black = dict(color=(.025, .025, .028), rough=.55)
    def zipper(d): d.groove([(.5, 0), (.5, 1)], 1.2, 1.2); [d.lift([(.40, t), (.60, t), (.60, t + .004), (.40, t + .004)], .9, .15, (.35, .35, .36), .35, .9) for t in np.linspace(.01, .985, 110)]
    P.put(W.plate(b, [], V(0, hi, 0), V(0, lo, 0), (0, 0, 1), (6, 6), (.02, .98), .002, .003, (6, 50), 0., 1., near=near), 'zip', zipper, base=black, rain=.2)
    trunk_b = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r', 'upperarm_l', 'upperarm_r']
    P.put(W.plate(b, [], V(0, J('spine_03')[0][1] + .16, 0), V(0, J('spine_03')[0][1] + .06, 0), (0, 0, -1), (42, 42), (0, 1), .004, .003, (20, 8), .06, 1.4, near=near), 'back mark', lambda d: d.write('走', JP, .22, .5, 74, (.02, .02, .02)).write('RUN 24', LATIN, .64, .5, 44, (.02, .02, .02)), base=dict(color=(.55, .54, .50), rough=.35))
    def bag(d): d.lift(d.box(.06, .06, .94, .60, 14), 3., 1.).groove([(.06, .64), (.94, .64)], 2., 2.).lift(d.box(.42, .56, .58, .72, 5), 2.4, .5, (.3, .3, .31), .3, .8).write('RUN', LATIN, .5, .33, 30, (.55, .54, .50))
    y = J('pelvis')[0][1] + .02; hip = near.ray_cast(W.Vector(W.B(V(0, y, 0))), W.Vector(W.B(unit(V(-1, 0, -.15)))), .5)[3] or .2; P.put(W.block(V(-hip - .004, y - .06, -.03), V(.15, 0, 1), (0, 1, 0), (.25, .19, .07), (14, 12), .10, .012), 'bag', bag, base=black, w='pelvis')
    ear = V(.074, e[1] - .012, J('head')[0][2] + .012)
    for k in (1, -1): P.put(W.block(ear * [k, 1, 1], V(0, 0, -k), (0, 1, 0), (.052, .062, .020), (10, 10), .34, .004), 'phone', lambda d: d.lift(d.ring(.5, .5, 17), 1.6, .5).lift(d.ring(.5, .5, 8), 1., .4, (.5, .1, .01)), base=black, w='head')
    P.close(); return o

def officer(S):
    """The one in charge: a long coat over armor, and a helmet that comes off a tired face."""
    return guard(S, chief=True)

def umbrella(S):
    """Clear vinyl with rain on it. It stands at the hand that holds it."""
    h = Human(S); o = Person(h, 'umbrella'); rain_on(o, 'vinyl', (.80, .88, .92, .20), .10, .40, drops=1.6); o.materials['vinyl'] |= dict(blend=True, both=True); o.material('steel', tint=(.30, .31, .33), rough=.3, metal=1.); o.material('handle', tint=(.02, .02, .022), rough=.35)
    R, deep, top, n = .56, .27, .78, 8; a = np.linspace(0, 2 * np.pi, n * 10 + 1); s = np.linspace(.012, 1, 15); A, K = np.meshgrid(a, s); between = np.abs(np.sin(A * n / 2)); r = R * np.sin(K * 1.32) / np.sin(1.32) * (1 - .055 * between ** 1.5 * K ** 3); y = top - deep * (1 - np.cos(K * 1.32)) / (1 - np.cos(1.32)) - .018 * between * K ** 1.5 * (1 - K * .4)
    p = np.stack([np.cos(A) * r, y, np.sin(A) * r], -1); i = np.arange(A.size).reshape(A.shape); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); o.add('vinyl', p.reshape(-1, 3), np.concatenate([q[:, [0, 2, 1]], q[:, [0, 3, 2]]]), np.stack([A * R * .8, K * R * 1.2], -1).reshape(-1, 2) / .40, 'pelvis')
    def rod(m, a, b, r, k=8, **q): p, t, uv = W.rod(a, b, r, k, **q); o.add(m, p, t, uv, 'pelvis')
    for j in range(n):
        t = j / n * 2 * np.pi; d = V(np.cos(t), 0, np.sin(t)); line = [d * (R * np.sin(k * 1.32) / np.sin(1.32)) + V(0, top - .004 - deep * (1 - np.cos(k * 1.32)) / (1 - np.cos(1.32)), 0) for k in np.linspace(.02, 1.0, 9)]
        for a0, b0 in zip(line, line[1:]): rod('steel', a0, b0, .0016, 5)
        rod('steel', V(0, top - .20, 0), line[4], .0014, 5); rod('handle', line[-1], line[-1] + (line[-1] - line[-2]) * .12, .0032, 6)
    rod('steel', V(0, .06, 0), V(0, top + .05, 0), .0048, 10); rod('handle', V(0, top + .04, 0), V(0, top + .075, 0), .006, 8, r2=.004); rod('handle', V(0, top - .215, 0), V(0, top - .185, 0), .011, 12); rod('handle', V(0, -.02, 0), V(0, .07, 0), .012, 14)
    bend = [V(.035 - .035 * np.cos(t), -.02 - .035 * np.sin(t), 0) for t in np.linspace(0, np.pi, 11)]
    for a0, b0 in zip(bend, bend[1:]): rod('handle', a0 - (b0 - a0) * .4, b0 + (b0 - a0) * .4, .0118, 12)
    o.rigid = True; return o

KINDS = {'umbrella': umbrella, 'cook': cook, 'clerk': clerk, 'courier': courier, 'officer': officer, 'guard': guard, 'passer': passer}
if __name__ == '__main__':
    t0 = time.time(); S = Source(ARA, MPFB); os.makedirs(OUT, exist_ok=True)
    for who in sys.argv[4:]:
        bpy.ops.wm.read_factory_settings(use_empty=True); o = KINDS[who](S); print(f'{who} built after {time.time() - t0:.0f} s', flush=True); rigid = getattr(o, 'rigid', False); rigid or o.shade(); o.write(f'{OUT}/{who}.glb', rigid); rigid or far(o).write(f'{OUT}/{who}-far.glb'); print(f'{who} written after {time.time() - t0:.0f} s', flush=True)
