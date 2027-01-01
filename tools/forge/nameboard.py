"""The names of the six shops in the mall, bent in neon on a long board: 5.0 x 0.72 x 0.16 m. Each shop's file gives its words and colors. Front toward +z, origin: middle of its back."""
import numpy as np
from kit import ball, circle, move, rot_x
from type import outline, strokes

W, H, D = 2.5, 0.36, 0.11
EYES = [((1.2, -0.5, 3.6), (0, 0, 0), 32), ((-1.4, -0.2, 1.3), (-1.3, 0, 0), 40)]
SCALE = {'case': 0.55, 'face': 0.8, 'tubea': 0.8, 'tubeb': 0.7, 'rubber': 0.7, 'post': 0.5, 'bulb': 0.8, 'trim': 0.7, 'back': 0.1}


def along(w, mat, line, z, r):
    """One tube, with its ends turned back through the board."""
    p = np.c_[line, np.full(len(line), z)]
    shut = len(p) > 6 and np.linalg.norm(p[0] - p[-1]) < 0.02
    if shut:
        p = p[:-1]
    w.tube(mat, [tuple(q) for q in p], r, 8, closed=shut, caps=False)
    if not shut:
        for q in (p[0], p[-1]):
            w.tube('rubber#141414', [(q[0], q[1], z + r * 0.5), (q[0], q[1], D)], r * 1.3, 8)
    run = np.linalg.norm(np.diff(p, axis=0), axis=1).sum()
    for t in np.arange(0.16, run, 0.34) / run:
        q = p[int(t * (len(p) - 1))]
        w.tube('post', [(q[0], q[1], D), (q[0], q[1], z)], 0.003, 5)


def build(w, ja, size=0.46, edge='tube'):
    w.box('case', -W, -H, 0, W, H, D - 0.012, 0.012)
    w.box('face', -W + 0.03, -H + 0.03, D - 0.014, W - 0.03, H - 0.03, D, 0.003)
    for s in (-1, 1):
        w.box('trim', -W - 0.012, min(s * (H - 0.03), s * (H + 0.012)), 0.0, W + 0.012, max(s * (H - 0.03), s * (H + 0.012)), D + 0.035, 0.004)
        w.box('trim', min(s * (W - 0.03), s * (W + 0.012)), -H, 0.0, max(s * (W - 0.03), s * (W + 0.012)), H, D + 0.035, 0.004)
        for x in (-1.7, 0, 1.7):
            w.box('steel', x - 0.02, s * (H + 0.05) - 0.04, -0.002, x + 0.02, s * (H + 0.05) + 0.04, 0.010, 0.002)
            with w.push(move(x, s * (H + 0.065), 0.010)):
                w.extrude('brushed', circle(0.010, 6), 0, 0.007, 0.001)
    step = min(size * 1.06, (2 * W - 0.5) / len(ja))
    size = min(size, step / 1.0)
    for i, c in enumerate(ja):
        x = (i - (len(ja) - 1) / 2) * step
        for l in outline(c, 800, 0.0):
            along(w, 'tubea', np.asarray(l) * size + (x - size / 2, 0.055 - size / 2), D + 0.028, 0.0058)
        for l in strokes(c):
            along(w, 'tubeb', np.asarray(l) * size + (x - size / 2, 0.055 - size / 2), D + 0.040, 0.0042)
    if edge == 'bulbs':
        for s in (-1, 1):
            for x in np.linspace(-W + 0.07, W - 0.07, 44):
                ball(w, 'bulb', 0.0125, (float(x), s * (H - 0.062), D + 0.010), 10)
            for y in np.linspace(-H + 0.16, H - 0.16, 5):
                ball(w, 'bulb', 0.0125, (s * (W - 0.07), float(y), D + 0.010), 10)
    else:
        a, b, r = W - 0.075, H - 0.065, 0.05
        t = np.linspace(0, np.pi / 2, 7)
        ring = [(cx * (a - r) + r * np.cos(u + q), cy * (b - r) + r * np.sin(u + q)) for cx, cy, q in ((1, 1, 0), (-1, 1, np.pi / 2), (-1, -1, np.pi), (1, -1, 1.5 * np.pi)) for u in t]
        w.tube('tubeb', [(x, y, D + 0.018) for x, y in ring], 0.0050, 8, closed=True)
    w.tube('rubber#101010', [(W - 0.3, H, 0.05), (W - 0.3, H + 0.12, 0.05), (W - 0.28, H + 0.16, 0.0)], 0.009, 8)


def age(s, en, ground, ink, main, heart, trim=(0.02, 0.02, 0.022), metal=0.0):
    """main, heart: the light of the outer and the inner tubes, as 0..1."""
    import wear as a
    from stuff import linear
    from wear import step
    from type import write
    a.basics(s)
    main, heart, base = (np.array(linear(c.lstrip('#'))) for c in (main, heart, ground))
    main = main ** 1.5 * 0.85      # bright light loses its color on the way to the eye
    s.lay(s.of('case'), (0.03, 0.03, 0.034), 0.5)
    s.lay(s.of('face'), base, 0.38)
    s.lay(s.of('trim'), trim, 0.35, metal)
    s.lay(s.of('back'), (0.02, 0.02, 0.02), 0.6)
    s.lay(s.of('post'), (0.5, 0.52, 0.5), 0.1)
    s.stamp(a.label(3000, 150, lambda d, w, h: write(d, en, w / 2, 8, 124, ink, 'bebas-neue', 400, middle=True)), (0, -H + 0.145, D), (1, 0, 0), (0, 1, 0), 2.9, depth=0.004, rough=0.45, wear=s.of('face'))
    worn = a.chips(s, s.of('face') + s.of('trim') + s.of('case'), seed=len(en), much=0.5, size=0.014, thick=0.0002)
    a.scratches(s, s.of('face'), 80, seed=len(en) + 1, long=0.12)
    a.bleed(s, worn, 0.08, 0.5)
    a.grime(s, 0.5)
    a.dust(s, 0.5)
    # the board catches the light of its tubes: brighter near to them
    x, y, z = s.P.T
    near = s.of('face') * np.clip(1 - np.abs(y - 0.055) / 0.30, 0, 1) * np.clip((W - 0.1 - np.abs(x)) / 0.4, 0, 1)
    glow = (s.color * 0.8 + 0.01) * main * (near * 0.16)[:, None]
    for name, c, k in (('tubea', main, 1.0), ('tubeb', heart, 1.0), ('bulb', heart, 0.9)):
        m = s.of(name)
        s.lay(m, 0.3 + 0.5 * c, 0.15)
        glow = glow * (1 - m)[:, None] + m[:, None] * c * k
    s.glow = glow.astype(np.float32)
