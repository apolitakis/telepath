"""What materials are made of and what years do to them, for bake.Skin. Every function works on the texels a mask picks."""
import numpy as np
from bake import _scratches
from stuff import linear, split

F = np.float32


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def tints(s):
    """The color that each part's material name asks for."""
    return np.array([linear(split(n)[2]) for n in s.names], F)[s.mat]


def enamel(s, m, seed=1, gloss=0.34, peel=0.00003):
    """Sprayed paint: slightly uneven, a fine skin like an orange's."""
    s.lay(m, tints(s), gloss, 0.0)
    s.tone(0.94 + 0.12 * s.noise(0.25, seed), m)
    s.rough += (s.noise(0.05, seed + 1) - 0.5) * 0.10 * m
    s.high += (s.noise(0.0025, seed + 2, 2) - 0.5) * peel * m


def zinc(s, m, seed=5):
    """Galvanized steel: gray flakes, gone dull."""
    flakes = s.noise(0.006, seed, 2, 0.3)
    s.lay(m, np.array([0.42, 0.44, 0.46], F) * (0.65 + 0.5 * flakes[:, None]), 0.0, 1.0)
    s.rough += (0.36 + 0.22 * s.noise(0.04, seed + 1) - s.rough) * m


def plastic(s, m, seed=9, rough=0.5, grain=0.00002):
    s.lay(m, tints(s), rough, 0.0)
    s.rough += (s.noise(0.03, seed) - 0.5) * 0.16 * m
    s.high += (s.noise(0.0008, seed + 1, 2) - 0.5) * grain * m


def rust(s, m, seed=20, deep=0.0002):
    """Brown over orange over nearly black, rough and swollen."""
    a, b, c = s.noise(0.03, seed), s.noise(0.006, seed + 1), s.noise(0.0015, seed + 2, 3)
    dark, mid, bright = np.array([0.030, 0.013, 0.008], F), np.array([0.120, 0.042, 0.015], F), np.array([0.32, 0.105, 0.028], F)
    k = np.clip(0.5 * a + 0.35 * b + 0.3 * c - 0.05, 0, 1)[:, None]
    col = np.where(k < 0.5, dark + (mid - dark) * k * 2, mid + (bright - mid) * (k * 2 - 1))
    s.lay(m, col, 0.88, 0.0)
    s.high += (0.4 + 0.6 * b + 0.5 * c) * deep * m


def chips(s, m, seed=30, much=0.5, size=0.012, thick=0.0001, bare=None):
    """Paint gone from edges and where things bump, with rust or metal in the hole and a stain around it. Returns the holes."""
    e = s.edge * (0.35 + 1.1 * s.noise(0.07, seed + 5))
    k = e * 0.62 + 0.42 * s.noise(size, seed, 4, 0.6) + 0.30 * s.noise(0.15, seed + 1)
    at = 1.02 - much * 0.42
    halo, hole = step(at - 0.10, at + 0.02, k) * m, step(at, at + 0.012, k) * m
    s.lay(halo * 0.5, np.array([0.16, 0.07, 0.03], F), 0.7)
    keep = s.high.copy()
    if bare is None:
        rust(s, hole, seed + 7, 0.00006)
    else:
        s.lay(hole, bare, 0.4, 1.0)
    s.high = keep * (1 - hole) + (s.high - thick) * hole
    return hole


def bleed(s, source, length=0.12, much=0.7, seed=40, color=(0.13, 0.045, 0.014)):
    """Rust washed out of a spot and down the paint."""
    r = s.runs(np.clip(source, 0, 1), length, seed)
    s.lay(np.clip(r * much * (0.5 + 0.8 * s.noise(0.02, seed)), 0, 1), np.array(color, F), 0.62)


def grime(s, much=1.0, seed=50, color=(0.018, 0.016, 0.014)):
    """City dirt: in every hollow, in streaks from every edge that rain leaves, and as a film over all of it."""
    c = np.array(color, F)
    n, fine = s.noise(0.05, seed), s.noise(0.008, seed + 1)
    s.lay(np.clip(step(0.12, 0.75, s.hollow) * (0.45 + 0.75 * n) * 0.9 * much, 0, 1), c, 0.8)
    lips = np.clip(s.hollow * 1.2 + (1 - s.sky) * 0.0, 0, 1) * step(0.35, 0.7, s.noise(0.018, seed + 2))
    r = s.runs(lips, 0.16, seed)
    s.lay(np.clip(r * (0.35 + 0.65 * fine) * 0.75 * much, 0, 1), c * 1.5, 0.66)
    s.lay(np.clip((0.06 + 0.24 * step(0.25, 0.95, 0.65 * s.noise(0.22, seed + 6) + 0.35 * n) + 0.10 * (fine - 0.5)) * much, 0, 1), c * 2.4, 0.7)


def dust(s, much=1.0, seed=60, color=(0.105, 0.095, 0.080)):
    """Lies on whatever faces up, thicker away from where rain drums."""
    up = step(0.35, 0.95, s.G[:, 1])
    s.lay(np.clip(up * (0.35 + 0.6 * s.noise(0.06, seed)) * much, 0, 1), np.array(color, F), 0.92, 0.0)


def sun(s, much=1.0, seed=70):
    """Bleached and chalky where the sky sees it."""
    k = np.clip(s.sky * 1.2, 0, 1) * much * (0.5 + 0.5 * s.noise(0.3, seed))
    gray = s.color.mean(1, keepdims=True)
    s.color += (gray * 1.12 + 0.012 - s.color) * (k * 0.22)[:, None]
    s.rough += 0.14 * k * (1 - s.metal)


def scratches(s, m, count=60, seed=80, long=0.12, depth=0.00004, color=None, thin=1.0):
    """Thin straight lines at any angle."""
    rng = np.random.default_rng(seed)
    if not (m > 0.1).any():
        return
    pick = np.flatnonzero(m > 0.1)
    i = rng.choice(pick, count)
    at, n = s.P[i], s.G[i]
    t = np.cross(n, rng.normal(size=(count, 3)))
    t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9
    out = _scratches(s.P, s.G, at, n, t.astype(F), np.cross(n, t).astype(F), (long * rng.uniform(0.2, 1, count)).astype(F), (thin * rng.uniform(0.0003, 0.0009, count)).astype(F), rng.uniform(0.3, 1, count).astype(F))
    out *= m
    s.high -= out * depth
    s.lay(out * 0.6, np.array([0.3, 0.3, 0.3], F) if color is None else color, 0.45)


def label(w, h, draw, ground=None, r=0):
    """A printed thing as numbers: draw(d, w, h) gets a pencil. ground: its paper, else clear."""
    from PIL import Image, ImageDraw
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if ground:
        d.rounded_rectangle((0, 0, w - 1, h - 1), r, ground)
    draw(d, w, h)
    return np.asarray(im, F) / 255


def basics(s, gloss=0.34):
    """Every part in the stuff its name says, as it left the factory."""
    paint = s.of('paint') + s.of('leaf')
    enamel(s, paint, gloss=gloss)
    zinc(s, s.of('steel') + s.of('dark'))
    b = s.of('brushed')
    s.lay(b, np.array([0.50, 0.50, 0.50], F) * (0.9 + 0.2 * s.noise(0.0012, 3, 2, stretch=(40, 1, 1))[:, None]), 0.28, 1.0)
    s.rough += (s.noise(0.05, 4) - 0.5) * 0.16 * b
    s.lay(s.of('brass'), (0.72, 0.42, 0.14), 0.3, 1.0)
    plastic(s, s.of('rubber'), rough=0.6)
    s.lay(s.of('black'), '#070707', 0.85, 0.0)
    s.lay(s.of('glaze'), tints(s), 0.12, 0.0)
    wood(s, s.of('wood'))
    return paint


def wood(s, m, seed=100):
    if not m.any():
        return
    g = s.noise(0.012, seed, 4, stretch=(12, 1, 1))
    s.lay(m, np.array([0.16, 0.10, 0.06], F) * (0.5 + 0.9 * g[:, None]), 0.75, 0.0)
    s.high += (g - 0.5) * 0.0006 * m
