import type { IslandHouse } from '../../../content/island/index.ts';
import type { Builder } from '../../../lab/art/grow/city.ts';
import { plain, type Kit } from '../../../lab/art/grow/kit.ts';
import { pane } from '../../../lab/art/grow/newyork/tall.ts';
import { flat, lettering, onWall, type Landmark } from './common.ts';

// One World Trade Center: a square base of glass fins, eight tall triangles of glass that turn the square by 45 degrees, parapet, ring and spire. And the two memorial pools.
const GLASS = 0x6f8aa6, CX = -0.3, CZ = 1.6, A = 32.6, FOOT = 56.7, TOP = 417;
type P = [number, number, number];
const BASE: [number, number][] = [[-A, A], [A, A], [A, -A], [-A, -A]];

function tower(kit: Kit, fine: boolean): void {
  const corner = (i: number): P => [CX + BASE[i % 4][0], FOOT, CZ + BASE[i % 4][1]];
  // The corners of the top stand over the middle of each side of the base.
  const top = (i: number): P => [CX + (BASE[i % 4][0] + BASE[(i + 1) % 4][0]) / 2, TOP, CZ + (BASE[i % 4][1] + BASE[(i + 1) % 4][1]) / 2];
  const mid: P = [CX, 200, CZ];
  const slices = fine ? Math.round((TOP - FOOT) / 4) : 1;
  const mix = (p: P, q: P, t: number): P => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
  for (let i = 0; i < 4; i++) {
    // One triangle stands on its side of the base, the next on its point at the corner.
    for (const [a, b, c, d] of [[corner(i), corner(i + 1), top(i), top(i)], [corner(i + 1), corner(i + 1), top(i + 1), top(i)]] as [P, P, P, P][]) {
      for (let k = 0; k < slices; k++) {
        const [t0, t1] = [k / slices, (k + 1) / slices];
        const q: P[] = [mix(a, d, t0), mix(b, c, t0), mix(b, c, t1), mix(a, d, t1)];
        // Every floor shows as a line, and no two panes mirror the sky quite alike.
        kit.use('enamel', (k * 7 + i) % 5 === 0 ? 0x7c98b4 : GLASS, { metal: 1, rough: 0.07 });
        flat(kit, q, mid);
        if (!fine) continue;
        kit.use('zinc', 0x9fb2c2, { metal: 0.9, rough: 0.35 });
        const out = (p: P): P => [CX + (p[0] - CX) * 1.002, p[1], CZ + (p[2] - CZ) * 1.002];
        const up = (p: P): P => [p[0], p[1] + 0.25, p[2]];
        flat(kit, [out(q[0]), out(q[1]), up(out(q[1])), up(out(q[0]))], mid);
      }
    }
    // The edges between the triangles, bright as the real ones are.
    if (fine) {
      kit.use('zinc', 0xdce4ea, { metal: 1, rough: 0.25 });
      kit.tube([corner(i), top(i)], 0.35, 4, 0, false).tube([corner(i + 1), top(i)], 0.35, 4, 0, false);
    }
  }
}

/** Floors with their lights on, a stretch here and there along the four upright triangles. */
function floors(kit: Kit): void {
  for (let i = 0; i < 4; i++) kit.put(CX, 0, CZ, i * 90, () => {
    for (let y = FOOT + 6, n = i * 17; y < TOP - 30; y += 4, n++) {
      // The triangle on this side narrows from the whole side at its foot to a point, and leans in to half a side's depth.
      const t = (y - FOOT) / (TOP - FOOT), half = A * (1 - t), z = A - (A * t) / 2;
      for (let x = -half + 0.5, k = 0; x < half - 5; x += 6, k++) {
        if ((n * 7 + k * 13) % 11 > 2) continue;
        kit.use('enamel', 0x4a4234, { glow: 1.6, rough: 0.2 });
        flat(kit, [[x, y, z + 0.12], [x + 4.5, y, z + 0.12], [x + 4.5, y + 1.6, z + 0.12 - (1.6 * A) / 2 / (TOP - FOOT)], [x, y + 1.6, z + 0.12 - (1.6 * A) / 2 / (TOP - FOOT)]], [0, y, 0]);
      }
    }
  });
}

/** The parapet, the ring and the spire. */
function spire(kit: Kit): void {
  const h = A / Math.SQRT2 - 0.1;
  kit.use('zinc', 0xbcc8d2, { metal: 0.8, rough: 0.3, glow: 0.7 });
  kit.put(CX, 0, CZ, 45, () => { for (const s of [-1, 1]) { kit.box(-h, TOP, s * h - 0.3, h, TOP + 4, s * h + 0.3, 0); kit.box(s * h - 0.3, TOP, -h, s * h + 0.3, TOP + 4, h, 0); } });
  kit.use('enamel', 0x6c7074, { metal: 0, rough: 1.6 });
  kit.put(CX, 0, CZ, 45, () => kit.box(-h, TOP - 0.4, -h, h, TOP, h, 0));
  // The three rings that the light of the beacon stands in.
  kit.use('zinc', 0xd8dde2, { metal: 0.9, rough: 0.35, glow: 0.4 });
  kit.spin([[8, 0], [9, 0], [9, 2.5], [8, 2.5]], CX, 420, CZ, 16).spin([[5, 0], [5.6, 0], [5.6, 2], [5, 2]], CX, 427, CZ, 12);
  kit.spin([[3.2, 0], [2.6, 20], [2, 20.5], [1.5, 60], [1, 61], [0.65, 95], [0.25, 96], [0.2, 118]], CX, TOP, CZ, 8);
  kit.use('enamel', 0xffffff, { glow: 30 });
  kit.box(CX - 0.6, 534, CZ - 0.6, CX + 0.6, 537, CZ + 0.6, 0);
  kit.use('enamel', 0xff2a20, { glow: 25 });
  kit.box(CX - 0.25, 540, CZ - 0.25, CX + 0.25, 541, CZ + 0.25, 0);
}

function build(b: Builder, h: IslandHouse): void {
  BASE.forEach(([x0, z0], i) => {
    const [x1, z1] = BASE[(i + 1) % 4], a: [number, number] = [CX + x0, CZ + z0], c: [number, number] = [CX + x1, CZ + z1], long = A * 2;
    if (b.far) {
      b.windows.pane(a, c, 0, 18, { bay: 3.2, floor: 18, kind: 0, seed: i, awake: 0.95, far: 1, wall: 0x93a4b0 });
      onWall(b.kit, a, c, () => {
        const kit = b.kit;
        kit.use('enamel', 0x8296a8, { metal: 0.9, rough: 0.18 });
        pane(kit, 0, 18, long, FOOT, 0.02);
        // Glass fins, each a little turned from the next, which glitter.
        for (let k = 0; k * 1.5 < long; k++) {
          kit.use('zinc', k % 3 === 0 ? 0xe4eef4 : 0xaec0cc, { metal: 1, rough: 0.2, glow: k % 3 === 0 ? 0.3 : 0 });
          kit.put(k * 1.5 + 0.4, 0, 0.05, (k % 2 ? 1 : -1) * 22, () => pane(kit, 0, 18, 0.9, FOOT, 0.25));
        }
        kit.use('granite', 0x9a9ea2);
        plain(kit, true)(0, 17.4, 0, long, 18.4, 0.6, 0.03);
      });
    }
    if (b.near) onWall(b.fine, a, c, () => {
      b.fine.use('zinc', 0xb8c0c6, { metal: 1, rough: 0.3 });
      for (let x = 0; x <= long; x += 3.2) b.fine.box(x - 0.06, 0, 0, x + 0.06, 18, 0.3, 0.01);
    });
    if (b.far && i === 0) onWall(b.kit, a, c, () => {
      b.kit.use('zinc', 0xdfe6ec, { metal: 1, rough: 0.3, glow: 0.8 });
      lettering(b.kit, 'ONE WORLD TRADE CENTER', long / 2, 19.2, 0.7, 1.5);
    });
  });
  if (!b.far) return;
  tower(b.kit, true);
  floors(b.kit);
  spire(b.kit);
  for (const [x, z] of [[-68, 4665], [-15, 4760]]) pool(b.kit, x - h.x, z - h.z);
}

/** A square pit of black water with water falling down its walls, and a low bronze wall with the names around it. */
function pool(kit: Kit, x: number, z: number): void {
  const half = 29;
  kit.use('enamel', 0x07090b, { rough: 0.03 });
  kit.box(x - half, 0.02, z - half, x + half, 0.06, z + half, 0);
  kit.use('enamel', 0x020303);
  kit.box(x - 8, 0.06, z - 8, x + 8, 0.09, z + 8, 0);
  for (let side = 0; side < 4; side++) kit.put(x, 0, z, side * 90, () => {
    kit.use('zinc', 0x4a3a28, { metal: 0.9, rough: 0.45 });
    kit.box(-half - 1.4, 0, half, half + 1.4, 1.05, half + 0.5, 0.03).box(-half - 1.4, 1.05, half - 0.15, half + 1.4, 1.2, half + 1.4, 0.04);
    // White threads of water, lit from below at night.
    kit.use('polymer', 0xdfeef6, { glow: 0.8 });
    for (let s = -half + 0.5; s < half; s += 0.9) kit.box(s, 0.08, half - 2.4, s + 0.25, 0.1, half - 0.2, 0);
  });
}

export const trade: Landmark = {
  build,
  far: { none: true },
  crown(kit) {
    kit.use('enamel', 0x8296a8, { metal: 1, rough: 0.2 });
    kit.box(CX - A, 0, CZ - A, CX + A, FOOT, CZ + A, 0);
    tower(kit, false);
    spire(kit);
  },
};
