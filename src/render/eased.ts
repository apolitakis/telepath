/**
 * Cloth under an arm was cut from the nearest skin, so one corner can hang wholly on the arm and the next wholly on the ribs.
 * Hanging down nobody sees it. With the arm up, the cloth between the two is pulled into a torn white flap.
 * This shares the pull over a hand's width of cloth.
 */

/** How much two neighbors may differ between arm and body before the cloth there is eased. */
const JUMP = 0.3;
/** How many corners out from such a place are eased, and how often. */
const RINGS = 9;
const ROUNDS = 40;

export interface Cloth {
  /** Three numbers a corner. */
  place: ArrayLike<number>;
  /** Three corners a triangle. */
  index: ArrayLike<number>;
  /** Four bones a corner, and how much each of them pulls. Together 1. */
  bones: ArrayLike<number>;
  pulls: ArrayLike<number>;
}

/** Corners that lie on each other are one: a seam would open otherwise. Which one each is, and the first corner of each. */
function welded(place: ArrayLike<number>): { spot: Int32Array; first: number[] } {
  let size = 1e-6;
  for (let i = 0; i < place.length; i++) size = Math.max(size, Math.abs(place[i]));
  // Three numbers of 17 bits fit into one.
  const fine = 40000 / size;
  const at = (i: number): number => Math.round(place[i] * fine) + 40000;
  const met = new Map<number, number>();
  const spot = new Int32Array(place.length / 3);
  const first: number[] = [];
  for (let i = 0; i < spot.length; i++) {
    const key = (at(i * 3) * 131072 + at(i * 3 + 1)) * 131072 + at(i * 3 + 2);
    let one = met.get(key);
    if (one === undefined) {
      met.set(key, (one = first.length));
      first.push(i);
    }
    spot[i] = one;
  }
  return { spot, first };
}

/** The same cloth with new bones and pulls, or null if nothing on it jumps. `arm` says which bones are an arm's. */
export function eased(cloth: Cloth, arm: (bone: number) => boolean): { bones: Uint16Array; pulls: Float32Array; moved: number } | null {
  const { place, index, bones, pulls } = cloth;
  const many = place.length / 3;
  const { spot, first } = welded(place);
  const near: Set<number>[] = first.map(() => new Set());
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [spot[index[i]], spot[index[i + 1]], spot[index[i + 2]]];
    if (a === b || b === c || a === c) continue;
    near[a].add(b).add(c);
    near[b].add(a).add(c);
    near[c].add(a).add(b);
  }
  const pull: Map<number, number>[] = first.map((i) => {
    const own = new Map<number, number>();
    for (let k = i * 4; k < i * 4 + 4; k++) if (pulls[k] > 0) own.set(bones[k], (own.get(bones[k]) ?? 0) + pulls[k]);
    return own;
  });
  const held = pull.map((own) => [...own].reduce((sum, [bone, much]) => sum + (arm(bone) ? much : 0), 0));
  let edge: number[] = [];
  near.forEach((others, a) => {
    for (const b of others) if (Math.abs(held[a] - held[b]) > JUMP) return void edge.push(a);
  });
  if (!edge.length) return null;
  const free = new Set(edge);
  for (let ring = 0; ring < RINGS; ring++) {
    const next: number[] = [];
    for (const a of edge) for (const b of near[a]) if (!free.has(b)) {
      free.add(b);
      next.push(b);
    }
    edge = next;
  }
  for (let round = 0; round < ROUNDS; round++) {
    const fresh = new Map<number, Map<number, number>>();
    for (const a of free) {
      const mixed = new Map<number, number>();
      const share = 0.5 / near[a].size;
      for (const [bone, much] of pull[a]) mixed.set(bone, much * 0.5);
      for (const b of near[a]) for (const [bone, much] of pull[b]) mixed.set(bone, (mixed.get(bone) ?? 0) + much * share);
      fresh.set(a, mixed);
    }
    for (const [a, mixed] of fresh) pull[a] = mixed;
  }
  const out = { bones: new Uint16Array(many * 4), pulls: new Float32Array(many * 4), moved: free.size };
  for (let i = 0; i < many; i++) {
    if (!free.has(spot[i])) {
      for (let k = i * 4; k < i * 4 + 4; k++) [out.bones[k], out.pulls[k]] = [bones[k], pulls[k]];
      continue;
    }
    const four = [...pull[spot[i]]].toSorted((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = four.reduce((s, [, much]) => s + much, 0);
    four.forEach(([bone, much], k) => [out.bones[i * 4 + k], out.pulls[i * 4 + k]] = [bone, much / sum]);
  }
  return out;
}

/** How far out the coat may lie over the shirt to count as covering it, and how close to an edge of the coat the shirt stays. Both in meters. */
const OVER = 0.07;
const RIM = 0.05;

/** The triangles of a shirt that can be seen past the coat over it. What lies under the coat would only poke through where an arm pulls. */
export function peeking(shirt: { place: ArrayLike<number>; face: ArrayLike<number>; index: ArrayLike<number> }, coat: { place: ArrayLike<number>; index: ArrayLike<number> }): number[] {
  const cell = OVER;
  const key = (x: number, y: number, z: number): number => (Math.round(x / cell) + 512) * 1048576 + (Math.round(y / cell) + 512) * 1024 + Math.round(z / cell) + 512;
  const spots = (list: Iterable<number>): Map<number, number[]> => {
    const grid = new Map<number, number[]>();
    for (const i of list) {
      const at = key(coat.place[i * 3], coat.place[i * 3 + 1], coat.place[i * 3 + 2]);
      const own = grid.get(at);
      if (own) own.push(i);
      else grid.set(at, [i]);
    }
    return grid;
  };
  // An edge that only one triangle has is where the coat ends.
  const { spot, first } = welded(coat.place);
  const sides = new Map<number, number>();
  for (let t = 0; t < coat.index.length; t += 3) for (let k = 0; k < 3; k++) {
    const [p, q] = [spot[coat.index[t + k]], spot[coat.index[t + ((k + 1) % 3)]]];
    if (p === q) continue;
    const name = Math.min(p, q) * first.length + Math.max(p, q);
    sides.set(name, (sides.get(name) ?? 0) + 1);
  }
  const ends = new Set<number>();
  for (const [name, times] of sides) if (times === 1) ends.add(first[Math.floor(name / first.length)]).add(first[name % first.length]);
  const rim = spots(ends);
  const all = spots(first);
  const any = (grid: Map<number, number[]>, i: number, good: (dx: number, dy: number, dz: number, l: number) => boolean): boolean => {
    const [x, y, z] = [shirt.place[i * 3], shirt.place[i * 3 + 1], shirt.place[i * 3 + 2]];
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
      for (const j of grid.get(key(x + a * cell, y + b * cell, z + c * cell)) ?? []) {
        const [dx, dy, dz] = [coat.place[j * 3] - x, coat.place[j * 3 + 1] - y, coat.place[j * 3 + 2] - z];
        if (good(dx, dy, dz, Math.hypot(dx, dy, dz))) return true;
      }
    }
    return false;
  };
  const under = Array.from({ length: shirt.place.length / 3 }, (_, i) => {
    const [nx, ny, nz] = [shirt.face[i * 3], shirt.face[i * 3 + 1], shirt.face[i * 3 + 2]];
    return any(all, i, (x, y, z, l) => l < OVER && x * nx + y * ny + z * nz > l * 0.5) && !any(rim, i, (_x, _y, _z, l) => l < RIM);
  });
  const left: number[] = [];
  for (let t = 0; t < shirt.index.length; t += 3) {
    const [a, b, c] = [shirt.index[t], shirt.index[t + 1], shirt.index[t + 2]];
    if (!(under[a] && under[b] && under[c])) left.push(a, b, c);
  }
  return left;
}
