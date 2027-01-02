import type { Builder } from '../city.ts';
import { plain, type Kit } from '../kit.ts';
import type { Skin } from '../surfaces.ts';
import type { Front, Manner } from './manner.ts';

/** The paint a part was hung with. */
export const OWN = 0xffffff;
export type Hole = [x0: number, y0: number, x1: number, y1: number];

/** Runs `what` with x along the front, y up from its foot and z out to the street. It gets how long the front is. */
export function along(b: Builder, { a, b: c, y0 }: Front, what: (kit: Kit, long: number) => void): void {
  const long = Math.hypot(c[0] - a[0], c[1] - a[1]);
  b.kit.put(a[0], y0, a[1], (Math.atan2(-(c[1] - a[1]), c[0] - a[0]) * 180) / Math.PI, () => what(b.kit, long));
}
/** The glass of a manner in meters. */
export const holeOf = ([B, F]: Manner['size'], [x0, y0, x1, y1]: Manner['glass']): Hole => [x0 * B, y0 * F, x1 * B, y1 * F];

/** A bay of wall with a hole for the window. */
export function around(kit: Kit, near: boolean, [B, F]: Manner['size'], [x0, y0, x1, y1]: Hole, thick: number, skin: Skin, tint = OWN): void {
  const box = plain(kit, near);
  kit.use(skin, tint);
  box(0, 0, -0.02, B, y0, thick, 0);
  box(0, y1, -0.02, B, F, thick, 0);
  box(0, y0, -0.02, x0, y1, thick, 0);
  box(x1, y0, -0.02, B, y1, thick, 0);
}
/** A frame of wood or iron in a hole. */
export function framed(kit: Kit, [x0, y0, x1, y1]: Hole, wide: number, out: number): void {
  for (const [a, b, c, d] of [[x0, y0, x0 + wide, y1], [x1 - wide, y0, x1, y1], [x0, y0, x1, y0 + wide], [x0, y1 - wide, x1, y1]]) kit.box(a, b, 0, c, d, out, 0.006);
}
/** Two sashes, the upper one in front, as almost every old window here has them. */
export function sashes(kit: Kit, h: Hole, tint: number): void {
  const mid = (h[1] + h[3]) / 2;
  kit.use('enamel', tint);
  framed(kit, [h[0], mid - 0.03, h[2], h[3]], 0.05, 0.07);
  framed(kit, [h[0], h[1], h[2], mid + 0.02], 0.05, 0.035);
}
