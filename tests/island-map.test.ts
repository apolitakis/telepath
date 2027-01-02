import { existsSync, readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { CELL, islandChart, islandFrom, islandTiles, X0, Z0, type IslandAbout, type IslandLists } from '../src/content/island/index.ts';
import { districtAt, ISLAND_PLACES } from '../src/content/island/places.ts';
import { arrival, cornerAt, signName } from '../src/content/island/streets.ts';
import { opened } from '../src/landmarks/pack.ts';

const FILE = 'public/manhattan/island.ktx2';
const ground = (x: number, z: number): number => {
  const { cells, wide } = islandChart();
  return cells[Math.floor((z - Z0) / CELL) * wide + Math.floor((x - X0) / CELL)];
};

it('writes street names as the signs do', () => {
  expect(['W   43 ST', '5 AVE', 'AVE C', 'AVE OF THE AMERICAS', 'ST NICHOLAS AVE', 'BROADWAY'].map(signName)).toEqual(['W 43 St', '5 Av', 'Av C', '6 Av', 'St Nicholas Av', 'Broadway']);
});

describe.skipIf(!existsSync(FILE))('the map of the island', () => {
  beforeAll(async () => {
    const raw = readFileSync(FILE);
    const { about, lists } = await opened<IslandAbout>(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) as ArrayBuffer);
    islandFrom(about, lists as IslandLists);
  });
  it('has its places on land, and its rivers on water', () => {
    for (const p of ISLAND_PLACES) {
      if (p.kind === 'water') expect(ground(p.x, p.z), p.name).toBe(0);
      else expect(ground(p.x, p.z), p.name).toBeGreaterThan(0);
    }
  });
  it('arrives on free ground at every place, with no house around', () => {
    for (const p of ISLAND_PLACES.filter((q) => q.kind !== 'water')) {
      const at = arrival(p.x, p.z)!;
      expect(at, p.name).not.toBeNull();
      expect(Math.hypot(at.x - p.x, at.z - p.z), p.name).toBeLessThan(200);
      const boxes = islandTiles(at.x, at.z).flat().filter((b) => at.x > b.x0 && at.x < b.x1 && at.z > b.z0 && at.z < b.z1);
      // Walls of houses are cut into parts, whose own outlines count.
      const within = (plan: readonly number[]): boolean => {
        let odd = false;
        for (let n = 0, m = plan.length - 2; n < plan.length; m = n, n += 2) if (plan[n + 1] > at.z !== plan[m + 1] > at.z && at.x < plan[n] + ((at.z - plan[n + 1]) / (plan[m + 1] - plan[n + 1])) * (plan[m] - plan[n])) odd = !odd;
        return odd;
      };
      const solid = boxes.filter((b) => !b.plan || within(b.plan));
      expect(solid.filter((b) => b.y1 > 0.5 && b.y0 < 1.8), p.name).toEqual([]);
      expect(Math.max(...solid.map((b) => b.y1)), p.name).toBeGreaterThan(-1);
    }
  }, 60_000);
  it('says the corner and the neighborhood', () => {
    expect(cornerAt(-451, -700)).toBe('Broadway & W 42 St');
    expect(districtAt(250, 2829)).toBe('SoHo');
  });
});
