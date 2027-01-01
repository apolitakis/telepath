"""A split curtain in a doorway. 1.16 x 0.62 m with its rod. Origin: middle of the rod, the cloth hangs down and looks toward +z. See noren.md."""
import numpy as np
from kit import circle, move, rot_y

EYES = [((0.7, -0.15, 1.5), (0, -0.28, 0), 40), ((-0.1, -0.35, 0.75), (-0.22, -0.32, 0), 46)]
BEVEL = 0.0015
NEAR = 0.03
FAR = 0.3
SCALE = {'cloth': 1.0, 'rod': 0.8, 'hook': 0.6}
W, N = 0.275, 4


def build(w):
    w.tube('rod', [(-0.60, 0, 0), (0.60, 0, 0)], 0.0135, 16)
    for x in (-0.36, 0.02, 0.41):
        w.tube('rod', [(x - 0.004, 0, 0), (x + 0.004, 0, 0)], 0.0150, 16)     # knots of bamboo
    for s in (-1, 1):
        w.tube('hook', [(s * 0.585, 0.03, -0.045), (s * 0.585, -0.012, -0.040), (s * 0.585, -0.020, -0.005), (s * 0.585, 0.004, 0.022)], 0.0045, 8)
        w.box('hook', s * 0.585 - 0.012, -0.02, -0.052, s * 0.585 + 0.012, 0.055, -0.046, 0.001)
    for k in range(N):
        x0 = (k - (N - 1) / 2) * (W + 0.006)
        lean = (0.010, -0.014, 0.022, -0.006)[k]
        def hang(p, s, t, k=k, x0=x0, lean=lean):
            # t runs down. It wraps the rod a little, then falls in soft waves that grow toward the hem
            d = t * 0.60
            fold = 0.016 * np.sin(s * (6.2 + k * 0.9) + k * 2.1) * np.clip(t * 1.5, 0, 1) + 0.008 * np.sin(s * 14 + k) * t
            x = x0 + (s - 0.5) * W * (1 - 0.06 * t) + lean * t * t
            z = 0.0145 + fold + 0.02 * np.sin(k * 1.7) * t * t
            y = -d + 0.004 * np.sin(s * 9 + k) * t
            return np.stack([x, y + 0.006, z], 1)
        w.grid(f'cloth{k}', (0, 0, 0), (1, 0, 0), (0, -1, 0), 26, 50, bend=lambda p, s, t, h=hang: h(p, s, t))
        # the loop over the rod, and its back
        a = np.linspace(np.pi * 0.5, np.pi * 1.5, 9)
        for q in range(4):
            c = x0 + (q - 1.5) * W * 0.27
            path = [(c, 0.0158 * np.sin(u), -0.0158 * np.cos(u + np.pi)) for u in np.linspace(-1.2, 4.0, 15)]
            for b, e in zip(path, path[1:]):
                w.beam('loop', b, e, 0.036, 0.0012, 0.0, up=(0, b[1] + e[1], b[2] + e[2]))


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    x, y, z = s.P.T
    c = s.of('cloth')
    s.lay(c, '#1b2c52', 0.92)
    s.lay(s.of('loop'), '#1b2c52', 0.92)
    def words(d, w, h):
        d.line((0, h - 70, w, h - 70), '#e6dfca', 10)
        for k, ch in enumerate('夜鳴き屋'):
            write(d, ch, w * (k + 0.5) / 4, 120, 250, '#e9e2cf', 'yuji-mai', 400, middle=True)
        # a bowl under a moon, small, in the corner of every panel
        for k in range(4):
            m = w * (k + 0.5) / 4
            d.pieslice((m - 34, h - 190, m + 34, h - 122), 0, 180, '#c3161c')
            d.ellipse((m - 9, h - 200, m + 9, h - 182), '#e9e2cf')
    dye = 0.55 + 0.6 * s.noise(0.003, 4, 3)
    s.stamp(a.label(1680, 900, words), (0, -0.295, 0.012), (1, 0, 0), (0, 1, 0), 1.118, depth=0.06, rough=0.92, wear=c * np.clip(dye, 0, 1), steep=-2)
    thread = np.sin(x * 4200) * np.sin(y * 4200)
    s.high += (c + s.of('loop')) * thread * 0.00012
    s.color *= (1 + 0.05 * thread * c)[:, None]
    # paler on every fold and where hands part it, dark with soup along the hem
    s.lay(c * step(0.5, 0.9, s.edge) * 0.25, (0.20, 0.25, 0.36), 0.95)
    hands = np.zeros(len(x))
    for q in (-0.28, 0.0, 0.28):
        hands = np.maximum(hands, np.exp(-((x - q) / 0.035) ** 2 - ((y + 0.44) / 0.11) ** 2))
    s.lay(c * hands * 0.45 * s.noise(0.02, 5), (0.055, 0.045, 0.035), 0.6)
    s.lay(c * step(-0.42, -0.62, y) * step(0.15, 0.95, s.noise(0.05, 6, 5)) * 0.5, (0.030, 0.022, 0.018), 0.7)
    drops = np.zeros(len(x))
    rng = np.random.default_rng(7)
    for _ in range(26):
        q, h, r = rng.uniform(-0.54, 0.54), -0.58 + abs(rng.normal(0, 0.10)), rng.uniform(0.002, 0.007)
        far = np.hypot(x - q, (y - h) * (1.0 if r < 0.005 else 0.75)) / r
        drops = np.maximum(drops, step(1.15, 0.8, far) * (0.55 + 0.45 * step(0.5, 0.95, far)))
    s.lay(c * drops * 0.35, (0.075, 0.045, 0.022), 0.7)
    s.lay(c * step(0.35, 0.95, s.noise(0.09, 9, 5)) * 0.22, (0.075, 0.10, 0.17), 0.95)
    s.color += (np.array([0.11, 0.12, 0.15]) - s.color) * (c * np.clip(1 + y * 3.2, 0, 1) * 0.16)[:, None]
    r = s.of('rod')
    s.lay(r, np.array([0.42, 0.28, 0.12]) * (0.7 + 0.5 * s.noise(0.002, 8, 3, stretch=(40, 1, 1)))[:, None], 0.4)
    s.lay(s.of('hook'), (0.05, 0.045, 0.04), 0.5, 0.8)
    a.grime(s, 0.4)


_plain = build


def build(w):  # noqa: F811
    _plain(w)
    for k in range(N):
        w.twin(f'cloth{k}', 0.0009)
