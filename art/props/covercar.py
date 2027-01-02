"""A car that nobody has asked for in a long time, under a gray cover. 1.8 x 1.65 x 3.5 m. Its nose toward +z, like the kei car it is. See garage.md."""
import json
import struct
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, circle, move, rot_x, rot_y, rot_z, sag

EYES = [((-2.6, 1.7, 3.2), (0, 0.6, 0.1), 42), ((1.3, 1.1, 2.4), (0.3, 0.6, 0.9), 46), ((-1.9, 1.0, -2.2), (-0.3, 0.6, -0.8), 46)]
CLOTH = '#7c8288'
W, L = 0.80, 1.72


def height():
    """How high the cloth lies over each place of the car: it touches what sticks out and spans the rest."""
    b = open('public/props/kei.glb', 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); v = []
    for p in j['meshes'][0]['primitives']:
        a = j['accessors'][p['attributes']['POSITION']]; q = j['bufferViews'][a['bufferView']]
        v.append(np.frombuffer(b, np.float32, a['count'] * 3, 28 + n + q['byteOffset'] + a.get('byteOffset', 0)).reshape(-1, 3))
    v = np.concatenate(v); N, M = 64, 128
    i = np.clip(((v[:, 0] / W + 1) / 2 * (N - 1)).round().astype(int), 0, N - 1); k = np.clip(((v[:, 2] / L + 1) / 2 * (M - 1)).round().astype(int), 0, M - 1)
    h = np.zeros((N, M)); np.maximum.at(h, (i, k), v[:, 1])
    h = np.maximum(h, h[::-1])
    for _ in range(4):
        q = np.pad(h, 1, mode='edge'); h = np.max([q[1 + a:N + 1 + a, 1 + c:M + 1 + c] for a in (-1, 0, 1) for c in (-1, 0, 1)], 0)
    y = h.copy()
    for _ in range(700):
        q = np.pad(y, 1, mode='edge'); y = np.maximum(h * 0.985, (q[2:, 1:-1] + q[:-2, 1:-1] + q[1:-1, 2:] + q[1:-1, :-2]) / 4)
    for _ in range(3):
        q = np.pad(y, 1, mode='edge'); y = (q[2:, 1:-1] + q[:-2, 1:-1] + q[1:-1, 2:] + q[1:-1, :-2] + 4 * y) / 8
    return y + 0.012


def fill(me, w):
    r = me.rng
    H = height(); N, M = H.shape
    def top(x, z):
        a = np.clip((x / W + 1) / 2 * (N - 1), 0, N - 1.001); b = np.clip((z / L + 1) / 2 * (M - 1), 0, M - 1.001); i, k = a.astype(int), b.astype(int); a, b = a - i, b - k
        return (H[i, k] * (1 - a) + H[i + 1, k] * a) * (1 - b) + (H[i, k + 1] * (1 - a) + H[i + 1, k + 1] * a) * b
    def lay(p, u, t):
        # a square with round corners: inside 1 it lies on the car, past it it hangs
        x, z = (u - 0.5) * 2 * (W + 0.95), (t - 0.5) * 2 * (L + 0.95); R = 0.26
        ax, az = np.abs(x), np.abs(z); cx, cz = np.clip(ax, 0, W - R), np.clip(az, 0, L - R); dx, dz = ax - cx, az - cz; d = np.hypot(dx, dz); over = np.clip(d - R, 0, None)
        k = np.where(d > R, R / np.maximum(d, 1e-9), 1); qx, qz = (cx + dx * k) * np.sign(x), (cz + dz * k) * np.sign(z)
        y = top(qx, qz); edge = np.clip(over / 0.08, 0, 1)
        # past the edge it falls to the hem, which an elastic pulls in
        low = 0.13 + 0.015 * np.sin(x * 9 + z * 7); far = np.clip(over / 0.86, 0, 1); drop = y - (y - low) * np.clip(far * 1.15, 0, 1) ** 0.92
        nx, nz = np.where(d > 1e-6, dx / np.maximum(d, 1e-6), 0) * np.sign(x), np.where(d > 1e-6, dz / np.maximum(d, 1e-6), 0) * np.sign(z)
        corner = np.clip(4 * np.abs(nx * nz), 0, 1); s = np.arctan2(qz, qx)
        out = edge * (0.030 * np.sin(np.pi * np.clip(far, 0, 1)) + 0.012 * np.sin(s * 26 + 2 * np.sin(s * 5)) * far + corner * 0.040 * np.sin(s * 95) * far ** 0.7) - 0.05 * np.clip((far - 0.80) / 0.2, 0, 1)
        wave = (1 - edge) * (0.004 * np.sin(x * 14 + 3 * np.sin(z * 2.2)) + 0.0035 * np.sin(z * 11 + 2 * np.sin(x * 3)))
        return np.stack([qx + nx * out, np.where(over > 0, drop, y) + wave, qz + nz * out], 1)
    w.grid('cloth' + CLOTH, (0, 0, 0), (0, 0, 1), (1, 0, 0), 130, 210, bend=lay)
    # a seam down the middle and two across: a strip sewn on
    for x in (-0.36, 0.36):
        w.tube('cloth#63696f', [(x, float(top(np.array([x]), np.array([z]))[0]) + 0.011, z) for z in np.linspace(-L + 0.12, L - 0.12, 90)], 0.0045, 6)
    w.twin('cloth' + CLOTH, 0.003)
    # wheels look out below, one has no air
    for s in (-1, 1):
        for z in (-1.08, 1.10):
            with w.push(move(s * 0.66, 0.262, z) @ rot_z(90 * s)):
                flat = (s, z > 0) == (1, True)
                w.lathe('rubber#17181a', [(0.17, -0.07), (0.25, -0.07), (0.262, -0.055), (0.262, 0.055), (0.25, 0.07), (0.17, 0.07)], 44, crease=35); w.lathe('steel', [(0.17, -0.05), (0.165, -0.066), (0.05, -0.050), (0, -0.05)], 36)
            if (s, z > 0) == (1, True):
                w.box('rubber#17181a', s * 0.66 - 0.085, 0, z - 0.14, s * 0.66 + 0.085, 0.045, z + 0.14, 0.02)
    # a strap under the sills with a buckle, bricks before a wheel
    for s in (-1, 1):
        w.beam('cloth#22242a', (s * (W + 0.045), 0.62, 0.05), (s * (W + 0.02), 0.115, 0.05), 0.035, 0.004, 0.001, up=(s, 0, 0)); w.box('black', s * (W + 0.045) - 0.012, 0.36, 0.02, s * (W + 0.045) + 0.012, 0.41, 0.08, 0.004)
    w.beam('cloth#22242a', (-W, 0.118, 0.05), (W, 0.112, 0.05), 0.035, 0.004, 0.001)
    for x, z, a in ((-0.66, 1.46, 8), (0.66, -1.44, -5)):
        with w.push(move(x, 0, z) @ rot_y(a)):
            w.box('plaster#9a4a34', -0.105, 0, -0.05, 0.105, 0.062, 0.05, 0.004)
    # notes of the house, one over the other, and a name that somebody wrote into the dust
    y = float(top(np.array([0.0]), np.array([1.30]))[0])
    slope = np.degrees(np.arctan2(float(top(np.array([0.0]), np.array([1.40]))[0]) - float(top(np.array([0.0]), np.array([1.20]))[0]), 0.20))
    for k, (x, a, tone, rows) in enumerate(((0.16, 9, '#f0d85a', [('未払い 3日', 0.14, 0.24, '#16171a', 800), ('Unpaid, 3 days', 0.50, 0.15, '#16171a', 700)]), (0.20, -4, '#f0a04a', [('未払い 3年', 0.14, 0.24, '#16171a', 800), ('Unpaid, 3 years', 0.50, 0.15, '#16171a', 700)]), (0.13, 3, '#e8e2d4', [('だれの車？', 0.14, 0.24, '#a81a14', 800), ('Whose is this?', 0.50, 0.15, '#a81a14', 700)]))):
        with w.push(move(x, y + 0.006 + 0.002 * k, 1.30 + 0.05 * k) @ rot_x(-slope) @ rot_y(a) @ rot_x(-90)):
            me.sign(w, (0, 0, 0), 0.21, 0.15, words(tone, rows), face='+z', rough=0.7, mat='plate' + tone, thick=0.0008)


D = Court(fill, 542)
build, age = D.build, D.age
