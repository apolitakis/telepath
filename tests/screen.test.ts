import { expect, test } from 'vitest';
import { ANDROID } from '../src/lab/art/grow/android.ts';
import { frameAt } from '../src/lab/art/grow/boards.ts';

test('the film on the big screen has no gap and no jump, also where it starts again', () => {
  let was = frameAt(0);
  for (let s = 0.01; s < ANDROID.long * 2; s += 0.01) {
    const now = frameAt(s);
    expect(now[2]).toBeGreaterThanOrEqual(0);
    expect(now[2]).toBeLessThanOrEqual(1);
    expect(now[1]).toBe((now[0] + 1) % ANDROID.times.length);
    // On to the next picture or still the same one, never back.
    if (now[0] === was[0]) expect(now[2]).toBeGreaterThan(was[2]);
    else expect(now[0]).toBe(was[1]);
    was = now;
  }
});
