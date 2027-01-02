"""The food court over the mall: what stands on its counters, and food of wax that never goes bad. See art/props/court.md."""
import numpy as np
import stall as m_
from carriage import words
from kit import ball, bend, move, rot_x, rot_y, rot_z, rounded
from mall import print_rows
from till import SCALE as OTHERS, T, W, Till

SCALE = OTHERS | {'glaze': 0.9, 'wax': 1.1}
BEVEL, NEAR, FAR, GLOW = 0.002, 0.04, 0.20, 2.2


# --- Food of wax. Each stands at the origin ---

def bowl(w, tone='#a81a14', r=0.090, h=0.072, fill='#b06a2a', empty=False):
    w.lathe('glaze' + tone, m_.soft([(0.036, 0), (0.038, 0.010), (r * 0.80, h * 0.48), (r, h)], 2), 40, crease=70); w.lathe('glaze#e9e4d6', m_.soft([(r, h), (r - 0.004, h), (r * 0.76, h * 0.48), (0.034, 0.014), (0, 0.012)], 2), 40, crease=70)
    if not empty:
        w.lathe('wax' + fill, [(r * 0.90, h * 0.80), (0, h * 0.82)], 36)


def noodles(w, rng, r=0.072, y=0.062, tone='#e8c878', n=34):
    for k in range(n):
        a, b = rng.uniform(0, 6.28), rng.uniform(0.3, 1.0) * r
        t = np.linspace(0, 2.4, 9)
        w.tube('wax' + tone, [(b * np.cos(a + q) * (1 - 0.15 * np.sin(q * 3)), y + 0.006 * np.sin(q * 2.2 + a) + 0.004, b * np.sin(a + q) * 0.95) for q in t], 0.0026, 5, caps=False)


def ramen(w, rng, tone='#a81a14'):
    bowl(w, tone); noodles(w, rng)
    for s, x in ((1, -0.030), (1, -0.008)):
        with w.push(move(x, 0.070, 0.036) @ rot_x(18)):
            w.lathe('wax#a86a4a', [(0.030, 0), (0.030, 0.006), (0.010, 0.007), (0, 0.006)], 22, crease=50); w.lathe('wax#d8a890', [(0.031, 0.001), (0.031, 0.005)], 22)
    with w.push(move(0.040, 0.066, 0.020)):
        ball(w, 'wax#f4efe6', 0.022, (0, 0, 0), 16, (1, 0.7, 1.25)); w.lathe('wax#f0a020', [(0.012, 0.0145), (0.008, 0.0175), (0, 0.018)], 16)
    w.box('wax#10201a', -0.010, 0.050, -0.082, 0.052, 0.125, -0.079, 0.001)
    for k in range(18):
        with w.push(move(rng.uniform(-0.035, 0.03), 0.072, rng.uniform(-0.045, 0.005)) @ rot_x(rng.uniform(-30, 30))):
            w.lathe('wax#4a9a3a', [(0.0055, 0), (0.0055, 0.003), (0.003, 0.003)], 8, crease=30)
    with w.push(move(-0.045, 0.074, -0.020)):
        w.lathe('wax#f8f4f0', [(0.017, 0), (0.017, 0.004), (0, 0.004)], 18, crease=40); w.lathe('wax#f080a0', [(0.008, 0.0042), (0, 0.0046)], 12)


def plate(w, r=0.115, tone='#f0ece2', oval=1.0):
    from kit import scale
    with w.push(scale(1, 1, oval)):
        w.lathe('glaze' + tone, m_.soft([(0, 0), (r * 0.55, 0), (r * 0.62, 0.006), (r, 0.020)], 2) + m_.soft([(r, 0.022), (r * 0.64, 0.010), (0, 0.008)], 2), 44, crease=60)


def curry(w, rng):
    plate(w, 0.125, '#e8ece8', 0.78)
    for k in range(90):
        a, b = rng.uniform(0, 6.28), 0.046 * np.sqrt(rng.uniform())
        ball(w, 'wax#f6f2ea', 0.0052, (-0.045 + b * np.cos(a), 0.012 + 0.030 * (1 - (b / 0.05) ** 2), b * np.sin(a)), 6, (1.5, 0.8, 0.8))
    ball(w, 'wax#6a3412', 0.058, (0.040, 0.010, 0), 26, (1.05, 0.26, 1.05))
    for k in range(7):
        ball(w, 'wax' + ('#e08020', '#d8b050', '#5a2a10')[k % 3], 0.011, (0.040 + 0.034 * np.cos(k * 2.4), 0.022, 0.034 * np.sin(k * 2.4)), 7, (1.1, 0.8, 1))
    for k in range(5):
        with w.push(move(-0.055 + k * 0.021, 0.036, 0.012) @ rot_z(-14) @ rot_y(6)):
            w.box('wax#c88a34', -0.009, -0.006, -0.040, 0.009, 0.010, 0.040, 0.004)


def spaghetti(w, rng):
    """The fork hangs over the plate and holds the noodles up. Every window of wax food has one."""
    plate(w, 0.12)
    noodles(w, rng, 0.066, 0.016, '#e8c070', 30); noodles(w, rng, 0.045, 0.026, '#e8c070', 20)
    ball(w, 'wax#b02a14', 0.040, (0, 0.028, 0), 20, (1.05, 0.34, 1))
    for k in range(13):
        q = k * 2.4; r = 0.011 * np.sqrt(k / 13)
        w.tube('wax#e8c070', [(r * 1.8 * np.cos(q), 0.03, r * 1.8 * np.sin(q)), (r * np.cos(q + 1), 0.09, r * np.sin(q + 1)), (r * 0.8 * np.cos(q + 2), 0.155, r * 0.8 * np.sin(q + 2))], 0.0026, 5)
    with w.push(move(0, 0.160, 0) @ rot_x(6)):
        for k in range(4):
            w.beam('bright', (-0.009 + k * 0.006, -0.028, 0), (-0.009 + k * 0.006, 0.016, 0), 0.0022, 0.0022)
        w.box('bright', -0.0115, 0.014, -0.0012, 0.0115, 0.026, 0.0012, 0.001); w.beam('bright', (0, 0.024, 0), (0, 0.125, 0.004), 0.007, 0.0022, 0.001)


def soda(w, tone='#2ab04a', ice=True):
    w.lathe('lens' + tone, m_.soft([(0.020, 0.0), (0.022, 0.006), (0.030, 0.05), (0.036, 0.125)], 2), 30, crease=60); w.lathe('glaze#e8f0f0', [(0.030, 0), (0.030, 0.003), (0.020, 0.005)], 26, crease=40); w.lathe('glaze#e8f0f0', [(0.0365, 0.124), (0.0365, 0.138), (0.034, 0.138), (0.034, 0.126), (0, 0.126)], 30, crease=40)
    if ice:
        ball(w, 'wax#f8f0dc', 0.027, (0, 0.142, 0), 20); ball(w, 'wax#c8142a', 0.0095, (0.008, 0.170, -0.006), 14); w.tube('wax#3a5a20', [(0.008, 0.178, -0.006), (0.014, 0.200, -0.002)], 0.001, 5)
    w.tube('dot#f0ece0', [(-0.016, 0.06, 0.008), (-0.030, 0.215, 0.014)], 0.0032, 8)


def pancakes(w, n=3):
    plate(w, 0.110)
    for k in range(n):
        with w.push(move(0.002 * (k % 2), 0.010 + k * 0.024, -0.002 * k)):
            w.lathe('wax#e8c888', m_.soft([(0.066, 0.001), (0.074, 0.011), (0.066, 0.022)], 2), 36, crease=70); w.lathe('wax#a8622a', [(0.067, 0.0215), (0.060, 0.0235), (0, 0.0235)], 36, crease=70)
    y = 0.011 + n * 0.024
    w.box('wax#f8dc78', -0.015, y, -0.013, 0.015, y + 0.012, 0.015, 0.003)
    for k in range(5):
        q = k * 1.25 + 0.4
        w.tube('lens#a85a10', [(0.03 * np.cos(q), y, 0.03 * np.sin(q)), (0.069 * np.cos(q), y - 0.004, 0.069 * np.sin(q)), (0.0755 * np.cos(q), y - 0.020 - 0.008 * (k % 3), 0.0755 * np.sin(q))], 0.0040, 7)


def parfait(w, tone='#e890a8'):
    w.lathe('glaze#e8f0f0', [(0.032, 0), (0.030, 0.004), (0.006, 0.010), (0.006, 0.026)], 26, crease=50)
    y = 0.026
    for k, c in enumerate(('#6a3a20', '#f8f0e0', tone, '#f8f0e0', '#d8a050', tone)):
        r0, r1 = 0.016 + 0.0042 * k, 0.016 + 0.0042 * (k + 1)
        w.lathe('lens' + c if k in (2, 5) else 'wax' + c, [(r0, y), (r1, y + 0.020)], 28); y += 0.020
    for k in range(4):
        w.lathe('wax#fbf6ec', m_.soft([(0.040 - k * 0.009, y + k * 0.014), (0.043 - k * 0.009, y + 0.008 + k * 0.014), (0.030 - k * 0.008, y + 0.016 + k * 0.014)], 2), 24, crease=70)
    ball(w, 'wax#c8142a', 0.011, (0, y + 0.066, 0), 14); w.box('wax#c88a4a', 0.020, y - 0.01, -0.004, 0.026, y + 0.075, 0.018, 0.001)


def omelet(w):
    plate(w, 0.125, '#f0ece2', 0.80); ball(w, 'wax#f0c030', 0.064, (0, 0.030, 0), 30, (1.25, 0.56, 0.75))
    w.tube('lens#a81408', [(-0.055 + k * 0.012, 0.064 - 0.9 * (abs(-0.055 + k * 0.012)) ** 1.6, 0.020 * (1 if k % 2 else -1)) for k in range(10)], 0.0042, 8)
    w.tube('wood#c8a070', [(0.01, 0.06, 0), (0.01, 0.135, 0)], 0.0011, 5); w.box('dot#c8281c', 0.011, 0.108, -0.0005, 0.050, 0.134, 0.0005)


class Court(Till):
    def case(self, w, x0, x1, high, rows):
        """A glass case on the counter with wax food in it. rows: for every shelf a list of what stands there, by functions. The glass is in panes()."""
        z0, z1 = -0.33, 0.02
        w.box('bright', x0, T, z0, x1, T + 0.030, z1, 0.003); w.box('bright', x0, T + high - 0.035, z0, x1, T + high, z1, 0.003); w.box('bright', x0, T + 0.03, z1 - 0.008, x1, T + high - 0.035, z1, 0.001)
        for x in (x0 + 0.009, x1 - 0.009):
            for z in (z0 + 0.009, z1 - 0.012):
                w.box('bright', x - 0.009, T + 0.03, z - 0.009, x + 0.009, T + high - 0.035, z + 0.009, 0.002)
        w.tube('tube', [(x0 + 0.04, T + high - 0.045, z0 + 0.045), (x1 - 0.04, T + high - 0.045, z0 + 0.045)], 0.008, 10)
        for k in range(3):
            self.lamps.append(np.array([x0 + (k + 0.5) * (x1 - x0) / 3, T + high - 0.07, z0 + 0.08]))
        for r, things in enumerate(rows):
            y = T + 0.030 + r * (high - 0.06) / len(rows)
            a = z0 + 0.03 + 0.10 * r
            if r:
                w.box('bright', x0 + 0.02, y - 0.006, a - 0.01, x1 - 0.02, y, z1 - 0.010, 0.001)
            step = (x1 - x0 - 0.08) / len(things)
            for i, (make, big, small) in enumerate(things):
                x = x1 - 0.04 - (i + 0.5) * step
                with w.push(move(x, y, (a + z1) / 2 + 0.015) @ rot_x(0) @ rot_y(180)):
                    make(w)
                m_.card(w, x, y + 0.004, a + 0.008, big, small, wide=min(0.15, step * 0.8), tall=0.042, stem=0.0, lean=0, turn=180)

    def pagers(self, w, x, z):
        """They buzz when the food is ready. One is missing, and somebody still waits."""
        with w.push(move(x, T, z)):
            w.box('black', -0.17, 0, -0.06, 0.17, 0.030, 0.06, 0.005)
            for k in range(6):
                if k != 4:
                    with w.push(move(-0.135 + k * 0.054, 0.022, 0.0) @ rot_x(-16)):
                        w.extrude('dot#2a2c32', rounded(0.046, 0.088, 0.014, 5, 0, 0.044), -0.009, 0.009, 0.003); self.light(w, (0, 0.070, -0.010), '#ff3020' if k == 1 else '#3a1210', 0.0040)
                        self.sign(w, (0, 0.040, -0.0092), 0.030, 0.026, words('#e8e2d0', [(str(k + 1), 0.1, 0.8, '#16171a', 800)]), face='-z', mat='plate#e8e2d0')

    def trays(self, w, x, z, n, tone='#8a2a1c', y=T):
        for k in range(n):
            with w.push(move(x + float(self.rng.normal(0, 0.003)), y + k * 0.0085, z + float(self.rng.normal(0, 0.003)))):
                if k in (0, n - 1):
                    m_.tray(w, 'dot' + tone, -0.19, 0.19, -0.14, 0.14, high=0.018, thick=0.005)
                else:
                    w.box('dot' + tone, -0.19, 0.010, -0.14, 0.19, 0.018, 0.14, 0.002)

    def frame(self, w, tone, high=2.62, deep=0.50):
        """What stands behind the counter: a wall of steel, its workbench, and the lit boards over it. Front at -z."""
        w.box('panel', -W, 0, deep / 2 - 0.02, W, high, deep / 2, 0.002)
        for s in (-1, 1):
            w.box('paint' + tone, s * W - (0.03 if s > 0 else 0), 0, -deep / 2, s * W + (0 if s > 0 else 0.03), high, deep / 2, 0.003)
        w.box('black', -W + 0.03, 0, -deep / 2 + 0.05, W - 0.03, 0.08, deep / 2 - 0.02)
        w.box('inox', -W + 0.03, 0.08, -deep / 2 + 0.01, W - 0.03, 0.86, deep / 2 - 0.02, 0.003); w.box('bright', -W + 0.03, 0.86, -deep / 2 - 0.02, W - 0.03, 0.90, deep / 2 - 0.02, 0.004)
        for k in range(6):
            x = -W + 0.05 + k * 0.4835
            w.box('bright', x, 0.10, -deep / 2 + 0.002, x + 0.465, 0.84, -deep / 2 + 0.012, 0.003); w.tube('pipe', [(x + 0.12, 0.78, -deep / 2 - 0.022), (x + 0.345, 0.78, -deep / 2 - 0.022)], 0.006, 8)
        w.box('paint' + tone, -W, high - 0.52, -deep / 2 - 0.10, W, high, -deep / 2 + 0.06, 0.006); w.box('bright', -W, high - 0.535, -deep / 2 - 0.104, W, high - 0.520, -deep / 2 + 0.06, 0.002)
        w.tube('tube', [(-W + 0.12, high - 0.548, -deep / 2 + 0.02), (W - 0.12, high - 0.548, -deep / 2 + 0.02)], 0.011, 10)
        for k in range(5):
            self.lamps.append(np.array([-1.2 + k * 0.6, high - 0.60, -deep / 2 + 0.02]))


def menu(head, en, rows, ground, ink, hot):
    """One lit board: a dish as a picture, names in both languages, prices."""
    def draw(d, w, h):
        from type import write
        d.rectangle((0, 0, w, h), ground)
        write(d, head, w * 0.05, h * 0.05, int(h * 0.17), hot, weight=800); write(d, en, w * 0.05, h * 0.25, int(h * 0.075), ink, weight=700)
        for k, (jp, e, yen) in enumerate(rows):
            y = h * (0.37 + k * 0.60 / len(rows)); s = 0.60 / len(rows)
            d.line((w * 0.05, y - h * 0.012, w * 0.95, y - h * 0.012), ink, 2)
            write(d, jp, w * 0.05, y, int(h * s * 0.50), ink, weight=700); write(d, e, w * 0.05, y + h * s * 0.56, int(h * s * 0.28), ink, weight=500)
            write(d, yen, w * 0.74, y + h * s * 0.08, int(h * s * 0.50), hot, weight=800)
    return draw


# --- Its tables ---

Y = 0.72


def table(me, w, seat, top='#d8cdb8', edge='#6a3a1a'):
    w.box('black', -0.30, 0, -0.045, 0.30, 0.022, 0.045, 0.006); w.box('black', -0.045, 0, -0.30, 0.045, 0.022, 0.30, 0.006)
    w.tube('black', [(0, 0.02, 0), (0, Y - 0.05, 0)], 0.040, 20); w.box('black', -0.26, Y - 0.05, -0.05, 0.26, Y - 0.032, 0.05, 0.003); w.box('black', -0.05, Y - 0.05, -0.26, 0.05, Y - 0.032, 0.26, 0.003)
    with w.push(rot_x(-90)):
        w.extrude('wood' + edge, rounded(0.86, 0.86, 0.09, 8), Y - 0.032, Y - 0.001, 0.006); w.extrude('plaster' + top, rounded(0.844, 0.844, 0.084, 8), Y - 0.003, Y, 0.001)
    for k in range(4):
        with w.push(rot_y(45 + 90 * k)):
            w.tube('black', bend([(0.03, 0.16, 0), (0.44, 0.16, 0), (0.60, 0.20, 0), (0.60, 0.42, 0)], 0.07, 5), 0.021, 12)
            with w.push(move(0.60, 0.42, 0)):
                w.lathe('black', [(0.08, 0), (0.08, 0.008), (0, 0.008)], 24, crease=40); w.lathe('lacquer' + seat, m_.soft([(0.10, 0.008), (0.165, 0.010), (0.172, 0.026), (0.150, 0.034), (0.07, 0.026), (0, 0.024)], 2), 40, crease=70)


def number(me, w, n, x, z, turn=0):
    with w.push(move(x, Y, z) @ rot_y(turn)):
        w.box('bright', -0.030, 0, -0.022, 0.030, 0.008, 0.022, 0.002)
        for s in ('-z', '+z'):
            me.sign(w, (0, 0.062, -0.001 if s == '-z' else 0.001), 0.072, 0.105, words('#e8c81c', [(str(n), 0.08, 0.60, '#16171a', 800), ('番 No.', 0.74, 0.16, '#16171a', 700)]), face=s, mat='plate#e8c81c', thick=0.0015)
