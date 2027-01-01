"""Letters: as pictures for signs and bills, and as lines for tubes of neon."""
import functools
import glob
import math
import os
import re
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HOME = 'out/forge/fonts'


@functools.lru_cache(None)
def _maps(family, weight):
    """Which of the many small files holds which letter."""
    from fontTools.ttLib import TTFont
    cache = f'{HOME}/{family}-{weight}.npz'
    files = sorted(glob.glob(f'{HOME}/{family}/files/*-{weight}-normal*.woff2'), key=lambda f: (not re.search('latin-|japanese', f), f))
    if os.path.exists(cache):
        z = np.load(cache)
        return dict(zip(z['c'].tolist(), z['f'].tolist())), files
    out = {}
    for i, f in enumerate(files):
        for c in TTFont(f).getBestCmap():
            out.setdefault(c, i)
    np.savez(cache, c=np.array(list(out)), f=np.array(list(out.values())))
    return out, files


@functools.lru_cache(None)
def font(ch, size, family='m-plus-rounded-1c', weight=700):
    from fontTools.ttLib import TTFont
    m, files = _maps(family, weight)
    if ord(ch) not in m:
        # A display face has no rare letters: the heavy round one has them.
        m, files = _maps('m-plus-rounded-1c', 800)
    src = files[m[ord(ch)]]
    ttf = f'{HOME}/ttf/{os.path.basename(src)[:-6]}.ttf'
    if not os.path.exists(ttf):
        os.makedirs(f'{HOME}/ttf', exist_ok=True)
        f = TTFont(src)
        f.flavor = None
        f.save(ttf)
    return ImageFont.truetype(ttf, size)


def write(d: ImageDraw.ImageDraw, text, x, y, size, fill, family='m-plus-rounded-1c', weight=700, vertical=False, gap=1.0, middle=False, **more):
    """Text from its top left corner, or centered on x. Every letter may come from another file."""
    size = int(size)
    if vertical:
        for c in text:
            if c != ' ':
                f = font(c, size, family, weight)
                w = f.getlength(c)
                if c in 'ー〜':
                    im = Image.new('L', (size * 2, size * 2))
                    ImageDraw.Draw(im).text((size, size), c, fill=255, font=f, anchor='mm')
                    im = im.rotate(-90).transpose(Image.Transpose.FLIP_LEFT_RIGHT)
                    d._image.paste(fill, (int(x - size), int(y + size * 0.55 - size)), im)
                else:
                    d.text((x, y + size * 0.55), c, fill=fill, font=f, anchor='mm', **more)
            y += size * gap
        return y
    if middle:
        x -= sum(font(c, size, family, weight).getlength(c) if c != ' ' else size * 0.3 for c in text) / 2 * gap
    for c in text:
        if c == ' ':
            x += size * 0.3
            continue
        f = font(c, size, family, weight)
        d.text((x, y), c, fill=fill, font=f, **more)
        x += f.getlength(c) * gap
    return x


def _trace(skeleton):
    """Lines of a skeleton picture, as lists of points."""
    pts = set(map(tuple, np.argwhere(skeleton)))

    def near(p):
        return [q for q in ((p[0] + a, p[1] + b) for a in (-1, 0, 1) for b in (-1, 0, 1) if a or b) if q in pts]
    deg = {p: len(near(p)) for p in pts}
    done, lines = set(), []
    starts = [p for p in pts if deg[p] != 2] + list(pts)
    for s in starts:
        for q in near(s):
            if frozenset((s, q)) in done:
                continue
            line = [s, q]
            done.add(frozenset((s, q)))
            while deg[line[-1]] == 2:
                nxt = [r for r in near(line[-1]) if frozenset((line[-1], r)) not in done]
                if not nxt:
                    break
                done.add(frozenset((line[-1], nxt[0])))
                line.append(nxt[0])
            lines.append(np.array(line, float))
    return lines


def _soften(p, closed, step):
    p = np.asarray(p, float)
    for _ in range(10):
        if closed:
            p = (np.roll(p, 1, 0) + 2 * p + np.roll(p, -1, 0)) / 4
        else:
            q = p.copy()
            q[1:-1] = (p[:-2] + 2 * p[1:-1] + p[2:]) / 4
            p = q
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
    n = max(3, int(d[-1] / step))
    t = np.linspace(0, d[-1], n)
    return np.stack([np.interp(t, d, p[:, i]) for i in (0, 1)], 1)


@functools.lru_cache(None)
def strokes(ch, weight=100, family='m-plus-rounded-1c'):
    """The middle lines of a letter in a box of 1 by 1, y up: how a glass bender would draw it."""
    from skimage.morphology import skeletonize
    s = 320
    im = Image.new('L', (s, s))
    ImageDraw.Draw(im).text((s / 2, s / 2), ch, fill=255, font=font(ch, int(s * 0.94), family, weight), anchor='mm')
    out = []
    for l in _trace(skeletonize(np.asarray(im) > 110)):
        if len(l) < 9:
            continue
        p = _soften(l, False, 7)
        out.append(np.stack([p[:, 1] / s, 1 - p[:, 0] / s], 1))
    return out


@functools.lru_cache(None)
def outline(ch, weight=800, inset=0.0, family='m-plus-rounded-1c'):
    """The edge of a fat letter, for a second tube around the first."""
    from skimage.measure import find_contours
    from scipy.ndimage import distance_transform_edt as far
    s = 320
    im = Image.new('L', (s, s))
    ImageDraw.Draw(im).text((s / 2, s / 2), ch, fill=255, font=font(ch, int(s * 0.94), family, weight), anchor='mm')
    a = np.asarray(im) > 110
    d = far(a) - far(~a)
    out = []
    for l in find_contours(np.pad(d, 1, constant_values=-99), inset * s):
        if len(l) < 40:
            continue
        p = _soften(l[:-1], True, 7)
        out.append(np.stack([p[:, 1] / s, 1 - p[:, 0] / s], 1))
    return out
