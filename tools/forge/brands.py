"""Labels for things nobody sells: drinks, snacks, noodles. Every name is invented. Each picture is drawn twice too large and shrunk, in millimeters.

  /opt/bpy/bin/python tools/forge/brands.py     every drink's label side by side, in out/forge/look/brands.png
"""
import math
import os
import sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from type import font, write  # noqa: E402

MM = 8  # pixels per millimeter while drawing
DELA, MIN, BRUSH, ROUND, POP, DOT = 'dela-gothic-one', 'shippori-mincho-b1', 'yuji-mai', 'm-plus-rounded-1c', 'mochiy-pop-one', 'dotgothic16'
WEIGHT = {ROUND: 700, MIN: 800, 'kaisei-decol': 700}


def rgb(c):
    return tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))


class Print:
    """A sheet of paper, film or tin to print on. x runs from the middle, y from the top, both in millimeters."""

    def __init__(self, w, h, ground='#ffffff', seed=0, zoom=1.0):
        """zoom: everything is printed that much larger, and the sheet counts as that much smaller."""
        self.w, self.h, self.zoom = w / zoom, h / zoom, zoom
        self.W, self.H = int(w / zoom * MM), int(h / zoom * MM)
        self.im = Image.new('RGBA', (self.W, self.H), rgb(ground) + (255,))
        self.rnd = np.random.default_rng(seed)

    @property
    def d(self):
        d = ImageDraw.Draw(self.im)
        d._image = self.im
        return d

    def px(self, x, y):
        return (x + self.w / 2) * MM, y * MM

    def fade(self, colors, y0=0.0, y1=None):
        """Colors from top to bottom."""
        y1 = self.h if y1 is None else y1
        a, b = int(y0 * MM), int(y1 * MM)
        t = np.linspace(0, len(colors) - 1, b - a)
        c = np.array([rgb(q) for q in colors], float)
        i = np.minimum(t.astype(int), len(colors) - 2)
        row = c[i] + (c[i + 1] - c[i]) * (t - i)[:, None]
        pic = np.broadcast_to(row[:, None], (b - a, self.W, 3)).astype(np.uint8)
        self.im.paste(Image.fromarray(pic), (0, a))

    def band(self, y0, y1, c, x0=None, x1=None):
        a, b = self.px(-self.w / 2 if x0 is None else x0, y0), self.px(self.w / 2 if x1 is None else x1, y1)
        self.d.rectangle((*a, max(a[0], b[0] - 1), max(a[1], b[1] - 1)), rgb(c) + (255,))

    def poly(self, pts, c, alpha=255):
        if alpha < 255:
            over = Image.new('RGBA', self.im.size, (0, 0, 0, 0))
            ImageDraw.Draw(over).polygon([self.px(*p) for p in pts], rgb(c) + (alpha,))
            self.im.alpha_composite(over)
        else:
            self.d.polygon([self.px(*p) for p in pts], rgb(c) + (255,))

    def disc(self, x, y, r, c, ry=None, ring=0):
        a, b = self.px(x - r, y - (ry or r)), self.px(x + r, y + (ry or r))
        self.d.ellipse((*a, *b), None if ring else rgb(c) + (255,), rgb(c) + (255,) if ring else None, int(ring * MM))

    def card(self, x0, y0, x1, y1, c, r=1.0, ring=0):
        self.d.rounded_rectangle((*self.px(x0, y0), *self.px(x1, y1)), r * MM, None if ring else rgb(c) + (255,), rgb(c) + (255,) if ring else None, max(1, int(ring * MM)))

    def words(self, text, x, y, size, c, face=ROUND, weight=None, vertical=False, gap=1.0, rim=None, rim_wide=0.5, slant=0.0, turn=0.0, middle=True, wide=1.0):
        """Words by their middle top, size in millimeters. rim: an outline. slant leans them forward, turn rotates, wide stretches."""
        s = int(size * MM)
        weight = weight or WEIGHT.get(face, 400)
        pad = s
        n = len(text)
        if vertical:
            big = (s * 3, int(s * gap * n + pad * 2))
        else:
            long = sum(font(q, s, face, weight).getlength(q) if q != ' ' else s * 0.3 for q in text) * gap
            big = (int(long + pad * 2), s * 3)
        pic = Image.new('L', big, 0)
        d = ImageDraw.Draw(pic)
        d._image = pic
        write(d, text, big[0] / 2 if vertical or middle else pad, pad * 0.7, s, 255, face, weight, vertical=vertical, gap=gap, middle=not vertical and middle)
        if wide != 1:
            pic = pic.resize((int(big[0] * wide), big[1]), Image.LANCZOS)
        if slant:
            pic = pic.transform(pic.size, Image.AFFINE, (1, slant, -slant * pic.size[1] / 2, 0, 1, 0), Image.BICUBIC)
        if turn:
            pic = pic.rotate(turn, Image.BICUBIC, expand=True)
        cx, cy = self.px(x, y)
        if middle or vertical:
            to = int(cx - pic.size[0] / 2), int(cy - pad * 0.7 * (1 if not turn else 1) - (pic.size[1] - big[1]) / 2)
        else:
            to = int(cx - pad), int(cy - pad * 0.7)
        if rim:
            k = max(3, int(rim_wide * MM) * 2 + 1)
            fat = pic
            for _ in range(max(1, k // 9)):
                fat = fat.filter(ImageFilter.MaxFilter(min(k, 9)))
            self.im.paste(Image.new('RGBA', pic.size, rgb(rim) + (255,)), to, fat)
        self.im.paste(Image.new('RGBA', pic.size, rgb(c) + (255,)), to, pic)

    def bars(self, x, y, w=22, h=12):
        """A bar code on its white card."""
        self.card(x - w / 2, y, x + w / 2, y + h, '#ffffff', 0.5)
        at = x - w / 2 + 2
        while at < x + w / 2 - 2:
            t = self.rnd.choice([0.25, 0.25, 0.5, 0.75])
            self.band(y + 1, y + h - 3, '#111111', at, at + t)
            at += t + self.rnd.choice([0.25, 0.5, 0.75])
        self.words(''.join(str(q) for q in self.rnd.integers(0, 10, 13)), x, y + h - 2.6, 1.9, '#111111')

    def small(self, x, y, w, rows, c='#222222', size=1.55, kind='drink'):
        """What the law wants to read: contents, a table, where to call."""
        text = {'drink': ['品名：清涼飲料水 原材料名：果糖ぶどう糖液糖', '香料、酸味料、ビタミンC、記憶（一部）', '内容量：350ml 賞味期限：缶底に記載', '保存方法：高温・直射日光をさけ夢を見ず', '製造者：日の出飲料株式会社 新月市東港7', 'お客様相談室 0120-000-417', 'あきかんはくずかごへ。', '開缶後はすぐにお飲みください'],
                'food': ['名称：スナック菓子 原材料名：じゃがいも', '植物油、食塩、調味料（アミノ酸等）、香料', '内容量：60g 賞味期限：表面に記載', '直射日光、高温多湿をさけてください', '製造者：夜光食品株式会社 新月市北浜3', 'お客様相談室 0120-000-226', '油で揚げています。開封後はお早めに', '小麦・乳成分を含む']}[kind]
        for i in range(rows):
            self.words(text[i % len(text)][:int(w / size)], x - w / 2, y + i * size * 1.25, size, c, weight=500, middle=False)

    def table(self, x, y, w=20, rows=6, c='#222222'):
        names, much = ['エネルギー', 'たんぱく質', '脂質', '炭水化物', '食塩相当量', 'カフェイン', '夢'], ['43kcal', '0g', '0g', '10.6g', '0.1g', '32mg', '微量']
        self.card(x - w / 2, y, x + w / 2, y + rows * 2.2 + 3.2, c, 0.4, 0.15)
        self.words('栄養成分表示', x, y + 0.6, 1.8, c, weight=700)
        for i in range(rows):
            self.words(names[i % 7], x - w / 2 + 0.8, y + 3.2 + i * 2.2, 1.6, c, weight=500, middle=False)
            self.words(much[i % 7], x + w / 2 - 3.6, y + 3.2 + i * 2.2, 1.6, c, weight=500)
            self.band(y + 3.0 + i * 2.2, y + 3.1 + i * 2.2, c, x - w / 2, x + w / 2)

    def back(self, c='#222222', ground=None, kind='drink'):
        """Print on the sides, left and right of the face."""
        for s in (-1, 1):
            x = s * self.w * 0.36
            wide = min(24, self.w * 0.19)
            if ground:
                self.card(x - wide / 2 - 1, self.h * 0.10, x + wide / 2 + 1, self.h * 0.92, ground, 1)
            if s < 0:
                self.small(x, self.h * 0.13, wide, max(3, int(self.h * 0.28 / 1.95)), c, kind=kind)
                self.bars(x, self.h * 0.55, min(22, wide), min(13, self.h * 0.3))
            else:
                n = min(7, max(2, int((self.h * 0.5 - 4) / 2.2)))
                self.table(x, self.h * 0.13, min(20, wide), n, c)
                self.small(x, self.h * 0.13 + n * 2.2 + 5, wide, max(1, int((self.h * 0.72 - n * 2.2 - 5) / 1.95)), c, kind=kind)

    def leaf(self, x, y, long, turn, c, vein=None):
        t = np.linspace(0, 1, 24)
        half = 0.19 * long * np.sin(t ** 0.8 * np.pi) * (1 - 0.25 * t)
        a = math.radians(turn)
        ca, sa = math.cos(a), math.sin(a)
        pts = [(u * long, h) for u, h in zip(t, half)] + [(u * long, -h) for u, h in zip(t[::-1], half[::-1])]
        self.poly([(x + u * ca - h * sa, y + u * sa + h * ca) for u, h in pts], c)
        if vein:
            self.line([(x, y), (x + long * 0.94 * ca, y + long * 0.94 * sa)], vein, 0.25)
            for u in np.linspace(0.2, 0.8, 6):
                for s in (-1, 1):
                    h = 0.13 * long * math.sin(u ** 0.8 * math.pi)
                    self.line([(x + u * long * ca, y + u * long * sa), (x + (u + 0.09) * long * ca - s * h * sa, y + (u + 0.09) * long * sa + s * h * ca)], vein, 0.14)

    def line(self, pts, c, wide):
        self.d.line([self.px(*p) for p in pts], rgb(c) + (255,), max(1, int(wide * MM)), 'curve')

    def rays(self, x, y, r0, r1, n, c, turn=0.0):
        for k in range(n):
            a, b = 2 * math.pi * k / n + turn, 2 * math.pi * (k + 0.5) / n + turn
            self.poly([(x + r0 * math.cos(a), y + r0 * math.sin(a)), (x + r1 * math.cos(a), y + r1 * math.sin(a)), (x + r1 * math.cos(b), y + r1 * math.sin(b)), (x + r0 * math.cos(b), y + r0 * math.sin(b))], c)

    def bubbles(self, n, y0, y1, c, big=2.0, x0=None, x1=None):
        for _ in range(n):
            x, y = self.rnd.uniform(x0 if x0 is not None else -self.w / 2, x1 if x1 is not None else self.w / 2), self.rnd.uniform(y0, y1)
            r = self.rnd.uniform(0.2, 1) ** 2 * big
            self.disc(x, y, r, c, ring=max(0.13, r * 0.14))
            self.disc(x - r * 0.35, y - r * 0.35, r * 0.18, c)

    def slice(self, x, y, r, peel, flesh, pith='#fff6dc', turn=0.0):
        """A slice of something with a peel."""
        self.disc(x, y, r, peel)
        self.disc(x, y, r * 0.90, pith)
        for k in range(9):
            a, b = 2 * math.pi * (k + 0.07) / 9 + turn, 2 * math.pi * (k + 0.93) / 9 + turn
            t = np.linspace(a, b, 8)
            m = (a + b) / 2
            self.poly([(x + r * 0.10 * math.cos(m), y + r * 0.10 * math.sin(m))] + [(x + r * 0.82 * math.cos(q), y + r * 0.82 * math.sin(q)) for q in t], flesh)

    def wave(self, y, high, long, c, phase=0.0, down=None):
        x = np.linspace(-self.w / 2, self.w / 2, 200)
        top = [(q, y + high * math.sin(2 * math.pi * q / long + phase)) for q in x]
        self.poly(top + [(self.w / 2, down or self.h), (-self.w / 2, down or self.h)], c)

    def grain(self, much=0.03):
        """Ink is never quite even."""
        a = np.asarray(self.im).astype(np.float32)
        n = self.rnd.random((self.H // 3 + 1, self.W // 3 + 1)).astype(np.float32)
        n = np.repeat(np.repeat(n, 3, 0), 3, 1)[:self.H, :self.W, None]
        a[..., :3] *= 1 + (n - 0.5) * much
        self.im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')

    def bare(self, c, near=10):
        """Wherever this color was printed there is no ink, and tin or film shows."""
        a = np.asarray(self.im).copy()
        a[np.abs(a[..., :3].astype(int) - rgb(c)).max(-1) < near, 3] = 0
        self.im = Image.fromarray(a, 'RGBA')

    def done(self, scale=2):
        return np.asarray(self.im.resize((self.W // scale, self.H // scale), Image.LANCZOS), np.float32) / 255


# ---------------------------------------------------------------- drinks. w: once around, h: how high

def tea(p):
    p.fade(['#0d4a25', '#1c7a36', '#8fbf4a'])
    for x, y, l, a, c in ((-15, 4, 26, 62, '#2c8f3f'), (16, 2, 24, 118, '#2c8f3f'), (-6, 52, 20, -75, '#c9dd7a'), (9, 54, 17, -110, '#b5d266')):
        p.leaf(x, y, l, a, c, '#e9f0b8')
    p.card(-9, 7, 9, p.h - 8, '#f6f4e2', 0.6)
    p.card(-8.2, 7.8, 8.2, p.h - 8.8, '#1c6a30', 0.4, 0.25)
    p.words('若葉', 0, 10, 15, '#12401f', BRUSH, vertical=True, gap=0.98)
    p.words('一番摘み', 0, 42, 3.4, '#12401f', MIN)
    p.disc(-14, p.h - 13, 5, '#c2261c')
    p.words('濃', -14, p.h - 17, 6.5, '#ffffff', MIN)
    p.back('#f4f4e0')


def barley(p):
    p.fade(['#f3e3ba', '#f0d59a', '#d79a45'])
    for x in np.linspace(-p.w / 2, p.w / 2, 23):
        h = p.rnd.uniform(14, 26)
        p.line([(x, p.h), (x + 2, p.h - h)], '#a86a1f', 0.3)
        for k in range(7):
            for s in (-1, 1):
                p.leaf(x + 2, p.h - h + k * 1.7, 2.8, -90 + s * 32, '#b9772a')
    p.disc(0, 21, 15.5, '#8a3d12')
    p.disc(0, 21, 14.3, '#f7ecd0', ring=0.5)
    p.words('麦', 0, 7.5, 17, '#fbf1d6', BRUSH)
    p.words('むぎのかぜ', 0, 28.0, 3.0, '#fbf1d6', MIN)
    p.words('麦茶 カフェインゼロ', 0, 41, 3.0, '#6a2d0c')
    p.back('#5a2a0e')


def water(p):
    p.fade(['#e9f6fb', '#cfeaf5', '#7cc4e4'])
    for k, (c, y, a) in enumerate((('#a5d6ea', 22, 9), ('#4f9fc8', 27, 7), ('#1d5f96', 33, 6))):
        x = np.linspace(-p.w / 2, p.w / 2, 60)
        n = np.interp(x, np.linspace(-p.w / 2, p.w / 2, 15), p.rnd.uniform(0, 1, 15))
        p.poly([(q, y - a * m) for q, m in zip(x, n)] + [(p.w / 2, p.h), (-p.w / 2, p.h)], c)
    p.poly([(-16, 33), (-2, 12), (3, 17), (7, 13), (19, 33)], '#1d5f96')
    p.poly([(-2, 12), (-7, 19.5), (-4, 18.5), (-2, 21), (0, 18.5), (3, 20), (5, 17), (7, 18), (9.5, 17), (7, 13), (3, 17)], '#ffffff')
    p.words('氷室', 0, p.h - 25, 11, '#ffffff', MIN)
    p.words('HIMURO NATURAL WATER', 0, p.h - 8, 2.6, '#ffffff', 'bebas-neue', gap=1.15)
    p.words('深さ2000m', -14, 4, 2.6, '#1d5f96')
    p.back('#123f68')


def cola(p):
    p.band(0, p.h, '#b5121b')
    p.wave(p.h * 0.66, 5, p.w / 2, '#f6efe4', 0.4)
    p.wave(p.h * 0.71, 5, p.w / 2, '#8e0b13', 0.4)
    p.bubbles(70, p.h * 0.70, p.h, '#d96a6f', 1.6)
    size = min(17, p.h * 0.27)
    p.words('Kolt', 0, p.h * 0.18, size, '#fff8ea', 'pacifico', turn=7, rim='#6d060c', rim_wide=0.5)
    p.words('コルト・コーラ', 0, p.h * 0.18 + size * 1.52, 3.4, '#fff8ea', POP)
    p.words('SINCE 1987', 0, p.h * 0.90, 2.6, '#f6efe4', 'bebas-neue', gap=1.2)
    p.back('#f6efe4')


def orange(p):
    p.fade(['#ff9a1a', '#ff7a00'])
    p.rays(0, p.h * 0.62, 12, 60, 28, '#ffab35')
    p.slice(-7, p.h * 0.66, 12, '#e85d00', '#ffb02e')
    p.slice(10, p.h * 0.74, 9, '#e85d00', '#ffb02e', turn=0.3)
    p.leaf(0, p.h * 0.5, 10, -35, '#2f8a35', '#bfe08a')
    p.words('ぷるん', 0, 4, 12, '#ffffff', POP, rim='#d43d00', rim_wide=0.9, turn=5)
    p.words('みかん 30%', 0, 20, 3.6, '#7a2400', POP)
    p.back('#5a1c00')


def salt(p):
    p.fade(['#f4f9fc', '#e6f1f8'])
    for k in range(3):
        x = np.linspace(-p.w / 2, p.w / 2, 80)
        y = 20 + k * 6 + 7 * np.sin(2 * np.pi * x / p.w * 2)
        p.line(list(zip(x, y)), ['#0c57b0', '#2f8de0', '#9ed0f5'][k], 4.6 - k)
    p.card(-20, 6, 20, 20, '#0c57b0', 2)
    p.words('SALTA7', 0, 8.2, 8.0, '#ffffff', 'russo-one', slant=0.2)
    p.words('ION SUPPLY', 0, p.h - 14, 3.8, '#0c57b0', 'russo-one', slant=0.2)
    p.words('失ったものを、水に。', 0, p.h - 8, 2.7, '#3a5f86')
    p.back('#123f68')


def lemon(p):
    p.fade(['#fff04a', '#ffdc00'])
    p.bubbles(60, 0, p.h, '#ffffff', 2.4)
    p.slice(0, p.h * 0.60, 15, '#f2b800', '#fff38a', '#fffce0', 0.2)
    p.words('LEMON', 0, 4, 12, '#0f6b3c', 'anton', wide=1.05)
    p.words('90', 0, p.h * 0.60 - 8.5, 13, '#0f6b3c', 'anton', rim='#fffce0', rim_wide=0.8)
    p.words('はじける九十個ぶん', 0, p.h - 7, 2.9, '#0f6b3c', POP)
    p.back('#274a14')


def milktea(p):
    p.band(0, p.h, '#f1e2cc')
    for s in (-1, 1):
        for k in range(3):
            p.line([(s * (13 + k * 1.2), 3), (s * (13 + k * 1.2), p.h - 3)], '#8a4a2c', 0.25)
    p.card(-11.5, 5, 11.5, p.h - 5, '#6b2d1c', 5)
    p.card(-10.3, 6.2, 10.3, p.h - 6.2, '#e6c38e', 4.2, 0.3)
    p.words('夕凪', 0, 10, 10, '#f6e6c8', 'kaisei-decol', vertical=True, gap=1.05)
    p.words('Yunagi', 0, 33, 4.4, '#e6c38e', 'pacifico')
    p.words('ロイヤルミルクティー', 0, 42, 2.1, '#f6e6c8', 'kaisei-decol')
    p.back('#5c2a1a')


def jasmine(p):
    p.fade(['#fdf6d8', '#f4e48e'])
    for _ in range(16):
        x, y, r = p.rnd.uniform(-p.w / 2, p.w / 2), p.rnd.uniform(4, p.h - 4), p.rnd.uniform(2.4, 4.2)
        for k in range(5):
            p.leaf(x, y, r, 72 * k + x * 9, '#ffffff', '#e8dca8')
        p.disc(x, y, r * 0.2, '#e9b93a')
    p.card(-8, 6, 8, p.h - 6, '#157a5e', 0.5)
    p.words('茉莉花茶', 0, 9, 8.6, '#fdf6d8', 'kaisei-decol', vertical=True, gap=1.06)
    p.back('#1d4a3a')


def grape(p):
    p.fade(['#4a1470', '#7a2aa0', '#b04ac0'])
    for i in range(5):
        for k in range(5 - i):
            x, y = (k - (4 - i) / 2) * 7.2, p.h * 0.50 + i * 6.0
            p.disc(x, y, 4.1, '#2c0a48')
            p.disc(x, y, 3.8, '#8a35c4')
            p.disc(x - 1.2, y - 1.2, 1.1, '#e3c2f6')
    p.leaf(-1, p.h * 0.47, 11, -30, '#5fae3a', '#d6efa8')
    p.words('一番星', 0, 5, 10.5, '#ffe25a', DELA, rim='#2c0a48', rim_wide=0.8)
    p.words('ぶどうサイダー', 0, 17.5, 3.6, '#ffffff', POP)
    p.back('#f3e2ff')


def mute(p):
    """For people with too many voices in their heads."""
    p.band(0, p.h, '#f2f2ee')
    p.disc(0, p.h * 0.40, 15, '#111111')
    p.disc(0, p.h * 0.40, 12.5, '#f2f2ee', ring=0.35)
    p.words('静', 0, p.h * 0.40 - 10.8, 17, '#f2f2ee', MIN)
    p.words('MUTE', 0, p.h * 0.40 + 18, 8.5, '#111111', 'bebas-neue', gap=1.25)
    p.words('頭の中に、だれもいない。', 0, p.h * 0.40 + 28, 2.5, '#111111', MIN)
    p.back('#222222')


def night(p):
    p.band(0, p.h, '#0b0d12')
    for k in range(9):
        x = -p.w / 2 + k * p.w / 8
        p.poly([(x, 0), (x + 4, 0), (x - 16, p.h), (x - 20, p.h)], '#171b24')
    p.poly([(4, 6), (-13, p.h * 0.55), (-2, p.h * 0.55), (-7, p.h - 24), (14, p.h * 0.42), (2, p.h * 0.42), (11, 6)], '#c8ff1a')
    p.words('限界', 0, p.h * 0.26, 15, '#ffffff', 'reggae-one', rim='#0b0d12', rim_wide=1.2, slant=0.14)
    p.words('GENKAI', 0, p.h - 20, 7.5, '#c8ff1a', 'russo-one', slant=0.2)
    p.words('ENERGY 300mg', 0, p.h - 9.5, 3.2, '#ffffff', 'bebas-neue', gap=1.15)
    p.back('#c9ccd0')


def pulse(p):
    p.fade(['#e8eaee', '#f8f9fa', '#d6d9de'])
    x = np.linspace(-p.w / 2, p.w / 2, 300)
    y = p.h * 0.56 + np.sin(x * 1.1) * 11 * np.exp(-(((x + 1) % (p.w / 2)) / 9 - 1) ** 2 * 1.5)
    for o, c in ((1.2, '#ffb3cb'), (0, '#ff1f62')):
        p.line([(a, b + o) for a, b in zip(x, y)], c, 1.5)
    p.words('PULSE', 0, 8, 12, '#ff1f62', 'anton', slant=0.15)
    p.words('ゼロシュガー', 0, p.h * 0.56 + 17, 3.8, '#333a44', POP)
    p.words('NEURO SODA', 0, p.h - 12, 4.0, '#333a44', 'bebas-neue', gap=1.2)
    p.back('#333a44')


def black(p):
    p.band(0, p.h, '#15100d')
    p.band(5, 6, '#c69a4a')
    p.band(p.h - 6, p.h - 5, '#c69a4a')
    p.disc(0, p.h * 0.36, 13, '#c69a4a')
    p.disc(0, p.h * 0.36, 12.2, '#15100d')
    p.rays(0, p.h * 0.42, 6.4, 10.5, 24, '#c69a4a')
    p.disc(0, p.h * 0.42, 5.4, '#c69a4a')
    p.band(p.h * 0.42, p.h * 0.42 + 11, '#15100d', -11, 11)
    for k in range(3):
        p.line([(-10 + k * 2, p.h * 0.42 + 1 + k * 1.7), (10 - k * 2, p.h * 0.42 + 1 + k * 1.7)], '#c69a4a', 0.5)
    p.words('夜明け', 0, p.h * 0.56, 9, '#f2e3c2', MIN)
    p.words('DAYBREAK', 0, p.h * 0.56 + 12, 4.2, '#c69a4a', 'bebas-neue', gap=1.3)
    p.words('BLACK 無糖', 0, p.h - 12, 3.2, '#f2e3c2')
    p.back('#c9b48a')


def slight(p):
    p.fade(['#d9b25a', '#f0d68e', '#b98a30'])
    p.card(-14, 8, 14, p.h * 0.62, '#4a1a10', 1)
    p.card(-13, 9, 13, p.h * 0.62 - 1, '#e9cf8c', 0.6, 0.3)
    p.words('夜明け', 0, 13, 8.4, '#f6e6bc', MIN)
    p.words('微糖', 0, 25, 11, '#f6e6bc', DELA)
    p.words('深夜労働者のために', 0, p.h * 0.66, 2.7, '#4a1a10')
    for x, y, a in ((-9, p.h - 14, 0.4), (0, p.h - 11, 1.2), (9, p.h - 15, 0.1)):
        p.disc(x, y, 4.2, '#4a1a10', 3.0)
        p.line([(x - 3.4, y + a), (x, y - 0.4), (x + 3.4, y - a)], '#e9cf8c', 0.5)
    p.back('#3a140c')


def latte(p):
    p.fade(['#7a4526', '#c99462', '#fff4e2'])
    p.wave(p.h * 0.58, 4, p.w / 2, '#fff4e2', 1.0)
    p.words('カフェオレ', 0, 8, 7.4, '#ffffff', POP, rim='#5a2e16', rim_wide=0.6)
    p.disc(0, p.h * 0.56, 12, '#ffffff')
    p.disc(0, p.h * 0.56, 10.4, '#b87a46')
    p.leaf(0, p.h * 0.56 + 8, 15, -90, '#fff4e2', '#b87a46')
    p.words('ミルクたっぷり', 0, p.h - 12, 3.4, '#7a4526', POP)
    p.back('#5a2e16')


def corn(p):
    p.fade(['#ffe16a', '#ffc81e'])
    for i in range(9):
        for k in range(5):
            p.disc(-7.2 + k * 3.6, p.h * 0.40 + i * 3.4, 1.9, '#e89a00', 1.8)
            p.disc(-7.6 + k * 3.6, p.h * 0.40 + i * 3.4 - 0.4, 1.3, '#ffe98a', 1.2)
    for s in (-1, 1):
        p.leaf(s * 2, p.h * 0.40 + 33, 30, -90 - s * -24, '#3f8f3a', '#b9dd88')
    p.words('つぶコーン', 0, 7, 7.6, '#c0241a', POP, rim='#fff7d0', rim_wide=0.8)
    p.words('ポタージュ', 0, 17, 4.4, '#7a3a00', POP)
    p.back('#5a3000')


def beans(p):
    p.band(0, p.h, '#5c1020')
    for x in np.arange(-p.w / 2, p.w / 2, 7):
        for k, y in enumerate(np.arange(2, p.h, 6.1)):
            p.disc(x + (k % 2) * 3.5, y, 2.6, '#6f1a2c', ring=0.3)
    p.card(-10, 8, 10, p.h - 10, '#f4e9d4', 1)
    p.words('おしるこ', 0, 12, 8, '#5c1020', BRUSH, vertical=True, gap=1.04)
    p.back('#f0dcc4')


def melon(p):
    p.fade(['#3fc06a', '#8be08a'])
    for a in range(0, 14):
        x = -p.w / 2 + a * p.w / 13
        p.line([(x + 2 * math.sin(y * 0.3 + a), y) for y in np.linspace(0, p.h, 40)], '#c9f2b6', 0.5)
    p.disc(0, p.h * 0.62, 13, '#ffffff')
    p.disc(0, p.h * 0.62, 11.6, '#35b35f')
    p.disc(0, p.h * 0.55, 6.5, '#fff8e6')
    p.disc(4, p.h * 0.47, 2.0, '#d81f2e')
    p.words('メロンクリーム', 0, 7, 5.6, '#ffffff', POP, rim='#11693a', rim_wide=0.6)
    p.words('SODA', 0, 15, 8, '#11693a', 'anton')
    p.back('#0c4a28')


def plum(p):
    p.band(0, p.h, '#fbeef0')
    for _ in range(13):
        x, y, r = p.rnd.uniform(-p.w / 2, p.w / 2), p.rnd.uniform(3, p.h - 3), p.rnd.uniform(1.6, 3)
        for k in range(5):
            p.disc(x + r * math.cos(k * 1.2566), y + r * math.sin(k * 1.2566), r * 0.72, '#e4527a')
        p.disc(x, y, r * 0.3, '#ffe08a')
    p.words('うめ', 0, 9, 15, '#a3143c', BRUSH, rim='#fbeef0', rim_wide=1.2)
    p.words('すっぱい思い出', 0, p.h - 14, 3.2, '#a3143c', MIN, rim='#fbeef0', rim_wide=0.8)
    p.back('#6a1028')


DRINKS = dict(tea=tea, barley=barley, water=water, cola=cola, orange=orange, salt=salt, lemon=lemon, milktea=milktea, jasmine=jasmine, grape=grape, mute=mute, night=night, pulse=pulse, black=black, slight=slight, latte=latte, corn=corn, beans=beans, melon=melon, plum=plum)


def drink(name, around, high, zoom=1.4):
    """The label of one drink as numbers, for something so far around and so high, in millimeters."""
    p = Print(around, high, seed=len(name) * 31 + ord(name[0]), zoom=zoom)
    DRINKS[name](p)
    p.grain()
    return p.done(1 if zoom > 1.2 else 2)


# ---------------------------------------------------------------- things to eat, and things one needs at three in the morning. w, h: the front

def chips(p, name, sub, colors, ink, flavor, rim='#ffffff'):
    """A bag of crisps: rays, a heap of them, a name that leans."""
    w, h = p.w, p.h
    p.fade(colors)
    p.rays(0, h * 0.62, 8, h, 26, colors[1])
    p.fade([colors[0], colors[0]], 0, h * 0.08)
    for k in range(44):
        y = h * (0.56 + 0.40 * (k / 44) ** 0.7)
        x, r = p.rnd.uniform(-1, 1) * w * (0.20 + 0.9 * (y / h - 0.5)), p.rnd.uniform(10, 15)
        a = p.rnd.uniform(0, 3.1)
        t = np.linspace(0, 2 * np.pi, 24)
        q = [(x + r * math.cos(b) * math.cos(a) - r * 0.62 * math.sin(b) * math.sin(a), y + r * math.cos(b) * math.sin(a) + r * 0.62 * math.sin(b) * math.cos(a)) for b in t]
        p.poly([(u + 0.5, v + 0.9) for u, v in q], '#8a4a10', 120)
        p.poly(q, '#f4c455')
        p.poly([(x + (u - x) * 0.86, y + (v - y) * 0.86) for u, v in q], '#ffdf85')
        for _ in range(7):
            p.disc(x + p.rnd.uniform(-5, 5), y + p.rnd.uniform(-3, 3), p.rnd.uniform(0.2, 0.55), flavor)
    size = min(w * 0.27, w * 0.9 / len(name))
    p.words(name, 0, h * 0.13, size, ink, DELA, rim=rim, rim_wide=1.5, turn=6)
    p.card(-w * 0.36, h * 0.13 + size * 1.45, w * 0.36, h * 0.13 + size * 1.45 + 13, flavor, 6.5)
    p.words(sub, 0, h * 0.13 + size * 1.45 + 1.4, 8.4, '#ffffff', POP)
    p.words('60g', w * 0.36, h * 0.90, 4, ink, weight=800)
    p.words('夜光食品', -w * 0.32, h * 0.90, 4, ink, weight=800)
    p.disc(w * 0.33, h * 0.52, 12, '#ffe600')
    p.disc(w * 0.33, h * 0.52, 11, '#c3161c', ring=0.6)
    p.words('増量', w * 0.33, h * 0.52 - 7.5, 6.5, '#c3161c', DELA)
    p.words('20%', w * 0.33, h * 0.52 + 0.4, 6, '#c3161c', DELA)


def puffs(p):
    w, h = p.w, p.h
    p.fade(['#2b1a5e', '#6a2fb0', '#ff5fa0'])
    for _ in range(40):
        p.disc(p.rnd.uniform(-w / 2, w / 2), p.rnd.uniform(0, h * 0.5), p.rnd.uniform(0.15, 0.5), '#ffffff')
    for _ in range(26):
        x, y, r = p.rnd.uniform(-w * 0.45, w * 0.45), p.rnd.uniform(h * 0.66, h * 0.97), p.rnd.uniform(4, 7.5)
        p.disc(x, y, r, '#f2a23c')
        p.disc(x - r * 0.15, y - r * 0.2, r * 0.8, '#ffcf70')
    p.words('もくもく', 0, h * 0.14, w * 0.19, '#fff3b0', POP, rim='#2b1a5e', rim_wide=1.6, turn=-4)
    p.words('雲のコーンスナック', 0, h * 0.36, w * 0.072, '#ffffff', POP)
    for x in (-11, 11):
        p.disc(x, h * 0.55, 5.2, '#ffffff')
        p.disc(x + 1.2, h * 0.55 + 0.6, 2.4, '#1a1a1c')
    p.disc(0, h * 0.63, 3.2, '#c3161c')


def bar(p, name, sub, ground, ink, band):
    """A chocolate bar lies on its side: the name runs along it."""
    w, h = p.w, p.h
    p.band(0, h, ground)
    p.poly([(-w / 2, h * 0.72), (w / 2, h * 0.50), (w / 2, h * 0.66), (-w / 2, h * 0.88)], band)
    p.words(name, -w * 0.02, h * 0.16, h * 0.42, ink, 'russo-one' if name.isascii() else DELA, slant=0.14, rim=ground, rim_wide=0.9)
    p.words(sub, w * 0.20, h * 0.74, h * 0.15, ink, POP)


def moon(p):
    w, h = p.w, p.h
    p.fade(['#f3ead6', '#e5d3ac'])
    p.disc(0, h * 0.42, w * 0.33, '#c98f3c')
    p.disc(0, h * 0.42, w * 0.31, '#e6b25c')
    for k in range(14):
        a = 2 * math.pi * k / 14
        p.disc(w * 0.27 * math.cos(a), h * 0.42 + w * 0.27 * math.sin(a), 2.2, '#c98f3c')
    p.words('月', 0, h * 0.42 - w * 0.21, w * 0.34, '#8a5516', BRUSH)
    p.words('つきみクッキー', 0, h * 0.74, w * 0.10, '#5a3410', MIN)
    p.words('六枚入り', 0, h * 0.86, w * 0.06, '#5a3410', MIN)


def noodles(p, name, sub, ground, ink, accent):
    """Once around a cup that opens upward."""
    w, h = p.w, p.h
    p.band(0, h, '#f6f2e6')
    p.band(h * 0.10, h * 0.86, ground)
    p.band(h * 0.115, h * 0.135, accent)
    p.band(h * 0.825, h * 0.845, accent)
    x = np.arange(-w / 2, w / 2, 3.2)
    for q in x:
        p.card(q + 0.2, h * 0.885, q + 2.6, h * 0.885 + 2.4, accent, 0.1, 0.35)
    for s in (0, w / 2, -w / 2):
        size = min(17, 46 / max(2, len(name)))
        p.words(name, s, h * 0.24, size, ink, BRUSH if len(name) < 4 else DELA, rim='#f6f2e6' if ink != '#f6f2e6' else '#1a1a1c', rim_wide=0.9)
        p.words(sub, s, h * 0.24 + size * 1.5, 4.0, ink, POP)
        p.card(s - 12, h * 0.68, s + 12, h * 0.68 + 6, accent, 3)
        p.words('熱湯3分', s, h * 0.68 + 0.7, 3.8, '#ffffff', POP)


def sundry(p, name, sub, ground, ink, face=DELA, seen=None):
    """What hangs on a card: batteries, earplugs, masks."""
    w, h = p.w, p.h
    p.band(0, h, ground)
    p.band(0, h * 0.24, ink)
    size = min(h * 0.13, w * 0.9 / max(2, len(name)))
    p.words(name, 0, h * 0.12 - size * 0.6, size, ground, face)
    p.words(sub, 0, h * 0.27, min(4.5, w * 0.9 / len(sub)), ink, weight=700)
    if seen == 'battery':
        for k in range(4):
            x = (k - 1.5) * w * 0.20
            p.card(x - w * 0.08, h * 0.44, x + w * 0.08, h * 0.90, '#1a1a1c', 1.2)
            p.card(x - w * 0.08, h * 0.44, x + w * 0.08, h * 0.56, '#d8902a', 1.2)
            p.card(x - w * 0.03, h * 0.415, x + w * 0.03, h * 0.45, '#c9ccd0', 0.4)
            p.card(x - w * 0.055, h * 0.46, x - w * 0.02, h * 0.88, '#4a4a4e', 0.6)
            p.words('夜光', x + 0.5, h * 0.60, w * 0.08, '#ffffff', vertical=True, weight=800)
    elif seen == 'plugs':
        for s in (-1, 1):
            p.card(s * w * 0.17 - 4, h * 0.50, s * w * 0.17 + 4, h * 0.80, '#ff8a1a', 4)
            p.card(s * w * 0.17 - 5.4, h * 0.74, s * w * 0.17 + 5.4, h * 0.86, '#ffa64a', 4)
    elif seen == 'mask':
        p.card(-w * 0.38, h * 0.48, w * 0.38, h * 0.82, '#f4f6f8', 3)
        for k in range(4):
            p.band(h * (0.54 + k * 0.065), h * (0.54 + k * 0.065) + 0.35, '#c4ccd4', -w * 0.37, w * 0.37)
        for s in (-1, 1):
            p.disc(s * w * 0.38, h * 0.65, w * 0.09, '#dfe4e8', ry=h * 0.13, ring=0.7)
    elif seen == 'cable':
        t = np.linspace(0, 6 * math.pi, 120)
        p.line([(w * (0.20 + 0.03 * math.sin(q * 0.7)) * math.cos(q), h * 0.66 + w * (0.20 + 0.03 * math.sin(q * 0.7)) * math.sin(q)) for q in t], '#f2f2f2', 1.3)
        p.card(-w * 0.30, h * 0.86, -w * 0.10, h * 0.93, '#dadde0', 0.6)
        p.card(w * 0.10, h * 0.86, w * 0.30, h * 0.93, '#dadde0', 0.6)
    elif seen == 'memory':
        p.card(-w * 0.26, h * 0.46, w * 0.26, h * 0.86, '#1a1a1c', 1.5)
        p.card(-w * 0.20, h * 0.50, w * 0.20, h * 0.66, '#39e0c0', 0.8)
        p.words('昨日', 0, h * 0.515, w * 0.15, '#06221e', DOT)
        for k in range(6):
            p.card(-w * 0.20 + k * w * 0.072, h * 0.76, -w * 0.16 + k * w * 0.072, h * 0.86, '#d8b04a', 0.1)


SNACKS = {
    'salt chips': lambda p: chips(p, 'ポテ吉', 'うすしお味', ['#f6b400', '#ffd23e', '#ffe98a'], '#c3161c', '#1f6fc2'),
    'seaweed chips': lambda p: chips(p, 'ポテ吉', 'のり塩味', ['#0f7a3c', '#2ea85a', '#a8e08a'], '#ffffff', '#0a4a26', '#0a4a26'),
    'fire chips': lambda p: chips(p, '火山', '激辛キムチ', ['#1a0808', '#a8140c', '#ff6a1a'], '#ffe600', '#1a0808', '#1a0808'),
    'shrimp': lambda p: chips(p, 'えび丸', 'えびせんべい', ['#ff8fa0', '#ffb3bd', '#fff0ea'], '#b3122e', '#e0526a'),
    'wasabi': lambda p: chips(p, 'ツーン', 'わさび醤油', ['#d9efb0', '#b6db6a', '#f4fbe0'], '#2a5a10', '#3a2414'),
    'puffs': puffs, 'moon': moon,
    'kuro': lambda p: bar(p, 'KURO', 'ビター72%', '#1a0f0c', '#e8c27a', '#5a2a18'), 'nuts': lambda p: bar(p, 'NUTS 9', '九つのナッツ', '#c3161c', '#fff3d6', '#f2a21a'),
    'mint': lambda p: bar(p, 'さむい', 'ミントガム', '#0c8f8a', '#ffffff', '#bff2ec'), 'awake': lambda p: bar(p, 'AWAKE', '眠気よさらば', '#0b0d12', '#c8ff1a', '#2a3016'),
    'caramel': lambda p: bar(p, 'キャラメル', '昔のままの味', '#f0c24a', '#7a2a10', '#fff0c0'), 'milk': lambda p: bar(p, 'ミルク', 'やわらかい', '#3a6fd0', '#ffffff', '#ffffff'),
    'battery': lambda p: sundry(p, '電池', '単3形 4本', '#f4f0e0', '#c3161c', seen='battery'), 'plugs': lambda p: sundry(p, '静 MUTE', '他人の考えが聞こえなくなる耳せん', '#f2f2ee', '#111111', MIN, seen='plugs'),
    'mask': lambda p: sundry(p, 'マスク', '三枚入り ふつうサイズ', '#bfe3f2', '#1d5f96', seen='mask'), 'cable': lambda p: sundry(p, 'CABLE', '1m 急速充電', '#ff6a1a', '#1a1a1c', 'russo-one', seen='cable'),
    'memory': lambda p: sundry(p, '記憶カード', '64時間 録音・録夢', '#1d2233', '#e8f0ff', seen='memory'),
}
CUPS = {
    'soba': lambda p: noodles(p, '夜鳴き', '醤油らーめん', '#b5121b', '#ffffff', '#1a1a1c'), 'curry': lambda p: noodles(p, 'カレ王', 'カレーうどん', '#f2b21a', '#5a1c00', '#c3161c'),
    'sea': lambda p: noodles(p, '東港', 'シーフード', '#1763b5', '#ffffff', '#0d3a70'), 'hell': lambda p: noodles(p, '地獄', '激辛タンメン', '#1a1a1c', '#ff3b22', '#ff3b22'), 'fox': lambda p: noodles(p, 'きつね', 'うどん', '#1c7a36', '#ffffff', '#0d4a25'),
}


def pack(name, wide, high, zoom=1.0):
    p = Print(wide, high, seed=sum(map(ord, name)), zoom=zoom)
    (SNACKS.get(name) or CUPS[name])(p)
    p.grain()
    return p.done(1 if zoom > 1.2 else 2)


# ---------------------------------------------------------------- cards on capsule toy machines

def toy(p, title, line, price, colors, ink, draw, kinds):
    """The card in front of the capsules: what it is, what it costs, every kind there is."""
    w, h = p.w, p.h
    p.fade(colors)
    p.rays(0, h * 0.45, 4, h, 30, colors[-1])
    for k in range(kinds):
        a = k * 2 * math.pi / kinds - 1.2
        draw(p, math.cos(a) * w * 0.29, h * 0.50 + math.sin(a) * h * 0.17, w * 0.13, k)
    size = min(w * 0.22, w * 0.90 / len(title))
    p.words(title, 0, h * 0.045, size, ink, DELA, rim='#17171a' if ink in ('#ffffff', '#ffe08a') else '#ffffff', rim_wide=1.2, turn=3)
    p.card(-w * 0.45, h * 0.81, w * 0.45, h * 0.965, '#17171a', 2)
    p.words(line, -w * 0.13, h * 0.852, min(6, w * 0.58 / len(line)), '#ffffff', POP)
    p.disc(w * 0.33, h * 0.86, w * 0.135, '#ffe600')
    p.words(price, w * 0.33, h * 0.86 - w * 0.085, w * 0.12, '#c3161c', 'anton')
    p.words('円', w * 0.33, h * 0.86 + w * 0.045, w * 0.05, '#c3161c', weight=800)
    p.words(f'全{kinds}種', -w * 0.34, h * 0.70, w * 0.085, ink, POP, rim='#17171a' if ink in ('#ffffff', '#ffe08a') else '#ffffff', rim_wide=0.6)


def _brain(p, x, y, r, k):
    c = ['#ff8fa8', '#7fd0ff', '#ffd05a', '#b79cff', '#8fe08a', '#e8e8e8'][k % 6]
    for dx, dy, q in ((-0.38, 0.05, 0.62), (0.38, 0.05, 0.62), (0, -0.25, 0.66), (-0.1, 0.3, 0.5), (0.25, 0.3, 0.45)):
        p.disc(x + dx * r, y + dy * r, q * r, '#17171a')
    for dx, dy, q in ((-0.38, 0.05, 0.55), (0.38, 0.05, 0.55), (0, -0.25, 0.59), (-0.1, 0.3, 0.43), (0.25, 0.3, 0.38)):
        p.disc(x + dx * r, y + dy * r, q * r, c)
    t = np.linspace(-0.7, 0.7, 30)
    for q in (-0.35, 0.0, 0.32):
        p.line([(x + a * r, y + (q + 0.10 * math.sin(a * 13 + q * 9)) * r) for a in t], '#17171a', 0.55)


def _eye(p, x, y, r, k):
    p.disc(x, y, r, '#17171a')
    p.disc(x, y, r * 0.93, '#fbfaf4')
    p.disc(x + r * 0.12, y, r * 0.52, ['#1f8fd6', '#2aa84a', '#8a4a1c', '#8a2ac0', '#c3161c'][k % 5])
    p.disc(x + r * 0.12, y, r * 0.26, '#111111')
    p.disc(x - r * 0.08, y - r * 0.22, r * 0.13, '#ffffff')


def _key(p, x, y, r, k):
    c = ['#d8a93a', '#c4c8cc', '#b86a3a', '#6a8fb0'][k % 4]
    p.disc(x - r * 0.45, y, r * 0.45, '#17171a')
    p.disc(x - r * 0.45, y, r * 0.38, c)
    p.disc(x - r * 0.55, y, r * 0.13, '#17171a')
    p.card(x - r * 0.1, y - r * 0.13, x + r * 0.95, y + r * 0.13, c, 0.3)
    for q in range(3):
        p.card(x + r * (0.35 + q * 0.2), y + r * 0.1, x + r * (0.46 + q * 0.2), y + r * (0.28 + 0.08 * (q % 2)), c, 0.2)


def _cat(p, x, y, r, k):
    c = ['#f2f0ea', '#2a2a2e', '#e89a3a', '#9aa0a8', '#c8a888'][k % 5]
    ink = '#ffffff' if k % 5 == 1 else '#17171a'
    for s in (-1, 1):
        p.poly([(x + s * r * 0.80, y - r * 0.95), (x + s * r * 0.15, y - r * 0.55), (x + s * r * 0.78, y - r * 0.05)], c)
    p.disc(x, y, r * 0.82, c, ry=r * 0.70)
    for s in (-1, 1):
        p.line([(x + s * r * 0.50, y - r * 0.05), (x + s * r * 0.33, y + r * 0.06), (x + s * r * 0.18, y - r * 0.05)], ink, 0.6)
    p.disc(x, y + r * 0.18, r * 0.08, '#ff8fa0')


def _box(p, x, y, r, k):
    c = ['#c3161c', '#1763b5', '#f2b21a', '#1c7a36'][k % 4]
    p.card(x - r * 0.6, y - r, x + r * 0.6, y + r, c, 0.6)
    p.card(x - r * 0.48, y - r * 0.85, x + r * 0.48, y + r * 0.05, '#eaf6ff', 0.3)
    for a in range(4):
        for b in range(2):
            p.card(x + r * (-0.42 + a * 0.22), y + r * (-0.76 + b * 0.42), x + r * (-0.28 + a * 0.22), y + r * (-0.46 + b * 0.42), ['#1763b5', '#ff8a1a', '#2aa84a', '#8a2ac0'][(a + b + k) % 4], 0.2)
    p.card(x - r * 0.4, y + r * 0.5, x + r * 0.4, y + r * 0.8, '#17171a', 0.3)


def _none(p, x, y, r, k):
    p.disc(x, y, r, '#8a8a90', ring=0.6)
    p.line([(x - r * 0.97, y), (x + r * 0.97, y)], '#8a8a90', 0.6)


TOYS = (
    lambda p: toy(p, 'ちいさな脳', 'ひとりに、もうひとつ', '300', ['#fff0a0', '#ffc0cf', '#ffe2ea'], '#c3161c', _brain, 6),
    lambda p: toy(p, '見てる目', '夜もとじません', '200', ['#0b2a6a', '#2a6fd0', '#5a9ff0'], '#ffffff', _eye, 5),
    lambda p: toy(p, 'だれかの鍵', 'どこかのドアが開きます', '400', ['#14301f', '#2c6a44', '#48945f'], '#ffe08a', _key, 4),
    lambda p: toy(p, 'ねむり猫', '五匹あつめると眠れます', '300', ['#ff9a5a', '#ffc48a', '#ffe0ba'], '#5a1c00', _cat, 5),
    lambda p: toy(p, '極小自販機', 'ちゃんと光ります', '500', ['#e8f4ff', '#b8dcff', '#ffffff'], '#1763b5', _box, 4),
    lambda p: toy(p, 'からっぽ', '何も入っていません', '100', ['#dcdcdc', '#f2f2f2', '#ffffff'], '#55555a', _none, 3),
)


def toy_card(k, zoom=2.0):
    p = Print(150, 200, seed=70 + k, zoom=zoom)
    TOYS[k](p)
    p.grain()
    return p.done(1 if zoom > 1.2 else 2)


if __name__ == '__main__':
    os.makedirs('out/forge/look', exist_ok=True)
    sheet = Image.new('RGB', (5 * 420, 4 * 330), '#333333')
    for i, n in enumerate(DRINKS):
        a = drink(n, 207, 110 if n in ('cola', 'night', 'pulse', 'black', 'slight', 'latte', 'corn', 'beans', 'melon', 'mute') else 86)
        im = Image.fromarray((a * 255).astype(np.uint8)).convert('RGB')
        k = im.size[0]
        im = im.crop((int(k * 0.24), 0, int(k * 0.76), im.size[1]))
        im.thumbnail((410, 320))
        sheet.paste(im, (i % 5 * 420, i // 5 * 330))
    sheet.save('out/forge/look/brands.png')
    sheet = Image.new('RGB', (8 * 250, 3 * 340), '#333333')
    for i, n in enumerate([*SNACKS, *CUPS]):
        bag = i < 7
        wide, high = (130, 185) if bag else (125, 42) if i < 13 else (78, 120) if i < 18 else (290, 100)
        im = Image.fromarray((pack(n, wide, high) * 255).astype(np.uint8)).convert('RGB')
        if i >= 18:
            k = im.size[0]
            im = im.crop((int(k * 0.33), 0, int(k * 0.67), im.size[1]))
        im.thumbnail((244, 330))
        sheet.paste(im, (i % 8 * 250, i // 8 * 340))
    sheet.save('out/forge/look/snacks.png')
    sheet = Image.new('RGB', (6 * 330, 440), '#333333')
    for i in range(6):
        im = Image.fromarray((toy_card(i) * 255).astype(np.uint8)).convert('RGB')
        im.thumbnail((324, 434))
        sheet.paste(im, (i * 330, 0))
    sheet.save('out/forge/look/toys.png')
