import { CORNER } from '../../corner.ts';
import type { Windows } from './glass.ts';
import { cooler } from './housing.ts';
import { dice, type Kit } from './kit.ts';

type P3 = [number, number, number];

export const STREET_LAMPS: P3[] = [[-0.6, 6.1, 0.4], [0.4, 6.3, -25]];

/** The road and the sidewalks. Fine enough across to sink toward the gutters. */
export function road(kit: Kit): void {
  const [x0, , z0, x1, , z1] = CORNER.road;
  kit.use('asphalt').sheet(36, 60, (s, t): P3 => {
    const x = x0 + s * (x1 - x0);
    return [x, -0.035 * Math.pow(Math.abs(x) / x1, 3) - 0.004 * (1 + Math.cos(x * 4)), z1 - t * (z1 - z0)];
  });
  // It goes on behind you, to the wall with the big signs.
  kit.sheet(36, 12, (s, t): P3 => {
    const x = x0 + s * (x1 - x0);
    return [x, -0.035 * Math.pow(Math.abs(x) / x1, 3) - 0.004 * (1 + Math.cos(x * 4)), 26 - t * (26 - z1)];
  });
}
export function walks(kit: Kit): void {
  for (const [x0, , z0, x1, y, z1] of CORNER.walks) {
    const curb = x0 < 0 ? x1 : x0;
    kit.use('paving').sheet(8, 40, (s, t): P3 => {
      const x = x0 < 0 ? x0 + s * (x1 - 0.18 - x0) : x0 + 0.18 + s * (x1 - x0 - 0.18);
      return [x, y - 0.004 - 0.012 * (1 - Math.abs(x - curb) / 4.5), z1 - t * (z1 - z0)];
    });
    kit.sheet(8, 8, (s, t): P3 => {
      const x = x0 < 0 ? x0 + s * (x1 - 0.18 - x0) : x0 + 0.18 + s * (x1 - x0 - 0.18);
      return [x, y - 0.004 - 0.012 * (1 - Math.abs(x - curb) / 4.5), 30 - t * (30 - z1)];
    });
  }
}

export function furniture(kit: Kit, windows: Windows): void {
  const rnd = dice(5);
  kit.pen.dirt = 0.8;
  // Curb stones, 1 m each, none quite in line. Yellow paint left over on some.
  for (const side of [-1, 1]) for (let z = -90; z < 26; z++) {
    const [a, b] = [side * (4.5 - 0.004 * rnd()), side * (4.68 + 0.003 * rnd())];
    const lift = (rnd() - 0.5) * 0.008;
    kit.use('concrete', 0xffffff, { rough: 0.9 }).box(a, -0.2, z + 0.004, b, 0.148 + lift, z + 0.994, 0.018);
  }
  // Drain covers of cast iron in the gutters, and a round lid in the road.
  for (const z of [1.2, -7.5, -17, -28]) for (const side of [-1, 1]) {
    kit.use('rust', 0xffffff, { rough: 0.55 });
    const x = side * 4.24;
    kit.box(x - 0.24, -0.09, z - 0.4, x - 0.205, -0.02, z + 0.4, 0.004).box(x + 0.205, -0.09, z - 0.4, x + 0.24, -0.02, z + 0.4, 0.004);
    for (let k = 0; k <= 13; k++) kit.box(x - 0.21, -0.09, z - 0.4 + k * 0.0592, x + 0.21, -0.022, z - 0.375 + k * 0.0592, 0.004);
    kit.use('polymer', 0x050505).box(x - 0.23, -0.12, z - 0.4, x + 0.23, -0.085, z + 0.4, 0);
  }
  for (const [x, z] of [[0.9, 0.2], [-2.3, -9.5]]) {
    kit.use('rust', 0xffffff, { rough: 0.5, metal: 0.6 }).spin([[0.36, -0.03], [0.36, 0.002], [0.33, 0.004], [0.325, -0.006], [0, -0.006]], x, 0, z, 40);
    for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) if (Math.hypot(i, j) < 7.2 && (i + j) % 2 === 0) kit.put(x + i * 0.042, -0.006, z + j * 0.042, 45, () => kit.box(-0.012, 0, -0.012, 0.012, 0.007, 0.012, 0.003));
  }
  // Bollards and a railing keep cars off the left side.
  for (let z = -29; z < 12; z += 2.4) {
    if (z > -9 && z < -4) continue;
    kit.use('worn', 0x3a4246).tube([[-4.95, 0.13, z], [-4.95, 1.05, z]], 0.038, 12);
    kit.use('worn', 0xb9b4a4).tube([[-4.95, 0.86, z], [-4.95, 0.94, z]], 0.0395, 12, 0, false);
    if (z < -10 || z > 0) for (const h of [0.45, 0.98]) kit.use('worn', 0x3a4246).tube([[-4.95, h, z], [-4.95, h, z + 2.4]], 0.022, 8);
  }
  // The rail line: two girders with stiffeners, a deck between, pillars in the sidewalks.
  const [rx0, ry0, rz0, rx1, ry1, rz1] = CORNER.rail;
  kit.pen.dirt = 1;
  for (const z of [rz1, rz0]) {
    kit.use('worn', 0x4d5a5c);
    kit.box(rx0, ry0, z - 0.03, rx1, ry1, z + 0.03, 0.005).box(rx0, ry0, z - 0.35, rx1, ry0 + 0.07, z + 0.35, 0.01).box(rx0, ry1 - 0.07, z - 0.35, rx1, ry1, z + 0.35, 0.01);
    for (let x = rx0; x < rx1; x += 1.5) kit.box(x, ry0 + 0.06, z - 0.33, x + 0.03, ry1 - 0.06, z + 0.33, 0.004);
    kit.use('zinc');
    for (let x = rx0; x < rx1; x += 2) kit.tube([[x, ry1, z], [x, ry1 + 1.1, z]], 0.03, 6);
    for (const h of [0.55, 1.1]) kit.tube([[rx0, ry1 + h, z], [rx1, ry1 + h, z]], 0.025, 6);
  }
  kit.use('concrete').box(rx0, ry0 + 0.9, rz0, rx1, ry0 + 1.2, rz1, 0.02);
  for (let x = rx0; x < rx1; x += 3) kit.use('worn', 0x4d5a5c).box(x, ry0 + 0.1, rz0, x + 0.25, ry0 + 0.9, rz1, 0.01);
  for (const x of [-26, -6.6, 6.6, 26]) {
    kit.use('concrete').box(x - 0.8, 0, -43.7, x + 0.8, ry0 - 1, -41.3, 0.08).box(x - 1.6, ry0 - 1.1, -45.6, x + 1.6, ry0, -39.4, 0.08);
  }
  // Low houses fill what stands between the towers. They keep the street a street all the way down.
  const fill: [number, number, number, number, number, number, number][] = [
    [-22, -39, -9, 27, -30.6, 1, 0x7d7462], [-34, -62, -9, 38, -47, 1, 0x6d7072], [9, -60, 24, 32, -47, 0, 0x3a3f44], [-24, -90, -9.5, 52, -63, 1, 0x807a6d], [9.5, -92, 16, 46, -61, 1, 0x6a675e],
    [-9, -112, 9, 34, -93, 1, 0x74705f], [-42, -30, -23, 40, 8, 1, 0x6b665b], [-23, 10.5, -9, 30, 30, 1, 0x77705f], [9, 6.5, 30, 52, 30, 0, 0x30353a], [-9, 26, 9, 60, 40, 1, 0x6b6a66], [41, -34, 60, 48, 6, 1, 0x767061],
  ];
  fill.forEach(([x0, z0, x1, high, z1, kind, tint], i) => {
    const f = { bay: kind ? 3.2 : 1.8, floor: kind ? 3.1 : 4, kind: kind as 0 | 1, seed: 500 + i, awake: 0.45, far: 1 as const, wall: tint };
    windows.pane([x0, z1], [x1, z1], 0, high, f);
    windows.pane([x1, z1], [x1, z0], 0, high, { ...f, seed: 540 + i });
    windows.pane([x1, z0], [x0, z0], 0, high, { ...f, seed: 560 + i });
    windows.pane([x0, z0], [x0, z1], 0, high, { ...f, seed: 580 + i });
    kit.use('concrete', tint).box(x0, high, z0, x1, high + 0.9, z1, 0.03);
    for (let y = 4; y < high; y += kind ? 3.1 : 4) kit.box(x0 - 0.15, y - 0.12, z0 - 0.15, x1 + 0.15, y + 0.12, z1 + 0.15, 0.02);
    for (let k = 0; k < 7; k++) {
      const [x, z] = [x0 + rnd() * (x1 - x0 - 3), z0 + rnd() * (z1 - z0 - 3)];
      kit.use(rnd() > 0.5 ? 'worn' : 'zinc', 0x77797a).box(x, high, z, x + 1 + rnd() * 3, high + 1.5 + rnd() * 2.5, z + 1 + rnd() * 3, 0.03);
    }
    if (kind && (x1 === -9 || x1 === -9.5)) for (let k = 0; k < 46; k++) {
      const [y, z] = [4.6 + Math.floor(rnd() * ((high - 5) / 3.1)) * 3.1 + 0.3, z0 + 1 + rnd() * (z1 - z0 - 2)];
      kit.put(x1, y, z, 0, () => cooler(kit, rnd));
    }
  });
  // Poles with a transformer and too many wires, across the road and along it.
  for (const z of [-15.5, 11]) {
    kit.use('concrete').tube([[-5.4, 0, z], [-5.4, 9.8, z]], (t) => 0.17 - t * 0.05, 14);
    kit.use('zinc').box(-6.3, 8.9, z - 0.05, -4.5, 9, z + 0.05, 0.005).box(-6.1, 8.1, z - 0.05, -4.7, 8.2, z + 0.05, 0.005);
    kit.use('worn', 0x6f7672).spin([[0, 0], [0.28, 0], [0.3, 0.06], [0.3, 0.82], [0.24, 0.9], [0, 0.92]], -5.05, 6.8, z + 0.28, 22);
    kit.use('film', 0x8c5a3e, { rough: 0.6 });
    for (const x of [-6.2, -5.8, -5, -4.6]) kit.spin([[0.02, 0], [0.05, 0.03], [0.025, 0.06], [0.05, 0.09], [0.025, 0.12], [0.03, 0.17], [0, 0.18]], x, 9, z, 10);
  }
  const wire = (a: P3, b: P3, drop: number, r = 0.008): void => {
    kit.use('leather', 0x101012).tube(Array.from({ length: 22 }, (_, k): P3 => {
      const t = k / 21;
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * drop * t * (1 - t), a[2] + (b[2] - a[2]) * t];
    }), r, 5, 0, false);
  };
  // Street lamps hang over the middle of the road, each from two wires.
  for (const [x, y, z] of STREET_LAMPS) {
    wire([-8.9, y + 1.1, z], [x, y + 0.32, z], 0.05, 0.006);
    wire([x, y + 0.32, z], [9, y + 1.1, z], 0.05, 0.006);
    kit.use('worn', 0x565c5e).box(x - 0.36, y + 0.03, z - 0.15, x + 0.36, y + 0.13, z + 0.15, 0.03).box(x - 0.12, y + 0.12, z - 0.07, x + 0.12, y + 0.24, z + 0.07, 0.015).tube([[x, y + 0.2, z], [x, y + 0.34, z]], 0.012, 6);
    kit.use('polymer', 0xffe3bd, { glow: 38 });
    for (let k = 0; k < 6; k++) kit.box(x - 0.3 + k * 0.105, y + 0.018, z - 0.1, x - 0.225 + k * 0.105, y + 0.031, z + 0.1, 0.002);
  }
  for (const x of [-6.2, -5.8, -5, -4.6]) { wire([x, 9.15, 11], [x, 9.15, -15.5], 0.7); wire([x, 9.15, -15.5], [x, 9.6, -39], 0.6); }
  for (let i = 0; i < 9; i++) wire([-5.4, 7.4 + rnd() * 0.6, i % 2 ? -15.5 : 11], [-8.9, 5 + rnd() * 8, -30 + rnd() * 38], 0.4 + rnd());
  for (let i = 0; i < 12; i++) wire([-8.9, 8 + rnd() * 18, 6 - i * 3.1], [9, 9 + rnd() * 12, 5 - i * 3 - rnd() * 3], 0.5 + rnd() * 1.4, 0.007 + rnd() * 0.007);
}
