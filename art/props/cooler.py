"""The outdoor half of a wall cooler from the nineties on two rusted arms. Origin: left end of the arms, at the wall. See cooler.md."""
import math
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded


def build(w):
    W, H, D = 0.80, 0.55, 0.27
    x0, y0, z0 = 0.03, 0.06, 0.12
    shell = 'paint#cbc6b4'
    rust = 'paint#6a5a4c'
    # arms: angle iron, bolted to the wall, with a stay under each
    for x in (0.13, 0.70):
        w.box(rust, x - 0.02, 0.02, 0, x + 0.02, 0.026, 0.46, 0.001)
        w.box(rust, x - 0.02, -0.018, 0, x - 0.014, 0.026, 0.46, 0.001)
        w.box(rust, x - 0.02, -0.30, 0, x + 0.02, 0.026, 0.006, 0.001)
        w.beam(rust, (x - 0.017, -0.27, 0.006), (x - 0.017, 0.0, 0.40), 0.006, 0.03)
        for y in (-0.05, -0.24):
            with w.push(move(x + 0.006, y, 0.006)):
                w.extrude('steel', circle(0.009, 6), 0, 0.008)
                w.extrude('steel', circle(0.005, 8), 0.008, 0.014)
        for z in (0.17, 0.33):
            w.box('rubber', x - 0.018, 0.026, z - 0.03, x + 0.018, y0, z + 0.03, 0.003)
    with w.push(move(x0 + W / 2, y0 + H / 2, z0)):
        w.box(shell, -W / 2, -H / 2, 0, W / 2, H / 2, D - 0.012, 0.012, 's')
        cx, r = -0.12, 0.215
        # front: a pressed sheet with a round mouth
        out = rounded(W - 0.004, H - 0.004, 0.02, 4)
        n = 48
        ang = np.linspace(0, 2 * math.pi, n, endpoint=False)
        rim = np.stack([cx + (r + 0.016) * np.cos(ang), (r + 0.016) * np.sin(ang)], 1)
        far = []
        for a in ang:
            c, s = math.cos(a), math.sin(a)
            tx = ((W / 2 - 0.002) * (1 if c > 0 else -1) - cx) / c if abs(c) > 1e-6 else 9
            ty = (H / 2 - 0.002) / abs(s) if abs(s) > 1e-6 else 9
            t = min(tx, ty)
            far.append((cx + c * t, s * t))
        far = np.array(far)
        corners = [(W / 2 - 0.002, H / 2 - 0.002), (-W / 2 + 0.002, H / 2 - 0.002), (-W / 2 + 0.002, -H / 2 + 0.002), (W / 2 - 0.002, -H / 2 + 0.002)]
        z = D
        for i in range(n):
            j = (i + 1) % n
            w.quad(shell, (*rim[i], z), (*far[i], z), (*far[j], z), (*rim[j], z), uv=[rim[i], far[i], far[j], rim[j]])
            for q in corners:
                if abs(far[i][0] - q[0]) > 1e-6 and abs(far[j][1] - q[1]) > 1e-6 and abs(far[i][1] - q[1]) < 1e-6 and abs(far[j][0] - q[0]) < 1e-6 \
                        or abs(far[i][1] - q[1]) > 1e-6 and abs(far[j][0] - q[0]) > 1e-6 and abs(far[i][0] - q[0]) < 1e-6 and abs(far[j][1] - q[1]) < 1e-6:
                    w.poly(shell, [(*far[i], z), (*q, z), (*far[j], z)], (0, 0, 1), uv=[far[i], q, far[j]])
        w.extrude(shell, rounded(W - 0.004, H - 0.004, 0.012, 3), D - 0.014, D, caps=False)
        with w.push(move(cx, 0, D) @ rot_x(90)):
            w.lathe(shell, [(r + 0.016, 0), (r + 0.010, 0.012), (r + 0.004, 0.014), (r, 0.010), (r, -0.07), (0.0, -0.07)], n)
        with w.push(move(cx, 0, D)):
            # fan
            for k in range(4):
                with w.push(rot_z(90 * k + 20)):
                    w.grid('rubber#6b6f72', (0.04, -0.06, -0.035), (0.19, -0.085, -0.03), (0.04, 0.05, -0.06), 6, 5, bend=lambda p, s, t: p + np.stack([0 * s, 0.05 * s * s * (t - 0.3), -0.02 * t * (1 - s)], 1))
            with w.push(move(0, 0, -0.055)):
                w.extrude('rubber#6b6f72', circle(0.045, 20), 0, 0.03)
            # guard: rings and spokes of wire
            for q in np.linspace(0.035, r + 0.004, 15):
                w.tube('steel', np.c_[circle(q, 40), np.full(40, 0.016 + 0.012 * (1 - (q / r) ** 2))], 0.0017, 4, closed=True)
            for k in range(8):
                a = k * math.pi / 4 + 0.2
                p = [(q * math.cos(a), q * math.sin(a), 0.0135 + 0.012 * (1 - (q / r) ** 2)) for q in np.linspace(0.03, r + 0.012, 8)]
                w.tube('steel', p, 0.0022, 4)
            w.extrude('paint#8b8b84', circle(0.034, 20), 0.024, 0.029)
        # service panel: seam, screws, a badge without a name, louvers
        px = W / 2 - 0.205
        w.box('black', px, -H / 2 + 0.01, D, px + 0.002, H / 2 - 0.01, D + 0.0004)
        for k in range(9):
            y = -0.2 + k * 0.022
            w.box(shell, px + 0.03, y, D - 0.001, px + 0.175, y + 0.012, D + 0.008, 0.003)
            w.box('black', px + 0.032, y - 0.007, D, px + 0.173, y, D + 0.0006)
        for x, y in ((px + 0.015, H / 2 - 0.02), (W / 2 - 0.02, H / 2 - 0.02), (px + 0.015, -H / 2 + 0.02), (W / 2 - 0.02, -H / 2 + 0.02), (-W / 2 + 0.02, H / 2 - 0.02), (-W / 2 + 0.02, -H / 2 + 0.02)):
            with w.push(move(x, y, D)):
                w.extrude('steel', circle(0.006, 10), 0, 0.0025)
                w.box('black', -0.0045, -0.0006, 0.0025, 0.0045, 0.0006, 0.0028)
        w.box('paint#8f979c', px + 0.03, 0.15, D, px + 0.13, 0.18, D + 0.002, 0.001)
        # lid with an overhang
        w.box(shell, -W / 2 - 0.006, H / 2 - 0.018, -0.004, W / 2 + 0.006, H / 2 + 0.004, D + 0.006, 0.005)
        # cover over the valves, two lagged pipes to the wall
        w.box(shell, W / 2, -0.21, 0.05, W / 2 + 0.055, -0.03, 0.2, 0.01)
        for k, r2 in ((0, 0.017), (1, 0.012)):
            w.tube('rubber#b9b19c', bend([(W / 2 + 0.03 - 0.02 * k, -0.2, 0.12 - k * 0.03), (W / 2 + 0.035 - 0.02 * k, -0.30, 0.12 - k * 0.03), (W / 2 + 0.03 - 0.02 * k, -0.33, -0.11)], 0.06, 5), r2, 9)


EYES = [((1.15, 0.55, 1.35), (0.40, 0.18, 0.2), 50), ((0.62, 0.42, 0.85), (0.50, 0.30, 0.38), 60)]


def age(s):
    import wear as a
    from wear import step
    paint, bolts, soft = s.of('paint'), s.of('steel'), s.of('rubber')
    arms = s.of('paint#6a5a4c')
    a.enamel(s, paint)
    a.zinc(s, bolts)
    a.plastic(s, soft, rough=0.6)
    s.lay(s.of('black'), '#050505', 0.9)
    a.sun(s, 1.0)
    shell = paint - arms
    holes = a.chips(s, shell, much=0.55)
    worn = a.chips(s, arms, seed=33, much=1.15, size=0.02)
    low = step(0.16, 0.06, s.P[:, 1]) * shell
    a.rust(s, step(0.62, 0.70, low * 0.55 + s.noise(0.03, 91) * 0.62) * low, 92)
    s.lay(bolts * step(0.4, 0.6, s.noise(0.02, 95)), (0.10, 0.045, 0.02), 0.85, 0.0)
    a.bleed(s, holes + worn * 0.5 + bolts * (s.P[:, 2] > 0.3) * 0.5, 0.10)
    a.grime(s, 1.0)
    a.dust(s, 0.8)
    a.scratches(s, shell, 25)
