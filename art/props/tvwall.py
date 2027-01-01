"""Old televisions on shelves, all of them on, each with a program of its own. 1.62 x 2.34 x 0.44 m. Front toward +z, origin: middle of its foot, at its back. See tvwall.md."""
import numpy as np
import shelfwall
from kit import ball, circle, move, rot_y, rot_z, rounded, smooth

EYES = [((0.95, 1.45, 3.0), (0, 1.12, 0.2), 46), ((-0.35, 1.45, 1.30), (-0.30, 1.28, 0.2), 48)]
BEVEL = 0.002
NEAR = 0.03
FAR = 0.3
SCALE = shelfwall.SCALE
SCALE_IN = {'wall': 0.35, 'shelf': 0.45, 'case': 0.9, 'veneer': 0.9, 'face': 1.0, 'rim': 1.1, 'tube': 1.5, 'chrome': 1.1, 'dark': 0.8, 'lamp': 1.0, 'tag': 2.4, 'plate': 2.2, 'wire': 0.5}
FLOORS = (0.18, 0.70, 1.20, 1.64)
# x, floor, wide, high, kind of case, tone, program; controls sit right ('r') or under the tube ('u')
SETS = [(-0.46, 0, 0.60, 0.470, 'veneer', '6a3a1c', 'r', 'race'), (0.32, 0, 0.72, 0.490, 'case', '1c1c20', 'u', 'soap'),
        (-0.55, 1, 0.42, 0.370, 'case', 'd8401c', 'r', 'static'), (-0.06, 1, 0.50, 0.420, 'veneer', '8a5228', 'r', 'eye'), (0.50, 1, 0.50, 0.430, 'case', 'd8d0bc', 'r', 'bars'),
        (-0.44, 2, 0.58, 0.400, 'case', '2a2a2e', 'r', 'bowl'), (0.06, 2, 0.34, 0.320, 'case', 'e8b020', 'u', 'mole'), (0.49, 2, 0.48, 0.385, 'veneer', '4a2814', 'r', 'you'),
        (-0.53, 3, 0.44, 0.360, 'case', '5a9a8a', 'r', 'moon'), (-0.02, 3, 0.50, 0.400, 'case', '8a8a8c', 'r', 'news'), (0.51, 3, 0.42, 0.350, 'case', 'c83a5a', 'u', 'fish')]
AT = []


def build(w):
    shelfwall.carcass(w)


def skin(w, mat, rows, out=(0, 0, 1)):
    """A closed strip through rings of as many points."""
    v = np.concatenate(rows)
    k, m = len(rows[0]), len(rows)
    i, j = np.meshgrid(np.arange(m - 1), np.arange(k), indexing='ij')
    a, b = (i * k + j).ravel(), (i * k + (j + 1) % k).ravel()
    f = np.concatenate([np.stack([a, b, b + k], 1), np.stack([a, b + k, a + k], 1)])
    n = smooth(v, f)
    if (n @ np.array(out, float)).sum() < 0:
        f, n = f[:, ::-1], -n
    w.add(mat, v, n, np.zeros((len(v), 2)), f)


def set_(w, k, wide, high, kind, tone, where, show):
    a, b, z = wide / 2, high / 2, 0.30
    case = f'{kind}#{tone}'
    w.extrude(case, rounded(wide, high, 0.022 if kind == 'case' else 0.006, 6), 0.02, z, 0.004)
    w.extrude('face', rounded(wide - 0.028, high - 0.028, 0.014, 6), z - 0.002, z + 0.004, 0.0015)
    if where == 'r':
        tw, th, cx, cy = wide * 0.70 - 0.02, high - 0.066, -wide * 0.15 + 0.008, 0.0
    else:
        tw, th, cx, cy = wide - 0.070, high - 0.125, 0.0, 0.040
    ring = lambda q, h, r: np.c_[np.array(rounded(tw + 2 * q, th + 2 * q, r, 8)) + (cx, cy), np.full(len(rounded(tw + 2 * q, th + 2 * q, r, 8)), h)]
    skin(w, 'rim', [ring(0.013, z + 0.003, 0.044), ring(0.012, z + 0.010, 0.043), ring(0.006, z + 0.011, 0.038), ring(0.0, z + 0.0035, 0.034)])
    inner = np.array(rounded(tw, th, 0.034, 8))
    skin(w, f'tube{k}', [np.c_[inner * s + (cx, cy), np.full(len(inner), z + 0.0035 + 0.016 * (1 - s ** 2))] for s in np.maximum(np.linspace(1, 0, 12), 1e-3)])
    AT.append((cx, cy, z, tw, th, show))
    def knob(x, y, r, turn):
        with w.push(move(x, y, z + 0.004)):
            w.extrude('chrome', circle(r, 36), 0, 0.0025, 0.0008)
            w.extrude('dark', circle(r * 0.78, 30), 0.0024, 0.014, 0.002)
            with w.push(rot_z(turn)):
                w.box('chrome', -r * 0.70, -0.003, 0.0135, r * 0.70, 0.003, 0.020, 0.001)
            for t in range(12):
                u = np.radians(t * 30)
                ball(w, 'chrome', 0.0012, (r * 1.22 * np.cos(u), r * 1.22 * np.sin(u), 0.0005), 6)
    if where == 'r':
        x = (cx + tw / 2 + a) / 2 + 0.003
        r = min(0.024, (a - cx - tw / 2) * 0.28)
        knob(x, b - 0.060, r, 25 * k)
        knob(x, b - 0.060 - r * 3.1, r, -40 - 31 * k)
        for i in range(int((high * 0.34) / 0.0085)):
            w.box('dark', x - r * 1.25, -b + 0.050 + i * 0.0085, z + 0.0035, x + r * 1.25, -b + 0.054 + i * 0.0085, z + 0.0052)
        ball(w, 'lamp', 0.0035, (x, -b + 0.036, z + 0.005), 10)
        w.quad(f'plate{k}', (x - r * 1.2, -b + 0.020, z + 0.0046), (x + r * 1.2, -b + 0.020, z + 0.0046), (x + r * 1.2, -b + 0.030, z + 0.0046), (x - r * 1.2, -b + 0.030, z + 0.0046))
    else:
        y = -b + 0.042
        knob(a - 0.050, y, 0.019, 60 - 20 * k)
        knob(a - 0.108, y, 0.015, -25)
        for i in range(5):
            w.box('chrome', -0.02 + i * 0.016, y - 0.008, z + 0.003, -0.008 + i * 0.016, y + 0.008, z + (0.011 if i != 2 else 0.006), 0.0015)
        for i in range(int((a - 0.06) / 0.0085)):
            w.box('dark', -a + 0.030 + i * 0.0085, y - 0.014, z + 0.0035, -a + 0.034 + i * 0.0085, y + 0.014, z + 0.0052)
        ball(w, 'lamp', 0.0035, (0.066, y, z + 0.005), 10)
    for s in (-1, 1):
        w.box('dark', s * a * 0.7 - 0.025, -b - 0.012, 0.05, s * a * 0.7 + 0.025, -b + 0.002, z - 0.03, 0.002)


def inside(w):
    AT.clear()
    shelfwall.walls(w, FLOORS, '3a3a44')
    for k, (x, floor, wide, high, kind, tone, where, show) in enumerate(SETS):
        y = FLOORS[floor] + 0.012
        with w.push(move(x, y + high / 2, 0.02) @ rot_y((-2.2, 1.4, 2.6, -1.0, -3.0, 1.2, 4.0, -1.8, 2.4, 0.6, -2.6)[k])):
            AT_ = len(AT)
            set_(w, k, wide, high, kind, tone, where, show)
            cx, cy, z, tw, th, _ = AT[AT_]
            AT[AT_] = (w.at.copy(), cx, cy, z, tw, th, show)
    # aerials where there's room, and a cat of china that somebody left
    for x, y, lean in ((0.06, FLOORS[2] + 0.332, 0.5), (-0.53, FLOORS[3] + 0.372, 0.9)):
        w.box('dark', x - 0.035, y, 0.10, x + 0.035, y + 0.014, 0.16, 0.004)
        for s in (-1, 1):
            far = (x + s * lean * 0.14, min(y + 0.085, shelfwall.TOP - 0.01 if y > 1.9 else y + 0.085), 0.13 - 0.02 * s)
            w.tube('chrome', [(x + s * 0.012, y + 0.010, 0.13), far], 0.0018, 8)
            ball(w, 'chrome', 0.0034, far, 10)
    for k, (x, y, name, price) in enumerate(((-0.18, 0, '昨夜の番組', '9800'), (0.66, 0, '消しても映る', '4200'), (-0.36, 1, '雪だけ', '1500'), (0.17, 1, '見返します', '6600'), (-0.16, 2, '腹がへる', '7400'), (0.215, 2, '子どもむけ', '3100'), (0.24, 3, '明日の新聞', '非売品'))):
        shelfwall.tag(w, x, FLOORS[y], name, price, 0.388)
    return {}


def photo(name, w, h, lift=1.15):
    from PIL import Image, ImageEnhance
    im = Image.open(f'art/props/photos/{name}.jpg').convert('RGB')
    k = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * k) + 1, round(im.height * k) + 1), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return ImageEnhance.Color(ImageEnhance.Brightness(im.crop((x, y, x + w, y + h))).enhance(lift)).enhance(1.25)


def program(show, d, w, h):
    from type import write as letters
    from PIL import Image, ImageFilter
    rng = np.random.default_rng(len(show) * 7 + ord(show[0]))
    im = d._image
    def write(d, text, x, y, size, ink, *a, **k):
        """Letters that stay inside the picture, however narrow the set."""
        room = (2 * min(x, w - x) if k.get('middle') else w - x) - w * 0.05
        fit = min(size, room / sum(1 if ord(c) > 255 else 0.62 for c in text))
        letters(d, text, x, y + (size - fit) * 0.5, fit, ink, *a, **k)
    def fade(top, low):
        for y in range(h):
            t = y / h
            d.line((0, y, w, y), fill=tuple(int(p * (1 - t) + q * t) for p, q in zip(top, low)))
    def bar(y0, y1, c):
        d.rectangle((0, h * y0, w, h * y1), c)
    if show == 'race':
            for i in range(5):
                y, q = h * (0.10 + i * 0.138), h * 0.138
                d.rectangle((0, y, w, y + q), fill=('#5a3a20', '#6a4626')[i % 2])
                d.line((0, y, w, y), fill='#2a180c', width=6)
                x, c = w * (0.34 + 0.10 * ((i * 3) % 5)), ('#3a2a24', '#8a5a7a', '#2a3a4a', '#6a2a20', '#4a4a30')[i]
                for j in range(7):
                    d.ellipse((x - q * (0.9 + j * 0.45), y + q * (0.55 - 0.08 * (j % 3)), x - q * (0.7 + j * 0.45), y + q * (0.75 - 0.08 * (j % 3))), fill='#8a6238')
                d.ellipse((x - q * 0.85, y + q * 0.16, x + q * 0.75, y + q * 0.90), fill=c)
                d.ellipse((x + q * 0.55, y + q * 0.42, x + q * 0.90, y + q * 0.72), fill='#ff90a0')
                d.ellipse((x + q * 0.30, y + q * 0.34, x + q * 0.40, y + q * 0.44), fill='#0a0808')
                d.pieslice((x - q * 0.25, y + q * 0.02, x + q * 0.55, y + q * 0.62), 180, 360, fill='#ffc020')
                write(d, str(i + 1), x - q * 0.45, y + q * 0.30, q * 0.50, '#ffffff', weight=900)
            d.rectangle((0, 0, w, h * 0.10), '#140c08')
            for i in range(12):
                d.rectangle((w * 0.90 + (i % 2) * 14, h * (0.10 + i * 0.0575), w * 0.90 + (i % 2) * 14 + 14, h * (0.1575 + i * 0.0575)), fill='#ffffff')
            bar(0.80, 0.94, '#a81420')
            write(d, '第八レース 地下一着', w * 0.05, h * 0.815, h * 0.088, '#ffffff', weight=900)
            write(d, '中継', w * 0.04, h * 0.012, h * 0.07, '#ffe27a', weight=900)
    elif show in ('bowl', 'mole'):
        im.paste(photo(show, w, h), (0, 0))
        if show == 'bowl':
            write(d, '誰かの晩ごはん', w * 0.05, h * 0.80, h * 0.115, '#ffffff', 'mochiy-pop-one', 400)
            write(d, '今夜は味噌', w * 0.05, h * 0.06, h * 0.085, '#ffe27a', 'mochiy-pop-one', 400)
        else:
            write(d, 'もぐらの時間', w / 2, h * 0.80, h * 0.13, '#ffffff', 'mochiy-pop-one', 400, middle=True)
    elif show == 'static':
        g = rng.integers(10, 235, (h // 4 + 1, w // 4 + 1), dtype=np.uint8)
        im.paste(Image.fromarray(np.stack([g, g, np.minimum(g + 14, 255)], -1).astype(np.uint8)).resize((w, h), Image.NEAREST), (0, 0))
        # a face that is almost there
        ghost = Image.new('L', (w, h), 0)
        from PIL import ImageDraw
        q = ImageDraw.Draw(ghost)
        q.ellipse((w * 0.32, h * 0.14, w * 0.68, h * 0.90), fill=90)
        for x in (0.42, 0.58):
            q.ellipse((w * (x - 0.05), h * 0.40, w * (x + 0.05), h * 0.50), fill=0)
        q.ellipse((w * 0.44, h * 0.66, w * 0.56, h * 0.74), fill=0)
        im.paste(Image.new('RGB', (w, h), (235, 240, 255)), (0, 0), ghost.filter(ImageFilter.GaussianBlur(w * 0.022)))
    elif show == 'eye':
        fade((20, 6, 10), (60, 12, 20))
        d.ellipse((w * 0.08, h * 0.14, w * 0.92, h * 0.86), fill='#f4ece4')
        d.polygon([(0, 0), (w, 0), (w, h * 0.5), (w * 0.9, h * 0.44), (w * 0.5, h * 0.22), (w * 0.1, h * 0.44), (0, h * 0.5)], fill='#1a0810')
        d.polygon([(0, h), (w, h), (w, h * 0.5), (w * 0.9, h * 0.56), (w * 0.5, h * 0.80), (w * 0.1, h * 0.56), (0, h * 0.5)], fill='#1a0810')
        r = h * 0.26
        d.ellipse((w / 2 - r, h * 0.5 - r, w / 2 + r, h * 0.5 + r), fill='#1f8a7a')
        for t in np.linspace(0, 2 * np.pi, 90, endpoint=False):
            n = r * rng.uniform(0.62, 0.96)
            d.line((w / 2 + r * 0.42 * np.cos(t), h / 2 + r * 0.42 * np.sin(t), w / 2 + n * np.cos(t), h / 2 + n * np.sin(t)), fill=('#7df0d0', '#0c4a44', '#e8c86a')[int(rng.integers(3))], width=3)
        d.ellipse((w / 2 - r * 0.45, h / 2 - r * 0.45, w / 2 + r * 0.45, h / 2 + r * 0.45), fill='#050406')
        d.ellipse((w / 2 + r * 0.10, h / 2 - r * 0.55, w / 2 + r * 0.38, h / 2 - r * 0.27), fill='#ffffff')
    elif show == 'bars':
        for i, c in enumerate(('#d8d8d8', '#d8d020', '#20c8d0', '#20c040', '#c830c0', '#c82828', '#2838c8')):
            d.rectangle((w * i / 7, 0, w * (i + 1) / 7, h * 0.70), c)
        for i in range(12):
            g = int(i * 23)
            d.rectangle((w * i / 12, h * 0.70, w * (i + 1) / 12, h * 0.84), (g, g, g))
        bar(0.84, 1.0, '#101014')
        d.ellipse((w * 0.5 - h * 0.30, h * 0.06, w * 0.5 + h * 0.30, h * 0.66), outline='#ffffff', width=6)
        d.rectangle((w * 0.20, h * 0.28, w * 0.80, h * 0.44), '#101014')
        write(d, '放送は終わりました', w / 2, h * 0.315, h * 0.075, '#ffffff', weight=800, middle=True)
    elif show == 'soap':
        fade((90, 30, 60), (20, 8, 30))
        d.ellipse((w * 0.60, h * 0.06, w * 0.60 + h * 0.34, h * 0.40), fill='#ffe8b8')
        for x, s, hair, coat in ((0.33, 1, '#140a10', '#c8d0e0'), (0.66, -1, '#3a1c10', '#7a1428')):
            cx, r = w * x, h * 0.155
            d.rounded_rectangle((cx - r * 2.0, h * 0.66, cx + r * 2.0, h * 1.2), r, fill=coat)
            d.rectangle((cx - r * 0.35, h * 0.52, cx + r * 0.35, h * 0.72), '#d89a78')
            d.ellipse((cx - r * 1.12, h * 0.24, cx + r * 1.12, h * 0.60), fill=hair)
            d.ellipse((cx - r * 0.78 + s * r * 0.25, h * 0.29, cx + r * 0.78 + s * r * 0.25, h * 0.60), fill='#eab490')
            d.ellipse((cx + s * r * 0.55 - 8, h * 0.42, cx + s * r * 0.55 + 8, h * 0.45), fill='#1a0c0a')
            d.line((cx + s * r * 0.35, h * 0.395, cx + s * r * 0.80, h * 0.385), fill='#1a0c0a', width=6)
            d.ellipse((cx + s * r * 0.64 - r * 0.14, h * 0.525, cx + s * r * 0.64 + r * 0.14, h * 0.540), fill='#a82030')
        write(d, '「きみの考えは全部きこえてた」', w / 2, h * 0.86, h * 0.072, '#ffffff', weight=800, middle=True)
    elif show == 'you':
        # the back of somebody who looks at a wall of screens
        fade((14, 18, 26), (26, 30, 40))
        for i in range(5):
            for j in range(3):
                c = ((220, 90, 80), (90, 190, 220), (230, 200, 110), (120, 220, 150), (200, 120, 220))[int(rng.integers(5))]
                d.rounded_rectangle((w * (0.05 + i * 0.185), h * (0.08 + j * 0.22), w * (0.20 + i * 0.185), h * (0.25 + j * 0.22)), 10, fill=c)
        d.ellipse((w * 0.5 - h * 0.13, h * 0.34, w * 0.5 + h * 0.13, h * 0.66), fill='#08080c')
        d.rounded_rectangle((w * 0.5 - h * 0.30, h * 0.62, w * 0.5 + h * 0.30, h * 1.2), h * 0.12, fill='#08080c')
        write(d, '録画 12:07', w * 0.04, h * 0.86, h * 0.08, '#ff5040', weight=800)
    elif show == 'moon':
        fade((6, 10, 30), (30, 50, 90))
        for _ in range(60):
            x, y = rng.uniform(0, w), rng.uniform(0, h * 0.7)
            d.ellipse((x, y, x + 4, y + 4), fill='#e8f0ff')
        d.ellipse((w * 0.5 - h * 0.28, h * 0.12, w * 0.5 + h * 0.28, h * 0.68), fill='#f4ecd0')
        for x, y, r in ((-0.10, 0.30, 0.05), (0.08, 0.44, 0.07), (0.02, 0.24, 0.03), (-0.12, 0.50, 0.04)):
            d.ellipse((w / 2 + h * (x - r), h * (y - r), w / 2 + h * (x + r), h * (y + r)), fill='#d8cca8')
        bar(0.80, 1.0, '#0a1a3a')
        write(d, '天気 月のち雨', w / 2, h * 0.835, h * 0.105, '#ffffff', weight=800, middle=True)
    elif show == 'news':
        fade((20, 50, 110), (10, 20, 60))
        for i in range(7):
            d.rectangle((w * i * 0.15, h * (0.30 - 0.05 * (i % 3)), w * (i * 0.15 + 0.12), h * 0.8), fill=(30, 66, 130))
        cx, r = w * 0.36, h * 0.15
        d.rounded_rectangle((cx - r * 2, h * 0.58, cx + r * 2, h * 1.1), r * 0.8, fill='#20242c')
        d.polygon([(cx - r * 0.5, h * 0.58), (cx + r * 0.5, h * 0.58), (cx, h * 0.80)], fill='#ffffff')
        d.polygon([(cx - r * 0.12, h * 0.60), (cx + r * 0.12, h * 0.60), (cx, h * 0.80)], fill='#b02030')
        d.ellipse((cx - r * 0.85, h * 0.18, cx + r * 0.85, h * 0.58), fill='#141010')
        d.ellipse((cx - r * 0.72, h * 0.23, cx + r * 0.72, h * 0.59), fill='#e0a884')
        for s in (-1, 1):
            d.ellipse((cx + s * r * 0.34 - 7, h * 0.385, cx + s * r * 0.34 + 7, h * 0.415), fill='#140c0a')
        d.ellipse((cx - r * 0.2, h * 0.50, cx + r * 0.2, h * 0.52), fill='#903030')
        d.rectangle((w * 0.60, h * 0.16, w * 0.94, h * 0.56), '#f4f4f0')
        write(d, '？', w * 0.77, h * 0.20, h * 0.28, '#b02030', weight=900, middle=True)
        bar(0.76, 0.95, '#ffffff')
        write(d, '明日あなたが知ること', w * 0.05, h * 0.79, h * 0.105, '#141a3a', weight=900)
    elif show == 'fish':
        fade((16, 120, 160), (6, 40, 80))
        for _ in range(9):
            x, y, r, s = rng.uniform(0.1, 0.9) * w, rng.uniform(0.15, 0.85) * h, h * rng.uniform(0.05, 0.10), rng.choice([-1, 1])
            c = ('#ff6a1a', '#ffc040', '#f4f4f0')[int(rng.integers(3))]
            d.ellipse((x - r * 1.5, y - r * 0.7, x + r * 1.5, y + r * 0.7), fill=c)
            d.polygon([(x - s * r * 1.3, y), (x - s * r * 2.3, y - r * 0.8), (x - s * r * 2.3, y + r * 0.8)], fill=c)
            d.ellipse((x + s * r * 0.9 - 4, y - r * 0.25 - 4, x + s * r * 0.9 + 4, y - r * 0.25 + 4), fill='#101010')


def paint(s, told):
    import wear as a
    from type import write
    t = shelfwall.paint(s)
    s.lay(s.of('case'), t, 0.38)
    grain = s.noise(0.05, 5, 5, stretch=(1, 9, 9))
    s.lay(s.of('veneer'), t * (0.45 + 1.0 * grain)[:, None], 0.28)
    s.lay(s.of('face'), (0.035, 0.034, 0.036), 0.42)
    s.lay(s.of('rim'), (0.012, 0.012, 0.014), 0.2)
    s.lay(s.of('dark'), (0.010, 0.010, 0.011), 0.5)
    s.lay(s.of('chrome'), (0.68, 0.68, 0.69), 0.16, 1.0)
    s.lay(s.of('plate'), (0.55, 0.50, 0.38), 0.3, 1.0)
    s.lay(s.of('tube'), (0.01, 0.012, 0.012), 0.08)
    s.glow = (s.of('lamp')[:, None] * np.array([1.0, 0.18, 0.06])).astype(np.float32)
    for k, (m, cx, cy, z, tw, th, show) in enumerate(AT):
        W = 1000
        H = round(W * th / tw)
        pic = np.array(a.label(W, H, lambda d, w, h: program(show, d, w, h)))
        # lines of a tube, and its light falling off toward the rim
        y, x = np.mgrid[0:H, 0:W]
        line = 0.80 + 0.20 * np.cos(y * 2 * np.pi / 7)
        far = np.hypot((x / W - 0.5) * 1.5, (y / H - 0.5) * 1.5)
        pic[..., :3] = pic[..., :3] * (line * (1 - 0.42 * np.clip(far, 0, 1.1) ** 3))[..., None]
        at = m @ np.array([cx, cy, z + 0.012, 1.0])
        s.stamp(pic, at[:3], m[:3, 0], m[:3, 1], tw, depth=0.05, rough=0.10, wear=s.of(f'tube{k}'), glow=0.9, steep=0.1)
    s.color = s.color * (1 - 0.96 * s.of('tube'))[:, None]


def shine(s, back):
    tones = dict(race=(1.0, 0.8, 0.6), soap=(0.9, 0.5, 0.6), static=(0.8, 0.9, 1.0), eye=(0.6, 0.9, 0.8), bars=(0.9, 0.9, 1.0), bowl=(1.0, 0.75, 0.45), mole=(1.0, 0.85, 0.6), you=(0.6, 0.7, 0.9), moon=(0.5, 0.65, 1.0), news=(0.5, 0.65, 1.0), fish=(0.3, 0.8, 1.0))
    lamps = [((0, 1.7, 1.1), (0, -0.25, -1), 1.6, 0.5, (1.0, 0.90, 0.80), 9.0)]
    for m, cx, cy, z, tw, th, show in AT:
        at = (m @ np.array([cx, cy, z + 0.035, 1.0]))[:3]
        lamps.append((tuple(at), (0, -0.55, 0.8), tw * 0.8, 0.03, tones[show], 0.5))
    s.seen = s.shoot((0.0, 1.45, 2.6), lamps, back, samples=SAMPLES)
    s.color = s.color * 0.4


SAMPLES = 32
GLOW, GLOW_IN = 1.0, 1.35


def age(s, *_):
    shelfwall.age(s, '夜ふかし電機', 'STILL ON AIR', '#14141c', '#9fe8ff', '#ff8ab0', (0.05, 0.05, 0.06), 'dela-gothic-one')
