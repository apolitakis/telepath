"""Cushions, plates and pouches that follow whatever they lie on."""
import numpy as np
from kit import smooth, unit


def ladder(n, edge=0.05):
    """-1..1 with extra steps at both ends, for a steep but rounded rim."""
    m = np.linspace(-1 + 3 * edge, 1 - 3 * edge, max(2, n))
    return np.concatenate([[-1, -1 + edge * 0.25, -1 + edge, -1 + 2 * edge], m, [1 - 2 * edge, 1 - edge, 1 - edge * 0.25, 1]])


def pad(w, mat, surf, u0, u1, v0, v1, thick, nu=10, nv=10, round=0.35, edge=0.05, sink=0.003, puff=0.0, lean=0.0):
    """surf(u, v) gives points and normals. round: 0 a rectangle, 1 an ellipse. puff: how much higher the middle is. lean: how far the top edge is narrower."""
    s, t = np.meshgrid(ladder(nu, edge), ladder(nv, edge), indexing='ij')
    a, b = s * np.sqrt(1 - round * t * t / 2), t * np.sqrt(1 - round * s * s / 2)
    a = a * (1 - lean * (b + 1) / 2)
    r = np.maximum(np.abs(s), np.abs(t))
    h = np.interp(r, [0, 1 - 2 * edge, 1 - edge, 1 - edge * 0.25, 1], [1, 1, 0.94, 0.62, 0]) * thick + puff * (1 - s ** 2) * (1 - t ** 2) - sink * (r > 0.999)
    p, n = surf((u0 + u1) / 2 + a * (u1 - u0) / 2, (v0 + v1) / 2 + b * (v1 - v0) / 2)
    v = p + n * h[..., None]
    k, m = s.shape
    i = (np.arange(k - 1)[:, None] * m + np.arange(m - 1)).ravel()
    f = np.concatenate([np.stack([i, i + m, i + m + 1], 1), np.stack([i, i + m + 1, i + 1], 1)])
    v = v.reshape(-1, 3)
    c = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    if (c * n.reshape(-1, 3)[f[:, 0]]).sum() < 0:
        f = f[:, ::-1]
    w.add(mat, v, smooth(v, f), np.zeros((len(v), 2)), f)


def slope(fn, e=0.004):
    """Points from fn(u, v), normals from how they change."""
    def surf(u, v):
        p = fn(u, v)
        a, b = fn(u + e, v) - fn(u - e, v), fn(u, v + e) - fn(u, v - e)
        return p, unit(np.cross(a, b))
    return surf


def egg(center, radii, power=2.3):
    """A helmet's shape by azimuth (0 is front, + is its left) and height angle, in degrees."""
    c, r = np.array(center, float), np.array(radii, float)
    def fn(az, el):
        a, e = np.radians(az), np.radians(el)
        d = np.stack([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)], -1)
        k = (np.abs(d / r) ** power).sum(-1) ** (-1 / power)
        return c + d * k[..., None]
    return slope(fn, 0.6)


def field(points, axis_sign, soft=0.02, step=0.01):
    """The front (+1) or back (-1) of a body as a smooth sheet over x and y: how far out it reaches at each place."""
    from scipy.ndimage import distance_transform_edt, gaussian_filter
    lo, hi = points[:, :2].min(0) - 0.1, points[:, :2].max(0) + 0.1
    n = ((hi - lo) / step).astype(int) + 1
    g = np.full(n, -9.0)
    i = np.round((points[:, :2] - lo) / step).astype(int)
    np.maximum.at(g, (i[:, 0], i[:, 1]), points[:, 2] * axis_sign)
    a, b = distance_transform_edt(g < -8, return_distances=False, return_indices=True)
    g = gaussian_filter(g[a, b], soft / step)
    from scipy.ndimage import map_coordinates
    def fn(u, v):
        q = np.stack([(np.asarray(u) - lo[0]) / step, (np.asarray(v) - lo[1]) / step])
        z = map_coordinates(g, q.reshape(2, -1), order=1, mode='nearest').reshape(np.shape(u))
        return np.stack([u, v, z * axis_sign], -1)
    raw = slope(fn)
    if axis_sign > 0:
        return raw
    def back(u, v):
        p, n = raw(u, v)
        return p, -n
    return back


def barrel(points, y0, y1, soft=(4, 5), radius=0.17):
    """A trunk as a sheet: u runs round it in meters from the middle of the front, v is height."""
    from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
    na, step = 120, 0.01
    ny = int((y1 - y0) / step) + 1
    a = np.arctan2(points[:, 0], points[:, 2])
    r = np.hypot(points[:, 0], points[:, 2])
    i, j = np.round((a / (2 * np.pi) + 0.5) * na).astype(int) % na, np.round((points[:, 1] - y0) / step).astype(int)
    ok = (j >= 0) & (j < ny)
    g = np.full((na, ny), -1.0)
    np.maximum.at(g, (i[ok], j[ok]), r[ok])
    g3 = np.concatenate([g, g, g])
    x, y = distance_transform_edt(g3 < 0, return_distances=False, return_indices=True)
    g3 = gaussian_filter(g3[x, y], soft)
    def fn(u, v):
        t = np.asarray(u) / radius
        q = np.stack([(t / (2 * np.pi) + 0.5) * na + na, (np.asarray(v) - y0) / step]).reshape(2, -1)
        r = map_coordinates(g3, q, order=1, mode='nearest').reshape(np.shape(u))
        return np.stack([r * np.sin(t), v, r * np.cos(t)], -1)
    return slope(fn, 0.006)


def band(w, mat, surf, v0, v1, thick, radius=0.17, n=96, wave=0.0):
    """A strap all the way round, with rounded edges."""
    u = np.linspace(-np.pi, np.pi, n + 1) * radius
    prof = [(0, -0.002), (0.0, thick * 0.6), (0.06, thick), (0.35, thick), (0.65, thick), (0.94, thick), (1, thick * 0.6), (1, -0.002)]
    rows = []
    for t, h in prof:
        p, m = surf(u, np.full(n + 1, v0 + (v1 - v0) * t))
        rows.append(p + m * h)
    v = np.stack(rows, 1).reshape(-1, 3)
    k = len(prof)
    i = (np.arange(n)[:, None] * k + np.arange(k - 1)).ravel()
    f = np.concatenate([np.stack([i, i + k, i + k + 1], 1), np.stack([i, i + k + 1, i + 1], 1)])
    m = smooth(v, f)
    w.add(mat, v, m, np.zeros((len(v), 2)), f)


def raised(surf, h):
    """The same sheet, further out."""
    def up(u, v):
        p, n = surf(u, v)
        return p + n * h, n
    return up


def facing(at, normal, up=(0, 1, 0)):
    """A place to put something on a sheet: its +z points out."""
    z = unit(np.asarray(normal, float))
    x = unit(np.cross(np.asarray(up, float), z))
    m = np.eye(4)
    m[:3, 0], m[:3, 1], m[:3, 2], m[:3, 3] = x, np.cross(z, x), z, at
    return m
