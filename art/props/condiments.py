"""What stands in front of every stool: chopsticks, soy, vinegar, chili oil, pepper, paper, a menu. 0.52 x 0.24 x 0.16 m. Front toward +z. See condiments.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded
import kitchen as k_

EYES = [((0.28, 0.42, 0.62), (0, 0.08, 0), 42), ((0.10, 0.28, 0.36), (0.05, 0.08, 0), 44)]
BEVEL = 0.0006
NEAR = 0.012
FAR = 0.3
SCALE = {'tray': 0.7, 'menu': 1.6, 'tag': 1.5, 'stick': 0.8, 'glass': 1.0, 'tissue': 0.8, 'box': 1.3}


def build(w):
    rng = np.random.default_rng(4)
    w.box('tray#1a1210', -0.26, 0.0, -0.08, 0.26, 0.007, 0.08, 0.002)
    for a, b, c, d in ((-0.26, -0.08, 0.26, -0.073), (-0.26, 0.073, 0.26, 0.08), (-0.26, -0.073, -0.253, 0.073), (0.253, -0.073, 0.26, 0.073)):
        w.box('tray#1a1210', a, 0.005, b, c, 0.019, d, 0.0015)
    # chopsticks, in a box that is never quite full
    with w.push(move(-0.205, 0.007, 0.0)):
        for a, b, c, d in ((-0.040, -0.045, 0.040, -0.041), (-0.040, 0.041, 0.040, 0.045), (-0.040, -0.041, -0.036, 0.041), (0.036, -0.041, 0.040, 0.041)):
            w.box('box#6a1410', a, 0, b, c, 0.125, d, 0.001)
        for _ in range(46):
            x, z = rng.uniform(-0.030, 0.030), rng.uniform(-0.034, 0.034)
            d = np.array([rng.normal(0, 0.07), 1, rng.normal(0, 0.07)])
            p = np.array([x, 0.004, z])
            q = p + d * 0.205
            w.tube('stick#c9a468', [p, q], [0.0019, 0.0034], 6)
    # four bottles with their level
    for x, z, m, c, r, h in ((-0.115, 0.020, 'glass#120806', 'cap#a81a14', 0.027, 0.135), (-0.055, 0.026, 'glass#8a6a2c', 'cap#d8d4c8', 0.025, 0.130)):
        with w.push(move(x, 0.007, z)):
            w.lathe(m, [(0, 0), (r - 0.003, 0), (r, 0.003), (r, 0.012), (r * 0.94, 0.02), (r * 0.94, h * 0.5), (r * 0.72, h * 0.68), (r * 0.50, h * 0.80), (r * 0.50, h * 0.84)], 32)
            w.lathe('tag', [(r * 0.945, 0.024), (r * 0.945, 0.056)], 32)
            w.lathe(c, [(r * 0.58, h * 0.83), (r * 0.60, h * 0.84), (r * 0.56, h * 0.98), (r * 0.3, h), (0, h)], 24)
            w.tube(c, [(0, h * 0.96, 0), (0, h * 1.02, 0.014)], [0.005, 0.0032], 10)
    with w.push(move(-0.085, 0.007, -0.038)):
        w.lathe('glass#8a1a06', [(0, 0), (0.025, 0), (0.027, 0.003), (0.027, 0.046), (0.022, 0.052)], 30)
        w.lathe('steel', [(0.0235, 0.050), (0.024, 0.060), (0.018, 0.066), (0, 0.067)], 28)
        w.tube('steel', [(0.006, 0.06, 0), (0.022, 0.10, 0.006)], 0.0015, 6)
    with w.push(move(0.005, 0.007, 0.030)):
        w.lathe('tinbox#c8901c', [(0, 0), (0.0185, 0), (0.019, 0.002), (0.019, 0.072)], 28)
        w.lathe('cap#a81a14', [(0.0195, 0.070), (0.0195, 0.084), (0.017, 0.087), (0, 0.087)], 28)
    # toothpicks, garlic in a pot, a small ladle
    with w.push(move(0.002, 0.007, -0.030)):
        w.lathe('bowl#e9e4d6', [(0, 0), (0.016, 0), (0.021, 0.02), (0.021, 0.044), (0.0195, 0.0445), (0.019, 0.03), (0, 0.028)], 26)
        for _ in range(40):
            a, q = rng.uniform(0, 6.28), rng.uniform(0, 0.016)
            w.tube('stick#d8bf8a', [(q * 0.6 * np.cos(a), 0.01, q * 0.6 * np.sin(a)), (q * np.cos(a), 0.062 + rng.uniform(-0.002, 0.002), q * np.sin(a))], 0.0009, 4)
    with w.push(move(0.075, 0.007, 0.018)):
        w.lathe('bowl#22343a', [(0, 0), (0.026, 0), (0.034, 0.012), (0.036, 0.030), (0.032, 0.044), (0.030, 0.044)], 32)
        w.lathe('bowl#22343a', [(0.034, 0.0445), (0.034, 0.048), (0.014, 0.058), (0.007, 0.060), (0.008, 0.066), (0.005, 0.071), (0, 0.072)], 32)
        w.tube('steel', [(0.030, 0.047, 0), (0.062, 0.070, 0.006)], 0.0018, 6)
    # paper napkins in a spring box
    with w.push(move(0.175, 0.007, 0.008)):
        w.box('tinbox#9a9ea0', -0.050, 0, -0.036, 0.050, 0.088, 0.036, 0.003)
        w.box('black', -0.036, 0.0875, -0.016, 0.036, 0.0884, 0.016)
        def sheet(p, s, t):
            return np.stack([-0.030 + 0.060 * s + 0.006 * np.sin(t * 5), 0.086 + 0.060 * t + 0.004 * np.sin(s * 8), 0.004 + 0.022 * t * t + 0.006 * np.sin(s * 11 + 2) * t], 1)
        w.grid('tissue#f2efe6', (0, 0, 0), (0.06, 0, 0), (0, 0.06, 0), 16, 12, bend=sheet)
        w.grid('tissue#f2efe6', (0.06, 0, 0), (0, 0, 0), (0.06, 0.06, 0), 16, 12, bend=lambda p, s, t: sheet(p, 1 - s, t) - (0, 0, 0.0004))
    # the menu leans behind it all
    with w.push(move(0.10, 0.010, -0.058) @ rot_x(-13)):
        w.box('menu', -0.150, 0, -0.0015, 0.150, 0.215, 0.0015, 0.0005)


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    t = k_.paint(s, 71)
    s.lay(s.of('tray') + s.of('box'), t, 0.18)
    s.lay(s.of('tinbox'), t, 0.3, 0.0)
    s.lay(s.of('black'), (0.01, 0.01, 0.01), 0.5)
    s.lay(s.of('stick'), t * (0.7 + 0.6 * s.noise(0.002, 72, 2, stretch=(1, 0.05, 1)))[:, None], 0.65)
    s.lay(s.of('tissue'), t, 0.9)
    an = np.radians(13)
    def menu(d, w, h):
        d.rectangle((0, 0, w, h), '#f6efd8')
        d.rectangle((0, 0, 250, h), '#a81a14')
        for k, ch in enumerate('夜鳴き'):
            write(d, ch, 125, 40 + k * 210, 190, '#f6e2a8', 'yuji-mai', 400, middle=True)
        rows = (('醤油', '750'), ('味噌', '820'), ('塩', '750'), ('地獄', '980'), ('替玉', '150'), ('味玉', '120'), ('ビール', '480'), ('昨日の', '時価'))
        for k, (n, p) in enumerate(rows):
            x, y = 300 + (k // 4) * 380, 40 + (k % 4) * 165
            write(d, n, x, y, 84, '#1a1a1c', 'yuji-mai', 400)
            write(d, p, x + 345, y + 84, 62, '#a81a14', 'yuji-mai', 400, middle=False) if False else write(d, p, x + 270, y + 20, 56, '#a81a14', weight=800, middle=True)
            d.line((x, y + 130, x + 340, y + 130), '#c9b98a', 4)
    c = np.array([0.10, 0.010 + 0.1075 * np.cos(an) + 0.0015 * np.sin(an), -0.058 - 0.1075 * np.sin(an) + 0.0015 * np.cos(an)])
    s.stamp(a.label(1060, 740, menu), c, (1, 0, 0), (0, np.cos(an), -np.sin(an)), 0.296, depth=0.002, rough=0.25)
    for x, z, r, n in ((-0.115, 0.020, 0.0256, '醤油'), (-0.055, 0.026, 0.0237, '酢')):
        s.stamp(a.label(220, 180, lambda d, w, h: (d.rectangle((0, 0, w, h), '#f4efdc'), write(d, n, w / 2, 24, 100 if len(n) > 1 else 120, '#1a1a1c', 'yuji-mai', 400, middle=True))), (x, 0.047, z + r), (1, 0, 0), (0, 1, 0), 0.036, depth=0.012, rough=0.5, wear=s.of('tag'))
    s.stamp(a.label(200, 380, lambda d, w, h: (d.rectangle((0, 0, w, h), '#c8901c'), write(d, '胡', w / 2, 20, 130, '#3a1408', 'yuji-mai', 400, middle=True), write(d, '椒', w / 2, 180, 130, '#3a1408', 'yuji-mai', 400, middle=True))), (0.005, 0.043, 0.049), (1, 0, 0), (0, 1, 0), 0.030, depth=0.012, rough=0.35)
    s.stamp(a.label(500, 400, lambda d, w, h: (write(d, '一枚で', w / 2, 60, 110, '#22262a', 'yuji-mai', 400, middle=True), write(d, '足りる', w / 2, 210, 110, '#22262a', 'yuji-mai', 400, middle=True))), (0.175, 0.050, 0.044), (1, 0, 0), (0, 1, 0), 0.080, depth=0.003, rough=0.35)
    k_.greasy(s, 0.7, 81)
    a.scratches(s, s.of('tray') + s.of('tinbox') + s.of('box'), 120, seed=82, long=0.02)
    s.lay(s.of('tray') * step(0.62, 0.68, s.noise(0.012, 83)) * 0.6, (0.06, 0.02, 0.008), 0.15)
    a.grime(s, 0.5)
