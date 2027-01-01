"""A square old saloon as a taxi, 1.70 x 1.63 x 4.70 m, parked. Front toward +z, wheels on y = 0. See taxi.md."""
import numpy as np
import car as c
from car import Car, curve
from kit import ball, bend, circle, move, rot_x, rot_y, rot_z, rounded

EYES = [((3.3, 1.65, 4.6), (0.0, 0.62, 0.1), 42), ((-3.4, 1.9, -4.4), (0.0, 0.62, -0.1), 42), ((1.75, 1.45, 1.10), (-0.1, 0.95, -0.25), 32)]
BEVEL = 0.004
NEAR = 0.06
GLOW = 2.2
FAR = 0.10
SCALE = c.SCALE | {'sign': 1.6, 'doily': 1.0}
K = Car(
    ends=(-2.30, 2.30), axles=(1.40, -1.38), r=0.312, arch=0.372, tire=0.186, track=0.735, nose=0.030,
    half=curve([(-2.30, 0.735), (-2.24, 0.785), (-2.0, 0.825), (-1.2, 0.845), (0.6, 0.845), (1.7, 0.825), (2.12, 0.790), (2.25, 0.755), (2.30, 0.715)]),
    top=curve([(-2.30, 0.880), (-2.26, 0.925), (-2.1, 0.950), (-1.30, 0.965), (-0.9, 0.950), (0.55, 0.930), (0.85, 0.930), (1.5, 0.895), (2.10, 0.835), (2.24, 0.805), (2.30, 0.765)]),
    low=curve([(-2.30, 0.330), (-2.1, 0.255), (-1.7, 0.215), (1.75, 0.205), (2.15, 0.235), (2.30, 0.300)]),
    crease=curve([(-2.30, 0.640), (2.30, 0.640)]),
    belt=0.923, roof=1.443, bulge=0.050,
    front=curve([(0, 0.80), (0.5, 0.49), (1, 0.18)]), rear=curve([(0, -1.30), (0.5, -1.09), (1, -0.90)]), wide=curve([(0, 0.772), (0.5, 0.719), (1, 0.654)]),
    square=(6.5, 6.5), bow=(0.045, 0.032),
    sides=[([(0.60, 0.985), (-0.345, 0.985), (-0.345, 1.395), (0.160, 1.395)], 0.030), ([(-0.435, 0.985), (-0.860, 0.985), (-0.860, 1.395), (-0.435, 1.395)], 0.030), ([(-0.905, 0.985), (-1.120, 0.985), (-0.965, 1.385), (-0.905, 1.395)], 0.022)],
    shield=([(-0.655, 0.980), (0.655, 0.980), (0.565, 1.400), (-0.565, 1.400)], 0.050),
    hatch=([(-0.620, 1.000), (0.620, 1.000), (0.545, 1.385), (-0.545, 1.385)], 0.055))
F0, F1 = K.ends


def rim(w, r, h):
    """A steel disc with a hub cap."""
    w.lathe('disc', [(0.150, 0.030), (0.182, 0.042), (0.190, 0.060), (0.193, 0.082), (r + 0.006, 0.093), (r + 0.010, 0.090), (r + 0.010, 0.084)][::-1], 60)
    w.lathe('chrome', [(0.151, 0.034), (0.149, 0.052), (0.138, 0.062), (0.112, 0.066), (0.070, 0.072), (0.050, 0.078), (0.030, 0.084), (0.0, 0.086)], 60)
    for k in range(10):
        with w.push(rot_y(36 * k) @ move(0.167, 0.0375, 0)):
            w.lathe('black', [(0.0115, 0.0), (0.0110, 0.0012), (0, 0.0014)], 14)


def build(w, glass=None):
    K.lower(w)
    K.cabin(w, glass)
    K.wells(w)
    K.tub(w, 0.28)
    for i, z in enumerate(K.axles):
        for s in (-1, 1):
            c.wheel(w, K, s * K.track, z, s, rim, 7 if i == 0 else 0)
    # bumpers: rubber faced chrome bars
    for way, z in ((1, F1 + 0.055), (-1, F0 - 0.050)):
        for mat, y0, y1, out in (('chrome', 0.375, 0.500, 0.0), ('rubber#141415', 0.412, 0.463, 0.014)):
            xs = np.sin(np.linspace(-np.pi / 2, np.pi / 2, 61))
            path = [(x * 0.862, z + way * out - way * (0.030 * x * x + np.abs(x) ** 15 * 0.20)) for x in xs]
            v = np.array([[(x, y, q - way * i) for y, i in ((y0 - 0.0001, 0.035), (y0, 0.016), (y0 + 0.012, 0), (y1 - 0.012, 0), (y1, 0.016), (y1 + 0.0001, 0.035))] for x, q in path])
            c.sheet(w, mat, v, lambda p, way=way: np.stack([0 * p[:, 0], 0 * p[:, 0], way + 0 * p[:, 0]], 1))
        for s in (-1, 1):
            w.box('rubber#141415', s * 0.36 - 0.022, 0.345, min(z - way * 0.03, z + way * 0.030), s * 0.36 + 0.022, 0.530, max(z - way * 0.03, z + way * 0.030), 0.008)
    # face: grille of thin bars between two square lamps, turn signals at the corners
    z = F1 + 0.030
    w.box('black', -0.375, 0.590, z - 0.06, 0.375, 0.745, z + 0.004, 0.003)
    for k in range(9):
        w.box('chrome', -0.368, 0.600 + k * 0.0162, z + 0.002, 0.368, 0.6045 + k * 0.0162, z + 0.014, 0.0012)
    for x in (-0.372, 0.0, 0.372):
        w.box('chrome', x - 0.004, 0.592, z + 0.002, x + 0.004, 0.743, z + 0.016, 0.0012)
    with w.push(move(0, 0.668, z + 0.014)):
        w.extrude('chrome', rounded(0.085, 0.055, 0.012, 5), 0, 0.006, 0.002)
        w.extrude('badge', rounded(0.075, 0.045, 0.010, 5), 0.006, 0.0068, 0.0003)
    for s in (-1, 1):
        a, b = sorted((s * 0.392, s * 0.640))
        w.box('chrome', a - 0.008, 0.588, z - 0.07, b + 0.008, 0.747, z - 0.006, 0.003)
        with w.push(move((a + b) / 2, 0.6675, z - 0.008)):
            w.extrude('lamp', rounded(b - a, 0.142, 0.014, 5), 0.0, 0.012, 0.005)
        a, b = sorted((s * 0.652, s * 0.716))
        w.box('amber', a, 0.590, z - 0.09, b, 0.745, z - 0.026, 0.006)
        # tail lamps: red, amber, white in one strip with a chrome frame
        a, b = sorted((s * 0.402, s * 0.698))
        w.box('chrome', a, 0.632, F0 - 0.018, b, 0.783, F0 + 0.03, 0.004)
        for x0, x1, m in ((0.690, 0.560, 'red'), (0.558, 0.478, 'amber'), (0.476, 0.410, 'lamp')):
            a, b = sorted((s * x0, s * x1))
            w.box(m, a, 0.640, F0 - 0.028, b, 0.775, F0 + 0.03, 0.005)
        # mirrors far out on the front wings, as old taxis have them
        w.tube('chrome', bend([(s * 0.700, 0.880, 1.42), (s * 0.735, 1.00, 1.43), (s * 0.80, 1.045, 1.42)], 0.03, 4), 0.0065, 10)
        with w.push(move(s * 0.822, 1.055, 1.425) @ rot_y(180 - s * 10)):
            w.extrude('black', rounded(0.150, 0.098, 0.030, 8), -0.030, 0.0, 0.010)
            w.extrude('mirror', rounded(0.136, 0.084, 0.025, 8), -0.0005, 0.0012, 0.0003)
        # door handles, side strip, gutter, hinges, flaps
        for zz in (-0.30, -1.02):
            a, b = sorted((s * 0.836, s * 0.856))
            w.box('black', min(s * 0.834, s * 0.8445), 0.780, zz - 0.072, max(s * 0.834, s * 0.8445), 0.824, zz + 0.072, 0.003)
            w.box('chrome', a, 0.795, zz - 0.064, b, 0.811, zz + 0.064, 0.005)
        a, b = sorted((s * 0.842, s * 0.855))
        for z0, z1 in ((-0.98, -0.425), (-0.415, 0.695), (0.705, 0.99)):
            w.box('rubber#141415', a, 0.498, z0, b, 0.530, z1, 0.004)
        w.tube('chrome', [(s * (float(K.side_x(q, 1.434)) + 0.003), 1.434, q) for q in np.linspace(-0.86, 0.13, 40)], 0.0065, 8)
        for q in K.axles:
            a, b = sorted((s * 0.640, s * 0.832))
            w.box('rubber#121213', a, 0.085, q - K.arch - 0.032, b, 0.32, q - K.arch - 0.024, 0.002)
    c.plate(w, 0.437, F1 + 0.074, 1)
    c.plate(w, 0.700, F0 - 0.034, -1)
    c.wipers(w, K, 0.968)
    # the light on the roof, lit
    with w.push(move(0, K.roof + K.bulge + 0.002, -0.12)):
        w.box('black', -0.17, -0.012, -0.075, 0.17, 0.018, 0.075, 0.004)
        for x in (-1, 1):
            a, b = sorted((x * 0.150, x * 0.162))
            w.box('black', a, -0.022, -0.060, b, 0.002, 0.060)
        v = np.array([[(x * g, h, y * g) for x, y in [*rounded(0.310, 0.120, 0.042, 6), rounded(0.310, 0.120, 0.042, 6)[0]]] for h, g in ((0.017, 1.0), (0.060, 1.0), (0.110, 0.95), (0.128, 0.88), (0.134, 0.74), (0.135, 0.02))])
        c.sheet(w, 'sign', v, lambda p: p - (0, 0.07, 0))
    w.tube('chrome', [(-0.655, 0.955, 0.78), (-0.72, 1.50, 0.62)], 0.0022, 6)
    w.tube('black', bend([(0.45, 0.30, F0 + 0.30), (0.45, 0.245, F0 + 0.10), (0.45, 0.235, F0 - 0.03)], 0.04, 4), 0.022, 16)
    # inside: two seats and a bench with white lace over their backs, a meter that runs, a screen behind the driver
    c.dashboard(w, 0.645, 0.985, 0.42, 0.26, -0.37)
    c.cowl(w, K, 0.66, 0.975, 0.67)
    c.steering(w, -0.37, 0.945, 0.275, 0.190, 30, (0, 180))
    for x in (-0.37, 0.37):
        c.seat(w, x, -0.46, 0.28, wide=0.54, tall=0.60)
        cover(w, x, -0.46, 0.28, 0.54, 0.60, 14, 0.11)
    c.bench(w, -0.99, 0.28, wide=1.40, tall=0.52, lean=16)
    for x in (-0.36, 0.36):
        cover(w, x, -0.99, 0.28, 0.66, 0.52, 16, 0.12)
    w.box('dash', -0.11, 0.28, -0.35, 0.11, 0.52, 0.36, 0.02)
    w.tube('steel', bend([(-0.09, 0.94, 0.10), (-0.09, 1.02, 0.12)], 0.01, 2), 0.005, 8)
    w.tube('black', [(-0.45, 0.955, 0.255), (-0.53, 1.00, 0.25)], 0.005, 8)
    with w.push(move(0.10, 1.045, 0.50) @ rot_y(180)):                        # the meter
        w.box('dash', -0.085, -0.065, -0.06, 0.085, 0.050, 0.010, 0.006)
        w.box('meter', -0.075, -0.030, 0.009, 0.075, 0.040, 0.0112, 0.0005)
        for k in range(4):
            w.box('chrome', -0.070 + k * 0.038, -0.055, 0.008, -0.044 + k * 0.038, -0.040, 0.016, 0.002)
    with w.push(move(0.42, 1.040, 0.52) @ rot_y(180 + 14)):                   # who is driving
        w.box('dash', -0.10, -0.050, -0.015, 0.10, 0.070, 0.0, 0.004)
        w.box('card', -0.092, -0.042, 0.0, 0.092, 0.062, 0.0008, 0.0003)
    for x0, x1 in ((-0.66, -0.09),):                                          # the clear screen has a frame
        w.tube('chrome', bend([(x0, 0.95, -0.56), (x0 + 0.03, 1.33, -0.56), (x1, 1.33, -0.56), (x1, 0.95, -0.56)], 0.05, 6), 0.006, 10)
        if glass is not None:
            glass.quad('pane', (x0, 0.95, -0.56), (x1, 0.95, -0.56), (x1, 1.33, -0.56), (x0 + 0.03, 1.33, -0.56))
    c.far_mirror(w, K)
    w.box('tub', -0.66, 0.945, -1.27, 0.66, 0.957, -1.14, 0.003)
    w.box('paper', -0.30, 0.957, -1.262, 0.10, 0.975, -1.19, 0.002)
    y, z = K.roof - 0.11, float(K.end_z(0, K.roof - 0.065, 1)) - 0.10         # a charm for safe roads
    w.tube('strap', [(0, y, z), (0.002, y - 0.06, z)], 0.0016, 5)
    with w.push(move(0.002, y - 0.095, z)):
        w.extrude('charm', rounded(0.042, 0.066, 0.008, 4), -0.005, 0.005, 0.002)


def cover(w, x, z, floor, wide, tall, lean, thick):
    """White lace laid over the top of a seat's back."""
    with w.push(move(x, floor + 0.13, z) @ move(0, 0.10, -0.02) @ rot_x(-lean)):
        prof = [(tall - 0.20, thick + 0.020), (tall - 0.06, thick + 0.018), (tall - 0.012, thick * 0.72 + 0.008), (tall + 0.010, thick * 0.35), (tall - 0.012, -0.014), (tall - 0.16, -0.030)]
        xs = np.linspace(-wide / 2 + 0.035, wide / 2 - 0.035, 33)
        v = np.array([[(q, yy - (0.010 * abs(np.sin(k * np.pi / 2)) if i in (0, 5) else 0), zz + 0.006 * np.cos(q * 2 * np.pi / (wide / 3))) for i, (yy, zz) in enumerate(prof)] for k, q in enumerate(xs)])
        c.sheet(w, 'doily', v, lambda p: np.stack([0 * p[:, 0], 0.3 + 0 * p[:, 0], p[:, 2] - thick * 0.35], 1))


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
    body = y > 0.275
    rear = s.G[:, 2] < -0.6
    gaps = [(z - 0.70, flank * body * (y < 1.0)), (z + 0.42, flank * body * (y < 1.0)), (z + 1.17, flank * (y > 0.62) * (y < 0.98)),
            (z + 0.390, flank * (y > 0.97) * (y < 1.42)), (z + 0.883, flank * (y > 0.97) * (y < 1.42)),
            (np.hypot(z + 1.38, y - 0.324) - 0.455, flank * (z > -1.17) * (z < -0.9) * (y < 0.72)), (y - 0.262, flank * (z < 0.70) * (z > -0.98)),
            (z - 2.18, lid * (np.abs(x) < 0.70)), (np.abs(x) - 0.715, lid * (z > 0.84) * (z < 2.18)), (z - 0.86, lid * (np.abs(x) < 0.715)),
            (np.abs(x) - 0.690, lid * (z < -1.36)), (z + 1.36, lid * (np.abs(x) < 0.69)), (y - 0.80, rear * (np.abs(x) < 0.69)),
            (np.hypot(z + 1.72, y - 0.80) - 0.068, flank * (x > 0))]
    shell = c.paint(s, K, (0.62, 0.285, 0.012), gaps, 0.13, seats=(0.055, 0.045, 0.04), lining=(0.30, 0.28, 0.24))
    c.lamps(s)
    t = a.tints(s)
    # a white band and the firm's name
    band = shell * flank * step(0.002, 0.0, np.abs(y - 0.718) - 0.052) * (y < 0.9)
    s.lay(band, (0.60, 0.59, 0.55), 0.18)
    for sx in (-1, 1):
        s.stamp(a.label(900, 170, lambda d, w, h: write(d, '夜行交通', w / 2, 0, 150, '#20242c', middle=True, weight=800)), (sx * 0.83, 0.718, 0.14), (0, 0, -sx), (0, 1, 0), 0.50, depth=0.06, rough=0.2, wear=shell)
        s.stamp(a.label(500, 150, lambda d, w, h: write(d, '0417', w / 2, 0, 130, '#20242c', middle=True, weight=700)), (sx * 0.83, 0.718, -0.72), (0, 0, -sx), (0, 1, 0), 0.26, depth=0.06, rough=0.2, wear=shell)
    c.number(s, 0.437, F1 + 0.076, 1, '新月 55', 'よ 04-17')
    c.number(s, 0.700, F0 - 0.036, -1, '新月 55', 'よ 04-17')
    sign = s.of('sign')
    s.lay(sign, (0.75, 0.70, 0.55), 0.3)
    def box_of_light(d, w, h):
        d.rectangle((0, 0, w, h), fill=(255, 236, 190))
        write(d, '夜行', w / 2, 14, 118, '#b3261c', middle=True, weight=800)
    for way in (1, -1):
        s.stamp(a.label(420, 170, box_of_light), (0, K.roof + K.bulge + 0.072, -0.12 + way * 0.06), (way, 0, 0), (0, 1, 0), 0.31, depth=0.035, rough=0.3, glow=1.0, wear=sign)
    s.stamp(a.label(400, 187, lambda d, w, h: (d.rectangle((0, 0, w, h), '#050403'), write(d, '賃走', 16, 30, 76, '#ff5a2a', middle=False, weight=700), write(d, '730', 190, 8, 168, '#ff5a2a', 'bebas-neue', 400))), (0.10, 1.050, 0.49), (-1, 0, 0), (0, 1, 0), 0.15, depth=0.02, rough=0.2, glow=0.9, wear=s.of('meter'))
    def who(d, w, h):
        d.rectangle((0, 0, w, h), '#e8e4d4')
        d.rectangle((0, 0, w, 60), '#1c3a6a')
        write(d, '乗務員証', 20, 4, 46, '#ffffff', weight=700)
        d.rectangle((24, 84, 190, 290), '#9ab0bc')
        d.ellipse((66, 110, 148, 206), '#3a3430')
        d.rectangle((40, 220, 174, 290), '#2a3040')
        write(d, '夜野 守', 220, 90, 76, '#1a1a1c', weight=700)
        write(d, '無口です', 220, 206, 52, '#8a1f24', weight=700)
    s.stamp(a.label(560, 316, who), (0.42, 1.050, 0.52), (-np.cos(np.radians(14)), 0, np.sin(np.radians(14))), (0, 1, 0), 0.184, depth=0.03, rough=0.4, wear=s.of('card'))
    s.lay(s.of('badge'), (0.02, 0.05, 0.16), 0.15)
    s.stamp(a.label(300, 180, lambda d, w, h: write(d, '夜', w / 2, 16, 130, '#f4f0e4', middle=True, weight=900)), (0, 0.668, F1 + 0.052), (1, 0, 0), (0, 1, 0), 0.075, depth=0.02, rough=0.2, wear=s.of('badge'))
    s.lay(s.of('charm'), (0.42, 0.02, 0.03), 0.6)
    s.stamp(a.label(210, 330, lambda d, w, h: [write(d, q, w / 2, 20 + 74 * k, 66, '#ffd870', weight=700, middle=True) for k, q in enumerate('交通安全')]), (0.002, K.roof - 0.205, float(K.end_z(0, K.roof - 0.065, 1)) - 0.095), (1, 0, 0), (0, 1, 0), 0.042, depth=0.02, rough=0.6, wear=s.of('charm'))
    lace = s.of('doily')
    holes = (np.sin(s.P[:, 0] * 2 * np.pi / 0.014) * np.sin((y + z) * 2 * np.pi / 0.014) > 0.45)
    s.lay(lace, (0.62, 0.61, 0.57), 0.9)
    s.lay(lace * holes * 0.55, (0.20, 0.18, 0.16), 0.95)
    s.high += lace * ~holes * 0.0004
    s.lay(s.of('paper'), (0.66, 0.62, 0.50), 0.8)
    s.lay(s.of('strap'), (0.5, 0.4, 0.1), 0.6)
    c.dials(s, -0.37, 0.985 - 0.055 + 0.016, 0.42 - 0.0255)
    glow, s.glow = s.glow, None
    c.dirt(s, K, shell * (1 - band), 0.16, 0.55, 0.34, (0.20, 0.19, 0.18), 300)
    s.glow = glow
