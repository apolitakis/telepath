"""A steel dumpster behind a kitchen, its lids down. 2460 x 1250 x 1340 mm. Origin: middle of its back, on the ground. See dumpster.md."""
import numpy as np
from kit import circle, move, rot_x, rot_y, rot_z

EYES = [((2.5, 1.75, 3.9), (0, 0.6, 0.7), 40), ((1.2, 1.5, 2.3), (0.5, 0.8, 1.2), 45)]
BEVEL = 0.004
NEAR = 0.06
GREEN = 'paint#22443a'
LID = 'rubber#191b1d'


def channel(w, a, b, wide=0.10, out=0.045):
    """A pressed channel that keeps the sheet from bulging, standing out toward +z between two heights."""
    for p, q in (((a[0] - wide / 2, a[1]), (b[0] + wide / 2, b[1])),):
        x0, x1, y0, y1 = p[0], q[0], p[1], q[1]
        k = 0.024
        v = [(x0, y0, 0), (x0 + k, y0, out), (x1 - k, y0, out), (x1, y0, 0), (x0, y1, 0), (x0 + k, y1, out), (x1 - k, y1, out), (x1, y1, 0)]
        w.quad(GREEN, v[0], v[1], v[5], v[4])
        w.quad(GREEN, v[1], v[2], v[6], v[5])
        w.quad(GREEN, v[2], v[3], v[7], v[6])
        w.poly(GREEN, [v[4], v[5], v[6], v[7]], (0, 1, 0))
        w.poly(GREEN, [v[0], v[3], v[2], v[1]], (0, -1, 0))


def build(w):
    X, Z0, Z1 = 1.18, 0.02, 1.27
    w.box(GREEN, -X, 0.15, Z0, X, 1.13, Z1, 0.012)
    # a fat rim all round, and a smaller one where the floor is welded in
    for y, r in ((1.145, 0.036), (0.19, 0.022)):
        w.box(GREEN, -X - r, y - 0.035, Z1 - 0.01, X + r, y + 0.035, Z1 + r, 0.008)
        for s in (-1, 1):
            w.box(GREEN, min(s * X, s * (X + r)), y - 0.035, Z0, max(s * X, s * (X + r)), y + 0.035, Z1 + r * 0.9, 0.008)
    for x in (-0.94, -0.56, -0.19, 0.19, 0.56, 0.94):
        with w.push(move(0, 0, Z1)):
            channel(w, (x, 0.212), (x, 1.11))
    for s in (-1, 1):
        # the fork's pocket, open at both ends, and the channels above and below it
        x0, x1 = (X, X + 0.115) if s > 0 else (-X - 0.115, -X)
        out = x1 if s > 0 else x0
        for y0, y1 in ((0.62, 0.632), (0.818, 0.83)):
            w.box(GREEN, x0, y0, 0.16, x1, y1, 1.14, 0.003)
        w.box(GREEN, min(out, out - s * 0.012), 0.62, 0.16, max(out, out - s * 0.012), 0.83, 1.14, 0.004)
        w.box('black', min(s * X, s * (X + 0.004)), 0.632, 0.161, max(s * X, s * (X + 0.004)), 0.818, 1.139)
        for z in (0.16, 1.11):
            w.box(GREEN, x0, 0.50, z, x1 - 0.03 if s > 0 else x1, 0.62, z + 0.03, 0.004)
        for z in (0.34, 0.66, 0.98):
            for y0, y1 in ((0.212, 0.62), (0.83, 1.11)):
                with w.push(move(s * X, 0, z) @ rot_y(90 * s)):
                    channel(w, (0, y0), (0, y1), 0.09, 0.036)
    # skids and casters
    for x in (-0.86, 0.86):
        w.box(GREEN, x - 0.10, 0.105, 0.05, x + 0.10, 0.152, 1.24, 0.006)
        for z in (0.17, 1.10):
            with w.push(move(x, 0, z) @ rot_y(18 if x > 0 else -31)):
                w.box('steel', -0.045, 0.085, -0.05, 0.045, 0.106, 0.05, 0.003)
                for a in (-0.036, 0.031):
                    w.box('steel', a, 0.045, -0.035, a + 0.005, 0.09, 0.035, 0.002)
                with w.push(move(-0.026, 0.058, 0.0) @ rot_y(90)):
                    w.extrude('rubber#1c1b1a', circle(0.057, 26), 0, 0.052, 0.006)
                    w.extrude('steel', circle(0.016, 14), -0.014, 0.066)
    # a drain plug low on the front, and the hook that holds a chain
    with w.push(move(0.38, 0.245, Z1)):
        w.extrude('steel', circle(0.034, 20), 0, 0.022, 0.003)
        w.extrude('steel', circle(0.018, 6), 0.022, 0.036, 0.002)
    w.box('steel', -0.025, 1.02, Z1, 0.025, 1.09, Z1 + 0.058, 0.004)
    # two lids on a rod, soft in the middle from years of bags thrown on top
    w.tube('steel', [(-X - 0.03, 1.198, 0.035), (X + 0.03, 1.198, 0.035)], 0.013, 12)
    for s, lift in ((-1, 0.0), (1, 2.2)):
        x0, x1 = (-X - 0.02, -0.012) if s < 0 else (0.012, X + 0.02)
        wide, deep = x1 - x0, Z1 + 0.03
        with w.push(move(x0, 1.196, 0.035) @ rot_x(-lift)):
            def top(u, v, e=0.0):
                edge = min(1, min(u, 1 - u) * 14, min(v, 1 - v) * 14)
                rib = 0.016 * np.clip(3.2 * np.sin(u * np.pi * 4) ** 2 - 1.4, 0, 1) * np.clip(min(v - 0.07, 0.93 - v) * 20, 0, 1)
                sag = -0.022 * np.sin(u * np.pi) * np.sin(min(1, v * 1.05) * np.pi)
                return (u * wide, 0.014 + 0.02 * edge + rib + sag - e, v * deep)
            nu, nv = 64, 30
            P = np.array([[top(i / nu, j / nv) for i in range(nu + 1)] for j in range(nv + 1)])
            du, dv = np.gradient(P, axis=1), np.gradient(P, axis=0)
            n = np.cross(dv, du)
            n /= np.linalg.norm(n, axis=-1, keepdims=True)
            at = np.arange((nu + 1) * (nv + 1)).reshape(nv + 1, nu + 1)
            a, b, c, d = at[:-1, :-1].ravel(), at[:-1, 1:].ravel(), at[1:, 1:].ravel(), at[1:, :-1].ravel()
            w.add(LID, P.reshape(-1, 3), n.reshape(-1, 3), P.reshape(-1, 3)[:, [0, 2]], np.r_[np.c_[a, d, c], np.c_[a, c, b]])
            # the lip that hangs over the rim
            w.box(LID, 0, -0.022, deep - 0.004, wide, 0.016, deep + 0.010, 0.004)
            for q in (0, wide - 0.012):
                w.box(LID, q, -0.022, 0.03, q + 0.012, 0.016, deep, 0.003)
            for k in (0.25, 0.75):
                w.box(LID, k * wide - 0.07, -0.004, deep + 0.006, k * wide + 0.07, 0.010, deep + 0.034, 0.005)
            for k in (0.06, 0.5, 0.94):
                with w.push(move(k * wide - 0.03, 0.002, 0) @ rot_y(90)):
                    w.extrude(LID, circle(0.022, 16), 0, 0.06, 0.003)


def age(s):
    import wear as a
    from wear import step
    from type import write
    p = a.basics(s, 0.42)
    x, y, z = s.P.T
    front = s.G[:, 2] > 0.7
    # somebody rolled a second green over the first, and missed the edges
    s.lay(p * step(0.46, 0.54, s.noise(0.5, 11)) * (1 - 0.8 * s.edge) * 0.7, '#264a3a', 0.5)
    for i, (at, wide, text, size) in enumerate((((-0.75, 0.67, 1.315), 0.30, '07', 210), ((0.37, 0.90, 1.27), 0.25, '生ゴミ', 92))):
        s.stamp(a.label(300, 260, lambda d, w, h: write(d, text, w / 2, 14, size, '#d9d6c6', middle=True, weight=800)), at, (1, 0, 0), (0, 1, 0), wide, depth=0.06, rough=0.6, wear=step(0.28, 0.42, s.noise(0.02, 31 + i)))
    def notice(d, w, h):
        d.rectangle((0, 0, w, 70), fill='#b3261c')
        write(d, '駐輪禁止', w / 2, 8, 50, '#f0ece0', middle=True, weight=800)
        write(d, 'NO PARKING', w / 2, 92, 40, '#201d1b', middle=True, weight=800)
        write(d, '24H', w / 2, 140, 58, '#201d1b', middle=True, weight=800)
    s.stamp(a.label(320, 220, notice, '#d9d5c7', 6), (0.0, 0.72, 1.27), (1, 0.03, 0), (-0.03, 1, 0), 0.23, rough=0.45, wear=step(0.25, 0.36, s.noise(0.03, 41)))
    # a tag in one breath of spray paint, pink gone dull
    t = np.linspace(0, 1, 150)
    px, py = 0.26 + 0.74 * t + 0.085 * np.cos(t * 30), 0.50 + 0.03 * t + (0.13 - 0.05 * np.sin(t * 7)) * np.sin(t * 30)
    px, py = np.r_[px, np.linspace(px[-1], 1.10, 6)[1:], np.linspace(1.10, 0.24, 20)[1:]], np.r_[py, np.linspace(py[-1], 0.37, 6)[1:], np.linspace(0.37, 0.30, 20)[1:]]
    d = np.full(len(s.P), 9.0, np.float32)
    for i in range(len(px) - 1):
        q = np.array([px[i + 1] - px[i], py[i + 1] - py[i]])
        k = np.clip(((x - px[i]) * q[0] + (y - py[i]) * q[1]) / (q @ q), 0, 1)
        d = np.minimum(d, np.hypot(x - px[i] - k * q[0], y - py[i] - k * q[1]))
    spray = step(0.015, 0.008, d) + 0.25 * step(0.045, 0.015, d) * step(0.5, 0.7, s.noise(0.003, 51))
    s.lay(np.clip(spray, 0, 1) * front * p * (z > 1.2) * 0.9, '#a3366f', 0.5)
    a.sun(s, 0.7)
    hole = a.chips(s, p, seed=61, much=0.72, size=0.03, thick=0.0003)
    wet = step(0.34, 0.16, y) * p
    rot = step(0.58, 0.70, wet * 0.5 + s.noise(0.05, 63) * 0.6) * wet
    a.rust(s, rot, 64)
    a.rust(s, s.of('steel') * step(0.3, 0.5, s.noise(0.03, 65)), 66)
    a.scratches(s, p * (y > 0.5) * (y < 0.95) * (np.abs(x) > 1.17), 130, seed=67, long=0.4, thin=2.2)
    a.scratches(s, p * front, 90, seed=68, long=0.3, thin=1.6)
    a.scratches(s, s.of('rubber'), 80, seed=69, long=0.25, color=np.array([0.06, 0.06, 0.06], np.float32))
    a.bleed(s, hole + rot, 0.22, 0.7)
    # what ran out under the lids
    spill = s.runs(step(1.06, 1.10, y) * step(0.55, 0.7, s.noise(0.07, 71)) * p, 0.5, 72)
    s.lay(np.clip(spill, 0, 1) * 0.6, '#14100c', 0.3)
    a.grime(s, 1.1)
    a.dust(s, 0.55)
