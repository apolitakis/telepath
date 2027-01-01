"""The signs: bent tubes on sheet metal, boxes of acrylic with tubes inside, one screen as large as a house, small ones all over."""
import json
import math
import numpy as np
from kit import bend, move, rounded, rot_x, rot_y, rot_z, sag, smooth
from type import outline, strokes
from world import World

PRINTS = json.load(open('out/forge/tiles/prints.json'))


def sheet(w: World, mat, name, x0, y0, x1, y1, z, part=(0, 0, 1, 1)):
    """A print stretched over a rectangle that faces +z."""
    a, b, c, d = PRINTS[name]
    u0, v0, u1, v1 = a + (c - a) * part[0], b + (d - b) * part[1], a + (c - a) * part[2], b + (d - b) * part[3]
    w.quad(mat, (x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), uv=[(u0, v0), (u1, v0), (u1, v1), (u0, v1)])


def neon(w: World, lines, color, r=0.0075, power=16, z=0.05, feet=True, seed=0):
    """Glass tubes along lines (x, y). Ends turn back to the wall and are painted black, glass posts hold the middle."""
    for l in lines:
        l = np.asarray(l, float)
        closed = np.linalg.norm(l[0] - l[-1]) < 0.03
        p = np.c_[l, np.full(len(l), z)]
        if closed and len(l) > 6:
            p = p[1:-1]
        m = f'-neon#{color}*{power}'
        w.tube(m, p, r, 7, caps=False)
        for e, q in ((0, 1), (-1, -2)):
            d = p[e] - p[q]
            d /= max(np.linalg.norm(d), 1e-6)
            w.tube('-rubber', bend([p[e] - d * 0.012, p[e] + d * 0.012, p[e] + d * 0.014 - (0, 0, z)], 0.01, 3), r * 1.12, 7, caps=False)
        if feet:
            run = np.linalg.norm(np.diff(p, axis=0), axis=1).sum()
            for t in np.arange(0.25, run, 0.45) / run:
                q = p[int(t * (len(p) - 1))]
                w.tube('-pane', [q - (0, 0, z), q - (0, 0, r)], 0.004, 5, caps=False)


def place(lines, x, y, size):
    return [np.asarray(l) * size + (x - size / 2, y - size / 2) for l in lines]


def bracket(w, x, y, z0, z1):
    """Two angle irons and a stay from the wall."""
    w.beam('-steel', (x, y, z0), (x, y, z1), 0.05, 0.05)
    w.tube('-steel', [(x, y + 0.9, z0), (x, y + 0.03, z1 - 0.1)], 0.009, 6)


def noodle(w: World):
    """Over the bar: letters a meter high in red, each with a white heart, and a bowl that steams."""
    with w.push(move(-8.2, 4.6, -7) @ rot_y(90)):
        W, H = 6.4, 1.3
        w.box('paint#23262a', -W / 2, -H / 2, -0.16, W / 2, H / 2, 0, 0.01)
        w.box('-steel', -W / 2 - 0.03, H / 2 - 0.02, -0.18, W / 2 + 0.03, H / 2 + 0.03, 0.07, 0.004)
        w.box('-steel', -W / 2 - 0.03, -H / 2 - 0.03, -0.18, W / 2 + 0.03, -H / 2 + 0.02, 0.07, 0.004)
        for i, c in enumerate('夜光麺処'):
            x = -1.55 + i * 1.12
            neon(w, place(outline(c, 800, 0.004), x, 0, 1.12), 'ff1f4a', 0.0085, 22)
            neon(w, place(strokes(c), x, 0, 1.12), 'ffd9c2', 0.006, 9, 0.065)
        # the bowl
        bx, by = -2.62, -0.1
        a = np.linspace(math.pi, 2 * math.pi, 26)
        neon(w, [np.stack([bx + 0.42 * np.cos(a), by + 0.36 * np.sin(a)], 1), [(bx - 0.48, by + 0.02), (bx + 0.48, by + 0.02)],
                 [(bx - 0.16, by - 0.42), (bx + 0.16, by - 0.42)]], 'ffb02a', 0.0085, 18)
        t = np.linspace(0, 1, 16)
        neon(w, [np.stack([bx + dx + 0.045 * np.sin(t * 7 + dx * 9), by + 0.12 + 0.38 * t], 1) for dx in (-0.22, 0, 0.22)], 'd8f6ff', 0.0065, 12)
        neon(w, [[(bx + 0.1, by + 0.06), (bx + 0.62, by + 0.44)], [(bx + 0.16, by + 0.03), (bx + 0.66, by + 0.36)]], 'ffb02a', 0.006, 14)
        neon(w, [rounded(W - 0.16, H - 0.14, 0.08, 4)[::1].tolist() + [rounded(W - 0.16, H - 0.14, 0.08, 4)[0].tolist()]], 'ff1f4a', 0.0065, 13, 0.04)
        for x in (-2.6, 0, 2.6):
            w.beam('-steel', (x, H / 2 - 0.1, -0.16), (x, H / 2 - 0.1, -0.85), 0.05, 0.05)
            w.tube('-steel', [(x, H / 2 + 0.75, -0.8), (x, H / 2 + 0.02, -0.1)], 0.01, 6)
        for x in (-2.9, 1.2):
            w.box('-steel', x, -0.1, -0.36, x + 0.3, 0.12, -0.16, 0.006)
            w.tube('-rubber', sag((x + 0.15, -0.1, -0.3), (x + 0.6, -0.2, -0.8), 0.15, 8), 0.007, 5)


def upright(w: World, at, size, name, color, linear, power, tubes, strength):
    """A box of acrylic on a steel frame, a print on both faces, tubes round its edge, held by the wall."""
    W, H = size
    with w.push(move(*at)):
        w.box('-paint#3a3c40', -W / 2, -H / 2, -0.17, W / 2, H / 2, 0.17, 0.01, 'sn')
        for yaw in (0, 180):
            with w.push(rot_y(yaw)):
                for q in ((-W / 2, -H / 2, W / 2, -H / 2 + 0.05), (-W / 2, H / 2 - 0.05, W / 2, H / 2), (-W / 2, -H / 2, -W / 2 + 0.05, H / 2), (W / 2 - 0.05, -H / 2, W / 2, H / 2)):
                    w.box('-paint#3a3c40', q[0], q[1], 0.15, q[2], q[3], 0.185, 0.006)
                n = max(1, round(H / 2.3))
                for k in range(n):
                    a, b = k / n, (k + 1) / n
                    sheet(w, f'-lit*{strength}', name, -W / 2 + 0.05, -H / 2 + 0.05 + (H - 0.1) * a, W / 2 - 0.05, -H / 2 + 0.05 + (H - 0.1) * b - 0.006, 0.165, (0, a, 1, b))
                r = rounded(W - 0.03, H - 0.03, 0.05, 3)
                neon(w, [np.concatenate([r, r[:1]])], tubes, 0.008, 18, 0.05 + 0.17, False)
                w.lamp(0, 0, 0.3, W * 0.9, H * 0.95, linear, power)
        for y in np.linspace(-H / 2 + 0.5, H / 2 - 0.3, 4):
            w.beam('-steel', (-W / 2, y, 0), (-9 - at[0], y, 0), 0.06, 0.06)
            w.beam('-steel', (-W / 2, y, 0), (-9 - at[0], y + 0.6, -0.5), 0.02, 0.02)


def small(w: World, x, y, z, yaw, wide, high, name, strength, deep=0.14, part=(0, 0, 1, 1), lamp=None):
    with w.push(move(x, y, z) @ rot_y(yaw)):
        w.box('-paint#4a4c4e', -wide / 2, -high / 2, -deep, wide / 2, high / 2, 0, 0.006)
        sheet(w, f'-lit*{strength}' if strength else '-print', name, -wide / 2 + 0.025, -high / 2 + 0.025, wide / 2 - 0.025, high / 2 - 0.025, 0.002, part)
        if lamp:
            w.lamp(0, 0, 0.1, wide * 0.95, high * 0.9, lamp[0], lamp[1])


def screen(w: World):
    """Twelve meters by seven of light, hung on the tower: a frame of boxes, a gap of dark between the panels."""
    with w.push(move(8.7, 13, -8) @ rot_y(-90)):
        W, H = 12, 7
        w.box('-dark', -W / 2 - 0.25, -H / 2 - 0.25, -0.3, W / 2 + 0.25, H / 2 + 0.25, -0.06, 0.02)
        for q in ((-W / 2 - 0.25, -H / 2 - 0.25, W / 2 + 0.25, -H / 2), (-W / 2 - 0.25, H / 2, W / 2 + 0.25, H / 2 + 0.25), (-W / 2 - 0.25, -H / 2, -W / 2, H / 2), (W / 2, -H / 2, W / 2 + 0.25, H / 2)):
            w.box('-dark', q[0], q[1], -0.3, q[2], q[3], 0.12, 0.02)
        w.quad('-screen', (-W / 2, -H / 2, 0), (W / 2, -H / 2, 0), (W / 2, H / 2, 0), (-W / 2, H / 2, 0), uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
        w.lamp(0, 0, 0.25, W * 0.96, H * 0.96, (0.45, 0.31, 0.39), 2600)
        # a gangway under it, with a rail
        w.box('-steel', -W / 2, -H / 2 - 0.65, -0.3, W / 2, -H / 2 - 0.6, 0.7, 0)
        for x in np.linspace(-W / 2, W / 2, 13):
            w.tube('-steel', [(x, -H / 2 - 0.6, 0.68), (x, -H / 2 + 0.35, 0.68)], 0.018, 5)
        for y in (0.05, 0.5, 0.95):
            w.tube('-steel', [(-W / 2, -H / 2 - 0.6 + y, 0.68), (W / 2, -H / 2 - 0.6 + y, 0.68)], 0.016, 5)


def build(w: World):
    noodle(w)
    upright(w, (-7.4, 9.5, -14), (1.4, 7), 'pharmacy', '23e0ff', (0.05, 0.75, 1.0), 260, '35e6ff', 2.6)
    upright(w, (-7.6, 17, -20), (1.6, 9), 'hotel', 'ffa21f', (1.0, 0.36, 0.05), 300, 'ff9a1f', 3.2)
    screen(w)
    with w.push(move(0, 7.6, -38.6)):
        w.box('-dark', -4.5, -0.5, -0.4, 4.5, 0.5, -0.02, 0.02)
        sheet(w, '-lit*4', 'railway', -4.42, -0.44, 4.42, 0.44, 0)
        neon(w, [[(-4.5, y), (4.5, y)] for y in (-0.56, 0.56)], '2bff93', 0.012, 24, 0.02, False)
        w.lamp(0, 0, 0.15, 9, 1, (0.08, 1.0, 0.38), 420)
        for x in (-3.6, 3.6):
            w.beam('-steel', (x, 0.5, -0.2), (x, 1.2, -0.45), 0.08, 0.08)
    small(w, 8.6, 3.2 + 0.25, -22, -90, 2.4, 0.8, 'parking', 3.4, 0.2, lamp=((1, 0.72, 0.1), 60))
    # boards of the shops that are shut, and one that isn't
    small(w, -8.9, 3.72, 8.3, 90, 2.7, 0.5, 'closed', 0)
    small(w, -8.9, 3.72, 5.0, 90, 2.7, 0.5, 'tailor', 0)
    small(w, -8.86, 3.72, -18.3, 90, 2.7, 0.6, 'arcade', 3.2, lamp=((0.2, 0.75, 1), 26))
    # curtains and menus belong to the bar, bills to the wall
    with w.push(move(-9, 0, 10) @ rot_y(90)):
        for name, x, y, wide, tip in (('clinic', 9.42, 1.55, 0.40, 1.2), ('concert', 9.03, 1.38, 0.40, -1.4), ('lost', 9.08, 0.80, 0.30, 2.4), ('rent', 9.50, 1.05, 0.30, -0.6), ('camera', 7.16, 2.68, 0.24, 0),
                                      ('concert', 13.4 - 0.62, 1.5, 0.36, 2), ('rent', 6.67, 1.5, 0.3, -2), ('clinic', 23.2, 1.6, 0.4, 1)):
            a, b, c, d = PRINTS[name]
            high = wide * {'clinic': 600 / 430, 'concert': 600 / 430, 'lost': 600 / 430, 'rent': 520 / 420, 'camera': 1}[name]
            with w.push(move(x, y, 0.0045 if x not in (6.67, 23.2) else 0.056) @ rot_z(tip)):
                k = w.between(0, 9)

                def curl(p, s, t):
                    p = p.copy()
                    corner = np.clip(s + (1 - t) - 1.45, 0, 1) if int(k) % 2 else np.clip((1 - s) + t - 1.5, 0, 1)
                    p[:, 2] += 0.0006 + np.sin(s * 9 + k) * np.sin(t * 7 + k) * 0.0008 + corner ** 2 * 0.28
                    return p
                w.grid('-print', (-wide / 2, 0, 0), (wide / 2, 0, 0), (-wide / 2, high, 0), 14, 18, uv=((a, b), (c, d)), bend=curl)
