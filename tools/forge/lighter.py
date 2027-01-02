"""Stores the pictures of finished models again as AVIF, from the originals of the last painting where out/forge/parts still has them, else from what is in the file.

    /opt/bpy/bin/python tools/forge/lighter.py greens keys tree
    /opt/bpy/bin/python tools/forge/lighter.py --only normal greens keys     one kind of picture, and only from originals

Shapes stay as they are. A picture that wouldn't get at least a tenth smaller is left alone."""
import io
import json
import os
import pickle
import struct
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
import glb  # noqa: E402


def read(path):
    with open(path, 'rb') as f:
        b = f.read()
    long = struct.unpack('<I', b[12:16])[0]
    return json.loads(b[20:20 + long]), b[28 + long:]


def originals(name, only=None):
    """The pictures as they were painted, by the names they have in the file."""
    from prop import film, load
    out = {}
    for half in ('shell', 'inside'):
        path = f'out/forge/parts/{name}-{half}.pkl'
        if os.path.exists(path):
            with open(path, 'rb') as f:
                part = pickle.load(f)
            called = 'inside' if part[0] == 'inside' else name
            for k, image in film(part[-1] if only is None else {k: v for k, v in part[-1].items() if k == only}, getattr(load(name), 'EXPOSE', 0.55)).items():
                out[f'{called}-{k}'] = image
    return out


def near(a, b):
    """How close two pictures are, in decibels."""
    small = [np.asarray(q.convert('RGB').resize((512, 512), Image.BOX), float) for q in (a, b)]
    return 10 * np.log10(255 ** 2 / max(1e-6, ((small[0] - small[1]) ** 2).mean()))


def lighten(path, first, only=None):
    d, blob = read(path)
    views = d['bufferViews']
    data = [blob[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in views]
    before, notes = len(blob), []
    forms = set()
    for i, image in enumerate(d.get('images', [])):
        now = Image.open(io.BytesIO(data[image['bufferView']]))
        kind = image.get('name', '-').split('-')[-1]
        # Plants and the like came with pictures of their own names.
        if kind not in glb.AVIF and not only:
            kind = 'color'
        if image['mimeType'] in ('image/webp', 'image/avif') and now.mode in ('RGB', 'RGBA') and kind in glb.AVIF and kind == (only or kind):
            best = first.get(image.get('name'))
            best = best.convert(now.mode).resize(now.size) if best is not None else None
            # A model that was changed after its last painting keeps what it has.
            own = best is not None and near(best, now) > 30
            # Packing what has been packed this way before would only add faults.
            if not own and (only or image['mimeType'] == 'image/avif'):
                continue
            # Some materials read all of a relief, so without an original it stays whole.
            small, form = glb.squeeze(best if own else now, 'color' if kind == 'normal' and not own else kind, None)
            if len(small) < len(data[image['bufferView']]) * 0.9:
                data[image['bufferView']] = small
                image['mimeType'] = f'image/{form}'
                notes.append(kind if own else kind + '*')
        form = image['mimeType'].split('/')[1]
        if form != 'jpeg' and form != 'png':
            forms.add(f'EXT_texture_{form}')
        for t in d['textures']:
            for e in list(t.get('extensions', {})):
                if t['extensions'][e].get('source') == i:
                    t['extensions'] = {f'EXT_texture_{form}': {'source': i}}
    if not notes:
        return
    for key in ('extensionsUsed', 'extensionsRequired'):
        d[key] = [*sorted(forms), *(e for e in d.get(key, []) if not e.startswith('EXT_texture_'))]
    out = b''
    for v, q in zip(views, data):
        out += b'\0' * (-len(out) % 4)
        v['byteOffset'], v['byteLength'] = len(out), len(q)
        out += q
    out += b'\0' * (-len(out) % 4)
    d['buffers'] = [{'byteLength': len(out)}]
    j = json.dumps(d, separators=(',', ':')).encode()
    j += b' ' * (-len(j) % 4)
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(out)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(out), 0x004E4942) + out)
    print(f'{os.path.basename(path)}: {before / 1e6:.2f} to {len(out) / 1e6:.2f} MB ({", ".join(notes)})', flush=True)


if __name__ == '__main__':
    names, only = sys.argv[1:], None
    if names[0] == '--only':
        only, names = names[1], names[2:]
    for name in names:
        first = originals(name, only)
        for end in ('', '-far'):
            path = f'public/props/{name}{end}.glb'
            if os.path.exists(path):
                lighten(path, first, only)
