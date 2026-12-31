import { CORNER } from '../../corner.ts';
import { dice, type Kit } from './kit.ts';

type P3 = [number, number, number];
const [X0, Y, Z0, X1, TOP, Z1] = CORNER.bar;

/** The noodle bar: open to the street, steam and warm tubes inside. */
export function bar(kit: Kit): void {
  const rnd = dice(31);
  kit.pen.dirt = 0.45;
  // The room.
  kit.use('tile', 0xc9d2c4).box(X0 - 0.1, Y, Z0, X0, TOP, Z1, 0).box(X0, Y, Z0 - 0.1, X1 - 0.2, TOP, Z0, 0).box(X0, Y, Z1, X1 - 0.2, TOP, Z1 + 0.1, 0);
  kit.use('plaster', 0x8c8676).box(X0, TOP, Z0, X1, TOP + 0.1, Z1, 0);
  kit.use('tile', 0x6f4a3c).box(X0, Y - 0.05, Z0, X1, Y + 0.012, Z1, 0);
  // Front beam and posts, with a cloth in five strips over the opening.
  kit.use('wood').box(X1 - 0.2, TOP - 0.45, Z0, X1 + 0.02, TOP + 0.45, Z1, 0.015);
  for (const z of [Z0, Z1 - 0.2]) kit.box(X1 - 0.2, Y, z, X1 + 0.02, TOP, z + 0.2, 0.012);
  const strips = 8;
  for (let i = 0; i < strips; i++) {
    const [z, w] = [Z0 + 0.35 + (i * (Z1 - Z0 - 0.7)) / strips, (Z1 - Z0 - 0.7) / strips - 0.025];
    const p = rnd() * 7;
    kit.use('cloth', 0x243247);
    kit.sheet(14, 10, (s, t): P3 => [X1 + 0.05 + Math.sin(s * 7 + p) * 0.025 * t + 0.03 * t, TOP - 0.45 - t * 0.62, z + s * w], true);
  }
  // Counter: wood on tile, a ledge for bowls above, a foot rail.
  const cx = X1 - 1.5;
  kit.use('tile', 0x3f5a52).box(cx, Y, Z0 + 0.6, cx + 0.12, Y + 0.96, Z1 - 1.3, 0.005);
  kit.use('wood').box(cx - 0.12, Y + 0.96, Z0 + 0.6, cx + 0.48, Y + 1.01, Z1 - 1.3, 0.012).box(cx - 0.4, Y + 1.16, Z0 + 0.6, cx - 0.1, Y + 1.19, Z1 - 1.3, 0.008);
  kit.use('steel').box(cx - 0.75, Y + 0.86, Z0 + 0.6, cx - 0.12, Y + 0.9, Z1 - 1.3, 0.005).box(cx - 0.75, Y, Z0 + 0.6, cx - 0.72, Y + 0.86, Z1 - 1.3, 0.003);
  kit.tube([[cx + 0.3, Y + 0.2, Z0 + 0.7], [cx + 0.3, Y + 0.2, Z1 - 1.4]], 0.02, 10);
  // Stools.
  for (let i = 0; i < 6; i++) {
    const [x, z] = [cx + 0.75 + (rnd() - 0.5) * 0.16, Z0 + 1.1 + i * 0.95];
    kit.use('steel').spin([[0.17, 0], [0.175, 0.012], [0.03, 0.04], [0.024, 0.06], [0.024, 0.6]], x, Y, z, 20);
    kit.use('leather', 0x8e2b22).spin([[0.15, 0.6], [0.172, 0.615], [0.175, 0.65], [0.16, 0.672], [0.08, 0.68], [0, 0.68]], x, Y, z, 24);
    kit.use('steel').spin([[0.173, 0.612], [0.18, 0.62], [0.18, 0.635], [0.173, 0.643]], x, Y, z, 24);
  }
  // On the counter: bowls, chopsticks in cups, bottles, a napkin box.
  for (let i = 0; i < 11; i++) {
    const [x, z] = [cx + 0.14 + rnd() * 0.18, Z0 + 0.9 + i * 0.56];
    const what = rnd();
    if (what < 0.45) {
      kit.use('tile', [0xb23a2a, 0xe8e2d2, 0x2f4d63][i % 3], { rough: 0.6 }).spin([[0.045, 0], [0.05, 0.018], [0.085, 0.045], [0.102, 0.085], [0.097, 0.085], [0.08, 0.05], [0, 0.03]], x, Y + 1.01, z, 26);
      kit.use('film', 0x7a4a1c, { rough: 0.25 }).spin([[0.092, 0.068], [0, 0.07]], x, Y + 1.01, z, 20);
      kit.use('wood', 0xffffff);
      for (const k of [0, 1]) kit.tube([[x - 0.09, Y + 1.1, z + 0.05 + k * 0.012], [x + 0.13, Y + 1.105, z + 0.02 + k * 0.02]], 0.0032, 5);
    } else if (what < 0.75) {
      for (let k = 0; k < 3; k++) {
        kit.use('film', [0x5a2412, 0x7d1c14, 0x9a7a26][k], { rough: 0.35 }).spin([[0.026, 0], [0.028, 0.01], [0.028, 0.1], [0.012, 0.135], [0.012, 0.16]], x - 0.04, Y + 1.01, z + k * 0.065, 14);
        kit.use('polymer', [0xd8d2c4, 0xb0281c, 0x2f6b3a][k]).spin([[0.014, 0.155], [0.014, 0.185], [0, 0.188]], x - 0.04, Y + 1.01, z + k * 0.065, 12);
      }
    } else {
      kit.use('steel').spin([[0.04, 0], [0.045, 0.12], [0.042, 0.12], [0.038, 0.01]], x, Y + 1.01, z, 16);
      kit.use('wood', 0xffffff);
      for (let k = 0; k < 14; k++) kit.tube([[x + (rnd() - 0.5) * 0.04, Y + 1.03, z + (rnd() - 0.5) * 0.04], [x + (rnd() - 0.5) * 0.09, Y + 1.24, z + (rnd() - 0.5) * 0.09]], 0.003, 4);
    }
  }
  // The kitchen: range with pots, shelves on the back wall, hood and duct.
  kit.pen.dirt = 0.6;
  const kz = Z0 + 1.2;
  kit.use('steel').box(X0, Y, kz, X0 + 0.75, Y + 0.88, kz + 3.4, 0.01);
  for (let i = 0; i < 4; i++) {
    const [x, z] = [X0 + 0.38, kz + 0.45 + i * 0.82];
    kit.use('rust').tube(Array.from({ length: 17 }, (_, k): P3 => [x + Math.sin((k / 16) * 6.2832) * 0.17, Y + 0.91, z + Math.cos((k / 16) * 6.2832) * 0.17]), 0.012, 6, 0, false);
    const [r, h] = [0.19 + rnd() * 0.05, 0.2 + rnd() * 0.22];
    kit.use('steel').spin([[r, 0], [r + 0.005, 0.02], [r + 0.005, h], [r + 0.015, h + 0.01], [r - 0.01, h + 0.012], [r - 0.012, 0.03], [0, 0.03]], x, Y + 0.93, z, 28);
    kit.use('film', 0xb99a5c, { rough: 0.4 }).spin([[r - 0.012, h * 0.8], [0, h * 0.8]], x, Y + 0.93, z, 20);
    kit.use('polymer', 0x2a6bff, { glow: 5 }).tube(Array.from({ length: 13 }, (_, k): P3 => [x + Math.sin((k / 12) * 6.2832) * 0.09, Y + 0.9, z + Math.cos((k / 12) * 6.2832) * 0.09]), 0.008, 5, 0, false);
  }
  kit.use('steel');
  kit.sheet(6, 2, (s, t): P3 => [X0 + 0.95 - t * 0.5, Y + 1.95 + t * 0.55, kz + 3.5 - s * 3.6], true);
  kit.box(X0 + 0.45, Y + 2.48, kz + 1.3, X0 + 0.9, TOP, kz + 1.9, 0.01);
  for (const h of [1.35, 1.72, 2.1]) {
    kit.use('steel').box(X0, Y + h, kz + 3.7, X0 + 0.3, Y + h + 0.02, Z1 - 0.2, 0.004);
    for (let z = kz + 3.8; z < Z1 - 0.35; z += 0.13 + rnd() * 0.05) {
      const [r, t] = [0.035 + rnd() * 0.025, 0.1 + rnd() * 0.16];
      kit.use(rnd() > 0.5 ? 'tile' : 'film', [0xe6dfcd, 0x7a2018, 0x365a4a, 0xb88a2e, 0x24303c, 0xd6d6d0][Math.floor(rnd() * 6)], { rough: 0.7 });
      kit.spin([[r * 0.9, 0], [r, 0.01], [r, t * 0.8], [r * 0.6, t], [0, t]], X0 + 0.14, Y + h + 0.02, z, 14);
    }
  }
  // A fridge with a lit door, stacked crates, hanging pans.
  kit.use('enamel', 0xb7bcbc).box(X0, Y, Z1 - 1.1, X0 + 0.7, Y + 1.2, Z1 - 0.3, 0.02);
  kit.use('steel').tube([[X0 + 0.9, Y + 2.2, Z0 + 0.4], [X0 + 0.9, Y + 2.2, Z1 - 0.6]], 0.012, 8);
  for (let i = 0; i < 9; i++) {
    const z = kz + 3.5 + i * 0.24;
    kit.use(i % 2 ? 'rust' : 'steel', 0xffffff, { rough: 0.6 }).tube([[X0 + 0.9, Y + 2.19, z], [X0 + 0.9, Y + 1.98, z]], 0.006, 5);
    kit.put(X0 + 0.9, Y + 1.88, z, 10, () => kit.spin([[0.1, 0], [0.105, 0.03], [0.1, 0.03], [0, 0.004]], 0, 0, 0, 18), 0, 88);
  }
  // Bare tubes over the counter and warm paper lanterns out front.
  for (const z of [Z0 + 1.9, Z0 + 4.2, Z0 + 6.4]) {
    kit.use('enamel', 0xdedbd0).box(X1 - 2.02, TOP - 0.16, z - 0.65, X1 - 1.9, TOP - 0.1, z + 0.65, 0.01);
    kit.use('polymer', 0xffd9a0, { glow: 14 }).tube([[X1 - 1.96, TOP - 0.19, z - 0.6], [X1 - 1.96, TOP - 0.19, z + 0.6]], 0.013, 8);
  }
  for (let i = 0; i < 4; i++) {
    const z = Z0 + 1 + i * 2;
    kit.use('film', 0xff5a28, { glow: 1.5, rough: 2 }).spin([[0.06, 0], [0.12, 0.05], [0.155, 0.12], [0.165, 0.2], [0.155, 0.28], [0.12, 0.35], [0.06, 0.4]], X1 + 0.32, TOP - 0.52, z, 24);
    kit.use('leather', 0x121212).spin([[0.065, -0.02], [0.065, 0.01], [0, 0.01]], X1 + 0.32, TOP - 0.52, z, 16).spin([[0.065, 0.39], [0.065, 0.42], [0, 0.42]], X1 + 0.32, TOP - 0.52, z, 16);
    kit.tube([[X1 + 0.32, TOP - 0.1, z], [X1 + 0.32, TOP + 0.2, z], [X1, TOP + 0.2, z]], 0.006, 5);
  }
}

/** The rest of the ground floor: shutters, doors, meters and the wall you can put your nose to. */
export function shopfronts(kit: Kit): void {
  const rnd = dice(9);
  const x = CORNER.housing[3];
  kit.pen.dirt = 1;
  // Tiled piers and a band of concrete over the shops.
  kit.use('concrete').box(x - 0.3, 3.6, -30, x + 0.12, 4.05, 10, 0.02);
  const shutter = (z0: number, z1: number, tint: number): void => {
    kit.use('worn', tint);
    const rows = 27;
    for (let i = 0; i < rows; i++) {
      // One slat of a rolling shutter: a rounded belly and a hooked joint.
      const y = 0.2 + i * 0.115;
      kit.sheet(1, 7, (s, t): P3 => [x - 0.17 + 0.021 * Math.pow(Math.sin(Math.min(1, t * 1.12) * Math.PI), 0.6) - (t > 0.9 ? 0.008 : 0), y + t * 0.115, z1 - s * (z1 - z0)]);
    }
    kit.use('zinc').box(x - 0.2, 0.15, z0 - 0.05, x - 0.1, 3.3, z0 + 0.02, 0.004).box(x - 0.2, 0.15, z1 - 0.02, x - 0.1, 3.3, z1 + 0.05, 0.004).box(x - 0.18, 0.15, z0, x - 0.13, 0.21, z1, 0.006);
    kit.use('worn', tint).box(x - 0.34, 3.25, z0 - 0.05, x - 0.05, 3.6, z1 + 0.05, 0.015);
    kit.use('steel').box(x - 0.15, 0.3, (z0 + z1) / 2 - 0.09, x - 0.125, 0.36, (z0 + z1) / 2 + 0.09, 0.006);
  };
  const pier = (z0: number, z1: number, tint: number): void => void kit.use('tile', tint).box(x - 0.3, 0, z0, x, 3.6, z1, 0.01);
  pier(9, 10, 0xaab2a6);
  shutter(5.2, 8.9, 0x5e7078);
  pier(3.0, 5.1, 0xb4b7a8);
  shutter(-1.2, 1.05, 0x7a8782);
  pier(1.15, 3.0, 0xb4b7a8);
  pier(-3, -1.3, 0x9fa99c);
  pier(-13.2, -11, 0x9fa99c);
  shutter(-17.4, -13.3, 0x74685a);
  pier(-18.6, -17.5, 0xaab2a6);
  shutter(-23.2, -18.7, 0x55625c);
  pier(-24.4, -23.3, 0xaab2a6);
  shutter(-29, -24.5, 0x6a6f74);
  pier(-30, -29.1, 0xaab2a6);
  // Half a meter from your nose: meter boxes, conduits, a tap, and bills pasted over bills.
  kit.pen.dirt = 0.75;
  for (const [y, z, w, h, tint] of [[1.55, 2.32, 0.34, 0.46, 0x7c8588], [1.62, 2.72, 0.26, 0.34, 0x9a9684], [1.05, 2.44, 0.22, 0.26, 0x5f6a5e]] as const) {
    kit.use('enamel', tint).box(x, y, z - w / 2, x + 0.13, y + h, z + w / 2, 0.012);
    kit.use('worn', tint).box(x + 0.128, y + 0.015, z - w / 2 + 0.012, x + 0.142, y + h - 0.015, z + w / 2 - 0.012, 0.005);
    kit.use('steel').spin([[0.016, 0], [0.016, 0.01], [0.012, 0.014], [0, 0.014]], 0, 0, 0, 4);
    for (const k of [0.12, 0.88]) kit.use('zinc').tube([[x + 0.14, y + h * k - 0.03, z - w / 2 + 0.01], [x + 0.14, y + h * k + 0.03, z - w / 2 + 0.01]], 0.007, 7);
    kit.use('steel').box(x + 0.14, y + h * 0.45, z + w / 2 - 0.05, x + 0.152, y + h * 0.55, z + w / 2 - 0.025, 0.004);
    for (let k = 0; k < 3; k++) {
      const at = z - w / 4 + (k * w) / 4;
      kit.use('zinc').tube([[x + 0.045, y + h, at], [x + 0.045, y + h + 0.1, at], [x + 0.03, 3.62, at + (k - 1) * 0.03]], 0.0125, 8, 0.05);
      kit.tube([[x + 0.045, y + h, at], [x + 0.045, y + h + 0.03, at]], 0.018, 8);
    }
  }
  kit.use('polymer', 0x0a0c0e, { rough: 0.3 }).box(x + 0.141, 1.79, 2.24, x + 0.146, 1.93, 2.4, 0.004);
  // A downpipe of cast iron in its brackets, painted three times.
  for (const [z, r, tint] of [[1.32, 0.056, 0x6b6f68], [1.5, 0.03, 0x8f8b7c], [2.96, 0.045, 0x59645f]] as const) {
    kit.use('worn', tint);
    for (let y = 0.05; y < 3.6; y += 1.75) {
      kit.tube([[x + r + 0.035, y, z], [x + r + 0.035, y + 1.75, z]], r, 18);
      kit.tube([[x + r + 0.035, y + 1.6, z], [x + r + 0.035, y + 1.73, z]], r * 1.2, 18);
      kit.box(x, y + 1.12, z - r - 0.045, x + 0.02, y + 1.17, z + r + 0.045, 0.004);
      kit.tube([[x + 0.01, y + 1.145, z - r - 0.01], [x + r + 0.035, y + 1.145, z - r - 0.006], [x + 2 * r + 0.04, y + 1.145, z], [x + r + 0.035, y + 1.145, z + r + 0.006], [x + 0.01, y + 1.145, z + r + 0.01]], 0.007, 6, 0.04);
    }
  }
  kit.use('leather', 0x18181b);
  for (let i = 0; i < 9; i++) {
    const z = 1.62 + i * 0.022 + rnd() * 0.01;
    kit.tube(Array.from({ length: 12 }, (_, k): P3 => [x + 0.018 + (i % 3) * 0.012 + rnd() * 0.004, 0.3 + k * 0.3, z + Math.sin(k * 0.7 + i) * 0.012]), 0.006 + (i % 3) * 0.0025, 6, 0, false);
  }
  for (let y = 0.7; y < 3.5; y += 0.62) kit.use('zinc').box(x, y, 1.59, x + 0.06, y + 0.02, 1.84, 0.003);
  // A caged lamp over the meters, for whoever reads them.
  kit.use('worn', 0x4a4f4e).box(x, 2.9, 2.08, x + 0.05, 3.06, 2.32, 0.01).tube([[x + 0.03, 3, 2.2], [x + 0.14, 3, 2.2], [x + 0.14, 2.96, 2.2]], 0.016, 8, 0.03);
  kit.use('polymer', 0xffd9a4, { glow: 20 }).spin([[0, 0], [0.034, 0.012], [0.042, 0.05], [0.036, 0.09], [0.02, 0.1]], x + 0.14, 2.86, 2.2, 16);
  kit.use('rust');
  for (let k = 0; k < 6; k++) kit.put(x + 0.14, 2.9, 2.2, k * 60, () => kit.tube([[0, -0.065, 0], [0.04, -0.055, 0], [0.056, 0, 0], [0.05, 0.06, 0]], 0.0028, 5, 0.02));
  // What people leave outside: crates, bags, a broom, gas bottles.
  for (let i = 0; i < 5; i++) crate(kit, -8.6 + (i % 2) * 0.04, 0.15 + i * 0.27, -11.35 + (i % 2) * 0.03, 4 + i * 3, [0x24455c, 0x7a2a20, 0x24455c, 0x8a7a30, 0x2f5a40][i]);
  for (let i = 0; i < 3; i++) crate(kit, -8.05, 0.15 + i * 0.27, -11.4, -8, [0x7a2a20, 0x2f5a40, 0x24455c][i]);
  for (let i = 0; i < 3; i++) {
    kit.use('worn', 0x9aa0a0).spin([[0.13, 0], [0.155, 0.03], [0.16, 0.1], [0.16, 0.95], [0.12, 1.08], [0.05, 1.13], [0.045, 1.2], [0, 1.2]], -8.72, 0.15, -2.55 + i * 0.36, 22);
    kit.use('rust').spin([[0.075, 1.13], [0.08, 1.28], [0.072, 1.28]], -8.72, 0.15, -2.55 + i * 0.36, 16);
  }
}

export function crate(kit: Kit, x: number, y: number, z: number, turn: number, tint: number): void {
  kit.put(x, y, z, turn, () => {
    kit.use('polymer', tint);
    const [w, h, d] = [0.18, 0.26, 0.26];
    for (const s of [-1, 1]) {
      for (const k of [0, 0.09, 0.225]) kit.box(s * w - 0.006, k, -d, s * w + 0.006, k + 0.03, d, 0.004).box(-w, k, s * d - 0.006, w, k + 0.03, s * d + 0.006, 0.004);
      for (let i = 0; i <= 8; i++) kit.box(s * w - 0.005, 0, -d + i * 0.0625, s * w + 0.005, h, -d + i * 0.0625 + 0.012, 0.003);
      for (let i = 0; i <= 5; i++) kit.box(-w + i * 0.068, 0, s * d - 0.005, -w + i * 0.068 + 0.012, h, s * d + 0.005, 0.003);
    }
    for (let i = 0; i <= 6; i++) kit.box(-w, 0, -d + i * 0.083, w, 0.01, -d + i * 0.083 + 0.02, 0.003);
  });
}
