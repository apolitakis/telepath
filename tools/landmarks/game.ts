/**
 * Puts the landmarks that stand in the game's city into the game's own files: node tools/landmarks/game.ts
 * Run it after a tower was built again, or after `LOTS` has changed. It puts each tower, with its light in coarser steps, and the signs into public/landmarks, with the surfaces they wear at 1024 pixels.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { deflateSync } from 'node:zlib';
import { LOTS } from '../../src/content/mile/lots.ts';
import type { About } from '../../src/landmarks/file.ts';
import { opened, packed, sealed } from '../../src/landmarks/pack.ts';
import { STUFF, SURFACE_NAMES } from '../../src/landmarks/surfaces.ts';
import { thin } from '../../src/landmarks/thin.ts';

const [from, to] = ['art/landmarks', 'public/landmarks'];
rmSync(to, { recursive: true, force: true });
mkdirSync(to, { recursive: true });
const worn = new Set<string>();
for (const { id } of LOTS) {
  const file = readFileSync(`${from}/${id}.ktx2`);
  const { about, lists, strides } = await opened<About>(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
  for (const [name, list] of Object.entries(lists)) {
    const byte = (i: number): number => list[i] & 255;
    if (name.endsWith(' pen')) for (let i = 0; i < list.length; i += 4) worn.add(STUFF[SURFACE_NAMES[byte(i)]].file);
    // Water shows what lies under it.
    if (name.endsWith(' n')) for (let i = 3; i < list.length; i += 4) if (list[i] === 4) worn.add(STUFF.pebbles.file);
  }
  const mark = createHash('sha256').update(file).digest('hex').slice(0, 16);
  writeFileSync(`${to}/${id}.ktx2`, sealed(packed({ ...about, thin: mark }, thin(about, lists, (name) => strides[name])), (b) => deflateSync(b, { level: 9 })));
}
copyFileSync(`${from}/signs.webp`, `${to}/signs.webp`);
const files = [...worn].toSorted();
// AVIF with full color for every texel: a fifth smaller than WebP, and reliefs come out as clean. All of them go up as one file, as numbers like the towers'.
const small = mkdtempSync(`${tmpdir()}/surfaces-`);
execFileSync('python3', ['-c', `
import sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
def one(f):
    for k in 'cn':
        Image.open('${from}/surfaces/' + f + '-' + k + '.webp').convert('RGB').resize((1024, 1024), Image.LANCZOS).save('${small}/' + f + '-' + k + '.avif', quality=60, subsampling='4:4:4', speed=4)
with ThreadPoolExecutor(4) as pool: list(pool.map(one, sys.argv[1:]))
`, ...files]);
const pictures = files.flatMap((f) => ['c', 'n'].map((k) => [`${f}-${k}`, [new Uint8Array(readFileSync(`${small}/${f}-${k}.avif`)), 1]] as const));
writeFileSync(`${to}/surfaces.ktx2`, sealed(packed({}, Object.fromEntries(pictures)), (b) => deflateSync(b, { level: 9 })));
rmSync(small, { recursive: true });
writeFileSync('src/landmarks/worn.json', `${JSON.stringify(files, null, 2)}\n`);
const all = readdirSync(to, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => statSync(`${f.parentPath}/${f.name}`).size);
console.log(`${to}: ${LOTS.length} towers, ${files.length} surfaces, ${all.length} files, ${(all.reduce((a, b) => a + b, 0) / 1e6).toFixed(1)} MB`);
