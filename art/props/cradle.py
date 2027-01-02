"""A window washers' cradle on ropes, 6.2 m long. Its floor at y = 0, the wall toward +z. See climbers.md."""
import numpy as np
from carriage import SCALE as OTHERS, Car, words
from kit import ball, bend, move, rot_x, rot_y, rot_z, sag

EYES = [((-5.2, 2.6, -6.2), (0, 0.5, 0), 34), ((1.2, 1.9, -2.2), (0.4, 0.5, 0), 46), ((3.0, 2.0, 2.6), (2.0, 0.6, 0), 40)]
BEVEL, NEAR, FAR, GLOW = 0.002, 0.05, 0.18, 2.4
SCALE = OTHERS | {'alu': 0.55, 'deck': 0.7, 'yellow': 0.75}
H, B, F = 3.08, 0.38, -0.40
YELLOW, RED = '#d09a12', '#b03018'


def fill(me, w):
    r = me.rng
    # a deck of ribbed aluminum on two long tubes
    w.box('bright', -H, -0.055, F, H, 0.0, B, 0.003)
    for x in np.arange(-H + 0.05, H - 0.02, 0.062):
        w.box('bright', x, 0.0, F + 0.03, x + 0.018, 0.005, B - 0.03)
    for z in (F + 0.04, B - 0.04):
        w.tube('bright', [(-H, -0.085, z), (H, -0.085, z)], 0.036, 12)
    for x in np.linspace(-H + 0.2, H - 0.2, 9):
        w.tube('bright', [(x, -0.085, F + 0.04), (x, -0.085, B - 0.04)], 0.022, 8)
    # kick plates, rails and posts, lower toward the wall
    for z, tops in ((F, (0.56, 1.06)), (B, (0.42, 0.78))):
        out = -1 if z < 0 else 1
        w.box('paint' + YELLOW, -H, 0.0, z - 0.006, H, 0.16, z + 0.006, 0.002)
        for y in tops:
            w.tube('bright', [(-H, y, z), (H, y, z)], 0.021, 12)
        for x in np.linspace(-H + 0.02, H - 0.02, 7):
            w.box('bright', x - 0.019, -0.05, z - 0.019, x + 0.019, tops[1], z + 0.019, 0.003)
            me.domes(w, [(x, y, z + out * 0.019) for y in (0.05, 0.12)], 0.007, 'bright', 'z' if out > 0 else '-z')
        for k in range(6):
            a, b = np.linspace(-H + 0.02, H - 0.02, 7)[k:k + 2]
            if z < 0:
                w.tube('bright', [(a, 0.18, z), (b, tops[0], z)], 0.011, 8)
    for s in (-1, 1):
        x = s * H
        for y in (0.56, 1.06):
            w.tube('bright', [(x, y, F), (x, y, B)], 0.021, 12)
        w.box('paint' + YELLOW, x - 0.006, 0.0, F, x + 0.006, 0.16, B, 0.002)
        # the stirrup that the rope goes through, and its motor
        c = s * 2.85
        w.tube('bright', bend([(c, -0.07, F + 0.04), (c, 1.52, F + 0.04), (c, 1.52, B - 0.04), (c, -0.07, B - 0.04)], 0.10, 6), 0.028, 12)
        w.box('bright', c - 0.06, 1.46, -0.10, c + 0.06, 1.56, 0.10, 0.006)
        with w.push(move(c, 1.06, 0)):
            w.box('paint' + YELLOW, -0.13, -0.26, -0.11, 0.13, 0.20, 0.11, 0.02)
            with w.push(move(0, -0.06, -0.11) @ rot_x(-90)):
                w.lathe('paint' + YELLOW, [(0.105, 0), (0.105, 0.16), (0.095, 0.18), (0, 0.18)], 28, crease=40)
                for k in range(14):
                    with w.push(rot_y(k * 360 / 14)):
                        w.box('black', 0.100, 0.02, -0.004, 0.112, 0.15, 0.004)
            w.box('case#2a2c30', -0.10, 0.02, 0.11, 0.10, 0.17, 0.16, 0.008)
            w.lathe('bright', [(0.02, 0.20), (0.02, 0.27), (0.012, 0.28), (0.012, 0.42)], 14, crease=40)
            me.sign(w, (0, -0.06, 0.110), 0.20, 0.10, words(YELLOW, [('吊元 OK', 0.10, 0.50, '#16171a', 800), ('Rope checked', 0.64, 0.26, '#16171a', 700)]), mat='plate' + YELLOW)
        w.tube('black', sag((c - s * 0.12, 1.1, 0.10), (s * 0.55, 0.80, B - 0.02), 0.25, 20), 0.011, 8)
        # wheels that roll along the wall
        for xx in (s * 2.2,):
            w.tube('bright', [(xx, 0.42, B), (xx, 0.42, B + 0.16)], 0.016, 10)
            with w.push(move(xx, 0.42, B + 0.17) @ rot_z(90)):
                w.lathe('rubber#17181a', [(0.03, -0.05), (0.085, -0.05), (0.095, -0.03), (0.095, 0.03), (0.085, 0.05), (0.03, 0.05)], 24, crease=40)
        # a warning lamp on each corner, and one that shines on the wall
        with w.push(move(x - s * 0.03, 1.08, F)):
            w.lathe('black', [(0.035, 0), (0.035, 0.03), (0.03, 0.035)], 20, crease=40); w.lathe('bulb#ff3a10', [(0.03, 0.035), (0.032, 0.07), (0.022, 0.095), (0, 0.10)], 20, crease=60)
        with w.push(move(s * 1.15, 1.10, F + 0.02)):
            w.box('case#1c1d20', -0.15, 0.0, -0.05, 0.15, 0.20, 0.03, 0.012)
            w.box('bulb#ffe2b0', -0.13, 0.02, 0.030, 0.13, 0.18, 0.034)
    # the control box in the middle
    with w.push(move(0, 0.86, F + 0.035)):
        w.box('case#c8ccce', -0.17, -0.22, 0.0, 0.17, 0.22, 0.13, 0.010)
        for k, c in enumerate(('#2a9a48', '#d8d4c8', '#d8d4c8', '#c02418')):
            with w.push(move(-0.11 + k * 0.073, 0.08, 0.13) @ rot_x(90)):
                w.lathe('black', [(0.026, 0), (0.026, 0.006)], 20, crease=40); w.lathe('dot' + c, [(0.020, 0.004), (0.020, 0.020), (0, 0.022)], 20, crease=40)
        me.sign(w, (0, -0.10, 0.13), 0.28, 0.13, words('#e8e4d8', [('上  下  止', 0.08, 0.44, '#16171a', 800), ('Up  Down  Think first', 0.62, 0.24, '#16171a', 700)]))
    # two boards that the street can read
    for x in (-1.75, 1.75):
        me.sign(w, (x, 0.80, F - 0.024), 1.75, 0.42, words(YELLOW, [('高所作業中', 0.08, 0.50, '#16171a', 800), ('Working above you', 0.64, 0.24, '#16171a', 800)]), face='-z', mat='plate' + YELLOW, thick=0.004)
    me.sign(w, (0, 0.30, F - 0.012), 0.95, 0.24, words('#e8e4d8', [('窓の記憶も落とします', 0.14, 0.38, '#1d4f6a', 800), ('We also remove what the glass remembers', 0.62, 0.21, '#1d4f6a', 700)]), face='-z', thick=0.003)
    # buckets with soap, poles, a jacket, lunch
    for x, z, c in ((-2.25, 0.12, '#2a6a9a'), (0.55, 0.16, '#b03018'), (2.15, 0.10, '#2a6a9a')):
        with w.push(move(x, 0.005, z)):
            w.lathe('case' + c, [(0, 0.006), (0.115, 0.006), (0.120, 0), (0.150, 0.27), (0.160, 0.275), (0.160, 0.285), (0.144, 0.285), (0.138, 0.22)], 32, crease=40)
            w.lathe('foam#dfe8ea', [(0.138, 0.22), (0.10, 0.245), (0.05, 0.235), (0, 0.25)], 24, crease=80)
            w.tube('bright', [(0.152 * np.cos(q), 0.27 + 0.12 * np.sin(q), 0.02 * np.sin(q)) for q in np.linspace(0, np.pi, 15)], 0.0035, 6)
            for k in range(5):
                a, q = r.uniform(0, 6.28), r.uniform(0.02, 0.10)
                ball(w, 'foam#dfe8ea', r.uniform(0.014, 0.03), (q * np.cos(a), 0.245, q * np.sin(a)), 8, (1, 0.6, 1))
    for a, b, c in (((-2.62, 0.02, 0.26), (-2.45, 1.95, 0.37), 0.34), ((1.35, 0.02, 0.24), (1.02, 1.75, 0.38), 0.30)):
        w.tube('dot#3a8a5a', [a, b], 0.012, 10)
        d = np.array(b)
        w.box('bright', d[0] - c / 2, d[1] - 0.01, d[2] - 0.012, d[0] + c / 2, d[1] + 0.022, d[2] + 0.012, 0.004); w.box('rubber#101112', d[0] - c / 2, d[1] + 0.02, d[2] - 0.003, d[0] + c / 2, d[1] + 0.05, d[2] + 0.003)
    for k, c in enumerate(('#8a2a1c', '#1c3a5a')):
        w.box('case' + c, -0.85 + k * 0.26, 0.006, -0.10, -0.64 + k * 0.26, 0.085, 0.06, 0.012)
    w.box('case#2c2e33', -1.30, 0.006, -0.20, -1.02, 0.20, -0.10, 0.012)
    with w.push(move(-1.16, 0.10, -0.10) @ rot_x(90)):
        w.lathe('black', [(0.07, 0), (0.07, 0.005), (0.055, 0.007), (0, 0.003)], 24, crease=50)
    w.tube('bright', [(-1.04, 0.20, -0.15), (-0.86, 0.62, -0.17)], 0.003, 6)
    def jacket(p, s, t):
        over = np.where(t < 0.45, 1.06 - (0.45 - t) * 1.1, 1.06 - (t - 0.45) * 1.15)
        z = F + np.where(t < 0.45, -0.032, 0.032) * np.clip(np.abs(t - 0.45) / 0.03, 0, 1) + 0.018 * np.sin(s * 15 + t * 4) * np.clip(np.abs(t - 0.45) * 4, 0, 1)
        return np.stack([0.42 + 0.50 * s + 0.03 * np.sin(t * 7), over + 0.024 * (1 - np.clip(np.abs(t - 0.45) / 0.03, 0, 1)) + 0.02 * np.sin(s * 9) * np.abs(t - 0.45), z], 1)
    w.grid('cloth#a8481c', (0, 0, 0), (1, 0, 0), (0, 1, 0), 34, 40, bend=jacket)
    w.twin('cloth#a8481c')
    # a life line, coiled
    for k in range(5):
        w.tube('strap#c83a20', [(2.48 + 0.13 * np.cos(q), 0.62 + 0.17 * np.sin(q) - 0.01 * k, F + 0.035 + 0.012 * k) for q in np.linspace(0, 2 * np.pi, 25)], 0.0065, 6)


D = Car(fill, 511)
build = D.build


def age(s):
    import wear as a
    from wear import step
    D.age(s)
    t = a.tints(s)
    s.lay(s.of('foam'), t, 0.25)
    # soap that ran down and dried, and boots on the deck
    low = np.clip(s.of('bright', 'paint'), 0, 1)
    run = step(0.58, 0.80, s.noise(0.05, 77, stretch=(1, 0.06, 1)))
    s.lay(low * run * 0.35, (0.50, 0.50, 0.47), 0.8)
    deck = s.of('bright') * step(0.02, 0.006, np.abs(s.P[:, 1])) * step(0.3, 0.7, s.N[:, 1]) if hasattr(s, 'N') else 0
    s.lay(deck * (0.25 + 0.4 * s.noise(0.16, 78)), (0.07, 0.068, 0.062), 0.75)
