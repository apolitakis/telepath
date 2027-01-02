"""Cars with glass you can look through and a cabin behind it. A car's own file gives the curves, the windows and the parts. Front toward +z, wheels on y = 0, the driver sits on the right (-x)."""
import numpy as np
from scipy.interpolate import PchipInterpolator
from kit import ball, bend, move, rot_x, rot_y, rot_z, rounded, smooth, unit

SCALE = {'under': 0.25, 'well': 0.25, 'tub': 0.35, 'lining': 0.3, 'cloth': 0.55, 'dash': 0.8, 'dial': 2.5, 'plate': 1.8, 'lamp': 1.5, 'red': 1.5, 'amber': 1.3, 'grille': 1.2, 'badge': 2.5, 'paper': 2.0, 'rubber': 0.7}


def curve(keys):
    k = np.array(keys, float)
    f = PchipInterpolator(k[:, 0], k[:, 1])
    return lambda q: f(np.clip(q, k[0, 0], k[-1, 0]))


def sheet(w, mat, v, way, on=None, flip_by=None):
    """A grid of points as a skin. way(p): a vector per point that the outside roughly faces."""
    m, k = v.shape[:2]
    i, j = np.meshgrid(np.arange(m - 1), np.arange(k - 1), indexing='ij')
    a = (i * k + j).ravel()
    q = np.stack([a, a + k, a + k + 1, a + 1], 1)
    p = v.reshape(-1, 3)
    f = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
    n = smooth(p, f)
    if (n * way(p)).sum() < 0:
        q, n, f = q[:, ::-1], -n, f[:, ::-1]
    for name, keep in ((mat, None),) if on is None else on.items():
        g = q if keep is None else q[keep.ravel()]
        if len(g):
            w.add(name, p, n, np.zeros((len(p), 2)), np.concatenate([g[:, [0, 1, 2]], g[:, [0, 2, 3]]]))
    return p, n


def inside(points, corners, r):
    """Meters inside an outline with round corners. Below zero is outside. corners: counter-clockwise or not, convex or nearly."""
    c = np.asarray(corners, float)
    mid = c.mean(0)
    # pulled in by r, then grown by r: that rounds it
    ring = []
    k = len(c)
    for i in range(k):
        a, b, d = c[i - 1], c[i], c[(i + 1) % k]
        u, v = unit(b - a), unit(d - b)
        nu, nv = np.array([-u[1], u[0]]), np.array([-v[1], v[0]])
        if nu @ (mid - b) < 0:
            nu, nv = -nu, -nv
        h = unit(nu + nv)
        ring.append(b + h * r / max(h @ nu, 0.2))
    c = np.array(ring)
    p = np.asarray(points, float)
    far, out = np.full(p.shape[:-1], 1e9), np.full(p.shape[:-1], -1e9)
    for i in range(k):
        a, b = c[i - 1], c[i]
        e = b - a
        t = np.clip(((p - a) @ e) / (e @ e), 0, 1)
        far = np.minimum(far, np.linalg.norm(p - a - t[..., None] * e, axis=-1))
        n = np.array([-e[1], e[0]]) / np.linalg.norm(e)
        if n @ (c.mean(0) - a) < 0:
            n = -n
        out = np.maximum(out, -((p - a) @ n))
    return r - np.where(out > 0, far, -far)


def outline(corners, r, steps=7):
    """The same outline as points, for a strip of rubber."""
    c = np.asarray(corners, float)
    e, f = c[1] - c[0], c[2] - c[1]
    if e[0] * f[1] - e[1] * f[0] < 0:
        c = c[::-1]
    out, k = [], len(c)
    for i in range(k):
        a, b, d = c[i - 1], c[i], c[(i + 1) % k]
        u, v = unit(a - b), unit(d - b)
        half = np.arccos(np.clip(u @ v, -1, 1)) / 2
        cut = min(r / np.tan(half), 0.48 * np.linalg.norm(a - b), 0.48 * np.linalg.norm(d - b))
        mid = b + unit(u + v) * np.hypot(cut, cut * np.tan(half))
        a0, a1 = b + u * cut - mid, b + v * cut - mid
        t0, t1 = np.arctan2(a0[1], a0[0]), np.arctan2(a1[1], a1[0])
        t1 = t0 + (t1 - t0 + np.pi) % (2 * np.pi) - np.pi
        rr = np.linalg.norm(a0)
        out += [mid + rr * np.array([np.cos(t), np.sin(t)]) for t in np.linspace(t0, t1, steps)]
    pts = []
    for a, b in zip(out, out[1:] + out[:1]):
        k = max(int(np.linalg.norm(b - a) / 0.03), 1)
        pts += [a + (b - a) * t / k for t in range(k)]
    return np.array(pts)


class Car:
    """What one car looks like, in meters."""
    ends = (-2.3, 2.3)
    axles, r, arch, tire, track = (1.40, -1.38), 0.312, 0.372, 0.185, 0.745
    half = top = low = crease = None       # curves along z: half the width, the lid's height, the sill, the crease on the flank
    lean, roll, crown = 0.030, 0.036, 0.020
    belt, roof, bulge = 0.935, 1.455, 0.050
    front = rear = wide = None             # curves over 0..1 from the belt to the roof's edge: windscreen, back window, half the width
    square, bow = (6.5, 6.5), (0.045, 0.032)
    sides, shield, hatch = (), None, None  # outlines: sides in (z, y), shield and hatch in (x, y), each with a radius
    strip = 'rubber#0b0b0c'
    fine = (400, 46)                       # how many faces the cabin has, around and up

    def __init__(self, **more):
        self.__dict__.update(more)

    # ---- the skin over the cabin
    def at(self, u, t):
        zf, zr, h = self.front(t), self.rear(t), self.wide(t)
        a = u * 2 * np.pi
        s, c = np.sin(a), np.cos(a)
        p = np.where(c > 0, 2 / self.square[0], 2 / self.square[1])
        x = h * np.sign(s) * np.abs(s) ** p
        z = (zf + zr) / 2 + (zf - zr) / 2 * np.sign(c) * np.abs(c) ** p
        z = z + (1 - (x / h) ** 2) * np.where(c > 0, self.bow[0], -self.bow[1])
        return np.stack([x, self.belt + (self.roof - self.belt) * t, z], -1)

    def side_x(self, z, y):
        """Half the width of the cabin at a place on its flank."""
        t = np.clip((y - self.belt) / (self.roof - self.belt), 0, 1)
        zf, zr, h = self.front(t), self.rear(t), self.wide(t)
        q = np.clip((z - (zf + zr) / 2) / ((zf - zr) / 2), -1, 1)
        e = np.where(q > 0, self.square[0], self.square[1])
        return h * np.clip(1 - np.abs(q) ** e, 0, 1) ** (1 / e)

    def end_z(self, x, y, way):
        t = np.clip((y - self.belt) / (self.roof - self.belt), 0, 1)
        zf, zr, h = self.front(t), self.rear(t), self.wide(t)
        way = np.where(np.asarray(way) < 0, -1, 1)
        e = np.where(way > 0, *self.square)
        q = np.clip(1 - np.abs(x / h) ** e, 0, 1) ** (1 / e)
        return (zf + zr) / 2 + way * (zf - zr) / 2 * q + way * (1 - (x / h) ** 2) * np.where(way > 0, *self.bow)

    def deep(self, p, n):
        """How far inside a window each point of the cabin lies, and which window."""
        out, which = np.full(len(p), -1.0), np.full(len(p), -1)
        flank = np.abs(n[:, 0]) > 0.62
        lists = [(flank, p[:, [2, 1]], c, r) for c, r in self.sides]
        for w, way in ((self.shield, 1), (self.hatch, -1)):
            lists.append(((~flank) & (n[:, 2] * way > 0.05), p[:, [0, 1]], *w) if w else (np.zeros(len(p), bool), p[:, [0, 1]], [(0, 0), (1, 0), (1, 1)], 0.1))
        for k, (on, q, c, r) in enumerate(lists):
            d = np.where(on, inside(q, c, r), -1.0)
            which = np.where(d > out, k, which)
            out = np.maximum(out, d)
        return out, which

    def cabin(self, w, glass):
        nu, nt = self.fine
        # evenly spaced around, since the powers crowd the points at the corners
        fine = np.linspace(0, 1, 20001)
        ring = self.at(fine, np.full(len(fine), 0.5))
        s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(ring, axis=0), axis=1))])
        u = np.interp(np.linspace(0, s[-1], nu + 1), s, fine)
        uu, tt = np.meshgrid(u, np.linspace(0, 1, nt), indexing='ij')
        v = self.at(uu, tt)
        du = np.gradient(v, axis=0)
        dt = np.gradient(v, axis=1)
        n = unit(np.cross(dt, du))
        n *= np.sign((n * (v - (0, v[..., 1].mean(), (self.front(0.5) + self.rear(0.5)) / 2))).sum(-1, keepdims=True))
        # the points nearest to a window's edge move onto it
        flat, nn = v.reshape(-1, 3), n.reshape(-1, 3)
        for _ in range(3):
            d, k = self.deep(flat, nn)
            side = (k < len(self.sides))[:, None]
            e = 0.0005
            a = np.where(side, [0, 0, 1.0], [1.0, 0, 0])
            ga = (self.deep(flat + a * e, nn)[0] - d) / e
            gy = (self.deep(flat + np.array([0, e, 0]), nn)[0] - d) / e
            near = np.abs(d) < 0.0085
            go = (-d * near)[:, None] * (ga[:, None] * a + gy[:, None] * np.array([0, 1.0, 0]))
            go = np.where(np.linalg.norm(go, axis=1, keepdims=True) < 0.02, go, 0)
            # along the skin, not out of it
            q = flat + go
            zx = np.where(side[:, 0], self.side_x(q[:, 2], q[:, 1]) * np.sign(q[:, 0]), q[:, 0])
            zz = np.where(side[:, 0], q[:, 2], self.end_z(q[:, 0], q[:, 1], np.sign(nn[:, 2])))
            flat = np.where(near[:, None], np.stack([zx, q[:, 1], zz], 1), flat)
        v = flat.reshape(v.shape)
        mid = (v[:-1, :-1] + v[1:, :-1] + v[1:, 1:] + v[:-1, 1:]) / 4
        d, k = self.deep(mid.reshape(-1, 3), n[:-1, :-1].reshape(-1, 3))
        hole = (d > 0).reshape(mid.shape[:2])
        # the roof rolls in from the last ring
        edge = v[:, -1]
        c = np.array([0, 0, (edge[:, 2].max() + edge[:, 2].min()) / 2])
        cap = []
        for q in np.linspace(0, 1, 20)[1:]:
            p = c + (edge - c) * [1, 0, 1] * max(1 - q ** 1.7, 1e-3)
            p[:, 1] = self.roof + self.bulge * np.sin(q * np.pi / 2) ** 0.85
            cap.append(p)
        v = np.concatenate([v, np.stack(cap, 1)], 1)
        shut = np.concatenate([~hole, np.ones((nu, len(cap)), bool)], 1)
        way = lambda p: p - (0, self.belt, c[2])
        sheet(w, 'shell', v, way, {'shell': shut})
        # the same skin from inside, a finger deeper
        inward = unit(np.stack([v[..., 0], 0 * v[..., 0], v[..., 2] - c[2]], -1)) * 0.022
        lining = v - inward - np.array([0, 0.018, 0]) * np.clip((v[..., 1:2] - self.roof + 0.05) / 0.05, 0, 1)
        rows = [*range(0, nt), *range(nt + 1, v.shape[1], 4)]
        shut = np.ones((nu, len(rows) - 1), bool)
        shut[:, :nt - 1] = ~hole
        sheet(w, 'lining', lining[:, rows], lambda p: -way(p), {'lining': shut})
        # glass, a little set back
        if glass is not None:
            m, kk = hole.shape
            g = v[:, :nt] - n * 0.005
            sheet(glass, 'pane', g, way, {'pane': hole})
        # rubber around each window
        for cs, r in self.sides:
            o = outline(cs, r)
            for s in (-1, 1):
                w.tube(self.strip, [(s * (float(self.side_x(z, y)) + 0.001), y, z) for z, y in o], 0.0085, 8, closed=True)
        for win, way_ in ((self.shield, 1), (self.hatch, -1)):
            if win:
                w.tube(self.strip, [(x, y, float(self.end_z(x, y, way_)) + 0.001 * way_) for x, y in outline(*win)], 0.0095, 8, closed=True)

    # ---- everything under the windows
    def flank(self, z, y):
        """Half the width of the lower body at a place on its side."""
        h, t, b, c = self.half(z), self.top(z), self.low(z), self.crease(z)
        under = h - 0.004 + 0.006 * np.sin(np.clip((y - b) / (c - b), 0, 1) * np.pi)
        over = h - 0.008 - self.lean * np.clip((y - c) / np.maximum(t - self.roll - c, 0.01), 0, 1) ** 1.5
        return np.where(y < c, under, over)

    def lower(self, w):
        f0, f1 = self.ends
        z = np.unique(np.concatenate([np.linspace(f0, f1, 250), [f0 + 0.004, f0 + 0.012, f1 - 0.004, f1 - 0.012]]))
        if f1 - f0 > 7:  # a long one needs more of them where its openings are
            z = np.unique(np.concatenate([z, *(np.linspace(a - self.arch - 0.05, a + self.arch + 0.05, 72) for a in self.axles)]))
        rows = []
        for zz, h, t, b, c in zip(z, self.half(z), self.top(z), self.low(z), self.crease(z)):
            side = [(h - 0.055, b), (h - 0.020, b + 0.012), (h - 0.008, b + 0.045)]
            side += [(float(self.flank(zz, y)), y) for y in np.linspace(b + 0.07, c - 0.012, 34)] + [(h - 0.002, c), (h - 0.006, c + 0.012)]
            side += [(float(self.flank(zz, y)), y) for y in np.linspace(c + 0.022, max(t - self.roll, c + 0.030), 12)]
            x0, y0 = side[-1]
            rise = max(t - y0, 0.004)
            side += [(x0 - self.roll * (1 - np.cos(q)), y0 + rise * np.sin(q)) for q in np.linspace(0, np.pi / 2, 8)[1:]]
            x1, y1 = side[-1]
            side += [(x1 * (1 - q), y1 + self.crown * (1 - (1 - q) ** 2)) for q in np.linspace(0, 1, 15)[1:]]
            rows.append(np.array([(x, y, zz) for x, y in side]))
        v = np.array(rows)
        m, k = v.shape[:2]
        cy = self.r + 0.012
        for az in self.axles:
            for _ in range(2):
                d = np.stack([v[..., 2] - az, v[..., 1] - cy], -1)
                l = np.linalg.norm(d, axis=-1)
                near = (np.arange(k) < 52) & (np.abs(l - self.arch) < 0.0115)
                new = d / np.maximum(l, 1e-6)[..., None] * self.arch
                v[..., 2] = np.where(near, az + new[..., 0], v[..., 2])
                v[..., 1] = np.where(near, cy + new[..., 1], v[..., 1])
            # a soft lip around the wheel
            l = np.hypot(v[..., 2] - az, v[..., 1] - cy)
            v[..., 0] += (np.arange(k) < 52) * 0.010 * np.exp(-np.clip(l - self.arch, 0, 9) / 0.018)
        mid = (v[:-1, :-1] + v[1:, :-1] + v[1:, 1:] + v[:-1, 1:]) / 4
        keep = np.ones(mid.shape[:2], bool)
        for az in self.axles:
            l = np.hypot(mid[..., 2] - az, mid[..., 1] - cy)
            keep &= ~((l < self.arch) & (np.arange(k - 1) < 52))
        # open under the cabin
        y = mid[..., 1]
        t = np.clip((y - self.belt) / (self.roof - self.belt), 0, 1)
        c = (self.front(t) + self.rear(t)) / 2
        keep &= ~((mid[..., 0] < self.side_x(c + (mid[..., 2] - c) * 1.045, y) - 0.030) & (np.arange(k - 1) >= 52))
        for s in (1, -1):
            sheet(w, 'shell', v * (s, 1, 1), lambda p: (p - (0, 0.55, 0)) * (1, 1, 0.2), {'shell': keep})
        for e, zz, way in ((m - 1, f1, 1), (0, f0, -1)):
            line, g = v[e], []
            for q in np.linspace(1, -1, 41):
                u = abs(q)
                g.append(np.stack([q * line[:, 0], line[:, 1] + 0 * u, np.full(k, zz) + way * self.nose * (1 - u ** 2) * np.sin(np.linspace(0, np.pi, k)) ** 0.5], 1))
            # the crown of the lid, where the sheet ends on the middle line
            g = np.array(g)
            lid = np.arange(k) >= k - 14
            share = np.abs(np.linspace(1, -1, 41))[:, None]
            up = (np.arange(k) - (k - 15)) / 14
            g[..., 0] = np.where(lid, np.linspace(1, -1, 41)[:, None] * line[k - 15, 0], g[..., 0])
            g[..., 1] = np.where(lid, line[k - 15, 1] + self.crown * (1 - share ** 2) * up, g[..., 1])
            g[..., 2] = zz + way * self.nose * (1 - share ** 2) * np.where(lid, 0.32 * (1 - up) ** 0.5, np.maximum(np.sin(np.linspace(0, np.pi, k)) ** 0.5, 0.32 * (np.arange(k) > k // 2)))
            sheet(w, 'shell', g, lambda p, way=way: np.tile([0, 0, way], (len(p), 1)))
    nose = 0.030

    def wells(self, w):
        cy = self.r + 0.012
        for z in self.axles:
            for s in (-1, 1):
                a = np.linspace(-0.25, np.pi + 0.25, 40)
                x = float(self.flank(z, cy + self.arch * 0.7)) - 0.006
                v = np.array([[(s * q, cy + self.arch * np.sin(b), z + self.arch * np.cos(b)) for q in (x, x - 0.15, x - 0.30)] for b in a])
                sheet(w, 'well', v, lambda p: np.stack([0 * p[:, 0], cy - p[:, 1], z - p[:, 2]], 1))
                # the inner wall
                w.poly('well', [(s * (x - 0.30), cy + self.arch * np.sin(b), z + self.arch * np.cos(b)) for b in np.linspace(0, np.pi, 24)], (s, 0, 0)) if s < 0 else w.poly('well', [(s * (x - 0.30), cy + self.arch * np.sin(b), z + self.arch * np.cos(b)) for b in np.linspace(np.pi, 0, 24)], (s, 0, 0))
        f0, f1 = self.ends
        x = float(self.half(0)) - 0.10
        w.box('under', -x, 0.17, f0 + 0.35, x, 0.215, f1 - 0.35)

    def tub(self, w, floor=0.28, back=None, fore=None):
        """Doors, floor and ends of the cabin from inside."""
        z0, z1 = float(self.rear(0)) + 0.06 if back is None else back, float(self.front(0)) - 0.06 if fore is None else fore
        y1 = self.belt + 0.004
        x = float(self.wide(0)) - 0.035
        z1 -= 0.10
        w.quad('tub', (-x, floor, z1), (x, floor, z1), (x, floor, z0), (-x, floor, z0))
        for s in (-1, 1):
            q = [(s * x, floor, z0), (s * x, floor, z1), (s * x, y1, z1), (s * x, y1, z0)]
            w.quad('tub', *(q[::-1] if s > 0 else q)[::-1])
            a, b = sorted((s * x, s * (x - 0.045)))
            mid = (self.front(0.3) + self.rear(0.3)) / 2
            w.box('dash', a, self.belt - 0.25, mid - 0.15, b, self.belt - 0.205, mid + 0.55, 0.012)
            w.box('chrome', min(s * (x - 0.012), s * x), self.belt - 0.12, mid + 0.42, max(s * (x - 0.012), s * x), self.belt - 0.095, mid + 0.53, 0.003)
        w.quad('tub', (-x, floor, z0), (x, floor, z0), (x, y1, z0), (-x, y1, z0))
        w.quad('tub', (x, floor, z1), (-x, floor, z1), (-x, y1, z1), (x, y1, z1))


def wheel(w, car, x, z, s, face, turn=0.0):
    """face(w): the rim, around y, with y toward the outside."""
    r, h = car.r, car.tire / 2
    with w.push(move(x, r, z) @ rot_y(turn) @ rot_z(-90 * s)):
        q = r - 0.117
        w.lathe('rubber#0f0f10', [(q, -h * 0.97), (q + 0.02, -h * 1.01), (r - 0.047, -h), (r - 0.020, -h * 0.88), (r - 0.005, -h * 0.67), (r, -h * 0.43), (r, h * 0.43), (r - 0.005, h * 0.67), (r - 0.020, h * 0.88), (r - 0.047, h), (q + 0.02, h * 1.01), (q, h * 0.97)], 80)
        for y in (-0.37, -0.13, 0.13, 0.37):
            w.lathe('black', [(r + 0.0003, h * y - 0.003), (r + 0.0006, h * y), (r + 0.0003, h * y + 0.003)], 80)
        w.lathe('black', [(0, -h * 0.5), (q, -h * 0.5), (q + 0.004, h * 0.9)], 48)
        face(w, q, h)


def pads(w, mat, wide, high, thick, channels=5, puff=0.014):
    """A cushion lying in x and y with its face toward +z: fluted, with soft edges. The origin is the middle of its lower edge, at its back."""
    nx, ny = 44, 26
    x, y = np.meshgrid(np.linspace(-1, 1, nx + 1), np.linspace(0, 1, ny + 1), indexing='ij')
    edge = np.clip(1 - np.maximum(np.abs(x), np.abs(y * 2 - 1)) ** 7, 0, 1) ** 0.5
    inner = np.clip((0.66 - np.abs(x)) / 0.05, 0, 1) * np.clip((0.43 - np.abs(y - 0.5)) / 0.04, 0, 1)
    ribs = np.abs(np.cos(x / 0.66 * channels * np.pi / 2)) ** 0.5
    side = np.clip((np.abs(x) - 0.66) / 0.34, 0, 1)
    z = thick * (0.35 + 0.65 * edge) + puff * inner * ribs + 0.030 * np.sin(np.clip(side * np.pi, 0, np.pi)) * edge
    r = 0.045
    q = np.maximum(np.abs(x) * wide / 2 - wide / 2 + r, 0)
    pinch = np.clip((np.abs(y * 2 - 1) * high / 2 - high / 2 + r) / r, 0, 1)
    xx = x * wide / 2 * (1 - 0.05 * pinch ** 2)
    v = np.stack([xx, y * high, z], -1)
    sheet(w, mat, v, lambda p: np.tile([0, 0, 1.0], (len(p), 1)))
    back = np.stack([xx[:, ::1], y * high, -0.02 * edge * np.ones_like(z)], -1)
    sheet(w, mat, back[::4, ::3][:, :], lambda p: np.tile([0, 0, -1.0], (len(p), 1)))
    # around the rim
    rim = lambda g: np.concatenate([g[:, 0], g[-1, 1:], g[-2::-1, -1], g[0, -2::-1]])
    a, b = rim(v), rim(back)
    sheet(w, mat, np.stack([a, b], 1), lambda p: np.stack([p[:, 0], p[:, 1] - high / 2, 0 * p[:, 0]], 1))


def seat(w, x, z, floor, mat='cloth', wide=0.50, tall=0.62, lean=14, head=True):
    """One seat, looking toward +z. z: where its back meets the cushion."""
    with w.push(move(x, floor + 0.13, z)):
        w.box('black', -wide / 2 + 0.05, -0.13, 0.02, wide / 2 - 0.05, 0.02, 0.44, 0.01)
        with w.push(rot_x(-90 + 7) @ rot_z(180)):
            pads(w, mat, wide, 0.50, 0.13)
        with w.push(move(0, 0.10, -0.02) @ rot_x(-lean)):
            pads(w, mat, wide, tall, 0.11)
            if head:
                for s in (-1, 1):
                    w.tube('chrome', [(s * 0.06, tall - 0.03, 0.03), (s * 0.06, tall + 0.06, 0.035)], 0.006, 8)
                with w.push(move(0, tall + 0.035, 0.0)):
                    pads(w, mat, 0.25, 0.17, 0.075, 1, 0.004)


def bench(w, z, floor, mat='cloth', wide=1.30, tall=0.50, lean=18):
    with w.push(move(0, floor + 0.13, z)):
        w.box('black', -wide / 2 + 0.02, -0.13, 0.02, wide / 2 - 0.02, 0.02, 0.44, 0.01)
        for s in (-1, 1):
            with w.push(move(s * wide / 4, 0, 0)):
                with w.push(rot_x(-90 + 7) @ rot_z(180)):
                    pads(w, mat, wide / 2 - 0.004, 0.48, 0.14)
                with w.push(move(0, 0.10, -0.02) @ rot_x(-lean)):
                    pads(w, mat, wide / 2 - 0.004, tall, 0.12)


def cowl(w, car, x, y, z):
    """From the dashboard's back edge down to the foot of the windscreen."""
    xs = np.linspace(-x, x, 25)
    foot = car.belt + 0.022
    v = np.array([[(q * (1 - 0.06 * k), y + (foot - y) * k, z + (float(car.end_z(q * 0.94, foot, 1)) - 0.035 - z) * k) for k in np.linspace(0, 1, 6)] for q in xs])
    sheet(w, 'dash', v, lambda p: np.tile([0, 1.0, 0], (len(p), 1)))


def steering(w, x, y, z, r=0.185, lean=28, spokes=(90, 210, 330)):
    with w.push(move(x, y, z) @ rot_x(lean) @ rot_y(180)):
        w.tube('dash', [(r * np.cos(t), r * np.sin(t), 0) for t in np.linspace(0, 2 * np.pi, 49)[:-1]], 0.0135, 12, closed=True)
        with w.push(rot_x(90)):
            w.lathe('dash', [(0, -0.05), (0.042, -0.05), (0.056, -0.01), (0.046, 0.010), (0, 0.014)], 30)
            w.lathe('chrome', [(0.018, 0.0125), (0.016, 0.0165), (0, 0.017)], 24)
        for a in spokes:
            c, s = np.cos(np.radians(a)), np.sin(np.radians(a))
            w.beam('dash', (c * 0.03, s * 0.03, -0.010), (c * r, s * r, 0), 0.030, 0.012, 0.004, up=(0, 0, 1))
        w.tube('black', [(0, 0, -0.04), (0, 0.02, -0.28)], 0.022, 12)
        for s in (-1, 1):
            w.tube('black', [(0, 0, -0.08), (s * 0.13, 0.02, -0.07)], 0.006, 8)


def dashboard(w, x, y, z, deep=0.34, driver=-0.34):
    """A shelf across the car, its face toward the seats (-z). y: its upper face, z: where its face is."""
    from kit import rounded
    shape = [(0, 0), (-deep, -0.01), (-deep, -0.28), (-0.10, -0.28), (0.005, -0.10), (0.018, -0.05), (0.014, -0.012)]
    with w.push(move(0, y, z) @ rot_y(90)):
        w.extrude('dash', shape, -x, x, 0.006)
    with w.push(move(driver, y - 0.055, z - 0.012) @ rot_y(180)):
        w.extrude('dash', rounded(0.36, 0.15, 0.03, 6, 0, 0.018), -0.05, 0.012, 0.006)
        w.extrude('dial', rounded(0.32, 0.105, 0.02, 6, 0, 0.016), 0.010, 0.0135, 0.0005)
    with w.push(move(0.06, y - 0.06, z - 0.014) @ rot_y(180)):
        w.extrude('black', rounded(0.20, 0.060, 0.006, 4), -0.02, 0.006, 0.002)
        w.extrude('dial2', rounded(0.10, 0.026, 0.003, 4, 0, 0.008), 0.004, 0.0068, 0.0003)
        for s in (-1, 1):
            with w.push(move(s * 0.078, 0, 0.006) @ rot_x(90)):
                w.lathe('chrome', [(0.011, 0), (0.010, 0.014), (0, 0.015)], 18)
    for px in (-0.16, 0.40, 0.55):
        with w.push(move(px, y - 0.045, z - 0.014) @ rot_y(180)):
            w.extrude('black', rounded(0.10, 0.05, 0.006, 4), -0.02, 0.005, 0.002)
            for k in range(4):
                w.box('dash', -0.045, -0.018 + k * 0.011, 0.004, 0.045, -0.015 + k * 0.011, 0.009, 0.001)


def far_mirror(w, car, tag='mirror'):
    """The one in the middle of the windscreen, and two blinds folded up beside it."""
    y = car.roof - 0.065
    z = float(car.end_z(0.0, y, 1)) - 0.10
    w.tube('black', [(0, y + 0.05, z + 0.02), (0, y, z)], 0.006, 8)
    with w.push(move(0, y - 0.02, z) @ rot_y(180)):
        w.extrude('black', rounded(0.23, 0.060, 0.02, 6), -0.014, 0.004, 0.005)
        w.extrude(tag, rounded(0.215, 0.048, 0.016, 6), 0.004, 0.0050, 0.0003)


def plate(w, y, z, way):
    with w.push(move(0, y, z) @ rot_y(0 if way > 0 else 180)):
        w.box('plate', -0.165, -0.0825, 0, 0.165, 0.0825, 0.0020, 0.0005)
        w.tube('steel', [(-0.168, -0.085, 0.001), (0.168, -0.085, 0.001), (0.168, 0.085, 0.001), (-0.168, 0.085, 0.001)], 0.003, 6, closed=True)
        for x in (-0.105, 0.105):
            with w.push(move(x, 0.060, 0.002) @ rot_x(90)):
                w.lathe('steel', [(0.007, 0), (0.007, 0.004), (0, 0.0045)], 6)


def wipers(w, car, y=None):
    y = (car.belt + 0.035) if y is None else y
    for x0, x1 in ((-0.50, -0.02), (0.04, 0.54)):
        p = [(x, yy, float(car.end_z(x, yy, 1)) + 0.016) for x, yy in zip(np.linspace(x0, x1, 9), y + 0.02 + 0.05 * np.linspace(0, 1, 9))]
        w.tube('black', p, 0.005, 6)
        q = [(x, yy, float(car.end_z(x, yy, 1)) + 0.008) for x, yy in zip(np.linspace(x0, x1, 9), y + 0.02 + 0.05 * np.linspace(0, 1, 9))]
        w.tube('rubber#0b0b0c', q, 0.004, 6)
        m = ((x0 + x1) / 2 - 0.02)
        w.tube('black', [(x0 + 0.02, y - 0.03, float(car.end_z(x0, y, 1)) + 0.035), (m, y + 0.045, float(car.end_z(m, y + 0.045, 1)) + 0.022)], 0.0055, 8)


def paint(s, car, color, gaps=(), rough=0.14, flakes=0.0, seats=(0.05, 0.05, 0.055), lining=(0.24, 0.23, 0.21), wet=0.34, seed=300):
    """The stuff that all cars are made of. gaps: (distance to a line in meters, where) for the joints of doors and lids. Returns where the paint is."""
    import wear as a
    from wear import step
    a.basics(s)
    x, y, z = s.P.T
    shell = s.of('shell')
    s.lay(shell, np.array(color) * (0.94 + 0.12 * s.noise(0.4, seed))[:, None], rough)
    if flakes:
        s.color += (shell * flakes * (s.noise(0.0012, seed + 9, 2) - 0.45))[:, None] * np.array([1, 1, 1.05])
        s.metal += shell * 0.35
    s.high += shell * (s.noise(0.0020, 2, 2) - 0.5) * 0.000018
    for d, on in gaps:
        k = shell * on
        s.high -= k * np.exp(-(d / 0.0024) ** 2) * 0.0035
        s.lay(k * np.exp(-(d / 0.0026) ** 2) * 0.95, (0.010, 0.009, 0.008), 0.8)
    s.lay(s.of('chrome'), (0.56, 0.565, 0.58), 0.12, 1.0)
    s.lay(s.of('disc'), (0.34, 0.34, 0.35), 0.30, 0.9)
    s.lay(s.of('black') + s.of('under') + s.of('well'), (0.010, 0.010, 0.0105), 0.7)
    s.lay(s.of('mirror'), (0.62, 0.64, 0.66), 0.03, 1.0)
    # inside: cloth with a weave, grained plastic, felt on the floor
    cloth = s.of('cloth')
    weave = 0.5 + 0.5 * np.sin(s.P[:, 0] * 2 * np.pi / 0.004) * np.sin((y + z) * 2 * np.pi / 0.004)
    s.lay(cloth, np.array(seats) * (0.75 + 0.35 * weave + 0.25 * (s.noise(0.08, seed + 1) - 0.5))[:, None], 0.85)
    s.high += cloth * weave * 0.0002
    s.lay(s.of('dash'), np.array([0.022, 0.022, 0.024]) * (0.85 + 0.3 * s.noise(0.002, seed + 2, 2))[:, None], 0.55)
    s.lay(s.of('tub'), np.array([0.040, 0.038, 0.036]) * (0.6 + 0.8 * s.noise(0.004, seed + 3, 3))[:, None], 0.95)
    s.lay(s.of('lining'), np.array(lining) * (0.85 + 0.3 * s.noise(0.003, seed + 4, 2))[:, None], 0.9)
    return shell


def dirt(s, car, shell, chipped=0.16, film=0.55, wet=0.34, primer=(0.20, 0.19, 0.18), seed=300):
    """A year of nights: chips on the nose, road film low down, beads of rain."""
    import wear as a
    from wear import step
    x, y, z = s.P.T
    away = 1 - np.clip(s.of('cloth') + s.of('tub') + s.of('lining') + s.of('dash') + s.of('dial'), 0, 1)
    a.chips(s, shell * step(0.2, 1.6, np.abs(z)), seed=seed + 1, much=chipped, size=0.006, thick=0.00010, bare=np.array(primer))
    a.scratches(s, shell, 120, seed=seed + 5, long=0.35, depth=0.00003, color=np.clip(s.color[shell > 0.5].mean(0) * 1.3 + 0.02, 0, 1), thin=0.5)
    a.grime(s, 0.35 * away)
    near = np.minimum(np.hypot(z - car.axles[0], y - car.r), np.hypot(z - car.axles[1], y - car.r))
    f = step(0.62, 0.22, y) * (0.35 + 0.65 * s.noise(0.09, seed + 6)) + 0.8 * step(car.arch + 0.25, car.arch, near) * step(car.r + 0.05, car.r + 0.09, near)
    s.lay(np.clip(f, 0, 1) * (shell + s.of('rubber') + s.of('disc')) * film, (0.050, 0.043, 0.036), 0.62, 0.0)
    cell = 0.0085
    q = s.P / cell
    i = np.floor(q)
    j = np.stack([np.modf(np.abs(np.sin((i * g).sum(1)) * 9187.3))[0] for g in ([12.9, 78.2, 37.7], [93.9, 67.3, 11.1], [45.3, 21.7, 88.8], [127.1, 311.7, 74.7])], 1)
    size = 0.12 + 0.20 * j[:, 0]
    d = np.linalg.norm(q - i - (0.3 + 0.4 * j[:, :3]), axis=1)
    bead = np.sqrt(np.clip(1 - (d / size) ** 2, 0, 1)) * (j[:, 3] < wet) * np.clip(shell + s.of('chrome'), 0, 1) * step(0.35, 0.5, y)
    s.high += bead * size * cell * 0.55
    s.lay(step(0.05, 0.3, bead), None, 0.03)


def lamps(s):
    """Ribbed glass for head lamps, prisms for the tail."""
    x, y, _ = s.P.T
    ribs = np.sin(x * 2 * np.pi / 0.0075)
    lamp = s.of('lamp')
    s.lay(lamp, np.array([0.46, 0.48, 0.50]) * (0.65 + 0.25 * ribs)[:, None], 0.06)
    s.high += lamp * 0.0007 * ribs
    s.lay(s.of('red'), (0.30, 0.006, 0.010), 0.09)
    s.lay(s.of('amber'), (0.50, 0.14, 0.008), 0.09)
    s.high += (s.of('red') + s.of('amber')) * 0.0005 * np.sin(x * 2 * np.pi / 0.006) * np.sin(y * 2 * np.pi / 0.006)


def number(s, y, z, way, town, code, ground='#08210f', ink='#eef2ea'):
    import wear as a
    from type import write
    def face(d, w, h):
        d.rectangle((0, 0, w, h), ground)
        write(d, town, w / 2, 14, 84, ink, middle=True, weight=700)
        write(d, code, w / 2, 128, 138, ink, middle=True, weight=800)
    s.stamp(a.label(660, 330, face), (0, y, z + way * 0.002), (way, 0, 0), (0, 1, 0), 0.325, depth=0.01, rough=0.3, wear=s.of('plate'))


def dials(s, x, y, z):
    """Two round clocks and a strip of lamps, seen from the seat, with a little light behind them."""
    import wear as a
    from type import write
    def face(d, w, h):
        d.rectangle((0, 0, w, h), '#050608')
        for k, cx in enumerate((w * 0.27, w * 0.73)):
            r = h * 0.44
            d.ellipse((cx - r, h / 2 - r, cx + r, h / 2 + r), outline='#9fd8c8', width=5)
            for i in range(25):
                t = np.radians(135 + 270 * i / 24)
                q = r * (0.80 if i % 4 else 0.68)
                d.line((cx + q * np.cos(t), h / 2 + q * np.sin(t), cx + r * 0.92 * np.cos(t), h / 2 + r * 0.92 * np.sin(t)), '#d8fff0', 5 if i % 4 else 9)
            t = np.radians(135 + (4 if k else 12))
            d.line((cx, h / 2, cx + r * 0.8 * np.cos(t), h / 2 + r * 0.8 * np.sin(t)), '#ff5a2a', 11)
            d.ellipse((cx - 16, h / 2 - 16, cx + 16, h / 2 + 16), '#22262a')
    s.stamp(a.label(960, 315, face), (x, y, z), (-1, 0, 0), (0, 1, 0), 0.32, depth=0.02, rough=0.2, glow=0.5, wear=s.of('dial'))
    s.stamp(a.label(400, 104, lambda d, w, h: (d.rectangle((0, 0, w, h), '#04100c'), write(d, '12:07', w / 2, 4, 88, '#4affb0', 'bebas-neue', 400, middle=True))), (0.06, y - 0.013 + 0.0, z), (-1, 0, 0), (0, 1, 0), 0.10, depth=0.03, rough=0.2, glow=0.9, wear=s.of('dial2'))
