"""Puts the eight pictures that look.ts took side by side: docs/night/forge.jpg."""
from PIL import Image

NAMES = ('street', 'up', 'bar', 'guard', 'face', 'wall', 'ground', 'lobby')
W, H = 960, 540
sheet = Image.new('RGB', (W * 2, H * 4))
for k, n in enumerate(NAMES):
    sheet.paste(Image.open(f'out/forge/look/{n}.png').convert('RGB').resize((W, H), Image.LANCZOS), (k % 2 * W, k // 2 * H))
sheet.save('docs/night/forge.jpg', quality=84)
