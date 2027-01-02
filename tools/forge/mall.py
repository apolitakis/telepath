"""The mall's hall: the escalator, and what stands around it. Written with the train's words. See art/props/mall.md."""
import numpy as np
from carriage import SCALE as OTHERS, Car, words
from kit import bend, move, rot_x, rot_y, rot_z, unit

SCALE = OTHERS | {'tread': 0.95, 'yellow': 0.6, 'panel': 0.6, 'tooth': 0.7, 'belt': 0.5, 'lacquer': 0.7, 'wood': 0.8, 'green': 0.5, 'cane': 0.7, 'rope': 0.6, 'plaster': 0.6, 'hide': 0.75}
# One step: so deep, so high. 27 go from floor to floor.
D, R, HALF = 1 / 3, 5.38 / 27, 0.985


class Hall(Car):
    """Adds what the mall is made of."""
    def steps(self, w, n):
        for k in range(n):
            x, y = k * D, (k + 1) * R
            w.box('tread', x + 0.002, y - 0.035, -HALF, x + D + 0.006, y, HALF, 0.003)
            # the riser bulges a little, as they do, so that the comb can eat it
            w.grid('tread', (x + 0.006, y - R - 0.002, -HALF), (x + 0.006, y - R - 0.002, HALF), (x + 0.006, y - 0.006, -HALF), 1, 6, bend=lambda p, s, t: p + np.stack([0.016 * (1 - t) ** 2, 0 * s, 0 * s], 1))
            for s in (-1, 1):
                w.box('yellow', x + 0.004, y, s * HALF, x + D, y + 0.0012, s * (HALF - 0.035))
            w.box('yellow', x + 0.0025, y, -HALF + 0.035, x + 0.030, y + 0.0012, HALF - 0.035)

    def along(self, w, mat, path, outline, bevel=False):
        """Pulls an outline along a bent line in the plane of x and y. outline: (off the line, z), convex. Ends are closed."""
        p = np.asarray(path, float)
        d = unit(np.diff(p, axis=0)); n = np.stack([-d[:, 1], d[:, 0]], 1)
        m = [n[0]] + [unit(a + b) / np.sqrt((1 + a @ b) / 2) for a, b in zip(n, n[1:])] + [n[-1]]
        o = np.asarray(outline, float); mid = o.mean(0)
        at = lambda i, q: np.array([*(p[i] + m[i] * q[0]), q[1]])
        for a, b in zip(o, np.roll(o, -1, 0)):
            e = b - a
            way = np.array([e[1], -e[0]]); way = way if way @ ((a + b) / 2 - mid) > 0 else -way
            for i in range(len(p) - 1):
                c = [at(i, a), at(i + 1, a), at(i + 1, b), at(i, b)]
                out = np.array([*(n[i] * way[0]), way[1]])
                if np.cross(c[1] - c[0], c[3] - c[0]) @ out < 0:
                    c = [c[0], c[3], c[2], c[1]]
                w.quad(mat, *c)
        for i, s in ((0, -1), (len(p) - 1, 1)):
            t = d[0] if i == 0 else d[-1]
            w.poly(mat, [at(i, q) for q in o], np.array([*(t * s), 0]))

    def sides(self, w, path, cheek, belt, ends=()):
        """Both sides of the escalator: what hides the chain, the edge that carries the glass, the belt."""
        for s in (-1, 1):
            z = lambda a, b: [(0, s * a), (0, s * b)]
            self.along(w, 'panel', path, [(-0.16, s * 0.990), (0.285, s * 0.990), (0.285, s * 1.000), (-0.16, s * 1.000)])
            self.along(w, 'fold', path, [(0.030, s * 0.990), (0.055, s * 0.990), (0.050, s * 0.972), (0.035, s * 0.972)])
            self.along(w, 'inox', path, [(0.280, s * 0.988), (0.302, s * 0.992), (0.302, s * 1.150), (0.280, s * 1.162)])
            self.along(w, 'rubber#0c0d0e', path, [(0.300, s * 1.056), (0.316, s * 1.060), (0.316, s * 1.086), (0.300, s * 1.090)])
            w.extrude('inox', cheek if s > 0 else cheek, *((1.150, 1.160) if s > 0 else (-1.160, -1.150)))
            self.along(w, 'bright', belt, [(-0.045, s * 1.060), (-0.020, s * 1.052), (-0.020, s * 1.094), (-0.045, s * 1.086)])
            oval = [(0.022 * np.sin(q), s * 1.073 + 0.042 * np.cos(q)) for q in np.linspace(0, 2 * np.pi, 14, endpoint=False)]
            self.along(w, 'belt', belt, oval)

    def age(self, s):
        import wear as a
        from wear import step
        super().age(s)
        t, seed = a.tints(s), self.seed + 300
        x, y, z = s.P.T
        # cast aluminum with grooves, polished where feet go
        q = s.of('tread')
        g = np.abs(((z / 0.0092) % 1) - 0.5) * 2
        walked = np.exp(-(((np.abs(z) - 0.42) / 0.26) ** 2)) * (0.6 + 0.6 * s.noise(0.10, seed))
        s.lay(q, np.array([0.30, 0.305, 0.31]) * (0.55 + 0.35 * g + 0.25 * walked)[:, None], 0.46, 0.9)
        s.rough -= q * 0.14 * walked
        s.high += q * step(0.25, 0.6, g) * 0.0022
        s.lay(q * step(0.55, 0.1, g) * 0.8, (0.022, 0.020, 0.018), 0.85)
        s.lay(q * step(0.60, 0.82, s.noise(0.05, seed + 1)) * 0.35, (0.05, 0.045, 0.04), 0.8)
        q = s.of('yellow')
        s.lay(q, np.array([0.56, 0.36, 0.030]) * (0.8 + 0.3 * s.noise(0.02, seed + 2))[:, None], 0.5)
        s.lay(q * step(0.45, 0.75, s.noise(0.012, seed + 3) + 0.35 * walked), (0.20, 0.20, 0.20), 0.5, 0.6)
        q = s.of('panel')
        s.lay(q, np.array([0.33, 0.335, 0.34]) * (0.8 + 0.25 * s.noise(0.002, seed + 4, 2, stretch=(40, 1, 1)))[:, None], 0.34, 1.0)
        a.scratches(s, q, 220, seed=seed + 5, long=0.16)
        q = s.of('belt')
        s.lay(q, np.array([0.020, 0.021, 0.023]) * (0.8 + 0.5 * s.noise(0.06, seed + 6))[:, None], 0.44)
        s.lay(q * step(0.62, 0.85, s.noise(0.03, seed + 7)) * 0.5, (0.06, 0.06, 0.058), 0.7)
        s.lay(s.of('tooth'), np.array([0.42, 0.36, 0.20]) * (0.7 + 0.5 * s.noise(0.02, seed + 8))[:, None], 0.4, 1.0)
        # what the others here are made of
        q = s.of('lacquer')
        s.lay(q, t * (0.88 + 0.22 * s.noise(0.18, seed + 9))[:, None], 0.24)
        s.high += q * (s.noise(0.02, seed + 10, 2) - 0.5) * 0.0002
        a.scratches(s, q, 120, seed=seed + 11, long=0.07)
        a.chips(s, q, seed=seed + 12, much=0.14, size=0.007, thick=0.0001, bare=(0.3, 0.3, 0.3))
        q = s.of('wood')
        grain = s.noise(0.004, seed + 13, 3, stretch=(22, 1, 1))
        s.lay(q, t * (0.55 + 0.75 * grain)[:, None], 0.55)
        s.high += q * (grain - 0.5) * 0.0004
        q = s.of('green')
        s.lay(q, t * (0.6 + 0.8 * s.noise(0.02, seed + 14))[:, None], 0.6)
        q = s.of('cane')
        s.lay(q, t * (0.75 + 0.4 * s.noise(0.05, seed + 15, 2, stretch=(1, 8, 1)))[:, None], 0.35)
        q = s.of('rope')
        twist = np.sin((y * 1.6 + np.arctan2(z, x) * 0.05) * 2 * np.pi / 0.012)
        s.lay(q, t * (0.7 + 0.25 * twist + 0.3 * s.noise(0.006, seed + 16))[:, None], 0.9)
        s.high += q * twist * 0.0012
        # imitation leather, cracked where people sit
        q = s.of('hide')
        pores = s.noise(0.0022, seed + 18, 2)
        s.lay(q, t * (0.72 + 0.4 * s.noise(0.09, seed + 19) + 0.15 * pores)[:, None], 0.42)
        s.high += q * (pores - 0.5) * 0.0005
        s.rough += q * 0.18 * (s.noise(0.06, seed + 20) - 0.5)
        s.lay(q * step(0.66, 0.84, s.noise(0.016, seed + 21, 3)) * step(0.45, 0.7, s.noise(0.15, seed + 22)) * 0.5, (0.16, 0.12, 0.09), 0.8)
        s.lay(s.of('plaster'), t * (0.85 + 0.2 * s.noise(0.05, seed + 17))[:, None], 0.7)


def newel(at, way, r=0.32):
    """The half circle where the belt turns back. at: where it arrives on top, way: -1 to the left."""
    q = np.linspace(0, np.pi, 15)
    return [(at[0] + way * r * np.sin(k), at[1] - r + r * np.cos(k)) for k in q]


def landing(me, w, x0, x1, y):
    """The plate one steps on, with the comb that closes it. The comb is at x1 and its teeth point there."""
    way = 1 if x1 > x0 else -1
    w.box('tread', min(x0, x1), y - 0.02, -HALF, max(x0, x1), y + 0.010, HALF, 0.003)
    for s in (-1, 1):
        w.box('inox', min(x0, x1), y - 0.02, s * HALF, max(x0, x1), y + 0.012, s * 1.15, 0.002)
    w.box('tooth', x1 - way * 0.16, y + 0.010, -HALF, x1 - way * 0.02, y + 0.016, HALF, 0.002)
    for z in np.arange(-HALF + 0.012, HALF - 0.005, 0.0184):
        w.beam('tooth', (x1 - way * 0.025, y + 0.012, z), (x1 + way * 0.045, y + 0.004, z), 0.007, 0.007)
    for z in np.arange(-0.9, 0.91, 0.2):
        with w.push(move(x1 - way * 0.09, y + 0.016, z)):
            w.lathe('bright', [(0.008, 0), (0.008, 0.0015), (0, 0.0015)], 12, crease=40)


def clip(points, y0):
    """The part of an outline over y0."""
    out = []
    for a, b in zip(points, points[1:] + points[:1]):
        if a[1] >= y0:
            out.append(a)
        if (a[1] - y0) * (b[1] - y0) < 0:
            t = (y0 - a[1]) / (b[1] - a[1]); out.append((a[0] + t * (b[0] - a[0]), y0))
    return out


S = unit(np.array([D, R])); N = np.array([-S[1], S[0]])


def edge(k):
    """The front edge of step k."""
    return np.array([k * D, (k + 1) * R])


def off(p, a):
    return tuple(np.asarray(p) + N * a)


# --- Pictures ---

def face(d, x, y, r, skin, hair, k, sober=False):
    """Somebody in a photo: a round head, and the eyes the machine makes for them."""
    d.ellipse((x - r * 1.16, y - r * 1.28, x + r * 1.16, y + r * (0.9 if k % 2 else 1.5)), hair)
    d.rounded_rectangle((x - r * 1.35, y + r * 1.05, x + r * 1.35, y + r * 3), r * 0.6, ('#2a3a5a', '#d8d2c4', '#7a2030', '#1a1b20')[k % 4])
    d.rectangle((x - r * 0.28, y + r * 0.7, x + r * 0.28, y + r * 1.25), skin); d.ellipse((x - r * 0.86, y - r, x + r * 0.86, y + r), skin)
    d.chord((x - r * 0.98, y - r * 1.16, x + r * 0.98, y + r * 0.5), 180 + 12 * (k % 3), 360 - 9 * (k % 2), hair)
    e = 0.11 if sober else 0.20
    for s in (-1, 1):
        d.ellipse((x + s * r * 0.38 - r * e, y + r * 0.10 - r * e * (0.8 if sober else 1.2), x + s * r * 0.38 + r * e, y + r * 0.10 + r * e * (0.8 if sober else 1.2)), '#181014')
        if not sober:
            d.ellipse((x + s * r * 0.38 - r * 0.02, y - r * 0.04, x + s * r * 0.38 + r * 0.11, y + r * 0.09), '#ffffff'); d.ellipse((x + s * r * 0.56 - r * 0.14, y + r * 0.34, x + s * r * 0.56 + r * 0.14, y + r * 0.48), '#f09aa0')
    if sober:
        d.line((x - r * 0.24, y + r * 0.58, x + r * 0.24, y + r * 0.58), '#8a4a44', max(2, int(r * 0.07)))
    else:
        d.chord((x - r * 0.22, y + r * 0.34, x + r * 0.22, y + r * 0.72), 0, 180, '#a82838')


SKIN, HAIR = ('#f0cdb0', '#c89a74', '#f4d8c4', '#8a5a3c'), ('#1a1214', '#5a3220', '#c8a060', '#2a2c48')


def snap(k, ground):
    """One picture from the machine for fun."""
    def draw(d, w, h):
        from type import write
        d.rectangle((0, 0, w, h), '#ffffff'); d.rectangle((w * 0.04, h * 0.04, w * 0.96, h * 0.96), ground)
        rng = np.random.default_rng(k)
        for _ in range(16):
            x, y, r = rng.uniform(0, w), rng.uniform(0, h), rng.uniform(0.01, 0.045) * w
            d.regular_polygon((x, y, r), 4, rotation=45, fill='#ffffff') if rng.random() < 0.5 else d.ellipse((x - r, y - r, x + r, y + r), '#ffe680')
        r = h * 0.20
        for q, x in enumerate((0.33, 0.68)):
            face(d, w * x, h * (0.48 + 0.04 * ((k + q) % 2)), r, SKIN[(k + q) % 4], HAIR[(k * 2 + q) % 4], k + q)
        if k % 2:
            for x in (0.33, 0.68):
                for s in (-1, 1):
                    d.polygon([(w * x + s * r * 0.95, h * 0.36), (w * x + s * r * 0.75, h * 0.14), (w * x + s * r * 0.25, h * 0.27)], '#3a2630')
        write(d, ('ずっと友達', '昨日', 'だれ?', '会えた')[k % 4], w * 0.5, h * 0.79, int(h * 0.13), '#e0287a', weight=800, middle=True)
    return draw


def strip(k, sober=True):
    """Four pictures under each other, all the same."""
    def draw(d, w, h):
        d.rectangle((0, 0, w, h), '#f4f2ea')
        for q in range(4):
            y = h * (0.02 + q * 0.245)
            d.rectangle((w * 0.07, y, w * 0.93, y + h * 0.225), '#8fb0c8' if sober else '#f0a8c0')
            part = d._image.crop((int(w * 0.07), int(y), int(w * 0.93), int(y + h * 0.225)))
            from PIL import ImageDraw
            g = ImageDraw.Draw(part); face(g, part.width / 2, part.height * 0.50, part.height * 0.27, SKIN[k % 4], HAIR[(k + 1) % 4], k, sober)
            d._image.paste(part, (int(w * 0.07), int(y)))
    return draw


def sky(top, low, rows, dots=0, seed=0, clear=0.0):
    """A ground that goes from one color to another, with words and dots on it."""
    def draw(d, w, h):
        a, b = [np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float) for c in (top, low)]
        for y in range(0, int(h), 2):
            d.rectangle((0, y, w, y + 2), tuple((a + (b - a) * y / h).astype(int)))
        rng = np.random.default_rng(seed)
        for _ in range(dots):
            x, y, r = rng.uniform(0, w), rng.uniform(clear, 1) * h, rng.uniform(0.006, 0.03) * max(w, h)
            d.ellipse((x - r, y - r, x + r, y + r), ('#ffffff', '#ffd8e8', '#ffe680')[int(rng.integers(3))]) if rng.random() < 0.6 else d.regular_polygon((x, y, r * 1.5), 5, rotation=float(rng.uniform(0, 70)), fill='#ffffff')
        print_rows(d, w, h, rows)
    return draw


def print_rows(d, w, h, rows):
    from type import font, write
    for text, y, size, tone, weight, *at in rows:
        px = int(h * size); long = sum(font(c, px, weight=weight).getlength(c) if c != ' ' else px * 0.3 for c in text)
        room = w * (1 - at[0] - 0.05 if at else 0.90)
        if long > room:
            y, px = y + size * (1 - room / long) / 2, int(px * room / long)
        write(d, text, w * at[0], h * y, px, tone, weight=weight) if at else write(d, text, w / 2, h * y, px, tone, weight=weight, middle=True)


def curtain(w, mat, x0, x1, y0, y1, z, folds=7, deep=0.028):
    """Cloth on rings. Its folds run together where it was pulled aside."""
    def hang(p, s, t):
        return p + np.stack([0.010 * np.sin(s * 9 + t * 3), 0.006 * np.sin(s * folds * 6.28 + 1), -deep * (0.45 + 0.55 * (1 - t)) * np.sin(s * folds * 2 * np.pi + 0.7 * np.sin(t * 2.5))], 1)
    w.grid(mat, (x1, y0, z), (x0, y0, z), (x1, y1, z), int(folds * 12), 14, bend=hang)
