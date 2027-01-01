"""Meshes as numbers for the android on the big screen: finer surfaces, cuts along a line, and plain solids. Every new corner is a fixed mix of old
ones, so one cut head can take any expression afterwards."""
import numpy as np, scipy.sparse as sp

def tris(q): return np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def normals(p, t):
    n = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); out = np.zeros_like(p)
    for k in range(3): np.add.at(out, t[:, k], n)
    return unit(out)

def finer(q, n):
    """One step of Catmull and Clark over quads. Returns the new quads and the matrix that makes the new corners."""
    e = np.sort(np.stack([q, np.roll(q, -1, 1)], -1).reshape(-1, 2), 1); E, at, count = np.unique(e, axis=0, return_inverse=True, return_counts=True); at = at.ravel(); m, k = len(q), len(E); face = np.repeat(np.arange(m), 4)
    F = sp.csr_matrix((np.full(4 * m, .25), (face, q.ravel())), (m, n)); mid = sp.csr_matrix((np.full(2 * k, .5), (np.repeat(np.arange(k), 2), E.ravel())), (k, n))
    EF = sp.csr_matrix((1 / count[at], (at, face)), (k, m)) @ F; rim = count == 1; R = sp.diags(rim.astype(float)); I = sp.diags(1 - rim); edge = R @ mid + I @ ((mid + EF) * .5)
    val = np.bincount(q.ravel(), minlength=n).astype(float); val[val == 0] = 1; VF = sp.diags(1 / val) @ sp.csr_matrix((np.ones(4 * m), (q.ravel(), face)), (n, m)) @ F
    ve = sp.csr_matrix((np.ones(2 * k), (E.ravel(), np.repeat(np.arange(k), 2))), (n, k)); deg = np.maximum(np.asarray(ve.sum(1)).ravel(), 1); VE = sp.diags(1 / deg) @ ve @ mid
    inner = sp.diags(1 / val) @ (VF + 2 * VE) + sp.diags((val - 3) / val); on = np.zeros(n, bool); on[E[rim].ravel()] = True
    ver = ve[:, np.flatnonzero(rim)]; outer = sp.diags(np.full(n, .5)) + .25 * sp.diags(2 / np.maximum(np.asarray(ver.sum(1)).ravel(), 1)) @ ver @ mid[np.flatnonzero(rim)]
    V = sp.diags(1 - on.astype(float)) @ inner + sp.diags(on.astype(float)) @ outer; M = sp.vstack([V, edge, F]).tocsr(); at = at.reshape(-1, 4) + n
    return np.stack([q.ravel(), at.ravel(), np.repeat(np.arange(m), 4) + n + k, np.roll(at, 1, 1).ravel()], 1), M

def cut(t, d, level):
    """Splits triangles where the number `d` of their corners passes `level`. Returns triangles and the matrix."""
    n = len(d); s = d > level; e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); cross = s[e[:, 0]] != s[e[:, 1]]; E, at = np.unique(e[cross], axis=0, return_inverse=True); k = np.clip((level - d[E[:, 0]]) / (d[E[:, 1]] - d[E[:, 0]]), .02, .98); ids = np.full(len(e), -1); ids[cross] = at.ravel() + n; ids = ids.reshape(3, -1).T
    M = sp.vstack([sp.identity(n), sp.csr_matrix((np.r_[1 - k, k], (np.r_[np.arange(len(E)), np.arange(len(E))], np.r_[E[:, 0], E[:, 1]])), (len(E), n))]).tocsr(); up = s[t].sum(1); whole = (up == 0) | (up == 3); out = [t[whole]]
    for odd in (1, 2):
        f = np.flatnonzero(up == odd); lone = np.argmax(s[t[f]] == (odd == 1), 1); r = np.arange(len(f)); a, b, c = (t[f][r, (lone + i) % 3] for i in range(3)); ab, ca = ids[f][r, lone], ids[f][r, (lone + 2) % 3]; out += [np.stack([a, ab, ca], 1), np.stack([ab, b, c], 1), np.stack([ab, c, ca], 1)]
    return np.concatenate(out), M

def tube(path, r, round_=16):
    """A hose along a line of points."""
    p = np.asarray(path, float); d = unit(np.gradient(p, axis=0)); up = np.array([0, 0, 1.]); rows = []
    for i in range(len(p)): a = unit(np.cross(d[i], up)); up = np.cross(a, d[i]); w = np.linspace(0, 2 * np.pi, round_, False)[:, None]; rows.append(p[i] + (r[i] if np.ndim(r) else r) * (np.cos(w) * a + np.sin(w) * up))
    return np.concatenate(rows), grid(len(p), round_, True)
def grid(rows, cols, closed=False):
    i, j = np.meshgrid(np.arange(rows - 1), np.arange(cols if closed else cols - 1), indexing='ij'); k = (j + 1) % cols; return np.stack([i * cols + j, i * cols + k, (i + 1) * cols + k, (i + 1) * cols + j], -1).reshape(-1, 4)
def lathe(profile, at, axis, round_=96):
    """Turns a line of (radius, along) round an axis."""
    axis = unit(np.asarray(axis, float)); a = unit(np.cross(axis, [0, 1, .01])); b = np.cross(axis, a); w = np.linspace(0, 2 * np.pi, round_, False)[:, None]; return np.concatenate([np.asarray(at) + r * (np.cos(w) * a + np.sin(w) * b) + z * axis for r, z in profile]), grid(len(profile), round_, True)
