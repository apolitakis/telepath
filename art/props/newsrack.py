"""A rack with free papers and a paid one, for a pavement. 0.9 x 1.25 x 0.5 m. Front toward +z, back at z = 0. See newsrack.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

EYES = [((0.8, 1.45, 1.9), (0, 0.66, 0.25), 38), ((-0.15, 1.35, 1.0), (-0.12, 0.85, 0.3), 46)]
BEVEL = 0.0015
NEAR = 0.03
FAR = 0.3
SCALE = {'case': 0.6, 'cover': 1.9, 'paper': 0.7, 'steel': 0.9, 'sign': 1.4, 'black': 0.3}
WIDE = 0.27


def build(w):
    # two legs of bent tube, and weights at their feet
    for s in (-1, 1):
        w.tube('case#22324a', bend([(s * 0.42, 0.025, 0.46), (s * 0.42, 0.025, 0.04), (s * 0.42, 1.18, 0.04)], 0.06, 6), 0.016, 14)
        w.box('black', s * 0.42 - 0.03, 0.0, 0.36, s * 0.42 + 0.03, 0.03, 0.47, 0.004)
        w.box('black', s * 0.42 - 0.03, 0.0, 0.02, s * 0.42 + 0.03, 0.03, 0.10, 0.004)
    # four shelves like stairs. Papers lean in each of them
    told = []
    rng = np.random.default_rng(6)
    for r in range(3):
        y, z = 0.22 + r * 0.30, 0.34 - r * 0.115
        with w.push(move(0, y, z) @ rot_x(-20)):
            w.box('case#22324a', -0.42, -0.006, -0.055, 0.42, 0.0, 0.05, 0.001)
            w.box('case#22324a', -0.42, 0.0, -0.058, 0.42, 0.30, -0.055, 0.001)
            w.box('case#22324a', -0.42, 0.0, 0.047, 0.42, 0.055, 0.050, 0.001)
            for c in range(4):
                x = -0.42 + 0.28 * c
                w.box('case#22324a', x - 0.0012, 0.0, -0.055, x + 0.0012, 0.14, 0.047)
            for c in range(3):
                x = -0.28 + 0.28 * c
                n = int(rng.integers(5, 17)) if (r, c) != (1, 2) else 1
                for k in range(n):
                    z0 = -0.053 + k * 0.0052
                    lean = rng.uniform(0.0, 0.004)
                    top = 0.285 + rng.uniform(-0.004, 0.006)
                    a = x - 0.118 + rng.uniform(-0.006, 0.006)
                    last = k == n - 1
                    w.box('cover' if last else 'paper#c9c4b2', a, 0.001, z0, a + 0.236, top, z0 + 0.0042, 0.001)
                    if last:
                        told.append((r, c, a + 0.118, top / 2, z0 + 0.0042))
    w.box('sign', -0.40, 1.165, 0.030, 0.40, 1.265, 0.050, 0.003)
    # a tin for coins, chained
    with w.push(move(0.475, 0.72, 0.10)):
        w.box('tin#c98a1c', -0.035, 0, -0.045, 0.035, 0.13, 0.045, 0.004)
        w.box('black', -0.012, 0.1295, -0.0015, 0.012, 0.1305, 0.0015)
    for s in (-1, 1):
        w.tube('steel', [(s * 0.436, 0.76, 0.04), (0.475 if s > 0 else s * 0.42, 0.76, 0.06)], 0.005, 8)
    return told


def cover(d, x, y, r, name, ink, ground, rng):
    """Every magazine gets a picture of its own, in its two colors. r is half the height there is."""
    ring = lambda a, b, q, c: d.ellipse((a - q, b - q, a + q, b + q), c)  # noqa: E731
    if name == '週刊 耳':                       # an ear that is also a question
        ring(x, y, r, ink)
        d.arc((x - r * 0.52, y - r * 0.78, x + r * 0.52, y + r * 0.26), 170, 440, ground, int(r * 0.17))
        d.arc((x - r * 0.24, y - r * 0.50, x + r * 0.26, y + r * 0.02), 150, 400, ground, int(r * 0.11))
        d.line([(x + r * 0.30, y + r * 0.10), (x + r * 0.10, y + r * 0.34), (x + r * 0.06, y + r * 0.52)], ground, int(r * 0.17), 'curve')
        ring(x + r * 0.06, y + r * 0.74, r * 0.11, ground)
    elif name == 'モグラ通信':                   # a mole in its hole, with glasses
        d.pieslice((x - r * 1.1, y - r * 0.05, x + r * 1.1, y + r * 1.9), 180, 360, ink)
        d.pieslice((x - r * 0.62, y - r * 0.95, x + r * 0.62, y + r * 1.2), 180, 360, ground)
        d.pieslice((x - r * 0.54, y - r * 0.87, x + r * 0.54, y + r * 1.2), 180, 360, '#1a0d18')
        for q in (-1, 1):
            ring(x + q * r * 0.23, y - r * 0.36, r * 0.20, ink)
            ring(x + q * r * 0.23, y - r * 0.36, r * 0.14, '#1a0d18')
            d.line((x + q * r * 0.17, y - r * 0.42, x + q * r * 0.25, y - r * 0.48), ink, 6)
            for t in range(4):
                d.line((x + q * r * (0.56 + t * 0.10), y + r * 0.20, x + q * r * (0.50 + t * 0.13), y + r * 0.02), ink, 14)
        ring(x, y - r * 0.12, r * 0.11, '#e0507a')
    elif name == '部屋':                        # a plan: one room, no window, a door that leads back in
        a = r * 0.92
        d.rectangle((x - a, y - a, x + a, y + a), ink)
        d.rectangle((x - a + 22, y - a + 22, x + a - 22, y + a - 22), ground)
        d.line((x + r * 0.16, y - a, x + r * 0.16, y + r * 0.10), ink, 16)
        d.line((x + r * 0.16, y + r * 0.42, x + a, y + r * 0.42), ink, 16)
        d.pieslice((x + r * 0.16 - r * 0.42, y + r * 0.0, x + r * 0.16 + r * 0.42, y + r * 0.84), 90, 180, None, ink, 7)
        d.rounded_rectangle((x - r * 0.74, y - r * 0.72, x - r * 0.26, y + r * 0.12), 14, None, ink, 8)
        d.rounded_rectangle((x - r * 0.66, y - r * 0.66, x - r * 0.34, y - r * 0.46), 8, ink)
        d.ellipse((x + r * 0.34, y - r * 0.66, x + r * 0.72, y - r * 0.28), None, ink, 8)
        d.rectangle((x + r * 0.34, y + r * 0.58, x + r * 0.74, y + r * 0.72), None, ink, 7)
    elif name == 'CHROME':                     # a hand with its joints on show
        d.rounded_rectangle((x - r * 0.40, y + r * 0.02, x + r * 0.36, y + r * 0.74), int(r * 0.16), ink)
        d.rectangle((x - r * 0.26, y + r * 0.70, x + r * 0.22, y + r * 1.0), ink)
        for q, (top, lean) in enumerate(((-0.62, -0.10), (-0.92, -0.03), (-0.86, 0.04), (-0.58, 0.13))):
            a = x - r * 0.31 + q * r * 0.195
            pts = [(a + lean * r * t, y + r * 0.10 + (top - 0.10) * r * t) for t in (0, 0.36, 0.40, 0.68, 0.72, 1.0)]
            for u, v in ((0, 1), (2, 3), (4, 5)):
                d.line((*pts[u], *pts[v]), ink, int(r * 0.15))
            ring(*pts[5], r * 0.074, ink)
            for c in (1, 3):
                m = (pts[c][0] + pts[c + 1][0]) / 2, (pts[c][1] + pts[c + 1][1]) / 2
                ring(*m, r * 0.045, '#e8641c')
        d.line([(x + r * 0.26, y + r * 0.52), (x + r * 0.56, y + r * 0.24), (x + r * 0.68, y - r * 0.08)], ink, int(r * 0.16), 'curve')
        ring(x + r * 0.68, y - r * 0.08, r * 0.08, ink)
        ring(x - r * 0.02, y + r * 0.40, r * 0.17, ground)
        ring(x - r * 0.02, y + r * 0.40, r * 0.10, '#e8641c')
    elif name == 'ラーメン地図':                 # a bowl that holds a town's streets
        d.pieslice((x - r, y - r * 0.95, x + r, y + r * 0.95), 0, 180, ink)
        d.rectangle((x - r * 0.42, y + r * 0.84, x + r * 0.42, y + r * 1.0), ink)
        for q in range(7):
            a = x - r * 0.78 + q * r * 0.26
            d.line([(a + 9 * np.sin(t * 0.9 + q), y - r * 0.05 - t * r * 0.045) for t in range(11)], ink, 11, 'curve')
        for k in range(2):
            d.line([(x + r * (0.50 + 0.07 * k), y), (x + r * (0.16 + 0.07 * k), y - r * 0.98)], ink, 9)
        for a, b, c, e in ((-0.8, 0.22, 0.8, 0.22), (-0.66, 0.5, 0.66, 0.5), (-0.4, 0.02, -0.28, 0.80), (0.1, 0.02, 0.1, 0.88), (0.5, 0.02, 0.36, 0.72)):
            d.line((x + a * r, y + b * r, x + c * r, y + e * r), ground, 9)
        ring(x + r * 0.10, y + r * 0.36, r * 0.13, ground)
        ring(x + r * 0.10, y + r * 0.36, r * 0.06, ink)
    else:                                      # night jobs: a grid of offers, most of them gone
        for c in range(4):
            for q in range(4):
                a, b = x - r * 1.16 + c * r * 0.59, y - r * 0.98 + q * r * 0.50
                full = rng.random() < 0.55
                d.rounded_rectangle((a, b, a + r * 0.54, b + r * 0.44), 8, ink if full else None, ink, 5)
                for t in range(3):
                    d.line((a + 12, b + 18 + t * r * 0.12, a + r * rng.uniform(0.28, 0.46), b + 18 + t * r * 0.12), ground if full else ink, 8)


def page(d, w, h, k):
    from type import write
    rng = np.random.default_rng(40 + k)
    kinds = [
        ('新月日報', 'yuji-mai', '#f2efe4', '#1a1a1c', '市長、夢を見たと認める', '「誰の夢かは言えない」'),
        ('東港新聞', 'shippori-mincho-b1', '#f2efe4', '#1a1a1c', '地下鉄に十三番目の駅', '降りた人はまだいない'),
        ('夜の仕事', 'dela-gothic-one', '#ffd81a', '#c3161c', '無料! 求人 480 件', '記憶の運搬 日払い'),
        ('モグラ通信', 'reggae-one', '#7a1f5c', '#f4e9c8', '頭の中は私有地だ', '読まれない方法 特集'),
        ('部屋', 'dela-gothic-one', '#1f8f8a', '#ffffff', '窓のない部屋 2.1 万円から', '静かな隣人 保証つき'),
        ('CHROME', 'anton', '#0b0c10', '#39d0ff', '義手 秋の新色', '指先で味がわかる'),
        ('週刊 耳', 'mochiy-pop-one', '#ff8a5a', '#ffffff', 'あの人の本音 大公開', '本人も知らなかった'),
        ('SHINGETSU', 'bebas-neue', '#e9e6da', '#1a1a1c', 'The mayor had a dream', 'Nobody will say whose'),
        ('ラーメン地図', 'mochiy-pop-one', '#c3161c', '#ffe48a', '深夜三時の七十二杯', '折りたたみ地図つき'),
    ]
    name, f, ground, ink, big, small = kinds[k]
    d.rectangle((0, 0, w, h), ground)
    news = ground in ('#f2efe4', '#e9e6da')
    write(d, name, w / 2, 16, (118 if len(name) < 6 else 92) if f != 'bebas-neue' else 150, ink, f, 400, middle=True)
    if news:
        d.line((20, 168, w - 20, 168), ink, 5)
        write(d, big, w / 2, 182, 52 if len(big) < 12 else 46, ink, weight=800, middle=True)
        write(d, small, w / 2, 250, 32, ink, weight=600, middle=True)
        d.rectangle((30, 310, 360, 520), '#77756c')
        for q in range(9):
            a, b = rng.integers(40, 330), rng.integers(330, 480)
            d.rectangle((a, b, a + 20, 520), '#3a3a38' if q % 2 else '#a09e94')
        for col, x0 in ((0, 30), (1, 205), (2, 380)):
            for y in range(540 if col < 2 else 310, h - 20, 15):
                d.line((x0, y, x0 + int(rng.integers(90, 158)), y), '#66645c', 5)
    else:
        cover(d, w / 2, 150 + (h - 340) / 2, min(w * 0.42, (h - 360) / 2), name, ink, ground, rng)
        d.rectangle((0, h - 190, w, h), ink)
        write(d, big, w / 2, h - 172, 52 if len(big) < 10 else 42, ground, weight=800, middle=True)
        write(d, small, w / 2, h - 90, 38, ground, weight=700, middle=True)


def age(s, told):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    y = s.P[:, 1]
    p = s.of('case') + s.of('tin')
    a.enamel(s, p, 2, 0.34)
    t = np.radians(20)
    s.lay(s.of('paper') + s.of('cover'), a.tints(s), 0.8)
    s.lay(s.of('paper') * 0.5 * s.noise(0.0015, 3, 2, stretch=(20, 20, 1)), (0.25, 0.24, 0.20), 0.85)
    for r, c, x, yy, z in told:
        k = r * 3 + c
        o = np.array([0, 0.22 + r * 0.30, 0.34 - r * 0.115])
        at_ = o + np.array([x, yy * np.cos(t) + z * np.sin(t), -yy * np.sin(t) + z * np.cos(t)])
        s.stamp(a.label(560, 700, lambda d, w, h: page(d, w, h, k)), at_, (1, 0, 0), (0, np.cos(t), -np.sin(t)), 0.236, depth=0.003, rough=0.45 if k in (2, 4, 5, 6, 8) else 0.8, wear=s.of('cover'))
    s.high += s.of('cover') * (s.noise(0.05, 7, 3) - 0.5) * 0.002
    def head(d, w, h):
        d.rectangle((0, 0, w, h), '#f0c020')
        write(d, 'ご自由に', 30, 20, 110, '#151515', 'dela-gothic-one', 400)
        write(d, 'TAKE ONE', 520, 24, 130, '#151515', 'bebas-neue', 400)
        write(d, '新聞は 100円', 960, 52, 66, '#a81a14', weight=800)
    s.stamp(a.label(1440, 180, head), (0, 1.215, 0.050), (1, 0, 0), (0, 1, 0), 0.80, depth=0.004, rough=0.35)
    s.stamp(a.label(200, 200, lambda d, w, h: (write(d, '100', w / 2, 20, 110, '#1a1a1c', 'bebas-neue', 400, middle=True), write(d, '円', w / 2, 125, 54, '#1a1a1c', weight=800, middle=True))), (0.475, 0.78, 0.145), (1, 0, 0), (0, 1, 0), 0.055, depth=0.004, rough=0.4)
    s.stamp(a.label(420, 160, lambda d, w, h: write(d, 'NO SIGNAL', w / 2, 26, 92, '#e8d23a', 'anton', 400, middle=True), '#141414', 12), (-0.30, 0.245, 0.3955), (1, 0.05, 0), (-0.05, 0.94, -0.34), 0.08, rough=0.5, wear=step(0.28, 0.40, s.noise(0.012, 117)), depth=0.02)
    # thin sheets count as all edge, and they aren't
    s.edge *= 0.5
    hole = a.chips(s, p, seed=61, much=0.9, size=0.010, thick=0.0002)
    a.scratches(s, p, 120, seed=62, long=0.05)
    rot = step(0.58, 0.68, 0.5 * step(0.35, 0.0, y) + 0.3 * s.hollow + 0.45 * s.noise(0.02, 63)) * (p + s.of('steel'))
    a.rust(s, rot, 64)
    a.bleed(s, hole + rot, 0.06, 0.6)
    a.grime(s, 0.7)
    a.dust(s, 0.6)
