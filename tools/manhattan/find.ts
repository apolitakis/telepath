/**
 * Where houses with a front of New York stand, and a place on the street to look at one from.
 *   node tools/manhattan/find.ts                 how many houses wear each front, with the makes of those that have none
 *   node tools/manhattan/find.ts tenement 6      six of them in different parts of the island, ready for tools/eye.ts "map=manhattan&mute"
 */
import { readFileSync } from 'node:fs';
import { islandFrom, islandTile, islandTilesAll, type IslandAbout, type IslandLists } from '../../src/content/island/index.ts';
import { opened } from '../../src/landmarks/pack.ts';
import { chosen, sidesOf } from '../../src/render/island/house.ts';

const raw = readFileSync('public/manhattan/island.ktx2');
const { about, lists } = await opened<IslandAbout>(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) as ArrayBuffer);
islandFrom(about, lists as IslandLists);
const [want, many = '6'] = process.argv.slice(2);
const count = new Map<string, number>(), spots: string[][] = [];
for (const [i, j] of islandTilesAll()) {
  const here: string[] = [];
  for (const h of islandTile(i, j)!.houses) {
    const name = chosen(h) ?? `(${h.make})`;
    count.set(name, (count.get(name) ?? 0) + 1);
    if (name !== want || h.tiers.length > 6) continue;
    const side = sidesOf(h, h.tiers.reduce((a, b) => (a.y0 <= b.y0 ? a : b))).filter((s) => s.toward === 0).map((s) => ({ s, l: Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) })).toSorted((a, b) => b.l - a.l)[0];
    if (!side || side.l < 4) continue;
    const { s: { a, b }, l } = side, [nx, nz] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], off = Math.min(15, Math.max(11, h.top * 0.8));
    // Across the street, a few steps to the side, so that the front shows its depth.
    const [x, z] = [h.x + (a[0] + b[0]) / 2 + nx * off + (nz * off) / 3, h.z + (a[1] + b[1]) / 2 + nz * off - (nx * off) / 3];
    const yaw = (Math.atan2(nx * off + (nz * off) / 3, nz * off - (nx * off) / 3) * 180) / Math.PI;
    here.push(`${want}-${i}-${j}=${x.toFixed(1)},1.7,${z.toFixed(1)},${yaw.toFixed(0)},${Math.round((Math.atan2(h.top * 0.45, off) * 180) / Math.PI)}   year ${h.year}, ${Math.round(h.top)} m, class ${h.kind}${h.fronts.length ? ', shops' : ''}`);
  }
  if (here.length) spots.push(here);
}
if (!want) for (const [k, v] of [...count].toSorted((a, b) => b[1] - a[1])) console.log(String(v).padStart(6), k);
// The parts of the island that have the most of it.
else for (const list of spots.toSorted((a, b) => b.length - a.length).filter((_, k) => k % 3 === 0).slice(0, Number(many))) console.log(list[Math.floor(list.length / 2)]);
