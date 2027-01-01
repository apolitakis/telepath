import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DISTRICT, DISTRICT_DOORS } from '../src/content/district.ts';
import { DISTRICT_SITUATIONS, DISTRICT_STANDS } from '../src/content/district-people.ts';
import { CROSSING } from '../src/content/district-city.ts';
import { facesOf } from '../src/content/faces.ts';
import { dressOf } from '../src/render/dress/index.ts';
import { MATS, THIN } from '../src/render/dress/shape.ts';
import { Space } from '../src/sim/solid.ts';

const space = new Space(DISTRICT, DISTRICT_DOORS);

describe('what hangs in the crossing', () => {
  const s = dressOf('crossing');
  it('has nothing hard where people walk', () => {
    const found = new Map<string, number>();
    for (let i = 0; i < s.mat.length; i++) {
      if (THIN.has(MATS[s.mat[i]]) || MATS[s.mat[i]] === 'cable') continue;
      const [x, y, z] = [s.position[i * 3], s.position[i * 3 + 1], s.position[i * 3 + 2]];
      if (Math.abs(x) > 67.5 || Math.abs(z) > 55.5 || y > 13) continue;
      const floor = space.floor(x, y, z, 0.05);
      // Knee to forehead, with a person's middle right here.
      if (y - floor < 0.6 || y - floor > 1.7 || !space.fits(x, floor, z, 0.28, 1.75)) continue;
      // Balancing on a wall or a car is allowed to be a bit untidy.
      const wide = [[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].every(([a, b]) => Math.abs(space.floor(x + a, floor + 0.1, z + b, 0.05) - floor) < 0.35);
      if (!wide) continue;
      const key = `${Math.round(x)}, ${floor.toFixed(1)}, ${Math.round(z)} ${MATS[s.mat[i]]}`;
      found.set(key, (found.get(key) ?? 0) + 1);
    }
    // The end of a handle or a bracket is no wall.
    expect([...found].filter(([, n]) => n > 24)).toEqual([]);
  });

  it('is the same every time, or its baked light would not fit', () => {
    const b = dressOf('crossing');
    expect(s.mat.length).toBe(b.mat.length);
    expect(s.position).toEqual(b.position);
    expect(s.position.every(Number.isFinite)).toBe(true);
  });

  it('has light that was baked for it. If not, run npm run bake -- crossing', () => {
    const size = (file: string): number[] => {
      const head = readFileSync(`public/light/${file}.ktx2`);
      return [head.readUInt32LE(20), head.readUInt32LE(24)];
    };
    expect(size('crossing-dress')).toEqual([1024, Math.ceil(s.mat.length / 1024)]);
    expect(size('crossing')).toEqual([CROSSING.sheet.width, facesOf(CROSSING.boxes, CROSSING.sheet).height]);
  });
});

describe('who is about in the crossing', () => {
  it.each(DISTRICT_SITUATIONS)('$id: everybody and every turn of their way stands free', ({ people }) => {
    const stuck = people.filter((p) => p.kind !== 'drone').flatMap((p) => [p.at, ...(p.route ?? [])]).filter(([x, y, z]) => !space.fits(x, y + 0.02, z, 0.28, 1.75) || Math.abs(space.floor(x, y + 0.3, z, 0.1) - y) > 0.16);
    expect(stuck).toEqual([]);
  });
  it('puts every stand where it can be reached', () => {
    expect(DISTRICT_STANDS.filter((p) => !space.fits(p.x, p.y + 0.02, p.z, 0.3, 1.75))).toEqual([]);
  });
});
