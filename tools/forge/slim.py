"""Takes triangles out of a finished prop and leaves its pictures alone.

  /opt/bpy/bin/python tools/forge/slim.py bags 0.33 [largest error, as a share of its size]
"""
import json
import os
import struct
import sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from prop import fewer  # noqa: E402

KIND = {5120: np.int8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
WIDE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}


def slim(path, share, error):
    b = open(path, 'rb').read()
    k = struct.unpack('<I', b[12:16])[0]
    d, blob = json.loads(b[20:20 + k]), b[28 + k:]
    prim = d['meshes'][0]['primitives'][0]

    def read(i):
        a = d['accessors'][i]
        v = d['bufferViews'][a['bufferView']]
        wide = 4 if v.get('byteStride') == 4 and a['componentType'] == 5120 else WIDE[a['type']]
        return np.frombuffer(blob, KIND[a['componentType']], a['count'] * wide, v.get('byteOffset', 0)).reshape(a['count'], wide)
    at = prim['attributes']
    p, n, uv, f = read(at['POSITION']), read(at['NORMAL']), read(at['TEXCOORD_0']), read(prim['indices']).reshape(-1, 3)
    used, g = fewer(p, n, uv, f, share, error)
    new = {at['POSITION']: p[used], at['NORMAL']: n[used], at['TEXCOORD_0']: uv[used], prim['indices']: g.reshape(-1).astype(np.uint16 if len(used) < 65536 else np.uint32)}
    data = {d['accessors'][i]['bufferView']: a for i, a in new.items()}
    out = b''
    for i, v in enumerate(d['bufferViews']):
        o = v.get('byteOffset', 0)
        part = data[i].tobytes() if i in data else blob[o:o + v['byteLength']]
        out += b'\0' * (-len(out) % 4)
        v['byteOffset'], v['byteLength'] = len(out), len(part)
        out += part
    for i, a in new.items():
        d['accessors'][i]['count'] = len(a)
    q = d['accessors'][at['POSITION']]
    q['min'], q['max'] = p[used].min(0).tolist(), p[used].max(0).tolist()
    d['accessors'][prim['indices']]['componentType'] = 5123 if len(used) < 65536 else 5125
    out += b'\0' * (-len(out) % 4)
    d['buffers'] = [{'byteLength': len(out)}]
    j = json.dumps(d, separators=(',', ':')).encode()
    j += b' ' * (-len(j) % 4)
    with open(path, 'wb') as t:
        t.write(struct.pack('<4sIII4s', b'glTF', 2, 28 + len(j) + len(out), len(j), b'JSON') + j + struct.pack('<I4s', len(out), b'BIN\0') + out)
    print(f'{path}: {len(f)} to {len(g)} triangles, {len(b) / 1e6:.2f} to {os.path.getsize(path) / 1e6:.2f} MB')


if __name__ == '__main__':
    name, share = sys.argv[1], float(sys.argv[2])
    slim(f'public/props/{name}.glb', share, float(sys.argv[3]) if len(sys.argv) > 3 else 0.002)
