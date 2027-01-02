import { expect, test } from 'vitest';
import { DISTRICT, DISTRICT_DOORS, DISTRICT_SITUATIONS, DISTRICT_START, farBoxes, KINDS, MILE_AIR, mileComes, mileWalks, STREETS } from '../src/content/index.ts';
import { mile } from '../src/content/mile/index.ts';
import { driverAt, drivers, lightAt, LOW, onRoad, TURN, WALK, walkAt } from '../src/content/streets.ts';
import { ROAD } from '../src/content/district.ts';
import { KINDS_OF_FLYER } from '../src/content/traffic.ts';
import { Space } from '../src/sim/solid.ts';
import { stepStreets } from '../src/sim/streets.ts';
import { createWorld, step, type Place, type World } from '../src/sim/world.ts';

const place: Place = { boxes: DISTRICT, doors: DISTRICT_DOORS, start: DISTRICT_START, reach: [-68, -56, 68, 56, 12], air: MILE_AIR, far: farBoxes(), walks: mileWalks(), comes: mileComes, streets: STREETS };
const NONE = { moveX: 0, moveY: 0, buttons: 0, yaw: 0, pitch: 0 };
const all = drivers();
const turnOf = Math.max(...all.map((d) => d.drive.lines.length - 1)) * TURN;

test('cars drive clear of everything that stands in the street, and never touch each other', () => {
  const space = new Space(DISTRICT, [], farBoxes()), stuck = new Set<string>();
  expect(all.length).toBeGreaterThan(400);
  for (let t = 0.3; t < turnOf; t += 1.7) {
    const rows = new Map<string, { at: number; back: number; front: number }[]>();
    for (const d of all) {
      const at = driverAt(d, t), ns = d.drive.way === 'ns', { body, cabin } = KINDS_OF_FLYER[d.kind];
      if (!at.size) continue;
      // The bodies as they are, where a lane is narrow: what a parked car leaves free is enough.
      if (t < 200 && !space.fits(at.x, ROAD + LOW, at.z, body[0], 1.9, false)) stuck.add(`${d.kind} at ${at.x.toFixed(0)}, ${at.z.toFixed(0)}`);
      const row = `${d.drive.way} ${d.drive.off}`, [back, front] = [-Math.min(body[2], cabin[2]), Math.max(body[3], cabin[3])];
      (rows.get(row) ?? rows.set(row, []).get(row)!).push({ at: (ns ? at.z : at.x) * d.drive.dir, back, front });
    }
    for (const row of rows.values()) {
      row.sort((a, b) => a.at - b.at);
      for (let i = 1; i < row.length; i++) expect(row[i].at - row[i].back - row[i - 1].at - row[i - 1].front).toBeGreaterThan(0.8);
    }
  }
  expect([...stuck]).toEqual([]);
});

test('while people may cross, every car stands, and not on a zebra', () => {
  for (let t = WALK.from; t < TURN; t += 0.5) for (const d of all) expect(driverAt(d, t).speed).toBe(0);
  const { ns, ew } = mile();
  for (const d of all) {
    const at = driverAt(d, WALK.from + 1);
    const [across, a] = d.drive.way === 'ns' ? [ew, at.z] : [ns, at.x];
    const on = across.find((s) => s.road > 4.5 && Math.abs(a - s.at) < s.line && at.size === 1);
    if (on) expect(`${d.kind} ${at.x.toFixed(1)} ${at.z.toFixed(1)}`).toBe('nowhere on a crossing');
  }
});

/** A world whose player stands at a corner that isn't the middle one. */
const corner = (seed: string): World => {
  const w = createWorld(place, seed, DISTRICT_SITUATIONS[0], KINDS), [a, b] = [mile().ns.find((s) => s.at === 130)!, mile().ew.find((s) => s.at === 130)!];
  Object.assign(w.player, { x: a.at + a.line - 1, y: 0, z: b.at + b.line - 1 });
  return w;
};

test('people wait at the curb and then cross, and hardly anybody is hit', () => {
  const w = corner('zebra'), { from, many } = w.passers!;
  let [early, crossing, waiting, rams] = [0, 0, 0, 0];
  /** In the way of a car, and not on the edge of the curb. */
  const deep = (x: number, z: number): boolean => [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].every(([a, b]) => onRoad(x + a, z + b));
  w.street.time = TURN - 1;
  for (let i = 0; i < TURN * 60; i++) {
    step(w, NONE as never);
    rams += w.happened.filter((h) => h.what === 'bump').length;
    w.happened.length = 0;
    if (i % 30) continue;
    const t = w.street.time % TURN, { go } = walkAt(w.street.time);
    const crowd = w.people.slice(from, from + many).filter((p) => !p.gone && !p.down);
    const road = crowd.filter((p) => deep(p.x, p.z)).length;
    if (i > 900 && t < WALK.from) early = Math.max(early, road);
    if (t > WALK.from - 1 && t < WALK.from) waiting = Math.max(waiting, crowd.filter((p) => Math.hypot(p.vx, p.vz) < 0.1).length);
    if (!go && t > WALK.hurry) crossing = Math.max(crossing, road);
  }
  expect({ waiting: waiting > 12, crossing: crossing > 8, early: early < 3, rams: rams < 3 }, JSON.stringify({ early, waiting, crossing, rams })).toEqual({ waiting: true, crossing: true, early: true, rams: true });
});

test('a car takes along whoever stands on it, and runs into whoever stands before it', () => {
  const w = corner('roof');
  w.street.time = WALK.from + 1;
  const i = all.findIndex((d) => d.drive.way === 'ns' && d.drive.off > 130 && d.drive.off < 135 && d.place === 0 && Math.abs(driverAt(d, w.street.time).z) < 400);
  const at = (): { x: number; z: number } => driverAt(all[i], w.street.time);
  const high = Math.max(KINDS_OF_FLYER[all[i].kind].body[1], KINDS_OF_FLYER[all[i].kind].cabin[1]);
  Object.assign(w.player, { x: at().x, y: ROAD + LOW + high + 0.1, z: at().z, vx: 0, vy: 0, vz: 0 });
  const from = at().z;
  for (let n = 0; n < 60 * 20; n++) step(w, NONE as never);
  expect(Math.abs(at().z - from)).toBeGreaterThan(25);
  expect(Math.abs(w.player.z - at().z)).toBeLessThan(0.3);
  expect(w.player.y).toBeGreaterThan(1);
  // Before the same car, when it comes back to green.
  while (w.street.time % TURN < TURN - 1) step(w, NONE as never);
  Object.assign(w.player, { x: at().x, y: ROAD, z: at().z + all[i].drive.dir * 14, vx: 0, vy: 0, vz: 0 });
  const was = w.player.health;
  for (let n = 0; n < 60 * 8; n++) step(w, NONE as never);
  expect(w.player.health < was || w.player.hurtAt > 0).toBe(true);
});

test('with the police after you, all lights stay red, and change again afterwards', () => {
  const w = corner('held');
  w.alarm.level = 3;
  (w.alarm.vehicles as unknown[]).push({ phase: 'stay' });
  for (let n = 0; n < TURN * 120; n++) stepStreets(w);
  expect(STREETS.rests(w.street.time)).toBe(true);
  expect(['ns', 'ew'].map((way) => lightAt(way as 'ns', w.street.time))).toEqual(['red', 'red']);
  expect(walkAt(w.street.time).go).toBe(false);
  w.alarm.vehicles.length = 0;
  for (let n = 0; n < 60; n++) stepStreets(w);
  expect(walkAt(w.street.time).go).toBe(true);
});
