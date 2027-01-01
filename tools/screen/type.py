"""The words on the big screens, as one picture at the size of their lamps, and the company's claim as outlines for the sign below.
type.py <folder with npm's @fontsource-variable jost and bodoni-moda>"""
import io, os, sys
from PIL import Image, ImageDraw, ImageFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
ROOT = os.path.dirname(os.path.abspath(__file__)) + '/../..'; FROM = sys.argv[1]
def cut(name, file, **axes):
    """One weight of a font that has them all."""
    t = TTFont(f'{FROM}/{name}/files/{file}'); t.flavor = None; return instantiateVariableFont(t, axes)
def face(t, size): b = io.BytesIO(); t.save(b); b.seek(0); return ImageFont.truetype(b, size)
SANS, SANS_BOLD = cut('jost', 'jost-latin-wght-normal.woff2', wght=460), cut('jost', 'jost-latin-wght-normal.woff2', wght=560); SERIF = cut('bodoni-moda', 'bodoni-moda-latin-opsz-normal.woff2', wght=540, opsz=11)
WIDE, HIGH, BAND = 4096, 640, 48
sheet = Image.new('L', (WIDE, HIGH)); d = ImageDraw.Draw(sheet)
def write(x, y, text, font, track=0.):
    """A line whose left foot is at x, y. Letters keep their kerning. Returns where it ends."""
    for i, c in enumerate(text): d.text((x, y), c, font=font, fill=255, anchor='ls'); x += font.getlength(text[i:i + 2]) - (font.getlength(text[i + 1]) if i + 1 < len(text) else 0) + track
    return x
# Three running lines. Each goes round once in the width of the sheet.
RUN = [['Deposits open all night', 'Your first memory is kept free', 'Grief collected at your door', 'Ask about joint accounts', 'We buy childhoods', 'Nothing is ever lost', 'Returns within nine days'],
       ['Good evening', 'You looked tired this morning', 'We can help with that', 'Night cover from 40 a month', 'No forms', 'Blink twice to accept', 'Thank you for looking up'],
       ['Lot 4471', 'One afternoon at the sea', 'One owner, never copied', 'Warm, with wind', 'Bidding closes at midnight', 'Viewing by appointment', 'All sales are forgotten']]
font = face(SANS, 33)
for k, words in enumerate(RUN):
    words = words * 2; long = sum(font.getlength(w) + .6 * len(w) for w in words)
    while long + len(words) * 50 > WIDE: long -= font.getlength(words[-1]) + .6 * len(words[-1]); words = words[:-1]
    gap = (WIDE - long) / len(words); x = gap / 2; y = k * BAND
    for w in words: x = write(x, y + 35, w, font, .6); d.ellipse((x + gap / 2 - 3.5, y + 20.5, x + gap / 2 + 3.5, y + 27.5), fill=255); x += gap
# What the company promises, two lines each, and its name.
big = face(SERIF, 104); y = 3 * BAND
for k, lines in enumerate((('Keep every', 'summer.'), ('She said yes.', 'Hear it again.'), ('Lose', 'nothing.'), ('An afternoon', 'at the sea'))):
    for i, l in enumerate(lines): end = write(20 + k * 760, y + 108 + i * 112, l, big, -1.2); assert end < (k + 1) * 760, l
small = face(SANS_BOLD, 30); y += 290
for k, l in enumerate(('THE REGISTRY', 'LOT 4471')): write(20 + k * 760, y + 40, l, small, 7.)
for k, l in enumerate(('We remember it for you', 'To the highest bidder')): write(20 + k * 760, y + 100, l, face(SANS, 32), .4)
os.makedirs(f'{ROOT}/public/screen', exist_ok=True); sheet.convert('RGB').save(f'{ROOT}/public/screen/words.webp', lossless=True, method=6)
# The claim as one outline: y down, its capitals 100 high.
t = SANS_BOLD; gs, cmap, hmtx = t.getGlyphSet(), t.getBestCmap(), t['hmtx']; s = 100 / t['OS/2'].sCapHeight; pen = SVGPathPen(gs, ntos=lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')); x = 0
for c in 'WE REMEMBER IT FOR YOU': g = cmap[ord(c)]; gs[g].draw(TransformPen(pen, (s, 0, 0, -s, x, 100))); x += hmtx[g][0] * s + (13 if c != ' ' else 16)
open(f'{ROOT}/src/render/dress/claim.ts', 'w').write(f"/** \"We remember it for you\" in Jost, as an outline: capitals 100 high. Made by tools/screen/type.py. */\nexport const CLAIM = {{ wide: {x - 13:.0f}, path: '{pen.getCommands()}' }};\n"); print('claim', round(x - 13), len(pen.getCommands()))
