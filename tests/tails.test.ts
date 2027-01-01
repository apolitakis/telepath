import { Quaternion, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { CHAINS, Tails } from '../src/render/tails.ts';

/** A coat cut round: six chains at their angles from the front, flaring toward the hem. */
const ANGLE: Record<string, number> = { fl: 32, l: 92, bl: 150, br: -150, r: -92, fr: -32 };
const lay = (bone: string): Vector3 | null => {
  if (bone === 'pelvis') return new Vector3(0, 0.95, 0);
  const [, chain, link] = bone.split('_');
  const [a, i] = [(ANGLE[chain] * Math.PI) / 180, Number(link) - 1];
  const r = 0.17 + i * 0.03;
  return new Vector3(-Math.sin(a) * r, 0.94 - i * 0.17, -Math.cos(a) * r);
};
const STRAIGHT = [-0.1, 0.1].map((x) => [new Vector3(x, 0.94, 0), new Vector3(x, 0.5, 0), new Vector3(x, 0.07, 0)] as const);
const still = { turn: new Quaternion(), at: new Vector3(0, 0.95, 0) };
const blow = (t: Tails, way: Vector3, seconds: number, legs: typeof STRAIGHT = STRAIGHT, hips = still, dt = 1 / 60): void => {
  for (let s = 0; s < seconds; s += dt) t.update(hips, way, legs, -1e3, dt);
};
const hem = (t: Tails, chain: (typeof CHAINS)[number]): Vector3 => t.ends[CHAINS.indexOf(chain)][3];

test('a coat on somebody who stands hangs as it was cut', () => {
  const t = Tails.of(lay)!;
  blow(t, new Vector3(), 3);
  for (const c of CHAINS) expect(hem(t, c).y).toBeLessThan(0.3);
  expect(hem(t, 'bl').z).toBeGreaterThan(0.1);
  expect(hem(t, 'fl').z).toBeLessThan(-0.1);
});

test('speed draws the tails out behind, and they fall back when you stop', () => {
  const t = Tails.of(lay)!;
  blow(t, new Vector3(0, 0, -20), 2);
  // Ahead is -z, so behind is +z.
  expect(hem(t, 'bl').z).toBeGreaterThan(0.45);
  expect(hem(t, 'bl').y).toBeGreaterThan(0.35);
  blow(t, new Vector3(), 3);
  expect(hem(t, 'bl').y).toBeLessThan(0.3);
});

test('a raised knee never comes through the coat', () => {
  const t = Tails.of(lay)!;
  const knee = [STRAIGHT[0], [new Vector3(0.1, 0.94, 0), new Vector3(0.1, 0.72, -0.38), new Vector3(0.1, 0.3, -0.2)] as const];
  blow(t, new Vector3(), 2, knee);
  const [hip, to] = knee[1];
  const way = to.clone().sub(hip);
  for (const p of t.ends.flat()) {
    const along = Math.max(0, Math.min(1, p.clone().sub(hip).dot(way) / way.lengthSq()));
    expect(p.distanceTo(hip.clone().addScaledVector(way, along))).toBeGreaterThan(0.065);
  }
});

test('the coat stays whole through a hard stop, a spin and slow frames', () => {
  for (const dt of [1 / 144, 1 / 30, 0.25]) {
    const t = Tails.of(lay)!;
    const hips = { turn: new Quaternion(), at: new Vector3(0, 0.95, 0) };
    for (let i = 0; i < 400; i++) {
      hips.turn.setFromAxisAngle(new Vector3(0.3, 1, 0).normalize(), i * 0.4);
      t.update(hips, new Vector3(i % 40 < 20 ? 30 : 0, i % 30 < 15 ? 20 : -20, 0), STRAIGHT, -1e3, dt);
      for (const chain of t.ends) for (const [k, p] of chain.entries()) {
        expect(Number.isFinite(p.x + p.y + p.z)).toBe(true);
        if (k) expect(p.distanceTo(chain[k - 1])).toBeCloseTo(0.1726, 2);
      }
    }
  }
});

test('whoever wears no coat has no tails', () => {
  expect(Tails.of((b) => (b === 'pelvis' ? new Vector3(0, 1, 0) : null))).toBeNull();
});
