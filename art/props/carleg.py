"""One leg of a flying car: a strut with two small wheels. y = 0 is the ground, its upper end hides in the car. See carleg.md."""
import numpy as np
import flyer as f
from kit import bend, move, rot_x, rot_z

EYES = [((0.6, 0.35, 0.7), (0, 0.16, 0), 42), ((-0.5, 0.15, 0.8), (0, 0.16, 0), 42)]
BEVEL, NEAR, FAR, OFF = 0.002, 0.03, 0.15, 0.02
SCALE = {'rubber': 1.0}


def build(w):
    w.tube('chrome', [(0, 0.08, 0), (0, 0.42, 0)], 0.022, 24)
    with w.push(move(0, 0, 0)):
        w.lathe('steel', [(0.022, 0.198), (0.036, 0.200), (0.038, 0.206), (0.038, 0.44), (0, 0.44)], 28)
        w.lathe('warn', [(0.0385, 0.215), (0.0392, 0.217), (0.0392, 0.236), (0.0385, 0.238)], 28)
    w.box('steel', -0.030, 0.052, -0.030, 0.030, 0.098, 0.030, 0.008)
    with w.push(move(0, 0.062, 0) @ rot_z(90)):
        w.lathe('steel', [(0, -0.088), (0.012, -0.086), (0.012, 0.086), (0, 0.088)], 16)
        for s in (-1, 1):
            with w.push(move(0, s * 0.056, 0)):
                w.lathe('rubber#0f0f10', [(0.036, -0.022), (0.056, -0.022), (0.0615, -0.014), (0.062, 0), (0.0615, 0.014), (0.056, 0.022), (0.036, 0.022)], 40)
                w.lathe('chrome', [(0, -0.016), (0.030, -0.016), (0.037, -0.021), (0.037, 0.021), (0.030, 0.016), (0, 0.016)], 32)
    # a scissor in front, a hose behind
    w.beam('steel', (0, 0.085, 0.030), (0, 0.140, 0.080), 0.030, 0.010, 0.003)
    w.beam('steel', (0, 0.140, 0.080), (0, 0.215, 0.038), 0.030, 0.010, 0.003)
    for p in ((0, 0.140, 0.080), (0, 0.088, 0.032), (0, 0.213, 0.040)):
        w.tube('chrome', [(-0.024, p[1], p[2]), (0.024, p[1], p[2])], 0.006, 10)
    w.tube('rubber#2a0c08', bend([(0.014, 0.09, -0.028), (0.014, 0.12, -0.070), (0.014, 0.20, -0.060), (0.014, 0.30, -0.042)], 0.03, 5), 0.006, 8)


def age(s, *_):
    import wear as a
    from wear import step
    a.basics(s)
    s.lay(s.of('chrome'), (0.56, 0.565, 0.58), 0.14, 1.0)
    s.lay(s.of('steel'), np.array([0.13, 0.133, 0.14]) * (0.8 + 0.4 * s.noise(0.02, 3))[:, None], 0.42, 0.7)
    s.lay(s.of('warn'), (0.50, 0.28, 0.02), 0.4)
    a.grime(s, 0.5)
    s.lay(step(0.55, 0.85, s.noise(0.02, 9, 4, 0.6)) * 0.7, (0.014, 0.012, 0.010), 0.35)
