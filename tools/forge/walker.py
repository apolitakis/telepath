"""Somebody on their way home: a pale raincoat with the hood up, a paper mask, a fringe, and a clear umbrella."""
import json
import os
import sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import human  # noqa: E402
from dress import Rig, compact, finer, normals, relax  # noqa: E402
from human import group, joint  # noqa: E402
from kit import Kit, circle, move, smooth, unit  # noqa: E402
from pads import egg, field, pad, raised, slope  # noqa: E402
from tailor import OUT, boots, ribbon, sew  # noqa: E402

MIX = {'macrodetails/asian-female-young': 1.0, 'macrodetails/universal-female-young-averagemuscle-averageweight': 1.0}
TALL = 1.67
# One step not quite finished, the right fist up around the umbrella, the left arm loose.
POSE = {
    'lift': (0.0, -0.008, 0.0), 'spine': (1, 0, 0, 2), 'chest': (0, 1, 0, 3), 'neck': (1, 0, 0, 5), 'head': (1, 0.6, 0, 4),
    'arm.L': ((0.31, -1, -0.02), 0), 'fore.L': ((0.17, -1, 0.24), 0), 'hand.L': ((0.06, -1, 0.20), 0),
    'arm.R': ((-0.30, -1, 0.22), 0), 'fore.R': ((0.20, 0.62, 0.72), 0), 'hand.R': ((0.16, 0.36, 0.90), 0),
    'thigh.L': ((0.0, -1, 0.10), 0), 'shin.L': ((0.0, -1, -0.03), 0), 'thigh.R': ((0.0, -1, -0.05), 0), 'shin.R': ((0.0, -1, -0.14), 0),
}
for _k in range(2, 6):
    for _j, _a in ((1, 16), (2, 26), (3, 16)):
        POSE[f'finger{_k}-{_j}.L'] = (0, 0, -1, _a)


def body():
    v = human.person(MIX)
    return v * (TALL / v[group('body')[0].ravel()][:, 1].max())


def grip(rig, pose):
    """Closes the right hand round a pole and turns the wrist until the pole stands up. Returns where the pole goes."""
    v = rig.v
    a, b = joint(v, 'finger2-1.R____head'), joint(v, 'finger5-1.R____head')
    along = unit(rig.tail['hand.R'] - rig.head['hand.R'])
    across = unit(a - b)
    palm = np.cross(along, across)
    # Fingers bend toward the palm: the side that the thumb is on.
    thumb = joint(v, 'finger1-3.R____head') - (a + b) / 2
    palm = palm * np.sign(palm @ thumb)
    curl = unit(np.cross(along, palm))
    best = None
    for twist in range(-180, 180, 6):
        p = dict(pose)
        p['hand.R'] = (pose['hand.R'][0], twist)
        m = rig.matrices(p)['hand.R']
        pole = m[:3, :3] @ across
        score = pole @ unit(np.array([0.10, 1, 0.06]))
        if best is None or score > best[0]:
            best = (score, twist)
    pose = dict(pose)
    pose['hand.R'] = (pose['hand.R'][0], best[1])
    m = rig.matrices(pose)['hand.R'][:3, :3]
    axis = m @ curl
    for k in range(2, 6):
        for j, deg in ((1, 62), (2, 78), (3, 48)):
            pose[f'finger{k}-{j}.R'] = (*axis, deg)
    for j, deg in ((1, 10), (2, 22), (3, 30)):
        pose[f'finger1-{j}.R'] = (*axis, deg)
    ms = rig.matrices(pose)
    at = lambda bone, q: ms[bone][:3, :3] @ q + ms[bone][:3, 3]  # noqa: E731
    mids = np.mean([at(f'finger{k}-1.R', rig.tail[f'finger{k}-1.R']) for k in range(2, 6)], 0)
    root = np.mean([at('hand.R', joint(v, f'finger{k}-1.R____head')) for k in range(2, 6)], 0)
    tips = np.mean([at(f'finger{k}-3.R', rig.tail[f'finger{k}-3.R']) for k in range(2, 6)], 0)
    center = root * 0.30 + mids * 0.25 + tips * 0.45
    return pose, center, unit(m @ across), best[0]


def make():
    from scipy.spatial import cKDTree
    from person import Person
    v = body()
    skin, sf, idx = compact(v, group('body')[0])
    rig = Rig(v)
    sw = np.load(f'{OUT}/walker-weights.npy')
    pose, hold, pole, _ = grip(rig, POSE)
    tree = cKDTree(skin)

    def weights(p, k=6):
        d, i = tree.query(p, k=k)
        c = 1 / (d + 0.004)
        return (sw[i] * c[:, :, None]).sum(1) / c.sum(1)[:, None]
    names = rig.names
    def some(*starts):
        return sw[:, [i for i, b in enumerate(names) if b.startswith(starts)]].sum(1)
    me = Person(rig, pose)
    me.grip = (hold, pole)
    n = normals(skin, sf)
    z = np.load(f'{OUT}/walker-coat.npz')
    eye = joint(v, 'eye.L____head')
    # The collar goes under the hood: drawn in to the neck.
    cv = z['v'].copy()
    high = np.clip((z['rest'][:, 1] - joint(v, 'neck01____head')[1] - 0.012) / 0.012, 0, 1)
    mid = np.array([0, 0, skin[np.abs(skin[:, 1] - joint(v, 'neck01____head')[1]) < 0.02][:, 2].mean()])
    d = (cv - mid) * [1, 0, 1]
    cv += (unit(d) * np.minimum(np.linalg.norm(d, axis=1), 0.068)[:, None] - d) * high[:, None] - [0, 0.012, 0] * high[:, None]
    me.cloth('coat', cv, z['f'], z['w'], z['rest'], share=0.6)
    # skin that shows: the face, the hands
    face = (skin[:, 1] > joint(v, 'neck01____head')[1] - 0.02)
    a, b, c = finer(skin[np.unique(sf[face[sf].all(1)])], np.unique(sf[face[sf].all(1)], return_inverse=True)[1].reshape(-1, 4), sw[np.unique(sf[face[sf].all(1)])])
    me.cloth('skin', rig.bend(a, c, pose), b, c, a)
    for side in 'LR':
        wrist, elbow = joint(v, f'wrist.{side}____head'), joint(v, f'lowerarm01.{side}____head')
        along = unit(wrist - elbow)
        on = (sw[:, [i for i, b in enumerate(names) if b.endswith(side) and b.startswith(('fore', 'hand', 'finger'))]].sum(1) > 0.5) & ((skin - wrist) @ along > -0.06)
        g = sf[on[sf].all(1)]
        used, g = np.unique(g, return_inverse=True)
        a, b, c = finer(skin[used], g.reshape(-1, 4), sw[used])
        me.cloth('skin', rig.bend(a, c, pose), b, c, a)
    for side, part in (('L', 'helper-l-eye'), ('R', 'helper-r-eye')):
        a, b, _ = compact(v, group(part)[0])
        k = Kit()
        t = np.concatenate([b[:, [0, 1, 2]], b[:, [0, 2, 3]]])
        k.add('eye', a, smooth(a, t), np.zeros((len(a), 2)), t)
        me.hard(k, 'head')
    # hood: a sheet round the head, open in front, that ends inside the collar
    top = skin[skin[:, 1] > eye[1] - 0.10]
    head = (top.min(0) + top.max(0)) / 2
    c = np.array([0, eye[1] - 0.004, head[2] - 0.012])
    shape = egg(c, (0.112, 0.150, 0.138), 2.2)
    th, ph = np.meshgrid(np.linspace(0, 2 * np.pi, 97), np.linspace(0, 1, 40), indexing='ij')
    def hood(th, ph):
        rim = np.radians(58 + 14 * np.maximum(0, -np.cos(th)) + 4 * np.cos(2 * th))
        back = rim + (np.pi - rim) * ph
        d = np.stack([np.sin(back) * np.sin(th), np.sin(back) * np.cos(th), np.cos(back)], -1)
        p, _ = shape(np.degrees(np.arctan2(d[..., 0], d[..., 2])), np.degrees(np.arcsin(np.clip(d[..., 1], -1, 1))))
        far = np.linalg.norm(p - c, axis=-1)
        down = np.clip(-d[..., 1], 0, 1)
        fold = 0.0035 * np.sin(ph * 26 + 3 * np.sin(th * 2)) * np.exp(-((down - 0.45) / 0.25) ** 2) + 0.0022 * np.sin(th * 9 + ph * 5) * ph
        # loose at the back, a small peak over the forehead
        slack = 0.020 * np.exp(-((ph - 0.75) / 0.3) ** 2) * (d[..., 1] < 0.4) + 0.008 * np.exp(-(ph / 0.15) ** 2) * np.maximum(0, np.cos(th))
        q = c + d * (far + fold + slack)[..., None]
        q[..., 1] = np.maximum(q[..., 1], joint(v, 'neck01____head')[1] - 0.02)
        return q
    p, m = slope(hood, 0.02)(th, ph)
    if ((p - c) * m).sum() < 0:
        m = -m
    k0, r0 = ph.shape[1], ph.shape[0]
    i = (np.arange(r0 - 1)[:, None] * k0 + np.arange(k0 - 1)).ravel()
    f = np.concatenate([np.stack([i, i + k0, i + k0 + 1], 1), np.stack([i, i + k0 + 1, i + 1], 1)])
    q, m = p.reshape(-1, 3), m.reshape(-1, 3)
    if (np.cross(q[f[:, 1]] - q[f[:, 0]], q[f[:, 2]] - q[f[:, 0]]) * m[f[:, 0]]).sum() < 0:
        f = f[:, ::-1]
    w = Kit()
    w.add('hood', q, m, np.zeros((len(q), 2)), f)
    w.add('lining', q - m * 0.003, -m, np.zeros((len(q), 2)), f[:, ::-1])
    w.tube('hood', p[:-1, 0], 0.0034, 8, closed=True)
    # paper mask over nose and chin
    s0 = field(skin[(skin[:, 1] > eye[1] - 0.16) & (skin[:, 2] > head[2])], 1, 0.012, 0.006)
    pad(w, 'mask', s0, -0.062, 0.062, eye[1] - 0.112, eye[1] - 0.018, 0.0055, 26, 24, 0.30, 0.03, puff=0.005)
    for s in (-1, 1):
        for y0, y1 in ((-0.026, -0.012), (-0.100, -0.055)):
            a, _ = raised(s0, 0.004)(np.array(s * 0.057), np.array(eye[1] + y0))
            w.tube('mask', [a, [s * 0.074, eye[1] + (y0 + y1) / 2, head[2] + 0.030], [s * 0.080, eye[1] + y1, head[2] - 0.005]], 0.0012, 6)
    # a fringe of flat locks, longer at the sides
    rng = np.random.default_rng(5)
    s1 = field(skin[(skin[:, 1] > eye[1] - 0.13) & (skin[:, 2] > head[2] - 0.01)], 1, 0.018, 0.006)
    for layer in range(3):
        for x in np.linspace(-0.074, 0.074, 30):
            x = x + rng.uniform(-0.002, 0.002)
            side = np.clip((abs(x) - 0.047) / 0.020, 0, 1)
            y0, y1 = eye[1] + 0.105 - 0.4 * x * x / 0.074, eye[1] + rng.uniform(0.010, 0.022) * (1 - side) - side * rng.uniform(0.085, 0.13)
            t = np.linspace(0, 1, 14)
            xs = x * (1 + 0.08 * t) + rng.uniform(-0.006, 0.006) * t ** 2
            p0, n0 = s1(np.clip(xs, -0.066, 0.066), y0 + (y1 - y0) * t)
            p0[:, 0] = xs
            lift = 0.005 + 0.0028 * layer + 0.006 * np.sin(np.pi * np.clip(t * 1.1, 0, 1)) + rng.uniform(0, 0.0015)
            path = p0 + n0 * lift[:, None]
            path[:, 2] = np.minimum(path[:, 2], p0[:, 2] + 0.022)
            lock(w, path, rng.uniform(0.0055, 0.0095))
    me.hard(w, 'head')
    # legs in black, white shoes
    tv, tf, _ = compact(v, group('helper-tights')[0])
    on = (tv[:, 1] < 0.72) & (tv[:, 1] > 0.05)
    q = relax(tv + normals(tv, tf) * (0.010 + 0.014 * np.clip((0.50 - tv[:, 1]) / 0.25, 0, 1))[:, None], tf, 3)
    a, b, c = finer(q, tf[on[tf].all(1)], weights(tv))
    a = a + normals(a, b) * (np.sin(a[:, 1] * 160 + 3 * np.sin(np.arctan2(a[:, 2], a[:, 0]) * 2)) * 0.002 * np.exp(-((a[:, 1] - 0.10) / 0.06) ** 2))[:, None]
    me.cloth('pants', rig.bend(a, c, pose), b, c, a)
    boots(me, v, skin, weights, rig, pose, 'shoe', 'white', high=0.100, lift=0.020, toe=0.004, tread=False)
    eyes = [((0.6, 1.35, 3.5), (0, 0.92, 0), 58), ((0.10, 1.58, 1.0), (0.0, 1.55, 0.05), 80)]
    json.dump({'walker': {'at': np.round(hold, 4).tolist(), 'up': np.round(pole, 4).tolist()}}, open('src/lab/art/forge/people/hold.json', 'w'))
    return me.finish('walker', age, int(next((a for a in sys.argv[2:] if a.isdigit()), 2048)), eyes, {'skin': 1.6, 'eye': 3.0, 'mask': 1.4, 'hair': 1.2, 'lining': 0.4, 'pants': 0.6, 'white': 0.6})


def lock(w, path, wide):
    """One flat lock of hair: rounded across, thin at the end."""
    t = unit(np.gradient(path, axis=0))
    out = unit(np.cross(t, unit(np.cross([0, 0, 1.0], t))))
    out *= np.sign(out[:, 2:3] + 1e-9)
    a = unit(np.cross(out, t))
    k = np.linspace(0, 1, len(path))
    r = wide / 2 * np.sqrt(np.clip(1 - k ** 3, 0.01, 1))
    ang = np.linspace(-1, 1, 5)
    v = np.stack([path + a * (r * x)[:, None] + out * (0.0016 * (1 - x * x) * (1 - k * 0.6))[:, None] for x in ang], 1).reshape(-1, 3)
    i = (np.arange(len(path) - 1)[:, None] * 5 + np.arange(4)).ravel()
    f = np.concatenate([np.stack([i, i + 5, i + 6], 1), np.stack([i, i + 6, i + 1], 1)])
    if (np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]) @ [0, 0, 1.0]).sum() < 0:
        f = f[:, ::-1]
    w.add('hair', v, smooth(v, f), np.zeros((len(v), 2)), f)


def age(s):
    import wear as a
    from wear import step
    one = {n: s.of(n) for n in ('coat', 'hood', 'lining', 'skin', 'eye', 'mask', 'hair', 'pants', 'shoe', 'white')}
    x, y, z = s.R.T
    v = body()
    e = {k: joint(v, f'eye.{k}____head') for k in 'LR'}
    ey = e['L'][1]
    # coat: pale coated cloth, shiny where it's wet
    m = one['coat'] + one['hood']
    s.lay(m, np.array([0.300, 0.305, 0.300]) * (0.90 + 0.2 * s.noise(0.15, 1))[:, None], 0.40)
    s.high += (s.noise(0.0012, 2, 2, at=s.R) - 0.5) * 0.00005 * m
    # Creases from being folded up in a bag, sharper at the elbows and the hem.
    bent = np.abs(s.noise(0.16, 31, 3, stretch=(1, 0.45, 1), at=s.R) - 0.5)
    s.high += m * np.exp(-(bent / 0.05) ** 2) * 0.0016 * s.noise(0.2, 32)
    s.high += m * (s.noise(0.05, 33, 3, stretch=(1, 0.5, 1), at=s.R) - 0.5) * 0.0022
    def seam(d, on):
        s.high += np.exp(-(d / 0.003) ** 2) * 0.0008 * on
        for o in (-0.005, 0.005):
            s.high -= np.exp(-((d - o) / 0.0008) ** 2) * 0.0004 * on
            s.lay(np.exp(-((d - o) / 0.0012) ** 2) * on * 0.25, (0.16, 0.16, 0.16))
    c = one['coat']
    arm = np.abs(x) > 0.20
    seam(np.abs(x) - 0.030, c * (z > 0) * ~arm)
    seam(np.where(np.abs(x) < 0.27, np.abs(x) - 0.180, 1), c * (y > 1.05))
    seam(y - y[c > 0].min() - 0.03, c)
    seam(x, one['hood'] * (y > ey))
    for k in range(7):
        d = np.hypot(x - 0.012, y - (1.36 - k * 0.095))
        on = c * (z > 0)
        s.lay(on * step(0.0080, 0.0072, d), (0.05, 0.05, 0.052), 0.3)
        s.high += on * step(0.0080, 0.0055, d) * 0.0012
    # pockets
    for sx in (-1, 1):
        d = np.maximum(np.abs(np.arctan2(x * sx, z) - 0.95) * 0.17 - 0.065, np.abs(y - 0.94) - 0.018)
        s.high += c * step(0.0015, -0.0015, d) * 0.0014
    s.lay(one['lining'], (0.055, 0.058, 0.060), 0.7)
    # skin: red under the surface at cheeks, nose and knuckles, pores, darker round the eyes
    k = one['skin']
    base = np.array([0.52, 0.315, 0.225])
    s.lay(k, base * (0.93 + 0.14 * s.noise(0.02, 11))[:, None], 0.46)
    warm = np.clip(s.near_rest((0.036, ey - 0.030, 0.12), 0.026) + s.near_rest((-0.036, ey - 0.030, 0.12), 0.026) + 0.5 * s.near_rest((0, ey - 0.035, 0.15), 0.014), 0, 1)
    s.lay(k * warm * 0.35, (0.50, 0.215, 0.165))
    hand = k * (y < ey - 0.2)
    s.lay(hand * step(0.45, 0.75, s.noise(0.012, 12)) * 0.25, (0.48, 0.22, 0.17))
    pores = s.noise(0.0011, 13, 2, at=s.R)
    s.high += (pores - 0.5) * 0.00010 * k
    s.rough += (s.noise(0.006, 14) - 0.5) * 0.16 * k
    s.rough -= 0.10 * k * s.near_rest((0, ey + 0.045, 0.14), 0.035)
    for side, sx in (('L', 1), ('R', -1)):
        c0 = e[side]
        d = np.linalg.norm(s.R - c0, axis=1)
        s.lay(k * step(0.024, 0.0135, d) * 0.40, (0.27, 0.125, 0.095), 0.5)
        # lash line and lid
        up = (y > c0[1] - 0.002)
        s.lay(k * step(0.0148, 0.0132, d) * np.where(up, 0.95, 0.45), (0.012, 0.009, 0.008), 0.5)
        # brow: short hairs along an arc
        u = (x - c0[0]) * sx
        arc = c0[1] + 0.0205 + 0.0035 * np.cos((u - 0.006) / 0.018) - 0.05 * np.maximum(u - 0.010, 0)
        brow = step(0.0042, 0.0018, np.abs(y - arc)) * step(-0.019, -0.012, u) * step(0.027, 0.018, u) * (z > 0.05)
        hairs = step(0.35, 0.65, s.noise(0.0011, 15, 2, stretch=(2.5, 1, 1), at=s.R))
        s.lay(k * brow * (0.35 + 0.6 * hairs), (0.018, 0.013, 0.011), 0.6)
        # the eye itself, looking a little down the street
        q = s.R - c0
        look = unit(np.array([0.10, -0.03, 1.0]))
        far = np.degrees(np.arccos(np.clip(unit(q) @ look, -1, 1)))
        me_eye = one['eye'] * (np.sign(x) == sx)
        white = np.array([0.60, 0.57, 0.54]) * (1 - 0.35 * step(20, 60, far))[:, None]
        s.lay(me_eye, white, 0.10)
        iris = step(29, 27, far)
        rays = s.noise(0.0012, 16, 2, at=np.stack([np.arctan2(q[:, 1], q[:, 0]) * 0.006, far * 0.00005, 0 * far], 1).astype(np.float32))
        s.lay(me_eye * iris, np.array([0.070, 0.036, 0.018]) * (0.5 + rays)[:, None])
        s.lay(me_eye * step(23, 28, far) * iris * 0.8, (0.012, 0.008, 0.006))
        s.lay(me_eye * step(12.5, 11, far), (0.002, 0.002, 0.002))
        s.lay(me_eye, None, 0.05)
        s.high += me_eye * 0.0
    # hair
    h = one['hair']
    streak = s.noise(0.0009, 17, 3, stretch=(1, 26, 1), at=s.R)
    s.lay(h, np.array([0.014, 0.010, 0.009]) * (0.5 + 1.1 * streak)[:, None], 0.36)
    s.high += (streak - 0.5) * 0.00035 * h
    # mask: pleats, a wire over the nose, fuzzy paper
    p = one['mask']
    s.lay(p, np.array([0.50, 0.53, 0.55]) * (0.94 + 0.1 * s.noise(0.01, 18))[:, None], 0.82)
    for yy in (-0.048, -0.064, -0.080):
        d = y - (ey + yy)
        s.high += p * np.where(d > 0, np.exp(-d / 0.006), 0) * 0.0016
        s.lay(p * np.exp(-((d + 0.0012) / 0.0014) ** 2) * 0.5, (0.22, 0.24, 0.26))
    s.high += p * np.exp(-((y - ey + 0.026) / 0.0022) ** 2) * (np.abs(x) < 0.035) * 0.0012
    s.high += (s.noise(0.0009, 19, 2, at=s.R) - 0.5) * 0.00012 * p
    # below
    t = one['pants']
    s.lay(t, np.array([0.013, 0.013, 0.016]) * (0.7 + 0.6 * s.noise(0.04, 20))[:, None], 0.75)
    s.high += (s.noise(0.0012, 21, 2, at=s.R) - 0.5) * 0.00012 * t
    o = one['shoe']
    s.lay(o, (0.42, 0.41, 0.39), 0.45)
    s.high += (s.noise(0.002, 22, 2, at=s.R) - 0.5) * 0.00012 * o
    lace = o * (y > 0.075) * (s.G[:, 2] > 0.35) * (s.G[:, 1] > 0.2)
    r = (z % 0.014) / 0.014
    s.high += lace * np.exp(-((r - 0.5) / 0.2) ** 2) * 0.002
    s.lay(one['white'], (0.40, 0.39, 0.37), 0.6)
    s.lay(s.hollow * 0.5 * (1 - one['eye']) * (1 - k * 0.6), (0.030, 0.026, 0.023), 0.8)
    s.lay(step(0.40, 0.0, y) * s.noise(0.015, 23) * 0.5, (0.06, 0.052, 0.045), 0.7)
    # rain: runs down the coat, drops on it
    wet = m * np.clip(0.25 + 0.75 * step(0.35, 0.6, s.noise(0.06, 24, stretch=(1, 3, 1))), 0, 1) * step(1.35, 0.9, y)
    s.color *= (1 - 0.22 * wet)[:, None]
    s.rough -= 0.24 * wet
    cell = 0.0046
    q = s.P / cell
    i = np.floor(q)
    j = np.stack([np.modf(np.abs(np.sin((i * g).sum(1)) * 9187.3))[0] for g in ([12.9, 78.2, 37.7], [93.9, 67.3, 11.1], [45.3, 21.7, 88.8], [127.1, 311.7, 74.7])], 1)
    size = 0.13 + 0.17 * j[:, 0]
    d = np.linalg.norm(q - i - (0.3 + 0.4 * j[:, :3]), axis=1)
    bead = np.sqrt(np.clip(1 - (d / size) ** 2, 0, 1)) * (j[:, 3] < 0.10 + 0.30 * step(1.2, 0.8, y)) * np.clip(m + o, 0, 1)
    s.high += bead * size * cell * 0.7
    s.lay(step(0.05, 0.3, bead), None, 0.04)


if __name__ == '__main__':
    rig0 = Rig(body())
    pose0, _, pole0, score = grip(rig0, POSE)
    if 'make' in sys.argv:
        make()
    else:
        print('pole', pole0.round(2), round(float(score), 3))
        sew(body(), pose0, 'walker', belted=False, stiff=50, fold=9.0, shrink=0.0, fine=False, low=0.50, flare=(0.022, 0.060), open_front=False, rows_up=2, up=0.010, room=0.042)
