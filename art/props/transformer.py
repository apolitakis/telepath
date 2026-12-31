"""What holds a neon sign off a wall: two square arms with stays, a transformer in a tin box, high-voltage leads on glass posts. See transformer.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_z

EYES = [((1.45, 0.55, 1.75), (0.12, 0.35, 0.40), 45), ((0.62, 0.50, 0.75), (0.12, 0.33, 0.14), 55)]
BEHIND = ([(-3, -3, 0), (3, -3, 0), (3, 4, 0), (-3, 4, 0)], [(0, 1, 2), (0, 2, 3)])


def build(w):
    p = 'paint#3d4143'
    for y in (0.0, 0.80):
        w.beam(p, (0, y, 0), (0, y, 1.0), 0.05, 0.05, 0.003)
        w.box(p, -0.08, y - 0.08, 0, 0.08, y + 0.08, 0.008, 0.0015)
        for a in (-0.058, 0.058):
            for b in (-0.058, 0.058):
                with w.push(move(a, y + b, 0.008)):
                    w.extrude('steel', circle(0.016, 14), 0, 0.002)
                    w.extrude('steel', circle(0.0105, 6), 0.002, 0.010)
                    w.extrude('steel', circle(0.006, 9), 0.010, 0.020)
        # gussets: little plates welded in the corner
        for sx in (-1, 1):
            q = [(sx * 0.0251, y, 0.008), (sx * 0.0251, y, 0.075), (sx * 0.075, y, 0.008)]
            w.box(p, min(0, sx * 0.075), y - 0.003, 0.008, max(0, sx * 0.075), y + 0.003, 0.03, 0.001)
        w.box(p, -0.026, y - 0.026, 1.0, 0.026, y + 0.026, 1.004, 0.001)
    w.beam(p, (0, -0.02, 0.86), (0, -0.55, 0.02), 0.032, 0.032, 0.002)
    w.box(p, -0.05, -0.62, 0, 0.05, -0.48, 0.006, 0.001)
    w.beam(p, (0, 0.0255, 0.93), (0, 0.7745, 0.93), 0.05, 0.05, 0.003)
    # the transformer hangs on the wall between the arms
    with w.push(move(0.24, 0.40, 0)):
        c = 'paint#8d8f86'
        w.box(c, -0.13, -0.19, 0.02, 0.13, 0.19, 0.16, 0.008)
        w.box(c, -0.136, -0.196, 0.13, 0.136, 0.196, 0.168, 0.005)
        for k in range(7):
            w.box(c, 0.13, -0.13 + k * 0.032, 0.04, 0.139, -0.118 + k * 0.032, 0.12, 0.002)
            w.box('black', 0.1301, -0.137 + k * 0.032, 0.042, 0.1312, -0.130 + k * 0.032, 0.118)
        for x in (-0.09, 0.09):
            w.box('steel', x - 0.015, 0.19, 0, x + 0.015, 0.235, 0.004, 0.0008)
            w.box('steel', x - 0.015, -0.235, 0, x + 0.015, -0.19, 0.004, 0.0008)
        for x in (-0.12, 0.12):
            for y in (-0.18, 0.18):
                with w.push(move(x, y, 0.168)):
                    w.extrude('steel', circle(0.006, 10), 0, 0.003)
        # porcelain posts on top, leads that dip before they climb
        for x in (-0.07, 0.07):
            with w.push(move(x, 0.196, 0.09)):
                w.lathe('glaze#e8e3d4', [(0.020, 0), (0.020, 0.010), (0.012, 0.014), (0.017, 0.022), (0.012, 0.030), (0.017, 0.038), (0.012, 0.046), (0.013, 0.058), (0.006, 0.062), (0.0, 0.062)], 20)
            end = (0.0 - 0.24 + (0.02 if x > 0 else -0.02), 0.80 - 0.40 - 0.03, 0.55 + x)
            w.tube('rubber#c9c2b2', bend([(x, 0.256, 0.09), (x, 0.31, 0.09), (x - 0.05, 0.30, 0.20), end], 0.05, 6), 0.0045, 8)
        w.tube('rubber#17171a', bend([(-0.06, -0.196, 0.08), (-0.06, -0.33, 0.08), (0.02, -0.36, 0.03), (0.02, -0.75, 0.018)], 0.06, 6), 0.007, 9)
    for z in (0.35, 0.62, 0.88):
        w.tube('rubber#d8d4c4', [(-0.028, 0.772, z), (0.028, 0.772, z), (0.028, 0.828, z), (-0.028, 0.828, z)], 0.002, 5, closed=True)


def age(s):
    import wear as a
    from wear import step
    from type import write
    p = a.basics(s, 0.45)
    hole = a.chips(s, p, seed=51, much=0.95, size=0.015)
    steel = s.of('steel')
    a.rust(s, steel * step(0.36, 0.55, s.noise(0.02, 45)), 46)
    def warn(d, w, h):
        d.polygon([(w / 2, 14), (w - 14, h - 60), (14, h - 60)], '#e0b01c', '#141414', 8)
        d.polygon([(w * .53, 50), (w * .40, 125), (w * .49, 125), (w * .45, 175), (w * .60, 98), (w * .51, 98), (w * .57, 50)], '#141414')
        write(d, '高電圧', w / 2, h - 52, 44, '#141414', middle=True, weight=800)
    s.stamp(a.label(260, 290, warn, '#d8d5c8', 8), (0.20, 0.42, 0.168), (1, 0, 0), (0, 1, 0), 0.11, wear=step(0.25, 0.4, s.noise(0.02, 57)))
    a.bleed(s, hole + steel * 0.8, 0.14, 0.8)
    a.grime(s, 1.0)
    a.dust(s, 0.9)
