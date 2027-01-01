"""A map of the underground in a steel frame, lit from above. 1800 x 1200 x 90 mm. Origin: middle of its back. See wallmap.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

EYES = [((0.5, 0.15, 2.4), (0, 0.02, 0), 40), ((-0.35, 0.1, 0.8), (-0.3, 0.05, 0), 46)]
BEVEL = 0.0015
GLOW = 1.5
FAR = 0.6
SCALE = {'map': 2.0, 'frame': 1.0, 'steel': 0.9, 'lamp': 0.5, 'black': 0.3}
W, H = 0.9, 0.6


def build(w):
    w.box('black', -W + 0.02, -H + 0.02, 0, W - 0.02, H - 0.02, 0.030)
    for a, b, c, d in ((-W, -H, -W + 0.035, H), (W - 0.035, -H, W, H), (-W + 0.035, -H, W - 0.035, -H + 0.035), (-W + 0.035, H - 0.035, W - 0.035, H)):
        w.box('frame', a, b, 0, c, d, 0.048, 0.004)
    w.box('map', -W + 0.035, -H + 0.035, 0.030, W - 0.035, H - 0.035, 0.0315)
    for x in (-1, 1):
        for y in (-1, 1):
            with w.push(move(x * (W - 0.0175), y * (H - 0.0175), 0.048)):
                w.extrude('steel', circle(0.008, 14), 0, 0.003)
                w.extrude('black', circle(0.0035, 6), 0.003, 0.0033)
    for x in (-0.6, 0, 0.6):
        w.tube('steel', bend([(x, H + 0.01, 0.0), (x, H + 0.07, 0.03), (x, H + 0.075, 0.12)], 0.02, 4), 0.007, 8)
    w.box('frame', -0.78, H + 0.058, 0.10, 0.78, H + 0.092, 0.150, 0.006)
    w.box('lamp#eaf4ff', -0.76, H + 0.055, 0.108, 0.76, H + 0.0585, 0.142)


def chart():
    """Lines at 0, 45 and 90 degrees, as such maps are drawn everywhere. Names are invented, and one line has no end."""
    from brands import Print, DELA
    p = Print(1730, 1130, seed=4, zoom=1.15)
    w, h = p.w, p.h
    p.band(0, h, '#f4f2ea')
    # the harbor and the river under everything
    p.poly([(-w / 2, h * 0.80), (-w * 0.30, h * 0.80), (-w * 0.22, h * 0.72), (-w * 0.04, h * 0.72), (w * 0.05, h * 0.82), (w * 0.28, h * 0.82), (w * 0.36, h * 0.74), (w / 2, h * 0.74), (w / 2, h), (-w / 2, h)], '#cfe4ee')
    p.line([(-w * 0.13, h * 0.16), (-w * 0.13, h * 0.38), (-w * 0.07, h * 0.44), (-w * 0.07, h * 0.72)], '#cfe4ee', 46)
    p.band(0, h * 0.115, '#16343a')
    p.words('新月地下鉄 路線図', -w * 0.24, h * 0.018, 82, '#f4f2ea', weight=800)
    p.words('UNDERGROUND MAP', w * 0.14, h * 0.030, 74, '#9fd8cc', 'bebas-neue', gap=1.08)
    u = w / 26
    lines = {
        'E': ('#0c8f6a', '東港線', [(-11, 8.6), (-7, 8.6), (-5, 6.6), (2, 6.6), (4, 8.6), (11.5, 8.6)]),
        'C': ('#d8281c', '中央線', [(-11.5, 4.4), (-3, 4.4), (-1, 6.4), (-1, 9), (1, 11), (8, 11)]),
        'N': ('#1763b5', '夜市線', [(-8, 2.4), (-8, 6.6), (-6, 8.6), (-6, 12), (-3, 14.2), (6, 14.2), (8, 12.2), (8, 4.4), (10, 2.6)]),
        'M': ('#f2a21a', '環状線', [(-4, 3.2), (4, 3.2), (6, 5.2), (6, 10), (4, 12), (-4, 12), (-6, 10), (-6, 5.2), (-4, 3.2)]),
        'Y': ('#7a3fb0', '昨日線', [(11.5, 5.4), (4, 5.4), (2, 7.4), (2, 12.8), (0.6, 14.2)]),
        'S': ('#e85a8a', '海底線', [(-10, 13.4), (-6, 13.4), (-3, 10.4), (3, 10.4), (5, 12.4), (11.5, 12.4)]),
    }
    at = lambda q: (q[0] * u, h * 0.115 + q[1] * u * 0.99 - u * 0.6)  # noqa: E731
    for k, (c, name, path) in lines.items():
        p.line([at(q) for q in path], '#f4f2ea', 21)
        p.line([at(q) for q in path], c, 15)
    # where the line called Yesterday goes on, nobody knows: it fades into dots
    for k in range(7):
        p.disc(*at((0.35 - k * 0.42, 14.42 + k * 0.30)), 5.5 - k * 0.6, '#7a3fb0')
    names = ['塔の下', '記憶銀行', '夜市', '硝子町', '電池横丁', '雨宿り', '海底広場', '白線', '耳の丘', '静寂', '七曲り', '灯台前', '工場南', '猫坂', '空地', '旧港', '東雲', '眠り橋', '声の広場', '三番倉庫', '針の森', '月見台', '地下庭園', '無人駅', '鏡池', '時計店', '低い空', '夕凪', '十三番', '魚市場', '歯車', '病院裏', '図書館', '風見', '北の壁', '待合', '青電話', '踏切', '半月', '終夜', '紙屋', '糸電話']
    i = 0
    for k, (c, name, path) in lines.items():
        for a, b in zip(path, path[1:]):
            n = max(int(np.hypot(b[0] - a[0], b[1] - a[1]) / 1.75), 1)
            for j in range(n):
                q = (a[0] + (b[0] - a[0]) * (j + 0.5) / n, a[1] + (b[1] - a[1]) * (j + 0.5) / n)
                x, y = at(q)
                p.disc(x, y, 9.5, '#22262a')
                p.disc(x, y, 6.6, '#ffffff')
                flat = abs(b[1] - a[1]) < 0.1
                t = names[i % len(names)]
                i += 1
                if flat:
                    p.words(t, x, y + (12 if j % 2 else -32), 17, '#22262a', weight=700)
                else:
                    p.words(t, x + 16 + 8.5 * len(t), y - 11, 17, '#22262a', weight=700)
    for q in ((-1, 6.5), (-6, 8.6), (6, 8.6), (2, 10.5), (-6, 6), (8, 8.6), (2, 12), (6, 5.4)):
        x, y = at(q)
        p.card(x - 20, y - 15, x + 20, y + 15, '#22262a', 15)
        p.card(x - 16, y - 11, x + 16, y + 11, '#ffffff', 11)
    x, y = at((4.6, 8.6))
    p.card(x - 74, y - 86, x + 74, y - 30, '#d8281c', 8)
    p.poly([(x - 14, y - 32), (x + 14, y - 32), (x, y - 12)], '#d8281c')
    p.words('現在地', x, y - 81, 38, '#ffffff', weight=800)
    p.disc(x, y, 15, '#d8281c')
    p.disc(x, y, 8, '#ffffff')
    p.card(-w * 0.485, h * 0.845, -w * 0.20, h * 0.975, '#ffffff', 8)
    for j, (k, (c, name, _)) in enumerate(lines.items()):
        xx, yy = -w * 0.470 + (j % 3) * w * 0.094, h * 0.860 + (j // 3) * h * 0.055
        p.disc(xx + 16, yy + 16, 16, c)
        p.words(k, xx + 16, yy - 1, 27, '#ffffff', 'bebas-neue')
        p.words(name, xx + 82, yy + 3, 23, '#22262a', weight=700)
    p.words('終電のあとも、ひとつだけ走っています。', w * 0.24, h * 0.935, 26, '#16343a', weight=700)
    p.grain()
    return p.done(1)


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    x, y, z = s.P.T
    s.lay(s.of('frame'), np.array([0.50, 0.50, 0.50]) * (0.9 + 0.2 * s.noise(0.0012, 3, 2, stretch=(40, 1, 1))[:, None]), 0.30, 1.0)
    s.lay(s.of('map'), '#f0eee6', 0.16)
    s.lay(s.of('lamp'), a.tints(s), 0.3)
    s.stamp(chart(), (0, 0, 0.0315), (1, 0, 0), (0, 1, 0), 1.73, depth=0.004, rough=0.16)
    # where everybody's finger has been
    here = np.array([4.6 * 1.73 / 26, 0.565 - 1.13 * 0.115 - (8.6 * 0.99 - 0.6) * 1.73 / 26, 0.0315])
    worn = np.clip(s.near(here, 0.05) * 1.3, 0, 1) * s.noise(0.006, 5) * s.of('map')
    s.lay(worn * 0.75, (0.55, 0.52, 0.45), 0.5)
    for t, at_, wide, ink in (('ここじゃない', here + (0.16, -0.045, 0), 0.16, '#1a3a8a'), ('もう遅い', np.array([-0.05, -0.47, 0.0315]), 0.13, '#7a1f5c')):
        s.stamp(a.label(620, 150, lambda d, w, h: write(d, t, w / 2, 10, 96, ink, 'yuji-mai', 400, middle=True)), at_, (0.995, 0.09, 0), (-0.09, 0.995, 0), wide, depth=0.004, rough=0.4)
    s.stamp(a.label(420, 160, lambda d, w, h: write(d, 'モグラ通信', w / 2, 30, 74, '#f2f2ea', 'reggae-one', 400, middle=True), '#7a1f5c', 12), (0.62, -0.50, 0.0315), (0.99, -0.12, 0), (0.12, 0.99, 0), 0.10, depth=0.004, rough=0.5, wear=step(0.28, 0.40, s.noise(0.012, 117)))
    a.scratches(s, s.of('map'), 90, seed=812, long=0.12, color=(0.75, 0.75, 0.74))
    a.scratches(s, s.of('frame'), 90, seed=813, long=0.04)
    a.grime(s, 0.55)
    a.dust(s, 0.6)
    # the lamp above paints the sheet: bright at the top
    s.glow = s.of('lamp')[:, None] * np.array([0.9, 0.96, 1.0], np.float32) + s.color * (s.of('map') * (0.05 + 0.42 * np.exp(-(0.60 - y) / 0.42)) * (0.75 + 0.25 * np.exp(-(x / 0.75) ** 4)))[:, None]
