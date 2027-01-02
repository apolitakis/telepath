"""Draws the landmarks' signs, Japanese and English side by side, into one picture: python3 tools/landmarks/signs.py <folder with fonts>
Fonts from Google Fonts, all under the Open Font License. Writes art/landmarks/signs.webp and src/landmarks/signs.json (place, size in meters, mean light)."""
import json, sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
import numpy as np
FONTS = sys.argv[1]
SIDE = 4096
F = {'dela': 'DelaGothicOne-Regular', 'zen': 'ZenKakuGothicNew-Bold', 'thin': 'ZenKakuGothicNew-Medium', 'old': 'ZenAntique-Regular', 'dot': 'DotGothic16-Regular', 'deco': 'Limelight-Regular', 'line': 'PoiretOne-Regular', 'round': 'MPLUSRounded1c-Bold', 'hollow': 'RampartOne-Regular'}
font = lambda k, s: ImageFont.truetype(f'{FONTS}/{F[k]}.ttf', int(s))
# name: wide, high (meters), pixels a meter, back, [(text, font, size as part of the height, x, y of its middle as parts, color, vertical)], tubes glow softly
W, R, A, C, G, P, K, B = '#ffffff', '#ff3040', '#ffb050', '#40d8ff', '#50ffa0', '#ff60c8', '#101014', '#5a86ff'
S = {
 'halo-name': (9, 3, 110, None, [('浮庭', 'dela', .62, .5, .36, C), ('FLOATING GARDEN', 'zen', .2, .5, .84, W)], 1),
 'halo-blade': (1.5, 9, 110, None, [('空中庭園', 'dela', .145, .5, .42, C, 1), ('SKY', 'zen', .05, .5, .86, W), ('GARDEN', 'zen', .05, .5, .925, W)], 1),
 'halo-lift': (2.4, .6, 300, '#0c1418', [('↑', 'zen', .7, .1, .5, G), ('庭園', 'zen', .5, .42, .5, W), ('GARDEN', 'thin', .44, .42, .5, W), ('42F', 'dela', .5, .86, .5, G)], 0),
 'step': (1.2, .4, 420, '#f2c020', [('足元注意', 'zen', .44, .5, .3, K), ('WATCH YOUR STEP', 'zen', .24, .5, .74, K)], 0),
 'tea': (.5, 1.5, 420, '#f4ead4', [('茶', 'old', .24, .5, .28, '#a01818'), ('一服', 'old', .12, .5, .58, K, 1), ('TEA', 'zen', .09, .5, .88, K)], 0),
 'hung-name': (11, 2.6, 110, None, [('吊楼', 'dela', .72, .17, .47, W), ('THE HUNG HOUSE', 'zen', .33, .66, .5, W)], 1),
 'hung-bank': (1.4, 7, 120, None, [('夜間銀行', 'dela', .17, .5, .4, R, 1), ('NIGHT', 'zen', .055, .5, .86, W), ('BANK', 'zen', .055, .5, .925, W)], 1),
 'hung-desk': (3, .6, 300, '#101214', [('受付', 'zen', .5, .2, .5, W), ('RECEPTION', 'thin', .42, .65, .5, W)], 0),
 'open24': (1.6, .5, 420, None, [('年中無休', 'round', .42, .33, .3, A), ('OPEN 24 HOURS', 'zen', .28, .5, .76, W), ('24h', 'dela', .44, .82, .3, A)], 1),
 'rooms-name': (4, 16, 70, None, [('満室', 'dela', .22, .5, .26, R, 1), ('NO', 'dela', .09, .5, .62, W), ('VACANCY', 'zen', .052, .5, .71, W), ('一万室', 'zen', .05, .5, .83, A), ('10,000 ROOMS', 'zen', .031, .5, .9, A)], 1),
 'rooms-door': (5, 1, 200, None, [('カプセル', 'round', .5, .27, .47, P), ('CAPSULES', 'round', .48, .74, .5, C)], 1),
 'rooms-price': (1.1, 1.5, 420, '#f6f2e8', [('一泊', 'zen', .17, .5, .14, K), ('PER NIGHT', 'zen', .09, .5, .31, K), ('¥3,900', 'dela', .19, .5, .5, '#c01020'), ('先払い', 'zen', .11, .5, .72, K), ('PAY FIRST', 'zen', .08, .5, .85, K)], 0),
 'rooms-vacant': (1.5, .5, 420, None, [('空室', 'dela', .6, .27, .47, G), ('VACANT', 'zen', .38, .7, .5, G)], 1),
 'quiet': (.5, .24, 900, '#e8e4d8', [('静かに', 'zen', .4, .5, .3, K), ('QUIET PLEASE', 'zen', .22, .5, .74, K)], 0),
 'B1207': (.5, .2, 900, '#16181a', [('B-1207', 'dot', .62, .5, .5, A)], 0),
 'crown-name': (8, 2.6, 130, None, [('王冠', 'old', .56, .5, .34, A), ('THE CROWN', 'deco', .3, .5, .8, '#ffe0b0')], 1),
 'crown-club': (3.4, 1.1, 260, None, [('倶楽部 王冠', 'old', .38, .5, .3, '#ffd090'), ('CROWN CLUB', 'deco', .36, .5, .74, '#ffe8c8')], 1),
 'crown-floor': (1.1, .5, 420, '#1a120c', [('六十六階', 'old', .36, .5, .3, '#f0c070'), ('66TH FLOOR', 'deco', .27, .5, .74, '#f0c070')], 0),
 'twist-name': (7, 2.8, 120, None, [('捻塔', 'dela', .6, .5, .36, W), ('THE TWIST', 'zen', .25, .5, .84, C)], 1),
 'twist-lift': (2.2, .5, 320, '#0e1216', [('東棟', 'zen', .46, .14, .5, W), ('EAST', 'thin', .4, .34, .5, W), ('西棟', 'zen', .46, .64, .5, B), ('WEST', 'thin', .4, .86, .5, B)], 0),
 'loop-name': (8, 3.6, 110, None, [('環', 'dela', .84, .22, .48, R), ('THE LOOP', 'dela', .34, .68, .5, W)], 1),
 'loop-air': (2.6, .7, 300, None, [('放送中', 'zen', .5, .25, .46, R), ('ON AIR', 'dela', .5, .7, .47, R)], 1),
 'loop-glass': (2.4, .6, 320, '#0e1012', [('硝子床', 'zen', .44, .2, .5, W), ('GLASS FLOOR', 'thin', .36, .58, .5, W), ('160m', 'dela', .36, .88, .5, R)], 0),
 'loop-blade': (1.6, 10, 100, None, [('放送塔', 'dela', .15, .5, .32, R, 1), ('LOOP', 'dela', .07, .5, .68, W), ('BROADCAST', 'zen', .032, .5, .78, W), ('第九局', 'zen', .05, .5, .88, W)], 1),
 'exit': (.6, .24, 700, '#0b7a3c', [('出口', 'zen', .56, .27, .46, W), ('EXIT', 'zen', .5, .7, .48, W)], 0),
 'lifts': (1.6, .4, 420, '#0e1012', [('昇降機', 'zen', .5, .3, .47, W), ('LIFTS', 'thin', .5, .72, .48, W)], 0),
 'noodles': (2.6, .8, 300, None, [('立喰そば', 'round', .5, .5, .3, A), ('STANDING NOODLES', 'zen', .24, .5, .76, W)], 1),
 'coffee': (1.8, .6, 380, None, [('珈琲', 'old', .6, .25, .46, A), ('COFFEE', 'zen', .4, .68, .5, W)], 1),
}
sheet = Image.new('RGB', (SIDE, SIDE))
out, x, y, row = {}, 2, 2, 0
for name, (w, h, px, back, texts, tubes) in sorted(S.items(), key=lambda s: -s[1][1] * s[1][2]):
    pw, ph = round(w * px), round(h * px)
    if x + pw + 4 > SIDE: x, y, row = 2, y + row + 6, 0
    im = Image.new('RGB', (pw, ph), back or '#000000')
    # Texts on one line stand side by side, as large as the board allows.
    lines = {}
    for i, t in enumerate(texts):
        if len(t) == 6: lines.setdefault(next((c for c in lines if abs(c - t[4]) < .035 and pw > ph), t[4]), []).append(i)
    place = {}
    for ids in lines.values():
        if len(ids) < 2: continue
        gap, k = .17 * ph, 1
        for _ in range(3):
            long = [font(texts[i][1], texts[i][2] * ph * k).getlength(texts[i][0]) for i in ids]
            k = min(1, k * (pw * .92 - gap * (len(ids) - 1)) / sum(long))
        at = pw / 2 - (sum(long) + gap * (len(ids) - 1)) / 2
        for i, l in zip(ids, long): place[i] = ((at + l / 2) / pw, k); at += l + gap
    for n, t in enumerate(texts):
        if n in place: t = (*t[:2], t[2] * place[n][1], place[n][0], *t[4:])
        text, f, size, cx, cy, color = t[:6]
        one = Image.new('L', (pw, ph)); d = ImageDraw.Draw(one)
        s = size * ph; ft = font(f, s)
        if len(t) > 6:
            for i, c in enumerate(text): d.text((cx * pw, cy * ph + (i - (len(text) - 1) / 2) * s * 1.06), c, font=ft, fill=255, anchor='mm')
        else:
            l = ft.getlength(text)
            if l > pw * .94: ft = font(f, s * pw * .94 / l)
            d.text((cx * pw, cy * ph), text, font=ft, fill=255, anchor='mm')
        ink = Image.new('RGB', (pw, ph), color)
        if tubes:
            glow = one.filter(ImageFilter.GaussianBlur(max(2, min(pw, ph) * .03))).point(lambda v: int(v * .32))
            im = ImageChops.lighter(im, Image.composite(ink, Image.new('RGB', (pw, ph)), glow))
        im.paste(ink, (0, 0), one)
    sheet.paste(im, (x, y))
    lin = (np.asarray(im).astype(float) / 255) ** 2.2
    out[name] = {'at': [round(x / SIDE, 6), round(1 - (y + ph) / SIDE, 6), round((x + pw) / SIDE, 6), round(1 - y / SIDE, 6)], 'wide': w, 'high': h, 'glows': tubes, 'mean': [round(v, 4) for v in lin.mean((0, 1))]}
    x += pw + 6; row = max(row, ph)
print('rows used', y + row)
assert y + row < SIDE
os.makedirs('art/landmarks', exist_ok=True)
sheet.save('art/landmarks/signs.webp', quality=92, method=6)
sheet.resize((1400, 1400)).save('/tmp/signs.jpg')
json.dump(dict(sorted(out.items())), open('src/landmarks/signs.json', 'w'), separators=(',', ':'), ensure_ascii=False)
