import { expect, test } from 'vitest';
import { Clock } from '../src/app/clock.ts';
import { hourAt, HOURS, RISE, SET, TIMES, timeAt, toSun } from '../src/content/hours.ts';
import { openSky } from '../src/render/day.ts';

const NIGHT = TIMES.length - 1;

test('the night is the city as it was baked', () => {
  for (const hour of [TIMES[NIGHT].at, 0, 3, 24]) expect(hourAt(hour)).toMatchObject({ sun: [0, 0, 0], top: [0, 0, 0], low: [0, 0, 0], glow: [0, 0, 0], lamps: 1, night: 1 });
});

test('there is no sun before it rises or after it sets', () => {
  expect(HOURS.map((h) => h.at)).toEqual(HOURS.map((h) => h.at).toSorted((a, b) => a - b));
  for (let h = 0; h < 24; h += 0.1) {
    if (h < RISE - 0.4 || h > SET + 0.4) expect(Math.max(...hourAt(h).sun), `${h}`).toBe(0);
    expect(Math.hypot(...toSun(h))).toBeCloseTo(1);
    expect(toSun(h)[1]).toBeGreaterThan(0);
  }
});

test('each time of day is itself, and the night lasts until dawn', () => {
  TIMES.forEach((t, i) => expect(timeAt(t.at)).toBe(i));
  expect(timeAt(2)).toBe(NIGHT);
});

test('the keys go around the clock in their own direction', () => {
  const clock = new Clock(22);
  const go = (time: number, by: number): number[] => {
    clock.go(time, by);
    const seen = [];
    for (let i = 0; i < 200; i++) {
      clock.update(1 / 60, 0, false);
      seen.push(clock.hour);
    }
    return seen;
  };
  // Forward from the night comes the dawn, past midnight and never through the day.
  expect(go(0, 1).every((h) => h >= 21.9 || h <= 6.4)).toBe(true);
  expect(clock.hour).toBeCloseTo(TIMES[0].at);
  expect(go(NIGHT, -1).every((h) => h >= 21.9 || h <= 6.4)).toBe(true);
  expect(clock.hour).toBeCloseTo(TIMES[NIGHT].at);
});

test('a press on the way goes one further', () => {
  const clock = new Clock(8);
  clock.go(clock.time + 1, 1);
  clock.update(0.5, 0, true);
  expect(clock.time).toBe(2);
  clock.go(clock.time + 1, 1);
  for (let i = 0; i < 200; i++) clock.update(1 / 60, 0, true);
  expect(clock.hour).toBeCloseTo(TIMES[3].at);
});

test('time stands still with the cycle off or the game paused', () => {
  const clock = new Clock(22);
  clock.update(100, 0, true);
  clock.update(100, 2, false);
  expect(clock.hour).toBe(22);
  clock.update(60, 2, true);
  expect(clock.hour).toBeCloseTo(23);
});

test('the sky is open over a field and closed beside a wall', () => {
  const at = (sky: Uint8Array, i: number, k: number): number[] => Array.from(sky.slice((k * 16 * 20 + i) * 4, (k * 16 * 20 + i) * 4 + 4), (v, c) => (c ? (v / 255) * 2 - 1 : v / 255));
  const [free] = [at(openSky([], [0, 0], 5, 20), 10, 10)];
  // Light on the ground is all of it, and nothing falls on a ceiling.
  expect(free[0] + free[2]).toBeCloseTo(1, 1);
  expect(free[0] - free[2]).toBeCloseTo(0, 1);
  const walled = at(openSky([{ x0: 55, x1: 100, z0: 0, z1: 100, y1: 200 }], [0, 0], 5, 20), 10, 10);
  expect(walled[0]).toBeLessThan(free[0] * 0.65);
  expect(walled[1]).toBeLessThan(-0.1);
});
