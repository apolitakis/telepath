"""The same pigeon in the air: wings open and flat, legs pulled in, tail spread. 66 cm across. Looks toward -z, the middle of its body at the origin. See pigeon.md."""
import numpy as np
from kit import ball
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pigeon import coat, face, feather, loft

EYES = [((-0.55, 0.45, -0.60), (0, 0, 0), 50), ((0.05, 0.95, 0.10), (0, 0, 0.01), 50), ((0.5, -0.45, -0.4), (0, 0, 0), 50)]
BEVEL, NEAR, GLOW, FAR, OFF = 0.0006, 0.012, 1.0, 0.22, 0.03
SCALE = {'body': 1.0, 'eye': 2.0, 'beak': 1.4, 'quill': 0.8, 'wing': 0.9, 'tail': 0.8, 'leg': 0.8}

FLY = [(0.100, 0.006, 0.010, 0.007), (0.078, 0.005, 0.026, 0.017), (0.045, 0.001, 0.043, 0.033), (0.008, -0.002, 0.052, 0.045), (-0.028, -0.002, 0.052, 0.046),
       (-0.060, 0.002, 0.042, 0.039), (-0.085, 0.008, 0.029, 0.029), (-0.103, 0.014, 0.0215, 0.0225), (-0.118, 0.018, 0.0195, 0.0200), (-0.131, 0.020, 0.0185, 0.0185),
       (-0.142, 0.019, 0.0150, 0.0155), (-0.151, 0.015, 0.0095, 0.0105), (-0.157, 0.012, 0.0055, 0.006)]
SHOULDER = 0.040


def build(w):
    loft(w, 'body#7d858f', FLY)
    face(w, 0.012, -0.156)
    for s in (-1, 1):
        w.tube('leg#b4483c', [(s * 0.016, -0.040, 0.030), (s * 0.014, -0.034, 0.058), (s * 0.013, -0.024, 0.078)], 0.0032, 8, taper=[1.1, 0.9, 0.5])
        # the arm and its small feathers, thick in front and thin behind
        def arm(up):
            def f(p, u, t, s=s):
                u, t = (u, t) if (s > 0) != up else (t, u)
                x = SHOULDER - 0.012 + 0.172 * u
                front = -0.046 - 0.020 * np.sin(np.pi * np.clip(u * 1.1, 0, 1)) + 0.030 * u ** 3
                deep = 0.070 - 0.030 * u
                thick = (0.0105 - 0.0070 * u) * np.sin(np.pi * np.clip(t, 0, 1) ** 0.55) * (1 if up else -0.55)
                return np.stack([s * x, 0.014 + 0.010 * np.sin(np.pi * u) + thick, front + deep * t], 1)
            return f
        for up in (True, False):
            w.grid('wing#868e98', (0, 0, 0), (1, 0, 0), (0, 1, 0), 18, 12, bend=arm(up))
        # ten at the arm, reaching back, and ten at the hand that fan outward
        for k in range(10):
            q = k / 9
            x = SHOULDER + 0.006 + 0.098 * q
            feather(w, 'quill#68707a', (s * x, 0.016 + 0.008 * np.sin(np.pi * q * 0.7), -0.012 - 0.006 * q), (s * (x + 0.006 + 0.014 * q), 0.010, 0.082 - 0.006 * q), (0, 1, 0), 0.0112, -0.03, 0.82)
        for k in range(10):
            q = k / 9
            a = np.radians(10 + 62 * q ** 0.95)
            long = 0.112 + 0.060 * np.sin(np.pi * (0.25 + 0.55 * q))
            x0, z0 = SHOULDER + 0.108 + 0.048 * q, -0.016 - 0.022 * q
            feather(w, 'quill#535a63', (s * x0, 0.020 - 0.002 * q, z0), (s * (x0 + np.sin(a) * long), 0.016 + 0.004 * q, z0 + np.cos(a) * long), (0, 1, 0), 0.0140, 0.05, 0.74)
    for k in range(11):
        a = (k - 5) / 5 * 34
        c, d = np.sin(np.radians(a)), np.cos(np.radians(a))
        feather(w, 'tail#737b85', (c * 0.022, 0.006 - 0.0006 * abs(k - 5), 0.078), (c * 0.125, 0.003 - 0.001 * abs(k - 5), 0.070 + d * 0.118), (0, 1, 0), 0.0112, -0.02, 0.85)


def age(s):
    from wear import step
    from stuff import linear
    coat(s, False)
    x, z = np.abs(s.P[:, 0]), s.P[:, 2]
    col = lambda h: np.array(linear(h))
    quill, tail = s.of('quill'), s.of('tail')
    for lo, hi in ((0.022, 0.034), (0.052, 0.066)):
        bar = np.clip(quill + s.of('wing'), 0, 1) * step(lo - 0.003, lo + 0.003, z) * step(hi + 0.003, hi - 0.003, z) * step(0.165, 0.150, x)
        s.lay(bar, col('17181c'), 0.55)
    s.lay(quill * step(0.17, 0.27, x) * 0.85, col('22242a'), 0.5)
    far = np.hypot(s.P[:, 0], z - 0.070)
    s.lay(tail * step(0.088, 0.094, far) * step(0.116, 0.110, far), col('1c1e23'), 0.6)
    # From below most of them are pale.
    under = np.clip(quill + s.of('wing'), 0, 1) * step(0.2, -0.4, s.N[:, 1]) if hasattr(s, 'N') else 0
    s.lay(under * 0.75, col('c3c7cb'), 0.75)
