import { describe, expect, it } from 'vitest';
import { BLOCK, DOORS } from '../src/content/index.ts';
import { AREAS } from '../src/content/areas.ts';
import { LOOKS } from '../src/content/looks.ts';
import { SHINES } from '../src/content/night.ts';
import { dressOf } from '../src/render/dress/index.ts';
import { ARMS } from '../src/render/dress/night.ts';
import { MATS, THIN } from '../src/render/dress/shape.ts';
import { Space } from '../src/sim/solid.ts';

const space = new Space(BLOCK, DOORS);

/** Hard things a look puts where somebody could walk through them, as places rounded to a meter. */
function inTheWay(id: string): Map<string, number> {
  const s = dressOf(id);
  const found = new Map<string, number>();
  for (let i = 0; i < s.mat.length; i++) {
    if (THIN.has(MATS[s.mat[i]]) || MATS[s.mat[i]] === 'cable') continue;
    const [x, y, z] = [s.position[i * 3], s.position[i * 3 + 1], s.position[i * 3 + 2]];
    // The thing in the fountain takes up its whole foot.
    if (Math.hypot(x - 1.5, z - 7.9) < 1.4) continue;
    if (Math.abs(x) > 29.5 || z < -29.5 || z > 22 || y > 13) continue;
    const floor = space.floor(x, y, z, 0.05);
    // Knee to forehead, with a person's middle right here.
    if (y - floor < 0.6 || y - floor > 1.7 || !space.fits(x, floor, z, 0.28, 1.75)) continue;
    // Whoever climbs on a table indoors stands among the dishes.
    const under = floor - (floor > 4 ? 4.2 : 0);
    if (under > 0.4 && under < 1.3 && !space.fits(x, floor, z, 0.05, 6)) continue;
    // Balancing on a wall or a market roof is allowed to be a bit untidy.
    const wide = [[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].every(([a, b]) => Math.abs(space.floor(x + a, floor + 0.1, z + b, 0.05) - floor) < 0.35);
    if (!wide || Math.abs(floor - 2.62) < 0.01) continue;
    const key = `${Math.round(x)}, ${floor.toFixed(1)}, ${Math.round(z)}`;
    found.set(key, (found.get(key) ?? 0) + 1);
  }
  return found;
}

describe.each(LOOKS.map((l) => l.id))('the look %s', (id) => {
  it('hangs nothing hard where people walk', () => {
    expect([...inTheWay(id)]).toEqual([]);
  });

  it('is the same every time, or its baked light would not fit', () => {
    const [a, b] = [dressOf(id), dressOf(id)];
    expect(a.mat.length).toBe(b.mat.length);
    expect(a.position).toEqual(b.position);
    expect(a.position.every(Number.isFinite)).toBe(true);
  });
});

describe('things hang on something', () => {
  // A cooler over a shop without a house behind it, or a lamp without its arm, floats. It shows from the roofs, not from the street.
  it.each(AREAS.map((a) => a.id))('the coolers of %s', (id) => {
    const { boxes } = AREAS.find((a) => a.id === id)!;
    const solid = boxes.filter((b) => !b.soft);
    const inside = ([x, y, z]: number[], more = 0): boolean => solid.some((b) => x > b.x0 && x < b.x1 && y > b.y0 - more && y < b.y1 + more && z > b.z0 && z < b.z1);
    const floating = dressOf(id === 'plaza' ? 'night' : id).things.filter((t) => t.file === 'cooler').flatMap(({ at }) => {
      const p = (x: number, y: number, z: number): number[] => [0, 1, 2].map((r) => at[r * 4] * x + at[r * 4 + 1] * y + at[r * 4 + 2] * z + at[r * 4 + 3]);
      const held = [[0.15, 0.1], [0.7, 0.1], [0.15, 0.55], [0.7, 0.55]].filter(([x, y]) => inside(p(x, y, -0.12))).length >= 2;
      // Or it stands on a roof, with or without brackets under it.
      return held || [-0.06, -0.33].some((y) => inside(p(0.43, y, 0.15), 0.1)) ? [] : [p(0.43, 0.3, 0).map((v) => v.toFixed(1)).join(', ')];
    });
    expect(floating).toEqual([]);
  });
  // The two at 6.85 are the heads of the posts by the canal.
  it('the street lamps of the plaza', () => {
    const lamps = SHINES.filter((h) => h.kind === 'lamp' && h.way === 'down' && !h.own && h.at[1] > 3 && h.at[1] !== 6.85 && h.at[2] < 23);
    expect(lamps.filter((h) => !ARMS.some(([at]) => at.every((v, i) => v === h.at[i]))).map((h) => h.at)).toEqual([]);
    const solid = BLOCK.filter((b) => !b.soft);
    expect(ARMS.filter(([, [x, y, z]]) => !solid.some((b) => x > b.x0 - 0.1 && x < b.x1 + 0.1 && y > b.y0 - 0.1 && y < b.y1 + 0.1 && z > b.z0 - 0.1 && z < b.z1 + 0.1))).toEqual([]);
  });
});
