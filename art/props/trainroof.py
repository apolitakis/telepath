"""3.40 m of a metro car's ceiling, 2.60 m wide, with what hangs from it. The lamp runs along its middle. See train.md."""
import numpy as np
from carriage import SCALE, Car, poster, words
from kit import bend, circle, move, rot_x, rot_y

EYES = [((-1.9, 1.55, 0.35), (0.3, 2.1, 0), 34), ((0.2, 1.5, -0.3), (0.7, 2.2, 0.5), 40), ((0.55, 1.6, 0.0), (1.2, 2.1, 0.0), 46)]
BEVEL, NEAR, FAR, GLOW = 0.002, 0.04, 0.20, 2.2
Y = 2.34


def strap(me, w, x, z, y, lean):
    """A belt around the pipe, a sleeve, a ring."""
    with w.push(move(x, y, z) @ rot_x(lean)):
        w.box('ivory', -0.016, -0.150, -0.003, 0.016, 0.016, 0.003, 0.002)
        w.box('ivory', -0.0165, -0.030, -0.010, 0.0165, 0.018, 0.010, 0.004)
        w.box('dot#8a3a18' if me.rng.uniform() < 0.18 else 'dot#1d4f6a', -0.019, -0.128, -0.0055, 0.019, -0.052, 0.0055, 0.002)
        t = np.linspace(0, 2 * np.pi, 21)
        w.tube('ivory', [(0.052 * np.sin(q), -0.197 - 0.050 * np.cos(q), 0) for q in t], 0.0085, 9)


def fill(me, w):
    a = 1.70
    for s in (-1, 1):
        # the ceiling on either side of the lamp, with air slots and a round edge down to the wall
        z = lambda u, v: (min(s * u, s * v), max(s * u, s * v))
        z0, z1 = z(0.125, 0.42)
        w.box('liner', -a, Y, z0, a, Y + 0.03, z1, 0.001)
        z0, z1 = z(0.58, 1.10)
        w.box('liner', -a, Y, z0, a, Y + 0.03, z1, 0.001)
        z0, z1 = z(0.42, 0.58)
        w.box('black', -a, Y + 0.022, z0, a, Y + 0.03, z1)
        for k in range(7):
            q = s * (0.432 + k * 0.0228)
            w.beam('bright', (-a, Y + 0.008, q), (a, Y + 0.008, q), 0.014, 0.0022, up=(0, 1, s * 0.9))
        for x in np.linspace(-a + 0.02, a - 0.02, 9):
            z0, z1 = z(0.42, 0.58)
            w.box('bright', x - 0.004, Y - 0.001, z0, x + 0.004, Y + 0.020, z1)
        w.box('bright', -a, Y - 0.006, min(s * 0.110, s * 0.130), a, Y + 0.03, max(s * 0.110, s * 0.130), 0.002)
        arc = [(1.10 + 0.185 * np.sin(q), Y - 0.11 + 0.11 * np.cos(q)) for q in np.linspace(0, np.pi / 2, 8)]
        out = [(s * u, v) for u, v in arc] + [(s * 1.295, Y + 0.02), (s * 1.10, Y + 0.02)]
        if s > 0:
            out = out[::-1]
        with w.push(rot_y(-90)):
            w.extrude('liner', out, -a, a)
        # the pipe people hold, and its hangers
        w.tube('pipe', [(-a, 1.985, s * 0.64), (a, 1.985, s * 0.64)], 0.0165, 14)
        for x in (-0.85, 0.85):
            w.tube('pipe', [(x, 1.985, s * 0.64), (x, Y, s * 0.64)], 0.0125, 12)
            with w.push(move(x, Y, s * 0.64) @ rot_x(180)):
                w.lathe('bright', [(0.034, 0), (0.034, 0.006), (0.016, 0.012)], 20, crease=40)
        for k in range(11):
            x = -1.55 + k * 0.31
            if abs(abs(x) - 0.85) > 0.05:
                strap(me, w, x, s * 0.64, 1.985, float(me.rng.normal(0, 3)))
        for x in np.arange(-a + 0.12, a, 0.48):
            me.domes(w, [(x, Y - 0.0005, s * 0.17)], 0.004, 'bright', 'y')
    # an old fan on one side, in its cage
    with w.push(move(0.0, Y, 0.84) @ rot_x(180)):
        w.lathe('bright', [(0.185, 0), (0.185, 0.012), (0.165, 0.020)], 48, crease=40)
        for r in np.linspace(0.03, 0.165, 9):
            p = [(r * np.cos(q), 0.020 + 0.050 * np.sqrt(max(0, 1 - (r / 0.19) ** 2)), r * np.sin(q)) for q in np.linspace(0, 2 * np.pi, 41)]
            w.tube('bright', p, 0.0016, 5)
        for q in np.linspace(0, 2 * np.pi, 12, endpoint=False):
            w.tube('bright', [(r * np.cos(q), 0.020 + 0.050 * np.sqrt(max(0, 1 - (r / 0.19) ** 2)), r * np.sin(q)) for r in np.linspace(0.02, 0.168, 7)], 0.002, 5)
        w.lathe('paint#1d4f6a', [(0.032, 0.066), (0.030, 0.074), (0, 0.076)], 24, crease=40)
        for k in range(4):
            with w.push(rot_y(k * 90 + 20)):
                w.grid('dot#2a4048', (0.02, 0.034, -0.03), (0.150, 0.030, -0.055), (0.02, 0.018, 0.03), 8, 4); w.grid('dot#2a4048', (0.02, 0.018, 0.03), (0.150, 0.014, 0.005), (0.02, 0.034, -0.03), 8, 4)
    # an eye, and a speaker
    with w.push(move(0.95, Y, -0.86) @ rot_x(180)):
        w.lathe('case#d8d4c8', [(0.062, 0), (0.062, 0.016), (0.050, 0.022)], 30, crease=40); w.lathe('lens#050506', [(0.048, 0.020), (0.040, 0.046), (0.022, 0.062), (0, 0.066)], 30, crease=80)
    for j in range(9):
        for i in range(9):
            if (i - 4) ** 2 + (j - 4) ** 2 < 19:
                w.box('perf', -0.72 + i * 0.018, Y - 0.0006, -0.93 + j * 0.018, -0.713 + i * 0.018, Y + 0.0006, -0.923 + j * 0.018)
    # sheets that hang across the way
    n = 0
    for x in (-1.25, 0.42, 1.25):
        w.tube('bright', [(x, Y - 0.018, -0.57), (x, Y - 0.018, 0.57)], 0.006, 8)
        for z in (-0.55, 0.55):
            w.tube('bright', [(x, Y - 0.018, z), (x, Y, z)], 0.005, 8)
        for z in (-0.285, 0.285):
            if x == 0.42 and z > 0:
                continue
            tilt = float(me.rng.normal(0, 2.5))
            with w.push(move(x, Y - 0.018, z) @ rot_y(90)):
                with w.push(rot_x(tilt)):
                    w.box('bright', -0.255, -0.022, -0.005, 0.255, 0.008, 0.005, 0.002)
                    me.sign(w, (0, -0.205, 0.0002), 0.50, 0.36, poster((n * 3 + 1) % 8), rough=0.55, glow=0.03)
                    me.sign(w, (0, -0.205, -0.0002), 0.50, 0.36, poster((n * 3 + 2) % 8), rough=0.55, glow=0.03, face='-z')
            n += 1


D = Car(fill, 207)
build, age = D.build, D.age
