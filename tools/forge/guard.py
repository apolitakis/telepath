"""The guard: a heavy coat over a big body, a plate carrier on top, helmet, dark visor, breathing mask, gloves, boots."""
import os
import sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dress  # noqa: E402
import human  # noqa: E402
from dress import Rig, compact, edge_loops, finer, normals, relax, slit  # noqa: E402
from human import group, joint  # noqa: E402
from kit import Kit, circle, move, rot_x, smooth, unit  # noqa: E402
from pads import band, barrel, egg, facing, pad, raised  # noqa: E402

OUT = 'out/forge/people'
MIX = {'macrodetails/caucasian-male-young': 0.5, 'macrodetails/asian-male-young': 0.5, 'macrodetails/universal-male-young-maxmuscle-averageweight': 0.8, 'macrodetails/universal-male-young-averagemuscle-averageweight': 0.2}
TALL = 1.86
# Feet apart, arms hanging a little out over the vest, fingers half closed, the head turned toward whoever stands there.
POSE = {
    'lift': (0.0, -0.004, 0.0), 'spine': (0, 1, 0, -3), 'chest': (1, 0, 0, 2), 'neck': (0, 1, 0, 3), 'head': (0.35, 1, 0, 6),
    'arm.L': ((0.36, -1, -0.02), 0), 'fore.L': ((0.16, -1, 0.40), 0), 'hand.L': ((-0.02, -1, 0.30), 0),
    'arm.R': ((-0.40, -1, -0.06), 0), 'fore.R': ((-0.10, -1, 0.58), 0), 'hand.R': ((0.08, -1, 0.48), 0),
}
for _s, _z in (('L', -1), ('R', 1)):
    for _k in range(2, 6):
        for _j, _a in ((1, 20), (2, 30), (3, 18)):
            POSE[f'finger{_k}-{_j}.{_s}'] = (0.25 * _z, 0, _z, _a + _k * 2)


def body():
    v = human.person(MIX)
    return v * (TALL / (v[group('body')[0].ravel()][:, 1].max() + 0.0))


def layer(v, f, ground, much):
    """A copy of some skin, moved out."""
    a, b, idx = compact(v, f)
    n = normals(a, b)
    return a + n * much(a)[:, None], b, idx


def grow(v, f, w, loop, rows):
    """Adds rows of cloth to an open edge. rows: function of (points, row) or list of arrays."""
    start = len(v)
    k = len(loop)
    vv, ff, ww = [v], [f], [w]
    prev = np.array(loop)
    for r, p in enumerate(rows):
        now = start + r * k + np.arange(k)
        vv.append(p)
        ww.append(w[np.array(loop)])
        ff.append(np.stack([np.roll(prev, -1), prev, now, np.roll(now, -1)], 1))
        prev = now
    return np.concatenate(vv), np.concatenate(ff), np.concatenate(ww)


def coat(v, rig, w_all):
    tights = group('helper-tights')[0]
    waist = joint(v, BASE_WAIST)[1] + 0.02
    keep = v[tights][:, :, 1].min(1) > waist
    a, f, idx = compact(v, tights[keep])
    w = w_all(a)
    n = normals(a, f)
    arm = np.clip(w[:, [i for i, b in enumerate(rig.names) if b[:3] in ('arm', 'for', 'han')]].sum(1), 0, 1)
    a = relax(a + n * (0.034 - 0.006 * arm)[:, None], f, 6)
    loops = sorted(edge_loops(f), key=lambda q: a[q][:, 1].mean())
    hem = loops[0]
    ring = a[hem].copy()
    mid = ring.mean(0)
    ring[:, 1] = ring[:, 1].min() - 0.01
    out = unit((ring - mid) * [1, 0, 1])
    rows, y0, y1 = [], ring[0, 1], 0.40
    count = 22
    for i in range(1, count + 1):
        t = i / count
        wide = 0.075 * min(1, t * 3.0) + 0.085 * t
        p = ring + out * wide
        p[:, 1] = y0 + (y1 - y0) * t
        rows.append(p)
    a, f, w = grow(a, f, w, hem, rows)
    a, f, w = slit(a, f, w, (np.abs(a[:, 0]) < 0.004) & (a[:, 2] > 0) & (a[:, 1] < y0 - 0.02), lambda c: c[:, 0] > 0)
    neck = max(edge_loops(f), key=lambda q: a[q][:, 1].mean())
    for cuff in [q for q in edge_loops(f) if len(q) == 12]:
        ring = a[cuff]
        side = 'L' if ring[0, 0] > 0 else 'R'
        along = unit(joint(v, f'wrist.{side}____head') - joint(v, f'lowerarm01.{side}____head'))
        mid = ring.mean(0)
        a, f, w = grow(a, f, w, cuff, [ring + along * 0.018 * i + (ring - mid) * 0.05 * i for i in range(1, 4)])
    top = a[neck].copy()
    mid = top.mean(0)
    out = unit((top - mid) * [1, 0, 1])
    a, f, w = grow(a, f, w, neck, [top + out * (0.012 * i) + [0, 0.018 * i, 0.002 * i] for i in range(1, 5)])
    return a, f, w


BASE_WAIST = 'pelvis.L____head'


def ribbon(w, mat, path, across, wide, thick):
    """A flat strap along points. across: its width's direction."""
    p, a = np.asarray(path, float), unit(np.asarray(across, float))
    t = unit(np.gradient(p, axis=0))
    n = unit(np.cross(a, t))
    prof = [(-1, -0.3), (-1, 0.6), (-0.94, 1), (0.94, 1), (1, 0.6), (1, -0.3)]
    v = np.stack([p + a * x * wide / 2 + n * h * thick for x, h in prof], 1).reshape(-1, 3)
    k, m = len(p), len(prof)
    i = (np.arange(k - 1)[:, None] * m + np.arange(m - 1)).ravel()
    f = np.concatenate([np.stack([i, i + m, i + m + 1], 1), np.stack([i, i + m + 1, i + 1], 1)])
    c = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    if (c * np.repeat(n, m, 0)[f[:, 0]]).sum() < 0:
        f = f[:, ::-1]
    w.add(mat, v, smooth(v, f), np.zeros((len(v), 2)), f)


def helmet(v):
    """Shell, dark visor in a rubber frame, a breathing mask with two filters, hinges, a thin light over the brow."""
    w = Kit()
    c = np.array([0, joint(v, 'eye.L____head')[1] + 0.030, 0.052])
    r = (0.122, 0.140, 0.152)
    e = egg(c, r)
    az = np.linspace(-180, 180, 121)
    low = np.interp(np.abs(az), [0, 35, 70, 100, 140, 180], [-62, -60, -46, -40, -46, -50])
    t = np.linspace(0, 1, 40)
    A, T = np.meshgrid(az, t, indexing='ij')
    E = low[:, None] + (89.5 - low[:, None]) * T
    p, n = e(A, E)
    k = len(t)
    i = (np.arange(120)[:, None] * k + np.arange(k - 1)).ravel()
    f = np.concatenate([np.stack([i, i + k, i + k + 1], 1), np.stack([i, i + k + 1, i + 1], 1)])
    q = p.reshape(-1, 3)
    w.add('shell', q, unit(n).reshape(-1, 3), np.zeros((len(q), 2)), f)
    # its inside, seen from below, and a rolled rim
    w.add('rubber', q - n.reshape(-1, 3) * 0.006, -n.reshape(-1, 3), np.zeros((len(q), 2)), f[:, ::-1])
    w.tube('rubber', p[:-1, 0], 0.0055, 8, closed=True)
    # a ridge from brow to nape, two side plates
    pad(w, 'shell', raised(e, 0.0), -27, 27, 36, 78, 0.007, 14, 14, 0.3)
    for s in (-1, 1):
        pad(w, 'shell', e, *sorted((s * 92, s * 142)), -30, 22, 0.008, 12, 12, 0.4)
        pad(w, 'polymer', e, *sorted((s * 98, s * 122)), -20, 6, 0.014, 8, 8, 0.5)
    pad(w, 'rubber', e, -80, 80, -21, 31, 0.0045, 40, 16, 0.30, 0.03)
    pad(w, 'visor', raised(e, 0.003), -74, 74, -16, 26, 0.0075, 48, 18, 0.32, 0.03)
    pad(w, 'led', raised(e, 0.004), -9, 9, 28.2, 29.6, 0.0022, 10, 2, 0.1, 0.1)
    for s in (-1, 1):
        a, m = e(np.array(s * 84.0), np.array(6.0))
        with w.push(facing(a, m)):
            w.extrude('polymer', circle(0.031, 32), -0.004, 0.012, 0.002)
            w.extrude('metal', circle(0.012, 20), 0.012, 0.015, 0.001)
            w.box('black', -0.010, -0.0012, 0.0150, 0.010, 0.0012, 0.0154)
    # mask: a snout that carries the filters
    pad(w, 'polymer', e, -50, 50, -58, -20, 0.012, 24, 16, 0.5, puff=0.004)
    pad(w, 'polymer', raised(e, 0.010), -19, 19, -52, -23, 0.030, 14, 14, 0.4, puff=0.006, lean=0.25)
    for k in range(5):
        pad(w, 'black', raised(e, 0.0425), -9, 9, -44 + k * 3.4, -42.4 + k * 3.4, 0.0022, 6, 2, 0.1, 0.1)
    for s in (-1, 1):
        a, m = e(np.array(s * 33.0), np.array(-42.0))
        with w.push(facing(a + m * 0.012, unit(m + [0, -0.15, 0.25]))):
            w.extrude('polymer', circle(0.028, 28), 0, 0.012, 0.001)
            w.extrude('shell', circle(0.036, 36), 0.010, 0.040, 0.003)
            for q in np.linspace(0, 2 * np.pi, 12, endpoint=False):
                with w.push(move(0.022 * np.cos(q), 0.022 * np.sin(q), 0.040)):
                    w.extrude('black', circle(0.0035, 8), 0, 0.0004)
            w.extrude('polymer', circle(0.010, 16), 0.040, 0.042, 0.0006)
    return w


def gear(v, coat, cw, rig):
    """What he wears over the coat, around the trunk. coat: its points as they'd lie without the pose."""
    w = Kit()
    trunk = cw[:, [rig.names.index(b) for b in ('hips', 'spine', 'chest')]].sum(1) > 0.72
    b = barrel(coat[trunk], 0.95, 1.60)
    # carrier, plates, waist band, belt
    for u in (0.0, np.pi * 0.17):
        pad(w, 'cordura', b, u - 0.158, u + 0.158, 1.10, 1.505, 0.026, 26, 30, 0.22, 0.04, lean=0.10)
        pad(w, 'polymer', raised(b, 0.024), u - 0.128, u + 0.128, 1.235, 1.480, 0.016, 22, 22, 0.35, 0.06, puff=0.006, lean=0.12)
    band(w, 'cordura', b, 1.125, 1.255, 0.014)
    band(w, 'strap', b, 1.035, 1.085, 0.008)
    pad(w, 'metal', raised(b, 0.007), -0.030, 0.030, 1.036, 1.084, 0.009, 8, 6, 0.15)
    for k in (-1, 0, 1):
        s = raised(b, 0.024)
        pad(w, 'cordura', s, k * 0.088 - 0.039, k * 0.088 + 0.039, 1.105, 1.225, 0.032, 10, 14, 0.12, 0.06, puff=0.004)
        pad(w, 'cordura', raised(b, 0.050), k * 0.088 - 0.041, k * 0.088 + 0.041, 1.180, 1.231, 0.010, 10, 8, 0.12, 0.08)
    for u, wide in ((0.245, 0.055), (-0.255, 0.065), (-0.40, 0.05)):
        pad(w, 'cordura', raised(b, 0.007), u - wide, u + wide, 0.985, 1.10, 0.042, 10, 12, 0.15, 0.06, puff=0.004)
        pad(w, 'cordura', raised(b, 0.045), u - wide - 0.002, u + wide + 0.002, 1.055, 1.105, 0.009, 10, 6, 0.12, 0.08)
    # radio high on the left, its aerial, the cable to the back
    a, n = raised(b, 0.040)(np.array(0.122), np.array(1.385))
    with w.push(facing(a, n)):
        w.box('polymer', -0.029, -0.055, -0.012, 0.029, 0.055, 0.022, 0.004)
        w.box('rubber', -0.020, -0.030, 0.022, 0.020, 0.030, 0.0245, 0.002)
        w.box('led', -0.022, 0.040, 0.022, -0.016, 0.044, 0.0232)
        w.tube('rubber', [(0.018, 0.05, 0.006), (0.018, 0.075, 0.006), (0.020, 0.19, 0.000)], 0.0048, 10, taper=[1.25, 1, 0.7])
        with w.push(move(-0.012, 0.055, 0.006) @ rot_x(-90)):
            w.extrude('polymer', circle(0.009, 14), 0, 0.012, 0.001)
    # a strip with a number, high on the right
    pad(w, 'patch', raised(b, 0.0475), -0.115, -0.035, 1.405, 1.440, 0.002, 6, 4, 0.05, 0.05)
    # straps over the shoulders, found by feeling along the coat
    for s in (-1, 1):
        x = s * 0.105
        q = coat[(np.abs(coat[:, 0] - x) < 0.02) & (coat[:, 1] > 1.38) & (coat[:, 1] < 1.60)]
        mid = np.array([1.42, 0.02])
        a = np.arctan2(q[:, 1] - mid[0], q[:, 2] - mid[1])
        r = np.hypot(q[:, 1] - mid[0], q[:, 2] - mid[1])
        g = np.radians(np.linspace(12, 168, 40))
        h = np.array([r[np.abs(a - z) < 0.14].max() if (np.abs(a - z) < 0.14).any() else np.nan for z in g])
        h = np.interp(g, g[~np.isnan(h)], h[~np.isnan(h)])
        h = np.convolve(np.pad(h, 4, 'edge'), np.ones(9) / 9, 'valid') + 0.012
        path = np.stack([np.full(40, x), mid[0] + h * np.sin(g), mid[1] + h * np.cos(g)], 1)
        ribbon(w, 'cordura', path, (s, -0.12, 0), 0.062, 0.012)
        ribbon(w, 'strap', path + unit(np.stack([0 * g, np.sin(g), np.cos(g)], 1)) * 0.011, (s, -0.12, 0), 0.026, 0.004)
        i = 7
        with w.push(facing(path[i] + [0, 0.004, 0.014], (0, np.sin(g[i]), np.cos(g[i])))):
            w.box('polymer', -0.021, -0.016, 0, 0.021, 0.016, 0.007, 0.002)
            w.box('black', -0.013, -0.009, 0.007, 0.013, 0.009, 0.0074)
    return w


def arm_plates(v, side):
    """A pad on the shoulder and one on the forearm. Returns them by bone."""
    out = {}
    s = 1 if side == 'L' else -1
    for bone, a, b, radii, cut in ((f'arm.{side}', f'upperarm01.{side}____head', f'lowerarm01.{side}____head', (0.104, 0.17, 0.104), None), (f'fore.{side}', f'lowerarm01.{side}____head', f'wrist.{side}____head', (0.063, 0.20, 0.063), None)):
        p, q = joint(v, a), joint(v, b)
        y = unit(p - q)
        out_dir = unit(np.array([s, 0.5, 0.1]) if bone[0] == 'a' else np.array([s, 0.4, -0.35]))
        z = unit(out_dir - y * (out_dir @ y))
        m = np.eye(4)
        m[:3, 0], m[:3, 1], m[:3, 2] = np.cross(y, z), y, z
        m[:3, 3] = p + (q - p) * (0.16 if bone[0] == 'a' else 0.55)
        w = Kit()
        with w.push(m):
            e = egg((0, 0, 0), radii, 2.6)
            if bone[0] == 'a':
                pad(w, 'polymer', e, -72, 72, -38, 48, 0.009, 24, 20, 0.45, 0.05, puff=0.005)
                pad(w, 'polymer', raised(e, 0.012), -46, 46, -22, 34, 0.005, 16, 12, 0.4, 0.08)
            else:
                pad(w, 'polymer', e, -58, 58, -26, 26, 0.008, 18, 16, 0.35, 0.05, puff=0.004)
                for t in (-17, 17):
                    pad(w, 'strap', raised(e, -0.004), -178, 178, t - 4, t + 4, 0.004, 40, 3, 0.0, 0.05)
        out[bone] = w
    return out


def make():
    """Everything he wears, in one piece."""
    from person import Person, triangles
    v = body()
    skin, sf, idx = compact(v, group('body')[0])
    rig = Rig(v)
    sw = np.load(f'{OUT}/guard-weights.npy')
    from scipy.spatial import cKDTree
    tree = cKDTree(skin)

    def weights(p, k=6):
        d, i = tree.query(p, k=k)
        c = 1 / (d + 0.004)
        return (sw[i] * c[:, :, None]).sum(1) / c.sum(1)[:, None]
    me = Person(rig, POSE)
    z = np.load(f'{OUT}/guard-coat.npz')
    coat, cf, cw, rest = z['v'], z['f'], z['w'], z['rest']
    # The coat as it would lie without the pose, to fit what goes over it.
    inv = {b: np.linalg.inv(me.ms[b]) for b in rig.names}
    flat = coat @ inv['chest'][:3, :3].T + inv['chest'][:3, 3]
    me.cloth('coat', coat, cf, cw, rest, share=0.45)
    me.hard(helmet(v), 'head')
    me.hard(gear(v, flat, cw, rig), 'chest')
    for side in 'LR':
        for bone, k in arm_plates(v, side).items():
            me.hard(k, bone)
    names = rig.names
    def some(*starts):
        return sw[:, [i for i, b in enumerate(names) if b.startswith(starts)]].sum(1)
    n = normals(skin, sf)
    # neck
    on = (skin[:, 1] > 1.50) & (skin[:, 1] < 1.72) & (some('arm', 'clav') < 0.35)
    q = relax(skin + n * 0.012, sf, 8)
    me.cloth('knit', rig.bend(q, sw, POSE), sf, sw, q, on[sf].all(1))
    # gloves: skin a size larger, the cuff over the wrist
    for side in 'LR':
        wrist, elbow = joint(v, f'wrist.{side}____head'), joint(v, f'lowerarm01.{side}____head')
        along = unit(wrist - elbow)
        d = (skin - wrist) @ along
        on = (sw[:, [i for i, b in enumerate(names) if b.endswith(side) and b.startswith(('fore', 'hand', 'finger'))]].sum(1) > 0.5) & (d > -0.075)
        t = 0.0032 + 0.006 * np.clip(-(d + 0.0) / 0.05, 0, 1)
        q = relax(skin + n * t[:, None], sf, 2)
        me.cloth('glove', rig.bend(q, sw, POSE), sf, sw, q, on[sf].all(1))
        a, m = joint(v, f'finger2-1.{side}____head'), joint(v, f'finger5-1.{side}____head')
        k = Kit()
        for f0 in range(2, 6):
            c = joint(v, f'finger{f0}-1.{side}____head')
            back = unit(np.cross(m - a, along)) * (1 if side == 'R' else -1)
            i = tree.query(c + back * 0.02)[1]
            back = unit(n[i] + back)
            with k.push(facing(skin[i] + back * 0.002, back, along)):
                pad(k, 'polymer', lambda u, w0: (np.stack([u, w0, -12.0 * u ** 2 - 4.0 * w0 ** 2], -1), np.broadcast_to([0.0, 0, 1], np.shape(u) + (3,))), -0.0095, 0.0095, -0.013, 0.013, 0.0055, 5, 5, 0.6, 0.12)
        me.hard(k, f'hand.{side}')
    # trousers, bloused over the boots
    tv, tf, _ = compact(v, group('helper-tights')[0])
    on = (tv[:, 1] < 0.64) & (tv[:, 1] > 0.24)
    tw = weights(tv)
    q = relax(tv + normals(tv, tf) * (0.022 + 0.020 * np.exp(-((tv[:, 1] - 0.34) / 0.05) ** 2) - 0.020 * np.exp(-((tv[:, 1] - 0.24) / 0.03) ** 2))[:, None], tf, 3)
    tf2 = tf[on[tf].all(1)]
    a, b, c = finer(q, tf2, tw)
    a, b, c = finer(a, b, c)
    m = normals(a, b)
    folds = np.sin(a[:, 1] * 95 + 2.5 * np.sin(np.arctan2(a[:, 2], np.abs(a[:, 0]) - 0.17) * 2) + a[:, 0] * 11) * np.exp(-((a[:, 1] - 0.40) / 0.10) ** 2) * 0.006
    a = a + m * folds[:, None]
    used = np.unique(b)
    me.cloth('pants', rig.bend(a, c, POSE), b, c, a)
    # boots: lasted round the foot with room at the toes, on a sole
    lift = 0.026
    from scipy.ndimage import gaussian_filter
    for side in 'LR':
        s = 1 if side == 'L' else -1
        foot = skin[(skin[:, 1] < 0.42) & (skin[:, 0] * s > 0)]
        rows, turns = np.arange(0.0, 0.345, 0.0125), np.linspace(0, 2 * np.pi, 72, endpoint=False)
        rays = np.stack([np.sin(turns), np.cos(turns)], 1)
        mids, far = [], []
        from scipy.spatial import ConvexHull
        for h in rows:
            q = foot[(foot[:, 1] > h - 0.024) & (foot[:, 1] < max(h + 0.02, 0.05))][:, [0, 2]]
            hull = q[ConvexHull(q).vertices]
            c = (hull.min(0) + hull.max(0)) / 2
            e = np.roll(hull, -1, 0) - hull
            m = np.stack([e[:, 1], -e[:, 0]], 1)
            m = m / np.linalg.norm(m, axis=1)[:, None]
            reach = (m * (hull - c)).sum(1)
            d = rays @ m.T
            far.append(np.where(d > 1e-6, reach / np.maximum(d, 1e-6), 9).min(1))
            mids.append(c)
        far = gaussian_filter(np.array(far), (1.3, 1.6), mode=('nearest', 'wrap')) + 0.013 + 0.006 * (rows[:, None] > 0.30)
        mids = gaussian_filter(np.array(mids), (1.6, 0))
        # the shaft folds a little over the ankle
        far += 0.0028 * np.sin(rows[:, None] * 230 + 2 * np.cos(turns)) * np.exp(-((rows[:, None] - 0.135) / 0.045) ** 2)
        line = (mids[0] + rays * (far[0] + 0.004)[:, None])
        c0 = np.stack([mids[:, None, 0] + rays[:, 0] * far, np.broadcast_to(rows[:, None] + lift, far.shape), mids[:, None, 1] + rays[:, 1] * far], -1)
        n0, k0 = c0.shape[:2]
        i = (np.arange(n0 - 1)[:, None] * k0 + np.arange(k0)).ravel()
        j = (np.arange(n0 - 1)[:, None] * k0 + (np.arange(k0) + 1) % k0).ravel()
        bf = np.stack([i, j, j + k0, i + k0], 1)
        c0 = c0.reshape(-1, 3)
        c0, bf, bw = finer(c0, bf, weights(c0 - [0, lift, 0], 12))
        me.cloth('boot', rig.bend(c0, bw, POSE), bf, bw, c0)
        k2 = Kit()
        with k2.push(np.array([[1, 0, 0, 0], [0, 0, 1, 0], [0, -1, 0, 0], [0, 0, 0, 1.0]])):
            k2.extrude('sole', np.c_[line[:, 0], -line[:, 1]], 0.004, lift + 0.006, 0.003)
            for zz in np.arange(-0.05, 0.24, 0.024):
                w0 = np.interp(zz, np.sort(line[:, 1]), np.linspace(0, 1, len(line)))
                xs = line[np.abs(line[:, 1] - zz) < 0.02][:, 0]
                if len(xs) > 1:
                    k2.box('sole', xs.min() + 0.004, -zz - 0.007, 0.0, xs.max() - 0.004, -zz + 0.007, 0.006, 0.001)
        me.hard(k2, f'foot.{side}')
    eyes = [((0.5, 1.35, 3.6), (0, 0.98, 0), 60), ((0.30, 1.66, 1.45), (0.02, 1.50, 0.05), 62), ((-1.2, 1.5, -2.9), (0, 1.0, 0), 60)]
    return me.finish('officer', age, int(next((a for a in sys.argv[2:] if a.isdigit()), 2048)), eyes[:3 if 'all' in sys.argv else 2], {'sole': 0.4, 'pants': 0.7, 'boot': 0.8, 'visor': 1.5, 'shell': 1.4, 'polymer': 1.3, 'led': 2.0, 'patch': 2.5, 'rubber': 0.7, 'black': 0.7})


def age(s):
    import wear as a
    from wear import step
    from type import write
    one = {n: s.of(n) for n in ('coat', 'cordura', 'strap', 'polymer', 'shell', 'visor', 'knit', 'glove', 'boot', 'sole', 'pants', 'metal', 'led', 'patch', 'rubber', 'black')}
    x, y, z = s.R.T
    def weave(p, pitch, deep, m, twill=1.0):
        """Threads over and under."""
        u, v = p
        s.high += (np.sin(2 * np.pi * (u + v * twill) / pitch) * np.sin(2 * np.pi * (v - u * 0.3) / pitch)) * deep * m
    around = np.arctan2(x, z) * 0.17
    # coat: waxed cotton, close to black, worn pale on folds, wet on the shoulders
    m = one['coat']
    s.lay(m, np.array([0.016, 0.0165, 0.018]) * (0.75 + 0.6 * s.noise(0.10, 1))[:, None], 0.62, 0.0)
    s.high += (s.noise(0.0016, 2, 2, at=s.R) - 0.5) * 0.00012 * m
    pale = np.clip(s.edge * 0.5 + step(0.62, 0.85, s.noise(0.012, 3)) * 0.35, 0, 1) * m
    s.lay(pale * 0.4, (0.050, 0.049, 0.047), 0.7)
    s.high += (s.noise(0.02, 4, 3) - 0.5) * 0.0016 * m
    arm = np.abs(x) > 0.23
    def seam(d, m, thread=True):
        """A double row of stitches along a line, and the ridge of folded cloth between."""
        s.high += np.exp(-(d / 0.004) ** 2) * 0.0007 * m
        if thread:
            along = y * 1.0 + x * 0.6
            for o in (-0.007, 0.007):
                k = np.exp(-((d - o) / 0.0009) ** 2) * m
                dash = step(0.25, 0.4, np.abs(((along / 0.0055) % 1) - 0.5) * 2)
                s.high -= k * 0.0006
                s.high += k * dash * 0.0008
                s.lay(k * dash * 0.7, (0.045, 0.045, 0.047), 0.6)
    seam(np.abs(x) - 0.034, m * (z > 0) * ~arm)
    seam(y - 1.02, m * ~arm)
    seam(np.where(np.abs(x) < 0.3, np.abs(x) - 0.212, 1), m * (y > 1.15))
    seam(y - y[m > 0].min() - 0.035, m)
    seam(around - 0.26, m * ~arm)
    seam(around + 0.26, m * ~arm)
    # snaps down the front
    for k in range(9):
        c = np.hypot(x - 0.016, y - (1.0 - k * 0.075)) if k < 8 else np.full(len(x), 1.0)
        on = m * (z > 0)
        s.lay(on * step(0.0085, 0.0078, c), (0.10, 0.10, 0.105), 0.35, 1.0)
        s.high += on * 0.0012 * step(0.0085, 0.006, c)
    # knit
    m = one['knit']
    s.lay(m, (0.010, 0.010, 0.011), 0.85)
    s.high += np.abs(np.sin(around / 0.0011)) * 0.0004 * m
    # trousers
    m = one['pants']
    s.lay(m, np.array([0.014, 0.0145, 0.016]) * (0.7 + 0.6 * s.noise(0.05, 5))[:, None], 0.72)
    s.high += (s.noise(0.015, 6) - 0.5) * 0.0018 * m
    # vest: coarse nylon with rows of webbing sewn on
    m = one['cordura']
    s.lay(m, np.array([0.026, 0.027, 0.029]) * (0.8 + 0.4 * s.noise(0.04, 7))[:, None], 0.74)
    weave((around, y), 0.0016, 0.00010, m)
    # molded lines in the big plates, front and back
    for c in (0.0, np.pi * 0.17):
        d = np.abs((around - c + np.pi * 0.17) % (2 * np.pi * 0.17) - np.pi * 0.17)
        flat = one['polymer'] * (d < 0.13) * (y > 1.22) * (y < 1.49) * (np.abs(x) < 0.2)
        for line in (np.abs(d - 0.092 + 0.35 * np.maximum(y - 1.40, 0)), np.abs(y - 1.262 - 0.0 * d)):
            s.high -= flat * np.exp(-(line / 0.0016) ** 2) * 0.0012
        ribs = flat * (d < 0.055) * step(1.300, 1.302, y) * step(1.352, 1.350, y)
        s.high += ribs * 0.0014 * step(0.30, 0.42, np.abs(((y - 1.30) / 0.0105) % 1 - 0.5) * 2)
    row = ((y - 1.10) % 0.038)
    web = step(0.0, 0.0015, row) * step(0.0255, 0.024, row) * m * (y > 1.10) * (y < 1.36)
    s.high += web * 0.0010
    s.lay(web * 0.8, (0.020, 0.0205, 0.022), 0.6)
    s.high += web * np.sin(row / 0.0022 * 2 * np.pi) * 0.00006
    tack = np.exp(-(((around + 0.019) % 0.038 - 0.019) / 0.0012) ** 2) * web
    s.high -= tack * 0.0009
    m = one['strap']
    s.lay(m, (0.018, 0.018, 0.019), 0.6)
    s.high += np.sin(y / 0.0015 * 2 * np.pi) * 0.00008 * m
    # leather: gloves and boots
    for k, c, r in (('glove', (0.020, 0.0185, 0.017), 0.60), ('boot', (0.012, 0.0115, 0.011), 0.38)):
        m = one[k]
        s.lay(m, np.array(c) * (0.75 + 0.5 * s.noise(0.03, 9))[:, None], r)
        cells = np.abs(s.noise(0.0022, 10, 2, at=s.R) - 0.5)
        s.high += step(0.0, 0.12, cells) * 0.00016 * m
        s.rough += (s.noise(0.015, 11) - 0.5) * 0.25 * m
        s.lay(s.edge * 0.4 * m, (0.055, 0.048, 0.040), 0.5)
    laces = one['boot'] * (np.abs(np.abs(x) - 0.21) < 0.026) * step(0.10, 0.12, y) * (s.G[:, 2] > 0.25)
    r = (y % 0.022) / 0.022
    s.high += laces * np.exp(-((r - 0.5) / 0.16) ** 2) * 0.0028
    s.lay(laces * np.exp(-((r - 0.5) / 0.2) ** 2), (0.008, 0.008, 0.008), 0.8)
    s.lay(one['sole'], (0.010, 0.010, 0.010), 0.8)
    # hard parts: molded plastic, sprayed shell, both knocked about
    p = one['polymer']
    s.lay(p, (0.022, 0.023, 0.025), 0.50)
    s.high += (s.noise(0.0007, 12, 2) - 0.5) * 0.00006 * p
    sh = one['shell']
    s.lay(sh, (0.034, 0.036, 0.040), 0.42)
    s.high += (s.noise(0.0012, 13, 2) - 0.5) * 0.00004 * sh
    s.lay(one['rubber'], (0.012, 0.012, 0.012), 0.75)
    s.lay(one['black'], (0.003, 0.003, 0.003), 0.9)
    s.lay(one['metal'], (0.22, 0.22, 0.23), 0.35, 1.0)
    # marks: a number on the brow, a line on each shoulder
    head = s.W[:, s.bones.index('head')] > 0.5
    n7 = a.label(300, 150, lambda d, w, h: write(d, '07-4', w / 2, 0, 130, '#c9c7be', middle=True, weight=800))
    rub = step(0.30, 0.45, s.noise(0.006, 14))
    for sx in (-1, 1):
        at = s.P[head & (sh > 0) & (np.abs(s.R[:, 0] - sx * 0.118) < 0.01) & (np.abs(y - 1.835) < 0.01)]
        if len(at):
            s.stamp(n7, at.mean(0), (0.10 * sx, 0, -sx), (0, 1, 0), 0.075, rough=0.5, wear=rub)
    pt = one['patch'] > 0
    c = s.P[pt].mean(0)
    s.lay(one['patch'], (0.020, 0.020, 0.021), 0.8)
    s.stamp(a.label(520, 220, lambda d, w, h: write(d, 'K-07 警', w / 2, 40, 120, '#b9b6ab', middle=True, weight=800)), c, (1, 0, 0.02), (0, 1, 0), 0.078, rough=0.8)
    chip = a.chips(s, p + sh, seed=15, much=0.80, size=0.007, thick=0.0002, bare=(0.075, 0.075, 0.078))
    a.scratches(s, p + sh, 120, seed=16, long=0.05, color=np.array([0.10, 0.10, 0.105]))
    # visor: black glass that a sleeve wiped once
    g = one['visor']
    s.lay(g, (0.004, 0.004, 0.0055), 0.045, 0.0)
    s.rough += g * (0.10 * step(0.55, 0.8, s.noise(0.03, 17, stretch=(3, 0.6, 1))) + 0.02 * s.noise(0.004, 18))
    a.scratches(s, g, 14, seed=19, long=0.03, depth=0.000004, color=np.array([0.012, 0.012, 0.014]))
    # dust in the folds first, then the rain on top of it
    s.lay(s.hollow * 0.55 * (1 - g), (0.022, 0.020, 0.018), 0.85)
    road = step(0.55, 0.05, y) * s.noise(0.02, 20)
    s.lay(road * 0.5, (0.035, 0.031, 0.027), 0.8)
    wet = np.clip(step(0.05, 0.75, s.G[:, 1]) * (0.4 + 0.9 * s.noise(0.05, 21)), 0, 1) * np.clip(s.sky * 1.6, 0, 1)
    cloth = one['coat'] + one['cordura'] + one['strap'] + one['knit'] + one['pants']
    s.color *= (1 - 0.45 * wet * cloth)[:, None]
    s.rough -= wet * (0.36 * cloth + 0.16 * (p + sh + one['glove']))
    # drops that stand on everything that doesn't drink them
    cell = 0.0042
    q = s.P / cell
    i = np.floor(q)
    h = np.sin((i * [127.1, 311.7, 74.7]).sum(1)) * 43758.5
    h = h - np.floor(h)
    j = np.stack([np.modf(np.abs(np.sin((i * k).sum(1)) * 9187.3))[0] for k in ([12.9, 78.2, 37.7], [93.9, 67.3, 11.1], [45.3, 21.7, 88.8])], 1)
    d = np.linalg.norm(q - i - (0.3 + 0.4 * j), axis=1)
    size = 0.14 + 0.16 * j[:, 0]
    hold = np.clip(s.sky * 1.4, 0, 1) * (0.35 + 0.65 * step(-0.6, 0.6, s.G[:, 1]))
    bead = np.sqrt(np.clip(1 - (d / size) ** 2, 0, 1)) * (h < 0.40 * hold) * np.clip(g + p + sh + one['coat'] * 0.8 + one['glove'], 0, 1)
    s.high += bead * size * cell * 0.75
    s.lay(step(0.05, 0.3, bead), None, 0.03)
    s.glow = (np.array([1.0, 0.33, 0.05]) * one['led'][:, None]).astype(np.float32)


def main():
    v = body()
    skin, sf, _ = compact(v, group('body')[0])
    rig = Rig(v)
    path = f'{OUT}/guard-weights.npy'
    if os.path.exists(path):
        sw = np.load(path)
    else:
        sw = rig.heat(skin, sf)
        np.save(path, sw)
    from scipy.spatial import cKDTree
    tree = cKDTree(skin)

    def weights(p):
        d, i = tree.query(p, k=6)
        k = 1 / (d + 0.004)
        return (sw[i] * k[:, :, None]).sum(1) / k.sum(1)[:, None]
    steps = 9
    frames = [rig.bend(skin, sw, POSE, t) for t in np.linspace(0, 1, steps)]
    a, f, w = coat(v, rig, weights)
    print('coat', len(a), 'loops', [len(q) for q in edge_loops(f)])
    if 'raw' in sys.argv:
        dress.view([(skin, sf, (0.6, 0.4, 0.3), 0.5, 0), (a, f, (0.05, 0.05, 0.06), 0.6, 0), (frames[-1] + [1.3, 0, 0], sf, (0.6, 0.4, 0.3), 0.5, 0)], 'out/forge/look/guard.png', eye=(0.6, 1.2, 5), at=(0.6, 0.95, 0), lens=50, size=(900, 800))
        return
    a, f, w = finer(a, f, w)
    belt = joint(v, BASE_WAIST)[1] + 0.05
    neck_y = joint(v, 'neck01____head')[1]
    def collar(q):
        return np.clip((q[:, 1] - neck_y + 0.005) / 0.02, 0, 1)
    pin = np.exp(-((a[:, 1] - belt) / 0.018) ** 2) * (w[:, :3].sum(1) > 0.6) + collar(a)
    pin[pin < 0.05] = 0
    target = a.copy()
    near = np.exp(-((a[:, 1] - belt) / 0.03) ** 2)[:, None] * (w[:, :3].sum(1) > 0.6)[:, None]
    mid = np.array([0, 0, a[np.abs(a[:, 1] - belt) < 0.02][:, 2].mean()])
    target = target - unit((a - mid) * [1, 0, 1]) * near * 0.022
    moves = [rig.bend(a * (1 - min(1, t * 2)) + target * min(1, t * 2), w, POSE, t) for t in np.linspace(0, 1, steps)]
    out = dress.drape(a, f, (np.clip(pin, 0, 1), moves), frames, sf, frames=70, settle=30, fold=0.35, shrink=-0.035, stiff=20)
    # Then every patch in four, and a moment more to let small folds find their place.
    rest = finer(a, f)[0]
    a, f, w = finer(out, f, w)
    pin = np.exp(-((a[:, 1] - belt) / 0.018) ** 2) * (w[:, :3].sum(1) > 0.6) + collar(a)
    out = dress.drape(a, f, (np.clip(pin, 0, 1), [a, a]), [frames[-1], frames[-1]], sf, frames=12, settle=6, fold=0.22, shrink=-0.012, stiff=15, quality=5)
    np.savez(f'{OUT}/guard-coat.npz', v=out, f=f, w=w, rest=rest)
    s, sg = out, f
    things = [(frames[-1], sf, (0.6, 0.4, 0.3), 0.5, 0), (s, sg, (0.05, 0.05, 0.06), 0.55, 0)]
    dress.view(things + [(q + [1.3, 0, 0] if False else dress.about(np.array([0.0, 1, 0]), 2.2).dot(q.T).T + [1.3, 0, 0], g, *r) for q, g, *r in things], 'out/forge/look/guard.png', eye=(0.65, 1.2, 5), at=(0.65, 0.95, 0), lens=50, size=(1000, 800))


if __name__ == '__main__':
    make() if 'make' in sys.argv else main()
