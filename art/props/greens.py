"""A market seller's place: what grows on roofs and in cellars. 1.62 x 1.24 x 0.94 m. Buyers at +z, origin in the middle of the counter's top. See greens.md."""
import numpy as np
import stall as m_
from kit import ball, move, rot_x, rot_y, rot_z, scale, smooth

EYES = [((0.75, 0.95, 1.95), (0, 0.36, 0), 46), ((-0.45, 0.72, 1.05), (-0.25, 0.16, 0.05), 46)]
BEVEL = 0.0015
NEAR = 0.025
FAR = 0.08
SCALE = m_.SCALE | {'wood': 0.5, 'leaf': 1.1, 'cabbage': 1.2, 'root': 1.1, 'red': 1.2, 'plum': 1.1, 'shroom': 1.2, 'lemon': 1.2, 'paint': 0.7, 'bulb': 1.0, 'rope': 0.5, 'tube': 0.5}


def sheet(w, mat, fn, nu, nv, thick=0.0008):
    """A leaf: fn(u, v) with u from -1 to 1 across and v from 0 to 1 along. Both sides."""
    u, v = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv))
    p = np.stack(fn(u, v), -1).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(nv - 1), np.arange(nu - 1), indexing='ij')
    a = (i * nu + j).ravel()
    f = np.concatenate([np.stack([a, a + 1, a + nu + 1], 1), np.stack([a, a + nu + 1, a + nu], 1)])
    f = f[np.linalg.norm(np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]), axis=1) > 1e-10]
    n = smooth(p, f)
    w.add(mat, p, n, np.stack([u.ravel() * 0.05, v.ravel() * 0.1], 1), f)
    w.add(mat, p - n * thick, -n, np.stack([u.ravel() * 0.05, v.ravel() * 0.1], 1), f[:, ::-1])


def cabbage(w, rng, r):
    ball(w, 'cabbage0', r * 0.86, (0, r * 0.84, 0), 22, (1, 0.92, 1))
    for k in range(9):
        out = 0.90 + 0.030 * k
        turn = k * 137.5 + float(rng.uniform(-15, 15))
        reach = 0.95 - 0.05 * k if k < 6 else 0.60 - 0.02 * k
        p0 = rng.uniform(0, 6)
        def fn(u, v, out=out, reach=reach, k=k, p0=p0):
            t = np.pi * (0.96 - v * reach)            # from the foot over the top
            wide = 1.15 * np.sin(np.clip(v * 1.05 + 0.12, 0, 1) * np.pi * 0.62) ** 0.7
            a = u * wide
            R = r * (out + 0.020 * np.sin(a * 9 + p0) * v + (0.14 + 0.05 * max(0, k - 5)) * np.clip(v - 0.72, 0, 1) ** 1.2 * (k > 2) * 2.4 + 0.05 * np.abs(u) ** 4 * np.sin(v * 17 + p0) * v)
            return R * np.sin(t) * np.sin(a) * 1.0, r * 0.84 + R * 0.92 * np.cos(t), R * np.sin(t) * np.cos(a)
        with w.push(rot_y(turn)):
            sheet(w, f'cabbage{min(3, 1 + k // 3)}', fn, 17, 15)


def radish(w, rng, long=0.30, r=0.034, leaves=True):
    """White and thick, lying along x, its leaves toward -x."""
    bend_ = float(rng.uniform(-0.04, 0.04))
    t = np.linspace(0, 1, 15)
    line = np.stack([long * t, 0.004 * np.sin(t * 5), bend_ * (t - 0.5) ** 2 * 3], 1)
    w.tube('rootw', line, r, 20, taper=np.interp(t, [0, 0.05, 0.16, 0.6, 0.85, 0.96, 1], [0.35, 0.80, 1.0, 1.02, 0.70, 0.22, 0.03]))
    tail = [line[-1], line[-1] + [0.03, -0.004, 0.004], line[-1] + [0.055, -0.012, -0.002]]
    w.tube('rootw', tail, 0.0012, 5, taper=np.array([1, 0.6, 0.2]))
    if leaves:
        for k in range(7):
            a = k * 2.399
            d = np.array([0, np.sin(a), np.cos(a)]) * 0.5
            l = float(rng.uniform(0.07, 0.10))
            mid, tip = np.array([-l * 0.6, 0.014, 0]) + d * 0.030, np.array([-l * 1.2, 0.008, 0]) + d * 0.075
            w.tube('leafstem', [np.array([0.002, 0, 0]) + d * 0.010, mid, tip], 0.0034, 6, taper=np.array([1, 0.8, 0.35]))
            for q in range(5):
                for s in (-1, 1):
                    c = mid * (1 - q / 4) + tip * (q / 4)
                    with w.push(move(*c) @ rot_y(180 + s * 52) @ rot_x(float(rng.uniform(-40, 40)))):
                        L = 0.030 - 0.0015 * abs(q - 2) * 3
                        sheet(w, 'leaf1', lambda u, v, L=L: (L * v, 0.006 * np.sin(v * 3) * (1 - u * u) + 0.0015 * np.sin(u * 7), u * L * 0.42 * np.sin(np.clip(v * 0.94 + 0.06, 0, 1) * np.pi) ** 0.6), 5, 6, 0.0005)


def carrot(w, rng, long):
    t = np.linspace(0, 1, 12)
    w.tube('rooto', np.stack([long * t, 0.003 * np.sin(t * 4), 0.005 * np.sin(t * 3 + rng.uniform(0, 6))], 1), 0.0165, 14, taper=np.interp(t, [0, 0.05, 0.14, 0.7, 0.95, 1], [0.4, 0.85, 1, 0.55, 0.16, 0.04]))
    w.tube('leafstem', [(0.002, 0, 0), (-0.016, 0.003, 0)], 0.0055, 7, taper=np.array([1, 0.7]))


def eggplant(w, rng, big=1.0):
    with w.push(scale(big)):
        w.lathe('plum', m_.soft([(0, -0.072), (0.020, -0.070), (0.030, -0.045), (0.027, -0.005), (0.018, 0.035), (0.013, 0.050), (0, 0.052)], 2), 22, crease=80)
        w.lathe('leafstem', [(0.0145, 0.043), (0.013, 0.054), (0.0055, 0.060), (0.0050, 0.078), (0, 0.079)], 14, crease=50)
        for k in range(5):
            a = 72 * k
            with w.push(rot_y(a) @ move(0, 0.050, 0.011) @ rot_x(160)):
                sheet(w, 'leafstem', lambda u, v: (u * 0.0075 * (1 - v), 0.026 * v, 0.0035 * np.sin(v * 1.6) + 0.001), 5, 5, 0.0008)


def tomato(w, rng, r):
    k = 30
    t, u = np.meshgrid(np.linspace(0, np.pi, 14), np.linspace(0, 2 * np.pi, k, endpoint=False), indexing='ij')
    R = r * (1 + 0.045 * np.cos(u * 5) * np.sin(t) ** 0.5)
    y = r * 0.84 * np.cos(t) - r * 0.20 * np.exp(-(np.sin(t) / 0.28) ** 2) * (np.cos(t) > 0)
    v = np.stack([R * np.sin(t) * np.cos(u), y, R * np.sin(t) * np.sin(u)], -1).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(13), np.arange(k), indexing='ij')
    q, s = (i * k + j).ravel(), (i * k + (j + 1) % k).ravel()
    f = np.concatenate([np.stack([q, s, s + k], 1), np.stack([q, s + k, q + k], 1)])
    f = f[np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1) > 1e-11]
    if (np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]) * v[f].mean(1)).sum() < 0:
        f = f[:, ::-1]
    w.add('red', v, smooth(v, f), v[:, [0, 2]], f)
    for g in range(5):
        with w.push(rot_y(72 * g + 10) @ move(0, r * 0.66, 0)):
            sheet(w, 'leafstem', lambda u, v: (r * 0.62 * v, r * (0.02 + 0.16 * np.sin(v * 2.2)), u * r * 0.11 * (1 - v) ** 0.7), 3, 6, 0.0006)
    w.tube('leafstem', [(0, r * 0.64, 0), (0.002, r * 0.95, 0.001)], r * 0.05, 6)


def mushroom(w, rng, r):
    w.lathe('shroom', m_.soft([(r * 0.30, -r * 0.10), (r * 0.96, -r * 0.06), (r * 1.02, r * 0.10), (r * 0.70, r * 0.52), (0, r * 0.66)], 2), 20, crease=80)
    w.lathe('gill', [(r * 0.97, -r * 0.055), (r * 0.25, r * 0.03)][::-1], 20)
    w.lathe('stemw', [(0, -r * 1.05), (r * 0.24, -r * 1.0), (r * 0.22, -r * 0.4), (r * 0.27, r * 0.02)], 12, crease=50)


def crate(w, a, b, h, k):
    """Thin boards on corner posts. Its inside starts 1 cm up."""
    for q in range(4):
        z = -b / 2 + (q + 0.5) * b / 4
        w.box(f'wood{k}{q}', -a / 2, 0, z - b / 8 + 0.002, a / 2, 0.007, z + b / 8 - 0.002, 0.001)
    for s in (-1, 1):
        for q in range(2):
            y0 = 0.008 + q * (h - 0.004) / 2
            w.box(f'wood{k}{4 + q + s}', -a / 2, y0, s * b / 2 - 0.004, a / 2, y0 + h / 2 - 0.008, s * b / 2 + 0.004, 0.001)
            w.box(f'wood{k}{6 + q + s}', s * a / 2 - 0.004, y0, -b / 2, s * a / 2 + 0.004, y0 + h / 2 - 0.008, b / 2, 0.001)
        for t in (-1, 1):
            w.box(f'wood{k}8', s * (a / 2 - 0.014) - 0.010, 0.007, t * (b / 2 - 0.014) - 0.010, s * (a / 2 - 0.014) + 0.010, h + 0.006, t * (b / 2 - 0.014) + 0.010, 0.001)


def build(w):
    rng = np.random.default_rng(17)
    m_.CARDS.clear()
    w.box('wood90', -0.79, 0, -0.37, 0.79, 0.10, -0.02, 0.004)
    A, B, H = 0.505, 0.345, 0.090
    SAYS = (('キャベツ', '一玉 280'), ('大根', '一本 160'), ('なす', '三本 200'), ('トマト', '屋上 21階'), ('椎茸', '地下 3階'), ('にんじん', '一袋 190'))
    for k in range(6):
        i, j = k % 3, k // 3
        x, z, y = -0.525 + i * 0.525, (-0.195, 0.220)[j], (0.115, 0.045)[j]
        with w.push(move(x, y, z) @ rot_x(13)):
            crate(w, A, B, H, k)
            w.box('black', -A / 2 + 0.02, -0.10, -B / 2 + 0.01, A / 2 - 0.02, 0.0, -B / 2 + 0.03, 0.001)
            if k == 0:
                for q, (a, b, c) in enumerate(((-0.155, -0.075, 0), (0.005, -0.080, 0), (0.160, -0.070, 0), (-0.150, 0.082, 0), (0.008, 0.080, 0), (0.158, 0.085, 0), (-0.075, 0.002, 0.095), (0.085, 0.004, 0.095))):
                    with w.push(move(a, 0.010 + c, b) @ rot_z(float(rng.normal(0, 14))) @ rot_x(float(rng.normal(8, 12))) @ rot_y(float(rng.uniform(0, 360)))):
                        cabbage(w, rng, float(rng.uniform(0.070, 0.079)))
            elif k == 1:
                for q in range(9):
                    lay = q // 5
                    with w.push(move(-0.120 + 0.01 * lay + float(rng.normal(0, 0.008)), 0.045 + lay * 0.055, -0.128 + (q % 5) * 0.064 + lay * 0.032) @ rot_y(float(rng.normal(0, 2.5))) @ rot_x(float(rng.uniform(0, 360)))):
                        radish(w, rng, float(rng.uniform(0.27, 0.32)), float(rng.uniform(0.028, 0.034)))
            elif k == 2:
                for q in range(24):
                    lay = q // 12
                    with w.push(move(-0.195 + (q % 6) * 0.078 + 0.03 * lay, 0.040 + lay * 0.044, -0.078 + (q // 6 % 2) * 0.155 + float(rng.normal(0, 0.006))) @ rot_y(float(rng.normal(0, 8))) @ rot_x(90 + float(rng.normal(0, 5))) @ rot_y(float(rng.uniform(0, 360)))):
                        eggplant(w, rng, float(rng.uniform(0.88, 1.06)))
            elif k == 3:
                for lay in range(3):
                    for q, (a, b) in enumerate(m_.heap(rng, (28, 24, 12)[lay], -0.205 + 0.03 * lay, 0.205 - 0.03 * lay, -0.130 + 0.03 * lay, 0.130 - 0.03 * lay, 0.060)):
                        with w.push(move(a, 0.036 + lay * 0.036, b) @ rot_z(float(rng.normal(0, 28))) @ rot_x(float(rng.normal(15, 24))) @ rot_y(float(rng.uniform(0, 360)))):
                            tomato(w, rng, float(rng.uniform(0.027, 0.034)))
            elif k == 4:
                for lay in range(3):
                    for q, (a, b) in enumerate(m_.heap(rng, (40, 36, 22)[lay], -0.215 + 0.025 * lay, 0.215 - 0.025 * lay, -0.140 + 0.025 * lay, 0.140 - 0.025 * lay, 0.044)):
                        with w.push(move(a, 0.036 + lay * 0.028, b) @ rot_z(float(rng.normal(0, 38))) @ rot_x(float(rng.normal(10, 38)) + (180 if rng.uniform() < 0.22 else 0))):
                            mushroom(w, rng, float(rng.uniform(0.019, 0.029)))
            else:
                for q in range(34):
                    lay = q // 9
                    with w.push(move((-0.205 if q % 2 else 0.015) + float(rng.normal(0, 0.012)), 0.028 + lay * 0.025, -0.135 + (q % 9) * 0.0335 + float(rng.normal(0, 0.003))) @ rot_y(float(rng.normal(0, 6))) @ rot_x(float(rng.uniform(0, 360)))):
                        carrot(w, rng, float(rng.uniform(0.15, 0.20)))
            m_.card(w, -0.10 if k % 2 else 0.12, 0.068 if k < 3 else 0.012, B / 2 + 0.010, *SAYS[k], wide=0.145, tall=0.078, stem=0.0, lean=-4, turn=float(rng.normal(0, 2)))
    # the rail: a lamp for plants that hangs on its cords, leeks in bundles, onions in a net, a hand balance
    m_.rail(w, 1.20, -0.40, (-0.62, -0.42, 0.44, 0.64))
    for x in (-0.62, -0.42):
        for k in range(8):
            a = k * 2.399
            o = np.array([0.016 * np.sqrt(k / 3) * np.cos(a), 0, 0.016 * np.sqrt(k / 3) * np.sin(a)])
            base = np.array([x, 1.09, -0.385]) + o
            e = np.linspace(0, 1, 7)
            w.tube('leek', [base + [0.010 * np.sin(u * 2 + k), -0.34 * u, 0.006 * np.sin(u * 3 + k)] + o * (1.2 * u) for u in e], 0.0088, 10, taper=np.array([0.8, 0.9, 1, 1, 1.02, 1.05, 1.2]))
            for q in range(7):
                g = q * 0.9
                w.tube('hair', [base + [0.005 * np.cos(g), 0, 0.005 * np.sin(g)], base + [0.010 * np.cos(g), 0.022, 0.010 * np.sin(g)], base + [0.006 * np.cos(g + 1), 0.040, 0.006 * np.sin(g + 1)]], 0.0006, 4)
            for s in (-1, 1):
                tip = base + [s * (0.020 + 0.006 * (k % 3)), -0.52 - 0.02 * (k % 4), 0.010 * np.cos(k)] + o * 1.4
                top = base + [0.010 * np.sin(2 + k), -0.33, 0.006 * np.sin(3 + k)] + o * 1.2
                w.tube('leekleaf', [top, (top + tip) / 2 + [s * 0.006, 0.004, 0], tip], 0.0078, 7, taper=np.array([1, 0.75, 0.10]))
        for y in (1.05, 0.86):
            w.tube('rope', [(x + 0.040 * np.cos(t), y, -0.385 + 0.038 * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 21)[:-1]], 0.0032, 6, closed=True)
        w.tube('rope', [(x, 1.145, -0.388), (x - 0.02, 1.10, -0.375), (x - 0.038, 1.05, -0.385)], 0.0022, 5)
        w.tube('rope', [(x, 1.145, -0.388), (x + 0.02, 1.10, -0.375), (x + 0.038, 1.05, -0.385)], 0.0022, 5)
    for n_, x in enumerate((0.44, 0.64)):
        for k in range(17):
            lay = k // 3
            a = k * 2.1 + lay * 0.5
            with w.push(move(x + 0.033 * np.cos(a), 0.66 + lay * 0.056 - 0.03 * n_, -0.385 + 0.033 * np.sin(a)) @ rot_z(float(rng.uniform(-60, 60))) @ rot_x(float(rng.uniform(-60, 60)))):
                w.lathe('bulb' + str(n_), m_.soft([(0, -0.030), (0.014, -0.030), (0.033, -0.006), (0.026, 0.018), (0.006, 0.030), (0.0035, 0.044), (0, 0.045)], 2), 18, crease=80)
        for s in (1, -1):
            for q in range(9):
                t = np.linspace(0, 1, 22)
                R = np.interp(t, [0, 0.05, 0.15, 0.80, 0.95, 1], [0.006, 0.050, 0.072, 0.070, 0.022, 0.006])
                g = 2 * np.pi * q / 9 + s * t * 3.6
                w.tube('net', np.stack([x + R * np.cos(g), 0.605 - 0.03 * n_ + t * (0.44 + 0.03 * n_), -0.385 + R * np.sin(g)], 1), 0.0010, 4)
        w.tube('net', [(x, 1.04, -0.385), (x, 1.15, -0.388)], 0.004, 6)
    with w.push(move(-0.02, 0.98, -0.20)):
        w.box('paint#d8d8d4', -0.30, 0.0, -0.045, 0.30, 0.030, 0.045, 0.006)
        for z in (-0.022, 0.022):
            w.tube('tube', [(-0.28, -0.008, z), (0.28, -0.008, z)], 0.0085, 14)
            for s in (-1, 1):
                w.tube('steel', [(s * 0.272, -0.008, z), (s * 0.290, -0.008, z)], 0.0090, 14)
        for s in (-1, 1):
            w.tube('steel', [(s * 0.26, 0.030, 0), (s * 0.20, 0.215, -0.19)], 0.0012, 5)
        w.tube('black', [(0.29, 0.02, 0), (0.33, 0.10, -0.06), (0.35, 0.20, -0.17), (0.35, 0.235, -0.20)], 0.003, 6)




def age(s):
    import wear as a
    from wear import step
    p = a.basics(s, 0.3)
    x, y, z = s.P.T
    vein = np.abs(s.noise(0.020, 3, 3) - 0.5)
    for k, c in enumerate(((0.52, 0.60, 0.28), (0.44, 0.56, 0.20), (0.26, 0.42, 0.11), (0.10, 0.24, 0.055))):
        on = s.of(f'cabbage{k}')
        s.lay(on, np.array(c) * (0.72 + 0.5 * s.noise(0.02, 4 + k))[:, None], 0.38)
        s.lay(on * step(0.030, 0.008, vein) * 0.8, (0.62, 0.68, 0.42), 0.4)
        s.high += on * (step(0.05, 0.0, vein) * 0.0010 + (s.noise(0.008, 9, 2) - 0.5) * 0.0010)
    leaf = s.of('leaf')
    s.lay(leaf, np.array([0.055, 0.17, 0.025]) * (0.6 + 0.8 * s.noise(0.008, 10))[:, None], 0.5)
    s.lay(s.of('leafstem'), np.array([0.14, 0.27, 0.05]) * (0.7 + 0.6 * s.noise(0.008, 11))[:, None], 0.5)
    rw = s.of('rootw')
    s.lay(rw, np.array([0.76, 0.75, 0.68]) * (0.9 + 0.15 * s.noise(0.01, 12))[:, None], 0.3)
    ring = step(0.60, 0.72, s.noise(0.006, 13, 2, stretch=(0.35, 1, 1)))
    s.lay(rw * ring * 0.35, (0.42, 0.36, 0.26), 0.5)
    s.lay(rw * np.exp(-((x - (-0.110)) / 0.022) ** 2) * 0.6, (0.42, 0.56, 0.24), 0.35)
    ro = s.of('rooto')
    s.lay(ro, np.array([0.72, 0.205, 0.022]) * (0.72 + 0.5 * s.noise(0.012, 14))[:, None], 0.4)
    line = step(0.62, 0.70, s.noise(0.0045, 15, 2, stretch=(0.3, 1, 1)))
    s.lay(ro * line * 0.6, (0.34, 0.085, 0.015), 0.6)
    s.high -= (ro + rw) * line * 0.0004
    earth = step(0.58, 0.72, s.noise(0.018, 16, 3))
    s.lay((ro + rw * 0.5) * earth * 0.55, (0.10, 0.065, 0.040), 0.9)
    s.lay(s.of('plum'), np.array([0.034, 0.008, 0.048]) * (0.6 + 0.9 * s.noise(0.02, 17))[:, None], 0.10)
    red = s.of('red')
    s.lay(red, np.array([0.56, 0.030, 0.014]) * (0.75 + 0.4 * s.noise(0.02, 18))[:, None], 0.12)
    s.lay(red * step(0.58, 0.80, s.noise(0.045, 19, 2)) * 0.7, (0.60, 0.22, 0.03), 0.14)
    sh = s.of('shroom')
    crackle = np.abs(s.noise(0.010, 20, 3) - 0.5)
    s.lay(sh, np.array([0.20, 0.105, 0.052]) * (0.55 + 0.9 * s.noise(0.012, 21))[:, None], 0.8)
    s.lay(sh * step(0.035, 0.010, crackle) * 0.8, (0.56, 0.44, 0.30), 0.85)
    s.lay(s.of('gill'), np.array([0.62, 0.52, 0.38]) * (0.5 + 0.7 * s.noise(0.0016, 22, 1))[:, None], 0.9)
    s.lay(s.of('stemw') + s.of('hair'), (0.60, 0.52, 0.40), 0.85)
    lk = s.of('leek')
    low = step(0.98, 0.80, y)
    s.lay(lk, np.array([0.78, 0.78, 0.70]) + (np.array([0.34, 0.52, 0.18]) - np.array([0.78, 0.78, 0.70])) * low[:, None], 0.35)
    fib = s.noise(0.0022, 23, 2, stretch=(1, 30, 1))
    s.lay(s.of('leekleaf'), np.array([0.045, 0.15, 0.055]) * (0.5 + 1.0 * fib)[:, None], 0.45)
    s.tone(0.8 + 0.4 * fib, lk)
    for k, c in enumerate(((0.52, 0.24, 0.06), (0.26, 0.035, 0.075))):
        b = s.of(f'bulb{k}')
        s.lay(b, np.array(c) * (0.55 + 0.9 * s.noise(0.006, 24 + k, 3))[:, None], 0.28)
    s.lay(s.of('net'), (0.62, 0.10, 0.03), 0.6)
    s.lay(s.of('rope'), np.array([0.34, 0.25, 0.13]) * (0.6 + 0.8 * s.noise(0.002, 26, 2))[:, None], 0.9)
    a.boards(s, 'wood', 27, (0.40, 0.27, 0.14), 0.8)
    tube = s.of('tube')
    s.lay(tube, '#ffffff', 0.3)
    s.glow = (tube[:, None] * np.array([1.0, 0.42, 0.86])).astype(np.float32)
    def stencil(d, w, h):
        from type import write
        write(d, '屋上農園', w / 2, 20, 150, '#16343a', 'dela-gothic-one', 400, middle=True)
        write(d, '21F  日照 六時間', w / 2, 210, 60, '#16343a', weight=800, middle=True)
    for k in range(6):
        i, j = k % 3, k // 3
        m = move(-0.525 + i * 0.525, (0.115, 0.045)[j], (-0.195, 0.220)[j]) @ rot_x(13)
        c = (m @ np.array([0.14 if k % 2 else -0.13, 0.050, 0.1766, 1]))[:3]
        s.stamp(a.label(900, 300, stencil), c, m[:3, 0], m[:3, 1], 0.19, depth=0.004, rough=0.85, wear=s.of('wood') * (0.35 + 0.65 * step(0.35, 0.55, s.noise(0.006, 28))))
    m_.cards(s, 0.8)
    food = s.of('cabbage', 'leaf', 'root', 'plum', 'red', 'shroom', 'leek', 'bulb', 'gill', 'stemw')
    keep = s.color.copy(), s.rough.copy()
    a.grime(s, 0.7)
    a.dust(s, 0.4)
    k = np.clip(food, 0, 1)
    s.color += (keep[0] - s.color) * (k * 0.75)[:, None]
    s.rough += (keep[1] - s.rough) * k * 0.85


GLOW = 2.0
