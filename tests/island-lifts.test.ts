import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { ISLAND_CARS } from '../src/content/island/drive.ts';
import { islandFrom, type IslandAbout, type IslandLists } from '../src/content/island/index.ts';
import { ISLAND_LIFTS } from '../src/content/island/lifts.ts';
import { opened } from '../src/landmarks/pack.ts';
import { facing, OUT } from '../src/sim/lifts.ts';
import { Space } from '../src/sim/solid.ts';

const [R, H] = [0.35, 1.75];

describe('the elevators of Manhattan', () => {
  beforeAll(async () => {
    const raw = readFileSync('public/manhattan/island.ktx2');
    const { about, lists } = await opened<IslandAbout>(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) as ArrayBuffer);
    islandFrom(about, lists as IslandLists);
  });

  it('let one out at the street and on the roof, and have a wall behind their doors', { timeout: 60_000 }, () => {
    const space = new Space([], [], [], ISLAND_CARS.tiles);
    expect(ISLAND_LIFTS.length).toBeGreaterThan(200);
    for (const { id, stops } of ISLAND_LIFTS) for (const { name, fronts: [f] } of stops) {
      const [nx, nz] = facing(f.turn), [x, z] = [f.x + nx * OUT, f.z + nz * OUT];
      space.move(x, z);
      const y = space.floor(x, f.y + 0.4, z, R);
      expect(Math.abs(y - f.y), `the floor before ${id}, ${name}`).toBeLessThan(0.4);
      expect(space.fits(x, y + 0.01, z, R, H), `room before ${id}, ${name}`).toBe(true);
      expect(Math.abs((space.ray(x, f.y + 1.2, z, -nx, 0, -nz, 3)?.t ?? 9) - OUT), `the wall of ${id}, ${name}`).toBeLessThan(0.15);
    }
  });
});
