"""A rack of spare wheels with a stack beside it, in the corner of a garage. 2.30 x 1.90 x 0.62 m. Front toward +z, origin: middle of its foot, at its back. See tyres.md."""
import numpy as np
from kit import bend, move, rot_x, rot_y, rot_z

EYES = [((1.5, 1.6, 3.0), (0, 0.85, 0.3), 42), ((-0.5, 1.15, 1.6), (-0.3, 0.9, 0.2), 42)]
BEVEL = 0.002
NEAR = 0.04
FAR = 0.16
SCALE = {'frame': 0.7, 'rubber': 0.9, 'print': 1.6}


def tyre(w, r=0.305, h=0.095, rim=None, rng=None):
    """Lying on its side around y. Grooves across the tread, letters come from the paint."""
    q = r - 0.110
    w.lathe('rubber#101011', [(q, -h * 0.97), (q + 0.015, -h * 1.01), (r - 0.060, -h * 1.02), (r - 0.022, -h * 0.90), (r - 0.006, -h * 0.72), (r, -h * 0.66), (r, -h * 0.40), (r - 0.007, -h * 0.38), (r - 0.007, -h * 0.28), (r, -h * 0.26), (r, h * 0.26), (r - 0.007, h * 0.28), (r - 0.007, h * 0.38), (r, h * 0.40), (r, h * 0.66), (r - 0.006, h * 0.72), (r - 0.022, h * 0.90), (r - 0.060, h * 1.02), (q + 0.015, h * 1.01), (q, h * 0.97), (q + 0.030, h * 0.70), (r - 0.03, 0), (q + 0.030, -h * 0.70), (q, -h * 0.97)], 54)
    for k in range(48):
        a = 2 * np.pi * k / 48
        for s in (-1, 1):
            with w.push(rot_y(np.degrees(a) + 3.7 * (s > 0))):
                w.box('groove', r - 0.0055, min(s * h * 0.44, s * h * 0.74), -0.0035, r + 0.0006, max(s * h * 0.44, s * h * 0.74), 0.0035, skip='wudns')
    if rim == 'steel':
        w.lathe('disc', [(0.030, 0.030), (0.105, 0.032), (0.125, 0.050), (0.150, 0.044), (0.172, 0.060), (q - 0.004, h * 0.92), (q + 0.008, h * 1.02), (q + 0.010, h * 0.96)], 56)
        w.lathe('disc', [(q + 0.008, -h * 1.02), (q - 0.004, -h * 0.9), (0.172, 0.040), (0.03, 0.024)], 56)
        for k in range(8):
            with w.push(rot_y(45 * k) @ move(0.142, 0.0465, 0)):
                w.lathe('groove', [(0.012, 0), (0, 0.0008)], 16)
        for k in range(4):
            with w.push(rot_y(90 * k) @ move(0.062, 0.0315, 0)):
                w.lathe('groove', [(0.008, 0), (0, 0.0008)], 12)
    elif rim == 'fan':
        w.lathe('cast', [(q - 0.030, -h), (q - 0.022, h * 0.55), (q - 0.010, h * 0.93), (q + 0.003, h * 1.00), (q + 0.008, h * 0.95)], 56)
        w.lathe('cast', [(0, h * 0.50), (0.030, h * 0.52), (0.034, h * 0.44), (0.060, h * 0.40), (0.070, h * 0.25)][::-1], 40)
        for k in range(20):
            with w.push(rot_y(18 * k)):
                w.beam('cast', (0.055, h * 0.40, 0), (q - 0.016, h * 0.68, 0.012), 0.0115, 0.022, 0.003)


def build(w):
    rng = np.random.default_rng(12)
    X0, X1 = -1.13, 0.45
    for x in (X0, X1):
        for z in (0.05, 0.50):
            w.box('frame', x - 0.022, 0, z - 0.022, x + 0.022, 1.86, z + 0.022, 0.003)
            w.box('frame', x - 0.045, 0, z - 0.045, x + 0.045, 0.008, z + 0.045, 0.002)
        for y in (0.20, 0.82, 1.44):
            w.box('frame', x - 0.018, y - 0.018, 0.07, x + 0.018, y + 0.018, 0.48, 0.002)
        w.beam('frame', (x, 0.25, 0.06), (x, 0.78, 0.49), 0.006, 0.030, 0.001)
    for y in (0.20, 0.82, 1.44):
        for z in (0.14, 0.42):
            w.tube('frame', [(X0, y + 0.03, z), (X1, y + 0.03, z)], 0.021, 12)
    for a, b in (((X0, 1.80, 0.05), (X1, 1.50, 0.05)), ((X0, 1.50, 0.05), (X1, 1.80, 0.05))):
        w.beam('frame', a, b, 0.006, 0.030, 0.001)
    for row, y in enumerate((0.20, 0.82, 1.44)):
        x = X0 + 0.14
        k = 0
        while x < X1 - 0.10:
            h = float(rng.uniform(0.082, 0.102))
            r = float(rng.choice([0.265, 0.290, 0.305])) if row else 0.305
            if row == 2 and k in (2, 5):
                x += 0.20
                k += 1
                continue
            # it sits between the two tubes
            up = np.sqrt((r + 0.021) ** 2 - 0.14 ** 2)
            with w.push(move(x + 0.01, y + 0.03 + up, 0.28) @ rot_y(float(rng.normal(0, 1.2))) @ rot_z(-90 + float(rng.normal(0, 2.0))) @ rot_y(float(rng.uniform(0, 360)))):
                tyre(w, r, h, [None, 'steel', None, 'fan', None][(k + row * 2) % 5], rng)
            x += 2 * h + 0.016
            k += 1
    # the stack on the floor, one leaning on it, a cone on top
    y = 0
    for k in range(5):
        h = 0.095
        with w.push(move(0.83 + float(rng.normal(0, 0.012)), y + h, 0.33 + float(rng.normal(0, 0.012))) @ rot_y(float(rng.uniform(0, 360)))):
            tyre(w, 0.305 if k < 4 else 0.285, h, 'steel' if k == 4 else None, rng)
        y += 2 * h * 1.0
    with w.push(move(0.80, y + 0.005, 0.31)):
        w.lathe('tone#c8c0a8', [(0, 0), (0.055, 0), (0.062, 0.006), (0.058, 0.11), (0.060, 0.115), (0.055, 0.115), (0.052, 0.02), (0, 0.02)], 30)
        for k in range(5):
            a = k * 1.3
            w.tube('steel', [(0.02 * np.cos(a), 0.02, 0.02 * np.sin(a)), (0.048 * np.cos(a), 0.19 + 0.01 * k, 0.048 * np.sin(a))], 0.006, 8)
    w.box('print', -0.86, 1.60, 0.598, -0.16, 1.80, 0.603, 0.001)
    for x in (-0.84, -0.18):
        w.tube('steel', [(x, 1.79, 0.601), (x, 1.84, 0.50)], 0.0022, 6)
    w.tube('frame', [(X0, 1.84, 0.50), (X1, 1.84, 0.50)], 0.012, 10)


def age(s, *_):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    x, y, z = s.P.T
    frame, rubber = s.of('frame'), s.of('rubber')
    s.lay(frame, (0.30, 0.105, 0.018), 0.45)
    s.lay(rubber, np.array([0.016, 0.016, 0.017]) * (0.75 + 0.6 * s.noise(0.03, 3))[:, None], 0.72)
    s.high += rubber * (s.noise(0.0012, 5, 2) - 0.5) * 0.00018
    s.lay(s.of('groove'), (0.004, 0.004, 0.004), 0.9)
    s.lay(s.of('disc'), (0.30, 0.30, 0.31), 0.38, 0.9)
    s.lay(s.of('cast'), (0.48, 0.48, 0.49), 0.28, 1.0)
    s.lay(s.of('steel'), (0.33, 0.33, 0.34), 0.36, 1.0)
    s.lay(s.of('tone'), a.tints(s), 0.5)
    def sign(d, w, h):
        d.rectangle((0, 0, w, h), '#f0c020')
        d.rectangle((14, 14, w - 14, h - 14), outline='#141414', width=8)
        write(d, '冬タイヤ預かり', w / 2, 30, 112, '#141414', weight=900, middle=True)
        write(d, 'WINTER SLEEPS HERE', w / 2, 168, 62, '#141414', 'bebas-neue', 400, middle=True)
    s.stamp(a.label(900, 257, sign), (-0.51, 1.70, 0.603), (1, 0, 0), (0, 1, 0), 0.70, depth=0.01, rough=0.4, wear=s.of('print'))
    a.chips(s, frame, 53, 0.5, 0.010)
    a.chips(s, s.of('disc'), 54, 0.5, 0.008)
    # gray from the road on every tread, dust on what lies still
    s.lay(rubber * step(0.45, 0.8, s.noise(0.05, 61)) * 0.5, (0.055, 0.050, 0.044), 0.9)
    a.grime(s, 0.5)
    a.dust(s, 0.8)
