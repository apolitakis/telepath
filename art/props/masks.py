"""A market seller's place: masks, pinwheels and small gods. 1.62 x 1.24 x 0.94 m. Buyers at +z, origin in the middle of the counter's top. See masks.md."""
import numpy as np
import stall as m_
from kit import ball, move, rot_x, rot_y, rot_z, scale, smooth

EYES = [((0.75, 0.95, 2.05), (0, 0.58, 0), 48), ((-0.45, 0.95, 1.05), (-0.30, 0.76, -0.3), 46)]
BEVEL = 0.0012
NEAR = 0.025
FAR = 0.14
SCALE = m_.SCALE | {'mask': 1.5, 'back': 0.25, 'paint': 0.7, 'glaze': 1.3, 'horn': 1.0, 'lattice': 0.5, 'vane': 0.7, 'cloth': 0.5, 'bell': 1.0, 'straw': 0.8, 'rope': 0.5}
MASKS = []
KINDS = ('fox', 'demon', 'lady', 'cat', 'fool', 'blank', 'machine', 'old')


def bump(x, y, cx, cy, rx, ry, h, p=1.0):
    return h * np.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2) ** p)


def relief(kind, x, y):
    """How far the face stands out, on a disc from -1 to 1. x is taken from the middle on both sides."""
    q = np.abs(x)
    z = 0.0 * x
    if kind == 'fox':
        z = bump(q, y, 0, -0.30, 0.26, 0.34, 0.62) + bump(q, y, 0.42, 0.05, 0.25, 0.20, 0.12) - bump(q, y, 0.40, 0.16, 0.20, 0.07, 0.10) + bump(q, y, 0, -0.52, 0.08, 0.06, 0.07)
    elif kind == 'demon':
        z = bump(q, y, 0, -0.05, 0.13, 0.22, 0.42) + bump(q, y, 0.14, -0.12, 0.10, 0.09, 0.16) + bump(q, y, 0.34, 0.36, 0.30, 0.10, 0.24) - bump(q, y, 0.36, 0.16, 0.16, 0.10, 0.16) + bump(q, y, 0.50, -0.18, 0.20, 0.20, 0.18) + bump(q, y, 0.24, -0.50, 0.36, 0.10, 0.12) - bump(q, y, 0.0, -0.52, 0.30, 0.055, 0.14)
    elif kind in ('lady', 'blank'):
        z = bump(q, y, 0, -0.02, 0.09, 0.22, 0.20) + bump(q, y, 0.48, -0.22, 0.26, 0.24, 0.12) - bump(q, y, 0.36, 0.18, 0.18, 0.05, 0.03) + bump(q, y, 0, -0.46, 0.13, 0.05, 0.07) + bump(q, y, 0, -0.74, 0.18, 0.14, 0.07)
        if kind == 'blank':
            z = bump(x, y, 0, 0.10, 0.34, 0.25, 0.14) + 0.02
    elif kind == 'cat':
        z = bump(q, y, 0, -0.28, 0.22, 0.17, 0.26) + bump(q, y, 0.15, -0.36, 0.14, 0.12, 0.12) + bump(q, y, 0, -0.18, 0.06, 0.05, 0.08) - bump(q, y, 0.38, 0.10, 0.17, 0.12, 0.05)
    elif kind == 'fool':
        z = bump(q, y, 0, -0.06, 0.16, 0.18, 0.36) + bump(q, y, 0.46, -0.10, 0.24, 0.22, 0.14) + bump(x, y, 0.10, -0.50, 0.17, 0.12, 0.30) - bump(x, y, 0.10, -0.50, 0.06, 0.05, 0.16) + bump(q, y, 0.34, 0.42, 0.22, 0.07, 0.07)
    elif kind == 'machine':
        z = 0.14 * np.clip((0.62 - np.maximum(q * 1.0, np.abs(y - 0.18) * 2.1)) * 9, 0, 1) + 0.16 * np.clip((0.30 - np.maximum(q, np.abs(y + 0.48) * 1.4)) * 9, 0, 1) + 0.05 * np.clip((0.06 - q) * 30, 0, 1) * (y > 0.45)
    elif kind == 'old':
        z = bump(q, y, 0, -0.04, 0.12, 0.22, 0.34) + bump(q, y, 0.44, -0.16, 0.20, 0.16, 0.13) + bump(q, y, 0.34, 0.34, 0.24, 0.09, 0.12) - bump(q, y, 0.36, 0.14, 0.16, 0.08, 0.08) + sum(0.022 * np.sin((y * (5 + k) + q * 2) * 7) for k in range(3)) * np.clip(y - 0.35, 0, 1) * 3 + bump(q, y, 0, -0.72, 0.16, 0.13, 0.10)
    return z


def mask(w, kind, wide=0.155, hue=0):
    """Hangs by its top at the origin, faces +z."""
    k = len(MASKS)
    tall = wide * {'fox': 1.20, 'demon': 1.28, 'lady': 1.26, 'cat': 1.02, 'fool': 1.18, 'blank': 1.26, 'machine': 1.15, 'old': 1.32}[kind]
    with w.push(move(0, -tall * 0.52, 0)):
        MASKS.append((w.at.copy(), kind, wide, tall, hue))
        n, rows = 72, 30
        a, u = np.meshgrid(np.linspace(0, 2 * np.pi, n, endpoint=False), np.linspace(0, 1, rows), indexing='xy')
        e = {'machine': 4.5, 'fox': 1.9, 'lady': 2.3, 'blank': 2.3}.get(kind, 2.1)
        sq = (np.abs(np.cos(a)) ** e + np.abs(np.sin(a)) ** e) ** (-1 / e)
        x, y = u * sq * np.cos(a), u * sq * np.sin(a)
        chin = {'fox': 0.52, 'demon': 0.16, 'lady': 0.30, 'blank': 0.28, 'cat': 0.10, 'fool': 0.20, 'machine': 0.18, 'old': 0.34}[kind]
        X = x * (1 - chin * np.clip(-y, 0, 1) ** 1.3)
        dome = np.sqrt(np.clip(1 - u ** 2.2, 0, 1)) * 0.52
        Z = dome + relief(kind, X, y) * np.clip((1 - u) * 5, 0, 1)
        v = np.stack([X * wide / 2, y * tall / 2, Z * wide / 2], -1).reshape(-1, 3)
        i, j = np.meshgrid(np.arange(rows - 1), np.arange(n), indexing='ij')
        q, s = (i * n + j).ravel(), (i * n + (j + 1) % n).ravel()
        f = np.concatenate([np.stack([q, q + n, s + n], 1), np.stack([q, s + n, s], 1)])
        f = f[np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1) > 1e-10]
        nn = smooth(v, f)
        w.add(f'mask{k:02d}', v, nn, v[:, [0, 1]], f)
        rim = v[-n:]
        w.tube(f'mask{k:02d}', rim, 0.0022, 6, closed=True)
        w.add('back', v * [0.985, 0.985, 0.93] - [0, 0, 0.0016], -nn, v[:, [0, 1]], f[:, ::-1])
        if kind in ('fox', 'cat'):
            for g in (-1, 1):
                tip = np.array([g * wide * (0.36 if kind == 'fox' else 0.40), tall * (0.70 if kind == 'fox' else 0.64), -0.004])
                base = [np.array([g * wide * 0.13, tall * 0.40, wide * 0.10]), np.array([g * wide * 0.44, tall * 0.24, wide * 0.06]), np.array([g * wide * 0.30, tall * 0.36, -0.006])]
                c = f'ear{k:02d}'
                for p, q_ in ((base[0], base[1]), (base[1], base[2]), (base[2], base[0])):
                    mid = (p + q_) / 2 + (np.array([0, 0, -0.008]) if p is base[0] else 0)
                    for s_, t_ in ((p, mid), (mid, q_)):
                        pts = [s_, t_, tip] if g < 0 else [t_, s_, tip]
                        nrm = np.cross(pts[1] - pts[0], pts[2] - pts[0])
                        if (p is base[0]) and nrm[2] < 0 or (p is not base[0]) and nrm[2] > 0:
                            pts = [pts[1], pts[0], pts[2]]; nrm = -nrm
                        w.add(c, pts, np.repeat(nrm[None] / np.linalg.norm(nrm), 3, 0), np.zeros((3, 2)), [[0, 1, 2]])
        if kind == 'demon':
            for g in (-1, 1):
                t = np.linspace(0, 1, 9)
                w.tube('horn', [(g * wide * (0.24 + 0.16 * q_), tall * (0.36 + 0.40 * q_), wide * (0.20 + 0.10 * np.sin(q_ * 2.6))) for q_ in t], wide * 0.075, 12, taper=1 - 0.93 * t ** 1.2)
                w.tube('tusk', [(g * wide * 0.14, -tall * 0.27, wide * 0.30), (g * wide * 0.15, -tall * 0.20, wide * 0.335), (g * wide * 0.15, -tall * 0.145, wide * 0.325)], wide * 0.026, 8, taper=np.array([1, 0.8, 0.12]))
        if kind == 'old':
            for q_ in range(26):
                g = (q_ - 12.5) / 12.5
                w.tube('beard', [(g * wide * 0.11, -tall * 0.43, wide * 0.16), (g * wide * 0.15, -tall * 0.58, wide * 0.17 + 0.004 * np.sin(q_)), (g * wide * 0.10 + 0.005 * np.sin(q_ * 2), -tall * (0.72 + 0.04 * np.cos(q_)), wide * 0.15)], 0.0024, 5, taper=np.array([1, 0.9, 0.2]))
        if kind == 'machine':
            for g in (-1, 1):
                with w.push(move(g * wide * 0.165, tall * 0.09, wide * 0.32) @ rot_x(90)):
                    w.lathe('lamp', [(wide * 0.085, 0), (wide * 0.085, 0.004), (0, 0.006)], 24, crease=40)
                with w.push(move(g * wide * 0.50, 0, 0.012) @ rot_z(90)):
                    w.lathe('steel', [(0.010, -0.008), (0.010, 0.008), (0, 0.008)][:2], 16)
        for g in (-1, 1):
            w.tube('rope', [(g * wide * 0.47, tall * 0.02, 0.0), (g * wide * 0.50, -tall * 0.1, -0.004), (g * wide * 0.47, -tall * 0.55, 0.002 * g), (g * wide * 0.50, -tall * 0.80, 0)], 0.0012, 5)
    w.tube('rope', [(-0.016, -tall * 0.05, -0.003), (0, 0.004, -0.004), (0.016, -tall * 0.05, -0.003)], 0.0011, 5)


def cat_figure(w, mat, h):
    """A cat of clay that waves for money."""
    w.lathe(mat, m_.soft([(0, 0), (h * 0.24, 0), (h * 0.30, h * 0.06), (h * 0.28, h * 0.30), (h * 0.20, h * 0.50), (h * 0.14, h * 0.56)], 2), 26, crease=80)
    ball(w, mat, h * 0.235, (0, h * 0.68, h * 0.02), 24, (1.12, 0.90, 0.96))
    for s in (-1, 1):
        w.tube(mat, [(s * h * 0.15, h * 0.82, 0), (s * h * 0.185, h * 0.97, 0)], h * 0.070, 10, taper=np.array([1, 0.12]))
        ball(w, 'ink', h * 0.022, (s * h * 0.085, h * 0.71, h * 0.222), 10, (1, 1.3, 0.5))
        ball(w, mat, h * 0.085, (s * h * 0.13, h * 0.04, h * 0.25), 14, (0.9, 0.7, 1.2))
    w.tube(mat, [(h * 0.20, h * 0.42, h * 0.06), (h * 0.31, h * 0.58, h * 0.10), (h * 0.30, h * 0.80, h * 0.12)], h * 0.065, 12)
    ball(w, mat, h * 0.080, (h * 0.30, h * 0.82, h * 0.13), 14)
    w.tube(mat, [(-h * 0.20, h * 0.42, h * 0.08), (-h * 0.22, h * 0.28, h * 0.22), (-h * 0.08, h * 0.24, h * 0.29)], h * 0.055, 12)
    w.tube('paint#a81a14', [(h * 0.165 * np.cos(t), h * 0.535, h * 0.165 * np.sin(t) + h * 0.01) for t in np.linspace(0, 2 * np.pi, 25)[:-1]], h * 0.020, 7, closed=True)
    ball(w, 'bell', h * 0.045, (0, h * 0.50, h * 0.19), 14)
    ball(w, 'paint#a81a14', h * 0.018, (0, h * 0.655, h * 0.245), 8)
    w.extrude('bell', [(x * h, y * h) for x, y in m_.soft([(-0.09, 0.10), (0.07, 0.10), (0.07, 0.36), (-0.09, 0.36), (-0.09, 0.10)], 2)[:-1]], h * 0.285, h * 0.315, 0.001)


def build(w):
    rng = np.random.default_rng(11)
    m_.CARDS.clear(); MASKS.clear()
    m_.rail(w, 1.22, -0.40)
    # a lattice of bamboo behind, tied at every crossing
    for y in (0.46, 0.76, 1.05):
        w.tube('lattice', [(-0.79, y, -0.392), (0.79, y, -0.392)], 0.0085, 10)
        for x in np.arange(-0.6, 0.7, 0.3):
            ball(w, 'lattice', 0.0105, (float(x) + 0.07, y, -0.392), 10, (0.35, 1, 1))
    for x in np.linspace(-0.66, 0.66, 8):
        w.tube('lattice', [(x, 0.0, -0.404), (x, 1.21, -0.404)], 0.0075, 10)
        for y in (0.46, 0.76, 1.05):
            w.tube('rope', [(x - 0.011, y - 0.011, -0.383), (x + 0.011, y + 0.011, -0.383)], 0.0022, 5)
            w.tube('rope', [(x - 0.011, y + 0.011, -0.382), (x + 0.011, y - 0.011, -0.382)], 0.0022, 5)
    order = (('fox', 'lady', 'demon', 'cat', 'machine', 'old', 'fox'), ('cat', 'fool', 'blank', 'fox', 'lady', 'demon', 'fool'), ('lady', 'machine', 'old', 'demon', 'cat', 'fox', 'lady'))
    for j, y in enumerate((1.20, 0.91, 0.62)):
        for i, kind in enumerate(order[j]):
            if (j, i) == (2, 6):
                continue
            x = -0.69 + i * 0.23 + float(rng.normal(0, 0.006))
            with w.push(move(x, y + float(rng.normal(0, 0.006)), -0.372) @ rot_z(float(rng.normal(0, 3.5))) @ rot_x(float(rng.uniform(3, 8))) @ rot_y(float(rng.normal(0, 5)))):
                mask(w, kind, float(rng.uniform(0.150, 0.172)), i + j)
    # an empty string where one was, with its sign
    m_.card(w, 0.69, 0.50, -0.385, '貸出中', 'あなたの顔', wide=0.12, tall=0.080, stem=0.0, lean=0)
    # steps of red cloth with small gods on them
    for k, (z0, z1, h) in enumerate(((-0.34, -0.16, 0.20), (-0.16, 0.02, 0.11))):
        w.box('cloth', -0.78, 0, z0, 0.34, h, z1, 0.005)
    for k in range(8):
        with w.push(move(-0.71 + k * 0.138, 0.200, -0.25) @ rot_y(float(rng.normal(0, 7)))):
            cat_figure(w, ('glaze#ece6d8', 'glaze#16161a', 'glaze#ece6d8', 'glaze#b8801c', 'glaze#ece6d8', 'glaze#b02a20', 'glaze#ece6d8', 'glaze#3a6a5a')[k], (0.15, 0.12, 0.17, 0.13, 0.12, 0.16, 0.13, 0.15)[k])
    for k in range(9):
        with w.push(move(-0.72 + k * 0.124, 0.110, -0.07) @ rot_y(float(rng.normal(0, 14)))):
            h = float(rng.uniform(0.075, 0.105))
            # a daruma: round, red, heavy below. One eye stays white until the wish comes true
            n = len(MASKS)
            w.lathe(f'paint{k}#a81a14' if k % 4 != 2 else f'paint{k}#c8a01c', m_.soft([(0, 0), (h * 0.36, 0.0), (h * 0.52, h * 0.24), (h * 0.50, h * 0.58), (h * 0.34, h * 0.88), (0, h)], 2), 32, crease=80)
            ball(w, 'glaze#e8d8c0', h * 0.40, (0, h * 0.60, h * 0.22), 22, (0.95, 0.72, 0.72))
            for s in (-1, 1):
                ball(w, 'glaze#f8f8f4', h * 0.105, (s * h * 0.15, h * 0.63, h * 0.452), 14, (1, 1, 0.45))
                if s < 0 or k % 3 == 1:
                    ball(w, 'ink', h * 0.050, (s * h * 0.15, h * 0.63, h * 0.492), 10, (1, 1, 0.4))
                w.tube('ink', [(s * h * 0.05, h * 0.765, h * 0.44), (s * h * 0.16, h * 0.81, h * 0.42), (s * h * 0.28, h * 0.74, h * 0.38)], h * 0.026, 7, taper=np.array([0.5, 1, 0.3]))
                w.tube('ink', [(s * h * 0.03, h * 0.50, h * 0.505), (s * h * 0.14, h * 0.455, h * 0.48), (s * h * 0.26, h * 0.50, h * 0.42)], h * 0.018, 7, taper=np.array([0.6, 1, 0.2]))
    # pinwheels in a tub of straw, turning or about to
    with w.push(move(0.58, 0, -0.06)):
        w.lathe('straw', m_.soft([(0, 0), (0.125, 0), (0.140, 0.10), (0.132, 0.20), (0, 0.205)], 2), 36, crease=70)
        for y in (0.05, 0.10, 0.155):
            w.tube('rope', [(0.142 * np.cos(t), y, 0.142 * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 37)[:-1]], 0.0038, 6, closed=True)
        for k in range(13):
            a, r = k * 2.399, 0.098 * np.sqrt((k + 0.5) / 13)
            lean = np.array([np.cos(a), 0, np.sin(a)]) * r
            top = np.array([lean[0] * 2.15, 0.36 + 0.17 * ((k * 5) % 7) / 6, lean[2] * 1.9 + 0.01])
            w.tube('lattice', [lean + [0, 0.18, 0], top], 0.0026, 6)
            hue = ('#c8281c', '#e8e2d0', '#1c5a9a', '#d8a01c', '#2a7a4a', '#c84a7a')[k % 6]
            with w.push(move(*(top + [0, 0, 0.010])) @ rot_y(float(rng.uniform(-35, 35))) @ rot_x(float(rng.uniform(-14, 6))) @ rot_z(float(rng.uniform(0, 90)))):
                R = 0.058
                for q in range(8):
                    with w.push(rot_z(45 * q)):
                        m = 7
                        t = np.linspace(0, 1, m)
                        in_ = [(R * u * 0.96, 0, 0.0) for u in t]
                        out = [(R * (0.10 + 0.86 * u) * np.cos(0.62), R * (0.10 + 0.86 * u) * np.sin(0.62), 0.017 * np.sin(u * np.pi * 0.8)) for u in t]
                        for g in range(m - 1):
                            p = [in_[g], in_[g + 1], out[g + 1], out[g]]
                            if g == 0:
                                p[0] = (0.0002, 0, 0)
                            w.quad('vane' + (hue if q % 2 else '#e8e2d0'), *p)
                            w.quad('vane' + hue, *[(x_, y_, z_ - 0.0006) for x_, y_, z_ in (p[0], p[3], p[2], p[1])])
                ball(w, 'bell', 0.0052, (0, 0, 0.006), 10)
    # the front row: tops, clappers, paper balloons, a dish of charms
    m_.tray(w, 'lattice', -0.78, -0.36, 0.06, 0.42, 0.045, 0.008)
    for k, (x, z) in enumerate(m_.heap(rng, 26, -0.745, -0.395, 0.095, 0.385, 0.056)):
        hue = ('#a81a14', '#1c5a9a', '#d8a01c', '#2a7a4a')[k % 4]
        with w.push(move(x, 0.020 + float(rng.uniform(0, 0.006)), z) @ rot_y(float(rng.uniform(0, 360))) @ rot_z(float(rng.uniform(20, 34)))):
            w.lathe('paint' + hue, [(0, -0.014), (0.003, -0.010), (0.024, 0.0), (0.0255, 0.004), (0.024, 0.009), (0.012, 0.011)], 26, crease=40)
            w.lathe('paint#e8e2d0', [(0.0185, 0.0103), (0.012, 0.0115), (0.003, 0.0118)], 26)
            w.tube('lattice', [(0, 0.008, 0), (0, 0.036, 0)], 0.0026, 8)
    m_.tray(w, 'lattice', -0.32, 0.10, 0.06, 0.42, 0.045, 0.008)
    for k, (x, z) in enumerate(m_.heap(rng, 12, -0.26, 0.04, 0.115, 0.365, 0.083)):
        r = float(rng.uniform(0.036, 0.046))
        with w.push(move(x, 0.008 + r * 0.9, z) @ rot_y(float(rng.uniform(0, 90))) @ rot_z(float(rng.uniform(-60, 60)))):
            for q in range(8):
                a0, a1 = q * np.pi / 4, (q + 1) * np.pi / 4
                n = 9
                t = np.linspace(0, np.pi, n)
                v = []
                for g in np.linspace(0, 1, 5):
                    c = a0 + (a1 - a0) * g
                    rr = r * (1 - 0.050 * (1 - np.sin(g * np.pi) ** 0.6))
                    v.append(np.stack([rr * np.sin(t) * np.cos(c), rr * 0.94 * np.cos(t), rr * np.sin(t) * np.sin(c)], 1))
                v = np.array(v).reshape(-1, 3)
                f = np.array([t_ for i in range(4) for j in range(n - 1) for p in (i * n + j,) for t_ in ((p, p + n + 1, p + 1), (p, p + n, p + n + 1))])
                f = f[np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1) > 1e-9]
                if (np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]) * v[f].mean(1)).sum() < 0:
                    f = f[:, ::-1]
                w.add('vane' + ('#c8281c', '#e8e2d0', '#1c5a9a', '#d8a01c', '#2a7a4a', '#e8e2d0', '#c84a7a', '#e8e2d0')[q], v, smooth(v, f), v[:, :2], f)
    m_.card(w, -0.57, 0.045, 0.425, 'こま 180', 'よく回る', wide=0.13, tall=0.065, stem=0.0, lean=-6)
    m_.card(w, -0.11, 0.045, 0.425, '紙風船 120', '息は別売', wide=0.14, tall=0.065, stem=0.0, lean=-6)
    with w.push(move(0.24, 0, 0.27)):
        w.lathe('glaze#2a4a5a', m_.soft([(0, 0.004), (0.04, 0.004), (0.046, 0), (0.10, 0.030), (0.098, 0.034), (0.045, 0.012), (0, 0.010)], 2), 40, crease=70)
        for k in range(34):
            a, r = rng.uniform(0, 6.28), 0.070 * np.sqrt(rng.uniform())
            ball(w, 'bell', 0.0085, (r * np.cos(a), 0.024 + 0.0004 * k, r * np.sin(a)), 12)
    for k in range(7):
        with w.push(move(0.42 + k * 0.052, 0, 0.34 - 0.02 * (k % 2)) @ rot_y(float(rng.normal(0, 8))) @ rot_x(-70)):
            hue = ('#a81a14', '#1c3a6a', '#2a6a4a', '#8a6a1c', '#6a2a5a', '#e8e2d0', '#16161a')[k]
            w.extrude('silk' + hue, m_.soft([(-0.018, 0), (0.018, 0), (0.019, 0.044), (0.010, 0.058), (-0.010, 0.058), (-0.019, 0.044), (-0.018, 0)], 1)[:-1], 0, 0.006, 0.0022)
            w.tube('rope', [(0, 0.056, 0.003), (-0.006, 0.076, 0.004), (0, 0.090, 0.003), (0.006, 0.076, 0.004), (0, 0.056, 0.003)], 0.0012, 5)
    m_.card(w, 0.66, 0, 0.43, 'お守り 500', '一回だけ効く', wide=0.14, tall=0.060, stem=0.0, lean=-8)
    m_.card(w, 0.24, 0, 0.395, '鈴 80', '', wide=0.09, tall=0.045, stem=0.0, lean=-10)


def age(s):
    import wear as a
    from type import write
    from wear import step
    p = a.basics(s, 0.3)
    t = a.tints(s)
    x, y, z = s.P.T
    white, red, black, gold = np.array([0.78, 0.74, 0.66]), np.array([0.42, 0.020, 0.012]), np.array([0.008, 0.008, 0.009]), np.array([0.62, 0.38, 0.09])
    for k, (m, kind, wide, tall, hue) in enumerate(MASKS):
        on = s.of(f'mask{k:02d}', f'ear{k:02d}')
        if not on.any():
            continue
        q = (s.P - m[:3, 3]) @ m[:3, :3]
        X, Y = q[:, 0] / (wide / 2), q[:, 1] / (tall / 2)
        Q = np.abs(X)
        def put(where, c, rough=None):
            s.lay(on * np.clip(where, 0, 1), c, rough)
        def spot(cx, cy, rx, ry, soft=0.10, side=Q, turn=0.0):
            u, v = side - cx, Y - cy
            c_, s_ = np.cos(turn), np.sin(turn)
            d = np.hypot((u * c_ + v * s_) / rx, (-u * s_ + v * c_) / ry)
            return step(1 + soft, 1 - soft, d)
        def line(f, lo, hi, thick, side=Q):
            return step(thick * 1.25, thick * 0.75, np.abs(Y - f(side))) * (side > lo) * (side < hi)
        base = {'fox': white, 'demon': (red, np.array([0.03, 0.09, 0.20]), red)[hue % 3], 'lady': white, 'cat': (white, black * 2, np.array([0.60, 0.30, 0.08]))[hue % 3], 'fool': np.array([0.62, 0.36, 0.22]), 'blank': white * 1.05,
                'machine': (np.array([0.10, 0.11, 0.12]), np.array([0.55, 0.53, 0.46]))[hue % 2], 'old': np.array([0.42, 0.22, 0.11])}[kind]
        put(1.0, base * 1.0, 0.24)
        if kind == 'fox':
            put(spot(0.40, 0.14, 0.24, 0.075, turn=0.42), black, 0.3)
            put(spot(0.43, 0.15, 0.10, 0.030, turn=0.42), gold, 0.3)
            put(spot(0.50, 0.245, 0.30, 0.035, turn=0.50), red, 0.3)
            put(spot(0.0, 0.52, 0.055, 0.26), red, 0.3); put(spot(0.15, 0.50, 0.040, 0.18, turn=-0.25), red, 0.3)
            put(line(lambda u: -0.56 + 0.34 * u, 0.02, 0.50, 0.022), red, 0.3)
            put(spot(0.0, -0.50, 0.085, 0.060), black, 0.2)
            for i in range(3):
                put(line(lambda u, i=i: -0.28 - 0.10 * i - 0.05 * u, 0.42, 0.80, 0.012), red, 0.3)
            put(s.of(f'ear{k:02d}') * step(0.95, 1.05, Y) * (q[:, 2] > 0.002), red, 0.3)
        elif kind == 'demon':
            put(spot(0.36, 0.15, 0.17, 0.10), gold, 0.2); put(spot(0.34, 0.14, 0.065, 0.065), black, 0.2)
            put(line(lambda u: 0.30 + 0.34 * np.clip(u - 0.1, 0, None) ** 0.8, 0.10, 0.74, 0.060), black, 0.5)
            put(spot(0.0, -0.52, 0.42, 0.115), black, 0.4)
            teeth = spot(0.0, -0.475, 0.36, 0.060) * (np.abs((X * 11) % 1 - 0.5) < 0.42)
            put(teeth, gold * 1.2, 0.25)
            put(line(lambda u: -0.34 + 0.25 * (u - 0.2), 0.20, 0.66, 0.018), black, 0.5)
        elif kind == 'lady':
            put(spot(0.0, 1.02, 0.95, 0.34), black, 0.25); put(step(0.80, 0.86, Q + np.clip(-Y, 0, 1) * 0.35) * (Y > -0.1), black, 0.25)
            put(spot(0.36, 0.16, 0.19, 0.030, turn=-0.06), black, 0.3)
            put(spot(0.30, 0.52, 0.10, 0.045, 0.5), black, 0.5)
            put(spot(0.0, -0.46, 0.12, 0.060), red, 0.15)
            put(spot(0.52, -0.20, 0.24, 0.20, 0.9) * 0.45, (0.72, 0.20, 0.16))
        elif kind == 'cat':
            dark = hue % 3 == 1
            put(spot(0.38, 0.10, 0.17, 0.135), gold if dark else np.array([0.16, 0.42, 0.10]), 0.12); put(spot(0.38, 0.10, 0.035, 0.12), black, 0.1)
            put(spot(0.0, -0.19, 0.065, 0.045), (0.62, 0.16, 0.14), 0.2)
            put(line(lambda u: -0.42 + 0.30 * (u - 0.12) ** 2 * 6 - 0.04, 0.0, 0.26, 0.018), white if dark else black, 0.4)
            for i in range(3):
                put(line(lambda u, i=i: -0.24 - 0.09 * i + 0.10 * (1 - i) * (u - 0.3), 0.30, 0.86, 0.011), white if dark else black, 0.4)
            if hue % 3 == 2:
                put(step(0.45, 0.60, np.sin(Y * 17 + 3 * Q)) * (Y > 0.28), black, 0.3)
            put(s.of(f'ear{k:02d}') * (q[:, 2] > 0.002) * step(1.02, 1.1, Y), (0.62, 0.22, 0.20), 0.4)
        elif kind == 'fool':
            put(spot(0.38, 0.12, 0.13, 0.11), white, 0.2); put(spot(0.38, 0.12, 0.050, 0.055, side=X if True else Q) + spot(-0.34, 0.14, 0.050, 0.055, side=X), black, 0.2)
            put(spot(0.34, 0.44, 0.24, 0.045, turn=0.2), black, 0.5)
            put(spot(0.10, -0.50, 0.15, 0.12, side=X), red, 0.25); put(spot(0.10, -0.50, 0.055, 0.050, side=X), black, 0.4)
            put(spot(0.50, -0.12, 0.20, 0.17, 0.8) * 0.5, (0.66, 0.12, 0.08))
            tow = (np.abs(X * 9 % 1 - 0.5) < 0.38)
            put(step(0.60, 0.64, Y) * np.where(tow, 1, 1), white); put(step(0.60, 0.64, Y) * ((np.hypot(X * 5 % 1 - 0.5, Y * 6 % 1 - 0.5) < 0.24)), (0.05, 0.10, 0.34))
        elif kind == 'blank':
            # one large eye, painted so well that people look over their shoulder
            d = np.hypot(X / 0.50, (Y - 0.10) / 0.27)
            put(step(1.10, 1.02, d), black, 0.3); put(step(1.0, 0.96, d), white * 1.1, 0.06)
            i = np.hypot(X, (Y - 0.10) * tall / wide)
            put(step(0.31, 0.29, i) * (d < 1), np.array([0.05, 0.16, 0.22]), 0.05); put(step(0.26, 0.24, i) * (d < 1), np.array([0.12, 0.34, 0.40]) , 0.05); put(step(0.13, 0.115, i), black, 0.04)
        elif kind == 'machine':
            put((np.maximum(Q * 1.0, np.abs(Y - 0.18) * 2.1) < 0.58), black, 0.15)
            grill = (np.maximum(Q, np.abs(Y + 0.48) * 1.4) < 0.26) * (np.abs(Y * 16 % 1 - 0.5) < 0.24)
            put(grill, black, 0.6); put(spot(0.62, -0.62, 0.05, 0.045), red, 0.3)
        elif kind == 'old':
            put(line(lambda u: 0.13 + 0.10 * (1 - ((u - 0.36) / 0.20) ** 2), 0.16, 0.58, 0.030), black, 0.3)
            put(line(lambda u: -0.44 + 0.22 * u, 0.0, 0.36, 0.035), black, 0.4)
            put(spot(0.34, 0.42, 0.18, 0.07, 0.6), white, 0.9)
        crack = np.abs(s.noise(0.05, 200 + k, 3) - 0.5)
        put((crack < 0.0035) * 0.7, (0.10, 0.07, 0.05), 0.7)
    s.lay(s.of('back'), np.array([0.34, 0.27, 0.18]) * (0.7 + 0.5 * s.noise(0.012, 3))[:, None], 0.9)
    s.lay(s.of('horn'), gold, 0.25, 0.6); s.lay(s.of('tusk'), white, 0.3)
    s.lay(s.of('beard'), white * 0.85, 0.9)
    s.lay(s.of('ink'), black, 0.25)
    s.lay(s.of('bell'), (0.72, 0.46, 0.13), 0.24, 1.0)
    bam = s.of('lattice')
    s.lay(bam, np.array([0.40, 0.29, 0.13]) * (0.6 + 0.7 * s.noise(0.006, 4, 3, stretch=(6, 6, 1)))[:, None], 0.45)
    s.lay(s.of('rope'), np.array([0.30, 0.040, 0.030]) * (0.6 + 0.8 * s.noise(0.002, 5, 2))[:, None], 0.9)
    s.lay(s.of('vane'), t * (0.85 + 0.2 * s.noise(0.01, 6))[:, None], 0.55)
    weave = np.sin(x * 2600) * np.sin(y * 2600 + z * 2600)
    s.lay(s.of('silk'), t * (0.8 + 0.35 * weave)[:, None], 0.5)
    s.lay(s.of('silk') * step(0.62, 0.68, s.noise(0.006, 7, 1)) * 0.8, gold, 0.35)
    c = s.of('cloth')
    s.lay(c, np.array([0.30, 0.016, 0.014]) * (0.65 + 0.5 * s.noise(0.02, 8) + 0.10 * weave)[:, None], 0.95)
    st = s.noise(0.003, 9, 3, stretch=(1, 14, 1))
    s.lay(s.of('straw'), np.array([0.46, 0.33, 0.13]) * (0.4 + 1.0 * st)[:, None], 0.9)
    s.high += s.of('straw') * (st - 0.5) * 0.004
    lamp = s.of('lamp')
    s.lay(lamp, (0.5, 0.05, 0.03), 0.2)
    s.glow = (lamp[:, None] * np.array([1.0, 0.10, 0.05])).astype(np.float32)
    m_.cards(s)
    a.chips(s, p + s.of('mask', 'glaze'), seed=11, much=0.28, size=0.005, thick=0.0001, bare=(0.42, 0.34, 0.24))
    s.metal *= 1 - np.clip(p + s.of('mask', 'glaze'), 0, 1)
    a.grime(s, 0.5)
    a.dust(s, 0.35)


GLOW = 1.6
