import type { Sheet } from './area.ts';
import type { Box, Skin } from './shape.ts';

/** One side of one box, as drawn and as lit. */
export interface Face {
  box: number;
  skin: Skin;
  /** 0 x, 1 y, 2 z, and which way it looks along that. */
  axis: 0 | 1 | 2;
  sign: 1 | -1;
  /** Where it lies along its axis, and its reach along the other two (in the order x, y, z). */
  at: number;
  u0: number; v0: number; u1: number; v1: number;
  /** Whether each side ends in the open, in the order u0, u1, v0, v1. Those get a worn, rounded edge. */
  open: [boolean, boolean, boolean, boolean];
  /** Its patch of the light map, in texels. */
  lx: number; ly: number; lw: number; lh: number;
}

const lo = (b: Box, k: number): number => (k === 0 ? b.x0 : k === 1 ? b.y0 : b.z0);
const hi = (b: Box, k: number): number => (k === 0 ? b.x1 : k === 1 ? b.y1 : b.z1);

/** The two axes a face spreads over. */
export const SPREAD = [[2, 1], [0, 2], [0, 1]] as const;

/** Every side of the block that can be seen, each with its place in the light map. The game and the light baker share it. */
export function facesOf(boxes: readonly Box[], sheet: Sheet): { faces: Face[]; height: number } {
  const solid = boxes.filter((b) => !b.hidden && !b.soft && !b.clear && !b.plan);
  // Only what stands over the same few meters of ground can cover a point.
  const SPAN = 8;
  const near = new Map<number, Box[]>();
  const key = (x: number, z: number): number => Math.floor(x / SPAN) * 4096 + Math.floor(z / SPAN);
  for (const b of solid) for (let x = Math.floor(b.x0 / SPAN); x <= Math.floor(b.x1 / SPAN); x++) for (let z = Math.floor(b.z0 / SPAN); z <= Math.floor(b.z1 / SPAN); z++) {
    const k = x * 4096 + z;
    const list = near.get(k);
    if (list) list.push(b);
    else near.set(k, [b]);
  }
  const inside = (p: number[], but: Box): boolean =>
    (near.get(key(p[0], p[2])) ?? []).some((b) => b !== but && p[0] > b.x0 && p[0] < b.x1 && p[1] > b.y0 && p[1] < b.y1 && p[2] > b.z0 && p[2] < b.z1);
  const faces: Face[] = [];
  boxes.forEach((b, i) => {
    // What has an outline of its own is drawn by itself, see src/render/outlined.ts.
    if (b.hidden || b.soft || b.plan || b.skin === 'glass') return;
    for (const axis of [0, 1, 2] as const) {
      const [ku, kv] = SPREAD[axis];
      const [u0, u1, v0, v1] = [lo(b, ku), hi(b, ku), lo(b, kv), hi(b, kv)];
      for (const sign of [1, -1] as const) {
        const at = sign > 0 ? hi(b, axis) : lo(b, axis);
        const point = (u: number, v: number, out: number): number[] => {
          const p = [0, 0, 0];
          p[axis] = at + sign * out;
          p[ku] = u;
          p[kv] = v;
          return p;
        };
        // A side pressed against something else is never seen.
        let seen = false;
        // The road of a whole tile is open only between its blocks, so there are more places to ask at. Where light is baked, this must stay as it was.
        const asked = (long: number): number => Math.min(sheet.density ? 12 : Math.max(12, Math.ceil(long / 2)), 2 + Math.ceil(long));
        const [nu, nv] = [asked(u1 - u0), asked(v1 - v0)];
        for (let a = 0; a < nu && !seen; a++) for (let c = 0; c < nv && !seen; c++) {
          seen = !inside(point(u0 + ((u1 - u0) * (a + 0.5)) / nu, v0 + ((v1 - v0) * (c + 0.5)) / nv, 0.01), b);
        }
        if (!seen || (axis === 1 && sign < 0 && b.y0 <= 0 && !sheet.deep)) continue;
        const [mu, mv] = [(u0 + u1) / 2, (v0 + v1) / 2];
        const free = (u: number, v: number): boolean => !inside(point(u, v, -0.02), b) && !inside(point(u, v, 0.02), b);
        faces.push({
          box: i, skin: b.skin, axis, sign, at, u0, v0, u1, v1,
          open: [free(u0 - 0.02, mv), free(u1 + 0.02, mv), free(mu, v0 - 0.02), free(mu, v1 + 0.02)],
          lx: 0, ly: 0, lw: Math.min(sheet.most, Math.ceil((u1 - u0) * sheet.density) + 1), lh: Math.min(sheet.most, Math.ceil((v1 - v0) * sheet.density) + 1),
        });
      }
    }
  });
  // Shelves, tallest first. What lies across the canal comes after, so the light of older looks still fits.
  const across = (f: Face): number => Number(boxes[f.box].z0 > sheet.between);
  let [x, y, tall] = [0, 0, 0];
  for (const f of faces.toSorted((a, b) => across(a) - across(b) || b.lh - a.lh || b.lw - a.lw)) {
    if (x + f.lw > sheet.width) {
      y += tall;
      x = tall = 0;
    }
    f.lx = x;
    f.ly = y;
    x += f.lw;
    tall = Math.max(tall, f.lh);
  }
  return { faces, height: y + tall };
}
