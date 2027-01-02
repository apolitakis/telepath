"""A low sports flyer with two jets where its boot was. 1.80 x 1.20 x 4.35 m. Front toward +z, y = 0 is the ground when it stands on its legs. See wedge.md."""
import numpy as np
import car as c
import flyer as f
from car import curve
from flyer import Flyer, band
from kit import ball, bend, move, rot_x, rot_y, rot_z, rounded

EYES = [((3.6, 1.3, 4.6), (0.0, 0.50, 0.1), 42), ((-3.5, 1.7, -4.6), (0.0, 0.50, -0.1), 42), ((2.8, -2.4, 4.0), (0.0, 0.3, 0.0), 42), ((1.55, 1.30, 1.05), (-0.1, 0.75, -0.25), 32)]
BEVEL, NEAR, GLOW, FAR, OFF = 0.004, 0.06, 3.0, 0.09, 0.02
SCALE = f.SCALE | {'slat': 0.6}
K = Flyer(
    ends=(-2.05, 2.20), axles=(1.34, -1.20), nose=0.070, lie=0.285, sag=0.030,
    half=curve([(-2.05, 0.800), (-1.95, 0.845), (-1.5, 0.890), (-1.0, 0.885), (0.0, 0.850), (1.1, 0.872), (1.7, 0.850), (2.06, 0.790), (2.20, 0.720)]),
    top=curve([(-2.05, 0.840), (-1.95, 0.872), (-1.6, 0.890), (-1.0, 0.880), (0.0, 0.845), (0.9, 0.790), (1.5, 0.690), (1.95, 0.560), (2.20, 0.470)]),
    low=curve([(-2.05, 0.330), (-1.9, 0.245), (-1.5, 0.185), (1.6, 0.175), (1.95, 0.195), (2.20, 0.250)]),
    crease=curve([(-2.05, 0.640), (-1.0, 0.620), (0.5, 0.570), (1.5, 0.505), (2.20, 0.390)]),
    lean=0.050, roll=0.026, crown=0.026,
    belt=0.800, roof=1.135, bulge=0.036,
    front=curve([(0, 1.22), (0.5, 0.62), (1, 0.05)]), rear=curve([(0, -1.30), (0.5, -0.98), (1, -0.62)]), wide=curve([(0, 0.770), (0.4, 0.690), (1, 0.530)]),
    square=(6.0, 6.5), bow=(0.080, 0.030),
    sides=[([(0.56, 0.884), (-0.46, 0.892), (-0.36, 1.100), (-0.03, 1.100)], 0.022), ([(-0.54, 0.895), (-0.86, 0.900), (-0.64, 1.072), (-0.45, 1.096)], 0.020)],
    shield=([(-0.635, 0.845), (0.635, 0.845), (0.480, 1.100), (-0.480, 1.100)], 0.040),
    hatch=([(-0.560, 0.930), (0.560, 0.930), (0.465, 1.095), (-0.465, 1.095)], 0.030),
    legs=((0.44, 0.74), (0.44, -0.62)))


def build(w, glass=None):
    K.body(w, glass, 0.23, back=-1.05)
    # the face: a slit with four small lamps and a white line over the whole width, a splitter under it
    band(w, K, 'black', 0.335, 0.412, 1, 0.690, 0.003)
    band(w, K, 'white', 0.418, 0.426, 1, 0.700, 0.007)
    for s in (-1, 1):
        for x in (0.560, 0.470):
            f.eye(w, K, s * x, 0.374, 0.031, turn=10, rim='dark')
        band(w, K, 'amber', 0.358, 0.390, 1, 0.685, 0.008, 0.625, n=9)
    for k in range(5):
        y = 0.346 + 0.014 * k
        w.tube('dark', [(x, y, float(K.face(x, y)) + 0.005) for x in np.linspace(-0.40, 0.40, 21)], 0.0036, 6)
    xs = np.linspace(-0.74, 0.74, 41)
    v = np.array([[(x, y, float(K.face(x, 0.27)) + o - 0.09 * (abs(x) / 0.74) ** 8) for y, o in ((0.225, -0.25), (0.210, 0.030), (0.217, 0.060), (0.228, 0.060), (0.236, 0.020), (0.262, -0.03))] for x in xs])
    c.sheet(w, 'rubber#121214', v, lambda p: np.stack([0 * p[:, 0], p[:, 1] - 0.222, 0.2 + 0 * p[:, 0]], 1))
    # the tail: a dark hollow with two jets, and a red line that goes around it
    band(w, K, 'black', 0.395, 0.790, -1, 0.735, 0.002)
    for y0, y1 in ((0.800, 0.812), (0.372, 0.382)):
        band(w, K, 'strip', y0, y1, -1, 0.740, 0.007)
    for s in (-1, 1):
        band(w, K, 'strip', 0.382, 0.800, -1, 0.740, 0.007, 0.729, n=5)
        band(w, K, 'amber', 0.400, 0.430, -1, 0.722, 0.008, 0.640, n=7)
        z = float(K.face(0.42, 0.6, -1))
        f.jet(w, s * 0.400, 0.600, z - 0.150, 0.150, 0.40)
        for a in range(4):  # bolts on the collar
            q = np.radians(45 + 90 * a)
            with w.push(move(s * 0.400 + 0.185 * np.cos(q), 0.600 + 0.172 * np.sin(q), z - 0.004) @ rot_x(-90)):
                w.lathe('steel', [(0.012, 0), (0.011, 0.007), (0, 0.008)], 6)
        for k in range(6):  # fins that cool them
            w.box('steel', s * 0.095 - 0.060, 0.475 + 0.045 * k, z - 0.030, s * 0.095 + 0.060, 0.481 + 0.045 * k, z + 0.01, 0.0015)
    c.plate(w, 0.318, float(K.face(0, 0.318, -1)) - 0.006, -1)
    c.plate(w, 0.290, float(K.face(0, 0.29)) + 0.010, 1)
    # a wing on two blades
    top = float(K.top(-1.85)) + 0.215
    sec = [(-0.13, 0.008), (-0.11, 0.022), (-0.03, 0.030), (0.08, 0.016), (0.13, 0.000), (0.08, -0.007), (-0.08, -0.008)]
    v = np.array([[(x, top + b - 0.05 * max(abs(x) - 0.70, 0) / 0.14, -1.90 - a) for a, b in [*sec, sec[0]]] for x in np.linspace(-0.86, 0.86, 41)])
    c.sheet(w, 'shell', v, lambda p: np.stack([0 * p[:, 0], p[:, 1] - top - 0.005, (p[:, 2] + 1.90) * 0.2], 1))
    w.box('strip', -0.55, top + 0.000, -2.034, 0.55, top + 0.008, -2.026, 0.002)
    for s in (-1, 1):
        x0, x1 = sorted((s * 0.860, s * 0.872))
        w.box('black', x0, top - 0.11, -2.06, x1, top + 0.05, -1.72, 0.004)
        w.beam('dark', (s * 0.54, top - 0.24, -1.72), (s * 0.54, top + 0.004, -1.90), 0.15, 0.016, 0.004, up=(1, 0, 0))
        # mirrors, flush handles, a deep intake in front of the rear turbine, sills
        f.mirror(w, K, s, 0.855, 0.66, 0.100, 0.055)
        f.grip(w, K, s, 0.715, -0.34, 0.14, 'black')
        zz = np.linspace(-0.44, -0.76, 9)
        for k in range(4):
            y = 0.470 + 0.050 * k
            w.tube('black', [(s * (float(K.flank(q, y)) + 0.004), y + 0.02 * (q + 0.44), q) for q in zz], 0.012, 8)
        f.line(w, K, s, 0.235, -0.74, 0.86, 0.013, 'rubber#121214')
        f.line(w, K, s, float(K.crease(0)) + 0.005, -0.74, 0.86, 0.0045, 'strip')
        # a fin on each hip
        zz = np.linspace(-1.02, -1.98, 17)
        v = np.array([[(s * (float(K.half(q)) - 0.060 + a), float(K.top(q)) - 0.015 + h * b, q) for a, b in ((-0.020, 0), (-0.008, 0.8), (0.0, 1.0), (0.010, 0.8), (0.024, -0.1))] for q in zz for h in [0.105 * np.sin(np.clip((q + 1.02) / -0.96, 0, 1) * np.pi * 0.70) ** 1.3]])
        c.sheet(w, 'shell', v, lambda p, s=s: np.stack([s * (p[:, 0] * s - 0.8), 0.05 + 0 * p[:, 0], 0 * p[:, 0]], 1))
    # slats over the engine, behind the cabin
    for k in range(9):
        z = -1.36 - 0.050 * k
        w.beam('slat', (-0.44, float(K.top(z)) + K.crown + 0.018, z), (0.44, float(K.top(z)) + K.crown + 0.018, z), 0.040, 0.005, 0.0015)
    for s in (-1, 1):
        w.tube('slat', [(s * 0.445, float(K.top(z)) + K.crown + 0.012, z) for z in np.linspace(-1.33, -1.80, 7)], 0.009, 8)
    c.wipers(w, K, 0.838)
    w.tube('black', [(0.46, 1.150, -0.45), (0.47, 1.36, -0.62)], 0.0022, 6)
    # inside: two shells, a tunnel full of switches, a yoke instead of a wheel
    c.dashboard(w, 0.62, 0.840, 0.48, 0.32, -0.34)
    c.cowl(w, K, 0.56, 0.830, 0.78)
    with w.push(move(-0.34, 0.785, 0.325) @ rot_x(18) @ rot_y(180)):
        for s in (-1, 1):
            w.tube('dash', bend([(0, -0.02, 0), (s * 0.13, -0.02, 0), (s * 0.155, 0.095, 0.0), (s * 0.125, 0.135, -0.01)], 0.035, 5), 0.0145, 12)
            w.box('red', s * 0.145 - 0.008, 0.085, 0.012, s * 0.145 + 0.008, 0.100, 0.020, 0.002)
        w.box('dash', -0.060, -0.055, -0.03, 0.060, 0.030, 0.018, 0.012)
        w.tube('black', [(0, 0, -0.02), (0, 0.02, -0.26)], 0.022, 12)
    for x in (-0.34, 0.34):
        c.seat(w, x, -0.44, 0.20, wide=0.50, tall=0.54, lean=17)
        for s in (-1, 1):
            with w.push(move(x + s * 0.235, 0.33, -0.44)):
                w.tube('cloth2', bend([(0, 0.10, 0.44), (0, 0.13, 0.05), (0, 0.54, -0.10)], 0.10, 6), 0.036, 12, taper=[0.6] + [1.0] * 7 + [0.6])
    w.box('dash', -0.095, 0.23, -0.72, 0.095, 0.48, 0.44, 0.02)
    for i in range(2):
        for k in range(6):
            w.tube('chrome', [(-0.035 + 0.07 * i, 0.478, 0.10 + 0.045 * k), (-0.035 + 0.07 * i, 0.500, 0.106 + 0.045 * k)], 0.0035, 6)
    w.beam('red', (0, 0.49, -0.10), (0, 0.57, -0.06), 0.035, 0.024, 0.006)
    c.far_mirror(w, K)


def panes(w):
    from kit import Kit
    build(Kit(), w)


def age(s, *_):
    from wear import step
    x, y, z = s.P.T
    flank = np.abs(s.G[:, 0]) > 0.6
    lid = s.G[:, 1] > 0.5
    door = flank * (y > 0.250) * (y < 1.12)
    gaps = [(z - 0.80 - 0.10 * np.clip(0.8 - y, 0, 1), door * (y < 0.84)), (z + 0.50 + 0.16 * (y - 0.8), door), (y - 0.258, flank * (z < 0.84) * (z > -0.42)),
            (z - 2.02, lid * (np.abs(x) < 0.66) * (z > 1.5)), (np.abs(x) - 0.690 + 0.03 * np.clip(z - 1, 0, 1), lid * (z > 1.2) * (z < 2.02) * (y < 0.84)),
            (np.abs(x) - 0.560, lid * (z < -1.28)), (z + 1.30, lid * (np.abs(x) < 0.56)), (np.hypot(z + 1.62, y - 0.77) - 0.060, flank * (x > 0) * (y < 0.9))]
    shell = f.paint(s, K, gaps, seats=(0.024, 0.024, 0.027), lining=(0.035, 0.035, 0.038), seed=430, rough=0.08)
    c.lamps(s)
    s.lay(s.of('slat'), (0.014, 0.014, 0.015), 0.42)
    weave = s.noise(0.004, 31, 2)
    s.lay(s.of('cloth2'), np.array([0.30, 0.020, 0.020]) * (0.7 + 0.6 * weave)[:, None], 0.8)
    f.shine(s, K=K)
    hot = s.of('casing') * step(-2.02, -2.16, z)
    s.lay(hot, np.stack([0.20 + 0.05 * np.sin(z * 60), 0.13 + 0 * z, 0.16 + 0.06 * np.cos(z * 60)], 1), 0.26, 1.0)
    for sx in (-1, 1):
        f.letters(s, '流星 type 9', (sx * 0.86, 0.345, 0.30), (0, 0, -sx), (0, 1, 0), 0.52, '#101114', wear=shell)
    f.letters(s, '九', (0.0, float(K.top(1.75)) + 0.02, 1.72), (1, 0, 0), (0, 0.25, -1), 0.30, '#101114', 'yuji-mai', wear=shell, depth=0.12, weight=400)
    c.number(s, 0.318, float(K.face(0, 0.318, -1)) - 0.008, -1, '新月 39', 'を 90-09')
    c.number(s, 0.290, float(K.face(0, 0.29)) + 0.012, 1, '新月 39', 'を 90-09')
    f.under_number(s, K, 'を 90-09')
    c.dials(s, -0.34, 0.840 - 0.055 + 0.016, 0.48 - 0.0255)
    f.worn(s, K, shell, 0.07, 0.35, 0.34, 430)
