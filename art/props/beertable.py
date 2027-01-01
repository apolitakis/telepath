"""A table on a terrace: a sheet of plywood over beer crates, a gas grill, mugs, and the end of an evening. 1.2 x 0.74 x 1.2 m, with what stands on it up to 1.0. Origin: middle, on the ground. See beertable.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded
import kitchen as k_

EYES = [((1.1, 1.65, 1.75), (0, 0.62, 0), 42), ((0.35, 1.35, 0.85), (0.0, 0.76, 0), 46)]
BEVEL = 0.002
NEAR = 0.03
GLOW = 1.8
FAR = 0.25
SCALE = {'crate': 0.6, 'cloth': 0.9, 'glass': 1.0, 'inner': 1.0, 'meat': 1.6, 'grill': 1.0, 'tin': 1.0, 'pod': 1.2, 'foam': 1.0, 'black': 0.4, 'tag': 1.4, 'stick': 1.0}
T = 0.74


def crate(w, c):
    for a, b, c_, d in ((-0.225, -0.18, 0.225, -0.168), (-0.225, 0.168, 0.225, 0.18), (-0.225, -0.168, -0.213, 0.168), (0.213, -0.168, 0.225, 0.168)):
        for y0, y1 in ((0, 0.05), (0.13, 0.20), (0.285, 0.32)):
            w.box(c, a, y0, b, c_, y1, d, 0.003)
    for x in np.linspace(-0.205, 0.205, 7):
        for z in (-0.174, 0.174):
            w.box(c, x - 0.011, 0, z - 0.005, x + 0.011, 0.315, z + 0.005, 0.002)
    for z in np.linspace(-0.155, 0.155, 5):
        for x in (-0.219, 0.219):
            w.box(c, x - 0.005, 0, z - 0.011, x + 0.005, 0.315, z + 0.011, 0.002)
    w.box(c, -0.213, 0.01, -0.168, 0.213, 0.018, 0.168)


def mug(w, full):
    r, h = 0.042, 0.125
    a = np.linspace(0, 2 * np.pi, 49)
    w.lathe('glass#b8c4c6', [(0, 0), (r + 0.002, 0), (r + 0.003, 0.004), (r + 0.001, 0.02), (r + 0.001, h - 0.02), (r - 0.001, h)], 40)
    w.lathe('glass#b8c4c6', [(0, 0.014), (r - 0.005, 0.015), (r - 0.004, h)][::-1], 40)
    for k in range(10):
        b = 2 * np.pi * k / 10
        w.tube('glass#b8c4c6', [(r * np.cos(b), 0.018, r * np.sin(b)), (r * np.cos(b), h - 0.032, r * np.sin(b))], [0.008, 0.008], 8)
    if full > 0:
        w.lathe('beer', [(0, 0.0152), (r + 0.0016, 0.018), (r + 0.0016, 0.015 + full * 0.09)], 40)
        w.lathe('foam', [(r + 0.0018, 0.015 + full * 0.09), (r + 0.0018, 0.015 + full * 0.09 + 0.014), (r - 0.004, 0.015 + full * 0.09 + 0.018), (0, 0.015 + full * 0.09 + 0.016)], 40)
    w.tube('glass#b8c4c6', bend([(r, 0.030, 0), (r + 0.042, 0.030, 0), (r + 0.042, 0.108, 0), (r, 0.108, 0)], 0.022, 7), 0.0078, 12)


def build(w):
    rng = np.random.default_rng(33)
    for i, (x, z, t, c) in enumerate(((-0.27, -0.22, 2, 'crate#a8871c'), (0.27, -0.20, -3, 'crate#a81a14'), (-0.25, 0.22, 91, 'crate#a81a14'), (0.26, 0.22, 88, 'crate#a8871c'))):
        for k in range(2):
            with w.push(move(x, k * 0.318, z) @ rot_y(t + rng.normal(0, 2))):
                crate(w, c if (i + k) % 3 else 'crate#1f5a8a')
    w.box('wood#8a6238', -0.58, 0.637, -0.58, 0.58, 0.655, 0.58, 0.001)
    # red and white oilcloth that hangs over the edge in waves
    def cloth(p, s, t, low=0.0):
        a, b = (s - 0.5) * 2 * 0.80, (t - 0.5) * 2 * 0.80
        over = np.maximum(np.maximum(np.abs(a) - 0.59, np.abs(b) - 0.59), 0)
        wave = np.sin(np.where(np.abs(a) > np.abs(b), b, a) * 19 + 1.3 * np.sign(a + b))
        ca, cb = np.clip(a, -0.59, 0.59), np.clip(b, -0.59, 0.59)
        out = 0.012 + over * (0.12 + 0.22 * wave)
        corner = (np.abs(a) > 0.59) & (np.abs(b) > 0.59)
        x = ca + np.sign(a) * np.where(np.abs(a) > 0.59, out * np.where(corner, 0.6, 1), 0)
        z = cb + np.sign(b) * np.where(np.abs(b) > 0.59, out * np.where(corner, 0.6, 1), 0)
        return np.stack([x, 0.658 - over * 0.97 - low + 0.0016 * np.sin(a * 21) * np.sin(b * 17) * (over == 0), z], 1)
    w.grid('cloth', (-0.8, 0.66, 0.8), (0.8, 0.66, 0.8), (-0.8, 0.66, -0.8), 84, 84, bend=lambda p, s, t: cloth(p, s, 1 - t))
    w.grid('under', (0.8, 0.66, 0.8), (-0.8, 0.66, 0.8), (0.8, 0.66, -0.8), 84, 84, bend=lambda p, s, t: cloth(p, 1 - s, 1 - t, 0.0015))
    Y = 0.660
    # a gas cartridge grill, still hot, with what nobody dared to take
    with w.push(move(-0.08, Y, -0.10) @ rot_y(14)):
        w.box('grill#22252a', -0.19, 0.012, -0.14, 0.19, 0.075, 0.14, 0.010)
        for x in (-0.16, 0.16):
            for z in (-0.11, 0.11):
                w.extrude('black', circle(0.012, 14), 0, 0.001)
                w.tube('black', [(x, 0, z), (x, 0.014, z)], 0.012, 12)
        w.box('grill#a81a14', 0.10, 0.030, 0.1385, 0.17, 0.060, 0.1425, 0.002)
        with w.push(move(-0.12, 0.045, 0.140)):
            w.extrude('black', circle(0.019, 26), 0, 0.018)
            w.box('steel', -0.002, 0, 0.018, 0.002, 0.016, 0.019)
        w.lathe('ember', [(0.0, 0.079), (0.105, 0.079)][::-1], 30)
        w.lathe('grill#22252a', [(0.140, 0.074), (0.142, 0.096), (0.134, 0.097), (0.120, 0.078)], 44)
        for k in np.linspace(-0.125, 0.125, 21):
            e = np.sqrt(0.136 ** 2 - k * k)
            w.tube('steel', [(k, 0.097, -e), (k, 0.097, e)], 0.0016, 5)
        w.tube('steel', [(-0.136, 0.0945, 0), (0.136, 0.0945, 0)], 0.003, 6)
        for k in range(9):
            a, q = rng.uniform(0, 6.28), rng.uniform(0.02, 0.10)
            with w.push(move(q * np.cos(a), 0.101, q * np.sin(a)) @ rot_y(rng.uniform(0, 360)) @ rot_x(-90)):
                n = np.linspace(0, 2 * np.pi, 22, endpoint=False)
                r = 0.024 * (1 + 0.22 * np.sin(2 * n + k) + 0.1 * np.sin(5 * n + 2 * k))
                w.extrude('meat', np.stack([r * np.cos(n) * 1.3, r * np.sin(n)], 1), 0, 0.005, 0.0015)
    for x, z, f, t in ((0.33, -0.36, 0.55, 30), (0.40, 0.02, 0.0, 200), (-0.42, 0.30, 0.25, 130), (0.10, 0.42, 0.85, -60), (-0.45, -0.36, 0.08, 80)):
        with w.push(move(x, Y, z) @ rot_y(t)):
            mug(w, f)
    # green beans in a bowl and their skins beside it
    def pod(v):
        with w.push(v):
            p = np.array([(-0.026, 0, 0), (-0.018, 0.002, 0), (-0.009, 0.004, 0), (0, 0.005, 0), (0.009, 0.004, 0), (0.018, 0.002, 0), (0.027, -0.002, 0)])
            w.tube('pod#5a8a2c', p, [0.0015, 0.0055, 0.0042, 0.0060, 0.0042, 0.0055, 0.0012], 7)
    with w.push(move(0.30, Y, 0.27)):
        k_.bowl(w, 'bowl#14161a', 0.085, 0.060)
        for _ in range(46):
            a, q = rng.uniform(0, 6.28), 0.060 * rng.random() ** 0.5
            pod(move(q * np.cos(a), 0.030 + 0.036 * rng.random() * (1 - q / 0.08) + 0.012, q * np.sin(a)) @ rot_y(rng.uniform(0, 360)) @ rot_z(rng.normal(0, 22)))
    for _ in range(13):
        pod(move(rng.normal(0.16, 0.05), Y + 0.006, rng.normal(0.33, 0.04)) @ rot_y(rng.uniform(0, 360)))
    for x, z, n in ((-0.30, 0.10, 2), (0.14, -0.42, 1), (-0.17, 0.36, 1)):
        with w.push(move(x, Y, z)):
            for k in range(n):
                with w.push(move(0, 0.008 * k, 0)):
                    w.lathe('inner#e9e4d6', [(0, 0.002), (0.030, 0.002), (0.032, 0), (0.036, 0.003), (0.070, 0.014), (0.0695, 0.0155), (0.034, 0.006), (0, 0.0055)], 34)
            w.grid('sauce', (-0.03, 0.01, 0.03), (0.03, 0.01, 0.03), (-0.03, 0.01, -0.03), 8, 8, bend=lambda p, s, t, n=n: k_.disc(p, 0.036, 0.0075 + 0.008 * (n - 1)) - (0, 0, 0))
        for s in (-1, 1):
            a = rng.uniform(0, 3)
            d = np.array([np.cos(a), 0, np.sin(a)])
            o = np.array([x + 0.010 * s, Y + 0.0165 + 0.008 * (n - 1), z])
            w.tube('stick#c9a468', [o - d * 0.11, o + d * 0.11], [0.0016, 0.0032], 6)
    # ashtray, lighter, a phone that lights up, a wet bill
    with w.push(move(-0.33, Y, -0.13)):
        w.lathe('tin#9a9ea0', [(0, 0), (0.05, 0), (0.055, 0.022), (0.058, 0.023), (0.054, 0.021), (0.048, 0.004), (0, 0.004)], 34)
        for k in range(6):
            a = rng.uniform(0, 6.28)
            d = np.array([np.cos(a), rng.uniform(0.05, 0.4), np.sin(a)])
            o = np.array([rng.normal(0, 0.015), 0.008, rng.normal(0, 0.015)])
            w.tube('stick#d8d4c8', [o, o + d * 0.018], 0.0039, 8); w.tube('stick#c88a4a', [o + d * 0.018, o + d * 0.036], 0.0039, 8)
    with w.push(move(-0.20, Y + 0.001, 0.20) @ rot_y(-32) @ rot_x(-90)):
        w.extrude('black', rounded(0.072, 0.150, 0.010, 7), 0, 0.007, 0.001)
        w.extrude('phone', rounded(0.066, 0.144, 0.008, 7), 0.007, 0.0074, 0.0)
    with w.push(move(0.02, Y + 0.001, 0.26) @ rot_y(20) @ rot_x(-90)):
        w.box('tag', -0.035, -0.085, 0, 0.035, 0.085, 0.0006)
    from goods import put
    told = []
    with w.push(move(0.44, Y, -0.20)):
        told.append(put(w, 'can', 'cola', 1, 30))
    with w.push(move(0.17, Y, 0.10)):
        k_.bottle(w, 'glass#3a1c0a', 'cap#c9a040', 0.036, 0.285, 0.013)
    with w.push(move(-0.40, Y + 0.036, 0.05) @ rot_y(62) @ rot_z(-90)):
        k_.bottle(w, 'glass#3a1c0a', 'cap#c9a040', 0.036, 0.285, 0.013)
    return told


def age(s, told):
    import wear as a
    from wear import step
    from type import write
    from goods import print_all
    a.basics(s)
    x, y, z = s.P.T
    t = k_.paint(s, 111)
    print_all(s, told, 0.8)
    a.plastic(s, s.of('crate'), 112, 0.5)
    a.scratches(s, s.of('crate'), 200, seed=113, long=0.05)
    # checks of red and cream, printed on plastic
    q = 0.055
    cx, cz = np.where(np.abs(x) > 0.6, np.sign(x) * (0.6 + 0.66 - y), x), np.where(np.abs(z) > 0.6, np.sign(z) * (0.6 + 0.66 - y), z)
    fx, fz = (np.floor(cx / q) % 2), (np.floor(cz / q) % 2)
    c = s.of('cloth')
    tone = np.array([(0.66, 0.60, 0.50), (0.50, 0.16, 0.13), (0.36, 0.018, 0.016)])[(fx + fz).astype(int)]
    s.lay(c, tone, 0.20)
    s.high += c * (np.sin(x * 2400) * np.sin(z * 2400)) * 0.00006
    s.lay(s.of('under'), (0.5, 0.47, 0.42), 0.8)
    s.lay(s.of('grill'), t, 0.35)
    s.lay(s.of('tin'), t, 0.35, 1.0)
    s.lay(s.of('black'), (0.012, 0.012, 0.013), 0.3)
    s.lay(s.of('beer'), np.array([0.48, 0.24, 0.03]) * (0.9 + 0.2 * s.noise(0.01, 114))[:, None], 0.05)
    fo = s.of('foam')
    s.lay(fo, np.array([0.80, 0.76, 0.66]) * (0.8 + 0.3 * s.noise(0.003, 115, 2))[:, None], 0.5)
    m = s.of('meat')
    s.lay(m, np.array([0.17, 0.068, 0.030]) * (0.5 + 1.0 * s.noise(0.006, 116, 3))[:, None], 0.16)
    s.lay(m * step(0.55, 0.62, s.noise(0.012, 117)), (0.34, 0.20, 0.11), 0.14)
    s.high += m * s.noise(0.004, 118, 3) * 0.002
    s.lay(s.of('pod') + s.of('stick') + s.of('sauce'), np.where(s.of('sauce')[:, None] > 0, np.array([0.05, 0.02, 0.008]), t) * (0.75 + 0.5 * s.noise(0.005, 119))[:, None], 0.25)
    s.lay(s.of('tag'), '#f4f1e2', 0.7)
    b = np.radians(20)
    def bill(d, w, h):
        d.rectangle((0, 0, w, h), '#f4f1e2')
        write(d, 'お会計', w / 2, 20, 70, '#1a1a1c', weight=800, middle=True)
        for k, (n, p) in enumerate((('生中 ×5', '2,400'), ('ホルモン', '680'), ('枝豆', '350'), ('ねぎ塩', '720'), ('相談', '0'))):
            write(d, n, 20, 130 + k * 70, 46, '#2a2a7a', 'yuji-mai', 400); write(d, p, 210, 130 + k * 70, 46, '#2a2a7a', 'yuji-mai', 400)
        d.line((20, 490, w - 20, 490), '#1a1a1c', 4)
        write(d, '4,150', w / 2 + 40, 510, 80, '#2a2a7a', 'yuji-mai', 400, middle=True)
    s.stamp(a.label(330, 800, bill), (0.02, 0.6617, 0.26), (np.cos(b), 0, -np.sin(b)), (-np.sin(b), 0, -np.cos(b)), 0.070, depth=0.004, rough=0.7, wear=s.of('tag') if s.of('tag').any() else None)
    s.lay(s.of('phone'), (0.005, 0.005, 0.006), 0.06)
    glow = np.zeros((len(s.P), 3), np.float32)
    b = np.radians(-32)
    s.glow = None
    s.stamp(a.label(330, 720, lambda d, w, h: (d.rectangle((0, 0, w, h), '#0a1a2a'), write(d, '02:14', w / 2, 90, 110, '#ffffff', 'bebas-neue', 400, middle=True), d.rounded_rectangle((20, 280, w - 20, 410), 22, '#24405a'), write(d, '母', 45, 290, 42, '#ffffff', weight=800), write(d, 'まだ起きてる?', 45, 342, 38, '#cfe2f2', weight=600))), (-0.20, 0.6685, 0.20), (np.cos(b), 0, -np.sin(b)), (-np.sin(b), 0, -np.cos(b)), 0.066, depth=0.003, rough=0.06, glow=1.0)
    if s.glow is not None:
        glow += s.glow * 0.5
    em = s.of('ember')
    heat = step(0.35, 0.75, s.noise(0.02, 120, 3))
    s.lay(em, (0.03, 0.028, 0.027), 0.9)
    glow += (em * heat)[:, None] * np.array([1.0, 0.20, 0.03])
    d2 = (x + 0.08) ** 2 + (z + 0.10) ** 2
    near = np.exp(-d2 / 0.007) * (1 - em) * (y > 0.735) * (y < 0.775) * (s.G[:, 1] < 0.3)
    glow += near[:, None] * (s.color + 0.02) * np.array([1.6, 0.4, 0.08])
    # rings of mugs, fat around the grill, soot inside
    for px, pz in ((0.33, -0.36), (0.25, -0.30), (-0.42, 0.30), (-0.30, 0.38), (0.05, 0.36), (0.46, 0.10)):
        r = np.sqrt((x - px) ** 2 + (z - pz) ** 2)
        ring = np.exp(-((r - 0.044) / 0.0025) ** 2) * c
        s.rough *= 1 - 0.6 * ring; s.color *= (1 - 0.3 * ring)[:, None]
    s.lay(s.of('grill') * (y > 0.72) * step(0.3, 0.7, s.noise(0.01, 121)), (0.02, 0.012, 0.008), 0.4)
    drops = step(0.70, 0.73, s.noise(0.009, 122, 2)) * c * step(0.34, 0.16, np.sqrt(d2))
    s.lay(drops * 0.7, (0.14, 0.055, 0.015), 0.08)
    a.grime(s, 0.5)
    s.glow = glow
