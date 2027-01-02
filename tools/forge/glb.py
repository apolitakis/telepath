"""Writes binary glTF: one mesh, its pictures as AVIF or WebP, and bones if it has any."""
import io
import json
import struct
import numpy as np
from PIL import Image

F = np.float32


def corners(v, nc, f, uv, extra=()):
    """Triangles with a normal and a coordinate per corner become shared vertices."""
    p = v[f].reshape(-1, 3)
    n = np.round(nc.reshape(-1, 3) * 127).astype(np.int8)
    key = np.concatenate([np.round(p, 5).astype(F).view(np.int32), n.astype(np.int32), np.round(uv.reshape(-1, 2) * 16384).astype(np.int32)], 1)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    return (p[first].astype(F), n[first], uv.reshape(-1, 2)[first].astype(F), inv.reshape(-1, 3).astype(np.uint32)) + tuple(x[f].reshape(-1, *x.shape[1:])[first] for x in extra)


def shrink(image, size):
    """Pillow makes whatever is see-through black when it resizes. Here the fourth channel is how much bare paint shows, so it goes alone."""
    if image.mode != 'RGBA':
        return image.resize(size)
    color, mask = image.convert('RGB').resize(size), image.getchannel('A').resize(size)
    color.putalpha(mask)
    return color


def squeeze(image, kind, quality):
    """AVIF with full color for every texel: a third smaller than WebP, and reliefs and roughness come out far cleaner, since WebP halves the color. WebP only where a caller asks for a quality of its own. A mask in the fourth channel, such as a car's paint, is packed with the color."""
    b = io.BytesIO()
    if quality and kind in quality:
        image.save(b, 'WEBP', quality=(WEBP | (quality or {}))[kind], method=5, exact=True)
        return b.getvalue(), 'webp'
    if kind == 'normal':
        # How far a relief looks out follows from its two slopes, so the third channel says nothing new: the shaders work it out. Filled with the middle of
        # the two it costs nothing. And what counts here is the angle, which this way of weighing keeps better than the one for photographs.
        a = np.asarray(image.convert('RGB')).copy()
        a[..., 2] = (a[..., 0].astype(int) + a[..., 1] + 1) // 2
        Image.fromarray(a).save(b, 'AVIF', quality=AVIF[kind], subsampling='4:4:4', speed=3, advanced={'tune': 'ssim'})
    else:
        image.save(b, 'AVIF', quality=AVIF[kind] + (7 if image.mode == 'RGBA' else 0), subsampling='4:4:4', speed=3)
    return b.getvalue(), 'avif'


WEBP = {'color': 86, 'normal': 90, 'orm': 82, 'glow': 86}
# At speed 3 the encoder needs three times as long as at 5. With these numbers it gives files a quarter smaller, half a decibel below 60, 52 and 44 at speed 5.
AVIF = {'color': 55, 'normal': 38, 'orm': 40, 'glow': 55}


def write(path, name, meshes, pictures, quality=None, bones=None, sided=False, glow=4.0, more=(), cut=0.0):
    """more: further parts with pictures of their own, (name, meshes, pictures, glow). pictures None: a plain material for the game to fill in. meshes: [(p, n, uv, f) or (p, n, uv, f, joints, weights)]. bones: (names, parents, head positions)."""
    blob, views, access = b'', [], []

    def view(data, target=None):
        nonlocal blob
        blob += b'\0' * (-len(blob) % 4)
        views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data)} | ({'target': target} if target else {}))
        blob += data
        return len(views) - 1

    def acc(a, kind, ctype, target=None, norm=False, box=False, stride=None):
        k = len(a)
        data = a.tobytes()
        i = view(data, target)
        if stride:
            views[i]['byteStride'] = stride
        access.append({'bufferView': i, 'componentType': ctype, 'count': k, 'type': kind} | ({'normalized': True} if norm else {}) | ({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if box else {}))
        return len(access) - 1
    prims, mats, images, textures, forms = [], [], [], [], set()
    parts = [(name, meshes, pictures, glow), *more]
    for part, me in ((i, me) for i, q in enumerate(parts) for me in q[1]):
        p, n, uv, f = me[:4]
        n4 = np.zeros((len(n), 4), np.int8)
        n4[:, :3] = n
        at = {'POSITION': acc(p.astype(F), 'VEC3', 5126, 34962, box=True), 'NORMAL': acc(n4, 'VEC3', 5120, 34962, norm=True, stride=4), 'TEXCOORD_0': acc(np.stack([uv[:, 0], 1 - uv[:, 1]], 1).astype(F), 'VEC2', 5126, 34962)}
        if len(me) > 4:
            at |= {'JOINTS_0': acc(me[4].astype(np.uint8), 'VEC4', 5121, 34962), 'WEIGHTS_0': acc(me[5].astype(np.uint8), 'VEC4', 5121, 34962, norm=True)}
        idx = f.astype(np.uint16 if len(p) < 65536 else np.uint32).reshape(-1)
        prims.append({'attributes': at, 'indices': acc(idx, 'SCALAR', 5123 if len(p) < 65536 else 5125, 34963), 'material': part})
    for called, _, pictures, glow in parts:
        if pictures is None:
            mats.append({'name': called})
            continue
        first = len(textures)
        for k in pictures:
            data, form = squeeze(pictures[k], k, quality)
            forms.add(f'EXT_texture_{form}')
            images.append({'bufferView': view(data), 'mimeType': f'image/{form}', 'name': f'{called}-{k}'})
            textures.append({'sampler': 0, 'extensions': {f'EXT_texture_{form}': {'source': len(images) - 1}}})
        at = {k: {'index': first + i} for i, k in enumerate(pictures)}
        mat = {'name': called, 'pbrMetallicRoughness': {'baseColorTexture': at['color'], 'metallicRoughnessTexture': at['orm']}, 'normalTexture': at['normal'], 'occlusionTexture': at['orm']}
        if 'glow' in at:
            mat |= {'emissiveTexture': at['glow'], 'emissiveFactor': [1, 1, 1], 'extensions': {'KHR_materials_emissive_strength': {'emissiveStrength': glow}}}
        if sided:
            mat['doubleSided'] = True
        if cut:
            mat |= {'alphaMode': 'MASK', 'alphaCutoff': cut}
        mats.append(mat)
    d = {'asset': {'version': '2.0', 'generator': 'telepath forge'}, 'extensionsUsed': [*sorted(forms), 'KHR_mesh_quantization'], 'extensionsRequired': [*sorted(forms), 'KHR_mesh_quantization'], 'scene': 0, 'materials': mats, 'images': images, 'textures': textures, 'samplers': [{'magFilter': 9729, 'minFilter': 9987}], 'meshes': [{'name': name, 'primitives': prims}]}
    if bones is None:
        d['nodes'], d['scenes'] = [{'name': name, 'mesh': 0}], [{'nodes': [0]}]
    else:
        names, parents, heads = bones
        nodes = []
        for i, b in enumerate(names):
            at0 = heads[i] - (heads[parents[i]] if parents[i] >= 0 else 0)
            kids = [j for j, q in enumerate(parents) if q == i]
            nodes.append({'name': b, 'translation': np.asarray(at0, float).tolist()} | ({'children': kids} if kids else {}))
        inv = np.tile(np.eye(4, dtype=F), (len(names), 1, 1))
        inv[:, 3, :3] = -np.asarray(heads)
        k = len(names)
        d['nodes'] = nodes + [{'name': name, 'mesh': 0, 'skin': 0}]
        d['skins'] = [{'joints': list(range(k)), 'skeleton': parents.index(-1), 'inverseBindMatrices': acc(inv.reshape(k, 16), 'MAT4', 5126)}]
        d['scenes'] = [{'nodes': [parents.index(-1), k]}]
    if any(q[2] and 'glow' in q[2] for q in parts):
        d['extensionsUsed'].append('KHR_materials_emissive_strength')
    blob += b'\0' * (-len(blob) % 4)
    d |= {'buffers': [{'byteLength': len(blob)}], 'bufferViews': views, 'accessors': access}
    j = json.dumps(d, separators=(',', ':')).encode()
    j += b' ' * (-len(j) % 4)
    with open(path, 'wb') as h:
        h.write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(blob)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(blob), 0x004E4942) + blob)
    return 28 + len(j) + len(blob)
