"""Takes the grain out of the baked light and writes the shapes: python tools/scan/finish.py <work folder> <assets folder> <gltfpack>"""
import json, pickle, subprocess, sys
import cv2
import numpy as np
import shapes as S
WORK, OUT, PACK = sys.argv[1:4]; MOST = 2.
M = pickle.load(open(f'{WORK}/lit.pkl', 'rb')); a = np.load(f'{WORK}/light_raw.npy')
import pyoidn
a = pyoidn.denoise(np.ascontiguousarray(a, np.float32), filter_type='RTLightmap')
code = lambda q: np.sqrt(np.clip(q / MOST, 0, 1))
cv2.imwrite(f'{OUT}/light.webp', (code(a) * 255 + .5).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 96])
s = np.load(f'{WORK}/small_light.npz', allow_pickle=True)
for k, first in zip(s['keys'], s['at']): M[k]['light'] = code(s['light'][first:first + len(M[k]['p'])])
json.dump(json.loads(json.dumps(pickle.load(open(f'{WORK}/city.pkl', 'rb'))['lights'], default=float), parse_float=lambda x: round(float(x), 4)), open(f'{OUT}/lights.json', 'w'))
S.write_glb(f'{WORK}/city.glb', M)
subprocess.run([PACK, '-i', f'{WORK}/city.glb', '-o', f'{OUT}/city.glb', '-cc', '-km', '-kn', '-kv', '-vpf', '-vtf', '-vc', '12', '-vn', '10'], check=True)
