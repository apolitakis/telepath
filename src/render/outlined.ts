import type { Box } from '../content/shape.ts';
import { SKINS } from './night-surfaces.ts';

/** Where the corners of whatever block.ts draws go. */
export interface Corners { position: number[]; normal: number[]; edges: number[]; foot: number[]; skin: number[]; index: number[] }

/**
 * The boxes that aren't square to the map, such as the ground along a river: a lid in the shape of their outline, and a wall for each of its
 * sides. `from` is how many corners the mesh has before these.
 */
export function outlinedCorners(boxes: readonly Box[], from: number): Corners {
  const out: Corners = { position: [], normal: [], edges: [], foot: [], skin: [], index: [] };
  let n = from;
  const corner = (b: Box, x: number, y: number, z: number, nx: number, ny: number, nz: number, tall: boolean): void => {
    out.position.push(x, y, z);
    out.normal.push(Math.round(nx * 127), Math.round(ny * 127), Math.round(nz * 127));
    out.edges.push(9, 9, 9, 9);
    out.foot.push(y - b.y0, b.y1 - y);
    out.skin.push(SKINS.indexOf(b.skin) + (tall ? 64 : 0));
    n++;
  };
  for (const b of boxes) {
    if (!b.plan || b.hidden) continue;
    const q = b.plan, many = q.length / 2;
    // Which way round the outline goes, seen from above.
    let turn = 0;
    for (let i = 0, j = many - 1; i < many; j = i++) turn += q[j * 2] * q[i * 2 + 1] - q[i * 2] * q[j * 2 + 1];
    const way = turn > 0 ? 1 : -1, top = n;
    for (let i = 0; i < many; i++) corner(b, q[i * 2], b.y1, q[i * 2 + 1], 0, 1, 0, false);
    for (let i = 1; i + 1 < many; i++) out.index.push(top, ...(way > 0 ? [top + i + 1, top + i] : [top + i, top + i + 1]));
    for (let i = 0, j = many - 1; i < many; j = i++) {
      const [ax, az, bx, bz] = [q[j * 2], q[j * 2 + 1], q[i * 2], q[i * 2 + 1]], l = Math.hypot(bx - ax, bz - az);
      // Nobody sees where two pieces of the same ground meet.
      if (l < 1e-3) continue;
      const [nx, nz] = [((bz - az) / l) * way, (-(bx - ax) / l) * way], first = n, tall = b.y1 - b.y0 > l;
      for (const [x, y, z] of [[ax, b.y0, az], [bx, b.y0, bz], [bx, b.y1, bz], [ax, b.y1, az]]) corner(b, x, y, z, nx, 0, nz, tall);
      out.index.push(...(way > 0 ? [first, first + 2, first + 1, first, first + 3, first + 2] : [first, first + 1, first + 2, first, first + 2, first + 3]));
    }
  }
  return out;
}
