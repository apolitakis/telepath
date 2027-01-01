"""A market seller's place: spices, dried things and seeds by weight. 1.62 x 1.24 x 0.94 m. Buyers at +z, origin in the middle of the counter's top. See spices.md."""
import numpy as np
import stall as m_
from kit import ball, move, rot_x, rot_y, rot_z, scale, smooth

EYES = [((0.75, 0.95, 1.95), (0, 0.40, 0), 46), ((-0.45, 0.66, 1.05), (-0.25, 0.12, 0.05), 46)]
BEVEL = 0.0015
NEAR = 0.025
FAR = 0.14
SCALE = m_.SCALE | {'sack': 0.8, 'dust': 0.9, 'grain': 1.1, 'chili': 1.3, 'bulb': 1.1, 'jar': 0.7, 'lid': 0.8, 'rope': 0.5, 'paint': 0.7, 'tag': 1.8, 'star': 1.4, 'bark': 1.2}
# name, price of 100 g, color, how coarse, how steep
SORTS = [('唐辛子', '320', (0.46, 0.030, 0.010), 0.0012, 1.1), ('うこん', '280', (0.72, 0.30, 0.012), 0.0006, 1.2), ('花椒', '540', (0.20, 0.050, 0.035), 0.0044, 0.7), ('抹茶塩', '460', (0.16, 0.24, 0.035), 0.0007, 1.1),
         ('胡麻', '190', (0.58, 0.44, 0.24), 0.0026, 0.7), ('昨日の海', '時価', (0.055, 0.15, 0.24), 0.0030, 0.8), ('緑豆', '120', (0.10, 0.17, 0.035), 0.0048, 0.55), ('小豆', '150', (0.18, 0.022, 0.018), 0.0056, 0.55),
         ('桂皮粉', '420', (0.26, 0.105, 0.032), 0.0006, 1.2), ('黒胡椒', '380', (0.045, 0.034, 0.026), 0.0040, 0.7)]
AT = []


def sack(w, rng, k, x, z, r, h):
    """Burlap with its rim rolled down, and a hill in it."""
    name, price, color, grain, steep = SORTS[k]
    n, rows = 48, 15
    a, u = np.meshgrid(np.linspace(0, 2 * np.pi, n, endpoint=False), np.linspace(0, 1, rows), indexing='xy')
    p0, p1, p2 = rng.uniform(0, 6, 3)
    prof_r = np.interp(u, [0, 0.06, 0.35, 0.72, 0.84, 0.92, 0.97, 1.0], [0.84, 0.96, 1.05, 1.00, 1.06, 1.04, 0.96, 0.90])
    prof_y = np.interp(u, [0, 0.06, 0.35, 0.72, 0.84, 0.92, 0.97, 1.0], [0.0, 0.03, 0.34, 0.80, 0.86, 1.0, 1.0, 0.90])
    fold = 1 + 0.030 * np.sin(a * 7 + p0) * u + 0.022 * np.sin(a * 11 + p1 + u * 3) + 0.02 * np.sin(a * 3 + p2)
    sq = (np.abs(np.cos(a)) ** 3.2 + np.abs(np.sin(a)) ** 3.2) ** (-1 / 3.2)
    R = r * prof_r * fold * sq
    v = np.stack([x + R * np.cos(a), h * prof_y * (1 + 0.03 * np.sin(a * 5 + p1) * u), z + R * np.sin(a)], -1).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(rows - 1), np.arange(n), indexing='ij')
    q, s = (i * n + j).ravel(), (i * n + (j + 1) % n).ravel()
    f = np.concatenate([np.stack([q, q + n, s + n], 1), np.stack([q, s + n, s], 1)])
    w.add('sack', v, smooth(v, f), v[:, [0, 1]], f)
    # the hill, a little flattened on the side where the scoop goes in
    rings = 15
    a, u = np.meshgrid(np.linspace(0, 2 * np.pi, n, endpoint=False), np.linspace(0, 1, rings), indexing='xy')
    sq = (np.abs(np.cos(a)) ** 3.2 + np.abs(np.sin(a)) ** 3.2) ** (-1 / 3.2)
    R = r * 0.955 * u * (1 + (sq - 1) * u)
    hill = steep * r * 0.62 * (1 - u) ** 1.1 * (1 + 0.10 * np.sin(a * 2 + p0) * u + 0.06 * np.sin(a * 5 + p2) * u)
    Y = h * 0.90 + np.minimum(hill, steep * r * 0.52)
    v = np.stack([x + R * np.cos(a), Y, z + R * np.sin(a)], -1).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(rings - 1), np.arange(n), indexing='ij')
    q, s = (i * n + j).ravel(), (i * n + (j + 1) % n).ravel()
    f = np.concatenate([np.stack([q, s + n, q + n], 1), np.stack([q, s, s + n], 1)])
    f = f[np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1) > 1e-9]
    w.add(f"{'grain' if grain > 0.002 else 'dust'}{k}", v, smooth(v, f), v[:, [0, 2]], f)
    AT.append((x, z, r, h))
    return h * 0.90 + steep * r * 0.34


def scoop(w, mat='brushed'):
    """A tin scoop, its mouth toward -x."""
    n = 14
    for o, (sgn, q) in enumerate(((1, 1.0), (-1, 0.96))):
        v = []
        for x, r in ((-0.060, 0.026), (-0.020, 0.030), (0.020, 0.030)):
            v += [(x - (0.018 if x < -0.05 else 0) * (1 - abs(np.cos(t))), -r * q * np.sin(t), r * q * np.cos(t)) for t in np.linspace(0, np.pi, n)]
        v = np.array(v)
        f = np.array([t_ for i in range(2) for j in range(n - 1) for a in (i * n + j,) for t_ in ((a, a + 1, a + n + 1), (a, a + n + 1, a + n))])
        if sgn < 0:
            f = f[:, ::-1]
        w.add(mat, v, smooth(v, f), v[:, [0, 1]], f)
    w.poly(mat, [(0.0203, -0.030 * np.sin(t), 0.030 * np.cos(t)) for t in np.linspace(0, np.pi, n)], (1, 0, 0))
    w.poly(mat, [(0.0197, -0.030 * np.sin(t), 0.030 * np.cos(t)) for t in np.linspace(0, np.pi, n)], (-1, 0, 0))
    w.tube(mat, [(0.020, -0.010, 0), (0.085, -0.004, 0)], 0.0060, 10)


def build(w):
    rng = np.random.default_rng(7)
    m_.CARDS.clear(); AT.clear()
    # two rows of sacks, the back row on a step
    w.box('wood1', -0.79, 0, -0.34, 0.33, 0.120, -0.03, 0.004)
    for k in range(5):
        x = -0.668 + k * 0.225
        with w.push(move(0, 0.120, 0)):
            top = sack(w, rng, k, x, -0.185, 0.100, 0.155)
        m_.card(w, x + 0.01, 0.120 + 0.045, -0.070, SORTS[k][0], SORTS[k][1], wide=0.105, tall=0.066, lean=-9, stem=0, turn=float(rng.normal(0, 7)))
        y2 = sack(w, rng, k + 5, x, 0.120, 0.103, 0.135)
        m_.card(w, x - 0.01, 0.040, 0.240, SORTS[k + 5][0], SORTS[k + 5][1], wide=0.105, tall=0.066, lean=-9, stem=0, turn=float(rng.normal(0, 7)))
        if k in (0, 2, 3):
            with w.push(move(x + 0.03, 0.120 + top + 0.018, -0.18) @ rot_y(float(rng.uniform(-60, -20))) @ rot_z(24)):
                scoop(w)
        if k in (1, 4):
            with w.push(move(x + 0.02, y2 + 0.020, 0.115) @ rot_y(float(rng.uniform(-70, -20))) @ rot_z(22)):
                scoop(w, 'wood3')
    # flat trays at the front: star anise, sticks of cinnamon, small dried fish of no known kind
    for k, x in enumerate((-0.66, -0.34, -0.02)):
        m_.tray(w, 'wood2', x - 0.145, x + 0.145, 0.275, 0.455, 0.034, 0.007)
        if k == 0:
            for i, (a, b) in enumerate(m_.heap(rng, 64, x - 0.12, x + 0.12, 0.300, 0.430, 0.0165)):
                with w.push(move(a, 0.020 + float(rng.uniform(0, 0.012)), b) @ rot_y(float(rng.uniform(0, 360))) @ rot_x(float(rng.uniform(-35, 35)))):
                    for q in range(8):
                        with w.push(rot_y(45 * q)):
                            w.tube('star', [(0.001, 0, 0), (0.008, 0.0012, 0), (0.0155, 0, 0)], 0.0034, 5, taper=np.array([0.7, 1.0, 0.25]))
        elif k == 1:
            for i in range(30):
                with w.push(move(x + float(rng.normal(0, 0.012)), 0.014 + 0.0075 * (i // 9), 0.300 + (i % 9) * 0.0155) @ rot_y(float(rng.normal(0, 5)))):
                    w.tube('bark', [(-0.105, 0, 0), (0.105, 0, 0)], 0.0066, 9)
                    for s in (-1, 1):
                        w.tube('hole', [(s * 0.1052, 0.0008, 0), (s * 0.1056, 0.0008, 0)], 0.0042, 8)
        else:
            for i in range(95):
                with w.push(move(x + float(rng.uniform(-0.115, 0.115)), 0.012 + 0.00022 * i, float(rng.uniform(0.300, 0.430))) @ rot_y(float(rng.uniform(0, 360)))):
                    ball(w, 'mint', 0.0042, (0, 0, 0), 8, (4.4, 0.7, 1.1))
                    w.box('mint', -0.026, -0.0004, -0.004, -0.018, 0.0004, 0.004)
    for (x, big, small) in ((-0.66, '八角', '240'), (-0.34, '桂皮', '300'), (-0.02, '小魚', '名なし')):
        m_.card(w, x, 0.0, 0.458, big, small, wide=0.090, tall=0.052, stem=0.0, lean=-5)
    # a pair of scales with brass pans and a row of weights
    with w.push(move(0.575, 0, 0.20)):
        w.box('wood3', -0.16, 0, -0.065, 0.16, 0.034, 0.065, 0.005)
        w.lathe('brass', m_.soft([(0.030, 0.034), (0.026, 0.046), (0.010, 0.056), (0.008, 0.20), (0.014, 0.212), (0.008, 0.224), (0, 0.240)], 2), 24, crease=60)
        with w.push(move(0, 0.212, 0) @ rot_z(-5)):
            w.tube('brass', [(-0.150, 0.004, 0), (-0.07, 0.010, 0), (0, 0.004, 0), (0.07, 0.010, 0), (0.150, 0.004, 0)], 0.0045, 10, taper=np.array([0.6, 0.9, 1.3, 0.9, 0.6]))
            w.tube('brass', [(0, 0, 0.004), (0, -0.07, 0.005)], 0.0016, 6)
        for s, d in ((-1, 0.013), (1, -0.013)):
            with w.push(move(s * 0.149, 0.214 + d, 0)):
                for a in (0.3, 2.4, 4.5):
                    w.tube('brass', [(0, 0, 0), (0.058 * np.cos(a), -0.128, 0.058 * np.sin(a))], 0.0008, 5)
                w.lathe('brass', m_.soft([(0, -0.147), (0.040, -0.145), (0.062, -0.129), (0.064, -0.128), (0.060, -0.128), (0.039, -0.142), (0, -0.144)], 2), 36, crease=60)
                if s > 0:
                    w.lathe('dust0', m_.soft([(0.040, -0.142), (0.020, -0.128), (0, -0.121)], 2), 24, crease=70)
                else:
                    for q, r in ((-0.014, 0.011), (0.014, 0.008)):
                        with w.push(move(q, -0.143, 0.004)):
                            w.lathe('brass', [(r, 0), (r, r * 1.7), (r * 0.4, r * 1.8), (r * 0.4, r * 2.2), (r * 0.55, r * 2.5), (0, r * 2.7)], 18, crease=40)
    for k in range(5):
        r = 0.015 - 0.0022 * k
        with w.push(move(0.47 + 0.040 * k, 0, 0.335)):
            w.lathe('brass', [(r, 0), (r, r * 1.7), (r * 0.4, r * 1.8), (r * 0.4, r * 2.2), (r * 0.55, r * 2.5), (0, r * 2.7)], 20, crease=40)
    # jars of things that the seller doesn't sell to everybody
    for k, (x, z, r, h, c) in enumerate(((0.425, -0.20, 0.058, 0.20, '#4a1c0c'), (0.560, -0.235, 0.064, 0.25, '#8a5a18'), (0.700, -0.20, 0.056, 0.19, '#16323a'), (0.480, -0.060, 0.046, 0.14, '#5a5a20'), (0.620, -0.070, 0.050, 0.15, '#3a1030'))):
        with w.push(move(x, 0, z)):
            w.lathe('jar' + c, m_.soft([(0, 0), (r * 0.94, 0), (r, 0.010), (r, h * 0.78), (r * 0.80, h * 0.92), (r * 0.78, h)], 1), 40, crease=50)
            w.lathe('lid', [(r * 0.82, h * 0.96), (r * 0.84, h * 0.97), (r * 0.84, h * 1.08), (r * 0.78, h * 1.10), (0, h * 1.10)], 40, crease=40)
            w.lathe(f'tag{k}', [(r + 0.0005, h * 0.25), (r + 0.0005, h * 0.62)], 40)
    # strings of chilies, garlic in braids
    m_.rail(w, 1.20, -0.40)
    for x, many in ((-0.66, 66), (-0.50, 54), (0.10, 60), (0.66, 64)):
        w.tube('rope', [(x, 1.20, -0.385), (x + 0.005, 0.95, -0.385), (x, 1.17 - many * 0.0075, -0.385)], 0.0018, 5)
        for k in range(many):
            a, y = k * 2.399 + float(rng.normal(0, 0.3)), 1.165 - k * 0.0075
            l = float(rng.uniform(0.050, 0.072))
            d = np.array([np.cos(a), 0, np.sin(a)])
            p = np.array([x, y, -0.385])
            g = float(rng.uniform(0.25, 0.6))
            w.tube('chili', [p + d * 0.008, p + d * (0.008 + l * 0.35) + [0, -l * 0.16 - g * 0.01, 0], p + d * (0.008 + l * 0.52) + [0, -l * 0.52, 0], p + d * (0.008 + l * 0.48) + [0, -l * 0.95, 0]], 0.0062, 7, taper=np.array([0.55, 1.05, 0.75, 0.10]))
            w.tube('stem', [p, p + d * 0.010], 0.0018, 5)
    for x, many in ((-0.28, 13), (0.40, 15)):
        for k in range(many):
            y = 1.10 - k * 0.030
            with w.push(move(x + 0.024 * (-1) ** k, y, -0.380 + 0.008 * (k % 3)) @ rot_z(float((-1) ** k * 38)) @ rot_y(float(rng.uniform(0, 360)))):
                n = 20
                w.lathe('bulb', m_.soft([(0, -0.016), (0.012, -0.017), (0.026, -0.004), (0.021, 0.012), (0.006, 0.026), (0.004, 0.045), (0, 0.046)], 2), n, crease=80)
        w.tube('rope', [(x, 1.20, -0.388), (x, 1.10 - many * 0.030, -0.388)], 0.006, 7)
    # lengths of something like ribbon kelp
    for k in range(3):
        x = -0.12 + k * 0.075 - 0.03
        w.grid('kelp', (x - 0.03, 0.70 - 0.05 * k, -0.392), (x + 0.03, 0.70 - 0.05 * k, -0.392), (x - 0.03, 1.19, -0.392), 6, 24, bend=lambda p, n=None, k=k: p + np.stack([0.006 * np.sin(p[:, 1] * 20 + k), 0 * p[:, 0], 0.010 * np.sin(p[:, 1] * 26 + k * 2) + 0.006 * np.sin(p[:, 0] * 160)], 1))
    w.twin('kelp')


def age(s):
    import wear as a
    from type import write
    from wear import step
    p = a.basics(s, 0.3)
    t = a.tints(s)
    x, y, z = s.P.T
    weave = np.sin(x * 1500 + np.sin(y * 90)) * np.sin(y * 1500 + z * 700) + np.sin(z * 1500) * np.sin(y * 1500)
    sk = s.of('sack')
    s.lay(sk, np.array([0.36, 0.26, 0.14]) * (0.70 + 0.35 * s.noise(0.01, 3) + 0.16 * weave)[:, None], 0.95)
    s.high += sk * weave * 0.00022
    for k, (name, price, color, grain, steep) in enumerate(SORTS):
        on = s.of(f'dust{k}', f'grain{k}')
        if not on.any():
            continue
        n, big = s.noise(grain, 10 + k, 2), s.noise(0.02, 30 + k)
        s.lay(on, np.array(color) * (0.45 + 0.75 * n + 0.35 * big)[:, None], 0.95 if grain < 0.002 else 0.45)
        s.high += on * (n - 0.5) * grain * (0.55 if grain > 0.002 else 0.30)
        if k == 5:
            s.lay(on * step(0.66, 0.74, n), (0.75, 0.80, 0.82), 0.2)
    # spilled, next to where it was weighed
    for k, (px, pz, r, h) in enumerate(AT):
        sp = np.exp(-(((x - px) ** 2 + (z - pz - 0.06) ** 2) / (r * 1.05) ** 2)) * step(0.50, 0.70, s.noise(0.006, 50 + k, 2)) * (s.N[:, 1] > 0.3)
        s.lay(sp * s.of('wood') * 0.9, SORTS[k // 2 + 5 * (k % 2)][2], 0.95)
        s.lay(sk * np.exp(-(((x - px) ** 2 + (z - pz) ** 2) / (r * 1.1) ** 2)) * step(0.45, 0.8, s.noise(0.02, 60 + k)) * 0.45, SORTS[k // 2 + 5 * (k % 2)][2], 0.95)
    ch = s.of('chili')
    s.lay(ch, np.array([0.34, 0.016, 0.008]) * (0.45 + 1.0 * s.noise(0.012, 71))[:, None], 0.16)
    s.high += ch * (s.noise(0.004, 72, 3, stretch=(1, 3, 1)) - 0.5) * 0.0012
    s.lay(s.of('stem'), (0.16, 0.15, 0.05), 0.7)
    b = s.of('bulb')
    vein = s.noise(0.004, 73, 2, stretch=(1, 9, 1))
    s.lay(b, np.array([0.66, 0.60, 0.50]) * (0.75 + 0.4 * vein)[:, None], 0.5)
    s.lay(b * step(0.58, 0.70, s.noise(0.012, 74)) * 0.6, (0.42, 0.22, 0.30), 0.5)
    s.lay(s.of('rope'), np.array([0.34, 0.25, 0.13]) * (0.6 + 0.8 * s.noise(0.002, 75, 2))[:, None], 0.9)
    s.lay(s.of('star'), np.array([0.17, 0.060, 0.022]) * (0.5 + 1.0 * s.noise(0.004, 76))[:, None], 0.5)
    s.lay(s.of('bark'), np.array([0.34, 0.135, 0.045]) * (0.6 + 0.8 * s.noise(0.003, 77, 3, stretch=(9, 1, 1)))[:, None], 0.8)
    s.lay(s.of('hole'), (0.03, 0.012, 0.006), 0.9)
    s.lay(s.of('mint'), np.array([0.55, 0.58, 0.58]) * (0.6 + 0.7 * s.noise(0.003, 78))[:, None], 0.25, 0.5)
    for q in ('kelp', 'twin-kelp'):
        s.lay(s.of(q), np.array([0.030, 0.034, 0.018]) * (0.6 + 1.0 * s.noise(0.01, 79, 3, stretch=(1, 5, 1)))[:, None], 0.35)
    jar = s.of('jar')
    s.lay(jar, t * (0.35 + 1.2 * s.noise(0.010, 80))[:, None], 0.05)
    s.lay(s.of('lid'), np.array([0.34, 0.24, 0.11]) * (0.75 + 0.4 * s.noise(0.006, 81))[:, None], 0.85)
    for k in range(3):
        a.boards(s, f'wood{k + 1}', 82 + k, ((0.17, 0.10, 0.055), (0.34, 0.22, 0.12), (0.20, 0.08, 0.035))[k], 0.65)
    s.lay(s.of('brass') * step(0.35, 0.8, s.hollow + 0.5 * s.noise(0.01, 86)) * 0.6, (0.10, 0.055, 0.02), 0.6)
    for k, ((cx, cz, r, h), (big, small)) in enumerate(zip(((0.425, -0.20, 0.058, 0.20), (0.560, -0.235, 0.064, 0.25), (0.700, -0.20, 0.056, 0.19), (0.480, -0.060, 0.046, 0.14), (0.620, -0.070, 0.050, 0.15)),
                                                         (('夜更け', '大さじ一杯'), ('祖母の台所', '開けるな'), ('雨の匂い', '売切れ間近'), ('初恋', '苦い'), ('忘れ草', '三日分')))):
        m = np.eye(4); m[:3, 3] = cx, h * 0.25, cz
        def strip(d, w, hh, big=big, small=small):
            d.rectangle((0, 0, w, hh), '#efe6c8')
            for o in (w / 4, 3 * w / 4):
                size = min(150, int(w * 0.42 / len(big)))
                write(d, big, o, hh * 0.36 - size / 2, size, '#1a1a1c', 'yuji-mai', 400, middle=True)
                write(d, small, o, hh * 0.70, 58, '#a81a14', 'yuji-mai', 400, middle=True)
        s.wrap(a.label(1500, 340, strip), m, 0, h * 0.37, s.of(f'tag{k}'), turn=90 + 8 * (k - 2), rough=0.7)
    m_.cards(s, 0.6)
    keep = s.color.copy()
    a.grime(s, 0.55)
    a.dust(s, 0.35)
    food = s.of('dust', 'grain', 'chili', 'bulb', 'star', 'mint')
    s.color += (keep - s.color) * (food * 0.85)[:, None]
