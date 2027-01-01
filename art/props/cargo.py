"""A wooden shipping crate on a pallet, half under a tarpaulin, strapped. 1.6 x 1.6 x 1.6 m. Origin: middle, on the ground. See cargo.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

EYES = [((2.2, 2.2, 2.8), (0, 0.72, 0), 40), ((0.5, 1.5, 1.9), (0.3, 1.0, 0.7), 46)]
BEVEL = 0.003
NEAR = 0.05
FAR = 0.25
SCALE = {'wood': 0.9, 'tarp': 0.7, 'strap': 1.0, 'steel': 1.0, 'nail': 0.6}
A = 0.76


def build(w):
    rng = np.random.default_rng(8)
    k = [0]
    def board(x0, y0, z0, x1, y1, z1):
        k[0] += 1
        w.box(f'wood{k[0]}', x0, y0, z0, x1, y1, z1, 0.003)
    for z in (-0.68, 0.0, 0.68):
        board(-A, 0.022, z - 0.05, A, 0.10, z + 0.05)
    for x in np.linspace(-0.69, 0.69, 8):
        board(x - 0.055, 0.0, -A, x + 0.055, 0.022, A); board(x - 0.07, 0.10, -A, x + 0.07, 0.122, A)
    # boards up the sides with gaps, battens and a diagonal over them
    n = 10
    for i in range(n):
        y0 = 0.126 + i * 0.1425
        for s in (-1, 1):
            j = rng.normal(0, 0.002, 2)
            board(-0.73, y0, s * 0.715 - 0.010 + j[0], 0.73, y0 + 0.134, s * 0.715 + 0.010 + j[0])
            board(s * 0.72 - 0.010 + j[1], y0, -0.705, s * 0.72 + 0.010 + j[1], y0 + 0.134, 0.705)
    for s in (-1, 1):
        for x in (-0.68, 0.0, 0.68):
            board(x - 0.05, 0.126, s * 0.728 - 0.002, x + 0.05, 1.548, s * 0.728 + 0.022) if s > 0 else board(x - 0.05, 0.126, -0.750, x + 0.05, 1.548, -0.726)
            board(s * 0.742 - 0.011, 0.126, x - 0.05, s * 0.742 + 0.011, 1.548, x + 0.05)
        for a, b in (((-0.62, 0.20), (-0.06, 1.48)), ((0.06, 1.48), (0.62, 0.20))):
            k[0] += 1
            w.beam(f'wood{k[0]}', (a[0], a[1], s * 0.738), (b[0], b[1], s * 0.738), 0.09, 0.020, 0.003, up=(0, 0, 1))
        for x in (-0.68, 0.0, 0.68):
            for i in range(n):
                for q in (-0.022, 0.022):
                    with w.push(move(x + q, 0.126 + i * 0.1425 + 0.067, s * 0.750) @ rot_y(0 if s > 0 else 180)):
                        w.extrude('nail', circle(0.0045, 8), 0, 0.0012)
    for i in range(9):
        x = -0.73 + i * 0.1625
        board(x, 1.552, -0.74, x + 0.155, 1.572, 0.74)
    # a tarp thrown over the back half: it lies on top, hangs over three sides and folds at the corners
    def tarp(p, s, t, down=0.0):
        a, b = (s - 0.5) * 2 * 1.28, -1.25 + t * 1.55
        ox, oz = np.maximum(np.abs(a) - 0.765, 0), np.maximum(-b - 0.765, 0)
        edge = 0.06 * np.sin(s * 23) + 0.05 * np.sin(s * 9 + 2)
        x = np.clip(a, -0.765, 0.765) + np.sign(a) * (0.014 + ox * (0.07 + 0.10 * np.sin(b * 11 + np.sign(a)))) * (ox > 0)
        z = np.maximum(b + edge * (t > 0.5) * (t - 0.5), -0.765) - (0.014 + oz * (0.07 + 0.10 * np.sin(a * 10))) * (oz > 0)
        y = 1.580 - np.maximum(ox, oz) * 0.98 - 0.25 * np.minimum(ox, oz) - down
        flat = (ox == 0) & (oz == 0)
        y = y + flat * (0.010 * np.abs(np.sin(a * 7 + b * 5)) * np.abs(np.sin(b * 8 - a * 3)) + 0.012 * np.exp(-((a * 0.6 + b + 0.2) / 0.05) ** 2))
        return np.stack([x, y, z], 1)
    w.grid('tarp', (-1.28, 1.6, 0.3), (1.28, 1.6, 0.3), (-1.28, 1.6, -1.25), 110, 76, bend=lambda p, s, t: tarp(p, s, 1 - t))
    w.grid('tarpin', (1.28, 1.6, 0.3), (-1.28, 1.6, 0.3), (1.28, 1.6, -1.25), 110, 76, bend=lambda p, s, t: tarp(p, 1 - s, 1 - t, 0.002))
    # straps with a ratchet
    for x in (-0.34, 0.34):
        path = [(x, 0.12, 0.765), (x, 1.575, 0.772), (x, 1.598, 0.755), (x, 1.604, -0.765), (x, 1.58, -0.80), (x, 0.12, -0.775)]
        for a, b in zip(path, path[1:]):
            d = np.array(b) - np.array(a)
            up = (0, 0, 1) if abs(d[1]) > abs(d[2]) else (0, 1, 0)
            w.beam('strap#c87a14', a, b, 0.048, 0.0026, 0.0, up=up)
    with w.push(move(0.34, 0.92, 0.772)):
        for q in (-0.030, 0.030):
            w.box('steel', q - 0.002, -0.07, 0, q + 0.002, 0.08, 0.034, 0.001)
        for y in (-0.05, 0.0, 0.055):
            w.tube('steel', [(-0.032, y, 0.018), (0.032, y, 0.018)], 0.009 if y == 0 else 0.006, 14)
        w.box('strap#1a1a1c', -0.026, 0.055, 0.020, 0.026, 0.125, 0.036, 0.004)
    with w.push(move(0.30, 0.62, 0.770) @ rot_z(-5)):
        w.grid('strap#c87a14', (-0.024, 0, 0), (0.024, 0, 0), (-0.024, 0.28, 0), 4, 16, bend=lambda p, s, t: p + np.stack([0.02 * np.sin(t * 5), 0 * t, 0.014 + 0.016 * np.sin(t * 8)], 1))


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    x, y, z = s.P.T
    wd = s.of('wood')
    # each board came from another tree
    grain = np.where(np.abs(s.G[:, 1]) < 0.5, s.noise(0.006, 3, 4, stretch=(0.05, 1, 0.05)), s.noise(0.006, 4, 4, stretch=(1, 1, 0.05)))
    own = s.each() if hasattr(s, 'each') else s.noise(0.14, 5, 1)
    s.lay(wd, np.array([0.30, 0.205, 0.115]) * (0.35 + 0.75 * grain + 0.45 * own)[:, None], 0.78)
    s.high += wd * (grain - 0.5) * 0.0016
    knot = step(0.74, 0.80, s.noise(0.025, 6, 1, stretch=(0.5, 1, 0.5)))
    s.lay(wd * knot * 0.8, (0.085, 0.045, 0.020), 0.6)
    s.lay(s.of('nail'), (0.16, 0.10, 0.07), 0.6, 0.8)
    a.plastic(s, s.of('strap'), 7, 0.7)
    s.high += s.of('strap') * np.sin(y * 2600) * 0.0002
    tp = s.of('tarp')
    s.lay(tp + s.of('tarpin'), np.array([0.035, 0.085, 0.16]) * (0.7 + 0.5 * s.noise(0.05, 8))[:, None], 0.38)
    weave = np.sin(s.P @ np.array([1500.0, 1500, 0])) * np.sin(s.P @ np.array([0, 1500.0, 1500]))
    s.high += tp * (weave * 0.00012 + (s.noise(0.03, 9, 4) - 0.5) * 0.010)
    s.lay(tp * step(0.52, 0.60, s.noise(0.20, 10)) * 0.5, (0.02, 0.022, 0.024), 0.06)
    wear_ = step(0.20, 0.45, s.noise(0.006, 11, 3)) * wd
    def mark(d, w, h):
        write(d, '東港', 30, 10, 250, '#15130f', 'dela-gothic-one', 400)
        write(d, 'No. 7118', 620, 10, 170, '#15130f', 'bebas-neue', 400)
        write(d, 'HANDLE WITHOUT THINKING', 620, 180, 84, '#15130f', 'bebas-neue', 400)
    for q in (1, -1):
        s.stamp(a.label(1320, 300, mark), (0, 0.42, q * 0.735), (q, 0, 0), (0, 1, 0), 1.20, depth=0.045, rough=0.8, wear=wear_ * 0.85)
    def arrows(d, w, h):
        for k in (0, 1):
            o = k * 190
            d.polygon([(90 + o, 20), (160 + o, 120), (115 + o, 120), (115 + o, 260), (65 + o, 260), (65 + o, 120), (20 + o, 120)], '#a81a14')
        write(d, '天地無用', w / 2, 290, 84, '#a81a14', weight=800, middle=True)
    for q in (1, -1):
        s.stamp(a.label(370, 400, arrows), (q * 0.753, 1.05, 0.34), (0, 0, -q), (0, 1, 0), 0.36, depth=0.045, rough=0.8, wear=wear_ * 0.85)
    s.stamp(a.label(700, 480, lambda d, w, h: (d.rectangle((0, 0, w, h), '#f4f1e2'), d.rectangle((0, 0, w, 90), '#c3161c'), write(d, '検疫済', w / 2, 2, 76, '#ffffff', weight=800, middle=True), write(d, '内容物: 申告なし', 30, 120, 62, '#1a1a1c', weight=700), write(d, '宛先: 東港七丁目 4-17', 30, 210, 54, '#1a1a1c', weight=700), write(d, '返送不可', 30, 300, 110, '#c3161c', 'dela-gothic-one', 400))), (0.22, 1.20, 0.738), (0.998, 0.04, 0), (-0.04, 0.998, 0), 0.26, depth=0.03, rough=0.6, wear=step(0.25, 0.35, s.noise(0.02, 12)))
    a.scratches(s, wd, 220, seed=13, long=0.20, color=(0.42, 0.30, 0.18))
    s.lay(wd * step(0.35, 0.05, y) * s.noise(0.03, 14) * 0.9, (0.05, 0.042, 0.032), 0.85)
    a.bleed(s, s.of('nail') * 1.0, 0.05, 0.8)
    a.grime(s, 0.9)
    a.dust(s, 0.6)
