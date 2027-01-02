"""A city bicycle on its stand: step-through frame, wire basket, chain case, carrier. 1.75 m long. Front toward +z, on the ground at y = 0. See bicycle.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded, smooth, unit

EYES = [((-1.75, 1.15, 1.35), (0.0, 0.50, 0.02), 45), ((1.3, 0.9, -1.5), (0.0, 0.45, -0.12), 45), ((-0.75, 1.20, 1.15), (0.0, 0.80, 0.50), 42)]
BEVEL = 0.0015
NEAR = 0.03
GAP = 2
SCALE = {'paint': 1.15, 'steel': 1.25, 'spoke': 0.5, 'wire': 0.8, 'rubber': 0.8, 'black': 0.5, 'seat': 1.1, 'can': 1.4, 'sticker': 1.6}
BODY = 'paint#8f9a9c'
FRONT, BACK, R = 0.585, -0.520, 0.335
BB = np.array([0.0, 0.285, -0.075])
WRECK = False


def skin(w, mat, rows, closed=True):
    """Rings with equal points, sewn into a tube, ends closed flat."""
    rows = np.asarray(rows, float)
    m, k = rows.shape[:2]
    v = rows.reshape(-1, 3)
    i, j = np.meshgrid(np.arange(m - 1), np.arange(k), indexing='ij')
    a, b = (i * k + j).ravel(), (i * k + (j + 1) % k).ravel()
    f = np.concatenate([np.stack([a, b, b + k], 1), np.stack([a, b + k, a + k], 1)])
    f = np.concatenate([f, [[0, q + 1, q] for q in range(1, k - 1)], [[(m - 1) * k, (m - 1) * k + q, (m - 1) * k + q + 1] for q in range(1, k - 1)]])
    n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    mid = rows.mean(1)[np.minimum(f[:, 0] // k, m - 1)]
    if ((v[f].mean(1) - mid) * n).sum() < 0:
        f = f[:, ::-1]
    w.add(mat, v, smooth(v, f), np.zeros((len(v), 2)), f)


def guard(w, mat, z, a0, a1):
    """A mudguard: a thin curved sheet round a wheel. Angles in degrees, 0 to the front, 90 up."""
    rows = []
    for a in np.radians(np.linspace(a0, a1, 40)):
        q = np.linspace(-1, 1, 9)
        out, inn = np.stack([q * 0.031, 0.375 - 0.014 * q ** 2], 1), np.stack([q * 0.0298, 0.3738 - 0.014 * q ** 2], 1)[::-1]
        p = np.concatenate([out, inn])
        rows.append(np.stack([p[:, 0], R + p[:, 1] * np.sin(a), z + p[:, 1] * np.cos(a)], 1))
    skin(w, mat, rows)


def wheel(w, z, seed, flat=False):
    rnd = np.random.default_rng(seed)
    with w.push(move(0, R, z) @ rot_x(float(rnd.uniform(0, 60))) @ rot_z(90)):
        a = np.linspace(0, 2 * np.pi, 20)[::-1]
        w.lathe('rubber#101011', np.stack([0.3175 + 0.0175 * np.sin(a), 0.0175 * np.cos(a)], 1), 96, crease=50)
        for s in (-1, 1):
            w.lathe('rubber#101011', [(0.3340, s * 0.006 - 0.0016), (0.3362, s * 0.006), (0.3340, s * 0.006 + 0.0016)], 96)
        w.lathe('steel', [(0.301, 0.0125), (0.3065, 0.0135), (0.3070, 0.0118), (0.296, 0.010), (0.290, 0.004), (0.290, -0.004), (0.296, -0.010), (0.3070, -0.0118), (0.3065, -0.0135), (0.301, -0.0125)], 96)
        w.lathe('steel', [(0.0, -0.047), (0.006, -0.047), (0.006, -0.036), (0.014, -0.035), (0.014, -0.031), (0.024, -0.030), (0.024, -0.027), (0.012, -0.024), (0.010, 0.0), (0.012, 0.024), (0.024, 0.027), (0.024, 0.030), (0.014, 0.031), (0.014, 0.035), (0.006, 0.036), (0.006, 0.047), (0.0, 0.047)], 28)
        for k in range(36):
            t, s, lean = np.radians(k * 10), 1 if k % 2 else -1, np.radians(58 if k % 4 < 2 else -58)
            w.tube('spoke', [(0.021 * np.cos(t + lean), s * 0.0285, 0.021 * np.sin(t + lean)), (0.291 * np.cos(t), s * 0.001, 0.291 * np.sin(t))], 0.0009, 4, caps=False)
            w.tube('spoke', [(0.275 * np.cos(t), s * 0.0025, 0.275 * np.sin(t)), (0.291 * np.cos(t), s * 0.001, 0.291 * np.sin(t))], 0.0018, 6, caps=False)
        # the valve, a reflector between the spokes
        w.tube('steel', [(0.291 * np.cos(0.087), 0, 0.291 * np.sin(0.087)), (0.258 * np.cos(0.087), 0, 0.258 * np.sin(0.087))], 0.003, 8)
        with w.push(rot_y(95) @ move(0.20, 0, 0)):
            w.box('amber', -0.016, -0.006, -0.036, 0.016, 0.006, 0.036, 0.003)


def frame(w):
    head0, head1 = np.array([0, 0.555, 0.410]), np.array([0, 0.720, 0.362])
    w.tube('steel' if not WRECK else 'paint#8f9a9c', [head0 - (head1 - head0) * 0.06, head1 + (head1 - head0) * 0.06], 0.0195, 24)
    w.tube(BODY, [head0, head1], 0.0180, 24)
    seat0, seat1 = BB, np.array([0, 0.600, -0.185])
    w.tube(BODY, [seat0, seat1], 0.0150, 24)
    t = np.linspace(0, 1, 22)[:, None]
    for a, b, c, d in ((head0 + (head1 - head0) * 0.18, (0, 0.44, 0.335), (0, 0.285, 0.17), BB), (head0 + (head1 - head0) * 0.72, (0, 0.56, 0.30), (0, 0.385, 0.14), seat0 + (seat1 - seat0) * 0.40)):
        a, b, c, d = (np.asarray(q, float) for q in (a, b, c, d))
        w.tube(BODY, (1 - t) ** 3 * a + 3 * t * (1 - t) ** 2 * b + 3 * t ** 2 * (1 - t) * c + t ** 3 * d, 0.0145, 24)
    with w.push(move(*BB) @ rot_z(90)):
        w.lathe(BODY, [(0.021, -0.036), (0.022, -0.034), (0.022, 0.034), (0.021, 0.036)], 28)
        w.lathe('steel', [(0.0, -0.066), (0.0075, -0.066), (0.0075, -0.040), (0.019, -0.037), (0.019, 0.037), (0.0075, 0.040), (0.0075, 0.066), (0.0, 0.066)], 22)
    for s in (-1, 1):
        axle = np.array([s * 0.056, R, BACK])
        w.tube(BODY, bend([BB + (s * 0.018, 0, -0.01), BB + (s * 0.040, 0.01, -0.11), axle + (0, -0.002, 0.02)], 0.06, 6), 0.0095, 14)
        w.tube(BODY, bend([seat1 + (s * 0.012, -0.03, 0.01), seat1 + (s * 0.042, -0.09, -0.07), axle + (0, 0.02, 0.008)], 0.05, 6), 0.0075, 12)
        with w.push(move(*axle)):
            w.box(BODY, -0.0025, -0.024, -0.020, 0.0025, 0.026, 0.026, 0.002)
            with w.push(rot_y(90 * s)):
                w.extrude('steel', circle(0.0105, 6), 0.002, 0.010)
                w.extrude('steel', circle(0.0048, 12), 0.010, 0.016)
        # the fork, its crown, the nuts
        end = np.array([s * 0.050, R, FRONT])
        w.tube('steel', bend([head0 + (s * 0.010, -0.012, 0.003), head0 + (s * 0.049, -0.018, 0.005), head0 + (s * 0.050, -0.13, 0.045), end + (0, 0.03, -0.012), end], 0.05, 6), 0.0100, 14)
        if not WRECK:
            with w.push(move(*end) @ rot_y(90 * s)):
                w.extrude('steel', circle(0.0105, 6), 0.002, 0.010)
                w.extrude('steel', circle(0.0048, 12), 0.010, 0.016)
    # the stand: two legs and a foot that lies flat, a spring
    for s in (-1, 1):
        w.tube('steel', bend([(s * 0.062, R - 0.01, BACK + 0.005), (s * 0.072, 0.20, BACK - 0.03), (s * 0.118, 0.012, BACK - 0.075), (s * 0.118, 0.008, BACK - 0.020)], 0.02, 5), 0.0070, 12)
    w.tube('steel', [(-0.116, 0.010, BACK - 0.074), (0.116, 0.010, BACK - 0.074)], 0.0070, 12)
    k = np.linspace(0, 1, 120)
    w.tube('steel', np.stack([0.072 + 0.006 * np.cos(k * 88), 0.215 + 0.085 * k, BACK - 0.022 + 0.018 * k + 0.006 * np.sin(k * 88)], 1), 0.0011, 5)
    return head0, head1, seat1


def drive(w):
    # the case round the chain, pressed from tin, on the rider's right (-x)
    a, b = (BB[2], BB[1]), (BACK, R)
    d = np.array(b) - np.array(a)
    t = np.degrees(np.arctan2(d[1], d[0]))
    ra, rb = 0.098, 0.058
    big = [(a[0] + ra * np.cos(q), a[1] + ra * np.sin(q)) for q in np.radians(np.linspace(t - 180 - 84 + 360, t - 180 + 84 + 360, 30) - 0)]
    small = [(b[0] + rb * np.cos(q), b[1] + rb * np.sin(q)) for q in np.radians(np.linspace(t - 96, t + 96, 22))]
    o = np.array(big + small)
    c = o.mean(0)
    o = o[np.argsort(np.arctan2(o[:, 1] - c[1], o[:, 0] - c[0]))]
    with w.push(rot_y(-90)):
        w.extrude(BODY, o, 0.040, 0.066)
        w.extrude(BODY, c + (o - c) * np.array([0.94, 0.86]), 0.060, 0.0685)
        w.extrude('steel', circle(0.020, 24, *a), 0.060, 0.073)
        for q in (0.25, 0.75):
            p = np.array(a) + d * q
            w.extrude('steel', circle(0.005, 12, *p), 0.066, 0.0708)
    # cranks and pedals with their amber glass
    for s, q in ((-1, 205), (1, 25)):
        q = np.radians(q)
        e = BB + (s * 0.088, 0.170 * np.sin(q), 0.170 * np.cos(q))
        w.beam('steel', BB + (s * 0.078, 0, 0), e, 0.020, 0.011, 0.003)
        with w.push(move(*BB) @ rot_y(90 * s)):
            w.extrude('steel', circle(0.016, 24), 0.066, 0.086)
            w.extrude('black', circle(0.008, 14), 0.086, 0.0866)
        with w.push(move(*e) @ rot_x(-4 * s)):
            w.tube('steel', [(-s * 0.008, 0, 0), (s * 0.112, 0, 0)], 0.0055, 12)
            for z in (-0.033, 0.033):
                w.box('rubber#101011', min(s * 0.014, s * 0.108), -0.012, z - 0.010, max(s * 0.014, s * 0.108), 0.012, z + 0.010, 0.003)
                for g in range(9):
                    for y in (-1, 1):
                        x = s * (0.022 + g * 0.0098)
                        w.box('rubber#101011', x - 0.003, y * 0.0135 - 0.002, z - 0.010, x + 0.003, y * 0.0135 + 0.002, z + 0.010, 0.0008)
                with w.push(move(s * 0.061, 0, z * 1.315)):
                    w.box('amber', -0.022, -0.007, -0.0025, 0.022, 0.007, 0.0025, 0.001)
            for x in (0.012, 0.108):
                w.box('black', min(s * x, s * x + s * 0.003), -0.011, -0.040, max(s * x, s * x + s * 0.003), 0.011, 0.040, 0.001)


def saddle(w, seat1):
    up = unit(seat1 - BB)
    top = seat1 + up * 0.155
    w.tube('steel', [seat1 - up * 0.01, top], 0.0125, 20)
    w.tube('steel', [seat1 - up * 0.012, seat1 + up * 0.014], 0.0178, 20)
    w.beam('steel', seat1 + (-0.030, 0.0, -0.012), seat1 + (0.040, 0.0, -0.012), 0.008, 0.008, 0.002)
    w.tube('steel', bend([seat1 + (0.040, 0, -0.012), seat1 + (0.046, 0, -0.016), seat1 + (0.046, 0.0, -0.075)], 0.008, 4), 0.004, 8)
    c = top + (0, 0.050, 0)
    z = np.linspace(-0.125, 0.150, 30)
    from scipy.interpolate import PchipInterpolator
    q = PchipInterpolator([-0.125, -0.115, -0.08, -0.03, 0.03, 0.09, 0.135, 0.150], [[0.030, 0.0, 0.020], [0.085, 0.012, 0.035], [0.112, 0.020, 0.045], [0.100, 0.014, 0.045], [0.056, 0.006, 0.040], [0.030, 0.004, 0.036], [0.024, 0.0, 0.032], [0.008, -0.010, 0.012]])(z)
    rows = []
    for zz, (x, y, h) in zip(z, q):
        a = np.linspace(0, 2 * np.pi, 36, endpoint=False)
        cs, sn = np.cos(a), np.sin(a)
        rows.append(np.stack([c[0] + x * np.sign(cs) * np.abs(cs) ** 0.75, c[1] + y + np.where(sn > 0, 0.022 * np.maximum(sn, 0) ** 0.7, -h * np.abs(np.minimum(sn, 0)) ** 0.5), np.full(36, c[2] + zz)], 1))
    skin(w, 'seat#1a1817', rows)
    for s in (-1, 1):
        # springs under the seat
        k = np.linspace(0, 1, 90)
        w.tube('steel', np.stack([c[0] + s * 0.062 + 0.014 * np.cos(k * 31), c[1] - 0.075 + 0.055 * k, c[2] - 0.075 + 0.014 * np.sin(k * 31)], 1), 0.0026, 7)
        w.tube('steel', bend([(s * 0.062, c[1] - 0.076, c[2] - 0.088), (s * 0.030, c[1] - 0.070, c[2] - 0.01), (s * 0.012, c[1] - 0.034, c[2] + 0.11)], 0.03, 5), 0.0035, 8)
    w.tube('steel', [(-0.064, c[1] - 0.076, c[2] - 0.084), (0.064, c[1] - 0.076, c[2] - 0.084)], 0.0035, 8)
    w.box('steel', -0.030, c[1] - 0.085, c[2] - 0.022, 0.030, c[1] - 0.058, c[2] + 0.022, 0.005)


def carrier(w, seat1):
    y = R + 0.390
    for s in (-1, 1):
        w.tube('steel', bend([(0, y, -0.875), (s * 0.055, y, -0.875), (s * 0.060, y, -0.60), (s * 0.055, y, -0.335), (s * 0.018, seat1[1] - 0.01, seat1[2] - 0.01)], 0.03, 5), 0.0052, 10)
        w.tube('steel', [(s * 0.060, y, -0.66), (s * 0.066, R + 0.018, BACK - 0.004)], 0.0045, 10)
        w.tube('steel', [(s * 0.060, y, -0.81), (s * 0.066, R + 0.018, BACK - 0.008)], 0.0045, 10)
    for z in (-0.40, -0.55, -0.70, -0.82):
        w.tube('steel', [(-0.058, y, z), (0.058, y, z)], 0.0042, 8)
    for x in (-0.020, 0.020):
        w.tube('steel', [(x, y + 0.004, -0.868), (x, y + 0.004, -0.345)], 0.0035, 8)
    # the clip that nobody uses, sprung shut
    w.tube('steel', bend([(-0.040, y + 0.008, -0.40), (-0.036, y + 0.030, -0.60), (-0.030, y + 0.010, -0.80), (0.030, y + 0.010, -0.80), (0.036, y + 0.030, -0.60), (0.040, y + 0.008, -0.40)], 0.03, 5), 0.0030, 8)
    with w.push(move(0, y - 0.050, -0.895) @ rot_y(180)):
        w.box('black', -0.046, -0.022, -0.016, 0.046, 0.022, 0.002, 0.004)
        w.box('red', -0.042, -0.018, 0.0, 0.042, 0.018, 0.007, 0.003)
    # the ring lock every such bicycle has
    with w.push(move(0, 0.545, -0.283) @ rot_x(-42)):
        a = np.radians(np.linspace(-62, 242, 34))
        w.tube('black', np.stack([0.047 * np.cos(a), 0.047 * np.sin(a), np.zeros(34)], 1), 0.0080, 12)
        w.box('black', 0.018, -0.056, -0.012, 0.050, -0.018, 0.012, 0.004)
        w.extrude('steel', circle(0.007, 16, 0.034, -0.037), 0.012, 0.0135)


def steer(w, head1):
    up = unit(np.array([0, 0.165, -0.048]))
    top = head1 + up * 0.185
    w.tube('steel', [head1, top], 0.0110, 20)
    w.tube('steel', [head1 + up * 0.008, head1 + up * 0.030], 0.0190, 6)
    w.tube('steel', bend([top - up * 0.02, top + up * 0.012, top + (0, 0.014, 0.058)], 0.02, 5), 0.0125, 18)
    mid = top + np.array([0, 0.014, 0.060])
    with w.push(move(*mid) @ rot_z(90)):
        w.lathe('steel', [(0.0135, -0.020), (0.0175, -0.018), (0.0175, 0.018), (0.0135, 0.020)], 22)
    half = [mid, mid + (0.060, 0.0, 0.0), mid + (0.150, 0.030, 0.055), mid + (0.245, 0.055, -0.040), mid + (0.275, 0.040, -0.270)]
    one = bend(half, 0.07, 9)
    bar = [q * np.array([-1, 1, 1]) for q in one[::-1]] + one[1:]
    w.tube('steel', bar, 0.0110, 18)
    for s in (-1, 1):
        m = np.array([s, 1, 1])
        a, b = half[3] * m, half[4] * m
        d = unit(b - a)
        q0, q1 = b - d * 0.118, b + d * 0.006
        t = np.linspace(0, 1, 50)
        w.tube('rubber#1a1a1b', q0 + (q1 - q0) * t[:, None], 0.0152 + 0.0012 * (np.sin(t * 72) > 0) + 0.0030 * (t > 0.95), 20)
        # lever, its clamp, the cable in its sleeve
        g = b - d * 0.150
        w.tube('black', [g - d * 0.011, g + d * 0.011], 0.0160, 16)
        w.beam('black', g + (0, -0.004, 0.006), g + (-s * 0.012, -0.022, 0.030), 0.014, 0.012, 0.003)
        w.tube('steel', bend([g + (-s * 0.010, -0.020, 0.026), g + (s * 0.002, -0.046, 0.020), g + (s * 0.020, -0.052, -0.070), g + (s * 0.024, -0.060, -0.128)], 0.03, 6), np.linspace(0.0060, 0.0048, len(bend([g + (-s * 0.010, -0.020, 0.026), g + (s * 0.002, -0.046, 0.020), g + (s * 0.020, -0.052, -0.070), g + (s * 0.024, -0.060, -0.128)], 0.03, 6))), 10)
        far = np.array([s * 0.010, 0.545, 0.455]) if s > 0 else np.array([-0.020, 0.60, 0.380])
        k = np.linspace(0, 1, 26)[:, None]
        p = [g + (-s * 0.014, -0.018, 0.034), g + (-s * 0.06, 0.02, 0.17), far + (s * 0.02, 0.17, 0.10), far]
        w.tube('rubber#1a1a1b', (1 - k) ** 3 * p[0] + 3 * k * (1 - k) ** 2 * p[1] + 3 * k ** 2 * (1 - k) * p[2] + k ** 3 * p[3], 0.0026, 8)
    # the bell
    with w.push(move(*(half[2] * np.array([1, 1, 1]) + (0.030, 0.014, 0.0))) @ rot_z(-18)):
        w.lathe('steel', [(0.0, 0.030), (0.010, 0.0295), (0.020, 0.025), (0.0255, 0.016), (0.0265, 0.006), (0.024, 0.005)][::-1], 30)
        w.lathe('black', [(0.0, -0.004), (0.021, -0.004), (0.021, 0.006), (0.0, 0.006)], 24)
        w.beam('steel', (0.020, 0.004, 0.0), (0.040, 0.010, 0.006), 0.008, 0.003, 0.001)
    return mid


def basket(w):
    """Wire, wider at the top, and the can somebody left in it."""
    y0, y1 = 0.735, 0.965
    def at(t):  # noqa: E306
        h = np.array([0.135 + 0.040 * t, 0.095 + 0.035 * t])
        return h, np.array([0, y0 + (y1 - y0) * t, 0.625 + 0.012 * t])
    def ring(t, r=0.035):  # noqa: E306
        h, c = at(t)
        o = rounded(h[0] * 2, h[1] * 2, r + 0.012 * t, 5)
        return np.stack([o[:, 0], np.full(len(o), c[1]), c[2] + o[:, 1]], 1)
    for t, r in ((0, 0.0030), (0.28, 0.0015), (0.54, 0.0015), (0.78, 0.0015), (1, 0.0038)):
        w.tube('wire', ring(t), r, 8, closed=True)
    lo, hi = ring(0), ring(1)
    def along(p, n):  # noqa: E306
        q = np.concatenate([p, p[:1]])
        d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))])
        t = np.linspace(0, d[-1], n, endpoint=False)
        return np.stack([np.interp(t, d, q[:, k]) for k in range(3)], 1)
    for a, b in zip(along(lo, 52), along(hi, 52)):
        w.tube('wire', [a, b], 0.0013, 5, caps=False)
    for x in np.linspace(-0.11, 0.11, 10):
        w.tube('wire', [(x, y0, 0.625 - 0.095), (x, y0, 0.625 + 0.095)], 0.0013, 5, caps=False)
    for z in np.linspace(-0.07, 0.07, 6):
        w.tube('wire', [(-0.135, y0 + 0.002, 0.625 + z), (0.135, y0 + 0.002, 0.625 + z)], 0.0015, 5, caps=False)
    # plate in front, stays down to the axle
    with w.push(move(0, 0.850, 0.733) @ rot_x(-8)):
        w.box('sticker#d8dad4', -0.050, -0.022, 0.0, 0.050, 0.022, 0.0018, 0.0006)
    for s in (-1, 1):
        w.tube('steel', bend([(s * 0.100, y0 - 0.003, 0.66), (s * 0.085, y0 - 0.02, 0.655), (s * 0.058, R + 0.02, FRONT + 0.004), (s * 0.058, R, FRONT)], 0.03, 5), 0.0038, 8)
    with w.push(move(0.045, y0 + 0.032, 0.63) @ rot_y(35) @ rot_z(90) @ move(0, -0.055, 0)):
        w.lathe('can', [(0.0, 0.003), (0.022, 0.003), (0.026, 0.0), (0.0325, 0.008), (0.033, 0.012), (0.033, 0.100), (0.027, 0.111), (0.0275, 0.114), (0.026, 0.114), (0.025, 0.110), (0.0, 0.109)], 40)


def lamp(w):
    with w.push(move(-0.073, R + 0.215, FRONT - 0.025)):
        w.tube('steel', bend([(0.030, 0.030, -0.045), (0.0, 0.030, -0.045), (0.0, 0.0, -0.030)], 0.01, 4), 0.005, 10)
        with w.push(rot_x(90)):
            w.lathe('black', [(0.0, -0.040), (0.014, -0.038), (0.022, -0.020), (0.0265, 0.010), (0.0285, 0.030), (0.0270, 0.032), (0.0, 0.0315)], 30)
            w.lathe('lens', [(0.0260, 0.0315), (0.020, 0.0345), (0.010, 0.0360), (0.0, 0.0365)], 30)
        # the dynamo that rubs on the tire
        with w.push(move(0.012, 0.0, -0.062) @ rot_x(-12)):
            w.lathe('steel', [(0.0, -0.040), (0.012, -0.040), (0.0155, -0.036), (0.0155, 0.022), (0.011, 0.028), (0.005, 0.030), (0.005, 0.034), (0.0095, 0.035), (0.0095, 0.046), (0.0, 0.047)], 26)


def build(w):
    if not WRECK:
        wheel(w, FRONT, 1)
        guard(w, 'steel', FRONT, -12, 128)
        for s in (-1, 1):
            w.tube('steel', [(s * 0.030, R + 0.363 * np.sin(np.radians(-4)), FRONT + 0.363 * np.cos(np.radians(-4))), (s * 0.055, R, FRONT)], 0.0022, 6)
        basket(w)
        lamp(w)
    wheel(w, BACK, 2)
    guard(w, 'steel', BACK, 28, 206)
    for s in (-1, 1):
        w.tube('steel', [(s * 0.030, R + 0.363 * np.sin(np.radians(190)), BACK + 0.363 * np.cos(np.radians(190))), (s * 0.060, R, BACK)], 0.0022, 6)
    head0, head1, seat1 = frame(w)
    drive(w)
    if not WRECK:
        saddle(w, seat1)
    carrier(w, seat1)
    steer(w, head1)


def age(s):
    import wear as a
    from wear import step
    from type import write
    paint = a.basics(s, 0.24)
    x, y, z = s.P.T
    s.lay(s.of('amber'), (0.55, 0.20, 0.015), 0.14)
    s.lay(s.of('red'), (0.34, 0.010, 0.012), 0.12)
    s.high += (s.of('amber') + s.of('red')) * 0.0004 * np.sin(x * 1500) * np.sin(y * 1500)
    s.lay(s.of('steel') + s.of('spoke') + s.of('wire'), np.array([0.46, 0.465, 0.475]) * (0.85 + 0.3 * s.noise(0.03, 9))[:, None], 0.24, 1.0)
    s.lay(s.of('black'), np.array([0.020, 0.020, 0.022]) * (0.8 + 0.4 * s.noise(0.04, 2))[:, None], 0.55)
    seat = s.of('seat')
    s.lay(seat, '#241d1a', 0.38)
    s.high += seat * (s.noise(0.0022, 3, 2) - 0.5) * 0.00030
    s.lay(seat * s.noise(0.05, 4) * 0.5, (0.045, 0.042, 0.038), 0.42)
    # a tear in the seat, mended with tape
    tape = seat * (np.abs(x - 0.03 - (z + 0.29) * 0.5) < 0.020) * (s.G[:, 1] > 0.1)
    s.lay(tape, (0.20, 0.21, 0.21), 0.30)
    s.high += tape * 0.0003
    s.lay(s.of('can'), (0.50, 0.50, 0.52), 0.25, 1.0)
    s.lay(s.of('can') * (x * 0 + 1) * step(0.35, 0.36, s.noise(0.030, 31)), (0.42, 0.02, 0.03), 0.28)
    s.lay(s.of('sticker'), (0.68, 0.69, 0.66), 0.35)
    s.stamp(a.label(500, 220, lambda d, w, h: (write(d, '東港 7-1107', w / 2, 18, 70, '#1c2e6a', weight=800, middle=True), write(d, '拾ったら電話ください', w / 2, 122, 42, '#a81a14', weight=700, middle=True))), (0, 0.850, 0.735), (1, 0, 0), (0, 0.99, 0.14), 0.096, depth=0.004, rough=0.35)
    for sx in (-1, 1):
        s.stamp(a.label(700, 120, lambda d, w, h: write(d, 'Tsukimi 26', w / 2, 8, 90, '#22282c', 'bebas-neue', 400, middle=True)), (sx * 0.068, 0.312, -0.30), (0, -0.10 * -sx, -sx * 0.995), (0, 0.995, -0.10), 0.20, depth=0.006, rough=0.3, wear=step(0.2, 0.35, s.noise(0.008, 5)))
    hole = a.chips(s, paint, seed=301, much=0.10 if not WRECK else 0.40, size=0.008, thick=0.00012)
    a.scratches(s, paint, 120, seed=305, long=0.08, depth=0.00005, color=np.array([0.50, 0.52, 0.52]), thin=0.6)
    bare = s.of('steel') + s.of('spoke') + s.of('wire')
    where = s.noise(0.06, 306, 3)
    if WRECK:
        # chrome dies in freckles that grow together, never in patches
        at = 0.50 - 0.42 * where - 0.25 * s.hollow
        a.rust(s, bare * np.clip(step(at, at + 0.10, s.noise(0.0032, 307, 2)) + step(0.52, 0.70, where) * 0.85, 0, 1), 308, 0.0001)
        s.lay(bare * step(0.35, 0.75, where) * 0.55, (0.11, 0.065, 0.040), 0.6, 0.6)
    else:
        # It is ridden every day, so the chrome is whole. Water stays in the joints, under the tubes and low down by the wheels, and only there
        # it gets a brown film, then pits as fine as a pin.
        under, low = step(0.1, 0.9, -s.G[:, 1]), step(0.60, 0.10, y)
        wet = np.clip(0.75 * step(0.30, 0.85, s.hollow) + 0.22 * under + 0.20 * low + 0.55 * (where - 0.5), 0, 1)
        fine = s.noise(0.0016, 307, 2)
        s.lay(bare * step(0.30, 0.85, wet) * (0.35 + 0.5 * s.noise(0.006, 312, 3)), (0.13, 0.075, 0.042), 0.5, 0.55)
        pits = step(0.84 - 0.50 * wet, 0.94 - 0.50 * wet, fine) * step(0.22, 0.45, wet)
        a.rust(s, bare * pits * 0.85, 308, 0.00004)
        # Rain left its rings on the rest, and hands a dull shine.
        s.rough += bare * (0.10 * s.noise(0.02, 313, 3) + 0.05 * s.noise(0.003, 314, 2) - 0.06)
    a.rust(s, paint * step(0.58, 0.63, s.noise(0.006, 309, 3) * 0.6 + where * 0.4) * (1.0 if WRECK else 0.0), 310)
    tread = s.of('rubber') * step(0.322, 0.334, np.minimum(np.hypot(y - R, z - FRONT), np.hypot(y - R, z - BACK))) * (y < 0.70)
    s.high += tread * 0.0006 * np.sign(np.sin(np.arctan2(y - R, np.where(z > 0, z - FRONT, z - BACK)) * 220 + np.abs(x) * 900))
    s.lay(s.of('rubber') * 0.35, (0.050, 0.046, 0.042), 0.85)
    a.bleed(s, hole, 0.04, 0.4)
    a.grime(s, 0.5)
    s.lay(step(0.30, 0.03, y) * s.noise(0.02, 311) * 0.6, (0.060, 0.052, 0.044), 0.85)
    a.dust(s, 0.25 if not WRECK else 0.9)
    lens = s.of('lens')
    s.lay(lens, (0.60, 0.62, 0.63), 0.07)
    s.high += lens * 0.0004 * np.sin(x * 2200)
