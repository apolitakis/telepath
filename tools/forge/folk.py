"""Stores the WebP pictures of people again as AVIF, from what is in the file. Shapes, bones and see-through pictures stay as they are.

    /opt/bpy/bin/python tools/forge/folk.py public/people/*.glb"""
import io
import json
import os
import struct
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
from lighter import read  # noqa: E402

for path in sys.argv[1:]:
    d, blob = read(path)
    # Every piece of the file: a picture, or a shape that lies there packed.
    pieces = [v.get('extensions', {}).get('EXT_meshopt_compression', v) for v in d['bufferViews']]
    if any(p.get('buffer', 0) for p in pieces):
        raise SystemExit(f'{path}: a piece outside of the file')
    data = [blob[p.get('byteOffset', 0):p.get('byteOffset', 0) + p['byteLength']] for p in pieces]
    reliefs = {e['source'] for m in d['materials'] if 'normalTexture' in m for e in d['textures'][m['normalTexture']['index']].get('extensions', {}).values()}
    for i, image in enumerate(d.get('images', [])):
        was = data[image['bufferView']]
        now = Image.open(io.BytesIO(was))
        if image['mimeType'] != 'image/webp' or now.mode != 'RGB':
            continue
        b = io.BytesIO()
        now.save(b, 'AVIF', quality=52 if i in reliefs else 62, subsampling='4:4:4', speed=4)
        back = np.asarray(Image.open(io.BytesIO(b.getvalue())).convert('RGB'), float)
        db = 10 * np.log10(255 ** 2 / max(1e-6, ((back - np.asarray(now, float)) ** 2).mean()))
        print(f'  {i} {now.size} {"relief" if i in reliefs else "other"} {len(was) >> 10} to {len(b.getvalue()) >> 10} KB, {db:.1f} dB', flush=True)
        if len(b.getvalue()) < len(was) * 0.9:
            data[image['bufferView']] = b.getvalue()
            image['mimeType'] = 'image/avif'
            for t in d['textures']:
                if any(e.get('source') == i for e in t.get('extensions', {}).values()):
                    t['extensions'] = {'EXT_texture_avif': {'source': i}}
    forms = {k for t in d.get('textures', []) for k in t.get('extensions', {})}
    for key in ('extensionsUsed', 'extensionsRequired'):
        d[key] = [*sorted(forms), *(e for e in d.get(key, []) if not e.startswith('EXT_texture_'))]
    out = b''
    for p, q in zip(pieces, data):
        out += b'\0' * (-len(out) % 4)
        p['byteOffset'], p['byteLength'] = len(out), len(q)
        out += q
    out += b'\0' * (-len(out) % 4)
    d['buffers'][0]['byteLength'] = len(out)
    j = json.dumps(d, separators=(',', ':')).encode()
    j += b' ' * (-len(j) % 4)
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(out)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(out), 0x004E4942) + out)
    print(f'{path}: {len(blob) / 1e6:.2f} to {len(out) / 1e6:.2f} MB', flush=True)
