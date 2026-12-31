import type { BufferGeometry } from 'three';
import { ball, block, both, carve, cast, clamp, cloud, ease, limb, melt, mix, type Field } from './sculpt.ts';

/** A taxi from the eighties, kept alive by its driver. It looks toward -z, so you see its tail lamps. */
export function taxi(): BufferGeometry {
  const wheels: Field = (x, y, z) => {
    let d = 1e9;
    for (const wz of [-1.32, 1.28]) {
      const r = Math.hypot(y - 0.31, z - wz);
      const ax = Math.abs(x) - 0.72;
      d = Math.min(d, Math.max(Math.hypot(Math.max(r - 0.27, 0), Math.max(Math.abs(ax) - 0.07, 0)) - 0.035, 0.19 - r));
    }
    return d;
  };
  const hubs: Field = (x, y, z) => {
    let d = 1e9;
    for (const wz of [-1.32, 1.28]) {
      const r = Math.hypot(y - 0.31, z - wz);
      const a = Math.atan2(y - 0.31, z - wz);
      d = Math.min(d, carve(Math.max(r - 0.2, Math.abs(Math.abs(x) - 0.735) - 0.045 + 0.05 * r), Math.max(Math.abs(r - 0.135) - 0.018, Math.abs(((a * 10) / 6.2832 + 20) % 1 - 0.5) - 0.24, 0.72 - Math.abs(x)), 0.006));
    }
    return d;
  };
  const shape: Field = (x, y, z) => {
    const ax = Math.abs(x);
    // The box: long hood in front, trunk behind, a shoulder line, sides that lean in.
    const top = z < -0.85 ? 0.92 - 0.05 * ease(-0.85, -2.2, z) : z > 1.25 ? 0.96 - 0.02 * ease(1.25, 2.2, z) : 0.98;
    const side = 0.83 - 0.05 * ease(0.62, 0.2, y) - 0.045 * ease(0.66, 1, y) - 0.06 * ease(1.6, 2.25, Math.abs(z));
    let d = Math.max(y - top, 0.2 - y, ax - side, Math.abs(z - 0.02) - 2.2 + 0.05 * Math.abs(y - 0.6));
    const q = [Math.max(0, y - top + 0.06), Math.max(0, ax - side + 0.06), Math.max(0, Math.abs(z - 0.02) - 2.14)];
    d = Math.max(d, Math.hypot(...q) - 0.06);
    const arch = Math.min(Math.hypot(y - 0.31, z + 1.32), Math.hypot(y - 0.31, z - 1.28));
    d = carve(d, Math.max(arch - 0.375, 0.5 - ax), 0.012);
    d = melt(d, Math.max(Math.abs(arch - 0.39) - 0.012, Math.abs(ax - side) - 0.008), 0.03);
    return d;
  };
  const cabin: Field = (x, y, z) => {
    const t = (y - 0.95) / 0.45;
    const [front, back, side] = [mix(-0.92, -0.34, t), mix(1.42, 0.98, t), mix(0.75, 0.58, t)];
    const q = [Math.max(0, y - 1.35), Math.max(0, Math.abs(x) - side + 0.05), Math.max(0, front - z + 0.05, z - back + 0.05)];
    return Math.max(Math.hypot(...q) - 0.05, 0.9 - y, y - 1.4) * 0.85;
  };
  const panes: Field = (x, y, z) => {
    const t = (y - 0.95) / 0.45;
    const [front, back] = [mix(-0.92, -0.34, t), mix(1.42, 0.98, t)];
    const high = Math.max(1.0 - y, y - 1.325);
    const sides = Math.max(high, front + 0.12 - z, z - back + 0.14, 0.032 - Math.abs(z - 0.22), 0.3 - Math.abs(x));
    const ends = Math.max(high, Math.abs(x) - mix(0.68, 0.52, t), -Math.max(front + 0.09 - z, z - back + 0.09));
    return Math.min(sides, ends);
  };
  const paint: Field = (x, y, z) => {
    let d = Math.min(shape(x, y, z), carve(cabin(x, y, z), Math.max(panes(x, y, z), -cabin(x, y, z) - 0.02), 0.008));
    // Gaps around doors, hood and trunk.
    const ax = Math.abs(x);
    const doors = Math.max(Math.min(Math.abs(z + 0.83), Math.abs(z - 0.2), Math.abs(z - 1.14 + 0.25 * Math.max(0, 0.7 - y))) - 0.004, 0.27 - y, 0.6 - ax);
    const sill = Math.max(Math.abs(y - 0.3) - 0.004, Math.abs(z - 0.15) - 0.98, 0.6 - ax);
    const lids = Math.max(Math.min(Math.abs(z - 1.47), Math.abs(z + 0.98), Math.max(Math.abs(ax - 0.67), 1.42 - Math.abs(z - 0.02))) - 0.004, 0.86 - y);
    const boot = Math.max(Math.abs(y - 0.55) - 0.004, 2 - z, ax - 0.62);
    d = carve(d, Math.min(doors, sill, lids, boot), 0.005);
    return Math.min(d, Math.max(Math.abs(y - 0.62) - 0.012, ax - 0.84, shape(x, y, z) - 0.008));
  };
  const glass: Field = (x, y, z) => cabin(x, y, z) + 0.013;
  const inside: Field = (x, y, z) => Math.min(both(block([0.34, 0.95, 0.0], [0.2, 0.3, 0.05], 0.05))(x, y, z), 9);
  const bumper: Field = (x, y, z) => Math.min(block([0, 0.42, 2.27], [0.82, 0.065, 0.055], 0.03)(x, y, z), block([0, 0.42, -2.23], [0.82, 0.065, 0.055], 0.03)(x, y, z), both(block([0.88, 0.98, -0.66], [0.07, 0.05, 0.035], 0.02))(x, y, z));
  const lamps: Field = both(block([0.6, 0.66, 2.2], [0.15, 0.075, 0.03], 0.012));
  const orange: Field = both(block([0.79, 0.66, 2.185], [0.035, 0.075, 0.035], 0.01));
  const white: Field = both(block([0.41, 0.66, 2.2], [0.032, 0.05, 0.028], 0.01));
  const plate = block([0, 0.68, 2.225], [0.17, 0.055, 0.008], 0.004);
  const sign = block([0, 1.46, 0.1], [0.19, 0.06, 0.07], 0.03);
  const g = cast([
    { field: paint, pen: { skin: 'enamel', tint: 0xc98a08, rough: 0.55, dirt: 0.45 } },
    { field: glass, pen: { skin: 'polymer', tint: 0x0a0c0e, rough: 0.12, dirt: 0.15 } },
    { field: inside, pen: { skin: 'leather', tint: 0x2a2522 } },
    { field: wheels, pen: { skin: 'leather', tint: 0x141414, dirt: 0.6 } },
    { field: hubs, pen: { skin: 'zinc', tint: 0xffffff, rough: 0.8, dirt: 0.4 } },
    { field: bumper, pen: { skin: 'steel', tint: 0xffffff, dirt: 0.4 } },
    { field: lamps, pen: { skin: 'polymer', tint: 0xff1608, glow: 7, rough: 0.3 } },
    { field: orange, pen: { skin: 'polymer', tint: 0xb04a10, rough: 0.3 } },
    { field: white, pen: { skin: 'polymer', tint: 0xb8b8b0, rough: 0.3 } },
    { field: plate, pen: { skin: 'polymer', tint: 0xd8cc7a, glow: 0.5 } },
    { field: sign, pen: { skin: 'polymer', tint: 0xffe9c0, glow: 4 } },
  ], [-1, 0.005, -2.4], [1, 1.56, 2.4], 0.011);
  return g;
}

/** Bags of trash, tied, sagging into each other. */
export function trash(): BufferGeometry {
  const bags: [number, number, number, number][] = [[0, 0.22, 0, 0.26], [0.38, 0.2, 0.08, 0.23], [0.12, 0.2, 0.4, 0.24], [0.2, 0.52, 0.14, 0.21]];
  return cast(bags.map(([x, y, z, r], i) => {
    const body = ball([x, y, z], [r * 1.08, r * 0.92, r]);
    const knot = limb([x, y + r * 0.8, z], [x + 0.02, y + r * 1.18, z], 0.05, 0.018);
    const ears = both(limb([0, 0, 0], [0.07, 0.07, 0.02], 0.012, 0.02, 0.5));
    return {
      field: ((px, py, pz) => {
        const a = Math.atan2(px - x, pz - z);
        const up = clamp((py - y) / r, 0, 1);
        const pleat = 0.014 * up * Math.sin(a * 15 + i) + 0.02 * cloud(px * 9 + i, py * 9, pz * 9) + 0.007 * cloud(px * 26, py * 26 + i, pz * 26);
        const d = melt(body(px, py, pz) + pleat, knot(px, py, pz) + 0.004 * Math.sin(a * 11), 0.09);
        return Math.max(Math.min(d, ears(px - x - 0.02, py - y - r * 1.16, pz - z)), 0.004 - py);
      }) as Field,
      pen: { skin: 'film' as const, tint: [0x17181b, 0x17181b, 0x2b2f2a, 0x101114][i], rough: 0.9, dirt: 0.2 },
    };
  }), [-0.36, 0, -0.34], [0.74, 0.86, 0.74], 0.008);
}
