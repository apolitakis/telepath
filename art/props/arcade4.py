"""An arcade cabinet. Blocks fall, and every row you fill is a day you lose. 0.76 x 1.72 x 0.80 m. Front toward +z, origin: middle of its foot. See arcade.md."""
import cabinet
from cabinet import EYES, SCALE, build  # noqa: F401

BEVEL = 0.0015
NEAR = 0.025
FAR = 0.3


def age(s, *_):
    cabinet.age(s, 3)
