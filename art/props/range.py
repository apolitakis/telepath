"""The hot end of a noodle kitchen: a boiler with six deep sieves, two stock pots over open gas. 3.0 x 0.92 (1.55 with pots) x 1.0 m. Back at z = 0, front toward +z. See range.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded
import kitchen as k_

EYES = [((1.0, 1.75, 2.9), (0, 0.85, 0.45), 44), ((0.75, 1.65, 1.65), (0.62, 0.95, 0.5), 44), ((-0.9, 1.75, 1.5), (-0.75, 1.0, 0.4), 44)]
BEVEL = 0.002
NEAR = 0.04
GLOW = 2.0
FAR = 0.25
SCALE = {'steel': 0.75, 'iron': 0.6, 'soup': 1.0, 'black': 0.3, 'tag': 1.5, 'wood': 0.8, 'knob': 1.2, 'flame': 0.6, 'noodle': 1.0, 'bone': 0.8}
H = 0.80


def build(w):
    rng = np.random.default_rng(3)
    # body: steel boxes side by side on legs, with doors and a rail to hang cloths on
    w.box('steel', -1.5, 0.14, 0.0, 1.5, H, 0.93, 0.004)
    for x in (-1.42, -0.05, 0.05, 1.42):
        for z in (0.08, 0.86):
            w.tube('steel', [(x, 0.0, z), (x, 0.15, z)], 0.022, 14)
    w.box('steel', -1.5, H, 0.0, 1.5, H + 0.27, 0.022, 0.003)
    for x0, x1 in ((-1.47, -0.76), (-0.74, -0.03), (0.03, 0.74), (0.76, 1.47)):
        w.box('steel', x0, 0.17, 0.925, x1, 0.60, 0.942, 0.003)
        w.tube('steel', bend([(x0 + 0.10, 0.555, 0.940), (x0 + 0.10, 0.555, 0.975), (x1 - 0.10, 0.555, 0.975), (x1 - 0.10, 0.555, 0.940)], 0.015, 5), 0.0065, 10)
    w.tube('steel', bend([(-1.46, 0.735, 0.92), (-1.46, 0.735, 0.995), (1.46, 0.735, 0.995), (1.46, 0.735, 0.92)], 0.02, 5), 0.0095, 12)
    w.box('black', -1.47, 0.625, 0.9285, 1.47, 0.700, 0.934, 0.002)
    for i, x in enumerate((-1.30, -1.12, -0.58, -0.40, 0.30, 0.48, 0.66, 1.20)):
        with w.push(move(x, 0.662, 0.934)):
            w.extrude('knob#17181a', circle(0.024, 30), 0, 0.022, 0.0)
            w.box('knob#c8281c', -0.0025, 0.004, 0.022, 0.0025, 0.023, 0.0235)
    # the boiler, on the right: a basin of cloudy water, six sieves in a frame
    for a, b in (((0.14, 0.13), (1.36, 0.16)), ((0.14, 0.80), (1.36, 0.83)), ((0.14, 0.16), (0.17, 0.80)), ((1.33, 0.16), (1.36, 0.80))):
        w.box('steel', a[0], H, a[1], b[0], H + 0.085, b[1], 0.004)
    w.grid('water', (0.17, H + 0.052, 0.80), (1.33, H + 0.052, 0.80), (0.17, H + 0.052, 0.16), 90, 50, bend=lambda p, s, t: p + np.stack([0 * s, 0.006 * np.sin(s * 47 + 3 * np.sin(t * 9)) * np.sin(t * 29 + 2 * np.sin(s * 13)) + 0.003 * np.sin(s * 111) * np.sin(t * 71), 0 * s], 1))
    for z in (0.36, 0.60):
        for a in (-0.075, 0.075):
            w.tube('steel', [(0.16, H + 0.088, z + a), (1.34, H + 0.088, z + a)], 0.005, 8)
    n = 0
    for c in range(3):
        for r, z in enumerate((0.36, 0.60)):
            x = 0.36 + c * 0.39
            up = 0.105 if (c, r) != (1, 0) else 0.19
            with w.push(move(x, H, z) @ rot_y(rng.uniform(-14, 14))):
                k_.basket(w, up)
                if (c, r) in ((0, 1), (1, 0), (2, 1)):
                    for q in range(34):
                        a = rng.uniform(0, 6.28, 2); rr = rng.uniform(0.008, 0.046, 2)
                        y = up - 0.085 + 0.055 * rng.random()
                        w.tube('noodle#d8a850', bend([(rr[0] * np.cos(a[0]), y, rr[0] * np.sin(a[0])), (0.02 * np.cos(a[1]), y + 0.022, 0.02 * np.sin(a[1])), (rr[1] * np.cos(a[1]), y - 0.006, rr[1] * np.sin(a[1]))], 0.02, 4), 0.0015, 4, caps=False)
    # a tap that swings over it
    w.tube('steel', bend([(0.75, H + 0.0, 0.07), (0.75, H + 0.34, 0.07), (0.75, H + 0.34, 0.34), (0.75, H + 0.27, 0.34)], 0.04, 6), 0.0115, 14)
    # fire on the left: cast iron crosses, rings of blue, two pots
    for i, (x, r, h, full) in enumerate(((-1.10, 0.235, 0.46, 0.40), (-0.45, 0.205, 0.38, 0.335))):
        with w.push(move(x, H, 0.47)):
            w.lathe('iron', [(0.27, 0.0), (0.275, 0.012), (0.262, 0.020), (0.235, 0.008), (0.06, 0.006), (0.0, 0.006)], 48)
            w.lathe('iron', [(0.085, 0.006), (0.088, 0.030), (0.078, 0.036), (0.050, 0.036), (0.046, 0.028), (0.0, 0.026)], 40)
            for q in range(6):
                with w.push(rot_y(60 * q + 15)):
                    w.box('iron', 0.10, 0.014, -0.008, 0.262, 0.060, 0.008, 0.003)
            for q in range(36):
                a = q * np.pi / 18
                d = np.array([np.cos(a), 0, np.sin(a)])
                p = d * 0.084 + (0, 0.030, 0)
                long = rng.uniform(0.8, 1.2)
                w.tube('flame', [p, p + d * 0.014 * long + (0, 0.006, 0), p + d * 0.030 * long + (0, 0.018 * long, 0), p + d * 0.040 * long + (0, 0.030 * long, 0)], [0.0040, 0.0052, 0.0036, 0.0006], 6)
            with w.push(move(0, 0.061, 0) @ rot_y(20 + 55 * i)):
                k_.pot(w, r, h, full=full)
                # bones, leek and a cloth of bonito in there since noon
                for _ in range(9 if i == 0 else 5):
                    a, q, t = rng.uniform(0, 6.28), rng.uniform(0.02, r - 0.07), rng.uniform(0, 3.1)
                    c = np.array([q * np.cos(a), full + 0.001, q * np.sin(a)])
                    d = np.array([np.cos(t), rng.uniform(-0.15, 0.15), np.sin(t)]) * rng.uniform(0.03, 0.055)
                    if rng.random() < 0.62:
                        w.tube('bone#b89a70', [c - d, c - d * 0.8, c - d * 0.4, c + d * 0.4, c + d * 0.8, c + d], [0.010, 0.016, 0.010, 0.010, 0.017, 0.009], 10)
                    else:
                        w.tube('bone#8aa04a', [c - d, c + d], 0.011, 10)
                if i == 0:
                    with w.push(move(0.09, full + 0.31, 0.05) @ rot_x(-22) @ rot_z(-16)):
                        k_.ladle(w, 0.36, 0.050)
    # above: a shelf with jars, and a rail of tools on hooks
    for x in (-1.3, 0.0, 1.3):
        w.tube('steel', [(x, H + 0.25, 0.012), (x, H + 0.66, 0.012)], 0.011, 10)
    w.tube('steel', [(-1.44, H + 0.60, 0.06), (1.44, H + 0.60, 0.06)], 0.008, 10)
    for x in (-1.3, 0.0, 1.3):
        w.tube('steel', [(x, H + 0.60, 0.012), (x, H + 0.60, 0.06)], 0.006, 8)
    for i, x in enumerate((-1.18, -1.04, -0.90, -0.70, -0.52, 0.18, 0.34, 0.95, 1.10)):
        with w.push(move(x, H + 0.598, 0.066) @ rot_z(rng.uniform(-4, 4))):
            if i in (3, 4, 7):
                w.tube('steel', bend([(0, 0.012, -0.006), (0, 0.012, 0.010), (0, -0.02, 0.010)], 0.006, 4), 0.0026, 6)
                with w.push(move(0, -0.02, 0.012)):
                    k_.skimmer(w, 0.24, 0.058)
            else:
                k_.ladle(w, 0.24 + 0.03 * (i % 3), 0.034 + 0.006 * (i % 2))
    # cloths over the front rail
    for x, c in ((-0.88, '#e9e6da'), (1.02, '#3a6fb0')):
        def drape(p, s, t, x=x):
            a = t * 2 - 1
            y = 0.746 - np.abs(a) ** 1.2 * np.where(a > 0, 0.30, 0.22)
            z = 0.995 + np.where(np.abs(a) < 0.06, 0.0, np.sign(a) * 0.0125) + 0.006 * np.sin(s * 15 + x) * np.abs(a) * np.sign(a)
            return np.stack([x + (s - 0.5) * 0.24 * (1 - 0.14 * np.abs(a)) + 0.004 * np.sin(a * 9), y + 0.006 * np.sin(s * 7), z], 1)
        w.grid('cloth' + c, (0, 0, 0), (0.24, 0, 0), (0, 0.5, 0), 20, 30, bend=drape)
        w.grid('cloth' + c, (0.24, 0, 0), (0, 0, 0), (0.24, 0.5, 0), 20, 30, bend=lambda p, s, t, f=drape: f(p, 1 - s, t) - np.array([0, 0.0012, 0.0]))


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    x, y, z = s.P.T
    t = k_.paint(s)
    s.lay(s.of('iron') + s.of('black'), (0.022, 0.021, 0.021), 0.55, 0.3)
    s.lay(s.of('knob'), t, 0.35)
    wt = s.of('water')
    s.lay(wt, np.array([0.30, 0.27, 0.20]) * (0.7 + 0.5 * s.noise(0.02, 3))[:, None], 0.05)
    foam = step(0.55, 0.7, s.noise(0.006, 4, 2) * 0.7 + 0.3 * s.noise(0.08, 5))
    s.lay(wt * foam, (0.60, 0.56, 0.46), 0.35)
    s.high += wt * foam * 0.0015
    s.lay(s.of('noodle') + s.of('bone'), t * (0.75 + 0.5 * s.noise(0.008, 6))[:, None], 0.25)
    cl = s.of('cloth')
    s.lay(cl, t * (0.8 + 0.25 * s.noise(0.02, 7))[:, None], 0.95)
    s.high += cl * np.sin(x * 2200) * np.sin(y * 2200) * 0.0001
    s.lay(cl * step(0.62, 0.72, s.noise(0.025, 8)) * 0.5, (0.18, 0.11, 0.05), 0.8)
    s.stamp(a.label(700, 200, lambda d, w, h: (write(d, '茹麺機 NM-6', 20, 20, 90, '#e8e8e2', weight=800), write(d, '熱湯注意', 20, 125, 56, '#ffb020', weight=800))), (0.92, 0.662, 0.934), (1, 0, 0), (0, 1, 0), 0.20, depth=0.004, rough=0.3)
    s.stamp(a.label(520, 380, lambda d, w, h: (d.rectangle((0, 0, w, h), '#f4f1e2'), write(d, 'つぎ足し', w / 2, 20, 90, '#1a1a1c', 'yuji-mai', 400, middle=True), write(d, '41年目', w / 2, 140, 110, '#c3161c', 'yuji-mai', 400, middle=True), write(d, '火を消すな', w / 2, 285, 66, '#1a1a1c', 'yuji-mai', 400, middle=True))), (-0.78, H + 0.17, 0.022), (0.998, -0.05, 0), (0.05, 0.998, 0), 0.17, depth=0.004, rough=0.7)
    # blue heat on steel above the flames, soot and boiled-over soup
    for px, r in ((-1.10, 0.235), (-0.45, 0.205)):
        d = np.sqrt((x - px) ** 2 + (z - 0.47) ** 2)
        low = np.exp(-np.clip(y - H - 0.06, 0, 1) / 0.05) * (np.abs(d - r) < 0.03) * (y > H + 0.05)
        s.lay(low * 0.8 * s.of('steel'), (0.10, 0.065, 0.045), 0.45, 0.8)
        s.lay(low * step(0.3, 0.8, low) * 0.6, (0.02, 0.018, 0.018), 0.7, 0.2)
        run = step(0.56, 0.66, s.noise(0.016, 21, 3, stretch=(1, 0.05, 1))) * (np.abs(d - r) < 0.012) * step(H + 0.10, H + 0.44, y) * (y > H + 0.07)
        s.lay(run * 0.8 * s.of('steel'), (0.13, 0.065, 0.022), 0.3, 0.0)
    a.scratches(s, s.of('steel'), 320, seed=9, long=0.10)
    k_.greasy(s, 0.9)
    a.grime(s, 0.5)
    # fire, and what it lights
    f = s.of('flame')
    glow = f[:, None] * np.array([0.10, 0.34, 1.0])
    for px in (-1.10, -0.45):
        d2 = (x - px) ** 2 + (z - 0.47) ** 2 + (y - H - 0.045) ** 2
        ring = np.exp(-((np.sqrt((x - px) ** 2 + (z - 0.47) ** 2) - 0.115) / 0.075) ** 2) * np.exp(-((y - H - 0.045) / 0.05) ** 2)
        glow += (ring * (1 - f))[:, None] * (s.color * 0.7 + 0.01) * np.array([0.25, 0.55, 1.3])
    on = s.near((-0.40, 0.690, 0.934), 0.004) + s.near((0.48, 0.690, 0.934), 0.004)
    s.glow = glow.astype(np.float32) + np.clip(on, 0, 1)[:, None] * np.array([1.0, 0.3, 0.05])
