/** Which houses stand where, for questions about their walls. Plain geometry, so that it works on the packed file and on what goes into it. */
export interface Storey { /** The house. */ id: number; y0: number; y1: number; /** An outline and its holes: x, z, x, z. */ rings: readonly (readonly number[])[] }

const CELL = 12;
const inside = (rings: Storey['rings'], x: number, z: number): boolean => {
  let odd = false;
  for (const r of rings) for (let a = 0, b = r.length - 2; a < r.length; b = a, a += 2) {
    if (r[a + 1] > z !== r[b + 1] > z && x < ((r[b] - r[a]) * (z - r[a + 1])) / (r[b + 1] - r[a + 1]) + r[a]) odd = !odd;
  }
  return odd;
};

export class Solid {
  private readonly cells = new Map<number, Storey[]>();
  constructor(storeys: Iterable<Storey>) {
    for (const s of storeys) {
      const [xs, zs] = [s.rings[0].filter((_, i) => !(i & 1)), s.rings[0].filter((_, i) => i & 1)];
      for (let j = Math.floor(Math.min(...zs) / CELL); j <= Math.max(...zs) / CELL; j++) for (let i = Math.floor(Math.min(...xs) / CELL); i <= Math.max(...xs) / CELL; i++) {
        const k = (j + 5000) * 10000 + i + 5000, l = this.cells.get(k);
        if (l) l.push(s); else this.cells.set(k, [s]);
      }
    }
  }
  /** The storeys that hold a place. */
  at(x: number, z: number): Storey[] {
    return (this.cells.get((Math.floor(z / CELL) + 5000) * 10000 + Math.floor(x / CELL) + 5000) ?? []).filter((s) => inside(s.rings, x, z));
  }
  /** How high it is filled from the ground up, by houses that count. */
  high(x: number, z: number, counts: (id: number) => boolean): number {
    let y = 0;
    for (const s of this.at(x, z).filter((q) => counts(q.id)).toSorted((a, b) => a.y0 - b.y0)) if (s.y0 <= y + 0.5) y = Math.max(y, s.y1);
    return y;
  }
}

/** Places along a wall, `out` meters before it, the corners left out. Outlines run so that outside is on this side. */
export function along(ax: number, az: number, bx: number, bz: number, out: number): [x: number, z: number][] {
  const l = Math.hypot(bx - ax, bz - az), many = Math.max(3, Math.min(24, Math.ceil(l / 2)));
  return Array.from({ length: many }, (_, k) => {
    const f = 0.1 + (0.8 * k) / (many - 1);
    return [ax + (bx - ax) * f - ((bz - az) / l) * out, az + (bz - az) * f + ((bx - ax) / l) * out];
  });
}
