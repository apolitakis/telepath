import { expect, test } from 'vitest';
import { eased, peeking } from '../src/render/eased.ts';

/** A strip of cloth one corner wide on each side, the first half on the body (bone 0) and the rest on an arm (bone 1). */
function strip(long: number, from: number) {
  const place: number[] = [], index: number[] = [], bones: number[] = [], pulls: number[] = [];
  for (let i = 0; i < long; i++) for (const y of [0, 1]) {
    place.push(i, y, 0);
    bones.push(i < from ? 0 : 1, 0, 0, 0);
    pulls.push(1, 0, 0, 0);
    if (i < long - 1) index.push(...(y ? [i * 2 + 1, i * 2 + 2, i * 2 + 3] : [i * 2, i * 2 + 2, i * 2 + 1]));
  }
  return { place, index, bones, pulls };
}

const onArm = (c: { bones: Uint16Array; pulls: Float32Array }, i: number): number => [0, 1, 2, 3].reduce((s, k) => s + (c.bones[i * 4 + k] === 1 ? c.pulls[i * 4 + k] : 0), 0);

test('a jump from body to arm is spread over the cloth around it', () => {
  const c = eased(strip(60, 30), (b) => b === 1)!;
  let most = 0;
  for (let i = 1; i < 60; i++) most = Math.max(most, Math.abs(onArm(c, i * 2) - onArm(c, i * 2 - 2)));
  expect(most).toBeLessThan(0.2);
  // Far from the seam nothing moves, and every corner still hangs on something with its whole weight.
  expect(onArm(c, 0)).toBe(0);
  expect(onArm(c, 118)).toBe(1);
  for (let i = 0; i < 120; i++) expect(c.pulls.slice(i * 4, i * 4 + 4).reduce((a, b) => a + b)).toBeCloseTo(1, 5);
});

test('cloth that already hangs well is left alone', () => {
  expect(eased(strip(20, 0), (b) => b === 1)).toBeNull();
});

test('the shirt stays at the rim of the coat and goes where the coat covers it', () => {
  /** A flat sheet, 41 by 41 corners, 1 cm apart. */
  const sheet = (z: number) => {
    const place: number[] = [], index: number[] = [], face: number[] = [];
    for (let y = 0; y <= 40; y++) for (let x = 0; x <= 40; x++) {
      place.push(x / 100, y / 100, z);
      face.push(0, 0, 1);
      if (x < 40 && y < 40) index.push(y * 41 + x, y * 41 + x + 1, y * 41 + x + 41, y * 41 + x + 1, y * 41 + x + 42, y * 41 + x + 41);
    }
    return { place, index, face };
  };
  const shirt = sheet(0);
  const left = new Set(peeking(shirt, sheet(0.02)));
  expect(left.has(20 * 41 + 20)).toBe(false);
  expect(left.has(20 * 41 + 1)).toBe(true);
  // A coat that lies behind it covers nothing.
  expect(peeking(shirt, sheet(-0.02))).toHaveLength(shirt.index.length);
});
