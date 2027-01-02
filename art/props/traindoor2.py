"""A metro car's door that is shut, from inside. See train.md."""
from carriage import SCALE, Car
from traindoor import shut

EYES = [((0.9, 1.5, -2.2), (0, 1.2, 0), 42), ((-0.6, 1.5, -1.3), (-0.1, 2.0, -0.1), 46)]
BEVEL, NEAR, FAR, GLOW = 0.002, 0.04, 0.20, 2.6
D = Car(shut, 206)
build, age = D.build, D.age
