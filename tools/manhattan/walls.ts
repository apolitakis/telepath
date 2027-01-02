/**
 * Looks for broken houses without drawing any: every wall with free air before it has to be there, outlines run the right way, roofs fill them, and
 * nothing hangs in the air. Half a minute: node tools/manhattan/walls.ts
 */
import { readFileSync } from 'node:fs';
import { islandFrom, islandTile, islandTilesAll, type IslandAbout, type IslandHouse, type IslandLists, type Tier } from '../../src/content/island/index.ts';
import { PERCHES } from '../../src/content/island/landmarks.ts';
import { opened } from '../../src/landmarks/pack.ts';
import { along, Solid, type Storey } from './solid.ts';

const raw = readFileSync('public/manhattan/island.ktx2');
const { about, lists } = await opened<IslandAbout>(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) as ArrayBuffer);
islandFrom(about, lists as IslandLists);

const houses: IslandHouse[] = islandTilesAll().flatMap(([i, j]) => islandTile(i, j)!.houses);
const world = (h: IslandHouse, at: readonly number[]): number[] => at.map((v, k) => v + (k & 1 ? h.z : h.x));
const solid = new Solid(houses.flatMap((h) => (PERCHES.get(h.id)?.cut === 0 ? [] : h.tiers.map((t): Storey => ({ id: h.id, y0: t.y0, y1: t.y1, rings: t.rings.map((r) => world(h, r.at)) })))));
const area = (at: readonly number[]): number => { let a = 0; for (let k = 0; k < at.length; k += 2) { const m = (k + 2) % at.length; a += at[k] * at[m + 1] - at[m] * at[k + 1]; } return a / 2; };

const faults = new Map<string, { id: number; x: number; y: number; z: number; much: number }[]>();
const found = (kind: string, h: IslandHouse, y: number, much: number, x = h.x, z = h.z): void => { const l = faults.get(kind) ?? []; l.push({ id: h.id, x, y, z, much }); faults.set(kind, l); };
function look(h: IslandHouse, t: Tier): void {
  const whole = Math.abs(area(t.rings[0].at)) - t.rings.slice(1).reduce((s, r) => s + Math.abs(area(r.at)), 0), filled = t.parts.reduce((s, p) => s + Math.abs(area(p)), 0);
  if (Math.abs(whole - filled) > Math.max(3, whole * 0.04)) found('roof', h, t.y1, Math.abs(whole - filled));
  t.rings.forEach((r, i) => { if (area(r.at) > 0 !== i > 0) found('turned', h, t.y1, 1); });
  if (t.y1 - t.y0 < 0.05) found('flat', h, t.y1, 1);
  for (const { at, looks } of t.rings) for (let k = 0; k < looks.length; k++) {
    const m = (k + 1) % looks.length, [ax, az, bx, bz] = world(h, [at[k * 2], at[k * 2 + 1], at[m * 2], at[m * 2 + 1]]), l = Math.hypot(bx - ax, bz - az);
    if (l < 0.6) continue;
    const from = Math.max(t.y0, looks[k] > 0 ? looks[k] : t.y0), gone = t.y1 - from < (looks[k] > 0 ? 0.4 : 0.05);
    // What of this wall is not drawn, and has nothing before it.
    const bare = along(ax, az, bx, bz, 0.5).map(([x, z]) => (gone ? t.y1 : from) - Math.max(t.y0, solid.high(x, z, () => true))), open = bare.filter((v) => v > 0.6);
    if (open.length) found('open', h, t.y0, (open.reduce((s, v) => s + v, 0) / bare.length) * l, (ax + bx) / 2, (az + bz) / 2);
    if (t.y0 > 0.5) {
      const under = along(ax, az, bx, bz, -0.5).map(([x, z]) => t.y0 - Math.max(0, ...solid.at(x, z).filter((s) => s.id === h.id && s.y0 < t.y0 - 0.1).map((s) => s.y1))), hangs = under.filter((v) => v > 0.6);
      if (hangs.length > under.length / 4) found('hangs', h, t.y0, (hangs.reduce((s, v) => s + v, 0) / under.length) * l, (ax + bx) / 2, (az + bz) / 2);
    }
  }
}
for (const h of houses) if (!PERCHES.has(h.id)) for (const t of h.tiers) look(h, t);
console.log(`${houses.length} houses`);
for (const [kind, l] of faults) {
  const own = new Map<number, number>();
  for (const f of l) own.set(f.id, (own.get(f.id) ?? 0) + f.much);
  const worst = l.toSorted((a, b) => b.much - a.much).slice(0, 5);
  console.log(`${kind}: ${l.length} in ${own.size} houses, ${[...own.values()].filter((v) => v > 25).length} of them over 25 m2. Worst: ${worst.map((f) => `${f.id} (${f.x.toFixed(0)}, ${f.y.toFixed(0)}, ${f.z.toFixed(0)}) ${f.much.toFixed(0)}`).join('; ')}`);
}
