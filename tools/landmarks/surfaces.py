"""Fetches the photographed surfaces landmarks are made of (Poly Haven, CC0) and packs them for the viewer.

  python3 tools/landmarks/surfaces.py        all of them, into art/landmarks/surfaces

Each becomes <name>-c.webp with its color, corners shaded, and <name>-n.webp with its normal in red and green and its
roughness in blue. Their average colors go to src/landmarks/surfaces.json.
"""
import json, os, re, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image

NAMES = sorted(set(re.findall(r": s\('(\w+)'", open('src/landmarks/surfaces.ts').read())))
OUT, KEEP = 'art/landmarks/surfaces', '/tmp/ph2'
os.makedirs(OUT, exist_ok=True); os.makedirs(KEEP, exist_ok=True)

def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'asset-tool'}), timeout=90).read()

def fetch(name, files, *kinds):
    for kind in kinds:
        if kind not in files: continue
        path = f'{KEEP}/{name}-{kind}.jpg'
        if not os.path.exists(path):
            sizes = files[kind]
            data = get(sizes['2k' if '2k' in sizes else '1k']['jpg']['url'])
            open(path, 'wb').write(data)
        return np.asarray(Image.open(path).convert('RGB')).astype(np.float32) / 255
    return None

def work(name):
    files = json.loads(get(f'https://api.polyhaven.com/files/{name}'))
    color, normal = fetch(name, files, 'Diffuse', 'diff'), fetch(name, files, 'nor_gl')
    arm = fetch(name, files, 'arm')
    if arm is not None: ao, rough = arm[..., 0], arm[..., 1]
    else:
        rough = fetch(name, files, 'Rough')[..., 0]
        ao = fetch(name, files, 'AO'); ao = ao[..., 0] if ao is not None else np.ones_like(rough)
    color = color * (0.35 + 0.65 * ao[..., None])
    Image.fromarray((color * 255).astype(np.uint8)).resize((2048, 2048), Image.LANCZOS).save(f'{OUT}/{name}-c.webp', quality=80, method=5)
    Image.fromarray((np.dstack([normal[..., 0], normal[..., 1], rough]) * 255).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS).save(f'{OUT}/{name}-n.webp', quality=88, method=5)
    linear = np.where(color < 0.04045, color / 12.92, ((color + 0.055) / 1.055) ** 2.4).reshape(-1, 3).mean(0)
    return name, [round(float(v), 4) for v in linear], float(rough.mean())

means = {}
with ThreadPoolExecutor(4) as pool:
    for name, mean, rough in pool.map(work, NAMES):
        means[name] = mean
        print(f'{name}: {mean}, rough {rough:.2f}', flush=True)
json.dump(dict(sorted(means.items())), open('src/landmarks/surfaces.json', 'w'), indent=2)
print('MB', sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT)) / 1e6)
