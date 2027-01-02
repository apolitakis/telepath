import { describe, expect, it } from 'vitest';
import { aboard, carried, DISTRICT, DISTRICT_DOORS, farBoxes, KINDS, MILE_AIR, mileComes, mileWalks, RIDING, struck } from '../src/content/index.ts';
import { carAt, FLOOR, LEG, trainAt, WAIT } from '../src/content/rail.ts';
import { STILL } from '../src/sim/input.ts';
import type { Person } from '../src/sim/people.ts';
import { createWorld, step, type Place, type World } from '../src/sim/world.ts';

const CITY: Place = { boxes: DISTRICT, doors: DISTRICT_DOORS, start: { x: 0, y: FLOOR, z: -130, yaw: 0 }, air: MILE_AIR, far: farBoxes(), walks: mileWalks(), reach: [-68, -56, 68, 56, 12], comes: mileComes, aboard, carried, struck, riding: RIDING };
const world = (): World => {
  const w = createWorld({ ...CITY }, 'riders', { id: 'crowd', name: '', people: [], passers: 100 }, KINDS);
  w.sky = WAIT - 5;
  Object.assign(w.player, { x: 0.5, y: FLOOR, z: -130 });
  return w;
};
const run = (w: World, seconds: number): void => { for (let i = 0; i < seconds * 60; i++) step(w, STILL); };
const riders = (w: World): Person[] => w.people.slice(w.riders!.from + w.riders!.wait, w.riders!.from + w.riders!.many);
/** How far somebody is from the middle of their car, along and across. */
const inCar = (w: World, p: Person): [number, number] => {
  const now = w.sky + (w.tick - 1) * (1 / 60), on = aboard(now, p.x, p.y, p.z, true);
  if (!on) return [99, 99];
  const c = carAt(trainAt(on.train, now).s, on.car), [x, z] = [p.x - c.x, p.z - c.z];
  return [x * Math.cos(c.turn) - z * Math.sin(c.turn), x * Math.sin(c.turn) + z * Math.cos(c.turn)];
};

describe('people in a train', () => {
  it('ride along in their places, and some wait on the platform', () => {
    const w = world();
    run(w, 0.1);
    expect(riders(w)).toHaveLength(18);
    expect(riders(w).every((p) => p.rides?.train === 0 && !p.gone)).toBe(true);
    expect(w.people.filter((p) => p.rides?.train === -1)).toHaveLength(5);
    const before = riders(w).map((p) => inCar(w, p));
    run(w, 22);
    riders(w).forEach((p, i) => {
      expect(p.y).toBe(FLOOR);
      inCar(w, p).forEach((k, j) => expect(k).toBeCloseTo(before[i][j], 1));
    });
    expect(Math.hypot(w.player.x, w.player.z + 130)).toBeGreaterThan(60);
  });
  it('get up when they are afraid, stay in the car while it moves, and calm down again', () => {
    const w = world();
    run(w, 9);
    const p = riders(w).find((o) => o.rides!.how === 'sit')!;
    Object.assign(p.mind.feels, { what: 'fear', much: 1 });
    run(w, 1);
    expect(p.rides).toBeNull();
    for (let s = 0; s < 20; s++) {
      run(w, 1);
      const [u, v] = inCar(w, p);
      expect(Math.abs(u), `after ${s} s`).toBeLessThan(9);
      expect(Math.abs(v)).toBeLessThan(1.4);
      expect(p.y).toBeCloseTo(FLOOR, 1);
    }
  });
  it('fall down in it, and lie in it still at the next corner', () => {
    const w = world();
    run(w, 12);
    const p = riders(w).find((o) => o.rides!.how === 'strap' || o.rides!.how === 'stand')!;
    Object.assign(p, { borne: 'flung', vx: 2 });
    run(w, 14);
    expect(Math.abs(inCar(w, p)[1])).toBeLessThan(1.5);
  });
  it('are others in the other train, and nobody far away from both', () => {
    const w = world();
    run(w, 0.1);
    Object.assign(w.player, { x: 0, z: 133 });
    run(w, LEG * 0.2);
    expect(riders(w).every((p) => p.rides?.train === 1)).toBe(true);
    Object.assign(w.player, { x: 900, z: 900 });
    run(w, 0.1);
    expect(riders(w).every((p) => p.gone)).toBe(true);
  });
});
