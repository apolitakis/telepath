"""A market seller's place: second-hand hands. 1.62 x 1.24 x 0.94 m. Buyers at +z, origin in the middle of the counter's top. See hands.md."""
import numpy as np
import stall as m_
from kit import ball, circle, move, rot_x, rot_y, rot_z, rounded, scale

EYES = [((0.75, 0.95, 1.95), (0, 0.46, 0), 46), ((-0.45, 0.55, 1.05), (-0.25, 0.12, 0.1), 46)]
BEVEL = 0.0015
NEAR = 0.025
FAR = 0.16
SCALE = m_.SCALE | {'paint': 0.9, 'glaze': 0.9, 'brushed': 0.8, 'velvet': 0.6, 'wood': 0.6, 'eye': 2.2, 'iris': 2.4, 'note': 2.2, 'wire': 0.5}
SKINS = ('paint#d9b79c', 'glaze#ece7da', 'paint#15161a', 'brushed', 'paint#6f4630', 'brass', 'paint#b8202a', 'paint#e9d6c4')
EYED = []


def bone(w, mat, l, r0, r1, fine=1):
    ball(w, 'dark', r0 * 0.80, sides=10 if fine else 8)
    w.lathe(mat, m_.soft([(r0 * 0.55, l * 0.10), (r0 * 0.98, l * 0.16), (r0 * 0.96, l * 0.40), (r1 * 1.02, l * 0.80), (r1 * 0.66, l * 0.93)], fine), 16 if fine else 12, crease=60)


def finger(w, mat, lens, r, curl, tip='rubber#2a2a2c', fine=1):
    for k, l in enumerate(lens):
        w.push(rot_x(curl * (0.8 + 0.25 * k)))
        r0, r1 = r * (1 - 0.10 * k), r * (0.93 - 0.11 * k)
        bone(w, mat, l, r0, r1, fine)
        if k == len(lens) - 1:
            ball(w, mat, r1 * 0.99, (0, l * 0.90, 0), 14 if fine else 10, (1, 1.15, 0.95))
            ball(w, tip, r1 * 0.80, (0, l * 0.90, r1 * 0.38), 10 if fine else 8, (1, 1.1, 0.9))
        # the cord that pulls it, outside, where anybody can mend it
        if fine:
            w.tube('steel', [(0, l * 0.05, -r0 * 1.02), (0, l * 0.5, -r0 * 1.10), (0, l * 0.9, -r1 * 1.04)], 0.0009, 5)
        w.push(move(0, l, 0))
    for _ in range(2 * len(lens)):
        w.pop()


def hand(w, mat, curls=(12, 12, 14, 18), thumb=18, left=False, big=1.0):
    """Wrist at the origin, fingers up, palm toward +z."""
    with w.push(scale(-big if left else big, big, big)):
        with w.push(move(0, 0.048, 0)):
            out = [(-0.030, -0.046), (0.028, -0.046), (0.039, -0.020), (0.043, 0.034), (0.030, 0.047), (-0.030, 0.049), (-0.041, 0.036), (-0.038, -0.022)]
            w.extrude(mat, m_.soft(out + out[:1], 1)[:-1], -0.013, 0.007, 0.004)
            w.extrude('dark', [(x * 0.90, y * 0.92) for x, y in out], 0.005, 0.011, 0.002)
            w.extrude('rubber#2a2a2c', rounded(0.050, 0.030, 0.012, 5, 0.004, -0.022), 0.011, 0.015, 0.0015)
            for k in range(4):
                w.tube('steel', [(-0.0285 + k * 0.019, 0.044, -0.0145), (-0.016 + k * 0.0107, -0.01, -0.0150), (-0.010 + k * 0.0066, -0.045, -0.0148)], 0.0009, 5)
            for x, y in ((-0.030, -0.030), (0.030, -0.030), (0.034, 0.032), (-0.033, 0.034)):
                with w.push(move(x, y, -0.0128) @ rot_x(-90)):
                    w.lathe('steel', [(0.0030, 0), (0.0030, 0.0012), (0.0012, 0.0014), (0.0011, 0.0006), (0, 0.0006)], 10)
        for k, (x, y, l, r) in enumerate(((0.0310, 0.090, 0.94, 0.0088), (0.0105, 0.097, 1.04, 0.0092), (-0.0105, 0.095, 0.97, 0.0088), (-0.0310, 0.086, 0.78, 0.0078))):
            with w.push(move(x, y, -0.002) @ rot_z(-x * 190)):
                finger(w, mat, (0.040 * l, 0.027 * l, 0.022 * l), r, curls[k])
        with w.push(move(0.036, 0.028, 0.004) @ rot_z(-42) @ rot_y(-62)):
            finger(w, mat, (0.036, 0.030, 0.024), 0.0100, thumb)
        # the wrist: a ring that turns
        w.lathe('dark', [(0.020, -0.020), (0.022, -0.016), (0.022, 0.004)], 24)
        w.lathe('brushed', [(0.0255, -0.030), (0.0265, -0.028), (0.0265, -0.018), (0.0255, -0.016)], 32)


def arm(w, mat, long, open_=True):
    """A forearm below the wrist, oval, with its plug at the end."""
    with w.push(move(0, -0.028, 0) @ rot_x(180) @ scale(1, 1, 0.82)):
        w.lathe(mat, m_.soft([(0.024, 0), (0.027, 0.004), (0.031, long * 0.25), (0.043, long * 0.62), (0.046, long * 0.86), (0.044, long)], 2), 34, crease=60)
        w.lathe('brushed', [(0.0445, long), (0.0475, long + 0.002), (0.0475, long + 0.012), (0.041, long + 0.015)], 36)
        w.lathe('dark', [(0.041, long + 0.014), (0.030, long + 0.014), (0.028, long + 0.030), (0, long + 0.030)], 28)
        if open_:
            for k, c in enumerate(('#b0261a', '#d8b02a', '#2a6ab0', '#e8e8e8')):
                a = 1.57 * k + 0.5
                w.tube('wire' + c, [(0.016 * np.cos(a), long + 0.028, 0.016 * np.sin(a)), (0.020 * np.cos(a), long + 0.050, 0.020 * np.sin(a)), (0.030 * np.cos(a + 0.5), long + 0.066 + 0.008 * k, 0.026 * np.sin(a + 0.5))], 0.0017, 6)
            for k in range(6):
                a = 1.047 * k
                w.tube('brass', [(0.010 * np.cos(a), long + 0.028, 0.010 * np.sin(a)), (0.010 * np.cos(a), long + 0.037, 0.010 * np.sin(a))], 0.0014, 6)


def build(w):
    rng = np.random.default_rng(3)
    m_.CARDS.clear(); EYED.clear()
    spots = np.linspace(-0.66, 0.66, 8)
    m_.rail(w, 1.20, -0.36, spots)
    # arms on hooks, hanging by their plugs, each with the gesture that it stopped in
    for k, x in enumerate(spots):
        mat = SKINS[(k * 3 + 1) % 8]
        long = (0.26, 0.19, 0.24, 0.28, 0.17, 0.25, 0.22, 0.27)[k]
        top = 1.20 - 0.052
        with w.push(move(x, top - long - 0.16, -0.355) @ rot_y(float(rng.uniform(-35, 35))) @ rot_z(float(rng.normal(0, 2.5))) @ rot_x(180)):
            curls = ((8, 10, 14, 20), (30, 34, 38, 42), (4, 50, 54, 56), (14, 12, 16, 16), (46, 48, 50, 50), (5, 6, 48, 52), (20, 18, 22, 26), (10, 44, 46, 10))[k]
            hand(w, mat, curls, 14 + 5 * (k % 4), k % 2 == 1, 1.0 + 0.06 * (k % 3 - 1))
            arm(w, mat, long)
            w.tube('wire#d8d2c0', [(0, -long - 0.06, 0), (0, -long - 0.11, 0.004), (0, -long - 0.155, 0)], 0.0013, 5)
            w.tube('wire#d8d2c0', [(-0.036, -long - 0.030, 0), (-0.03, -long - 0.055, 0), (0, -long - 0.10, 0), (0.03, -long - 0.055, 0), (0.036, -long - 0.030, 0)], 0.0011, 5)
    # a stepped shelf with hands on stands
    w.box('velvet#3a0f16', -0.78, 0, -0.30, 0.20, 0.10, -0.06, 0.004)
    signs = [(2, (4, 4, 6, 8), 8), (0, (58, 62, 64, 66), 2), (1, (4, 62, 64, 64), 52), (3, (4, 5, 62, 64), 52), (4, (34, 30, 26, 22), 26)]
    for k, (mat, curls, th) in enumerate(signs):
        x = -0.68 + k * 0.185
        with w.push(move(x, 0.10, -0.18) @ rot_y(float(rng.uniform(-18, 18)))):
            w.lathe('black', [(0, 0), (0.044, 0), (0.046, 0.004), (0.044, 0.012), (0.014, 0.018), (0.010, 0.022)], 32, crease=40)
            w.tube('brushed', [(0, 0.018, 0), (0, 0.075, 0)], 0.007, 14)
            with w.push(move(0, 0.100, 0)):
                hand(w, SKINS[mat], curls, th, k % 2 == 0, 1.05)
        m_.card(w, x + 0.005, 0.10, -0.085, ('左 6800', '右 4200', '左 9500', '右 12000', '木 3300')[k], ('握力よし', '拳のまま', '道案内に', '前は医者', '手彫り')[k], wide=0.095, tall=0.058, stem=0.0, lean=-24)
    # fingers, sorted by length
    m_.tray(w, 'wood1', -0.78, -0.28, 0.04, 0.42, 0.060, 0.010, floor='velvet#3a0f16')
    for q in (-0.655, -0.53, -0.405):
        w.box('wood2', q - 0.003, 0.006, 0.050, q + 0.003, 0.050, 0.410, 0.001)
    w.box('wood2', -0.770, 0.006, 0.227, -0.290, 0.050, 0.233, 0.001)
    for i in range(4):
        for j in range(2):
            for q in range(11):
                l = (0.72, 0.85, 0.98, 1.1)[i]
                x, z = -0.7175 + i * 0.125 + float(rng.uniform(-0.030, 0.030)), (0.085 if j == 0 else 0.272) + float(rng.uniform(0, 0.05))
                with w.push(move(x, 0.018 + 0.0030 * q, z) @ rot_y(float(rng.normal(0, 16))) @ rot_x(90) @ rot_y(float(rng.uniform(0, 360)))):
                    finger(w, SKINS[int(rng.integers(0, 8))], (0.040 * l, 0.027 * l, 0.022 * l), 0.0086, float(rng.uniform(0, 9)), fine=0)
    m_.card(w, -0.53, 0.055, 0.060, '指 一本 300', '十本で 2500', wide=0.15, tall=0.068, stem=0.02)
    # eyes on velvet, most of them looking at whoever pays
    m_.tray(w, 'paint#16161a', -0.24, 0.20, 0.08, 0.42, 0.030, 0.008, floor='velvet#101c30')
    for i in range(6):
        for j in range(4):
            x, z = -0.1875 + i * 0.067, 0.132 + j * 0.078
            with w.push(move(x, 0.008, z)):
                w.lathe('velvet#101c30', [(0.020, 0.0), (0.022, 0.006), (0.018, 0.011), (0.012, 0.007)], 24)
            if (i, j) == (4, 1):
                continue
            look = np.array([-0.15, 0.95, 0.75]) if (i, j) != (1, 2) else np.array([0.9, 0.5, -0.2])
            look = look + rng.normal(0, 0.10, 3)
            look /= np.linalg.norm(look)
            k = len(EYED)
            at = np.array([x, 0.0235, z])
            ball(w, f'eye{k:02d}', 0.0135, tuple(at), 18)
            EYED.append((w.at[:3, :3] @ at + w.at[:3, 3], look, k))
    m_.card(w, 0.10, 0.030, 0.095, '目 各 1800', 'よく見えた', wide=0.13, tall=0.062, stem=0.015)
    # one hand writes, and nobody asked it to
    with w.push(move(0.47, 0, 0.17) @ rot_y(-9)):
        w.box('note0', -0.115, 0, -0.155, 0.115, 0.011, 0.155, 0.001)
        w.box('note', -0.112, 0.0112, -0.152, 0.112, 0.0120, 0.152, 0.0003)
        for k in range(15):
            w.tube('steel', [(-0.098 + k * 0.014, 0.004 + 0.0085 * np.sin(t) + 0.004, -0.156 + 0.0085 * np.cos(t)) for t in np.linspace(0, 2 * np.pi, 11)[:-1]], 0.0008, 5, closed=True)
    with w.push(move(0.66, 0.058, 0.30) @ rot_y(58) @ rot_x(-82) @ rot_z(0) @ rot_y(180) @ rot_y(-24)):
        hand(w, 'paint#d9b79c', (38, 40, 44, 48), 34, False, 1.0)
        arm(w, 'paint#d9b79c', 0.15)
    w.tube('paint#16161a', [(0.515, 0.0135, 0.205), (0.570, 0.120, 0.232)], 0.0042, 12)
    w.tube('brass', [(0.5125, 0.0128, 0.2040), (0.5160, 0.0165, 0.2055)], 0.0016, 8)
    m_.card(w, 0.44, 0, -0.03, '非売品', '勝手に書きます', wide=0.15, tall=0.085, stem=0.02)
    # a tin of screws, pliers, oil
    with w.push(move(0.70, 0, -0.06)):
        w.lathe('paint#2f5a44', [(0, 0), (0.050, 0), (0.052, 0.003), (0.052, 0.070), (0.050, 0.072), (0.047, 0.070), (0.047, 0.050), (0, 0.050)], 40, crease=40)
        for _ in range(40):
            r, t = 0.038 * np.sqrt(rng.uniform()), rng.uniform(0, 6.28)
            with w.push(move(r * np.cos(t), 0.052 + rng.uniform(0, 0.012), r * np.sin(t)) @ rot_y(rng.uniform(0, 360)) @ rot_x(rng.uniform(60, 120))):
                w.lathe('steel', [(0.0010, 0), (0.0012, 0.009), (0.0026, 0.0095), (0.0026, 0.011), (0, 0.0115)], 8)
    with w.push(move(0.58, 0, -0.16)):
        w.lathe('paint#c8a41c', [(0, 0), (0.026, 0), (0.027, 0.003), (0.027, 0.080), (0.010, 0.100), (0.006, 0.104), (0.0016, 0.165), (0, 0.166)], 30, crease=40)
    with w.push(move(0.32, 0, -0.16)):
        w.box('paint#3a3c40', -0.060, 0, -0.10, 0.060, 0.17, 0.08, 0.010)
        w.box('black', -0.046, 0.095, 0.0802, 0.046, 0.155, 0.0820, 0.001)
        w.box('lit', -0.040, 0.101, 0.0820, 0.040, 0.149, 0.0826, 0.0004)
        for k in range(3):
            with w.push(move(-0.034 + 0.034 * k, 0.055, 0.080) @ rot_x(90)):
                w.lathe('black', [(0.011, 0), (0.011, 0.010), (0.009, 0.012), (0, 0.012)], 20)


def age(s):
    import wear as a
    from type import write
    p = a.basics(s, 0.24)
    t = a.tints(s)
    x, y, z = s.P.T
    nap = s.noise(0.0016, 5, 3)
    s.lay(s.of('velvet'), t * (0.55 + 0.9 * nap)[:, None], 0.95)
    s.high += s.of('velvet') * (nap - 0.5) * 0.0006
    s.lay(s.of('wire'), t, 0.4)
    s.lay(s.of('dark'), (0.06, 0.062, 0.068), 0.32, 0.9)
    for k in range(2):
        a.boards(s, f'wood{k + 1}', 60 + k, (0.24, 0.13, 0.06), 0.55)
    # what wears through where a hand has held things
    a.scratches(s, p + s.of('brushed', 'glaze'), 260, seed=15, long=0.02)
    a.chips(s, p * (1 - s.of('rubber')), seed=16, much=0.42, size=0.006, thick=0.0001, bare=(0.45, 0.45, 0.46))
    # hair cracks in the porcelain
    crack = np.abs(s.noise(0.030, 17, 3) - 0.5)
    s.lay(s.of('glaze') * (crack < 0.006), (0.22, 0.18, 0.14), 0.5)
    hues = ((0.10, 0.22, 0.42), (0.13, 0.065, 0.025), (0.10, 0.26, 0.13), (0.30, 0.31, 0.33), (0.34, 0.16, 0.03))
    for at, look, k in EYED:
        on = s.of(f'eye{k:02d}')
        q = np.clip(((s.P - at) @ look) / 0.0135, -1, 1)
        ang = np.degrees(np.arccos(q))
        vein = np.abs(s.noise(0.0028, 30 + k, 3) - 0.5)
        s.lay(on, (0.80, 0.77, 0.72), 0.05)
        s.lay(on * (vein < 0.02) * np.clip((ang - 45) / 40, 0, 1) * 0.7, (0.55, 0.06, 0.04), 0.05)
        spoke = 0.55 + 0.9 * s.noise(0.0009, 31 + k, 2)
        s.lay(on * (ang < 27), np.array(hues[k * 7 % 5]) * spoke[:, None], 0.03)
        s.lay(on * ((ang < 28.5) & (ang > 25.5)), (0.02, 0.02, 0.025), 0.03)
        s.lay(on * (ang < 11), (0.002, 0.002, 0.002), 0.02)
    s.lay(s.of('note0'), '#8a8474', 0.9)
    s.lay(s.of('note'), '#f2ecd8', 0.85)
    def page(d, w, h):
        for i in range(13):
            d.line((40, 150 + i * 92, w - 40, 150 + i * 92), (120, 150, 190, 130), 3)
        for i in range(8):
            write(d, '家に帰りたい', 60 + (i * 37) % 50, 66 + i * 92, 78, '#16203a', 'yuji-mai', 400)
        write(d, '家に', 84, 66 + 8 * 92, 78, '#16203a', 'yuji-mai', 400)
    b = np.radians(-9)
    r = np.array([np.cos(b), 0, -np.sin(b)]); up = np.array([-np.sin(b), 0, -np.cos(b)])
    s.stamp(a.label(960, 1300, page), (0.47, 0.012, 0.17), r, up, 0.222, depth=0.003, rough=0.85, wear=s.of('note'))
    lit = s.of('lit')
    wave = np.exp(-((y - 0.125 - 0.012 * np.sin((x - 0.32) * 420) * np.exp(-((x - 0.325) / 0.015) ** 2)) / 0.0011) ** 2)
    s.lay(lit, (0.004, 0.03, 0.014), 0.1)
    s.glow = ((lit * (0.05 + wave))[:, None] * np.array([0.25, 1.0, 0.5])).astype(np.float32)
    m_.cards(s)
    a.grime(s, 0.45)
    a.dust(s, 0.30)


GLOW = 2.0
