import type { Part } from '../cells.ts';
import type { Builder } from '../city.ts';
import { plain, type Kit } from '../kit.ts';
import type { Skin } from '../surfaces.ts';
import type { Front } from './manner.ts';
import { OWN } from './tools.ts';

/** What the old houses of New York share: a wall whose paint tells brick from stone, crowns hung meter by meter, and corners. */
export type P3 = [number, number, number];

/** Whether a wall's color is dressed stone rather than brick: pale, and with little red in it. */
export const isStone = (c: number): boolean => c >> 16 > 0x90 && (c >> 16) - (c & 255) < 40;

/** A triangle or a quad seen from the side its corners run counterclockwise on. */
export function flat(kit: Kit, ...p: P3[]): void {
  const [a, b, c] = p;
  const [u, v] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]];
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = Math.hypot(...n) || 1;
  kit.face(...p.map((q) => kit.vertex(...q, n[0] / l, n[1] / l, n[2] / l)));
}

/** A gable: a triangle of `high` over a base from x0 to x1, standing `out` from the wall, with a molding along each slope. */
export function gable(kit: Kit, near: boolean, x0: number, x1: number, y: number, high: number, out: number): void {
  const mid = (x0 + x1) / 2;
  flat(kit, [x0, y, out], [x1, y, out], [mid, y + high, out]);
  flat(kit, [x0, y, 0], [x0, y, out], [mid, y + high, out], [mid, y + high, 0]);
  flat(kit, [mid, y + high, 0], [mid, y + high, out], [x1, y, out], [x1, y, 0]);
  if (near) for (const x of [x0, x1]) kit.tube([[x, y, out + 0.01], [mid, y + high, out + 0.01]], 0.03, 4, 0, false);
}

/** Hangs parts drawn one meter wide along a top edge, and one of them per meter. `pick` may give nothing for a meter. */
export function line(b: Builder, { a, b: c }: Front, y: number, pick: (k: number, many: number) => [part: string, tint: number][]): void {
  const many = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1])));
  const wall = b.wall(a, c, y, y + 1, 1, many, { bay: 1, floor: 1, kind: 2, seed: 1, awake: 0, far: 1, wall: 0 }, 0);
  for (let k = 0; k < many; k++) for (const [part, tint] of pick(k, many)) b.cells.hang(part, wall, k, 0, [1, 1], tint);
}

/** Like `along`, into what is only drawn near you. */
export function near(b: Builder, { a, b: c, y0 }: Front, what: (kit: Kit, long: number) => void): void {
  const long = Math.hypot(c[0] - a[0], c[1] - a[1]);
  b.fine.put(a[0], y0, a[1], (Math.atan2(-(c[1] - a[1]), c[0] - a[0]) * 180) / Math.PI, () => what(b.fine, long));
}

export const cornerOf = (skin: Skin): Part => ({
  draw(kit, isNear) {
    kit.use(skin, OWN);
    plain(kit, isNear)(-0.5, 0.002, -0.5, 0.5, 0.998, 0.5, 0);
  },
});

/** A row of iron pickets with a rail over them, from x0 to x1. */
export function railing(kit: Kit, x0: number, x1: number, z: number, y: number, high: number, gap = 0.13): void {
  const n = Math.max(1, Math.round((x1 - x0) / gap));
  for (let k = 0; k <= n; k++) kit.box(x0 + ((x1 - x0) * k) / n - 0.009, y, z - 0.009, x0 + ((x1 - x0) * k) / n + 0.009, y + high, z + 0.009, 0);
  kit.box(x0 - 0.02, y + high, z - 0.022, x1 + 0.02, y + high + 0.035, z + 0.022, 0);
  kit.box(x0, y + 0.1, z - 0.015, x1, y + 0.125, z + 0.015, 0);
}
