"""Puts the pictures of tools/screen/android.py into the files the game plays: public/screen/android.webp and android-flow.webp, and their numbers."""
import os
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
from times import FRAMES, LONG, TIMES, flow_name, name
ROOT = os.path.dirname(os.path.abspath(__file__)) + '/../..'; FROM = f'{ROOT}/out/screen'; ACROSS = 8; DOWN = -(-FRAMES // ACROSS)
have = [i for i in range(FRAMES) if os.path.exists(f'{FROM}/{flow_name(i)}')]; near = lambda i: min(have, key=lambda k: abs(k - i)); print(len(have), 'of', FRAMES)
def spread(a, solid):
    """What lies outside takes the value of the nearest point inside, so that edges don't mix with black."""
    i = distance_transform_edt(~solid, return_distances=False, return_indices=True); return a[tuple(i)]
pictures, flows = [], []
for i in range(FRAMES):
    a = np.asarray(Image.open(f'{FROM}/{name(near(i))}.png').convert('RGBA')); pictures.append(np.dstack([spread(a[..., :3], a[..., 3] > 250), a[..., 3]])); f = np.load(f'{FROM}/{flow_name(near(i))}')
    if near(i) != i: f = f * 0
    # Rows run from the foot up in there, and from the top down in a picture.
    on = (np.abs(f) > 0).any((0, 3))[::-1]; flows.append([spread(x[::-1], on) if on.any() else x for x in f])
S, T = pictures[0].shape[0], flows[0][0].shape[0]; sheet = np.zeros((DOWN * S, ACROSS * S, 4), np.uint8); flow = np.zeros((2 * DOWN * T, ACROSS * T, 2))
for i in range(FRAMES):
    y, x = divmod(i, ACROSS); sheet[y * S:y * S + S, x * S:x * S + S] = pictures[i]
    for k in range(2): flow[(y + k * DOWN) * T:(y + k * DOWN) * T + T, x * T:x * T + T] = flows[i][k]
reach = float(np.ceil(np.abs(flow).max() * 1000) / 1000); print('farthest', reach); b = np.zeros((*flow.shape[:2], 3), np.uint8); b[..., :2] = np.round(flow / reach * 127 + 128)
os.makedirs(f'{ROOT}/public/screen', exist_ok=True); Image.fromarray(sheet).save(f'{ROOT}/public/screen/android.webp', quality=90, alpha_quality=90, method=5); Image.fromarray(b).save(f'{ROOT}/public/screen/android-flow.webp', lossless=True, method=5)
open(f'{ROOT}/src/lab/art/grow/android.ts', 'w').write(f"""/** The film on the big screen: how its pictures lie in public/screen/android.webp, and when each was taken. Made by tools/screen/pack.py. */
export const ANDROID = {{
  across: {ACROSS}, down: {DOWN}, side: {S},
  /** The farthest a point goes from one picture to the next, in parts of the picture. */
  reach: {reach},
  /** Seconds until it starts again. */
  long: {LONG:g},
  times: [{', '.join(f'{t:.3f}' for t in TIMES)}],
}};
"""); print({f: f"{os.path.getsize(f'{ROOT}/public/screen/{f}') / 1e6:.1f} MB" for f in os.listdir(f'{ROOT}/public/screen')})
