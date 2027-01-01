"""The board over the shop for hats in the mall, in neon. 5.0 x 0.72 x 0.16 m. Front toward +z, origin: middle of its back. See name.md."""
import nameboard
from nameboard import EYES, SCALE  # noqa: F401

BEVEL = 0.0015
NEAR = 0.025
FAR = 0.3
GLOW = 3.0


def build(w):
    nameboard.build(w, '無口な帽子屋', edge='tube')


def age(s, *_):
    nameboard.age(s, 'KEEP IT UNDER YOUR HAT', '#14241e', '#f4ecd8', '#4aff78', '#e4ffe0', (0.30, 0.24, 0.12), 1.0)
