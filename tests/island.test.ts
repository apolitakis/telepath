import { existsSync, readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { hasTile, islandFrom, islandTile, islandTiles, islandTilesAll, tileOf, type IslandAbout, type IslandLists } from '../src/content/island/index.ts';
import { shores } from '../src/content/island/shores.ts';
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
  it('has about the trees of Central Park, and trunks in the way', () => {
    let many = 0;
    for (const [i, j] of islandTilesAll()) for (const t of islandTile(i, j)!.trees) {
      // The park's outline, roughly, in the game's frame.
      if (t.x > -760 && t.x < 70 && t.z > -6180 && t.z < -2080) many++;
      expect(t.high).toBeGreaterThanOrEqual(3);
      expect(t.high).toBeLessThanOrEqual(45);
    }
    expect(many).toBeGreaterThan(14_000);
    expect(many).toBeLessThan(24_000);
    const [i, j] = tileOf(-200, -2700), tree = islandTile(i, j)!.trees[0];
    expect(islandTiles(tree.x, tree.z).some((l) => l.some((b) => b.x0 < tree.x && b.x1 > tree.x && b.z0 < tree.z && b.z1 > tree.z && b.y1 > 1))).toBe(true);
  });
  it('has the far shores, flat to walk on and full of houses', () => {
    const { boxes, pieces } = shores();
    expect(boxes.length).toBeGreaterThan(40_000);
    expect(boxes.length).toBeLessThan(70_000);
    expect(pieces.length).toBeGreaterThan(5000);
    const b = boxes[0];
    expect(islandTiles(b.x, b.z).some((l) => l.some((s) => s.x0 < b.x && s.x1 > b.x && s.z0 < b.z && s.z1 > b.z && s.y1 > b.base + 2))).toBe(true);
  });
  it('gives the same lists for the same place', () => {
    expect(islandTiles(10, 10)[0]).toBe(islandTiles(12, 10)[0]);
  });
});
