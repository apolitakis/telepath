import { expect, it } from 'vitest';
import { Pace } from '../src/app/pace.ts';

/** A machine that needs `full` seconds for a frame at full size, on a screen with 60 frames a second. */
function play(full: number, seconds: number): Pace {
  const pace = new Pace();
  for (let t = 0; t < seconds;) {
    const dt = Math.max(1, Math.ceil((full * pace.scale ** 2 * 60) - 1e-6)) / 60;
    pace.frame(dt);
    t += dt;
  }
  return pace;
}

it('leaves a fast machine alone, and one slow moment too', () => {
  const pace = play(0.01, 20);
  for (let i = 0; i < 10; i++) pace.frame(0.05);
  for (let i = 0; i < 100; i++) pace.frame(1 / 60);
  expect(pace.scale).toBe(1);
});
it('finds the size a slower machine can hold, and stays near it', () => {
  const { scale } = play(0.026, 60);
  expect(scale).toBeLessThan(0.9);
  expect(scale).toBeGreaterThan(0.6);
});
it('never goes below half', () => {
  expect(play(0.4, 60).scale).toBeGreaterThan(0.5);
});
