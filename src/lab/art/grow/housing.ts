import { CORNER } from '../../corner.ts';
import type { Windows } from './glass.ts';
import { dice, type Kit } from './kit.ts';

const [, , Z0, X, HIGH, Z1] = CORNER.housing;
const GROUND = 4.05;
const FLOOR = 3.2;
const BAY = 4;
type P3 = [number, number, number];

/** A wall cooler of the nineties on its bracket: grille, fan, pipes and the drip that never stops. The back sits at x 0. */
export function cooler(kit: Kit, rnd: () => number): void {
  const [w, h, d] = [0.82, 0.56, 0.3];
  const tint = [0xd9d5c6, 0xcfcab8, 0xc6c7c2, 0xb9b29c][Math.floor(rnd() * 4)];
  kit.pen.dirt = 0.55 + rnd() * 0.45;
  kit.use(rnd() > 0.35 ? 'enamel' : 'worn', tint).box(0.1, 0, -w / 2, 0.1 + d, h, w / 2, 0.018);
  // The fan side: a round hole behind rings of wire.
  const [fy, fz, r] = [h / 2, -0.11, 0.225];
  kit.use('polymer', 0x0b0b0d);
  kit.put(0.1 + d + 0.002, fy, fz, 90, () => {
    kit.spin([[r, 0], [0, 0]], 0, 0, 0, 24);
  }, 90);
  kit.use('worn', 0x8e8c84);
  const far = kit.far(0, 0, 0);
  const [rings, round] = far ? [2, 12] : [7, 24];
  for (let i = 1; i <= rings; i++) {
    const q = (r * i) / rings;
    kit.tube(Array.from({ length: round + 1 }, (_, k): P3 => [0.1 + d + 0.016, fy + Math.sin((k / round) * Math.PI * 2) * q, fz + Math.cos((k / round) * Math.PI * 2) * q]), far ? 0.005 : 0.0028, 4, 0, false);
  }
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI;
    kit.tube([[0.1 + d + 0.018, fy + Math.sin(a) * r, fz + Math.cos(a) * r], [0.1 + d + 0.018, fy - Math.sin(a) * r, fz - Math.cos(a) * r]], 0.003, 4, 0, false);
  }
  kit.use('polymer', 0x2c2d2f);
  const blade = rnd() * 60;
  for (let k = 0; k < 4; k++) kit.put(0.1 + d + 0.006, fy, fz, 0, () => kit.put(0, 0.1, 0, 28, () => kit.box(-0.004, -0.06, -0.05, 0.004, 0.09, 0.05, 0.002)), blade + k * 90);
  // Louvers, a badge that lost its name, a side cover with the valves.
  kit.use('worn', tint);
  for (let i = 0; i < 9; i++) kit.box(0.1 + d, 0.07 + i * 0.05, 0.18, 0.1 + d + 0.012, 0.09 + i * 0.05, w / 2 - 0.03, 0.003);
  kit.use('zinc').box(0.14, 0.06, w / 2, 0.3, 0.3, w / 2 + 0.05, 0.01);
  // Bracket, rusted through where it's screwed to the wall.
  kit.use('rust');
  for (const z of [-w / 2 + 0.1, w / 2 - 0.1]) {
    kit.box(0, -0.045, z - 0.018, 0.1 + d + 0.02, -0.005, z + 0.018, 0.003);
    kit.box(0, -0.34, z - 0.018, 0.012, 0, z + 0.018, 0.003);
    kit.tube([[0.01, -0.32, z], [0.1 + d - 0.05, -0.03, z]], 0.011, 6);
  }
  // Wrapped pipes go into the wall, the drain hose hangs.
  kit.use('film', 0xc9c4b2, { rough: 1.8 }).tube([[0.2, 0.2, w / 2 + 0.05], [0.2, 0.22, w / 2 + 0.16], [0.08, 0.3, w / 2 + 0.2], [0.05, 0.75, w / 2 + 0.2], [0, 0.8, w / 2 + 0.2]], 0.024, 8, 0.07);
  kit.use('polymer', 0x83868a).tube([[0.24, 0, w / 2 - 0.06], [0.23, -0.18, w / 2 - 0.05], [0.12 + rnd() * 0.1, -0.5 - rnd() * 0.4, w / 2 - 0.08 + rnd() * 0.1]], 0.009, 6, 0.08);
}

/** Bars in front of a window, bowed out at the bottom as they often are. x is out from the wall. */
export function cage(kit: Kit, z0: number, z1: number, y0: number, y1: number, out: number, rnd: () => number): void {
  kit.use(rnd() > 0.5 ? 'worn' : 'rust', [0x7d8a86, 0x9a978c, 0x58605e][Math.floor(rnd() * 3)]);
  const bars = Math.round((z1 - z0) / 0.12);
  for (let i = 0; i <= bars; i++) {
    const z = z0 + ((z1 - z0) * i) / bars;
    kit.tube([[0, y1, z], [out, y1 - 0.03, z], [out, y0, z], [0, y0, z]], 0.0065, 5, 0.03, false);
  }
  for (const y of [y0 + 0.02, (y0 + y1) / 2, y1 - 0.04]) {
    kit.box(out - 0.012, y - 0.012, z0, out + 0.006, y + 0.012, z1, 0.002);
    for (const z of [z0, z1]) kit.box(0, y - 0.01, z - 0.008, out, y + 0.01, z + 0.008, 0.002);
  }
  for (let i = 1; i < 5; i++) kit.box((out * i) / 5 - 0.008, y0 - 0.004, z0, (out * i) / 5 + 0.008, y0 + 0.008, z1, 0.002);
}

export function laundry(kit: Kit, z0: number, z1: number, y: number, out: number, rnd: () => number): void {
  kit.use('steel').tube([[out, y, z0], [out, y, z1]], 0.011, 6);
  let z = z0 + 0.08;
  while (z < z1 - 0.3) {
    const [w, h] = [0.22 + rnd() * 0.4, 0.4 + rnd() * 0.6];
    if (z + w > z1) break;
    const [phase, turn] = [rnd() * 9, rnd() * 0.05];
    const dye = [0x6d7480, 0xc8c4ba, 0x3f4650, 0x7a4f48, 0x9ba2a0, 0x2b2d33][Math.floor(rnd() * 6)];
    kit.use('cloth', dye);
    const from = z;
    kit.sheet(12, 12, (s, t): P3 => [out + Math.sin(s * 9 + phase + t * 2) * 0.03 * (0.3 + t) + turn * t, y - t * h * (1 - 0.05 * Math.sin(s * 5 + phase)), from + s * w * (1 - 0.08 * t * Math.sin(phase))], true);
    z += w + 0.04 + rnd() * 0.15;
  }
}

/** Old housing, from the shops to the roof. Its street side is at x -9. */
export function housing(kit: Kit, windows: Windows): void {
  const rnd = dice(77);
  const bays = Math.round((Z1 - Z0) / BAY);
  const wall = 0x9c9582;
  // The other sides, and the roof with its huts and tanks.
  const flats = { bay: 3.4, floor: FLOOR, kind: 1, seed: 900, awake: 0.4, far: 1, wall: 0x77715f } as const;
  windows.pane([CORNER.housing[0], Z1], [X - 0.3, Z1], 0, HIGH, flats);
  windows.pane([X - 0.3, Z0], [CORNER.housing[0], Z0], 0, HIGH, { ...flats, seed: 901 });
  kit.pen.dirt = 0.9;
  kit.use('concrete').box(CORNER.housing[0], HIGH - 0.3, Z0, X, HIGH, Z1).box(X - 0.4, HIGH, Z0, X + 0.1, HIGH + 1.1, Z1);
  for (let i = 0; i < 6; i++) {
    const z = Z0 + 4 + i * 6;
    kit.use('worn', [0x8d8f86, 0x5d6b70, 0x7e7462][i % 3]).box(X - 5 - rnd() * 3, HIGH, z, X - 1.2, HIGH + 2.3 + rnd() * 1.5, z + 3 + rnd() * 2);
    kit.use('zinc').spin([[0, 1.9], [0.75, 1.75], [0.78, 0.1], [0.7, 0]], X - 1.5, HIGH + 0.9, z - 1, 18);
    kit.use('rust').tube([[X - 0.6, HIGH, z - 0.4], [X - 0.6, HIGH + 5.5, z - 0.4]], 0.03, 5);
    for (let k = 0; k < 6; k++) kit.use('zinc').box(X - 1.2, HIGH + 3.6 + k * 0.3, z - 0.41, X - 0.1, HIGH + 3.62 + k * 0.3, z - 0.39, 0.003);
  }
  for (let level = 0; level < 13; level++) {
    const y = GROUND + level * FLOOR;
    for (let b = 0; b < bays; b++) {
      const z = Z0 + b * BAY;
      const near = level < 5;
      kit.pen.dirt = 0.55 + rnd() * 0.45;
      const kind = (b * 3 + (b >> 1)) % 3;
      // The wall is built around its openings, 20 cm thick.
      const [w0, w1, sill, head] = kind === 0 ? [z + 0.45, z + 3.55, 0.06, 2.55] : [z + 0.55, z + 2.35, 0.85, 2.45];
      kit.use('plaster', [wall, 0xa39a88, 0x928f80][(level * 7 + b) % 3 === 0 ? 1 : b % 2 ? 0 : 2]);
      kit.box(X - 0.22, y, z, X, y + sill, z + BAY, 0).box(X - 0.22, y + head, z, X, y + FLOOR, z + BAY, 0);
      kit.box(X - 0.22, y + sill, z, X, y + head, w0, 0).box(X - 0.22, y + sill, w1, X, y + head, z + BAY, 0);
      windows.pane([X - 0.17, w1], [X - 0.17, w0], y + sill, y + head, { bay: w1 - w0, floor: (head - sill) / 0.56, kind: 1, seed: 1000 + level * 50 + b, awake: 0.5, far: 1, wall: 0x37383a }, 0, 0.3);
      // Slab edge, stained. Pilaster between flats.
      kit.use('concrete', 0xffffff).box(X, y - 0.12, z, X + 0.09, y + 0.06, z + BAY, 0.01);
      kit.use('plaster', wall).box(X, y + 0.06, z - 0.16, X + 0.16, y + FLOOR - 0.12, z + 0.16, 0.01);
      if (kind === 0) {
        // A balcony: slab, parapet or railing, and whatever they keep there.
        const out = 1.15;
        kit.use('concrete').box(X, y - 0.14, z + 0.2, X + out, y + 0.02, z + 3.8, 0.012);
        const closed = rnd();
        if (closed < 0.45) {
          kit.use('plaster', [0x8e9a96, 0xa08b78, 0x9c9582][Math.floor(rnd() * 3)]);
          kit.box(X + out - 0.09, y + 0.02, z + 0.2, X + out, y + 0.98, z + 3.8, 0.012).box(X, y + 0.02, z + 0.2, X + out - 0.09, y + 0.98, z + 0.28, 0.012).box(X, y + 0.02, z + 3.72, X + out - 0.09, y + 0.98, z + 3.8, 0.012);
        } else {
          kit.use('worn', 0x4d5a58);
          for (let k = 0; k <= 30; k++) kit.tube([[X + out - 0.04, y, z + 0.25 + k * 0.118], [X + out - 0.04, y + 1, z + 0.25 + k * 0.118]], 0.007, 5, 0, false);
          kit.box(X + out - 0.065, y + 0.98, z + 0.2, X + out - 0.015, y + 1.03, z + 3.8, 0.008);
        }
        if (closed > 0.25 && closed < 0.7) {
          // Glazed in without asking anybody.
          kit.use('zinc', 0xffffff);
          for (let k = 0; k <= 4; k++) kit.box(X + out - 0.07, y + 1, z + 0.2 + k * 0.88, X + out - 0.02, y + 2.9, z + 0.25 + k * 0.88, 0.004);
          for (const h of [1.0, 1.9, 2.88]) kit.box(X + out - 0.07, y + h, z + 0.2, X + out - 0.02, y + h + 0.05, z + 3.8, 0.004);
          windows.pane([X + out - 0.045, z + 3.75], [X + out - 0.045, z + 0.25], y + 1.05, y + 2.9, { bay: 0.88, floor: 1.85 / 0.56, kind: 1, seed: 3000 + level * 50 + b, awake: 0.45, far: 1, wall: 0x55585a, deep: 2.6 }, 0, 0.3);
        } else if (rnd() > 0.25 && (level || z + 4 < CORNER.bar[2] || z > CORNER.bar[5])) kit.put(X, 0, 0, 0, () => laundry(kit, z + 0.4, z + 3.6, y + 2.45, out - 0.15 + rnd() * 0.5, rnd));
        if (rnd() > 0.4) kit.put(X + out, y + 0.35, z + 0.9 + rnd() * 2, 0, () => cooler(kit, rnd));
      } else {
        // A sill, a hood of concrete or plastic, bars, a cooler under or beside the window.
        kit.use('concrete').box(X, y + 0.78, z + 0.45, X + 0.12, y + 0.85, z + 2.45, 0.008);
        if (rnd() > 0.45) kit.use('concrete').box(X, y + 2.52, z + 0.35, X + 0.5, y + 2.6, z + 2.55, 0.01);
        else {
          kit.use('film', [0x5f7f6c, 0x4f6a86, 0x8a8a80][Math.floor(rnd() * 3)]);
          kit.sheet(18, 3, (s, t): P3 => [X + t * 0.75, y + 2.72 - t * 0.28 + Math.sin(s * 80) * 0.012, z + 0.4 + s * 2.1], true);
        }
        if (rnd() > (near ? 0.3 : 0.55)) kit.put(X, 0, 0, 0, () => cage(kit, z + 0.45, z + 2.45, y + 0.8, y + 2.46, 0.28 + rnd() * 0.25, rnd));
        const many = 1 + Math.floor(rnd() * 2);
        for (let k = 0; k < many; k++) kit.put(X, y + 0.55 + k * 1.15 + rnd() * 0.3, z + 3.05 + rnd() * 0.3, 0, () => cooler(kit, rnd));
        if (rnd() > 0.55 && (level || z + 4 < CORNER.bar[2] || z > CORNER.bar[5])) kit.put(X, 0, 0, 0, () => laundry(kit, z + 0.4, z + 2.5, y + 0.55, 0.9, rnd));
      }
    }
  }
  // Pipes run the whole height, clamped every meter and a half. Cables were added later, by many hands.
  for (let b = 0; b <= bays; b++) {
    const z = Math.min(Z1 - 0.3, Z0 + b * BAY + 0.28);
    kit.pen.dirt = 0.9;
    const old = b % 3 === 0;
    // Over the bar's opening they come out of the wall.
    const foot = z > CORNER.bar[2] && z < CORNER.bar[5] ? GROUND - 0.1 : 0.15;
    for (let k = 0; k < (b % 2 ? 2 : 3); k++) {
      const [r, at, x] = [[0.075, 0.055, 0.03][k], z + k * 0.17, X + 0.13];
      kit.use(old ? 'rust' : k === 1 ? 'zinc' : 'worn', 0x8b9390);
      for (let y = foot; y < HIGH - 1; y += 3.2) {
        kit.tube([[x, y, at], [x, y + 3.12, at]], r, 10).tube([[x, y + 3.05, at], [x, y + 3.22, at]], r * 1.18, 10);
        kit.box(X, y + 1.4, at - r - 0.02, x + 0.01, y + 1.44, at + r + 0.02, 0.004);
      }
    }
    kit.use('leather', 0x17171a);
    for (let k = 0; k < 5; k++) {
      const line: P3[] = [];
      let at = z - 0.25 - rnd() * 0.3;
      for (let y = 3.8; y < HIGH; y += 1.6) line.push([X + 0.05 + rnd() * 0.04, y, (at += (rnd() - 0.5) * 0.09)]);
      kit.tube(line, 0.006 + rnd() * 0.007, 5, 0.3, false);
    }
  }
  // Cables from floor to floor along the front, hanging a little.
  for (let i = 0; i < 26; i++) {
    const [y, z, long] = [3.6 + rnd() * rnd() * 30, Z0 + rnd() * 30, 4 + rnd() * 9];
    const drop = 0.1 + rnd() * 0.5;
    kit.use('leather', 0x141416).tube(Array.from({ length: 14 }, (_, k): P3 => [X + 0.2 + rnd() * 0.02, y - Math.sin((k / 13) * Math.PI) * drop, z + (k / 13) * long]), 0.006 + rnd() * 0.006, 5, 0, false);
  }
}

