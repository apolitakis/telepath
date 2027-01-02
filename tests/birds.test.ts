import { expect, test } from 'vitest';
import { DISTRICT, DISTRICT_DOORS, DISTRICT_SITUATIONS, DISTRICT_START, farBoxes, KINDS, MILE_AIR, roosts } from '../src/content/index.ts';
import { createWorld, step, type Place, type World } from '../src/sim/world.ts';

const place: Place = { boxes: DISTRICT, doors: DISTRICT_DOORS, start: DISTRICT_START, air: MILE_AIR, far: farBoxes(), roosts };
const NONE = { moveX: 0, moveY: 0, buttons: 0, yaw: 0, pitch: 0 };
const all = roosts();
const run = (w: World, n: number, each?: () => void): void => { for (let i = 0; i < n; i++) { step(w, NONE as never); each?.(); w.happened.length = 0; } };
const at = (i: number): World => {
  const w = createWorld(place, `birds ${i}`, { ...DISTRICT_SITUATIONS[0], people: [], passers: 0 } as never, KINDS), r = all[i];
  Object.assign(w.player, { x: r.x + 10, y: r.y, z: r.z });
  run(w, 400, () => Object.assign(w.player, { x: r.x + 10, y: r.y + 0.1, z: r.z, vx: 0, vy: 0, vz: 0 }));
  return w;
};

test('there are flocks near you wherever you go in the square mile', () => {
  expect(all.length).toBeGreaterThan(200);
  let birds = 0;
  for (const i of [0, 2, 9, 40, 90, 150]) birds += at(i).birds.flocks.reduce((n, f) => n + f.birds.length, 0);
  expect(birds).toBeGreaterThan(90);
});

test('they let you walk up, and all take off if you run, stay out of walls, and come back', () => {
  let [tried, walls, back, high] = [0, 0, 0, 0];
  for (const i of [0, 2, 9, 40, 90]) {
    const w = at(i), f = w.birds.flocks.find((o) => Math.hypot(o.roost.x - w.player.x, o.roost.z - w.player.z) < 40);
    if (!f) continue;
    tried++;
    const { x, y, z } = f.roost;
    for (let n = 0; n < 200; n++) run(w, 1, () => Object.assign(w.player, { x: x + 9 - n * 0.02, y: y + 0.1, z, vx: -1.2, vy: 0, vz: 0 }));
    expect(f.up).toBe(0);
    let told = 0;
    run(w, 1, () => undefined);
    Object.assign(w.player, { x: x + 4, y: y + 0.1, z, vx: -6, vz: 0 });
    for (let n = 0; n < 5; n++) { step(w, NONE as never); told += w.happened.filter((h) => h.what === 'flock').length; w.happened.length = 0; Object.assign(w.player, { x: x + 4, z, vx: -6 }); }
    expect([f.up > 0, told]).toEqual([true, 1]);
    run(w, 60 * 22, () => {
      Object.assign(w.player, { x: x + 20, y: y + 0.1, z, vx: 0, vy: 0, vz: 0 });
      for (const b of f.birds) {
        high = Math.max(high, b.y - y);
        if (b.flies && f.up > 60 && !w.space.fits(b.x, b.y, b.z, 0.05, 0.1)) walls++;
      }
    });
    // Some sit on what stands there.
    if (f.birds.every((b) => !b.flies && Math.abs(b.y - y) < 12 && Math.hypot(b.x - x, b.z - z) < 9)) back++;
  }
  expect({ tried: tried > 2, walls: walls < 60, back: back >= tried - 1, high: high > 10 }, JSON.stringify({ tried, walls, back, high })).toEqual({ tried: true, walls: true, back: true, high: true });
});
