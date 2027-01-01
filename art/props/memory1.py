"""Nine places in the Registry's wall of jars, 0.72 x 0.72 x 0.20 m, its back on z = 0, its lower edge on y = 0. The whole wall is made of three kinds. See memory.md."""
from wall import SCALE, Wall

EYES = [((0.55, 0.62, 1.15), (0, 0.36, 0.08), 46), ((0.20, 0.48, 0.55), (0.02, 0.34, 0.08), 46)]
BEVEL, NEAR, FAR, GLOW = 0.0012, 0.02, 0.07, 2.6
W = Wall(51, (0, 2, 4, 5, 7))
build, panes, age = W.build, W.panes, W.age
