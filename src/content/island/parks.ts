import type { Piece } from './index.ts';

/** What one can tell about a tile's parks from its pieces: where lawns are, and where paths meet them. */

const CELL = 8;
function inside(at: readonly number[], x: number, z: number): boolean {
  let odd = false;
  for (let n = 0, m = at.length - 2; n < at.length; m = n, n += 2) if (at[n + 1] > z !== at[m + 1] > z && x < at[n] + ((z - at[n + 1]) / (at[m + 1] - at[n + 1])) * (at[m] - at[n])) odd = !odd;
  return odd;
}

/** Whether a place is on a lawn or a path of a park. */
export function parkOf(pieces: readonly Piece[]): (x: number, z: number, skins?: readonly Piece['skin'][]) => boolean {
  const cells = new Map<string, Piece[]>();
  for (const p of pieces) {
    if (p.skin !== 'leaf' && p.skin !== 'path') continue;
    let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let n = 0; n < p.at.length; n += 2) [x0, z0, x1, z1] = [Math.min(x0, p.at[n]), Math.min(z0, p.at[n + 1]), Math.max(x1, p.at[n]), Math.max(z1, p.at[n + 1])];
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
      const key = `${i} ${j}`, list = cells.get(key);
      if (list) list.push(p);
      else cells.set(key, [p]);
    }
  }
  return (x, z, skins = ['leaf', 'path']) => cells.get(`${Math.floor(x / CELL)} ${Math.floor(z / CELL)}`)?.some((p) => skins.includes(p.skin) && inside(p.at, x, z)) ?? false;
}

/** A short line along the rim of a path, and which way the lawn lies. */
export interface Edge { ax: number; az: number; bx: number; bz: number; nx: number; nz: number }

/** Where a path meets a lawn. The pieces are cut every which way, so it is asked of the ground a hand's width to each side. */
export function pathEdges(pieces: readonly Piece[], park = parkOf(pieces)): Edge[] {
  const out: Edge[] = [];
  for (const p of pieces) {
    if (p.skin !== 'path') continue;
    for (let k = 0; k < p.at.length; k += 2) {
      const m = (k + 2) % p.at.length, [ax, az, bx, bz] = [p.at[k], p.at[k + 1], p.at[m], p.at[m + 1]], l = Math.hypot(bx - ax, bz - az);
      if (l < 0.05) continue;
      const [ux, uz] = [-(bz - az) / l, (bx - ax) / l], many = Math.max(1, Math.ceil(l / 1.5));
      for (let q = 0; q < many; q++) {
        const [t0, t1, t] = [q / many, (q + 1) / many, (q + 0.5) / many], x = ax + (bx - ax) * t, z = az + (bz - az) * t;
        const left = park(x + ux * 0.12, z + uz * 0.12, ['leaf']);
        if (left === park(x - ux * 0.12, z - uz * 0.12, ['leaf'])) continue;
        const way = left ? 1 : -1;
        out.push({ ax: ax + (bx - ax) * t0, az: az + (bz - az) * t0, bx: ax + (bx - ax) * t1, bz: az + (bz - az) * t1, nx: ux * way, nz: uz * way });
      }
    }
  }
  return out;
}
