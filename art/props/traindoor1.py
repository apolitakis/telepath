"""A metro car's door that stands open. See train.md."""
from carriage import SCALE, Car
from traindoor import open_

EYES = [((-1.2, 1.5, 2.6), (0, 1.2, 0), 42), ((0.9, 1.5, -1.5), (0.1, 1.9, -0.1), 46)]
BEVEL, NEAR, FAR, GLOW = 0.002, 0.04, 0.20, 2.6
D = Car(open_, 205)
build, age = D.build, D.age
