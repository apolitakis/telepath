"""The Memory Bank's own things: its colors, its name and its jars. See art/props/memorybank.md."""
import stall as m_
from kit import bend

CREAM, TEAL, INK = '#dfdccf', '#0f8f80', '#16171a'


def jar(w, h=0.17, r=0.040, tone='#ffa040', lit=True, wire=5):
    """A memory in glass and brass, standing at the origin: a wire that glows, more turns for a longer one."""
    import numpy as np
    w.lathe('brass', m_.soft([(0, 0), (r * 1.06, 0), (r * 1.06, h * 0.10), (r * 0.92, h * 0.14)], 1), 28, crease=40)
    w.lathe('brass', m_.soft([(r * 0.92, h * 0.84), (r * 1.06, h * 0.87), (r * 1.06, h * 0.95), (r * 0.5, h * 0.98), (0, h)], 1), 28, crease=40)
    t = np.linspace(0, 1, wire * 12)
    w.tube('lens' + tone if lit else 'glaze#3a2c22', [(r * 0.52 * np.cos(q * wire * 6.283), h * (0.16 + 0.66 * q), r * 0.52 * np.sin(q * wire * 6.283)) for q in t], r * 0.085, 7)
    for k in range(4):
        a = k * 1.5708 + 0.785
        w.tube('brass', [(r * 0.97 * np.cos(a), h * 0.12, r * 0.97 * np.sin(a)), (r * 0.97 * np.cos(a), h * 0.88, r * 0.97 * np.sin(a))], r * 0.045, 6)
    w.tube('brass', bend([(-r * 0.5, h * 0.97, 0), (-r * 0.5, h * 1.13, 0), (r * 0.5, h * 1.13, 0), (r * 0.5, h * 0.97, 0)], r * 0.4, 4), r * 0.06, 6)
