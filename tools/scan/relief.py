"""Draws what's pressed, cut and printed on a plate: height in millimeters, paint, wear and rain, as one picture."""
import threading
import cv2
import numpy as np
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
FONT = {}
# Plates are drawn side by side, and a font that is read by two of them at once breaks.
READING = threading.Lock()

class Sheet:
    """A plate's own drawing. x and y run from 0 to 1, sizes are in millimeters."""
    def __init__(self, wide, tall, px, color=(.05, .052, .055), metal=0., rough=.5):
        self.mm = (wide * 1000, tall * 1000); self.w, self.h = max(16, int(wide * 1000 * px)), max(16, int(tall * 1000 * px)); self.px = px; self.high = np.zeros((self.h, self.w), np.float32); self.color = np.ones((self.h, self.w, 3), np.float32) * np.array(color, np.float32); self.metal = np.full((self.h, self.w), metal, np.float32); self.rough = np.full((self.h, self.w), rough, np.float32); self.keep = np.zeros((self.h, self.w), np.float32); self.glow = np.zeros((self.h, self.w), np.float32)
    def at(self, pts): return np.round(np.array([[(x * self.w - .5) * 16, (y * self.h - .5) * 16] for x, y in pts])).astype(np.int32)
    def mask(self, pts, soft=.4):
        m = np.zeros((self.h, self.w), np.uint8); cv2.fillPoly(m, [self.at(pts)], 255, cv2.LINE_AA, 4); m = m.astype(np.float32) / 255; return cv2.GaussianBlur(m, (0, 0), max(soft * self.px, .01)) if soft else m
    def line(self, pts, wide, closed=False):
        m = np.zeros((self.h, self.w), np.uint8); cv2.polylines(m, [self.at(pts)], closed, 255, max(1, int(round(wide * self.px))), cv2.LINE_AA, 4); return m.astype(np.float32) / 255
    def groove(self, pts, wide=1.4, deep=1.2, closed=False): m = cv2.GaussianBlur(self.line(pts, wide, closed), (0, 0), .35 * self.px + .3); self.high -= m * deep; self.rough += m * .2; return self
    def lift(self, pts, high=1.6, soft=.45, color=None, rough=None, metal=None):
        m = self.mask(pts, soft); self.high += m * high; k = m[..., None] ** 2
        if color is not None: self.color = self.color * (1 - k) + np.array(color, np.float32) * k
        if rough is not None: self.rough = self.rough * (1 - m) + rough * m
        if metal is not None: self.metal = self.metal * (1 - m) + metal * m
        return self
    def paint(self, pts, color, rough=None): m = self.mask(pts, 0)[..., None]; self.color = self.color * (1 - m) + np.array(color, np.float32) * m; self.high += m[..., 0] * .06; return self
    def light(self, pts): m = self.mask(pts, .2); self.glow = np.maximum(self.glow, m); return self
    def ring(self, x, y, r, n=28, sq=1.): a = np.linspace(0, 2 * np.pi, n, endpoint=False); return [(x + np.cos(t) * r / self.mm[0], y + np.sin(t) * r / self.mm[1]) for t in a]
    def bolt(self, x, y, r=3.2):
        self.high -= self.mask(self.ring(x, y, r * 1.35), .25) * .8; self.lift(self.ring(x, y, r), 1.1, .3, (.16, .16, .165), .38, .9); self.high -= self.mask(self.ring(x, y, r * .5, 6), .15) * 1.2; return self
    def vent(self, x0, y0, x1, y1, n=5, tilt=0.):
        for i in range(n): a, b = y0 + (y1 - y0) * (i + .2) / n, y0 + (y1 - y0) * (i + .72) / n; q = [(x0 + tilt * (1 - (a - y0) / (y1 - y0)), a), (x1 + tilt * (1 - (a - y0) / (y1 - y0)), a), (x1 + tilt * (1 - (b - y0) / (y1 - y0)), b), (x0 + tilt * (1 - (b - y0) / (y1 - y0)), b)]; m = self.mask(q, .35); self.high -= m * 2.4; self.color *= 1 - .8 * m[..., None]; self.rough += m * .2
        return self
    def box(self, x0, y0, x1, y1, cut=0.):
        """A panel's outline, with its corners cut, cut in millimeters."""
        a, b = cut / self.mm[0], cut / self.mm[1]; return [(x0 + a, y0), (x1 - a, y0), (x1, y0 + b), (x1, y1 - b), (x1 - a, y1), (x0 + a, y1), (x0, y1 - b), (x0, y0 + b)]
    def weave(self, step=9., high=.5):
        """Webbing sewn across, for vests and belts."""
        y = np.arange(self.h) / self.px; m = np.clip(np.sin(y / step * np.pi) * 3, -1, 1)[:, None] * np.ones((1, self.w)); self.high += m * high; return self
    def write(self, words, font, x, y, tall, color, turn=0.):
        """Stencils a line, its middle at x and y."""
        for f in font:
            with READING:
                if f not in FONT: t = TTFont(f); FONT[f] = t.getBestCmap(), t.getGlyphSet(), t['head'].unitsPerEm
        at = 0; lines = []
        for ch in words:
            cmap, glyphs, em = next(FONT[f] for f in font if ord(ch) in FONT[f][0]); scale = tall / em; g = glyphs[cmap[ord(ch)]]; pen = DecomposingRecordingPen(glyphs); cur = []
            with READING: g.draw(pen)
            for op, a in pen.value:
                if op == 'moveTo': cur = [a[0]]
                elif op == 'lineTo': cur.append(a[0])
                elif op == 'curveTo': p0 = np.array(cur[-1]); p = [np.array(q) for q in a]; cur += [tuple((1 - s) ** 3 * p0 + 3 * (1 - s) ** 2 * s * p[0] + 3 * (1 - s) * s * s * p[1] + s ** 3 * p[2]) for s in np.linspace(.14, 1, 7)]
                elif op == 'qCurveTo':
                    q = [np.array(k, float) for k in a]; p0 = np.array(cur[-1], float)
                    for i, c in enumerate(q[:-1]): end = q[-1] if i == len(q) - 2 else (c + q[i + 1]) / 2; cur += [tuple((1 - s) ** 2 * p0 + 2 * (1 - s) * s * c + s * s * end) for s in np.linspace(.2, 1, 5)]; p0 = end
                elif op in ('closePath', 'endPath') and len(cur) > 2: lines.append([(px + at, py) for px, py in cur]); cur = []
            at += g.width
        c, s = np.cos(np.radians(turn)), np.sin(np.radians(turn)); polys = [self.at([(x + ((px - at / 2) * scale * c - (py - em * .36) * scale * s) / self.mm[0], y - ((py - em * .36) * scale * c + (px - at / 2) * scale * s) / self.mm[1]) for px, py in l]) for l in lines]
        turns = np.zeros((self.h, self.w), np.float32)
        for q in polys: m = np.zeros((self.h, self.w), np.uint8); cv2.fillPoly(m, [q], 255, cv2.LINE_AA, 4); turns += np.sign(cv2.contourArea(q.astype(np.float32), True)) * m
        full = np.clip(np.abs(turns), 0, 255)
        m = (full / 255.)[..., None]; self.color = self.color * (1 - m) + np.array(color, np.float32) * m; self.high += m[..., 0] * .05; return self

def wrap(a, size, at): h, w = size; r = np.tile(a, (h // a.shape[0] + 2, w // a.shape[1] + 2, 1)[:a.ndim]); return r[at[0]:at[0] + h, at[1]:at[1] + w]

def finish(s, grain, seed=1, rain=1., wear=1., dim=.35, under=(.30, .31, .32), even=0.):
    """Ages a sheet: paint rubs off where hands and doorways reach, dirt stays in the cuts, and rain stands on it."""
    r = np.random.default_rng(seed); h, w, px = s.h, s.w, s.px; at = (r.integers(0, 200), r.integers(0, 200)); g = wrap(grain, (h, w), at); g = (g - g.mean()) / (g.std() + 1e-6)
    noise = lambda mm: (lambda q: (q - q.mean()) / (q.std() + 1e-6))(cv2.GaussianBlur(cv2.resize(r.normal(size=(max(4, int(h / px / mm) + 3), max(4, int(w / px / mm) + 3))).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC), (0, 0), 1))
    soft = cv2.GaussianBlur(s.high, (0, 0), 1.1 * px); edge = np.clip((s.high - soft) * 1.6, -1, 1); y, x = np.mgrid[0:h, 0:w]; rim = np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)) / px; rub = np.clip(edge, 0, 1) * 1.1 + np.exp(-rim / 1.0) * .62
    worn = np.clip((rub * wear + (g * .16 + noise(14) * .30 + noise(4) * .20) * np.clip(rub * 2 + .05, 0, 1) - .55) * 5, 0, 1); scratch = np.zeros((h, w), np.uint8)
    for _ in range(int(h * w / px / px / 1400 * wear)): a = r.uniform(0, [w, h]); d = r.normal(size=2); d *= r.uniform(4, 26) * px / np.linalg.norm(d); cv2.line(scratch, tuple(int(v * 16) for v in a), tuple(int(v * 16) for v in a + d), int(r.uniform(50, 200)), 1, cv2.LINE_AA, 4)
    scratch = scratch / 255. * .5; dirt = np.clip(-edge * 1.3 + noise(40) * .12 + .12, 0, 1); worn = np.maximum(worn, scratch * (noise(30) > .2)); c = s.color * (1 + (.10 * noise(60) + .07 * g) * (1 - even))[..., None]; k = worn[..., None]
    c = c * (1 - k) + np.array(under, np.float32) * k * .8; c = c * (1 - dirt[..., None] * .55); metal = s.metal * (1 - dirt) * (1 - worn) + worn * .8; rough = np.clip(s.rough + g * .05 + noise(25) * .05 + dirt * .25 - worn * .1, .12, .95); high = s.high + g * .035 - worn * .10
    # Drops: most tiny, few large, each a small lens.
    if rain:
        drops = np.zeros((h, w), np.float32); n = int(h * w / px / px / 34 * rain)
        for _ in range(n):
            q = min(.35 + r.exponential(.42), 2.4) * px; cx, cy = r.uniform(0, w), r.uniform(0, h); a0, a1, b0, b1 = max(0, int(cy - q * 1.4)), int(cy + q * 1.4) + 2, max(0, int(cx - q)), int(cx + q) + 2; yy, xx = np.mgrid[a0:min(a1, h), b0:min(b1, w)]
            if yy.size: d = ((xx - cx) / q) ** 2 + ((yy - cy) / (q * 1.2)) ** 2; drops[yy, xx] = np.maximum(drops[yy, xx], np.sqrt(np.maximum(1 - d, 0)) * q / px * .45)
        wet = np.clip(drops * 6, 0, 1); high = high + drops; rough = rough * (1 - wet) + .05 * wet; c = c * (1 - dim * wet[..., None]); damp = np.clip(noise(70) * .5 + .3, 0, 1); rough *= 1 - .35 * damp
    gy, gx = np.gradient(high * px); n = np.stack([-gx, gy, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); ao = np.clip(1 + (s.high - cv2.GaussianBlur(s.high, (0, 0), 3 * px)) * .35, .25, 1)
    return dict(color=np.clip(c, 0, 1), normal=n, orm=np.stack([ao, rough, metal], -1), glow=s.glow)
