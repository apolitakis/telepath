"""Steel shelves with what a noodle kitchen needs: jars, cans, sacks, boxes of noodles, plates. 2.5 x 1.9 x 0.68 m. Back at z = 0, front toward +z. See larder.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded
import kitchen as k_

EYES = [((0.9, 1.6, 2.9), (0, 0.95, 0.3), 44), ((-0.4, 1.6, 1.6), (-0.45, 1.3, 0.3), 46)]
BEVEL = 0.002
NEAR = 0.04
FAR = 0.25
SCALE = {'steel': 0.5, 'carton': 1.1, 'can': 1.5, 'sack': 1.0, 'jar': 0.9, 'bowl': 0.7, 'inner': 0.6, 'crate': 0.7, 'tag': 1.3, 'noodle': 0.7}
Y = (0.16, 0.62, 1.06, 1.48)
CARTONS = []
CANS = []


def build(w):
    rng = np.random.default_rng(12)
    CARTONS.clear(); CANS.clear()
    for x in (-1.22, 0.0, 1.22):
        for z in (0.04, 0.62):
            w.tube('steel', [(x, 0.02, z), (x, 1.90, z)], 0.0125, 12)
            for y in np.arange(0.10, 1.88, 0.05):
                w.tube('steel', [(x, y, z), (x, y + 0.002, z)], 0.0134, 12, caps=False)
    for y in Y:
        for z in (0.04, 0.62):
            w.tube('steel', [(-1.22, y, z), (1.22, y, z)], 0.005, 8); w.tube('steel', [(-1.22, y - 0.03, z), (1.22, y - 0.03, z)], 0.004, 8)
            q = np.linspace(-1.22, 1.22, 62)
            w.tube('steel', [(a, y - 0.03 * (i % 2), z) for i, a in enumerate(q)], 0.0022, 4)
        for z in np.linspace(0.06, 0.60, 15):
            w.tube('steel', [(-1.22, y + 0.003, z), (1.22, y + 0.003, z)], 0.0022, 4, caps=False)
        for x in (-1.22, 0.0, 1.22):
            w.tube('steel', [(x, y, 0.04), (x, y, 0.62)], 0.005, 8)
    def carton(x, y, z, a, h, d, kind, turn=0.0):
        k = len(CARTONS)
        with w.push(move(x, y + 0.006, z) @ rot_y(turn)):
            w.box(f'carton{k}#a8814e', -a / 2, 0, -d / 2, a / 2, h, d / 2, 0.004)
            CARTONS.append((w.at.copy(), a, h, d, kind))
    def can(x, y, z, kind, r=0.0775, h=0.175):
        k = len(CANS)
        with w.push(move(x, y + 0.006, z) @ rot_y(rng.uniform(-20, 20))):
            w.lathe('steel', [(0, 0.003), (r - 0.004, 0.003), (r - 0.002, 0), (r + 0.001, 0.001), (r + 0.001, 0.005), (r - 0.0015, 0.007)], 40)
            w.lathe(f'can{k}', [(r - 0.0015, 0.007)] + [(r - 0.0015 + 0.0012 * (i % 2), 0.02 + i * (h - 0.04) / 18) for i in range(19)] + [(r - 0.0015, h - 0.007)], 48)
            w.lathe('steel', [(r - 0.0015, h - 0.007), (r + 0.001, h - 0.005), (r + 0.001, h - 0.001), (r - 0.002, h), (r - 0.004, h - 0.004), (0, h - 0.004)], 40)
            CANS.append((w.at.copy(), r, h, kind))
    # bottom: crates of bottles and two sacks of flour
    for i, x in enumerate((-0.98, -0.55)):
        with w.push(move(x, Y[0] + 0.006, 0.33)):
            c = 'crate#1f5a8a' if i else 'crate#a8871c'
            for a, b, c_, d in ((-0.19, -0.15, 0.19, -0.14), (-0.19, 0.14, 0.19, 0.15), (-0.19, -0.14, -0.18, 0.14), (0.18, -0.14, 0.19, 0.14)):
                w.box(c, a, 0, b, c_, 0.055, d, 0.003); w.box(c, a, 0.19, b, c_, 0.26, d, 0.003)
            for qx in np.linspace(-0.17, 0.17, 6):
                for z in (-0.145, 0.145):
                    w.box(c, qx - 0.010, 0.05, z - 0.004, qx + 0.010, 0.195, z + 0.004, 0.002)
            for a in range(4):
                for b in range(3):
                    with w.push(move(-0.135 + a * 0.09, 0.006, -0.09 + b * 0.09)):
                        k_.bottle(w, 'glass#12301c' if i else 'glass#3a1c0a', 'cap#c9a040', 0.036, 0.31, 0.013)
    for i, (x, y0, turn) in enumerate(((0.38, 0.0, 4), (0.90, 0.0, -5), (0.62, 0.155, 2))):
        with w.push(move(x, Y[0] + 0.006 + y0, 0.33) @ rot_y(turn)):
            u, v = np.meshgrid(np.linspace(-np.pi, np.pi, 41), np.linspace(-np.pi / 2, np.pi / 2, 25))
            f = lambda q, e: np.sign(q) * np.abs(q) ** e  # noqa: E731
            X = 0.27 * f(np.cos(v), 0.35) * f(np.cos(u), 0.35); Z = 0.19 * f(np.cos(v), 0.35) * f(np.sin(u), 0.35)
            Yy = 0.078 + 0.080 * f(np.sin(v), 0.7) + 0.006 * np.sin(X * 31 + i) * np.sin(Z * 37) - 0.012 * (np.abs(X) / 0.27) ** 4 * np.sign(np.sin(v))
            P = np.stack([X, Yy, Z], -1).reshape(-1, 3)
            j = (np.arange(24)[:, None] * 41 + np.arange(40)).ravel()
            F = np.concatenate([np.stack([j, j + 42, j + 1], 1), np.stack([j, j + 41, j + 42], 1)])
            from kit import smooth
            n = smooth(P, F)
            w.add(f'sack{i}', P, n, P[:, [0, 2]], F)
    # second: cans by the dozen
    for i, x in enumerate(np.linspace(-1.08, 0.02, 7)):
        for j, z in enumerate((0.50, 0.30)):
            for h in range(2 if (i + j) % 5 else 1):
                can(x + rng.normal(0, 0.004), Y[1] + h * 0.175, z + rng.normal(0, 0.005), (i * 3 // 7 + (h if i > 4 else 0)) % 3)
    carton(0.38, Y[1], 0.33, 0.42, 0.26, 0.40, 0, 2)
    carton(0.90, Y[1], 0.33, 0.44, 0.30, 0.42, 1, -3)
    # third: glass jars with things in them, and trays of fresh noodles
    for i, x in enumerate(np.linspace(-1.08, -0.22, 6)):
        with w.push(move(x, Y[2] + 0.006, 0.46 + 0.02 * (i % 2))):
            c = ('#7a1206', '#3a2410', '#c9b070', '#1c2412', '#a86a2a', '#d8cba8')[i]
            w.lathe('jar' + c, [(0, 0), (0.060, 0), (0.064, 0.006), (0.064, 0.15 + 0.02 * (i % 3)), (0.050, 0.20), (0.046, 0.215)], 36)
            w.lathe('cap#a81a14' if i % 2 else 'cap#22252a', [(0.050, 0.205), (0.052, 0.208), (0.052, 0.232), (0.048, 0.236), (0, 0.237)], 30)
            w.lathe('tag', [(0.0644, 0.045), (0.0644, 0.115)], 36)
    for k in range(4):
        with w.push(move(0.62, Y[2] + 0.008 + k * 0.075, 0.33) @ rot_y(rng.normal(0, 1.5))):
            for a, b, c_, d in ((-0.50, -0.25, 0.50, -0.238), (-0.50, 0.238, 0.50, 0.25), (-0.50, -0.238, -0.488, 0.238), (0.488, -0.238, 0.50, 0.238)):
                w.box('crate#8a8f8a', a, 0, b, c_, 0.070, d, 0.003)
            w.box('crate#8a8f8a', -0.49, 0.0, -0.24, 0.49, 0.008, 0.24)
            if k == 3:
                for a in range(7):
                    for b in range(3):
                        for q in range(26):
                            r0, tt = rng.uniform(0.006, 0.050), rng.uniform(0, 6.28)
                            e = np.linspace(0, rng.uniform(2, 5), 8)
                            w.tube('noodle#d8b05a', [(-0.42 + a * 0.14 + r0 * np.cos(tt + u), 0.014 + 0.030 * (q / 26) + 0.004 * np.sin(u * 2 + q), -0.155 + b * 0.155 + r0 * np.sin(tt + u)) for u in e], 0.0016, 4, caps=False)
    # top: plates, bowls, one big carton
    for i, x in enumerate((-1.05, -0.80, -0.55, -0.30)):
        with w.push(move(x, Y[3] + 0.006, 0.36)):
            if i % 2:
                for k in range(14):
                    with w.push(move(rng.normal(0, 0.0015), k * 0.0095, 0)):
                        w.lathe('inner#e9e4d6', [(0, 0.003), (0.05, 0.003), (0.052, 0), (0.056, 0), (0.060, 0.006), (0.105, 0.018), (0.1045, 0.020), (0.058, 0.009), (0, 0.008)], 36)
            else:
                k_.stack(w, 10, 'bowl#8a1410' if i else 'bowl#14161a', 0.030, rng)
    carton(0.30, Y[3], 0.32, 0.50, 0.32, 0.42, 2, 3)
    carton(0.86, Y[3], 0.34, 0.40, 0.24, 0.38, 0, -6)
    carton(0.88, Y[3] + 0.24, 0.34, 0.30, 0.13, 0.28, 1, 9)


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    t = k_.paint(s, 51)
    s.lay(s.of('jar'), t * (0.55 + 0.9 * s.noise(0.007, 52))[:, None], 0.08)
    a.plastic(s, s.of('crate'), 53, 0.45)
    s.lay(s.of('noodle'), t * (0.8 + 0.3 * s.noise(0.01, 54))[:, None], 0.5)
    c = s.of('carton')
    wave = np.sin(s.P[:, 0] * 900)
    s.lay(c, np.array([0.34, 0.215, 0.105]) * (0.82 + 0.3 * s.noise(0.02, 55) + 0.03 * wave)[:, None], 0.85)
    kinds = (('夜鳴き製麺', '生麺 太 60玉', '#1a1a1c', '要冷蔵'), ('新月醤油', '業務用 10本', '#a81a14', '天地無用'), ('東港乾物', 'いりこ 5kg', '#16343a', '湿気注意'))
    for k, (m, w_, h_, d_, kind) in enumerate(CARTONS):
        name, what, ink, note = kinds[kind]
        def face(d, w, h):
            write(d, name, w / 2, h * 0.14, 100, ink, 'dela-gothic-one', 400, middle=True)
            write(d, what, w / 2, h * 0.14 + 150, 64, ink, weight=800, middle=True)
            d.rectangle((w * 0.28, h * 0.70, w * 0.72, h * 0.70 + 82), None, ink, 6)
            write(d, note, w / 2, h * 0.70 + 8, 54, ink, weight=800, middle=True)
        W, Hh = 760, int(760 * h_ / w_) if h_ / w_ > 0.5 else 480
        for z, sx in ((d_ / 2, 1), (-d_ / 2, -1)):
            p = m @ np.array([0, h_ / 2, z, 1])
            s.stamp(a.label(W, Hh, face), p[:3], m[:3, 0] * sx, (0, 1, 0), w_ * 0.94, depth=0.006, rough=0.8, wear=s.of(f'carton{k}') * step(0.18, 0.32, s.noise(0.004, 56)))
        # tape over the top and down the front
        q = (s.P - m[:3, 3]) @ m[:3, :3]
        tape = s.of(f'carton{k}') * (np.abs(q[:, 0]) < 0.026) * ((q[:, 1] > h_ - 0.07) | (q[:, 1] < 0.05))
        s.lay(tape * 0.75, (0.33, 0.24, 0.12), 0.25)
    labels = (('トマト', 'ホール 2.5kg', '#b5121b', '#fff3d6'), ('たけのこ', '水煮 3kg', '#c9a21a', '#1a3a1c'), ('鶏ガラ', 'スープ 濃縮', '#16507a', '#ffe48a'))
    for k, (m, r, h, kind) in enumerate(CANS):
        name, what, ground, ink = labels[kind]
        q = (s.P - m[:3, 3]) @ m[:3, :3]
        on = s.of(f'can{k}')
        if not on.any():
            continue
        def wrap(d, w, hh):
            d.rectangle((0, 0, w, hh), ground)
            d.rectangle((0, 0, w, 34), ink); d.rectangle((0, hh - 34, w, hh), ink)
            for o in (0, w // 2):
                write(d, name, o + w / 4, 70, 130 if len(name) < 4 else 104, ink, 'dela-gothic-one', 400, middle=True)
                write(d, what, o + w / 4, 245, 54, ink, weight=800, middle=True)
        im = np.asarray(a.label(1400, 380, wrap).convert('RGB')).astype(np.float32) / 255
        u = ((np.arctan2(q[:, 0], q[:, 2]) / (2 * np.pi) + 0.25) % 1 * 1399).astype(int)
        v = (np.clip(1 - q[:, 1] / h, 0, 1) * 379).astype(int)
        s.color = np.where(on[:, None] > 0, im[v, u] ** 2.2 * 0.9, s.color)
        s.rough = np.where(on > 0, 0.4, s.rough)
    # jars, each with a strip of handwriting
    for i, (n, q) in enumerate((('唐辛子', '泣く用'), ('花椒', 'しびれ'), ('胡麻', '白'), ('海苔', 'もみ'), ('生姜', '甘酢'), ('大蒜', '醤油漬'))):
        def strip(d, w, h, n=n, q=q):
            d.rectangle((0, 0, w, h), '#eee6cc')
            for o in (w // 4, 3 * w // 4):
                write(d, n, o, 14, 120, '#1a1a1c', 'yuji-mai', 400, middle=True)
                write(d, q, o, 150, 50, '#a81a14', weight=800, middle=True)
        m = np.eye(4)
        m[:3, 3] = np.linspace(-1.08, -0.22, 6)[i], Y[2] + 0.006, 0.46 + 0.02 * (i % 2)
        d = s.P - m[:3, 3]
        s.wrap(a.label(1100, 220, strip), m, 0.045, 0.115, s.of('tag') * (np.hypot(d[:, 0], d[:, 2]) < 0.068) * (d[:, 1] > 0.03) * (d[:, 1] < 0.13), rough=0.6)
    sack = s.of('sack')
    s.lay(sack, np.array([0.62, 0.58, 0.48]) * (0.85 + 0.2 * s.noise(0.01, 57))[:, None], 0.85)
    s.high += sack * (s.noise(0.012, 58, 3) - 0.5) * 0.003
    def flour(d, w, h):
        d.rectangle((40, 30, w - 40, h - 30), None, '#16507a', 12)
        write(d, '小麦粉', w / 2, 60, 170, '#16507a', 'dela-gothic-one', 400, middle=True)
        write(d, '強力 25kg  月見製粉', w / 2, 290, 64, '#16507a', weight=800, middle=True)
    for x, y0, turn in ((0.38, 0.0, 4), (0.90, 0.0, -5), (0.62, 0.155, 2)):
        b = np.radians(turn)
        s.stamp(a.label(900, 420, flour), (x + 0.19 * np.sin(b), Y[0] + 0.084 + y0, 0.33 + 0.19 * np.cos(b)), (np.cos(b), 0, -np.sin(b)), (0, 1, 0), 0.30, depth=0.05, rough=0.85, wear=sack * (s.G[:, 1] < 0.8))
    k_.greasy(s, 0.5, 61)
    a.grime(s, 0.7)
    a.dust(s, 0.8)
