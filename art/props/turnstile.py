"""A waist-high gate with three arms: brushed steel case 280 x 1000 x 980 mm, the arms reach 480 mm to its +x side. People pass along z. See turnstile.md."""
import numpy as np
from kit import circle, move, rot_x, rot_y, rot_z, rounded, unit

EYES = [((1.35, 1.45, 1.75), (0.12, 0.55, 0), 45), ((0.65, 1.55, 0.95), (0.08, 0.95, 0.22), 50)]
BEVEL = 0.0015
NEAR = 0.03
SCALE = {'black': 0.7}


def build(w):
    # case: a tall body with rounded ends, a base plate, a lid of black glass
    with w.push(rot_x(-90)):
        w.extrude('black', rounded(0.300, 1.020, 0.10, 12), 0.0, 0.012, 0.002)
        w.extrude('case', rounded(0.264, 0.984, 0.095, 14), 0.0125, 0.915, 0.0)
        w.extrude('black', rounded(0.252, 0.972, 0.090, 14), 0.914, 0.926)
        w.extrude('case', rounded(0.280, 1.000, 0.100, 14), 0.926, 0.962, 0.004)
        w.extrude('glass', rounded(0.252, 0.970, 0.088, 14), 0.9615, 0.9665, 0.0015)
    # service door on the near side, lock and hinges
    for s in (-1, 1):
        with w.push(move(s * 0.132, 0.46, 0) @ rot_y(90 * s)):
            w.box('case', -0.34, -0.36, -0.002, 0.34, 0.36, 0.0022, 0.001)
            if s < 0:
                with w.push(move(0.29, 0.20, 0.002)):
                    w.extrude('chrome', circle(0.011, 24), 0, 0.0030, 0.0008)
                    w.box('black', -0.0012, -0.005, 0.0028, 0.0012, 0.005, 0.0034)
    for z in (-0.44, 0.44):
        for x in (-0.09, 0.09):
            with w.push(move(x, 0.0118, z) @ rot_x(-90)):
                w.extrude('chrome', circle(0.007, 6), 0, 0.005, 0.0008)
    # the drum and its three arms. One bars the way, two lean back.
    hub = np.array([0.134, 0.820, 0.0])
    axis = unit(np.array([1.0, -1.0, 0.0]))
    with w.push(move(*hub) @ rot_y(90)):
        w.extrude('black', rounded(0.17, 0.17, 0.030, 8), -0.002, 0.006, 0.002)
    base = hub + axis * 0.012
    side = unit(np.cross(axis, (0, 0, 1.0)))
    ring = lambda r, d: [base + axis * d + r * (side * np.cos(t) + np.array([0, 0, 1.0]) * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 36, endpoint=False)]  # noqa: E731
    w.tube('chrome', [base - axis * 0.020, base + axis * 0.034], 0.056, 40)
    w.tube('chrome', [base + axis * 0.033, base + axis * 0.046], 0.044, 36)
    w.tube('black', ring(0.0565, 0.012), 0.0022, 6, closed=True)
    for k in range(3):
        t = np.radians(120 * k)
        # arms lie on a cone round the axis, so the top one is level
        out = unit(np.cos(np.radians(45)) * axis + np.sin(np.radians(45)) * ((-side if side[1] < 0 else side) * np.cos(t) + np.array([0, 0, 1.0]) * np.sin(t)))
        a = base + axis * 0.020
        w.tube('chrome', [a + out * 0.025, a + out * 0.470], 0.0190, 24)
        w.tube('chrome', [a + out * 0.050, a + out * 0.068], 0.0230, 24)
        w.tube('black', [a + out * 0.468, a + out * 0.480], 0.0200, 24)
    # a reader on the lid at both ends, slanted to whoever comes
    for s in (-1, 1):
        with w.push(rot_y(0 if s > 0 else 180) @ move(0.0, 0.966, 0.330) @ rot_x(-68)):
            w.extrude('black', rounded(0.125, 0.150, 0.018, 8), -0.05, 0.016, 0.003)
            w.extrude('pad', rounded(0.105, 0.130, 0.012, 8), 0.0155, 0.0175, 0.0005)


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    x, y, z = s.P.T
    c = s.of('case')
    brush = s.noise(0.0011, 1, 2, stretch=(1, 1, 30))
    s.lay(c, np.array([0.44, 0.445, 0.455]) * (0.93 + 0.14 * brush)[:, None], 0.30, 1.0)
    s.high += c * (brush - 0.5) * 0.00002
    s.rough += c * (0.10 * (brush - 0.5) + 0.05 * step(0.4, 0.9, s.noise(0.10, 2)))
    s.lay(s.of('chrome'), (0.56, 0.565, 0.58), 0.13, 1.0)
    s.lay(s.of('glass'), (0.010, 0.010, 0.012), 0.05)
    s.lay(s.of('pad'), (0.012, 0.012, 0.014), 0.07)
    s.lay(s.of('black'), (0.017, 0.017, 0.018), 0.45)
    # fingers on the glass and on the arms
    s.rough += (s.of('glass') + s.of('pad')) * 0.22 * step(0.50, 0.70, s.noise(0.022, 3)) * step(0.35, 0.65, s.noise(0.09, 4))
    s.rough += s.of('chrome') * 0.08 * step(0.45, 0.75, s.noise(0.03, 5))
    a.scratches(s, c * step(0.7, 0.3, y), 40, seed=6, long=0.16, depth=0.00003, color=np.array([0.62, 0.62, 0.63]), thin=0.5)
    s.lay(c * step(0.10, 0.0, y - 0.02) * s.noise(0.02, 7) * 0.7, (0.050, 0.046, 0.042), 0.7, 0.1)

    def go(d, w, h):
        d.ellipse((30, 30, w - 30, w - 30), outline=(64, 240, 160), width=9)
        d.line((w / 2, 66, w / 2, w - 66), fill=(64, 240, 160), width=16)
        d.line((w / 2 - 44, 112, w / 2, 66), fill=(64, 240, 160), width=16)
        d.line((w / 2 + 44, 112, w / 2, 66), fill=(64, 240, 160), width=16)
        write(d, 'カードをかざす', w / 2, h - 58, 30, '#c9fbe4', middle=True, weight=500)

    def no(d, w, h):
        d.ellipse((30, 30, w - 30, w - 30), outline=(255, 64, 48), width=9)
        d.line((82, 82, w - 82, w - 82), fill=(255, 64, 48), width=16)
        d.line((w - 82, 82, 82, w - 82), fill=(255, 64, 48), width=16)
        write(d, '通行止', w / 2, h - 58, 34, '#ffd0c8', middle=True, weight=500)
    t = np.radians(68)
    for sign, draw in ((1, go), (-1, no)):
        up, out = np.array([0, np.cos(t), -sign * np.sin(t)]), np.array([0, np.sin(t), sign * np.cos(t)])
        s.stamp(a.label(260, 320, draw), np.array([0, 0.966, sign * 0.330]) + out * 0.0175, (sign, 0, 0), up, 0.100, depth=0.006, rough=0.07, glow=1.0, wear=s.of('pad'))
        # a thin light along the lid that says the same from afar
        s.stamp(a.label(8, 8, lambda d, w, h, col=(64, 240, 160) if sign > 0 else (255, 64, 48): d.rectangle((0, 0, w, h), fill=col)), (0, 0.9665, sign * 0.442), (sign, 0, 0), (0, 0, -sign), 0.10, depth=0.004, rough=0.1, glow=1.0, wear=s.of('glass') * (np.abs(z - sign * 0.442) < 0.006))
    s.stamp(a.label(500, 120, lambda d, w, h: write(d, 'GATE 04', w / 2, 8, 90, '#26282b', middle=True, weight=700)), (-0.134, 0.72, 0.0), (0, 0, 1), (0, 1, 0), 0.20, depth=0.006, rough=0.35, wear=step(0.2, 0.35, s.noise(0.008, 8)))
    a.dust(s, 0.08)
