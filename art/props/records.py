"""A bin of records to flip through, three rows, with more in crates below. 1.16 x 1.12 x 0.74 m. Front toward +z, origin: middle of its foot, at its back. See records.md."""
import numpy as np
from kit import circle, move, rot_x, rot_y, rot_z

EYES = [((0.75, 1.62, 1.75), (0, 0.82, 0.34), 42), ((-0.20, 1.35, 1.05), (-0.18, 0.90, 0.40), 46)]
BEVEL = 0.0015
NEAR = 0.02
FAR = 0.3
SCALE = {'wood': 0.55, 'top': 1.3, 'cover': 3.4, 'side': 0.14, 'low': 0.3, 'divide': 2.0, 'black': 0.4, 'steel': 0.6, 'sign': 1.6, 'foot': 0.2, 'back': 0.2, 'crate': 0.5, 'disc': 1.6, 'label': 2.0}
COLS = (-0.365, 0.0, 0.365)
S = 0.314
LEAN = 13
FRONT = []      # where a whole cover can be seen: middle, which
TOPS = []
COVERS = [
    ('遠い隣人', 'FAR NEIGHBOR', '#0e2a4a', '#ffb24a', 0), ('静寂 第七番', 'SILENCE No. 7', '#e8e2d2', '#1a1a1c', 1), ('モグラ楽団', 'MOLE ORCHESTRA', '#c8401c', '#ffe9c0', 2),
    ('頭から離れない', 'STUCK IN YOUR HEAD', '#ff4f9a', '#1a0a2a', 3), ('深夜バスの歌', 'NIGHT BUS SONGS', '#14141c', '#35d0ff', 4), ('誰かの鼻歌', 'SOMEBODY HUMMING', '#f2c21a', '#6a1a10', 5),
    ('雨、二時間', 'RAIN, TWO HOURS', '#3a5a5e', '#dff4f0', 6), ('忘れた曲', 'THE ONE I FORGOT', '#d8d2c4', '#a81a2e', 7), ('電気羊合唱団', 'ELECTRIC SHEEP CHOIR', '#2a1a4a', '#c8ff6a', 8),
]
SIGNS = ['他人の頭の中', '静けさ', '踊れる悲しみ', '中古の夢', '店長の初恋', '未再生']


def build(w):
    rng = np.random.default_rng(18)
    FRONT.clear(); TOPS.clear()
    for x in (-0.545, 0.545):
        for z in (0.045, 0.695):
            w.box('wood', x - 0.022, 0, z - 0.022, x + 0.022, 0.60, z + 0.022, 0.003)
    for z in (0.045, 0.695):
        w.box('wood', -0.523, 0.10, z - 0.014, 0.523, 0.15, z + 0.014, 0.003)
    w.box('wood', -0.56, 0.150, 0.03, 0.56, 0.168, 0.71, 0.002)
    # the bin: a floor, four walls, two partitions
    w.box('wood', -0.570, 0.575, 0.012, 0.570, 0.595, 0.728, 0.002)
    w.box('wood', -0.580, 0.560, 0.716, 0.580, 0.790, 0.738, 0.004)
    w.box('wood', -0.580, 0.560, 0.000, 0.580, 0.900, 0.020, 0.004)
    for x in (-0.569, 0.569):
        with w.push(move(x, 0, 0) @ rot_y(-90)):
            w.extrude('wood', [(0.020, 0.560), (0.716, 0.560), (0.716, 0.790), (0.020, 0.900)], -0.011, 0.011, 0.003)
    for x in (-0.1825, 0.1825):
        with w.push(move(x, 0, 0) @ rot_y(-90)):
            w.extrude('wood', [(0.020, 0.595), (0.716, 0.595), (0.716, 0.770), (0.020, 0.880)], -0.006, 0.006, 0.002)
    k = 0
    for c, x in enumerate(COLS):
        z = 0.655
        n = 0
        pull = (9, 15, 6)[c]
        while z > 0.10:
            lean = LEAN + float(rng.normal(0, 1.2)) + (9 if n < pull else -2 if n < pull + 4 else 1)
            if n in (pull, pull + 17):      # a card between two kinds of music
                with w.push(move(x, 0.600, z) @ rot_x(-LEAN)):
                    w.box('divide', -0.155, 0, -0.0008, 0.155, 0.352, 0.0008, 0.0004)
                    w.box('divide', -0.075, 0.352, -0.0008, 0.075, 0.382, 0.0008, 0.0004)
                TOPS.append((x, z, n > pull, k)); k += 1
                z -= 0.006
            sx, lift = x + float(rng.normal(0, 0.003)), 0.598 + max(0.0, float(rng.normal(0, 0.004)))
            kind = int(rng.integers(0, 9))
            with w.push(move(sx, lift, z) @ rot_x(-lean) @ rot_z(float(rng.normal(0, 0.5)))):
                thick = 0.0032
                w.box(f'top#{COVERS[kind][2][1:]}', -S / 2, 0.0, -thick, S / 2, S, 0, 0.0006, skip='sn')
                name = f'cover{c}' if n in (0, pull) else f'side{kind}'
                w.quad(name, (-S / 2, 0, 0), (S / 2, 0, 0), (S / 2, S, 0), (-S / 2, S, 0))
                w.quad('side', (S / 2, 0, -thick), (-S / 2, 0, -thick), (-S / 2, S, -thick), (S / 2, S, -thick))
            if n in (0, pull):
                FRONT.append((sx, lift, z, lean, kind if n else (2, 4, 7)[c], name))
            z -= 0.0048 if n not in (pull - 1,) else 0.072
            n += 1
    # the sign on the front, and two crates of cheap ones below
    w.box('sign', -0.50, 0.615, 0.7385, 0.50, 0.745, 0.7397, 0.0005)
    for q, x in enumerate((-0.27, 0.27)):
        with w.push(move(x, 0.168, 0.39) @ rot_y((3, -4)[q])):
            for sx in (-1, 1):
                w.box('crate', min(sx * 0.172, sx * 0.184), 0, -0.24, max(sx * 0.172, sx * 0.184), 0.235, 0.24, 0.002)
            for y in (0.0, 0.085, 0.170):
                for z in (-0.246, 0.234):
                    w.box('crate', -0.184, y, z, 0.184, y + 0.065, z + 0.012, 0.002)
            w.box('crate', -0.172, 0, -0.234, 0.172, 0.010, 0.234)
            z = 0.215
            while z > -0.20:
                kind = int(rng.integers(0, 9))
                with w.push(move(float(rng.normal(0, 0.006)), 0.012, z) @ rot_x(-float(rng.uniform(4, 9)))):
                    w.box(f'low#{COVERS[kind][2][1:]}', -S / 2, 0, -0.0034, S / 2, S, 0, 0.0006)
                z -= float(rng.uniform(0.006, 0.014))
    # one left out on top, half out of its sleeve
    with w.push(move(-0.33, 0.932, 0.225) @ rot_y(24) @ rot_x(-90 - 9)):
        w.box('top#1a1a1c', -S / 2, -S / 2, -0.004, S / 2, S / 2, 0, 0.0006, skip='s')
        w.quad('coverout', (-S / 2, -S / 2, 0), (S / 2, -S / 2, 0), (S / 2, S / 2, 0), (-S / 2, S / 2, 0))
        with w.push(move(0.115, 0.01, -0.0025)):
            w.extrude('disc', circle(0.1505, 90), -0.0008, 0.0008, 0.0003)
            w.extrude('label', circle(0.050, 50), 0.0008, 0.0011)
    OUT[:] = [(-0.33, 0.932, 0.225)]
    from goods import behind
    behind(w, -0.9)


OUT = []


def art(k, W=1000):
    """A cover that nobody has pressed yet."""
    from PIL import Image, ImageDraw
    from type import write
    ja, en, ground, ink, kind = COVERS[k]
    rng = np.random.default_rng(70 + k)
    im = Image.new('RGB', (W, W), ground); d = ImageDraw.Draw(im)
    if kind == 0:
        d.ellipse((230, 330, 770, 870), ink)
        for q in range(9):
            x = 60 + q * 104; h = int(rng.integers(160, 420))
            d.rectangle((x, W - h, x + 84, W), '#081422')
            for j in range(h // 46):
                if rng.random() < 0.5:
                    d.rectangle((x + 16 + 34 * int(rng.integers(0, 2)), W - h + 20 + j * 44, x + 34 + 34 * int(rng.integers(0, 2)), W - h + 42 + j * 44), ink)
    elif kind == 1:
        d.ellipse((487, 560, 513, 586), ink)
    elif kind == 2:
        for q in range(5):
            x = 120 + q * 190; y = 560 + 60 * (q % 2)
            d.ellipse((x - 95, y - 110, x + 95, y + 260), '#4a2a20'); d.ellipse((x - 22, y - 24, x + 22, y + 14), '#ff8aa0')
            for s in (-1, 1):
                d.ellipse((x + s * 42 - 12, y - 52, x + s * 42 + 12, y - 28), '#ffffff'); d.ellipse((x + s * 42 - 6, y - 46, x + s * 42 + 6, y - 34), '#000000')
            d.line((x - 90, y + 110, x + 110, y + 40), '#d8b04a', 26)
        d.rectangle((0, 860, W, W), '#7a1e0c')
    elif kind == 3:
        pts = [(500 + 3.4 * q * np.cos(q / 6), 580 + 3.4 * q * np.sin(q / 6)) for q in np.linspace(0, 104, 500)]
        d.line(pts, ink, 24, 'curve')
    elif kind == 4:
        for q in range(26):
            y = 420 + q * 22
            d.line((0, y, W, y - 180), (20 + q * 2, 30 + q * 5, 50 + q * 6), 3)
        d.rounded_rectangle((180, 460, 820, 800), 46, ink); d.rounded_rectangle((220, 500, 780, 640), 20, '#0a1620')
        for x in (250, 690):
            d.ellipse((x, 690, x + 64, 754), '#ffe9a0')
    elif kind == 5:
        d.pieslice((250, 380, 850, 980), 120, 300, ink); d.ellipse((470, 560, 530, 620), ground)
        for q in range(4):
            d.arc((520 + q * 60, 560 - q * 50, 760 + q * 90, 800 + q * 50), -35, 35, ink, 16)
    elif kind == 6:
        for _ in range(420):
            x, y, l = rng.uniform(0, W), rng.uniform(300, W), rng.uniform(30, 90)
            d.line((x, y, x - l * 0.25, y + l), ink, 3)
    elif kind == 7:
        d.rounded_rectangle((180, 400, 820, 820), 20, ink); d.rounded_rectangle((200, 420, 800, 800), 12, ground)
        write(d, '？', 500, 440, 330, ink, 'dela-gothic-one', 400, middle=True)
    else:
        for q in range(12):
            x, y = 110 + (q % 4) * 260 - (q // 4) * 60, 470 + (q // 4) * 170
            d.ellipse((x - 80, y - 54, x + 80, y + 54), '#f4f0ff'); d.ellipse((x + 50, y - 40, x + 110, y + 20), '#14101c'); d.ellipse((x + 84, y - 20, x + 96, y - 8), ink)
    write(d, ja, 60, 60, 120 if len(ja) < 7 else 100, ink, 'dela-gothic-one', 400)
    write(d, en, 64, 215, 62, ink, 'bebas-neue', 400)
    write(d, '33⅓', W - 150, W - 84, 50, ink if kind not in (2,) else '#ffe9c0', 'bebas-neue', 400)
    # a ring where the record has pressed through its sleeve for years
    px = np.asarray(im, np.float32) / 255
    yy, xx = np.mgrid[0:W, 0:W] / W - 0.5
    r = np.hypot(xx, yy)
    ring = np.exp(-((r - 0.475) / 0.008) ** 2) * (0.35 + 0.5 * np.clip(np.sin(np.arctan2(yy, xx) * 2 + k), 0, 1))
    edge = np.clip(1 - (0.5 - np.maximum(abs(xx), abs(yy))) / 0.012, 0, 1) * 0.7
    k_ = np.clip(ring * 0.5 + edge, 0, 1)[..., None]
    return np.dstack([px * (1 - k_) + np.array([0.80, 0.76, 0.70]) * k_, np.ones((W, W))]).astype(np.float32)


def age(s, *_):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    x, y, z = s.P.T
    grain = s.noise(0.05, 4, 4, stretch=(1, 7, 7))
    wood = s.of('wood')
    s.lay(wood, np.array([0.34, 0.19, 0.09]) * (0.62 + 0.75 * grain)[:, None], 0.42)
    s.lay(s.of('crate'), np.array([0.44, 0.33, 0.20]) * (0.55 + 0.8 * grain)[:, None], 0.75)
    t = a.tints(s)
    s.lay(s.of('top', 'low'), t * (0.75 + 0.5 * s.noise(0.004, 6))[:, None], 0.45)
    s.lay(s.of('top', 'low') * step(0.55, 0.8, s.edge) * 0.8, (0.62, 0.58, 0.50), 0.7)
    s.lay(s.of('side') + s.of('cover'), (0.42, 0.40, 0.36), 0.5)
    for k in range(9):
        from bake import linear
        s.lay(s.of(f'side{k}'), COVERS[k][2], 0.45)
    s.lay(s.of('divide'), '#f4ecd8', 0.6)
    for (px, lift, pz, lean, kind, name) in FRONT:
        up = (0, np.cos(np.radians(lean)), -np.sin(np.radians(lean)))
        s.stamp(art(kind), (px, lift + S / 2 * up[1], pz + S / 2 * up[2]), (1, 0, 0), up, S, depth=0.012, rough=0.28, wear=s.of(name), steep=-2)
    from kit import rot_x as rx, rot_y as ry
    m = (ry(24) @ rx(-99))[:3, :3]
    c = np.array(OUT[0])
    s.stamp(art(8), tuple(c), tuple(m @ np.array([1.0, 0, 0])), tuple(m @ np.array([0, 1.0, 0])), S, depth=0.02, rough=0.28, wear=s.of('coverout'), steep=-2)
    mid = c + m @ np.array([0.115, 0.01, -0.0025])
    d = s.P - mid
    r = np.hypot(d @ (m @ np.array([1.0, 0, 0])), d @ (m @ np.array([0, 1.0, 0])))
    s.lay(s.of('disc'), (0.010, 0.010, 0.011), 0.22 + 0.16 * (np.sin(r * 5200) * 0.5 + 0.5))
    s.high += s.of('disc') * np.sin(r * 5200) * 0.00002
    s.lay(s.of('label'), '#c8401c', 0.5)
    s.lay(s.of('label') * step(0.0045, 0.0035, r), (0.01, 0.01, 0.01), 0.5)
    for (px, pz, _, k) in TOPS:
        up = (0, np.cos(np.radians(LEAN)), -np.sin(np.radians(LEAN)))
        o = np.array([px, 0.600, pz])
        at = o + np.array(up) * 0.366
        s.stamp(a.label(900, 170, lambda d, w, h, k=k: write(d, SIGNS[k % 6], w / 2, 24, 112, ('#a81a14', '#1a3a6a')[k % 2], weight=900, middle=True)), tuple(at), (1, 0, 0), up, 0.148, depth=0.004, rough=0.6, wear=s.of('divide'))
    def head(d, w, h):
        d.rectangle((0, 0, w, h), '#16161a')
        write(d, '耳の記憶', 60, 26, 190, '#ffcf4a', 'dela-gothic-one', 400)
        write(d, 'SECOND HAND SOUND', 980, 44, 120, '#f4f0e4', 'bebas-neue', 400)
        write(d, '試聴は頭の中でどうぞ', 984, 172, 62, '#35d0ff', weight=700)
    s.lay(s.of('sign'), '#16161a', 0.35)
    s.stamp(a.label(2000, 260, head), (0, 0.680, 0.7397), (1, 0, 0), (0, 1, 0), 1.0, depth=0.004, rough=0.35, wear=s.of('sign'))
    s.lay(s.of('foot') + s.of('back'), (0.02, 0.02, 0.02), 0.6)
    worn = step(0.42, 0.75, s.edge) * s.noise(0.03, 21)
    s.lay(wood * worn * 0.8, (0.50, 0.36, 0.22), 0.6)
    a.scratches(s, wood, 160, seed=22, long=0.08)
    a.grime(s, 0.5)
    a.dust(s, 0.35)
