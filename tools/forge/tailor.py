"""Cuts coats and boots to a body. Used by everybody who gets dressed."""
import os
import sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dress  # noqa: E402
from dress import Rig, compact, edge_loops, finer, normals, relax, slit  # noqa: E402
from human import group, joint  # noqa: E402
from kit import Kit, smooth, unit  # noqa: E402

OUT = 'out/forge/people'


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


def coat(v, rig, w_all, low=0.40, flare=(0.075, 0.085), open_front=True, rows_up=4, up=0.018, room=0.034):
    tights = group('helper-tights')[0]
    waist = joint(v, BASE_WAIST)[1] + 0.02
    keep = v[tights][:, :, 1].min(1) > waist
    a, f, idx = compact(v, tights[keep])
    w = w_all(a)
    n = normals(a, f)
    arm = np.clip(w[:, [i for i, b in enumerate(rig.names) if b[:3] in ('arm', 'for', 'han')]].sum(1), 0, 1)
    a = relax(a + n * (room - 0.006 * arm)[:, None], f, 6)
    loops = sorted(edge_loops(f), key=lambda q: a[q][:, 1].mean())
    hem = loops[0]
    ring = a[hem].copy()
    mid = ring.mean(0)
    ring[:, 1] = ring[:, 1].min() - 0.01
    out = unit((ring - mid) * [1, 0, 1])
    rows, y0, y1 = [], ring[0, 1], low
    count = 22
    for i in range(1, count + 1):
        t = i / count
        wide = flare[0] * min(1, t * 3.0) + flare[1] * t
        p = ring + out * wide
        p[:, 1] = y0 + (y1 - y0) * t
        rows.append(p)
    a, f, w = grow(a, f, w, hem, rows)
    if open_front:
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
    a, f, w = grow(a, f, w, neck, [top + out * (0.012 * i) + [0, up * i, 0.002 * i] for i in range(1, rows_up + 1)])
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


def boots(me, v, skin, weights, rig, pose, mat='boot', sole='sole', high=0.345, lift=0.026, toe=0.013, tread=True):
    """Footwear lasted round the foot, with room at the toes, on a sole."""
    from scipy.ndimage import gaussian_filter
    for side in 'LR':
        s = 1 if side == 'L' else -1
        foot = skin[(skin[:, 1] < 0.42) & (skin[:, 0] * s > 0)]
        rows, turns = np.arange(0.0, high, 0.0125), np.linspace(0, 2 * np.pi, 72, endpoint=False)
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
        far = gaussian_filter(np.array(far), (1.3, 1.6), mode=('nearest', 'wrap')) + toe + 0.006 * (rows[:, None] > 0.30)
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
        me.cloth(mat, rig.bend(c0, bw, pose), bf, bw, c0)
        k2 = Kit()
        with k2.push(np.array([[1, 0, 0, 0], [0, 0, 1, 0], [0, -1, 0, 0], [0, 0, 0, 1.0]])):
            k2.extrude(sole, np.c_[line[:, 0], -line[:, 1]], 0.004, lift + 0.006, 0.003)
            for zz in np.arange(-0.05, 0.24, 0.024) if tread else ():
                w0 = np.interp(zz, np.sort(line[:, 1]), np.linspace(0, 1, len(line)))
                xs = line[np.abs(line[:, 1] - zz) < 0.02][:, 0]
                if len(xs) > 1:
                    k2.box(sole, xs.min() + 0.004, -zz - 0.007, 0.0, xs.max() - 0.004, -zz + 0.007, 0.006, 0.001)
        me.hard(k2, f'foot.{side}')


def sew(v, pose, name, belted=True, stiff=20, fold=0.35, shrink=-0.035, fine=True, **cut):
    """Cuts a coat for this body, lets it hang while the body takes its pose, and keeps the result."""
    skin, sf, _ = compact(v, group('body')[0])
    rig = Rig(v)
    path = f'{OUT}/{name}-weights.npy'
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
    frames = [rig.bend(skin, sw, pose, t) for t in np.linspace(0, 1, steps)]
    a, f, w = coat(v, rig, weights, **cut)
    print('coat', len(a), 'loops', [len(q) for q in edge_loops(f)])
    if 'raw' in sys.argv:
        dress.view([(skin, sf, (0.6, 0.4, 0.3), 0.5, 0), (a, f, (0.05, 0.05, 0.06), 0.6, 0), (frames[-1] + [1.3, 0, 0], sf, (0.6, 0.4, 0.3), 0.5, 0)], f'out/forge/look/{name}.png', eye=(0.6, 1.2, 5), at=(0.6, 0.95, 0), lens=50, size=(900, 800))
        return
    # Stiff cloth is worked out on large patches, which can only bend in large folds.
    a, f, w = finer(a, f, w) if fine else (a, f, w)
    belt = joint(v, BASE_WAIST)[1] + 0.05
    neck_y = joint(v, 'neck01____head')[1]
    def collar(q):
        return np.clip((q[:, 1] - neck_y + 0.005) / 0.02, 0, 1)
    pin = belted * np.exp(-((a[:, 1] - belt) / 0.018) ** 2) * (w[:, :3].sum(1) > 0.6) + collar(a)
    pin[pin < 0.05] = 0
    target = a.copy()
    near = belted * np.exp(-((a[:, 1] - belt) / 0.03) ** 2)[:, None] * (w[:, :3].sum(1) > 0.6)[:, None]
    mid = np.array([0, 0, a[np.abs(a[:, 1] - belt) < 0.02][:, 2].mean()])
    target = target - unit((a - mid) * [1, 0, 1]) * near * 0.022
    moves = [rig.bend(a * (1 - min(1, t * 2)) + target * min(1, t * 2), w, pose, t) for t in np.linspace(0, 1, steps)]
    out = dress.drape(a, f, (np.clip(pin, 0, 1), moves), frames, sf, frames=70, settle=30, fold=fold, shrink=shrink, stiff=stiff, gap=0.006 if fine else 0.011)
    # Then every patch in four, and a moment more to let small folds find their place. Stiff cloth has none.
    if not fine:
        a, (out, f, w) = finer(a, f)[0], finer(out, f, w)
        out = relax(out, f, 2)
    rest = finer(a, f)[0]
    a, f, w = finer(out, f, w)
    pin = belted * np.exp(-((a[:, 1] - belt) / 0.018) ** 2) * (w[:, :3].sum(1) > 0.6) + collar(a)
    out = a if not fine else dress.drape(a, f, (np.clip(pin, 0, 1), [a, a]), [frames[-1], frames[-1]], sf, frames=12, settle=6, fold=fold * 0.6, shrink=shrink / 3, stiff=stiff * 0.75, quality=5)
    np.savez(f'{OUT}/{name}-coat.npz', v=out, f=f, w=w, rest=rest)
    s, sg = out, f
    things = [(frames[-1], sf, (0.6, 0.4, 0.3), 0.5, 0), (s, sg, (0.05, 0.05, 0.06), 0.55, 0)]
    dress.view(things + [(dress.about(np.array([0.0, 1, 0]), 2.2).dot(q.T).T + [1.3, 0, 0], g, *r) for q, g, *r in things], f'out/forge/look/{name}.png', eye=(0.65, 1.2, 5), at=(0.65, 0.95, 0), lens=50, size=(1000, 800))
