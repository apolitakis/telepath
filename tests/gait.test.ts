import { describe, expect, it } from 'vitest';
import { footAt, type Foot } from '../src/render/gait.ts';
import { stepOf } from '../src/sim/people.ts';

const HIGH = 0.09;
const foot = (): Foot => ({ along: 0, up: 0, tip: 0, sole: 0, swung: -1 });

describe.each([0.5, 1.3, 2.5, 4.2, 5])('a foot at %f m/s', (speed) => {
  const step = stepOf(speed);
  const many = 400;
  const all = Array.from({ length: many + 1 }, (_, i) => ({ ...footAt((i / many) % 1, speed, step, HIGH, foot()) }));

  it('goes back under the body exactly as fast as the body goes ahead', () => {
    for (let i = 1; i <= many; i++) if (all[i].swung < 0 && all[i - 1].swung < 0) expect(all[i - 1].sole - all[i].sole).toBeCloseTo((2 * step) / many, 9);
  });
  it('never jumps, and comes back to where it began', () => {
    for (let i = 1; i <= many; i++) {
      expect(Math.abs(all[i].along - all[i - 1].along), `along at ${i / many}`).toBeLessThan(0.04);
      expect(Math.abs(all[i].up - all[i - 1].up), `up at ${i / many}`).toBeLessThan(0.03);
      expect(Math.abs(all[i].tip - all[i - 1].tip), `tip at ${i / many}`).toBeLessThan(0.05);
    }
  });
  it('keeps heel and ball out of the ground', () => {
    for (const { up, tip } of all) {
      const [s, c] = [Math.sin(tip), Math.cos(tip)];
      expect(up - HIGH * c - 0.13 * s).toBeGreaterThan(-1e-6);
      expect(up - HIGH * c + 0.05 * s).toBeGreaterThan(-1e-6);
    }
  });
});
