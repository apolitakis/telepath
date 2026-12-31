"""Turns bakes and tiles into small pictures for the browser.

  /opt/bpy/bin/python tools/forge/pack.py [light] [tiles] [volume]
"""
import os
import sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from denoise import denoise  # noqa: E402
from noise import F  # noqa: E402
from stuff import STUFF  # noqa: E402

OUT = 'src/lab/art/forge/assets'
TILES, CORNER = 'out/forge/tiles', 'out/forge/corner'
RANGE = 24.0
SMALL = ('steel', 'brushed', 'rubber', 'paint', 'wood', 'stone')  # smooth enough for half size


def spread(a, good, steps=6):
    """Lets the edges of every place run over into the gaps, so that no black seeps in."""
    a = a * good[..., None]
    for _ in range(steps):
        total, weight = np.zeros_like(a), np.zeros(good.shape, F)
        for ax in (0, 1):
            for s in (-1, 1):
                g = np.roll(good, s, ax)
                total += np.roll(a, s, ax) * g[..., None]
                weight += g
        fill = ~good & (weight > 0)
        a[fill] = total[fill] / weight[fill][:, None]
        good = good | fill
    return a


def light():
    for k in range(3):
        a = np.load(f'{CORNER}/light{k}.npy').astype(F)
        good = a[..., 3] > 0.99
        a = np.maximum(denoise(spread(a[..., :3], good)), 0)
        code = np.clip(a / RANGE, 0, 1) ** (1 / 3)
        code = np.clip(code * 255 + np.random.default_rng(k).random(code.shape) - 0.5 + 0.5, 0, 255).astype(np.uint8)
        Image.fromarray(code[::-1]).save(f'{OUT}/light{k}.webp', quality=88, method=4)
        print(f'light{k}', os.path.getsize(f'{OUT}/light{k}.webp') // 1000, 'KB')


def rgb9e5(c):
    c = np.clip(c, 0, 65408)
    m = np.maximum(c.max(-1), 1e-9)
    e = np.clip(np.floor(np.log2(m)) + 1 + 15, 0, 31).astype(np.int32)
    s = np.power(2.0, 24 - e.astype(np.float64))
    q = np.clip(np.round(c * s[..., None]), 0, 511).astype(np.uint32)
    return q[..., 0] | q[..., 1] << 9 | q[..., 2] << 18 | e.astype(np.uint32) << 27


def volume():
    out = b''
    for k in range(2):
        c = np.load(f'{CORNER}/volume{k}.npy').astype(F)  # 6 sides, z, y, x
        out += rgb9e5(c.reshape(-1, *c.shape[2:])).tobytes()
    open(f'{OUT}/volume.bin', 'wb').write(out)
    print('volume', len(out) // 1000, 'KB')


def cloud():
    from noise import fbm
    a = np.stack([fbm(1024, 200 + i, 1, 400, s) for i, s in enumerate((1.7, 1.45, 1.1))], -1)
    Image.fromarray((np.clip(0.5 + a * 0.19, 0, 1) * 255).astype(np.uint8)).save(f'{OUT}/cloud.webp', quality=92)


def tiles():
    names = sorted({s['tile'] for s in STUFF.values() if s['tile'] and s['tile'] != 'prints'})
    total = 0
    for n in names:
        c, r = Image.open(f'{TILES}/{n}-color.png'), Image.open(f'{TILES}/{n}-relief.png')
        if n in ('asphalt', 'pavers'):  # under water the height matters, and roughness hardly
            r = np.asarray(r).copy()
            h = np.load(f'{TILES}/{n}.npz')['h'].astype(F)
            a, b = np.percentile(h, (0.5, 99.5))
            r[..., 2] = np.clip((h - a) / (b - a), 0, 1) * 255
            r = Image.fromarray(r)
        if n in SMALL:
            c, r = c.resize((1024, 1024), Image.Resampling.LANCZOS), r.resize((1024, 1024), Image.Resampling.LANCZOS)
        c.save(f'{OUT}/{n}-color.webp', quality=84, method=5)
        r.save(f'{OUT}/{n}-relief.jpg', quality=86, subsampling=0, optimize=True)
        a, b = (os.path.getsize(f'{OUT}/{n}-{q}') for q in ('color.webp', 'relief.jpg'))
        total += a + b
        print(f'{n}: {a // 1000} + {b // 1000} KB')
    Image.open(f'{TILES}/prints.png').save(f'{OUT}/prints.webp', quality=88, method=5)
    print('tiles', total // 1000, 'KB, prints', os.path.getsize(f'{OUT}/prints.webp') // 1000, 'KB')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for what in sys.argv[1:] or ('light', 'tiles', 'volume', 'cloud'):
        globals()[what]()
