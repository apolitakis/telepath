"""A compact service pistol, 186 mm long, in three parts that move. Barrel along -z, origin where the palm closes. An invented one. See pistol.md.
This file is the frame, and holds what all three share."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rounded

EYES = [((-0.26, 0.16, 0.20), (0.0, 0.01, -0.03), 60), ((0.30, 0.10, -0.16), (0.0, 0.01, -0.03), 60)]
BEVEL = 0.0006
NEAR = 0.004
FAR = 0.3

# The middle line of the barrel, above the palm, and where the slide begins and ends.
BORE = 0.052
BACK, FRONT = 0.050, -0.136


def soften(p, times=2):
    p = np.array(p, float)
    for _ in range(times):
        q = np.roll(p, -1, 0)
        p = np.stack([p * 0.78 + q * 0.22, p * 0.22 + q * 0.78], 1).reshape(-1, 2)
    return p


def side(w, mat, outline, half, bevel=0.0012, soft=0, x=0.0):
    """A flat part seen from its right side: outline as (forward, up)."""
    with w.push(move(x, 0, 0) @ rot_y(90)):
        w.extrude(mat, np.array(soften(outline, soft), float), -half, half, bevel)


def both(w, mat, x0, y0, z0, x1, y1, z1, bevel=0.0):
    for s in (-1, 1):
        w.box(mat, min(s * x0, s * x1), y0, z0, max(s * x0, s * x1), y1, z1, bevel)


def build(w):
    poly, steel, bright, soft = 'poly', 'gun', 'bright', 'rubber'
    # the dust cover and the rails under the slide
    side(w, poly, [(-0.046, 0.036), (-0.040, 0.026), (0.016, 0.022), (0.050, 0.019), (0.124, 0.021), (0.128, 0.026), (0.128, 0.0365), (-0.046, 0.0365)], 0.0128, 0.0018)
    both(w, steel, 0.0088, 0.0355, -0.118, 0.0112, 0.0385, 0.040, 0.0004)
    # an accessory rail with three slots, cut into the front
    for k in range(4):
        w.box(poly, -0.0108, 0.0168, -0.120 + k * 0.0135, 0.0108, 0.0205, -0.1125 + k * 0.0135, 0.0006)
    # the grip: swells in the middle, leans back, flares at the magazine
    grip = [(-0.036, 0.034), (-0.050, 0.030), (-0.054, 0.022), (-0.044, 0.010), (-0.041, -0.006), (-0.046, -0.030), (-0.053, -0.056), (-0.060, -0.078), (-0.056, -0.083), (-0.012, -0.076), (-0.008, -0.070), (-0.004, -0.050), (0.001, -0.030), (0.004, -0.010), (0.010, 0.006), (0.014, 0.022), (0.014, 0.034)]
    side(w, poly, grip, 0.0132, 0.0046, 2)
    # soft panels on both sides and down the back and front
    both(w, soft, 0.0126, -0.060, -0.004, 0.0152, 0.008, 0.038, 0.0022)
    for k in range(7):
        y = -0.056 + k * 0.0095
        z = 0.0005 + (y + 0.02) * -0.20
        w.box(soft, -0.0085, y, -0.0055 + z, 0.0085, y + 0.0062, 0.002 + z, 0.0012)
    # a beavertail over the web of the thumb
    side(w, poly, [(-0.040, 0.036), (-0.058, 0.034), (-0.064, 0.030), (-0.060, 0.026), (-0.046, 0.022), (-0.036, 0.020)], 0.0098, 0.0030, 2)
    # the guard round the trigger
    path = bend([(0, 0.020, -0.008), (0, -0.004, -0.016), (0, -0.0075, -0.026), (0, -0.0075, -0.050), (0, 0.022, -0.062)], 0.009, 7)
    for x in (-0.0042, -0.0014, 0.0014, 0.0042):
        w.tube(poly, path, 0.0024, 9)
    # trigger with a second blade in the middle
    blade = [(0.030, 0.024), (0.0265, 0.012), (0.0285, 0.003), (0.0325, -0.001), (0.0345, 0.000), (0.0325, 0.008), (0.0335, 0.016), (0.040, 0.024)]
    side(w, bright, blade, 0.0034, 0.0009, 1)
    side(w, 'accent', [(f - 0.0012, u) for f, u in blade[:5]] + [(f + 0.001, u) for f, u in blade[5:]], 0.0012, 0.0004, 1)
    # catches and pins
    for s in (-1, 1):
        with w.push(move(s * 0.0130, 0.029, 0.006) @ rot_y(90 * s)):
            w.box(steel, -0.016, -0.0030, 0, 0.010, 0.0024, 0.0030, 0.0008)
            for k in range(5):
                w.box(steel, -0.0145 + k * 0.0024, -0.0026, 0.0030, -0.0133 + k * 0.0024, 0.0020, 0.0036, 0.0002)
        for z, y in ((-0.020, 0.0285), (-0.050, 0.0285), (0.030, 0.0275)):
            with w.push(move(s * 0.0128, y, z) @ rot_y(90 * s)):
                w.extrude(bright, circle(0.0019, 16), 0, 0.0009, 0.0003)
        with w.push(move(s * 0.0130, 0.008, -0.010) @ rot_y(90 * s)):
            w.extrude(steel, circle(0.0042, 20), 0, 0.0026, 0.0006)
            w.extrude('black', circle(0.0030, 18), 0.0026, 0.0027)
    # the lip the magazine goes into
    with w.push(move(0, -0.0775, 0.0335) @ rot_x(-9)):
        both(w, poly, 0.0128, -0.006, -0.024, 0.0165, 0.006, 0.024, 0.0016)
        for z0, z1 in ((-0.0265, -0.0235), (0.0235, 0.0265)):
            w.box(poly, -0.0160, -0.006, z0, 0.0160, 0.006, z1, 0.0012)
    # barrel, seen in the port and when the slide is back
    with w.push(move(0, BORE, -0.1365)):
        w.extrude(bright, circle(0.0072, 32), 0, 0.100, 0.0006)
        w.extrude('black', circle(0.0046, 24), -0.0003, 0.0)
    w.box(bright, -0.0086, BORE - 0.0085, -0.040, 0.0086, BORE + 0.0082, -0.006, 0.0008)
    with w.push(move(0, 0.0425, -0.128)):
        w.extrude(bright, circle(0.0036, 18), 0, 0.085)
    # a plate under the front with its number, and a ring for a cord
    w.box(steel, -0.0050, 0.0155, -0.064, 0.0050, 0.0190, -0.060, 0.0006)
    w.tube(bright, [(0.0035 * np.cos(a), -0.084 + 0.0045 * np.sin(a), 0.056) for a in np.linspace(0, 2 * np.pi, 14, endpoint=False)], 0.0009, 6, closed=True)


def metal(s, seed=1):
    """Everything all three parts have in common: blackened steel, polymer, rubber, and what a holster does to them."""
    import wear as a
    from wear import step
    g, p, r, b = s.of('gun'), s.of('poly'), s.of('rubber'), s.of('bright')
    s.lay(g, (0.030, 0.031, 0.034), 0.38, 0.9)
    s.rough += (s.noise(0.012, seed) - 0.5) * 0.18 * g
    s.high += (s.noise(0.0004, seed + 1, 2) - 0.5) * 0.000006 * g
    s.lay(p, (0.0155, 0.016, 0.0175), 0.60, 0.0)
    s.high += (s.noise(0.0005, seed + 2, 2) - 0.5) * 0.000035 * p
    s.lay(r, (0.010, 0.010, 0.0105), 0.80)
    s.lay(b, (0.36, 0.355, 0.35), 0.26, 1.0)
    s.rough += (s.noise(0.003, seed + 3) - 0.5) * 0.16 * b
    s.lay(s.of('accent'), (0.42, 0.055, 0.02), 0.42)
    s.lay(s.of('black'), (0.003, 0.003, 0.003), 0.9)
    worn = np.clip(s.edge * 1.6 * (0.25 + 1.1 * s.noise(0.008, seed + 4)) + 0.35 * s.noise(0.003, seed + 5) - 0.60, 0, 1)
    s.lay(step(0.0, 0.12, worn) * g, (0.36, 0.355, 0.35), 0.28, 1.0)
    s.lay(step(0.0, 0.25, worn) * p * 0.8, (0.046, 0.046, 0.049), 0.40)
    a.scratches(s, g, 60, seed=seed + 6, long=0.012, depth=0.000003, color=np.array([0.11, 0.11, 0.11]), thin=0.18)
    a.scratches(s, p, 40, seed=seed + 7, long=0.010, depth=0.000006, color=np.array([0.038, 0.038, 0.040]), thin=0.2)
    return step


def lint(s, seed=1):
    s.lay(np.clip(s.hollow * 0.9, 0, 1) * 0.55, (0.019, 0.017, 0.0145), 0.72, 0.0)


def age(s):
    import wear as a
    from type import write
    step = metal(s, 1)
    y, z = s.P[:, 1], s.P[:, 2]
    # small pyramids pressed into the soft panels
    r = s.of('rubber')
    d = np.maximum(np.abs(((y + z) / 0.0019) % 1 - 0.5), np.abs(((y - z) / 0.0019) % 1 - 0.5))
    s.high += r * (np.abs(s.G[:, 0]) > 0.6) * step(0.48, 0.26, d) * 0.00032
    # stippling where thumbs rest
    thumb = s.of('poly') * (np.abs(s.G[:, 0]) > 0.7) * (s.near((0, 0.026, -0.042), 0.011) > 0.5)
    s.high += (s.noise(0.0011, 21, 2) - 0.5) * 0.00022 * thumb
    for sx in (-1, 1):
        s.stamp(a.label(560, 70, lambda d, w, h: write(d, 'KESTREL  9 ROUND', w / 2, 4, 46, '#8a8984', middle=True)), (sx * 0.0128, 0.0305, -0.090), (0, 0, -sx), (0, 1, 0), 0.052, depth=0.003, rough=0.4)
    # the trigger is polished by fingers, oil sits in the rails
    s.lay(s.of('bright') * s.near((0, 0.008, -0.030), 0.012) * 0.7, (0.46, 0.45, 0.44), 0.16, 1.0)
    s.lay(step(-0.126, -0.1375, z) * s.of('bright') * 0.8, (0.020, 0.018, 0.016), 0.6, 0.4)
    lint(s)
