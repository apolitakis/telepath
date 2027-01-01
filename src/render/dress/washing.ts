/** Washing on a line: towels, sheets, shirts, trousers and socks, each with its own folds and the pegs that hold it. */
import { Rng } from '../../sim/rng.ts';
import { lerp, TAU, type Paint, type Shape, type V3 } from './shape.ts';

const TONES = [0x9a978d, 0x8d8d88, 0x6d6a60, 0x3b4048, 0x24262a, 0x6a3a34, 0x3b5068, 0x3a524e, 0x7a6848] as const;
const PEGS = [0x8a6f4a, 0x8a6f4a, 0x3c6a80, 0x8c3a30] as const;

interface Line { from: V3; to: V3; /** How far it hangs in the middle, in meters. */ sag?: number; /** Seed of what hangs there. */ seed: string; /** How much of it is in use, from 0 to 1. */ full?: number; /** The longest thing that fits under it. */ room?: number; /** How finely it is folded. Half is enough for what hangs over the street. */ fine?: number }

/** Fills a line from one end to the other. The line itself is the caller's. */
export function washing(s: Shape, { from, to, sag = 0, seed, full = 0.85, room = 1.1, fine = 1 }: Line): void {
  const r = new Rng(seed, 'world');
  const wide = Math.hypot(to[0] - from[0], to[2] - from[2]);
  const [ax, az] = [(to[0] - from[0]) / wide, (to[2] - from[2]) / wide];
  for (let d = 0.14; d < wide - 0.3;) {
    const kind = r.next(), left = wide - 0.1 - d;
    const size = kind < 0.34 ? r.range(0.34, 0.52) : kind < 0.46 ? r.range(0.8, 1.15) : kind < 0.72 ? r.range(0.46, 0.56) : kind < 0.9 ? r.range(0.36, 0.44) : 0.24;
    const gap = r.range(0.05, 0.16);
    if (r.next() > full) { d += size * 0.6; continue; }
    if (size > left) { if (left < 0.45) break; d += 0.1; continue; }
    const mid = d + size / 2, tone = TONES[r.int(TONES.length)];
    // Across the thing, down from the line and out of its plane, to where that is.
    const at = (x: number, y: number, z: number): V3 => {
      const t = (mid + x) / wide;
      return [from[0] + ax * (mid + x) - az * z, lerp(from[1], to[1], t) - sag * 4 * t * (1 - t) - y, from[2] + az * (mid + x) + ax * z];
    };
    const [p1, p2, k1, k2] = [r.range(0, TAU), r.range(0, TAU), r.range(13, 19), r.range(27, 38)];
    const wave = (x: number, y: number): number => Math.sin(x * k1 + p1 + y * 0.8) * 0.65 + Math.sin(x * k2 + p2 - y * 1.7) * 0.35;
    /** Folds fall from the pegs and open toward the hem. */
    const fold = (x: number, y: number, deep: number): number => deep * (0.25 + Math.min(1, y * 1.9)) * wave(x, y);
    /** The same folds as paint: the bottom of a fold sees less light, from either side. */
    const worn = (c: number, x: number, y: number): number => dim(c, 1 - 0.34 * Math.min(1, 0.3 + y * 1.6) * wave(x, y) ** 2);
    const sway = (y: number): number => Math.max(0, y) * 0.11;
    const peg = (x: number): void => {
      const p = at(x, 0, 0), paint: Paint = { mat: 'wood', color: PEGS[r.int(PEGS.length)] };
      if (fine < 1) { s.tube([[p[0], p[1] - 0.045, p[2]], [p[0], p[1] + 0.032, p[2]]], 0.008, paint, 3); return; }
      s.put(p, [0, (Math.atan2(-az, ax) * 180) / Math.PI, r.range(-7, 7)], 1, () => {
        s.box(-0.006, -0.045, 0.004, 0.006, 0.032, 0.012, paint, 0.002);
        s.box(-0.006, -0.045, -0.012, 0.006, 0.032, -0.004, paint, 0.002);
      });
    };
    /** A flat tube of cloth. `edge` gives its middle, its half width and how far it stands open at each height. */
    const tube = (rows: number, round: number, edge: (v: number) => { x: number; y: number; half: number; open: number }, color: (v: number) => number, deep: number, top?: (side: number, front: boolean) => number): void => {
      s.grid(Math.max(8, Math.round(round * fine)), Math.max(3, Math.round(rows * fine)), (u, v) => {
        const { x, y, half, open } = edge(v), z = Math.sin(u * TAU), across = x + half * bow(u);
        const low = top ? top(Math.abs(across - x) / half, z > 0) * (1 - v) ** 3 : 0;
        return at(across, y + low, z * open + fold(across, y, deep));
      }, { mat: 'cloth', color: (u, v) => { const { x, y, half } = edge(v); return worn(color(v), x + half * bow(u), y); }, sway: (_, v) => sway(edge(v).y) });
    };
    if (kind < 0.46) {
      // Over the line, with the short end behind. Towels have bands near the hem, and both have a hem.
      const sheet = kind >= 0.34, front = Math.min(room, sheet ? r.range(0.85, 1.1) : r.range(0.5, 0.85)), back = front * r.range(0.3, 0.85);
      const band = !sheet && fine === 1 && r.next() < 0.6 ? TONES[r.int(TONES.length)] : tone;
      const marks = fine < 1 ? [0, 0.022, 0.024, 0.127] : [0, 0.022, 0.024, 0.075, 0.077, 0.1, 0.102, 0.125, 0.127];
      const rows = [...marks.map((m) => -back + m), ...(fine < 1 ? [0.5, 0.08] : [0.8, 0.55, 0.3, 0.12, 0.03]).map((m) => -(back - 0.13) * m), 0, ...(fine < 1 ? [0.08, 0.35, 0.68] : [0.03, 0.12, 0.26, 0.4, 0.55, 0.7, 0.85]).map((m) => (front - 0.13) * m), ...marks.map((_, i) => front - marks[marks.length - 1 - i])];
      const n = rows.length - 1;
      const end = (k: number): number => (rows[k] < 0 ? back : front) - Math.abs(rows[k]);
      const color = (u: number, v: number): number => {
        const k = Math.round(v * n), e = end(k);
        return worn(e < 0.023 ? dim(tone, 0.72) : (e > 0.0235 && e < 0.076) || (e > 0.101 && e < 0.126) ? band : tone, (u - 0.5) * size, Math.abs(rows[k]));
      };
      s.grid(Math.round(size * 34 * fine), n, (u, v) => {
        const y = rows[Math.round(v * n)], deep = Math.abs(y), x = (u - 0.5) * size;
        // Cloth between two pegs sinks a little and closes up.
        return at(x * (1 - 0.05 * Math.min(1, deep)), deep - 0.006 + 0.012 * Math.sin(u * Math.PI) ** 2, Math.sign(y) * Math.min(0.012, deep * 0.5) + fold(x, deep, sheet ? 0.05 : 0.036) + (y < 0 ? -0.01 : 0.01) * deep);
      }, { mat: 'cloth', color, sway: (_, v) => sway(Math.abs(rows[Math.round(v * n)])) });
      for (const x of sheet ? [-0.46, 0, 0.46] : [-0.42, 0.42]) peg(x * size);
    } else if (kind < 0.72) {
      const half = size * 0.41, tall = Math.min(room, r.range(0.62, 0.74)), long = r.next() < 0.4;
      tube(10, 28, (v) => ({ x: 0, y: v * tall, half: half * (1 + 0.05 * v), open: 0.012 + 0.032 * v }), (v) => (v > 0.96 ? dim(tone, 0.75) : tone), 0.03, (side, out) => 0.055 * side * side + (side < 0.42 ? (out ? 0.085 : 0.025) * (1 - (side / 0.42) ** 2) : 0));
      for (const k of [-1, 1]) {
        const reach = long ? Math.min(room - 0.12, 0.55) : 0.2, out = long ? 0.05 : 0.09;
        tube(long ? 8 : 4, 14, (v) => ({ x: k * (half * 0.93 + out * v), y: 0.062 + reach * v, half: long ? lerp(0.075, 0.05, v) : 0.085, open: 0.014 + 0.016 * v }), (v) => (v > 0.9 ? dim(tone, 0.75) : tone), 0.018, (side) => -0.02 * (1 - side));
      }
      for (const k of [-1, 1]) peg(k * half * 0.55);
    } else if (kind < 0.9) {
      const half = size / 2, tall = Math.min(room, r.range(0.92, 1.04)), dark = dim(tone, 0.62);
      for (const k of [-1, 1]) tube(14, 18, (v) => {
        const open = Math.max(0, v - 0.24);
        return { x: k * (half * 0.5 + 0.045 * open), y: v * tall, half: half * (0.52 - 0.17 * Math.min(1, open * 1.5)), open: 0.014 + 0.03 * v };
      }, (v) => (v < 0.04 || v > 0.97 ? dark : tone), 0.024);
      for (const k of [-1, 1]) peg(k * half * 0.8);
    } else {
      for (const k of [-1, 1]) {
        tube(8, 10, (v) => ({ x: k * 0.06 + 0.05 * Math.max(0, v - 0.62) ** 2 * 7, y: v * 0.27, half: 0.036 - 0.014 * Math.max(0, v - 0.8) * 4, open: 0.008 + 0.008 * Math.sin(v * Math.PI) }), (v) => (v < 0.14 || v > 0.82 ? dim(tone, 0.6) : tone), 0.004);
        peg(k * 0.06);
      }
    }
    d += size + gap;
  }
}

/** How far across a flat tube a corner lies, from -1 to 1. */
function bow(u: number): number {
  const c = Math.cos(u * TAU);
  return Math.sign(c) * Math.abs(c) ** 0.7;
}

function dim(c: number, k: number): number {
  return (Math.round((c >> 16) * k) << 16) | (Math.round(((c >> 8) & 255) * k) << 8) | Math.round((c & 255) * k);
}
