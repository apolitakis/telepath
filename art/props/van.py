"""A small delivery van, parked by somebody who will be right back. 1.48 x 1.95 x 3.4 m. Glass is dark and wet. Front toward +z, wheels on y = 0, origin in the middle. See van.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded, smooth

EYES = [((2.9, 1.65, 4.1), (0.0, 0.85, 0.1), 42), ((-3.0, 1.8, -3.9), (0.0, 0.85, -0.1), 42), ((1.0, 1.45, 3.1), (0.1, 0.85, 1.5), 46)]
BEVEL = 0.003
NEAR = 0.06
GLOW = 2.0
FAR = 0.12
SCALE = {'under': 0.3, 'well': 0.3, 'roof': 0.5, 'plate': 1.8, 'lamp': 1.6, 'red': 1.5, 'amber': 1.3, 'screen': 2.0, 'shell': 1.0}
AXLES, R, ARCH = (0.985, -1.115), 0.272, 0.330
CY = R + 0.016
TOP = 1.845


def line(y, keys):
    from scipy.interpolate import PchipInterpolator
    k = np.array(keys, float)
    return PchipInterpolator(k[:, 0], k[:, 1])(y)


def front(y):
    return line(y, [(0.18, 1.58), (0.26, 1.655), (0.40, 1.690), (0.56, 1.692), (0.80, 1.672), (0.96, 1.630), (1.03, 1.580), (1.12, 1.518), (1.50, 1.245), (1.74, 1.060), (1.82, 0.965), (1.845, 0.90)])


def rear(y):
    return line(y, [(0.18, -1.62), (0.26, -1.675), (0.45, -1.695), (0.95, -1.692), (1.2, -1.675), (1.72, -1.615), (1.82, -1.575), (1.845, -1.54)])


def half(y):
    return line(y, [(0.18, 0.690), (0.24, 0.716), (0.34, 0.730), (0.66, 0.7375), (1.02, 0.732), (1.14, 0.722), (1.72, 0.640), (1.82, 0.606), (1.845, 0.575)])


def ring(y, n):
    """Around the van at one height, from the middle of its back."""
    h, zf, zr = half(y), front(y), rear(y)
    rf, rb = 0.17 - 0.03 * np.clip((y - 1.0) / 0.3, 0, 1), 0.075
    pts = []
    def arc(cx, cz, r, a0, a1, k):
        return [(cx + r * np.cos(a), cz + r * np.sin(a)) for a in np.linspace(a0, a1, k)]
    a = np.pi / 2
    path = [(0, zr), *arc(h - rb, zr + rb, rb, -a, 0, 9), *arc(h - rf, zf - rf, rf, 0, a, 13), *[(-x, z) for x, z in reversed([*arc(h - rb, zr + rb, rb, -a, 0, 9), *arc(h - rf, zf - rf, rf, 0, a, 13)])], (0, zr)]
    p = np.array(path)
    # every ring is cut at the same shares, so that upright lines stay upright
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
    q = np.linspace(0, s[-1], n + 1)
    x, z = np.interp(q, s, p[:, 0]), np.interp(q, s, p[:, 1])
    e = np.clip(1 - (x / h) ** 2, 0, 1)
    z = z + np.where(z > 0.3, 0.050 * e * np.clip((z - 0.3) / 0.5, 0, 1), 0) - np.where(z < -1.3, 0.022 * e, 0)
    return np.stack([x, np.full(n + 1, y), z], 1)


def body(w):
    n = 560
    ys = np.concatenate([np.linspace(0.18, 0.70, 38), np.linspace(0.70, 1.80, 46)[1:], np.linspace(1.80, TOP, 7)[1:]])
    v = np.stack([ring(y, n) for y in ys])
    for az in AXLES:
        d = np.stack([v[..., 2] - az, v[..., 1] - CY], -1)
        l = np.linalg.norm(d, axis=-1)
        near = (np.abs(v[..., 0]) > 0.55) & (np.abs(l - ARCH) < 0.0100)
        new = d / np.maximum(l, 1e-6)[..., None] * ARCH
        v[..., 2] = np.where(near, az + new[..., 0], v[..., 2])
        v[..., 1] = np.where(near, CY + new[..., 1], v[..., 1])
    rows = [v]
    last = v[-1]
    mid = np.array([0, 0, (front(TOP) + rear(TOP)) / 2])
    cap = []
    for q in np.linspace(0, 1, 18)[1:]:
        k = max(1 - q ** 1.5, 1e-3)
        p = mid + (last - mid) * [k, 0, k]
        p[:, 1] = TOP + 0.052 * np.sin(q * np.pi / 2) ** 0.85
        cap.append(p)
    v = np.concatenate([v, np.stack(cap)])
    m, k = v.shape[:2]
    i, j = np.meshgrid(np.arange(m - 1), np.arange(k - 1), indexing='ij')
    a = (i * k + j).ravel()
    q = np.stack([a, a + 1, a + k + 1, a + k], 1)
    p = v.reshape(-1, 3)
    keep = np.ones(len(q), bool)
    for az in AXLES:
        l = np.hypot(p[q][:, :, 2] - az, p[q][:, :, 1] - CY)
        keep &= ~((l.max(1) < ARCH + 0.003) & (np.abs(p[q][:, :, 0]).min(1) > 0.5))
    roof = p[q][:, :, 1].min(1) > 1.80
    f = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
    nrm = smooth(p, f)
    nrm[::k] = nrm[k - 1::k] = (nrm[::k] + nrm[k - 1::k]) / np.linalg.norm(nrm[::k] + nrm[k - 1::k], axis=1)[:, None]
    if ((p - (0, 1.0, 0)) * nrm).sum() < 0:
        q, nrm = q[:, ::-1], -nrm
    for mat, on in (('shell', keep & ~roof), ('roof', keep & roof)):
        g = q[on]
        w.add(mat, p, nrm, np.zeros((len(p), 2)), np.concatenate([g[:, [0, 1, 2]], g[:, [0, 2, 3]]]))


def wheel(w, x, z, s, turn=0.0):
    with w.push(move(x, R, z) @ rot_y(turn) @ rot_z(-90 * s)):
        w.lathe('rubber#0f0f10', [(0.158, -0.070), (0.176, -0.074), (0.225, -0.073), (0.252, -0.064), (0.266, -0.050), (0.272, -0.034), (0.272, 0.034), (0.266, 0.050), (0.252, 0.064), (0.225, 0.073), (0.176, 0.074), (0.158, 0.070)], 72)
        for y in (-0.030, -0.010, 0.010, 0.030):
            w.lathe('black', [(0.2724, y - 0.0025), (0.2727, y), (0.2724, y + 0.0025)], 72)
        w.lathe('disc', [(0.0, 0.040), (0.040, 0.041), (0.060, 0.030), (0.110, 0.028), (0.138, 0.036), (0.146, 0.052), (0.156, 0.070), (0.164, 0.074), (0.168, 0.070)][::-1], 60)
        w.lathe('chrome', [(0.033, 0.040), (0.031, 0.056), (0.024, 0.062), (0.0, 0.064)], 30)
        for k in range(8):
            with w.push(rot_y(45 * k) @ move(0.122, 0.0312, 0)):
                w.lathe('black', [(0.013, 0.0), (0.0125, 0.0012), (0, 0.0014)], 16)
        for k in range(4):
            with w.push(rot_y(90 * k + 20) @ move(0.060, 0.030, 0)):
                w.lathe('steel', [(0.0095, 0.0), (0.0095, 0.012), (0.006, 0.015), (0, 0.0155)], 6)


def build(w):
    body(w)
    w.box('under', -0.62, 0.17, -1.60, 0.62, 0.24, 1.55)
    w.box('under', -0.45, 0.24, -1.55, 0.45, 0.60, 1.45)
    for i, z in enumerate(AXLES):
        for s in (-1, 1):
            wheel(w, s * 0.645, z, s, 9 if i == 0 else 0)
            a = np.linspace(-0.28, np.pi + 0.28, 40)
            for j in range(39):
                q = [(s * x, CY + ARCH * np.sin(b), z + ARCH * np.cos(b)) for b, x in ((a[j], 0.728), (a[j + 1], 0.728), (a[j + 1], 0.46), (a[j], 0.46))]
                w.quad('well', *(q if s < 0 else q[::-1]))
            w.tube('trim', [(s * (float(half(max(CY + ARCH * np.sin(b), 0.19))) - 0.001), CY + ARCH * np.sin(b), z + ARCH * np.cos(b)) for b in np.linspace(-0.25, np.pi + 0.25, 48)], 0.0065, 8)
    # face: two tall lamps that look worried, a slot between them, a black chin
    for s in (-1, 1):
        tall = np.array([(0.335, 0.590), (0.655, 0.610), (0.668, 0.805), (0.615, 0.850), (0.368, 0.778)]) * [s, 1]
        patch(w, 'trim', round_off(tall, 0.035), 0.008)
        c = tall.mean(0)
        patch(w, 'lamp', round_off(c + (tall - c) * 0.93, 0.03), 0.016, 0.006)
        fog = np.array([(0.41, 0.315), (0.60, 0.315), (0.60, 0.405), (0.41, 0.405)]) * [s, 1]
        patch(w, 'black', round_off(fog, 0.02), 0.022)
        patch(w, 'amber', round_off(np.array([(0.52, 0.333), (0.585, 0.333), (0.585, 0.387), (0.52, 0.387)]) * [s, 1], 0.012), 0.030, 0.004)
        patch(w, 'lamp', round_off(np.array([(0.425, 0.330), (0.505, 0.330), (0.505, 0.390), (0.425, 0.390)]) * [s, 1], 0.025), 0.030, 0.004)
        # tail lamps, low and small, as on everything that has a big door behind
        with w.push(move(s * 0.655, 0.52, float(rear(0.5)) + 0.010) @ rot_y(180 - s * 12)):
            w.extrude('trim', rounded(0.105, 0.285, 0.02, 5), -0.05, 0.010, 0.004)
            for y, h, m in ((0.072, 0.125, 'red'), (-0.032, 0.070, 'amber'), (-0.100, 0.055, 'lamp')):
                w.extrude(m, rounded(0.088, h, 0.012, 5, 0, y), 0.008, 0.020, 0.004)
        # mirrors on two arms
        for y in (1.10, 1.17):
            w.tube('black', bend([(s * 0.70, y - 0.02, 1.28), (s * 0.78, y, 1.33), (s * 0.84, y + 0.03, 1.34)], 0.03, 4), 0.0085, 10)
        with w.push(move(s * 0.855, 1.185, 1.345) @ rot_y(180 - s * 14)):
            w.extrude('black', rounded(0.135, 0.235, 0.035, 8), -0.050, 0.0, 0.014)
            w.extrude('mirror', rounded(0.118, 0.215, 0.028, 8), -0.0005, 0.0012, 0.0003)
        # handles, the rail the side door runs on, flaps behind the wheels
        for zz in (0.42, -0.02):
            x = float(half(0.98))
            a, b = sorted((s * (x - 0.004), s * (x + 0.020)))
            w.box('black', a, 0.955, zz - 0.055, b, 0.985, zz + 0.055, 0.006)
        x = float(half(1.06))
        a, b = sorted((s * (x - 0.004), s * (x + 0.006)))
        w.box('trim', a, 1.052, -1.50, b, 1.072, -0.62, 0.002)
        a, b = sorted((s * 0.560, s * 0.725))
        for zz in AXLES:
            w.box('rubber#121213', a, 0.085, zz - ARCH - 0.035, b, 0.30, zz - ARCH - 0.028, 0.002)
        # gutters along the roof, with four feet of a rack
        w.tube('trim', [(s * (float(half(1.79)) + 0.003), 1.79, z) for z in np.linspace(-1.50, 0.92, 24)], 0.0055, 6)
        for z in (-1.30, -0.45, 0.45):
            w.box('steel', *sorted((s * 0.60, s * 0.635))[:1], 1.79, z - 0.025, sorted((s * 0.60, s * 0.635))[1], 1.955, z + 0.025, 0.003)
        w.tube('steel', bend([(s * 0.615, 1.955, -1.42), (s * 0.615, 1.955, 0.60), (s * 0.57, 1.955, 0.66)], 0.03, 4), 0.014, 12)
    for z in (-1.30, -0.87, -0.45, 0.0, 0.45):
        w.tube('steel', [(-0.615, 1.955, z), (0.615, 1.955, z)], 0.011, 10)
    # what rides up there: a folded hand truck and a tarpaulin roll under two belts
    w.tube('tarp#2b4a63', [(0.18, 2.045, z) for z in np.linspace(-1.25, 0.35, 30)], 0.078 + 0.006 * np.sin(np.linspace(0, 40, 30)), 18)
    for z in (-0.95, -0.05):
        w.tube('strap', [(0.18 + 0.086 * np.cos(t), 2.045 + 0.086 * np.sin(t), z) for t in np.linspace(-0.6, np.pi + 0.6, 20)], 0.006, 6)
    for x in (-0.42, -0.12):
        w.tube('cart', bend([(x, 1.985, -1.15), (x, 1.985, 0.05), (x + 0.15 * (1 if x < -0.2 else -1), 1.985, 0.10)], 0.06, 5), 0.013, 10)
    for z in (-0.95, -0.55, -0.15):
        w.tube('cart', [(-0.42, 1.985, z), (-0.12, 1.985, z)], 0.009, 8)
    w.box('cart', -0.46, 1.978, -1.24, -0.08, 1.984, -1.13, 0.001)
    for x in (-0.46, -0.08):
        with w.push(move(x, 2.02, -1.10) @ rot_z(90)):
            w.lathe('rubber#151516', [(0.02, -0.018), (0.066, -0.020), (0.074, -0.012), (0.074, 0.012), (0.066, 0.020), (0.02, 0.018)], 30)
    # chin and heel
    for way, f in ((1, front), (-1, rear)):
        for y0, y1, out, mat in ((0.215, 0.455, 0.012, 'trim'),):
            xs = np.linspace(-0.66, 0.66, 45)
            def edge(x, y, o):
                z = float(f(y))
                e = 1 - (x / float(half(y))) ** 2
                r = 0.17 if way > 0 else 0.075
                c = max(abs(x) - (float(half(y)) - r), 0)
                return (x, y, z + way * ((0.050 if way > 0 else 0.022) * e + o) - way * (r - np.sqrt(max(r * r - c * c, 0))))
            rows = [[edge(x, y, o) for x in xs] for y, o in ((y0, 0), (y0 + 0.02, out), ((y0 + y1) / 2, out + 0.006), (y1 - 0.02, out), (y1, 0))]
            v = np.array(rows)
            r, c = v.shape[:2]
            i, j = np.meshgrid(np.arange(r - 1), np.arange(c - 1), indexing='ij')
            a = (i * c + j).ravel()
            g = np.concatenate([np.stack([a, a + 1, a + c + 1], 1), np.stack([a, a + c + 1, a + c], 1)])
            p = v.reshape(-1, 3)
            n = smooth(p, g)
            if n[:, 2].sum() * way < 0:
                g, n = g[:, ::-1], -n
            w.add(mat, p, n, np.zeros((len(p), 2)), g)
    w.box('black', -0.30, 0.255, 1.70, 0.30, 0.345, 1.762, 0.004)
    for k in range(5):
        w.box('trim', -0.295, 0.262 + k * 0.018, 1.755, 0.295, 0.268 + k * 0.018, 1.768, 0.002)
    patch(w, 'black', round_off(np.array([(-0.31, 0.650), (0.31, 0.650), (0.33, 0.725), (-0.33, 0.725)]), 0.02), 0.006)
    for y in (0.668, 0.686, 0.704):
        w.tube('chrome', [(x, y, skin(x, y) + 0.011) for x in np.linspace(-0.30, 0.30, 15)], 0.0032, 6)
    for zz, turn, y in ((1.768, 0, 0.415), (float(rear(0.62)) - 0.026, 180, 0.66)):
        with w.push(move(0, y, zz) @ rot_y(turn)):
            w.box('plate', -0.165, -0.0825, 0, 0.165, 0.0825, 0.0020, 0.0005)
            for x in (-0.105, 0.105):
                with w.push(move(x, 0.060, 0.002)):
                    w.extrude('steel', circle(0.007, 6), 0, 0.004, 0.0008)
    w.box('black', -0.20, 0.755, float(rear(0.77)) - 0.045, 0.20, 0.790, float(rear(0.77)) - 0.018, 0.005)
    # wipers, aerial, a lamp on the tailgate, the exhaust
    for x0, x1 in ((-0.56, -0.06), (0.02, 0.52)):
        xm = (x0 + x1) / 2 + 0.03
        w.tube('black', [(x1 - 0.06, 1.035, skin(x1 - 0.06, 1.035) + 0.012), (xm + 0.08, 1.07, skin(xm, 1.07) + 0.020), (xm, 1.098, skin(xm, 1.098) + 0.014)], 0.0050, 8)
        w.tube('black', [(x, 1.112 - 0.022 * (x - x0) / (x1 - x0), skin(x, 1.112 - 0.022 * (x - x0) / (x1 - x0)) + 0.008) for x in np.linspace(x0, x1, 14)], 0.0055, 6)
    w.tube('black', [(-0.52, 1.86, 0.86), (-0.56, 2.28, 0.55)], 0.0025, 6)
    w.tube('steel', bend([(-0.40, 0.27, -1.3), (-0.40, 0.215, -1.6), (-0.40, 0.205, -1.74)], 0.04, 4), 0.020, 16)


def skin(x, y):
    """Where the front is, for what sits on it."""
    h = float(half(y))
    c = max(abs(x) - (h - 0.17), 0)
    return float(front(y)) + 0.050 * max(1 - (x / h) ** 2, 0) - (0.17 - np.sqrt(max(0.17 ** 2 - c * c, 0)))


def patch(w, mat, o, out, belly=0.0):
    """An outline laid on the front and pulled out of it, with a rim around."""
    o = np.asarray(o, float)
    area = (o[:, 0] * np.roll(o[:, 1], -1) - np.roll(o[:, 0], -1) * o[:, 1]).sum()
    o = o if area > 0 else o[::-1]
    c, k = o.mean(0), len(o)
    rows = []
    for share, up in ((1.0, -0.03), (1.0, out * 0.6), (0.985, out), (0.85, out + belly * 0.5), (0.6, out + belly), (0.3, out + belly * 1.1), (0.002, out + belly * 1.1)):
        q = c + (o - c) * share
        rows.append([(a, b, skin(a, b) + up) for a, b in q])
    v = np.array(rows).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(len(rows) - 1), np.arange(k), indexing='ij')
    a, b = (i * k + j).ravel(), (i * k + (j + 1) % k).ravel()
    f = np.concatenate([np.stack([a, b, b + k], 1), np.stack([a, b + k, a + k], 1)])
    w.add(mat, v, smooth(v, f), np.zeros((len(v), 2)), f)


def round_off(o, r, k=5):
    """Cuts the corners of an outline round."""
    out = []
    n = len(o)
    for i in range(n):
        a, b, c = o[i - 1], o[i], o[(i + 1) % n]
        u, v = (a - b) / np.linalg.norm(a - b), (c - b) / np.linalg.norm(c - b)
        for t in np.linspace(0, 1, k):
            out.append(b + u * r * (1 - t) ** 2 + v * r * t ** 2)
    return np.array(out)


TEAL, CREAM, ORANGE = (0.010, 0.16, 0.17), (0.56, 0.53, 0.45), (0.72, 0.19, 0.02)


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    x, y, z = s.P.T
    paint = s.of('shell') + s.of('roof')
    s.lay(paint, np.array(CREAM) * (0.94 + 0.12 * s.noise(0.4, 1))[:, None], 0.24)
    s.high += paint * (s.noise(0.0020, 2, 2) - 0.5) * 0.00002
    fwd, back, flank = s.G[:, 2] > 0.42, s.G[:, 2] < -0.55, np.abs(s.G[:, 0]) > 0.72
    def box(d, e, lo, hi, a0, a1, r):
        qx, qy = np.abs(d - (lo + hi) / 2) - (hi - lo) / 2 + r, np.abs(e - (a0 + a1) / 2) - (a1 - a0) / 2 + r
        return r - np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) - np.minimum(np.maximum(qx, qy), 0)
    # ---- the firm: a teal belly, an orange line that climbs toward the back, a gull
    climb = 0.72 + 0.16 * step(0.9, -1.6, z)
    side = np.where(fwd | back, 0.0, 1.0)
    s.lay(s.of('shell') * step(0.0015, -0.0015, y - climb), TEAL, 0.22)
    s.lay(s.of('shell') * step(0.0015, -0.0015, np.abs(y - climb - 0.032) - 0.016), ORANGE, 0.22)
    # ---- windows
    deep = np.full(len(y), -1.0)
    h = half(np.clip(y, 0.2, 1.84))
    deep = np.where(fwd & (y > 0.98), box(x, y, -(h - 0.065), h - 0.065, 1.075, 1.755, 0.07), deep)
    deep = np.where(back, box(x, y, -(h - 0.085), h - 0.085, 1.13, 1.665, 0.06), deep)
    slope = 1.245 + (1.50 - y) * 0.70
    for lo, hi in ((0.52, None), (-0.52, 0.40), (-1.50, -0.64)):
        top = np.minimum(1.20, slope - 0.22) if hi is None else hi
        deep = np.where(flank, np.maximum(deep, box(z, y, lo, top, 1.12, 1.665, 0.045)), deep)
    glass = s.of('shell') * step(-0.001, 0.001, deep)
    seal = s.of('shell') * step(-0.022, -0.020, deep) * (1 - glass)
    s.lay(seal, (0.012, 0.012, 0.012), 0.55)
    s.high += seal * 0.0022
    s.lay(glass, np.array([0.006, 0.0075, 0.008]) * (0.8 + 0.5 * s.noise(0.3, 3))[:, None], 0.035)
    # what shows inside: two head rests, and parcels up to the roof behind them
    seat = glass * flank * np.exp(-(((z - 0.72) / 0.08) ** 4 + ((y - 1.28) / 0.11) ** 4))
    s.lay(seat * 0.6, (0.040, 0.040, 0.040))
    rng = np.random.default_rng(6)
    for lo, hi, on in ((-0.50, 0.30, flank), (-1.48, -0.66, flank)):
        yy = 1.13
        for r_ in range(3):
            hh = rng.uniform(0.11, 0.19)
            zz = lo
            while zz < hi:
                ww = rng.uniform(0.16, 0.34)
                m = glass * on * step(0.0, 0.006, box(z, y, zz + 0.006, min(zz + ww, hi) - 0.006, yy + 0.004, yy + hh - 0.004, 0.006)) * (rng.uniform() < 0.82)
                tone = rng.uniform(0.5, 1.1)
                s.lay(m * 0.85, np.array((0.075, 0.047, 0.026)) * tone)
                s.lay(m * 0.7 * (np.abs(y - yy - hh / 2) < 0.011), np.array((0.12, 0.085, 0.05)) * tone)
                zz += ww
            yy += hh
    # ---- joints
    shut = 1 - np.clip(glass + seal, 0, 1)
    def gap(d, on):
        k = s.of('shell') * on * shut
        s.high -= k * np.exp(-(d / 0.0024) ** 2) * 0.0035
        s.lay(k * np.exp(-(d / 0.0026) ** 2) * 0.95, (0.010, 0.009, 0.008), 0.8)
    low = y > 0.285
    for zz in (0.455, -0.565):
        gap(z - zz, flank * low * (y < 1.745))
    gap(z - np.minimum(1.285, slope - 0.10), flank * (y > 0.70) * (y < 1.745))
    gap(np.hypot(z - AXLES[0], y - CY) - 0.395, flank * (z < 1.28) * (z > 0.455) * (y < 0.73))
    gap(y - 0.285, flank * (z < 0.455) * (z > -0.565))
    gap(y - 1.745, flank * (z < 1.05) * (z > -0.565))
    gap(y - 0.60, back * (np.abs(x) < h - 0.10))
    gap(np.abs(x) - (h - 0.045), back * (y > 0.60))
    gap(y - 0.985, fwd * (np.abs(x) < 0.60))
    gap(np.abs(x) - 0.60, fwd * (y > 0.86) * (y < 0.985))
    gap(box(z, y, -1.30, -1.13, 0.80, 0.97, 0.02), flank * (x > 0))
    # pressed fields in the sides, so that the sheet doesn't drum
    for lo, hi in ((-0.50, 0.39), (-1.46, -0.68)):
        f = box(z, y, lo, hi, 0.63, 0.93, 0.05) * flank
        s.high -= s.of('shell') * step(0.0, 0.012, f) * flank * (z < hi) * (z > lo) * 0.0025
    for k in range(7):
        s.high += s.of('roof') * np.exp(-((x - (k - 3) * 0.15) / 0.014) ** 2) * 0.005 * (np.abs(z) < 1.35)
    # ---- names
    def gull(d, x0, y0, r, ink):
        d.line([(x0 - r, y0 - r * 0.25), (x0 - r * 0.55, y0 - r * 0.50), (x0 - r * 0.12, y0 - r * 0.02), (x0, y0 + r * 0.10), (x0 + r * 0.12, y0 - r * 0.02), (x0 + r * 0.55, y0 - r * 0.50), (x0 + r, y0 - r * 0.25)], ink, int(r * 0.20), joint='curve')
        d.polygon([(x0 - r * 0.20, y0 - r * 0.02), (x0 + r * 0.20, y0 - r * 0.02), (x0, y0 + r * 0.42)], ink)
    def name(d, w, h):
        gull(d, 150, 130, 130, '#0d6d70')
        write(d, 'カモメ運送', 320, 20, 190, '#0d6d70', 'dela-gothic-one', 400)
    def small(d, w, h):
        write(d, 'すぐ届く。すぐ忘れる。', w / 2, 0, 84, '#f0ead8', 'mochiy-pop-one', 400, middle=True)
        write(d, '0120-000-714', w / 2, 112, 116, '#f0ead8', 'bebas-neue', 400, middle=True, gap=1.05)
    for sx in (-1, 1):
        s.stamp(a.label(1320, 260, name), (sx * 0.735, 0.985, -0.06 if sx > 0 else -0.06), (0, 0, -sx), (0, 1, 0), 0.72, depth=0.07, rough=0.22, wear=shut)
        s.stamp(a.label(960, 240, small), (sx * 0.735, 0.545, -0.06), (0, 0, -sx), (0, 1, 0), 0.60, depth=0.07, rough=0.22)
        s.stamp(a.label(300, 120, lambda d, w, h: write(d, '港 417', w / 2, 0, 100, '#20242c', weight=800, middle=True)), (sx * 0.735, 1.02, 0.62), (0, 0, -sx), (0, 1, 0), 0.14, depth=0.07, rough=0.3)
    s.stamp(a.label(1320, 260, name), (0, 0.895, 1.66), (1, 0, 0), (0, 1, 0), 0.50, depth=0.12, rough=0.22)
    s.stamp(a.label(1320, 260, name), (0, 1.0, -1.70), (-1, 0, 0), (0, 1, 0), 0.62, depth=0.07, rough=0.22, wear=shut)
    s.stamp(a.label(620, 130, lambda d, w, h: write(d, '急いでいません', w / 2, 10, 84, '#ffffff', 'mochiy-pop-one', 400, middle=True), '#c3481c', 14), (0.36, 0.515, -1.70), (-1, 0, 0), (0, 1, 0), 0.24, depth=0.07, rough=0.4)
    # somebody has written in the dirt of the back window
    # a phone on the dashboard still shows the next address
    s.stamp(a.label(150, 260, lambda d, w, h: (d.rounded_rectangle((0, 0, w - 1, h - 1), 16, '#d8f0ff'), d.rectangle((14, 30, w - 15, 150), '#7fb8a0'), d.line((30, 140, 70, 90, 120, 60), '#e0461c', 10), write(d, '次 7F', w / 2, 170, 52, '#16202a', weight=800, middle=True))), (0.20, 1.155, 1.55), (1, 0, 0), (0, 1, 0), 0.062, depth=0.12, rough=0.05, glow=0.35, wear=glass * fwd)
    # ---- parts
    s.lay(s.of('chrome'), (0.56, 0.565, 0.58), 0.12, 1.0)
    s.lay(s.of('disc'), (0.40, 0.40, 0.41), 0.34, 0.6)
    s.lay(s.of('black') + s.of('under') + s.of('well'), (0.010, 0.010, 0.0105), 0.7)
    trim = s.of('trim')
    s.lay(trim, (0.020, 0.021, 0.022), 0.62)
    s.high += trim * (s.noise(0.0012, 8, 2) - 0.5) * 0.00008
    s.lay(s.of('mirror'), (0.62, 0.64, 0.66), 0.03, 1.0)
    s.lay(s.of('cart'), (0.45, 0.10, 0.02), 0.4)
    s.lay(s.of('strap'), (0.55, 0.30, 0.02), 0.8)
    tarp = s.of('tarp')
    s.lay(tarp, a.tints(s), 0.55)
    s.high += tarp * (s.noise(0.05, 12, 3, stretch=(1, 1, 4)) - 0.5) * 0.010
    s.lay(s.of('plate'), (0.012, 0.012, 0.013), 0.32)
    for zz, way, yy in ((1.770, 1, 0.415), (float(rear(0.62)) - 0.028, -1, 0.66)):
        s.stamp(a.label(660, 330, lambda d, w, h: (write(d, '新月 480', w / 2, 14, 84, '#f2c21a', middle=True, weight=700), write(d, 'か 41-70', w / 2, 128, 138, '#f2c21a', middle=True, weight=800))), (0, yy, zz), (way, 0, 0), (0, 1, 0), 0.325, depth=0.01, rough=0.3)
    lamp = s.of('lamp')
    u, v = np.abs(x) - 0.515, y - 0.715
    bowl = np.hypot(u, v)
    s.lay(lamp, np.array([0.40, 0.42, 0.44]) * (0.35 + 0.5 * step(0.085, 0.080, bowl) + 0.25 * np.cos(bowl * 260) * (bowl < 0.08) + 0.2 * np.sin(x * 2 * np.pi / 0.010))[:, None], 0.05)
    s.lay(lamp * np.exp(-((bowl - 0.085) / 0.004) ** 2), (0.02, 0.02, 0.02), 0.2)
    s.lay(s.of('red'), (0.30, 0.006, 0.010), 0.09)
    s.lay(s.of('amber'), (0.50, 0.14, 0.008), 0.09)
    s.high += (s.of('red') + s.of('amber')) * 0.0005 * np.sin(x * 2 * np.pi / 0.006) * np.sin(y * 2 * np.pi / 0.006)
    # ---- years of parcels: dents, chips, rust over the wheels, road film, rain
    for px, py, pz, r_, d_ in ((0.73, 0.52, -0.92 + 0.3, 0.09, 0.006), (-0.73, 0.60, 0.10, 0.12, 0.007), (0.45, 0.50, -1.70, 0.10, 0.006), (-0.73, 0.86, -1.35, 0.07, 0.004)):
        s.high -= s.near((px, py, pz), r_) * d_ * s.of('shell')
    body_ = paint * shut
    hole = a.chips(s, body_, seed=301, much=0.34, size=0.010, thick=0.00012)
    arch = np.minimum(np.hypot(z - AXLES[0], y - CY), np.hypot(z - AXLES[1], y - CY))
    rot = step(0.60, 0.70, 0.5 * step(ARCH + 0.05, ARCH + 0.005, arch) + 0.35 * step(0.40, 0.24, y) + 0.6 * s.noise(0.03, 313)) * body_
    a.rust(s, rot, 314)
    a.bleed(s, (hole + rot) * (1 - glass), 0.10, 0.6)
    a.scratches(s, s.of('shell') * shut, 200, seed=305, long=0.30, depth=0.00003, color=np.array([0.5, 0.48, 0.44]), thin=0.6)
    a.grime(s, 0.6 * (1 - 0.9 * np.clip(glass, 0, 1)))
    a.dust(s, 0.5)
    film = step(0.75, 0.20, y) * (0.35 + 0.65 * s.noise(0.09, 306)) + 0.8 * step(0.60, 0.34, arch) * step(0.33, 0.36, arch) + 0.55 * back * step(1.5, 0.5, y)
    s.lay(np.clip(film, 0, 1) * (paint + s.of('rubber') + s.of('disc') + trim) * (1 - 0.6 * glass) * 0.60, (0.050, 0.043, 0.036), 0.62, 0.0)
    wipe = glass * back
    s.lay(wipe * 0.25 * s.noise(0.05, 320), (0.06, 0.052, 0.044), 0.6)
    s.stamp(a.label(700, 220, lambda d, w, h: write(d, 'あらって', w / 2, 20, 150, '#08090a', 'yuji-mai', 400, middle=True)), (-0.22, 1.30, -1.66), (-0.99, 0.10, 0), (0.10, 0.99, 0), 0.34, depth=0.09, rough=0.08, wear=wipe * 0.9)
    cell = 0.0085
    q = s.P / cell
    i = np.floor(q)
    j = np.stack([np.modf(np.abs(np.sin((i * g).sum(1)) * 9187.3))[0] for g in ([12.9, 78.2, 37.7], [93.9, 67.3, 11.1], [45.3, 21.7, 88.8], [127.1, 311.7, 74.7])], 1)
    size = 0.12 + 0.20 * j[:, 0]
    d = np.linalg.norm(q - i - (0.3 + 0.4 * j[:, :3]), axis=1)
    bead = np.sqrt(np.clip(1 - (d / size) ** 2, 0, 1)) * (j[:, 3] < 0.34) * np.clip(paint + s.of('chrome'), 0, 1) * step(0.35, 0.5, y)
    s.high += bead * size * cell * 0.55
    s.lay(step(0.05, 0.3, bead), None, 0.03)
