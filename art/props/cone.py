"""A traffic cone that has been run over. 0.38 x 0.72 x 0.38 m. On the ground at y = 0. See cone.md."""
import numpy as np
from kit import rounded, rot_x

EYES = [((0.7, 0.85, 1.25), (0, 0.34, 0), 42)]
BEVEL = 0.002
NEAR = 0.04
FAR = 0.3


def build(w):
    with w.push(rot_x(-90)):
        w.extrude('rubber#161617', rounded(0.38, 0.38, 0.04, 6), 0.0, 0.032, 0.006)
    c = 'cone#c8401a'
    w.lathe(c, [(0.150, 0.030), (0.150, 0.042), (0.138, 0.050), (0.132, 0.060), (0.0905, 0.330), (0.0915, 0.332), (0.0905, 0.345), (0.0715, 0.460), (0.0725, 0.462), (0.0715, 0.474), (0.0350, 0.690), (0.0335, 0.702), (0.0300, 0.712), (0.0245, 0.714), (0.0230, 0.706), (0.0230, 0.60), (0.0, 0.58)], 48)
    for k in range(4):
        a = np.radians(45 + 90 * k)
        with w.push(rot_x(-90)):
            w.extrude('rubber#161617', rounded(0.05, 0.05, 0.02, 5, 0.150 * np.cos(a), 0.150 * np.sin(a)), 0.030, 0.038, 0.002)


def age(s):
    import wear as a
    from wear import step
    a.basics(s)
    x, y, z = s.P.T
    c = s.of('cone')
    a.plastic(s, c, 3, 0.45, 0.00005)
    bands = c * ((y > 0.205) & (y < 0.325) | (y > 0.400) & (y < 0.500))
    s.lay(bands, (0.66, 0.67, 0.66), 0.22)
    u = np.arctan2(z, x)
    s.high += bands * 0.0004 * np.abs(np.sin(u * 60)) * np.abs(np.sin(y * 420))
    s.high += bands * 0.0006
    lost = bands * step(0.70, 0.715, s.noise(0.022, 11, 4))
    s.lay(lost, (0.50, 0.14, 0.045), 0.6)
    # a tire went over it once
    mark = c * step(0.06, 0.02, np.abs(y - 0.16 - 0.25 * (x + 0.1))) * (z > 0) * step(0.3, 0.6, np.sin(u * 46) * 0.5 + 0.5)
    s.lay(mark * step(0.35, 0.65, s.noise(0.03, 15)) * 0.7, (0.02, 0.02, 0.02), 0.7)
    a.scratches(s, c, 150, seed=12, long=0.08, depth=0.0001)
    a.sun(s, 0.5)
    a.grime(s, 1.0)
    s.lay(step(0.22, 0.0, y) * s.noise(0.01, 13) * 0.85, (0.045, 0.040, 0.032), 0.88)
    a.dust(s, 0.6)
