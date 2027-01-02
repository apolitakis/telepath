import { describe, expect, it } from 'vitest';
import { DISTRICT, DISTRICT_DOORS } from '../src/content/index.ts';
import { landAt, tile, TILES } from '../src/content/city/index.ts';
import { farBoxes, mile, mileLanes } from '../src/content/mile/index.ts';
import { CROSSING } from '../src/content/district-city.ts';
import { PLAZA } from '../src/content/areas.ts';
import { BLOCK } from '../src/content/block.ts';
import { PLAZA_HULLS } from '../src/content/plaza-cars.ts';
import { KINDS_OF_FLYER, landedBoxes, newPose, rideAt, ridesOf, roundOf, standing, stopAt, type Stop } from '../src/content/traffic.ts';
import { Space } from '../src/sim/solid.ts';

// The far half of the avenues around the mile belongs to the tiles beside it.
const beside = Array.from({ length: TILES * TILES }, (_, k) => [k % TILES, Math.floor(k / TILES)] as const).filter(([i, j]) => landAt(i, j) !== 'mile' && [-1, 0, 1].some((a) => [-1, 0, 1].some((b) => landAt(i + a, j + b) === 'mile')));
const space = new Space(DISTRICT, DISTRICT_DOORS, [...farBoxes(), ...beside.flatMap(([i, j]) => tile(i, j)?.plan.solids ?? [])]);
const m = mile();
const rides = ridesOf([...CROSSING.lanes, ...mileLanes()]);
const pose = newPose();

/** Seconds around a landing when a car is near its place, seen from the middle of its stay. */
const near = (s: Stop): number[] => {
  const round = roundOf(s), out: number[] = [];
  for (let t = 0; t < round; t += 0.5) out.push(t - s.phase * round);
  return out;
};

describe('flying cars', () => {
  it('are many: in the air, at the curb, and some that come and go', () => {
    expect(rides.length).toBeGreaterThan(2500);
    expect(m.landed.length + m.props.filter((p) => ['taxi', 'kei', 'van', 'coupe'].includes(p.file)).length).toBeGreaterThan(4500);
    // On the wide streets cars drive, and nobody comes down there.
    expect(m.stops.length).toBeGreaterThan(200);
    expect(m.landed.filter((l) => l.at[1] > 3).length).toBeGreaterThan(400);
  });

  it('fly through no house', () => {
    const hits = new Set<string>();
    rides.forEach((r, i) => {
      for (let t = i % 5; t < r.lane.long / r.lane.speed; t += 5) {
        const { x, y, z } = rideAt(r, t, pose);
        if (pose.size > 0.02 && !space.fits(x, y, z, 1, 1.4)) hits.add(`${r.lane.at.map(Math.round).join(' ')} way ${r.lane.way} at ${x.toFixed(0)} ${y.toFixed(0)} ${z.toFixed(0)}`);
      }
    });
    expect([...hits].slice(0, 12)).toEqual([]);
  });

  it('come down to their places through nothing, and stand on something', () => {
    const hits = new Set<string>();
    for (const s of m.stops) {
      const name = `${s.kind} at ${s.at.map((v) => v.toFixed(1)).join(' ')}`;
      const floor = space.floor(s.at[0], s.at[1] + 0.3, s.at[2], 0.2);
      if (Math.abs(floor - s.at[1]) > 0.06) hits.add(`${name} stands over ${floor.toFixed(2)}`);
      const [half] = KINDS_OF_FLYER[s.kind].body;
      for (const t of near(s)) {
        const { x, y, z } = stopAt(s, t, pose);
        if (pose.size > 0.02 && y - s.at[1] > 0.3 && !space.fits(x, y + 0.1, z, half, 1.3)) hits.add(`${name} hits something at ${x.toFixed(1)} ${y.toFixed(1)} ${z.toFixed(1)}`);
      }
    }
    expect([...hits].slice(0, 12), `${hits.size} in all`).toEqual([]);
  });

  it('have landed on the ground or a roof, clear of walls and of each other', () => {
    const wrong: string[] = [];
    const cells = new Map<string, [number, number, number, number, number, string][]>();
    for (const { kind, at, turn } of [...m.landed, ...m.stops]) {
      const name = `${kind} at ${at.map((v) => v.toFixed(1)).join(' ')}`;
      const floor = space.floor(at[0], at[1] + 0.2, at[2], 0.1);
      const own = landedBoxes(kind, at, turn)[0];
      if (Math.abs(floor - at[1]) > 0.06 && floor < at[1]) wrong.push(`${name} floats over ${floor.toFixed(2)}`);
      const key = `${Math.floor(at[0] / 24)} ${Math.floor(at[2] / 24)}`;
      const cell = cells.get(key) ?? [];
      for (const [x0, z0, x1, z1, y, other] of cell) if (Math.abs(y - at[1]) < 1 && own.x0 < x1 - 0.05 && own.x1 > x0 + 0.05 && own.z0 < z1 - 0.05 && own.z1 > z0 + 0.05) wrong.push(`${name} in ${other}`);
      cell.push([own.x0, own.z0, own.x1, own.z1, at[1], name]);
      cells.set(key, cell);
    }
    expect(wrong.slice(0, 12), `${wrong.length} in all`).toEqual([]);
  });

  it('stand where the clock says, solid only while they stand, and never around somebody', () => {
    const s = m.stops[0], round = roundOf(s);
    let stood = 0;
    for (let t = 0; t < round; t += 1) {
      const there = standing([s], t, s.at[0] + 6, s.at[1], s.at[2], 24).length > 0;
      expect(there).toBe(stopAt(s, t, pose).y - s.at[1] <= 0.05);
      if (there) stood++;
      expect(standing([s], t, s.at[0], s.at[1], s.at[2], 24)).toEqual([]);
      const a = { ...stopAt(s, t, pose) }, b = stopAt(s, t + 0.1, pose);
      if (t + 0.1 < round) expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 4 || Math.hypot(a.x - b.x, a.z - b.z) > 800, `jumps at ${t}`).toBe(true);
    }
    expect(stood).toBeGreaterThan(s.wait - 3);
  });

  it('leave room on the plaza: nothing else stands in them', () => {
    for (const a of PLAZA_HULLS) expect(BLOCK.filter((b) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0 && a.y0 + 0.05 < b.y1 && a.y1 > b.y0)).toEqual([]);
    const roofs = new Space(BLOCK, []);
    for (const s of PLAZA.stops!) expect(roofs.floor(s.at[0], s.at[1] + 0.3, s.at[2], 0.2)).toBeCloseTo(s.at[1], 1);
  });
});
