"""A box of light on two brackets, sticking out over the sidewalk: 600 x 900 x 180 mm, both faces printed. Origin: at the wall, middle of its height. See lightbox.md."""
import numpy as np
from kit import circle, move, rot_y

EYES = [((1.6, -0.25, 1.35), (0.0, 0.0, 0.45), 45)]
BEVEL = 0.002


def build(w):
    p = 'dark'
    z0, z1, h, t = 0.12, 0.76, 0.46, 0.09
    for y in (-0.33, 0.33):
        w.beam('paint#3a3c3e', (0, y, 0), (0, y, z0 + 0.02), 0.04, 0.04, 0.002)
        w.box('paint#3a3c3e', -0.06, y - 0.06, 0, 0.06, y + 0.06, 0.007, 0.001)
        for a in (-0.042, 0.042):
            for b in (-0.042, 0.042):
                with w.push(move(a, y + b, 0.007)):
                    w.extrude('steel', circle(0.009, 6), 0, 0.007)
                    w.extrude('steel', circle(0.005, 8), 0.007, 0.013)
    # an aluminium profile all round, faces set back into it
    for y0, y1, a, b in ((-h, -h + 0.022, z0, z1), (h - 0.022, h, z0, z1), (-h + 0.022, h - 0.022, z0, z0 + 0.022), (-h + 0.022, h - 0.022, z1 - 0.022, z1)):
        w.box('brushed#8a8c90', -t, y0, a, t, y1, b, 0.002)
    for s in (-1, 1):
        x = s * (t - 0.006)
        q = [(x, -h + 0.02, z1 - 0.02), (x, -h + 0.02, z0 + 0.02), (x, h - 0.02, z0 + 0.02), (x, h - 0.02, z1 - 0.02)]
        w.quad('rubber#f4efe2', *(q if s > 0 else [q[1], q[0], q[3], q[2]]))
    for y in (-0.3, 0.0, 0.3):
        for s in (-1, 1):
            with w.push(move(s * (t - 0.011), y, z1) @ rot_y(0)):
                w.extrude('steel', circle(0.004, 8), 0, 0.0015)
    w.tube('rubber#141414', [(0.03, 0.31, 0.0), (0.03, 0.28, 0.05), (0.03, 0.31, 0.09), (0.03, 0.33, 0.13)], 0.005, 8)


def age(s):
    import wear as a
    from wear import step
    from type import write
    p = a.basics(s, 0.4)
    face = s.of('rubber#f4efe2')
    def draw(d, w, h):
        d.rectangle((0, 0, w, h), '#f7f1e0')
        d.rectangle((0, 0, w, 210), '#0e5a4c')
        write(d, '七階', w / 2, 30, 140, '#f7f1e0', middle=True, weight=800)
        write(d, '夜明け', w / 2, 250, 175, '#16181a', middle=True, weight=800)
        write(d, '歯科', w / 2, 455, 190, '#0e5a4c', middle=True, weight=800)
        write(d, 'DENTAL  22:00-05:00', w / 2, 690, 46, '#16181a', middle=True)
        d.rectangle((0, 770, w, 790), '#c8462c')
        write(d, '3F → 7F', w / 2, 800, 62, '#c8462c', middle=True, weight=800)
    pic = a.label(620, 900, draw)
    for sx in (-1, 1):
        s.stamp(pic, (sx * 0.084, 0, 0.44), (0, 0, -sx), (0, 1, 0), 0.60, rough=0.3)
    # two tubes behind the sheet: bright bands, darker toward the frame, one of them tired
    y, z = s.P[:, 1], s.P[:, 2]
    tubes = sum(m * np.exp(-((z - c) / 0.10) ** 2) for c, m in ((0.28, 1.0), (0.60, 0.72)))
    ends = step(0.45, 0.30, np.abs(y))
    s.glow = s.color * (face * (0.10 + 0.55 * np.clip(tubes, 0, 1) * (0.45 + 0.55 * ends)))[:, None] * np.array([1.0, 0.95, 0.84])
    hole = a.chips(s, p, seed=141, much=0.7)
    a.bleed(s, hole + s.of('steel') * 0.6, 0.10)
    bugs = step(0.70, 0.74, s.noise(0.006, 144, 2) * 0.55 + step(-0.30, -0.44, y) * 0.35) * face
    was = s.glow * (1 - 0.85 * bugs)[:, None]
    s.lay(bugs, '#1a140c', 0.8)
    a.grime(s, 0.55)
    s.glow = was * (0.80 + 0.2 * s.noise(0.05, 146))[:, None] * (1 - 0.5 * np.clip(s.runs((y > 0.43) * step(0.5, 0.7, s.noise(0.02, 145)), 0.35, 3), 0, 1) * face)[:, None]
    a.dust(s, 1.0)
