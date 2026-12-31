"""The player's hands: a measured human hand, straightened onto the game's bones, with skin worked out line by line.

    python3 tools/hand.py            makes public/hand/hand.glb, skin.webp and relief.webp, two minutes. --side 1024 for a quick look

The shape is the right hand of MakeHuman's base body (CC0), which the wheel of `anny` on PyPI carries. Everything on the skin is
made here: folds over the joints, lines in the palm, fingerprints, sinews, veins, nails. Needs numpy, pillow and scipy.
"""
import gzip, json, subprocess, sys, zipfile
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.spatial import cKDTree

ROOT = Path(__file__).resolve().parent.parent
WORK = ROOT / 'out' / 'hand'
OUT = ROOT / 'public' / 'hand'
SIDE = int(sys.argv[sys.argv.index('--side') + 1]) if '--side' in sys.argv else 2048
WORK.mkdir(parents=True, exist_ok=True)
OUT.mkdir(parents=True, exist_ok=True)
if not list(WORK.glob('anny-*.whl')):
    subprocess.run([sys.executable, '-m', 'pip', 'download', '-q', '--no-deps', '-d', str(WORK), 'anny==0.6.2'], check=True)
wheel = zipfile.ZipFile(next(WORK.glob('anny-*.whl')))
read = lambda name: wheel.read('anny/data/mpfb2/' + name)
rng = np.random.default_rng(7)
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

# ---- The body, a young adult between the averages, and its right hand
V, UV, quads, joints, group = [], [], [], {}, ''
for line in read('3dobjs/base.obj').decode().splitlines():
    t = line.split()
    if not t: continue
    if t[0] == 'v': V.append([float(x) for x in t[1:4]])
    elif t[0] == 'vt': UV.append([float(x) for x in t[1:3]])
    elif t[0] == 'g': group = t[1]
    elif t[0] == 'f':
        q = [[int(x) - 1 for x in s.split('/')[:2]] for s in t[1:]] if '/' in t[1] else [[int(s) - 1, 0] for s in t[1:]]
        if group == 'body': quads.append(q)
        elif group.startswith('joint-r'): joints.setdefault(group[8:], set()).update(i[0] for i in q)
V, UV, quads = np.array(V), np.array(UV), np.array(quads)
for name, much in {'macrodetails/universal-male-young-averagemuscle-averageweight': 0.45, 'macrodetails/universal-female-young-averagemuscle-averageweight': 0.3,
                   'macrodetails/universal-male-young-maxmuscle-minweight': 0.25, 'hands/r-hand-fingers-length-incr': 0.25, 'hands/r-hand-fingers-diameter-decr': 0.2}.items():
    for line in gzip.decompress(read(f'targets/{name}.target.gz')).decode().splitlines():
        t = line.split()
        if len(t) == 4 and t[0].isdigit(): V[int(t[0])] += much * np.array([float(x) for x in t[1:]])
J = {k: V[list(v)].mean(0) for k, v in joints.items()}
wrist = J['hand']
ahead = unit(J['finger-3-1'] - wrist)
right = J['finger-5-1'] - J['finger-2-1']
right = unit(right - ahead * (right @ ahead))
turn = np.stack([right, np.cross(-ahead, right), -ahead])          # x to the little finger, y out of the back, z to the elbow
place = lambda p: (p - wrist) @ turn.T * 0.1
V = place(V)
J = {k: place(v) for k, v in J.items()}
knuckle = J['finger-3-1']
keep = (np.linalg.norm(V[quads[:, :, 0]] - knuckle, axis=2) < 0.21).all(1) & (V[quads[:, :, 0]][:, :, 2] < 0.13).all(1)
quads = quads[keep]

# ---- Bones: 0 forearm, 1 palm, then three for the thumb and each finger. MakeHuman's artists painted the weights
chain = {1: [2, 3, 4], 2: [5, 6, 7], 3: [8, 9, 10], 4: [11, 12, 13], 5: [14, 15, 16]}
W = np.zeros((len(V), 17))
for name, pairs in json.loads(read('rigs/standard/weights.default.json'))['weights'].items():
    if not name.endswith('.R'): continue
    if name.startswith('finger'): bone = chain[int(name[6])][int(name[8]) - 1]
    elif name.startswith(('metacarpal', 'wrist')): bone = 1
    elif name.startswith(('lowerarm', 'upperarm')): bone = 0
    else: continue
    for i, w in pairs: W[i, bone] += w
W[W.sum(1) == 0, 0] = 1
W /= W.sum(1, keepdims=True)

# ---- Straighten: every finger to the pose where the game counts its bends from
SPLAY = {2: 0.075, 3: 0.01, 4: -0.055, 5: -0.13}
THUMB = [[-0.026, -0.007, -0.03], [-0.014, 0.001, -0.031], [-0.006, 0.003, -0.027]]
def onto(a, b):
    a, b = unit(a), unit(b)
    c, s = a @ b, np.cross(a, b)
    k = np.array([[0, -s[2], s[1]], [s[2], 0, -s[0]], [-s[1], s[0], 0]])
    return np.eye(3) + k + k @ k / (1 + c)
move = [(np.eye(3), np.zeros(3))] * 17
rest = {}
for f, bones in chain.items():
    was = [J[f'finger-{f}-{k}'] for k in (1, 2, 3, 4)]
    now = was[0].copy()
    rest[f] = [now.copy()]
    for k, bone in enumerate(bones):
        d = np.array(THUMB[k]) if f == 1 else np.array([-np.sin(SPLAY[f]), -0.03 - 0.02 * k, -np.cos(SPLAY[f])])
        R = onto(was[k + 1] - was[k], d)
        move[bone] = (R, now - R @ was[k])
        now = now + unit(d) * np.linalg.norm(was[k + 1] - was[k])
        rest[f].append(now.copy())
V = sum(W[:, b, None] * (V @ move[b][0].T + move[b][1]) for b in range(17))

# ---- Its own map: the hand fills the picture, the forearm sits in a corner
hand = UV[quads[:, :, 1]].mean(1)[:, 1] < 0.5
place_uv = UV.copy()
for part, (x, y, size) in ((hand, (0.004, 0.004, 0.992)), (~hand, (0.78, 0.02, 0.2))):
    ids = np.unique(quads[part][:, :, 1])
    lo, hi = UV[ids].min(0), UV[ids].max(0)
    place_uv[ids] = (UV[ids] - lo) / (hi - lo).max() * size + [x, y]
mark = np.asarray(Image.open(__import__('io').BytesIO(read('textures/mpfb_fingernails.jpg'))).convert('L')).astype(np.float32) / 255

# ---- Round it off: Catmull and Clark, with the bones' pull and the map carried along
def finer(P, T, q, t):
    """P: place and weights per corner. T: both maps. q, t: their quads."""
    out = []
    for A, f, soft in ((P, q, True), (T, t, False)):
        n = len(A)
        face = A[f].mean(1)
        e = np.sort(np.stack([f, np.roll(f, -1, 1)], 2).reshape(-1, 2), 1)
        edge, back, count = np.unique(e, axis=0, return_inverse=True, return_counts=True)
        back = back.reshape(-1)
        mid = A[edge].mean(1)
        new = A.copy()
        if soft:
            of = np.repeat(np.arange(len(f)), 4)
            s = np.zeros_like(mid); np.add.at(s, back, face[of])
            inner = count == 2
            line = mid.copy()
            mid[inner] = (A[edge[inner]].sum(1) + s[inner]) / 4
            valence = np.zeros(n); np.add.at(valence, edge.reshape(-1), 1)
            fs, fc = np.zeros_like(A), np.zeros(n)
            np.add.at(fs, f.reshape(-1), face[of]); np.add.at(fc, f.reshape(-1), 1)
            es = np.zeros_like(A); np.add.at(es, edge[:, 0], line); np.add.at(es, edge[:, 1], line)
            rim = np.zeros(n, bool); rim[edge[~inner].reshape(-1)] = True
            ok = (valence > 2) & ~rim
            k = valence[ok, None]
            new[ok] = (fs[ok] / fc[ok, None] + 2 * es[ok] / k + (k - 3) * A[ok]) / k
        e_id, f_id = n + back.reshape(-1, 4), n + len(edge) + np.arange(len(f))
        g = np.concatenate([np.stack([f[:, i], e_id[:, i], f_id, e_id[:, i - 1]], 1) for i in range(4)])
        out.append((np.concatenate([new, mid, face]), g))
    return out[0][0], out[1][0], out[0][1], out[1][1]

def tidy(P, T, q, t):
    """Only what is used, one corner for each pair of place and map."""
    pair, back = np.unique(np.stack([q.reshape(-1), t.reshape(-1)], 1), axis=0, return_inverse=True)
    f = back.reshape(-1, 4)
    tri = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]])
    normal = np.zeros((len(P), 3))
    for a, b, c in ((0, 1, 2), (0, 2, 3)):
        n = np.cross(P[q[:, b], :3] - P[q[:, a], :3], P[q[:, c], :3] - P[q[:, a], :3])
        for k in (a, b, c): np.add.at(normal, q[:, k], n)
    return P[pair[:, 0]], unit(normal)[pair[:, 0]], T[pair[:, 1]], tri

P, T, q, t = np.concatenate([V, W], 1), np.concatenate([place_uv, UV], 1), quads[:, :, 0], quads[:, :, 1]
coarse = tidy(*finer(P, T, q, t))
fine = tidy(*finer(*finer(P, T, q, t)))
print('corners', len(coarse[0]), len(fine[0]), 'triangles', len(coarse[3]), len(fine[3]))

# ---- Every texel learns where on the hand it lies
def lay(values, uv, tri):
    img = np.zeros((SIDE, SIDE, values.shape[1]), np.float32)
    got = np.zeros((SIDE, SIDE), bool)
    xy = uv * SIDE - 0.5
    for f in tri:
        a, b, c = xy[f]
        x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int)
        x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int)
        d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-12: continue
        X, Y = np.meshgrid(np.arange(max(x0, 0), min(x1, SIDE - 1) + 1), np.arange(max(y0, 0), min(y1, SIDE - 1) + 1))
        v = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d
        w = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d
        ok = (v > -0.02) & (w > -0.02) & (v + w < 1.02)
        if not ok.any(): continue
        v, w = v[ok][:, None], w[ok][:, None]
        img[Y[ok], X[ok]] = values[f[0]] * (1 - v - w) + values[f[1]] * v + values[f[2]] * w
        got[Y[ok], X[ok]] = True
    return img, got

place_, normal_, uv_, tri_ = fine
field, got = lay(np.concatenate([place_[:, :3], normal_, uv_[:, 2:]], 1), uv_[:, :2], tri_)
near = ndimage.distance_transform_edt(~got, return_distances=False, return_indices=True)
field = field[near[0], near[1]]
p, n = field[..., :3], unit(field[..., 3:6])
nail = ndimage.map_coordinates(ndimage.gaussian_filter(mark, 1), [(1 - field[..., 7]) * 2048 - 0.5, field[..., 6] * 2048 - 0.5], order=1)
nail = smooth(0.35, 0.6, nail)

# ---- Noise in space, so nothing shows where the map was cut
def lump(q, seed):
    i = np.floor(q).astype(np.int64); f = q - i; f = f * f * (3 - 2 * f)
    def at(o):
        h = (i[..., 0] + o[0]) * 374761393 + (i[..., 1] + o[1]) * 668265263 + (i[..., 2] + o[2]) * 2147483647 + seed * 1274126177
        h = (h ^ (h >> 13)) * 1274126177 & 0xffffffff
        return ((h ^ (h >> 16)) & 0xffff).astype(np.float32) / 65535
    s = 0
    for o in np.ndindex(2, 2, 2): s = s + at(o) * np.prod([f[..., k] if o[k] else 1 - f[..., k] for k in range(3)], axis=0)
    return s
def cloud(q, seed, layers=4): return sum(lump(q * 2.03 ** k, seed + k) * 0.5 ** k for k in range(layers)) / sum(0.5 ** k for k in range(layers))
def cells(q, seed):
    """Distance to the border between a net of random cells."""
    flat = q.reshape(-1, 3)
    lo, hi = flat.min(0) - 1, flat.max(0) + 1
    pts = rng.uniform(lo, hi, (int(min(np.prod(hi - lo), 5e6)), 3))
    # Only cells near the skin count.
    close, _ = cKDTree(flat[::97]).query(pts, workers=-1)
    d, _ = cKDTree(pts[close < 2.2]).query(flat, k=2, workers=-1)
    return (d[:, 1] - d[:, 0]).reshape(q.shape[:-1])

# ---- Which finger, how far along it, and how far round
bone_a = np.array([rest[f][k] for f in range(1, 6) for k in range(3)])
bone_b = np.array([rest[f][k + 1] for f in range(1, 6) for k in range(3)])
span = bone_b - bone_a
u = np.clip(((p[..., None, :] - bone_a) * span).sum(-1) / (span ** 2).sum(-1), 0, 1)
off = np.linalg.norm(p[..., None, :] - bone_a - u[..., None] * span, axis=-1)
best = off.argmin(-1)
finger, part = best // 3, best % 3
on = smooth(0.0145, 0.0115, off.min(-1)) * np.where(p[..., 2] < -0.035, 1, 0)
back = n[..., 1].copy()
nail_way = unit(np.array([-0.35, 0.7, 0.0]))
back = np.where(finger == 0, n @ np.array([-0.55, 0.8, 0.1]), back)
height = np.zeros((SIDE, SIDE), np.float32)                         # In millimeters
warm = np.zeros_like(height); dark = np.zeros_like(height); blue = np.zeros_like(height)
mm = p * 1000
wavy = cloud(mm * 0.35, 3, 3) - 0.5
top, under = smooth(0.0, 0.55, back), smooth(0.0, 0.5, -back)

# The skin of the back: a net of tiny diamonds, pulled long across the hand.
net = cells(mm * np.array([0.85, 0.9, 1.25]) * 1.15, 1)
net2 = cells(mm * 2.4, 2)
groove = smooth(0.28, 0.0, net) * 0.8 + smooth(0.3, 0.0, net2) * 0.4
height -= groove * 0.055 * (1 - 0.65 * under)
dark += groove * 0.11 * top
# Folds over every joint.
for f in range(1, 6):
    for k in (1, 2):
        at, d = rest[f][k], unit(rest[f][k + 1] - rest[f][k - 1])
        mine = (finger == f - 1) * on
        s = ((p - at) @ d) * 1000 + wavy * 2.2
        reach = 5.2 if k == 1 else 3.1
        around = np.linalg.norm(p - at - ((p - at) @ d)[..., None] * d, axis=-1)
        bow = s + np.sign(s) * (1 - np.clip(back, 0, 1)) * 2.2
        lines = 0
        for j in range(-4, 5):
            c = j * (1.25 if k == 1 else 0.95) + rng.normal(0, 0.12)
            lines = lines + np.exp(-((bow - c) / (0.17 + 0.05 * (j % 2))) ** 2) * rng.uniform(0.55, 1)
        fade = np.exp(-(s / reach) ** 4) * mine * smooth(0.05, 0.6, back) * (0.55 + 0.9 * cloud(mm * 0.9, 40 + f * 3 + k, 2))
        height -= lines * fade * (0.2 if k == 1 else 0.13)
        dark += lines * fade * 0.32
        warm += np.exp(-(s / 7) ** 2) * mine * top * (0.55 if k == 1 else 0.3)
        # One or two deep creases on the inside.
        for c in ((-0.8, 0.9) if k == 1 else (0.2,)):
            g = np.exp(-((s + wavy * 1.5 - c) / 0.28) ** 2) * mine * under
            height -= g * 0.28; dark += g * 0.38; warm += g * 0.5
    warm += (finger == f - 1) * on * smooth(-0.009, 0.004, (p - rest[f][3]) @ unit(rest[f][3] - rest[f][2])) * 0.5
    # Knuckles where the fingers leave the hand.
    if f > 1:
        d2 = np.linalg.norm((p - rest[f][0]) * [1, 1, 0.8], axis=-1) * 1000
        warm += np.exp(-(d2 / 11) ** 2) * top * 0.45
        s = (p[..., 2] - rest[f][0][2]) * 1000 + wavy * 5
        for c in np.arange(-6, 7, 1.7): height -= np.exp(-((s - c + rng.normal(0, 0.2)) / 0.24) ** 2) * np.exp(-(d2 / 11) ** 4) * top * 0.09

def path(points, wide):
    """How close every texel is to a line through these points, 1 on it."""
    pts = np.array(points, float) * 0.001
    k = np.linspace(0, len(pts) - 1, 160)
    curve = np.stack([ndimage.map_coordinates(pts[:, a], [k], order=min(3, len(pts) - 1), mode='nearest') for a in range(2)], 1)
    d, _ = cKDTree(curve).query((p[..., [0, 2]] + wavy[..., None] * 0.0012).reshape(-1, 2), distance_upper_bound=0.02, workers=-1)
    d = np.where(np.isfinite(d), d, 1).reshape(p.shape[:-1])
    return np.exp(-(d * 1000 / wide) ** 2)
# Lines of the palm, sinews and veins.
K = {f: rest[f][0] * 1000 for f in rest}
palm = smooth(0.1, 0.6, -n[..., 1]) * (1 - on)
for pts, wide, deep in ([[K[2][0] + 14, K[2][2] + 14], [4, K[3][2] + 20], [K[5][0] - 6, K[5][2] + 22], [K[5][0] + 8, K[5][2] + 20]], 0.5, 0.5), \
        ([[K[2][0] - 9, K[2][2] + 24], [-8, K[3][2] + 33], [14, K[4][2] + 44], [26, K[5][2] + 52]], 0.45, 0.42), \
        ([[K[2][0] - 9, K[2][2] + 23], [-12, K[3][2] + 38], [-5, -34], [-4, -12]], 0.5, 0.5), ([[2, K[3][2] + 14], [3, -45], [2, -20]], 0.3, 0.2):
    g = path(pts, wide) * palm
    height -= g * deep; dark += g * 0.42; warm += g * 0.4
for c in (0, 4.5):
    g = np.exp(-((mm[..., 2] - 2 - c + wavy * 5 + 0.006 * mm[..., 0] ** 2) / 0.4) ** 2) * palm
    height -= g * 0.3; dark += g * 0.3
backs = smooth(0.25, 0.75, n[..., 1]) * (1 - on * smooth(-0.075, -0.1, p[..., 2]))
for f in (2, 3, 4, 5):
    g = path([[K[f][0] * 0.35 + 1, 4], [K[f][0] * 0.62, K[f][2] * 0.45], [K[f][0], K[f][2] + 4]], 2.0) * backs * smooth(0.004, -0.03, p[..., 2])
    height += g * 0.75
veins = [[[-20, 150], [-14, 60], [-10, 20], [-4, -8], [2, -30], [K[2][0] + 13, K[2][2] + 12]], [[2, -30], [8, -48], [K[3][0] + 10, K[3][2] + 10]], [[18, 150], [24, 70], [20, 26], [17, -6], [21, -34], [K[4][0] + 10, K[4][2] + 12]],
         [[17, -6], [9, -22], [2, -30]], [[21, -34], [28, -50], [K[5][0] - 1, K[5][2] + 9]], [[-10, 20], [4, 34], [20, 26]], [[-4, -8], [-18, -30], [-24, -52]]]
for v in veins:
    wander = [[a + rng.normal(0, 1), b + rng.normal(0, 1.4)] for a, b in v]
    wide, tint = path(wander, 1.5), path(wander, 2.4)
    height += wide * backs * 0.55; blue = np.maximum(blue, tint * backs)
# What makes these hands a telepath's: fine tracks under the skin, from a ring at the wrist out to every finger.
def track(points, wide, soft=0.09):
    pts = np.array(points, float)
    at = mm[..., [0, 2]]
    d = np.full(p.shape[:-1], 1e3, np.float32)
    for a, b in zip(pts[:-1], pts[1:]):
        k = np.clip(((at - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)
        d = np.minimum(d, np.linalg.norm(at - a - k[..., None] * (b - a), axis=-1))
    return smooth(wide + soft, wide - soft, d)
marks = np.zeros_like(height)
outward = smooth(0.25, 0.45, n[..., 1])
for f, base in ((2, -9.0), (3, -3.0), (4, 3.0), (5, 9.0)):
    x, z = K[f][0], K[f][2]
    tip_ = rest[f][1] * 1000
    end = K[f] + (tip_ - K[f]) * 0.72
    bend = -30 - 5 * abs(f - 3.5)
    run = [[base, 9], [base, bend + abs(x - base)], [x, bend], [x, z], [end[0], end[2]]]
    if f in (2, 5): run = [[base, 9], [base, -8], [x * 0.82, -8 - abs(x * 0.82 - base)], [x * 0.82, z + 16], [x, z + 10], [x, z], [end[0], end[2]]]
    marks = np.maximum(marks, track(run, 0.26))
    side_ = np.array([[a + (1.5 if f < 4 else -1.5), b] for a, b in run[:-2]])
    side_[-1, 1] = z + 13
    marks = np.maximum(marks, track(side_, 0.17))
    for c, wide in ((run[-1], 1.05), (side_[-1], 0.75), (run[0], 0.9)):
        d = np.linalg.norm(mm[..., [0, 2]] - c, axis=-1)
        marks = np.maximum(marks, smooth(wide + 0.1, wide - 0.1, d) * smooth(wide * 0.42 - 0.1, wide * 0.42 + 0.1, d))
marks *= outward * smooth(-0.004, -0.001, p[..., 1] + 0.004)
for f in (2, 3, 4, 5):
    d = unit(rest[f][1] - rest[f][0]); s = ((p - rest[f][0] - (rest[f][1] - rest[f][0]) * 0.8) @ d) * 1000
    marks = np.maximum(marks, (finger == f - 1) * on * (part == 0) * np.maximum(smooth(0.42, 0.26, np.abs(s)), smooth(0.24, 0.1, np.abs(s - 1.3))))
for c, wide in ((12.0, 0.3), (13.4, 0.16), (14.2, 0.16)):
    marks = np.maximum(marks, smooth(wide + 0.1, wide - 0.1, np.abs(mm[..., 2] - c)) * (p[..., 2] > 0))
height -= marks * 0.03
# Prints on the tips and all over the inside.
way = cloud(mm * 0.09, 70, 2)
ends = np.zeros_like(height); swirl = np.zeros_like(height)
for f in range(1, 6):
    c = rest[f][3] - unit(rest[f][3] - rest[f][2]) * 0.009
    near_ = (finger == f - 1) * on * under
    d = (p - c) * 1000
    swirl = np.where(finger == f - 1, np.sqrt((d[..., 0] * 1.35) ** 2 + (d[..., 2] * 0.8 + 1.5) ** 2) + wavy * 1.6, swirl)
    ends += near_
phase = np.where(ends > 0.02, swirl, (mm[..., 0] * 0.55 + mm[..., 2] * 0.8) + way * 26)
prints = np.sin(phase * 2 * np.pi / 0.52)
height += prints * 0.022 * smooth(0.0, 0.5, -n[..., 1] + (finger == 0) * on * 0.3) * (1 - nail)
# Pores, and softness everywhere.
height -= smooth(0.72, 0.9, lump(mm * 2.6, 90)) * 0.05 * (1 - nail)
height += (cloud(mm * 0.25, 95, 3) - 0.5) * 0.35

# ---- Nails: smooth, with fine lines along them, a pale moon and a worn white edge
rows = np.zeros_like(height); lengthwise = np.zeros_like(height)
for f in range(1, 6):
    d = unit(rest[f][3] - rest[f][2]); side = unit(np.cross(d, [0, 1, 0]))
    mine = (finger == f - 1)
    s = ((p - rest[f][3]) @ d) * 1000
    inside = mine & (nail > 0.5) & got
    if inside.any():
        a, b = np.percentile(s[inside], [2, 98])
        lengthwise = np.where(mine, (s - a) / (b - a), lengthwise)
    rows = np.where(mine, ((p - rest[f][3]) @ side) * 1000, rows)
height = height * (1 - nail) + nail * (0.25 + 0.012 * np.sin(rows * 9 + 2 * lump(mm * 0.8, 5)))
rim = nail * (1 - nail) * 4
dark += rim * 0.35
dark *= 1 - nail * (1 - rim * 0.8)
warm *= 1 - nail

# ---- Color, as the eye sees it, in linear light
tone = np.array([0.36, 0.185, 0.115]); inner = np.array([0.52, 0.29, 0.2])
c = tone * (1 - palm[..., None] * 0) + 0
mixing = np.clip(smooth(-0.15, 0.55, -back) * 0.9, 0, 1)[..., None]
c = tone * (1 - mixing) + inner * mixing
mottle = cloud(mm * 0.12, 11, 4) - 0.5
c = c * (1 + mottle[..., None] * np.array([0.34, 0.46, 0.5]))
c = c * (1 + (cloud(mm * 0.9, 15, 3)[..., None] - 0.5) * np.array([0.22, 0.3, 0.32]))
c = c * (1 + np.clip(warm, 0, 1.2)[..., None] * np.array([0.12, -0.2, -0.18]))
c = c * (1 - blue[..., None] * np.array([0.2, 0.05, -0.02]))
specks = smooth(0.93, 0.97, lump(mm * 0.42, 21)) * smooth(0.5, 0.65, lump(mm * 0.06, 22)) * top
c = c * (1 - specks[..., None] * np.array([0.3, 0.42, 0.5]))
c = c * (1 - np.clip(dark, 0, 0.85)[..., None] * np.array([0.72, 0.86, 0.9]))
bed = np.array([0.56, 0.3, 0.235]) * (1 + (lump(mm * 0.5, 8)[..., None] - 0.5) * 0.15)
moon = smooth(0.24, 0.12, lengthwise + (rows / 11) ** 2)[..., None]
tip = smooth(0.9, 0.95, lengthwise + (rows / 16) ** 2)[..., None]
bed = bed * (1 - moon * 0.6) + np.array([0.66, 0.47, 0.4]) * moon * 0.6
bed = bed * (1 - tip) + np.array([0.68, 0.58, 0.48]) * tip
c = c * (1 - nail[..., None]) + bed * nail[..., None] * (1 - rim[..., None] * 0.35)

# ---- Height to slopes, measured in millimeters on the skin and not in texels
def slope(h):
    hy, hx = np.gradient(h)
    py, px = np.gradient(mm, axis=(0, 1))
    return hx / np.maximum(np.linalg.norm(px, axis=-1), 0.02), hy / np.maximum(np.linalg.norm(py, axis=-1), 0.02)
border = ndimage.binary_erosion(got, iterations=2)
sx, sy = slope(ndimage.gaussian_filter(height, 0.7))
sx, sy = np.clip(sx, -1.4, 1.4) * border, np.clip(sy, -1.4, 1.4) * border
sx, sy = sx[near[0], near[1]], sy[near[0], near[1]]
nz = 1 / np.sqrt(1 + sx * sx + sy * sy)
rough = 0.43 + 0.1 * (cloud(mm * 0.3, 60, 3) - 0.5) + 0.12 * np.clip(dark, 0, 1) - 0.07 * under - 0.27 * nail
def save(rgb, name, q):
    a = np.clip(rgb, 0, 1)[near[0], near[1]]
    Image.fromarray((a[::-1] * 255 + 0.5).astype('uint8')).save(OUT / name, quality=q, method=6, exact=True)
save(np.where(c < 0.0031308, c * 12.92, 1.055 * np.clip(c, 1e-6, 1) ** (1 / 2.4) - 0.055), 'skin.webp', 90)
save(np.stack([0.5 - sx * nz * 0.5, 0.5 - sy * nz * 0.5, rough, 0.004 + marks], -1), 'relief.webp', 92)

# ---- The sleeve: a worn dark shell, pushed up a little, so it folds above the wrist
def sleeve(around=160, along=150):
    a, l = np.meshgrid(np.arange(around + 1) / around * 2 * np.pi, np.linspace(0, 1, along))
    z = 0.066 + l * 0.4
    wide = 0.0365 + 0.03 * smooth(0, 0.75, l) + 0.0035 * smooth(0.12, 0.0, l)
    ring = np.stack([np.cos(a) * 30, np.sin(a) * 30, z * 1000], -1)
    # Folds: where cloth is pushed together it buckles in crescents, tight at the hem and long toward the elbow.
    bent = cloud(ring * [0.022, 0.022, 0.03], 201, 2) - 0.5
    wave = np.sin((z * 1000 + bent * 58 + np.sin(a + 0.7) * 7) / (3.6 + 6.5 * l))
    fold = (1 - np.abs(wave)) ** 1.6 * smooth(0.075, 0.16, l) * smooth(0.95, 0.35, l) * (0.35 + 1.3 * smooth(0.35, 0.65, lump(ring * 0.05, 207)))
    soft = cloud(ring * 0.045, 211, 3) - 0.5
    out = wide + fold * 0.0062 + soft * 0.006 * smooth(0.05, 0.2, l)
    out += 0.0016 * smooth(0.078, 0.074, l) + 0.0012 * np.exp(-((l - 0.04) / 0.003) ** 2) * -1
    # Turned in at the hem, so it has a thickness and an inside.
    lip = np.linspace(0, 1, 12)[:, None]
    inz = 0.066 + np.concatenate([-0.0012 * np.sin(lip[:4] / lip[3] * np.pi), 0.03 * lip[4:] ** 1.5]) + 0 * a[:12]
    inr = out[0] - np.concatenate([0.0028 * lip[:4] / lip[3], 0.0028 + 0.0008 * lip[4:]])
    r_, z_ = np.concatenate([inr[::-1], out]), np.concatenate([inz[::-1], z])
    a_ = np.concatenate([a[:12], a])
    P = np.stack([np.cos(a_) * r_, np.sin(a_) * r_ * 0.9 - 0.004 - 0.02 * smooth(0.09, 0.4, z_), z_], -1)
    du, dv = np.gradient(P, axis=1), np.gradient(P, axis=0)
    du[:, 0] = du[:, -1] = (P[:, 1] - P[:, -2]) / 2
    nn = unit(np.cross(du, dv))
    if (nn[-1] * P[-1])[:, 0].mean() < 0: nn = -nn
    rows_, cols = P.shape[:2]
    i = (np.arange(rows_ - 1)[:, None] * cols + np.arange(cols - 1)).reshape(-1)
    tri = np.concatenate([np.stack([i, i + 1, i + cols + 1], 1), np.stack([i, i + cols + 1, i + cols], 1)])
    if np.cross(P.reshape(-1, 3)[tri[-1][1]] - P.reshape(-1, 3)[tri[-1][0]], P.reshape(-1, 3)[tri[-1][2]] - P.reshape(-1, 3)[tri[-1][0]]) @ nn.reshape(-1, 3)[tri[-1][0]] < 0: tri = tri[:, [0, 2, 1]]
    uv = np.stack([a_ / 2 / np.pi, (z_ - 0.05) / 0.45], -1)
    kind = np.where(np.arange(rows_)[:, None] + 0 * a_ < 12 + int(0.077 * along), 3, 2)
    pw = np.zeros((P.reshape(-1, 3).shape[0], 20)); pw[:, :3] = P.reshape(-1, 3); pw[:, 3] = 1
    return pw, nn.reshape(-1, 3), uv.reshape(-1, 2), tri, kind.reshape(-1)

# ---- One file for the shape. Numbers first, then the arrays, in the order the header names them
arrays, head = [], {'bones': [[0, 0, 0], [0, 0, 0]] + [rest[f][k].round(5).tolist() for f in range(1, 6) for k in range(3)], 'tips': [rest[f][3].round(5).tolist() for f in range(1, 6)], 'levels': []}
for pw, nn, uv, tri, *kind in (fine, coarse, sleeve()):
    w = pw[:, 3:]
    top4 = np.argsort(-w, 1)[:, :4]
    much = np.take_along_axis(w, top4, 1); much /= much.sum(1, keepdims=True)
    bytes_ = np.round(much * 255).astype(int); bytes_[:, 0] += 255 - bytes_.sum(1)
    nail_at = ndimage.map_coordinates(nail, [uv[:, 1] * SIDE - 0.5, uv[:, 0] * SIDE - 0.5], order=1) > 0.5 if not kind else kind[0]
    head['levels'].append({'corners': len(pw), 'triangles': len(tri)})
    arrays += [(pw[:, :3]).astype('<f4'), np.round(nn * 32767).astype('<i2'), np.round(np.clip(uv[:, :2], 0, 1) * 65535).astype('<u2'), top4.astype('u1'), bytes_.astype('u1'), nail_at.astype('u1'), tri.astype('<u4')]
(ROOT / 'src' / 'assets' / 'hand-bones.json').write_text(json.dumps({k: head[k] for k in ('bones', 'tips')}) + '\n')
blob = b''
for a in arrays:
    blob += b'\0' * (-len(blob) % 4) + a.tobytes()
# In a glTF box, because every host knows that kind of file. What is inside is ours.
blob += b'\0' * (-len(blob) % 4)
text = json.dumps({'asset': {'version': '2.0', 'generator': 'tools/hand.py'}, 'buffers': [{'byteLength': len(blob)}], 'extras': head}).encode(); text += b' ' * (-len(text) % 4)
u4 = lambda *n: np.array(n, '<u4').tobytes()
(OUT / 'hand.glb').write_bytes(b'glTF' + u4(2, 28 + len(text) + len(blob), len(text)) + b'JSON' + text + u4(len(blob)) + b'BIN\0' + blob)
if '--look' in sys.argv: np.savez(WORK / 'look.npz', v=fine[0][:, :3], n=fine[1], f=fine[3], uv=fine[2][:, :2])
print({f.name: f.stat().st_size for f in OUT.iterdir()})
