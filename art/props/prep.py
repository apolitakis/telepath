"""The cold end of a noodle kitchen: a steel table over fridges, with toppings in tins, a board with pork on it, and bowls waiting. 3.0 x 0.92 x 1.0 m. Back at z = 0, front toward +z. See prep.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded
import kitchen as k_

EYES = [((0.9, 1.75, 2.9), (0, 0.9, 0.45), 44), ((-0.55, 1.65, 1.55), (-0.75, 0.95, 0.45), 46), ((0.85, 1.65, 1.5), (0.8, 0.95, 0.45), 46)]
BEVEL = 0.002
NEAR = 0.04
GLOW = 1.8
FAR = 0.25
SCALE = {'steel': 0.7, 'black': 0.3, 'board': 1.5, 'pork': 2.2, 'egg': 2.0, 'nori': 1.2, 'leek': 1.1, 'sprout': 0.8, 'shoot': 1.1, 'fish': 1.6, 'chili': 1.1, 'tag': 1.5, 'bowl': 0.7, 'inner': 0.8, 'screen': 1.6, 'paper': 2.0, 'seal': 0.4}
H = 0.90


def slab(w, r, thick, rng):
    """A slice of rolled pork: not quite round."""
    a = np.linspace(0, 2 * np.pi, 40, endpoint=False)
    q = r * (1 + 0.05 * np.sin(2 * a + rng.uniform(0, 6)) + 0.03 * np.sin(5 * a + rng.uniform(0, 6)))
    w.extrude('pork', np.stack([q * np.cos(a), q * np.sin(a) * 0.92], 1), 0, thick, 0.0)


def build(w):
    rng = np.random.default_rng(9)
    # the top has a well cut into it
    for a, b, c, d in ((-1.5, 0.0, 1.5, 0.10), (-1.5, 0.38, 1.5, 0.97), (-1.5, 0.10, -0.42, 0.38), (1.44, 0.10, 1.5, 0.38)):
        w.box('steel', a, H - 0.035, b, c, H, d, 0.002 if b == 0.38 else 0.0)
    w.box('steel', -1.49, H - 0.14, 0.88, 1.49, H - 0.035, 0.90, 0.0)
    w.box('steel', -1.49, H - 0.14, 0.02, -1.47, H - 0.035, 0.88, 0.0); w.box('steel', 1.47, H - 0.14, 0.02, 1.49, H - 0.035, 0.88, 0.0)
    w.box('steel', -1.5, H, 0.0, 1.5, H + 0.15, 0.020, 0.003)
    w.box('steel', -1.49, 0.13, 0.02, 1.49, H - 0.14, 0.90, 0.0)
    for x in (-1.40, 0.0, 1.40):
        for z in (0.08, 0.84):
            w.tube('steel', [(x, 0.0, z), (x, 0.14, z)], 0.022, 14)
    # four fridge doors with rubber seals, handles, one display that has given up on the truth
    for k in range(4):
        x0 = -1.46 + k * 0.735
        w.box('seal#1a1b1d', x0 + 0.010, 0.170, 0.899, x0 + 0.705, 0.790, 0.908)
        w.box('steel', x0, 0.16, 0.907, x0 + 0.715, 0.80, 0.938, 0.005)
        w.box('black', x0 + (0.05 if k % 2 else 0.48), 0.735, 0.9375, x0 + (0.235 if k % 2 else 0.665), 0.775, 0.9385, 0.0)
    w.box('black', 1.20, 0.815, 0.899, 1.40, 0.855, 0.9045, 0.001)
    w.box('screen', 1.22, 0.820, 0.9045, 1.32, 0.850, 0.9050)
    # a cold well along the back: nine tins of toppings
    foods = ('leek#7fae4a', 'sprout#e6dfc0', 'shoot#b88a4a', 'egg', 'nori#0c140c', 'fish', 'chili#c3200c', 'leek#7fae4a', 'shoot#3a5a2a')
    for k, f in enumerate(foods):
        x = -0.322 + k * 0.2035
        with w.push(move(x, H + 0.002, 0.24)):
            k_.tin(w, 'steel', 0.190, 0.250, 0.10, 0.058, {'leek': 'leek#5f8a34', 'sprout': 'sprout#c9c0a0', 'shoot': 'shoot#7a5628', 'chili': 'chili#7a1206'}.get(f.split('#')[0], 'steel'))
            name = f.split('#')[0]
            def lie(n_, flat=0.5, top=-0.035):
                def place(j):
                    from kit import move as mv
                    u, v = rng.uniform(-0.082, 0.082), rng.uniform(-0.112, 0.112)
                    y = top + 0.022 * (1 - (u / 0.09) ** 2) * (1 - (v / 0.12) ** 2) * rng.random()
                    return mv(u, y, v) @ rot_y(rng.uniform(0, 360)) @ rot_x(rng.normal(0, 60 * flat)) @ rot_z(rng.normal(0, 60 * flat))
                return place
            if name == 'leek':
                k_.heap(w, f, 340, lie(1), lambda j: k_.ringlet(rng.uniform(0.005, 0.0085), 0.0035, 9), rng)
            elif name == 'chili':
                k_.heap(w, f, 260, lie(1), lambda j: k_.ringlet(rng.uniform(0.003, 0.005), 0.0022, 8), rng)
            elif name in ('sprout', 'shoot'):
                from kit import Kit
                for j in range(110 if name == 'sprout' else 75):
                    m = lie(1, 0.15)(j)
                    L = 0.032 if name == 'sprout' else 0.030
                    q = np.array([(-L, 0, 0), (-L * 0.3, 0.005, 0.004), (L * 0.4, 0.003, -0.004), (L, 0.006, 0.002)]) @ m[:3, :3].T + m[:3, 3]
                    q[:, 0] = np.clip(q[:, 0], -0.090, 0.090); q[:, 2] = np.clip(q[:, 2], -0.120, 0.120)
                    if name == 'sprout':
                        w.tube(f, q, [0.0012, 0.0022, 0.0022, 0.0012], 5)
                        with w.push(move(*q[-1])):
                            w.lathe('sprout#d8b84a', [(0.0, -0.003), (0.003, 0.0), (0.0, 0.004)], 7)
                    else:
                        w.tube(f, q, 0.0042, 4)
            elif name == 'egg':
                for j in range(12):
                    u, v = (j % 3 - 1) * 0.056, (j // 3 - 1.5) * 0.058
                    with w.push(move(u, -0.032, v) @ rot_y(rng.uniform(0, 360)) @ rot_x(rng.normal(0, 7))):
                        q = np.linspace(-np.pi / 2, 0, 9)
                        w.lathe('eggskin#a8642c', [(0.0245 * np.cos(p), 0.020 * np.sin(p)) for p in q], 24)
                        w.lathe('egg', [(0.0245, 0.0), (0.0, 0.0008)], 24)
            elif name == 'nori':
                for j in range(26):
                    with w.push(move(-0.078 + j * 0.0062, -0.045, rng.normal(0, 0.002)) @ rot_z(-14 + rng.normal(0, 2))):
                        w.box(f, -0.0004, 0, -0.10, 0.0004, 0.075 + rng.uniform(-0.003, 0.003), 0.10)
            elif name == 'fish':
                for j in range(20):
                    with w.push(move(rng.uniform(-0.055, 0.055), -0.040 + 0.0011 * j, rng.uniform(-0.085, 0.085)) @ rot_y(rng.uniform(0, 360)) @ rot_x(-90 + rng.normal(0, 9))):
                        a = np.linspace(0, 2 * np.pi, 40, endpoint=False)
                        r = 0.0245 + 0.0016 * np.cos(10 * a)
                        w.extrude('fish', np.stack([r * np.cos(a), r * np.sin(a)], 1), 0, 0.004, 0.0)
    # the board: a roll of pork tied with string, slices fanned out, a long knife
    with w.push(move(-0.98, H, 0.55) @ rot_y(3)):
        w.box('board#b08a5a', -0.30, 0.0, -0.20, 0.30, 0.034, 0.20, 0.006)
        with w.push(move(-0.16, 0.034 + 0.046, -0.06) @ rot_y(90 - 8)):
            n = 15
            path = np.stack([0 * np.linspace(0, 1, n), 0.002 * np.sin(np.arange(n) * 2.1), np.linspace(-0.13, 0.055, n)], 1)
            w.tube('crust#5a2410', path, 0.045 + 0.0025 * np.cos(np.arange(n) * 2 * np.pi / 2.8) - 0.014 * (np.arange(n) == 0), 32, caps=True)
            for q in np.linspace(-0.115, 0.045, 7):
                w.tube('string#d8cba8', [(0.0468 * np.cos(p), 0.0468 * np.sin(p), q + 0.002 * np.sin(p)) for p in np.linspace(0, 2 * np.pi, 30, endpoint=False)], 0.0014, 5, closed=True)
            with w.push(move(0, 0, 0.0555)):
                slab(w, 0.0455, 0.002, rng)
        for j in range(8):
            with w.push(move(-0.055 + j * 0.030, 0.034 + 0.0455 * np.sin(np.radians(28)) - 0.004, -0.055 + 0.004 * np.sin(j * 2)) @ rot_y(90 - 8 + rng.normal(0, 3)) @ rot_x(-62)):
                slab(w, 0.0455, 0.0045, rng)
        with w.push(move(0.02, 0.0345, 0.11) @ rot_y(-9)):
            blade = np.array([(-0.24, 0.0), (0.02, 0.0), (0.02, 0.040), (-0.16, 0.042), (-0.235, 0.012)])
            with w.push(rot_x(-90)):
                w.extrude('blade', blade, 0.0, 0.0022)
            w.tube('wood#2a1c12', [(0.02, 0.010, -0.022), (0.035, 0.011, -0.022), (0.14, 0.011, -0.018)], [0.0095, 0.012, 0.0125], 14)
            w.tube('steel', [(0.018, 0.010, -0.022), (0.030, 0.010, -0.022)], 0.0128, 14)
        k_.heap(w, 'leek#7fae4a', 90, lambda j: move(0.20 + rng.normal(0, 0.028), 0.036 + 0.008 * rng.random(), -0.09 + rng.normal(0, 0.035)) @ rot_y(rng.uniform(0, 360)) @ rot_x(rng.normal(0, 30)), lambda j: k_.ringlet(rng.uniform(0.005, 0.0085), 0.0035, 9), rng)
    # bowls: three towers, and four in a row that wait for soup
    for x, z, n, c in ((-0.28, 0.72, 9, 'bowl#8a1410'), (-0.06, 0.74, 7, 'bowl#8a1410'), (1.32, 0.60, 11, 'bowl#14161a')):
        with w.push(move(x, H, z)):
            k_.stack(w, n, c, 0.030, rng)
    for j in range(4):
        with w.push(move(0.24 + j * 0.225, H, 0.72 + 0.008 * (j % 2)) @ rot_y(j * 50)):
            k_.bowl(w, 'bowl#8a1410')
            w.grid('sauce', (-0.07, 0.024, 0.07), (0.07, 0.024, 0.07), (-0.07, 0.024, -0.07), 10, 10, bend=lambda p, s, t: k_.disc(p, 0.056, 0.027))
    # bottles of what it's about, a tub of lard with a spoon, tickets on a spike
    for x, m, c, h in ((-1.38, 'glass#1a0c08', 'cap#a81a14', 0.30), (-1.30, 'glass#1a0c08', 'cap#a81a14', 0.30), (-1.37, 'plastic#c9b070', 'cap#e8e4d4', 0.26), (-1.28, 'plastic#a8401c', 'cap#e8e4d4', 0.24)):
        with w.push(move(x, H, 0.10 if 'glass' in m else 0.20)):
            k_.bottle(w, m, c, 0.036, h)
    with w.push(move(-0.55, H, 0.22)):
        w.lathe('steel', [(0, 0), (0.07, 0), (0.072, 0.004), (0.072, 0.11), (0.075, 0.112), (0.070, 0.113), (0.069, 0.06)], 36)
        w.lathe('lard#e9dfc4', [(0.069, 0.075), (0.04, 0.082), (0.0, 0.078)], 30)
        w.tube('steel', [(0.02, 0.07, 0), (0.07, 0.19, 0.04)], 0.004, 8)
    with w.push(move(1.12, H, 0.50)):
        w.lathe('black', [(0, 0), (0.04, 0), (0.04, 0.008), (0.0, 0.012)], 24)
        w.tube('steel', [(0, 0.01, 0), (0, 0.16, 0)], [0.002, 0.0006], 6)
        for j in range(9):
            with w.push(move(0, 0.018 + j * 0.008, 0) @ rot_y(rng.uniform(-40, 40)) @ rot_x(rng.normal(0, 7)) @ rot_z(rng.normal(0, 7))):
                w.box('paper', -0.028, 0, -0.055, 0.028, 0.0006, 0.060)


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    x, y, z = s.P.T
    t = k_.paint(s, 17)
    for k in ('leek', 'sprout', 'shoot', 'chili', 'lard', 'string', 'crust', 'eggskin'):
        m = s.of(k)
        s.lay(m, t * (0.62 + 0.75 * s.noise(0.006, 18))[:, None], 0.35 if k != 'string' else 0.9)
    s.lay(s.of('black') + s.of('seal') + s.of('screen'), (0.014, 0.014, 0.015), 0.4)
    s.lay(s.of('nori'), np.array([0.012, 0.022, 0.012]) * (0.5 + s.noise(0.002, 19))[:, None], 0.35)
    s.lay(s.of('blade'), (0.55, 0.56, 0.57), 0.14, 1.0)
    s.lay(s.of('sauce'), (0.055, 0.022, 0.008), 0.05)
    bd = s.of('board')
    s.lay(bd, t * (0.55 + 0.7 * s.noise(0.004, 20, 3, stretch=(0.05, 1, 1)))[:, None], 0.65)
    a.scratches(s, bd, 420, seed=21, long=0.09, color=(0.24, 0.16, 0.08))
    s.lay(bd * step(0.5, 0.75, s.noise(0.05, 22)) * 0.4, (0.16, 0.08, 0.04), 0.3)
    # pork: pink, with rings of fat
    p = s.of('pork')
    swirl = s.noise(0.007, 23, 3)
    s.lay(p, np.array([0.42, 0.17, 0.10]) * (0.75 + 0.5 * s.noise(0.003, 24))[:, None], 0.3)
    s.lay(p * step(0.54, 0.60, swirl), (0.66, 0.50, 0.36), 0.22)
    # eggs: white, and a yolk that hasn't set
    e = s.of('egg')
    s.lay(e, (0.72, 0.60, 0.42), 0.2)
    for j in range(12):
        u, v = (j % 3 - 1) * 0.056, (j // 3 - 1.5) * 0.058
        c = np.array([-0.322 + 3 * 0.2035 + u, H + 0.002 - 0.032, 0.24 + v])
        d = np.sqrt((x - c[0]) ** 2 + (z - c[2]) ** 2)
        s.lay(e * (d < 0.0145), (0.70, 0.26, 0.02), 0.06)
        s.lay(e * (d < 0.0145) * step(0.006, 0.0145, d), (0.72, 0.36, 0.05), 0.15)
    f = s.of('fish')
    s.lay(f, (0.74, 0.70, 0.64), 0.35)
    s.lay(f * step(0.62, 0.66, s.noise(0.008, 25, 1)), (0.72, 0.16, 0.24), 0.35)
    s.lay(s.of('paper'), '#f4f1e2', 0.8)
    s.glow = None
    s.stamp(a.label(200, 60, lambda d, w, h: write(d, '-88°', w / 2, 0, 58, '#39d0ff', 'dotgothic16', 400, middle=True)), (1.27, 0.835, 0.905), (1, 0, 0), (0, 1, 0), 0.10, depth=0.003, rough=0.1, glow=1.0)
    for k, (text, ink) in enumerate((('開けたら閉める', '#c3161c'), ('ネタ見るな', '#1a1a1c'), ('3号 修理中', '#1a1a1c'))):
        s.stamp(a.label(520, 150, lambda d, w, h: (d.rectangle((0, 0, w, h), '#f4f1e2'), write(d, text, w / 2, 24, 82, ink, 'yuji-mai', 400, middle=True))), (-1.10 + k * 0.735 + 0.02, 0.62, 0.938), (0.998, 0.05, 0), (-0.05, 0.998, 0), 0.20, depth=0.004, rough=0.7)
    a.scratches(s, s.of('steel'), 380, seed=26, long=0.10)
    keep = np.clip(sum(s.of(k) for k in ('pork', 'egg', 'fish', 'leek', 'sprout', 'shoot', 'chili', 'inner', 'sauce', 'nori')), 0, 1)[:, None]
    was = s.color.copy(), s.rough.copy()
    k_.greasy(s, 0.7, 41)
    a.grime(s, 0.45)
    s.color = s.color * (1 - 0.8 * keep) + was[0] * 0.8 * keep
    s.rough = s.rough * (1 - 0.8 * keep[:, 0]) + was[1] * 0.8 * keep[:, 0]
