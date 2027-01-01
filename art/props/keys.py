"""A market seller's place: keys, locks, and whatever they once opened. 1.62 x 1.24 x 0.94 m. Buyers at +z, origin in the middle of the counter's top. See keys.md."""
import numpy as np
import stall as m_
from kit import ball, circle, move, rot_x, rot_y, rot_z, rounded, scale

EYES = [((0.75, 0.95, 1.95), (0, 0.48, 0), 46), ((-0.45, 0.80, 1.00), (-0.25, 0.42, -0.1), 46)]
BEVEL = 0.0010
NEAR = 0.02
FAR = 0.12
SCALE = m_.SCALE | {'key': 1.3, 'panel': 0.45, 'paint': 0.7, 'lock': 1.1, 'brass': 1.0, 'brushed': 0.8, 'wood': 0.5, 'felt': 0.5, 'hook': 0.8, 'enamel': 0.7}
METAL = ('brass', 'steel', 'nickel', 'brass', 'nickel', 'black')


def key(w, rng, mat, kind=0, big=1.0):
    """Hangs from its ring at the origin, flat toward +z."""
    with w.push(scale(big)):
        if kind == 0:       # for a door: a round head, a flat blade with cuts
            out = circle(0.0115, 22, 0, -0.008)
            h = circle(0.0030, 10, 0, -0.0005)
            for a, b in ((0, 1),):
                # a head with a hole, in two halves so that it stays an outline without one
                n = len(out); m = len(h)
                for s, ang in ((1, np.linspace(-np.pi / 2, np.pi / 2, 12)), (-1, np.linspace(np.pi / 2, 3 * np.pi / 2, 12))):
                    o = [(0.0115 * np.cos(t), -0.008 + 0.0115 * np.sin(t)) for t in ang]
                    i = [(0.0030 * np.cos(t), -0.0005 + 0.0030 * np.sin(t)) for t in ang[::-1]]
                    w.extrude(mat, o + i, -0.0010, 0.0010, 0.0003)
            cuts = rng.uniform(0.0, 0.0026, 6)
            right = []
            for k, c in enumerate(cuts):
                y = -0.022 - k * 0.0042
                right += [(0.0040, y), (0.0040 - c, y - 0.0014), (0.0040 - c, y - 0.0026)]
            pts = [(-0.0040, -0.0175), (-0.0040, -0.047), (-0.0008, -0.0505)] + right[::-1] + [(0.0040, -0.0175)]
            w.extrude(mat, pts, -0.0009, 0.0009, 0.0002)
        elif kind == 1:     # old and long: a bow, a round shaft, a bit
            t = np.linspace(0, 2 * np.pi, 21)[:-1]
            w.tube(mat, [(0.0105 * np.cos(a), -0.009 + 0.0090 * np.sin(a) * (1 + 0.18 * np.cos(2 * a)), 0) for a in t], 0.0016, 7, closed=True)
            w.lathe(mat, [(0, -0.074), (0.0022, -0.0735), (0.0022, -0.030), (0.0034, -0.029), (0.0034, -0.026), (0.0022, -0.025), (0.0026, -0.018)], 10, crease=40)
            d = float(rng.uniform(0.008, 0.012))
            w.box(mat, 0.0015, -0.072, -0.0009, d, -0.0685, 0.0009, 0.0002); w.box(mat, 0.0015, -0.066, -0.0009, d * 0.8, -0.061, 0.0009, 0.0002)
        else:               # a card of plastic with a chip, for doors that think
            hue = ('#d8d4c8', '#1c4a8a', '#a8281c', '#16171a')[int(rng.integers(0, 4))]
            w.extrude('paint' + hue, rounded(0.030, 0.046, 0.004, 3, 0, -0.022), -0.0005, 0.0005, 0.0002)
            w.box('brass', -0.008, -0.026, 0.0005, 0.000, -0.018, 0.0007)
        t = np.linspace(0, 2 * np.pi, 15)[:-1]
        w.tube('steel', [(0, 0.0055 + 0.0075 * np.sin(a), 0.0075 * np.cos(a)) for a in t], 0.0006, 5, closed=True)


def padlock(w, mat, a, h, open_=False, kind=0):
    """Stands on y = 0."""
    if kind == 0:
        with w.push(move(0, h / 2, 0)):
            w.extrude(mat, rounded(a, h, a * 0.12, 4), -a * 0.19, a * 0.19, a * 0.03)
            for k in range(1, 5):
                w.box(mat, -a * 0.505, -h / 2 + k * h / 5 - 0.0004, -a * 0.195, a * 0.505, -h / 2 + k * h / 5 + 0.0004, a * 0.195)
    else:
        with w.push(move(0, h * 0.5, 0) @ rot_x(90)):
            w.lathe(mat, [(0, -a * 0.16), (a * 0.46, -a * 0.16), (a * 0.50, -a * 0.10), (a * 0.50, a * 0.10), (a * 0.46, a * 0.16), (0, a * 0.16)], 34, crease=40)
    up = a * 0.20 if open_ else 0
    r = a * 0.32
    t = np.linspace(0, np.pi, 15)
    line = [(r, h * 0.9, 0)] + [(r * np.cos(q), h + up + a * 0.12 + r * np.sin(q), 0) for q in t] + [(-r, (h * 0.9 if not open_ else h + up), 0)]
    with w.push(rot_y(0)):
        w.tube('nickel', line, a * 0.072, 12)
    with w.push(move(0, h * 0.36, a * (0.19 if kind == 0 else 0.16)) @ rot_x(90)):
        w.lathe('steel', [(a * 0.12, 0), (a * 0.12, 0.0008), (a * 0.10, 0.0012), (0, 0.0012)], 20)
        w.box('black', -a * 0.016, 0.0012, -a * 0.07, a * 0.016, 0.0016, a * 0.05)


def build(w):
    rng = np.random.default_rng(13)
    m_.CARDS.clear()
    # a board of hooks, painted once, with a key or three on every one
    x0, x1, y0, y1, z = -0.79, 0.79, 0.34, 1.20, -0.385
    w.box('panel', x0, y0, z - 0.012, x1, y1, z, 0.002)
    for a, b, c, d in ((x0 - 0.02, y0 - 0.02, x1 + 0.02, y0), (x0 - 0.02, y1, x1 + 0.02, y1 + 0.02), (x0 - 0.02, y0, x0, y1), (x1, y0, x1 + 0.02, y1)):
        w.box('wood1', a, b, z - 0.016, c, d, z + 0.012, 0.003)
    for x in (-0.76, 0.76):
        w.box('wood2', x - 0.02, 0, z - 0.030, x + 0.02, y0, z + 0.006, 0.003)
    for j in range(8):
        for i in range(21):
            x, y = x0 + 0.045 + i * 0.0745, y1 - 0.040 - j * 0.103
            if j == 3 and i in (10, 11):
                continue
            w.tube('hook', [(x, y + 0.004, z - 0.002), (x, y + 0.004, z + 0.016), (x, y + 0.008, z + 0.021), (x, y + 0.014, z + 0.021)], 0.0011, 6)
            kind = 1 if j in (2, 5) else 2 if (j == 7 and i > 12) else 0
            for q in range(int(rng.integers(1, 4)) if kind != 1 else 1):
                with w.push(move(x + float(rng.normal(0, 0.002)), y - 0.0055, z + 0.006 + 0.0040 * q) @ rot_z(float(rng.normal(0, 7))) @ rot_y(float(rng.normal(0, 14)))):
                    key(w, rng, 'key-' + METAL[int(rng.integers(0, 6))], kind, 1.0 if kind != 1 else 0.98)
    # one of them has a frame of its own
    w.box('wood2', -0.05, 0.765, z, 0.065, 0.895, z + 0.008, 0.002)
    w.box('felt', -0.042, 0.773, z + 0.0075, 0.057, 0.887, z + 0.0095)
    with w.push(move(0.0075, 0.868, z + 0.013)):
        key(w, np.random.default_rng(1), 'key-gold', 1, 1.15)
    m_.card(w, 0.0075, 0.735, z + 0.004, '私の家', '売りません', wide=0.085, tall=0.038, stem=0.0, lean=0)
    # a rail for locks in front of it, the heavy ones on the counter
    w.box('wood1', -0.78, 0, -0.33, 0.20, 0.085, -0.17, 0.004)
    for k in range(10):
        a = (0.070, 0.055, 0.062, 0.045, 0.075, 0.050, 0.066, 0.040, 0.058, 0.070)[k]
        with w.push(move(-0.725 + k * 0.096, 0.085, -0.25) @ rot_y(float(rng.normal(0, 10)))):
            padlock(w, 'lock' + ('-brass', '-red', '-brass', '-steel', '-blue')[k % 5], a, a * 0.86, k % 3 == 1, k % 4 == 3)
    m_.card(w, -0.30, 0.0, -0.160, '錠前 800より', '鍵は探してください', wide=0.20, tall=0.066, stem=0.0, lean=-5)
    # the machine that copies them
    with w.push(move(0.50, 0, -0.14)):
        w.box('enamel', -0.20, 0.012, -0.13, 0.20, 0.085, 0.13, 0.010)
        for x in (-0.16, 0.16):
            for zz in (-0.10, 0.10):
                with w.push(move(x, 0, zz)):
                    w.lathe('black', [(0.018, 0), (0.016, 0.014), (0, 0.014)], 16, crease=40)
        with w.push(move(0.02, 0.150, -0.06) @ rot_z(-90)):
            w.lathe('enamel', m_.soft([(0, -0.11), (0.056, -0.11), (0.062, -0.10), (0.062, 0.09), (0.052, 0.11), (0, 0.112)], 2), 36, crease=60)
            for q in range(14):
                a = 2 * np.pi * q / 14
                w.beam('enamel', (0.062 * np.cos(a), -0.08, 0.062 * np.sin(a)), (0.062 * np.cos(a), 0.07, 0.062 * np.sin(a)), 0.004, 0.008, 0.001)
        w.box('enamel', -0.06, 0.08, -0.10, 0.10, 0.11, -0.02, 0.004)
        w.tube('brushed', [(-0.19, 0.150, 0.045), (0.17, 0.150, 0.045)], 0.011, 18)
        for x, r, m in ((-0.085, 0.034, 'brushed'), (0.07, 0.030, 'bristle')):
            with w.push(move(x, 0.150, 0.045) @ rot_z(90)):
                n = 44
                out = []
                for q in range(n):
                    t = 2 * np.pi * q / n
                    out += [(r * np.cos(t), r * np.sin(t)), ((r - 0.0035) * np.cos(t + 0.06), (r - 0.0035) * np.sin(t + 0.06))]
                with w.push(rot_x(90)):
                    w.extrude(m, out, -0.005 if m == 'brushed' else -0.011, 0.005 if m == 'brushed' else 0.011)
        for x in (-0.15, -0.085, 0.14):
            w.box('enamel', x - 0.016, 0.08, 0.030, x + 0.016, 0.155, 0.060, 0.004)
        for x in (-0.085, 0.015):
            w.box('brushed', x - 0.030, 0.090, 0.080, x + 0.030, 0.112, 0.120, 0.003)
            w.box('brushed', x - 0.026, 0.116, 0.084, x + 0.026, 0.128, 0.116, 0.003)
            with w.push(move(x, 0.128, 0.100)):
                w.lathe('steel', [(0.006, 0), (0.006, 0.012), (0, 0.013)], 12)
                w.beam('steel', (-0.022, 0.009, 0), (0.022, 0.009, 0), 0.005, 0.005, 0.002)
            with w.push(move(x + 0.024, 0.114, 0.100) @ rot_z(90)):
                key(w, rng, 'key-brass' if x < 0 else 'key-steel', 0, 1.0)
        w.tube('brushed', [(0.17, 0.10, 0.09), (0.215, 0.12, 0.10), (0.235, 0.19, 0.115)], 0.006, 10)
        ball(w, 'black', 0.014, (0.237, 0.20, 0.117), 16)
        with w.push(move(-0.15, 0.085, 0.10)):
            w.lathe('red', m_.soft([(0.012, 0), (0.012, 0.008), (0.009, 0.014), (0, 0.015)], 1), 18, crease=60)
        for _ in range(60):
            p = rng.normal([-0.085, 0.0858, 0.105], [0.035, 0.0006, 0.022])
            with w.push(move(float(p[0]), 0.0850 if abs(p[2] - 0.10) < 0.028 and p[0] < 0.19 else 0.085, float(min(p[2], 0.126))) @ rot_y(float(rng.uniform(0, 360)))):
                w.box('brass', -0.0024, 0, -0.0004, 0.0024, 0.0007, 0.0004)
    # bins of blanks and of keys that nobody came back for
    m_.tray(w, 'wood2', -0.78, -0.18, 0.06, 0.43, 0.060, 0.010, floor='felt')
    for q in (-0.48,):
        w.box('wood1', q - 0.003, 0.006, 0.070, q + 0.003, 0.055, 0.420, 0.001)
    for k in range(330):
        half = k % 2
        x = (-0.625 if half else -0.335) + float(np.clip(rng.normal(0, 0.055), -0.115, 0.115))
        zz = 0.245 + float(np.clip(rng.normal(0, 0.070), -0.145, 0.145))
        d = np.hypot((x - (-0.625 if half else -0.335)) / 0.13, (zz - 0.245) / 0.16)
        with w.push(move(x, 0.012 + 0.045 * (k / 330) * (1.15 - d), zz) @ rot_y(float(rng.uniform(0, 360))) @ rot_x(-90 + float(rng.normal(0, 13))) @ move(0, 0.028, 0) @ rot_y(float(rng.normal(0, 10)))):
            key(w, rng, 'key-' + (METAL[int(rng.integers(0, 6))] if half else 'rust'), 0 if rng.uniform() < 0.8 else 1, 1.0)
    m_.card(w, -0.63, 0.060, 0.432, '合鍵 300', '三分で', wide=0.14, tall=0.060, stem=0.0, lean=-6)
    m_.card(w, -0.33, 0.060, 0.432, '持ち主不明', '一本 50', wide=0.14, tall=0.060, stem=0.0, lean=-6)
    # a small safe with its door open on nothing but a note
    with w.push(move(0.05, 0, 0.27) @ rot_y(-8)):
        m = 'paint#1d2b26'
        w.box(m, -0.11, 0.008, -0.10, 0.11, 0.030, 0.10, 0.004); w.box(m, -0.11, 0.200, -0.10, 0.11, 0.222, 0.10, 0.004)
        w.box(m, -0.11, 0.030, -0.10, -0.088, 0.200, 0.10, 0.004); w.box(m, 0.088, 0.030, -0.10, 0.11, 0.200, 0.10, 0.004)
        w.box('felt', -0.088, 0.030, -0.10, 0.088, 0.200, -0.085)
        for s in (-1, 1):
            w.box('black', s * 0.095 - 0.012, 0, -0.085, s * 0.095 + 0.012, 0.010, 0.085, 0.002)
        with w.push(move(-0.105, 0, 0.102) @ rot_y(-106)):
            w.box(m, 0.0, 0.012, 0, 0.212, 0.218, 0.022, 0.004)
            w.box('brushed', 0.018, 0.032, -0.014, 0.194, 0.198, 0.001, 0.003)
            for y in (0.06, 0.115, 0.17):
                with w.push(move(0.194, y, -0.006) @ rot_z(-90)):
                    w.lathe('nickel', [(0.007, 0), (0.007, 0.016), (0.005, 0.018), (0, 0.018)], 14)
            with w.push(move(0.106, 0.128, 0.022) @ rot_x(90)):
                w.lathe('black', [(0.036, 0), (0.034, 0.008), (0.022, 0.010), (0.020, 0.024), (0, 0.025)], 36, crease=40)
                w.lathe('nickel', [(0.040, 0), (0.040, 0.002), (0.036, 0.003)], 36)
            with w.push(move(0.106, 0.060, 0.022) @ rot_x(90)):
                w.lathe('nickel', [(0.010, 0), (0.010, 0.020), (0, 0.021)], 18)
                w.beam('nickel', (-0.034, 0.018, 0), (0.034, 0.018, 0), 0.009, 0.007, 0.003)
    m_.card(w, 0.055, 0.032, 0.315, '留守です', '', wide=0.085, tall=0.050, stem=0.0, lean=-20, turn=-8)
    # oil, files, a magnifier, gloves
    with w.push(move(0.32, 0, 0.30)):
        w.lathe('paint#a8281c', [(0, 0), (0.030, 0), (0.031, 0.003), (0.031, 0.110), (0.012, 0.125), (0.008, 0.130), (0.0015, 0.19), (0, 0.19)], 30, crease=40)
    for k in range(5):
        with w.push(move(0.42 + k * 0.034, 0.006, 0.30 + 0.01 * (k % 2)) @ rot_y(float(rng.normal(0, 5)))):
            w.tube('wood3', [(0, 0, 0.035), (0, 0, 0.055), (0, 0, 0.095), (0, 0, 0.110)], 0.0085, 12, taper=np.array([0.6, 1.0, 1.0, 0.6]))
            w.beam('steel', (0, 0, 0.036), (0, 0, -0.100), 0.011 if k % 2 else 0.006, 0.0036 if k % 2 else 0.006, 0.0005)
    with w.push(move(0.68, 0.006, 0.27) @ rot_y(-30)):
        t = np.linspace(0, 2 * np.pi, 33)[:-1]
        w.tube('brass', [(0.042 * np.cos(a), 0, 0.042 * np.sin(a)) for a in t], 0.0046, 8, closed=True)
        ball(w, 'lens', 0.040, (0, 0, 0), 28, (1, 0.10, 1))
        w.tube('black', [(0, 0, 0.046), (0, 0, 0.150)], 0.0065, 12)


def age(s):
    import wear as a
    from wear import step
    p = a.basics(s, 0.35)
    t = a.tints(s)
    x, y, z = s.P.T
    worn = 0.55 + 0.8 * s.noise(0.012, 3)
    for name, c, rough, metal in (('brass', (0.66, 0.40, 0.12), 0.28, 1), ('steel', (0.42, 0.43, 0.44), 0.34, 1), ('nickel', (0.62, 0.60, 0.56), 0.20, 1), ('black', (0.045, 0.042, 0.040), 0.5, 0.6), ('gold', (0.95, 0.60, 0.16), 0.15, 1), ('rust', (0.14, 0.055, 0.022), 0.9, 0.15)):
        s.lay(s.of(f'key-{name}'), np.array(c) * worn[:, None], rough, metal)
    s.lay(s.of('nickel'), (0.60, 0.58, 0.55), 0.18, 1.0)
    for name, c, metal in (('brass', (0.56, 0.35, 0.11), 1.0), ('steel', (0.34, 0.35, 0.36), 1.0), ('red', (0.36, 0.020, 0.014), 0.0), ('blue', (0.016, 0.07, 0.22), 0.0)):
        s.lay(s.of(f'lock-{name}'), np.array(c) * (0.7 + 0.5 * s.noise(0.02, 4))[:, None], 0.32, metal)
    panel = s.of('panel')
    s.lay(panel, np.array([0.055, 0.115, 0.098]) * (0.75 + 0.5 * s.noise(0.06, 5))[:, None], 0.6)
    # paler where a key has hung for years and isn't any more, darker where hands reach
    for j in range(8):
        for i in range(21):
            kx, ky = -0.745 + i * 0.0745, 1.16 - j * 0.103
            s.lay(panel * np.exp(-(((x - kx) / 0.010) ** 2 + ((y - ky + 0.030) / 0.026) ** 2)) * 0.35, (0.022, 0.035, 0.030), 0.7)
    s.lay(s.of('hook'), (0.60, 0.42, 0.18), 0.35, 1.0)
    nap = s.noise(0.0018, 6, 3)
    s.lay(s.of('felt'), np.array([0.13, 0.016, 0.022]) * (0.5 + 1.0 * nap)[:, None], 0.95)
    en = s.of('enamel')
    s.lay(en, np.array([0.10, 0.22, 0.17]) * (0.9 + 0.2 * s.noise(0.05, 7))[:, None], 0.35, 0.0)
    s.high += en * (s.noise(0.004, 8, 2) - 0.5) * 0.0002
    s.lay(s.of('bristle'), np.array([0.45, 0.30, 0.11]) * (0.5 + 0.9 * s.noise(0.0012, 9, 2))[:, None], 0.6, 0.8)
    s.lay(s.of('red'), (0.55, 0.02, 0.012), 0.25)
    s.lay(s.of('lens'), (0.10, 0.13, 0.13), 0.03)
    for k in range(3):
        a.boards(s, f'wood{k + 1}', 20 + k, ((0.20, 0.12, 0.065), (0.11, 0.060, 0.032), (0.42, 0.24, 0.10))[k], 0.55)
    def dial(d, w, h):
        for i in range(50):
            q = np.radians(i * 7.2)
            r0 = 0.36 if i % 5 == 0 else 0.42
            d.line((w / 2 + w * r0 * np.cos(q), h / 2 + h * r0 * np.sin(q), w / 2 + w * 0.47 * np.cos(q), h / 2 + h * 0.47 * np.sin(q)), '#e8e4d8', 8 if i % 5 == 0 else 4)
    m = move(0.05, 0, 0.27) @ rot_y(-8) @ move(-0.105, 0, 0.102) @ rot_y(-106)
    s.stamp(a.label(500, 500, dial), (m @ np.array([0.106, 0.128, 0.031, 1]))[:3], m[:3, 0], (0, 1, 0), 0.066, depth=0.006, rough=0.4)
    def maker(d, w, h):
        from type import write
        write(d, '合鍵機', w / 2, 20, 150, '#e0c070', 'dela-gothic-one', 400, middle=True)
        write(d, '三つ目工業  KEY-3', w / 2, 210, 60, '#e0c070', weight=800, middle=True)
    s.stamp(a.label(1000, 300, maker), (0.50, 0.049, -0.01), (1, 0, 0), (0, 1, 0), 0.20, depth=0.004, rough=0.4, wear=en)
    m_.cards(s)
    hole = a.chips(s, p + en + s.of('lock-red', 'lock-blue'), seed=30, much=0.45, size=0.007, thick=0.0001, bare=(0.40, 0.40, 0.41))
    a.scratches(s, p + en + s.of('lock', 'panel', 'brushed'), 320, seed=31, long=0.025)
    a.grime(s, 0.65)
    a.dust(s, 0.3)
