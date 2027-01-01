"""The wet end of a noodle kitchen: two deep sinks, a mountain of bowls, a dripping rack, a rice cooker. 3.0 x 0.92 x 1.0 m. Back at z = 0, front toward +z. See sink.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded
import kitchen as k_

EYES = [((0.9, 1.75, 2.9), (0, 0.9, 0.45), 44), ((-0.4, 1.75, 1.6), (-0.55, 0.9, 0.45), 46)]
BEVEL = 0.002
NEAR = 0.04
FAR = 0.25
SCALE = {'steel': 0.7, 'black': 0.3, 'bowl': 0.7, 'inner': 0.8, 'tag': 1.5, 'cooker': 0.9, 'rubber': 0.5, 'sponge': 1.0, 'hose': 0.4}
H = 0.88
SINKS = ((-1.36, -0.72), (-0.64, 0.0))


def build(w):
    rng = np.random.default_rng(15)
    z0, z1 = 0.17, 0.80
    for a, b, c, d in ((-1.5, 0.0, 1.5, z0), (-1.5, z1, 1.5, 0.97), (-1.5, z0, SINKS[0][0], z1), (SINKS[0][1], z0, SINKS[1][0], z1), (SINKS[1][1], z0, 1.5, z1)):
        w.box('steel', a, H - 0.04, b, c, H, d, 0.002)
    w.box('steel', -1.5, H, 0.0, 1.5, H + 0.20, 0.022, 0.003)
    for a, b in SINKS:
        y = H - 0.30
        w.quad('steel', (a, y, z1), (b, y, z1), (b, y, z0), (a, y, z0))
        w.quad('steel', (a, y, z0), (b, y, z0), (b, H - 0.0395, z0), (a, H - 0.0395, z0))
        w.quad('steel', (b, y, z1), (a, y, z1), (a, H - 0.0395, z1), (b, H - 0.0395, z1))
        w.quad('steel', (a, y, z1), (a, y, z0), (a, H - 0.0395, z0), (a, H - 0.0395, z1))
        w.quad('steel', (b, y, z0), (b, y, z1), (b, H - 0.0395, z1), (b, H - 0.0395, z0))
        w.box('steel', a - 0.01, y - 0.01, z1, b + 0.01, H - 0.04, z1 + 0.01); w.box('steel', a - 0.01, y - 0.012, z0, b + 0.01, y - 0.002, z1)
    # legs, a lower shelf with a bucket, a gas bottle's worth of detergent, pipes
    for x in (-1.45, -0.02, 0.06, 1.45):
        for z in (0.06, 0.90):
            w.box('steel', x - 0.02, 0.02, z - 0.02, x + 0.02, H - 0.04, z + 0.02, 0.003)
    w.box('steel', -1.47, 0.20, 0.05, 1.47, 0.225, 0.91, 0.002)
    w.box('steel', 0.04, 0.60, 0.05, 1.47, 0.62, 0.91, 0.002)
    for a, b in SINKS:
        x = (a + b) / 2
        w.tube('rubber#8a8d8a', bend([(x, H - 0.31, 0.45), (x, 0.44, 0.45), (x + 0.07, 0.38, 0.45), (x + 0.14, 0.44, 0.45), (x + 0.14, 0.46, 0.10)], 0.05, 6), 0.024, 14)
    for x, c, h, r in ((-1.30, 'plastic#1f6a8a', 0.30, 0.085), (-1.10, 'plastic#c9a040', 0.28, 0.080), (-0.30, 'plastic#e8e4d4', 0.27, 0.11)):
        with w.push(move(x, 0.226, 0.60)):
            w.lathe(c, [(0, 0), (r - 0.01, 0), (r, 0.01), (r, h * 0.75), (r * 0.5, h * 0.9), (r * 0.3, h)], 30)
            w.lathe('cap#22252a', [(r * 0.34, h * 0.97), (r * 0.34, h * 1.10), (0, h * 1.10)], 22)
            w.lathe('tag', [(r + 0.0006, h * 0.2), (r + 0.0006, h * 0.6)], 30)
    with w.push(move(0.42, 0.226, 0.50)):
        k_.pot(w, 0.17, 0.20)
        with w.push(move(0.0, 0.03, 0.0)):
            k_.pot(w, 0.145, 0.24)
    with w.push(move(1.0, 0.226, 0.50)):
        k_.pot(w, 0.20, 0.26, lid=True)
    for x in (0.35, 0.66, 0.97):
        with w.push(move(x, 0.621, 0.52)):
            k_.stack(w, 4, 'bowl#14161a', 0.030, rng)
    # taps: two with long necks, and a spray on a spring
    for a, b in SINKS[:1]:
        x = (a + b) / 2
        w.tube('steel', bend([(x, H, 0.09), (x, H + 0.30, 0.09), (x, H + 0.30, 0.38), (x, H + 0.24, 0.38)], 0.05, 7), 0.0115, 14)
        for s in (-1, 1):
            w.tube('steel', [(x + s * 0.06, H, 0.09), (x + s * 0.06, H + 0.055, 0.09)], 0.014, 14)
            w.box('steel', x + s * 0.06 - 0.035, H + 0.055, 0.083, x + s * 0.06 + 0.035, H + 0.066, 0.097, 0.004)
    x = -0.32
    w.tube('steel', [(x, H, 0.08), (x, H + 0.52, 0.08)], 0.011, 12)
    arc = np.array(bend([(x, H + 0.50, 0.08), (x, H + 0.80, 0.10), (x, H + 0.78, 0.38), (x, H + 0.42, 0.40)], 0.16, 14))
    w.tube('hose#1a1b1d', arc, 0.0085, 10)
    run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(arc, axis=0), axis=1))])
    t = np.linspace(0, run[-1], 950)
    c = np.stack([np.interp(t, run, arc[:, k]) for k in range(3)], 1)
    ahead = np.gradient(c, axis=0); ahead /= np.linalg.norm(ahead, axis=1)[:, None]
    side = np.tile([1.0, 0, 0], (len(t), 1)); up = np.cross(ahead, side)
    q = t / run[-1] * 2 * np.pi * 62
    w.tube('steel', c + 0.0165 * (side * np.cos(q)[:, None] + up * np.sin(q)[:, None]), 0.0019, 5)
    w.tube('black', [(x, H + 0.43, 0.40), (x, H + 0.33, 0.41), (x, H + 0.30, 0.42)], [0.014, 0.017, 0.026], 20)
    w.tube('steel', bend([(x, H + 0.40, 0.413), (x, H + 0.40, 0.45), (x, H + 0.31, 0.47)], 0.02, 4), 0.004, 8)
    # bowls that wait: thrown into the left sink and leaning on each other
    for _ in range(15):
        u, v, y = rng.uniform(-1.24, -0.84), rng.uniform(0.28, 0.69), rng.uniform(0.01, 0.16)
        with w.push(move(u, H - 0.295 + y, v) @ rot_y(rng.uniform(0, 360)) @ rot_x(rng.normal(0, 24))):
            k_.bowl(w, 'bowl#8a1410' if rng.random() < 0.7 else 'bowl#14161a')
    w.grid('suds', (SINKS[1][0], H - 0.12, z1), (SINKS[1][1], H - 0.12, z1), (SINKS[1][0], H - 0.12, z0), 60, 50, bend=lambda p, s, t: p + np.stack([0 * s, 0.018 * np.clip(np.sin(s * 9 + 1) * np.sin(t * 7), 0, 1) + 0.008 * np.abs(np.sin(s * 41 + 3 * t) * np.sin(t * 37 + s * 5)), 0 * s], 1))
    for u, v, tilt in ((-0.45, 0.35, 50), (-0.22, 0.60, -38), (-0.5, 0.62, 20)):
        with w.push(move(u, H - 0.15, v) @ rot_x(tilt) @ rot_z(tilt * 0.4)):
            k_.bowl(w, 'bowl#8a1410')
    # clean: a wire rack with bowls on edge, water still under it
    with w.push(move(0.36, H, 0.50)):
        for y, k in ((0.03, 1.0), (0.13, 1.04)):
            w.tube('steel', bend([(-0.27 * k, y, -0.20 * k), (0.27 * k, y, -0.20 * k), (0.27 * k, y, 0.20 * k), (-0.27 * k, y, 0.20 * k), (-0.27 * k, y, -0.199 * k)], 0.03, 5), 0.0032, 8)
        for q in np.linspace(-0.25, 0.25, 14):
            w.tube('steel', [(q, 0.13, -0.208), (q, 0.03, -0.20), (q, 0.03, 0.20), (q, 0.13, 0.208)], 0.0018, 6)
        for a in (-0.25, 0.25):
            for b in (-0.18, 0.18):
                w.tube('steel', [(a, 0, b), (a, 0.03, b)], 0.005, 8)
        for r, zz in enumerate((-0.095, 0.105)):
            for j in range(7):
                with w.push(move(-0.21 + j * 0.066, 0.118, zz) @ rot_z(-74 + rng.normal(0, 2)) @ rot_y(rng.uniform(0, 360))):
                    k_.bowl(w, 'bowl#8a1410' if (j + r) % 4 else 'bowl#14161a', 0.090, 0.074)
    # the rice cooker, big enough for a street, and its paddle
    with w.push(move(1.05, H, 0.44)):
        w.lathe('cooker#b9bcb8', [(0, 0), (0.185, 0), (0.195, 0.01), (0.20, 0.06), (0.20, 0.27), (0.205, 0.28), (0.205, 0.30), (0.19, 0.335), (0.12, 0.365), (0.0, 0.372)], 52)
        w.box('cooker#22252a', -0.065, 0.05, 0.190, 0.065, 0.17, 0.214, 0.008)
        w.box('steel', -0.03, 0.07, 0.2135, 0.03, 0.095, 0.226, 0.003)
        w.tube('cooker#22252a', bend([(-0.20, 0.28, 0), (-0.225, 0.42, 0), (0.225, 0.42, 0), (0.20, 0.28, 0)], 0.05, 6), 0.010, 12)
        w.box('cooker#22252a', -0.05, 0.285, 0.185, 0.05, 0.315, 0.225, 0.006)
    with w.push(move(1.36, H + 0.003, 0.66) @ rot_y(70) @ rot_x(-90)):
        w.extrude('wood#c9a468', rounded(0.07, 0.10, 0.03, 6, 0, 0.16), 0, 0.006, 0.002)
        w.box('wood#c9a468', -0.013, -0.02, 0, 0.013, 0.12, 0.008, 0.002)
    for q, c in ((0.03, 'sponge#c9a81c'), (-0.68, 'sponge#3a8a5a')):
        with w.push(move(q, H, 0.88) @ rot_y(rng.uniform(-20, 20))):
            w.box(c, -0.05, 0, -0.035, 0.05, 0.028, 0.035, 0.006)
            w.box('sponge#1f4a2a', -0.05, 0.028, -0.035, 0.05, 0.036, 0.035, 0.002)
    # gloves over the edge
    for s in (-1, 1):
        w.grid('rubber#c8507a', (0, 0, 0), (0.1, 0, 0), (0, 0.3, 0), 12, 20, bend=lambda p, a, t, s=s: np.stack([0.66 + s * 0.065 + (a - 0.5) * (0.11 - 0.03 * np.sin(t * 3)), H - 0.02 - t * 0.27, 0.974 + 0.020 * np.sin(np.pi * a) + 0.006 * np.sin(t * 11 + s)], 1))


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    x, y, z = s.P.T
    t = k_.paint(s, 91)
    a.plastic(s, s.of('cooker') + s.of('rubber') + s.of('sponge') + s.of('hose'), 92, 0.4)
    sp = s.of('sponge')
    s.high += sp * (s.noise(0.003, 93, 2) - 0.5) * 0.003
    s.rough += sp * 0.5
    su = s.of('suds')
    bub = s.noise(0.004, 94, 2)
    s.lay(su, np.array([0.70, 0.70, 0.66]) * (0.55 + 0.6 * bub)[:, None], 0.15)
    s.high += su * bub * 0.003
    s.lay(su * step(0.55, 0.85, 0.6 * s.noise(0.07, 95, 4) + 0.4 * bub) * 0.85, (0.20, 0.18, 0.15), 0.04)
    for cx, ground, ink, n1, n2, r, h in ((-1.30, '#1f6a8a', '#ffffff', '泡', '食器用', 0.085, 0.30), (-1.10, '#f4efdc', '#1a1a1c', '酢', '業務用', 0.080, 0.28), (-0.30, '#c3161c', '#ffffff', '油落とし', '強力', 0.11, 0.27)):
        s.stamp(a.label(400, 300, lambda d, w, hh: (d.rectangle((0, 0, w, hh), ground), write(d, n1, w / 2, 30, 130 if len(n1) < 3 else 84, ink, 'dela-gothic-one', 400, middle=True), write(d, n2, w / 2, 200, 60, ink, weight=800, middle=True))), (cx, 0.226 + h * 0.4, 0.60 + r), (1, 0, 0), (0, 1, 0), r * 1.5, depth=0.05, rough=0.4, wear=s.of('tag'))
    s.stamp(a.label(520, 480, lambda d, w, h: (write(d, '保温', 100, 40, 76, '#ffb020', weight=800), write(d, '炊飯', 100, 140, 76, '#e8e8e2', weight=800), d.ellipse((40, 70, 80, 110), '#ffb020'), d.ellipse((40, 170, 80, 210), '#3a2a20'), write(d, '50杯', w / 2 + 110, 40, 90, '#e8e8e2', 'bebas-neue', 400))), (1.05, H + 0.125, 0.654), (1, 0, 0), (0, 1, 0), 0.115, depth=0.004, rough=0.3)
    s.stamp(a.label(560, 300, lambda d, w, h: (d.rectangle((0, 0, w, h), '#f4f1e2'), write(d, '手を洗え', w / 2, 30, 110, '#c3161c', 'yuji-mai', 400, middle=True), write(d, '心も', w / 2, 170, 100, '#1a1a1c', 'yuji-mai', 400, middle=True))), (0.30, H + 0.11, 0.022), (0.998, 0.05, 0), (-0.05, 0.998, 0), 0.20, depth=0.004, rough=0.6)
    a.scratches(s, s.of('steel'), 360, seed=96, long=0.10)
    # what's left in the bowls nobody has washed
    dirty = (x < -0.70) * (y > H - 0.30) * (y < H) * (z > 0.17) * (z < 0.80)
    s.lay(dirty * s.of('inner') * step(0.42, 0.85, s.noise(0.016, 97, 5)) * 0.75, (0.20, 0.095, 0.030), 0.12)
    # drops on the steel round the basins, and the gray film that dried ones leave
    near = step(1.1, 0.4, np.abs(x + 0.6)) * s.of('steel')
    up = (s.G[:, 1] > 0.9) * (y > H - 0.01)
    drops = step(0.70, 0.78, s.noise(0.0045, 98, 2)) * step(0.35, 0.65, s.noise(0.08, 103, 3))
    s.rough *= 1 - 0.6 * drops * up * near
    s.high += drops * up * near * 0.0005
    film = step(0.35, 0.95, s.noise(0.09, 99, 5)) * (y > 0.5) * near
    s.lay(film * 0.16, (0.55, 0.53, 0.48), 0.5, 0.3)
    run = step(0.55, 0.85, s.noise(0.010, 104, 3, stretch=(1, 16, 1))) * (s.G[:, 1] < 0.4) * (y > 0.5) * near
    s.lay(run * 0.20, (0.58, 0.56, 0.50), 0.5, 0.3)
    k_.greasy(s, 0.5, 101)
    a.grime(s, 0.5)
