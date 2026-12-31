"""A small city scooter on its center stand, with a wire basket. See scooter.md. Front toward +z, on the ground at y = 0."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded, smooth, unit

EYES = [((1.55, 1.15, 1.95), (0.0, 0.50, 0.02), 45), ((-1.5, 0.95, -1.7), (0.0, 0.48, -0.1), 45)]
BEVEL = 0.002
NEAR = 0.03
BODY = 'paint#9fb0a4'
FRONT, BACK, R = 0.62, -0.58, 0.212


def loft(w, mat, rows, caps=(True, True), crease=None):
    """A skin over rings that all have the same number of points. Ends are closed with a slightly domed cap."""
    rows = [np.asarray(r, float) for r in rows]
    for at, on in ((0, caps[0]), (-1, caps[1])):
        if on:
            c, near = rows[at].mean(0), rows[1 if at == 0 else -2].mean(0)
            push = unit(c - near) * 0.10 * np.linalg.norm(rows[at] - c, axis=1).mean()
            for k, s in ((0.86, 0.45), (0.55, 0.85), (0.0, 1.0)):
                ring = c + (rows[at] - c) * max(k, 1e-3) + push * s
                rows.insert(0, ring) if at == 0 else rows.append(ring)
    v = np.concatenate(rows)
    k, m = len(rows[0]), len(rows)
    i, j = np.meshgrid(np.arange(m - 1), np.arange(k), indexing='ij')
    a, b = (i * k + j).ravel(), (i * k + (j + 1) % k).ravel()
    f = np.concatenate([np.stack([a, b, b + k], 1), np.stack([a, b + k, a + k], 1)])
    n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    mid = np.array([r.mean(0) for r in rows])[np.minimum(f[:, 0] // k, m - 1)]
    if ((v[f].mean(1) - mid) * n).sum() < 0:
        f = f[:, ::-1]
    w.add(mat, v, smooth(v, f), np.zeros((len(v), 2)), f)


def ring(c, wide, up, down, power=2.6, axis='z', k=40, lean=0.0):
    """A soft box round c. axis: the way the loft runs. lean tilts it about x, in degrees."""
    a = np.linspace(0, 2 * np.pi, k, endpoint=False)
    p = 2 / power
    x = wide * np.sign(np.cos(a)) * np.abs(np.cos(a)) ** p
    s = np.sign(np.sin(a)) * np.abs(np.sin(a)) ** p
    y = np.where(s > 0, s * up, s * down)
    t = np.radians(lean)
    q = np.stack([x, y * np.cos(t), y * np.sin(t)], 1) if axis == 'z' else np.stack([x, y * np.sin(t), y * np.cos(t)], 1)
    return q + c


def curve(keys, t):
    """keys: rows of (t, a, b, ...). Smooth between them."""
    from scipy.interpolate import PchipInterpolator
    k = np.array(keys, float)
    return PchipInterpolator(k[:, 0], k[:, 1:])(t)


def wheel(w, z):
    with w.push(move(0, R, z) @ rot_z(90)):
        prof = [(0.128, -0.036), (0.140, -0.043), (0.165, -0.0475), (0.186, -0.044), (0.202, -0.030), (0.2105, -0.012), (0.212, 0.0), (0.2105, 0.012), (0.202, 0.030), (0.186, 0.044), (0.165, 0.0475), (0.140, 0.043), (0.128, 0.036)]
        w.lathe('rubber#101011', prof, 72)
        w.lathe('zinc', [(0.129, 0.034), (0.134, 0.038), (0.130, 0.040), (0.122, 0.030), (0.116, 0.012), (0.116, -0.012), (0.122, -0.030), (0.130, -0.040), (0.134, -0.038), (0.129, -0.034)], 60)
        w.lathe('zinc', [(0, -0.052), (0.030, -0.052), (0.034, -0.046), (0.034, 0.046), (0.030, 0.052), (0, 0.052)], 28)
        for k in range(5):
            with w.push(rot_y(72 * k)):
                w.beam('zinc', (0.030, 0, 0), (0.119, 0.0, 0), 0.028, 0.022, 0.004)
    # tread: blocks cut across
    for k in range(44):
        with w.push(move(0, R, z) @ rot_x(k * 360 / 44)):
            for s in (-1, 1):
                with w.push(move(s * 0.017, R - 0.0025, 0) @ rot_z(-s * 11) @ rot_y(s * 24)):
                    w.box('rubber#101011', -0.013, 0, -0.0095, 0.013, 0.0045, 0.0095, 0.0008)


def build(w):
    wheel(w, FRONT)
    wheel(w, BACK)
    # tail: side panels and rear mudguard in one shell, like a drop laid on its side
    z = np.linspace(-0.86, 0.02, 30)
    c = curve([(-0.86, 0.045, 0.665, 0.60), (-0.80, 0.085, 0.700, 0.52), (-0.62, 0.140, 0.705, 0.42), (-0.40, 0.155, 0.690, 0.385), (-0.20, 0.150, 0.672, 0.33), (-0.06, 0.128, 0.655, 0.27), (0.02, 0.112, 0.640, 0.235)], z)
    loft(w, BODY, [ring((0, y1 * 0.45 + y0 * 0.55, q), x, (y1 - y0) * 0.55, (y1 - y0) * 0.45, 3.0) for q, (x, y1, y0) in zip(z, c)])
    # dark lower fairing, the gap where the panels meet
    z = np.linspace(-0.72, 0.01, 18)
    c = curve([(-0.72, 0.09, 0.43, 0.36), (-0.45, 0.120, 0.42, 0.30), (-0.15, 0.125, 0.36, 0.22), (0.01, 0.115, 0.30, 0.215)], z)
    loft(w, 'black', [ring((0, (y1 + y0) / 2, q), x, (y1 - y0) / 2, (y1 - y0) / 2, 3.2) for q, (x, y1, y0) in zip(z, c)])
    # saddle: two humps, a piping round the foot
    z = np.linspace(-0.74, 0.03, 34)
    c = curve([(-0.74, 0.070, 0.755, 0.705), (-0.66, 0.125, 0.790, 0.700), (-0.45, 0.145, 0.795, 0.688), (-0.30, 0.150, 0.768, 0.676), (-0.12, 0.138, 0.752, 0.664), (-0.01, 0.105, 0.735, 0.655), (0.03, 0.070, 0.705, 0.655)], z)
    loft(w, 'rubber#17171a', [ring((0, y0 + 0.022, q), x, y1 - y0 - 0.022, 0.026, 2.8) for q, (x, y1, y0) in zip(z, c)])
    w.tube('rubber#17171a', [(s * (x + 0.0015), y0 + 0.016, q) for s, some in ((1, list(zip(z, c))), (-1, list(zip(z, c))[::-1])) for q, (x, y1, y0) in some], 0.0035, 7, closed=True)
    # footboard
    z = np.linspace(-0.02, 0.40, 12)
    loft(w, 'black', [ring((0, 0.262, q), 0.158 + 0.012 * np.sin((q + 0.02) * 7), 0.016, 0.045, 5) for q in z])
    for x in np.linspace(-0.115, 0.115, 8):
        w.box('rubber#0d0d0e', x - 0.008, 0.276, 0.02, x + 0.008, 0.2815, 0.345, 0.0015)
    # leg shield: a crescent that rises from the footboard and leans back to the steering head
    y = np.linspace(0.225, 0.86, 30)
    c = curve([(0.225, 0.120, 0.425, 0.030), (0.30, 0.175, 0.420, 0.040), (0.45, 0.212, 0.402, 0.046), (0.62, 0.205, 0.372, 0.046), (0.76, 0.160, 0.340, 0.044), (0.86, 0.088, 0.314, 0.040)], y)
    rows = []
    for q, (x, z0, t) in zip(y, c):
        a = np.linspace(-1, 1, 21)
        f = np.stack([a * x, 0 * a + q, z0 + t + 0.060 * (1 - np.abs(a) ** 2.4)], 1)
        b = np.stack([a[::-1] * (x - 0.006), 0 * a + q, z0 + t - 0.022 + 0.030 * (1 - np.abs(a[::-1]) ** 2.4) * 0.6], 1)
        rows.append(np.concatenate([f, b]))
    loft(w, BODY, rows)
    # inner cover with a pocket and the ignition
    y = np.linspace(0.29, 0.80, 16)
    c = curve([(0.29, 0.135, 0.405), (0.5, 0.165, 0.385), (0.7, 0.140, 0.345), (0.80, 0.09, 0.318)], y)
    loft(w, 'black', [ring((0, q, z0 + 0.012), x, 0.030, 0.022, 3.2, 'y') for q, (x, z0) in zip(y, c)])
    w.box('black', -0.085, 0.545, 0.338, 0.085, 0.640, 0.372, 0.008)
    with w.push(move(0.055, 0.715, 0.322) @ rot_x(8)):
        w.extrude('chrome', circle(0.016, 24), -0.006, 0.003, 0.001)
        w.box('black', -0.0015, -0.007, 0.0, 0.0015, 0.007, 0.0045)
    # front mudguard
    rows = []
    for a in np.radians(np.linspace(-42, 118, 28)):
        e = np.clip(min(a - np.radians(-42), np.radians(118) - a) / 0.35, 0, 1) ** 0.5
        up = np.array([0, np.cos(a), np.sin(a)])
        c0 = np.array([0, R, FRONT]) + up * (R + 0.016)
        u = np.linspace(-1, 1, 19)
        wide = 0.042 + 0.024 * e
        o = c0 + np.stack([u * wide, 0 * u, 0 * u], 1) + up * (0.028 * (1 - np.abs(u) ** 2.6) - 0.040 * np.abs(u) ** 5)[:, None]
        i = o[::-1] * [0.93, 1, 1] - up * 0.0045
        rows.append(np.concatenate([o, i]))
    loft(w, BODY, rows)
    # fork
    top = np.array([0, 0.80, 0.375])
    for s in (-1, 1):
        w.tube('zinc', [(s * 0.062, 0.215, FRONT - 0.005), (s * 0.062, 0.45, 0.540)], 0.016, 16)
        w.tube('black', [(s * 0.062, 0.38, 0.565), (s * 0.062, 0.52, 0.515)], 0.022, 18)
        with w.push(move(s * 0.062, R, FRONT) @ rot_y(90 * s)):
            w.extrude('zinc', circle(0.015, 6), -0.01, 0.026, 0.0015)
    # headset: lamp, meter and bars
    head = np.array([0, 0.945, 0.335])
    z = np.linspace(-0.085, 0.105, 18)
    c = curve([(-0.085, 0.060, 0.030, 0.030), (-0.04, 0.110, 0.052, 0.050), (0.03, 0.118, 0.060, 0.070), (0.08, 0.098, 0.048, 0.070), (0.105, 0.080, 0.036, 0.056)], z)
    loft(w, BODY, [ring(head + [0, 0, q], x, u, d, 2.5, lean=-10) for q, (x, u, d) in zip(z, c)])
    loft(w, 'black', [ring((0, q, 0.318 + (0.90 - q) * 0.25), 0.05 - 0.01 * k, 0.05, 0.05, 2.4, 'y') for k, q in enumerate((0.80, 0.85, 0.90))])
    with w.push(move(0, 0.932, 0.438) @ rot_x(6)):
        w.extrude('chrome', rounded(0.160, 0.098, 0.044, 8), -0.004, 0.006, 0.003)
        w.extrude('lens', rounded(0.146, 0.084, 0.038, 8), 0.0055, 0.0095, 0.003)
    with w.push(move(0, 0.995, 0.290) @ rot_x(-58)):
        w.extrude('black', rounded(0.130, 0.070, 0.030, 8), -0.010, 0.006, 0.003)
        w.extrude('dial', rounded(0.114, 0.056, 0.024, 8), 0.0055, 0.0068, 0.0005)
    for s in (-1, 1):
        w.tube('chrome', bend([(s * 0.09, 0.945, 0.325), (s * 0.20, 0.965, 0.305), (s * 0.335, 0.950, 0.235)], 0.05, 6), 0.0110, 16)
        d = unit(np.array([s * 0.135, -0.015, -0.07]))
        e = np.array([s * 0.335, 0.950, 0.235])
        w.tube('rubber#0d0d0e', [e - d * 0.120, e], 0.0165, 20)
        for k in range(9):
            w.tube('rubber#0d0d0e', [e - d * (0.112 - k * 0.0125), e - d * (0.107 - k * 0.0125)], 0.0180, 20)
        w.tube('rubber#0d0d0e', [e, e + d * 0.007], 0.0205, 20)
        w.box('black', s * 0.195 - 0.026, 0.945, 0.272, s * 0.195 + 0.026, 0.990, 0.322, 0.008)
        lever = bend([(s * 0.205, 0.957, 0.325), (s * 0.250, 0.950, 0.330), (s * 0.355, 0.938, 0.262)], 0.04, 6)
        w.tube('zinc', lever, 0.0055, 10)
        # mirror
        w.tube('black', bend([(s * 0.190, 0.985, 0.300), (s * 0.200, 1.09, 0.310), (s * 0.262, 1.165, 0.290)], 0.05, 6), 0.0048, 10)
        with w.push(move(s * 0.285, 1.195, 0.285) @ rot_y(180 - s * 12)):
            w.extrude('black', rounded(0.118, 0.080, 0.034, 8), -0.024, 0.0, 0.008)
            w.extrude('mirror', rounded(0.108, 0.070, 0.030, 8), -0.0005, 0.0010, 0.0003)
        # turn signals, front and back
        for q, y, zz, back in ((0.150, 0.690, 0.440, 0), (0.105, 0.590, -0.842, 1)):
            with w.push(move(s * q, y, zz) @ rot_y(180 * back + s * (-24 if back else 28))):
                w.extrude('black', rounded(0.066, 0.034, 0.015, 6), -0.03, 0.004, 0.002)
                w.extrude('amber', rounded(0.060, 0.028, 0.013, 6), 0.0035, 0.012, 0.004)
    with w.push(move(0, 0.640, -0.872) @ rot_y(180) @ rot_x(8)):
        w.extrude('black', rounded(0.118, 0.052, 0.020, 6), -0.03, 0.002, 0.002)
        w.extrude('red', rounded(0.110, 0.044, 0.018, 6), 0.0015, 0.012, 0.005)
    # rear mudguard and number plate
    rows = []
    for a in np.radians(np.linspace(-118, -30, 14)):
        up = np.array([0, np.cos(a), np.sin(a)])
        c0 = np.array([0, R, BACK]) + up * (R + 0.024)
        u = np.linspace(-1, 1, 11)
        o = c0 + np.stack([u * 0.062, 0 * u, 0 * u], 1) - up * (0.014 * np.abs(u) ** 4)[:, None]
        rows.append(np.concatenate([o, o[::-1] - up * 0.004]))
    loft(w, 'black', rows)
    with w.push(move(0, 0.485, -0.868) @ rot_y(180) @ rot_x(14)):
        w.box('plate', -0.10, -0.055, 0, 0.10, 0.055, 0.0015, 0.0005)
        w.box('black', -0.02, -0.02, -0.05, 0.02, 0.05, -0.0004, 0.002)
        for s in (-1, 1):
            with w.push(move(s * 0.045, 0.040, 0.0015)):
                w.extrude('zinc', circle(0.006, 6), 0, 0.004, 0.0008)
    # rack behind the saddle
    for s in (-1, 1):
        w.tube('chrome', bend([(s * 0.095, 0.690, -0.66), (s * 0.105, 0.785, -0.735), (s * 0.095, 0.800, -0.93), (0, 0.800, -0.955)], 0.04, 6), 0.0075, 12)
        w.tube('chrome', [(s * 0.035, 0.800, -0.752), (s * 0.035, 0.800, -0.953)], 0.0055, 10)
    w.tube('chrome', [(-0.104, 0.797, -0.752), (0.104, 0.797, -0.752)], 0.0060, 10)
    # engine and swing arm on the left, muffler on the right
    z = np.linspace(-0.66, -0.10, 16)
    c = curve([(-0.66, 0.026, 0.265, 0.155), (-0.58, 0.034, 0.285, 0.140), (-0.42, 0.036, 0.275, 0.165), (-0.28, 0.038, 0.300, 0.170), (-0.10, 0.030, 0.275, 0.200)], z)
    loft(w, 'zinc', [ring((-0.098, (y1 + y0) / 2, q), x, (y1 - y0) / 2, (y1 - y0) / 2, 3.4) for q, (x, y1, y0) in zip(z, c)])
    with w.push(move(-0.135, 0.232, -0.24) @ rot_y(-90)):
        w.extrude('black', circle(0.052, 32), -0.01, 0.006, 0.003)
        for k in range(10):
            with w.push(rot_z(36 * k)):
                w.box('black', 0.018, -0.0022, 0.004, 0.046, 0.0022, 0.009, 0.0006)
    for q in (-0.60, -0.52, -0.44, -0.36):
        with w.push(move(-0.1305, 0.215, q) @ rot_y(-90)):
            w.extrude('zinc', circle(0.0065, 6), 0, 0.006, 0.0008)
    w.box('zinc', -0.075, 0.18, -0.30, 0.075, 0.33, -0.06, 0.02)
    for k in range(7):
        w.box('zinc', -0.070, 0.205 + k * 0.014, -0.085, 0.070, 0.210 + k * 0.014, 0.005, 0.0008)
    w.tube('rust', bend([(0.03, 0.20, -0.04), (0.07, 0.165, -0.07), (0.105, 0.175, -0.26), (0.118, 0.215, -0.40)], 0.05, 6), 0.0135, 14)
    z = np.linspace(-0.79, -0.38, 14)
    c = curve([(-0.79, 0.030, 0.040), (-0.76, 0.040, 0.052), (-0.55, 0.043, 0.056), (-0.42, 0.036, 0.046), (-0.38, 0.020, 0.024)], z)
    loft(w, 'black', [ring((0.128, 0.235 + (-0.38 - q) * 0.10, q), x, u, u, 2.4) for q, (x, u) in zip(z, c)])
    w.tube('chrome', [(0.128, 0.262, -0.782), (0.128, 0.258, -0.815)], 0.0095, 14)
    with w.push(move(0.1735, 0.250, -0.585)):
        w.box('chrome', -0.001, -0.030, -0.115, 0.0035, 0.030, 0.115, 0.0015)
        for k in range(5):
            w.box('black', 0.003, -0.018, -0.085 + 0.038 * k, 0.0042, 0.018, -0.067 + 0.038 * k)
    for s in (-1, 1):
        w.tube('chrome', [(s * 0.108, 0.27, -0.60), (s * 0.118, 0.50, -0.555)], 0.0075, 12)
        with w.push(move(s * 0.117, 0.472, -0.5605)):
            w.box('black', -0.026, -0.004, -0.026, 0.026, 0.05, 0.026, 0.008)
        coil(w, (s * 0.110, 0.300, -0.594), (s * 0.117, 0.470, -0.561), 0.021, 7)
        # center stand
        w.tube('black', bend([(s * 0.050, 0.215, -0.30), (s * 0.115, 0.012, -0.345), (s * 0.150, 0.009, -0.405)], 0.03, 5), 0.0105, 12)
    w.tube('black', [(-0.105, 0.05, -0.337), (0.105, 0.05, -0.337)], 0.008, 10)
    basket(w)


def coil(w, a, b, r, turns):
    a, b = np.array(a), np.array(b)
    d = unit(b - a)
    x = unit(np.cross(d, (0, 0, 1)))
    y = np.cross(d, x)
    t = np.linspace(0, 1, turns * 14)
    w.tube('paint#a02c22', a + (b - a) * t[:, None] + r * (x * np.cos(t * turns * 2 * np.pi)[:, None] + y * np.sin(t * turns * 2 * np.pi)[:, None]), 0.0038, 7)


def basket(w):
    """Wire, over the front wheel, bolted to the leg shield."""
    y0, y1, z0, z1 = 0.700, 0.905, 0.480, 0.715
    m = 'chrome'
    def hoop(y, grow, r, z=0.0):
        a, b = 0.135 + grow, 0.150
        return [(p[0], y, (z0 + z1) / 2 + z + p[1]) for p in rounded(2 * a, z1 - z0 + 2 * grow, 0.04, 6)], r
    for y, g, r in ((y0, -0.022, 0.0022), (0.760, -0.012, 0.0016), (0.825, -0.002, 0.0016), (y1, 0.010, 0.0042)):
        p, r = hoop(y, g, r)
        w.tube(m, p, r, 8, closed=True)
    low, high = np.array(hoop(y0, -0.022, 0)[0]), np.array(hoop(y1, 0.010, 0)[0])
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.r_[low, low[:1]], axis=0), axis=1))])
    for t in np.linspace(0, d[-1], 34, endpoint=False):
        a, b = (np.array([np.interp(t, d, np.r_[q, q[:1]][:, k]) for k in range(3)]) for q in (low, high))
        w.tube(m, [a, b], 0.0016, 6)
    for x in np.linspace(-0.095, 0.095, 8):
        w.tube(m, [(x, y0, z0 + 0.022), (x, y0, z1 - 0.022)], 0.0016, 6)
    for z in np.linspace(z0 + 0.05, z1 - 0.05, 4):
        w.tube(m, [(-0.112, y0 - 0.002, z), (0.112, y0 - 0.002, z)], 0.0022, 6)
    for s in (-1, 1):
        w.beam('black', (s * 0.055, y0 - 0.004, z0 + 0.12), (s * 0.055, 0.62, 0.452), 0.020, 0.004, 0.001)
        w.beam('black', (s * 0.055, 0.80, z0 - 0.002), (s * 0.055, 0.78, 0.425), 0.020, 0.004, 0.001)


def age(s):
    import wear as a
    from wear import step
    from type import write
    paint = s.of('paint') * (s.color[:, 1] > s.color[:, 0])
    p = a.basics(s, 0.20)
    y = s.P[:, 1]
    s.high += s.of('lens') * 0.0006 * np.sin(s.P[:, 0] * 900)
    s.lay(s.of('amber'), (0.55, 0.17, 0.012), 0.14)
    s.lay(s.of('red'), (0.32, 0.010, 0.012), 0.12)
    s.high += (s.of('amber') + s.of('red')) * 0.0004 * np.sin(s.P[:, 0] * 1300) * np.sin(y * 1300)
    s.lay(s.of('mirror'), (0.62, 0.64, 0.66), 0.03, 1.0)
    s.lay(s.of('dial'), (0.02, 0.02, 0.022), 0.10)
    s.stamp(a.label(420, 200, lambda d, w, h: (write(d, '20  40  60', w / 2, 24, 62, '#d8dcd6', middle=True, weight=700), write(d, 'km/h  28407', w / 2, 118, 44, '#d0553c', middle=True, weight=500))), (0, 1.0, 0.288), (-1, 0, 0), (0, 0.53, 0.848), 0.100, depth=0.02, rough=0.1)
    s.lay(s.of('chrome'), (0.52, 0.53, 0.55), 0.16, 1.0)
    s.lay(s.of('black'), np.array([0.020, 0.020, 0.022]) * (0.8 + 0.4 * s.noise(0.04, 2))[:, None], 0.58)
    s.high += s.of('black') * (s.noise(0.0012, 3, 2) - 0.5) * 0.00012
    s.lay(s.of('zinc'), np.array([0.34, 0.345, 0.355]) * (0.85 + 0.3 * s.noise(0.05, 9))[:, None], 0.38, 1.0)
    s.lay(s.of('rust'), (0.10, 0.055, 0.035), 0.75)
    s.lay(s.of('plate'), (0.62, 0.63, 0.60), 0.35)
    s.stamp(a.label(400, 210, lambda d, w, h: (write(d, '新月市 北', w / 2, 10, 52, '#1c4a2c', middle=True, weight=700), write(d, 'み 40-17', w / 2, 82, 96, '#1c4a2c', middle=True, weight=800))), (0, 0.485, -0.870), (-1, 0, 0), (0, 1, 0), 0.185, depth=0.02, rough=0.35, wear=step(0.25, 0.4, s.noise(0.01, 4)))
    # name in thin letters on the side panels, a thin stripe under it
    for sx in (-1, 1):
        s.stamp(a.label(500, 110, lambda d, w, h: write(d, 'Yonaka 50', w / 2, 6, 84, '#e8ebe6', middle=True, weight=700)), (sx * 0.15, 0.565, -0.46), (0, 0, -sx), (0, 1, 0), 0.24, depth=0.05, rough=0.25, wear=step(0.2, 0.35, s.noise(0.008, 5)))
    rough = paint * step(0.25, 0.12, y)
    # joints of the plastic
    def gap(d):
        s.high -= paint * np.exp(-(d / 0.0013) ** 2) * 0.0016
        s.lay(paint * np.exp(-(d / 0.0014) ** 2) * 0.9, (0.012, 0.012, 0.012), 0.8)
    tail = s.P[:, 2] < 0.05
    gap(np.where(tail, y - (0.600 + 0.045 * np.sin(s.P[:, 2] * 4)), 1))
    gap(np.where(tail, s.P[:, 2] + 0.735 + (y - 0.6) * 0.3, 1))
    a.sun(s, 0.2)
    hole = a.chips(s, p, seed=201, much=0.30, size=0.007, thick=0.00012, bare=np.array([0.10, 0.10, 0.10]))
    a.scratches(s, paint * step(0.9, 0.3, y) + 0.2 * paint, 160, seed=205, long=0.12, depth=0.00005, color=np.array([0.62, 0.64, 0.62]), thin=0.6)
    a.rust(s, s.of('chrome') * step(0.50, 0.72, s.noise(0.02, 206)) * step(1.0, 0.75, y) * 0.8, 207)
    a.rust(s, s.of('zinc') * step(0.60, 0.78, s.noise(0.02, 208)) * 0.6, 209)
    foot = s.of('rubber') * step(0.18, 0.27, np.hypot(y - R, np.minimum(np.abs(s.P[:, 2] - FRONT), np.abs(s.P[:, 2] - BACK))))
    s.lay(s.of('rubber') * step(0.70, 0.60, y) * 0.35, (0.055, 0.050, 0.045), 0.85)
    s.lay(s.of('rubber') * step(0.70, 0.72, y) * step(0.45, 0.7, s.noise(0.03, 210)) * 0.3, None, 0.35)
    a.grime(s, 0.55)
    s.lay(step(0.35, 0.05, y) * s.noise(0.02, 211) * 0.75, (0.060, 0.052, 0.044), 0.85)
    a.dust(s, 0.15)
    # last, since nobody rides with a dirty lamp: ribbed glass over a bright bowl
    lens = s.of('lens')
    s.lay(lens, np.array([0.50, 0.52, 0.53]) * (0.55 + 0.45 * np.exp(-((y - 0.936) / 0.022) ** 2))[:, None], 0.07)
    s.high[lens > 0] = 0.0005 * np.sin(s.P[lens > 0, 0] * 1100)
    del foot, rough, hole
