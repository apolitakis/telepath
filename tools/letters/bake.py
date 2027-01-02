"""
Draws every letter that signs use into one picture of distances, and the strokes that neon tubes follow.

  python tools/letters/bake.py <folder with the fonts>

Run it after a word with a new character went into src/content/mile. It reads the words from there. Needs pillow, numpy, scipy, scikit-image and
fonttools. The fonts are from github.com/google/fonts, all under the Open Font License, and none of them is shipped: docs/CREDITS.md.
Writes public/screen/letters.webp, src/content/letters.json and src/content/strokes.json.
"""
import json, sys, re
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
from scipy.ndimage import distance_transform_edt, convolve
from skimage.morphology import skeletonize

FONTS = [('gothic', 'NotoSansJP.ttf', 800), ('heavy', 'DelaGothicOne-Regular.ttf', 0), ('comic', 'ReggaeOne-Regular.ttf', 0), ('brush', 'YujiBoku-Regular.ttf', 0),
         ('round', 'MPLUSRounded1c-Bold.ttf', 0), ('dots', 'DotGothic16-Regular.ttf', 0), ('tube', 'MPLUS1p-Thin.ttf', 0), ('serif', 'ZenAntique-Regular.ttf', 0)]
EM, PAD, WIDE, FINE, BASE = 60, 6, 4096, 4, 0.86
CELL = EM + PAD * 2
folder = sys.argv[1]
words = ''.join(open(f'src/content/mile/{f}.ts').read() for f in ('trades', 'names', 'phrases', 'places', 'signs'))
ja = ''.join(sorted({c for c in words if ord(c) > 0x2000 and not c.isspace()}))
latin = ''.join(chr(c) for c in range(33, 127))

def load(file, weight, size):
    f = ImageFont.truetype(f'{folder}/{file}', size)
    if weight: f.set_variation_by_axes([weight])
    return f
spare = load(*FONTS[0][1:], EM * FINE)
spots, widths, x, y = [], {}, 0, 0
for i, (name, file, weight) in enumerate(FONTS):
    font = load(file, weight, EM * FINE)
    has = TTFont(f'{folder}/{file}').getBestCmap()
    widths[name] = [round(font.getlength(c) / FINE) for c in latin]
    for c, w in [(c, EM) for c in ja] + list(zip(latin, widths[name])):
        w += PAD * 2
        if x + w > WIDE: x, y = 0, y + CELL
        spots.append((c, font if ord(c) in has else spare, x, y, w))
        if ord(c) not in has: print('missing', name, c)
        x += w
    x, y = 0, y + CELL
sheet = np.zeros((y, WIDE), np.uint8)
for c, font, x, y, w in spots:
    im = Image.new('L', (w * FINE, CELL * FINE))
    d = ImageDraw.Draw(im)
    if ord(c) > 0x2000:
        # In the middle of its square, whatever the font says about its height.
        box = font.getbbox(c, anchor='ls')
        up = (PAD + EM * BASE) * FINE
        d.text((PAD * FINE, up), c, 255, font=font, anchor='ls')
    else: d.text((PAD * FINE, (PAD + EM * BASE) * FINE), c, 255, font=font, anchor='ls')
    a = np.asarray(im) > 127
    far = (distance_transform_edt(a) - distance_transform_edt(~a)) / FINE if a.any() else np.full(a.shape, -PAD)
    far = far.reshape(CELL, FINE, w, FINE).mean((1, 3))
    sheet[y:y + CELL, x:x + w] = np.clip(128 + far * 127 / PAD, 0, 255)
Image.fromarray(sheet).save('public/screen/letters.webp', quality=92, method=6)
json.dump({'em': EM, 'pad': PAD, 'wide': WIDE, 'high': sheet.shape[0], 'base': BASE, 'ja': ja, 'fonts': [f[0] for f in FONTS], 'widths': widths}, open('src/content/letters.json', 'w'), ensure_ascii=False, separators=(',', ':'))

# --- Strokes: the middle lines of a thin font, as one would bend a tube ---
SIZE = 200
thin = load(FONTS[6][1], 0, SIZE)
AROUND = [(-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)]
def simpler(p, most):
    """Drops the points that lie on the way between others."""
    if len(p) < 3: return p
    a, b = np.array(p[0], float), np.array(p[-1], float)
    q = np.array(p, float)
    n = np.hypot(*(b - a))
    far = np.hypot(*(q - a).T) if n < 1e-6 else np.abs((b - a)[0] * (q - a)[:, 1] - (b - a)[1] * (q - a)[:, 0]) / n
    k = int(far.argmax())
    return [p[0], p[-1]] if far[k] < most else simpler(p[:k + 1], most)[:-1] + simpler(p[k:], most)
def strokes(c):
    im = Image.new('L', (SIZE + 40, SIZE + 40))
    ImageDraw.Draw(im).text((20, 20 + SIZE * BASE), c, 255, font=thin, anchor='ls')
    k = skeletonize(np.asarray(im) > 100)
    left = {(int(a), int(b)) for a, b in zip(*np.nonzero(k))}
    near = lambda p: [(p[0] + a, p[1] + b) for a, b in AROUND if (p[0] + a, p[1] + b) in left]
    out = []
    while left:
        # From an end if there is one, as straight on as it goes.
        ends = [p for p in left if len(near(p)) == 1]
        p = min(ends or left)
        line = [p]; left.discard(p)
        while True:
            n = near(line[-1])
            if not n: break
            if len(line) > 6:
                way = np.subtract(line[-1], line[-7])
                n.sort(key=lambda q: -np.dot(np.subtract(q, line[-1]) / np.hypot(*np.subtract(q, line[-1])), way))
            line.append(n[0]); left.discard(n[0])
        if len(line) > 7: out.append([[round((b - 20) / SIZE, 2), round(1 - (a - 20) / SIZE, 2)] for a, b in simpler(line, 2.2)])
    return out
print(len(spots), 'letters', sheet.shape)
json.dump({c: [[v for p in s for v in p] for s in strokes(c)] for c in ja + latin}, open('src/content/strokes.json', 'w'), ensure_ascii=False, separators=(',', ':'))
