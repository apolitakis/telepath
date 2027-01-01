"""The prizes of an arcade, in a lit glass case on a counter. 1.52 x 0.47 x 0.38 m. Front toward +z, origin: middle of its foot. See prizecase.md."""
import numpy as np
from kit import ball, circle, move, rot_x, rot_y, rot_z
from plush import mole

EYES = [((0.55, 0.70, 1.55), (0, 0.22, 0), 46), ((-0.35, 0.42, 0.72), (-0.30, 0.20, 0), 46)]
BEVEL = 0.0015
NEAR = 0.02
FAR = 0.25
SCALE = {'paint': 0.9, 'steel': 0.9, 'foot': 0.2, 'back': 0.2, 'card': 1.8, 'header': 1.6}
SCALE_IN = {'wall': 0.5, 'shelf': 0.6, 'led': 0.3, 'fur': 1.5, 'nose': 1.3, 'eye': 1.6, 'prize': 1.5, 'vial': 1.9, 'soul': 1.2, 'tag': 2.6, 'chrome': 1.3}
X, Y0, Y1, GLASS, BACK = 0.735, 0.045, 0.420, 0.172, -0.160
MID = 0.225
TAGS = []


def build(w):
    red = 'paint#8a1626'
    w.box('foot', -0.74, 0, -0.17, 0.74, 0.012, 0.17)
    w.box(red, -0.76, 0.010, -0.19, 0.76, Y0 - 0.003, 0.19, 0.005)
    w.box(red, -0.76, Y1 + 0.003, -0.19, 0.76, 0.462, 0.19, 0.006)
    for s in (-1, 1):
        w.box('steel', min(s * 0.740, s * 0.760), Y0 - 0.004, 0.166, max(s * 0.740, s * 0.760), Y1 + 0.004, 0.188, 0.003)
        w.box(red, min(s * 0.740, s * 0.758), Y0 - 0.004, -0.188, max(s * 0.740, s * 0.758), Y1 + 0.004, 0.166, 0.003)
    w.box('back', -0.74, Y0 - 0.004, -0.186, 0.74, Y1 + 0.004, -0.170)
    w.box('steel', -0.742, Y0 - 0.006, 0.174, 0.742, Y0 + 0.006, 0.187, 0.002)
    w.box('steel', -0.742, Y1 - 0.006, 0.174, 0.742, Y1 + 0.006, 0.187, 0.002)
    w.box('header', -0.70, Y1 + 0.0085, 0.1895, 0.70, 0.458, 0.1912, 0.0006)
    # a hand-written card on its lid, folded like a tent, and a bell to ring
    with w.push(move(-0.42, 0.462, 0.06) @ rot_y(8)):
        for s in (-1, 1):
            with w.push(move(0, 0, s * 0.032) @ rot_x(-s * 17)):
                w.box('card' if s > 0 else 'card2', -0.11, 0, -0.0004, 0.11, 0.105, 0.0004, 0.0002)
    with w.push(move(0.52, 0.462, 0.05)):
        w.lathe('foot', [(0, 0), (0.040, 0), (0.041, 0.005), (0.036, 0.010), (0, 0.010)], 36)
        w.lathe('steel', [(0.0395, 0.011), (0.039, 0.016), (0.034, 0.027), (0.022, 0.036), (0.006, 0.039), (0, 0.039)], 40, crease=60)
        w.lathe('steel', [(0.0035, 0.038), (0.0035, 0.045), (0.006, 0.046), (0.006, 0.049), (0, 0.050)], 20)
    from goods import behind
    behind(w, -0.9)


def vial(w, t, hue, full, name):
    """What somebody remembers, in a bottle with a cork. It glows."""
    w.lathe(f'soul#{hue}', [(0, 0), (0.0185, 0.0), (0.0195, 0.004), (0.0195, full)], 32, crease=60)
    w.lathe('vial', [(0.0195, full), (0.0195, 0.066), (0.014, 0.078), (0.0095, 0.082), (0.0095, 0.094), (0.0112, 0.096)], 32, crease=50)
    w.lathe('prize#b98a58', [(0.0090, 0.086), (0.0098, 0.104), (0.0075, 0.106), (0, 0.106)], 22)
    TAGS.append((name, t))


def inside(w):
    TAGS.clear()
    rng = np.random.default_rng(9)
    c = 'wall#3a0f1c'
    w.quad(c, (-X, Y0, BACK), (X, Y0, BACK), (X, Y1, BACK), (-X, Y1, BACK))
    w.quad(c, (-X, Y1, BACK), (X, Y1, BACK), (X, Y1, GLASS), (-X, Y1, GLASS))
    w.quad('wall#4a1424', (-X, Y0, GLASS), (X, Y0, GLASS), (X, Y0, BACK), (-X, Y0, BACK))
    for s in (-1, 1):
        q = [(s * X, Y0, BACK), (s * X, Y0, GLASS), (s * X, Y1, GLASS), (s * X, Y1, BACK)]
        w.quad(c, *(q if s > 0 else q[::-1]))
    w.box('led#ffffff', -X + 0.02, Y1 - 0.010, GLASS - 0.020, X - 0.02, Y1 - 0.002, GLASS - 0.010, 0.001)
    w.box('shelf', -X + 0.002, MID - 0.006, BACK, X - 0.002, MID, 0.075, 0.001)
    w.box('led#ffffff', -X + 0.02, MID - 0.013, 0.060, X - 0.02, MID - 0.007, 0.070, 0.001)
    def tag(x, y, z, k):
        with w.push(move(x, y, z) @ rot_x(-22)):
            w.box(f'tag{k}', -0.036, 0, -0.0004, 0.036, 0.026, 0.0004)
    # above: what people gave away. Six kinds of memory, three bottles each, some already sold.
    hues = ('ffb14a', '6ad0ff', 'ff6a9a', 'a8ff8a', 'c89aff', 'fff0d0')
    for k in range(6):
        x = -0.60 + k * 0.24
        for q in range(4):
            if (k, q) in ((2, 1), (2, 3), (4, 0), (5, 2), (5, 3), (0, 3)):
                continue
            with w.push(move(x + (q % 2 - 0.5) * 0.052 + float(rng.normal(0, 0.003)), MID, -0.045 - (q // 2) * 0.055) @ rot_y(float(rng.uniform(0, 360)))):
                vial(w, k, hues[k], float(rng.uniform(0.045, 0.064)), k)
        tag(x, MID, 0.050, k)
    # below: what children want
    y = Y0
    def at(x, z, turn=0.0):
        return w.push(move(x, y, z) @ rot_y(turn))
    for q in range(4):
        with at(-0.655 + (q % 2) * 0.095 + (q // 2) * 0.02, 0.06 - (q // 2) * 0.10, -14 + q * 11):
            mole(w, f'{q}', (4, 1, 0, 3)[q], 0.78)
    for q in range(9):          # rubber balls in a tray
        with at(-0.36 + (q % 3) * 0.046, 0.075 - (q // 3) * 0.046, q * 50):
            ball(w, f'prize#{("ff3b30", "ffd02a", "35c0ff", "7ad83a", "ff7ad0")[q % 5]}', 0.021, (0, 0.022, 0), 24)
    w.box('shelf', -0.395, y, 0.103, -0.233, y + 0.018, 0.107, 0.001)
    for q in range(5):          # yo-yos on their edge
        with at(-0.125 + (q % 3) * 0.066 - (q // 3) * -0.03, 0.08 - (q // 3) * 0.075, 62 + q * 9):
            with w.push(move(0, 0.029, 0)):
                for s in (-1, 1):
                    with w.push(move(0, 0, s * 0.004) @ rot_y(0 if s > 0 else 180)):
                        with w.push(rot_x(90)):
                            w.lathe(f'prize#{("e8281e", "1f5ad8", "f2b01a", "2aa85a", "e8e4da")[q]}', [(0.008, 0), (0.026, 0.001), (0.029, 0.006), (0.027, 0.013), (0.012, 0.017), (0, 0.017)], 34, crease=40)
                with w.push(rot_x(90)):
                    w.lathe('prize#f4f0e4', [(0.012, -0.004), (0.020, -0.003), (0.020, 0.003), (0.012, 0.004)], 24)
    for q in range(3):          # glasses for looking into heads: a spiral on each lens
        with at(0.185 + (q % 2) * 0.03, 0.095 - q * 0.075, 6 - q * 5):
            with w.push(move(0, 0.022, 0) @ rot_x(-16)):
                f = f'prize#{("16161a", "f4f0e4", "d8281e")[q]}'
                for s in (-1, 1):
                    with w.push(move(s * 0.034, 0, 0)):
                        w.tube(f, [(0.025 * np.cos(t), 0.021 * np.sin(t), 0) for t in np.linspace(0, 2 * np.pi, 30)[:-1]], 0.0036, 8, closed=True)
                        w.extrude(f'lens{q}{"a" if s < 0 else "b"}', [(0.024 * np.cos(t), 0.020 * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 28)[:-1]], -0.0005, 0.0005)
                    w.tube(f, [(s * 0.060, 0.006, 0), (s * 0.063, 0.006, -0.01), (s * 0.061, 0.002, -0.095), (s * 0.060, -0.016, -0.115)], 0.0026, 8)
                w.tube(f, [(-0.010, 0.006, 0), (0, 0.010, 0.002), (0.010, 0.006, 0)], 0.003, 8)
    for q in range(4):          # whistles that only dogs and some people hear
        with at(0.345 + (q % 2) * 0.062, 0.085 - (q // 2) * 0.075, 24 + q * 17):
            with w.push(move(0, 0.0125, 0) @ rot_z(90)):
                w.lathe('chrome', [(0, -0.030), (0.008, -0.030), (0.0085, -0.026), (0.0085, 0.010), (0.0125, 0.012), (0.0125, 0.022), (0.006, 0.030), (0, 0.030)], 28)
    # the grand prize on a cushion: a key with no lock to it
    with at(0.585, 0.02, -10):
        w.box('prize#1c2a6a', -0.085, 0, -0.060, 0.085, 0.034, 0.060, 0.014)
        with w.push(move(-0.01, 0.040, 0.0) @ rot_x(-62) @ rot_z(-72)):
            gold = 'gold'
            w.tube(gold, [(0.022 * np.cos(t), 0.060 + 0.022 * np.sin(t), 0) for t in np.linspace(0, 2 * np.pi, 34)[:-1]], 0.0048, 10, closed=True)
            w.tube(gold, [(0, 0.040, 0), (0, -0.055, 0)], 0.0048, 14)
            for a, b in ((-0.052, 0.024), (-0.036, 0.018)):
                w.box(gold, 0, a, -0.0028, b, a + 0.011, 0.0028, 0.0008)
            w.lathe(gold, [(0.005, 0.026), (0.0085, 0.028), (0.0085, 0.036), (0.005, 0.038)], 20)
    for k, x in enumerate((-0.60, -0.315, -0.065, 0.20, 0.39, 0.585)):
        tag(x, y, 0.132, k + 6)
    return {}


SAYS = [('夏の夕方', '60'), ('雨の匂い', '40'), ('初恋', '900'), ('誰かの勝利', '350'), ('深い眠り', '1200'), ('自分の名前', '返品不可'),
        ('モグラ', '200'), ('スーパーボール', '5'), ('ヨーヨー', '30'), ('のぞき眼鏡', '80'), ('聞こえない笛', '45'), ('特賞', '999999')]


def paint(s, told):
    import wear as a
    from type import write
    a.basics(s)
    t = a.tints(s)
    fur = s.of('fur')
    nap = s.noise(0.0014, 31, 3)
    s.lay(fur, t * (0.55 + 0.85 * nap)[:, None], 0.95)
    s.high += fur * (nap - 0.5) * 0.0005
    s.lay(s.of('nose'), t, 0.45)
    s.lay(s.of('prize'), t, 0.22)
    s.lay(s.of('eye'), t, 0.08)
    s.lay(s.of('wall'), t, 0.85)
    s.lay(s.of('shelf'), (0.50, 0.56, 0.56), 0.08)
    s.lay(s.of('led'), '#ffffff', 0.3)
    s.lay(s.of('chrome'), (0.70, 0.70, 0.70), 0.15, 1.0)
    s.lay(s.of('gold'), (0.80, 0.50, 0.14), 0.2, 1.0)
    s.lay(s.of('soul'), t, 0.06)
    s.lay(s.of('vial'), (0.30, 0.34, 0.36), 0.04)
    s.lay(s.of('tag'), '#fff8e4', 0.7)
    s.lay(s.of('lens'), '#f4f0e4', 0.15)
    for k, (name, price) in enumerate(SAYS):
        x = -0.60 + k * 0.24 if k < 6 else (-0.60, -0.315, -0.065, 0.20, 0.39, 0.585)[k - 6]
        y, z = (MID, 0.050) if k < 6 else (Y0, 0.132)
        up = (0, np.cos(np.radians(22)), -np.sin(np.radians(22)))
        def face(d, w, h, name=name, price=price, k=k):
            d.rectangle((0, 0, w, h), '#fff8e4')
            d.rectangle((6, 6, w - 7, h - 7), None, '#a81a2e' if k in (5, 11) else '#2a4a7a', 7)
            write(d, name, w / 2, 20, 88 if len(name) < 6 else 74, '#1a1a1c', 'yuji-mai', 400, middle=True)
            write(d, price if k == 5 else price + ' 枚', w / 2, 128, 76, '#a81a2e', weight=900, middle=True)
        s.stamp(a.label(660, 238, face), (x, y + 0.013 * up[1], z + 0.013 * up[2]), (1, 0, 0), up, 0.072, depth=0.004, rough=0.7, wear=s.of('tag'))
    def spiral(d, w, h):
        d.rectangle((0, 0, w, h), '#f4f0e4')
        pts = [(w / 2 + 3.1 * q * np.cos(q / 4.2), h / 2 + 3.1 * q * np.sin(q / 4.2)) for q in np.linspace(0, 76, 300)]
        d.line(pts, '#c3161c', 15, 'curve')
    for q in range(3):
        for e in (-1, 1):
            turn = np.radians(6 - q * 5)
            r = np.array([np.cos(turn), 0, -np.sin(turn)])
            c = np.array([0.185 + (q % 2) * 0.03, Y0 + 0.022, 0.095 - q * 0.075]) + r * 0.034 * e
            s.stamp(a.label(400, 400, spiral), tuple(c), tuple(r), (0, 1, 0), 0.050, depth=0.012, rough=0.15, wear=s.of('lens'))
    glow = s.of('led')[:, None] * np.array([1.0, 0.90, 0.78])
    glow = glow + s.of('soul')[:, None] * t * 0.9
    s.glow = glow.astype(np.float32)


def shine(s, back):
    lamps = [((0, Y1 - 0.012, GLASS - 0.016), (0, -1, -0.5), 2 * X - 0.06, 0.008, (1.0, 0.90, 0.78), 6.0),
             ((0, MID - 0.014, 0.064), (0, -1, 0.1), 2 * X - 0.06, 0.006, (1.0, 0.90, 0.78), 6.0)]
    s.seen = s.shoot((0.0, 0.62, 1.35), lamps, back, samples=SAMPLES)
    s.color = s.color * 0.35


SAMPLES = 24
GLOW, GLOW_IN = 1.0, 0.8
PANES = [[(-X, Y0, GLASS), (X, Y0, GLASS), (X, Y1, GLASS), (-X, Y1, GLASS)]]


def age(s, *_):
    import wear as a
    from type import write
    p = a.basics(s, 0.3)
    s.lay(s.of('foot') + s.of('back'), (0.02, 0.02, 0.02), 0.6)
    s.lay(s.of('header'), '#1a0a0e', 0.3)
    s.lay(s.of('card') + s.of('card2'), '#fff6d8', 0.8)
    s.stamp(a.label(3000, 62, lambda d, w, h: write(d, '景品交換所  ・  PRIZES  ・  思い出もお引き受けします  ・  PRIZES  ・  景品交換所', w / 2, 6, 48, '#ffcf4a', weight=900, middle=True)), (0, Y1 + 0.0212, 0.1912), (1, 0, 0), (0, 1, 0), 1.36, depth=0.003, rough=0.3, wear=s.of('header'), glow=0.5)
    up = (0, np.cos(np.radians(17)), -np.sin(np.radians(17)))
    turn = np.radians(8)
    c = np.array([-0.42, 0.462, 0.06]) + np.array([np.sin(turn), 0, np.cos(turn)]) * 0.017 + np.array([0, 0.050, 0])
    def note(d, w, h):
        d.rectangle((0, 0, w, h), '#fff6d8')
        write(d, '券はお金や時間とは', w / 2, 60, 92, '#1a1a1c', 'yuji-mai', 400, middle=True)
        write(d, '交換できません', w / 2, 180, 92, '#1a1a1c', 'yuji-mai', 400, middle=True)
        write(d, '（時間は来週入荷）', w / 2, 320, 76, '#a81a14', 'yuji-mai', 400, middle=True)
    s.stamp(a.label(1000, 470, note), tuple(c), (np.cos(turn), 0, -np.sin(turn)), up, 0.215, depth=0.02, rough=0.8, wear=s.of('card'), steep=-2)
    glow, s.glow = s.glow, None
    hole = a.chips(s, p, seed=12, much=0.4, size=0.008, thick=0.0002)
    a.scratches(s, p + s.of('steel'), 160, seed=13, long=0.05)
    a.bleed(s, hole, 0.02, 0.2)
    shut = 1 - 0.85 * s.of('header')
    a.grime(s, 0.35 * shut)
    a.dust(s, 0.5 * shut)
    s.glow = glow
