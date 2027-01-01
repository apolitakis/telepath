"""The menu of a noodle bar, one wooden tablet a dish, on two rails. 2.3 x 0.98 m. Origin: middle of its back, at its foot. See menutags.md."""
import numpy as np
from kit import circle, move, rot_x, rot_z

EYES = [((0.5, 0.62, 3.1), (0, 0.48, 0), 46), ((-0.72, 0.75, 0.75), (-0.66, 0.66, 0), 46)]
BEVEL = 0.0012
NEAR = 0.02
FAR = 0.3
SCALE = {'tag': 1.5, 'rail': 0.9, 'nail': 0.7, 'strip': 1.5}
DISHES = [('醤油らーめん', '七五〇', 0), ('味噌らーめん', '八二〇', 0), ('塩らーめん', '七五〇', 0), ('地獄らーめん', '九八〇', 1), ('冷やし中華', '', 2), ('替玉', '一五〇', 0), ('味玉', '一二〇', 0), ('海苔', '一〇〇', 0), ('炙り叉焼', '三八〇', 0), ('白飯', '一八〇', 0), ('半炒飯', '四二〇', 0),
          ('焼き餃子', '四五〇', 0), ('水餃子', '四八〇', 0), ('もやし', '二五〇', 0), ('枝豆', '三五〇', 0), ('冷奴', '二八〇', 0), ('生ビール', '四八〇', 0), ('瓶ビール', '六二〇', 0), ('レモンサワー', '四二〇', 0), ('麦茶', '〇', 0), ('思い出抜き', '五〇', 1), ('本日の夢', '時価', 1)]
T = []


def build(w):
    rng = np.random.default_rng(4)
    T.clear()
    k = 0
    for row in range(2):
        y = 0.965 - row * 0.50
        w.box(f'rail{row}', -1.15, y - 0.045, 0.0, 1.15, y, 0.022, 0.003)
        for x in (-1.08, -0.36, 0.36, 1.08):
            with w.push(move(x, y - 0.022, 0.022)):
                w.extrude('nail', circle(0.005, 12), 0, 0.002)
        for c in range(11):
            x = -1.15 + 0.105 + c * 0.204
            name, price, kind = DISHES[k]
            turn = float(rng.normal(0, 1.1)) if k != 13 else -7.0
            with w.push(move(x, y - 0.018, 0.024) @ rot_z(turn) @ rot_x(float(rng.uniform(-1.0, 0.2)))):
                w.box(f'tag{k}', -0.060, -0.418, 0, 0.060, 0.006, 0.009, 0.002)
                with w.push(move(0, -0.006, 0.009)):
                    w.extrude('nail', circle(0.0045, 12), 0, 0.006)
                T.append((w.at.copy(), k))
            k += 1
    # paper strips for what the cook thought of today, pinned over the lower rail
    with w.push(move(0.86, 0.0, 0.036) @ rot_z(3)):
        w.grid('strip', (-0.045, -0.005, 0), (0.045, -0.005, 0), (-0.045, 0.20, 0), 6, 14, bend=lambda p, s, t: p + np.stack([0 * s, 0 * s, 0.020 * (1 - t) ** 2 + 0.004 * np.sin(s * 5)], 1))


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    a.boards(s, 'tag', 21, (0.50, 0.33, 0.17), 0.5)
    a.boards(s, 'rail', 22, (0.16, 0.085, 0.045), 0.45)
    s.lay(s.of('nail'), (0.55, 0.38, 0.14), 0.3, 1.0)
    for m, k in T:
        name, price, kind = DISHES[k]
        on = s.of(f'tag{k}') if f'tag{k}' in s.names else None
        mine = (s.mat == s.names.index(f'tag{k}')).astype(np.float32)
        # the smoke of years, a little different on every one
        s.color *= (1 - 0.35 * mine * ((k * 7) % 5) / 5)[:, None]
        def face(d, w, h):
            ink = '#a81a14' if kind == 1 else '#17110c'
            high = 660 if price else 760
            size = min(150, int(high / (len(name) * 1.06)))
            y0 = 50 + (high - size * 1.06 * len(name)) / 2
            for q, c in enumerate(name):
                if c == 'ー':
                    d.line([(w / 2 + 6, y0 + q * size * 1.06 + size * 0.14), (w / 2 - 2, y0 + q * size * 1.06 + size * 0.5), (w / 2 + 4, y0 + q * size * 1.06 + size * 0.98)], ink, max(9, size // 11), 'curve')
                else:
                    write(d, c, w / 2, y0 + q * size * 1.06 - size * 0.14, size, ink, 'yuji-mai', 400, middle=True)
            for q, c in enumerate(price):
                write(d, c, w / 2, 730 + q * 62, 60, '#a81a14', 'yuji-mai', 400, middle=True)
        o = m @ np.array([0, -0.206, 0.009, 1])
        s.stamp(a.label(260, 920, face), o[:3], m[:3, 0], m[:3, 1], 0.118, depth=0.004, rough=0.5, wear=mine * step(0.10, 0.26, s.noise(0.003, 30 + k, 3)))
        if kind == 2:
            s.stamp(a.label(420, 190, lambda d, w, h: (d.rectangle((0, 0, w, h), '#f4f1e2'), write(d, '夏まで', w / 2, 14, 120, '#c3161c', 'yuji-mai', 400, middle=True))), (m @ np.array([0.004, -0.27, 0.009, 1]))[:3], (0.98, 0.17, 0), (-0.17, 0.98, 0), 0.105, depth=0.01, rough=0.8, wear=mine)
    s.lay(s.of('strip'), '#f2e9cf', 0.85)
    def today(d, w, h):
        for q, c in enumerate('本日休夢'):
            write(d, c, w / 2, 20 + q * 125, 120, '#16343a', 'yuji-mai', 400, middle=True)
    s.stamp(a.label(260, 560, today), (0.855, 0.098, 0.045), (1, 0.05, 0), (-0.05, 1, 0), 0.084, depth=0.03, rough=0.85, wear=s.of('strip'))
    s.edge *= 0.5
    tag = s.of('tag') + s.of('rail')
    s.lay(tag * step(0.4, 0.95, s.noise(0.09, 23, 4)) * 0.28, (0.075, 0.040, 0.018), 0.35)
    a.grime(s, 0.45)
    a.dust(s, 0.7)
