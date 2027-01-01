"""What the android does, and when each picture of it is taken. Blinks are fast, so pictures lie closer together there."""
import numpy as np
LONG = 14.0
BLINKS = (3.1, 7.4, 7.95, 12.2)
def _times(n=64):
    close = np.concatenate([[b - .09, b, b + .06, b + .20] for b in BLINKS]); rest = n - len(close); free = np.linspace(0, LONG, 4000, False)
    ok = np.ones(len(free), bool)
    for b in BLINKS: ok &= (free < b - .16) | (free > b + .28)
    f = free[ok]; return np.sort(np.concatenate([close, f[(np.arange(rest) * len(f) / rest).astype(int)]]))
# Between open and shut the lid covers the eye, and no point of the eye can slide there. So a blink gets four more.
TIMES = np.sort(np.concatenate([_times(), *([b - .065, b - .035, b + .105, b + .15] for b in BLINKS)])); FRAMES = len(TIMES)
def name(i): return f'f{round(TIMES[i % FRAMES] * 1000):05d}'
def flow_name(i): return f'{name(i)}-{name(i + 1)}-{name(i - 1)}-flow.npy'
def _soft(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def moment(i):
    """Turn, nod, tilt, where the eyes look, how shut they are, smile and lifted brows at picture i. The end meets the start."""
    n = FRAMES; k = int(np.floor(i)); f = i - k; a, b = TIMES[k % n] + LONG * (k // n), TIMES[(k + 1) % n] + LONG * ((k + 1) // n); s = (a + (b - a) * f) % LONG; w = 2 * np.pi * s / LONG
    shut = max(_soft(b - .10, b - .01, s) * (1 - _soft(b + .05, b + .24, s)) for b in BLINKS)
    # Glances: held, then quick. They go where the head is about to go.
    to = [(0., -6, 2), (2.9, 9, -3), (5.6, 2, -9), (7.6, -11, 1), (10.4, 6, -7), (12.3, -6, 2)]; gx, gy = to[-1][1:]
    for at, x, y in to: m = _soft(at, at + .16, s); gx, gy = gx + (x - gx) * m, gy + (y - gy) * m
    return dict(yaw=-4 + 16 * np.sin(w) + 4 * np.sin(2 * w + .8), pitch=-2 + 4.5 * np.cos(w + .5), roll=3.2 * np.sin(w + 1.9), look=(gx, gy), shut=float(shut), smile=float(.15 + .75 * _soft(5.4, 7.2, s) * (1 - _soft(9.6, 11.4, s))), lift=float(.6 * _soft(2.8, 3.5, s) * (1 - _soft(4.6, 5.4, s))), phase=s / LONG)
