"""The machine in the locked room that holds one memory awake between four fingers. 1.2 m across, 1.34 m high. The memory hangs at 1.06 m over the middle, which stays empty here. Origin in the middle of its foot. See reader.md."""
import numpy as np
import keep as k_
import stall as m_
from kit import ball, bend, circle, move, rot_x, rot_y, rot_z, rounded

EYES = [((1.35, 1.55, 1.75), (0, 0.66, 0), 46), ((0.10, 1.45, 1.15), (0.0, 0.92, 0.25), 46)]
BEVEL, NEAR, FAR, GLOW = 0.002, 0.04, 0.10, 2.6
SCALE = k_.SCALE | {'iron': 0.6, 'fin': 0.5, 'dial': 2.4, 'plate': 2.0, 'ivory': 1.2, 'bright': 0.8, 'hose': 0.5, 'nixie': 2.0, 'leather': 0.6}
OCT = 22.5


def eight(r):
    return [(r * np.cos(np.radians(OCT + 45 * k)), r * np.sin(np.radians(OCT + 45 * k))) for k in range(8)]


def slab(w, mat, r0, r1, y0, y1, bevel=0.004, hole=0.0):
    """An eight-sided plate, narrower or wider above."""
    a, b = eight(r0), eight(r1)
    for k in range(8):
        p, q, t, u = a[k], a[(k + 1) % 8], b[(k + 1) % 8], b[k]
        w.quad(mat, (q[0], y0, q[1]), (p[0], y0, p[1]), (u[0], y1, u[1]), (t[0], y1, t[1]))
    if not hole:
        w.poly(mat, [(x, y1, z) for x, z in b[::-1]], (0, 1, 0))
    else:
        for k in range(8):
            p, q = np.array(b[k]), np.array(b[(k + 1) % 8])
            t = np.radians(OCT + 45 * k + np.linspace(0, 45, 9))
            for i in range(8):
                e, g = p + (q - p) * i / 8, p + (q - p) * (i + 1) / 8
                w.quad(mat, (e[0], y1, e[1]), (hole * np.cos(t[i]), y1, hole * np.sin(t[i])), (hole * np.cos(t[i + 1]), y1, hole * np.sin(t[i + 1])), (g[0], y1, g[1]))
    for k in range(8):
        p, q = b[k], b[(k + 1) % 8]
        w.tube(mat, [(p[0], y1 - 0.001, p[1]), (q[0], y1 - 0.001, q[1])], bevel, 8)


def build(w):
    m_.CARDS.clear()
    rng = np.random.default_rng(5)
    # a cast foot, bolted down through eight ears, with a trough where the light runs
    slab(w, 'iron', 0.600, 0.596, 0.0, 0.055)
    slab(w, 'iron', 0.560, 0.560, 0.055, 0.150)
    slab(w, 'iron', 0.592, 0.580, 0.150, 0.200)
    slab(w, 'iron', 0.545, 0.455, 0.200, 0.262)
    for k in range(8):
        a = np.radians(45 * k)
        for s in (-0.13, 0.13):
            x, z = 0.5200 * np.cos(a) - s * np.sin(a), 0.5200 * np.sin(a) + s * np.cos(a)
            for y in (0.200,):
                with w.push(move(x, y, z) @ rot_y(float(rng.uniform(0, 60)))):
                    w.lathe('bolt', [(0.0145, 0), (0.0145, 0.003), (0.0105, 0.0035)], 24)
                    w.lathe('bolt', [(0.0105, 0.003), (0.0105, 0.011), (0.009, 0.0125), (0, 0.0125)], 6, crease=25)
    # the waist: a core of copper wire, fins around it, eight brass columns
    w.lathe('coil', [(0.345, 0.25)] + [(0.345 + (0.006 if k % 2 else 0), 0.262 + k * 0.0052) for k in range(68)] + [(0.345, 0.62)], 72, crease=80)
    for k in range(11):
        y = 0.278 + k * 0.0305
        w.lathe('fin', [(0.352, y), (0.462, y + 0.001), (0.465, y + 0.003), (0.462, y + 0.005), (0.352, y + 0.006)], 72, crease=40)
    for k in range(8):
        a = np.radians(OCT + 45 * k)
        with w.push(move(0.478 * np.cos(a), 0.255, 0.478 * np.sin(a))):
            w.lathe('brass', m_.soft([(0, 0), (0.030, 0), (0.030, 0.014), (0.016, 0.022), (0.0155, 0.06)], 1) + [(0.0155, 0.31)] + m_.soft([(0.0155, 0.33), (0.016, 0.355), (0.030, 0.362), (0.030, 0.376), (0, 0.376)], 1), 22, crease=50)
    # the table with its desk all around: dials, switches, keys
    slab(w, 'iron', 0.455, 0.560, 0.620, 0.680)
    slab(w, 'iron', 0.588, 0.588, 0.680, 0.790, 0.004, 0.366)
    slab(w, 'iron', 0.588, 0.470, 0.790, 0.845, 0.003, 0.366)
    w.lathe('iron', [(0.372, 0.845), (0.372, 0.852), (0.362, 0.856)], 72)
    w.lathe('bright', [(0.362, 0.846), (0.362, 0.858), (0.340, 0.858), (0.336, 0.832)], 72, crease=35)
    w.lathe('leather', [(0.334, 0.834), (0.20, 0.812), (0.12, 0.806), (0, 0.805)], 64)
    w.lathe('brass', m_.soft([(0.120, 0.806), (0.118, 0.830), (0.080, 0.842), (0.060, 0.842), (0.055, 0.830), (0, 0.826)], 2), 48, crease=60)
    for k in range(24):
        a = 2 * np.pi * k / 24
        w.tube('copper', [(0.112 * np.cos(a), 0.834, 0.112 * np.sin(a)), (0.19 * np.cos(a + 0.12), 0.818, 0.19 * np.sin(a + 0.12)), (0.332 * np.cos(a + 0.2), 0.838, 0.332 * np.sin(a + 0.2))], 0.0028, 6)
    for k in range(8):
        with w.push(rot_y(45 * k)):
            # the upright face: a name, a row of fuses, a grille, a counter, by turns
            f = 0.588 * np.cos(np.radians(OCT))
            with w.push(move(0, 0.735, f)):
                if k % 4 == 0:
                    w.box('plate', -0.140, -0.034, 0, 0.140, 0.034, 0.004, 0.001)
                    for s in (-1, 1):
                        for t in (-1, 1):
                            ball(w, 'bolt', 0.0042, (s * 0.131, t * 0.026, 0.004), 10, (1, 1, 0.5))
                elif k % 4 == 1:
                    for q in range(6):
                        with w.push(move(-0.125 + q * 0.050, 0, 0)):
                            w.box('black', -0.019, -0.034, 0, 0.019, 0.034, 0.010, 0.002)
                            with w.push(move(0, -0.022, 0.018)):
                                w.lathe('bright', [(0, 0), (0.0075, 0), (0.0075, 0.010)], 14, crease=40)
                                w.lathe('wire' if q != 4 else 'hot', [(0.0062, 0.010), (0.0062, 0.034)], 14)
                                w.lathe('bright', [(0.0075, 0.034), (0.0075, 0.044), (0, 0.044)], 14, crease=40)
                elif k % 4 == 2:
                    w.box('black', -0.140, -0.036, 0, 0.140, 0.036, 0.002)
                    for q in range(20):
                        with w.push(move(-0.133 + q * 0.014, 0, 0.004) @ rot_y(28)):
                            w.box('iron', -0.005, -0.034, -0.001, 0.005, 0.034, 0.001)
                else:
                    w.box('black', -0.110, -0.036, 0, 0.110, 0.036, 0.006, 0.002)
                    w.box('nixie', -0.100, -0.028, 0.0055, 0.100, 0.028, 0.0068)
                    w.tube('brass', [(-0.112, -0.038, 0.006), (0.112, -0.038, 0.006), (0.112, 0.038, 0.006), (-0.112, 0.038, 0.006)], 0.004, 8, closed=True)
            # the slope over it, inclined like a desk
            tilt = np.degrees(np.arctan2(0.055, (0.588 - 0.470) * np.cos(np.radians(OCT))))
            with w.push(move(0, 0.8185, 0.529 * np.cos(np.radians(OCT))) @ rot_x(-90 + tilt)):
                if k % 2:
                    for x in (-0.115, 0.0, 0.115):
                        with w.push(move(x, 0, 0.001) @ rot_x(90)):
                            w.lathe('brass', [(0.038, 0), (0.038, 0.009), (0.034, 0.011), (0.032, 0.007)], 34, crease=36)
                            w.lathe('dial', [(0.0325, 0.006), (0, 0.006)], 34)
                            q = float(rng.uniform(-60, 60))
                            with w.push(rot_y(q)):
                                w.beam('black', (0, 0.0078, 0.008), (0, 0.0078, -0.026), 0.0018, 0.0008)
                            w.lathe('brass', [(0.004, 0.006), (0.004, 0.0092), (0, 0.0094)], 12)
                else:
                    for q in range(9):
                        x = -0.132 + q * 0.033
                        w.box('ivory' if (q + k) % 4 else 'redkey', x - 0.0125, -0.046, 0, x + 0.0125, -0.008, 0.011, 0.003)
                        with w.push(move(x, 0.022, 0) @ rot_x(90)):
                            w.lathe('bright', [(0.0075, 0), (0.0075, 0.003), (0.004, 0.004)], 14)
                            w.beam('bright', (0, 0.002, 0), (0.0, 0.020, 0.007 if (q * 7 + k) % 3 else -0.007), 0.0042, 0.0042, 0.0015)
    # four fingers: jointed arms of brass and steel with a wire along each, that end in a lens of amber
    for k in range(4):
        with w.push(rot_y(-45 - 90 * k)):
            p = [(0.445, 0.852, 0), (0.492, 0.985, 0), (0.468, 1.165, 0), (0.345, 1.305, 0)]
            w.box('iron', 0.395, 0.838, -0.052, 0.505, 0.872, 0.052, 0.006)
            for i in range(3):
                a, b = np.array(p[i]), np.array(p[i + 1])
                thick = (0.040, 0.032, 0.022)[i]
                w.beam('bright', a, b, thick * 0.55, thick, 0.004, up=(0, 0, 1))
                for s in (-1, 1):
                    o = np.array([0, 0, s * thick * 0.62])
                    w.beam('brass', a + o + (b - a) * 0.08, b + o - (b - a) * 0.08, 0.005, thick * 0.66, 0.0015, up=(0, 0, 1))
            for i in range(3):
                r = (0.032, 0.026, 0.020)[i]
                with w.push(move(*p[i]) @ rot_x(90)):
                    w.lathe('brass', [(0, -0.036 + i * 0.006), (r * 0.5, -0.036 + i * 0.006), (r, -0.028 + i * 0.006), (r, 0.028 - i * 0.006), (r * 0.5, 0.036 - i * 0.006), (0, 0.036 - i * 0.006)], 26, crease=40)
                    w.lathe('bolt', [(r * 0.42, 0.030 - i * 0.005), (r * 0.42, 0.041 - i * 0.006), (0, 0.042 - i * 0.006)], 6, crease=25)
            line = bend([(0.515, 0.86, 0.020), (0.545, 0.99, 0.022), (0.512, 1.18, 0.018), (0.375, 1.33, 0.010), (0.340, 1.318, 0)], 0.06, 6)
            w.tube('hose', line, 0.0048, 8)
            for q in (0.99, 1.16):
                w.box('black', 0.478, q - 0.008, -0.006, 0.548 if q < 1 else 0.528, q + 0.008, 0.030, 0.003)
            d = np.array([-0.345, 1.06 - 1.305, 0]); ang = np.degrees(np.arctan2(-d[1], -d[0]))
            with w.push(move(0.345, 1.305, 0) @ rot_z(ang + 90)):
                w.lathe('brass', m_.soft([(0, -0.016), (0.014, -0.014), (0.019, 0.0), (0.021, 0.022)], 2) + [(0.017, 0.024)], 24, crease=60)
    # what feeds it: four hoses out of the foot, each with a ring of brass
    for k, deg in enumerate((20, 70, 200, 250)):
        a = np.radians(deg)
        c, s = np.cos(a), np.sin(a)
        w.tube('hose', bend([(0.52 * c, 0.245, 0.52 * s), (0.425 * c, 0.40, 0.425 * s), (0.50 * c, 0.58, 0.50 * s), (0.50 * c, 0.69, 0.50 * s)], 0.08, 6), 0.0125, 12)


def age(s):
    import wear as a
    from type import write
    k_.paint(s, 61)
    x, y, z = s.P.T
    iron = s.of('iron')
    s.lay(iron, np.array([0.032, 0.036, 0.040]) * (0.75 + 0.5 * s.noise(0.05, 1))[:, None], 0.42, 0.35)
    s.high += iron * (s.noise(0.006, 2, 3) - 0.5) * 0.0005
    a.chips(s, iron, seed=5, much=0.45, size=0.009, thick=0.00012, bare=(0.34, 0.33, 0.32))
    s.lay(s.of('coil', 'copper'), np.array([0.62, 0.26, 0.12]) * (0.7 + 0.5 * s.noise(0.01, 3))[:, None], 0.3, 1.0)
    s.lay(s.of('fin'), np.array([0.40, 0.40, 0.41]) * (0.7 + 0.5 * s.noise(0.03, 4))[:, None], 0.35, 1.0)
    s.lay(s.of('bright'), np.array([0.56, 0.56, 0.57]) * (0.8 + 0.3 * s.noise(0.02, 6))[:, None], 0.24, 1.0)
    s.lay(s.of('hose'), (0.022, 0.020, 0.020), 0.65)
    s.high += s.of('hose') * 0.0006 * np.sin((x + y + z) * 2 * np.pi / 0.006)
    s.lay(s.of('ivory'), np.array([0.62, 0.55, 0.40]) * (0.85 + 0.2 * s.noise(0.01, 7))[:, None], 0.35)
    s.lay(s.of('redkey'), (0.42, 0.03, 0.015), 0.35)
    s.lay(s.of('leather'), np.array([0.050, 0.026, 0.017]) * (0.7 + 0.6 * s.noise(0.02, 8))[:, None], 0.6)
    s.lay(s.of('plate'), (0.50, 0.33, 0.12), 0.3, 1.0)
    s.lay(s.of('dial'), (0.72, 0.66, 0.50), 0.3)
    s.lay(s.of('nixie'), (0.012, 0.010, 0.010), 0.1)
    def plate(d, w, h):
        write(d, '記憶保持装置', w / 2, 14, 112, '#1a0e04', weight=800, middle=True)
        write(d, '登記所 第一号   起こさないでください', w / 2, 150, 44, '#1a0e04', weight=700, middle=True)
    def face(d, w, h):
        for k in range(31):
            q = np.radians(150 + k * 8)
            r0 = 0.34 if k % 5 == 0 else 0.39
            d.line((w / 2 + w * r0 * np.cos(q), h / 2 + h * r0 * np.sin(q), w / 2 + w * 0.45 * np.cos(q), h / 2 + h * 0.45 * np.sin(q)), '#a01c14' if k > 24 else '#1c1410', 8 if k % 5 == 0 else 4)
        write(d, '覚', w / 2, h * 0.60, 90, '#1c1410', 'yuji-mai', 400, middle=True)
    def count(d, w, h):
        write(d, '04 217 03', w / 2, 6, 150, '#ff8a34', 'bebas-neue', 400, middle=True)
    f = 0.588 * np.cos(np.radians(OCT))
    tilt = np.degrees(np.arctan2(0.055, (0.588 - 0.470) * np.cos(np.radians(OCT))))
    for k in range(8):
        m = rot_y(45 * k)
        if k % 4 == 0:
            s.stamp(a.label(1200, 220, plate), (m @ np.array([0, 0.735, f + 0.004, 1]))[:3], m[:3, 0], (0, 1, 0), 0.25, depth=0.004, rough=0.6, wear=s.of('plate'))
        if k % 4 == 3:
            s.stamp(a.label(620, 170, count), (m @ np.array([0, 0.735, f + 0.0068, 1]))[:3], m[:3, 0], (0, 1, 0), 0.19, depth=0.004, rough=0.1, glow=0.8, wear=s.of('nixie'))
        if k % 2:
            g = m @ move(0, 0.8185, 0.529 * np.cos(np.radians(OCT))) @ rot_x(-90 + tilt)
            for u in (-0.115, 0.0, 0.115):
                s.stamp(a.label(400, 400, face), (g @ np.array([u, 0, 0.007, 1]))[:3], g[:3, 0], g[:3, 1], 0.064, depth=0.004, rough=0.3, glow=0.12, wear=s.of('dial'))
    a.scratches(s, iron + s.of('bright'), 200, seed=9, long=0.05)
    a.grime(s, 0.7)
    a.dust(s, 0.25)
    # the light it stands in: a line around its foot, and the ring its memory floats over
    k_.warm(s, [(0.35 * np.cos(q), 0.87, 0.35 * np.sin(q)) for q in np.linspace(0, 2 * np.pi, 13)[:-1]] + [(0.60 * np.cos(q), 0.10, 0.60 * np.sin(q)) for q in np.linspace(0, 2 * np.pi, 17)[:-1]] + [(0.0, 1.06, 0.0)] * 3, much=0.006)
