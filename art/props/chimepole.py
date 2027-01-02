"""Four horns on a mast that stands on a traffic light, for the city's evening tune. Origin: middle of the light's post, on the ground, so everything here is above 4.6 m. See chimepole.md."""
import numpy as np
from carriage import SCALE as OTHERS, Car, words
from kit import bend, move, rot_x, rot_y, rot_z, sag

EYES = [((-2.2, 6.2, -2.9), (0, 7.1, 0), 40), ((0.9, 7.3, -1.5), (0.1, 7.35, -0.2), 46), ((1.3, 5.3, 1.9), (0, 5.9, 0), 44)]
BEVEL, NEAR, FAR, GLOW = 0.002, 0.05, 0.18, 2.4
SCALE = OTHERS | {'horn': 1.5, 'plate': 1.4}
CREAM, GRAY = '#b9b3a0', '#8f9592'
Z = 0.19


def nuts(w, points, r, s):
    """Round heads that look along x, to the side of s."""
    for at in points:
        with w.push(move(*at) @ rot_z(-90 * s)):
            w.lathe('bright', [(r, 0), (r * 0.8, r * 0.35), (0, r * 0.5)], 10, crease=60)


def horn(w, long=0.40, wide=0.205):
    """A bell with a second one inside it, and its driver behind. Opens toward +y."""
    t = np.linspace(0, 1, 15)
    bell = [(0.052 + (wide - 0.052) * k ** 2.1, long * k) for k in t]
    w.lathe('horn' + CREAM, bell + [(wide + 0.010, long + 0.002), (wide + 0.012, long + 0.010), (wide + 0.004, long + 0.014)], 44, crease=35)
    w.lathe('horn' + CREAM, [(wide + 0.004, long + 0.014)] + [(r - 0.004, y + 0.003) for r, y in reversed(bell)] + [(0.0, 0.004)], 44, crease=35)
    w.lathe('horn' + CREAM, [(0.040, long * 0.30), (0.056, long * 0.48), (0.066, long * 0.62), (0.058, long * 0.72), (0.028, long * 0.78), (0, long * 0.79)], 32, crease=50)
    for a in (30, 150, 270):
        with w.push(rot_y(a)):
            w.box('bright', 0.050, long * 0.50, -0.003, 0.086, long * 0.54, 0.003)
    # the driver, with ribs, and a cap of rubber where the cable goes in
    w.lathe('paint#3a3e40', [(0.0, -0.165), (0.050, -0.165), (0.062, -0.155), (0.062, -0.030), (0.054, -0.015), (0.054, 0.02)], 32, crease=40)
    for k in range(5):
        w.lathe('paint#3a3e40', [(0.060, -0.145 + k * 0.024), (0.068, -0.143 + k * 0.024), (0.068, -0.135 + k * 0.024), (0.060, -0.133 + k * 0.024)], 32, crease=30)
    w.lathe('rubber#17181a', [(0.014, -0.200), (0.018, -0.195), (0.024, -0.165)], 16, crease=40)


def fill(me, w):
    # the mast, in two lengths, behind the light's own post
    w.tube('bright', [(0, 4.72, Z), (0, 6.55, Z)], 0.040, 20)
    w.tube('bright', [(0, 6.50, Z), (0, 8.15, Z)], 0.030, 18)
    with w.push(move(0, 0, Z)):
        w.lathe('bright', [(0.040, 6.50), (0.050, 6.51), (0.050, 6.60), (0.031, 6.62)], 24, crease=40)
        w.lathe('rubber#17181a', [(0.032, 8.12), (0.035, 8.13), (0.033, 8.165), (0.0, 8.175)], 20, crease=40)
    # three clamps around both, the light's post being 8 cm thick up there
    for y in (4.85, 5.40, 6.02):
        for z, r in ((0.0, 0.083), (Z, 0.044)):
            with w.push(move(0, y, z)):
                w.lathe('bright', [(r - 0.004, -0.022), (r + 0.005, -0.022), (r + 0.005, 0.022), (r - 0.004, 0.022)], 30, crease=30)
        for s in (-1, 1):
            w.box('bright', s * 0.050 - 0.005, y - 0.020, 0.06, s * 0.050 + 0.005, y + 0.020, Z - 0.02, 0.001)
            nuts(w, [(s * 0.055, y, 0.10), (s * 0.055, y, 0.145)], 0.008, s)
    # two arms crossed, and a horn at each of their ends, one of them lower since it was replaced
    for k, (turn, high, tilt) in enumerate(((20, 7.72, 9), (110, 7.72, 8), (200, 7.72, 10), (290, 7.18, 12))):
        with w.push(move(0, high, Z) @ rot_y(turn)):
            w.lathe('bright', [(0.029, -0.035), (0.040, -0.035), (0.040, 0.035), (0.029, 0.035)], 20, crease=30)
            w.box('bright', -0.019, -0.016, -0.24, 0.019, 0.016, -0.03, 0.002)
            # a fork with a bolt on each side, which sets how far it looks down
            for s in (-1, 1):
                w.box('bright', s * 0.078 - 0.004, -0.014, -0.30, s * 0.078 + 0.004, 0.030, -0.20, 0.002)
                nuts(w, [(s * 0.082, 0.010, -0.28)], 0.012, s)
            w.box('bright', -0.080, -0.014, -0.215, 0.080, 0.014, -0.200, 0.002)
            with w.push(move(0, 0.010, -0.28) @ rot_x(-90 - tilt)):
                horn(w, *((0.40, 0.205) if k < 3 else (0.34, 0.170)))
            w.tube('black', sag((0, 0.02, -0.09), (0.0, -0.45 if k < 3 else -0.10, -0.034), 0.05, 14), 0.006, 7)
    # the box with the amplifier, its lamp that says it listens, a small roof, and a fan
    with w.push(move(0, 5.42, Z + 0.045)):
        w.box('paint' + GRAY, -0.20, -0.30, 0.02, 0.20, 0.30, 0.24, 0.010)
        w.box('paint#a4aaa7', -0.188, -0.288, 0.238, 0.188, 0.288, 0.250, 0.004)
        w.box('paint' + GRAY, -0.225, 0.30, 0.0, 0.225, 0.314, 0.275, 0.003)
        w.box('bright', 0.140, -0.06, 0.250, 0.162, 0.05, 0.266, 0.003)
        for k in range(7):
            w.box('black', -0.16, -0.255 + k * 0.016, 0.2501, 0.02, -0.248 + k * 0.016, 0.2506)
        me.sign(w, (-0.03, 0.12, 0.2505), 0.27, 0.20, words('#e6e2d2', [('夕べの鐘', 0.08, 0.34, '#1d2024', 800), ('Evening chime', 0.47, 0.19, '#1d2024', 700), ('記憶登記所  Memory Registry', 0.76, 0.12, '#7a2018', 700)]), mat='plate#e6e2d2')
        with w.push(move(0.10, -0.20, 0.250) @ rot_x(90)):
            w.lathe('black', [(0.022, 0), (0.022, 0.008), (0.017, 0.010)], 20, crease=40)
            w.lathe('lens#ffb04a', [(0.017, 0.006), (0.014, 0.016), (0.0, 0.020)], 18, crease=60)
        for x in (-0.12, -0.04, 0.05):
            w.tube('black', bend([(x, -0.30, 0.13), (x, -0.40, 0.13), (x * 0.3, -0.46, 0.04), (x * 0.3, -0.62, -0.012)], 0.05, 5), 0.011, 9)
        w.tube('black', bend([(0.15, 0.30, 0.12), (0.15, 0.42, 0.12), (0.03, 0.50, 0.03), (0.03, 1.6, -0.005), (0.02, 2.25, -0.008)], 0.05, 5), 0.011, 9)
    # an antenna that takes the signal, looking at the Registry
    with w.push(move(0, 6.85, Z) @ rot_y(-55)):
        w.tube('bright', [(0, 0, -0.03), (0, 0, -0.78)], 0.009, 9)
        for k, half in enumerate((0.20, 0.17, 0.155, 0.145, 0.135)):
            w.tube('bright', [(-half, 0, -0.14 - k * 0.145), (half, 0, -0.14 - k * 0.145)], 0.005, 7)
        w.box('black', -0.022, -0.030, -0.31, 0.022, 0.016, -0.25, 0.004)
    # spikes against pigeons, and where one built all the same
    for s in np.linspace(-0.19, 0.19, 11):
        for a in (-24, 0, 24):
            with w.push(move(s, 5.733, Z + 0.17) @ rot_x(a)):
                w.tube('bright', [(0, 0, 0), (0, 0.085, 0)], 0.0012, 4)


ME = Car(fill, 613)
build = ME.build


def age(s):
    import wear as a
    from wear import step
    ME.age(s)
    q = s.of('horn')
    a.enamel(s, q, 614, 0.42)
    a.chips(s, q, seed=615, much=0.22, size=0.010, thick=0.0001, bare=(0.34, 0.34, 0.34))
    # soot and rain under each horn's lip
    run = step(0.55, 0.82, s.noise(0.05, 31, stretch=(1, 0.08, 1)))
    s.lay(s.of('horn') * (0.10 + 0.32 * run), (0.10, 0.095, 0.085), 0.8)
