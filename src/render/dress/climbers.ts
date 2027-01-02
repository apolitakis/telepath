import { CLIMBER, climberAt, climbers, type Climber } from '../../content/climbers.ts';
import { Shape, type Paint } from './shape.ts';

/** What cradles and elevators hang on: ropes from arms on the roof, or rails on the wall. The moving parts are files, see art/props/climbers.md. */
const STEEL: Paint = { mat: 'steel', color: 0x6d7074 };
const DARK: Paint = { mat: 'steel', color: 0x2b2d30 };
const BRIGHT: Paint = { mat: 'metal', color: 0xa8a6a0 };
const YELLOW: Paint = { mat: 'paint', color: 0xc8a020 };
const COPPER: Paint = { mat: 'machine', color: 0x6a4630 };
const RUBBER: Paint = { mat: 'rubber', color: 0x141516 };

function cradle(s: Shape, c: Climber): void {
  const { back } = CLIMBER.cradle, top = c.top + 2.3, foot = Math.max(c.y0 - 1.5, 3), edge = back + 0.3;
  for (const k of [-1, 1]) {
    const x = k * 2.85;
    // Two ropes each: one carries, one waits for the other to break. Both end in a weight.
    for (const [dx, r] of [[0, 0.011], [k * 0.11, 0.009]]) {
      s.tube([[x + dx, foot, 0], [x + dx, top - 0.1, 0]], r, DARK, 4);
      s.box(x + dx - 0.07, foot - 0.22, -0.07, x + dx + 0.07, foot, 0.07, YELLOW, 0.02);
    }
    // The arm over the edge of the roof, on two legs, with iron at its other end.
    s.box(x - 0.06, top, -0.35, x + 0.06, top + 0.14, edge + 4.6, YELLOW, 0.01);
    s.box(x - 0.09, top - 0.14, -0.14, x + 0.2, top, 0.14, DARK, 0.01);
    for (const z of [edge + 0.75, edge + 3.9]) {
      s.box(x - 0.05, c.top, z - 0.05, x + 0.05, top, z + 0.05, STEEL, 0.006);
      s.box(x - 0.55, c.top, z - 0.09, x + 0.55, c.top + 0.1, z + 0.09, STEEL, 0.01);
      for (const q of [-1, 1]) s.tube([[x + q * 0.48, c.top + 0.08, z], [x, top - 0.5, z]], 0.022, STEEL, 5);
    }
    for (let i = 0; i < 4; i++) s.box(x - 0.42, c.top + 0.1 + i * 0.13, edge + 3.72, x + 0.42, c.top + 0.215 + i * 0.13, edge + 4.08, i % 2 ? DARK : STEEL, 0.015);
    s.tube([[x, top + 0.14, edge + 0.2], [x, top + 0.75, edge + 0.9], [x, top + 0.14, edge + 4.3]], 0.014, DARK, 4);
  }
  // The cable that feeds it, a little slack.
  const long = top - foot;
  s.tube(Array.from({ length: 9 }, (_, i): [number, number, number] => [-0.5 + 0.14 * Math.sin(i * 1.9 + c.seed), top - (long * i) / 8, back + 0.1]), 0.014, RUBBER, 4);
}

function rails(s: Shape, c: Climber): void {
  const { back } = CLIMBER.glasslift, z0 = back + 0.06, wall = back + 0.44, foot = c.y0 - 0.3, top = c.y1 + 3.5;
  for (const k of [-1, 1]) {
    const x = k * 0.62;
    s.box(x - 0.05, foot, z0, x + 0.05, top, z0 + 0.02, BRIGHT, 0.004);
    s.box(x - 0.012, foot, z0 + 0.02, x + 0.012, top, z0 + 0.14, STEEL, 0);
    s.box(x - 0.09, foot, z0 + 0.14, x + 0.09, top, z0 + 0.17, COPPER, 0.004);
  }
  // The rack between them, and a bracket at every floor.
  s.box(-0.06, foot, z0 + 0.1, 0.06, top, z0 + 0.17, DARK, 0);
  for (let y = foot + 0.6; y < top; y += 1.8) {
    s.box(-0.8, y, z0 + 0.17, 0.8, y + 0.09, z0 + 0.22, COPPER, 0.004);
    for (const k of [-1, 1]) s.box(k * 0.72 - 0.04, y - 0.04, z0 + 0.2, k * 0.72 + 0.04, y + 0.13, wall + 0.3, COPPER, 0.004);
  }
  // Below, two springs in a tray for the day when it doesn't stop. Above, a wheel in a cage.
  s.box(-1.1, foot - 0.5, -0.5, 1.1, foot - 0.38, wall, COPPER, 0.01);
  for (const k of [-1, 1]) {
    for (let i = 0; i < 5; i++) s.box(k * 0.45 - 0.09, foot - 0.37 + i * 0.05, -0.09, k * 0.45 + 0.09, foot - 0.35 + i * 0.05, 0.09, BRIGHT, 0.008);
    s.tube([[k * 1.0, foot - 0.44, -0.4], [k * 1.0, foot - 1.9, wall]], 0.045, COPPER, 6);
  }
  s.box(-0.95, top, -0.3, 0.95, top + 0.12, wall, COPPER, 0.01);
  s.box(-0.6, top + 0.12, -0.1, 0.6, top + 0.75, wall - 0.1, { mat: 'machine', color: 0x3a3f42 }, 0.03);
  for (let i = 0; i < 6; i++) s.box(-0.5, top + 0.2 + i * 0.08, -0.115, 0.5, top + 0.24 + i * 0.08, -0.1, DARK, 0);
}

/** One for each, in the world. */
export const climberLines = (): { at: [number, number, number]; r: number; shape: () => Shape }[] => climbers().map((c) => {
  const low = c.y0 - 2, high = c.top + 3;
  return {
    at: [c.x, (low + high) / 2, c.z], r: (high - low) / 2 + 4,
    shape: () => {
      const s = new Shape(`climber ${c.seed}`), [x, z] = climberAt(c, 0, 0);
      s.put([x, 0, z], [0, (c.turn * 180) / Math.PI, 0], 1, () => (c.kind === 'cradle' ? cradle(s, c) : rails(s, c)));
      return s;
    },
  };
});
