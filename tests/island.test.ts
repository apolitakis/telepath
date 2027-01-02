import { existsSync, readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { hasTile, islandFrom, islandTile, islandTiles, islandTilesAll, tileOf, type IslandAbout, type IslandLists } from '../src/content/island/index.ts';
import { opened } from '../src/landmarks/pack.ts';

const FILE = 'public/manhattan/island.ktx2';
describe.skipIf(!existsSync(FILE))('the island', () => {
  beforeAll(async () => {
    const raw = readFileSync(FILE);
    const { about, lists } = await opened<IslandAbout>(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) as ArrayBuffer);
    islandFrom(about, lists as IslandLists);
  });
  it('has the Empire State Building where it stands', () => {
    const [i, j] = tileOf(-120, 30);
    const tall = [[i, j], [i - 1, j], [i, j - 1], [i, j + 1]].filter(([a, b]) => hasTile(a, b)).flatMap(([a, b]) => islandTile(a, b)!.houses).find((h) => h.id === 1015862)!;
    expect(tall.top).toBeGreaterThanOrEqual(330);
    expect(Math.hypot(tall.x, tall.z)).toBeLessThan(200);
    expect(tall.year).toBe(1931);
  });
  it('has every house whole', () => {
    let many = 0;
    for (const [i, j] of islandTilesAll()) for (const h of islandTile(i, j)!.houses) {
      many++;
      expect(h.tiers.length).toBeGreaterThan(0);
      for (const t of h.tiers) {
        expect(t.y1 + t.up).toBeGreaterThan(t.y0);
        expect(t.parts.length).toBeGreaterThan(0);
        for (const r of t.rings) expect(r.at.length).toBe(r.looks.length * 2);
      }
    }
    expect(many).toBeGreaterThan(45_000);
  });
  it('gives the same lists for the same place', () => {
    expect(islandTiles(10, 10)[0]).toBe(islandTiles(12, 10)[0]);
  });
});
