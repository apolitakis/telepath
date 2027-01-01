"""Two posts that lift a car to where one can stand under it. 3.10 x 2.34 x 1.90 m, arms at 0.95 m. Origin: the middle of the floor between the posts, +z is the car's front. See lift.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

EYES = [((3.4, 1.7, 3.6), (0, 1.05, 0), 42), ((-0.35, 1.5, 2.2), (-1.25, 1.0, 0), 42)]
BEVEL = 0.003
NEAR = 0.05
GLOW = 2.0
FAR = 0.2
SCALE = {'back': 0.3, 'print': 1.6}
UP = 0.95


def build(w):
    for s in (-1, 1):
        # a post folded from thick sheet, open to the middle
        a = s * 1.42
        w.box('paint#8c9094', min(a, a - s * 0.012), 0.02, -0.15, max(a, a - s * 0.012), 2.30, 0.15, 0.003)
        for z in (-0.15, 0.138):
            w.box('paint#8c9094', min(a, a - s * 0.20), 0.02, z, max(a, a - s * 0.20), 2.30, z + 0.012, 0.003)
        for z in (-0.138, 0.098):
            w.box('paint#8c9094', min(a - s * 0.19, a - s * 0.20), 0.02, z, max(a - s * 0.19, a - s * 0.20), 2.30, z + 0.04, 0.002)
        w.box('paint#e0a818', min(a + s * 0.05, a - s * 0.28), 0, -0.24, max(a + s * 0.05, a - s * 0.28), 0.022, 0.24, 0.004)
        for z in (-0.20, 0.20):
            for x in (a + s * 0.02, a - s * 0.25):
                with w.push(move(x, 0.022, z)):
                    w.lathe('steel', [(0.022, 0), (0.022, 0.003), (0.014, 0.004), (0.014, 0.016), (0.011, 0.019), (0, 0.019)], 6)
        # the screw it climbs, the carriage, a chain in a tray
        w.tube('thread', [(a - s * 0.09, 0.03, 0), (a - s * 0.09, 2.28, 0)], 0.019, 16)
        w.box('paint#e0a818', min(a - s * 0.03, a - s * 0.26), UP - 0.50, -0.090, max(a - s * 0.03, a - s * 0.26), UP - 0.08, 0.090, 0.006)
        w.box('black', min(a - s * 0.02, a - s * 0.19), 2.26, -0.13, max(a - s * 0.02, a - s * 0.19), 2.34, 0.13, 0.006)
        # two arms that reach under the sills, each with a round pad
        for z in (-1, 1):
            p0, p1 = np.array([a - s * 0.27, UP - 0.16, z * 0.05]), np.array([s * 0.66, UP - 0.16, z * (0.72 if z > 0 else 0.66)])
            mid = p0 + (p1 - p0) * 0.55
            w.beam('paint#e0a818', tuple(p0), tuple(mid), 0.10, 0.085, 0.006)
            w.beam('paint#8c9094', tuple(mid - (p1 - p0) * 0.08), tuple(p1), 0.078, 0.060, 0.005)
            with w.push(move(*(p0 + [0, -0.07, 0]))):
                w.lathe('steel', [(0, 0), (0.048, 0), (0.052, 0.006), (0.052, 0.134), (0.048, 0.140), (0, 0.140)], 28)
            with w.push(move(p1[0], p1[1] - 0.02, p1[2])):
                w.lathe('steel', [(0, 0), (0.030, 0), (0.030, 0.07), (0.055, 0.085), (0.055, 0.095), (0, 0.095)], 28)
                w.lathe('rubber#141414', [(0.060, 0.090), (0.062, 0.096), (0.060, 0.160), (0, 0.160)], 28)
                for k in range(3):
                    w.box('rubber#0c0c0c', -0.045, 0.159, -0.032 + k * 0.024, 0.045, 0.166, -0.020 + k * 0.024, 0.002)
        # stripes of warning on the post's edge come with the paint; a rubber bar where doors open
        w.box('rubber#101010', min(a - s * 0.20, a - s * 0.225), 0.95, 0.112, max(a - s * 0.20, a - s * 0.225), 1.55, 0.146, 0.008)
    # a plate across the floor that hides the chain
    w.box('chequer', -1.18, 0.0, -0.13, 1.18, 0.012, 0.13, 0.002)
    for s in (-1, 1):
        w.box('chequer', -1.18, 0.0, min(s * 0.13, s * 0.18), 1.18, 0.006, max(s * 0.13, s * 0.18), 0.002)
    # motor on the right post, a box with two buttons, a cable up
    with w.push(move(1.56, 1.86, 0)):
        w.lathe('paint#2a4a6a', [(0, -0.20), (0.075, -0.20), (0.085, -0.19), (0.085, 0.14), (0.078, 0.16), (0.05, 0.19), (0, 0.20)], 36)
        for k in range(18):
            with w.push(rot_y(20 * k)):
                w.box('paint#2a4a6a', 0.083, -0.17, -0.002, 0.097, 0.12, 0.002, 0.0006)
        w.box('black', -0.15, -0.06, -0.05, -0.07, 0.06, 0.05, 0.004)
    with w.push(move(1.43, 1.38, 0) @ rot_y(90)):
        w.box('paint#c8ccd0', -0.075, -0.115, 0, 0.075, 0.115, 0.075, 0.008)
        for y, m in ((0.055, 'go'), (-0.010, 'stop')):
            with w.push(move(0, y, 0.075) @ rot_x(90)):
                w.lathe('black', [(0.026, 0), (0.026, 0.006), (0.021, 0.008)], 28)
                w.lathe(m, [(0.020, 0.006), (0.019, 0.016), (0, 0.018)], 28)
        with w.push(move(0, -0.075, 0.075) @ rot_x(90)):
            w.lathe('lampgreen', [(0.011, 0), (0.010, 0.010), (0, 0.013)], 20)
        w.tube('black', bend([(0.0, 0.115, 0.035), (0, 0.20, 0.035), (0, 0.34, 0.06), (0, 0.42, 0.11)], 0.04, 5), 0.009, 10)
        w.tube('black', [(-0.04, 0.115, 0.03), (-0.045, 0.60, 0.015), (-0.045, 0.94, 0.012)], 0.010, 10)
    w.box('print', 1.4325, 0.74, -0.105, 1.4345, 1.02, 0.105, 0.0004)
    # a tray of old oil that stands under the car, and a lamp somebody hung there
    with w.push(move(0.10, 0.012, 0.75)):
        w.lathe('black', [(0, 0), (0.19, 0), (0.24, 0.085), (0.246, 0.088), (0.246, 0.094), (0.232, 0.094), (0.205, 0.045), (0, 0.045)], 44)
        w.lathe('oil', [(0.205, 0.0455), (0, 0.0456)], 40)
    with w.push(move(-0.42, 0.012, -0.55) @ rot_y(25)):                     # a creeper to lie on
        w.box('paint#c8201e', -0.24, 0.055, -0.50, 0.24, 0.085, 0.50, 0.012)
        w.box('rubber#141416', -0.19, 0.085, 0.28, 0.19, 0.125, 0.47, 0.018)
        for x in (-0.19, 0.19):
            for z in (-0.44, 0.0, 0.44):
                w.box('steel', x - 0.012, 0.030, z - 0.012, x + 0.012, 0.056, z + 0.012, 0.002)
                with w.push(move(x + 0.01, 0.024, z) @ rot_z(90)):
                    w.lathe('rubber#101010', [(0, -0.010), (0.024, -0.010), (0.024, 0.010), (0, 0.010)], 20)
    w.tube('tone', bend([(0.52, UP - 0.07, 0.35), (0.52, UP - 0.13, 0.35)], 0.01, 3), 0.004, 8)
    with w.push(move(0.52, UP - 0.30, 0.35)):
        w.lathe('tone', [(0, 0.18), (0.012, 0.18), (0.018, 0.16), (0.018, 0.06), (0.024, 0.05), (0.024, 0.04), (0, 0.04)][::-1], 20)
        w.lathe('bulb', [(0, -0.075), (0.012, -0.070), (0.021, -0.045), (0.019, -0.015), (0.011, 0.02), (0.011, 0.045)], 22)
        for k in range(6):
            a = k * np.pi / 3
            w.tube('steel', [(0.022 * np.cos(a), 0.045, 0.022 * np.sin(a)), (0.038 * np.cos(a), 0.0, 0.038 * np.sin(a)), (0.036 * np.cos(a), -0.06, 0.036 * np.sin(a)), (0, -0.095, 0)], 0.0018, 6)
        w.tube('tone', bend([(0, 0.18, 0), (0.02, 0.30, 0.02), (0.30, 0.05, 0.05), (0.60, -0.50, 0.05), (0.72, -0.64, 0.0), (0.84, -0.64, -0.10), (0.86, 0.10, -0.17)], 0.10, 6), 0.0045, 8)


def age(s, *_):
    import wear as a
    from wear import step
    from type import write
    paint = a.basics(s, 0.32)
    x, y, z = s.P.T
    s.lay(s.of('steel'), (0.33, 0.33, 0.34), 0.34, 1.0)
    thread = s.of('thread')
    s.lay(thread, (0.20, 0.19, 0.17), 0.25, 1.0)
    groove = 0.5 + 0.5 * np.sin(y * 2 * np.pi / 0.008 + np.arctan2(z, np.abs(x) - 1.33))
    s.high += thread * groove * 0.0016
    s.lay(thread * (1 - groove) * 0.8, (0.012, 0.010, 0.008), 0.3)
    ch = s.of('chequer')
    s.lay(ch, (0.26, 0.26, 0.265), 0.38, 1.0)
    u, v = (x + z) / 0.030, (x - z) / 0.030
    iu, iv = np.round(u), np.round(v)
    du, dv = u - iu, v - iv
    even = (iu + iv) % 2 == 0
    bump = np.where(even, np.hypot(du * 2.4, dv * 0.95), np.hypot(du * 0.95, dv * 2.4))
    s.high += ch * step(0.48, 0.36, bump) * 0.0012
    s.lay(s.of('tone'), (0.55, 0.24, 0.01), 0.5)
    s.lay(s.of('oil'), (0.006, 0.005, 0.004), 0.03)
    s.lay(s.of('go'), (0.02, 0.24, 0.06), 0.3)
    s.lay(s.of('stop'), (0.40, 0.015, 0.02), 0.3)
    s.lay(s.of('bulb') + s.of('lampgreen'), (0.8, 0.8, 0.8), 0.1)
    # yellow and black up to the knee
    low = paint * (y > 0.03) * (y < 0.42) * (np.abs(x) > 1.20)
    band = step(0.48, 0.52, np.abs(((y + z + np.abs(x)) / 0.16) % 1 - 0.5) * 2)
    s.lay(low * band, (0.62, 0.36, 0.015), 0.4)
    s.lay(low * (1 - band), (0.012, 0.012, 0.013), 0.4)
    def rules(d, w, h):
        d.rectangle((0, 0, w, h), '#f4f0e0')
        d.rectangle((0, 0, w, 104), '#c8201e')
        write(d, '注意', w / 2, 6, 84, '#ffffff', weight=900, middle=True)
        for k, q in enumerate(('下に立たない', '寝ない', '考えない')):
            write(d, q, w / 2, 136 + k * 118, 74, '#1a1a1c', weight=700, middle=True)
    s.stamp(a.label(420, 560, rules), (1.4345, 0.88, 0), (0, 0, -1), (0, 1, 0), 0.21, depth=0.02, rough=0.5, wear=s.of('print'))
    s.glow = np.clip(s.of('bulb')[:, None] * np.array([1.0, 0.80, 0.50]) + s.of('lampgreen')[:, None] * np.array([0.1, 1.0, 0.35]), 0, 1).astype(np.float32)
    glow, s.glow = s.glow, None
    a.chips(s, paint, 53, 0.55, 0.010)
    a.bleed(s, paint * step(0.5, 0.9, s.hollow) * 0.5, 0.08, 0.5, 55)
    s.lay((ch + paint * (y < 0.15)) * step(0.5, 0.75, s.noise(0.08, 56)) * 0.8, (0.015, 0.012, 0.010), 0.3)
    keep = 1 - np.clip(s.of('bulb') + s.of('lampgreen') + s.of('oil'), 0, 1)
    a.grime(s, 0.8 * keep)
    a.dust(s, 0.5 * keep)
    s.glow = glow
