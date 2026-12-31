import { describe, expect, it } from 'vitest';
import { BLOCK, DOORS } from '../src/content/index.ts';
import { LOOKS } from '../src/content/looks.ts';
import { dressOf } from '../src/render/dress/index.ts';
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
