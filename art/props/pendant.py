"""An enamel lamp on its cable, as it hangs over tables. 0.38 x 1.55 m. Origin: where the cable leaves the ceiling. See pendant.md."""
import numpy as np
from kit import circle, move, rot_x

EYES = [((0.55, -1.05, 1.0), (0, -1.32, 0), 36), ((0.35, -1.85, 0.55), (0, -1.40, 0), 46)]
BEVEL = 0.001
NEAR = 0.02
FAR = 0.25
GLOW = 5.0
SCALE = {'enamel': 1.3, 'inner': 1.2, 'cable': 0.5, 'black': 0.7, 'chain': 0.5}
Y = -1.45


def build(w):
    w.lathe('black', [(0.0, -0.045), (0.018, -0.045), (0.045, -0.012), (0.048, 0.0)], 30)
    w.tube('cable', [(0, -0.04, 0), (0.004, -0.5, 0.003), (-0.003, -0.9, -0.002), (0, Y + 0.20, 0)], 0.0042, 8)
    # somebody has tied it shorter once
    for k in range(5):
        a = np.linspace(0, 2 * np.pi, 13)
        w.tube('tape', [(0.0095 * np.cos(q), -0.62 - k * 0.0052 + 0.002 * np.sin(q), 0.006 * np.sin(q)) for q in a], 0.0026, 6)
    # porcelain, a neck of brass, the shade with a rolled rim
    w.lathe('black', [(0.0, Y + 0.145), (0.024, Y + 0.145), (0.026, Y + 0.155), (0.024, Y + 0.20), (0.012, Y + 0.215), (0.0, Y + 0.215)], 30)
    out = [(0.188, Y), (0.191, Y + 0.003), (0.188, Y + 0.007), (0.180, Y + 0.012), (0.150, Y + 0.040), (0.112, Y + 0.064), (0.070, Y + 0.084), (0.045, Y + 0.098), (0.036, Y + 0.120), (0.034, Y + 0.148), (0.026, Y + 0.152)]
    w.lathe('enamel', out, 72)
    w.lathe('inner', [(0.032, Y + 0.118), (0.066, Y + 0.0815), (0.110, Y + 0.0610), (0.148, Y + 0.037), (0.179, Y + 0.0085), (0.188, Y)], 72)
    w.lathe('bulb', [(0.0, Y - 0.008), (0.018, Y - 0.005), (0.029, Y + 0.012), (0.030, Y + 0.028), (0.020, Y + 0.058), (0.014, Y + 0.075), (0.014, Y + 0.12)], 28)
    # a switch on a string of beads, with a mascot at its end
    for k in range(44):
        from kit import ball
        ball(w, 'chain', 0.0019, (0.030 + 0.001 * np.sin(k * 0.4), Y + 0.06 - k * 0.0044, 0.012), 6)
    with w.push(move(0.030, Y - 0.150, 0.012)):
        w.lathe('charm', [(0, -0.022), (0.009, -0.020), (0.012, -0.010), (0.009, 0.0), (0.004, 0.006), (0, 0.008)], 18)


def age(s):
    import wear as a
    from wear import step
    a.basics(s)
    x, y, z = s.P.T
    e, i = s.of('enamel'), s.of('inner')
    s.lay(e, '#1e4a3c', 0.16)
    s.lay(i, '#ece6d4', 0.22)
    s.lay(s.of('cable'), '#171614', 0.7); s.lay(s.of('tape'), '#22201e', 0.5)
    s.lay(s.of('chain'), (0.6, 0.56, 0.48), 0.25, 1.0)
    s.lay(s.of('charm'), '#f2d21a', 0.3)
    hole = a.chips(s, e, seed=5, much=0.32, size=0.006, thick=0.0002)
    # fat that has settled on top for years, with the dust in it, and brown rings by the heat
    up = step(0.2, 0.8, s.G[:, 1])
    s.lay(e * up * step(0.30, 0.80, s.noise(0.02, 6, 4)) * 0.6, (0.085, 0.060, 0.032), 0.55)
    s.lay(i * step(0.11, 0.04, np.hypot(x, z)) * 0.5, (0.22, 0.13, 0.05), 0.4)
    rng = np.random.default_rng(3)
    for _ in range(22):
        q, r = rng.uniform(0, 6.28), rng.uniform(0.06, 0.175)
        s.lay(i * (np.hypot(x - r * np.cos(q), z - r * np.sin(q)) < rng.uniform(0.0008, 0.0018)) * 0.9, (0.02, 0.016, 0.012), 0.5)
    a.grime(s, 0.5)
    d = np.sqrt(x * x + z * z + (y - Y - 0.02) ** 2)
    glow = i[:, None] * s.color * np.array([1.0, 0.80, 0.52]) * (0.62 * np.exp(-((d - 0.03) / 0.16) ** 2) + 0.05)[:, None]
    s.glow = (glow + s.of('bulb')[:, None] * np.array([1.0, 0.82, 0.56])).astype(np.float32)
