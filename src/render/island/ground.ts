import type { Mesh, ShaderMaterial } from 'three';
import { STEP, type Piece } from '../../content/island/index.ts';
import type { Mark } from '../../content/island/marks.ts';
import { pathEdges } from '../../content/island/parks.ts';
import { pieceGround } from '../block.ts';
import { SKINS } from '../night-surfaces.ts';

const LOW = -3.4, CURB = 0;
const SKIN = { road: SKINS.indexOf('road'), paving: SKINS.indexOf('paving'), leaf: SKINS.indexOf('leaf'), path: SKINS.indexOf('paving'), floor: SKINS.indexOf('paving'), water: 0 };

/** Half as wide as the edge of a park's path, and how high it stands. */
const EDGE = 0.045, RAISED = 0.045;

/** Roads, sidewalks and lawns of a tile as one mesh, with a wall down from every edge where no other piece goes on. */
export function groundMesh(pieces: readonly Piece[], paint: ShaderMaterial): Mesh {
  const position: number[] = [], normal: number[] = [], foot: number[] = [], skin: number[] = [], index: number[] = [], look: number[] = [];
  const put = (x: number, y: number, z: number, nx: number, ny: number, nz: number, what: number, high: number): number => {
    position.push(x, y, z);
    normal.push(nx * 127, ny * 127, nz * 127);
    foot.push(y - LOW, high - y);
    skin.push(what);
    look.push(kind, 0);
    return skin.length - 1;
  };
  /** What the paint should know of the next corners: 3 a path of a park, 4 its edge of stone. */
  let kind = 0;
  const id = (v: number): number => Math.round(v / STEP);
  const open = new Map<string, number>();
  const edge = (p: Piece, k: number, m: number): string => `${id(p.at[k])} ${id(p.at[k + 1])} ${id(p.at[m])} ${id(p.at[m + 1])} ${p.y}`;
  for (const p of pieces) if (p.y >= CURB) for (let k = 0; k < p.at.length; k += 2) open.set(edge(p, k, (k + 2) % p.at.length), 1);
  for (const p of pieces) {
    if (p.skin === 'water') continue;
    kind = p.skin !== 'path' ? 0 : Math.hypot(p.at[0] + 290, p.at[1] + 3105) < 55 ? 5 : 3;
    const what = SKIN[p.skin], n = p.at.length / 2, ids = Array.from({ length: n }, (_, k) => put(p.at[k * 2], p.y, p.at[k * 2 + 1], 0, 1, 0, what, p.y));
    // Seen from above, which way round they go depends on the sum.
    let sum = 0;
    for (let k = 0; k < p.at.length; k += 2) { const m = (k + 2) % p.at.length; sum += p.at[k] * p.at[m + 1] - p.at[m] * p.at[k + 1]; }
    const way = sum > 0;
    for (let k = 2; k < n; k++) index.push(ids[0], ids[way ? k : k - 1], ids[way ? k - 1 : k]);
    if (p.y < CURB) continue;
    for (let k = 0; k < p.at.length; k += 2) {
      const m = (k + 2) % p.at.length;
      if (open.has(edge(p, m, k))) continue;
      const [ax, az, bx, bz] = [p.at[k], p.at[k + 1], p.at[m], p.at[m + 1]], l = Math.hypot(bx - ax, bz - az) || 1, s = way ? 1 : -1;
      const [nx, nz] = [((bz - az) / l) * s, (-(bx - ax) / l) * s];
      const q = [put(ax, LOW, az, nx, 0, nz, 0, p.y), put(bx, LOW, bz, nx, 0, nz, 0, p.y), put(bx, p.y, bz, nx, 0, nz, 0, p.y), put(ax, p.y, az, nx, 0, nz, 0, p.y)];
      index.push(...(way ? [q[0], q[2], q[1], q[0], q[3], q[2]] : [q[0], q[1], q[2], q[0], q[2], q[3]]));
    }
  }
  kind = 4;
  for (const { ax, az, bx, bz } of pathEdges(pieces)) {
    const l = Math.hypot(bx - ax, bz - az) || 1, [nx, nz] = [(-(bz - az) / l) * EDGE, ((bx - ax) / l) * EDGE];
    // A top and two sides, seen from whichever way.
    const corner = (x: number, z: number, y: number): number => put(x, y, z, 0, 1, 0, SKIN.paving, y);
    const at = [[ax - nx, az - nz], [bx - nx, bz - nz], [bx + nx, bz + nz], [ax + nx, az + nz]];
    const top = at.map(([x, z]) => corner(x, z, RAISED)), low = at.map(([x, z]) => corner(x, z, -0.01));
    index.push(top[0], top[2], top[1], top[0], top[3], top[2]);
    for (let k = 0; k < 4; k++) {
      const m = (k + 1) % 4;
      index.push(low[k], top[k], top[m], low[k], top[m], low[m], low[k], top[m], top[k], low[k], low[m], top[m]);
    }
  }
  return pieceGround({ position: new Float32Array(position), normal: new Int8Array(normal), foot: new Float32Array(foot), skin: new Uint8Array(skin), index: new Uint32Array(index), sheet: new Float32Array(look) }, paint);
}

/** What is painted on the roads, as strips that lie on them. */
export function marksMesh(marks: readonly Mark[], paint: ShaderMaterial): Mesh {
  const n = marks.length, position = new Float32Array(n * 12), normal = new Int8Array(n * 12), foot = new Float32Array(n * 8), sheet = new Float32Array(n * 8), index = new Uint32Array(n * 6);
  marks.forEach(({ at, color }, i) => {
    for (let k = 0; k < 4; k++) {
      position.set([at[k * 2], -0.146, at[k * 2 + 1]], (i * 4 + k) * 3);
      normal[(i * 4 + k) * 3 + 1] = 127;
      foot.set([3, 0], (i * 4 + k) * 2);
      sheet[(i * 4 + k) * 2] = color;
    }
    index.set([0, 2, 1, 0, 3, 2].map((k) => k + i * 4), i * 6);
  });
  return pieceGround({ position, normal, foot, sheet, skin: new Uint8Array(n * 4).fill(SKIN.road), index }, paint);
}
