"""The beer crate, full: twenty bottles of brown glass, some opened, two missing. See bottles.md."""
import os
import sys
import numpy as np
from kit import move, rot_y

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import crate  # noqa: E402

EYES = [((0.55, 0.62, 0.85), (0, 0.17, 0), 45), ((0.18, 0.55, 0.36), (0.02, 0.27, 0.02), 50)]
BEVEL = 0.0010
NEAR = 0.02


def bottle(w, glass, capped):
    prof = [(0.0, 0.006), (0.022, 0.003), (0.026, 0.0), (0.0290, 0.002), (0.0305, 0.007), (0.0305, 0.140), (0.0295, 0.156), (0.0255, 0.178), (0.0185, 0.202), (0.0150, 0.222), (0.0135, 0.258), (0.0132, 0.268)]
    w.lathe(glass, prof, 30)
    w.lathe(glass, [(0.0132, 0.268), (0.0152, 0.270), (0.0154, 0.276), (0.0138, 0.279), (0.0136, 0.285), (0.0125, 0.2875), (0.0095, 0.2875), (0.0092, 0.270), (0.0, 0.262)], 24)
    if capped:
        k = 42
        a = np.linspace(0, 2 * np.pi, k, endpoint=False)
        r = 0.0158 + 0.0008 * (np.arange(k) % 2)
        w.lathe('cap', [(0.0146, 0.2795), (0.0160, 0.2820), (0.0154, 0.2885), (0.0135, 0.2905), (0.0, 0.2912)], 28)
        for i in range(0, k, 2):
            w.box('cap', r[i] * np.cos(a[i]) - 0.0009, 0.2795, r[i] * np.sin(a[i]) - 0.0009, r[i] * np.cos(a[i]) + 0.0009, 0.2850, r[i] * np.sin(a[i]) + 0.0009, 0.0004)


def build(w):
    crate.build(w)
    rng = np.random.default_rng(12)
    xs, zs = np.linspace(-0.2225, 0.2225, 6), np.linspace(-0.1825, 0.1825, 5)
    for i in range(5):
        for j in range(4):
            if (i, j) in ((3, 1), (0, 3)):
                continue
            x, z = (xs[i] + xs[i + 1]) / 2 + rng.uniform(-0.005, 0.005), (zs[j] + zs[j + 1]) / 2 + rng.uniform(-0.005, 0.005)
            with w.push(move(x, 0.0102, z) @ rot_y(rng.uniform(0, 360))):
                bottle(w, 'brown' if rng.random() < 0.85 else 'green', rng.random() < 0.75)


def age(s):
    import wear as a
    from wear import step
    glass = s.of('brown') + s.of('green')
    crate.age(s)
    y = s.P[:, 1]
    # glass drawn as a dark coat: it holds what's in it, so little light comes through
    fill = step(0.225, 0.218, y)
    s.lay(s.of('brown'), np.array([0.052, 0.019, 0.006]) + np.outer(1 - fill, [0.045, 0.020, 0.008]), 0.07, 0.0)
    s.lay(s.of('green'), np.array([0.010, 0.036, 0.016]) + np.outer(1 - fill, [0.015, 0.045, 0.022]), 0.07, 0.0)
    band = glass * step(0.055, 0.057, y) * step(0.142, 0.140, y)
    s.lay(band, np.array([0.60, 0.55, 0.42]) * (0.85 + 0.2 * s.noise(0.02, 21))[:, None], 0.55)
    s.lay(band * (np.abs(y - 0.099) < 0.017), (0.36, 0.030, 0.020), 0.5)
    s.lay(band * (np.exp(-((y - 0.066) / 0.0012) ** 2) + np.exp(-((y - 0.132) / 0.0012) ** 2)), (0.45, 0.30, 0.08), 0.35)
    s.high += band * 0.0001
    s.lay(glass * step(0.55, 0.7, s.noise(0.015, 22)) * 0.35, None, 0.30)
    c = s.of('cap')
    s.lay(c, (0.42, 0.035, 0.025), 0.28, 0.3)
    s.lay(c * (s.hollow * 0.5 + 0.6 * step(0.65, 0.8, s.noise(0.006, 23))), (0.30, 0.27, 0.22), 0.4, 0.9)
    a.dust(s, 0.4)
