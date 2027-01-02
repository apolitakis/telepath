/**
 * Puts two subway entrances at street corners next to each station and writes them to src/content/island/subway.ts.
 *
 *   python3 tools/manhattan/subway.py > out/stations.json && node tools/manhattan/subway.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { hasTile, islandFrom, tileOf, type IslandAbout, type IslandLists } from '../../src/content/island/index.ts';
import { near, standable } from '../../src/content/island/streets.ts';
import { opened } from '../../src/landmarks/pack.ts';

const raw = readFileSync('public/manhattan/island.ktx2');
const { about, lists } = await opened<IslandAbout>(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) as ArrayBuffer);
islandFrom(about, lists as IslandLists);

const stations = JSON.parse(readFileSync('out/stations.json', 'utf8')) as [name: string, x: number, z: number][];
const out: [x: number, z: number, turn: number, name: string][] = [];
for (const [name, x, z] of stations) {
  if (!hasTile(...tileOf(x, z))) continue;
  const tries: { x: number; z: number; turn: number; far: number }[] = [];
  for (const s of near(x, z, 150)) {
    const long = Math.hypot(s.x1 - s.x0, s.z1 - s.z0);
    if (s.path || long < 16) continue;
    const [ux, uz] = [(s.x1 - s.x0) / long, (s.z1 - s.z0) / long];
    // A few steps in from either end, on both sidewalks, with the open end toward the corner.
    for (let d = 8; d <= 26; d += 2) {
      for (const [along, way] of [[d, -1], [long - d, 1]]) {
        if (along < 0 || along > long) continue;
        for (const side of [-1, 1]) {
          const off = s.wide / 2 + 1.7;
          const [px, pz] = [s.x0 + ux * along - uz * off * side, s.z0 + uz * along + ux * off * side];
          tries.push({ x: px, z: pz, turn: Math.round((Math.atan2(ux * way, uz * way) * 180) / Math.PI + 360) % 360, far: Math.hypot(px - x, pz - z) + d });
        }
      }
    }
  }
  const mine: [number, number][] = [];
  for (const p of tries.toSorted((a, b) => a.far - b.far)) {
    if (mine.length === 2 || p.far > 220) break;
    // Not two in one place, nor across from another station's.
    if ([...mine, ...out].some(([a, b]) => Math.hypot(a - p.x, b - p.z) < 18)) continue;
    const t = (p.turn * Math.PI) / 180, [fx, fz] = [Math.sin(t), Math.cos(t)];
    const free = [-1.8, -0.9, 0, 0.9, 1.8, 2.5].every((a) => [-0.8, 0, 0.8].every((b) => standable(p.x + fx * a + fz * b, p.z + fz * a - fx * b)));
    if (!free) continue;
    mine.push([p.x, p.z]);
    out.push([Math.round(p.x * 100) / 100, Math.round(p.z * 100) / 100, p.turn, name]);
  }
}
writeFileSync('src/content/island/subway.ts', `/** Written by tools/manhattan/subway.ts. The stations are real (Overture Maps), the two corners next to each are chosen by rule. x, z, turn, name. */
export const ENTRANCES: readonly (readonly [x: number, z: number, turn: number, name: string])[] = [
${out.map((e) => `  [${e[0]}, ${e[1]}, ${e[2]}, ${JSON.stringify(e[3]).replace(/'/g, "\\\\'").replace(/^"|"$/g, "'")}],`).join('\n')}
];
`);
console.log(`${out.length} entrances for ${stations.length} stations`);
