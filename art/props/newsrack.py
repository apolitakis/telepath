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
        cx, cy = w / 2, h * 0.55
        for q in range(7, 0, -1):
            r = q * 26
            d.ellipse((cx - r, cy - r, cx + r, cy + r), ink if q % 2 else ground)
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
    hole = a.chips(s, p, seed=61, much=0.9, size=0.010, thick=0.0002)
    a.scratches(s, p, 120, seed=62, long=0.05)
    rot = step(0.58, 0.68, 0.5 * step(0.35, 0.0, y) + 0.3 * s.hollow + 0.45 * s.noise(0.02, 63)) * (p + s.of('steel'))
    a.rust(s, rot, 64)
    a.bleed(s, hole + rot, 0.06, 0.6)
    a.grime(s, 0.7)
    a.dust(s, 0.6)
