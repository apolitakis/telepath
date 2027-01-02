import type { IslandHouse } from '../../../content/island/index.ts';
import type { Builder } from '../../../lab/art/grow/city.ts';
import type { Kit } from '../../../lab/art/grow/kit.ts';
import { pane } from '../../../lab/art/grow/newyork/tall.ts';
import { flat, glass, lids, onWall, rib, runs, type Landmark, type Run } from './common.ts';

// Chrysler Building: white and dark gray brick, the frieze of wheels under the 31st floor, steel eagles at the 61st and the crown of seven steel arches with triangular windows.
const WHITE = 0xd4d2ca, GRAY = 0x4c4e52, STEEL = 0xdfe3e6, FLOOR = 3.5;
const CX = 4.75, CZ = 2.65;
/** Where the shaft ends and the crown begins, and where the frieze runs. */
const CROWN = 224, FRIEZE = 112;

function wall(b: Builder, r: Run): void {
  const { long, y0, y1, seed } = r, many = Math.max(1, Math.round(long / 2.6)), m = long / many, pier = 0.9;
  const floors = Math.max(1, Math.round((y1 - y0) / FLOOR)), f = (y1 - y0) / floors;
  // The corners have no windows to the edge: dark brick runs around them in stripes.
  const corner = long > 10 && y0 > 30 ? 3 : 0;
  if (b.far) onWall(b.kit, r.a, r.b, () => {
    const kit = b.kit;
    for (let j = 0; j < floors; j++) {
      const y = y0 + j * f;
      kit.use('polymer', GRAY);
      pane(kit, corner, y, long - corner, y + f * 0.3, 0.05);
      if (!corner) continue;
      for (const x of [0, long - corner]) {
        kit.use('polymer', WHITE);
        pane(kit, x, y, x + corner, y + f * 0.55, 0.07);
        kit.use('polymer', GRAY);
        pane(kit, x, y + f * 0.55, x + corner, y + f, 0.07);
      }
    }
    kit.use('polymer', WHITE);
    for (let i = 0; i <= many; i++) {
      const x = i * m;
      if (x < corner - 0.1 || x > long - corner + 0.1) continue;
      (long < 8 ? pane : rib)(kit, Math.max(0, x - pier / 2), y0, Math.min(long, x + pier / 2), y1 + 0.5, 0.25);
    }
    rib(kit, 0, y1 - 0.5, long, y1 + 0.2, 0.3);
    // The base is clad in black granite.
    if (y0 < 0.5) { kit.use('granite', 0x222326); rib(kit, 0, 0, long, 1.4, 0.35); rib(kit, 0, 5.4, long, 6.4, 0.38); }
    if (y0 < FRIEZE - 6 && y1 > FRIEZE + 1) frieze(kit, long);
  });
  if (b.far) glass(b, r, corner, long - corner, y0, y1, m, f, GRAY, seed, 0.3);
}

/** A dark band with hubcaps and the wheels under them. */
function frieze(kit: Kit, long: number): void {
  kit.use('polymer', GRAY);
  rib(kit, 0, FRIEZE - 5, long, FRIEZE, 0.34);
  for (let x = 2.6; x < long - 2; x += 5.2) {
    kit.use('polymer', WHITE);
    kit.put(x, FRIEZE - 2.8, 0.36, 0, () => kit.spin([[1.7, 0], [1.7, 0.08], [1.25, 0.1]], 0, 0, 0, 8), 90);
    kit.use('zinc', STEEL, { metal: 1, rough: 0.3 });
    kit.put(x, FRIEZE - 2.8, 0.44, 0, () => kit.spin([[0.75, 0], [0.5, 0.18], [0.05, 0.25]], 0, 0, 0, 6), 90);
    kit.use('polymer', WHITE);
    for (const s of [-1, 1]) kit.box(x + s * 1.9, FRIEZE - 1.3, 0.3, x + s * 2.55, FRIEZE - 1, 0.42, 0);
  }
}

/** One of the eagles, its body out along +z from the corner, some 5 m long. */
function eagle(kit: Kit): void {
  kit.use('zinc', STEEL, { metal: 1, rough: 0.28, glow: 0.35 });
  kit.box(-0.9, -2.2, -0.5, 0.9, 0, 2.2, 0.3);
  kit.box(-0.55, -0.9, 2, 0.55, 0.15, 4.6, 0.25);
  kit.box(-0.65, -0.35, 4.4, 0.65, 0.65, 5.8, 0.25);
  kit.put(0, 0.05, 5.7, 0, () => kit.box(-0.22, -0.25, 0, 0.22, 0.2, 1, 0.1), 28);
  // Wings folded back, in steps.
  for (const s of [-1, 1]) for (const [k, y] of [[0, 0], [1, -0.65], [2, -1.3]]) kit.box(s * 0.9, y - 0.5, -0.6, s * (1.9 - k * 0.3), y, 3.4 - k * 0.9, 0.1);
}

/** The seven arches of the crown on all four sides, and the needle. The far one has fewer points along its curves. */
const LEVELS: [half: number, y: number, high: number][] = [[11.2, 224, 14], [9.7, 235, 13], [8.2, 245, 12], [6.7, 254, 11], [5.2, 262, 10], [3.8, 269, 9], [2.5, 275, 8]];
function crownOf(kit: Kit, fine: boolean): void {
  const steps = fine ? 10 : 8;
  for (let k = 0; k < LEVELS.length; k++) {
    const [half, y, high] = LEVELS[k];
    for (let face = 0; face < 4; face++) kit.put(CX, 0, CZ, face * 90, () => {
      // A parabola from corner to corner, its face out at `half`, its back running in to the middle.
      const at = (i: number, z: number): [number, number, number] => { const t = (i / steps) * 2 - 1; return [t * half, y + high * (1 - t * t) ** 0.6, z]; };
      kit.use('polymer', 0xb9c0c6, { metal: 0.15, rough: 0.5, glow: 0.12 });
      for (let i = 0; i < steps; i++) {
        flat(kit, [[at(i, half)[0], y - 1, half], [at(i + 1, half)[0], y - 1, half], at(i + 1, half), at(i, half)], [0, y, 0]);
        kit.use('polymer', 0x939aa2, { metal: 0.3, rough: 0.5 });
        flat(kit, [at(i, half), at(i + 1, half), at(i + 1, 0), at(i, 0)], [0, y - 20, half / 2]);
        kit.use('polymer', 0xb9c0c6, { metal: 0.15, rough: 0.5, glow: 0.12 });
      }
      // The rim of the arch catches the light.
      if (fine) kit.tube(Array.from({ length: steps + 1 }, (_, i) => at(i, half + 0.08)), 0.18, 3, 0, false);
      // Triangular windows around the sunburst.
      const many = k < 2 ? 9 : k < 5 ? 7 : 5;
      kit.use('enamel', 0x8a8266, { glow: 2.2, rough: 0.2 });
      for (let n = 0; n < many; n++) {
        const t = ((n + 0.5) / many) * 1.6 - 0.8, tip = y + high * (1 - t * t) ** 0.6 - 0.9, foot = y + (tip - y) * 0.5, w = (half * 0.8) / many;
        flat(kit, [[t * half * 0.9 - w * 0.8, foot, half + 0.14], [t * half * 0.9 + w * 0.8, foot, half + 0.14], [t * half * 0.98, tip, half + 0.14]], [t * half, foot, 0]);
      }
    });
  }
  kit.use('zinc', STEEL, { metal: 0.9, rough: 0.3, glow: 0.6 });
  kit.spin([[2, 0], [1.5, 6], [0.9, 14], [0.45, 24], [0.22, 34], [0.04, 40]], CX, 279, CZ, 8);
}

function build(b: Builder, h: IslandHouse): void {
  for (const r of runs(h, CROWN)) wall(b, r);
  if (!b.far) return;
  b.kit.use('concrete', 0x8a8a86);
  lids(b.kit, h, CROWN);
  crownOf(b.kit, true);
  // Eagles at the corners of the 61st floor, and the winged radiator caps at the corners of the frieze.
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    b.kit.put(CX + sx * 10.8, CROWN - 0.5, CZ + sz * 10.6, (Math.atan2(sx, sz) * 180) / Math.PI, () => eagle(b.kit));
    b.kit.use('zinc', STEEL, { metal: 1, rough: 0.3 });
    const [x, z] = [sx > 0 ? 19.4 : -9.9, sz > 0 ? 20.7 : -14.9];
    b.kit.put(x, FRIEZE, z, (Math.atan2(sx, sz) * 180) / Math.PI, () => {
      b.kit.spin([[0.7, 0], [0.5, 0.6], [0.8, 1.4], [0.15, 2]], 0, 0, 0, 10);
      for (const s of [-1, 1]) for (const [w, y] of [[2.6, 1.6], [2, 2.1], [1.4, 2.6]]) b.kit.box(s * 0.3, y, -0.15, s * w, y + 0.35, 0.15, 0.08);
    });
  }
}

export const chrysler: Landmark = {
  build,
  far: { wall: WHITE, bay: 2.6, cut: CROWN },
  crown(kit) {
    crownOf(kit, false);
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      kit.use('zinc', STEEL, { metal: 1, glow: 0.3 });
      kit.put(CX + sx * 10.8, CROWN - 0.5, CZ + sz * 10.6, (Math.atan2(sx, sz) * 180) / Math.PI, () => kit.box(-1.2, -2, 0, 1.2, 0.3, 5.5, 0));
    }
  },
};
