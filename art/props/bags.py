"""Four full trash bags in a heap against a wall, tied by hand. The sheet is simulated round what is in it. See bags.md."""
import os
import numpy as np
from kit import move, rot_x, rot_y, rot_z, scale, smooth

EYES = [((0.7, 1.05, 2.2), (0.0, 0.30, 0.35), 42), ((-0.35, 0.85, 1.25), (-0.15, 0.36, 0.38), 50)]
BEVEL = 0.002
RINGS, ROUND = 88, 132


def ball(c, r, squash=(1, 1, 1), flat=0.0, k=14):
    """A lump. flat pushes it toward a box: bottles, cartons, food trays."""
    th, ph = np.meshgrid(np.linspace(0, 2 * np.pi, 2 * k, endpoint=False), np.linspace(0.02, np.pi - 0.02, k), indexing='ij')
    d = np.stack([np.sin(ph) * np.cos(th), np.cos(ph), np.sin(ph) * np.sin(th)], -1).reshape(-1, 3)
    d /= (1 - flat) + flat * np.abs(d).max(1, keepdims=True)
    v = d * r * np.array(squash) + c
    i, j = np.meshgrid(np.arange(2 * k), np.arange(k - 1), indexing='ij')
    a, b = (i * k + j).ravel(), (((i + 1) % (2 * k)) * k + j).ravel()
    return v, np.stack([a, b, b + 1, a + 1], 1)


def sheet(seed, wide, tall):
    """The bag before it settles: round, slack, gathered at the neck."""
    rng = np.random.default_rng(seed)
    t = np.linspace(0, 1, RINGS)
    a = np.linspace(0, 2 * np.pi, ROUND, endpoint=False)
    r = wide * np.interp(t, [0, 0.10, 0.25, 0.45, 0.62, 0.78, 0.90, 1], [0.03, 0.55, 0.96, 1.05, 0.98, 0.66, 0.26, 0.055])
    y = tall * np.interp(t, [0, 0.10, 0.25, 0.45, 0.62, 0.78, 0.90, 1], [0.0, 0.01, 0.12, 0.38, 0.66, 0.88, 0.97, 1.06]) + 0.012
    pleat = sum(np.sin(k * a + rng.uniform(0, 6)) / k ** 0.5 for k in (9, 14, 19, 26)) * 0.13
    rr = r[:, None] * (1 + pleat * (np.clip((t - 0.45) / 0.45, 0, 1) ** 1.5)[:, None])
    v = np.stack([rr * np.cos(a), np.repeat(y[:, None], ROUND, 1), rr * np.sin(a)], -1)
    i, j = np.meshgrid(np.arange(RINGS - 1), np.arange(ROUND), indexing='ij')
    q = (i * ROUND + j).ravel(), (i * ROUND + (j + 1) % ROUND).ravel()
    return v.reshape(-1, 3), np.stack([q[0], q[0] + ROUND, q[1] + ROUND, q[1]], 1)


def bag(seed, wide=0.25, tall=0.52):
    path = f'out/forge/bags/{seed}.npz'
    if not os.path.exists(path):
        from dress import drape
        rng = np.random.default_rng(seed)
        parts = [ball((0, -0.5, 0), 0.5, (3, 1, 3), 1.0)]
        for _ in range(15):
            p = rng.normal(0, 1, 3)
            p = p / np.linalg.norm(p) * rng.uniform(0.4, 1.0) ** 0.5
            r = rng.uniform(0.055, 0.105)
            c = np.array([p[0] * (wide * 0.92 - r), max(r + 0.01, tall * 0.42 + p[1] * tall * 0.36), p[2] * (wide * 0.92 - r)])
            parts.append(ball(c, r, rng.uniform(0.7, 1.25, 3), rng.choice([0, 0.6, 0.95])))
        parts.append(ball((0, tall * 0.42, 0), wide * 0.62))
        at, bv, bf = 0, [], []
        for a, b in parts:
            bv.append(a)
            bf.append(b + at)
            at += len(a)
        bv, bf = np.concatenate(bv), np.concatenate(bf)
        v, f = sheet(seed, wide, tall)
        os.makedirs('out/forge/bags', exist_ok=True)
        out = drape(v, f, None, [bv, bv], bf, frames=46, settle=30, mass=0.09, stiff=22, fold=0.10, gap=0.004, shrink=-0.10, quality=6)
        np.savez(path, v=out, f=f)
    z = np.load(path)
    return z['v'], z['f']


def build(w):
    for seed, m in ((3, move(-0.27, 0, 0.27) @ rot_y(20)), (4, move(0.24, 0, 0.29) @ rot_y(130)), (3, move(0.02, 0.03, 0.66) @ rot_y(200) @ rot_x(-10) @ scale(0.86, 0.80, 0.9)), (4, move(-0.03, 0.375, 0.26) @ rot_y(-40) @ rot_z(16) @ scale(0.88, 0.78, 0.88))):
        v, f = bag(seed)
        t = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]])
        n = smooth(v, t)
        c = v.mean(0)
        if ((v - c) * n).sum() < 0:
            t, n = t[:, ::-1], -n
        top = v[-ROUND:].mean(0)
        with w.push(m):
            w.add('film', v, n, np.zeros((len(v), 2)), t)
            with w.push(move(*top)):
                # the knot, and two ears of film
                w.tube('film', [(0.017 * np.cos(a), 0.004 + 0.006 * np.sin(2 * a), 0.017 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 14, endpoint=False)], 0.012, 9, closed=True)
                for s in (-1, 1):
                    ear(w, s, seed)


def ear(w, s, seed):
    rng = np.random.default_rng(seed * 7 + s)
    u, t = np.meshgrid(np.linspace(-1, 1, 25), np.linspace(0, 1, 18), indexing='ij')
    wide = 0.010 + 0.060 * t ** 0.8
    x = s * (0.010 + 0.085 * t)
    y = 0.012 + 0.055 * np.sin(t * 2.3) + 0.012 * np.sin(u * 7 + rng.uniform(0, 6)) * t
    z = u * wide + 0.010 * np.sin(t * 6 + u * 2)
    v = np.stack([x + 0.008 * np.sin(u * 9) * t, y, z], -1).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(24), np.arange(17), indexing='ij')
    a = (i * 18 + j).ravel()
    f = np.concatenate([np.stack([a, a + 18, a + 19], 1), np.stack([a, a + 19, a + 1], 1)])
    n = smooth(v, f)
    w.add('film', v, n, np.zeros((len(v), 2)), f)
    w.add('film', v - n * 0.0012, -n, np.zeros((len(v), 2)), f[:, ::-1])


def age(s):
    import wear as a
    from wear import step
    m = s.of('film')
    # Black film with a grey cast where it's stretched thin over something.
    s.lay(m, np.array([0.016, 0.0165, 0.018]) * (0.75 + 0.5 * s.noise(0.08, 1))[:, None], 0.30)
    s.lay(m * step(0.45, 0.9, s.edge) * 0.5, (0.045, 0.046, 0.050), 0.36)
    crease = np.abs(s.noise(0.018, 2, 3, stretch=(1, 0.5, 1)) - 0.5)
    s.high += m * np.exp(-(crease / 0.035) ** 2) * 0.0009
    s.high += m * (s.noise(0.006, 3, 3) - 0.5) * 0.0006
    s.rough += m * (s.noise(0.03, 4) - 0.5) * 0.18
    a.grime(s, 0.5)
    a.dust(s, 0.7)
    s.lay(step(0.09, 0.0, s.P[:, 1]) * s.noise(0.02, 5) * 0.8, (0.050, 0.044, 0.038), 0.75)
