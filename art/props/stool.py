"""A stacking stool of one piece of plastic, 450 mm high. See stool.md."""
import numpy as np
from kit import circle, move, rot_x, rot_y, rounded


def leg(w, mat):
    """One corner leg: an angle of plastic, rounded outside, that leans out and widens toward the foot. At +x, +z."""
    def cut(edge, long, thick, r):
        a = np.linspace(0, np.pi / 2, 6)
        c, q = edge - r, max(r - thick, 0.0005)
        outer = [(edge - long, edge)] + [(c + r * np.sin(t), c + r * np.cos(t)) for t in a] + [(edge, edge - long)]
        inner = [(edge - thick, edge - long)] + [(c + q * np.cos(t), c + q * np.sin(t)) for t in a] + [(edge - long, edge - thick)]
        return np.array(outer + inner)
    rows = []
    for t in np.linspace(0, 1, 12):
        y = 0.425 * (1 - t)
        p = cut(0.1175 + 0.040 * t + 0.004 * np.exp(-((1 - t) / 0.04) ** 2), 0.046 + 0.010 * t + 0.004 * np.sin(t * 3.1), 0.0045, 0.020)
        rows.append(np.c_[p[:, 0], np.full(len(p), y), p[:, 1]])
    v, k, m = np.array(rows), len(rows[0]), len(rows)
    q = v.reshape(-1, 3)
    i, j = np.meshgrid(np.arange(m - 1), np.arange(k), indexing='ij')
    a, b = (i * k + j).ravel(), (i * k + (j + 1) % k).ravel()
    for x in range(len(a)):
        p = q[[a[x], a[x] + k, b[x] + k, b[x]]]
        w.quad(mat, *p)
    foot = v[-1]
    h = k // 2
    for x in range(h - 1):
        w.quad(mat, foot[x], foot[k - 1 - x], foot[k - 2 - x], foot[x + 1])


def build(w):
    red = 'paint#b3261c'
    for k in range(4):
        with w.push(rot_y(90 * k)):
            leg(w, red)
            # the skirt between two legs, and a rib under it
            w.box(red, -0.1165, 0.352, 0.1115, 0.1165, 0.424, 0.1160, 0.0015)
            w.beam(red, (-0.120, 0.215, 0.1295), (0.120, 0.215, 0.1295), 0.004, 0.022, 0.001)
    with w.push(move(0, 0.43, 0) @ rot_x(-90)):
        ring = rounded(0.27, 0.27, 0.035, 8)
        w.extrude(red, ring, -0.012, 0.012, 0.003)
        w.extrude(red, rounded(0.245, 0.245, 0.03, 8), 0.0115, 0.0175, 0.002)
        w.extrude('black', circle(0.014, 24), 0.0170, 0.0178)


EYES = [((0.6, 0.75, 0.95), (0, 0.22, 0), 45)]
BEVEL = 0.003


def age(s):
    import wear as a
    from wear import step
    p = s.of('paint')
    a.basics(s)
    a.plastic(s, p, rough=0.42)
    top = p * step(0.8, 0.95, s.G[:, 1])
    a.sun(s, 1.0)
    s.lay(s.edge * 0.4 * p, (0.62, 0.16, 0.10), 0.6)
    a.scratches(s, p, 90, seed=181, long=0.09, color=np.array([0.62, 0.2, 0.14]))
    s.rough -= top * 0.10 * s.noise(0.05, 182)
    a.grime(s, 0.9)
    s.lay(step(0.10, 0.0, s.P[:, 1]) * s.noise(0.01, 183), (0.02, 0.018, 0.016), 0.8)
