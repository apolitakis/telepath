"""The sleeve: a worn dark shell, pushed up a little, so it folds above the wrist.

tools/hand.py asks for it. On its own, `python3 tools/sleeve.py` puts a new one into public/hand/hand.glb and leaves the hand as it is.
"""
import json, struct
from pathlib import Path
import numpy as np

unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def lump(q, seed):
    i = np.floor(q).astype(np.int64); f = q - i; f = f * f * (3 - 2 * f)
    def at(o):
        h = (i[..., 0] + o[0]) * 374761393 + (i[..., 1] + o[1]) * 668265263 + (i[..., 2] + o[2]) * 2147483647 + seed * 1274126177
        h = (h ^ (h >> 13)) * 1274126177 & 0xffffffff
        return ((h ^ (h >> 16)) & 0xffff).astype(np.float32) / 65535
    s = 0
    for o in np.ndindex(2, 2, 2): s = s + at(o) * np.prod([f[..., k] if o[k] else 1 - f[..., k] for k in range(3)], axis=0)
    return s
def cloud(q, seed, layers=4): return sum(lump(q * 2.03 ** k, seed + k) * 0.5 ** k for k in range(layers)) / sum(0.5 ** k for k in range(layers))

def sleeve(around=200, along=250):
    a, l = np.meshgrid(np.arange(around + 1) / around * 2 * np.pi, np.linspace(0, 1, along))
    z = 0.066 + l * 0.4
    wide = 0.0375 + 0.029 * smooth(0, 0.75, l) + 0.0035 * smooth(0.12, 0.0, l)
    ring = np.stack([np.cos(a) * 30, np.sin(a) * 30, z * 1000], -1)
    # Folds, with round crests, or the corners of the net would show as teeth: where cloth is pushed together it buckles in crescents, tight at the hem and long toward the elbow.
    bent = cloud(ring * [0.022, 0.022, 0.03], 201, 2) - 0.5
    wave = np.sin((z * 1000 + bent * 58 + np.sin(a + 0.7) * 7) / (3.6 + 6.5 * l))
    fold = np.maximum(0, 1.13 - np.sqrt(wave ** 2 + 0.05)) ** 1.5 * smooth(0.075, 0.16, l) * smooth(0.95, 0.35, l) * (0.35 + 1.3 * smooth(0.35, 0.65, lump(ring * 0.05, 207)))
    soft = cloud(ring * 0.045, 211, 3) - 0.5
    out = wide + fold * 0.0062 + soft * 0.006 * smooth(0.05, 0.2, l)
    out += 0.0016 * smooth(0.078, 0.074, l) + 0.0012 * np.exp(-((l - 0.04) / 0.003) ** 2) * -1
    # Turned in at the hem, so it has a thickness and an inside.
    lip = np.linspace(0, 1, 12)[:, None]
    inz = 0.066 + np.concatenate([-0.0012 * np.sin(lip[:4] / lip[3] * np.pi), 0.03 * lip[4:] ** 1.5]) + 0 * a[:12]
    inr = out[0] - np.concatenate([0.0028 * lip[:4] / lip[3], 0.0028 + 0.0008 * lip[4:]])
    r_, z_ = np.concatenate([inr[::-1], out]), np.concatenate([inz[::-1], z])
    a_ = np.concatenate([a[:12], a])
    P = np.stack([np.cos(a_) * r_, np.sin(a_) * r_ * 0.9 - 0.004 - 0.02 * smooth(0.09, 0.4, z_), z_], -1)
    du, dv = np.gradient(P, axis=1), np.gradient(P, axis=0)
    du[:, 0] = du[:, -1] = (P[:, 1] - P[:, -2]) / 2
    nn = unit(np.cross(du, dv))
    if (nn[-1] * P[-1])[:, 0].mean() < 0: nn = -nn
    rows_, cols = P.shape[:2]
    i = (np.arange(rows_ - 1)[:, None] * cols + np.arange(cols - 1)).reshape(-1)
    tri = np.concatenate([np.stack([i, i + 1, i + cols + 1], 1), np.stack([i, i + cols + 1, i + cols], 1)])
    if np.cross(P.reshape(-1, 3)[tri[-1][1]] - P.reshape(-1, 3)[tri[-1][0]], P.reshape(-1, 3)[tri[-1][2]] - P.reshape(-1, 3)[tri[-1][0]]) @ nn.reshape(-1, 3)[tri[-1][0]] < 0: tri = tri[:, [0, 2, 1]]
    uv = np.stack([a_ / 2 / np.pi, (z_ - 0.05) / 0.45], -1)
    kind = np.where(np.arange(rows_)[:, None] + 0 * a_ < 12 + int(0.077 * along), 3, 2)
    pw = np.zeros((P.reshape(-1, 3).shape[0], 20)); pw[:, :3] = P.reshape(-1, 3); pw[:, 3] = 1
    return pw, nn.reshape(-1, 3), uv.reshape(-1, 2), tri, kind.reshape(-1)

def swap(path):
    raw = path.read_bytes()
    long = struct.unpack('<I', raw[12:16])[0]
    head = json.loads(raw[20:20 + long])
    levels = head['extras']['levels']
    fit = lambda n: -(-n // 4) * 4
    size = lambda c, t: sum(fit(n) for n in (c * 12, c * 6, c * 4, c * 4, c * 4, c)) + t * 12
    blob = raw[28 + long:][:sum(size(l['corners'], l['triangles']) for l in levels[:2])]
    pw, nn, uv, tri, kind = sleeve()
    c = len(pw)
    whole = np.zeros((c, 4), 'u1'); whole[:, 0] = 255
    for a in (pw[:, :3].astype('<f4'), np.round(nn * 32767).astype('<i2'), np.round(np.clip(uv, 0, 1) * 65535).astype('<u2'), np.zeros((c, 4), 'u1'), whole, kind.astype('u1'), tri.astype('<u4')):
        blob += b'\0' * (-len(blob) % 4) + a.tobytes()
    blob += b'\0' * (-len(blob) % 4)
    levels[2] = {'corners': c, 'triangles': len(tri)}
    head['buffers'] = [{'byteLength': len(blob)}]
    text = json.dumps(head).encode(); text += b' ' * (-len(text) % 4)
    u4 = lambda *n: np.array(n, '<u4').tobytes()
    path.write_bytes(b'glTF' + u4(2, 28 + len(text) + len(blob), len(text)) + b'JSON' + text + u4(len(blob)) + b'BIN\0' + blob)
    print(c, 'corners', path.stat().st_size, 'bytes')

if __name__ == '__main__': swap(Path(__file__).resolve().parent.parent / 'public' / 'hand' / 'hand.glb')
