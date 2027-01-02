/**
 * Puts the landmarks that stand in the game's city into the game's own files: node tools/landmarks/game.ts
 * Run it after a tower was built again, or after `LOTS` has changed. It puts each tower, with its light in coarser steps, into public/landmarks, and the signs and the surfaces they wear at 1024 pixels in one file.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { constants, deflateSync, zstdCompress } from 'node:zlib';
import { DEEP, LOTS, OUTER } from '../../src/content/mile/lots.ts';
import type { About } from '../../src/landmarks/file.ts';
import { around, opened, packed, sealed } from '../../src/landmarks/pack.ts';
import { STUFF, SURFACE_NAMES } from '../../src/landmarks/surfaces.ts';
import { thin } from '../../src/landmarks/thin.ts';

const [from, to] = ['art/landmarks', 'public/landmarks'];
rmSync(to, { recursive: true, force: true });
mkdirSync(to, { recursive: true });
const worn = new Set<string>();
const smaller = promisify(zstdCompress);
await Promise.all([...LOTS, ...OUTER, ...DEEP].map(async ({ id }) => {
  const file = readFileSync(`${from}/${id}.ktx2`);
  const { about, lists, strides } = await opened<About>(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
  for (const [name, list] of Object.entries(lists)) {
    const byte = (i: number): number => list[i] & 255;
    if (name.endsWith(' pen')) for (let i = 0; i < list.length; i += 4) worn.add(STUFF[SURFACE_NAMES[byte(i)]].file);
    // Water shows what lies under it.
    if (name.endsWith(' n')) for (let i = 3; i < list.length; i += 4) if (list[i] === 4) worn.add(STUFF.pebbles.file);
  }
  const mark = createHash('sha256').update(file).digest('hex').slice(0, 16);
  const raw = packed({ ...about, thin: mark }, thin(about, lists, (name) => strides[name]));
  writeFileSync(`${to}/${id}.ktx2`, around(raw, await smaller(raw, { params: { [constants.ZSTD_c_compressionLevel]: 22 } }), 'zstd'));
}));
const files = [...worn].toSorted();
// The night city wears some of them too, as the same pictures, so those aren't sent twice.
const own = files.filter((f) => !existsSync(`public/night/${f}.glb`));
// AVIF with full color for every texel: a fifth smaller than WebP, and reliefs come out as clean. All of them go up as one file, as numbers like the towers'.
// They are kept in out/, since making them takes a minute.
const small = 'out/landmarks/avif';
mkdirSync(small, { recursive: true });
execFileSync('python3', ['-c', `
import os, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
# Earth and grass under plants and the relief of pebbles under water.
HALF = {'brown_mud_leaves_01-c': 512, 'brown_mud_leaves_01-n': 512, 'clean_pebbles-n': 512, 'leafy_grass-n': 512, 'leafy_grass-c': 768}
def one(job):
    name, to, side, quality = job
    out = '${small}/' + to + '.avif'
    if os.path.exists(out) and os.path.getmtime(out) > os.path.getmtime('${from}/' + name + '.webp'): return
    p = Image.open('${from}/' + name + '.webp').convert('RGB')
    (p if p.width == side else p.resize((side, side), Image.LANCZOS)).save(out, quality=quality, subsampling='4:4:4', speed=4)
with ThreadPoolExecutor(4) as pool: list(pool.map(one, [('signs', 'signs', 4096, 70)] + [('surfaces/' + f + '-' + k, f + '-' + k, HALF.get(f + '-' + k, 1024), 60) for f in sys.argv[1:] for k in 'cn']))
`, ...own]);
const pictures = own.flatMap((f) => ['c', 'n'].map((k) => [`${f}-${k}`, [new Uint8Array(readFileSync(`${small}/${f}-${k}.avif`)), 1]] as const));
writeFileSync(`${to}/surfaces.ktx2`, sealed(packed({}, { ...Object.fromEntries(pictures), signs: [new Uint8Array(readFileSync(`${small}/signs.avif`)), 1] }), (b) => deflateSync(b, { level: 9 })));
writeFileSync('src/landmarks/worn.json', `${JSON.stringify(files, null, 2)}\n`);
const all = readdirSync(to, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => statSync(`${f.parentPath}/${f.name}`).size);
console.log(`${to}: ${LOTS.length + OUTER.length + DEEP.length} towers, ${own.length} of ${files.length} surfaces, ${all.length} files, ${(all.reduce((a, b) => a + b, 0) / 1e6).toFixed(1)} MB`);
