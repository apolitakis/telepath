"""A beer crate for twenty bottles, 445 x 365 x 315 mm, sun-bleached plastic. See crate.md."""
import numpy as np
from kit import move

EYES = [((0.65, 0.62, 0.95), (0, 0.14, 0), 45)]
BEVEL = 0.0015


def build(w):
    c = 'rubber#b88412'
    W, D, H, t = 0.2225, 0.1825, 0.315, 0.005
    def side(half, z, axis):
        """One wall with its holes and ribs, seen from outside."""
        def bar(a, y0, b, y1, out=0.0, thick=t):
            z0, z1 = z - thick, z + out
            if axis == 0:
                w.box(c, a, y0, z0, b, y1, z1, 0.0012) if z > 0 else w.box(c, a, y0, -z1, b, y1, -z0, 0.0012)
            else:
                w.box(c, z0, y0, a, z1, y1, b, 0.0012) if z > 0 else None
        return bar
    for sign in (1, -1):
        for axis, half, z in ((0, W, D), (1, D, W)):
            def bar(a, y0, b, y1, out=0.0, thick=t):
                lo, hi = sorted((sign * (z - thick), sign * (z + out)))
                if axis == 0:
                    w.box(c, a, y0, lo, b, y1, hi, 0.0012)
                else:
                    w.box(c, lo, y0, a, hi, y1, b, 0.0012)
            bar(-half, 0.0, half, 0.030, 0.0)
            bar(-half, 0.075, half, 0.165, 0.0)
            bar(-half, 0.285, half, H, 0.004)
            bar(-half, 0.205, half, 0.222, 0.0)
            for q in np.linspace(-half + 0.012, half - 0.012, 7 if axis == 0 else 6):
                bar(q - 0.006, 0.0, q + 0.006, H - 0.02, 0.003)
            bar(-half - 0.003, 0.0, -half + 0.022, H, 0.004)
            bar(half - 0.022, 0.0, half + 0.003, H, 0.004)
            if axis == 1:
                bar(-0.055, 0.222, 0.055, 0.236, 0.008)
    w.box(c, -W + 0.004, 0.004, -D + 0.004, W - 0.004, 0.010, D - 0.004)
    for x in np.linspace(-W, W, 6)[1:-1]:
        w.box(c, x - 0.0015, 0.01, -D + 0.004, x + 0.0015, 0.19, D - 0.004)
    for z in np.linspace(-D, D, 5)[1:-1]:
        w.box(c, -W + 0.004, 0.01, z - 0.0015, W - 0.004, 0.19, z + 0.0015)


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    m = np.ones(len(s.P))
    for sign in (1, -1):
        s.stamp(a.label(700, 150, lambda d, w, h: write(d, '月見ビール', w / 2, 0, 130, '#7a1a14', middle=True, weight=800)), (0, 0.120, sign * 0.1825), (sign, 0, 0), (0, 1, 0), 0.30, rough=0.5, wear=step(0.3, 0.5, s.noise(0.012, 131)))
        s.stamp(a.label(300, 200, lambda d, w, h: write(d, '月', w / 2, 0, 180, '#7a1a14', middle=True, weight=800)), (sign * 0.2225, 0.120, 0), (0, 0, -sign), (0, 1, 0), 0.10, rough=0.5, wear=step(0.3, 0.5, s.noise(0.012, 132)))
    a.sun(s, 1.6)
    s.lay(s.edge * (0.3 + 0.7 * s.noise(0.02, 133)) * 0.55, (0.50, 0.36, 0.13), 0.75)
    a.scratches(s, m, 120, seed=134, long=0.08, color=np.array([0.5, 0.38, 0.17]))
    a.grime(s, 1.2)
    a.dust(s, 0.7)
