/**
 * Puts the landmarks that stand in the game's city into the game's own files: node tools/landmarks/game.ts
 * Run it after a tower was built again, or after `LOTS` has changed. It copies each tower and the signs to public/landmarks, with the surfaces they wear at 1024 pixels.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { LOTS } from '../../src/content/mile/lots.ts';
import type { About } from '../../src/landmarks/file.ts';
import { opened } from '../../src/landmarks/pack.ts';
import { STUFF, SURFACE_NAMES } from '../../src/landmarks/surfaces.ts';

const [from, to] = ['art/landmarks', 'public/landmarks'];
rmSync(to, { recursive: true, force: true });
mkdirSync(`${to}/surfaces`, { recursive: true });
const worn = new Set<string>();
for (const { id } of LOTS) {
  const file = readFileSync(`${from}/${id}.ktx2`);
  const { lists } = await opened<About>(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
  for (const [name, list] of Object.entries(lists)) {
    const byte = (i: number): number => list[i] & 255;
    if (name.endsWith(' pen')) for (let i = 0; i < list.length; i += 4) worn.add(STUFF[SURFACE_NAMES[byte(i)]].file);
    // Water shows what lies under it.
    if (name.endsWith(' n')) for (let i = 3; i < list.length; i += 4) if (list[i] === 4) worn.add(STUFF.pebbles.file);
  }
  copyFileSync(`${from}/${id}.ktx2`, `${to}/${id}.ktx2`);
}
copyFileSync(`${from}/signs.webp`, `${to}/signs.webp`);
const files = [...worn].toSorted();
execFileSync('python3', ['-c', `
import sys
from PIL import Image
for f in sys.argv[1:]:
    Image.open('${from}/surfaces/' + f + '-c.webp').convert('RGB').resize((1024, 1024), Image.LANCZOS).save('${to}/surfaces/' + f + '-c.webp', quality=80, method=6)
    Image.open('${from}/surfaces/' + f + '-n.webp').convert('RGB').save('${to}/surfaces/' + f + '-n.webp', quality=82, method=6)
`, ...files]);
writeFileSync('src/landmarks/worn.json', `${JSON.stringify(files, null, 2)}\n`);
const all = readdirSync(to, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => statSync(`${f.parentPath}/${f.name}`).size);
console.log(`${to}: ${LOTS.length} towers, ${files.length} surfaces, ${all.length} files, ${(all.reduce((a, b) => a + b, 0) / 1e6).toFixed(1)} MB`);
