import { expect, test } from 'vitest';
import { DISTRICT, DISTRICT_DOORS, DISTRICT_SITUATIONS, DISTRICT_START, farBoxes, KINDS, MILE_AIR, mileWalks } from '../src/content/index.ts';
import { mile } from '../src/content/mile/index.ts';
import type { Ways } from '../src/sim/ways.ts';
import { createWorld, step, type Place } from '../src/sim/world.ts';

const place: Place = { boxes: DISTRICT, doors: DISTRICT_DOORS, start: DISTRICT_START, reach: [-68, -56, 68, 56, 12], air: MILE_AIR, far: farBoxes(), walks: mileWalks() };
const w = createWorld(place, 'walks', DISTRICT_SITUATIONS[0], KINDS);
const ways = w.paths as Ways;
const NONE = { moveX: 0, moveY: 0, buttons: 0, yaw: 0, pitch: 0 };

test('every sidewalk of the square mile can be walked from end to end', () => {
  const { spots, links } = mileWalks();
  const shut = links.filter(([a, b]) => {
    const [p, q] = [spots[a], spots[b]];
    const n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / 40);
    const at = (i: number): typeof p => ({ x: p.x + ((q.x - p.x) * i) / n, y: 0, z: p.z + ((q.z - p.z) * i) / n });
    return Array.from({ length: n }, (_, i) => ways.open(at(i), at(i + 1))).includes(false);
  }).map(([a, b]) => `${spots[a].x.toFixed(1)},${spots[a].z.toFixed(1)} to ${spots[b].x.toFixed(1)},${spots[b].z.toFixed(1)}`);
  expect(links.length).toBeGreaterThan(1500);
  expect(shut.slice(0, 12)).toEqual([]);
});

test('ways lead out of the crossing, across the city and back', () => {
  const far = mileWalks().spots.at(-1)!;
  const out = ways.find(DISTRICT_START, far)!;
  expect(out.at(-1)).toMatchObject({ x: far.x, z: far.z });
  const back = ways.find(far, DISTRICT_START)!;
  expect(Math.hypot(back.at(-1)!.x - DISTRICT_START.x, back.at(-1)!.z - DISTRICT_START.z)).toBeLessThan(1);
});

test('wherever you are, people walk the streets around you', () => {
  const { from, many } = w.passers!;
  const crowd = w.people.slice(from, from + many);
  const near = (): number => crowd.filter((p) => Math.hypot(p.x - w.player.x, p.z - w.player.z) < 160).length;
  expect(near()).toBeGreaterThan(many * 0.8);
  const was = crowd.map((p) => [p.x, p.z]);
  for (let i = 0; i < 600; i++) step(w, NONE as never);
  expect(crowd.filter((p, i) => Math.hypot(p.x - was[i][0], p.z - was[i][1]) > 4 || p.since).length).toBeGreaterThan(many * 0.8);
  const s = mile().ew[3], a = mile().ns[3];
  Object.assign(w.player, { x: a.at, y: -0.1, z: s.at, vx: 0, vy: 0, vz: 0 });
  for (let i = 0; i < 600; i++) step(w, NONE as never);
  expect(near()).toBeGreaterThan(many * 0.9);
  // They stand on sidewalks or cross a street, not in a wall or on a car.
  for (const p of crowd) expect(Math.abs(p.y)).toBeLessThan(0.3);
});
