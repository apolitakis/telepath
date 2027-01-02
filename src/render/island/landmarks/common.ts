import type { IslandHouse, Tier } from '../../../content/island/index.ts';
import type { P2 } from '../../../content/mile/tower.ts';
import type { Builder } from '../../../lab/art/grow/city.ts';
import type { Kit } from '../../../lab/art/grow/kit.ts';
import { pane } from '../../../lab/art/grow/newyork/tall.ts';

/** A famous house, which is drawn its own way. All in the house's own meters, from its middle. */
export interface Landmark {
  /** In place of the plain fronts. `b.far` and `b.near` say which half is asked for. */
  build: (b: Builder, h: IslandHouse) => void;
  /** What one sees from any distance while its tile isn't built. Under 1,500 triangles. Glass is drawn with `metal`, floodlight with `glow`. */
  crown?: (kit: Kit, h: IslandHouse) => void;
  /** The walls in the far view: their color, how wide a window bay is, how high they reach. `none` leaves them to the crown. */
  far?: { wall?: number; bay?: number; cut?: number; none?: boolean };
}

export const pairs = (at: readonly number[]): P2[] => Array.from({ length: at.length / 2 }, (_, k): P2 => [at[k * 2], at[k * 2 + 1]]);

function holds(t: Tier, x: number, z: number): boolean {
  return t.parts.some((q) => {
    for (let k = 0; k < q.length; k += 2) {
      const m = (k + 2) % q.length;
      if ((q[m] - q[k]) * (z - q[k + 1]) - (q[m + 1] - q[k + 1]) * (x - q[k]) < 0) return false;
    }
    return true;
  });
}

export interface Run { a: P2; b: P2; long: number; y0: number; y1: number; seed: number }
/** Every wall of the real tiers up to `cut` that can be seen: a wall inside a lower part of the same house begins where that ends. */
export function runs(h: IslandHouse, cut = 1e9): Run[] {
  const out: Run[] = [];
  h.tiers.forEach((t, n) => {
    const y1 = Math.min(t.y1, cut);
    if (y1 - t.y0 < 0.3) return;
    t.rings.forEach(({ at }) => {
      const o = pairs(at);
      o.forEach((a, i) => {
        const b = o[(i + 1) % o.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (long < 0.3) return;
        const [x, z] = [(a[0] + b[0]) / 2 + ((b[1] - a[1]) / long) * -0.35, (a[1] + b[1]) / 2 + ((b[0] - a[0]) / long) * 0.35];
        let y0 = t.y0;
        h.tiers.forEach((o2, m) => { if (m !== n && o2.y0 <= t.y0 + 0.5 && o2.y1 > y0 && holds(o2, x, z)) y0 = Math.min(o2.y1, y1); });
        if (y1 - y0 > 0.4) out.push({ a, b, long, y0, y1, seed: n * 31 + i });
      });
    });
  });
  return out;
}

/** Flat roofs over the real tiers. */
export function lids(kit: Kit, h: IslandHouse, cut = 1e9): void {
  for (const t of h.tiers) {
    if (t.y0 >= cut) continue;
    const y = Math.min(t.y1, cut);
    for (const q of t.parts) {
      const ids = pairs(q).map(([x, z]) => kit.vertex(x, y, z, 0, 1, 0));
      for (let k = 2; k < ids.length; k++) kit.face(ids[0], ids[k], ids[k - 1]);
    }
  }
}

/** Runs `what` with x along a wall, y up from the ground and z out of it. */
export function onWall(kit: Kit, a: P2, b: P2, what: () => void): void {
  kit.put(a[0], 0, a[1], (Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / Math.PI, what);
}

/** The point so far along a wall. */
export const onRun = ({ a, b, long }: Run, s: number): [number, number] => [a[0] + ((b[0] - a[0]) * s) / long, a[1] + ((b[1] - a[1]) * s) / long];

/** Windows with rooms behind them, from `from` to `to` meters along a wall. */
export function glass(b: Builder, r: Run, from: number, to: number, y0: number, y1: number, bay: number, floor: number, wall: number, seed: number, awake = 0.3): void {
  b.windows.pane(onRun(r, from), onRun(r, to), y0, y1, { bay, floor, kind: 0, seed, awake, far: 1, wall }, 0, 0);
}

/** A flat upright face with its two sides, standing out from a wall by `out`. Six triangles: a pier or a mullion. */
export function rib(kit: Kit, x0: number, y0: number, x1: number, y1: number, out: number): void {
  pane(kit, x0, y0, x1, y1, out);
  kit.face(kit.vertex(x0, y0, 0, -1, 0, 0), kit.vertex(x0, y0, out, -1, 0, 0), kit.vertex(x0, y1, out, -1, 0, 0), kit.vertex(x0, y1, 0, -1, 0, 0));
  kit.face(kit.vertex(x1, y0, out, 1, 0, 0), kit.vertex(x1, y0, 0, 1, 0, 0), kit.vertex(x1, y1, 0, 1, 0, 0), kit.vertex(x1, y1, out, 1, 0, 0));
}

/** A flat face of three or four corners, turned to look away from `from`. */
export function flat(kit: Kit, pts: [number, number, number][], from: [number, number, number]): void {
  // Over all corners, so that two in one place don't lose the face its way.
  const p = pts[0];
  let n = [0, 0, 0];
  pts.forEach((u, i) => {
    const v = pts[(i + 1) % pts.length];
    n[0] += (u[1] - v[1]) * (u[2] + v[2]);
    n[1] += (u[2] - v[2]) * (u[0] + v[0]);
    n[2] += (u[0] - v[0]) * (u[1] + v[1]);
  });
  const l = Math.hypot(...n) || 1;
  n = n.map((k) => k / l);
  const right = n[0] * (p[0] - from[0]) + n[1] * (p[1] - from[1]) + n[2] * (p[2] - from[2]) >= 0;
  if (!right) n = n.map((k) => -k);
  const ids = pts.map((c) => kit.vertex(...c, n[0], n[1], n[2]));
  kit.face(...(right ? ids : ids.toReversed()));
}

const STROKES: Record<string, string> = {
  A: '0004 0424 2420 0222', B: '0004 0414 1413 1312 0212 1221 2120 2000', C: '2404 0400 0020', D: '0004 0414 1423 2321 2110 1000', E: '2404 0400 0020 0212', G: '2404 0400 0020 2022 2212', I: '1014 0020 0424', K: '0004 0224 0220', L: '0400 0020', M: '0004 0412 1224 2420', N: '0004 0420 2024', O: '0004 0424 2420 2000', P: '0004 0424 2422 2202', R: '0004 0424 2422 2202 0220', S: '2404 0402 0222 2220 2000', T: '0424 1410', V: '0410 1024', Y: '0412 2412 1210',
};
/** A house's own name in plain capitals over its door, its middle at x, standing out to `z`. */
export function lettering(kit: Kit, text: string, x: number, y: number, z: number, high: number): void {
  const w = high * 0.55, step = high * 0.82, t = high * 0.1;
  [...text].forEach((c, i) => {
    const left = x - (text.length * step) / 2 + i * step;
    for (const s of STROKES[c]?.split(' ') ?? []) {
      const [x0, y0, x1, y1] = [...s].map(Number);
      const [ax, ay, bx, by] = [left + (x0 / 2) * w, y + (y0 / 4) * high, left + (x1 / 2) * w, y + (y1 / 4) * high];
      kit.put((ax + bx) / 2, (ay + by) / 2, z, 0, () => kit.box(-Math.hypot(bx - ax, by - ay) / 2 - t / 2, -t / 2, 0, Math.hypot(bx - ax, by - ay) / 2 + t / 2, t / 2, 0.06, 0), 0, (Math.atan2(by - ay, bx - ax) * 180) / Math.PI);
    }
  });
}
