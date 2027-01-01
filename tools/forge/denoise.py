"""Takes the noise out of light maps with the denoiser that ships inside Blender. Its own setting for light maps isn't in Blender's copy, so this is the one for pictures."""
import ctypes
import glob
import numpy as np


def denoise(a, albedo=None, normal=None):
    """a: (height, width, 3) floats, with no gaps between the islands. albedo and normal tell it which edges are drawn and which are noise."""
    import bpy  # noqa: F401  (loads what it leans on)
    import os
    home = f'{os.path.dirname(os.path.dirname(os.path.abspath(np.__file__)))}/bpy/lib'
    lib = ctypes.CDLL(sorted(glob.glob(f'{home}/libOpenImageDenoise.so.2*'))[0])
    P, S = ctypes.c_void_p, ctypes.c_size_t
    lib.oidnNewDevice.restype = lib.oidnNewFilter.restype = P
    lib.oidnNewDevice.argtypes, lib.oidnCommitDevice.argtypes = [ctypes.c_int], [P]
    lib.oidnNewFilter.argtypes = [P, ctypes.c_char_p]
    lib.oidnSetSharedFilterImage.argtypes = [P, ctypes.c_char_p, P, ctypes.c_int, S, S, S, S, S]
    lib.oidnSetFilterBool.argtypes = [P, ctypes.c_char_p, ctypes.c_bool]
    for f in (lib.oidnCommitFilter, lib.oidnExecuteFilter):
        f.argtypes = [P]
    lib.oidnGetDeviceError.argtypes, lib.oidnGetDeviceError.restype = [P, ctypes.POINTER(ctypes.c_char_p)], ctypes.c_int
    d = lib.oidnNewDevice(1)
    lib.oidnCommitDevice(d)
    src = np.ascontiguousarray(a, np.float32)
    out = np.empty_like(src)
    f = lib.oidnNewFilter(d, b'RT')
    h, w = src.shape[:2]
    guides = [(n, np.ascontiguousarray(x, np.float32)) for n, x in ((b'albedo', albedo), (b'normal', normal)) if x is not None]
    for name, x in ((b'color', src), (b'output', out), *guides):
        lib.oidnSetSharedFilterImage(f, name, x.ctypes.data, 3, w, h, 0, 0, 0)
    lib.oidnSetFilterBool(f, b'hdr', True)
    lib.oidnCommitFilter(f)
    lib.oidnExecuteFilter(f)
    why = ctypes.c_char_p()
    if lib.oidnGetDeviceError(d, ctypes.byref(why)):
        raise RuntimeError(why.value)
    return out
