"""A flying truck with one corrugated box. 2.14 x 2.80 x 6.70 m. Front toward +z, y = 0 is the ground when it stands on its legs. See mule.md."""
import numpy as np
import car as c
import flyer as f
from car import curve
from flyer import Flyer, band
from kit import ball, bend, move, rot_x, rot_y, rot_z, rounded

EYES = [((5.4, 2.4, 6.6), (0.0, 1.25, 0.1), 42), ((-5.4, 2.8, -6.6), (0.0, 1.25, -0.1), 42), ((4.4, -3.2, 5.6), (0.0, 0.8, 0.0), 42), ((2.6, 2.1, 4.2), (-0.1, 1.45, 2.3), 38)]
BEVEL, NEAR, GLOW, FAR, OFF = 0.004, 0.06, 3.0, 0.09, 0.02
SCALE = f.SCALE | {'load': 0.75, 'inner': 0.3, 'warn': 1.2, 'tank': 0.7, 'deck': 0.5}
K = Flyer(
    ends=(1.52, 3.24), axles=(2.40,), r=0.400, arch=0.465, nose=0.045, fan=0.350, lie=0.610, off=0.120, tilt=6, sag=0.02,
    half=curve([(1.52, 0.985), (2.9, 0.985), (3.10, 0.955), (3.24, 0.880)]),
    top=curve([(1.52, 1.345), (3.0, 1.345), (3.16, 1.325), (3.24, 1.270)]),
    low=curve([(1.52, 0.430), (2.9, 0.430), (3.24, 0.500)]),
    crease=curve([(1.52, 0.980), (3.24, 0.980)]),
    lean=0.020, roll=0.026, crown=0.012,
    belt=1.330, roof=2.120, bulge=0.070,
    front=curve([(0, 3.165), (0.5, 3.060), (1, 2.800)]), rear=curve([(0, 1.560), (0.5, 1.560), (1, 1.620)]), wide=curve([(0, 0.962), (0.5, 0.930), (1, 0.840)]),
    square=(9.0, 12.0), bow=(0.055, 0.010),
    sides=[([(2.880, 1.420), (2.060, 1.420), (2.060, 2.060), (2.700, 2.060)], 0.050)],
    shield=([(-0.840, 1.440), (0.840, 1.440), (0.760, 2.060), (-0.760, 2.060)], 0.080), hatch=None,
    legs=((0.52, 1.62), (0.52, -2.95)))
X, Y0, Y1, Z0, Z1 = 1.035, 0.860, 2.760, -3.300, 1.380      # the box


def wall(w, mat, at, n, wide=0.022, step=0.30, deep=0.036):
    """Corrugated sheet. at(u, d): the point at u meters along, d outward, for the two ends."""
    u = [0.0]
    while u[-1] < n - 1e-6:
        for k in (0.105, 0.045, 0.105, 0.045):
            u.append(min(u[-1] + k, n))
    u = np.array(u)
    d = np.array([0, 0, -deep, -deep] * (len(u) // 4 + 1))[:len(u)]
    a, b = at(u, d)
    # flat faces with hard bends, so each has its own points
    for i in range(len(u) - 1):
        yield a[i], a[i + 1], b[i + 1], b[i]


def build(w, glass=None):
    K.lower(w)
    K.cabin(w, glass)
    K.wells(w)
    K.belly(w)
    K.turbines(w)
    K.tub(w, 0.90, back=1.66)
    # ---- the frame: two rails with holes, crossbars, tanks, pipes
    for s in (-1, 1):
        w.box('dark', s * 0.30 - 0.045, 0.560, -3.22, s * 0.30 + 0.045, 0.745, 1.60, 0.010)
        for z in np.arange(-3.0, 1.4, 0.44):
            with w.push(move(s * 0.346, 0.655, z) @ rot_z(-90 * s)):
                w.lathe('black', [(0.045, 0), (0.045, 0.002), (0, 0.002)], 20)
        x0, x1 = sorted((s * 0.56, s * 0.94))
        with w.push(move(s * 0.76, 0.560, 0.55) @ rot_x(90)):
            w.lathe('tank', [(0, -0.56), (0.13, -0.55), (0.185, -0.50), (0.190, -0.46), (0.190, 0.46), (0.185, 0.50), (0.13, 0.55), (0, 0.56)], 40)
            for y in (-0.33, 0.33):
                w.lathe('steel', [(0.1905, y - 0.025), (0.197, y - 0.023), (0.197, y + 0.023), (0.1905, y + 0.025)], 40)
        w.box('dark', x0, 0.740, 0.10, x1, 0.765, 1.00, 0.004)
        for z in (-0.98, -0.62):  # boxes with the tools and the batteries
            w.box('black', x0, 0.440, z, x1, 0.740, z + 0.33, 0.015)
            w.box('steel', s * 0.945 - 0.006, 0.60, z + 0.13, s * 0.945 + 0.006, 0.625, z + 0.20, 0.003)
        w.tube('steel', [(s * 0.18, 0.575, -3.1), (s * 0.18, 0.575, -0.4), (s * 0.22, 0.560, 0.0), (s * 0.22, 0.560, 1.9)], 0.016, 8)
        w.tube('rubber#5a1a10' if s > 0 else 'rubber#101418', [(s * 0.13, 0.570, -3.1), (s * 0.13, 0.565, 0.4), (s * 0.10, 0.540, 1.9)], 0.013, 8)
        # the two big turbines that carry the load, and what holds them
        f.pod(w, s * 0.840, 0.470, -2.05, 0.430, 0.62, 0.86, 0.36, 'pod')
        w.beam('dark', (s * 0.30, 0.62, -2.05), (s * 0.46, 0.50, -2.05), 0.16, 0.10, 0.012)
        # housings of the legs, down to where the legs begin
        for x, z in K.legs:
            w.box('dark', s * x - 0.10, 0.175, z - 0.16, s * x + 0.10, 0.70, z + 0.16, 0.016)
            for yy in (0.28, 0.42):
                w.box('warn', s * x - 0.103, yy, z - 0.163, s * x + 0.103, yy + 0.045, z + 0.163, 0.003)
    for z in np.arange(-3.1, 1.5, 0.52):
        w.box('dark', -0.30, 0.600, z - 0.03, 0.30, 0.700, z + 0.03, 0.006)
        w.box('deck', -1.00, 0.745, z - 0.04, 1.00, 0.800, z + 0.04, 0.006)
    w.box('deck', -1.03, 0.795, Z0 - 0.02, 1.03, 0.855, Z1 + 0.02, 0.008)
    with w.push(move(0, 0.560, -0.5) @ rot_x(180)):
        w.lathe('chrome', [(0.060, 0), (0.060, 0.012), (0.052, 0.016)], 28)
        w.lathe('red', [(0.050, 0.010), (0.044, 0.040), (0.024, 0.056), (0, 0.060)], 24)
    # ---- the box
    r = 0.055
    for s in (-1, 1):
        for q in wall(w, 'load', lambda u, d, s=s: (np.stack([s * (X - 0.012 + d), 0 * u + Y0 + r, Z0 + r + u], 1), np.stack([s * (X - 0.012 + d), 0 * u + Y1 - r, Z0 + r + u], 1)), Z1 - Z0 - 2 * r):
            w.quad('load', *(q if s < 0 else q[::-1]))
        for y in (Y0, Y1 - 2 * r):
            x0, x1 = sorted((s * (X - 2 * r), s * X))
            w.box('load', x0, y, Z0, x1, y + 2 * r, Z1, 0.008)
        for z in (Z0, Z1 - 2 * r):
            x0, x1 = sorted((s * (X - 2 * r), s * X))
            w.box('load', x0, Y0, z, x1, Y1, z + 2 * r, 0.008)
            for y in (Y0 - 0.004, Y1 - 0.114):  # castings at the corners, where a crane takes hold
                x0, x1 = sorted((s * (X - 0.155), s * (X + 0.006)))
                zz = z - 0.006 if z < 0 else z - 0.055
                w.box('load', x0, y, zz, x1, y + 0.118, zz + 0.171, 0.010)
                w.box('black', s * (X + 0.005) - 0.002, y + 0.030, zz + 0.045, s * (X + 0.005) + 0.002, y + 0.088, zz + 0.125, 0.0015)
    for q in wall(w, 'load', lambda u, d: (np.stack([0 * u - X + r, Y1 - 0.014 + d * 0.6, Z0 + r + u], 1), np.stack([0 * u + X - r, Y1 - 0.014 + d * 0.6, Z0 + r + u], 1)), Z1 - Z0 - 2 * r):
        w.quad('load', *q)
    for q in wall(w, 'load', lambda u, d: (np.stack([-X + 2 * r + u, 0 * u + Y0 + r, Z1 - 0.012 + d], 1), np.stack([-X + 2 * r + u, 0 * u + Y1 - r, Z1 - 0.012 + d], 1)), 2 * X - 4 * r):
        w.quad('load', *q)
    for y, z in ((Y0, Z0), (Y1 - 2 * r, Z0), (Y0, Z1 - 2 * r), (Y1 - 2 * r, Z1 - 2 * r)):
        w.box('load', -X + 2 * r, y, z, X - 2 * r, y + 2 * r, z + 2 * r, 0.008)
    w.box('black', -X + 0.065, Y0 + 0.06, Z0 + 0.08, X - 0.065, Y1 - 0.055, Z1 - 0.065)
    # two doors with four rods, as on every ship
    for s in (-1, 1):
        x0, x1 = sorted((s * 0.006, s * (X - 2 * r - 0.004)))
        w.box('load', x0, Y0 + 2 * r + 0.006, Z0 + 0.030, x1, Y1 - 2 * r - 0.006, Z0 + 0.075, 0.006)
        for k in range(5):
            y = Y0 + 0.24 + 0.31 * k
            w.box('load', x0 + 0.05, y, Z0 + 0.016, x1 - 0.05, y + 0.19, Z0 + 0.034, 0.008)
        for x in (0.20, 0.66):
            w.tube('steel', [(s * x, Y0 + 0.05, Z0 - 0.004), (s * x, Y1 - 0.05, Z0 - 0.004)], 0.016, 10)
            for y in (Y0 + 0.20, Y0 + 0.95, Y1 - 0.26):
                w.box('steel', s * x - 0.040, y, Z0 - 0.010, s * x + 0.040, y + 0.05, Z0 + 0.030, 0.004)
            w.box('steel', min(s * x, s * (x + 0.30)), Y0 + 0.50, Z0 - 0.030, max(s * x, s * (x + 0.30)), Y0 + 0.535, Z0 - 0.014, 0.004)
        for y in np.linspace(Y0 + 0.25, Y1 - 0.25, 4):
            w.box('steel', s * (X - 0.09) - 0.035, y - 0.05, Z0 - 0.012, s * (X - 0.09) + 0.035, y + 0.05, Z0 + 0.02, 0.005)
    # ---- lamps and signs behind
    w.box('dark', -1.00, 0.560, -3.36, 1.00, 0.740, -3.30, 0.008)
    for s in (-1, 1):
        for i, m in enumerate(('red', 'red', 'amber')):
            with w.push(move(s * (0.90 - 0.135 * i), 0.650, -3.358) @ rot_x(-90)):
                w.lathe('chrome', [(0.056, 0), (0.056, 0.014), (0.050, 0.018)], 28)
                w.lathe(m, [(0.050, 0.012), (0.034, 0.024), (0, 0.027)], 28)
        for z in np.linspace(-2.9, 1.0, 5):
            x0, x1 = sorted((s * 1.028, s * 1.042))
            w.box('amber', x0, 0.808, z - 0.035, x1, 0.842, z + 0.035, 0.003)
    w.box('strip', -0.46, 0.700, -3.366, 0.46, 0.712, -3.358, 0.002)
    w.box('warn', -1.02, 0.420, -3.40, 1.02, 0.530, -3.355, 0.006)
    for s in (-1, 1):
        w.box('dark', s * 0.62 - 0.03, 0.47, -3.36, s * 0.62 + 0.03, 0.62, -3.30, 0.006)
    c.plate(w, 0.625, -3.366, -1)
    # ---- the cab: a wide mouth, square lamps, a step, tall mirrors, horns, five markers, a shield against the wind
    band(w, K, 'black', 0.780, 1.120, 1, 0.560, 0.004)
    for k in range(6):
        y = 0.810 + 0.055 * k
        band(w, K, 'chrome', y, y + 0.014, 1, 0.552, 0.014, n=31)
    for s in (-1, 1):
        band(w, K, 'chrome', 0.765, 0.975, 1, 0.846, 0.008, 0.596, n=11)
        for x in (0.660, 0.782):
            f.eye(w, K, s * x, 0.870, 0.050, turn=6, sink=0.004)
        band(w, K, 'amber', 0.990, 1.050, 1, 0.846, 0.010, 0.600, n=11)
        band(w, K, 'black', 0.560, 0.640, 1, 0.800, 0.066, 0.560, n=9)
        f.eye(w, K, s * 0.68, 0.600, 0.034, mat='amber', turn=4, sink=-0.050)
    f.bumper(w, K, 1, 0.500, 0.700, 0.900, 'dark', out=0.060, rubber=None)
    c.plate(w, 0.598, float(K.face(0, 0.6)) + 0.066, 1)
    for s in (-1, 1):
        x = float(K.flank(2.75, 1.38))
        w.tube('black', bend([(s * (x - 0.03), 1.42, 2.99), (s * (x + 0.20), 1.46, 3.08), (s * (x + 0.20), 1.98, 3.02), (s * (x - 0.10), 2.02, 2.90)], 0.06, 6), 0.013, 10)
        with w.push(move(s * (x + 0.20), 1.74, 3.045) @ rot_y(180 + s * 8)):
            w.extrude('black', rounded(0.190, 0.360, 0.030, 6), -0.050, 0.012, 0.012)
            w.extrude('mirror', rounded(0.165, 0.330, 0.022, 6), 0.011, 0.0130, 0.0003)
        f.grip(w, K, s, 1.255, 2.16, 0.16, 'black')
        w.tube('chrome', bend([(s * (x - 0.01), 1.05, 1.93), (s * (x + 0.045), 1.05, 1.93), (s * (x + 0.045), 1.95, 1.93), (s * (x - 0.05), 1.95, 1.93)], 0.03, 5), 0.011, 8)
        for y in (0.33, 0.20):
            x0, x1 = sorted((s * 0.74, s * 1.00))
            w.box('steel', x0, y, 1.70, x1, y + 0.018, 1.92, 0.004)
        for z in (1.71, 1.91):
            w.beam('dark', (s * 0.985, 0.21, z), (s * 0.965, 0.48, z), 0.02, 0.012, 0.003)
        # a stack behind the cab, with a cage around it
        with w.push(move(s * 0.86, 0, 1.445)):
            w.lathe('chrome', [(0.050, 1.05), (0.050, 2.68), (0.056, 2.70), (0.052, 2.71), (0.044, 2.70), (0.044, 2.50), (0, 2.50)], 28)
        with w.push(move(s * 0.46, K.roof + 0.060, 2.62) @ rot_x(90)):
            w.lathe('chrome', [(0.016, -0.24), (0.018, 0.02), (0.032, 0.12), (0.060, 0.18), (0.062, 0.185), (0.054, 0.18), (0.014, 0.05), (0, 0.05)], 28)
    for x in np.linspace(-0.62, 0.62, 5):
        with w.push(move(x, K.roof + 0.012, 2.80) @ rot_x(20)):
            w.box('black', -0.055, 0, -0.03, 0.055, 0.016, 0.05, 0.005)
            w.box('amber', -0.045, 0.012, -0.022, 0.045, 0.040, 0.040, 0.010)
    xs = np.linspace(-0.80, 0.80, 25)
    v = np.array([[(x * (1 - 0.06 * q), K.roof + 0.050 + 0.56 * q, 2.52 - 0.62 * q ** 1.7 - 0.10 * (x / 0.8) ** 2 - 0.34 * np.clip(abs(x) / 0.8 - 0.86, 0, 1) / 0.14) for q in np.linspace(0, 1, 12)] for x in xs])
    c.sheet(w, 'shell', v, lambda p: np.tile([0, 0.5, 1.0], (len(p), 1)))
    c.sheet(w, 'black', v - (0, 0.006, 0.014), lambda p: np.tile([0, -0.5, -1.0], (len(p), 1)))
    for s in (-1, 1):
        w.beam('dark', (s * 0.5, K.roof + 0.04, 1.80), (s * 0.5, K.roof + 0.46, 2.06), 0.03, 0.03, 0.005)
    c.wipers(w, K, 1.385)
    # inside: a wheel like a tray, two seats, a bunk with a blanket, a fan, a good luck cat's place
    c.dashboard(w, 0.86, 1.440, 2.72, 0.36, -0.46)
    c.cowl(w, K, 0.80, 1.430, 3.00)
    c.steering(w, -0.46, 1.430, 2.50, 0.225, 48)
    for x in (-0.46, 0.46):
        c.seat(w, x, 1.95, 0.92, wide=0.56, tall=0.62, lean=8)
    w.box('cloth2', -0.84, 1.18, 1.64, 0.84, 1.34, 1.86, 0.03)
    w.box('room', -0.20, K.roof - 0.012, 1.90, 0.20, K.roof + 0.004, 2.00, 0.003)
    with w.push(move(0.12, 1.52, 2.70) @ rot_y(200) @ rot_x(90)):
        w.lathe('chrome', [(0.070, 0), (0.073, 0.004), (0.070, 0.008)], 24)
        w.lathe('dash', [(0, -0.03), (0.022, -0.03), (0.022, 0.006), (0, 0.010)], 16)
    c.far_mirror(w, K)


def panes(w):
    from kit import Kit
    build(Kit(), w)


def age(s, *_):
    import wear as a
    from wear import step
    from type import write
    x, y, z = s.P.T
    flank = np.abs(s.G[:, 0]) > 0.6
    door = flank * (y > 0.90) * (y < 2.09)
    gaps = [(z - 2.93, door * (y < 1.36)), (z - 1.99, door), (y - 0.905, flank * (z > 1.99) * (z < 2.93))]
    shell = f.paint(s, K, gaps, seats=(0.050, 0.040, 0.030), lining=(0.22, 0.20, 0.17), seed=490, base='load', rough=0.2)
    load = s.of('load')
    s.was(load, np.array([f.BASE] * 3) * (0.94 + 0.12 * s.noise(0.5, 491))[:, None], 0.38)
    # the cab is the firm's: cream over brown
    s.lay(shell, (0.46, 0.43, 0.36), 0.16)
    s.lay(shell * step(1.000, 0.996, y) * (z > 1.4), (0.085, 0.045, 0.030), 0.18)
    s.lay(shell * step(0.012, 0.009, np.abs(y - 1.045)) * (z > 1.4), (0.42, 0.10, 0.030), 0.18)
    c.lamps(s)
    s.lay(s.of('tank'), (0.42, 0.43, 0.44), 0.24, 1.0)
    s.lay(s.of('pod'), np.array([0.11, 0.112, 0.118]) * (0.85 + 0.3 * s.noise(0.3, 492))[:, None], 0.34, 0.4)
    s.lay(s.of('deck'), np.array([0.050, 0.044, 0.040]) * (0.7 + 0.6 * s.noise(0.06, 493))[:, None], 0.7)
    slant = np.modf((x + y + z) / 0.16 + 100)[0] < 0.5
    s.lay(s.of('warn'), np.where(slant[:, None], [0.50, 0.30, 0.02], [0.012, 0.012, 0.012]), 0.4)
    s.lay(s.of('cloth2'), np.array([0.12, 0.035, 0.030]) * (0.7 + 0.6 * s.noise(0.01, 31, 2))[:, None], 0.9)
    f.shine(s, K=K)
    for sx in (-1, 1):
        f.letters(s, '月見運輸', (sx * (X - 0.02), 1.86, -0.95), (0, 0, -sx), (0, 1, 0), 2.50, '#e6e0d0', 'm-plus-rounded-1c', wear=load, weight=800, size=260)
        f.letters(s, 'TSUKIMI AIR FREIGHT  24H', (sx * (X - 0.02), 1.38, -0.95), (0, 0, -sx), (0, 1, 0), 2.30, '#e6e0d0', wear=load)
        s.stamp(a.label(500, 500, lambda d, w, h: (d.ellipse((20, 20, 480, 480), '#e6e0d0'),)), (sx * (X - 0.02), 1.95, 0.78 if sx > 0 else 0.78), (0, 0, -sx), (0, 1, 0), 0.62, depth=0.08, rough=0.35, wear=load)
        f.letters(s, 'TSKU 204 877 1', (sx * (X - 0.02), 2.56, -2.70), (0, 0, -sx), (0, 1, 0), 0.85, '#e6e0d0', wear=load)
        f.letters(s, '月見', (sx * 0.98, 1.17, 2.50), (0, 0, -sx), (0, 1, 0), 0.30, '#5a1c10', wear=shell, weight=800)
    f.letters(s, 'TSKU 204 877 1', (-0.50, 2.50, Z0), (-1, 0, 0), (0, 1, 0), 0.72, '#e6e0d0', wear=load, depth=0.12)
    f.letters(s, '45G1', (-0.50, 2.36, Z0), (-1, 0, 0), (0, 1, 0), 0.24, '#e6e0d0', wear=load, depth=0.12)
    f.letters(s, '月', (0.50, 1.90, Z0), (-1, 0, 0), (0, 1, 0), 0.62, '#e6e0d0', wear=load, depth=0.12, weight=800, size=300)
    f.letters(s, '204', (0, Y1, -1.0), (1, 0, 0), (0, 0, 1), 1.60, '#e6e0d0', wear=load, depth=0.12, size=300)
    c.number(s, 0.625, -3.368, -1, '新月 100', 'あ 20-48')
    c.number(s, 0.598, float(K.face(0, 0.6)) + 0.068, 1, '新月 100', 'あ 20-48')
    f.under_number(s, K, 'あ 20-48', 2.55)
    c.dials(s, -0.46, 1.440 - 0.055 + 0.016, 2.72 - 0.0255)
    # rust where the sheet was hit, and streaks that run down from it
    hit = step(0.70, 0.86, s.noise(0.10, 494, 4, 0.6)) * load
    run = step(0.62, 0.85, s.noise(0.05, 495, 4, 0.6, stretch=(1, 14, 1))) * load * step(2.7, 1.2, y)
    s.lay(hit * 0.9, np.array([0.14, 0.050, 0.020]) * (0.5 + 1.0 * s.noise(0.01, 496, 2))[:, None], 0.85)
    s.lay(run * 0.45, (0.10, 0.045, 0.022), 0.7)
    f.worn(s, K, np.clip(shell + load, 0, 1), 0.20, 0.6, 0.22, 490)
