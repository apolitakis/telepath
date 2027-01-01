"""A black wedge from the eighties that somebody still polishes every Sunday. 1.72 x 1.24 x 4.30 m. Front toward +z, wheels on y = 0. See coupe.md."""
import numpy as np
import car as c
from car import Car, curve
from kit import ball, bend, move, rot_x, rot_y, rot_z, rounded

EYES = [((1.0, 0.25, 4.6), (0.0, 0.42, 1.9), 52), ((3.0, 1.45, 4.4), (0.0, 0.52, 0.15), 42), ((-3.2, 1.75, -4.2), (0.0, 0.52, -0.15), 42), ((1.55, 1.30, 1.05), (-0.1, 0.75, -0.25), 32)]
BEVEL = 0.004
NEAR = 0.06
GLOW = 2.0
FAR = 0.10
SCALE = c.SCALE | {'strip': 1.6, 'slat': 0.6}
K = Car(
    ends=(-2.12, 2.12), axles=(1.22, -1.20), r=0.306, arch=0.362, tire=0.205, track=0.742, nose=0.050,
    half=curve([(-2.12, 0.770), (-2.05, 0.815), (-1.7, 0.852), (-1.2, 0.862), (0.0, 0.846), (1.2, 0.850), (1.75, 0.825), (2.03, 0.785), (2.12, 0.735)]),
    top=curve([(-2.12, 0.865), (-2.05, 0.900), (-1.8, 0.908), (-1.0, 0.885), (0.0, 0.850), (0.9, 0.800), (1.5, 0.715), (1.95, 0.615), (2.12, 0.545)]),
    low=curve([(-2.12, 0.330), (-1.9, 0.235), (-1.5, 0.180), (1.5, 0.170), (1.9, 0.195), (2.12, 0.260)]),
    crease=curve([(-2.12, 0.655), (-1.0, 0.630), (0.5, 0.590), (1.5, 0.520), (2.12, 0.440)]),
    lean=0.045, roll=0.030, crown=0.026,
    belt=0.800, roof=1.185, bulge=0.040,
    front=curve([(0, 1.02), (0.5, 0.48), (1, 0.00)]), rear=curve([(0, -1.72), (0.5, -1.22), (1, -0.66)]), wide=curve([(0, 0.765), (0.4, 0.690), (1, 0.545)]),
    square=(6.5, 7.0), bow=(0.060, 0.030),
    sides=[([(0.60, 0.885), (-0.52, 0.898), (-0.40, 1.146), (0.02, 1.146)], 0.022), ([(-0.60, 0.900), (-1.06, 0.905), (-0.72, 1.120), (-0.49, 1.143)], 0.022)],
    shield=([(-0.625, 0.845), (0.625, 0.845), (0.490, 1.150), (-0.490, 1.150)], 0.040),
    hatch=([(-0.570, 0.915), (0.570, 0.915), (0.470, 1.150), (-0.470, 1.150)], 0.040))


def rim(w, r, h):
    """Cast spokes, straight as a fan, polished on their face."""
    w.lathe('disc', [(r - 0.030, -h * 0.3), (r - 0.022, h * 0.55), (r - 0.010, h * 0.93), (r + 0.003, h * 1.00), (r + 0.005, h * 0.95)], 72)
    w.lathe('disc', [(0, h * 0.50), (0.030, h * 0.52), (0.034, h * 0.44), (0.060, h * 0.40), (0.070, h * 0.25)][::-1], 48)
    for k in range(20):
        a = 18 * k
        with w.push(rot_y(a)):
            w.beam('disc', (0.055, h * 0.40, 0), (r - 0.016, h * 0.68, 0.012), 0.0115, 0.022, 0.003)
    for k in range(5):
        with w.push(rot_y(72 * k) @ move(0.047, h * 0.42, 0)):
            w.lathe('steel', [(0.0080, 0), (0.0080, 0.010), (0, 0.012)], 6)
    # a brake behind them
    w.lathe('steel', [(0.135, 0.004), (0.135, 0.010), (0.06, 0.010)], 48)
    w.box('black', 0.075, 0.000, -0.045, 0.140, 0.026, 0.045, 0.006)


def end(x, y, way):
    f = K.ends[1] if way > 0 else K.ends[0]
    return f + way * K.nose * (1 - (x / 0.78) ** 2) * 0.92


def bar(w, mat, y0, y1, way, out, wide, back=0.16, n=49):
    """A bumper that wraps around the corners."""
    xs = np.sin(np.linspace(-np.pi / 2, np.pi / 2, n)) * wide
    prof = [(y0, -0.05), (y0, 0.72), (y0 + 0.012, 1.0), ((y0 + y1) / 2, 1.06), (y1 - 0.012, 1.0), (y1, 0.72), (y1, -0.05)]
    v = np.array([[(x, y, end(x, y, way) - way * 0.03 + way * out * o - way * back * (abs(x) / wide) ** 12) for y, o in prof] for x in xs])
    c.sheet(w, mat, v, lambda p: np.stack([0 * p[:, 0], 0 * p[:, 0], way + 0 * p[:, 0]], 1))
    for s in (-1, 1):
        x0 = s * wide
        w.box(mat, x0 - 0.012, y0, *sorted((end(x0, 0, way) - way * (back + 0.25), end(x0, 0, way) - way * (back - 0.03)))[:1], x0 + 0.012, y1, sorted((end(x0, 0, way) - way * (back + 0.25), end(x0, 0, way) - way * (back - 0.03)))[1], 0.008)


def build(w, glass=None):
    K.lower(w)
    K.cabin(w, glass)
    K.wells(w)
    K.tub(w, 0.22, back=-1.25)
    for i, z in enumerate(K.axles):
        for s in (-1, 1):
            c.wheel(w, K, s * K.track, z, s, rim, 11 if i == 0 else 0)
    # front: lamps asleep under their lids, a dark slot, a chin with fog lamps
    for s in (-1, 1):
        for k, m, lo, hi in ((0, 'amber', 0.595, 0.690), (1, 'lamp', 0.440, 0.590)):
            p0, p1 = sorted((s * lo, s * hi))
            z0 = min(end(p0, 0.4, 1), end(p1, 0.4, 1))
            w.box(m, p0, 0.345, z0 - 0.05, p1, 0.402, z0 + 0.036, 0.005)
    for k in range(7):
        y = 0.438 + 0.0105 * k
        w.tube('black', [(x, y, end(x, y, 1) + 0.002) for x in np.linspace(-0.36, 0.36, 21)], 0.0042, 6)
    bar(w, 'rubber#121214', 0.318, 0.428, 1, 0.055, 0.850, 0.13)
    bar(w, 'rubber#121214', 0.335, 0.470, -1, 0.060, 0.868, 0.11)
    # a lip under the chin
    xs = np.linspace(-0.74, 0.74, 41)
    foot, head = (lambda x: end(x, 0.2, 1) + 0.030 - 0.15 * (abs(x) / 0.74) ** 10), (lambda x: end(x, 0.3, 1) - 0.004 - 0.09 * (abs(x) / 0.74) ** 10)
    for x0, x1 in zip(xs[:-1], xs[1:]):
        z0, z1, t0, t1 = foot(x0), foot(x1), head(x0), head(x1)
        for q in ([(x0, 0.165, z0), (x1, 0.165, z1), (x1, 0.215, z1 - 0.016), (x0, 0.215, z0 - 0.016)], [(x0, 0.215, z0 - 0.016), (x1, 0.215, z1 - 0.016), (x1, 0.330, t1), (x0, 0.330, t0)],
                  [(x0, 0.160, z0 - 0.20), (x1, 0.160, z1 - 0.20), (x1, 0.165, z1), (x0, 0.165, z0)]):
            w.quad('rubber#121214', *q)
    for s in (-1, 1):
        z, h = foot(0.74), head(0.74)
        q = [(s * 0.74, 0.165, z), (s * 0.74, 0.165, z - 0.22), (s * 0.74, 0.330, z - 0.22), (s * 0.74, 0.330, h)]
        w.quad('rubber#121214', *(q if s > 0 else q[::-1]))
    # tail: one red line from side to side, smoked, with a dark panel for the plate
    for a in range(48):
        x0, x1 = -0.74 + a * 1.48 / 48, -0.74 + (a + 1) * 1.48 / 48
        z0, z1 = (end(x, 0.7, -1) - 0.008 + 0.06 * (abs(x) / 0.74) ** 14 for x in (x0, x1))
        for y0, y1, m, o in ((0.560, 0.778, 'black', 0.0), (0.668, 0.762, 'red' if abs(x0 + x1) / 2 < 0.60 else 'amber', 0.006), (0.706, 0.722, 'strip', 0.0085)):
            w.quad(m, (x1, y0, z1 - o), (x0, y0, z0 - o), (x0, y1, z0 - o), (x1, y1, z1 - o))
    c.plate(w, 0.600 + 0.0, end(0, 0.6, -1) - 0.014, -1)
    c.plate(w, 0.373, end(0, 0.37, 1) + 0.032, 1)
    # a wing on two feet
    y = float(K.top(-1.98)) + 0.13
    sec = [(-0.10, 0.006), (-0.085, 0.020), (-0.02, 0.026), (0.07, 0.016), (0.10, 0.002), (0.07, -0.006), (-0.06, -0.006)]
    xs = np.linspace(-0.80, 0.80, 33)
    v = np.array([[(x, y + b - 0.05 * max(abs(x) - 0.66, 0) / 0.14, -1.99 - a) for a, b in [*sec, sec[0]]] for x in xs])
    c.sheet(w, 'shell', v, lambda p: np.stack([0 * p[:, 0], p[:, 1] - y - 0.005, (p[:, 2] + 1.99) * 0.2], 1))
    for s in (-1, 1):
        w.poly('shell', [(s * 0.80, y + b - 0.05, -1.99 - a) for a, b in (sec if s < 0 else sec[::-1])], (s, 0, 0))
        w.box('shell', s * 0.60 - 0.016, y - 0.16, -2.045, s * 0.60 + 0.016, y + 0.002, -1.945, 0.006)
    # slats over the back window
    for k in range(8):
        t = 0.345 + 0.072 * k
        yy = K.belt + (K.roof - K.belt) * t
        zz = float(K.end_z(0, yy, -1))
        wide = float(K.wide(t)) - 0.135
        w.beam('slat', (-wide, yy + 0.026, zz - 0.018), (wide, yy + 0.026, zz - 0.018), 0.052, 0.005, 0.0015)
    for s in (-1, 1):
        w.tube('slat', [(s * (float(K.wide(t)) - 0.14), K.belt + (K.roof - K.belt) * t + 0.012, float(K.end_z(0.5, K.belt + (K.roof - K.belt) * t, -1)) - 0.012) for t in np.linspace(0.31, 0.90, 9)], 0.008, 8)
        # mirrors like two ears, handles flush in the door, a rubber line, side vents
        with w.push(move(s * 0.845, 0.935, 0.52) @ rot_y(-s * 8)):
            v = []
            for q in np.linspace(0, 1, 9):
                g = np.sin(np.arccos(q * 0.96)) ** 0.7
                v.append(np.array([(px * (0.55 + 0.45 * g), py * (0.45 + 0.55 * g), q * 0.115) for px, py in rounded(0.190, 0.108, 0.035, 6)]))
            v.append(v[-1] * [0.01, 0.01, 1] + [0, 0, 0.006])
            v = np.array([np.concatenate([r, r[:1]]) for r in v])
            c.sheet(w, 'shell', v, lambda p: p - (0, 0, 0.02))
            with w.push(rot_y(180)):
                w.extrude('black', rounded(0.190, 0.108, 0.035, 6), -0.002, 0.006, 0.004)
                w.extrude('mirror', rounded(0.170, 0.088, 0.028, 6), 0.006, 0.0068, 0.0003)
        w.beam('black', (s * 0.700, 0.870, 0.55), (s * 0.800, 0.915, 0.545), 0.06, 0.028, 0.006)
        x = float(K.flank(-0.40, 0.72))
        a, b = sorted((s * (x - 0.004), s * (x + 0.006)))
        w.box('black', a, 0.700, -0.50, b, 0.738, -0.34, 0.003)
        zz = np.linspace(-0.80, 0.82, 40)
        for dy, r in ((0, 0.013),):
            w.tube('rubber#121214', [(s * (float(K.flank(q, 0.49)) - 0.002), 0.49, q) for q in zz], r, 8)
        # sills that hang low
        x = float(K.half(0)) - 0.006
        v = np.array([[(s * xx, yy, q) for xx, yy in ((x - 0.06, 0.150), (x + 0.012, 0.155), (x + 0.018, 0.185), (x + 0.004, 0.245))] for q in np.linspace(-0.80, 0.82, 12)])
        c.sheet(w, 'shell', v, lambda p, s=s: np.stack([s + 0 * p[:, 0], 0 * p[:, 0], 0 * p[:, 0]], 1))
        # two pipes
        for dx in (0.36, 0.445):
            with w.push(move(s * dx, 0.262, -2.13) @ rot_x(90)):
                w.lathe('chrome', [(0.030, 0.35), (0.030, -0.02), (0.033, -0.025), (0.033, -0.030), (0.028, -0.030), (0.026, -0.02), (0.026, 0.15), (0, 0.15)][::-1], 30)
    c.wipers(w, K, 0.842)
    w.tube('black', [(-0.70, 0.90, -1.52), (-0.72, 1.42, -1.74)], 0.0022, 6)
    # a scoop on the bonnet, a lid for petrol
    with w.push(move(0, float(K.top(1.12)) + K.crown + 0.001, 1.12) @ rot_x(np.degrees(np.arctan2(float(K.top(0.95) - K.top(1.29)), 0.34))) @ rot_x(-90)):
        for s in (-1, 1):
            w.extrude('black', rounded(0.20, 0.075, 0.012, 5, s * 0.26, 0), -0.01, 0.003, 0.001)
            for k in range(5):
                w.box('slat', s * 0.26 - 0.095, -0.030 + k * 0.014, 0.002, s * 0.26 + 0.095, -0.025 + k * 0.014, 0.008, 0.001)
    # inside: low seats, a tunnel, a small wheel, a box of tapes, four mystery switches overhead
    c.dashboard(w, 0.62, 0.845, 0.36, 0.30, -0.34)
    c.cowl(w, K, 0.56, 0.835, 0.65)
    c.steering(w, -0.34, 0.795, 0.215, 0.170, 20, (0, 180, 270))
    for x in (-0.34, 0.34):
        c.seat(w, x, -0.48, 0.19, wide=0.50, tall=0.54, lean=17)
        # side wings on the seats, in red
        for s in (-1, 1):
            with w.push(move(x + s * 0.235, 0.32, -0.48)):
                w.tube('cloth2', bend([(0, 0.10, 0.44), (0, 0.13, 0.05), (0, 0.56, -0.10)], 0.10, 6), 0.036, 12, taper=[0.6] + [1.0] * 7 + [0.6])
    c.bench(w, -1.10, 0.26, wide=1.05, tall=0.38, lean=30)
    w.box('dash', -0.095, 0.22, -0.75, 0.095, 0.47, 0.35, 0.02)
    w.tube('chrome', [(0.0, 0.46, -0.02), (0.0, 0.56, -0.04)], 0.007, 8)
    ball(w, 'glow', 0.024, (0, 0.575, -0.043), 16)
    w.beam('dash', (0.055, 0.475, -0.36), (0.055, 0.53, -0.20), 0.026, 0.024, 0.006)
    for k in range(7):
        w.box(f"tape#{('c8c0a8', '8a1f24', '2a5a78', 'd8b040', '3a3a40', '7a4a8a', 'e0e0dc')[k]}", -0.062 + k * 0.0175, 0.470, -0.60, -0.048 + k * 0.0175, 0.535 - 0.004 * (k % 3), -0.49, 0.001)
    c.far_mirror(w, K)
    w.box('dash', -0.52, 0.835, -1.66, 0.52, 0.855, -1.12, 0.006)
    for s in (-1, 1):
        with w.push(move(s * 0.34, 0.855, -1.30)):
            w.lathe('black', [(0.085, 0), (0.085, 0.030), (0.078, 0.034), (0.030, 0.014), (0, 0.022)], 36)
    # something hangs from the mirror: a silver eye
    y, z = K.roof - 0.11, float(K.end_z(0, K.roof - 0.065, 1)) - 0.10
    w.tube('chrome', [(0, y, z), (0.002, y - 0.07, z)], 0.0012, 5)
    with w.push(move(0.002, y - 0.088, z) @ rot_x(90)):
        w.lathe('chrome', [(0, -0.004), (0.020, -0.003), (0.020, 0.003), (0, 0.004)], 24)


def panes(w):
    from kit import Kit
    build(Kit(), w)


def age(s, *_):
    import wear as a
    from wear import step
    from type import write
    x, y, z = s.P.T
    flank = np.abs(s.G[:, 0]) > 0.6
    lid = s.G[:, 1] > 0.5
    door = flank * (y > 0.235) * (y < 1.0)
    gaps = [(z - 0.74 - 0.10 * np.clip(0.8 - y, 0, 1), door), (z + 0.60 + 0.16 * (y - 0.8), door), (y - 0.250, flank * (z < 0.80) * (z > -0.51)),
            (z - 1.98, lid * (np.abs(x) < 0.68) * (z > 1.5)), (np.abs(x) - 0.700 + 0.03 * np.clip(z - 1, 0, 1), lid * (z > 1.0) * (z < 1.98) * (y < 0.84)),
            (np.abs(x) - 0.700, lid * (z < -1.70)), (y - 0.545, (s.G[:, 2] < -0.5) * (np.abs(x) < 0.70)),
            (c.inside(np.stack([np.abs(x), z], 1), [(0.315, 1.60), (0.685, 1.60), (0.680, 1.845), (0.315, 1.845)], 0.022), lid * (z > 1.4)),
            (np.hypot(z + 1.42, y - 0.77) - 0.062, flank * (x > 0) * (y < 0.9))]
    shell = c.paint(s, K, (0.0075, 0.0080, 0.0095), gaps, 0.075, 0.010, seats=(0.028, 0.028, 0.031), lining=(0.045, 0.045, 0.048))
    c.lamps(s)
    s.lay(s.of('red'), (0.16, 0.003, 0.006), 0.07)
    s.lay(s.of('disc'), (0.50, 0.50, 0.51), 0.22, 1.0)
    s.lay(s.of('slat'), (0.014, 0.014, 0.015), 0.42)
    weave = s.noise(0.004, 31, 2)
    s.lay(s.of('cloth2'), np.array([0.26, 0.016, 0.020]) * (0.7 + 0.6 * weave)[:, None], 0.8)
    s.lay(s.of('tape'), a.tints(s), 0.35)
    s.lay(s.of('glow'), (0.5, 0.02, 0.02), 0.1)
    s.lay(s.of('strip'), (0.5, 0.02, 0.02), 0.1)
    # a red line around the whole car, and its name
    pin = shell * flank * step(0.0035, 0.0022, np.abs(y - K.crease(z) + 0.040)) * (np.abs(z) < 2.0)
    s.lay(pin, (0.42, 0.012, 0.016), 0.2)
    s.glow = (np.clip(s.of('strip') * 0.9 + s.of('glow') * 0.35, 0, 1)[:, None] * np.array([1.0, 0.05, 0.04])).astype(np.float32)
    for sx in (-1, 1):
        s.stamp(a.label(700, 120, lambda d, w, h: write(d, 'MIDNIGHT 2000', w / 2, 2, 104, '#c8ccd0', 'bebas-neue', 400, middle=True)), (sx * 0.85, 0.385, 0.50), (0, 0, -sx), (0, 1, 0), 0.34, depth=0.06, rough=0.25, wear=shell)
    s.stamp(a.label(700, 120, lambda d, w, h: write(d, '真夜中', w / 2, 0, 104, '#c8ccd0', 'yuji-mai', 400, middle=True)), (0.50, 0.845, end(0.5, 0.845, -1)), (-1, 0, 0), (0, 1, 0), 0.20, depth=0.06, rough=0.25, wear=shell)
    c.number(s, 0.600, end(0, 0.6, -1) - 0.016, -1, '新月 33', 'ま 00-00')
    c.number(s, 0.373, end(0, 0.37, 1) + 0.034, 1, '新月 33', 'ま 00-00')
    c.dials(s, -0.34, 0.845 - 0.055 + 0.016, 0.36 - 0.0255)
    glow, s.glow = s.glow, None
    c.dirt(s, K, shell, 0.06, 0.28, 0.16, (0.10, 0.10, 0.105), 340)
    s.glow = glow
