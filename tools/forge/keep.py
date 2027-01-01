"""What the Registry keeps memories in: jars with a wire that glows, files, film in cans, boxes with lids, drawers of cards. Everything stands on y = 0 and looks toward +z."""
import numpy as np
import stall as m_
from kit import ball, bend, circle, move, rot_x, rot_y, rot_z, rounded, scale
from stall import soft

SCALE = m_.SCALE | {'frame': 0.45, 'deck': 0.35, 'file': 0.8, 'page': 0.5, 'tin': 0.8, 'carton': 0.6, 'brass': 0.9, 'glass': 0.6, 'wire': 1.2, 'wood': 0.6, 'drawer': 0.8, 'screen': 2.2, 'enamel': 0.7, 'keys': 1.2, 'paper': 0.9, 'fur': 0.7, 'tone': 0.8, 'grille': 0.8, 'rubber': 0.5, 'cord': 0.5}
FILES = ('#2c3a34', '#4a2620', '#26303e', '#5a5140', '#3a3a38', '#6a5a30')
WHEN = ('夏 1987', '初雪', '1994 春', '母の声', '海 1979', '転校', '夜行列車', '2003 秋', '犬の名前', '忘れ物', '祭の夜', '合鍵', '1968', '退職の日', '初めての嘘', '停電', '屋上', '約束', '雨 2011', '台所の歌', '鏡', '駅 二番線', '左手', '引越し')
COUNT = [0]


def name(rng):
    COUNT[0] += 1
    return WHEN[(COUNT[0] * 7) % len(WHEN)]


def jar(w, r=0.040, h=0.165, lit=True, turn=0.0, cap='brass', fine=100):
    """One memory: a glass with a foot and a cap of brass, and a wire inside that is still warm, or isn't."""
    with w.push(rot_y(turn)):
        w.lathe(cap, soft([(0, 0), (r * 1.18, 0), (r * 1.18, 0.006), (r * 1.02, 0.014), (r * 1.02, 0.022)], 1) + [(r * 0.9, 0.024), (0, 0.024)], 26, crease=38)
        for q in range(3):
            w.lathe(cap, [(r * 1.02, 0.008 + q * 0.004), (r * 1.06, 0.010 + q * 0.004), (r * 1.02, 0.012 + q * 0.004)], 26)
        w.lathe(cap, [(0, h - 0.024), (r * 0.9, h - 0.024), (r * 1.06, h - 0.020), (r * 1.06, h - 0.010), (r * 0.8, h - 0.004), (r * 0.28, h - 0.002), (r * 0.28, h + 0.006), (r * 0.18, h + 0.009), (0, h + 0.009)], 26, crease=38)
        for a in (0.5, 2.6, 4.7):
            x, z = r * 1.0 * np.cos(a), r * 1.0 * np.sin(a)
            w.tube(cap, [(x, 0.016, z), (x, h - 0.014, z)], 0.0016, 6)
        # the wire goes up in a screw around a stem of glass
        t = np.linspace(0, 1, fine)
        mat = 'hot' if lit else 'wire'
        w.tube('glassrod', [(0, 0.022, 0), (0, h - 0.022, 0)], r * 0.10, 8)
        w.tube(mat, [(r * (0.52 - 0.12 * np.cos(q * 2 * np.pi)) * np.cos(q * 7 * 2 * np.pi), 0.034 + (h - 0.068) * q, r * (0.52 - 0.12 * np.cos(q * 2 * np.pi)) * np.sin(q * 7 * 2 * np.pi)) for q in t], 0.0017 if lit else 0.0012, 5)


def glasses(w, r=0.040, h=0.165):
    """The clear part of a jar, for the sheet of panes."""
    w.lathe('pane', [(r * 0.96, 0.022), (r * 0.97, 0.030), (r * 0.97, h - 0.030), (r * 0.96, h - 0.022)], 20)


def binder(w, rng, wide, h=0.30, deep=0.25, tone=None, label=True):
    """A file on its back edge: x from 0 to wide."""
    mat = 'file' + (tone or FILES[int(rng.integers(0, 6))])
    w.box(mat, 0, 0, -deep, 0.0035, h, 0, 0.0008); w.box(mat, wide - 0.0035, 0, -deep, wide, h, 0, 0.0008)
    w.box(mat, 0, 0, -0.004, wide, h, 0.0005, 0.0012)
    w.box('page', 0.005, 0.006, -deep + 0.004, wide - 0.005, h - 0.012, -0.006)
    if wide > 0.032:
        with w.push(move(wide / 2, 0.055, 0.0005) @ rot_x(90)):
            w.lathe('brass', [(0.0115, 0), (0.0115, 0.0012), (0.0085, 0.0014), (0.0075, 0.0004)], 20)
            w.lathe('black', [(0.0078, 0.0003), (0, 0.0003)], 16)
    if label:
        m_.card(w, wide / 2, h * 0.50, 0.0003, name(rng), str(int(rng.integers(100, 999))), ink='#1a1a1c', wide=min(wide * 0.84, 0.060), tall=0.085, stem=0.0, lean=0)


def files(w, rng, x0, x1, lean=True, deep=0.25):
    x = x0
    while x < x1 - 0.03:
        b = min(float(rng.choice([0.028, 0.045, 0.052, 0.070])), x1 - x)
        h = float(rng.choice([0.29, 0.305, 0.318]))
        last = x + b > x1 - 0.06
        with w.push(move(x, 0, -0.01 + float(rng.normal(0, 0.006))) @ rot_z(float(-rng.uniform(4, 9)) if lean and last else 0)):
            binder(w, rng, b - 0.0015, h, deep, label=b > 0.03)
        x += b


def can(w, rng, r=0.135, h=0.034, label=True):
    """Film in a flat tin."""
    w.lathe('tin', soft([(0, 0), (r * 0.97, 0), (r, 0.004), (r, h * 0.52)], 1) + [(r * 1.012, h * 0.52), (r * 1.012, h * 0.94), (r * 0.995, h), (r * 0.93, h), (r * 0.92, h * 0.95), (r * 0.35, h * 0.95), (r * 0.34, h), (0, h)], 44, crease=40)
    if label:
        w.box('tape', -0.050, h * 0.16, r * 1.006, 0.050, h * 0.86, r * 1.018)


def cans(w, rng, n, r=0.135):
    for k in range(n):
        with w.push(move(float(rng.normal(0, 0.003)), k * 0.0345, float(rng.normal(0, 0.003))) @ rot_y(float(rng.normal(0, 16)))):
            can(w, rng, r)


def carton(w, rng, a, h, b, tone='#8a8474', lid=True, big=None):
    """An archive box with a lid, a brass frame for its label, tin on the corners. x and z around 0."""
    mat = 'carton' + tone
    w.box(mat, -a / 2, 0, -b / 2, a / 2, h - 0.006, b / 2, 0.003)
    if lid:
        w.box(mat, -a / 2 - 0.004, h - 0.062, -b / 2 - 0.004, a / 2 + 0.004, h, b / 2 + 0.004, 0.003)
    for s in (-1, 1):
        w.box('tin', *sorted((s * (a / 2 + 0.0045), s * (a / 2 - 0.016)))[:1], 0.0, b / 2 - 0.016, sorted((s * (a / 2 + 0.0045), s * (a / 2 - 0.016)))[1], 0.030, b / 2 + 0.0045, 0.001)
    ww, hh = min(a * 0.56, 0.16), min(h * 0.28, 0.068)
    y = (h - 0.062) * 0.46
    w.tube('brass', [(-ww / 2 - 0.004, y - hh / 2 - 0.004, b / 2 + 0.001), (ww / 2 + 0.004, y - hh / 2 - 0.004, b / 2 + 0.001), (ww / 2 + 0.004, y + hh / 2 + 0.004, b / 2 + 0.001), (-ww / 2 - 0.004, y + hh / 2 + 0.004, b / 2 + 0.001)], 0.0026, 6, closed=True)
    m_.card(w, 0, y - hh / 2, b / 2 - 0.0008, big or name(rng), f'第{int(rng.integers(2, 99))}号', ink='#1a1a1c', wide=ww, tall=hh, stem=0.0, lean=0)


def drawers(w, rng, across, up, a=0.155, h=0.125, deep=0.25, out=()):
    """A cabinet of cards. x from 0."""
    W, H = across * a + 0.02, up * h + 0.02
    w.box('wood1', 0, 0, -deep, W, H, -0.014, 0.003)
    for i in range(across + 1):
        w.box('wood1', i * a, 0, -0.014, i * a + 0.020, H, 0, 0.002)
    for j in range(up + 1):
        w.box('wood1', 0.002, j * h, -0.014, W - 0.002, j * h + 0.020, -0.001, 0.002)
    for i in range(across):
        for j in range(up):
            o = 0.12 if (i, j) in out else float(rng.uniform(0, 0.004))
            with w.push(move(i * a + 0.010 + a / 2, j * h + 0.010 + h / 2, o)):
                w.box('drawer', -a / 2 + 0.0115, -h / 2 + 0.0115, -0.012, a / 2 - 0.0115, h / 2 - 0.0115, 0.003, 0.002)
                if o > 0.05:
                    w.box('drawer', -a / 2 + 0.013, -h / 2 + 0.013, -o, a / 2 - 0.013, h / 2 - 0.045, -0.012)
                    for k in range(26):
                        with w.push(move(0, -h / 2 + 0.02, -o + 0.004 + k * 0.0040) @ rot_x(float(rng.normal(-6, 3)))):
                            w.box('page', -a / 2 + 0.018, 0, 0, a / 2 - 0.018, h - 0.045 + (0.008 if k % 6 == 0 else 0), 0.0012)
                w.tube('brass', bend([(-0.022, -h * 0.16, 0.003), (-0.022, -h * 0.20, 0.018), (0.022, -h * 0.20, 0.018), (0.022, -h * 0.16, 0.003)], 0.006, 3), 0.0032, 8)
                m_.card(w, 0, h * 0.02, 0.0028, 'あいうえおかきくけこさしすせそたちつてと'[(i * up + up - 1 - j) % 20], '', ink='#1a1a1c', wide=0.052, tall=0.030, stem=0.0, lean=0)
    return W, H


def basket(w, a, h, b, mat='wire', step=0.032):
    """A wire crate, x and z around 0."""
    for y in np.linspace(0.004, h, max(int(h / step), 2)):
        w.tube(mat, bend([(-a / 2, y, -b / 2), (a / 2, y, -b / 2), (a / 2, y, b / 2), (-a / 2, y, b / 2), (-a / 2, y, -b / 2)], 0.012, 3), 0.0026 if y > h - 0.01 else 0.0016, 6)
    for x in np.arange(-a / 2 + step, a / 2 - step / 2, step):
        w.tube(mat, [(x, h, -b / 2), (x, 0.003, -b / 2), (x, 0.003, b / 2), (x, h, b / 2)], 0.0015, 5)
    for z in np.arange(-b / 2 + step, b / 2 - step / 2, step):
        w.tube(mat, [(-a / 2, h, z), (-a / 2, 0.003, z), (a / 2, 0.003, z), (a / 2, h, z)], 0.0015, 5)


def bear(w, big=1.0):
    """Somebody's, sitting, with a tag on its ear."""
    with w.push(scale(big)):
        f = 'fur#7a5230'
        ball(w, f, 0.062, (0, 0.066, 0), 24, (1, 1.12, 0.86)); ball(w, f, 0.050, (0, 0.166, 0.006), 24, (1.06, 0.96, 0.95))
        ball(w, 'fur#b08a5c', 0.022, (0, 0.155, 0.046), 16, (1.1, 0.85, 0.9)); ball(w, 'black', 0.006, (0, 0.164, 0.065), 10, (1.3, 0.9, 0.7))
        for s in (-1, 1):
            ball(w, f, 0.019, (s * 0.040, 0.207, 0), 14, (1, 1, 0.55)); ball(w, 'fur#b08a5c', 0.011, (s * 0.040, 0.207, 0.007), 12, (1, 1, 0.5))
            ball(w, 'black', 0.0052, (s * 0.019, 0.178, 0.047), 10)
            with w.push(move(s * 0.040, 0.022, 0.058) @ rot_y(s * 18)):
                ball(w, f, 0.025, (0, 0, 0), 16, (0.9, 0.95, 2.0)); ball(w, 'fur#b08a5c', 0.019, (0, 0.002, 0.040), 14, (0.9, 1, 0.5))
            with w.push(move(s * 0.064, 0.090, 0.018) @ rot_z(s * 32)):
                ball(w, f, 0.020, (0, -0.022, 0.006), 14, (0.85, 1.9, 0.9))


def tag(w, x, y, z, big, small='保管', turn=0.0):
    """A card on a string, tied to a thing that somebody remembered with."""
    w.tube('cord', bend([(x, y + 0.055, z - 0.012), (x + 0.004, y + 0.040, z), (x, y + 0.026, z + 0.002)], 0.008, 3), 0.0008, 5)
    m_.card(w, x, y, z, big, small, ink='#a81a14', wide=0.056, tall=0.030, stem=0.0, lean=-6, turn=turn)


def frame(w, a=1.24, h=2.20, b=0.60, levels=(0.10, 0.53, 0.96, 1.39, 1.82)):
    """A bay of steel shelves: posts with holes, decks with a lip."""
    for s in (-1, 1):
        for t in (-1, 1):
            x, z = s * (a / 2 - 0.002), t * b / 2
            w.box('frame', *sorted((x, x - s * 0.036))[:1], 0.0, min(z, z - t * 0.003), sorted((x, x - s * 0.036))[1], h, max(z, z - t * 0.003), 0.0008)
            w.box('frame', min(x, x - s * 0.003), 0.0, min(z, z - t * 0.036), max(x, x - s * 0.003), h, max(z, z - t * 0.036), 0.0008)
            w.box('foot', min(x, x - s * 0.05), 0, min(z, z - t * 0.05), max(x, x - s * 0.05), 0.006, max(z, z - t * 0.05), 0.001)
            for k in range(int(h / 0.05)):
                w.box('black', x - s * 0.018 - 0.0045, 0.035 + k * 0.05, z + t * 0.0001, x - s * 0.018 + 0.0045, 0.050 + k * 0.05, z + t * 0.0005)
    for y in levels:
        w.box('deck', -a / 2 + 0.003, y + 0.022, -b / 2 + 0.006, a / 2 - 0.003, y + 0.025, b / 2 - 0.006)
        for t in (-1, 1):
            z = t * (b / 2 - 0.005)
            w.box('deck', -a / 2 + 0.003, y - 0.012, min(z, z - t * 0.003), a / 2 - 0.003, y + 0.025, max(z, z - t * 0.003), 0.0008)
            for s in (-1, 1):
                with w.push(move(s * (a / 2 - 0.020), y + 0.006, t * (b / 2 + 0.0005)) @ rot_x(90 * t)):
                    w.lathe('bolt', [(0.0065, 0), (0.0065, 0.004), (0, 0.0045)], 6, crease=30)


def paint(s, seed=3):
    """The stuff all of it is made of."""
    import wear as a
    from wear import step
    t = a.tints(s)
    x, y, z = s.P.T
    fr = s.of('frame', 'deck')
    s.lay(fr, np.array([0.115, 0.135, 0.125]) * (0.85 + 0.3 * s.noise(0.08, seed))[:, None], 0.42)
    hole = a.chips(s, fr, seed=seed + 1, much=0.42, size=0.009, thick=0.0001, bare=(0.28, 0.28, 0.28))
    a.rust(s, step(0.62, 0.72, s.noise(0.05, seed + 2)) * fr * 0.55, seed + 3)
    s.lay(s.of('bolt'), (0.45, 0.45, 0.44), 0.35, 0.9)
    f = s.of('file')
    cloth = s.noise(0.0011, seed + 4, 2)
    s.lay(f, t * (0.72 + 0.4 * cloth + 0.3 * (s.noise(0.04, seed + 5) - 0.5))[:, None], 0.7)
    s.high += f * (cloth - 0.5) * 0.00012
    rub = f * step(0.25, 0.8, s.edge)
    s.lay(rub * 0.55, t * 1.9 + 0.05, 0.8)
    page = s.of('page')
    s.lay(page, np.array([0.60, 0.53, 0.40]) * (0.66 + 0.5 * s.noise(0.0012, seed + 6, 2, stretch=(1, 30, 30)))[:, None], 0.9)
    s.lay(s.of('tin'), np.array([0.46, 0.45, 0.42]) * (0.72 + 0.5 * s.noise(0.03, seed + 7, 3))[:, None], 0.34, 0.95)
    a.rust(s, step(0.66, 0.76, s.noise(0.018, seed + 8)) * s.of('tin') * 0.5, seed + 9)
    s.lay(s.of('tape'), np.array([0.62, 0.56, 0.40]) * (0.85 + 0.3 * s.noise(0.01, seed + 10))[:, None], 0.8)
    s.lay(s.of('tape') * (np.sin(x * 900 + 3 * np.sin(y * 300 + x * 60)) > 0.2) * (s.noise(0.006, seed + 11) > 0.42) * 0.8, (0.05, 0.05, 0.07), 0.8)
    c = s.of('carton')
    s.lay(c, t * (0.78 + 0.35 * s.noise(0.05, seed + 12, 3))[:, None], 0.85)
    s.lay(c * step(0.64, 0.74, s.noise(0.035, seed + 13)) * 0.35, t * 0.5, 0.8)
    s.lay(c * step(0.3, 0.8, s.edge) * 0.5, t * 1.5 + 0.06, 0.9)
    b = s.of('brass')
    s.lay(b, np.array([0.56, 0.36, 0.13]) * (0.62 + 0.7 * s.noise(0.012, seed + 14, 3))[:, None], 0.28 + 0.25 * s.noise(0.02, seed + 15), 1.0)
    s.lay(b * np.clip(s.hollow - 0.35, 0, 1) * 1.2, (0.06, 0.05, 0.03), 0.7)
    s.lay(s.of('wire'), (0.40, 0.39, 0.37), 0.35, 0.95)
    s.lay(s.of('glassrod'), (0.30, 0.26, 0.20), 0.1)
    d = s.of('drawer')
    grain = s.noise(0.006, seed + 16, 4, stretch=(0.15, 1, 1))
    s.lay(d, np.array([0.24, 0.135, 0.065]) * (0.6 + 0.85 * grain)[:, None], 0.42)
    a.boards(s, 'wood1', seed + 17, (0.15, 0.085, 0.045), 0.5)
    fur = s.of('fur')
    nap = s.noise(0.0022, seed + 18, 2)
    s.lay(fur, t * (0.55 + 0.9 * nap)[:, None], 0.95)
    s.high += fur * (nap - 0.5) * 0.0016
    s.lay(s.of('tone', 'enamel'), t * (0.88 + 0.24 * s.noise(0.03, seed + 19))[:, None], 0.38)
    s.lay(s.of('paper'), np.array([0.70, 0.67, 0.58]) * (0.85 + 0.25 * s.noise(0.03, seed + 20))[:, None], 0.85)
    s.lay(s.of('cord'), (0.50, 0.40, 0.25), 0.9)
    s.lay(s.of('rubber'), (0.020, 0.020, 0.022), 0.7)
    s.lay(s.of('black'), (0.014, 0.014, 0.016), 0.5)


AMBER = np.array([1.0, 0.46, 0.13])


def warm(s, lamps, near=0.06, much=0.030):
    """What the lit jars throw on their neighbors. lamps: places in the prop's own meters."""
    glow = np.zeros((len(s.P), 3), np.float32)
    for p in lamps:
        to = np.asarray(p, np.float32) - s.P
        d2 = (to ** 2).sum(1)
        on = d2 < 0.36
        face = np.clip((s.G[on] * to[on]).sum(1) / np.sqrt(d2[on] + 1e-6), 0, 1)
        glow[on] += (much * (0.12 + 0.88 * face) / (d2[on] + near ** 2 * 4))[:, None] * AMBER
    glow = np.clip(s.color, 0, 1) * glow
    hot = s.of('hot')[:, None]
    glow = glow * (1 - hot) + hot * np.array([1.0, 0.52, 0.16])
    glow = np.clip(glow, 0, 1).astype(np.float32)
    s.glow = glow if s.glow is None else np.maximum(s.glow, glow)


# What the two kinds of shelf share: the jars that were set down, for their glass and their light, and the decks' upper faces.
LAMPS, JARS = [], []
Y = [v + 0.025 for v in (0.10, 0.53, 0.96, 1.39, 1.82)]


def jars(w, places, rng, r=0.040, h=0.165, dark=0.35):
    for x, y, z in places:
        lit = rng.uniform() > dark
        with w.push(move(x, y, z)):
            jar(w, r, h, lit, float(rng.uniform(0, 360)))
            JARS.append((w.at.copy(), r, h))
            if lit:
                LAMPS.append((w.at @ np.array([0, h / 2, 0, 1]))[:3])


def sides(w):
    """Both faces of the bay, one after the other: each has the room from the middle to its own edge."""
    for turn in (0, 180):
        with w.push(rot_y(turn) @ move(0, 0, 0.27)):
            yield turn
