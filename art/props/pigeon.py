"""A street pigeon that stands with its wings folded. 33 cm long, 21 cm high. Looks toward -z, its feet at the origin. See pigeon.md."""
import numpy as np
from kit import ball, smooth, unit

EYES = [((-0.42, 0.24, -0.34), (0, 0.11, 0.0), 62), ((0.02, 0.20, -0.52), (0, 0.13, 0), 70), ((0.34, 0.42, 0.26), (0, 0.11, 0.02), 62)]
BEVEL, NEAR, GLOW, FAR, OFF = 0.0006, 0.012, 1.0, 0.22, 0.03
SCALE = {'body': 1.0, 'eye': 2.4, 'beak': 1.6, 'leg': 0.9, 'quill': 1.0, 'wing': 1.1}

#        z      y      across  high
STAND = [(0.100, 0.083, 0.010, 0.008), (0.078, 0.088, 0.026, 0.019), (0.045, 0.095, 0.045, 0.036), (0.008, 0.103, 0.057, 0.050), (-0.028, 0.114, 0.057, 0.056),
         (-0.056, 0.132, 0.047, 0.049), (-0.073, 0.154, 0.032, 0.036), (-0.080, 0.174, 0.0225, 0.0265), (-0.084, 0.190, 0.0195, 0.0225), (-0.090, 0.203, 0.0195, 0.0195),
         (-0.100, 0.207, 0.0165, 0.0165), (-0.110, 0.204, 0.0105, 0.0115), (-0.116, 0.201, 0.006, 0.0065)]


def loft(w, mat, rings, sides=28, fine=5):
    """A body: ovals along a line, smooth between them."""
    r = np.array(rings, float)
    t = np.linspace(0, len(r) - 1, (len(r) - 1) * fine + 1)
    k = np.clip(t.astype(int), 0, len(r) - 2)
    u = (t - k)[:, None]
    at = lambda i: r[np.clip(i, 0, len(r) - 1)]
    a, b, c, d = at(k - 1), at(k), at(k + 1), at(k + 2)
    p = 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u ** 2 + (3 * b - a - 3 * c + d) * u ** 3)
    z, y, rx, ry = p.T
    way = unit(np.stack([0 * z, np.gradient(y), np.gradient(z)], 1))
    up = np.stack([0 * z, -way[:, 2], way[:, 1]], 1) * np.where(way[:, 2] < 0, 1, -1)[:, None]
    q = np.linspace(0, 2 * np.pi, sides, endpoint=False)
    v = np.stack([0 * z, y, z], 1)[:, None] + np.cos(q)[None, :, None] * rx[:, None, None] * np.array([1.0, 0, 0]) + np.sin(q)[None, :, None] * ry[:, None, None] * up[:, None]
    n = len(p)
    v = np.concatenate([v.reshape(-1, 3), [[0, y[0], z[0]], [0, y[-1], z[-1]]]])
    f = []
    for i in range(n - 1):
        for j in range(sides):
            j2 = (j + 1) % sides
            f += [(i * sides + j, i * sides + j2, (i + 1) * sides + j2), (i * sides + j, (i + 1) * sides + j2, (i + 1) * sides + j)]
    for j in range(sides):
        j2 = (j + 1) % sides
        f += [(n * sides, j2, j), (n * sides + 1, (n - 1) * sides + j, (n - 1) * sides + j2)]
    f = np.array(f)
    # outside is away from the line
    m = v[f].mean(1)
    line = np.stack([0 * m[:, 0], np.interp(m[:, 2], z[::-1], y[::-1]), m[:, 2]], 1)
    if np.einsum('ij,ij->i', np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), m - line).sum() < 0:
        f = f[:, ::-1]
    w.add(mat, v, smooth(v, f), np.zeros((len(v), 2)), f)


def feather(w, mat, root, tip, up, wide, curl=0.0, blunt=0.55):
    """One long feather, a thin vane that narrows at its root, with a quill along it. Both sides are there."""
    root, tip = np.array(root, float), np.array(tip, float)
    way = tip - root
    up = unit(np.array(up, float) - unit(way) * (np.array(up, float) @ unit(way)))
    side = np.cross(unit(way), up)
    long = np.linalg.norm(way)
    def shape(p, s, t):
        half = wide * (0.30 + 0.70 * np.clip(t / 0.35, 0, 1) ** 0.7) * np.sqrt(np.clip((1 - t) / (1 - blunt), 0, 1) * np.clip(2 - (1 - t) / (1 - blunt), 0, 1) if blunt < 1 else 1)
        half = np.where(t < blunt, wide * (0.30 + 0.70 * np.clip(t / 0.35, 0, 1) ** 0.7), half)
        x = (s - 0.42) * 2 * half
        return root + t[:, None] * way + x[:, None] * side + (up[None] * (curl * long * t ** 2 - 0.10 * np.abs(x) - 0.25 * np.abs(s - 0.42) * wide * 0.3)[:, None])
    thick = 0.0009
    for sign in (1, -1):
        a, b, d = (0, 0, 0), (1, 0, 0), (0, 1, 0)
        k = len(w.parts.get(mat, []))
        w.grid(mat, a, b, d, 4, 9, bend=lambda p, s, t: shape(p, s, t) + up * thick * sign / 2)
        v, n, uv, f = w.parts[mat][k]
        if (n.mean(0) @ up) * sign < 0:
            w.parts[mat][k] = (v, -n, uv, np.asarray(f)[:, ::-1])


def face(w, y, z):
    """Beak, eyes and the white bump, for a head whose front is at y, z."""
    w.tube('beak#2c2628', [(0, y + 0.001, z + 0.004), (0, y - 0.002, z - 0.008), (0, y - 0.006, z - 0.017)], 0.0050, 12, taper=[1.0, 0.78, 0.30])
    for s in (-1, 1):
        ball(w, 'beak#e4ded6', 0.0040, (s * 0.0022, y + 0.0040, z - 0.0015), 10, (0.9, 0.75, 1.3))
        ball(w, 'eye#d8601c', 0.0050, (s * 0.0158, y + 0.0045, z + 0.0155), 14, (0.55, 1, 1))
        ball(w, 'eye#050505', 0.0028, (s * 0.0172, y + 0.0045, z + 0.0153), 10, (0.6, 1, 1))


def build(w):
    loft(w, 'body#7d858f', STAND)
    face(w, 0.201, -0.115)
    for s in (-1, 1):
        # thigh, shank, three toes ahead and one behind
        ball(w, 'body#7d858f', 0.022, (s * 0.023, 0.070, 0.008), 16, (0.72, 1.15, 0.95))
        w.tube('body#7d858f', [(s * 0.0235, 0.062, 0.009), (s * 0.024, 0.050, 0.0095), (s * 0.0245, 0.043, 0.0085)], 0.0125, 14, taper=[1.1, 0.72, 0.34])
        w.tube('leg#b4483c', [(s * 0.024, 0.052, 0.010), (s * 0.025, 0.030, 0.006), (s * 0.026, 0.007, -0.002)], 0.0036, 10, taper=[1.15, 0.9, 1.1])
        for a, long in ((-34, 0.026), (0, 0.032), (30, 0.027), (176, 0.017)):
            c, d = np.sin(np.radians(a)), -np.cos(np.radians(a))
            x, z = s * 0.026, -0.002
            w.tube('leg#b4483c', [(x, 0.0065, z), (x + c * long * 0.5, 0.0048, z + d * long * 0.5), (x + c * long, 0.0030, z + d * long)], 0.0030, 8, taper=[1.0, 0.85, 0.55])
            w.tube('leg#2a2220', [(x + c * long, 0.0032, z + d * long), (x + c * (long + 0.005), 0.0010, z + d * (long + 0.005))], 0.0015, 6, taper=[1.0, 0.3])
        # the folded wing: a shell over the side, and long feathers that come out under it and cross over the tail
        def shell(p, u, t, s=s):
            a = np.radians(-38 + (70 + 52 * np.clip(t / 0.40, 0, 1) ** 0.8) * u)
            z = -0.050 + 0.135 * t + 0.030 * np.clip(u - 0.5, 0, 1) * (1 - t) ** 2
            line = np.array(STAND)[::-1]
            y0, rx, ry = (np.interp(z, line[:, 0], line[:, k]) for k in (1, 2, 3))
            lift = 1.06 + 0.05 * np.sin(np.pi * np.clip(t, 0, 1))
            edge = np.clip(np.minimum(u, 1 - u) / 0.16, 0, 1) * np.clip(t / 0.10, 0, 1)
            x = np.maximum(rx, 0.030 - 0.018 * t) * np.cos(a) * (lift - 0.17 * (1 - edge))
            return np.stack([s * x, y0 + 0.004 + ry * np.sin(a) * (lift - 0.20 * (1 - edge)) * (1 - 0.20 * t) - 0.004 * t, z], 1)
        a, b = ((1, 0, 0), (0, 1, 0)) if s > 0 else ((0, 1, 0), (1, 0, 0))
        w.grid('wing#868e98', (0, 0, 0), a, b, 20, 22, bend=(lambda p, u, t, g=shell: g(p, u, t)) if s > 0 else (lambda p, u, t, g=shell: g(p, t, u)))
        for k in range(8):
            q = k / 7
            feather(w, 'quill#5b626b', (s * (0.046 - 0.010 * q), 0.106 - 0.018 * q, 0.030 - 0.004 * q), (s * (0.030 - 0.022 * q), 0.100 - 0.010 * q, 0.098 + 0.044 * q), (s * 0.85, 0.55, 0), 0.0085, 0.02)
    for k in range(7):
        x = (k - 3) / 3
        feather(w, 'tail#737b85', (x * 0.010, 0.0865 - 0.0012 * abs(k - 3), 0.070), (x * 0.026, 0.076 - 0.0015 * abs(k - 3), 0.178 - 0.006 * abs(x)), (0, 1, 0.1), 0.0095, -0.02, 0.8)


def coat(s, folded):
    """Feathers: soft waves over the body, the shimmer of the neck, bars and bands."""
    import wear as a
    from wear import step
    from stuff import linear
    a.basics(s, 0.7)
    x, y, z = s.P[:, 0], s.P[:, 1], s.P[:, 2]
    body, wing, quill, tail = (s.of(k) for k in ('body', 'wing', 'quill', 'tail'))
    soft = np.clip(body + wing + quill + tail, 0, 1)
    col = lambda h: np.array(linear(h))
    s.lay(soft, a.tints(s), 0.72)
    # Small feathers lie over each other like tiles, back from the head.
    size = np.where(wing > 0, 0.0105, 0.0066)
    row = (z if folded else z) / size
    across = (np.arctan2(x, y - (0.10 if folded else 0.0)) * 0.055 if folded else x) / size + 0.5 * (np.floor(row) % 2)
    tile = (row % 1) - 0.42 * (2 * (across % 1) - 1) ** 2
    edge = step(0.20, 0.02, np.abs(tile - 0.55))
    small = np.clip(body + wing, 0, 1)
    some = 0.07 * body + 0.34 * wing
    s.color = s.color * (1 - some * edge)[:, None] * (1 + 0.5 * some * (tile - 0.3))[:, None] * (1 + 0.16 * small * (s.noise(0.004, 21, 3) - 0.5))[:, None]
    # Along every long feather runs a quill, and its vane has fine lines.
    barbs = s.noise(0.0012, 7, stretch=(1, 1, 5) if folded else (1, 1, 1))
    s.color = s.color * (1 - 0.25 * (barbs - 0.5) * np.clip(quill + tail, 0, 1))[:, None]
    if folded:
        rag = y + 0.014 * (s.noise(0.012, 31, 3) - 0.5)
        neck = body * step(0.122, 0.146, rag) * step(0.196, 0.182, rag) * step(-0.018, -0.046, z + 0.35 * (rag - y))
        head = body * step(0.184, 0.196, y)
        belly = body * step(0.100, 0.072, y)
        rump = body * step(0.058, 0.074, z) * step(0.086, 0.094, y)
    else:
        neck = body * step(-0.062, -0.078, z) * step(-0.118, -0.106, z)
        head = body * step(-0.106, -0.118, z)
        belly = body * step(-0.004, -0.028, y)
        rump = body * step(0.040, 0.056, z) * step(0.0, 0.010, y)
    shine = s.noise(0.016, 11, 3)
    s.lay(head, col('4b535e'), 0.66)
    s.lay(neck, col('2f6b55') * (0.5 + 0.7 * shine[:, None]) + col('6a3f74') * np.clip(1.3 - 1.9 * shine, 0, 1)[:, None], 0.30, 0.35)
    s.lay(belly * 0.7, col('959ca5'), 0.78)
    s.lay(rump * 0.9, col('d9dbdc'), 0.75)
    if folded:
        for lo, hi in ((0.030, 0.043), (0.058, 0.073)):
            lean = z + 0.28 * (y - 0.10)
            bar = wing * step(lo - 0.0022, lo + 0.0022, lean) * step(hi + 0.0022, hi - 0.0022, lean) * step(0.140, 0.124, y)
            s.lay(bar, col('17181c'), 0.55)
        s.lay(quill * step(0.088, 0.122, z), col('22242a'), 0.5)
        s.lay(tail * step(0.143, 0.149, z), col('1c1e23'), 0.6)
        scale = step(0.45, 0.62, (y / 0.0032) % 1)
        s.lay(s.of('leg') * scale * 0.5, col('7c2c26'), 0.5)
        a.dust(s, 0.25)
    s.lay(s.of('eye'), a.tints(s), 0.06)
    s.lay(s.of('beak'), a.tints(s), 0.42)


def age(s):
    coat(s, True)
