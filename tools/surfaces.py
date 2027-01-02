"""Fetches the photographed surfaces the night city wears (Poly Haven, CC0) and packs them for the game.

  python3 tools/surfaces.py            all of them, into public/night
  python3 tools/surfaces.py asphalt_02 some of them

Each becomes one file, <name>.glb, with two pictures as AVIF: its color, corners shaded, and its normal in red and green
with its roughness in blue. AVIF is a third smaller here, and the private page takes it only inside a model. It prints the average color of each, which src/content/night.ts needs for the light.
"""
import io, json, os, struct, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image

ALL = ('granite_tile_03 asphalt_02 concrete_wall_006 worn_plaster_wall dirty_concrete concrete_layers_02 rectangular_facade_tiles long_white_tiles '
       'worn_shutter metal_plate_02 rusty_painted_metal green_metal_rust dark_wooden_planks wood_table_worn hangar_concrete_floor dirty_carpet '
       'dark_paneled_wood rusty_metal_04 brick_wall_10 castle_brick_07 grey_roof_tiles corrugated_iron_02 weathered_brown_planks').split()
SHARP = {'granite_tile_03', 'asphalt_02', 'concrete_wall_006', 'worn_plaster_wall', 'dirty_concrete'}
# Houses of the city wear these, and nobody stands with their nose on a roof.
SMALL = {'castle_brick_07', 'grey_roof_tiles', 'corrugated_iron_02', 'weathered_brown_planks'}
OUT = 'public/night'

def fetch(name, kind):
    path = f'/tmp/ph2/{name}_{kind}.jpg'
    if not os.path.exists(path):
        os.makedirs('/tmp/ph2', exist_ok=True)
        url = f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/{name}/{name}_{kind}_2k.jpg'
        data = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'asset-tool'}), timeout=60).read()
        open(path, 'wb').write(data)
    return np.asarray(Image.open(path).convert('RGB')).astype(np.float32) / 255

def squeeze(image, quality):
    b = io.BytesIO(); image.save(b, 'AVIF', quality=quality, subsampling='4:4:4', speed=3)
    return b.getvalue()


def write(path, pictures):
    """A binary glTF with nothing in it but pictures."""
    views, out = [], b''
    for p in pictures:
        views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(p)}); out += p + b'\0' * (-len(p) % 4)
    j = json.dumps({'asset': {'version': '2.0'}, 'buffers': [{'byteLength': len(out)}], 'bufferViews': views, 'images': [{'bufferView': k, 'mimeType': 'image/avif'} for k in range(len(views))]}, separators=(',', ':')).encode()
    j += b' ' * (-len(j) % 4)
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(out)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(out), 0x004E4942) + out)
    return 28 + len(j) + len(out)


def work(name):
    color, normal = fetch(name, 'diff'), fetch(name, 'nor_gl')
    try:
        arm = fetch(name, 'arm')
        ao, rough = arm[..., 0], arm[..., 1]
    except Exception:
        rough = fetch(name, 'rough')[..., 0]
        try: ao = fetch(name, 'ao')[..., 0]
        except Exception: ao = np.ones_like(rough)
    color = color * (0.35 + 0.65 * ao[..., None])
    shown = Image.fromarray((color * 255).astype(np.uint8))
    if name in SMALL: shown = shown.resize((1024, 1024), Image.LANCZOS)
    packed = Image.fromarray((np.dstack([normal[..., 0], normal[..., 1], rough]) * 255).astype(np.uint8))
    if name not in SHARP: packed = packed.resize((1024, 1024), Image.LANCZOS)
    size = write(f'{OUT}/{name}.glb', [squeeze(shown, 62), squeeze(packed, 62)]) / 1e6
    linear = np.where(color < 0.04045, color / 12.92, ((color + 0.055) / 1.055) ** 2.4).reshape(-1, 3).mean(0)
    return f"{name}: [{', '.join(f'{v:.3f}' for v in linear)}], rough {rough.mean():.2f}, {size:.1f} MB"

os.makedirs(OUT, exist_ok=True)
with ThreadPoolExecutor(4) as pool:
    for line in pool.map(work, sys.argv[1:] or ALL): print(line, flush=True)
