import { existsSync, readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { islandFrom, islandTile, islandTilesAll, tileOf, TILE, X0, Z0, type IslandAbout, type IslandLists, type IslandTile } from '../src/content/island/index.ts';
import { islandThrong, islandWalks } from '../src/content/island/walks.ts';
import { opened } from '../src/landmarks/pack.ts';

const FILE = 'public/manhattan/island.ktx2';

function inside(at: readonly number[], x: number, z: number): boolean {
  let odd = false;
  for (let n = 0, m = at.length - 2; n < at.length; m = n, n += 2) if (at[n + 1] > z !== at[m + 1] > z && x < at[n] + ((z - at[n + 1]) / (at[m + 1] - at[n + 1])) * (at[m] - at[n])) odd = !odd;
  return odd;
}
/** Whether a place is in a house or a trunk of a tile. */
function solid(t: IslandTile, x: number, z: number): boolean {
  return t.trees.some((p) => Math.hypot(p.x - x, p.z - z) < Math.max(0.12, Math.min(0.55, p.high * 0.018)))
    || t.houses.some((h) => Math.abs(h.x - x) < 300 && Math.abs(h.z - z) < 300 && h.tiers.some((q) => q.y0 < 2 && inside(q.rings[0].at, x - h.x, z - h.z) && !q.rings.slice(1).some((r) => inside(r.at, x - h.x, z - h.z))));
}

describe.skipIf(!existsSync(FILE))('the sidewalks of the island', () => {
  beforeAll(async () => {
    const raw = readFileSync(FILE);
    const { about, lists } = await opened<IslandAbout>(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) as ArrayBuffer);
    islandFrom(about, lists as IslandLists);
  });

  it('go through no house and no trunk, and hang together', () => {
    const all = islandTilesAll().filter(([i, j]) => islandTile(i, j)!.houses.length > 20);
    const tiles = Array.from({ length: 30 }, (_, k) => all[Math.floor(((k + 0.5) * all.length) / 30)]);
    let links = 0, joined = 0, spots = 0;
    for (const [i, j] of tiles) {
      const w = islandWalks(X0 + (i + 0.5) * TILE, Z0 + (j + 0.5) * TILE), own = (x: number, z: number): boolean => tileOf(x, z)[0] === i && tileOf(x, z)[1] === j;
      const group = w.spots.map((_, n) => n), root = (n: number): number => (group[n] === n ? n : (group[n] = root(group[n])));
      for (const [a, b] of w.links) group[root(a)] = root(b);
      const size = new Map<number, number>();
      w.spots.forEach((p, n) => { if (own(p.x, p.z)) size.set(root(n), (size.get(root(n)) ?? 0) + 1); });
      spots += [...size.values()].reduce((s, v) => s + v, 0);
      joined += Math.max(0, ...size.values());
      for (const [a, b] of w.links) {
        const [p, q] = [w.spots[a], w.spots[b]];
        if (!own((p.x + q.x) / 2, (p.z + q.z) / 2)) continue;
        links++;
        const near = [-1, 0, 1].flatMap((di) => [-1, 0, 1].map((dj) => islandTile(i + di, j + dj))).filter((t) => t !== null);
        const n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / 0.5);
        for (let k = 0; k <= n; k++) {
          const x = p.x + ((q.x - p.x) * k) / n, z = p.z + ((q.z - p.z) * k) / n;
          expect(near.some((t) => solid(t, x, z)), `tile ${i} ${j} at ${x.toFixed(1)} ${z.toFixed(1)}`).toBe(false);
        }
      }
    }
    expect(links).toBeGreaterThan(30 * 60);
    expect(joined / spots).toBeGreaterThan(0.9);
    console.log(`links ${links}, of each tile's spots ${((100 * joined) / spots).toFixed(1)}% hang together`);
  }, 300_000);

  it('are full at Times Square and thin on a side street', () => {
    expect(islandThrong(-503, -1060)).toBe(1);
    expect(islandThrong(262, 2990)).toBe(1);
    expect(islandThrong(440, -2455)).toBeLessThan(0.45);
  });
});
