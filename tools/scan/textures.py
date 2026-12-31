"""Scanned surfaces into game textures: python tools/scan/textures.py <scans folder> <out folder> [name ...]

Color is WebP. Normals are JPEG with full color, because WebP blurs their two channels. The third file, _s, holds
soft shadow (red), roughness (green) and height (blue). Where each scan came from is in docs/CREDITS.md.
"""
import os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
os.environ['OPENCV_IO_ENABLE_OPENEXR'] = '1'
import cv2
import numpy as np

SRC, OUT, ONLY = sys.argv[1], sys.argv[2], sys.argv[3:]
MAV = f'{SRC}/np/com.mavrodiev.asset-library/package'
AF = f'{SRC}/np/aframe-enviropacks/package/asset'

def srgb(a): return np.where(a <= .0031308, a * 12.92, 1.055 * np.power(np.maximum(a, 1e-6), 1 / 2.4) - .055)
def linear(a): return np.where(a <= .04045, a / 12.92, np.power((a + .055) / 1.055, 2.4))
def read(p, flag=cv2.IMREAD_UNCHANGED):
    a = cv2.imread(p, flag)
    if a is None: raise FileNotFoundError(p)
    a = a.astype(np.float32) / (65535 if a.dtype == np.uint16 else 255)
    return a
def rgb(p): return linear(read(p, cv2.IMREAD_COLOR)[..., ::-1])
def save_color(name, a, q=88): cv2.imwrite(f'{OUT}/{name}.webp', (np.clip(srgb(a), 0, 1) * 255 + .5).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, q])
def save_data(name, a, q=90): cv2.imwrite(f'{OUT}/{name}.webp', (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, q])
def save_normal(name, n, q=90):
    cv2.imwrite(f'{OUT}/{name}_n.jpg', (np.clip(n * .5 + .5, 0, 1) * 255 + .5).astype(np.uint8)[..., ::-1],
                [cv2.IMWRITE_JPEG_QUALITY, q, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
def normal_of(h, strength):
    """h in meters of a tiling square, strength = pixels per meter."""
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * strength
    dy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * .5 * strength
    n = np.dstack([-dx, -dy, np.ones_like(h)])
    return n / np.linalg.norm(n, axis=2, keepdims=True)
def blend(n, d):
    """Lays the bumps of d over n."""
    r = np.dstack([n[..., 0] * d[..., 2] + d[..., 0] * n[..., 2], n[..., 1] * d[..., 2] + d[..., 1] * n[..., 2], n[..., 2] * d[..., 2]])
    return r / np.linalg.norm(r, axis=2, keepdims=True)
def blur(a, s): 
    k = int(s * 3) + 1; b = cv2.copyMakeBorder(a, k, k, k, k, cv2.BORDER_WRAP); return cv2.GaussianBlur(b, (0, 0), s)[k:-k, k:-k]
def noise(size, cells, seed, octaves=5):
    r = np.random.default_rng(seed); out = np.zeros((size, size), np.float32); amp = 1.
    for o in range(octaves):
        c = cells << o
        if c >= size: break
        g = r.random((c, c), np.float32); g = np.pad(g, 2, mode='wrap')
        s = size // c
        big = cv2.resize(g, ((c + 4) * s, (c + 4) * s), interpolation=cv2.INTER_CUBIC)[2 * s:2 * s + size, 2 * s:2 * s + size]
        out += (big - .5) * amp; amp *= .55
    return np.clip(out / out.std() * .18 + .5, 0, 1)
def grey(c): return c @ np.array([.2126, .7152, .0722], np.float32)

def scan(name, color, normal, smooth=None, rough=None, ao=None, tint=None, much=1., gain=1., grit=0., q=88, rough_range=None, size=None, nq=90):
    """One scanned surface. tint = target average color in linear light, much = how far toward it."""
    c = rgb(color); n = read(normal, cv2.IMREAD_COLOR)[..., ::-1] * 2 - 1
    s = c.shape[0]
    if smooth: r = 1 - read(smooth)[..., 3]
    elif rough: r = read(rough, cv2.IMREAD_GRAYSCALE)
    else: r = np.full(c.shape[:2], .7, np.float32)
    if rough_range:
        lo, hi = np.percentile(r, [2, 98]); r = rough_range[0] + (r - lo) / max(hi - lo, 1e-3) * (rough_range[1] - rough_range[0])
    a = read(ao, cv2.IMREAD_GRAYSCALE) if ao else np.ones(c.shape[:2], np.float32)
    a = np.clip(a / np.percentile(a, 80), 0, 1)  # some scans hold their shadow so dark that a whole wall goes dim
    if c.shape[0] != c.shape[1]:
        c, n, r, a = [np.concatenate([x, x[:, ::-1] * ([-1, 1, 1] if x is n else 1)], 0) for x in (c, n, r, a)]
    if tint is not None:
        g = grey(c); g = g / g.mean(); c = c * (1 - much) + much * g[..., None] * np.array(tint, np.float32)
    c = c * gain
    if size and size != c.shape[0]:
        c, n, r, a = [cv2.resize(x.astype(np.float32), (size, size), interpolation=cv2.INTER_CUBIC) for x in (c, n, r, a)]
    if grit:
        s = c.shape[0]; h = np.random.default_rng(len(name)).normal(size=(s, s)).astype(np.float32); h = blur(h, .8) - blur(h, 3)
        n = blend(n, normal_of(h, grit)); c = c * (1 + h[..., None] * grit * .12)
    n = n / np.linalg.norm(n, axis=2, keepdims=True)
    g = grey(c); height = np.clip((blur(g, 1.5) - g.mean()) / (g.std() * 5 + 1e-4) + .5, 0, 1)
    save_color(name, c, q); save_normal(name, n, nq); save_data(f'{name}_s', np.dstack([a, r, height]), q)

def asphalt():
    """The photographed color of an old road over 200 000 stones, because the scan is too smooth to stand on. 2 meters, 2048 pixels."""
    from scipy.spatial import cKDTree
    s = 2048; r = np.random.default_rng(4)
    def stones(n, seed):
        r = np.random.default_rng(seed); g = int(np.sqrt(n)); i = np.stack(np.meshgrid(np.arange(g), np.arange(g)), -1).reshape(-1, 2)
        p = ((i + r.random((len(i), 2)) * .95) / g * s) % s
        t = cKDTree(p, boxsize=s); y, x = np.mgrid[0:s, 0:s]; q = np.stack([x, y], -1).reshape(-1, 2) + r.normal(size=(s * s, 2)) * .25
        d, k = t.query(q % s, k=2, workers=1); e = (d[:, 1] - d[:, 0]).reshape(s, s).astype(np.float32); return e, k[:, 0].reshape(s, s), r
    big, kb, r1 = stones(33000, 1); small, ks, r2 = stones(190000, 2)
    hb = r1.beta(1.2, 1.4, kb.max() + 1).astype(np.float32); hs = r2.random(ks.max() + 1).astype(np.float32)
    dome = lambda e, w: 1 - np.exp(-e / w)
    worn = noise(s, 4, 5); show = np.clip((hb[kb] - .42 + (worn - .5) * .9) * 5, 0, 1)
    h = dome(big, 2.4) * (.55 + .45 * hb[kb]) * show + dome(small, 1.1) * hs[ks] * .42 * (1 - show * .75)
    h = blur(h, .8)
    base = cv2.resize(rgb(f'{MAV}/Textures/PolyHaven/clean_asphalt/clean_asphalt_diff_1k.jpg').astype(np.float32), (s, s), interpolation=cv2.INTER_CUBIC)
    stone = r1.normal(1, .26, kb.max() + 1).astype(np.float32); warm = r1.normal(0, .06, kb.max() + 1).astype(np.float32)
    tint = np.dstack([1 + warm[kb], np.ones((s, s)), 1 - warm[kb]]).astype(np.float32)
    c = base * .62 * (.62 + .5 * h[..., None]) * (1 + show[..., None] * (np.clip(stone[kb], .55, 1.9)[..., None] * 1.25 * tint - 1) * dome(big, 1.6)[..., None])
    oil = noise(s, 2, 9); c *= (.8 + .4 * worn[..., None]) * (1 - .35 * np.clip((oil[..., None] - .62) * 5, 0, 1))
    # Hair cracks, filled with dirt.
    crack = np.abs(noise(s, 4, 21, 6) - .5); gap = np.clip(1 - crack / .006, 0, 1) * np.clip((noise(s, 2, 22) - .52) * 8, 0, 1)
    h = h * (1 - gap) - gap * .6; c *= 1 - gap[..., None] * .65
    n = normal_of(h * .0021, s / 2.)
    a = np.clip(1 - (blur(h, 5) - h) * .9, .3, 1); rough = np.clip(.86 - show * .16 * dome(big, 2) + gap * .1, 0, 1)
    save_color('asphalt', c, 86); save_normal('asphalt', n, 88); save_data('asphalt_s', np.dstack([a, rough, np.clip(h * .8 + .15 + (worn - .5) * .25, 0, 1)]))

def tactile():
    """The yellow strip with bumps that guides blind people, 300 mm tiles, 5 by 5 domes, over scanned concrete."""
    s = 1024; c = rgb(f'{MAV}/Textures/ambientCG/PaintedPlaster004/PaintedPlaster004_1K-JPG_Color.jpg'); g = grey(c); g /= g.mean()
    y, x = np.mgrid[0:s, 0:s] / (s / 2.); fx, fy = x % 1, y % 1  # two tiles across
    dx, dy = (fx * 5) % 1 - .5, (fy * 5) % 1 - .5; d = np.sqrt(dx * dx + dy * dy) * 60  # mm
    dome = np.clip((17.5 - d) / 6, 0, 1); dome = dome * dome * (3 - 2 * dome)
    seam = np.minimum(np.minimum(fx, 1 - fx), np.minimum(fy, 1 - fy)) * 300; gap = np.clip(1 - seam / 2.2, 0, 1)
    old = noise(s, 4, 31); wear = np.clip((old - .44) * 3.2 + dome * .55, 0, 1)
    h = (dome * .005 - gap * .004).astype(np.float32)
    paint = g[..., None] * np.array([.42, .235, .028]); bare = g[..., None] * np.array([.15, .14, .125])
    col = paint * (1 - wear[..., None] * .8) + bare * wear[..., None] * .8
    col = col * (1 - gap[..., None] * .75) * (.65 + .35 * noise(s, 8, 32)[..., None])
    n0 = read(f'{MAV}/Textures/ambientCG/Concrete008/Concrete008_1K-JPG_NormalGL.jpg')[..., ::-1] * 2 - 1; n0[..., :2] *= .6
    save_color('tactile', col); save_normal('tactile', blend(n0, normal_of(blur(h, 1), s / .6)))
    save_data('tactile_s', np.dstack([1 - gap * .6, .7 - dome * .18, dome * .6 + .3]))

def grime():
    """Red: streaks that run down. Green: blotches. Blue: soft large noise. All from scans of dirty things."""
    s = 1024
    leak = read(f'{MAV}/Decals/Textures/T_Decal_Leak.png')[..., 3]
    r = np.random.default_rng(8); streak = np.zeros((s, s), np.float32)
    for i in range(420):
        x, y, l, w, a = r.integers(s), r.integers(s), int(r.gamma(2, 110)), r.gamma(2, 1.6) + .8, r.random() * .6 + .1
        yy = np.arange(l); xx = x + np.cumsum(r.normal(0, .18, l)); fade = a * (1 - yy / l) ** 1.3 * np.clip(yy / 6, 0, 1)
        for o in range(-int(w * 2) - 1, int(w * 2) + 2):
            np.maximum.at(streak, ((y + yy) % s, (xx + o).astype(int) % s), fade * np.exp(-(o / w) ** 2))
    streak = np.clip(blur(streak, .8) + leak * .35 * noise(s, 4, 3), 0, 1)
    soot = cv2.resize(read(f'{MAV}/Textures/Surface/T_Detail_Grime.png', cv2.IMREAD_GRAYSCALE), (s, s)); soot = np.clip((soot - soot.min()) / np.ptp(soot) * 1.7, 0, 1)
    save_data('grime', np.dstack([streak, soot, noise(s, 4, 77, 6)]), 92)

ROOMS = [('hotel_room', .33), ('childrens_hospital', .75), ('lythwood_lounge', .14), ('combination_room', .98), ('st_fagans_interior', .12), ('wooden_lounge', .5), ('fireplace', .78), ('anniversary_lounge', .88),
         ('phone_shop', .1), ('colorful_studio', .5), ('hospital_room', .5), ('reading_room', .5), ('gym_01', .5), ('comfy_cafe', .5), ('vintage_measuring_lab', .5), ('cinema_lobby', .5)]
def rooms():
    """Sixteen photographed rooms, the half of each that you'd see through a window. First eight are homes, then offices."""
    s = 1024; out = np.zeros((s * 4, s * 4, 3), np.float32)
    for i, (n, at) in enumerate(ROOMS):
        a = cv2.imread(f'{SRC}/hdri/{n}.hdr', cv2.IMREAD_UNCHANGED)[..., ::-1]; w = a.shape[1]
        a = np.roll(a, int(w * (.5 - at)), 1)[:, w // 4:w // 4 * 3]; a = cv2.resize(a, (s, s), interpolation=cv2.INTER_AREA)
        g = grey(a); a = a * (.2 / np.exp(np.log(g + 1e-4).mean())); g = grey(a); a = a / (1 + g[..., None] * .55)
        out[i // 4 * s:i // 4 * s + s, i % 4 * s:i % 4 * s + s] = a
    save_color('rooms', out * .9, 80)

def leather_and_co(): pass
P, A = f'{MAV}/Textures/PolyHaven', f'{MAV}/Textures/ambientCG'
def ph(name, src, **k): scan(name, f'{P}/{src}/{src}_diff_1k.jpg', f'{P}/{src}/{src}_nor_gl_1k.jpg', smooth=f'{P}/{src}/{src}_MetallicSmoothness.png', **k)
def ph2(name, src, **k):
    """The same scan in 2048, straight from Poly Haven, for what you walk past closely."""
    d = f'{SRC}/two/{src}'; os.makedirs(d, exist_ok=True); f = {}
    for m in ('diff', 'nor_gl', 'rough', 'ao'):
        f[m] = f'{d}/{m}.jpg'
        if not os.path.exists(f[m]): subprocess.run(['curl', '-sfL', '-A', 'Mozilla/5.0', '-o', f[m], f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/{src}/{src}_{m}_2k.jpg'], check=True)
    scan(name, f['diff'], f['nor_gl'], rough=f['rough'], ao=f['ao'], q=82, nq=76, **k)
def ac(name, src, **k): scan(name, f'{A}/{src}/{src}_1K-JPG_Color.jpg', f'{A}/{src}/{src}_1K-JPG_NormalGL.jpg', smooth=f'{A}/{src}/{src}_MetallicSmoothness.png', **k)
def af(name, d, **k): p = f'{AF}/{d}-JPG/{d}'; scan(name, f'{p}_Color.jpg', f'{p}_Normal.jpg', rough=f'{p}_Roughness.jpg', **k)
JOBS = {
    'asphalt': asphalt, 'tactile': tactile, 'grime': grime, 'rooms': rooms,
    'paving': lambda: ph2('paving', 'concrete_pavement_02', gain=.62, grit=.8),
    'slabs': lambda: ph2('slabs', 'large_floor_tiles_02', gain=.75, grit=.6),
    'plaster': lambda: ph2('plaster', 'plaster_grey_04', gain=.8, grit=.9),
    'concrete': lambda: ac('concrete', 'Concrete028', gain=1.6, grit=.8),
    'cast': lambda: ac('cast', 'Concrete008', gain=.6, grit=.8),
    'paint': lambda: ac('paint', 'PaintedPlaster004', tint=[.30, .30, .27], grit=.7),
    'stone': lambda: ac('stone', 'Concrete034', gain=.45, grit=.7),
    'tiles': lambda: ac('tiles', 'Tiles132A', tint=[.52, .53, .50], rough_range=(.12, .5)),
    'brick': lambda: ac('brick', 'Bricks060', gain=.5, grit=.5),
    'steel': lambda: ac('steel', 'Metal009', gain=.9), 'sheet': lambda: ac('sheet', 'Metal041A', gain=.8, grit=.3),
    'plate': lambda: ac('plate', 'DiamondPlate001'), 'rubber': lambda: ac('rubber', 'Rubber004', size=512), 'plastic': lambda: ac('plastic', 'Plastic010', tint=[.5, .5, .5]),
    'weave': lambda: ac('weave', 'Fabric031', tint=[.5, .5, .5], size=512), 'canvas': lambda: ac('canvas', 'Fabric019', tint=[.5, .5, .5], size=512),
    'marble': lambda: ac('marble', 'Marble012', tint=[.06, .062, .07], much=.85, rough_range=(.04, .2)),
    'timber': lambda: ac('timber', 'Wood048', gain=.5), 'boards': lambda: ac('boards', 'PaintedWood009C', gain=.5),
    'rust': lambda: scan('rust', f'{P}/rock_face_03/rock_face_03_diff_1k.jpg', f'{P}/rock_face_03/rock_face_03_nor_gl_1k.jpg', tint=[.13, .05, .02], much=.55, gain=.75),
}
def run(n): JOBS[n](); return n
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); cv2.setNumThreads(1)
    with ProcessPoolExecutor(4) as pool:
        for n in pool.map(run, ONLY or list(JOBS)): print(n, end=' ', flush=True)
