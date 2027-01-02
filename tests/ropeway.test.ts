import { expect, test } from 'vitest';
import { aboard, carried, DISTRICT, DISTRICT_DOORS, DISTRICT_SITUATIONS, farBoxes, HOISTS, KINDS, MILE_AIR, mileComes, mileWalks, RIDERS, struck } from '../src/content/index.ts';
import { mileLanes } from '../src/content/mile/index.ts';
import { CABIN, cabAt, cabBoxes, CABINS, GAUGE, HANG, LONG, MASTS, ROPE, ropewayBoxes, ROUND, STAND, stairsIn, STATIONS, TREAD, WAY, WEST, EAST } from '../src/content/ropeway.ts';
import { Space } from '../src/sim/solid.ts';
import { createWorld, step, type Place } from '../src/sim/world.ts';

const far = farBoxes(), own = new Set(ropewayBoxes()), others = new Space(DISTRICT, [], far.filter((b) => !own.has(b)));
const CITY: Place = { boxes: DISTRICT, doors: DISTRICT_DOORS, start: { x: 0, y: 0, z: 0, yaw: 0 }, air: MILE_AIR, far, walks: mileWalks(), reach: [-68, -56, 68, 56, 12], comes: mileComes, aboard, carried, struck, riding: RIDERS, hoists: HOISTS };
const NONE = { moveX: 0, moveY: 0, buttons: 0, yaw: 0, pitch: 0 };

test('a cabin goes around with nothing in its way, as evenly as it should, and no car flies through it', () => {
  const caught = new Set<string>(), lanes = mileLanes();
  let last = cabAt(0, 0);
  for (let t = 0; t < ROUND; t += 0.1) {
    const c = cabAt(0, t), r = CABIN.long + 0.2;
    expect(Math.hypot(c.x - last.x, c.z - last.z), `at ${t.toFixed(1)}`).toBeLessThan(0.75);
    expect(Math.abs(c.y - last.y)).toBeLessThan(0.45);
    last = c;
    for (const o of others.around(c.x - r, c.z - r, c.x + r, c.z + r)) if (o.y1 > c.y - 0.4 && o.y0 < c.y + HANG + 0.5) caught.add(`${c.s.toFixed(0)}: ${o.skin} ${[o.x0, o.y0, o.z0, o.x1, o.y1, o.z1].map((v) => v.toFixed(0)).join(',')} floor ${c.y.toFixed(0)}`);
    for (const o of own) if (o.x1 > c.x - 1 && o.x0 < c.x + 1 && o.z1 > c.z - 1 && o.z0 < c.z + 1 && o.y1 > c.y + 0.05 && o.y0 < c.y + 2.4) caught.add(`own at ${c.s.toFixed(0)}: ${o.y0.toFixed(1)} to ${o.y1.toFixed(1)}, floor ${c.y.toFixed(1)}`);
    for (const l of lanes) if ((Math.abs(l.way) === 90 ? Math.abs(c.z - l.at[2]) : Math.abs(c.x - l.at[0])) < 3.5 && l.at[1] + 2 > c.y - 0.2 && l.at[1] - 1 < c.y + HANG) caught.add(`car at ${c.s.toFixed(0)}: ${l.at[1].toFixed(0)}, floor ${c.y.toFixed(0)}`);
  }
  expect([...caught]).toEqual([]);
  // Nobody runs into the one ahead.
  for (let t = 0; t < ROUND / CABINS; t += 0.5) for (let i = 0; i < CABINS; i++) { const [a, b] = [cabAt(i, t), cabAt((i + 1) % CABINS, t)]; expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeGreaterThan(4.5); }
});

test('stations and masts stand in nothing but the roof or the ground below', () => {
  const caught = new Set<string>();
  for (const b of own) for (const o of others.around(b.x0, b.z0, b.x1, b.z1)) if (o.y1 > b.y0 + 0.35 && o.y0 < b.y1 - 0.05) caught.add(`${[b.x0, b.y0, b.z0, b.y1].map((v) => v.toFixed(0)).join(',')}: ${o.skin} ${[o.x0, o.y0, o.z0, o.x1, o.y1, o.z1].map((v) => v.toFixed(0)).join(',')}`);
  expect([...caught].slice(0, 20)).toEqual([]);
  for (const { s, foot } of MASTS) { const [x, z] = [WEST.x + WAY[0] * s, WEST.z + WAY[1] * s]; expect(others.around(x - 0.1, z - 0.1, x + 0.1, z + 0.1).filter((o) => o.y1 < foot + 1).reduce((m, o) => Math.max(m, o.y1), 0), `mast at ${s}`).toBeCloseTo(foot, 0); }
});

test('whoever steps in is taken from the sports field to the roof, and somebody sits there already', () => {
  const w = createWorld(CITY, 'ropeway', { ...DISTRICT_SITUATIONS[0], people: [], passers: 40 }, KINDS), now = (): number => w.sky + (w.tick - 1) / 60;
  // When the first cabin creeps past the platform in the east.
  let t = 0;
  while (!(cabAt(0, t).s > LONG - 3 && !cabAt(0, t).back && cabAt(0, t).speed < 1)) t += 0.25;
  w.tick = Math.ceil((t + ROUND - w.sky) * 60);
  const c = cabAt(0, now());
  Object.assign(w.player, { x: c.x, y: c.y + 0.02, z: c.z, grounded: true });
  let off = 0, sat = 0;
  for (let n = 0; n < 60 * (ROUND / 2); n++) {
    step(w, NONE as never);
    const at = cabAt(0, now());
    off = Math.max(off, Math.hypot(w.player.x - at.x, w.player.y - at.y, w.player.z - at.z));
    sat = Math.max(sat, w.people.filter((p) => p.rides && p.rides.car >= ROPE).length);
  }
  expect({ off: off < 0.6, high: w.player.y > WEST.floor - 1, sat: sat > 2 }, `${off} ${w.player.y} ${sat}`).toEqual({ off: true, high: true, sat: true });
});

test('stairs lead up to both platforms, and one can walk from them to a cabin', () => {
  for (const { at, flip } of STATIONS) {
    const [ux, uz] = [WAY[0] * flip, WAY[1] * flip], flat = new Space(DISTRICT, [], far), b = (STAND.stair[0] + STAND.stair[1]) / 2;
    let y: number = at.roof;
    for (let a = STAND.from - stairsIn(at) * TREAD - 0.7; a < 2; a += 0.15) {
      const [x, z] = [at.x + ux * a - uz * b, at.z + uz * a + ux * b], under = flat.around(x - 0.15, z - 0.15, x + 0.15, z + 0.15);
      const floor = under.filter((o) => o.y1 < y + 0.45).reduce((m, o) => Math.max(m, o.y1), 0);
      expect(under.filter((o) => o.y1 > floor + 0.05 && o.y0 < floor + 1.8), `${at === EAST ? 'east' : 'west'} ${a.toFixed(1)}`).toEqual([]);
      y = floor;
    }
    expect(y).toBeCloseTo(at.floor, 1);
  }
  expect(cabBoxes(cabAt(0, 0)).length).toBeGreaterThan(30);
  expect(GAUGE).toBeGreaterThan(CABIN.wide + 1);
});
