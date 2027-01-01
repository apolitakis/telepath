/**
 * How a slab breaks when something lands on it: cracks run outward from the blow and fork, others tie them together in rings, and between them
 * lie plates that lean, sink in the middle and stand up at the rim. Only numbers in here, on a disc of radius 1.
 */

export interface Fracture {
  /** Cracks as pieces of line: from x, z, to x, z, then half their width at both ends, and 1 for the fine ones. */
  cracks: number[][];
  /** Triangles of plates, nine numbers each: x, z and height three times over. Heights are parts of how far the ground heaves. */
  plates: number[];
  /** How far out plates have moved. */
  core: number;
  /** Where plates lean up against each other: x, z and which way is out. Rods and chunks belong there. */
  lips: [x: number, z: number, turn: number][];
}

type Dice = () => number;
type P2 = [number, number];
const TURN = Math.PI * 2;
/** Where rings cross, as parts of the radius. A small blow only has the outer ones. */
const RINGS = [0.06, 0.125, 0.205, 0.3, 0.42, 0.57, 0.76];
const STEP = 0.0125;

/** `wide` is the radius in meters, since cracks don't get wider in the same measure. */
export function fracture(wide: number, rnd: Dice): Fracture {
  const chance = (lo: number, hi: number): number => lo + rnd() * (hi - lo);
  // From a web of fine lines to a hole in the street.
  const much = Math.max(0, Math.min(1, (wide - 1.2) / 4.5));
  const many = 2 * Math.round(6 + 5 * much);
  /** Rings up to this one have plates that moved. */
  const broken = wide < 1.7 ? 0 : 3 + Math.round(much);
  const cracks: Fracture['cracks'] = [];
  const crack = (a: P2, b: P2, wa: number, wb: number, fine = 0): void => void cracks.push([...a, ...b, wa / wide, wb / wide, fine]);
  const core = broken > 0 ? RINGS[broken] * 1.16 : 0;

  // --- Rays: each goes its own crooked way, and never crosses the next ---
  const rays = Array.from({ length: many }, (_, k) => {
    const to = ((k + chance(-0.27, 0.27)) / many) * TURN;
    const end = Math.max(core * 1.35, rnd() < 0.4 ? chance(0.8, 1) : chance(0.42, 0.78));
    const room = (TURN / many) * 0.3;
    const off: number[] = [];
    let [side, lean] = [0, 0];
    for (let r = 0; r <= 1.02; r += STEP) {
      // Concrete breaks in short straight bits.
      if (rnd() < 0.34) lean = chance(-0.85, 0.85);
      side = Math.max(-room, Math.min(room, side * 0.985 + (Math.tan(lean) * STEP) / Math.max(r, 0.09)));
      off.push(to + side);
    }
    return { end, off };
  });
  const turnAt = (k: number, r: number): number => {
    const { off } = rays[((k % many) + many) % many];
    const at = Math.min(off.length - 1.001, r / STEP);
    const i = Math.floor(at);
    return off[i] + (off[i + 1] - off[i]) * (at - i);
  };
  const at = (k: number, r: number): P2 => [Math.cos(turnAt(k, r)) * r, Math.sin(turnAt(k, r)) * r];

  // --- Rings: where each crosses each ray ---
  const cross = RINGS.map((r) => rays.map(() => r * chance(0.84, 1.16)));
  const width = (r: number, end: number): number => (0.0055 + 0.0145 * much) * Math.max(0, 1 - r / end) ** 0.6 * (1 + 1.1 * Math.exp(-r * 5)) + 0.002;
  /** Every second ray only begins at the third ring, so the middle isn't all splinters. */
  const from = (k: number): number => (k % 2 ? cross[2][k] : 0.012);

  const ray = (k: number, a: number, b: number): P2[] => {
    const out: P2[] = [at(k, a)];
    for (let r = (Math.floor(a / STEP) + 1) * STEP; r < b - 1e-4; r += STEP) out.push(at(k, r));
    out.push(at(k, b));
    return out;
  };
  rays.forEach(({ end }, k) => {
    const line = ray(k, from(k), end);
    for (let i = 1; i < line.length; i++) crack(line[i - 1], line[i], width(Math.hypot(...line[i - 1]), end) * chance(0.6, 1.3), width(Math.hypot(...line[i]), end) * chance(0.6, 1.3));
  });
  /** One ring between two rays: nearly straight, with a few kinks. */
  const arcs = new Map<string, P2[]>();
  const arc = (j: number, k: number, next: number): P2[] => {
    const key = `${j} ${k}`;
    const had = arcs.get(key);
    if (had) return had;
    const [a, b] = [at(k, cross[j][k]), at(next, cross[j][next % many])];
    const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.03));
    const out: P2[] = [a];
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const [x, z] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const k2 = 1 + (chance(-0.03, 0.03) + 0.012) * Math.sin(t * Math.PI);
      out.push([x * k2 + chance(-1, 1) * 0.0035, z * k2 + chance(-1, 1) * 0.0035]);
    }
    out.push(b);
    arcs.set(key, out);
    return out;
  };

  // --- Plates ---
  const plates: number[] = [];
  const lips: Fracture['lips'] = [];
  const drawn = (j: number, k: number, next: number, thin: number): void => {
    const line = arc(j, k, next);
    const w = width(RINGS[j], 1) * thin;
    for (let i = 1; i < line.length; i++) crack(line[i - 1], line[i], w * chance(0.5, 1.2), w * chance(0.5, 1.2));
  };
  /** How far down or up the ground goes at a distance from the blow: a bowl, a rim that is pushed up, and then nothing. */
  // The blow never falls quite straight, so one side heaves more than the other, and some of the rim stays where it was.
  const [lop, tilted] = [chance(0, TURN), chance(0.25, 0.6)];
  const heave = (r: number): number => {
    const k = r / core;
    return k < 0.45 ? -1 + (k / 0.45) ** 2 * 0.85 : k < 0.72 ? -0.15 + ((k - 0.45) / 0.27) * 0.5 : 0.35 * Math.max(0, 1 - (k - 0.72) / 0.28) ** 0.7;
  };
  const last = broken > 0 ? broken : -1;
  for (let j = 0; j <= last; j++) {
    const by = j < 3 ? 2 : 1;
    for (let k = 0; k < many; k += by) {
      const next = k + by;
      const inner = j === 0 ? [[0, 0] as P2] : arc(j - 1, k, next);
      const outer = arc(j, k, next);
      const r0 = (i: number): number => (j === 0 ? 0.001 : cross[j - 1][i % many]);
      const rim: P2[] = [...inner, ...ray(next, r0(next), cross[j][next % many]).slice(1, -1), ...outer.toReversed(), ...ray(k, r0(k), cross[j][k]).slice(1, -1).toReversed()];
      const mid: P2 = [0, 1].map((i) => rim.reduce((sum, p) => sum + p[i], 0) / rim.length) as P2;
      const r = Math.hypot(...mid);
      const last = j === broken;
      // The outer side comes up as the inner one is pushed down, each plate a little differently. Some went to pieces.
      const gone = !last && j > 0 && rnd() < 0.1;
      const up = (last ? chance(0.1, 0.9) : chance(1.2, 4.6)) * (rnd() < 0.12 ? -0.4 : 1);
      const round = last ? chance(-0.6, 0.6) : chance(-2.2, 2.2);
      const lot = Math.max(0.15, 1 + Math.cos(Math.atan2(mid[1], mid[0]) - lop) * tilted + chance(-0.35, 0.35));
      const still = last && rnd() < 0.5;
      const high = gone ? -1.15 : still ? 0 : heave(r) * (r > core * 0.5 ? lot : 1) + chance(-0.13, 0.13) * (last ? 0.5 : 1);
      const [ux, uz] = [mid[0] / r, mid[1] / r];
      const y = ([x, z]: P2): number => {
        const [dx, dz] = [x - mid[0], z - mid[1]];
        return Math.max(-1.3, Math.min(1, high + (gone || still ? 0 : (dx * ux + dz * uz) * up + (dz * ux - dx * uz) * round)));
      };
      for (let i = 0; i < rim.length; i++) {
        const [a, b] = [rim[i], rim[(i + 1) % rim.length]];
        plates.push(...mid, y(mid), ...a, y(a), ...b, y(b));
      }
      if (!last && j > 0) lips.push([...outer[Math.floor(outer.length / 2)], Math.atan2(uz, ux)]);
      if (!last || rnd() < 0.8) drawn(j, k, next, last ? 0.8 : 1);
    }
  }
  // Past them the rings are only cracks, more and more of them missing.
  for (let j = broken > 0 ? broken + 1 : 1; j < RINGS.length; j++) {
    for (let k = 0; k < many; k++) if (rnd() < 1.15 - RINGS[j] * 0.7 && rays[k].end > cross[j][k] && rays[(k + 1) % many].end > cross[j][(k + 1) % many] && (j > 2 || k % 2 === 0)) {
      if (j > 2) drawn(j, k, k + 1, 0.7);
      else drawn(j, k, k + 2, 0.6);
    }
  }

  // --- Forks, and forks of those ---
  const fork = (x: number, z: number, way: number, long: number, w: number, deep: number): void => {
    let p: P2 = [x, z];
    let lean = way;
    const n = Math.ceil(long / 0.016);
    for (let i = 0; i < n; i++) {
      if (rnd() < 0.4) lean = way + chance(-0.7, 0.7);
      const q: P2 = [p[0] + Math.cos(lean) * 0.016, p[1] + Math.sin(lean) * 0.016];
      if (Math.hypot(...q) > 1) return;
      const k = 1 - i / n;
      crack(p, q, w * k, w * (k - 1 / n), 1);
      if (deep > 0 && rnd() < 0.09) fork(...q, lean + chance(0.5, 1.1) * (rnd() < 0.5 ? -1 : 1), long * chance(0.25, 0.5), w * 0.6, deep - 1);
      p = q;
    }
  };
  rays.forEach(({ end }, k) => {
    for (let i = 0; i < 4 + 4 * much; i++) {
      const r = chance(Math.max(from(k), 0.06), end * 0.95);
      const [x, z] = at(k, r);
      fork(x, z, Math.atan2(z, x) + chance(0.35, 1.15) * (rnd() < 0.5 ? -1 : 1), chance(0.05, 0.26), chance(0.0014, 0.0034) + 0.001 * much, 2);
    }
  });
  return { cracks, plates, core, lips };
}
