"""The same signal as `nysignal`, caught in the other half of its turn: red on the arm, green for whoever comes across. For arms over the side streets, so that a crossing agrees with itself."""
import importlib.util

_spec = importlib.util.spec_from_file_location('nysignal_other', 'art/props/nysignal.py')
_m = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_m)
_m.ARM_LIT, _m.POLE_LIT, _m.GO = 'r', 'g', False
EYES, BEVEL, NEAR, GLOW, FAR, OFF, SCALE, build, age = _m.EYES, _m.BEVEL, _m.NEAR, _m.GLOW, _m.FAR, _m.OFF, _m.SCALE, _m.build, _m.age
