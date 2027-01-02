import type { Wall } from '../cells.ts';
import type { Builder } from '../city.ts';
import type { Kit } from '../kit.ts';
import type { Skin } from '../surfaces.ts';
import type { Front } from './manner.ts';
import { around, OWN, type Hole } from './tools.ts';

/* What the tall masonry houses share. */

/** A flat piece that faces the street: two triangles, for what is only ever seen from afar. */
export function pane(kit: Kit, x0: number, y0: number, x1: number, y1: number, z: number): void {
  kit.face(kit.vertex(x0, y0, z, 0, 0, 1), kit.vertex(x1, y0, z, 0, 0, 1), kit.vertex(x1, y1, z, 0, 0, 1), kit.vertex(x0, y1, z, 0, 0, 1));
}
/** From far off a face this much further out than the near one keeps clear of the glass behind it. Closer together they flicker. */
export const PUSH = 0.07;
/** A bay of wall with its hole. Far off it is only its face, since a tower has a thousand of them. */
export function wallOf(kit: Kit, near: boolean, [B, F]: readonly [number, number], hole: Hole, thick: number, skin: Skin, tint = OWN): void {
  if (near) return around(kit, near, [B, F], hole, thick, skin, tint);
  const [x0, y0, x1, y1] = hole;
  kit.use(skin, tint);
  pane(kit, 0, 0, B, y0, thick + PUSH);
  pane(kit, 0, y1, B, F, thick + PUSH);
  pane(kit, 0, y0, x0, y1, thick + PUSH);
  pane(kit, x1, y0, B, y1, thick + PUSH);
}
export const lengthOf = ({ a, b }: Front): number => Math.hypot(b[0] - a[0], b[1] - a[1]);
/** How high over the sidewalk floor `j` of a front starts. */
export const levelOf = (front: Front, j: number): number => front.y0 + (j * (front.y1 - front.y0)) / front.floors;
/** A grid on a front for parts that the builder doesn't dress: tops and ground floors. Kind 2 grows out of a roof, 5 out of a wall. */
export function gridOf(b: Builder, front: Front, y0: number, y1: number, floors: number, bays: number, kind: 2 | 5): Wall {
  return b.wall(front.a, front.b, y0, y1, floors, bays, { bay: 1, floor: 1, kind, seed: front.seed, awake: kind === 2 ? 0 : 0.5, far: 1, wall: 0 }, 0);
}
/** A part that lines the top of a front, one to a bay. It was drawn a meter high. */
export function line(b: Builder, front: Front, part: string, wide: number, tint: number, bays = front.bays): void {
  const wall = gridOf(b, front, front.y1, front.y1 + 1, 1, bays, 2);
  for (let i = 0; i < bays; i++) b.cells.hang(part, wall, i, 0, [wide, 1], tint);
}
/** Runs `what` on a kit with x along the front, y up from its foot and z out to the street. */
export function onFront(kit: Kit, { a, b, y0 }: Front, what: (long: number) => void): void {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  kit.put(a[0], y0, a[1], (Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / Math.PI, () => what(long));
}
