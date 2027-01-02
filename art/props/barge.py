"""A limousine with six turbines, for people who never open a door themselves. 1.90 x 1.50 x 6.40 m. Front toward +z, y = 0 is the ground when it stands on its legs. See barge.md."""
import numpy as np
import car as c
import flyer as f
from car import curve
from flyer import Flyer, band
from kit import ball, bend, move, rot_x, rot_y, rot_z, rounded

EYES = [((4.3, 1.5, 6.4), (0.0, 0.62, 0.2), 42), ((-4.3, 1.9, -6.4), (0.0, 0.62, -0.2), 42), ((3.2, -3.0, 5.2), (0.0, 0.3, 0.0), 42), ((2.0, 1.55, -0.1), (-0.1, 0.85, -1.2), 32)]
BEVEL, NEAR, GLOW, FAR, OFF = 0.004, 0.06, 3.0, 0.09, 0.02
SCALE = f.SCALE | {'vinyl': 0.7}
K = Flyer(
    ends=(-3.20, 3.10), axles=(2.16, -1.50, -2.36), nose=0.050, fan=0.305, lie=0.300, sag=0.045,
    half=curve([(-3.20, 0.720), (-3.08, 0.790), (-2.4, 0.880), (-1.0, 0.925), (1.0, 0.925), (2.2, 0.905), (2.8, 0.850), (3.00, 0.800), (3.10, 0.745)]),
    top=curve([(-3.20, 0.790), (-3.05, 0.860), (-2.2, 0.925), (-1.2, 0.950), (1.0, 0.945), (1.5, 0.930), (2.4, 0.890), (2.95, 0.845), (3.10, 0.790)]),
    low=curve([(-3.20, 0.400), (-2.95, 0.290), (-2.5, 0.215), (2.5, 0.205), (2.85, 0.230), (3.10, 0.330)]),
    crease=curve([(-3.20, 0.640), (3.10, 0.640)]),
    lean=0.026, roll=0.030, crown=0.030, fine=(560, 46),
    belt=0.930, roof=1.430, bulge=0.050,
    front=curve([(0, 1.36), (0.5, 1.06), (1, 0.72)]), rear=curve([(0, -2.02), (0.5, -1.84), (1, -1.58)]), wide=curve([(0, 0.835), (0.5, 0.785), (1, 0.690)]),
    square=(8.5, 9.0), bow=(0.070, 0.045),
    sides=[([(1.02, 0.995), (0.235, 0.995), (0.235, 1.385), (0.690, 1.385)], 0.035), ([(0.150, 0.995), (-0.480, 0.995), (-0.480, 1.385), (0.150, 1.385)], 0.035), ([(-0.565, 0.995), (-1.360, 0.995), (-1.300, 1.385), (-0.565, 1.385)], 0.035)],
    shield=([(-0.710, 0.990), (0.710, 0.990), (0.600, 1.390), (-0.600, 1.390)], 0.060),
    hatch=([(-0.480, 1.070), (0.480, 1.070), (0.430, 1.350), (-0.430, 1.350)], 0.060),
    strip='chrome', legs=((0.50, 1.44), (0.50, -0.78)))


def build(w, glass=None):
    K.body(w, glass, 0.30, back=-1.80)
    # the face: a tall grille like the front of a bank, two lamps on each side in one frame
    z = float(K.face(0, 0.62))
    with w.push(move(0, 0.615, z)):
        w.extrude('chrome', rounded(0.560, 0.470, 0.030, 6), -0.06, 0.040, 0.010)
        w.extrude('black', rounded(0.500, 0.410, 0.016, 5), 0.030, 0.0415, 0.0005)
        for x in np.linspace(-0.232, 0.232, 21):
            w.box('chrome', x - 0.0042, -0.196, 0.036, x + 0.0042, 0.196, 0.062, 0.002)
        for y in (-0.07, 0.07):
            w.box('chrome', -0.245, y - 0.003, 0.036, 0.245, y + 0.003, 0.055, 0.001)
    with w.push(move(0, 0.862, z + 0.012)):  # a heron on the grille
        w.lathe('chrome', [(0.026, 0), (0.020, 0.010), (0.007, 0.018), (0, 0.019)], 20)
        w.tube('chrome', [(0, 0.012, 0), (0, 0.050, 0.004), (0, 0.075, -0.010), (0, 0.098, 0.004), (0, 0.092, 0.040)], 0.007, 8, taper=[0.7, 1.3, 0.7, 0.8, 0.2])
        for s in (-1, 1):
            w.tube('chrome', [(0, 0.052, 0), (s * 0.040, 0.075, -0.030), (s * 0.085, 0.060, -0.075)], 0.010, 8, taper=[1.0, 0.8, 0.1])
    for s in (-1, 1):
        band(w, K, 'chrome', 0.545, 0.735, 1, 0.738, 0.006, 0.330)
        band(w, K, 'black', 0.557, 0.723, 1, 0.726, 0.009, 0.342)
        for x in (0.425, 0.590):
            f.eye(w, K, s * x, 0.640, 0.066, turn=5, sink=0.002)
        band(w, K, 'amber', 0.470, 0.515, 1, 0.700, 0.010, 0.420)
    f.bumper(w, K, 1, 0.335, 0.440, 0.800, out=0.070)
    f.bumper(w, K, -1, 0.385, 0.490, 0.775, out=0.070)
    for way, y in ((1, 0.315), (-1, 0.365)):
        for s in (-1, 1):
            z = float(K.face(0.36, 0.45, way)) + way * 0.072
            w.box('chrome', s * 0.36 - 0.026, y, min(z - 0.03, z + 0.03), s * 0.36 + 0.026, y + 0.155, max(z - 0.03, z + 0.03), 0.010)
    # the tail: one thin red line across and a tall lamp in each corner
    for s in (-1, 1):
        band(w, K, 'chrome', 0.530, 0.800, -1, 0.716, 0.008, 0.600, n=9)
        band(w, K, 'red', 0.545, 0.700, -1, 0.706, 0.012, 0.610, n=9)
        band(w, K, 'amber', 0.706, 0.788, -1, 0.706, 0.012, 0.610, n=9)
    band(w, K, 'strip', 0.738, 0.750, -1, 0.585, 0.008)
    band(w, K, 'chrome', 0.724, 0.733, -1, 0.590, 0.009)
    c.plate(w, 0.625, float(K.face(0, 0.62, -1)) - 0.010, -1)
    c.plate(w, 0.386, float(K.face(0, 0.38)) + 0.080, 1)
    for s in (-1, 1):
        f.mirror(w, K, s, 0.925, 1.10, 0.105, 0.070, 'chrome')
        for z in (0.34, -0.46):
            f.grip(w, K, s, 0.845, z, 0.17)
        f.line(w, K, s, 0.760, -2.92, 2.86, 0.007, n=80)
        f.line(w, K, s, 0.300, -1.02, 1.68, 0.020, n=60)
        f.gutter(w, K, s, 1.405, -1.55, 0.68)
        f.gills(w, K, s, 0.46, 0.60, 1.62, 6)
        # flags of nobody's country, rolled up, and a coach lamp behind the last window
        x, y = s * 0.700, float(K.top(2.7))
        w.tube('chrome', [(x, y - 0.03, 2.70), (x, y + 0.26, 2.66)], 0.0045, 8)
        w.tube('red', [(x, y + 0.10, 2.683), (x, y + 0.24, 2.663)], 0.011, 8, taper=[0.5, 1.0])
        q = float(K.side_x(-1.52, 1.17))
        w.box('chrome', *sorted((s * (q - 0.01), s * (q + 0.016)))[:1], 1.10, -1.545, sorted((s * (q - 0.01), s * (q + 0.016)))[1], 1.24, -1.495, 0.005)
        w.box('room', *sorted((s * (q + 0.010), s * (q + 0.020)))[:1], 1.115, -1.535, sorted((s * (q + 0.010), s * (q + 0.020)))[1], 1.225, -1.505, 0.003)
    c.wipers(w, K, 0.950)
    w.tube('black', [(-0.45, 1.475, -1.30), (-0.45, 1.492, -1.36), (-0.45, 1.492, -1.52)], 0.016, 8)
    # inside: a driver, a wall with a window, two benches face to face, a bar with a lamp
    c.dashboard(w, 0.72, 0.985, 0.78, 0.34, -0.38)
    c.cowl(w, K, 0.66, 0.975, 1.10)
    c.steering(w, -0.38, 0.935, 0.63, 0.190, 26)
    for x in (-0.38, 0.38):
        c.seat(w, x, -0.02, 0.30, wide=0.58, tall=0.60, lean=10, mat='dash')
    w.box('wood', -0.78, 0.30, -0.170, 0.78, 1.00, -0.125, 0.006)
    w.tube('chrome', bend([(-0.74, 1.00, -0.148), (-0.66, 1.36, -0.148), (0.66, 1.36, -0.148), (0.74, 1.00, -0.148)], 0.05, 5), 0.010, 8)
    if glass is not None:
        glass.quad('pane', (-0.72, 1.00, -0.148), (0.72, 1.00, -0.148), (0.64, 1.35, -0.148), (-0.64, 1.35, -0.148))
    with w.push(move(0, 0, -0.18) @ rot_y(180)):
        c.bench(w, 0.0, 0.30, wide=1.44, tall=0.44, lean=8)
    c.bench(w, -1.58, 0.30, wide=1.48, tall=0.56, lean=20)
    w.box('wood', 0.40, 0.31, -0.98, 0.78, 0.74, -0.72, 0.010)
    w.box('chrome', 0.40, 0.740, -0.98, 0.78, 0.752, -0.72, 0.003)
    for k, (x, h, t) in enumerate(((0.47, 0.20, '1d4a2c'), (0.55, 0.23, '5a2a0c'), (0.63, 0.17, 'a8b4b8'))):
        with w.push(move(x, 0.752, -0.86)):
            w.lathe(f'bottle#{t}', [(0, 0), (0.030, 0), (0.032, h * 0.55), (0.013, h * 0.75), (0.012, h), (0, h)], 18)
    for s in (-1, 1):
        w.box('room', s * 0.60 - 0.015, 1.424, -1.45, s * 0.60 + 0.015, 1.436, -0.25, 0.003)
    c.far_mirror(w, K)
    w.box('cloth', -0.74, 0.955, -1.86, 0.74, 0.975, -1.62, 0.006)


def panes(w):
    from kit import Kit
    build(Kit(), w)


def age(s, *_):
    import wear as a
    from wear import step
    x, y, z = s.P.T
    flank = np.abs(s.G[:, 0]) > 0.6
    lid = s.G[:, 1] > 0.5
    door = flank * (y > 0.33) * (y < 1.40)
    gaps = [(z - 1.20, flank * (y > 0.33) * (y < 0.94)), (z - 0.192, door), (z + 0.522, door), (z + 1.02, flank * (y > 0.33) * (y < 0.94)), (y - 0.335, flank * (z < 1.20) * (z > -1.02)),
            (z - 2.90, lid * (np.abs(x) < 0.66)), (np.abs(x) - 0.700 + 0.03 * np.clip(z - 1.4, 0, 1), lid * (z > 1.38) * (z < 2.90) * (y < 0.98)), (x, lid * (z > 1.38) * (y < 0.98)),
            (np.abs(x) - 0.640, lid * (z < -2.06)), (np.hypot(z + 1.95, y - 0.84) - 0.066, flank * (x > 0))]
    shell = f.paint(s, K, gaps, seats=(0.120, 0.016, 0.018), lining=(0.34, 0.31, 0.26), seed=470, rough=0.07)
    c.lamps(s)
    # a roof covered in grained cloth
    top = s.of('shell') * step(0.985, 0.990, y) * step(0.66, 0.56, z - 0.1 - (1.43 - y) * 1.3)
    s.lay(top, np.array([0.016, 0.016, 0.018]) * (0.7 + 0.6 * s.noise(0.003, 471, 2))[:, None], 0.62)
    s.high += top * s.noise(0.003, 471, 2) * 0.0003
    grain = s.noise(0.05, 472, 4, 0.6, stretch=(9, 1, 9))
    s.lay(s.of('wood'), np.array([0.17, 0.060, 0.022]) * (0.45 + 0.9 * grain)[:, None], 0.15)
    s.lay(s.of('bottle'), a.tints(s), 0.05)
    f.shine(s, {'room': 1.2}, K)
    c.number(s, 0.625, float(K.face(0, 0.62, -1)) - 0.012, -1, '新月 11', 'さ 00-01')
    c.number(s, 0.386, float(K.face(0, 0.38)) + 0.082, 1, '新月 11', 'さ 00-01')
    f.under_number(s, K, 'さ 00-01')
    c.dials(s, -0.38, 0.985 - 0.055 + 0.016, 0.78 - 0.0255)
    f.worn(s, K, shell, 0.04, 0.25, 0.36, 470)
