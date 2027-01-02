"""A long family saloon from the seventies that learned to fly. 1.74 x 1.42 x 4.75 m. Front toward +z, y = 0 is the ground when it stands on its legs. See swan.md."""
import numpy as np
import car as c
import flyer as f
from car import curve
from flyer import Flyer, band
from kit import ball, bend, move, rot_x, rot_y, rot_z, rounded

EYES = [((3.9, 1.5, 5.0), (0.0, 0.60, 0.1), 42), ((-3.9, 1.9, -5.0), (0.0, 0.60, -0.1), 42), ((3.0, -2.6, 4.2), (0.0, 0.3, 0.0), 42), ((1.8, 1.45, 1.3), (-0.1, 0.85, -0.2), 32)]
BEVEL, NEAR, GLOW, FAR, OFF = 0.004, 0.06, 3.0, 0.09, 0.02
SCALE = f.SCALE
K = Flyer(
    ends=(-2.40, 2.35), axles=(1.46, -1.44), nose=0.085,
    half=curve([(-2.40, 0.590), (-2.30, 0.660), (-1.8, 0.765), (-0.6, 0.845), (0.8, 0.868), (1.7, 0.845), (2.1, 0.775), (2.27, 0.690), (2.35, 0.600)]),
    top=curve([(-2.40, 0.740), (-2.25, 0.800), (-1.5, 0.892), (-0.8, 0.920), (0.6, 0.900), (1.0, 0.880), (1.7, 0.775), (2.15, 0.655), (2.35, 0.560)]),
    low=curve([(-2.40, 0.400), (-2.1, 0.270), (-1.6, 0.205), (1.7, 0.195), (2.1, 0.225), (2.35, 0.300)]),
    crease=curve([(-2.40, 0.620), (-1.0, 0.610), (0.9, 0.590), (1.8, 0.525), (2.35, 0.455)]),
    belt=0.895, roof=1.370, bulge=0.052,
    front=curve([(0, 1.06), (0.5, 0.66), (1, 0.24)]), rear=curve([(0, -1.98), (0.5, -1.52), (1, -0.84)]), wide=curve([(0, 0.770), (0.5, 0.708), (1, 0.600)]),
    square=(6.0, 6.0), bow=(0.075, 0.035),
    sides=[([(0.80, 0.955), (-0.150, 0.955), (-0.150, 1.325), (0.290, 1.325)], 0.035), ([(-0.235, 0.955), (-0.990, 0.960), (-0.820, 1.315), (-0.235, 1.325)], 0.035), ([(-1.060, 0.962), (-1.52, 0.968), (-1.060, 1.235), (-0.920, 1.290)], 0.025)],
    shield=([(-0.655, 0.955), (0.655, 0.955), (0.520, 1.330), (-0.520, 1.330)], 0.060),
    hatch=([(-0.590, 0.985), (0.590, 0.985), (0.490, 1.300), (-0.490, 1.300)], 0.060),
    strip='chrome')
F0, F1 = K.ends


def build(w, glass=None):
    K.body(w, glass, 0.29, back=-1.45)
    # the face: a dark glass band with two round lamps on each side, a thin mouth, a chrome lip
    band(w, K, 'black', 0.405, 0.540, 1, 0.560, 0.004)
    for s in (-1, 1):
        for x, r in ((0.470, 0.054), (0.335, 0.046)):
            with w.push(move(s * x, 0.474, float(K.face(x, 0.47)) - 0.012) @ rot_y(s * 9) @ rot_x(90)):
                w.lathe('chrome', [(r + 0.006, 0), (r + 0.008, 0.022), (r + 0.002, 0.028), (r - 0.003, 0.020)], 40)
                w.lathe('lamp', [(r - 0.002, 0.018), (r * 0.7, 0.028), (0, 0.034)], 36)
    for k in range(4):
        y = 0.436 + 0.024 * k
        w.tube('chrome', [(x, y, float(K.face(x, y)) + 0.008) for x in np.linspace(-0.25, 0.25, 15)], 0.0042, 8)
    band(w, K, 'chrome', 0.545, 0.556, 1, 0.575, 0.010)
    # blades of chrome for bumpers, in two halves like a moustache
    for way, y0, y1, e in ((1, 0.322, 0.386, 0.655), (-1, 0.410, 0.474, 0.640)):
        for s in (-1, 1):
            xs = np.linspace(0.10, e, 25)
            prof = [(y0, -0.02), (y0, 0.030), (y0 + 0.014, 0.046), (y1 - 0.014, 0.046), (y1, 0.030), (y1, -0.02)]
            v = np.array([[(s * x, y, float(K.face(x * 0.9, 0.44, way)) + way * (o - 0.10 * np.clip((x - 0.52) / 0.14, 0, 1) ** 2)) for y, o in prof] for x in xs])
            c.sheet(w, 'chrome', v, lambda p, way=way: np.stack([0 * p[:, 0], 0 * p[:, 0], way + 0 * p[:, 0]], 1))
        band(w, K, 'rubber#121213', y0 + 0.022, y1 - 0.022, way, e * 0.86, 0.050, 0.11)
    # tail: three round lamps a side in a dark panel, and a red line over them
    band(w, K, 'black', 0.500, 0.650, -1, 0.560, 0.003)
    for s in (-1, 1):
        for i, m in enumerate(('red', 'red', 'amber')):
            x = 0.490 - 0.125 * i
            with w.push(move(s * x, 0.572, float(K.face(x, 0.57, -1)) + 0.010) @ rot_y(180 - s * 8) @ rot_x(90)):
                w.lathe('chrome', [(0.054, 0), (0.055, 0.022), (0.049, 0.027), (0.045, 0.020)], 36)
                w.lathe(m, [(0.046, 0.019), (0.034, 0.028), (0.030, 0.022), (0, 0.027)], 32)
    band(w, K, 'strip', 0.668, 0.680, -1, 0.540, 0.006)
    c.plate(w, 0.560, float(K.face(0, 0.56, -1)) - 0.008, -1)
    c.plate(w, 0.352, float(K.face(0, 0.35)) + 0.034, 1)
    for s in (-1, 1):
        # a fin on each rear corner with a small lamp in its end
        zz = np.linspace(-1.25, -2.34, 21)
        def fin(q):
            t = (q + 1.25) / -1.09
            return float(K.half(q)) - 0.050, float(K.top(q)) - 0.012, 0.085 * np.sin(np.clip(t, 0, 1) * np.pi * 0.62) ** 1.2
        v = np.array([[(s * (x + a), y + h * b, q) for a, b in ((-0.050, 0), (-0.022, 0.72), (-0.006, 1.0), (0.008, 1.0), (0.020, 0.72), (0.038, -0.15))] for q in zz for x, y, h in [fin(q)]])
        c.sheet(w, 'shell', v, lambda p, s=s: np.stack([0.0 * p[:, 0], 1 + 0 * p[:, 0], 0 * p[:, 0]], 1))
        x, y, h = fin(-2.34)
        with w.push(move(s * x, y + h * 0.5, -2.338)):
            w.box('red', -0.026, -0.030, -0.012, 0.026, 0.028, 0.01, 0.005)
        # mirrors, handles, a chrome line along the whole side, air gills behind the front turbine
        w.beam('chrome', (s * 0.795, 0.895, 0.80), (s * 0.885, 0.955, 0.79), 0.03, 0.012, 0.004)
        with w.push(move(s * 0.915, 0.965, 0.79) @ rot_y(180 - s * 10) @ rot_x(90)):
            w.lathe('shell', [(0.0, -0.062), (0.035, -0.054), (0.058, -0.030), (0.066, 0.0), (0.062, 0.006)], 36)
            w.lathe('mirror', [(0.060, 0.004), (0, 0.0045)], 36)
        for z in (-0.02, -0.86):
            x = float(K.flank(z, 0.80))
            a, b = sorted((s * (x - 0.002), s * (x + 0.020)))
            w.box('chrome', a, 0.790, z - 0.075, b, 0.808, z + 0.075, 0.005)
        for y, r in ((0.700, 0.0055), (0.255, 0.010)):
            zz = np.linspace(-0.98 if y < 0.5 else -2.1, 1.02 if y < 0.5 else 2.0, 60)
            w.tube('chrome', [(s * (float(K.flank(q, y if y > 0.3 else 0.27)) + 0.002), y, q) for q in zz if y < 0.5 or y < float(K.top(q)) - 0.05], r, 8)
        for k in range(5):
            z = 0.93 - 0.040 * k
            x = float(K.flank(z, 0.52))
            a, b = sorted((s * (x - 0.01), s * (x + 0.006)))
            w.box('chrome', a, 0.46, z - 0.005, b, 0.585, z + 0.005, 0.002)
        # gutter
        w.tube('chrome', [(s * (float(K.side_x(z, 1.345)) + 0.002), 1.345, z) for z in np.linspace(-0.92, 0.25, 30)], 0.0055, 8)
    c.wipers(w, K, 0.900)
    w.tube('chrome', [(-0.56, 0.915, 1.05), (-0.60, 1.52, 0.80)], 0.0020, 6)
    # a strip of slats on the lid, a badge on the nose
    for k in range(7):
        z = -1.98 - 0.035 * k
        w.box('black', -0.32, float(K.top(z)) + K.crown - 0.004, z - 0.010, 0.32, float(K.top(z)) + K.crown + 0.004, z + 0.010, 0.002)
    with w.push(move(0, float(K.top(2.2)) + K.crown - 0.002, 2.18) @ rot_x(24)):
        w.tube('chrome', [(0, 0, -0.05), (0, 0.045, -0.02), (0, 0.070, -0.075)], 0.007, 10, taper=[1, 0.9, 0.3])
    # inside: two seats, a bench, a wide dash, a stick beside the wheel for going up
    c.dashboard(w, 0.66, 0.945, 0.50, 0.32, -0.36)
    c.cowl(w, K, 0.60, 0.935, 0.80)
    c.steering(w, -0.36, 0.895, 0.35, 0.175, 26)
    for x in (-0.36, 0.36):
        c.seat(w, x, -0.36, 0.28, wide=0.54, tall=0.56, lean=16)
    c.bench(w, -1.16, 0.28, wide=1.26, tall=0.46, lean=22)
    w.box('dash', -0.08, 0.29, -0.30, 0.08, 0.50, 0.40, 0.02)
    w.tube('chrome', [(0.0, 0.49, 0.05), (0.0, 0.64, 0.02)], 0.009, 10)
    ball(w, 'dash', 0.027, (0, 0.655, 0.018), 18)
    c.far_mirror(w, K)
    w.box('tub', -0.58, 0.905, -1.80, 0.58, 0.920, -1.32, 0.004)
    w.box('cloth2', -0.34, 0.920, -1.62, -0.06, 0.985, -1.46, 0.025)


def panes(w):
    from kit import Kit
    build(Kit(), w)


def age(s, *_):
    from wear import step
    x, y, z = s.P.T
    flank = np.abs(s.G[:, 0]) > 0.6
    lid = s.G[:, 1] > 0.5
    door = flank * (y > 0.265) * (y < 0.915)
    up = flank * (y > 0.94) * (y < 1.345)
    gaps = [(z - 0.86, door * (y > 0.3)), (z + 0.193, flank * (y > 0.265) * (y < 1.345)), (z + 1.02, flank * (y > 0.62) * (y < 0.915)), (np.hypot(z + 1.44, y - 0.08) - 0.50, flank * (z > -1.25) * (z < -0.9) * (y < 0.63)),
            (y - 0.275, flank * (z < 0.86) * (z > -1.04)), (z + 1.02 - (y - 0.95) * 0.45, up * (z < -0.8)),
            (z - 2.10, lid * (np.abs(x) < 0.60)), (np.abs(x) - 0.640 + 0.06 * np.clip(z - 1.4, 0, 1), lid * (z > 1.06) * (z < 2.10) * (y < 0.9)),
            (np.abs(x) - 0.560, lid * (z < -1.95)), (np.hypot(z + 1.80, y - 0.75) - 0.066, flank * (x > 0))]
    shell = f.paint(s, K, gaps, seats=(0.10, 0.040, 0.030), lining=(0.30, 0.27, 0.22), seed=410)
    c.lamps(s)
    f.shine(s, K=K)
    weave = s.noise(0.006, 31, 2)
    s.lay(s.of('cloth2'), np.array([0.16, 0.10, 0.03]) * (0.7 + 0.6 * weave)[:, None], 0.9)
    f.letters(s, 'swan', (0.36, 0.716, float(K.face(0.36, 0.7, -1))), (-1, 0, 0), (0, 1, 0), 0.15, '#d6d8da', 'pacifico', wear=shell, depth=0.06)
    c.number(s, 0.560, float(K.face(0, 0.56, -1)) - 0.010, -1, '新月 71', 'は 20-88')
    c.number(s, 0.352, float(K.face(0, 0.35)) + 0.036, 1, '新月 71', 'は 20-88')
    f.under_number(s, K, 'は 20-88')
    c.dials(s, -0.36, 0.945 - 0.055 + 0.016, 0.50 - 0.0255)
    f.worn(s, K, shell, 0.12, 0.5, 0.30, 410)
