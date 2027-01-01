"""What has gathered on the wall of a noodle bar in forty years: photos, signed boards, a clock, a calendar. 2.1 x 1.25 m. Origin: middle, on the wall, looks toward +z. See wallpics.md."""
import numpy as np
from kit import circle, move, rot_x, rot_z, rounded

EYES = [((0.4, 0.1, 2.4), (0, 0, 0), 42), ((-0.45, 0.15, 0.95), (-0.45, 0.05, 0), 46)]
BEVEL = 0.001
NEAR = 0.02
FAR = 0.3
SCALE = {'frame': 0.9, 'pic': 1.3, 'board': 1.2, 'rim': 1.1, 'face': 1.4, 'hand': 1.0, 'paper': 1.2, 'pin': 1.0, 'glass': 1.0}
# kind, x, y, wide, high, tilt
HUNG = [('shop', -0.78, 0.30, 0.46, 0.34, 1.2), ('crew', -0.80, -0.16, 0.42, 0.32, -1.6), ('bowl', -0.36, 0.36, 0.24, 0.30, -0.8), ('mole', -0.37, -0.02, 0.22, 0.28, 2.0), ('race', -0.40, -0.40, 0.34, 0.24, -1.0),
        ('sign0', 0.02, 0.40, 0.242, 0.272, 1.0), ('sign1', 0.30, 0.42, 0.242, 0.272, -2.2), ('sign2', 0.03, 0.09, 0.242, 0.272, -1.4), ('sign3', 0.31, 0.11, 0.242, 0.272, 3.0), ('sign4', 0.02, -0.22, 0.242, 0.272, 0.6), ('sign5', 0.30, -0.20, 0.242, 0.272, -0.8),
        ('moon', 0.80, 0.02, 0.44, 0.62, 0.9), ('cal', 0.60, -0.46, 0.22, 0.30, 0.0), ('blank', -0.80, -0.50, 0.26, 0.20, -3.0)]
AT = []


def build(w):
    AT.clear()
    for k, (kind, x, y, a, b, tilt) in enumerate(HUNG):
        with w.push(move(x, y, 0.003 + 0.001 * (k % 3)) @ rot_z(tilt)):
            if kind.startswith('sign'):
                w.extrude(f'board{k}', rounded(a, b, 0.004, 3), 0, 0.003, 0.0005)
                z = 0.003
            elif kind == 'cal':
                w.box(f'paper{k}', -a / 2, -b / 2, 0, a / 2, b / 2, 0.004, 0.0005)
                w.box('rim', -a / 2, b / 2 - 0.012, 0.002, a / 2, b / 2 + 0.006, 0.008, 0.001)
                w.grid('paper90', (-a / 2, -b / 2, 0.0045), (a / 2, -b / 2, 0.0045), (-a / 2, b / 2 - 0.012, 0.0045), 8, 10, bend=lambda p, s, t: p + np.stack([0 * s, 0 * s, 0.022 * (1 - t) ** 3 * s ** 2], 1))
                z = 0.0045
            else:
                f = 0.016 if kind != 'moon' else 0.022
                for x0, y0, x1, y1 in ((-a / 2, b / 2 - f, a / 2, b / 2), (-a / 2, -b / 2, a / 2, -b / 2 + f), (-a / 2, -b / 2 + f, -a / 2 + f, b / 2 - f), (a / 2 - f, -b / 2 + f, a / 2, b / 2 - f)):
                    w.box(f'frame{k}', x0, y0, 0, x1, y1, 0.016, 0.003)
                w.quad(f'pic{k}', (-a / 2 + f, -b / 2 + f, 0.007), (a / 2 - f, -b / 2 + f, 0.007), (a / 2 - f, b / 2 - f, 0.007), (-a / 2 + f, b / 2 - f, 0.007))
                z = 0.007
                with w.push(move(0, b / 2 + 0.022, 0)):
                    w.extrude('pin', circle(0.004, 10), 0, 0.012)
                w.tube('pin', [(-a * 0.3, b / 2 - 0.002, 0.004), (0, b / 2 + 0.024, 0.006), (a * 0.3, b / 2 - 0.002, 0.004)], 0.0007, 5)
            AT.append((w.at.copy(), z))
    # a clock that stands at ten to three, and has for years
    with w.push(move(0.60, 0.50, 0)):
        w.extrude('face', circle(0.128, 64), 0.0, 0.016)
        with w.push(rot_x(90)):
            w.lathe('rim', [(0.126, 0.0), (0.146, 0.0), (0.150, 0.010), (0.148, 0.030), (0.140, 0.036), (0.130, 0.030), (0.126, 0.018)], 64)
        for deg, long, wide, z in ((-85, 0.066, 0.0075, 0.020), (-300, 0.098, 0.0055, 0.0225), (-132, 0.104, 0.0016, 0.025)):
            with w.push(rot_z(deg)):
                w.box('hand', -wide / 2, -0.018, z, wide / 2, long, z + 0.0012, 0.0003)
        w.extrude('hand', circle(0.006, 16), 0.018, 0.028)
    # ring of an old tack, a paper fortune, a strip of tape with nothing under it any more
    for x, y in ((0.52, 0.22), (0.47, -0.07), (-0.18, 0.18), (-0.58, -0.36)):
        with w.push(move(x, y, 0)):
            w.extrude('pin', circle(0.005, 12), 0, 0.006, 0.001)


def printed(kind, W, H):
    """A photo from art/props/photos, cropped to its frame and aged like a print: the game's own pictures of this street."""
    from PIL import Image, ImageDraw, ImageFilter
    im = Image.open(f'art/props/photos/{kind}.jpg').convert('RGB')
    k = max(W / im.width, H / im.height)
    im = im.resize((int(np.ceil(im.width * k)), int(np.ceil(im.height * k))), Image.LANCZOS)
    x, y = (im.width - W) // 2, (im.height - H) // 2
    im = im.crop((x, y, x + W, y + H))
    q = np.asarray(im, np.float32) / 255
    rng = np.random.default_rng(len(kind))
    q += rng.normal(0, 0.022, q.shape[:2] + (1,))
    gray = q.mean(-1, keepdims=True)
    sepia, much = {'shop': ((1.10, 0.96, 0.74), 1.0), 'crew': ((1.06, 0.98, 0.84), 0.75), 'race': ((1.08, 0.97, 0.80), 0.5), 'mole': ((1.05, 0.98, 0.86), 0.15)}.get(kind, ((1.04, 1.0, 0.92), 0.1))
    q = q + (gray * np.array(sepia) - q) * much
    # old prints have no black any more
    q = np.clip(0.10 + 0.86 * q ** 0.82, 0, 1)
    im = Image.fromarray((q * 255).astype(np.uint8))
    d = ImageDraw.Draw(im)
    if kind == 'crew':
        # one face has been scratched out
        cx, cy = W * SCRATCH[0], H * SCRATCH[1]
        for _ in range(26):
            a, r = rng.uniform(0, np.pi), W * 0.045
            o = rng.normal(0, r * 0.35, 2)
            d.line((cx + o[0] - r * np.cos(a), cy + o[1] - r * np.sin(a), cx + o[0] + r * np.cos(a), cy + o[1] + r * np.sin(a)), (238, 232, 220), 4)
    rim = int(W * 0.03)
    d.rectangle((0, 0, W - 1, H - 1), None, (236, 228, 208), rim)
    return np.asarray(im.convert('RGBA'), np.float32) / 255


SCRATCH = (0.5, 0.3)
PHOTOS = ('shop', 'crew', 'bowl', 'mole', 'race')


def photo(d, w, h, kind):
    from type import write
    if kind == 'moon':               # a beer poster older than the beer
        d.rectangle((0, 0, w, h), '#16351f')
        d.ellipse((w * 0.14, h * 0.07, w * 0.86, h * 0.07 + w * 0.72), '#e8c040')
        d.ellipse((w * 0.02, h * 0.05, w * 0.70, h * 0.05 + w * 0.68), '#16351f')
        x, y = w * 0.60, h * 0.30
        d.polygon([(x - 110, y), (x + 110, y), (x + 92, y + 330), (x - 92, y + 330)], '#e09a18')
        d.rectangle((x - 112, y - 8, x + 112, y + 66), '#fff6e0')
        for q in range(6):
            d.ellipse((x - 130 + q * 42, y - 52, x - 66 + q * 42, y + 22), '#fff6e0')
        d.arc((x + 74, y + 74, x + 190, y + 250), 270, 90, '#e09a18', 22)
        write(d, '新月ビール', w / 2, int(h * 0.70), 150, '#efe6cc', 'dela-gothic-one', 400, middle=True)
        write(d, '満ちるまで、もう一杯。', w / 2, int(h * 0.86), 66, '#e8c040', 'yuji-mai', 400, middle=True)
    elif kind == 'cal':                # every day crossed out up to one that isn't on it
        d.rectangle((0, 0, w, h), '#f6f2e4')
        write(d, '13月', w / 2, 20, 120, '#a81a14', 'dela-gothic-one', 400, middle=True)
        for k in range(35):
            a, b = 46 + (k % 7) * (w - 92) / 6.0, 210 + (k // 7) * 88
            if k < 31:
                write(d, str(k + 1), a, b, 44, '#a81a14' if k % 7 == 0 else '#1a1a1c', weight=800, middle=True)
            if k < 23:
                d.line((a - 26, b + 8, a + 26, b + 50), '#c3161c', 6); d.line((a + 26, b + 8, a - 26, b + 50), '#c3161c', 6)
        write(d, '東港米店', w / 2, h - 76, 50, '#1a1a1c', weight=800, middle=True)
    elif kind == 'blank':
        d.rectangle((0, 0, w, h), '#cfc4a6')
        d.rectangle((w * 0.12, h * 0.14, w * 0.88, h * 0.86), '#e6dcc0')


def signed(d, w, h, k):
    """Boards that guests have signed: a brush that was in a hurry, a date, a red seal."""
    from type import write
    rng = np.random.default_rng(70 + k)
    d.rectangle((0, 0, w, h), '#f2ecda'); d.rectangle((0, 0, w - 1, h - 1), None, '#c9a040', 10)
    ink = ('#15120f', '#15120f', '#1a2450', '#15120f', '#a81a14', '#15120f')[k]
    # a name in a few wet strokes, each letter into the next, then a tail that runs out of ink
    names = ('月野', '山海', '水無瀬', '', '鬼丸', '隣')[k]
    size = (330, 330, 250, 0, 340, 430)[k]
    for q, c in enumerate(names):
        write(d, c, w * 0.40 + (q - (len(names) - 1) / 2) * size * 0.10, h * 0.16 + q * size * 0.72, size, ink, 'yuji-mai', 400, middle=True)
    def brush(pts, fat, dry=0.0):
        pts = np.array(pts, float)
        u = np.linspace(0, 1, 90)
        n = len(pts) - 1
        from math import comb
        line = sum(comb(n, i) * ((1 - u) ** (n - i) * u ** i)[:, None] * p for i, p in enumerate(pts))
        for i, (a, b) in enumerate(line):
            r = fat * (0.35 + 0.65 * np.sin(np.pi * min(1, u[i] * 1.25 + 0.08)) ** 0.7) * (1 - 0.6 * u[i])
            if rng.random() > dry * u[i]:
                d.ellipse((a - r, b - r, a + r, b + r), ink)
    if k == 3:
        # the one who forgot put the brush down and left
        brush([(w * 0.30, h * 0.40), (w * 0.34, h * 0.42), (w * 0.37, h * 0.50)], 22)
        for a, b, r in ((0.44, 0.60, 9), (0.47, 0.63, 5), (0.43, 0.66, 4)):
            d.ellipse((w * a - r, h * b - r, w * a + r, h * b + r), ink)
    else:
        brush([(w * 0.12, h * 0.74), (w * 0.35, h * (0.60 + 0.03 * k)), (w * 0.30, h * 0.95), (w * 0.68, h * 0.66)], 15, 0.5)
        brush([(w * 0.62, h * 0.18), (w * 0.72, h * 0.36), (w * 0.50, h * 0.50), (w * 0.60, h * (0.60 + 0.02 * k))], 9, 0.3)
    write(d, ('夜鳴き屋さん江', 'うまい！', '忘れられない', '忘れました', '辛い', 'また来ます')[k], w * 0.80, 40, 58, '#1a1a1c', 'yuji-mai', 400, vertical=True)
    write(d, ('歌手', '棋士', '作家', '？', '力士', '隣人')[k], 50, h - 130, 62, '#1a1a1c', 'yuji-mai', 400)
    d.rectangle((w - 150, h - 150, w - 60, h - 60), '#c3161c'); write(d, '月', w - 105, h - 152, 74, '#f2ecda', 'yuji-mai', 400, middle=True)


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    x, y, z = s.P.T
    a.boards(s, 'frame', 71, (0.12, 0.065, 0.032), 0.35)
    s.lay(s.of('rim') + s.of('pin'), (0.55, 0.50, 0.42), 0.28, 1.0)
    s.lay(s.of('hand'), '#15120f', 0.4)
    s.lay(s.of('board') + s.of('paper'), '#f2ecda', 0.8)
    s.lay(s.of('face'), '#efe8d2', 0.25)
    for k, (kind, px, py, w_, h_, _) in enumerate(HUNG):
        m, zz = AT[k]
        on = np.zeros(len(x), np.float32)
        for n in (f'board{k}', f'pic{k}', f'paper{k}') + (('paper90',) if kind == 'cal' else ()):
            if n in s.names:
                on += s.mat == s.names.index(n)
        W = 1000 if kind in ('shop', 'moon', 'crew') else 700
        sheet = printed(kind, W, int(W * h_ / w_)) if kind in PHOTOS else a.label(W, int(W * h_ / w_), lambda d, w, h: signed(d, w, h, int(kind[4])) if kind.startswith('sign') else photo(d, w, h, kind))
        s.stamp(sheet, (m @ np.array([0, 0, zz, 1]))[:3], m[:3, 0], m[:3, 1], w_, depth=0.03, rough=0.10 if f'pic{k}' in s.names else 0.75, wear=np.clip(on, 0, 1))
        # colors that have gone with the years: old photos yellow, paper browns from its rim
        d = np.stack([(x - px) / w_, (y - py) / h_], 1)
        rim = step(0.32, 0.52, np.abs(d).max(1)) * np.clip(on, 0, 1)
        fade = np.clip(on, 0, 1) * (0.05 if kind in PHOTOS else 0.12)
        gray = s.color.mean(1, keepdims=True) * np.array([1.18, 1.0, 0.72])
        s.color += (gray + 0.01 - s.color) * fade[:, None]
        s.lay(rim * 0.30 * (0.4 + s.noise(0.04, 72)), (0.24, 0.14, 0.055), 0.7)
    def dial(d, w, h):
        for q in range(60):
            t = np.radians(q * 6)
            r0, r1 = (0.42, 0.47) if q % 5 == 0 else (0.45, 0.47)
            d.line((w / 2 + w * r0 * np.sin(t), h / 2 - h * r0 * np.cos(t), w / 2 + w * r1 * np.sin(t), h / 2 - h * r1 * np.cos(t)), '#15120f', 9 if q % 5 == 0 else 4)
        for q in range(1, 13):
            t = np.radians(q * 30)
            write(d, str(q if q != 7 else 13), w / 2 + w * 0.345 * np.sin(t), h / 2 - h * 0.345 * np.cos(t) - 52, 78, '#15120f', weight=800, middle=True)
        write(d, '月光', w / 2, h * 0.60, 60, '#a81a14', 'yuji-mai', 400, middle=True)
    s.stamp(a.label(900, 900, dial), (0.60, 0.50, 0.016), (1, 0, 0), (0, 1, 0), 0.252, depth=0.003, rough=0.2, wear=s.of('face'))
    s.lay((s.of('pic') + s.of('face')) * step(0.45, 0.85, s.noise(0.05, 73, 4)) * 0.16, (0.20, 0.13, 0.05), 0.35)
    a.grime(s, 0.35)
    a.dust(s, 1.2)
