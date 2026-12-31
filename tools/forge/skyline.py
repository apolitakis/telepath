"""Towers down the street and behind, each with its own bones: slabs, fins, setbacks, belts of machines, masts, cranes."""
import math
import numpy as np
from kit import move, rot_y
from world import World

FAR = [(-34, -78, 24, 150), (30, -84, 30, 240), (-28, -120, 28, 310), (36, -132, 26, 180), (-46, -170, 40, 220), (22, -190, 34, 360),
       (-14, -250, 40, 280), (58, -230, 44, 260), (-80, -110, 36, 190), (80, -120, 40, 300), (-70, -30, 30, 130), (70, -40, 30, 170)]


def shaft(w: World, wide, deep, y0, y1, kind, k):
    """One length of a tower: glass on four sides, floors and fins that really stand out from it."""
    fl = 3.3 if kind == 'home' else 4.2
    n = max(1, round((y1 - y0) / fl))
    fl = (y1 - y0) / n
    room = 3.6 if kind == 'home' else 6.4
    for yaw, lo, d in ((0, wide, deep), (90, deep, wide), (180, wide, deep), (270, deep, wide)):
        with w.push(rot_y(yaw) @ move(-lo / 2, 0, d / 2)):
            m = max(1, round(lo / room))
            w.pane('home' if kind == 'home' else 'office', 0, y0, lo, y1, 0, (k * 23 + yaw // 9, 100 + k * 7), m, n)
            style = k % 4 if kind != 'home' else 4
            if style in (0, 4):  # floors as bands
                for f in range(n + 1):
                    h = 0.9 if style == 0 else 1.25
                    w.box('-dark' if style == 0 else '-far', 0, y0 + f * fl - 0.1, -0.1, lo, y0 + f * fl + h, 0.35, 0, 'd')
            if style == 1:  # fins
                for x in np.linspace(0, lo, m * 3 + 1):
                    w.box('-dark', x - 0.12, y0, -0.1, x + 0.12, y1, 0.7, 0, 'd')
                for f in range(0, n + 1, 3):
                    w.box('-dark', 0, y0 + f * fl, -0.1, lo, y0 + f * fl + 0.5, 0.3, 0)
            if style == 2:  # a frame of big squares
                for x in np.linspace(0, lo, m + 1):
                    w.box('-far', x - 0.4, y0, -0.1, x + 0.4, y1, 0.8, 0, 'd')
                for f in range(0, n + 1, 1):
                    w.box('-far', 0, y0 + f * fl - 0.35, -0.1, lo, y0 + f * fl + 0.35, 0.6, 0)
            if style == 3:  # braces
                for x in np.linspace(0, lo, m * 2 + 1):
                    w.box('-dark', x - 0.07, y0, -0.1, x + 0.07, y1, 0.2, 0, 'd')
                for f in range(0, n + 1):
                    w.box('-dark', 0, y0 + f * fl, -0.1, lo, y0 + f * fl + 0.45, 0.16, 0)
                s = lo
                for j in range(int((y1 - y0) / s)):
                    a, b = (0.3, lo - 0.3) if j % 2 else (lo - 0.3, 0.3)
                    w.beam('-far', (a, y0 + j * s, 0.5), (b, y0 + (j + 1) * s, 0.5), 1.0, 0.8, up=(0, 0, 1))
            if kind == 'home':
                for x in np.linspace(0, lo, m + 1):
                    w.box('-far', x - 0.5, y0, -0.1, x + 0.5, y1, 0.5, 0, 'd')
                for x in np.linspace(lo / m / 2, lo - lo / m / 2, m):
                    if (int(x * 7) + k) % 3 == 0:
                        w.box('-far', x - 0.9, y0, -0.1, x + 0.1, y1, 1.0, 0, 'd')
    w.quad('-dark', (-wide / 2, y1, deep / 2), (wide / 2, y1, deep / 2), (wide / 2, y1, -deep / 2), (-wide / 2, y1, -deep / 2))
    w.box('-dark', -wide / 2 - 0.1, y1, -deep / 2 - 0.1, wide / 2 + 0.1, y1 + 1.6, deep / 2 + 0.1, 0, 'd')


def mast(w: World, x, y, z, h, lamp=True):
    w.tube('-dark', [(x, y, z), (x, y + h * 0.45, z), (x, y + h, z)], [0.9, 0.55, 0.15], 6)
    if lamp:
        w.box('-beacon', x - 0.55, y + h, z - 0.55, x + 0.55, y + h + 1.1, z + 0.55)


def crane(w: World, x, y, z, yaw):
    """A window-cleaning crane folded on the roof edge."""
    with w.push(move(x, y, z) @ rot_y(yaw)):
        w.box('-dark', -1.2, 0, -1.2, 1.2, 3.2, 1.2, 0)
        w.beam('-dark', (0, 3, 0), (0, 6.5, 9), 0.6, 0.7)
        w.tube('-dark', [(0, 6.4, 9), (0, -6, 9)], 0.05, 4)
        w.box('-dark', -2, -7.2, 8.6, 2, -6, 9.4, 0)


def build(w: World):
    for k, (x, z, wide, high) in enumerate(FAR):
        with w.push(move(x, 0, z) @ rot_y([0, 0, 6, 0, -8, 0, 10, 0, 0, 12, 0, 0][k])):
            kind = 'home' if k in (0, 8, 10) else 'office'
            if k in (1, 5, 9):  # stepped back twice
                shaft(w, wide, wide, 0, high * 0.55, kind, k)
                shaft(w, wide * 0.8, wide * 0.8, high * 0.55, high * 0.82, kind, k + 13)
                shaft(w, wide * 0.55, wide * 0.6, high * 0.82, high, kind, k + 26)
                w.box('-glow#ffdca8*2.2' if k == 5 else '-glow#cfe4ff*2.2', -wide * 0.28, high * 0.985, -wide * 0.305, wide * 0.28, high * 0.99, wide * 0.305)
            elif k in (2, 6):  # two slabs, one taller
                with w.push(move(-wide * 0.2, 0, 0)):
                    shaft(w, wide * 0.6, wide, 0, high, kind, k)
                with w.push(move(wide * 0.3, 0, 0)):
                    shaft(w, wide * 0.4, wide * 0.8, 0, high * 0.86, kind, k + 14)
            else:
                shaft(w, wide, wide, 0, high, kind, k)
                w.box('-dark', -wide * 0.3, high, -wide * 0.3, wide * 0.3, high + 6, wide * 0.3, 0, 'd')
            t = high + (0 if k in (1, 5, 9, 2, 6) else 6)
            mast(w, -wide * 0.1, t, 0, 14 + (k * 7) % 25)
            if k % 2:
                mast(w, wide * 0.12, t, 2, 9 + (k * 5) % 12)
            if k % 3 == 0:
                crane(w, wide * 0.3, high + 1.6, wide * 0.3, 20)
            for a in (-1, 1):
                w.box('-beacon', a * wide * 0.49 - 0.3, high * 0.5, wide * 0.5 + 0.7, a * wide * 0.49 + 0.3, high * 0.5 + 0.6, wide * 0.5 + 1.3)
    # The street goes on past the rail line, and behind you: older blocks shoulder to shoulder.
    r = np.random.default_rng(5)
    for side in (-1, 1):
        for z0, z1 in ((-130, -48), (16, 80)):
            z, j = z0, 0
            while z < z1 - 8:
                d, h = r.uniform(11, 19), r.uniform(18, 52)
                d = min(d, z1 - z)
                with w.push(move(side * 17, 0, z + d / 2) @ rot_y(-90 * side)):
                    shaft(w, d - 0.4, 15.5, 5, h, 'home', 40 + int(z) % 17 + j)
                    w.box('-far', -d / 2 + 0.2, 0, -7.7, d / 2 - 0.2, 5, 7.8, 0, 'd')
                    for q in np.arange(-d / 2 + 1.5, d / 2 - 2, 3.4):
                        if r.random() < 0.45:
                            c = ['ffdfae', 'dff1ff', 'fff2d6', 'ffb36b'][int(r.integers(4))]
                            w.box(f'-glow#{c}*{r.uniform(1.2, 3):.1f}', q, 0.4, 7.79, q + 2.6, 2.9, 7.81)
                        if r.random() < 0.3:
                            c = ['ff4a3a', '3affc8', 'ffc23a', '4a8cff', 'ff5ab0'][int(r.integers(5))]
                            y = r.uniform(3.4, 12)
                            w.box(f'-glow#{c}*{r.uniform(2, 5):.1f}', q, y, 7.9, q + 0.35, y + r.uniform(1.5, 5), 9.1)
                z += d
                j += 1
    for x, z, wide, h in ((0, 96, 40, 120), (-34, 70, 30, 170), (38, 78, 34, 210)):
        with w.push(move(x, 0, z)):
            shaft(w, wide, 26, 0, h, 'office' if x else 'home', int(abs(x)) % 11 + 60)
            mast(w, 0, h, 0, 16)
