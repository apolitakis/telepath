"""A very small car with round lamps and somebody's mole on the back shelf. 1.40 x 1.42 x 3.24 m. Front toward +z, wheels on y = 0. See kei.md."""
import numpy as np
import car as c
from car import Car, curve
from kit import ball, bend, move, rot_x, rot_y, rot_z, rounded

EYES = [((2.7, 1.55, 3.7), (0.0, 0.66, 0.1), 42), ((-2.8, 1.75, -3.5), (0.0, 0.66, -0.1), 42), ((1.35, 1.35, 0.9), (-0.1, 0.85, 0.0), 32)]
BEVEL = 0.004
NEAR = 0.06
GLOW = 1.6
FAR = 0.10
SCALE = c.SCALE
TONE = (0.44, 0.50, 0.44)
K = Car(
    ends=(-1.58, 1.58), axles=(1.02, -1.04), r=0.262, arch=0.316, tire=0.150, track=0.615, nose=0.034,
    half=curve([(-1.58, 0.600), (-1.52, 0.645), (-1.3, 0.678), (-0.6, 0.694), (0.6, 0.694), (1.2, 0.676), (1.46, 0.640), (1.58, 0.575)]),
    top=curve([(-1.58, 0.800), (-1.54, 0.840), (-1.4, 0.862), (-0.8, 0.868), (0.5, 0.862), (0.9, 0.850), (1.3, 0.790), (1.48, 0.735), (1.58, 0.670)]),
    low=curve([(-1.58, 0.330), (-1.4, 0.235), (-1.1, 0.195), (1.1, 0.190), (1.42, 0.225), (1.58, 0.315)]),
    crease=curve([(-1.58, 0.640), (-0.6, 0.655), (0.9, 0.650), (1.4, 0.610), (1.58, 0.560)]),
    belt=0.845, roof=1.370, bulge=0.046,
    front=curve([(0, 0.86), (0.4, 0.66), (1, 0.30)]), rear=curve([(0, -1.50), (0.5, -1.40), (1, -1.22)]), wide=curve([(0, 0.655), (0.5, 0.618), (1, 0.540)]),
    square=(7.0, 7.5), bow=(0.060, 0.030),
    sides=[([(0.68, 0.905), (-0.28, 0.905), (-0.28, 1.318), (0.285, 1.318)], 0.035), ([(-0.38, 0.905), (-1.30, 0.905), (-1.145, 1.318), (-0.38, 1.318)], 0.045)],
    shield=([(-0.575, 0.905), (0.575, 0.905), (0.475, 1.325), (-0.475, 1.325)], 0.05),
    hatch=([(-0.50, 0.925), (0.50, 0.925), (0.43, 1.300), (-0.43, 1.300)], 0.05),
    strip='chrome')


def rim(w, r, h):
    w.lathe('disc', [(0.060, 0.030), (0.092, 0.030), (0.118, 0.040), (0.126, h * 0.70), (r - 0.006, h * 0.95), (r + 0.002, h * 1.00), (r + 0.004, h * 0.96)], 60)
    # a hub cap like a saucer
    w.lathe('chrome', [(0.094, 0.032), (0.092, 0.042), (0.078, 0.054), (0.050, 0.062), (0.026, 0.066), (0, 0.067)], 48)
    for k in range(8):
        with w.push(rot_y(45 * k) @ move(0.107, 0.0355, 0)):
            w.lathe('black', [(0.0085, 0), (0.008, 0.0012), (0, 0.0014)], 12)


def face_z(x, y, way=1):
    f = K.ends[1] if way > 0 else K.ends[0]
    return f + way * K.nose * (1 - (x / 0.6) ** 2) * 0.9


def build(w, glass=None):
    K.lower(w)
    K.cabin(w, glass)
    K.wells(w)
    K.tub(w, 0.24)
    for i, z in enumerate(K.axles):
        for s in (-1, 1):
            c.wheel(w, K, s * K.track, z, s, rim, -14 if i == 0 else 0)
    # the face: two round eyes, a thin mouth
    for s in (-1, 1):
        with w.push(move(s * 0.425, 0.590, face_z(0.425, 0.59) - 0.045) @ rot_y(s * 5) @ rot_x(90)):
            w.lathe('chrome', [(0.096, 0.0), (0.101, 0.050), (0.098, 0.066), (0.088, 0.069), (0.083, 0.060)], 56)
            w.lathe('lamp', [(0.084, 0.056), (0.074, 0.070), (0.050, 0.082), (0.024, 0.088), (0, 0.090)], 48)
        with w.push(move(s * 0.425, 0.440, face_z(0.425, 0.44) - 0.030) @ rot_y(s * 5) @ rot_x(90)):
            w.lathe('chrome', [(0.040, 0.0), (0.040, 0.030), (0.036, 0.034), (0.033, 0.030)], 36)
            w.lathe('amber', [(0.034, 0.028), (0.028, 0.038), (0, 0.044)], 32)
        # tail lamps: two small discs in a chrome ring
        for y, m in ((0.640, 'red'), (0.545, 'amber')):
            with w.push(move(s * 0.505, y, face_z(0.505, y, -1) + 0.030) @ rot_y(180 + s * -6) @ rot_x(90)):
                w.lathe('chrome', [(0.047, 0.0), (0.047, 0.030), (0.042, 0.035), (0.039, 0.030)], 40)
                w.lathe(m, [(0.040, 0.029), (0.033, 0.040), (0, 0.047)], 36)
        # mirrors on a thin arm, door handles, a strip along the side, hinges
        x = float(K.side_x(0.60, 0.93))
        w.tube('chrome', bend([(s * 0.665, 0.895, 0.70), (s * 0.715, 0.945, 0.71), (s * 0.755, 0.965, 0.70)], 0.02, 4), 0.006, 10)
        with w.push(move(s * 0.775, 0.975, 0.70) @ rot_y(180 - s * 12) @ rot_x(90)):
            w.lathe('chrome', [(0.0, -0.030), (0.030, -0.026), (0.052, -0.010), (0.056, 0.0), (0.053, 0.004)], 36)
            w.lathe('mirror', [(0.053, 0.002), (0, 0.0025)], 36)
        x = float(K.flank(-0.20, 0.78))
        a, b = sorted((s * (x + 0.002), s * (x + 0.022)))
        w.box('chrome', a, 0.768, -0.235, b, 0.786, -0.115, 0.005)
        zz = np.linspace(-0.66, 0.64, 30)
        w.tube('chrome', [(s * (float(K.flank(q, 0.655)) + 0.002), 0.652, q) for q in zz], 0.0055, 8)
        for y in (0.45, 0.75):
            a, b = sorted((s * float(K.flank(0.66, y)), s * (float(K.flank(0.66, y)) + 0.010)))
            w.box('shell', a, y - 0.03, 0.645, b, y + 0.03, 0.668, 0.004)
        # a flap of rubber behind each wheel
        for z in K.axles:
            a, b = sorted((s * 0.545, s * 0.680))
            w.box('rubber#121213', a, 0.085, z - K.arch - 0.030, b, 0.29, z - K.arch - 0.023, 0.002)
    # bumpers: one chrome tube each, with two horns
    for way in (1, -1):
        xs = np.linspace(-0.645, 0.645, 41)
        z = lambda x: face_z(x, 0.34, way) + way * 0.055 - way * 0.16 * np.clip((abs(x) - 0.50) / 0.145, 0, 1) ** 2
        w.tube('chrome', [(x, 0.345, z(x)) for x in xs], 0.030, 18)
        for s in (-1, 1):
            w.tube('chrome', bend([(s * 0.27, 0.30, z(0.27) + way * 0.010), (s * 0.27, 0.40, z(0.27) + way * 0.016), (s * 0.27, 0.43, z(0.27) - way * 0.05)], 0.02, 4), 0.016, 12)
            w.box('black', s * 0.27 - 0.02, 0.325, min(z(0.27), z(0.27) - way * 0.09), s * 0.27 + 0.02, 0.365, max(z(0.27), z(0.27) - way * 0.09))
    # a smiling slot with five bars, a badge, plates
    zf = lambda x, y: face_z(x, y) - 0.002
    for k in range(5):
        y = 0.545 + 0.021 * k
        e = 0.235 + 0.010 * k
        w.tube('chrome' if k in (0, 4) else 'steel', [(x, y + 0.20 * x * x, zf(x, y) + 0.006) for x in np.linspace(-e, e, 21)], 0.0055 if k in (0, 4) else 0.0035, 8)
    for a in range(20):
        x0, x1 = -0.245 + a * 0.0245, -0.245 + (a + 1) * 0.0245
        w.quad('black', (x0, 0.545 + 0.2 * x0 * x0, zf(x0, 0.55) + 0.003), (x1, 0.545 + 0.2 * x1 * x1, zf(x1, 0.55) + 0.003), (x1, 0.629 + 0.2 * x1 * x1, zf(x1, 0.63) + 0.003), (x0, 0.629 + 0.2 * x0 * x0, zf(x0, 0.63) + 0.003))
    with w.push(move(0, 0.700, face_z(0, 0.7) - 0.018) @ rot_x(90 - 12)):
        w.lathe('chrome', [(0.030, 0), (0.030, 0.008), (0.026, 0.011)], 30)
        w.lathe('badge', [(0.0262, 0.0095), (0, 0.011)], 30)
    c.plate(w, 0.440, face_z(0, 0.44) + 0.012, 1)
    c.plate(w, 0.560, face_z(0, 0.56, -1) - 0.008, -1)
    w.box('chrome', -0.19, 0.655, face_z(0, 0.65, -1) - 0.028, 0.19, 0.685, face_z(0, 0.65, -1) + 0.01, 0.006)
    with w.push(move(0, 0.735, face_z(0, 0.73, -1) - 0.004) @ rot_x(90)):
        w.lathe('chrome', [(0.014, -0.012), (0.014, 0), (0, 0)][::-1], 20)
    c.wipers(w, K)
    w.tube('chrome', [(0.56, 0.872, 0.94), (0.60, 1.62, 0.66)], 0.0020, 6)
    w.tube('steel', bend([(-0.40, 0.26, -1.30), (-0.40, 0.23, -1.50), (-0.40, 0.225, -1.64)], 0.04, 4), 0.019, 16)
    # a gutter around the roof, and a rack with a folded umbrella and a fishing rod
    for s in (-1, 1):
        w.tube('chrome', [(s * (float(K.side_x(z, 1.366)) + 0.003), 1.366, z) for z in np.linspace(-1.14, 0.24, 30)], 0.0055, 8)
        w.tube('steel', bend([(s * 0.47, 1.405, -0.95), (s * 0.47, 1.485, -0.93), (s * 0.47, 1.485, -0.05), (s * 0.47, 1.405, -0.03)], 0.03, 5), 0.009, 10)
    for z in np.linspace(-0.90, -0.08, 6):
        w.tube('steel', [(-0.47, 1.485, z), (0.47, 1.485, z)], 0.0065, 8)
    with w.push(move(0.20, 1.515, -0.50) @ rot_y(4)):
        w.tube('tone#8a1f24', [(0, 0, -0.42), (0, 0, -0.38), (0, 0, 0.20), (0, 0, 0.30)], 0.024, 14, taper=[0.4, 0.8, 1.0, 0.5])
        w.tube('steel', [(0, 0, -0.50), (0, 0, 0.36)], 0.005, 8)
        w.tube('wood', bend([(0, 0, 0.36), (0, 0, 0.46), (0.05, 0, 0.46), (0.05, 0, 0.41)], 0.03, 5), 0.010, 10)
    w.tube('wood', [(-0.15, 1.50, -1.05), (-0.18, 1.50, 0.20)], 0.011, 10)
    w.tube('black', [(-0.15, 1.515, -1.02), (-0.18, 1.515, 0.0)], 0.005, 6)
    for z in (-0.74, -0.24):
        w.tube('strap', [(x, 1.492 + 0.056 * np.sin(np.pi * np.clip((x + 0.24) / 0.5, 0, 1)) ** 0.5, z) for x in np.linspace(-0.24, 0.26, 20)], 0.005, 6)
    # inside
    c.dashboard(w, 0.55, 0.900, 0.47, 0.26, -0.30)
    c.cowl(w, K, 0.56, 0.890, 0.72)
    c.steering(w, -0.30, 0.860, 0.345, 0.170, 32)
    for x in (-0.30, 0.30):
        c.seat(w, x, -0.38, 0.24, wide=0.44, tall=0.56)
    c.bench(w, -1.14, 0.24, wide=1.12, tall=0.44)
    c.far_mirror(w, K)
    w.box('tub', -0.56, 0.868, -1.46, 0.56, 0.880, -1.20, 0.003)
    w.tube('chrome', [(0.0, 0.42, 0.25), (0.0, 0.62, 0.16)], 0.007, 8)
    ball(w, 'black', 0.022, (0, 0.635, 0.155), 14)
    w.tube('steel', [(0.0, 0.42, -0.10), (0.0, 0.52, -0.02), (0, 0.56, 0.08)], 0.010, 8)
    w.box('dash', -0.045, 0.24, -0.20, 0.045, 0.42, 0.30, 0.01)
    # a mole that looks out of the back window, a box of tissues, a map, a thing hanging from the mirror
    guest(w)
    w.box('tone#d8c8e0', -0.45, 0.880, -1.42, -0.21, 0.945, -1.29, 0.006)
    w.grid('paper', (-0.37, 0.944, -1.36), (-0.29, 0.944, -1.36), (-0.37, 1.00, -1.35), 6, 4, bend=lambda p, *_: p + np.stack([0 * p[:, 0], 0 * p[:, 0], 0.018 * np.sin(p[:, 0] * 90)], 1))
    w.box('paper', 0.14, 0.902, 0.52, 0.36, 0.908, 0.66, 0.001)
    y, z = K.roof - 0.11, float(K.end_z(0, K.roof - 0.065, 1)) - 0.10
    w.tube('strap', [(0, y, z), (0.002, y - 0.08, z)], 0.0016, 5)
    with w.push(move(0.002, y - 0.11, z)):
        w.extrude('tone#c81e2e', rounded(0.034, 0.052, 0.006, 4), -0.004, 0.004, 0.002)


def guest(w):
    """One small plush mole with a helmet, looking back at whoever drives behind."""
    with w.push(move(0.20, 0.880, -1.35) @ rot_y(180)):
        ball(w, 'fur#5a4438', 0.075, (0, 0.070, 0), 26, (1, 1.05, 0.9))
        ball(w, 'fur#c8b49a', 0.046, (0, 0.066, 0.036), 20, (1, 1.1, 0.8))
        ball(w, 'fur#f08aa0', 0.014, (0, 0.085, 0.073), 14)
        for s in (-1, 1):
            ball(w, 'black', 0.006, (s * 0.026, 0.105, 0.058), 12)
            ball(w, 'fur#f0a0b0', 0.020, (s * 0.070, 0.055, 0.030), 14, (0.8, 1.2, 0.6))
            ball(w, 'fur#f0a0b0', 0.022, (s * 0.034, 0.012, 0.050), 14, (1, 0.7, 1.2))
        with w.push(move(0, 0.118, 0)):
            w.lathe('tone#e8b020', [(0.070, -0.004), (0.072, 0.004), (0.060, 0.008), (0.054, 0.028), (0.034, 0.046), (0, 0.052)], 32)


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
    low = y > 0.235
    gaps = [(z - 0.64, flank * low * (y < 0.90)), (z + 0.335, flank * low), (y - 0.232, flank * (z < 0.64) * (z > -0.335)),
            (z - 1.44, lid * (np.abs(x) < 0.56) * (z > 1.2)), (np.abs(x) - 0.575, lid * (z > 0.92) * (z < 1.44)), (z - 0.93, lid * (np.abs(x) < 0.575) * (z > 0.9)),
            (np.abs(x) - 0.555, (s.G[:, 2] < -0.4) * (y > 0.50) * (y < 1.345)), (y - 0.50, (s.G[:, 2] < -0.4) * (np.abs(x) < 0.555)), (y - 1.345, (s.G[:, 2] < -0.3) * (np.abs(x) < 0.5))]
    shell = c.paint(s, K, TONE, gaps, 0.16, seats=(0.26, 0.15, 0.08), lining=(0.36, 0.33, 0.27))
    # cream from the belt up, as if the roof were a hat
    s.lay(shell * step(0.872, 0.876, y) * (1 - lid * (z > 0.80)), (0.62, 0.59, 0.50), 0.16)
    c.lamps(s)
    t = a.tints(s)
    s.lay(s.of('tone') + s.of('strap'), t, 0.55)
    s.lay(s.of('strap'), (0.03, 0.03, 0.035), 0.8)
    s.lay(s.of('paper'), (0.72, 0.70, 0.64), 0.8)
    fur = s.of('fur')
    s.lay(fur, t * (0.7 + 0.5 * s.noise(0.003, 41, 2))[:, None], 0.95)
    s.high += fur * (s.noise(0.0025, 42, 2) - 0.5) * 0.0012
    s.lay(s.of('badge'), (0.34, 0.02, 0.03), 0.15)
    s.stamp(a.label(200, 200, lambda d, w, h: write(d, '豆', w / 2, 20, 150, '#f4f0e4', 'yuji-mai', 400, middle=True)), (0, 0.702, face_z(0, 0.7)), (1, 0, 0), (0, 1, 0), 0.040, depth=0.05, rough=0.15, wear=s.of('badge'))
    c.number(s, 0.440, face_z(0, 0.44) + 0.014, 1, '新月 50', 'も 12-07', '#d8b428', '#141414')
    c.number(s, 0.560, face_z(0, 0.56, -1) - 0.010, -1, '新月 50', 'も 12-07', '#d8b428', '#141414')
    c.dials(s, -0.30, 0.900 - 0.055 + 0.016, 0.47 - 0.0255)
    s.stamp(a.label(700, 190, lambda d, w, h: write(d, 'もぐら乗ってます', w / 2, 20, 82, '#1a1a1c', middle=True, weight=800)), (0.30, 0.745, face_z(0.3, 0.74, -1)), (-1, 0, 0), (0, 1, 0), 0.24, depth=0.06, rough=0.4, wear=shell)
    c.dirt(s, K, shell, 0.22, 0.5, 0.20, (0.24, 0.14, 0.08), 320)
    a.bleed(s, shell * step(0.5, 0.9, s.hollow) * (y < 0.5), 0.06, 0.4, 330)
