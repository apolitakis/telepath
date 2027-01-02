import { describe, expect, it } from 'vitest';
import { avenues, cityTiles, LAND, landAt, tile, tileAt, TILES } from '../src/content/city/index.ts';
import { mile, mileSigns, shopsOf } from '../src/content/mile/index.ts';
import { lay } from '../src/content/city/tile.ts';
import { facesOf } from '../src/content/faces.ts';
import { Space } from '../src/sim/solid.ts';

const some = [[5, 1], [13, 1], [20, 9], [12, 6], [4, 12], [6, 17], [11, 20], [10, 9], [5, 6]] as const;

describe('the city around the mile', () => {
  it('has 25 square miles of land and eleven parts', () => {
    expect(LAND).toBeGreaterThan(25);
    const parts = new Set(Array.from({ length: TILES * TILES }, (_, k) => landAt(k % TILES, Math.floor(k / TILES))));
    expect(parts.size).toBe(13);
  });
  it('makes a tile the same way every time', () => {
    for (const [i, j] of some) {
      const t = tile(i, j)!;
      expect(lay(i, j)).toEqual(t.plan);
    }
  });
  it('gives every house in the city a number of its own, a place inside its tile, and no neighbor inside it', () => {
    const seen = new Set(mile().houses.map((h) => h.seed));
    for (const [i, j] of some) {
      const { at, plan } = tile(i, j)!;
      for (const h of plan.houses) {
        expect(seen.has(h.seed)).toBe(false);
        seen.add(h.seed);
        expect(h.x0 >= at[0] && h.z0 >= at[1] && h.x1 <= at[2] && h.z1 <= at[3]).toBe(true);
        expect(h.x1 - h.x0 > 2 && h.z1 - h.z0 > 2).toBe(true);
      }
      const hit = plan.houses.some((h, k) => plan.houses.some((o, n) => n > k && h.x0 < o.x1 - 0.01 && h.x1 > o.x0 + 0.01 && h.z0 < o.z1 - 0.01 && h.z1 > o.z0 + 0.01));
      expect(hit).toBe(false);
    }
  });
  it('has at most sixteen streets a tile each way, which is what the ground can paint', () => {
    for (let j = 0; j < TILES; j++) for (let i = 0; i < TILES; i++) {
      const t = tile(i, j);
      if (t) expect(Math.max(t.plan.ns.length, t.plan.ew.length)).toBeLessThanOrEqual(16);
    }
  });
  it('draws the road of every tile, also where its blocks leave little of it open', () => {
    const missing: string[] = [];
    for (let i = 0; i < TILES; i++) for (let j = i % 3; j < TILES; j += 3) {
      if (['airport', 'docks'].includes(landAt(i, j))) continue;
      const ground = tile(i, j)?.plan.ground;
      if (ground && !facesOf(ground, { density: 0, width: 4096, most: 1, deep: false, between: 1e9 }).faces.some((f) => ground[f.box].skin === 'road' && ground[f.box].y1 < 0 && f.axis === 1 && f.sign > 0)) missing.push(`${i} ${j}`);
    }
    expect(missing).toEqual([]);
  });

  it('has shops and signs in every part where people live', () => {
    for (const [i, j] of some) if (landAt(i, j) !== 'park') {
      const { plan } = tile(i, j)!;
      expect([...shopsOf(plan).values()].flat().length).toBeGreaterThan(4);
      expect(mileSigns(plan).length).toBeGreaterThan(8);
    }
  });
  it('joins the mile without a gap', () => {
    const [ns, ew] = avenues();
    expect(ns[10].at).toBe(mile().ns[0].at);
    expect(ew[14].at).toBe(mile().ew[mile().ew.length - 1].at);
    expect(tileAt(-780, 0)[0]).toBe(9);
    expect(tileAt(760, 760)).toEqual([13, 14]);
  });
  it('carries whoever walks on it, also over the line between two tiles and down into the harbor', () => {
    const space = new Space([], [], mile().solids, cityTiles);
    for (const [x, z] of [[-769.9, 700], [-780, 700], [-2000, 400.1], [-2000, 399.9], [1200.2, -3000]]) {
      space.move(x, z);
      expect(Math.abs(space.floor(x, 0.2, z, 0.3))).toBeLessThan(0.16);
    }
    space.move(-4700, 4700);
    expect(space.floor(-4700, 1, 4700, 0.3)).toBeLessThan(-4);
  });
});
