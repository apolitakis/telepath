"""A market seller's place: the night's catch on ice. 1.62 x 1.24 x 0.94 m. Buyers at +z, origin in the middle of the counter's top. See catch.md."""
import numpy as np
import stall as m_
from kit import ball, move, rot_x, rot_y, rot_z, scale, smooth

EYES = [((0.75, 0.95, 1.95), (0, 0.34, 0), 46), ((-0.40, 0.62, 1.05), (-0.20, 0.10, 0.1), 46)]
BEVEL = 0.0015
NEAR = 0.025
FAR = 0.14
SCALE = m_.SCALE | {'foam': 0.9, 'ice': 0.6, 'fish': 1.5, 'squid': 1.1, 'crab': 1.2, 'shell': 1.3, 'paint': 0.7, 'net': 0.6, 'leaf': 0.8, 'wood': 0.6}
FISH, SQUID = [], []
# length, how high, how fat, back, side, belly, fin, stripes
KINDS = dict(
    mackerel=(0.33, 0.20, 0.15, (0.020, 0.075, 0.095), (0.42, 0.48, 0.50), (0.72, 0.72, 0.68), (0.10, 0.12, 0.12), 'waves'),
    snapper=(0.36, 0.40, 0.18, (0.42, 0.045, 0.030), (0.62, 0.16, 0.11), (0.80, 0.52, 0.46), (0.48, 0.05, 0.03), 'dots'),
    sardine=(0.19, 0.20, 0.13, (0.020, 0.050, 0.090), (0.55, 0.60, 0.62), (0.78, 0.78, 0.76), (0.16, 0.17, 0.17), 'spots'),
    tuna=(0.95, 0.30, 0.25, (0.006, 0.010, 0.020), (0.22, 0.25, 0.28), (0.62, 0.63, 0.62), (0.03, 0.03, 0.035), 'plain'))


def fish(w, kind, bend=0.0, cut=1.0):
    """On its side: nose toward +x, back toward -z, seen from +y. cut < 1 leaves only the front part."""
    long, high, fat, *_ = KINDS[kind]
    k = len(FISH)
    FISH.append((w.at.copy(), kind, bend))
    n, rings = (40, 26) if long > 0.25 else (26, 16)
    t = np.linspace(0, cut, n) ** 1.1 * (1 if cut == 1 else cut ** -0.1)
    body = np.interp(t, [0, 0.03, 0.10, 0.22, 0.38, 0.55, 0.72, 0.86, 0.93, 1.0], [0.10, 0.34, 0.66, 0.92, 1.0, 0.90, 0.60, 0.26, 0.15, 0.13])
    from numpy import convolve
    body = convolve(np.pad(body, 2, 'edge'), np.ones(5) / 5, 'valid')
    body[0] = 0.004
    thick = body * (1 - 0.45 * t ** 2)
    x = (0.5 - t) * long
    off = bend * (x / long) ** 2 * long
    a = np.linspace(0, 2 * np.pi, rings, endpoint=False)
    belly = 1 + 0.12 * (np.sin(np.pi * np.clip(t * 1.5, 0, 1)))
    v = np.stack([np.repeat(x[:, None], rings, 1), fat * long * 0.5 * thick[:, None] * np.sin(a), off[:, None] - high * long * 0.5 * body[:, None] * np.cos(a) * np.where(np.cos(a) < 0, belly[:, None], 1)], -1)
    p = v.reshape(-1, 3)
    i, j = np.meshgrid(np.arange(n - 1), np.arange(rings), indexing='ij')
    q, r = (i * rings + j).ravel(), (i * rings + (j + 1) % rings).ravel()
    f = np.concatenate([np.stack([q, r, r + rings], 1), np.stack([q, r + rings, q + rings], 1)])
    if np.cross(p[f[0, 1]] - p[f[0, 0]], p[f[0, 2]] - p[f[0, 0]])[1] * p[f[0, 0], 1] < 0:
        f = f[:, ::-1]
    c = p[f].mean(1) - np.array([0, 0, 1]) * (bend * (p[f].mean(1)[:, 0:1] / long) ** 2 * long)
    nn = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]])
    if (nn[:, 1:] * c[:, 1:]).sum() < 0:
        f = f[:, ::-1]
    w.add(f'fish{k:02d}', p, smooth(p, f), p[:, [0, 2]], f)
    if cut < 1:
        end = p[-rings:]
        w.poly('flesh', end if True else end[::-1], (-1, 0, 0))
    L, H = long, high * long * 0.5
    fin = f'fin{k:02d}'
    def blade(pts, y=0.0, lean=0.0):
        with w.push(move(0, y, 0) @ rot_x(90 + lean)):
            pts = [(a_, b_) for a_, b_ in pts]
            if sum(p_[0] * q_[1] - q_[0] * p_[1] for p_, q_ in zip(pts, pts[1:] + pts[:1])) < 0:
                pts = pts[::-1]
            w.extrude(fin, pts, -0.0007, 0.0007)
    at = lambda u: bend * (u / L) ** 2 * L  # noqa: E731
    if cut == 1:
        e = at(-0.48 * L)
        for s in (-1, 1):
            blade([(-0.46 * L, e), (-0.47 * L, e + s * 0.10 * H), (-0.56 * L, e + s * 0.55 * H), (-0.645 * L, e + s * 0.98 * H), (-0.60 * L, e + s * 0.50 * H), (-0.56 * L, e)])
        blade([(-0.14 * L, at(-.14 * L) + 0.58 * H), (-0.20 * L, at(-.2 * L) + 1.02 * H), (-0.30 * L, at(-.3 * L) + 0.62 * H), (-0.33 * L, at(-.33 * L) + 0.34 * H)])
    blade([(0.14 * L, -0.90 * H), (0.08 * L, -1.38 * H), (0.00 * L, -1.24 * H), (-0.10 * L, -1.20 * H), (-0.22 * L, -0.82 * H), (-0.20 * L, -0.55 * H)] if cut == 1 else [(0.14 * L, -0.90 * H), (0.08 * L, -1.3 * H), (0.03 * L, -1.1 * H), (0.03 * L, -0.9 * H)])
    top = fat * long * 0.5
    if cut == 1:
        with w.push(move(0.22 * L, top * 0.93, 0.25 * H) @ rot_z(-9) @ rot_x(90)):
            w.extrude(fin, [(0, 0), (-0.07 * L, 0.10 * H), (-0.17 * L, -0.02 * H), (-0.16 * L, -0.26 * H), (-0.05 * L, -0.20 * H)][::-1], -0.0008, 0.0006)
    ex, ey = 0.385 * L, -0.16 * H
    r = (0.022 if kind != 'sardine' else 0.027) * L * (1 if kind != 'tuna' else 0.85)
    ring = float(np.interp(0.115, t, thick)) * fat * long * 0.5
    ball(w, 'white', r, (ex, ring * 0.97 - r * 0.28, ey), 18, (1, 0.62, 1))
    ball(w, 'pupil', r * 0.60, (ex, ring * 0.97 + r * 0.04, ey), 14, (1, 0.62, 1))


def squid(w, long=0.20):
    k = len(SQUID)
    SQUID.append(w.at.copy())
    with w.push(rot_z(90) @ __import__('kit').scale(1, 1, 1)):
        w.lathe(f'squid{k}', m_.soft([(0.026, 0), (0.032, -0.0 + long * 0.12), (0.031, long * 0.5), (0.018, long * 0.85), (0, long)], 2), 26, crease=80)
    with w.push(move(-long * 0.74, 0.002, 0) @ rot_x(90)):
        w.extrude(f'squid{k}', m_.soft([(-long * 0.24, 0), (-long * 0.05, long * 0.30), (long * 0.16, long * 0.10), (long * 0.18, 0), (long * 0.16, -long * 0.10), (-long * 0.05, -long * 0.30), (-long * 0.24, 0)], 2)[::-1][:-1], -0.002, 0.002, 0.001)
    ball(w, f'squid{k}', 0.023, (0.012, 0.0, 0), 18, (1.2, 0.9, 1))
    for s in (-1, 1):
        ball(w, 'white', 0.0085, (0.024, 0.004, s * 0.018), 12)
        ball(w, 'pupil', 0.0058, (0.025, 0.006, s * 0.022), 10)
    for q in range(8):
        g = (q - 3.5) * 0.17
        e = np.linspace(0, 1, 9)
        w.tube(f'squid{k}', [(0.036 + 0.085 * u * np.cos(g), 0.002 - 0.016 * u + 0.006 * np.sin(u * 5 + q), 0.085 * u * np.sin(g) + 0.007 * np.sin(u * 6 + q * 2)) for u in e], 0.0046, 7, taper=1 - 0.85 * e)


def crab(w, r=0.062):
    ball(w, 'crab', r, (0, 0.022, 0), 30, (1.22, 0.42, 0.86))
    for s in (-1, 1):
        for q in range(4):
            g = np.radians(-38 + q * 24)
            d = np.array([s * np.cos(g), 0, -np.sin(g)])
            p0 = d * r * 1.0 + [0, 0.020, 0]
            p1, p2, p3 = p0 + d * 0.045 + [0, 0.024, 0], p0 + d * 0.088 + [0, 0.004, 0], p0 + d * 0.118 + [0, -0.020, 0]
            for a, b, h in ((p0, p1, 0.0062), (p1, p2, 0.0052), (p2, p3, 0.0036)):
                w.tube('crab', [a, (a + b) / 2, b], h, 8, taper=np.array([0.8, 1.05, 0.72]))
        q0, q1 = np.array([s * r * 0.95, 0.022, r * 0.55]), np.array([s * r * 1.45, 0.032, r * 1.05])
        w.tube('crab', [q0, (q0 + q1) / 2, q1], 0.0085, 10, taper=np.array([0.8, 1.05, 0.9]))
        ball(w, 'crab', 0.017, tuple(q1 + [0, -0.003, 0.014]), 16, (0.9, 0.75, 1.25))
        for o, b in ((-0.007, 0.34), (0.007, -0.34)):
            w.tube('claw', [q1 + [o, 0, 0.030], q1 + [o + b * 0.016, 0, 0.046], q1 + [o * 0.3, 0, 0.060]], 0.0058, 8, taper=np.array([1, 0.85, 0.25]))
        w.tube('crab', [(s * 0.014, 0.040, r * 0.72), (s * 0.016, 0.050, r * 0.84)], 0.0022, 6)
        ball(w, 'pupil', 0.0042, (s * 0.0165, 0.0525, r * 0.86), 10)


def build(w):
    rng = np.random.default_rng(5)
    m_.CARDS.clear(); FISH.clear(); SQUID.clear()
    lump = np.random.default_rng(8).uniform(0, 6.28, (26, 2))
    way = np.random.default_rng(9).normal(0, 1, (26, 2)) * np.linspace(40, 260, 26)[:, None]
    def crushed(x, z):
        h = sum(np.sin(x * a + z * b + p) / (6 + i) for i, ((a, b), (p, _)) in enumerate(zip(way, lump)))
        return np.abs(h)
    # the big bed: a steel tray tilted toward whoever buys
    with w.push(move(-0.22, 0.075, 0.02) @ rot_x(11)):
        m_.tray(w, 'steel', -0.57, 0.57, -0.36, 0.36, 0.055, 0.004)
        edge = lambda x, z: np.clip(np.minimum(0.565 - np.abs(x), 0.355 - np.abs(z)) / 0.03, 0, 1)  # noqa: E731
        m_.field(w, 'ice', -0.565, 0.565, -0.355, 0.355, lambda x, z: 0.030 + 0.016 * edge(x, z) + 0.016 * crushed(x, z), 130, 84)
        y = 0.062
        for k in range(5):
            with w.push(move(-0.33 + 0.006 * k, y + 0.005, -0.27 + k * 0.066) @ rot_y(float(rng.normal(-14, 2.5))) @ rot_x(float(rng.normal(0, 5)))):
                fish(w, 'mackerel', 0.10)
        for k, (x, z, turn) in enumerate(((0.12, -0.235, -6), (0.14, -0.075, 4))):
            with w.push(move(x, y + 0.012, z) @ rot_y(turn)):
                fish(w, 'snapper', 0.05)
        for k in range(11):
            with w.push(move(0.43 + float(rng.normal(0, 0.006)), y + 0.002, -0.31 + k * 0.040) @ rot_y(float(rng.normal(0, 4)))):
                fish(w, 'sardine', 0.06)
        for k in range(3):
            with w.push(move(0.205 + 0.012 * k, y + 0.018, 0.085 + k * 0.088) @ rot_y(float(rng.normal(6, 5)))):
                squid(w)
        # the head of a tuna, which has seen the most, and what was behind it
        with w.push(move(-0.715, y + 0.045, 0.165) @ rot_y(5)):
            fish(w, 'tuna', 0.0, 0.30)
        for k, (x, z, t, l) in enumerate(((-0.115, 0.120, 12, 0.17), (-0.110, 0.205, 7, 0.19), (-0.125, 0.285, 10, 0.16))):
            with w.push(move(x, y - 0.002, z) @ rot_y(t)):
                w.box('leaf', -l / 2 - 0.018, 0, -0.040, l / 2 + 0.018, 0.0015, 0.040)
                w.box('flesh', -l / 2, 0.002, -0.029, l / 2, 0.040, 0.029, 0.007)
        m_.card(w, -0.115, y + 0.030, 0.325, '赤身 2600', '', wide=0.12, tall=0.05, stem=0.0, lean=-20)
        # leaves of bamboo under the good ones, and lemons
        for x, z, t in ((0.00, -0.17, 24), (0.27, -0.16, -30), (0.10, 0.02, 12), (-0.10, 0.02, -18)):
            with w.push(move(x, y - 0.004, z) @ rot_y(t) @ rot_x(90)):
                w.extrude('leaf', m_.soft([(-0.11, 0), (-0.02, 0.018), (0.08, 0.010), (0.13, 0), (0.08, -0.010), (-0.02, -0.018), (-0.11, 0)], 2)[:-1], -0.0006, 0.0006)
        m_.card(w, -0.50, y, -0.015, 'さば 350', '港の灯を見た', wide=0.14, tall=0.076, stem=0.045)
        m_.card(w, -0.44, y, 0.325, '頭 4000', '一番よく見た', wide=0.14, tall=0.072, stem=0.0, lean=-20)
        m_.card(w, 0.07, y, 0.055, '鯛 1900', '月を見ていた', wide=0.14, tall=0.078, stem=0.06)
        m_.card(w, 0.43, y, 0.205, 'いわし 90', '仲間だけ', wide=0.13, tall=0.072, stem=0.04)
        m_.card(w, 0.06, y, 0.290, 'いか 480', '網の底', wide=0.13, tall=0.072, stem=0.035)
    w.box('black', -0.78, 0, -0.33, 0.34, 0.135, -0.22, 0.004)
    w.box('black', -0.78, 0, 0.24, 0.34, 0.012, 0.35, 0.002)
    # boxes of foam: crabs that still move, clams in salt water
    for k, (z0, z1, y0) in enumerate(((-0.40, 0.02, 0.0), (0.05, 0.43, 0.0))):
        m_.tray(w, 'foam', 0.42, 0.79, z0, z1, 0.120, 0.020, y0)
        if k == 0:
            m_.field(w, 'ice', 0.440, 0.770, z0 + 0.02, z1 - 0.02, lambda x, z: 0.060 + 0.018 * crushed(x, z), 46, 54)
            for x, z, t in ((0.535, -0.27, 24), (0.665, -0.13, -40), (0.545, -0.08, 160)):
                with w.push(move(x, 0.078, z) @ rot_y(t) @ scale(0.78)):
                    crab(w, 0.050)
        else:
            w.box('sea', 0.440, 0.010, 0.07, 0.770, 0.072, 0.41, 0)
            for x, z in m_.heap(rng, 62, 0.465, 0.745, 0.095, 0.385, 0.030):
                with w.push(move(x, 0.070 + float(rng.uniform(-0.004, 0.012)), z) @ rot_y(float(rng.uniform(0, 360))) @ rot_x(float(rng.uniform(-35, 35)))):
                    for s in (-1, 1):
                        ball(w, f'shell{int(rng.integers(0, 4))}', 0.021, (0, 0.0015 * s, 0), 18, (1.15, 0.40, 0.92))
    m_.card(w, 0.63, 0.120, -0.01, 'かに 2200', '横だけ見ていた', wide=0.16, tall=0.082, stem=0.02)
    m_.card(w, 0.60, 0.120, 0.405, 'あさり 一山 300', '何も言わない', wide=0.18, tall=0.075, stem=0.015)
    m_.rail(w, 1.20, -0.40, (-0.62, -0.30, 0.02, 0.34, 0.66))
    # a balance on the rail, dried squid, a lamp of glass from a boat
    with w.push(move(-0.62, 1.145, -0.385)):
        with w.push(move(0, -0.13, 0) @ rot_x(90)):
            w.lathe('paint#e8e4d8', [(0, -0.016), (0.072, -0.016), (0.074, -0.014), (0.074, 0.010), (0.070, 0.012)], 44, crease=40)
            w.lathe('dial', [(0.070, 0.0095), (0, 0.0096)], 44)
            w.lathe('black', [(0.005, 0.009), (0.005, 0.013), (0, 0.013)], 12)
        w.box('red', -0.0012, -0.185, 0.0112, 0.0012, -0.125, 0.0120)
        w.tube('steel', [(0, 0, 0), (0, -0.058, 0)], 0.003, 8)
        w.tube('steel', [(0, -0.20, 0), (0, -0.26, 0)], 0.003, 8)
        w.lathe('brushed', m_.soft([(0, -0.465), (0.08, -0.455), (0.125, -0.425), (0.128, -0.420), (0.122, -0.420), (0.08, -0.448), (0, -0.458)], 2), 44, crease=60)
        for a in (0.5, 2.6, 4.7):
            w.tube('steel', [(0, -0.26, 0), (0.125 * np.cos(a), -0.421, 0.125 * np.sin(a))], 0.0012, 5)
    for x, many in ((-0.30, 3), (0.34, 3)):
        for k in range(many):
            with w.push(move(x + (k - 1) * 0.085, 1.05 - 0.02 * (k % 2), -0.388) @ rot_z(float(rng.normal(0, 4))) @ rot_y(float(rng.normal(0, 14)))):
                e = m_.soft([(0, 0.10), (0.050, 0.055), (0.034, 0.030), (0.040, -0.060), (0.020, -0.095), (-0.020, -0.095), (-0.040, -0.060), (-0.034, 0.030), (-0.050, 0.055), (0, 0.10)], 2)[:-1]
                w.extrude('dried', e[::-1], -0.0012, 0.0012)
                for q in range(7):
                    g = (q - 3) * 0.006
                    w.tube('dried', [(g, -0.092, 0), (g * 1.8 + 0.004 * np.sin(q), -0.14, 0.004 * np.cos(q * 2)), (g * 2.4 + 0.008 * np.sin(q * 3), -0.185 - 0.01 * (q % 3), 0.008 * np.sin(q))], 0.0018, 5, taper=np.array([1, 0.8, 0.4]))
                w.tube('steel', [(0, 0.09, 0), (0, 0.155, 0)], 0.0008, 5)
    with w.push(move(0.02, 0.93, -0.385)):
        ball(w, 'glassy', 0.085, (0, 0, 0), 30)
        for q in range(8):
            a = np.pi * q / 8
            w.tube('rope', [(0.0875 * np.sin(u) * np.cos(a), 0.0875 * np.cos(u), 0.0875 * np.sin(u) * np.sin(a)) for u in np.linspace(0, 2 * np.pi, 33)[:-1]], 0.0022, 5, closed=True)
        for u in (0.8, 1.57, 2.34):
            w.tube('rope', [(0.0885 * np.sin(u) * np.cos(a), 0.0885 * np.cos(u), 0.0885 * np.sin(u) * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 33)[:-1]], 0.0022, 5, closed=True)
        w.tube('rope', [(0, 0.085, 0), (0, 0.215, 0)], 0.003, 6)
    # knife, board, sprayer, a roll of paper
    with w.push(move(0.66, 1.145, -0.385)):
        w.lathe('paint#c8c0a8', [(0.052, -0.34), (0.052, -0.06)], 36)
        for s, y in ((1, -0.06), (-1, -0.34)):
            w.lathe('black', [(0.052, y - 0.0005), (0.018, y)][::s], 36)
        w.tube('steel', [(0, 0, 0), (0, -0.36, 0)], 0.004, 8)


def age(s):
    import wear as a
    from type import write
    from wear import step
    p = a.basics(s, 0.3)
    t = a.tints(s)
    x, y, z = s.P.T
    ice = s.of('ice')
    g, h = s.noise(0.006, 3, 3), s.noise(0.0022, 4, 2)
    s.lay(ice, np.array([0.62, 0.70, 0.74]) * (0.55 + 0.7 * g)[:, None], 0.10)
    s.rough += ice * (h - 0.4) * 0.5
    s.high += ice * ((g - 0.5) * 0.0060 + (h - 0.5) * 0.0024)
    s.lay(s.of('foam'), np.array([0.74, 0.75, 0.74]) * (0.94 + 0.12 * s.noise(0.003, 6, 1))[:, None], 0.75)
    s.high += s.of('foam') * (s.noise(0.0035, 6, 1) - 0.5) * 0.0005
    for k, (m, kind, bend) in enumerate(FISH):
        long, high, fat, back, side, belly, fin, mark = KINDS[kind]
        on = s.of(f'fish{k:02d}')
        if not on.any():
            continue
        q = (s.P - m[:3, 3]) @ m[:3, :3]
        u = 0.5 - q[:, 0] / long                                  # 0 nose, 1 tail
        v = -(q[:, 2] - bend * (q[:, 0] / long) ** 2 * long) / (high * long * 0.5)       # 1 back, -1 belly
        v += (s.noise(0.02, 40 + k) - 0.5) * 0.16
        c = np.array(belly) + (np.array(side) - belly) * step(-0.75, -0.25, v)[:, None]
        c = c + (np.array(back) - c) * step(0.10, 0.48, v)[:, None]
        if mark == 'waves':
            wave = step(0.25, 0.6, np.sin(u * 95 + 2.4 * np.sin(v * 9 + 1.1 * np.sin(u * 30)))) * step(0.12, 0.3, v) * (u > 0.2) * (u < 0.92)
            c = c * (1 - 0.82 * wave[:, None])
        if mark == 'dots':
            c = c + np.array([0.02, 0.22, 0.42]) * (step(0.72, 0.78, s.noise(0.007, 60 + k, 1)) * step(-0.1, 0.2, v) * (u > 0.24))[:, None]
        if mark == 'spots':
            for i in range(7):
                c = c * (1 - 0.8 * np.exp(-(((u - 0.30 - i * 0.075) / 0.013) ** 2 + ((v - 0.08) / 0.10) ** 2))[:, None])
        # scales, a gill, a mouth, a wet sheen
        scale = np.abs(np.sin((u * long / 0.0042 + v * 0.5) * np.pi) * np.sin((v * high * long * 0.5 / 0.0036) * np.pi))
        body = (u > 0.235) * (u < 0.9)
        s.lay(on, c * (0.82 + 0.34 * scale * body)[:, None], 0.16)
        s.high += on * body * scale * 0.00016
        gill = np.exp(-((u - 0.235 - 0.045 * np.clip(1 - v * v, 0, 1)) / 0.0045) ** 2) * (np.abs(v) < 0.72)
        s.lay(on * gill * 0.85, (0.10, 0.012, 0.010), 0.3)
        mouth = np.exp(-((v + 0.28 + u * 2.2) / 0.09) ** 2) * (u < 0.075)
        s.lay(on * mouth * 0.9, (0.03, 0.012, 0.012), 0.3)
        s.metal += on * step(-0.5, 0.0, v) * step(0.5, 0.1, v) * 0.45 * (kind != 'snapper')
        ray = 0.6 + 0.5 * np.sin(np.arctan2(q[:, 2], q[:, 0] + 0.2 * long) * 160)
        s.lay(s.of(f'fin{k:02d}'), np.array(fin) * ray[:, None] * 1.4, 0.25)
    s.lay(s.of('white'), (0.70, 0.66, 0.50), 0.05)
    s.lay(s.of('pupil'), (0.004, 0.004, 0.005), 0.03)
    vein = np.abs(np.sin((x * 0.5 + z * 1.0 + 0.02 * s.noise(0.04, 20)) * 190))
    s.lay(s.of('flesh'), np.array([0.34, 0.018, 0.016]) * (0.75 + 0.5 * s.noise(0.006, 19))[:, None], 0.14)
    s.lay(s.of('flesh') * step(0.10, 0.02, vein) * 0.5, (0.62, 0.25, 0.20), 0.16)
    sq = s.of('squid')
    freckle = step(0.56, 0.62, s.noise(0.0022, 21, 1)) * (0.4 + 0.8 * s.noise(0.02, 22))
    s.lay(sq, (0.72, 0.60, 0.56), 0.10)
    s.lay(sq * freckle * 0.8, (0.30, 0.055, 0.045), 0.12)
    cr = s.of('crab')
    s.lay(cr, np.array([0.30, 0.060, 0.022]) * (0.5 + 1.0 * s.noise(0.012, 23))[:, None], 0.22)
    s.lay(cr * step(0.60, 0.70, s.noise(0.004, 24, 2)) * 0.7, (0.55, 0.26, 0.12), 0.3)
    s.high += cr * (s.noise(0.003, 25, 2) - 0.5) * 0.0009
    s.lay(s.of('claw'), (0.05, 0.015, 0.012), 0.2)
    for k, c in enumerate(((0.34, 0.29, 0.22), (0.20, 0.17, 0.13), (0.45, 0.38, 0.28), (0.12, 0.11, 0.10))):
        ring = 0.5 + 0.5 * np.sin(np.hypot(s.noise(0.05, 31, 1) * 0.5, 0.0) * 300 + s.P[:, 1] * 2400)
        s.lay(s.of(f'shell{k}'), np.array(c) * (0.45 + 0.6 * ring + 0.4 * s.noise(0.004, 32 + k))[:, None], 0.28)
    s.lay(s.of('sea'), (0.06, 0.09, 0.08), 0.03)
    s.lay(s.of('leaf'), np.array([0.05, 0.16, 0.035]) * (0.7 + 0.6 * s.noise(0.002, 33, 2, stretch=(20, 1, 1)))[:, None], 0.3)
    s.lay(s.of('dried'), np.array([0.34, 0.17, 0.075]) * (0.6 + 0.8 * s.noise(0.012, 34))[:, None], 0.55)
    s.lay(s.of('glassy'), (0.018, 0.11, 0.095), 0.04)
    s.lay(s.of('rope'), np.array([0.26, 0.20, 0.12]) * (0.6 + 0.8 * s.noise(0.002, 35, 2))[:, None], 0.9)
    s.lay(s.of('red'), (0.5, 0.02, 0.01), 0.4)
    def dial(d, w, h):
        d.ellipse((0, 0, w - 1, h - 1), '#f4f0e0')
        for i in range(40):
            q = np.radians(i * 9 - 90)
            r0 = 0.36 if i % 5 == 0 else 0.41
            d.line((w / 2 + w * r0 * np.cos(q), h / 2 + h * r0 * np.sin(q), w / 2 + w * 0.46 * np.cos(q), h / 2 + h * 0.46 * np.sin(q)), '#1a1a1c', 9 if i % 5 == 0 else 4)
        for i in range(8):
            q = np.radians(i * 45 - 90)
            write(d, str(i), w / 2 + w * 0.28 * np.cos(q), h / 2 + h * 0.28 * np.sin(q) - 42, 84, '#1a1a1c', weight=800, middle=True)
        write(d, '夜市 秤組合', w / 2, h * 0.60, 50, '#a81a14', weight=800, middle=True)
    s.lay(s.of('dial'), '#f4f0e0', 0.35)
    s.stamp(a.label(800, 800, dial), (-0.62, 1.015, -0.3755), (1, 0, 0), (0, 1, 0), 0.138, depth=0.004, rough=0.3, wear=s.of('dial'))
    def box(d, w, h):
        write(d, '新月港', w / 2, 30, 210, '#1a4a9a', 'dela-gothic-one', 400, middle=True)
        write(d, '鮮魚 取扱注意', w / 2, 270, 74, '#1a4a9a', weight=800, middle=True)
    for z1 in (0.43, 0.02):
        s.stamp(a.label(900, 380, box), (0.605, 0.060, z1), (1, 0, 0), (0, 1, 0), 0.24, depth=0.004, rough=0.7, wear=s.of('foam') * (0.55 + 0.45 * step(0.3, 0.5, s.noise(0.006, 36))))
    # blood and water
    wet = step(0.56, 0.72, s.noise(0.05, 37)) * (ice + s.of('foam'))
    s.lay(wet * 0.20, (0.35, 0.05, 0.04), 0.15)
    m_.cards(s, 0.6)
    a.scratches(s, s.of('steel', 'brushed') + p, 140, seed=38, long=0.03)
    k = ice + s.of('fish', 'fin', 'squid', 'crab', 'white', 'pupil', 'sea', 'shell')
    keep = s.color.copy(), s.rough.copy()
    a.grime(s, 0.6)
    a.dust(s, 0.35)
    s.color += (keep[0] - s.color) * (np.clip(k, 0, 1) * 0.92)[:, None]
    s.rough += (keep[1] - s.rough) * np.clip(k, 0, 1) * 0.95
