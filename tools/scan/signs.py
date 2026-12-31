"""Signs, posters and menus: python tools/scan/signs.py <fonts folder> <work folder> <assets folder>

Everything printed goes into one picture, signs.webp. Neon tubes follow the outlines of the letters and go to neon.json.
The words are plain nouns (medicine, hotel, noodles) and invented names. Fonts are under the OFL, see docs/CREDITS.md.
"""
import glob, json, sys
from functools import lru_cache
import cv2
import numpy as np
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
FONTS, WORK, OUT = sys.argv[1:4]
S, SH = 2048, 2048
HEAVY, ROUND, DOTS, BRUSH, SANS, SERIF = 'dela-gothic-one-*-400', 'zen-maru-gothic-*-700', 'dotgothic16-*-400', 'yuji-boku-*-400', 'noto-sans-jp-*-700', 'noto-serif-jp-*-700'

@lru_cache(None)
def fonts(pattern): return [TTFont(f) for f in sorted(glob.glob(f'{FONTS}/node_modules/@fontsource/{pattern.split("-*")[0]}/files/{pattern}-normal*.woff2'))]
@lru_cache(None)
def glyph(pattern, ch):
    """Outlines of one letter, in units of its height, and how wide it is."""
    for f in fonts(pattern):
        name = f.getBestCmap().get(ord(ch))
        if not name: continue
        gs = f.getGlyphSet(); pen = DecomposingRecordingPen(gs); gs[name].draw(pen); u = f['head'].unitsPerEm; out, cur = [], []
        for op, a in pen.value:
            if op == 'moveTo': cur = [a[0]]
            elif op == 'lineTo': cur.append(a[0])
            elif op == 'qCurveTo':
                pts = list(a)
                for i, c in enumerate(pts[:-1]):
                    e = pts[i + 1] if i == len(pts) - 2 else ((c[0] + pts[i + 1][0]) / 2, (c[1] + pts[i + 1][1]) / 2); s = cur[-1]
                    cur += [((1 - t) ** 2 * s[0] + 2 * t * (1 - t) * c[0] + t * t * e[0], (1 - t) ** 2 * s[1] + 2 * t * (1 - t) * c[1] + t * t * e[1]) for t in (.17, .33, .5, .67, .83, 1)]
            elif op == 'curveTo':
                s = cur[-1]; c, d, e = a
                cur += [tuple((1 - t) ** 3 * s[k] + 3 * t * (1 - t) ** 2 * c[k] + 3 * t * t * (1 - t) * d[k] + t ** 3 * e[k] for k in (0, 1)) for t in (.12, .25, .37, .5, .62, .75, .87, 1)]
            elif op in ('closePath', 'endPath') and len(cur) > 2: out.append(np.array(cur) / u); cur = []
        return out, gs[name].width / u
    raise KeyError(f'{pattern} has no {ch}')

def text(img, s, x, y, size, color, font=SANS, down=False, center=True, gap=0., alpha=1.):
    """Writes on a picture in linear light. x, y is the middle, or the left when center is off."""
    ss = 4; adv = [glyph(font, c)[1] if c != ' ' else .3 for c in s]
    total = (len(s) * (1 + gap) - gap) if down else sum(adv) + gap * (len(s) - 1)
    m = np.zeros((img.shape[0], img.shape[1]), np.float32); cx = x - (0 if down else total * size / 2 if center else 0); cy = y - (total * size / 2 if down and center else 0)
    lines = []
    for c, w in zip(s, adv):
        if c != ' ':
            g, _ = glyph(font, c)
            ox, oy = (cx - w * size / 2, cy + size * .86) if down else (cx, cy + size * .36)
            lines += [np.stack([ox + q[:, 0] * size, oy - q[:, 1] * size], 1) for q in g]
        if down: cy += size * (1 + gap)
        else: cx += (w + gap) * size
    if lines:
        lo = np.floor(np.min([q.min(0) for q in lines], 0)).astype(int) - 1; hi = np.ceil(np.max([q.max(0) for q in lines], 0)).astype(int) + 1
        lo = np.maximum(lo, 0); hi = np.minimum(hi, [img.shape[1], img.shape[0]]); w, h = hi - lo
        if w > 0 and h > 0:
            # Strokes overlap, so count how often outlines wind round a point.
            turns = np.zeros((h * ss, w * ss), np.int16)
            for q in lines:
                one = np.zeros(turns.shape, np.uint8); cv2.fillPoly(one, [np.round((q - lo) * ss).astype(np.int32)], 1); a, b = q, np.roll(q, -1, 0)
                turns += one.astype(np.int16) * (1 if (a[:, 0] * b[:, 1] - b[:, 0] * a[:, 1]).sum() > 0 else -1)
            b = (turns != 0).astype(np.uint8) * 255
            m[lo[1]:hi[1], lo[0]:hi[0]] = cv2.resize(b, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    img[:] = img * (1 - m[..., None] * alpha) + np.array(color, np.float32) * m[..., None] * alpha
    return total * size
def width(s, font, gap=0.): return sum(glyph(font, c)[1] if c != ' ' else .3 for c in s) + gap * (len(s) - 1)

def neon(name, items):
    """Tubes along the outlines of letters. items: (text, font, middle x, y, height, color number, down). In meters."""
    out = []
    for s, font, x, y, size, hue, down in items:
        adv = [glyph(font, c)[1] if c != ' ' else .3 for c in s]; cx, cy = x - (0 if down else sum(adv) * size / 2), y + (len(s) * size * 1.06 / 2 if down else 0)
        for c, w in zip(s, adv):
            if c != ' ':
                for q in glyph(font, c)[0]:
                    p = q * size + [(cx - w * size / 2) if down else cx, (cy - size * .88) if down else (cy - size * .36)]
                    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[p, p[:1]], axis=0), axis=1))]
                    if L[-1] < size * .12: continue
                    k = max(10, int(L[-1] / (size * .035))); t = np.linspace(0, L[-1] - size * .03, k); r = np.r_[p, p[:1]]; p = np.stack([np.interp(t, L, r[:, 0]), np.interp(t, L, r[:, 1])], 1)
                    for _ in range(2): p[1:-1] = p[1:-1] * .5 + (p[:-2] + p[2:]) * .25
                    out.append({'hue': hue, 'p': np.round(p, 4).tolist()})
            if down: cy -= size * 1.06
            else: cx += w * size
    NEON[name] = out
NEON, RECTS, PICTURES = {}, {}, {}
def place(name, img): PICTURES[name] = img
def pack():
    """Tallest first, in rows, and small ones on top of each other where a row has room."""
    atlas = np.zeros((SH, S, 3), np.float32); y = 0; left = sorted(PICTURES, key=lambda n: -PICTURES[n].shape[0])
    while left:
        row = PICTURES[left[0]].shape[0]; x = 0; assert y + row <= SH, left
        while True:
            top = 0; wide = 0
            for n in list(left):
                h, w = PICTURES[n].shape[:2]
                if top + h > row or x + w > S or (wide and w > wide): continue
                atlas[y + top:y + top + h, x:x + w] = PICTURES[n]; RECTS[n] = [(x + .5) / S, 1 - (y + top + h - .5) / SH, (x + w - .5) / S, 1 - (y + top + .5) / SH]
                left.remove(n); wide = wide or w; top += h + 4
            if not wide: break
            x += wide + 4
        y += row + 4
    print('signs use', y, 'of', SH); return atlas
rng = np.random.default_rng(3)
def sheet(w, h, color, dirt=.12):
    a = np.ones((h, w, 3), np.float32) * np.array(color, np.float32); n = cv2.resize(rng.random((max(2, h // 40), max(2, w // 40)), np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
    return a * (1 - dirt + dirt * 2 * n[..., None]) * (1 + rng.normal(0, .02, (h, w, 1)).astype(np.float32))
def lit(w, h, color, tubes=5, down=False, edge=.55):
    """The face of a light box: brighter over the tubes behind it, darker at the rim, a few dead flies."""
    a = sheet(w, h, color, .05); L, W = (h, w) if down else (w, h)
    t = np.cos(np.linspace(0, 2 * np.pi * tubes, W)) * .1 + .95; a *= (t[None, :, None] if down else t[:, None, None])
    x, y = np.minimum(np.arange(w), np.arange(w)[::-1]) / 14., np.minimum(np.arange(h), np.arange(h)[::-1]) / 14.
    a *= (edge + (1 - edge) * np.clip(np.minimum(x[None], y[:, None]), 0, 1))[..., None]
    for _ in range(int(w * h / 9000)): cv2.circle(a, (int(rng.integers(w)), int(rng.integers(h * .8, h))), int(rng.integers(1, 3)), (.1, .09, .07), -1)
    return a.astype(np.float32)
def frame(a, color, t, inset=6): h, w = a.shape[:2]; cv2.rectangle(a, (inset, inset), (w - inset - 1, h - inset - 1), color, t); return a

INK, WHITE, RED = (.012, .012, .014), (.85, .85, .82), (.5, .02, .015)
def run():
    # Light boxes. The first four are the corner's own signs.
    a = lit(280, 1400, (.10, .75, .86), 3, True); cv2.rectangle(a, (110, 40), (170, 240), (.95, .98, .98), -1); cv2.rectangle(a, (40, 110), (240, 170), (.95, .98, .98), -1); text(a, '薬', 140, 420, 250, WHITE, HEAVY); text(a, 'くすり', 140, 900, 210, WHITE, HEAVY, True); text(a, 'PHARMACY 24H', 140, 1340, 30, WHITE, SANS); place('pharmacy', a)
    a = lit(1440, 160, (.06, .55, .26), 2); text(a, '環状線', 330, 80, 118, WHITE, SANS); text(a, 'LOOP LINE', 800, 80, 96, WHITE, SANS); cv2.circle(a, (90, 80), 56, WHITE, -1, cv2.LINE_AA); text(a, '9', 90, 80, 90, (.02, .25, .1), SANS); cv2.arrowedLine(a, (1180, 80), (1380, 80), WHITE, 16, cv2.LINE_AA, 0, .3); place('rail', a)
    a = lit(480, 160, (.95, .62, .06), 2); cv2.rectangle(a, (14, 14), (146, 146), (.02, .06, .3), -1); text(a, 'P', 80, 82, 130, WHITE, SANS); text(a, '駐車場', 310, 62, 92, INK, SANS); text(a, '空 VACANT', 310, 130, 34, INK, SANS); place('parking', a)
    # Smaller ones further on, each with its own hue.
    for n, s, c, ink, f in (('pawn', '質', (.8, .14, .03), WHITE, SERIF), ('dentist', '歯科', (.75, .85, .82), (.02, .1, .25), SANS), ('fortune', '占い', (.38, .08, .55), WHITE, BRUSH), ('keys', '合鍵', (.9, .75, .1), INK, HEAVY), ('bath', 'ゆ', (.05, .14, .5), WHITE, HEAVY), ('mahjong', '麻雀', (.04, .32, .12), WHITE, HEAVY), ('bar3', 'BAR 三階', (.7, .1, .16), WHITE, SERIF), ('clock', '時計修理', (.75, .72, .62), INK, SERIF)):
        k = len(s.replace('BAR ', '')); h = 180 * max(k, 1) + 60; a = lit(200, h, c, 2, True)
        if s.startswith('BAR'): text(a, 'BAR', 100, 60, 64, ink, f); text(a, s[4:], 100, h / 2 + 40, 130, ink, f, True)
        else: text(a, s, 100, h / 2, 158, ink, f, True, gap=.05)
        place(n, frame(a, tuple(np.array(ink) * .8), 4))
    # Paper. Menu strips, posters, notices, stickers.
    for i, (s, p) in enumerate((('醤油麺', '680'), ('味噌麺', '720'), ('塩麺', '680'), ('夜光麺', '980'), ('葱大盛', '120'), ('味玉', '110'), ('焼餃子', '420'), ('麦酒', '500'), ('冷奴', '300'), ('白飯', '180'))):
        a = sheet(74, 330, (.62, .5, .3) if i != 3 else (.55, .06, .03)); ink = INK if i != 3 else (.85, .7, .3); text(a, s, 37, 125, 62, ink, BRUSH, True, gap=.08); text(a, p, 37, 295, 32, ink, SERIF); place(f'menu{i}', a)
    a = sheet(300, 420, (.62, .6, .52)); text(a, '空室あり', 150, 70, 66, INK, SANS); text(a, 'ROOM 3F', 150, 150, 50, RED, SANS); text(a, '家賃 四万', 150, 215, 44, INK, SANS)
    for i in range(9): x = 10 + i * 32; cv2.line(a, (x, 300), (x, 419), (.2, .2, .2), 1); text(a, '3F 0417', x + 16, 360, 13, INK, SANS, True)
    place('room', a)
    a = sheet(300, 420, (.55, .1, .04)); cv2.circle(a, (150, 160), 104, (.8, .62, .2), -1, cv2.LINE_AA); text(a, '祭', 150, 165, 170, (.35, .02, .01), BRUSH); text(a, '死網祭', 150, 330, 74, (.85, .75, .55), BRUSH); text(a, 'DEAD NET FESTIVAL', 150, 395, 24, (.85, .75, .55), SERIF); place('festival', a)
    a = sheet(300, 420, (.05, .06, .08)); cv2.ellipse(a, (150, 170), (110, 60), 0, 0, 360, (.75, .78, .8), 6, cv2.LINE_AA); cv2.circle(a, (150, 170), 38, (.75, .78, .8), -1, cv2.LINE_AA); text(a, '考えるな', 150, 300, 60, WHITE, SANS); text(a, 'THINK QUIETLY', 150, 370, 34, WHITE, SANS); place('quiet', a)
    a = sheet(300, 420, (.66, .64, .6)); text(a, '尋ね人', 150, 50, 66, INK, SERIF); cv2.rectangle(a, (75, 95), (225, 290), (.12, .12, .12), -1); cv2.ellipse(a, (150, 180), (38, 50), 0, 0, 360, (.4, .38, .36), -1, cv2.LINE_AA); cv2.ellipse(a, (150, 300), (66, 62), 0, 180, 360, (.3, .29, .28), -1, cv2.LINE_AA); text(a, 'HAVE YOU HEARD HER', 150, 325, 24, INK, SANS); text(a, '声を聞いたら', 150, 375, 36, INK, SERIF); place('missing', a)
    a = sheet(300, 200, (.7, .55, .05)); cv2.fillPoly(a, [np.array([[60, 40], [16, 116], [104, 116]])], INK, cv2.LINE_AA); cv2.fillPoly(a, [np.array([[66, 52], [42, 86], [58, 86], [50, 108], [78, 74], [62, 74]])], (.7, .55, .05), cv2.LINE_AA); text(a, '高電圧', 200, 70, 58, INK, SANS); text(a, 'HIGH VOLTAGE', 150, 160, 34, INK, SANS); place('volt', a)
    a = sheet(420, 90, (.10, .13, .16)); text(a, '宵町 三丁目 14', 210, 45, 46, WHITE, SANS); place('address', a)
    a = sheet(512, 512, (.05, .01, .012), .3); text(a, '夜光', 256, 250, 230, (.8, .76, .68), BRUSH); place('noren', a)
    # A panel of dots that scrolls.
    a = np.zeros((48, 1400, 3), np.float32); text(a, '次の電車は 二番線 NEXT TRAIN 2 MIN  頭の中を覗かれたら 114番へ', 700, 24, 44, (1, .42, .05), DOTS); place('dots', a)
    # A vending machine's window.
    a = sheet(400, 440, (.8, .82, .8), .03)
    for r in range(4):
        y = 14 + r * 106; cv2.rectangle(a, (10, y), (390, y + 82), (.45, .47, .48), -1)
        for c in range(9):
            x = 34 + c * 41; col = np.array([(.6, .03, .03), (.05, .2, .5), (.75, .5, .05), (.1, .35, .12), (.7, .7, .68), (.25, .1, .05), (.02, .02, .03)][int(rng.integers(7))])
            for k in range(-13, 14): a[y + 10:y + 78, x + k] = col * (1 - (k / 15) ** 2 * .75) + .12 * np.exp(-((k + 6) / 2.5) ** 2)
            a[y + 32:y + 52, x - 13:x + 14] *= .4; a[y + 32:y + 52, x - 13:x + 14] += .35; a[y + 7:y + 11, x - 10:x + 11] = .5
        cv2.rectangle(a, (10, y + 84), (390, y + 98), (.1, .1, .11), -1)
        for c in range(9): cv2.rectangle(a, (26 + c * 41, y + 87), (42 + c * 41, y + 95), (.05, .5, .9) if rng.random() > .2 else (.7, .05, .03), -1)
    place('drinks', a)
    # Medicine shelves and a hotel's price board.
    a = sheet(700, 420, (.7, .74, .75), .03)
    for r in range(6):
        y = 6 + r * 68; x = 6
        while x < 670:
            w, h = int(rng.integers(16, 44)), int(rng.integers(28, 58)); col = rng.random(3) ** 2 * .7 + .08; k = int(rng.integers(1, 5))
            for _ in range(k):
                if x + w > 694: break
                a[y + 60 - h:y + 60, x:x + w] = col; a[y + 60 - h // 2 - 4:y + 60 - h // 2 + 3, x + 3:x + w - 3] = .7; a[y + 60 - h:y + 60, x + w - 1] = .03; x += w
        a[y + 60:y + 66] = (.5, .52, .53)
    place('shelves', a)
    a = lit(300, 300, (.7, .3, .1), 3); text(a, '休憩 3200', 150, 90, 52, WHITE, SERIF); text(a, '宿泊 6800', 150, 170, 52, WHITE, SERIF); text(a, 'REST / STAY', 150, 245, 34, WHITE, SERIF); place('rest', a)

    neon('noodle', [('夜光麺', ROUND, -1.05, .02, 1.12, 0, False), ('NIGHTGLOW', ROUND, 1.95, .24, .40, 1, False), ('NOODLES', ROUND, 1.95, -.27, .36, 1, False)])
    neon('hotel', [('ホテル', ROUND, 0, 1.55, 1.28, 2, True), ('月影', ROUND, 0, -2.3, 1.32, 3, True)])
    neon('open', [('営業中', ROUND, 0, 0, .3, 0, False)])
    atlas = pack()
    cv2.imwrite(f'{OUT}/signs.webp', (np.clip(np.where(atlas <= .0031308, atlas * 12.92, 1.055 * np.maximum(atlas, 1e-6) ** (1 / 2.4) - .055), 0, 1) * 255 + .5).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 90])
    json.dump({'rects': RECTS, 'neon': NEON}, open(f'{WORK}/signs.json', 'w')); print(len(RECTS), {k: len(v) for k, v in NEON.items()})
run()
