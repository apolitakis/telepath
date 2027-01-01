"""A phone box, lit, with the receiver off its hook. 0.96 x 2.32 x 0.96 m. Open toward +z. Origin: middle of its floor. See booth.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded, unit

EYES = [((1.7, 1.55, 3.0), (0, 1.12, 0), 38), ((0.34, 1.50, 1.05), (0.0, 1.10, -0.25), 32), ((-0.10, 1.05, 0.85), (-0.06, 0.66, -0.15), 36)]
BEVEL = 0.002
NEAR = 0.05
GLOW = 1.6
FAR = 0.3
GAP = 3
SCALE = {'frame': 0.7, 'board': 2.3, 'roof': 0.35, 'phone': 1.9, 'head': 1.3, 'lamp': 0.4, 'screen': 2.4, 'key': 2.0, 'paper': 1.7, 'cord': 0.7, 'floor': 0.8, 'steel': 0.9, 'black': 0.4, 'dark': 0.4, 'rubber': 0.5, 'film': 1.0}
C = 'frame#7d8486'
G = 'phone#2c7a58'
H = 0.455                                        # half its width, to the middle of the posts
TOP = 2.02


def build(w):
    w.box('floor#6a6a66', -0.48, 0, -0.48, 0.48, 0.055, 0.48, 0.006)
    for x in np.linspace(-0.36, 0.36, 13):
        w.box('dark', x - 0.008, 0.0552, -0.38, x + 0.008, 0.0560, 0.38)
    for x in (-1, 1):
        for z in (-1, 1):
            w.box(C, x * H - 0.022, 0.055, z * H - 0.022, x * H + 0.022, TOP + 0.02, z * H + 0.022, 0.004)
            with w.push(move(x * (H - 0.045), 0.055, z * (H - 0.045)) @ rot_x(-90)):
                w.extrude('steel', circle(0.008, 6), 0, 0.006)
    # rails at the foot, at the hip and under the roof, and the rubber that holds the glass
    for turn in (0, 90, 180, 270):
        front = turn == 0
        with w.push(rot_y(turn)):
            for y0, y1 in ((0.10, 0.16),) * (not front) + ((0.86, 0.90),) * (not front) + ((TOP - 0.05, TOP),):
                w.box(C, -H + 0.022, y0, H - 0.017, H - 0.022, y1, H + 0.017, 0.004)
                for e in (y0 - 0.0035, y1):
                    w.box('rubber#141414', -H + 0.022, e, H - 0.006, H - 0.022, e + 0.0035, H + 0.006)
            # the sign: a box of light with a word on every side
            w.box(C, -0.470, TOP + 0.02, H - 0.005, 0.470, TOP + 0.040, 0.474, 0.003)
            w.box(C, -0.470, TOP + 0.185, H - 0.005, 0.470, TOP + 0.205, 0.474, 0.003)
            w.box('head', -0.470, TOP + 0.040, 0.44, 0.470, TOP + 0.185, 0.470)
            for x in (-0.470, 0.450):
                w.box(C, x, TOP + 0.02, 0.46, x + 0.020, TOP + 0.205, 0.475, 0.003)
    # the roof, with a seam, a cowl for warm air, and what the wind left
    w.box('roof#5d6466', -0.50, TOP + 0.205, -0.50, 0.50, TOP + 0.235, 0.50, 0.008)
    w.box('roof#5d6466', -0.44, TOP + 0.230, -0.44, 0.44, TOP + 0.262, 0.44, 0.014)
    with w.push(move(0.20, TOP + 0.260, -0.18)):
        w.lathe('roof#5d6466', [(0.055, 0.0), (0.055, 0.030), (0.085, 0.034), (0.085, 0.040), (0.060, 0.056), (0.0, 0.062)], 28)
    # the ceiling: one tube behind a milky sheet
    w.box('roof#c9c9c2', -H, TOP + 0.02, -H, H, TOP + 0.034, H)
    w.box('lamp#fff6e2', -0.28, TOP + 0.002, -0.11, 0.28, TOP + 0.021, 0.11, 0.004)
    # the door is folded back against the left side: two narrow leaves
    for a, turn in (((-H + 0.022, H), 74), ((-H + 0.022 + 0.395 * np.cos(np.radians(74)), H - 0.395 * np.sin(np.radians(74))), -84)):
        with w.push(move(a[0] + (0.006 if turn < 0 else 0), 0, a[1]) @ rot_y(turn)):
            for y0, y1 in ((0.075, 0.125), (TOP - 0.10, TOP - 0.055)):
                w.box(C, 0, y0, -0.011, 0.395, y1, 0.011, 0.003)
            for x in (0, 0.367):
                w.box(C, x, 0.125, -0.011, x + 0.028, TOP - 0.10, 0.011, 0.003)
            if turn > 0:
                w.tube('steel', bend([(0.34, 0.98, 0.010), (0.34, 0.98, 0.045), (0.34, 1.22, 0.045), (0.34, 1.22, 0.010)], 0.02, 5), 0.0065, 12)
    shelf(w)
    phone(w)
    leavings(w)


def shelf(w):
    # a steel back board the phone hangs on, a shelf with two fat books, a hook for a bag
    w.box('board#8d9391', -0.24, 0.84, -0.432, 0.24, 1.62, -0.415, 0.003)
    w.box('steel', -0.33, 0.790, -0.432, 0.33, 0.806, -0.130, 0.004)
    w.box('steel', -0.33, 0.600, -0.432, 0.33, 0.612, -0.170, 0.003)
    for x in (-0.33, 0.324):
        w.box('steel', x, 0.600, -0.432, x + 0.006, 0.806, -0.170, 0.001)
    for x0, x1, y, mat, lean in ((-0.300, -0.075, 0.056, 'paper#d8b23a', 2), (-0.290, -0.070, 0.048, 'paper#7fa6b8', -4)):
        base = 0.612 if mat.endswith('3a') else 0.669
        with w.push(move((x0 + x1) / 2, base, -0.31) @ rot_y(lean)):
            h = (x1 - x0) / 2
            w.box(mat, -h, 0, -0.10, h, 0.0015, 0.125, 0.0)
            w.box('paper#cfc6ae', -h + 0.003, 0.0015, -0.098, h - 0.003, y - 0.0015, 0.121, 0.002)
            w.box(mat, -h, y - 0.0015, -0.10, h, y, 0.125, 0.0)
            w.box(mat, -h - 0.0012, 0, -0.10, -h, y, 0.125, 0.0)
    w.tube('steel', bend([(0.285, 0.786, -0.20), (0.285, 0.745, -0.20), (0.285, 0.735, -0.165), (0.285, 0.760, -0.155)], 0.012, 5), 0.0038, 10)


def phone(w):
    with w.push(move(0.02, 0.0, -0.415)):
        # the body: seen from the side a wedge, so that the keys look up at you
        side = np.array([(0.0, 0.870), (0.155, 0.870), (0.172, 0.885), (0.172, 0.965), (0.112, 1.190), (0.100, 1.205), (0.0, 1.205)])
        with w.push(rot_y(-90)):
            w.extrude(G, side, -0.130, 0.150, 0.008)
        t = np.degrees(np.arctan2(0.060, 0.225))
        with w.push(move(0, 0.965, 0.172) @ rot_x(-t)):
            # the working face, 233 mm up the slope
            w.extrude('phone#1f2624', rounded(0.170, 0.205, 0.008, 4, -0.055, 0.117), -0.002, 0.003)
            w.box('screen', -0.120, 0.172, 0.003, 0.012, 0.208, 0.0042)
            for r in range(4):
                for c in range(3):
                    w.extrude('key#d8d6cc', rounded(0.030, 0.023, 0.004, 4, -0.102 + c * 0.040, 0.142 - r * 0.033), 0.002, 0.010, 0.0)
            for k, q in enumerate(('#c8281c', '#d8a21c', '#3a6ac0')):
                w.extrude('key' + q, rounded(0.018, 0.015, 0.003, 4, 0.014, 0.142 - k * 0.033), 0.002, 0.008, 0.0)
            # slots for a card and for coins
            w.extrude('steel', rounded(0.075, 0.060, 0.005, 4, 0.092, 0.180), 0.0, 0.006)
            w.box('black', 0.063, 0.178, 0.006, 0.121, 0.182, 0.0064)
            w.extrude('steel', rounded(0.060, 0.050, 0.005, 4, 0.092, 0.105), 0.0, 0.007)
            w.box('black', 0.0905, 0.088, 0.007, 0.0935, 0.122, 0.0074)
        # the cradle on the left, empty
        for y in (0.945, 1.120):
            with w.push(move(-0.158, y, 0.060)):
                w.box(G, -0.030, -0.030, -0.045, 0.030, 0.030, 0.045, 0.006)
                w.extrude('phone#1f2624', circle(0.022, 24), 0.040, 0.0462)
        w.tube('steel', bend([(-0.158, 1.155, 0.09), (-0.158, 1.155, 0.120), (-0.158, 1.180, 0.128)], 0.008, 4), 0.004, 10)
        # the cup where coins come back, and a sheet that says what to dial
        w.box('steel', 0.055, 0.882, 0.168, 0.130, 0.935, 0.176, 0.002)
        w.box('black', 0.062, 0.888, 0.1758, 0.123, 0.928, 0.1764)
        w.box('paper#f2efe4', -0.105, 0.884, 0.1718, 0.035, 0.950, 0.1726)
    # its cord, in an armored sleeve at the top and curled below, and the receiver that hangs and turns
    a = np.array([-0.120, 0.880, -0.330])
    path = bend([a, a + (-0.005, -0.045, 0.03), (-0.140, 0.822, -0.20), (-0.158, 0.821, -0.108), (-0.165, 0.560, -0.098)], 0.022, 8)
    p = np.array(path)
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
    n = 900
    t = np.linspace(0, d[-1], n)
    q = np.stack([np.interp(t, d, p[:, k]) for k in range(3)], 1)
    tan = unit(np.gradient(q, axis=0))
    u = unit(np.cross(tan, np.tile([0.9, 0.1, 0.4], (n, 1))))
    v = np.cross(tan, u)
    r = 0.0075 * np.clip(np.minimum(t, d[-1] - t) / 0.02, 0.15, 1)
    turn = np.linspace(0, 2 * np.pi * 62, n)
    w.tube('cord#161a18', q + (u * np.cos(turn)[:, None] + v * np.sin(turn)[:, None]) * r[:, None], 0.0023, 7)
    with w.push(move(*q[-1]) @ rot_z(7) @ rot_y(35)):
        receiver(w)


def receiver(w):
    """Hangs from its lower end: 0 at the cord, 0.215 long. Ear and mouth look toward +z."""
    g = 'phone#23302b'
    y = np.linspace(-0.012, -0.200, 26)
    rows = []
    for k, yy in enumerate(y):
        s = np.sin(np.pi * (k + 0.5) / 26)
        end = min(k, 25 - k)
        x, z = 0.0165 + 0.0085 * np.exp(-end / 3.0), 0.0120 + 0.0035 * np.exp(-end / 3.0)
        if end == 0:
            x, z = x * 0.72, z * 0.72
        o = rounded(x * 2, z * 2, min(x, z) * 0.75, 5)
        rows.append(np.stack([o[:, 0], np.full(len(o), yy), o[:, 1] - 0.020 * s ** 0.7], 1))
    rows = np.array(rows)
    m, k = rows.shape[:2]
    v = rows.reshape(-1, 3)
    i, j = np.meshgrid(np.arange(m - 1), np.arange(k), indexing='ij')
    a, b = (i * k + j).ravel(), (i * k + (j + 1) % k).ravel()
    f = np.concatenate([np.stack([a, b, b + k], 1), np.stack([a, b + k, a + k], 1), [[0, q + 1, q] for q in range(1, k - 1)], [[(m - 1) * k, (m - 1) * k + q, (m - 1) * k + q + 1] for q in range(1, k - 1)]])
    fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    if ((v[f].mean(1) - rows.mean(1)[np.minimum(f[:, 0] // k, m - 1)]) * fn).sum() < 0:
        f = f[:, ::-1]
    from kit import smooth
    w.add(g, v, smooth(v, f), np.zeros((len(v), 2)), f)
    for yy in (-0.034, -0.180):
        with w.push(move(0, yy, 0.0) @ rot_x(90)):
            w.lathe(g, [(0.0, 0.004), (0.026, 0.004), (0.0285, 0.010), (0.0285, 0.022), (0.026, 0.0265), (0.020, 0.0255), (0.0, 0.0235)], 36)
            for r_, n_ in ((0.006, 6), (0.013, 12)):
                for q in range(n_):
                    c = np.radians(q * 360 / n_)
                    with w.push(move(r_ * np.cos(c), 0.0240, r_ * np.sin(c))):
                        w.lathe('black', [(0.0014, 0.0), (0.0014, 0.0012), (0.0, 0.0012)], 7)


def leavings(w):
    """On the floor and on the shelf: a cup, coins in a row, a folded note, leaves and butts."""
    with w.push(move(0.205, 0.806, -0.235)):
        w.lathe('paper#e8e4d8', [(0.0, 0.002), (0.026, 0.002), (0.0262, 0.0), (0.0275, 0.0), (0.0375, 0.088), (0.0395, 0.090), (0.0385, 0.092), (0.0365, 0.090), (0.0265, 0.006), (0.0, 0.006)], 36)
        w.lathe('dark', [(0.0305, 0.040), (0.0, 0.040)], 28)
    for k in range(4):
        with w.push(move(-0.02 + k * 0.032, 0.806, -0.185 + 0.006 * (k % 2))):
            w.lathe('coin', [(0.0, 0.0), (0.0115, 0.0), (0.0118, 0.0006), (0.0115, 0.0015), (0.0, 0.0015)], 30)
    with w.push(move(-0.20, 0.8065, -0.225) @ rot_y(24)):
        w.box('paper#f4f2ea', -0.05, 0, -0.035, 0.05, 0.0006, 0.035)
        w.tube('steel', [(-0.03, 0.0045, 0.020), (0.065, 0.0045, -0.018)], 0.0038, 12)
    rnd = np.random.default_rng(5)
    for k in range(9):
        x, z = rnd.uniform(-0.38, 0.38), rnd.uniform(-0.40, 0.30)
        with w.push(move(x, 0.0600, z) @ rot_y(float(rnd.uniform(0, 360))) @ rot_z(90)):
            w.lathe('paper#e0dccc' if k % 3 else 'paper#c98a4a', [(0.0, -0.011), (0.0038, -0.011), (0.0036, 0.010), (0.0, 0.011)], 10)
    for k in range(4):
        x, z = rnd.uniform(-0.36, 0.36), rnd.uniform(-0.38, 0.1)
        with w.push(move(x, 0.0565, z) @ rot_y(float(rnd.uniform(0, 360)))):
            w.box('paper#f0ead8' if k % 2 else 'paper#e0507a', -0.030, 0, -0.045, 0.030, 0.0007, 0.045)


def sheet(y0, y1, turn):
    a = np.radians(turn)
    c, s = np.cos(a), np.sin(a)
    at = lambda x, y: (x * c + H * s, y, -x * s + H * c)  # noqa: E731
    e = H - 0.022
    return [at(-e, y0), at(e, y0), at(e, y1), at(-e, y1)]


def leaf(x, z, turn):
    a = np.radians(turn)
    at = lambda u, y: (x + u * np.cos(a), y, z - u * np.sin(a))  # noqa: E731
    return [at(0.028, 0.125), at(0.367, 0.125), at(0.367, TOP - 0.10), at(0.028, TOP - 0.10)]


PANES = [sheet(y0, y1, t) for t in (90, 180, 270) for y0, y1 in ((0.16, 0.86), (0.90, TOP - 0.05))] + [leaf(-H + 0.022, H, 74), leaf(-H + 0.028 + 0.395 * np.cos(np.radians(74)), H - 0.395 * np.sin(np.radians(74)), -84)]


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    x, y, z = s.P.T
    tint = a.tints(s)
    metal = s.of('frame') + s.of('board')
    a.enamel(s, metal + s.of('roof'), 2, 0.36)
    a.plastic(s, s.of('phone') + s.of('key'), 3, 0.34)
    s.lay(s.of('paper'), tint, 0.75)
    s.lay(s.of('cord'), tint, 0.4)
    s.lay(s.of('floor'), np.array([0.13, 0.13, 0.125]) * (0.7 + 0.6 * s.noise(0.006, 4, 3))[:, None], 0.7)
    s.lay(s.of('coin'), (0.55, 0.45, 0.28), 0.3, 1.0)
    s.lay(s.of('screen') + s.of('head'), '#0a0c0b', 0.12)
    s.lay(s.of('lamp'), tint, 0.3)
    glow = s.of('lamp')[:, None] * np.array([1.0, 0.93, 0.78], np.float32)
    def lit(pic, at_, right, up, wide, much, depth=0.004):
        s.glow = None
        s.stamp(pic, at_, right, up, wide, depth=depth, rough=0.14, glow=1.0)
        if s.glow is not None:
            glow[:] = np.maximum(glow, s.glow * much)
    def head(d, w, h):
        d.rectangle((0, 0, w, h), '#e9dfc4')
        d.rectangle((0, h - 46, w, h - 22), '#1f6a4c')
        write(d, '公衆電話', w * 0.36, 12, 210, '#1f3a30', 'dela-gothic-one', 400, middle=True)
        write(d, 'TELEPHONE', w * 0.80, 74, 140, '#1f6a4c', 'bebas-neue', 400, middle=True)
    pic = a.label(1900, 300, head)
    for t in range(4):
        q = np.radians(t * 90)
        lit(pic, (0.470 * np.sin(q), TOP + 0.1125, 0.470 * np.cos(q)), (np.cos(q), 0, -np.sin(q)), (0, 1, 0), 0.90, 0.85)
    # somebody is still on the line
    tilt = np.arctan2(0.060, 0.225)
    def on(u, v, out):
        return 0.02 + u, 0.965 + v * np.cos(tilt) + out * np.sin(tilt), -0.243 - v * np.sin(tilt) + out * np.cos(tilt)
    up = (0, np.cos(tilt), -np.sin(tilt))
    lit(a.label(660, 180, lambda d, w, h: (d.rectangle((0, 0, w, h), '#9fbf6a'), write(d, '通話中', 20, 20, 66, '#1a2410', 'dotgothic16', 400), write(d, '残り 0', 20, 100, 60, '#1a2410', 'dotgothic16', 400), write(d, '98112:47', w - 180, 26, 110, '#1a2410', 'bebas-neue', 400, middle=True))), on(-0.054, 0.190, 0.0042), (1, 0, 0), up, 0.131, 0.55)
    signs = '123456789*0#'
    for r in range(4):
        for c in range(3):
            s.stamp(a.label(120, 92, lambda d, w, h: write(d, signs[r * 3 + c], w / 2, 4, 76, '#1c2022', weight=800, middle=True)), on(-0.102 + c * 0.040, 0.142 - r * 0.033, 0.010), (1, 0, 0), up, 0.026, depth=0.002, rough=0.4, wear=step(0.25, 0.4, s.noise(0.004, 21)))
    s.stamp(a.label(420, 70, lambda d, w, h: write(d, 'カード  CARD', w / 2, 8, 48, '#22282a', weight=800, middle=True)), on(0.092, 0.200, 0.006), (1, 0, 0), up, 0.060, depth=0.002, rough=0.4)
    s.stamp(a.label(300, 70, lambda d, w, h: write(d, '硬貨 COIN', w / 2, 8, 46, '#22282a', weight=800, middle=True)), on(0.092, 0.137 - 0.056, 0.007), (1, 0, 0), up, 0.048, depth=0.002, rough=0.4)
    def dial(d, w, h):
        d.rectangle((0, 0, w, 60), '#a81a14')
        write(d, '緊急のとき', w / 2, 4, 44, '#ffffff', weight=800, middle=True)
        for k, (n, t) in enumerate((('110', '警備'), ('119', '火・煙'), ('114', '昨日'))):
            write(d, n, 90, 70 + k * 78, 84, '#a81a14', 'bebas-neue', 400, middle=True)
            write(d, t, 190, 84 + k * 78, 52, '#22282a', weight=700)
        write(d, '声が聞こえても', w - 176, 96, 40, '#22282a', weight=700, middle=True)
        write(d, '返事をしないこと', w - 176, 166, 40, '#22282a', weight=700, middle=True)
    s.stamp(a.label(720, 320, dial), (-0.015, 0.917, -0.2424), (1, 0, 0), (0, 1, 0), 0.136, depth=0.002, rough=0.5)
    # what people glue, write and scratch while nobody answers
    board = -0.415
    bills = (('高価買取', '思い出なんでも', '#f2d21c', '#a81a14', -0.15, 1.50, 5, 0.12), ('家庭教師', '夢の中で教えます', '#f4f2ea', '#1c2e6a', 0.03, 1.47, -4, 0.13), ('迷いネコ', '名前は終電', '#f4f2ea', '#22282a', 0.155, 1.51, 8, 0.10), ('即日融資', '0120-000-471', '#e0507a', '#ffffff', -0.175, 1.30, -7, 0.09))
    for k, (big, small, ground, ink, bx, by, lean, wide) in enumerate(bills):
        q = np.radians(lean)
        s.stamp(a.label(520, 340, lambda d, w, h: (write(d, big, w / 2, 40, 112, ink, 'dela-gothic-one', 400, middle=True), write(d, small, w / 2, 214, 54, ink, weight=700, middle=True)), ground, 6), (bx, by, board), (np.cos(q), np.sin(q), 0), (-np.sin(q), np.cos(q), 0), wide, depth=0.004, rough=0.6, wear=step(0.12, 0.24, s.noise(0.03, 90 + k)))
    for t, bx, by, wide, ink in (('まだ切らないで', 0.10, 1.34, 0.17, '#12141a'), ('471-0112', -0.02, 1.25, 0.10, '#1a3a8a'), ('いま どこ', 0.16, 1.24, 0.09, '#8a1a1a')):
        s.stamp(a.label(700, 150, lambda d, w, h: write(d, t, w / 2, 14, 92, ink, 'yuji-mai', 400, middle=True)), (bx, by, board), (0.995, 0.09, 0), (-0.09, 0.995, 0), wide, depth=0.004, rough=0.5)
    def book(d, w, h):
        write(d, '電話帳', w / 2, 40, 190, '#22282a', 'dela-gothic-one', 400, middle=True)
        write(d, '新月市  あ — ん', w / 2, 290, 70, '#22282a', weight=700, middle=True)
        write(d, '亡くなった方を含む', w / 2, 400, 52, '#22282a', weight=700, middle=True)
    s.stamp(a.label(760, 520, book), (-0.180, 0.717, -0.297), (1, 0, 0.07), (0.07, 0, -1), 0.17, depth=0.004, rough=0.7)
    hole = a.chips(s, s.of('frame') + s.of('roof'), seed=401, much=0.30, size=0.010, thick=0.0002, bare=np.array([0.30, 0.31, 0.32]))
    a.chips(s, s.of('phone') * step(0.3, 0.6, s.noise(0.05, 402)), seed=403, much=0.25, size=0.005, thick=0.0001, bare=np.array([0.10, 0.16, 0.13]))
    a.scratches(s, metal, 220, seed=404, long=0.09)
    a.scratches(s, s.of('steel'), 90, seed=405, long=0.06)
    # the keys everybody pressed, the grip everybody held
    clean = np.clip(s.of('screen') + s.of('head') + s.of('lamp'), 0, 1)[:, None]
    was = s.color.copy(), s.rough.copy()
    a.bleed(s, hole * (y < 0.3), 0.05, 0.3)
    a.grime(s, 0.7)
    s.lay(step(0.22, 0.05, y) * s.noise(0.015, 408) * 0.7, (0.040, 0.036, 0.030), 0.85)
    s.lay(s.of('floor') * step(0.50, 0.66, s.noise(0.05, 409)) * 0.6, (0.030, 0.028, 0.025), 0.35)
    a.dust(s, 0.35)
    s.color = s.color * (1 - 0.9 * clean) + was[0] * 0.9 * clean
    s.rough = s.rough * (1 - 0.6 * clean[:, 0]) + was[1] * 0.6 * clean[:, 0]
    # the tube in the ceiling lights all that stands inside: as far as it reaches and as it faces
    to = np.array([0.0, TOP, 0.0]) - s.P
    far = np.linalg.norm(to, axis=1)
    faces = np.clip((to * s.N).sum(1) / np.maximum(far, 0.05), 0, 1)
    inside = (np.abs(x) < H + 0.005) & (np.abs(z) < H + 0.005) & (y < TOP + 0.03)
    shade = (1 - 0.8 * s.hollow) * (0.35 + 0.65 * faces)
    under = np.clip((y - 0.80) / 0.02, 0, 1) + np.clip((0.78 - y) / 0.6, 0, 1) * 0.8 + (z > -0.15) * 1.0
    s.glow = glow + (s.color * (inside * shade * np.clip(under, 0.12, 1) * 0.42 / np.maximum(far, 0.5) ** 1.3)[:, None] * np.array([1.0, 0.94, 0.80])).astype(np.float32)
