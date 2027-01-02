import { expect, test } from 'vitest';
import { mileSigns } from '../src/content/mile/index.ts';
import { dull, ownOf, Waking } from '../src/render/waking.ts';

test('signs wake evenly as the game goes on, and not street by street', () => {
  const signs = mileSigns();
  for (const part of [0.1, 0.25, 0.5, 0.75]) {
    for (const some of [signs, signs.filter((s) => s.at[0] < 0), signs.filter((s) => s.at[1] > 15)]) {
      const awake = some.filter((s) => ownOf(...s.at) > 1 - part).length / some.length;
      expect(Math.abs(awake - part), `${some.length} signs at ${part}`).toBeLessThan(3 * Math.sqrt(0.25 / some.length));
    }
  }
});

test('the city follows progress slowly, and a new place at once', () => {
  const neon = new Waking();
  neon.awake = 0;
  neon.update(0.016, 1, true);
  expect(dull.value.x).toBe(1);
  neon.awake = 0.5;
  neon.update(0.016, 1, false);
  expect(dull.value.x).toBeGreaterThan(0.95);
  for (let i = 0; i < 900; i++) neon.update(0.016, 1, false);
  expect(dull.value.x).toBe(0.5);
});
