"""A modern four door sedan, 1.83 x 1.46 x 4.82 m. Front toward +z, wheels on y = 0. The shape and the paint are in tools/forge/nycar.py. Build with 1024. See nysedan.md."""
import nycar as n
BEVEL, NEAR, GLOW, FAR, OFF, SCALE = n.BEVEL, n.NEAR, n.GLOW, n.FAR, n.OFF, n.SCALE
EYES = [((4.4, 1.9, 5.6), (0, 0.8, 0), 42), ((-4.4, 2.2, -5.6), (0, 0.8, 0), 42), ((7.0, 1.2, 0), (0, 0.8, 0), 42)]
build = n.sedan
age = lambda s, *_: n.sedan_paint(s)
