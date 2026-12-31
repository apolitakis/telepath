"""A square old saloon as a taxi, 4.7 m long, parked. Glass is dark and wet, so nothing has to be inside. See cab.md. Front toward +z, wheels on y = 0."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded, smooth

EYES = [((3.3, 1.65, 4.6), (0.0, 0.62, 0.1), 42), ((-3.4, 1.9, -4.4), (0.0, 0.62, -0.1), 42)]
BEVEL = 0.004
NEAR = 0.06
SCALE = {'under': 0.3, 'well': 0.3}
AXLES, R, ARCH = (1.40, -1.38), 0.312, 0.372
F0, F1 = -2.30, 2.30


def curve(z, keys):
    from scipy.interpolate import PchipInterpolator
    k = np.array(keys, float)
    return PchipInterpolator(k[:, 0], k[:, 1])(z)


def lower(w):
    """Everything under the windows: a skin over cross sections, with round holes for the wheels."""
    z = np.unique(np.concatenate([np.linspace(F0, F1, 170), [F0 + 0.004, F0 + 0.012, F1 - 0.004, F1 - 0.012]]))
    half = curve(z, [(-2.30, 0.735), (-2.24, 0.785), (-2.0, 0.825), (-1.2, 0.845), (0.6, 0.845), (1.7, 0.825), (2.12, 0.790), (2.25, 0.755), (2.30, 0.715)])
    top = curve(z, [(-2.30, 0.880), (-2.26, 0.925), (-2.1, 0.950), (-1.30, 0.965), (-0.9, 0.950), (0.55, 0.930), (0.85, 0.930), (1.5, 0.895), (2.10, 0.835), (2.24, 0.805), (2.30, 0.765)])
    low = curve(z, [(-2.30, 0.330), (-2.1, 0.255), (-1.7, 0.215), (1.75, 0.205), (2.15, 0.235), (2.30, 0.300)])
    rows = []
    for zz, h, t, b in zip(z, half, top, low):
        crown = 0.020 if abs(zz) > 0.9 else 0.012
        side = [(h - 0.055, b), (h - 0.020, b + 0.012), (h - 0.008, b + 0.05), *[(h - 0.004 + 0.006 * np.sin((y - b) / (0.62 - b) * np.pi), y) for y in np.linspace(b + 0.09, 0.62, 22)], (h - 0.002, 0.640), (h - 0.006, 0.652)]
        # above the crease the side leans in, then rolls over into the lid
        side += [(h - 0.008 - 0.030 * q ** 1.5, 0.660 + (t - 0.036 - 0.660) * q) for q in np.linspace(0, 1, 9)]
        a = np.linspace(0, np.pi / 2, 6)[1:]
        x0, y0 = side[-1]
        side += [(x0 - 0.036 * (1 - np.cos(q)), y0 + 0.030 * np.sin(q)) for q in a]
        x1, y1 = side[-1]
        side += [(x1 * (1 - q), y1 + crown * (1 - (1 - q) ** 2)) for q in np.linspace(0, 1, 13)[1:]]
        rows.append(np.array([(x, y, zz) for x, y in side]))
    v = np.array(rows)
    m, k = v.shape[:2]
    # the holes: points near the circle go onto it, faces inside it go away
    side = np.arange(k) < 34
    for az in AXLES:
        d = np.stack([v[..., 2] - az, v[..., 1] - R - 0.012], -1)
        l = np.linalg.norm(d, axis=-1)
        near = side & (np.abs(l - ARCH) < 0.0165)
        new = d / np.maximum(l, 1e-6)[..., None] * ARCH
        v[..., 2] = np.where(near, az + new[..., 0], v[..., 2])
        v[..., 1] = np.where(near, R + 0.012 + new[..., 1], v[..., 1])
    i, j = np.meshgrid(np.arange(m - 1), np.arange(k - 1), indexing='ij')
    a = (i * k + j).ravel()
    q = np.stack([a, a + k, a + k + 1, a + 1], 1)
    p = v.reshape(-1, 3)
    c = p[q].mean(1)
    keep = np.ones(len(q), bool)
    for az in AXLES:
        l = np.hypot(p[q][:, :, 2] - az, p[q][:, :, 1] - R - 0.012)
        keep &= ~((l.max(1) < ARCH + 0.004) & (j.ravel() < 34))
    # nothing where the cabin stands
    keep &= ~((c[:, 2] > -1.10) & (c[:, 2] < 0.62) & (np.abs(c[:, 0]) < 0.60) & (c[:, 1] > 0.8))
    q = q[keep]
    f = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
    n = smooth(p, f)
    out = p - (0, 0.55, 0)
    if (n * out * (1, 1, 0.2)).sum() < 0:
        f, n = f[:, ::-1], -n
    for s in (1, -1):
        w.add('shell', p * (s, 1, 1), n * (s, 1, 1), np.zeros((len(p), 2)), f if s > 0 else f[:, ::-1])
    # front and back ends: flat faces a little bowed
    for e, zz, way in ((m - 1, F1, 1), (0, F0, -1)):
        line = v[e]
        pts = []
        for t in np.linspace(1, -1, 33):
            u = np.abs(t)
            pts.append(np.stack([np.sign(t) * line[:, 0] * u ** 0.98 if u else 0 * line[:, 0], line[:, 1], np.full(k, zz) + way * 0.030 * (1 - u ** 2) * np.sin(np.linspace(0, np.pi, k)) ** 0.5], 1))
        g = np.array(pts)
        r, kk = g.shape[:2]
        ii, jj = np.meshgrid(np.arange(r - 1), np.arange(kk - 1), indexing='ij')
        a = (ii * kk + jj).ravel()
        f = np.concatenate([np.stack([a, a + kk, a + kk + 1], 1), np.stack([a, a + kk + 1, a + 1], 1)])
        gp = g.reshape(-1, 3)
        n = smooth(gp, f)
        if n[:, 2].sum() * way < 0:
            f, n = f[:, ::-1], -n
        w.add('shell', gp, n, np.zeros((len(gp), 2)), f)


BELT, ROOF = 0.935, 1.455


def cabin_point(u, t):
    """u goes round the car (0 at the middle of the windscreen, 0.5 at the back), t from the belt to the roof's edge."""
    zf, zr = 0.80 - 0.62 * t ** 0.95, -1.30 + 0.40 * t ** 0.9
    half = 0.772 - 0.118 * t ** 1.15
    a = u * 2 * np.pi
    p = 2 / 6.5
    s, c = np.sin(a), np.cos(a)
    x = half * np.sign(s) * np.abs(s) ** p
    zz = (zf + zr) / 2 + (zf - zr) / 2 * np.sign(c) * np.abs(c) ** p
    zz += 0.045 * (1 - (x / half) ** 2) * np.where(c > 0, 1, -0.7)
    return np.stack([x, BELT - 0.012 + (ROOF - BELT) * t, zz], -1)


def cabin(w):
    nu, nt = 200, 22
    u, t = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nt), indexing='ij')
    v = cabin_point(u, t)
    # the roof rolls in from the last ring
    ring = v[:, -1]
    mid = np.array([0, 0, ring[:, 2].mean()])
    rows = [v[:, k] for k in range(nt)]
    for q in np.linspace(0, 1, 15)[1:]:
        s = np.sin(q * np.pi / 2)
        shrink = 1 - q ** 1.6
        p = mid + (ring - mid) * [1, 0, 1] * max(shrink, 1e-3)
        p[:, 1] = ROOF - 0.012 + 0.050 * s ** 0.8
        rows.append(p)
    v = np.stack(rows, 1)
    r, k = v.shape[:2]
    i, j = np.meshgrid(np.arange(r - 1), np.arange(k - 1), indexing='ij')
    a = (i * k + j).ravel()
    f = np.concatenate([np.stack([a, a + k, a + k + 1], 1), np.stack([a, a + k + 1, a + 1], 1)])
    p = v.reshape(-1, 3)
    n = smooth(p, f)
    n[:k] = n[-k:] = (n[:k] + n[-k:]) / np.linalg.norm(n[:k] + n[-k:], axis=1)[:, None]
    if ((p - (0, 1.1, -0.25)) * n).sum() < 0:
        f, n = f[:, ::-1], -n
    w.add('cabin', p, n, np.zeros((len(p), 2)), f)


def wheel(w, x, z, s):
    with w.push(move(x, R, z) @ rot_z(-90 * s)):
        w.lathe('rubber#0f0f10', [(0.195, -0.090), (0.215, -0.094), (0.265, -0.093), (0.292, -0.082), (0.307, -0.062), (0.312, -0.040), (0.312, 0.040), (0.307, 0.062), (0.292, 0.082), (0.265, 0.093), (0.215, 0.094), (0.195, 0.090)], 72)
        for y in (-0.034, -0.012, 0.012, 0.034):
            w.lathe('black', [(0.3124, y - 0.003), (0.3127, y), (0.3124, y + 0.003)], 72)
        # steel disc with a hub cap
        w.lathe('disc', [(0.150, 0.030), (0.182, 0.042), (0.190, 0.060), (0.196, 0.088), (0.203, 0.093), (0.206, 0.090), (0.206, 0.084)][::-1], 60)
        w.lathe('chrome', [(0.151, 0.034), (0.149, 0.052), (0.138, 0.062), (0.112, 0.066), (0.070, 0.072), (0.050, 0.078), (0.030, 0.084), (0.0, 0.086)], 60)
        for k in range(10):
            with w.push(rot_y(36 * k) @ move(0.167, 0.0375, 0)):
                w.lathe('black', [(0.0115, 0.0), (0.0110, 0.0012), (0, 0.0014)], 14)


def build(w):
    lower(w)
    cabin(w)
    w.box('under', -0.72, 0.185, F0 + 0.40, 0.72, 0.26, F1 - 0.35)
    w.box('under', -0.60, 0.26, F0 + 0.1, 0.60, 0.80, F1 - 0.1)
    for z in AXLES:
        for s in (-1, 1):
            wheel(w, s * 0.745, z, s)
            # inside of the arch, and its rolled lip
            a = np.linspace(-0.25, np.pi + 0.25, 40)
            for j in range(39):
                q = [(s * x, R + 0.012 + ARCH * np.sin(b), z + ARCH * np.cos(b)) for b, x in ((a[j], 0.838), (a[j + 1], 0.838), (a[j + 1], 0.58), (a[j], 0.58))]
                w.quad('well', *(q if s < 0 else q[::-1]))
            w.tube('shell', [(s * 0.8385, R + 0.012 + ARCH * np.sin(b), z + ARCH * np.cos(b)) for b in np.linspace(-0.22, np.pi + 0.22, 48)], 0.0072, 8)
    # bumpers: rubber faced chrome bars
    for way, z in ((1, F1 + 0.055), (-1, F0 - 0.050)):
        for mat, y0, y1, out in (('chrome', 0.375, 0.500, 0.0), ('rubber#141415', 0.412, 0.463, 0.014)):
            x = np.sin(np.linspace(-np.pi / 2, np.pi / 2, 61))
            wide = 0.862
            back = np.abs(x) ** 15 * 0.20
            path = [(xx * wide, z + way * out - way * (0.030 * xx * xx + bb)) for xx, bb in zip(x, back)]
            for (xa, za), (xb, zb) in zip(path, path[1:]):
                for ya, yb, ia, ib in ((y0, y0 + 0.012, 0.016, 0.0), (y0 + 0.012, y1 - 0.012, 0.0, 0.0), (y1 - 0.012, y1, 0.0, 0.016), (y1, y1 + 0.0001, 0.016, 0.035), (y0 - 0.0001, y0, 0.035, 0.016)):
                    q = [(xa, ya, za - way * ia), (xb, ya, zb - way * ia), (xb, yb, zb - way * ib), (xa, yb, za - way * ib)]
                    w.quad(mat, *(q if way > 0 else [q[1], q[0], q[3], q[2]]))
    # face: grille of thin bars between two square lamps, turn signals at the corners
    z = F1 + 0.030
    w.box('black', -0.375, 0.590, z - 0.06, 0.375, 0.745, z + 0.004, 0.003)
    for k in range(9):
        w.box('chrome', -0.368, 0.600 + k * 0.0162, z + 0.002, 0.368, 0.6045 + k * 0.0162, z + 0.014, 0.0012)
    for x in (-0.372, 0.0, 0.372):
        w.box('chrome', x - 0.004, 0.592, z + 0.002, x + 0.004, 0.743, z + 0.016, 0.0012)
    for s in (-1, 1):
        a, b = sorted((s * 0.392, s * 0.640))
        w.box('chrome', a - 0.008, 0.588, z - 0.07, b + 0.008, 0.747, z - 0.006, 0.003)
        with w.push(move((a + b) / 2, 0.6675, z - 0.008)):
            w.extrude('lamp', rounded(b - a, 0.142, 0.014, 5), 0.0, 0.012, 0.005)
        a, b = sorted((s * 0.652, s * 0.716))
        w.box('amber', a, 0.590, z - 0.09, b, 0.745, z - 0.026, 0.006)
        # tail lamps: red, amber, white in one strip
        for x0, x1, m in ((0.690, 0.560, 'red'), (0.558, 0.478, 'amber'), (0.476, 0.410, 'lamp')):
            a, b = sorted((s * x0, s * x1))
            w.box(m, a, 0.640, F0 - 0.022, b, 0.775, F0 + 0.03, 0.005)
        # mirrors far out on the front wings, as old taxis have them
        w.tube('chrome', bend([(s * 0.700, 0.880, 1.42), (s * 0.735, 1.00, 1.43), (s * 0.80, 1.045, 1.42)], 0.03, 4), 0.0065, 10)
        with w.push(move(s * 0.822, 1.055, 1.425) @ rot_y(180 - s * 10)):
            w.extrude('black', rounded(0.150, 0.098, 0.030, 8), -0.030, 0.0, 0.010)
            w.extrude('mirror', rounded(0.136, 0.084, 0.025, 8), -0.0005, 0.0012, 0.0003)
        # door handles, side strip, sill
        for zz in (-0.30, -1.02):
            w.box('chrome', *sorted((s * 0.836, s * 0.852))[:1], 0.792, zz - 0.062, sorted((s * 0.836, s * 0.852))[1], 0.812, zz + 0.062, 0.004)
        a, b = sorted((s * 0.842, s * 0.853))
        w.box('rubber#141415', a, 0.500, -0.98, b, 0.528, 1.00, 0.003)
    # plates, wipers, aerial, the box of light on the roof
    for zz, turn, y in ((F1 + 0.074, 0, 0.437), (F0 - 0.030, 180, 0.700)):
        with w.push(move(0, y, zz) @ rot_y(turn)):
            w.box('plate', -0.165, -0.0825, 0, 0.165, 0.0825, 0.0020, 0.0005)
            for x in (-0.105, 0.105):
                with w.push(move(x, 0.060, 0.002)):
                    w.extrude('zinc', circle(0.007, 6), 0, 0.004, 0.0008)
    for x0, x1 in ((-0.52, -0.02), (0.02, 0.52)):
        w.tube('black', [(x0 + 0.02, 0.952, 0.905), (x0 + 0.10, 0.985, 0.838), ((x0 + x1) / 2, 0.990, 0.834)], 0.0050, 8)
        w.beam('black', (x0 - 0.02, 0.986, 0.812), (x1, 0.990, 0.826), 0.008, 0.016, 0.002)
    with w.push(move(0, ROOF + 0.036, -0.12)):
        w.box('black', -0.17, -0.004, -0.075, 0.17, 0.018, 0.075, 0.004)
        for x in (-1, 1):
            w.box('black', *sorted((x * 0.150, x * 0.160))[:1], -0.006, -0.060, sorted((x * 0.150, x * 0.160))[1], 0.002, 0.060)
        n = 28
        rows = []
        for k, (h, g) in enumerate(((0.017, 1.0), (0.060, 1.0), (0.110, 0.95), (0.128, 0.88), (0.134, 0.74), (0.135, 0.02))):
            rows.append(np.array([(x * g, h, y * g) for x, y in rounded(0.310, 0.120, 0.042, 6)]))
        v = np.concatenate(rows)
        n = len(rows[0])
        r, c = np.meshgrid(np.arange(len(rows) - 1), np.arange(n), indexing='ij')
        a, b = (r * n + c).ravel(), (r * n + (c + 1) % n).ravel()
        f = np.concatenate([np.stack([a, b, b + n], 1), np.stack([a, b + n, a + n], 1)])
        q = smooth(v, f)
        if ((v - (0, 0.07, 0)) * q).sum() < 0:
            f, q = f[:, ::-1], -q
        w.add('sign', v, q, np.zeros((len(v), 2)), f)
    w.tube('chrome', [(-0.655, 0.955, 0.78), (-0.72, 1.50, 0.62)], 0.0022, 6)
    w.tube('black', bend([(0.45, 0.30, F0 + 0.30), (0.45, 0.245, F0 + 0.10), (0.45, 0.235, F0 - 0.03)], 0.04, 4), 0.022, 16)


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    x, y, z = s.P.T
    shell, cab = s.of('shell'), s.of('cabin')
    yellow = np.array([0.62, 0.285, 0.012])
    paint = shell + cab
    s.lay(paint, yellow * (0.94 + 0.12 * s.noise(0.4, 1))[:, None], 0.16)
    s.high += paint * (s.noise(0.0020, 2, 2) - 0.5) * 0.000018
    # ---- windows: dark glass in rubber, cut out of the cabin's skin
    t = np.clip((y - BELT + 0.012) / (ROOF - BELT), 0, 1.2)
    zf, zr = 0.80 - 0.62 * np.clip(t, 0, 1) ** 0.95, -1.30 + 0.40 * np.clip(t, 0, 1) ** 0.9
    half = 0.772 - 0.118 * np.clip(t, 0, 1) ** 1.15
    def box(d, e, lo, hi, a0, a1, r):
        """How deep inside a rounded window, in meters. Below zero is outside."""
        qx, qy = np.abs(d - (lo + hi) / 2) - (hi - lo) / 2 + r, np.abs(e - (a0 + a1) / 2) - (a1 - a0) / 2 + r
        return r - np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) - np.minimum(np.maximum(qx, qy), 0)
    up = (y - BELT) / (ROOF - BELT)
    front, back = s.G[:, 2] > 0.45, s.G[:, 2] < -0.45
    flank = np.abs(s.G[:, 0]) > 0.70
    deep = np.full(len(y), -1.0)
    span = (ROOF - BELT) * 1.1
    deep = np.where(front, box(x / half * 0.68, up * span, -0.625, 0.625, 0.055 * span, 0.90 * span, 0.05), deep)
    deep = np.where(back, box(x / half * 0.68, up * span, -0.600, 0.600, 0.10 * span, 0.88 * span, 0.06), deep)
    along = (z - zr) / (zf - zr) * 1.62
    for lo, hi in ((0.905, 1.42), (0.345, 0.835), (0.145, 0.30)):
        deep = np.where(flank, np.maximum(deep, box(along, up * 0.52, lo, hi, 0.045, 0.455, 0.030)), deep)
    glass = cab * step(-0.001, 0.001, deep)
    seal = cab * step(-0.019, -0.017, deep) * (1 - glass)
    s.lay(seal, (0.012, 0.012, 0.012), 0.55)
    s.high += seal * 0.0025
    s.lay(glass, np.array([0.006, 0.007, 0.008]) * (0.8 + 0.5 * s.noise(0.3, 3))[:, None], 0.035)
    # what little shows inside: pale head rests
    seat = glass * flank * np.maximum(np.exp(-(((z + 0.10) / 0.085) ** 4 + ((y - 1.03) / 0.10) ** 4)), np.exp(-(((z + 0.90) / 0.085) ** 4 + ((y - 1.02) / 0.09) ** 4)))
    s.lay(seat * 0.6, (0.045, 0.044, 0.042))
    # ---- joints of doors, bonnet, boot
    def gap(d, on):
        k = paint * on * (1 - np.clip(glass + seal, 0, 1))
        s.high -= k * np.exp(-(d / 0.0024) ** 2) * 0.0035
        s.lay(k * np.exp(-(d / 0.0026) ** 2) * 0.95, (0.010, 0.009, 0.008), 0.8)
    body = (y > 0.275)
    for zz in (0.70, -0.42, -1.17):
        gap(z - zz, flank * body * (y < 0.96) * ~((zz < -1) & (y < 0.62)))
    gap(np.hypot(z + 1.38, y - 0.324) - 0.455, flank * (z > -1.17) * (z < -0.9) * (y < 0.72))
    gap(y - 0.262, flank * (z < 0.70) * (z > -0.98))
    lid = s.G[:, 1] > 0.6
    gap(z - 2.18, lid * (np.abs(x) < 0.70))
    gap(np.abs(x) - 0.715, lid * (z > 0.84) * (z < 2.18))
    gap(z - 0.86, lid * (np.abs(x) < 0.715))
    gap(np.abs(x) - 0.690, lid * (z < -1.36))
    gap(z + 1.36, lid * (np.abs(x) < 0.69))
    gap(y - 0.80, (s.G[:, 2] < -0.6) * (np.abs(x) < 0.69))
    gutter = cab * np.exp(-((y - ROOF + 0.004) / 0.006) ** 2)
    s.high += gutter * 0.004
    s.lay(gutter * 0.8, (0.45, 0.45, 0.46), 0.2, 1.0)
    # ---- a white band and the firm's name
    band = shell * flank * step(0.002, 0.0, np.abs(y - 0.718) - 0.052)
    s.lay(band, (0.60, 0.59, 0.55), 0.18)
    for sx in (-1, 1):
        s.stamp(a.label(900, 170, lambda d, w, h: write(d, '夜行交通', w / 2, 0, 150, '#20242c', middle=True, weight=800)), (sx * 0.83, 0.718, 0.14), (0, 0, -sx), (0, 1, 0), 0.50, depth=0.06, rough=0.2)
        s.stamp(a.label(500, 150, lambda d, w, h: write(d, '0417', w / 2, 0, 130, '#20242c', middle=True, weight=700)), (sx * 0.83, 0.718, -0.78), (0, 0, -sx), (0, 1, 0), 0.26, depth=0.06, rough=0.2)
    # ---- parts
    s.lay(s.of('chrome'), (0.56, 0.565, 0.58), 0.12, 1.0)
    s.lay(s.of('disc'), (0.30, 0.30, 0.31), 0.35, 0.8)
    s.lay(s.of('zinc'), (0.35, 0.35, 0.36), 0.4, 1.0)
    s.lay(s.of('black') + s.of('under') + s.of('well'), (0.010, 0.010, 0.0105), 0.7)
    s.lay(s.of('mirror'), (0.62, 0.64, 0.66), 0.03, 1.0)
    s.lay(s.of('plate'), (0.030, 0.13, 0.055), 0.32)
    for zz, way, yy in ((F1 + 0.076, 1, 0.437), (F0 - 0.032, -1, 0.700)):
        s.stamp(a.label(660, 330, lambda d, w, h: (write(d, '新月 55', w / 2, 14, 84, '#eef2ea', middle=True, weight=700), write(d, 'よ 04-17', w / 2, 128, 138, '#eef2ea', middle=True, weight=800))), (0, yy, zz), (way, 0, 0), (0, 1, 0), 0.325, depth=0.01, rough=0.3)
    ribs = np.sin(x * 2 * np.pi / 0.0075)
    lamp = s.of('lamp')
    s.lay(lamp, np.array([0.46, 0.48, 0.50]) * (0.60 + 0.25 * ribs + 0.15 * np.cos((y - 0.667) / 0.05))[:, None], 0.06)
    s.high += lamp * 0.0007 * ribs
    s.lay(s.of('red'), (0.30, 0.006, 0.010), 0.09)
    s.lay(s.of('amber'), (0.50, 0.14, 0.008), 0.09)
    s.high += (s.of('red') + s.of('amber')) * 0.0005 * np.sin(x * 2 * np.pi / 0.006) * np.sin(y * 2 * np.pi / 0.006)
    sign = s.of('sign')
    s.lay(sign, (0.75, 0.70, 0.55), 0.3)
    def box_of_light(d, w, h):
        d.rectangle((0, 0, w, h), fill=(255, 236, 190))
        write(d, '夜行', w / 2, 14, 118, '#b3261c', middle=True, weight=800)
    for way in (1, -1):
        s.stamp(a.label(420, 170, box_of_light), (0, ROOF + 0.036 + 0.070, -0.12 + way * 0.06), (way, 0, 0), (0, 1, 0), 0.31, depth=0.035, rough=0.3, glow=1.0, wear=sign)
    # ---- a year of nights: chips on the nose, road film low down, beads of rain
    a.chips(s, paint * (1 - np.clip(glass + seal + band, 0, 1)) * step(0.2, 1.6, np.abs(z)), seed=301, much=0.16, size=0.006, thick=0.00010, bare=np.array([0.20, 0.19, 0.18]))
    a.scratches(s, shell, 120, seed=305, long=0.35, depth=0.00003, color=np.array([0.66, 0.36, 0.08]), thin=0.5)
    a.grime(s, 0.35)
    film = step(0.62, 0.22, y) * (0.35 + 0.65 * s.noise(0.09, 306)) + 0.8 * step(0.62, 0.38, np.minimum(np.hypot(z - AXLES[0], y - R), np.hypot(z - AXLES[1], y - R))) * step(0.36, 0.40, np.minimum(np.hypot(z - AXLES[0], y - R), np.hypot(z - AXLES[1], y - R)))
    s.lay(np.clip(film, 0, 1) * (paint + s.of('rubber') + s.of('disc')) * 0.55, (0.050, 0.043, 0.036), 0.62, 0.0)
    cell = 0.0085
    q = s.P / cell
    i = np.floor(q)
    j = np.stack([np.modf(np.abs(np.sin((i * g).sum(1)) * 9187.3))[0] for g in ([12.9, 78.2, 37.7], [93.9, 67.3, 11.1], [45.3, 21.7, 88.8], [127.1, 311.7, 74.7])], 1)
    size = 0.12 + 0.20 * j[:, 0]
    d = np.linalg.norm(q - i - (0.3 + 0.4 * j[:, :3]), axis=1)
    bead = np.sqrt(np.clip(1 - (d / size) ** 2, 0, 1)) * (j[:, 3] < 0.34) * np.clip(paint + s.of('chrome') + sign, 0, 1) * step(0.35, 0.5, y)
    s.high += bead * size * cell * 0.55
    s.lay(step(0.05, 0.3, bead), None, 0.03)
