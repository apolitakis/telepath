"""The face on the big screen: an android whose mask is a measured head in porcelain, with stacked white leaves where the back of a skull would be.
Cycles films it, and every frame comes with how far each point moves to the next, so the game can play it smoothly from few pictures.

    python tools/screen/android.py <ara3d-data/package/assets> <anny/data/mpfb2> try 0 12      two frames as pictures in out/screen
    python tools/screen/android.py <ara3d-data/package/assets> <anny/data/mpfb2> film          all of them, goes on where it stopped

Afterwards tools/screen/pack.py makes the files in public/screen."""
import os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, HERE + '/../scan']
import numpy as np, bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
import solids as S
from human import Human, Source
from times import FRAMES, flow_name, moment, name
ARA, MPFB, WHAT = sys.argv[1:4]; SIDE = int(os.environ.get('SIDE', 768)); SAMPLES = int(os.environ.get('SAMPLES', 72)); OUT = os.path.join(HERE, '../../out/screen'); os.makedirs(OUT, exist_ok=True)
V = lambda *a: np.array(a, float); MM = .001; B = lambda p: np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1)
def soft(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# ---------- the head, and the same head with other expressions ----------
src = Source(ARA, MPFB); X = 'expression/units/caucasian/'
CALM = {'eyes/l-eye-scale-incr': .30, 'eyes/r-eye-scale-incr': .30, 'mouth/mouth-lowerlip-volume-incr': .06, 'mouth/mouth-upperlip-volume-incr': .12, 'cheek/l-cheek-bones-incr': .45, 'cheek/r-cheek-bones-incr': .45, 'nose/nose-scale-horiz-decr': .35, 'nose/nose-point-up': .2, 'neck/neck-scale-horiz-decr': .5, 'mouth/mouth-scale-vert-decr': .15, 'head/head-oval': .35}
def head(**more): return Human(src, gender=0, age=24, muscle=.45, weight=.40, height=.5, race={'asian': .45, 'african': .2, 'caucasian': .35}, seed=61, uneven=.12, shape=CALM | {k.replace('__', '/'): v for k, v in more.items()})
def unit_(**k): return head(**{X + n.replace('_', '-'): v for n, v in k.items()})
LOOKS = {'calm': head(), 'shut': unit_(eye_left_closure=1., eye_right_closure=1.), 'smile': unit_(mouth_corner_puller=.7, eye_left_slit=.25, eye_right_slit=.25), 'lift': unit_(eyebrows_left_up=.6, eyebrows_right_up=.6, eye_left_opened_up=.35, eye_right_opened_up=.35)}
for k, h_ in LOOKS.items(): print(k, 'lacks', h_.missing) if h_.missing else None
h = LOOKS['calm']; body, _ = h.part('body'); body = body[h.P[body][:, :, 1].min(1) > 1.12]
used, flat = np.unique(body, return_inverse=True); quads = flat.reshape(-1, 4); M = None
for _ in range(int(os.environ.get('FINE', 3))): quads, m = S.finer(quads, len(used) if M is None else M.shape[0]); M = m if M is None else (m @ M).tocsr()
t = S.tris(quads); rest = M @ h.P[used]; low = BVHTree.FromPolygons(rest.tolist(), t.tolist())
def snap(p): return np.array([low.find_nearest(Vector(x))[0][:] for x in p])
def ray(at, way):
    hit = low.ray_cast(Vector(at), Vector(way)); return np.nan if hit[0] is None else hit[3]

# ---------- seams: lines on the skin, in meters ----------
def line(points, closed=False, step=.05 * MM):
    """A smooth line through a few points, laid on the skin."""
    p = np.array(points, float); n = len(p); idx = (lambda i: p[i % n]) if closed else (lambda i: p[min(max(i, 0), n - 1)]); out = []
    for i in range(n if closed else n - 1):
        a, b, c, d = idx(i - 1), idx(i), idx(i + 1), idx(i + 2); s = np.linspace(0, 1, 40, False)[:, None]; out.append(.5 * (2 * b + (c - a) * s + (2 * a - 5 * b + 4 * c - d) * s ** 2 + (3 * b - a - 3 * c + d) * s ** 3))
    q = snap(np.concatenate(out + ([] if closed else [p[-1:]])))
    for _ in range(3): q = snap((np.roll(q, 1, 0) + np.roll(q, -1, 0) + 2 * q) / 4 if closed else np.r_[q[:1], (q[:-2] + q[2:] + 2 * q[1:-1]) / 4, q[-1:]])
    if closed: q = np.r_[q, q[:1]]
    l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; s = np.arange(0, l[-1], step); return np.stack([np.interp(s, l, q[:, k]) for k in range(3)], 1)
class Seam:
    def __init__(self, p): self.p = p; self.tree = cKDTree(p); n = np.array([low.find_nearest(Vector(x))[1][:] for x in p[::20]]); self.n = np.repeat(n, 20, 0)[:len(p)]; self.across = S.unit(np.cross(S.unit(np.gradient(p, axis=0)), self.n))
    def far(self, x): return np.minimum(self.tree.query(x, distance_upper_bound=.006, workers=-1)[0], .006)
    def signed(self, x):
        d, i = self.tree.query(x, distance_upper_bound=.006, workers=-1); ok = np.isfinite(d); i = np.where(ok, i, 0); return np.where(ok & (((x - self.p[i]) * self.across[i]).sum(1) < 0), -d, np.where(ok, d, .006))
flip = V(-1, 1, 1)
RIM = [(0, 1.513, .114), (.030, 1.510, .108), (.052, 1.494, .091), (.064, 1.468, .073), (.068, 1.440, .0690), (.069, 1.415, .0675), (.066, 1.390, .0660), (.056, 1.366, .068), (.038, 1.350, .084), (.018, 1.3425, .096)]
rim = Seam(line(RIM + [(0, 1.341, .099)] + [tuple(V(*p) * flip) for p in RIM[:0:-1]], True))
half = [[(.0625, 1.4605, .078), (.056, 1.437, .096), (.044, 1.4205, .113), (.0335, 1.404, .121), (.0325, 1.384, .117), (.036, 1.366, .104), (.0375, 1.351, .086)], [(0, 1.3625, .131), (.012, 1.3615, .128), (.021, 1.356, .117), (.0245, 1.347, .100)]]
fine = [Seam(line([tuple(V(*p) * f) for p in c])) for c in half for f in (V(1, 1, 1), flip)] + [Seam(line([tuple(V(*p) * flip) for p in ((.0585, 1.481, .083), (.046, 1.4835, .106), (.026, 1.4795, .123))] + [(0, 1.474, .1315)] + [(.026, 1.4795, .123), (.046, 1.4835, .106), (.0585, 1.481, .083)]))]

def cut(level, d):
    global t, rest, M
    n = len(rest); t, m = S.cut(t, d, level); M = (m @ M).tocsr(); rest = m @ rest; return n
# The mask is what lies inside the rim.
d, i = rim.tree.query(rest, workers=-1); n = cut(0., np.where(((rest - rim.p[i]) * rim.across[i]).sum(1) < 0, -d, d)); edge = np.arange(len(rest)) >= n; e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); owner = np.tile(np.arange(len(t)), 3); ok = ~edge[e].all(1); e, owner = e[ok], owner[ok]; o = np.lexsort(e.T); e, owner = e[o], owner[o]; same = (e[1:] == e[:-1]).all(1)
group = connected_components(coo_matrix((np.ones(same.sum()), (owner[:-1][same], owner[1:][same])), (len(t), len(t))))[1]; c_ = rest[t].mean(1); nose = np.argmax(c_[:, 2] - 9 * (c_[:, 1] < 1.38)); t = t[group == group[nose]]
keep, flat = np.unique(t, return_inverse=True); t = flat.reshape(-1, 3); M = M[keep]; rest = rest[keep]; print('mask', len(t), rest.min(0), rest.max(0), flush=True)
for lv in (.3, .8, 1.5): cut(lv * MM, rim.far(rest))
for s in fine:
    for lv in (-.75, -.42, -.2, 0, .2, .42, .75): cut(lv * MM, s.signed(rest))
def round_(d, r, deep): return -np.where(d < r, r - np.sqrt(np.maximum(r * r - (r - np.minimum(d, r)) ** 2, 0)), 0) - np.where(d < .02 * MM, deep, 0)
at_rim = rim.far(rest); at_fine = np.min([s.far(rest) for s in fine], 0)
press = round_(at_rim, 1.5 * MM, 3.2 * MM) - .85 * MM * (1 - soft(.16 * MM, .44 * MM, at_fine)) - .12 * MM * (1 - soft(.42 * MM, .9 * MM, at_fine))
def touched(name): a = np.zeros(len(h.P)); i, v = src.target(name); a[i] = np.linalg.norm(v, axis=1); return M @ (a / a.max())[used]
lips = np.maximum(touched('mouth/mouth-lowerlip-volume-incr'), touched('mouth/mouth-upperlip-volume-incr'))
lash = {k: x.wear('eyelashes_eyelashes02') for k, x in LOOKS.items()}; lash_tree = cKDTree(lash['calm']['p'])
for k_, x_ in lash.items(): a_ = M @ LOOKS[k_].P[used]; near_ = a_[cKDTree(a_).query(x_['p'])[1]]; x_['p'] = near_ + (x_['p'] - near_) * .62
liner = 1 - soft(.4 * MM, 2.6 * MM, lash_tree.query(rest)[0]); skin = {k: M @ x.P[used] for k, x in LOOKS.items()}

# ---------- everything that isn't the mask: leaves, band, hubs, neck, collar, eyes ----------
bpy.ops.wm.read_factory_settings(use_empty=True); scene = bpy.context.scene; PARTS = []
def material(name, color=(.8, .8, .8), rough=.4, metal=0., coat=0., glow=None, much=0., sub=0., **k):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; i = b.inputs; i['Base Color'].default_value = (*color, 1); i['Roughness'].default_value = rough; i['Metallic'].default_value = metal; i['Coat Weight'].default_value = coat; i['Coat Roughness'].default_value = k.get('coat_rough', .06)
    if glow: i['Emission Color'].default_value = (*glow, 1); i['Emission Strength'].default_value = much
    if sub: i['Subsurface Weight'].default_value = sub; i['Subsurface Radius'].default_value = (1., .55, .42); i['Subsurface Scale'].default_value = 3 * MM
    return m
def obj(name, p, f, mat, smooth=True, colors=None, bind=None, bevel=0.):
    """bind: 'head' or ('eye', side): what it turns with. The mask has its own expressions."""
    p = np.asarray(p, float); f = np.asarray(f); me = bpy.data.meshes.new(name); me.vertices.add(len(p)); me.vertices.foreach_set('co', B(p).astype(np.float32).ravel()); k = f.shape[1]; me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.astype(np.int32).ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(len(f), dtype=np.int32) * k); me.polygons.foreach_set('use_smooth', np.full(len(f), smooth)); me.update(calc_edges=True); me.materials.append(mat)
    for n, a in (colors or {}).items(): x = me.attributes.new(n, 'FLOAT_COLOR' if np.ndim(a) == 2 else 'FLOAT', 'POINT'); x.data.foreach_set('color' if np.ndim(a) == 2 else 'value', np.asarray(a, np.float32).ravel())
    me.attributes.new('flow', 'FLOAT_VECTOR', 'POINT'); o = bpy.data.objects.new(name, me); scene.collection.objects.link(o); PARTS.append(dict(o=o, p=p, bind=bind, name=name)); return o
def both(call):
    for side in (1, -1): call(side)
def mirrored(p, f, side): return (p, f) if side > 0 else (p * flip, f[:, ::-1])

PORCELAIN = material('porcelain', (.80, .775, .76), .34, coat=.55, sub=.18, coat_rough=.10); SHELL = material('shell', (.78, .775, .785), .30, coat=.6); DARK = material('dark', (.016, .017, .021), .32, metal=.0, coat=.4); STEEL = material('steel', (.42, .43, .46), .24, metal=1.); RUBBER = material('rubber', (.022, .022, .026), .48, coat=.15)
AMBER = material('amber', (.02, .01, .005), .5, glow=(1., .27, .045), much=9.); LEAF = material('leaf', (.60, .59, .62), .24, coat=.6); COPPER = material('copper', (.70, .32, .17), .28, metal=1.)

# The leaves: cuts through the skull, one behind the other, leaning as the rim does.
mid = V(0, 1.442, .0735); back = S.unit(V(0, .43, -1)); upward = np.cross(back, V(1, 0, 0)); upward = upward if upward[1] > 0 else -upward; w = np.linspace(0, 2 * np.pi, 360, False); around = np.cos(w)[:, None] * V(1, 0, 0) + np.sin(w)[:, None] * upward
def skull(c):
    r = np.array([ray(c, a) for a in around]); r = np.where(np.isnan(r), .09, r); k = 30; wrap = lambda a: np.concatenate([a[-3 * k:], a, a[:3 * k]])
    from scipy.ndimage import grey_opening, gaussian_filter1d
    a = np.degrees(np.arcsin(np.clip(around[:, 1], -1, 1))); ear = soft(-50, -38, a) * (1 - soft(22, 34, a)); return gaussian_filter1d(wrap(r * (1 - ear) + grey_opening(wrap(r), 2 * k + 1)[3 * k:-3 * k] * ear), 4)[3 * k:-3 * k]
GAP, THICK = 9.2 * MM, 2.0 * MM; leaves = []
for i in range(22):
    c = mid + back * (i * GAP) - V(0, .05, 0) * (i / 14)
    try: r = skull(c)
    except Exception: break
    if not np.isfinite(r).all() or r.max() < .012 or low.ray_cast(Vector(c), Vector(back))[0] is None: break
    r = r - 1.0 * MM; top = c + r[:, None] * around
    # Below the skull's foot there is the neck. A leaf ends there.
    foot = 1.394 + .10 * np.clip(.03 - top[:, 2], -.05, .1); r = np.where(around[:, 1] < -.05, np.minimum(r, np.maximum((c[1] - foot) / np.maximum(-around[:, 1], .05), .01)), r); hole = np.maximum(r - (15 + 5 * (i % 3 == 0)) * MM, r * .35); b = .55 * MM; T = THICK / 2
    rows = [(hole, -T), (r - b, -T), (r - .15 * b, -T + .4 * b), (r, -T + b), (r, T - b), (r - .15 * b, T - .4 * b), (r - b, T), (hole, T), (hole, -T)]; p = np.concatenate([c + a[:, None] * around + z_ * back for a, z_ in rows]); leaves.append((c, r))
    obj(f'leaf{i}', p, S.grid(len(rows), 360, True), LEAF, bind='head')
print(len(leaves), 'leaves')
# What they stand on glows, brighter where it reads just now.
rows = []; cs, rs = np.array([c for c, _ in leaves]), np.array([r for _, r in leaves]); at = np.linspace(0, len(leaves) - 1, 70)
for a in at: j = min(int(a), len(leaves) - 2); f = a - j; rows.append(cs[j] * (1 - f) + cs[j + 1] * f + np.maximum((rs[j] * (1 - f) + rs[j + 1] * f) - 11 * MM, .002)[:, None] * around)
core = np.concatenate(rows); obj('core', core, S.grid(70, 360, True), AMBER, bind='head')
m = AMBER.node_tree; x = m.nodes.new('ShaderNodeAttribute'); x.attribute_name = 'read'; mul = m.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = 9.0; m.links.new(x.outputs['Fac'], mul.inputs[0]); m.links.new(mul.outputs[0], m.nodes['Principled BSDF'].inputs['Emission Strength']); PARTS[-1]['o'].data.attributes.new('read', 'FLOAT', 'POINT')
# A band over the crown holds them: from the mask to the nape.
spine = []
for a in np.linspace(np.radians(56), np.radians(218), 260):
    way = V(0, np.sin(a), np.cos(a)); q = V(0, 1.442, .045); spine.append([q + way * (ray(q + V(x_, 0, 0), way) + o_) + V(x_, 0, 0) for x_, o_ in ((-.0085, -.003), (-.0085, .0008), (-.0078, .0015), (-.0062, .0018), (-.0008, .0019), (-.0006, .0011), (.0006, .0011), (.0008, .0019), (.0062, .0018), (.0078, .0015), (.0085, .0008), (.0085, -.003))])
obj('band', np.array(spine).reshape(-1, 3), S.grid(260, 12), SHELL, bind='head')
# Where ears would be.
def hub(side):
    at = V(.0665, 1.4225, .0405); way = S.unit(V(1, .02, .10))
    for name, prof, mat in (('hub', [(.0215, -.02), (.0215, .0052), (.0210, .0062), (.0200, .0066), (.0158, .0074), (.0152, .0070), (.0150, .0040)], SHELL), ('well', [(.0151, .0042), (.0118, .0042), (.0116, .0060), (.0112, .0064), (.0100, .0065), (.0097, .0060), (.0095, .0036), (.0060, .0034)], STEEL), ('ring', [(.0147, .0044), (.0143, .0052), (.0127, .0052), (.0122, .0044)], AMBER), ('knob', [(.0092, .0030), (.0090, .0052), (.0084, .0058), (.0040, .0060), (.0036, .0054), (.0034, .0040), (.00001, .0040)], DARK)):
        o = obj(name, *mirrored(*((S.lathe(prof, at, way))), side), mat, bind='head')
        if name == 'ring': o.data.attributes.new('read', 'FLOAT', 'POINT')
    for k in range(6): a = k * np.pi / 3 + .3; u = S.unit(np.cross(way, [0, 1, 0])); v = np.cross(way, u); obj('screw', *mirrored(*S.lathe([(.0011, .005), (.0011, .00745), (.0009, .0077), (.0005, .0077), (.0004, .0073), (.00001, .0073)], at + .0181 * (np.cos(a) * u + np.sin(a) * v), way, 20), side), STEEL, bind='head')
both(hub)
# Three small lights at the temple.
def dots(side):
    for k, (y, z) in enumerate(((1.4610, .0850), (1.4655, .0867), (1.4700, .0885))): at, n_ = low.find_nearest(Vector((.06, y, z)))[:2]; obj('dot', *mirrored(*S.lathe([(.0017, -.001), (.0017, .0002), (.0013, .0004), (.0012, .0001), (.00001, .0001)], np.array(at), np.array(n_), 28), side), CYAN if k == 0 else STEEL, bind='head')
CYAN = material('cyan', (.01, .02, .03), .4, glow=(.25, .85, 1.), much=7.); both(dots)
# The chassis behind the mask, seen only through its gaps.
inner = []; c = V(0, 1.43, .062)
for a in np.linspace(.02, np.pi - .02, 70):
    for b in np.linspace(0, 2 * np.pi, 140, False): way = V(np.sin(a) * np.cos(b), np.cos(a), np.sin(a) * np.sin(b)); r = ray(c, way); inner.append(c + way * (min(r if np.isfinite(r) else .05, .09) * .82 - .002))
inner = np.array(inner); inner[:, 2] = np.where(inner[:, 1] > 1.40, np.maximum(inner[:, 2], .05), inner[:, 2]); inner[:, 2] = np.minimum(inner[:, 2], .094); far_ = (inner - mid) @ back + 4 * MM; inner = inner - np.maximum(far_, 0)[:, None] * back; obj('chassis', inner, S.grid(70, 140, True), DARK, bind='head')
# A neck of rings.
ys = np.arange(1.20, 1.392, .45 * MM); w2 = np.linspace(0, 2 * np.pi, 240, False); ring = []
for y in ys:
    k = soft(1.27, 1.39, y); c = V(0, y, .012 + .022 * k); r = np.array([ray(c, V(np.cos(a), .0, np.sin(a))) for a in w2]); r = np.where(np.isfinite(r), r, .055); r = np.minimum(r, .060 + .02 * soft(1.30, 1.24, y)); ring.append((c, r))
from scipy.ndimage import gaussian_filter
R = gaussian_filter(np.array([r for _, r in ring]), (10, 3), mode=('nearest', 'wrap')) - 2.5 * MM; f = (ys / (5.6 * MM)) % 1; wave = np.where(f < .84, np.sqrt(np.maximum(1 - (f / .42 - 1) ** 2, 0)), 0) * 2.1 * MM; R = np.minimum(R, .0535) + wave[:, None]
obj('neck', np.concatenate([c + R[i][:, None] * np.stack([np.cos(w2), 0 * w2, np.sin(w2)], 1) for i, (c, _) in enumerate(ring)]), S.grid(len(ys), 240, True), RUBBER, bind='head')
def hoses(side):
    for a, b, foot, r, mat in ((V(.050, 1.400, .030), V(.060, 1.355, .026), V(.064, 1.30, .014), 3.1 * MM, DARK), (V(.046, 1.396, .044), V(.056, 1.350, .042), V(.060, 1.30, .034), 2.2 * MM, COPPER), (V(.051, 1.400, .018), V(.062, 1.358, .010), V(.066, 1.30, -.006), 2.2 * MM, STEEL)):
        at, n_ = low.find_nearest(Vector(foot))[:2]; at, n_ = np.array(at), np.array(n_); c, d = at + n_ * .022, at - n_ * .004; s = np.linspace(0, 1, 400)[:, None]; p = (1 - s) ** 3 * a + 3 * s * (1 - s) ** 2 * b + 3 * s ** 2 * (1 - s) * c + s ** 3 * d
        rr = r * (1 + (.14 * (np.arange(400) % 40 < 5) if mat is DARK else .09 * np.sin(np.arange(400) * 1.6))); obj('hose', *mirrored(*S.tube(p, rr, 20), side), mat, bind='head'); obj('port', *mirrored(*S.lathe([(r * 1.9, .002), (r * 1.9, .0068), (r * 1.75, .0074), (r * 1.25, .0074), (r * 1.15, .0060)], at, n_, 48), side), STEEL, bind='head')
both(hoses)
# The collar: shoulders in the same shell.
tc, mc = S.tris(quads), None; base = h.P[used]
fineM = None; q0 = flat0 = None
qs, n0 = np.unique(body, return_inverse=True)[1].reshape(-1, 4), len(used); CM = None
for _ in range(3): qs, m = S.finer(qs, n0 if CM is None else CM.shape[0]); CM = m if CM is None else (m @ CM).tocsr()
cp = CM @ h.P[used]; ct = S.tris(qs); g = lambda p: p[:, 1] - (1.3085 + .16 * np.maximum(.02 - p[:, 2], 0) - .05 * np.maximum(p[:, 2] - .02, 0) * 4 + .10 * np.maximum(np.abs(p[:, 0]) - .05, 0))
for lv in (0., -.0004, -.0012, -.0024): ct, m = S.cut(ct, g(cp), lv); cp = m @ cp
ct = ct[(g(cp)[ct] < 1e-5).all(1)]; kk, ff = np.unique(ct, return_inverse=True); cp = cp[kk]; ct = ff.reshape(-1, 3); gg = -g(cp); cn = S.normals(cp, ct); obj('collar', cp + cn * ((4.5 * MM) + round_(gg, 2.4 * MM, 6 * MM))[:, None], ct, SHELL, bind='head')
# Eyes: a ball, an iris drawn hair by hair, and a clear dome.
EYE, ER = V(.0281, 1.4434, .1094), .01455
WHITE = material('white', (.74, .73, .74), .22, coat=1.); IRIS = material('iris', rough=.5); CLEAR = bpy.data.materials.new('clear')
def wire(m, name, socket):
    a = m.node_tree.nodes.new('ShaderNodeAttribute'); a.attribute_name = name; m.node_tree.links.new(a.outputs['Color'], m.node_tree.nodes['Principled BSDF'].inputs[socket])
wire(IRIS, 'color', 'Base Color'); wire(IRIS, 'color', 'Emission Color'); IRIS.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = .55
CLEAR.use_nodes = True; nt = CLEAR.node_tree; nt.nodes.clear(); gl, tr, mx, lp, ot, fr = (nt.nodes.new('ShaderNode' + n) for n in ('BsdfGlossy', 'BsdfTransparent', 'MixShader', 'LightPath', 'OutputMaterial', 'Fresnel')); gl.inputs['Roughness'].default_value = .02; fr.inputs['IOR'].default_value = 1.45; nt.links.new(fr.outputs[0], mx.inputs[0]); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(gl.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], ot.inputs[0])
rng = np.random.default_rng(5); IR = .0061
def iris():
    nr, na = 90, 1440; r = np.linspace(.36, 1, nr); a = np.linspace(0, 2 * np.pi, na, False); col = np.zeros((nr, na, 3)); hairs = np.zeros((nr, na))
    for _ in range(620):
        at, long, wide, much, bend = rng.uniform(0, 2 * np.pi), rng.uniform(.25, .7), rng.uniform(.006, .016), rng.uniform(.3, 1), rng.normal() * .10; r0 = rng.choice([.38, .58]) + rng.uniform(0, .08); d = (a[None] - at - bend * (r[:, None] - r0) + np.pi) % (2 * np.pi) - np.pi; hairs = np.maximum(hairs, much * np.exp(-(d / wide) ** 2) * soft(r0 - .05, r0 + .05, r)[:, None] * (1 - soft(r0 + long * .7, r0 + long, r))[:, None])
    far_, near = V(.06, .22, .34), V(.34, .22, .10); k = soft(.30, .62, r)[:, None, None]; col = (near * (1 - k) + far_ * k) * (.25 + 1.5 * hairs[..., None]); col += V(.55, .8, .9) * (hairs ** 3 * .30)[..., None]
    # A fine lit ring with gaps, as on a dial.
    on = ((a * 48 / (2 * np.pi)) % 1 < .62) & ((a * 4 / (2 * np.pi)) % 1 < .93); col += (np.exp(-((r - .80) / .022) ** 2)[:, None] * on)[..., None] * V(.9, 2.4, 3.2); col *= (1 - .93 * soft(.88, .99, r))[:, None, None]
    return r, a, col
ir, ia, icol = iris()
def eye(side):
    c = EYE * V(side, 1, 1); th = np.linspace(0, np.pi * .62, 90); start = np.arcsin(IR * .985 / ER); th = np.linspace(start, np.pi * .6, 80); p = np.concatenate([c + ER * np.stack([np.sin(a_) * np.cos(w), np.sin(a_) * np.sin(w), np.full(360, np.cos(a_))], 1) for a_ in th]); obj('white', p, S.grid(80, 360, True)[:, ::-1], WHITE, bind=('eye', side)); flat_ = ER * np.cos(start)
    p = np.concatenate([c + np.stack([IR * r_ * np.cos(ia), IR * r_ * np.sin(ia), np.full(len(ia), flat_ - .0011 + .0007 * r_ ** 2)], 1) for r_ in ir]); obj('iris', p, S.grid(len(ir), len(ia), True)[:, ::-1], IRIS, colors={'color': np.c_[icol.reshape(-1, 3), np.ones(icol.size // 3)]}, bind=('eye', side))
    p = np.concatenate([c + np.stack([IR * r_ * np.cos(w), IR * r_ * np.sin(w), np.full(360, flat_ - .0011 + .0007 * .09)], 1) for r_ in (.0001, .37)]); obj('pupil', p, S.grid(2, 360, True)[:, ::-1], bpy.data.materials.get('pupil') or material('pupil', (.001, .001, .001), .6), bind=('eye', side))
    th = np.linspace(0, 1, 40); p = np.concatenate([c + np.stack([IR * 1.06 * a_ * np.cos(w), IR * 1.06 * a_ * np.sin(w), np.full(360, flat_ + .0022 * np.sqrt(max(1 - a_ ** 2, 0)) - .0004 * a_)], 1) for a_ in np.maximum(th, 1e-4)]); o = obj('dome', p, S.grid(40, 360, True)[:, ::-1], CLEAR, bind=('eye', side)); o.visible_shadow = False
both(eye)

# The mask, with its colors, and lashes from a drawn picture.
n = PORCELAIN.node_tree; b = n.nodes['Principled BSDF']; col = n.nodes.new('ShaderNodeAttribute'); col.attribute_name = 'color'; n.links.new(col.outputs['Color'], b.inputs['Base Color']); gloss = n.nodes.new('ShaderNodeAttribute'); gloss.attribute_name = 'rough'; n.links.new(gloss.outputs['Fac'], b.inputs['Roughness'])
lip = soft(.27, .42, lips); deep = 1 - soft(.18 * MM, .46 * MM, at_fine); tone = np.tile(V(.80, .765, .745), (len(rest), 1)); blush = np.exp(-((np.abs(rest[:, 0]) - .047) / .014) ** 2 - ((rest[:, 1] - 1.418) / .013) ** 2) * .30; tone = tone * (1 - blush[:, None]) + V(.80, .50, .44) * blush[:, None]
tone = tone * (1 - lip[:, None]) + V(.50, .20, .185) * lip[:, None]; tone *= (1 - .90 * liner ** 1.5)[:, None]; tone = tone * (1 - deep[:, None]) + V(.02, .018, .02) * deep[:, None]; tone = tone * (1 - .9 * (1 - soft(0, .5 * MM, at_rim)))[:, None]
mask = obj('mask', rest, t, PORCELAIN, colors={'color': np.c_[tone, np.ones(len(tone))], 'rough': .36 - .10 * lip}); PARTS[-1]['bind'] = 'mask'
LASH = material('lash', (.006, .005, .006), .5); nt = LASH.node_tree; im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(f'{ARA}/textures/eyelashes_eyelashes02.png'); nt.links.new(im.outputs['Alpha'], nt.nodes['Principled BSDF'].inputs['Alpha'])
q = lash['calm']; corners = np.concatenate([f for f in q['f']]); uvs = q['uv'][np.concatenate(q['ft'])]; me = bpy.data.meshes.new('lash'); me.from_pydata(B(q['p']).tolist(), [], [list(map(int, f)) for f in q['f']]); me.uv_layers.new().uv.foreach_set('vector', uvs.astype(np.float32).ravel()); me.materials.append(LASH); me.shade_smooth(); me.attributes.new('flow', 'FLOAT_VECTOR', 'POINT'); o = bpy.data.objects.new('lash', me); scene.collection.objects.link(o); PARTS.append(dict(o=o, p=q['p'], bind='lash', name='lash'))

brow = {k: x.wear('eyebrows_eyebrow008') for k, x in LOOKS.items()}; q = brow['calm']; BROW = material('brow', (.060, .040, .036), .5); nt = BROW.node_tree; im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(f'{ARA}/textures/eyebrows_eyebrow008.png'); f_ = nt.nodes.new('ShaderNodeMath'); f_.operation = 'MULTIPLY'; f_.inputs[1].default_value = .62; nt.links.new(im.outputs['Alpha'], f_.inputs[0]); nt.links.new(f_.outputs[0], nt.nodes['Principled BSDF'].inputs['Alpha'])
me = bpy.data.meshes.new('brow'); me.from_pydata(B(q['p']).tolist(), [], [list(map(int, f)) for f in q['f']]); me.uv_layers.new().uv.foreach_set('vector', q['uv'][np.concatenate(q['ft'])].astype(np.float32).ravel()); me.materials.append(BROW); me.shade_smooth(); me.attributes.new('flow', 'FLOAT_VECTOR', 'POINT'); o = bpy.data.objects.new('brow', me); scene.collection.objects.link(o); PARTS.append(dict(o=o, p=q['p'], bind='brow', name='brow'))

# ---------- posing ----------
PIVOT = V(0, 1.385, .025)
def turn(yaw, pitch, roll=0.): return np.array(Matrix.Rotation(np.radians(yaw), 3, 'Y') @ Matrix.Rotation(np.radians(-pitch), 3, 'X') @ Matrix.Rotation(np.radians(roll), 3, 'Z'))
def nod(p, k):
    """Vertebrae share the turn: nothing at the collar, all of it above the jaw."""
    f = soft(1.300, 1.385, p[:, 1])[:, None]; out = np.zeros_like(p); steps = 16; near = np.minimum((f * steps).astype(int), steps - 1)[:, 0]
    whole = f[:, 0] >= 1; rot = lambda s: turn(k['yaw'] * s, k['pitch'] * s, k['roll'] * s).T
    out[whole] = (p[whole] - PIVOT) @ rot(1.) + PIVOT
    for s in range(steps):
        on = ~whole & (near == s)
        if on.any(): a = f[on] * steps - s; out[on] = ((p[on] - PIVOT) @ rot(s / steps)) * (1 - a) + ((p[on] - PIVOT) @ rot((s + 1) / steps)) * a + PIVOT
    return out
def place(k):
    """Where every corner is at one moment."""
    mix = lambda d: d['calm'] + sum((d[n] - d['calm']) * k[n] for n in ('shut', 'smile', 'lift')); out = []
    for q in PARTS:
        if q['bind'] == 'mask': p = mix(skin); p = p + S.normals(p, t) * press[:, None]
        elif q['bind'] == 'lash': p = mix({n: x['p'] for n, x in lash.items()})
        elif q['bind'] == 'brow': p = mix({n: x['p'] for n, x in brow.items()})
        elif isinstance(q['bind'], tuple): c = EYE * V(q['bind'][1], 1, 1); p = (q['p'] - c) @ turn(*k['look']).T + c
        else: p = q['p']
        out.append(nod(p, k))
    return out

# ---------- light and camera ----------
r = scene.render; scene.render.engine = 'CYCLES'; cy = scene.cycles; cy.samples = SAMPLES; cy.use_denoising = True; cy.max_bounces = 7; cy.sample_clamp_indirect = 6; cy.caustics_reflective = cy.caustics_refractive = False; r.resolution_x = r.resolution_y = SIDE; r.film_transparent = True; r.use_persistent_data = False; scene.view_settings.view_transform = 'AgX'; scene.view_settings.look = 'AgX - Medium High Contrast'; r.image_settings.color_mode = 'RGBA'
world = bpy.data.worlds.new('w'); scene.world = world; world.use_nodes = True; world.node_tree.nodes['Background'].inputs[0].default_value = (.020, .018, .034, 1)
GOAL = V(.006, 1.4290, .048); EYEAT = V(.60, 1.392, 1.03); LENS = 134.; LOOK = S.unit(GOAL - EYEAT); RIGHT = S.unit(np.cross(LOOK, [0, 1, 0])); UP = np.cross(RIGHT, LOOK)
cam = bpy.data.cameras.new('c'); cam.lens = LENS; cam.sensor_width = 36; co = bpy.data.objects.new('c', cam); scene.collection.objects.link(co); scene.camera = co; co.location = B(EYEAT[None])[0]; co.rotation_euler = (Vector(B(GOAL[None])[0]) - co.location).to_track_quat('-Z', 'Y').to_euler()
def seen(p): d = p - EYEAT; z = d @ LOOK; return np.stack([d @ RIGHT, d @ UP], 1) / z[:, None] * LENS / 36 + .5
def lamp(at, power, color, wide, high=None):
    l = bpy.data.lights.new('l', 'AREA'); l.energy, l.color, l.size = power, color, wide
    if high: l.shape = 'RECTANGLE'; l.size_y = high
    o = bpy.data.objects.new('l', l); scene.collection.objects.link(o); o.location = B((GOAL + V(*at))[None])[0]; o.rotation_euler = (Vector(B(GOAL[None])[0]) - o.location).to_track_quat('-Z', 'Y').to_euler()
lamp((-.42, .36, .66), 7.0, (1, .93, .87), .30, .50); lamp((.66, .10, -.16), 12, (.36, .60, 1.), .16, .8); lamp((-.55, .25, -.45), 12, (1., .36, .58), .20, .7); lamp((.35, -.34, .60), .9, (.66, .70, 1.), .6); lamp((.10, .70, .05), 3.0, (.9, .9, 1.), .5)
FLOW = bpy.data.materials.new('flow'); FLOW.use_nodes = True; nt = FLOW.node_tree; nt.nodes.clear(); a, e, o = nt.nodes.new('ShaderNodeAttribute'), nt.nodes.new('ShaderNodeEmission'), nt.nodes.new('ShaderNodeOutputMaterial'); a.attribute_name = 'flow'; nt.links.new(a.outputs['Vector'], e.inputs[0]); nt.links.new(e.outputs[0], o.inputs[0])

def set_(i):
    """Puts everything where frame i has it. Returns where it is."""
    k = moment(i); p = place(k)
    for q, x in zip(PARTS, p): q['o'].data.vertices.foreach_set('co', B(x).astype(np.float32).ravel()); q['o'].data.update()
    for q in PARTS:
        if q['name'] in ('core', 'ring'):
            z = (q['p'] - mid) @ back * 1000; a = np.arctan2(q['p'][:, 1] - mid[1], q['p'][:, 0]); ph = k['phase'] * 2 * np.pi; v = .30 + .8 * np.exp(-(((z - 40 - 46 * np.sin(ph)) / 13) ** 2)) + .35 * np.exp(-(((z - 45 + 40 * np.cos(2 * ph + .6)) / 7) ** 2)) * (np.sin(a * 5 + ph) > 0) if q['name'] == 'core' else np.full(len(q['p']), .28 + .12 * np.sin(ph * 3)); q['o'].data.attributes['read'].data.foreach_set('value', v.astype(np.float32))
    return p
def film(i, path):
    p = set_(i)
    if WHAT == 'film' and os.path.exists(path + '.png'): return p
    r.image_settings.file_format = 'PNG'; r.image_settings.color_depth = '16'; r.filepath = path + '.png'; bpy.ops.render.render(write_still=True); return p
def flows(i, p, path):
    """How far each point goes until the next frame, and until the one before, in parts of the picture."""
    here = [seen(x) for x in p]; vl = scene.view_layers[0]; vl.material_override = FLOW; keep = (cy.samples, cy.use_denoising, r.resolution_x, scene.view_settings.view_transform, scene.view_settings.look); cy.samples = 8; cy.use_denoising = False; r.resolution_x = r.resolution_y = SIDE // 4; scene.view_settings.view_transform = 'Raw'; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '32'; hide = [q['o'] for q in PARTS if q['name'] in ('dome', 'lash', 'brow')]; [setattr(o, 'hide_render', True) for o in hide]; out = []
    for to in (1, -1):
        there = [seen(x) for x in place(moment(i + to))]
        for q, a, b in zip(PARTS, here, there): d = np.zeros((len(a), 3), np.float32); d[:, :2] = b - a + .5; q['o'].data.attributes['flow'].data.foreach_set('vector', d.ravel()); q['o'].data.update()
        r.filepath = path + '.exr'; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(r.filepath); im.colorspace_settings.name = 'Non-Color'; a = np.array(im.pixels[:], np.float32).reshape(SIDE // 4, SIDE // 4, 4); bpy.data.images.remove(im); w = np.maximum(a[..., 3:], 1e-4); out.append(np.where(a[..., 3:] > .02, a[..., :2] / w - .5, 0)); os.remove(r.filepath)
    np.save(f'{OUT}/{flow_name(i)}', np.stack(out)); [setattr(o, 'hide_render', False) for o in hide]; vl.material_override = None; cy.samples, cy.use_denoising, r.resolution_x, scene.view_settings.view_transform, scene.view_settings.look = keep; r.resolution_y = r.resolution_x

if WHAT == 'try':
    for i in map(float, sys.argv[4:] or ['0']): t0 = time.time(); film(i, f'{OUT}/try-{i:g}'); print('frame', i, f'{time.time() - t0:.0f} s', flush=True)
else:
    for i in range(FRAMES):
        if os.path.exists(f'{OUT}/{flow_name(i)}'): continue
        t0 = time.time(); p = film(i, f'{OUT}/{name(i)}'); flows(i, p, f'{OUT}/{name(i)}'); print('frame', i, f'{time.time() - t0:.0f} s', flush=True)
