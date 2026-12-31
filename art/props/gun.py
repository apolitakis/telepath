"""A stubby submachine gun, 450 mm long: pressed steel over a polymer grip, a folded stock. Barrel along -z, origin where the palm closes. An invented one. See gun.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rounded

EYES = [((0.55, 0.22, -0.36), (0.0, 0.0, -0.06), 45), ((-0.34, 0.16, 0.16), (0.0, 0.045, -0.05), 60)]
BEVEL = 0.0009
NEAR = 0.006
FAR = 0.18


def soften(p, times=2):
    """Cuts every corner, and the corners that leaves."""
    p = np.array(p, float)
    for _ in range(times):
        q = np.roll(p, -1, 0)
        p = np.stack([p * 0.78 + q * 0.22, p * 0.22 + q * 0.78], 1).reshape(-1, 2)
    return p


def side(w, mat, outline, half, bevel=0.0015, soft=0):
    """A flat part seen from its right side: outline as (forward, up), centered on the middle plane."""
    outline = soften(outline, soft)
    # The kit extrudes along z; turned so that its x runs forward (-z) and its thickness across.
    with w.push(rot_y(90)):
        w.extrude(mat, np.array(outline, float), -half, half, bevel)


def build(w):
    steel, dark, poly, soft = 'gun', 'gun', 'poly', 'rubber'
    # receiver: a pressed steel box, rounded on top
    with w.push(move(0, 0.066, 0)):
        with w.push(move(0, 0, -0.205)):
            w.extrude(steel, rounded(0.040, 0.050, 0.009, 5), 0, 0.300, 0.0012)
        # pressed ribs along both sides
        for s in (-1, 1):
            w.box(steel, min(s * 0.0195, s * 0.0215), -0.010, -0.185, max(s * 0.0195, s * 0.0215), -0.004, 0.075, 0.0008)
            w.box(steel, min(s * 0.0195, s * 0.0215), 0.006, -0.090, max(s * 0.0195, s * 0.0215), 0.010, 0.075, 0.0008)
        # ejection port with the bolt inside, on the right
        w.box('black', 0.0198, -0.001, -0.088, 0.0203, 0.017, -0.028)
        w.box('bright', 0.0200, 0.001, -0.070, 0.0209, 0.015, -0.030, 0.0005)
        for z in (-0.092, -0.027):
            w.box(steel, 0.0196, -0.003, z - 0.002, 0.0222, 0.019, z + 0.002, 0.0005)
        for y in (-0.003, 0.018):
            w.box(steel, 0.0196, y - 0.0015, -0.092, 0.0222, y + 0.0015, -0.027, 0.0005)
        # cocking handle, on the left, in its slot
        w.box('black', -0.0203, 0.012, -0.180, -0.0198, 0.017, -0.095)
        with w.push(move(-0.020, 0.0145, -0.168) @ rot_y(-90)):
            w.extrude('bright', circle(0.0042, 14), 0, 0.012)
            w.extrude(poly, circle(0.0068, 18), 0.012, 0.030, 0.0012)
        # rail on top: a base and thirteen teeth
        w.box(steel, -0.0105, 0.0245, -0.195, 0.0105, 0.0285, 0.060, 0.0008)
        for k in range(24):
            z = -0.193 + k * 0.0106
            w.box(steel, -0.0106, 0.0285, z, 0.0106, 0.0325, z + 0.0055, 0.0006)
        # iron sights folded down
        for z in (-0.186, 0.044):
            w.box(steel, -0.009, 0.0325, z, 0.009, 0.0375, z + 0.018, 0.0010)
        # end cap and folded stock: two rods along the sides, a shoulder piece behind
        with w.push(move(0, 0, 0.095)):
            w.extrude(poly, rounded(0.042, 0.052, 0.010, 5), 0, 0.014, 0.002)
        for s in (-1, 1):
            w.tube(steel, [(s * 0.0245, -0.018, -0.110), (s * 0.0245, -0.018, 0.112)], 0.0036, 12)
            w.box(steel, min(s * 0.019, s * 0.029), -0.024, 0.060, max(s * 0.019, s * 0.029), -0.012, 0.078, 0.001)
        w.box(steel, -0.028, -0.026, 0.110, 0.028, 0.020, 0.117, 0.002)
        for k in range(5):
            w.box(soft, -0.026, -0.022 + k * 0.0085, 0.117, 0.026, -0.017 + k * 0.0085, 0.1205, 0.0008)
        # barrel: a nut, the tube, a compensator with ports
        with w.push(move(0, 0.002, -0.205) @ rot_y(180)):
            w.extrude(steel, circle(0.0165, 28), 0, 0.012, 0.001)
            for a in range(14):
                b = a * np.pi / 7
                with w.push(move(0.0163 * np.cos(b), 0.0163 * np.sin(b), 0.002)):
                    w.extrude(steel, circle(0.0016, 6), 0, 0.009)
            w.extrude(steel, circle(0.0088, 26), 0.012, 0.030, 0.0005)
            w.extrude(steel, circle(0.0125, 28), 0.030, 0.072, 0.0012)
            w.extrude('black', circle(0.0058, 20), 0.0722, 0.0724)
            for z in (0.040, 0.050, 0.060):
                for a in (55, 90, 125):
                    with w.push(move(0.0122 * np.cos(np.radians(a)), 0.0122 * np.sin(np.radians(a)), z) @ rot_x(0)):
                        w.box('black', -0.0020, -0.0010, -0.0026, 0.0020, 0.0006, 0.0026)
    # lower: polymer frame, trigger guard, magazine well, grip
    side(w, poly, [(-0.088, 0.043), (-0.084, 0.026), (-0.030, 0.024), (-0.022, 0.030), (0.052, 0.030), (0.058, 0.018), (0.104, 0.018), (0.108, 0.030), (0.196, 0.034), (0.202, 0.044), (0.202, 0.052), (-0.088, 0.052)], 0.0178, 0.0022)
    side(w, poly, [(-0.040, 0.030), (-0.046, 0.010), (-0.040, 0.002), (-0.044, -0.020), (-0.052, -0.050), (-0.058, -0.074), (-0.050, -0.081), (-0.014, -0.074), (-0.010, -0.066), (-0.004, -0.030), (0.004, -0.006), (0.012, 0.012), (0.014, 0.030)], 0.0148, 0.0050, 2)
    w.box(soft, -0.0158, -0.062, 0.004, 0.0158, -0.006, 0.040, 0.006)
    # the guard round the trigger, one bent strip
    path = bend([(0, 0.014, -0.010), (0, -0.007, -0.022), (0, -0.0095, -0.052), (0, 0.024, -0.064)], 0.012, 6)
    for x in (-0.0042, 0.0, 0.0042):
        w.tube(poly, path, 0.0026, 8)
    side(w, 'bright', [(0.030, 0.028), (0.026, 0.014), (0.030, 0.003), (0.034, 0.000), (0.035, 0.004), (0.034, 0.014), (0.040, 0.028)], 0.0036, 0.001, 1)
    # magazine: a long steel box, leaning a little, with ribs and a base
    with w.push(move(0, 0.028, -0.081) @ rot_x(-4)):
        w.box(steel, -0.0118, -0.158, -0.0185, 0.0118, 0.0, 0.0185, 0.002)
        for s in (-1, 1):
            for z in (-0.008, 0.008):
                w.box(steel, min(s * 0.0112, s * 0.0128), -0.150, z - 0.0022, max(s * 0.0112, s * 0.0128), -0.010, z + 0.0022, 0.0006)
        for k in range(5):
            with w.push(move(0, -0.045 - k * 0.022, 0.0186)):
                w.extrude('black', circle(0.0022, 10), 0, 0.0003)
        w.box(poly, -0.0145, -0.168, -0.0215, 0.0145, -0.156, 0.0215, 0.002)
    # front grip, short, and a hand stop
    side(w, poly, [(0.150, 0.036), (0.146, 0.004), (0.150, -0.010), (0.160, -0.015), (0.172, -0.010), (0.176, 0.004), (0.180, 0.036)], 0.0125, 0.0045, 2)
    # catches: selector, release, pins
    for s in (-1, 1):
        with w.push(move(s * 0.0178, 0.036, 0.028) @ rot_y(90 * s)):
            w.extrude('bright', circle(0.0050, 16), 0, 0.0025, 0.0004)
            w.box('bright', -0.0025, -0.002, 0.0020, 0.0165, 0.002, 0.0042, 0.0006)
        for z, y in ((0.070, 0.044), (-0.046, 0.041), (-0.185, 0.043)):
            with w.push(move(s * 0.0178, y, z) @ rot_y(90 * s)):
                w.extrude('bright', circle(0.0034, 14), 0, 0.0010, 0.0003)
    w.box(steel, -0.004, 0.013, -0.066, 0.004, 0.023, -0.060, 0.0008)
    # a ring for the sling
    w.tube('bright', [(0.024 + 0.008 * np.cos(a), 0.052 + 0.008 * np.sin(a), 0.090) for a in np.linspace(0, 2 * np.pi, 14, endpoint=False)], 0.0014, 6, closed=True)


def age(s):
    import wear as a
    from wear import step
    from type import write
    g, p, r, b = s.of('gun'), s.of('poly'), s.of('rubber'), s.of('bright')
    y = s.P[:, 1]
    # phosphate on steel: dull, slightly brown black
    s.lay(g, (0.040, 0.039, 0.040), 0.46, 0.85)
    s.rough += (s.noise(0.02, 1) - 0.5) * 0.20 * g
    s.high += (s.noise(0.0006, 2, 2) - 0.5) * 0.000010 * g
    s.lay(p, (0.017, 0.0175, 0.019), 0.58, 0.0)
    s.high += (s.noise(0.0007, 3, 2) - 0.5) * 0.000045 * p
    s.lay(r, (0.011, 0.011, 0.011), 0.78)
    s.lay(b, (0.30, 0.30, 0.31), 0.32, 1.0)
    s.lay(s.of('black'), (0.004, 0.004, 0.004), 0.9)
    # a diamond pattern pressed into the grip
    z = s.P[:, 2]
    grip = (p + r) * (np.abs(s.G[:, 0]) > 0.6) * step(0.004, -0.002, y) * step(-0.072, -0.066, y) * (z > -0.02)
    d = np.maximum(np.abs(((y + z) / 0.0026) % 1 - 0.5), np.abs(((y - z) / 0.0026) % 1 - 0.5))
    s.high += grip * step(0.46, 0.30, d) * 0.00035
    # stamped marks
    for sx in (-1, 1):
        s.stamp(a.label(560, 70, lambda d, w, h: write(d, 'HAYATE  9-S   0412-88', w / 2, 4, 48, '#7d7c78', middle=True)), (sx * 0.020, 0.0535, -0.115), (0, 0, -sx), (0, 1, 0), 0.075, depth=0.004, rough=0.4)
        s.stamp(a.label(150, 150, lambda d, w, h: (d.ellipse((60, 90, 90, 120), '#c23a1c'), d.ellipse((60, 30, 90, 60), '#d9d6ca'))), (sx * 0.0178, 0.0365, 0.010), (0, 0, -sx), (0, 1, 0), 0.016, depth=0.004, rough=0.5)
    # bright steel wherever hands, holsters and door frames were
    worn = np.clip(s.edge * 1.5 * (0.25 + 1.1 * s.noise(0.012, 5)) + 0.35 * s.noise(0.004, 6) - 0.62, 0, 1)
    s.lay(step(0.0, 0.12, worn) * g, (0.34, 0.335, 0.33), 0.30, 1.0)
    s.lay(step(0.0, 0.25, worn) * p * 0.8, (0.050, 0.050, 0.052), 0.42)
    a.scratches(s, g, 70, seed=7, long=0.016, depth=0.000004, color=np.array([0.10, 0.10, 0.10]), thin=0.22)
    a.scratches(s, p, 40, seed=8, long=0.014, depth=0.000008, color=np.array([0.040, 0.040, 0.042]), thin=0.25)
    # soot at the muzzle and the port, oil and lint in the corners
    s.lay(step(-0.215, -0.275, z) * 0.75, (0.012, 0.011, 0.010), 0.75, 0.2)
    s.lay(s.near((0.021, 0.075, -0.06), 0.03) * 0.5 * s.noise(0.01, 9), (0.012, 0.011, 0.010), 0.6)
    s.lay(np.clip(s.hollow * 0.9, 0, 1) * 0.6, (0.020, 0.018, 0.015), 0.7, 0.0)
