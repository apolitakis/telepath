"""The board over the shop for fish in the mall, in neon. 5.0 x 0.72 x 0.16 m. Front toward +z, origin: middle of its back. See name.md."""
import nameboard
from nameboard import EYES, SCALE  # noqa: F401

BEVEL = 0.0015
NEAR = 0.025
FAR = 0.3
GLOW = 3.0


def build(w):
    nameboard.build(w, '金魚と無口な友だち', edge='tube')


def age(s, *_):
    nameboard.age(s, 'THEY WILL NOT REMEMBER YOUR SECRET', '#062a3c', '#d8f4ff', '#28b8ff', '#d8f6ff', (0.02, 0.10, 0.14))
