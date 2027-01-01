"""What market stalls share. A seller's place is 1.62 m wide and 0.94 deep, its origin in the middle of the counter's top, buyers stand at +z."""
import numpy as np
from kit import move, rot_x, rot_y

CARDS = []
SCALE = {'card': 2.0, 'steel': 0.7, 'foot': 0.2, 'black': 0.7}


def soft(p, times=3):
    """A rounder line through corner points, for lathes."""
    p = np.array(p, float)
    for _ in range(times):
        q = np.empty((2 * (len(p) - 1), 2))
        q[0::2], q[1::2] = p[:-1] * 0.75 + p[1:] * 0.25, p[:-1] * 0.25 + p[1:] * 0.75
        p = np.vstack([p[:1], q, p[-1:]])
    return [tuple(x) for x in p]


def rail(w, high=1.20, z=-0.40, hooks=()):
    """Two posts clamped to the counter and a pipe between them, with hooks."""
    for s in (-1, 1):
        w.tube('steel', [(s * 0.785, 0, z), (s * 0.785, high + 0.02, z)], 0.011, 12)
        w.box('black', s * 0.785 - 0.024, 0, z - 0.03, s * 0.785 + 0.024, 0.030, z + 0.03, 0.004)
    w.tube('steel', [(-0.80, high, z), (0.80, high, z)], 0.010, 12)
    for x in hooks:
        t = np.linspace(-0.6, np.pi, 9)
        w.tube('steel', [(x, high + 0.0125 * np.cos(a - 0.3), z + 0.0125 * np.sin(a - 0.3)) for a in t] + [(x, high - 0.05, z - 0.003), (x, high - 0.06, z + 0.006), (x, high - 0.052, z + 0.014)], 0.0016, 6)


def card(w, x, y, z, big, small='', ink='#a81a14', wide=0.12, tall=0.075, lean=-14, turn=0.0, stem=0.03, font='yuji-mai', ground='#f4ecd2'):
    """A price by hand, on cardboard, held up by a wire."""
    with w.push(move(x, y, z) @ rot_y(turn)):
        if stem:
            w.tube('steel', [(0, 0, 0), (0, stem + 0.02, -0.001)], 0.0012, 5)
        with w.push(move(0, stem, 0) @ rot_x(lean)):
            k = len(CARDS)
            w.box(f'card{k:02d}', -wide / 2, 0, 0.0005, wide / 2, tall, 0.0017, 0.0003)
            CARDS.append((w.at.copy(), wide, tall, big, small, ink, font, ground))


def cards(s, worn=0.25):
    """Writes on all of them. Every line shrinks until it fits."""
    import wear as a
    from scipy.ndimage import minimum_filter
    from type import write
    for k, (m, wide, tall, big, small, ink, font, ground) in enumerate(CARDS):
        W = 900; H = int(W * tall / wide)
        def draw(d, w, h):
            d.rectangle((0, 0, w, h), ground)
            size = int(min(h * (0.56 if small else 0.74), w * 0.90 / max(len(big), 1)))
            write(d, big, w / 2, h * (0.07 if small else 0.5) - (0 if small else size * 0.58), size, ink, font, 400, middle=True)
            if small:
                q = int(min(h * 0.24, w * 0.90 / max(len(small), 1)))
                write(d, small, w / 2, h * 0.95 - q * 1.15, q, '#1a1a1c', font, 400, middle=True)
        on = s.of(f'card{k:02d}')
        s.lay(on, ground, 0.8)
        at = (m @ np.array([0, tall / 2, 0.0017, 1]))[:3]
        # a fatter brush than the font's, or nobody can read it from the street
        ink_ = a.label(W, H, draw)
        ink_[..., :3] = minimum_filter(ink_[..., :3], (9, 9, 1))
        s.stamp(ink_, at, m[:3, 0], m[:3, 1], wide, depth=0.004, rough=0.8, wear=on)
    c = s.of('card')
    s.lay(c * np.clip(s.noise(0.02, 901) - 0.55, 0, 1) * 2 * worn, (0.20, 0.13, 0.06), 0.9)


def heap(rng, n, x0, x1, z0, z1, gap):
    """Places for n things that lie beside each other, none nearer than gap."""
    out = []
    for _ in range(n * 200):
        if len(out) == n:
            break
        p = (rng.uniform(x0, x1), rng.uniform(z0, z1))
        if all((p[0] - a) ** 2 + (p[1] - b) ** 2 > gap * gap for a, b in out):
            out.append(p)
    return out


def tray(w, mat, x0, x1, z0, z1, high=0.05, thick=0.008, y=0.0, floor=None):
    """An open box."""
    w.box(floor or mat, x0 + thick, y, z0 + thick, x1 - thick, y + thick * 0.7, z1 - thick, 0)
    w.box(mat, x0, y, z0, x1, y + high, z0 + thick, thick * 0.25)
    w.box(mat, x0, y, z1 - thick, x1, y + high, z1, thick * 0.25)
    w.box(mat, x0, y, z0 + thick, x0 + thick, y + high, z1 - thick, thick * 0.25)
    w.box(mat, x1 - thick, y, z0 + thick, x1, y + high, z1 - thick, thick * 0.25)


def field(w, mat, x0, x1, z0, z1, height, nx, nz):
    """Something heaped: height(x, z) over a rectangle, with its sides down to y = 0."""
    gx, gz = np.meshgrid(np.linspace(x0, x1, nx), np.linspace(z0, z1, nz))
    gy = height(gx, gz)
    v = np.stack([gx, gy, gz], -1).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(nx - 1), np.arange(nz - 1))
    p = (j * nx + i).ravel()
    f = np.concatenate([np.stack([p, p + nx, p + nx + 1], 1), np.stack([p, p + nx + 1, p + 1], 1)])
    from kit import smooth
    w.add(mat, v, smooth(v, f), v[:, [0, 2]], f)
