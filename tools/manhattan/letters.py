"""
The letters on Manhattan's shop signs: five typefaces as distance fields in one picture, and how wide each letter is.

    python3 tools/manhattan/letters.py <folder>

The folder holds the unpacked packages of @fontsource (npm pack @fontsource/archivo, and so on): <folder>/<name>/package/files/*.woff2.
All are under the SIL Open Font License. Needs Pillow, scipy, fontTools and brotli.
Output is public/manhattan/letters.webp and src/render/island/letters.ts.
"""
import io, sys
import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt as far

# Bold grotesque, condensed gothic, serif, script, and a sign painter's heavy slab.
FACES = [('archivo', 700), ('oswald', 600), ('playfair-display', 700), ('lobster', 400), ('alfa-slab-one', 400)]
CHARS = ''.join(map(chr, range(33, 127))) + 'ÀÁÂÃÄÅÇÈÉÊËÌÍÎÏÑÒÓÔÕÖØÙÚÛÜàáâãäåçèéêëìíîïñòóôõöøùúûüýÿŌōŪū·•'
CELL_W, CELL_H, BASE, PAD, SPREAD, OVER, WIDE = 56, 64, 48, 5, 5, 4, 2016

COLS = WIDE // CELL_W
rows = -(-len(CHARS) * len(FACES) // COLS)
atlas = Image.new('L', (WIDE, rows * CELL_H), 0)
table = []
for f, (name, weight) in enumerate(FACES):
    fonts = []
    for part in ('latin', 'latin-ext'):
        t = TTFont(f'{sys.argv[1]}/{name}/package/files/{name}-{part}-{weight}-normal.woff2')
        t.flavor = None
        raw = io.BytesIO()
        t.save(raw)
        fonts.append((set(t.getBestCmap()), raw.getvalue()))
    pick = lambda c: next(b for have, b in fonts if ord(c) in have) if any(ord(c) in h for h, _ in fonts) else fonts[0][1]
    probe = lambda c: ImageFont.truetype(io.BytesIO(pick(c)), 1000)
    widest = max(probe(c).getbbox(c, anchor='ls')[2] for c in CHARS) / 1000
    tallest = max(-probe(c).getbbox(c, anchor='ls')[1] for c in CHARS) / 1000
    em = int(min(44, (CELL_W - 2 * PAD) / widest, (BASE - 2) / tallest))
    loaded = {}
    advances = []
    for k, c in enumerate(CHARS):
        data = pick(c)
        font = loaded.setdefault(id(data), ImageFont.truetype(io.BytesIO(data), em * OVER))
        advances.append(round(font.getlength(c) / (em * OVER) * 1000))
        big = Image.new('L', (CELL_W * OVER, CELL_H * OVER), 0)
        ImageDraw.Draw(big).text((PAD * OVER, BASE * OVER), c, font=font, fill=255, anchor='ls')
        inside = np.asarray(big) > 127
        d = (far(inside) - far(~inside)) / OVER
        small = d.reshape(CELL_H, OVER, CELL_W, OVER).mean((1, 3))
        value = np.clip(0.5 + small / (2 * SPREAD), 0, 1)
        n = f * len(CHARS) + k
        atlas.paste(Image.fromarray((value * 255 + 0.5).astype(np.uint8), 'L'), ((n % COLS) * CELL_W, (n // COLS) * CELL_H))
    cap = probe('H').getbbox('H', anchor='ls')[1] / -1000
    space = round(probe(' ').getlength(' '))
    table.append((em, round(cap, 3), space, advances))

atlas.save('public/manhattan/letters.webp', lossless=True, method=6)
out = ['// Made by tools/manhattan/letters.py from the fonts of @fontsource (SIL Open Font License). Do not edit.',
       f'export const SHEET = {{ wide: {WIDE}, high: {rows * CELL_H}, cols: {COLS}, cellW: {CELL_W}, cellH: {CELL_H}, base: {BASE}, pad: {PAD}, spread: {SPREAD} }} as const;',
       f"export const CHARS = '{CHARS.replace(chr(92), chr(92) * 2).replace(chr(39), chr(92) + chr(39))}';",
       '/** Per typeface: pixels of the picture for one em, height of a capital in em, and widths in thousandths of an em. */',
       'export const FACES: readonly { em: number; cap: number; space: number; wide: readonly number[] }[] = [']
out += [f'  {{ em: {em}, cap: {cap}, space: {space}, wide: [{",".join(map(str, a))}] }},' for em, cap, space, a in table]
out += ['];', '']
open('src/render/island/letters.ts', 'w').write('\n'.join(out))
print(atlas.size, [t[0] for t in table])
