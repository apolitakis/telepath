import { expect, it } from 'vitest';
import { DISTRICT, DISTRICT_DOORS, farBoxes } from '../src/content/index.ts';
import { box } from '../src/content/shape.ts';
import { moveBody, Space, topAt, type Body } from '../src/sim/solid.ts';

const walker = (x: number, y: number, z: number, vx: number, vz: number): Body => ({ x, y, z, vx, vy: 0, vz, r: 0.35, h: 1.75, grounded: true });

it('a box with a leaning top is a slope to walk on and to hit', () => {
  // Climbs 2 m over 10 m along x.
  const ramp = { ...box(0, -1, 0, 10, 2, 4, 'paving'), tilt: [0.2, 0] as const };
  const space = new Space([box(-20, -1, -20, 30, 0, 20, 'paving'), ramp], []);
  expect([topAt(ramp, 0, 2), topAt(ramp, 5, 2), topAt(ramp, 10, 2)].map((y) => +y.toFixed(3))).toEqual([0, 1, 2]);
  // Straight down onto it, and along it at knee height: where it's as high as the ray.
  const down = space.ray(5, 10, 2, 0, -1, 0, 50)!;
  expect(down.t).toBeCloseTo(9, 3);
  expect(down.ny).toBeCloseTo(1 / Math.hypot(1, 0.2), 3);
  expect(down.nx).toBeLessThan(0);
  expect(space.ray(-5, 0.5, 2, 1, 0, 0, 50)!.t).toBeCloseTo(7.5, 3);
  const b = walker(-2, 0, 2, 4, 0);
  let most = 0;
  for (let i = 0; i < 170; i++) { const y = b.y; b.vx = 4; b.vy = -0.1; moveBody(space, b, 1 / 60); most = Math.max(most, b.y - y); }
  expect(b.y).toBeGreaterThan(1.7);
  // No steps: never more than the slope gives in a sixtieth of a second, and a little.
  expect(most).toBeLessThan(0.1);
});

it('the red roof of The Loop is walked on without steps', () => {
  const space = new Space(DISTRICT, DISTRICT_DOORS, farBoxes());
  const [from, to] = [[-27.3, 156.6], [-29.6, 170.1]];
  let y = 187.2, rough = 0;
  for (let s = 0; s <= 1; s += 0.01) {
    const now = space.floor(from[0] + (to[0] - from[0]) * s, y + 0.32, from[1] + (to[1] - from[1]) * s, 0.35);
    if (s) rough = Math.max(rough, Math.abs(now - y));
    y = now;
  }
  expect(y).toBeLessThan(186);
  expect(rough).toBeLessThan(0.06);
});

it('whoever lands in the pool of The Twist walks out again', () => {
  const space = new Space(DISTRICT, DISTRICT_DOORS, farBoxes());
  const seen = new Set(['0,0']), todo: [number, number, number][] = [[0, 0, 0.1]];
  let away = 0;
  for (let at = todo.pop(); at && away < 9; at = todo.pop()) {
    const [i, j, y] = at;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const [x, z] = [188.1 + (i + a) * 0.1, 55.7 + (j + b) * 0.1], k = `${i + a},${j + b}`;
      const floor = space.floor(x, y + 0.3, z, 0.35);
      if (seen.has(k) || !space.fits(x, floor + 0.01, z, 0.35, 1.75)) continue;
      seen.add(k);
      todo.push([i + a, j + b, floor]);
      away = Math.max(away, Math.hypot(i, j) / 10);
    }
  }
  expect(away).toBeGreaterThan(8);
});
