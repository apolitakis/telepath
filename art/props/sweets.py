"""Sweets by weight: two rows of glass jars, trays under them, sticks on top of the counter of it all. 1.62 x 2.34 x 0.44 m. Front toward +z, origin: middle of its foot, at its back. See sweets.md."""
import numpy as np
import shelfwall
from kit import ball, circle, move, rot_x, rot_y, rot_z, scale

EYES = [((0.95, 1.45, 3.0), (0, 1.12, 0.2), 46), ((-0.30, 1.60, 1.35), (-0.30, 1.38, 0.2), 48)]
BEVEL = 0.0015
NEAR = 0.03
FAR = 0.3
HIDE = ('hid',)
SCALE = shelfwall.SCALE
SCALE_IN = {'wall': 0.4, 'shelf': 0.5, 'led': 0.3, 'juice': 1.5, 'lid': 1.2, 'sweet': 1.3, 'wrap': 1.3, 'tray': 0.7, 'label': 2.4, 'stick': 0.9, 'tag': 2.4, 'scoop': 1.0, 'paper': 0.9}
FLOORS = (0.18, 0.60, 1.00, 1.37, 1.735)
R, H = 0.088, 0.232
PASTEL = ('ff8ab0', 'ffe27a', '9fe0c0', 'a8c8ff', 'ffffff', 'd8b0ff')
LOUD = ('e01c28', 'ffb400', '20a04a', '1f6ad6', 'ff6a14', '8a2ab8')
JARS = [('konpeito', PASTEL, '星の金平糖'), ('ball', LOUD, '大玉'), ('mole', ('3a2a24', '5a4034', 'e88a9a'), 'もぐらグミ'), ('stick', ('ff3a4a', 'ffffff'), '紅白棒'), ('cube', ('ffd0e0', 'd8f4ff', 'fff4b0'), '寒天'), ('coil', ('141012', '3a1014'), '黒い渦'), ('wrap', ('ffc81e', 'e8203a', '1f9ad6'), '昨日の味'),
        ('ball', ('e8f4ff', 'b8d8f0'), 'ひみつ玉'), ('wrap', ('8a2ab8', 'd8b0ff'), '考えごと'), ('cube', ('20a04a', 'a8e040'), '抹茶'), ('konpeito', ('ffffff', 'e8f0ff'), '雪'), ('mole', ('ff5a6a', 'ffb400', '20c06a'), '三色もぐら'), ('stick', ('3a1c10', 'c88a4a'), 'ニッキ'), ('ball', ('ff8a1a', 'ffc060'), 'みかん')]
LABELS = []


def build(w):
    shelfwall.carcass(w)


def sweet(w, kind, tone, m='hid'):
    """One sweet, about 2 cm, lying at the origin."""
    c, fine = f'{m}#{tone}', m == 'hid'
    if kind == 'konpeito':
        ball(w, c, 0.0075, sides=10 if fine else 7)
        for a in range(0, 360, 60):
            for b in ((-40, 40) if fine else (30,)):
                t, u = np.radians(a + b), np.radians(b)
                ball(w, c, 0.0032, (0.0072 * np.cos(t) * np.cos(u), 0.0072 * np.sin(u), 0.0072 * np.sin(t) * np.cos(u)), 6 if fine else 4)
    elif kind == 'ball':
        ball(w, c, 0.0135, sides=18 if fine else 12)
    elif kind == 'cube':
        w.box(c, -0.011, -0.009, -0.011, 0.011, 0.009, 0.011, 0.003)
    elif kind == 'coil':
        t = np.linspace(0.6, 15, 42 if fine else 26)
        w.tube(c, [tuple(p) for p in np.stack([0.0012 * t * np.cos(t), 0 * t, 0.0012 * t * np.sin(t)], 1)], 0.0034, 7 if fine else 5)
    elif kind == 'wrap':
        with w.push(rot_z(90)):
            w.lathe(c, [(0, -0.012), (0.0085, -0.011), (0.0095, 0), (0.0085, 0.011), (0, 0.012)], 14 if fine else 8, crease=60)
            for s in (-1, 1):
                w.lathe(c, [(0.0015, s * 0.011), (0.0095, s * 0.022), (0.0088, s * 0.0225), (0.001, s * 0.013)][::s], 9 if fine else 6, crease=10)
    elif kind == 'mole':
        ball(w, c, 0.0125, (0, 0, 0), 14 if fine else 10, (0.85, 0.75, 1.15))
        ball(w, f'{m}#ffb0b8', 0.0035, (0, 0.001, 0.0145), 8 if fine else 5)
        for s in (-1, 1):
            ball(w, f'{m}#ffb0b8', 0.0045, (s * 0.0105, -0.004, 0.006), 8 if fine else 5, (1.2, 0.5, 1))


def heap(rng, n, r, step):
    """Places in layers that settle into each other, a little off."""
    out, y, layer = [], step * 0.5, 0
    while len(out) < n:
        off = rng.uniform(0, step, 2)
        row = [(x, z) for x in np.arange(-r, r, step) + off[0] for z in np.arange(-r, r, step * 0.9) + off[1] if x * x + z * z < (r - step * 0.45) ** 2]
        for x, z in row:
            out.append((x + rng.normal(0, step * 0.08), y + rng.normal(0, step * 0.10), z + rng.normal(0, step * 0.08)))
        y, layer = y + step * 0.80, layer + 1
    return out[:n]


def jar(w, k, rng, full):
    kind, tones, name = JARS[k]
    w.lathe('juice#f6faf8', [(0, 0.001), (R - 0.008, 0.001), (R, 0.010), (R, H - 0.045), (R - 0.006, H - 0.026), (R - 0.022, H - 0.012), (R - 0.022, H)], 48, crease=50)
    w.lathe('juice#f6faf8', [(R - 0.022, H - 0.004), (R - 0.016, H - 0.002), (R - 0.016, H + 0.002), (R - 0.022, H + 0.004)], 40)
    w.lathe('lid', [(R - 0.016, H + 0.003), (R - 0.015, H + 0.012), (0.030, H + 0.022), (0.010, H + 0.026), (0.009, H + 0.032), (0.016, H + 0.040), (0.014, H + 0.050), (0, H + 0.053)], 40, crease=50)
    step = dict(konpeito=0.0165, ball=0.025, cube=0.022, coil=0.030, wrap=0.027, mole=0.024, stick=0).get(kind)
    if kind == 'stick':
        for i in range(34):
            a, q = rng.uniform(0, 6.28), (R - 0.022) * np.sqrt(rng.uniform(0.1, 1))
            b = a + rng.normal(0, 0.25)
            lean = np.array([q * np.cos(b) * 0.95, H * rng.uniform(0.72, 0.88), q * np.sin(b) * 0.95])
            p0, p1 = np.array([q * np.cos(a), 0.012, q * np.sin(a)]), lean
            for t in range(16):
                w.tube(f'hid#{tones[t % 2]}', [tuple(p0 + (p1 - p0) * t / 16), tuple(p0 + (p1 - p0) * (t + 1) / 16)], 0.0055, 9)
        return name
    layers = (H - 0.045) * full / (step * 0.80)
    size = dict(konpeito=0.011, ball=0.0135, cube=0.018, coil=0.022, wrap=0.024, mole=0.019)[kind]
    for p in heap(rng, int(layers * np.pi * (R / step) ** 2 * 0.95), R - 0.006, step):
        d = float(np.hypot(p[0], p[2]))
        k_ = min(1.0, (R - 0.003 - size) / max(d, 1e-6))
        p = (p[0] * k_, min(p[1], H - 0.052 - size * 0.5), p[2] * k_)
        if np.hypot(p[0], p[2]) < R * 0.45 and p[1] < H * full * 0.55:
            continue            # nobody sees the middle
        with w.push(move(p[0], p[1] + 0.008, p[2]) @ rot_y(float(rng.uniform(0, 360))) @ rot_x(float(rng.uniform(-60, 60)))):
            sweet(w, kind, tones[int(rng.integers(len(tones)))])
    return name


def inside(w):
    LABELS.clear()
    shelfwall.walls(w, FLOORS, 'f4d8dc', strips=True)
    rng = np.random.default_rng(12)
    for row, y in enumerate((FLOORS[2], FLOORS[3])):
        for i in range(7):
            x, k = (i - 3) * 0.214, row * 7 + i
            with w.push(move(x + float(rng.normal(0, 0.004)), y, 0.215)):
                name = jar(w, k, rng, float(rng.uniform(0.62, 1.0)))
                # a paper label around the belly
                a = np.linspace(-34, 34, 15)
                for t0, t1 in zip(a[:-1], a[1:]):
                    q = [(np.sin(np.radians(t)) * (R + 0.0012), h, np.cos(np.radians(t)) * (R + 0.0012)) for t, h in ((t0, 0.030), (t1, 0.030), (t1, 0.078), (t0, 0.078))]
                    w.quad(f'label{k}', *q)
            LABELS.append((x, y + 0.054, 0.215 + R, name))
    # on top: lollipops in blocks, and tall bags
    y = FLOORS[4]
    for b, (x, tones) in enumerate(((-0.56, LOUD), (-0.14, PASTEL), (0.30, LOUD))):
        w.box('tray#6a4426', x - 0.16, y, 0.13, x + 0.16, y + 0.045, 0.31, 0.004)
        for i in range(6):
            for j in range(3):
                px, pz = x - 0.125 + i * 0.05 + (j % 2) * 0.012, 0.155 + j * 0.065
                h = y + 0.135 + 0.040 * (2 - j) + float(rng.normal(0, 0.005))
                w.tube('stick', [(px, y + 0.04, pz), (px, h - 0.012, pz)], 0.0022, 6)
                with w.push(move(px, h, pz) @ rot_y(float(rng.uniform(-25, 25)))):
                    tone = tones[int(rng.integers(len(tones)))]
                    if b == 1:
                        ball(w, f'sweet#{tone}', 0.0165, sides=14)
                    else:
                        t = np.linspace(0.0, 15.5, 34)
                        for s, c in ((0, tone), (np.pi, 'ffffff')):
                            w.tube(f'sweet#{c}', [tuple(p) for p in np.stack([0.00135 * t * np.cos(t + s), 0.00135 * t * np.sin(t + s), 0 * t], 1)], 0.0032, 5)
    with w.push(move(0.64, y, 0.20)):
        w.lathe('scoop', [(0, 0), (0.052, 0), (0.058, 0.004), (0.060, 0.075), (0.063, 0.078)], 34)
        for i in range(5):
            a = i * 1.25
            w.tube('scoop', [(0.02 * np.cos(a), 0.01, 0.02 * np.sin(a)), (0.05 * np.cos(a), 0.15, 0.05 * np.sin(a))], 0.0035, 8)
            ball(w, 'scoop', 0.017, (0.055 * np.cos(a), 0.165, 0.055 * np.sin(a)), 14, (1, 1.2, 0.45))
    # two floors of slanted trays with sweets in paper
    kinds = [('wrap', ('e8203a',)), ('mole', ('3a2a24', '4a342a')), ('wrap', ('1f9ad6', 'ffc81e')), ('cube', ('ffd0e0', 'fff4b0')), ('ball', LOUD), ('coil', ('141012',)), ('wrap', ('20a04a', 'ffffff')), ('konpeito', PASTEL)]
    for row, y in enumerate(FLOORS[:2]):
        for i in range(4):
            kind, tones = kinds[row * 4 + i]
            with w.push(move((i - 1.5) * 0.384, y + 0.088, 0.20) @ rot_x(24)):
                a, b, t = 0.182, 0.150, 0.008
                c = 'tray#c8a070'
                w.box(c, -a, -0.008, -b, a, 0, b, 0.001)
                for s in (-1, 1):
                    w.box(c, s * a - t / 2, -0.008, -b, s * a + t / 2, 0.050, b, 0.0015)
                    w.box(c, -a, -0.008, s * b - t / 2, a, 0.050, s * b + t / 2, 0.0015)
                big = 1.8
                step = dict(konpeito=0.0175, ball=0.026, cube=0.024, coil=0.034, wrap=0.030, mole=0.026)[kind] * big
                for layer in range(2):
                    for px in np.arange(-a + step * 0.6, a - step * 0.4, step):
                        for pz in np.arange(-b + step * 0.5, b - step * 0.4, step):
                            if layer and rng.random() < 0.35:
                                continue
                            with w.push(move(float(px + rng.normal(0, 0.003)) + layer * step * 0.3, 0.014 + layer * step * 0.45, float(pz + rng.normal(0, 0.003)) + layer * step * 0.3) @ rot_y(float(rng.uniform(0, 360))) @ rot_x(float(rng.uniform(-35, 35))) @ scale(big)):
                                sweet(w, kind, tones[int(rng.integers(len(tones)))], 'sweet')
                with w.push(move(0.06, 0.050, 0.10) @ rot_y(-50 + 30 * i) @ rot_z(-14)):
                    if (i + row) % 2:
                        w.tube('scoop', [(-0.02, 0, 0), (-0.10, 0.006, 0)], 0.006, 10)
                        ball(w, 'scoop', 0.032, (0.012, -0.003, 0), 20, (1.2, 0.35, 0.8))
            shelfwall.tag(w, (i - 1.5) * 0.384 + 0.10, y, ('運動会の午後', '祖父のうそ', '初めての海', '言えない話', '遠足の前夜', '夜ふかし', '仲直り', '星を見た日')[row * 4 + i], ('120', '150', '180', '200', '90', '110', '160', '80')[row * 4 + i])
    return {}


def paint(s, told):
    import wear as a
    from type import write
    t = shelfwall.paint(s)
    s.clear = np.zeros(len(s.P), np.float32)
    s.lay(s.of('juice'), t, 0.03)
    s.clear += s.of('juice')
    s.lay(s.of('lid'), (0.62, 0.06, 0.10), 0.2)
    sugar = s.noise(0.0012, 9, 2)
    s.lay(s.of('sweet'), t * (0.85 + 0.3 * sugar)[:, None], 0.16 + 0.2 * sugar)
    grain = s.noise(0.03, 5, 4, stretch=(1, 7, 7))
    s.lay(s.of('tray'), t * (0.55 + 0.8 * grain)[:, None], 0.6)
    s.lay(s.of('stick'), (0.9, 0.88, 0.82), 0.7)
    s.lay(s.of('scoop'), (0.64, 0.64, 0.65), 0.18, 1.0)
    for k, (x, y, z, name) in enumerate(LABELS):
        def face(d, w, h, name=name):
            d.rectangle((0, 0, w, h), '#fff4d8')
            d.rectangle((14, 14, w - 14, h - 14), outline='#a81a2e', width=7)
            write(d, name, w / 2, 62, 150 if len(name) < 5 else 118, '#a81a2e', 'yuji-mai', 400, middle=True)
            write(d, f'百グラム {280 + (k * 70) % 360}円', w / 2, 262, 66, '#2a1a14', weight=700, middle=True)
        s.stamp(a.label(820, 390, face), (x, y, z), (1, 0, 0), (0, 1, 0), 0.100, depth=0.05, rough=0.75, wear=s.of(f'label{k}'))
    s.glow = (s.of('led')[:, None] * np.array([1.0, 0.92, 0.84])).astype(np.float32)


def shine(s, back):
    s.seen = s.shoot((0.0, 1.45, 2.6), shelfwall.strips(FLOORS, (1.0, 0.93, 0.86), 7.0), back, samples=SAMPLES)
    s.color = s.color * 0.35


SAMPLES = 40
GLOW, GLOW_IN = 1.0, 0.9


def age(s, *_):
    shelfwall.age(s, '思い出飴本舗', 'SWEETS YOU ONCE HAD', '#b8203a', '#fff4d8', '#ffd0d8', (0.34, 0.20, 0.10))
