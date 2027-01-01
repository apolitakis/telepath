"""The board over the shop for televisions in the mall, in neon. 5.0 x 0.72 x 0.16 m. Front toward +z, origin: middle of its back. See name.md."""
import nameboard
from nameboard import EYES, SCALE  # noqa: F401

BEVEL = 0.0015
NEAR = 0.025
FAR = 0.3
GLOW = 3.0


def build(w):
    nameboard.build(w, '夜ふかし電機', edge='tube')


def age(s, *_):
    nameboard.age(s, 'STILL ON AIR', '#0c0e14', '#9fe8ff', '#ff4028', '#a8ecff', (0.4, 0.4, 0.42), 1.0)
