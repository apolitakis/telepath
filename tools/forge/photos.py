"""Finds photos of the real thing to compare with, on Wikimedia Commons. They stay in out/forge/photos and never enter the game.

    python3 tools/forge/photos.py "noodle shop night Hong Kong" 4
"""
import io
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request
from PIL import Image

OUT = 'out/forge/photos'


def get(url):
    for wait in (0, 5, 15, 30):
        time.sleep(wait)
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'reference-photo-lookup/1.0'}), timeout=30).read()
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
    raise SystemExit('Commons is busy, try later')


def find(words, count):
    q = urllib.parse.urlencode(dict(action='query', generator='search', gsrsearch=f'{words} filetype:bitmap', gsrnamespace=6, gsrlimit=count, prop='imageinfo', iiprop='url|extmetadata|size', format='json'))
    pages = json.loads(get(f'https://commons.wikimedia.org/w/api.php?{q}')).get('query', {}).get('pages', {})
    os.makedirs(OUT, exist_ok=True)
    slug = re.sub(r'\W+', '-', words.lower())
    for k, p in enumerate(sorted(pages.values(), key=lambda p: p['index'])):
        i = p['imageinfo'][0]
        name = f'{OUT}/{slug}-{k}.jpg'
        if i['size'] > 25e6:
            continue
        im = Image.open(io.BytesIO(get(i['url']))).convert('RGB')
        im.thumbnail((1200, 1200))
        im.save(name, quality=88)
        print(name, '|', p['title'], '|', i['extmetadata'].get('LicenseShortName', {}).get('value'))
        time.sleep(1)


find(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 3)
