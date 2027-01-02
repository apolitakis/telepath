"""An ordinary mid-size crossover, 1.87 x 1.74 x 4.58 m. Front toward +z, wheels on y = 0. The shape and the paint are in tools/forge/nycar.py. Build with 1024. See nycross.md."""
import nycar as n
BEVEL, NEAR, GLOW, FAR, OFF, SCALE = n.BEVEL, n.NEAR, n.GLOW, n.FAR, n.OFF, n.SCALE
EYES = [((4.4, 1.9, 5.6), (0, 0.8, 0), 42), ((-4.4, 2.2, -5.6), (0, 0.8, 0), 42), ((7.0, 1.2, 0), (0, 0.8, 0), 42)]
build = n.crossover
age = lambda s, *_: n.cross_paint(s)
