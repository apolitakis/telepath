import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { ISLAND_CARS } from '../src/content/island/drive.ts';
import { islandFrom, type IslandAbout, type IslandLists } from '../src/content/island/index.ts';
import { ISLAND_LIFTS } from '../src/content/island/lifts.ts';
import { opened } from '../src/landmarks/pack.ts';
import { facing, OUT } from '../src/sim/lifts.ts';
import { BUTTON, STILL } from '../src/sim/input.ts';
import { Space } from '../src/sim/solid.ts';
import { createWorld, step } from '../src/sim/world.ts';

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

  it('take one up the Empire State Building and down again', () => {
    const [low, up] = ISLAND_LIFTS.find((l) => l.id === 'island-1015862')!.stops.map((s) => s.fronts[0]), [nx, nz] = facing(low.turn);
    const start = { x: low.x + nx * 2, y: low.y, z: low.z + nz * 2, yaw: Math.atan2(nx, nz) };
    const w = createWorld({ boxes: [], doors: [], lifts: ISLAND_LIFTS, start, reach: [-9, -9, 9, 9, 12], ...ISLAND_CARS }, '1');
    const use = (): void => { for (const buttons of [0, BUTTON.use, 0]) step(w, { ...STILL, yaw: w.player.yaw, buttons }); };
    use();
    expect(w.player.y).toBeCloseTo(up.y, 0);
    w.player.yaw += Math.PI;
    use();
    expect(w.player.y).toBeLessThan(1);
  });
});
