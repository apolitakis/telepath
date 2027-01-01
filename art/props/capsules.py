"""Six capsule toy machines on a frame, two rows of three. 1000 x 1400 x 400 mm. Origin: middle of their back, on the ground. See capsules.md."""
import numpy as np
from kit import circle, move, rot_x, rot_y, rot_z, rounded, scale

EYES = [((0.7, 1.45, 2.1), (0, 0.72, 0.2), 42), ((-0.33, 1.25, 1.0), (-0.28, 1.0, 0.3), 46), ((0.05, 0.95, 0.95), (0.1, 0.62, 0.3), 46)]
BEVEL = 0.002
SCALE = {'body': 0.9, 'dark': 0.3, 'black': 0.2, 'steel': 0.9, 'chrome': 1.4, 'knob': 1.2, 'card': 2.2, 'header': 1.5, 'plate': 1.6, 'rubber': 0.5}
SCALE_IN = {'wall': 0.25, 'juice': 0.9, 'half': 0.8, 'seam': 0.9, 'toy': 1.3}
COLORS = ('b8192b', 'e6e1d4', '1f7a4d', 'e07b1e', '2b6cb8', '8d9096')
D = 0.36
CELLS = [(x, y) for y in (0.690, 0.170) for x in (-0.327, 0.0, 0.327)]
WIN = (-0.132, 0.272, 0.132, 0.462)   # the window, from the middle of a machine's foot
FLOOR, BACK, GLASS = 0.262, 0.060, D - 0.012
R = 0.0245


def frame(w, mat, x0, y0, x1, y1, wide, z0, z1, bevel=0.002):
    w.box(mat, x0 - wide, y0 - wide, z0, x0, y1 + wide, z1, bevel)
    w.box(mat, x1, y0 - wide, z0, x1 + wide, y1 + wide, z1, bevel)
    w.box(mat, x0, y0 - wide, z0, x1, y0, z1, bevel)
    w.box(mat, x0, y1, z0, x1, y1 + wide, z1, bevel)


def build(w):
    # the frame: square tubes, feet, a shelf between the rows, a lit sign on top
    for x in (-0.488, 0.488):
        for z in (0.03, D - 0.03):
            w.box('steel', x - 0.011, 0.02, z - 0.011, x + 0.011, 1.225, z + 0.011, 0.002)
            with w.push(move(x, 0, z) @ rot_x(-90)):
                w.extrude('rubber#151517', circle(0.018, 16), 0, 0.022)
        for y in (0.10, 0.672):
            w.box('steel', x - 0.010, y, 0.03, x + 0.010, y + 0.02, D - 0.03, 0.002)
    for y in (0.150, 0.672):
        w.box('steel', -0.488, y, 0.015, 0.488, y + 0.018, D - 0.008, 0.002)
    w.box('header', -0.492, 1.218, 0.06, 0.492, 1.390, 0.200, 0.010)
    frame(w, 'steel', -0.486, 1.226, 0.486, 1.382, 0.006, 0.196, 0.206, 0.0015)
    for k, (x, y) in enumerate(CELLS):
        c = 'body#' + COLORS[k]
        with w.push(move(x, y, 0)):
            # a box of plastic around the window, its front a little proud
            a, b, e, f = WIN
            w.box(c, -0.157, 0.0, 0.02, a, 0.490, D, 0.007)
            w.box(c, e, 0.0, 0.02, 0.157, 0.490, D, 0.007)
            w.box(c, a - 0.004, f, 0.02, e + 0.004, 0.490, D - 0.0004, 0.007)
            w.box(c, a - 0.004, 0.0, 0.02, e + 0.004, b, D - 0.0004, 0.007)
            frame(w, 'chrome', a, b, e, f, 0.004, D - 0.004, D + 0.0035, 0.0015)
            # the card, in a clear pocket held by four screws
            w.box('card', -0.1445, 0.066, D - 0.001, -0.0045, 0.2527, D + 0.0022, 0.0006)
            for p in ((-0.1400, 0.0705), (-0.0090, 0.0705), (-0.1400, 0.2482), (-0.0090, 0.2482)):
                with w.push(move(*p, D + 0.0022)):
                    w.extrude('chrome', circle(0.0034, 12), 0, 0.0016)
            # the plate with the dial: a slot for coins, a wheel with a grip that three thousand hands have turned
            cx, cy, P = 0.0735, 0.178, D + 0.004
            w.extrude('plate', rounded(0.140, 0.150, 0.012, 5, cx, cy), D - 0.001, P)
            with w.push(move(cx, cy - 0.006, P)):
                with w.push(rot_x(90)):
                    w.lathe('chrome', [(0.050, 0.0), (0.050, 0.004), (0.046, 0.007), (0.0435, 0.007)], 48)
                    w.lathe('knob#d9dadb', [(0.0435, 0.005), (0.0435, 0.012), (0.041, 0.014), (0.0, 0.0145)], 48)
                with w.push(rot_z((12, -34, 0, 48, -8, 90)[k])):
                    w.box('knob#d9dadb', -0.0085, -0.040, 0.013, 0.0085, 0.040, 0.032, 0.005)
                    w.box('black', -0.0015, 0.018, 0.032, 0.0015, 0.036, 0.0323)
            w.box('black', cx - 0.016, cy + 0.0555, P, cx + 0.016, cy + 0.0580, P + 0.0006)
            w.extrude('chrome', rounded(0.046, 0.014, 0.004, 4, cx, cy + 0.0568), P - 0.001, P + 0.0004)
            # the lock, and where the capsule rolls out
            with w.push(move(0.1445, 0.235 + 0.02, D)):
                w.extrude('chrome', circle(0.0065, 20), 0, 0.004)
                w.box('black', -0.0007, -0.0035, 0.004, 0.0007, 0.0035, 0.0042)
            frame(w, 'plate', cx - 0.043, 0.014, cx + 0.043, 0.086, 0.008, D - 0.002, D + 0.010, 0.004)
            w.box('black', cx - 0.043, 0.014, D - 0.0012, cx + 0.043, 0.086, D + 0.0005)
            with w.push(move(cx, 0.084, D + 0.006) @ rot_x((3, 3, 24, 3, 3, 3)[k])):
                w.box('dark', -0.041, -0.066, -0.0015, 0.041, 0.0, 0.0015, 0.001)
                w.tube('chrome', [(-0.043, 0, 0), (0.043, 0, 0)], 0.002, 8)
    # an opened capsule that somebody has left on top, and one on the ground
    for at, c, tilt in (((0.20, 1.390, 0.12), 'body#e85a8a', 180), ((0.262, 1.390, 0.10), 'body#f2f2ee', 180), ((-0.15, 0.0, 0.47), 'body#1f9ad6', 0)):
        with w.push(move(*at) @ rot_x(tilt) @ move(0, -R if tilt else R, 0)):
            t = np.linspace(-np.pi / 2, 0, 9)
            shell = [(R * np.cos(a), R * np.sin(a)) for a in t]
            w.lathe(c, shell + [(R - 0.0012, 0.0)] + [((R - 0.0012) * np.cos(a), (R - 0.0012) * np.sin(a)) for a in t[::-1]], 32)
    from goods import behind
    behind(w, -0.9)


def heap(n, seed, x0, x1, z0, z1, rounds=900):
    """Balls poured into a box: they fall, push each other away and come to rest."""
    rng = np.random.default_rng(seed)
    p = np.stack([rng.uniform(x0 + R, x1 - R, n), R + np.arange(n) * 0.006, rng.uniform(z0 + R, z1 - R, n)], 1)
    for k in range(rounds):
        p[:, 1] -= 0.0012 * (1 - k / rounds) + 0.0001
        for _ in range(4):
            d = p[:, None] - p[None]
            far = np.sqrt((d ** 2).sum(-1)) + np.eye(n)
            push = np.clip(2 * R - far, 0, None) * (1 - np.eye(n))
            p += (d / far[..., None] * push[..., None]).sum(1) * 0.42
            # the floor runs down toward the front
            p[:, 1] = np.maximum(p[:, 1], R)
            p[:, 0] = np.clip(p[:, 0], x0 + R, x1 - R)
            p[:, 2] = np.clip(p[:, 2], z0 + R, z1 - R)
    return p


def brain(w, c):
    for s in (-1, 1):
        t, u = np.meshgrid(np.linspace(0, np.pi, 15), np.linspace(0, 2 * np.pi, 21))
        r = 1 + 0.10 * np.sin(6 * u + 5 * np.sin(3 * t)) * np.sin(t)
        v = np.stack([s * 0.0052 + 0.0058 * r * np.sin(t) * np.cos(u), 0.0066 * r * np.cos(t), 0.0088 * r * np.sin(t) * np.sin(u)], -1).reshape(-1, 3)
        w.add(c, *surface(v, 21, 15))


def surface(v, a, b):
    from kit import smooth
    i, j = np.meshgrid(np.arange(a - 1), np.arange(b - 1), indexing='ij')
    q = (i * b + j).ravel()
    f = np.concatenate([np.stack([q, q + 1, q + b + 1], 1), np.stack([q, q + b + 1, q + b], 1)])
    t = v[f]
    if np.einsum('ij,ij->i', np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), t.mean(1) - v.mean(0)).sum() < 0:
        f = f[:, ::-1]
    return v, smooth(v, f), np.zeros((len(v), 2)), f


def ball(w, c, r, at=(0, 0, 0), sides=14, squash=(1, 1, 1)):
    t, u = np.meshgrid(np.linspace(0, np.pi, sides // 2 + 2), np.linspace(0, 2 * np.pi, sides + 1))
    v = np.stack([np.sin(t) * np.cos(u), np.cos(t), np.sin(t) * np.sin(u)], -1).reshape(-1, 3) * r * np.array(squash) + np.array(at)
    w.add(c, *surface(v, sides + 1, sides // 2 + 2))


TINTS = (('ff8fa8', '7fd0ff', 'ffd05a', 'b79cff', '8fe08a', 'e8e8e8'), ('1f8fd6', '2aa84a', '8a4a1c', '8a2ac0', 'c3161c'), ('d8a93a', 'c4c8cc', 'b86a3a', '6a8fb0'), ('f2f0ea', '2a2a2e', 'e89a3a', '9aa0a8', 'c8a888'), ('c3161c', '1763b5', 'f2b21a', '1c7a36'), ('dddddd',))


def toy(w, kind, k):
    c = TINTS[kind][k % len(TINTS[kind])]
    m = f'toy#{c}'
    if kind == 0:
        brain(w, m)
    elif kind == 1:
        ball(w, 'toy#fbfaf4', 0.0125, sides=18)
        ball(w, m, 0.0066, (0, 0, 0.0072), squash=(1, 1, 0.9))
        ball(w, 'toy#0c0c0e', 0.0034, (0, 0, 0.0112), squash=(1, 1, 0.8))
    elif kind == 2:
        with w.push(rot_z(35)):
            a = np.linspace(0, 2 * np.pi, 17)
            w.tube(m, [(-0.009 + 0.005 * np.cos(q), 0.005 * np.sin(q), 0) for q in a], 0.0015, 6)
            w.tube(m, [(-0.004, 0, 0), (0.014, 0, 0)], 0.0014, 6)
            for q in (0.008, 0.012):
                w.box(m, q - 0.001, -0.005, -0.0008, q + 0.001, 0, 0.0008)
    elif kind == 3:
        ball(w, m, 0.0095, (0, 0.002, 0), squash=(1.05, 0.9, 0.9))
        ball(w, m, 0.0085, (0, -0.0095, -0.001), squash=(1.0, 0.8, 0.9))
        for s in (-1, 1):
            with w.push(move(s * 0.0062, 0.0082, 0) @ rot_z(-s * 18)):
                w.lathe(m, [(0.0036, 0), (0.0, 0.0065)], 8)
            ball(w, 'toy#17171a', 0.0011, (s * 0.0038, 0.0030, 0.0082), 8, (1.6, 0.5, 0.6))
        ball(w, 'toy#ff8fa0', 0.0010, (0, 0.0008, 0.0088), 8)
    elif kind == 4:
        w.box(m, -0.0070, -0.0120, -0.006, 0.0070, 0.0120, 0.006, 0.0008)
        w.box('toy#f4fbff', -0.0056, 0.0, 0.006, 0.0056, 0.0105, 0.0064)
        for q in range(4):
            for e in range(2):
                w.box('toy#' + ('1763b5', 'ff8a1a', '2aa84a', '8a2ac0')[(q + e + k) % 4], -0.0049 + q * 0.0026, 0.0012 + e * 0.0048, 0.0064, -0.0031 + q * 0.0026, 0.0046 + e * 0.0048, 0.0070)


def inside(w):
    a, b, e, f = WIN
    for k, (x, y) in enumerate(CELLS):
        rng = np.random.default_rng(40 + k)
        with w.push(move(x, y, 0)):
            c = 'wall#e9ecee'
            w.quad(c, (a, b - 0.01, BACK), (e, b - 0.01, BACK), (e, f, BACK), (a, f, BACK))
            for s, q in ((-1, a + 0.0008), (1, e - 0.0008)):
                p = [(q, b - 0.01, BACK), (q, b - 0.01, GLASS), (q, f, GLASS), (q, f, BACK)]
                w.quad(c, *(p if s > 0 else p[::-1]))
            w.quad(c, (a, b - 0.01, GLASS), (e, b - 0.01, GLASS), (e, b - 0.01, BACK), (a, b - 0.01, BACK))
            w.quad(c, (a, f, BACK), (e, f, BACK), (e, f, GLASS), (a, f, GLASS))
            n = (64, 50, 58, 36, 70, 44)[k]
            for i, p in enumerate(heap(n, 60 + k, a, e, BACK, GLASS - 0.001)):
                near = p[2] > GLASS - 0.105 or p[1] > 0.10
                with w.push(move(p[0], FLOOR + p[1], p[2]) @ rot_z(float(rng.uniform(-70, 70))) @ rot_x(float(rng.uniform(-45, 70)))):
                    sides, steps = (24, 9) if near else (14, 5)
                    t = np.linspace(-np.pi / 2, 0, steps)
                    tone = ('ffd21a', 'ff5a8a', '2fb0e6', '58c04a', 'f4f4f0', 'ff8a2a')[int(rng.integers(6))] if k != 5 else 'f4f4f0'
                    half = [(R * np.cos(q), R * np.sin(q)) for q in t]
                    w.lathe(f'half#{tone}', half + [(R, 0.0022)], sides)
                    w.lathe(f'seam#{tone}', [(R + 0.0006, -0.0012), (R + 0.0006, 0.0012), (R - 0.0004, 0.0022)], sides)
                    t = np.linspace(0, np.pi / 2, steps)
                    w.lathe('juice#f8fcff', [((R - 0.0004) * np.cos(q), (R - 0.0004) * np.sin(q)) for q in t], sides)
                    if near and k != 5:
                        with w.push(move(0, 0.0045, 0) @ rot_y(float(rng.uniform(-60, 60))) @ scale(1.45)):
                            toy(w, k, int(rng.integers(6)))
    return True


def paint(s, told):
    import wear as a
    a.basics(s)
    s.clear = np.zeros(len(s.P), np.float32)
    tint = a.tints(s)
    s.lay(s.of('wall'), tint, 0.5)
    s.lay(s.of('half') + s.of('seam'), tint, 0.22)
    s.lay(s.of('juice'), tint, 0.08)
    s.clear += s.of('juice')
    s.lay(s.of('wall') * np.clip(s.hollow * 1.2, 0, 1) * 0.5, (0.16, 0.14, 0.11), 0.8)
    s.lay((s.of('half') + s.of('juice')) * (s.noise(0.0012, 6, 2) > 0.80) * 0.35, (0.55, 0.55, 0.55), 0.5)


def shine(s, back):
    """A strip of lamps over every window. One of them is going."""
    a, b, e, f = WIN
    lamps = [((x, y + f - 0.004, GLASS - 0.020), (0, -1, -0.45), 0.24, 0.012, c, p) for (x, y), c, p in zip(CELLS, ((1.0, 0.92, 0.82), (0.84, 0.92, 1.0), (0.9, 1.0, 0.92), (1.0, 0.90, 0.78), (0.86, 0.94, 1.0), (0.80, 0.86, 1.0)), (1.5, 1.5, 1.4, 1.5, 1.6, 0.5))]
    s.seen = s.shoot((0.0, 1.30, 1.35), lamps, back, samples=SAMPLES, ior=1.10)
    s.color = s.color * 0.35


SAMPLES = 32
GLOW, GLOW_IN = 0.95, 0.75
FAR = 0.1
HIDE = ('toy',)
PANES = [[(x + WIN[0], y + WIN[1], GLASS), (x + WIN[2], y + WIN[1], GLASS), (x + WIN[2], y + WIN[3], GLASS), (x + WIN[0], y + WIN[3], GLASS)] for x, y in CELLS]


def age(s):
    import wear as a
    from wear import step
    from brands import toy_card
    from type import write
    p = a.basics(s, 0.3)
    tint = a.tints(s)
    y, x, z = s.P[:, 1], s.P[:, 0], s.P[:, 2]
    s.lay(s.of('body'), tint, 0.30, 0.0)
    s.high += s.of('body') * (s.noise(0.0016, 7, 2) - 0.5) * 0.00006
    s.lay(s.of('knob'), tint, 0.34, 0.0)
    s.lay(s.of('chrome'), (0.62, 0.62, 0.63), 0.16, 1.0)
    s.lay(s.of('plate'), '#1b1c20', 0.38, 0.0)
    s.lay(s.of('dark'), '#15161a', 0.16, 0.0)
    s.lay(s.of('header') + s.of('card'), '#f4f2ea', 0.16, 0.0)
    glow = np.zeros((len(s.P), 3), np.float32)
    def head(d, w, h):
        d.rectangle((0, 0, w, h), '#ffdf2a')
        for k in range(-10, 60):
            d.polygon([(k * 60, h), (k * 60 + 30, h), (k * 60 + 30 + h, 0), (k * 60 + h, 0)], '#ffd000')
        for k, (t, c) in enumerate(zip('カプセル', ('#c3161c', '#1763b5', '#1c7a36', '#e0661a'))):
            cx = 190 + k * 270
            d.ellipse((cx - 128, 24, cx + 128, 280), '#ffffff')
            d.pieslice((cx - 118, 34, cx + 118, 270), 0, 180, c)
            d.ellipse((cx - 128, 24, cx + 128, 280), None, '#17171a', 8)
            write(d, t, cx, 62, 158, '#17171a', 'mochiy-pop-one', 400, middle=True)
        write(d, '一回まわすと、', 1290, 40, 84, '#17171a', 'dela-gothic-one', 400)
        write(d, 'ひとつ忘れる。', 1290, 156, 84, '#c3161c', 'dela-gothic-one', 400)
    s.stamp(a.label(1960, 300, head), (0, 1.304, 0.200), (1, 0, 0), (0, 1, 0), 0.972, depth=0.008, rough=0.14, glow=1.0)
    if s.glow is not None:
        glow[:] = s.glow * (0.34 + 0.34 * np.exp(-((y - 1.304) / 0.05) ** 2) * (0.8 + 0.4 * s.noise(0.2, 31)))[:, None]
    for k, (cx, cy) in enumerate(CELLS):
        faded = 1 - 0.25 * step(0.62, 0.8, s.noise(0.02, 90 + k))
        s.stamp(toy_card(k, 2.4), (cx - 0.0745, cy + 0.1593, D + 0.0022), (1, 0, 0), (0, 1, 0), 0.140, depth=0.002, rough=0.13, wear=faded * s.of('card'))
        def plate(d, w, h):
            write(d, '100円玉だけ使えます', w / 2, h - 66, 46, '#f0f0ec', weight=700, middle=True)
            for q in range(3):
                d.arc((60, 190, w - 60, 190 + w - 120), -62 + q * 2, 18, '#e6e6e0', 3)
            d.polygon([(w - 82, 452), (w - 40, 440), (w - 54, 486)], '#e6e6e0')
        s.stamp(a.label(560, 600, plate), (cx + 0.0735, cy + 0.178, D + 0.004), (1, 0, 0), (0, 1, 0), 0.140, depth=0.0008, rough=0.4, wear=s.of('plate'))
        s.stamp(a.label(300, 70, lambda d, w, h: write(d, '取出口', w / 2, 0, 54, '#8e9096', weight=800, middle=True)), (cx + 0.0735, cy + 0.030, D + 0.007), (1, 0, 0), (0, 1, 0), 0.040, depth=0.01, rough=0.4, wear=s.of('dark'))
    # someone ran out of one kind
    s.stamp(a.label(420, 160, lambda d, w, h: write(d, '売切', w / 2, 14, 110, '#c3161c', 'dela-gothic-one', 400, middle=True), '#f2f2ea', 8), (CELLS[3][0] - 0.072, CELLS[3][1] + 0.125, D + 0.003), (0.97, 0.24, 0), (-0.24, 0.97, 0), 0.085, depth=0.004, rough=0.5)
    shut = 1 - 0.85 * np.clip(s.of('header') + s.of('card') + s.of('dark'), 0, 1)
    a.scratches(s, s.of('body') + s.of('plate'), 260, seed=15, long=0.04)
    a.scratches(s, s.of('chrome') + s.of('steel'), 120, seed=16, long=0.03)
    pale = s.of('body') * step(0.5, 0.95, s.edge)
    s.lay(pale * 0.30, (0.45, 0.45, 0.44), 0.6)
    for cx, cy in CELLS:
        s.rough += s.near((cx + 0.0735, cy + 0.17, D + 0.02), 0.045) * 0.35 * s.noise(0.006, 119)
    a.rust(s, step(0.62, 0.70, s.noise(0.02, 31) + 0.25 * step(0.2, 0.0, y)) * s.of('steel'), 32)
    a.grime(s, 0.7 * shut)
    s.lay(step(0.30, 0.02, y) * s.noise(0.012, 18) * 0.6 * shut, (0.03, 0.027, 0.024), 0.8)
    a.dust(s, 0.8 * shut)
    s.glow = glow
