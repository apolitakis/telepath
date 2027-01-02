import { expect, it } from 'vitest';
import { read } from '../src/ui/gauges.ts';

const at = { vx: 0, vy: 0, vz: -19 };

it('the flight numbers read north at yaw 0, count up to the right, and stay within a circle', () => {
  expect(read(at, 0, 0)).toEqual(['0°', '0°', '43 mph']);
  expect(read(at, -Math.PI / 2, 0.2)[0]).toBe('90°');
  expect(read(at, Math.PI / 2 + Math.PI * 4, 0)[0]).toBe('270°');
  expect(read(at, 0.001, 0)[0]).toBe('0°');
});

it('the pitch counts down below the horizon, without a minus before nothing', () => {
  expect(read(at, 0, 0.35)[1]).toBe('20°');
  expect(read(at, 0, -0.35)[1]).toBe('−20°');
  expect(read(at, 0, -0.001)[1]).toBe('0°');
});
