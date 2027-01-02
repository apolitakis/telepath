import { expect, test } from 'vitest';
import { aboard, carried, climbers, climbs, DISTRICT, DISTRICT_DOORS, DISTRICT_SITUATIONS, farBoxes, HOISTS, KINDS, MILE_AIR, mileComes, mileWalks, RIDERS, struck } from '../src/content/index.ts';
import { climberBoxes, STOREY } from '../src/content/climbers.ts';
import { Space } from '../src/sim/solid.ts';
import { createWorld, step, type Place } from '../src/sim/world.ts';

const all = climbers(), space = new Space(DISTRICT, [], farBoxes());
const CITY: Place = { boxes: DISTRICT, doors: DISTRICT_DOORS, start: { x: 0, y: 0, z: 0, yaw: 0 }, air: MILE_AIR, far: farBoxes(), walks: mileWalks(), reach: [-68, -56, 68, 56, 12], comes: mileComes, aboard, carried, struck, riding: RIDERS, hoists: HOISTS };
const NONE = { moveX: 0, moveY: 0, buttons: 0, yaw: 0, pitch: 0 };

test('cradles and elevators have their way free from the lowest floor to the highest', () => {
  expect(all.filter((c) => c.kind === 'cradle').length).toBeGreaterThan(60);
  expect(all.filter((c) => c.kind === 'glasslift').length).toBeGreaterThan(40);
  const caught: string[] = [];
  for (const c of all) for (let y = c.y0; y <= c.y1 + 0.1; y += 1.8) {
    const [floor] = climberBoxes({ ...c, y0: y, y1: y + STOREY * 2 }, 0).length ? climberBoxes({ ...c, y0: y, y1: y }, 0) : [];
    for (const o of space.around(floor.x0, floor.z0, floor.x1, floor.z1)) if (!o.plan && o.y1 > y + 0.01 && o.y0 < y + 2.6) caught.push(`${c.kind} ${c.seed} at ${y.toFixed(1)}`);
  }
  expect(caught).toEqual([]);
  // Nothing jumps.
  for (const c of all) for (let t = 0; t < 200; t += 0.25) expect(Math.abs(climbs(c, t + 0.25) - climbs(c, t))).toBeLessThan(3);
});

test('they carry you up and down, have people in them near you, and let you go', () => {
  for (const kind of ['cradle', 'glasslift'] as const) {
    const i = all.findIndex((c) => c.kind === kind), c = all[i], w = createWorld(CITY, `walls ${kind}`, { ...DISTRICT_SITUATIONS[0], people: [], passers: 40 }, KINDS);
    const top = kind === 'cradle' ? 0 : 2.75, now = (): number => w.sky + (w.tick - 1) / 60;
    Object.assign(w.player, { x: c.x, y: climbs(c, w.sky) + top + 0.04, z: c.z, grounded: true });
    let [off, low, high] = [0, 1e9, 0];
    for (let n = 0; n < 60 * 70; n++) {
      step(w, NONE as never);
      off = Math.max(off, Math.abs(w.player.y - climbs(c, now()) - top));
      [low, high] = [Math.min(low, w.player.y), Math.max(high, w.player.y)];
    }
    expect({ kind, off: off < 0.2, moved: high - low > 3 }, `${off} ${low} ${high}`).toEqual({ kind, off: true, moved: true });
    const there = w.people.filter((p) => p.rides?.car === i && p.rides.train === -2);
    expect(there.length).toBe(2);
    for (const p of there) expect(Math.abs(p.y - climbs(c, now()))).toBeLessThan(0.3);
  }
});
