"""Noise that repeats without a seam, and what is made from heights: slopes, hollows, streaks."""
import numpy as np
from scipy.spatial import cKDTree

F = np.float32


def rng(seed):
    return np.random.default_rng(seed)


def _bands(size):
    f = np.fft.fftfreq(size) * size
    return np.sqrt(f[:, None] ** 2 + f[None, :size // 2 + 1] ** 2)


def fbm(size, seed, low=2, high=None, slope=1.8, stretch=(1, 1)):
    """Cloud noise between two frequencies (in repeats across the picture). Mean 0, spread 1. stretch > 1 makes it long that way (y, x)."""
    high = high or size / 2
    fy = (np.fft.fftfreq(size) * size)[:, None] * stretch[0]
    fx = (np.fft.rfftfreq(size) * size)[None] * stretch[1]
    k = np.sqrt(fy ** 2 + fx ** 2)
    k[0, 0] = 1
    a = k ** (-slope / 1.0) * (k >= low) * (k <= high)
    a[0, 0] = 0
    spec = np.fft.rfft2(rng(seed).standard_normal((size, size)).astype(F)) * a
    n = np.fft.irfft2(spec, s=(size, size)).astype(F)
    return n / n.std()


def blur(img, sigma):
    """Soft, wrapping around the edges. sigma in pixels, one number or (y, x)."""
    sy, sx = (sigma, sigma) if np.isscalar(sigma) else sigma
    h, w = img.shape[:2]
    fy, fx = np.fft.fftfreq(h)[:, None], np.fft.rfftfreq(w)[None]
    g = np.exp(-2 * np.pi ** 2 * ((sy * fy) ** 2 + (sx * fx) ** 2))
    if img.ndim == 3:
        return np.stack([blur(img[..., i], sigma) for i in range(img.shape[2])], -1)
    return np.fft.irfft2(np.fft.rfft2(img) * g, s=(h, w)).astype(F)


def drip(img, length):
    """Smears downward only (rows grow down), as water carries dirt."""
    h = img.shape[0]
    y = np.arange(h)
    k = np.exp(-y / length)
    k /= k.sum()
    return np.fft.irfft(np.fft.rfft(img, axis=0) * np.fft.rfft(k)[:, None], n=h, axis=0).astype(F)


def cells(size, count, seed, jitter=None, aspect=(1.0, 1.0)):
    """Nearest and second nearest point, and which. Distances in pictures (0..1)."""
    pts = rng(seed).random((count, 2)) if jitter is None else jitter
    y, x = np.mgrid[0:size, 0:size].astype(F) / size
    q = np.stack([y.ravel(), x.ravel()], 1)
    d, i = cKDTree(pts % 1.0, boxsize=1.0).query(q, k=2, workers=-1)
    return d[:, 0].reshape(size, size).astype(F), d[:, 1].reshape(size, size).astype(F), i[:, 0].reshape(size, size), pts


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return (t * t * (3 - 2 * t)).astype(F)


def mix(a, b, t):
    a, b = np.asarray(a, F), np.asarray(b, F)
    t = np.asarray(t, F)
    if t.ndim == 2 and (a.ndim == 1 or b.ndim == 1 or a.ndim == 3 or b.ndim == 3):
        t = t[..., None]
    return a + (b - a) * t


def normal(height, meters):
    """Slopes of a height (in meters) over a picture that is `meters` wide. x right, y up."""
    px = meters / height.shape[1]
    dx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) / (2 * px)
    dy = (np.roll(height, 1, 0) - np.roll(height, -1, 0)) / (2 * px)
    n = np.stack([-dx, -dy, np.ones_like(dx)], -1)
    return (n / np.linalg.norm(n, axis=-1, keepdims=True)).astype(F)


def hollow(height, sigma):
    """How far below its surroundings, in the height's own unit. Dirt gathers there."""
    return blur(height, sigma) - height


def hexes(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], F)
