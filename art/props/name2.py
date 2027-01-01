"""The board over the shop for sweets in the mall, in neon. 5.0 x 0.72 x 0.16 m. Front toward +z, origin: middle of its back. See name.md."""
import nameboard
from nameboard import EYES, SCALE  # noqa: F401

BEVEL = 0.0015
NEAR = 0.025
FAR = 0.3
GLOW = 3.0


def build(w):
    nameboard.build(w, '思い出飴本舗', edge='bulbs')


def age(s, *_):
    nameboard.age(s, 'SWEETS YOU ONCE HAD', '#8a1428', '#fff4d8', '#ff4a86', '#ffd6e2', (0.70, 0.62, 0.52))
