import { CORNER } from '../../corner.ts';
import type { Windows } from './glass.ts';
import { dice, type Kit } from './kit.ts';

type P3 = [number, number, number];
const [X, , Z0, X1, HIGH, Z1] = CORNER.tower;
const [, , LZ0, LX1, , LZ1] = CORNER.lobby;
const SCREEN = CORNER.signs[3];
const BASE = 7.4;
const FLOOR = 4.2;
const BAY = 1.6;

/** The company's tower. Its street side is at x 9: a base of black granite, a lobby behind glass, then steel and glass without end. */
export function tower(kit: Kit, windows: Windows): void {
  kit.pen.dirt = 0.35;
  const front = { bay: BAY, floor: FLOOR, kind: 0, seed: 4242, awake: 0.46, far: 0, wall: 0x171b1f, deep: 11 } as const;
  windows.pane([X, Z1], [X, Z0], BASE, HIGH, front);
  windows.pane([X1, Z1], [X, Z1], BASE, HIGH, { ...front, seed: 4243, far: 1 });
  windows.pane([X, Z0], [X1, Z0], BASE, HIGH, { ...front, seed: 4244, far: 1 });
  windows.pane([X1, Z0], [X1, Z1], BASE, HIGH, { ...front, seed: 4245, far: 1 });
  const floors = Math.round((HIGH - BASE) / FLOOR);
  // Posts: a box with a thin blade in front, as real curtain walls have, and a joint at every floor.
  for (let z = Z1; z >= Z0 - 0.01; z -= BAY) {
    const main = Math.round((Z1 - z) / BAY) % 5 === 0;
    kit.use('zinc', 0xffffff, { rough: 0.8 });
    for (let f = 0; f < floors; f++) {
      const y = BASE + f * FLOOR;
      if (f > 14 && f % 4) continue;
      const tall = f > 14 ? FLOOR * 4 : FLOOR;
      // The screen hangs in front of these.
      const behind = z > SCREEN.at[2] - SCREEN.size[0] / 2 - 0.4 && z < SCREEN.at[2] + SCREEN.size[0] / 2 + 0.4 && y < SCREEN.at[1] + SCREEN.size[1] / 2 + 0.6;
      if (behind) continue;
      kit.box(X - 0.07, y + 0.012, z - 0.03, X + 0.1, y + tall - 0.012, z + 0.03, 0.004);
      kit.box(X - 0.3, y + 0.012, z - 0.009, X - 0.07, y + tall - 0.012, z + 0.009, 0.003);
      if (main) kit.use('worn', 0x2c3136).box(X - 0.62, y, z - 0.16, X - 0.3, y + tall, z + 0.16, 0.02).use('zinc', 0xffffff, { rough: 0.8 });
    }
  }
  for (let f = 0; f <= floors; f++) {
    const y = BASE + f * FLOOR;
    kit.use('zinc', 0xffffff, { rough: 0.8 }).box(X - 0.09, y + 0.68, Z0, X + 0.1, y + 0.74, Z1, 0.004).box(X - 0.09, y - 0.03, Z0, X + 0.1, y + 0.03, Z1, 0.004);
    if (f && f % 6 === 0) kit.use('worn', 0x2c3136).box(X - 0.75, y - 0.25, Z0 - 0.3, X, y + 0.25, Z1 + 0.3, 0.03);
  }
  for (const [z, s] of [[Z1, 1], [Z0, -1]] as const) for (let x = X; x <= X1; x += BAY * 2) kit.use('zinc').box(x - 0.04, BASE, z, x + 0.04, HIGH, z + s * 0.25, 0.004);
  // Up top: setbacks, a screen of blades, masts.
  kit.use('worn', 0x33383d).box(X + 1, HIGH, Z0 + 1, X1 - 1, HIGH + 6, Z1 - 1, 0.1);
  for (let z = Z0; z <= Z1; z += 1.6) kit.box(X + 0.1, HIGH, z - 0.1, X + 0.7, HIGH + 9, z + 0.1, 0.02);
  kit.use('worn', 0x8a3b30).tube([[X + 9, HIGH, -14], [X + 9, HIGH + 46, -14]], (t) => 0.7 - t * 0.55, 8);
  kit.use('polymer', 0xff2b1c, { glow: 26 });
  for (const h of [46, 24]) kit.spin([[0, 0], [0.5, 0.2], [0.5, 0.8], [0, 1]], X + 9, HIGH + h, -14, 8);

  // The base, in slabs of granite with open joints.
  kit.pen.dirt = 0.5;
  const slabs = (z0: number, z1: number): void => {
    const many = Math.round((z1 - z0) / 1.6);
    const w = (z1 - z0) / many;
    for (let i = 0; i < many; i++) for (let j = 0; j < 5; j++) kit.use('granite').box(X - 0.05, 0.12 + j * 1.45, z0 + i * w + 0.004, X + 0.1, 0.12 + (j + 1) * 1.45 - 0.008, z0 + (i + 1) * w - 0.004, 0.004);
  };
  slabs(LZ1, Z1);
  slabs(-19.4, LZ0);
  slabs(Z0, -24.6);
  kit.use('granite').box(X - 0.05, 3.9, -24.6, X + 0.1, 7.35, -19.4, 0.004);
  // The parking hall: a dark mouth with a striped arm.
  kit.use('concrete').box(X + 9, 0, -24.6, X + 9.2, 3.9, -19.4, 0).box(X, 0, -24.8, X + 9, 3.9, -24.6, 0).box(X, 0, -19.4, X + 9, 3.9, -19.2, 0).box(X, 3.8, -24.6, X + 9, 3.9, -19.4, 0).box(X, 0, -24.6, X + 9, 0.02, -19.4, 0);
  for (let i = 0; i < 9; i++) kit.use('enamel', i % 2 ? 0xc9c3b2 : 0xa02418).box(X - 0.3, 1, -24.3 + i * 0.5, X - 0.24, 1.09, -23.8 + i * 0.5, 0.004);
  kit.use('enamel', 0xb98a1c).box(X - 0.45, 0.15, -24.75, X - 0.1, 1.15, -24.35, 0.02);
  for (const z of [-23.3, -20.7]) kit.use('polymer', 0xf4f2e4, { glow: 8 }).box(X + 1, 3.74, z - 0.05, X + 7, 3.79, z + 0.05, 0.01);

  // A canopy of steel over the entrance, with small lamps in its belly.
  kit.use('worn', 0x24282c).box(X - 2.3, 4.55, LZ0 - 0.4, X + 0.1, 4.83, LZ1 + 0.4, 0.02);
  for (let z = LZ0 + 0.8; z < LZ1; z += 1.4) for (const x of [X - 1.7, X - 0.7]) {
    kit.use('steel').spin([[0.075, 0.003], [0.075, -0.012], [0.055, -0.012], [0.05, 0.003]].toReversed() as [number, number][], x, 4.55, z, 16);
    kit.use('polymer', 0xfff0d8, { glow: 22 }).spin([[0, -0.004], [0.05, -0.004]], x, 4.55, z, 14);
  }
}

/** Behind the lobby's glass: stone, a desk, a wall of slats that glows, plants, turnstiles. */
export function lobby(kit: Kit): void {
  const rnd = dice(12);
  const y = 0.15;
  kit.pen.dirt = 0.12;
  kit.use('granite', 0xffffff, { rough: 0.7 }).box(X, y - 0.1, LZ0, LX1, y, LZ1, 0);
  kit.use('plaster', 0x8d8a84).box(X, 7, LZ0, LX1, 7.3, LZ1, 0);
  kit.use('granite').box(X, y, LZ0 - 0.2, LX1, 7, LZ0, 0).box(X, y, LZ1, LX1, 7, LZ1 + 0.2, 0);
  kit.use('wood').box(LX1, y, LZ0, LX1 + 0.2, 7, LZ1, 0);
  for (let z = LZ0 + 0.1; z < LZ1; z += 0.24) kit.box(LX1 - 0.12, y, z, LX1, 7, z + 0.09, 0.006);
  kit.use('polymer', 0xffb060, { glow: 7 }).box(LX1 - 0.02, 0.25, LZ0 + 0.1, LX1 - 0.01, 0.3, LZ1 - 0.1, 0).box(LX1 - 0.02, 6.85, LZ0 + 0.1, LX1 - 0.01, 6.9, LZ1 - 0.1, 0);
  for (const z of [LZ0 + 2.6, LZ1 - 2.6]) {
    kit.use('concrete').box(X + 3.4, y, z - 0.45, X + 4.3, 7, z + 0.45, 0.02);
    kit.use('polymer', 0xd8ecff, { glow: 9 }).box(X + 3.38, 0.3, z - 0.02, X + 3.4, 6.8, z + 0.02, 0);
  }
  // Long lamps in the ceiling.
  for (let i = 0; i < 5; i++) kit.use('polymer', 0xe9f2ff, { glow: 11 }).box(X + 1.2 + i * 2.2, 6.97, LZ0 + 0.8, X + 1.32 + i * 2.2, 6.99, LZ1 - 0.8, 0);
  // The desk and the one who never sits there.
  kit.use('granite', 0xffffff, { rough: 0.6 }).box(X + 7.6, y, -10, X + 8.3, y + 1.05, -6.2, 0.01);
  kit.use('wood').box(X + 7.5, y + 1.05, -10.1, X + 8.5, y + 1.1, -6.1, 0.008);
  kit.use('polymer', 0x6fb7ff, { glow: 1.6 }).box(X + 8.1, y + 1.18, -9.2, X + 8.12, y + 1.5, -8.6, 0).box(X + 8.1, y + 1.18, -7.6, X + 8.12, y + 1.5, -7, 0);
  for (let i = 0; i < 4; i++) {
    const z = LZ0 + 1 + i * 0.95;
    kit.use('steel').box(X + 5.6, y, z, X + 6.9, y + 0.98, z + 0.16, 0.03);
    kit.use('polymer', i === 2 ? 0xff3524 : 0x47ff9a, { glow: 6 }).box(X + 5.7, y + 0.985, z + 0.05, X + 5.85, y + 0.99, z + 0.11, 0);
  }
  for (const [x, z] of [[X + 1.6, LZ1 - 1.2], [X + 1.6, LZ0 + 1.2]]) {
    kit.use('granite').spin([[0.34, 0], [0.42, 0.02], [0.46, 0.62], [0.42, 0.62], [0.4, 0.55], [0, 0.55]], x, y, z, 28);
    for (let i = 0; i < 34; i++) {
      const [a, long, lean] = [rnd() * 6.283, 0.8 + rnd() * 1.2, 0.3 + rnd() * 0.8];
      kit.use('film', [0x24421f, 0x1b3520, 0x35502a][i % 3], { rough: 1.5 });
      kit.sheet(2, 8, (s, t): P3 => {
        const w = 0.07 * Math.sin(Math.min(1, t * 1.05) * Math.PI) + 0.004;
        const r = 0.08 + lean * t * t * long * 0.8;
        return [x + Math.sin(a) * r + Math.cos(a) * (s - 0.5) * w * 2, y + 0.55 + long * (t - 0.42 * lean * t * t), z + Math.cos(a) * r - Math.sin(a) * (s - 0.5) * w * 2];
      }, true);
    }
  }
  // Front: glass 7 m high between fins, held by steel spiders, with revolving doors' frames in the middle.
  kit.pen.dirt = 0.25;
  for (let z = LZ0; z <= LZ1 + 0.01; z += 2) {
    kit.use('steel').box(X - 0.03, y, z - 0.012, X + 0.01, 7.3, z + 0.012, 0.003);
    for (const h of [2.6, 4.9]) {
      for (const [a, b] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) if (z + a * 0.1 > LZ0 && z + a * 0.1 < LZ1) kit.tube([[X + 0.14, h, z], [X + 0.03, h + b * 0.1, z + a * 0.1]], 0.011, 7);
      kit.tube([[X + 0.14, h, z], [X + 0.4, h, z]], 0.018, 8);
    }
  }
  kit.use('steel').box(X - 0.05, y, LZ0, X + 0.05, y + 0.12, LZ1, 0.005).box(X - 0.05, 2.58, LZ0, X + 0.04, 2.62, LZ1, 0.003);
  for (const z of [-7, -9]) for (const s of [-0.12, 0.12]) kit.tube([[X - 0.07, y + 0.7, z + s], [X - 0.07, y + 1.9, z + s]], 0.016, 10);
}
