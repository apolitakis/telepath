import { Matrix4, PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import bonesOf from '../src/assets/hand-bones.json';
import { Arms, aside, type Move } from '../src/render/arms.ts';
import { Hand, POSES } from '../src/render/hands.ts';
import { newPlayer, type Player } from '../src/sim/player.ts';

const DT = 1 / 60;
const camera = new PerspectiveCamera(52, 16 / 9, 0.01, 10);
camera.updateMatrixWorld();
/** How far up the picture the highest part of a hand reaches: -1 is the lower edge. */
function top(hand: Hand): number {
  hand.root.updateMatrixWorld(true);
  const at = new Vector3();
  return Math.max(...[0, 1, 2, 3, 4].map((f) => at.copy(hand.tip(f)).project(camera).y), hand.palm(at).project(camera).y, at.setFromMatrixPosition(hand.root.matrixWorld).project(camera).y);
}
const player = (now: Partial<Player> = {}): Player => Object.assign(newPlayer(0, 0, 0, 0), now);
function play(arms: Arms, hand: Hand, p: Player, seconds: number, stride = (_t: number): number => 0): number[] {
  const out: number[] = [];
  for (let t = 0; t < seconds; t += DT) {
    arms.pass(p, false, DT);
    const { pose, stiff, damp }: Move = arms.pose(p, 'right', stride(t), t, 1);
    hand.go(pose, stiff, damp);
    hand.update(DT, [0, 0, 0], [0, 0, 0]);
    out.push(top(hand));
  }
  return out;
}

describe('arms', () => {
  it('stay out of the picture while you stand, walk and step off a curb', () => {
    const [arms, hand] = [new Arms(), new Hand(1)];
    expect(Math.max(...play(arms, hand, player(), 0.5), ...play(arms, hand, player({ vz: -4.4 }), 2, (t) => t * 7), ...play(arms, hand, player({ grounded: false, offGround: 4 }), 0.1))).toBeLessThan(-1.1);
  });

  it('swing into it and out of it again in a sprint', () => {
    const [arms, hand] = [new Arms(), new Hand(1)];
    const tops = play(arms, hand, player({ running: true, vz: -7 }), 3, (t) => t * 11.6).slice(60);
    expect(Math.max(...tops)).toBeGreaterThan(-0.5);
    expect(Math.min(...tops)).toBeLessThan(-1);
  });

  it('come up for a fall, a hit, a dash and a hard landing, and go back down', () => {
    for (const how of ['fall', 'hit', 'dash', 'land'] as const) {
      const [arms, hand] = [new Arms(), new Hand(1)];
      if (how === 'hit') arms.hurt();
      if (how === 'dash') arms.dash();
      if (how === 'land') arms.land(14);
      expect(Math.max(...play(arms, hand, player(how === 'fall' ? { grounded: false, offGround: 30, vy: -9 } : {}), 0.5)), how).toBeGreaterThan(-0.9);
      expect(play(arms, hand, player(), 1.5).at(-1), how).toBeLessThan(-1.1);
    }
  });

  it('wait a moment after a power, and start the next one right under the picture', () => {
    const [arms, hand] = [new Arms(), new Hand(1)];
    hand.snap(POSES.ready);
    arms.used('right');
    expect(play(arms, hand, player(), 0.8).at(-1)).toBeGreaterThan(-1);
    expect(play(arms, hand, player(), 2).at(-1)).toBeLessThan(-1.1);
    hand.near();
    expect(top(hand)).toBeLessThan(-1);
    hand.go(POSES.jab, 2600, 0.85);
    hand.update(DT * 2, [0, 0, 0], [0, 0, 0]);
    expect(top(hand)).toBeGreaterThan(-1);
  });

  it('have the size of a real hand, and keep it on a gun', () => {
    const { bones, tips } = bonesOf;
    const mm = (a: number[], b: number[]): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * 1000;
    // An adult's middle finger from the knuckle: three bones, each shorter than the one before.
    const [one, two, three] = [mm(bones[8], bones[9]), mm(bones[9], bones[10]), mm(bones[10], tips[2])];
    expect(one).toBeGreaterThan(two * 1.4);
    expect(two).toBeGreaterThan(three);
    expect(one + two + three).toBeLessThan(95);
    // Knuckles stand as far apart as fingers are thick.
    for (let f = 5; f < 14; f += 3) expect(mm(bones[f], bones[f + 3])).toBeGreaterThan(20);
    const hand = new Hand(1);
    hand.snap(POSES.slow);
    hand.update(0, [0, 0, 0], [0, 0, 0]);
    hand.unstretch(9);
    expect(hand.frame.scale.x).toBeLessThan(0.95);
    hand.lay('gun', 'pistol', new Matrix4().setPosition(0.1, -0.1, -0.43), [0.2, -0.45, 0.87], 9);
    hand.unstretch(9);
    expect(hand.frame.scale.x).toBeCloseTo(1);
  });

  it('stay near the edges on a wide screen, and never show where the sleeve ends', () => {
    for (const aspect of [4 / 3, 16 / 9, 43 / 18, 32 / 9]) {
      const wide = new PerspectiveCamera(52, aspect, 0.01, 10);
      wide.updateMatrixWorld();
      for (const name of ['front', 'low', 'aloft', 'brace', 'flinch', 'slow', 'listen'] as const) {
        const hand = new Hand(1);
        hand.snap(aside(POSES[name], aspect));
        hand.update(0, [0, 0, 0], [0, 0, 0]);
        hand.frame.add(hand.root);
        hand.unstretch(9);
        hand.frame.updateMatrixWorld(true);
        expect(hand.palm(new Vector3()).project(wide).x, `${name} at ${aspect}`).toBeGreaterThan(0.3);
        // The sleeve is 47 cm long behind the wrist and 13 cm thick.
        for (let i = 0; i < 12; i++) {
          const end = hand.root.localToWorld(new Vector3(Math.cos(i * 0.524) * 0.067, Math.sin(i * 0.524) * 0.067 - 0.02, 0.466));
          const shown = end.z < -0.01 && Math.max(...end.project(wide).toArray().slice(0, 2).map(Math.abs)) < 1;
          expect(shown, `${name} at ${aspect}`).toBe(false);
        }
      }
    }
  });
});
