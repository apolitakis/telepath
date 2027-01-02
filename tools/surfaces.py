"""Fetches the photographed surfaces the night city wears (Poly Haven, CC0) and packs them for the game.

  python3 tools/surfaces.py            all of them, into public/night
  python3 tools/surfaces.py asphalt_02 some of them

Each becomes two pictures: <name>-c.webp with its color, corners shaded, and <name>-n.jpg with its normal in red and green
and its roughness in blue. It prints the average color of each, which src/content/night.ts needs for the light.
"""
import io, os, sys, urllib.request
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
    shown.save(f'{OUT}/{name}-c.webp', quality=80, method=6)
    packed = Image.fromarray((np.dstack([normal[..., 0], normal[..., 1], rough]) * 255).astype(np.uint8))
    if name not in SHARP: packed = packed.resize((1024, 1024), Image.LANCZOS)
    packed.save(f'{OUT}/{name}-n.jpg', quality=84, subsampling=0)
    linear = np.where(color < 0.04045, color / 12.92, ((color + 0.055) / 1.055) ** 2.4).reshape(-1, 3).mean(0)
    size = sum(os.path.getsize(f'{OUT}/{name}-{k}') for k in ('c.webp', 'n.jpg')) / 1e6
    return f"{name}: [{', '.join(f'{v:.3f}' for v in linear)}], rough {rough.mean():.2f}, {size:.1f} MB"

os.makedirs(OUT, exist_ok=True)
with ThreadPoolExecutor(4) as pool:
    for line in pool.map(work, sys.argv[1:] or ALL): print(line, flush=True)
