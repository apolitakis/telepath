"""Everything printed: sign faces, menus, bills, curtains. All words are invented, or as common as "noodles".

One picture, `prints`, with the place of each print in prints.json (u0, v0, u1, v1, v up).
"""
import json
import math
import os
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from noise import fbm  # noqa: E402
from type import write  # noqa: E402

ALL = {}
W, H = 4096, 4096


def printed(w, h):
    def wrap(fn):
        ALL[fn.__name__.strip('_')] = (fn, w, h)
        return fn
    return wrap


def paper(w, h, c):
    return Image.new('RGB', (w, h), c)


def worn(im, seed, much=1.0, streak=True):
    """Dirt, sun and water over a print."""
    w, h = im.size
    n = fbm(1024, seed, 1, 200, 1.2, (1.6, 0.3) if streak else (1, 1))
    f = fbm(1024, seed + 1, 8, 500, 1.0)
    n = np.asarray(Image.fromarray(n).resize((w, h), Image.Resampling.BILINEAR))
    f = np.asarray(Image.fromarray(f).resize((w, h), Image.Resampling.BILINEAR))
    a = np.asarray(im, np.float32) / 255
    k = np.clip((n + 0.1) * 0.35, 0, 0.7)[..., None] * much
    a = a * (1 - k) + a * np.array([0.55, 0.49, 0.40]) * k
    a = a * (1 + 0.04 * f[..., None] * much)
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))


@printed(300, 1500)
def pharmacy(im, d, w, h):
    d.rectangle((0, 0, w, h), '#d9f7f5')
    d.rectangle((0, 0, w, 300), '#0a8f96')
    c = w // 2
    d.rectangle((c - 32, 60, c + 32, 240), '#ffffff')
    d.rectangle((c - 90, 118, c + 90, 182), '#ffffff')
    write(d, '薬', c, 330, 230, '#0a7c84', vertical=True, weight=800)
    write(d, 'くすり堂', c, 610, 160, '#0a7c84', vertical=True, gap=1.12, weight=800)
    d.rectangle((0, h - 160, w, h), '#0a8f96')
    write(d, '深夜', c, h - 140, 100, '#ffffff', middle=True, weight=800)


@printed(300, 1600)
def hotel(im, d, w, h):
    d.rectangle((0, 0, w, h), '#3a1606')
    d.rectangle((14, 14, w - 14, h - 14), '#ffb040')
    d.rectangle((26, 26, w - 26, h - 26), '#54200a')
    write(d, 'ホテル', w / 2, 80, 210, '#ffc566', vertical=True, gap=1.04, weight=800)
    write(d, '月影', w / 2, 800, 230, '#ffe7b8', vertical=True, gap=1.08, family='yuji-syuku', weight=400)
    write(d, '休憩 宿泊', w / 2, h - 190, 58, '#ffc566', middle=True)
    write(d, '空室', w / 2, h - 110, 70, '#ff6a4a', middle=True)


@printed(1440, 160)
def railway(im, d, w, h):
    d.rectangle((0, 0, w, h), '#07120c')
    d.ellipse((24, 24, h - 24, h - 24), fill='#4dffa8')
    write(d, '7', h / 2, 14, 100, '#07120c', middle=True, weight=800)
    write(d, '環状線', 180, 4, 116, '#8dffc6', weight=700)
    write(d, '東港 方面', 610, 4, 116, '#dfffee', weight=700)
    write(d, 'EAST HARBOR', 1130, 24, 42, '#8dffc6', weight=500)
    write(d, 'LOOP LINE', 1130, 82, 42, '#8dffc6', weight=500)


@printed(720, 240)
def parking(im, d, w, h):
    d.rectangle((0, 0, w, h), '#ffd83a')
    d.rounded_rectangle((16, 16, 224, 224), 24, '#151515')
    write(d, 'P', 120, -14, 190, '#ffd83a', middle=True, weight=800)
    write(d, '駐車場', 252, 4, 140, '#151515', weight=800)
    write(d, '24H  空 有', 262, 158, 60, '#a1210f', weight=700)


@printed(1100, 560)
def noren(im, d, w, h):
    d.rectangle((0, 0, w, h), '#1b2436')
    n = np.asarray(Image.fromarray(fbm(1024, 5, 30, 500, 0.4)).resize((w, h)))
    a = np.asarray(im, np.float32) * (1 + 0.07 * n[..., None])
    im.paste(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)))
    write(d, '麺', w / 2, 0, 400, '#d8d2c2', middle=True, family='yuji-syuku', weight=400)


@printed(1210, 370)
def menu(im, d, w, h):
    items = ['醤油麺', '味噌麺', '塩麺', '辛麺', '冷し麺', '餃子', '焼飯', '煮玉子', '叉焼', '麦酒', '熱燗']
    price = ['八百', '八五十', '八百', '九百', '九百', '四百', '七百', '百五十', '四百', '六百', '五百']
    k = w / 11
    for i, (a, b) in enumerate(zip(items, price)):
        x = i * k
        d.rectangle((x, 0, x + k, h), '#cdae7c')
        write(d, a, x + k / 2, 12, 62, '#1d1410', vertical=True, family='yuji-syuku', weight=400, gap=1.02)
        write(d, b, x + k / 2, h - 118, 36, '#8a1f12', vertical=True, family='yuji-syuku', weight=400, gap=0.98)


@printed(340, 750)
def fridge(im, d, w, h):
    d.rectangle((0, 0, w, h), '#dfeef5')
    r = np.random.default_rng(3)
    colors = ['#2f5b2a', '#5b2f16', '#9e2a20', '#d8a832', '#2f6f8f', '#e6e2d4', '#30343a']
    for row in range(5):
        y = 20 + row * 146
        d.rectangle((0, y + 128, w, y + 138), '#8fa0a8')
        for i in range(8):
            x = 12 + i * 41
            c = colors[(i // 3 + row * 2) % 7]
            top = y + r.integers(8, 14)
            d.rounded_rectangle((x, top + 34, x + 34, y + 127), 5, c)
            d.rectangle((x + 11, top, x + 23, top + 40), c)
            d.rectangle((x + 10, top - 3, x + 24, top + 7), '#c8c8c0')
            d.rectangle((x + 1, top + 58, x + 33, top + 92), '#ece6d6')
            d.rectangle((x + 4, top + 34, x + 7, y + 125), '#ffffff')
    im.paste(im.filter(ImageFilter.GaussianBlur(0.8)))


@printed(512, 420)
def lantern(im, d, w, h):
    d.rectangle((0, 0, w, h), '#ff4a26')
    for i in range(2):
        write(d, '夜光', w * (0.25 + 0.5 * i), 40, 160, '#1a0402', vertical=True, family='yuji-syuku', weight=400)


def bill(name, bg, draw, w=430, h=600, seed=1):
    def fn(im, d, w, h):
        d.rectangle((0, 0, w, h), bg)
        draw(im, d, w, h)
        im.paste(worn(im, seed, 1.25))
    ALL[name] = (fn, w, h)


def _concert(im, d, w, h):
    for i in range(26):
        d.ellipse((w / 2 - 190 + i * 7, 60 + i * 7, w / 2 + 190 - i * 7, 440 - i * 7), outline='#e8dfc8' if i % 2 else '#c92f1f', width=5)
    write(d, '夜行', w / 2, 425, 86, '#e8dfc8', middle=True, weight=800)
    write(d, '地下 三階  金 23:00', w / 2, 555, 28, '#e8dfc8', middle=True)


def _lost(im, d, w, h):
    write(d, '探しています', w / 2, 20, 62, '#a01810', middle=True, weight=800)
    d.rectangle((60, 120, w - 60, 400), '#8b8b88')
    d.ellipse((170, 180, 260, 290), fill='#5c5a56')
    d.ellipse((130, 280, 300, 430), fill='#4a4845')
    d.rectangle((60, 400, w - 60, 440), '#e9e6dc')
    write(d, '灰色の猫 「ノイズ」', w / 2, 420, 36, '#222222', middle=True)
    write(d, '見つけた方は 3F まで', w / 2, 480, 32, '#222222', middle=True)
    for i in range(8):
        d.line((i * w / 8, h - 60, i * w / 8, h), fill='#999999', width=2)


def _clinic(im, d, w, h):
    d.rectangle((0, 0, w, 150), '#1f5a4a')
    write(d, '頭痛', w / 2, 18, 100, '#ffffff', middle=True, weight=800)
    write(d, '夢の声が', w / 2, 180, 72, '#1f5a4a', middle=True, weight=700)
    write(d, '聞こえる方へ', w / 2, 270, 62, '#1f5a4a', middle=True, weight=700)
    d.ellipse((w / 2 - 90, 370, w / 2 + 90, 470), outline='#1f5a4a', width=8)
    d.ellipse((w / 2 - 32, 388, w / 2 + 32, 452), fill='#1f5a4a')
    write(d, '相談無料 二階', w / 2, 510, 44, '#1f5a4a', middle=True)


def _rent(im, d, w, h):
    write(d, '貸室', w / 2, 10, 170, '#151515', middle=True, weight=800)
    write(d, '6畳 窓なし', w / 2, 220, 62, '#151515', middle=True, weight=700)
    write(d, '保証人 不要', w / 2, 310, 62, '#b31f10', middle=True, weight=700)
    write(d, '0-77-3141', w / 2, 420, 74, '#151515', middle=True, weight=800)


bill('concert', '#15161c', _concert, seed=11)
bill('lost', '#e9e6dc', _lost, seed=13)
bill('clinic', '#e4e9dd', _clinic, seed=17)
bill('rent', '#f0c93a', _rent, 420, 520, seed=19)


@printed(900, 200)
def closed(im, d, w, h):
    d.rectangle((0, 0, w, h), '#e8e2d2')
    write(d, '金物 工具 鍵', w / 2, 18, 130, '#1d3a6a', middle=True, weight=800)
    im.paste(worn(im, 23, 1.6))


@printed(900, 200)
def tailor(im, d, w, h):
    d.rectangle((0, 0, w, h), '#7a1c18')
    write(d, '洋服直し 白糸', w / 2, 22, 125, '#f0e2b8', middle=True, weight=800)
    im.paste(worn(im, 29, 1.6))


@printed(900, 200)
def arcade(im, d, w, h):
    d.rectangle((0, 0, w, h), '#101820')
    write(d, 'ゲーム 流星', w / 2, 16, 135, '#58e0ff', middle=True, weight=800)


@printed(256, 256)
def camera(im, d, w, h):
    d.rectangle((0, 0, w, h), '#f2c21a')
    d.rectangle((8, 8, w - 8, h - 8), outline='#141414', width=8)
    d.rounded_rectangle((60, 90, 170, 150), 10, '#141414')
    d.polygon([(170, 105), (205, 85), (205, 155), (170, 135)], '#141414')
    write(d, '録画中', w / 2, 165, 56, '#141414', middle=True, weight=800)
    im.paste(worn(im, 31, 1.0))


@printed(440, 220)
def plate(im, d, w, h):
    d.rounded_rectangle((0, 0, w - 1, h - 1), 14, '#e8c83a')
    write(d, '湾 五八', w / 2, 2, 60, '#1a1a1a', middle=True)
    write(d, '20-49', w / 2, 62, 140, '#1a1a1a', middle=True, weight=800)


@printed(520, 760)
def vending(im, d, w, h):
    d.rectangle((0, 0, w, h), '#f3f7f8')
    r = np.random.default_rng(8)
    c = ['#b8231c', '#d8d2c4', '#1f4f8a', '#2c6f46', '#e0a62a', '#1c1c20', '#d8692a', '#6a2f6a']
    for row in range(3):
        y = 24 + row * 250
        d.rectangle((0, y + 186, w, y + 226), '#2a2d30')
        for i in range(9):
            x = 16 + i * 55
            k = c[int(r.integers(8))]
            tall = r.random() < 0.4
            t = y + (0 if tall else 52)
            d.rounded_rectangle((x, t, x + 42, y + 184), 8, k)
            d.rectangle((x + 4, t + 6, x + 9, y + 180), '#ffffff')
            d.rounded_rectangle((x + 6, (t + y + 184) / 2 - 22, x + 36, (t + y + 184) / 2 + 22), 6, '#f4efe2' if k != '#d8d2c4' else '#b8231c')
            d.rounded_rectangle((x + 8, y + 194, x + 34, y + 204), 3, '#ff5a3a' if r.random() < 0.2 else '#9fe3b0')
            write(d, '130', x + 21, y + 205, 16, '#e8e8e8', middle=True)
    im.paste(im.filter(ImageFilter.GaussianBlur(0.7)))


def main():
    os.makedirs('out/forge/tiles', exist_ok=True)
    atlas = Image.new('RGB', (W, H), '#808080')
    x = y = row = 0
    where = {}
    for name, (fn, w, h) in sorted(ALL.items(), key=lambda q: -q[1][2]):
        im = Image.new('RGB', (w, h))
        fn(im, ImageDraw.Draw(im), w, h)
        pad = 8
        if x + w + pad * 2 > W:
            x, y, row = 0, y + row, 0
        big = Image.new('RGB', (w + pad * 2, h + pad * 2))
        big.paste(im.resize((w + pad * 2, h + pad * 2)))
        big.paste(im, (pad, pad))
        atlas.paste(big, (x, y))
        where[name] = [(x + pad) / W, 1 - (y + pad + h) / H, (x + pad + w) / W, 1 - (y + pad) / H]
        x += w + pad * 2
        row = max(row, h + pad * 2)
    used = y + row
    top = 2 ** math.ceil(math.log2(used))
    atlas = atlas.crop((0, 0, W, top))
    for v in where.values():
        v[1], v[3] = 1 - (1 - v[1]) * H / top, 1 - (1 - v[3]) * H / top
    atlas.save('out/forge/tiles/prints.png')
    json.dump(where, open('out/forge/tiles/prints.json', 'w'))
    print(f'prints: {len(where)}, {atlas.size}')


if __name__ == '__main__':
    main()
