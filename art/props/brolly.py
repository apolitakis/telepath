"""The frame of a clear plastic umbrella, open: pole, runner, ribs, handle. Its origin is where a fist holds it, +y goes up the pole. See brolly.md."""
import numpy as np
from kit import rot_y

EYES = [((0.8, 0.75, 1.5), (0, 0.32, 0), 40)]
BEVEL = 0.0006
NEAR = 0.008
TOP, WIDE, DEEP = 0.72, 0.52, 0.25


def rib(t):
    """The same curve as `dome` in src/lab/art/forge/umbrella.ts."""
    return np.stack([WIDE * np.sin(t * 1.12) / np.sin(1.12), TOP - DEEP * (1 - np.cos(t * 1.12)) / (1 - np.cos(1.12)), 0 * t], -1)


def build(w):
    w.tube('chrome', [(0, -0.075, 0), (0, 0.42, 0)], 0.0052, 14)
    w.tube('chrome', [(0, 0.42, 0), (0, TOP + 0.035, 0)], 0.0040, 14)
    w.lathe('white', [(0.0052, 0.405), (0.0075, 0.408), (0.0075, 0.424), (0.0045, 0.428)], 16)
    # handle: a hook of clear white plastic
    a = np.linspace(0, np.pi, 14)
    w.tube('white', [(0, 0.052, 0), (0, -0.02, 0), (0, -0.095, 0), *[(0.026 - 0.026 * np.cos(q), -0.095 - 0.030 * np.sin(q), 0) for q in a[1:]], (0.052, -0.080, 0)], 0.0098, 16)
    # runner with its catch, crown and tip
    run = TOP - 0.235
    w.lathe('white', [(0.0045, run - 0.045), (0.0085, run - 0.044), (0.0085, run - 0.012), (0.013, run - 0.010), (0.013, run), (0.0045, run + 0.001)], 18)
    w.lathe('white', [(0.0042, TOP - 0.022), (0.011, TOP - 0.020), (0.011, TOP - 0.004), (0.0060, TOP - 0.002), (0.0060, TOP + 0.030), (0.0045, TOP + 0.040), (0, TOP + 0.042)], 18)
    for k in range(8):
        with w.push(rot_y(45 * k + 22.5)):
            c = rib(np.linspace(0.012, 1, 20)) - (0, 0.0025, 0)
            w.tube('chrome', c, 0.0015, 6)
            m = rib(np.array([0.50]))[0] - (0, 0.004, 0)
            w.tube('chrome', [(0.011, run - 0.005, 0), m], 0.0014, 6)
            w.tube('white', [m + (-0.006, 0.002, 0), m + (0.006, -0.002, 0)], 0.0030, 8)
            e = rib(np.array([0.985, 1.012]))
            w.tube('white', [e[0] - (0, 0.002, 0), e[1] - (0, 0.002, 0)], 0.0030, 8)


def age(s):
    import wear as a
    a.basics(s)
    s.lay(s.of('white'), (0.55, 0.56, 0.56), 0.25)
    m = s.of('chrome')
    s.lay(m, (0.50, 0.51, 0.53), 0.18, 1.0)
    s.lay(m * a.step(0.62, 0.8, s.noise(0.02, 3)), (0.20, 0.11, 0.06), 0.7, 0.2)
