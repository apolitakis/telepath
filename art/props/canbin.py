"""The box next to a drinks machine: cans to the left, bottles to the right, and nobody has emptied it. 740 x 1010 x 420 mm. Origin: middle of its back, on the ground. See canbin.md."""
import numpy as np
from kit import circle, move, rot_x, rot_y, rot_z, rounded

EYES = [((0.85, 1.55, 1.75), (0, 0.62, 0.2), 46), ((0.05, 1.55, 0.85), (-0.02, 0.98, 0.22), 46)]
BEVEL = 0.002
SCALE = {'body': 0.8, 'lid': 1.0, 'dark': 0.3, 'black': 0.2, 'steel': 0.9, 'bag': 0.5, 'juice': 0.9, 'milk': 0.9, 'tin': 1.5, 'cap': 1.2, 'paper': 1.6, **{f'label{i:02d}': 2.0 for i in range(1, 30)}}
W, D, H = 0.37, 0.42, 0.90


def shell(w, mat, rings, skip=()):
    """Rounded boxes of (width, depth, radius, height) over each other, as one skin."""
    from goods import ringed  # noqa: F401
    from kit import smooth
    loops = []
    for wide, deep, r, y in rings:
        o = rounded(wide, deep, r, 6)
        loops.append(np.stack([o[:, 0], np.full(len(o), y), D / 2 - o[:, 1]], 1))
    k = len(loops[0])
    v = np.concatenate(loops)
    i, j = np.meshgrid(np.arange(len(loops) - 1), np.arange(k), indexing='ij')
    a, b = (i * k + j).ravel(), (i * k + (j + 1) % k).ravel()
    f = np.concatenate([np.stack([a, b, b + k], 1), np.stack([a, b + k, a + k], 1)])
    q = v[f]
    out = np.einsum('ij,ij->i', np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]), q.mean(1) - np.array([0, q.mean((0, 1))[1], D / 2]))
    if out.sum() < 0:
        f = f[:, ::-1]
    w.add(mat, v, smooth(v, f), np.zeros((len(v), 2)), f)


def build(w):
    from goods import put
    rng = np.random.default_rng(3)
    for s in (-1, 1):
        x = s * 0.185
        with w.push(move(x, 0, 0)):
            # a tub that narrows downward, with ribs, feet and a rim
            shell(w, 'body#39424a', [(0.300, 0.350, 0.050, 0.012), (0.318, 0.368, 0.052, 0.030), (0.330, 0.382, 0.052, 0.50), (0.342, 0.396, 0.052, 0.800), (0.342, 0.396, 0.052, 0.806), (0.356, 0.410, 0.055, 0.808), (0.357, 0.411, 0.055, 0.826), (0.330, 0.384, 0.05, 0.828)])
            for q in (-0.12, 0.12):
                for z in (0.07, 0.35):
                    w.box('dark', q - 0.02, 0, z - 0.02, q + 0.02, 0.016, z + 0.02, 0.003)
            for k in range(7):
                w.box('body#39424a', -0.105 + k * 0.035 - 0.004, 0.06, D - 0.040, -0.105 + k * 0.035 + 0.004, 0.24, D - 0.0235 + 0.002, 0.003)
            # the bag inside hangs out under the lid
            shell(w, 'bag#dfe4e6', [(0.338, 0.392, 0.05, 0.828), (0.350, 0.404, 0.055, 0.834), (0.349, 0.402, 0.055, 0.845)])
            # the lid: a hood, its front leans back, one round hole
            c = '#1e64a8' if s < 0 else '#c9581a'
            shell(w, 'lid' + c, [(0.362, 0.416, 0.056, 0.842), (0.366, 0.420, 0.057, 0.846), (0.366, 0.420, 0.057, 0.872), (0.360, 0.412, 0.055, 0.890), (0.342, 0.394, 0.052, 0.902), (0.30, 0.35, 0.05, 0.908), (0.158, 0.158, 0.0789, 0.9115)])
            with w.push(move(0, 0.9085, D / 2) @ rot_x(-90)):
                w.extrude('black', circle(0.072, 40), 0.0, 0.0030)
                ring = np.linspace(0, 2 * np.pi, 41)
                w.tube('rubber#141416', [(0.076 * np.cos(a), 0.076 * np.sin(a), 0.003) for a in ring], 0.0065, 10)
                for k in range(8):
                    a = k * np.pi / 4 + 0.2
                    with w.push(rot_z(np.degrees(a))):
                        w.extrude('rubber#1d1d20', np.array([(0.016, -0.004), (0.072, -0.024), (0.072, 0.024), (0.016, 0.004)]), 0.003, 0.0045)
            # hinge and lock
            w.box('steel', -0.03, 0.845, D - 0.006, 0.03, 0.885, D + 0.003, 0.002)
            with w.push(move(0, 0.865, D + 0.003)):
                w.extrude('steel', circle(0.009, 16), 0, 0.004)
                w.box('black', -0.001, -0.005, 0.004, 0.001, 0.005, 0.0043)
    # a chain holds both to the wall
    for s in (-1, 1):
        w.tube('steel', [(s * 0.02, 0.74, 0.03), (s * 0.05, 0.70, 0.02), (s * 0.09, 0.69, 0.02)], 0.004, 6)
    goods = []
    def lay(kind, brand, x, y, z, lean=0, turn=0, crushed=0.0, roll=0.0, about=0.0):
        with w.push(move(x, y, z) @ rot_y(turn) @ rot_z(lean) @ rot_x(roll)):
            goods.append(put(w, kind, brand, len(goods) + 1, about, crushed, len(goods)))
    # what didn't fit: on the lid, in the hole, between the boxes, on the ground
    lay('can', 'cola', -0.315, 0.904, 0.10, about=20)
    lay('can', 'grape', -0.245, 0.906, 0.075, crushed=0.9, about=-30)
    lay('slim', 'night', -0.318, 0.903, 0.19, about=-10)
    lay('can', 'lemon', -0.168, 0.868, 0.217, lean=14, turn=30, roll=12, about=-40)
    lay('can', 'mute', -0.055, 0.935, 0.34, lean=90, turn=24, about=70, roll=0)
    lay('pet', 'water', 0.185, 0.846, 0.210, lean=-13, turn=20, about=15)
    lay('pet', 'tea', 0.065, 0.905, 0.085, about=12)
    lay('box', 'barley', 0.140, 0.906, 0.070, about=-22)
    lay('small', 'milktea', 0.310, 0.904, 0.100, about=10)
    lay('pet', 'orange', 0.335, 0.938, 0.33, lean=90, turn=-12, about=150)
    lay('short', 'latte', 0.235, 0.906, 0.085, about=5)
    lay('short', 'black', -0.045, 0.0, 0.452, about=25)
    lay('can', 'orange', 0.30, 0.033, 0.495, lean=90, turn=38, about=40)
    lay('can', 'melon', -0.265, 0.0, 0.475, crushed=1.0, about=60)
    lay('slim', 'pulse', -0.06, 0.0265, 0.60, lean=90, turn=-28, about=200)
    # a paper cup with its lid, and a receipt
    with w.push(move(0.015, 0.890, 0.245)):
        w.lathe('paper#ece4d4', [(0.026, 0.0), (0.0385, 0.088), (0.0405, 0.0895), (0.0405, 0.092)], 32)
        w.lathe('black', [(0.0415, 0.090), (0.0425, 0.092), (0.042, 0.097), (0.037, 0.099), (0.036, 0.104), (0.033, 0.105), (0.031, 0.102), (0.0, 0.102)], 32)
        w.lathe('bag#8a5a34', [(0.0305, 0.026), (0.0372, 0.070)], 32)
    return goods


def age(s, goods=None):
    import wear as a
    from wear import step
    from type import write
    from goods import print_all
    p = a.basics(s, 0.3)
    tint = a.tints(s)
    plastic = s.of('body') + s.of('lid')
    s.lay(plastic, tint, 0.48, 0.0)
    s.high += plastic * (s.noise(0.0016, 7, 2) - 0.5) * 0.00010
    s.lay(s.of('bag'), tint, 0.3)
    s.lay(s.of('paper'), tint, 0.7)
    print_all(s, goods, 1.0)
    y, x, z = s.P[:, 1], s.P[:, 0], s.P[:, 2]
    def sign(big, small, english, ground):
        def draw(d, w, h):
            d.rounded_rectangle((0, 0, w - 1, h - 1), 24, '#f3f1e8')
            d.rounded_rectangle((14, 14, w - 15, h - 15), 16, ground)
            write(d, big, w / 2, 26, 190, '#f3f1e8', 'dela-gothic-one', 400, middle=True)
            write(d, small, w / 2, 262, 62, '#f3f1e8', weight=800, middle=True)
            write(d, english, w / 2, 340, 78, '#f3f1e8', 'bebas-neue', 400, middle=True, gap=1.15)
        return a.label(820, 440, draw)
    faded = 1 - 0.55 * step(0.55, 0.72, s.noise(0.011, 5))
    lean = np.array([0, 0.9995, 0.03])
    for at, pic in ((-0.185, sign('かん', '中身は飲みきってから', 'CANS ONLY', '#1e64a8')), (0.185, sign('びん', 'ペットボトルもこちら', 'BOTTLES', '#c9581a'))):
        s.stamp(pic, (at, 0.58, D - 0.011), (1, 0, 0), lean, 0.235, depth=0.03, rough=0.35, wear=faded)
    for at, t in ((-0.185, '家庭ゴミを'), (0.185, '入れないで')):
        s.stamp(a.label(420, 110, lambda d, w, h: write(d, t, w / 2, 4, 76, '#d8d4c6', weight=800, middle=True)), (at, 0.335, D - 0.014), (1, 0, 0), lean, 0.20, depth=0.03, rough=0.5, wear=faded)
    def note(d, w, h):
        d.rectangle((0, 0, w, h), '#e9dfa6')
        for k, t in enumerate(('考えごとも', 'ここに捨てて', 'いってください')):
            write(d, t, 26, 22 + k * 74, 58, '#22222a', 'yuji-mai', 400)
    s.stamp(a.label(440, 270, note), (0.26, 0.415, D - 0.014), (0.995, 0.08, 0), (-0.08, 0.995, 0.03), 0.095, depth=0.03, rough=0.8)
    s.stamp(a.label(420, 160, lambda d, w, h: write(d, 'モグラ通信', w / 2, 30, 74, '#f2f2ea', 'reggae-one', 400, middle=True), '#7a1f5c', 12), (-0.28, 0.44, D - 0.014), (0.99, -0.13, 0), (0.13, 0.99, 0.03), 0.085, depth=0.03, rough=0.5, wear=step(0.28, 0.42, s.noise(0.01, 9)))
    s.stamp(a.label(300, 300, lambda d, w, h: (d.ellipse((20, 20, 280, 280), None, '#1c3a2a', 12), write(d, '雲', 150, 60, 160, '#1c3a2a', 'yuji-mai', 400, middle=True))), (0.0, 0.938, 0.285), (1, 0, 0), (0, 1, 0), 0.03, depth=0.02, rough=0.6)
    # ten years of hands, shoes and drips of everything anybody drank
    a.scratches(s, plastic, 200, seed=15, long=0.06)
    pale = plastic * step(0.55, 0.95, s.edge)
    s.lay(pale * 0.35, (0.35, 0.36, 0.36), 0.7)
    sticky = s.runs(step(0.10, 0.075, np.hypot(np.abs(x) - 0.185, z - D / 2)) * (y > 0.9) + step(0.60, 0.7, s.noise(0.03, 21)) * (y > 0.895), 0.16, 23)
    s.lay(np.clip(sticky * plastic * 0.75, 0, 1), (0.045, 0.020, 0.008), 0.16)
    shut = 1 - 0.8 * np.clip(s.of('tin') + s.of('juice') + s.of('milk') + s.of('cap') + sum(s.of(f"label{g['tag']}") for g in goods), 0, 1)
    a.grime(s, 0.8 * shut)
    s.lay(step(0.35, 0.02, y) * s.noise(0.012, 18) * 0.7 * shut, (0.03, 0.027, 0.024), 0.8)
    a.dust(s, 0.8 * shut)
