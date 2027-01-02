import { FrontSide, Group, Mesh, ShaderMaterial, Vector3 } from 'three';
import { approachPiers, ARCH, BRIDGES, heightAt, LIBERTY, stations, STONE, stripsOf, tulips, WATER, type Bridge, type Strip } from '../../content/island/bridges.ts';
import { PIERS } from '../../content/island/piers.ts';
import { Kit } from '../../lab/art/grow/kit.ts';
import type { Skin } from '../../lab/art/grow/surfaces.ts';

/**
 * The bridges, the piers and the statue, drawn with the city's own kit and material. Each has a plain shape that is there from the start and is
 * seen from anywhere, and parts of 36 m with rails, cords, lamps and rivets that come when you are near, built a little every frame.
 */
const NEAR = 400, LATE = 120, SPARE = 4, PART = 36;

/** Dirt below zero is free for other things: a lamp that only burns at night, and stone or steel that is floodlit. */
const NIGHT_LAMP = -0.3;

/** The city's material, with lamps that go out by day and floodlight that comes on at night. */
function floodable(stuff: ShaderMaterial): ShaderMaterial {
  const fragment = stuff.fragmentShader
    .replace('result = vec4(hazed(tone * vPen.w * blink', 'if (vPen.z < -0.2 && vPen.z > -0.4) blink *= max(0.04, 1.0 - dayHow.x * 1.5);\n          result = vec4(hazed(tone * vPen.w * blink')
    // Brightest at the foot of what the lamps stand under.
    .replace('result = vec4(hazed(sum,', 'if (vPen.z < 0.0) sum += c * vec3(1.0, 0.8, 0.56) * -vPen.z * max(0.0, 1.0 - dayHow.x * 2.5) * (0.65 + 0.35 * (1.0 - abs(n0.y)));\n        result = vec4(hazed(sum,');
  return new ShaderMaterial({ glslVersion: stuff.glslVersion, side: FrontSide, uniforms: stuff.uniforms, uniformsGroups: stuff.uniformsGroups, defines: stuff.defines, vertexShader: stuff.vertexShader, fragmentShader: fragment });
}

type P3 = [number, number, number];
const e1 = new Vector3(), e2 = new Vector3();
const STONE_TINT = 0x5c4e3f, STONE_DARK = 0x3e3933, GRANITE = 0x4d4740, ROAD = 0x222224, WOOD = 0x3f2c1e, CABLE = 0x27221d, COPPER = 0x33675a;

/** The kit, with the few shapes a bridge needs. */
class Draw {
  readonly kit = new Kit();
  readonly near: boolean;
  constructor(near: boolean) {
    this.near = near;
  }
  use(skin: Skin, tint: number, dirt = 0.4, glow = 0, metal = 0): Kit {
    return this.kit.use(skin, tint, { dirt, glow, metal });
  }
  /** Four corners of a flat piece, turned so that it faces `out`. */
  quad(a: P3, b: P3, c: P3, d: P3, out: P3): void {
    e1.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    e2.set(d[0] - b[0], d[1] - b[1], d[2] - b[2]);
    const n = e1.cross(e2).normalize();
    const right = n.x * out[0] + n.y * out[1] + n.z * out[2] >= 0;
    if (!right) n.negate();
    const v = (right ? [a, b, c, d] : [d, c, b, a]).map((p) => this.kit.vertex(...p, n.x, n.y, n.z));
    this.kit.face(...v);
  }
  /** A body between two four-cornered ends: corners counted left low, right low, right high, left high. */
  loft(a: readonly P3[], b: readonly P3[], ends = true): void {
    const mid = (p: readonly P3[]): P3 => [0, 1, 2].map((k) => (p[0][k] + p[1][k] + p[2][k] + p[3][k]) / 4) as P3;
    const [m, n] = [mid(a), mid(b)], c: P3 = [(m[0] + n[0]) / 2, (m[1] + n[1]) / 2, (m[2] + n[2]) / 2];
    const out = (p: P3, q: P3): P3 => [(p[0] + q[0]) / 2 - c[0], (p[1] + q[1]) / 2 - c[1], (p[2] + q[2]) / 2 - c[2]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      this.quad(a[i], a[j], b[j], b[i], out(a[i], b[j]));
    }
    if (ends) {
      this.quad(a[0], a[1], a[2], a[3], [m[0] - n[0], m[1] - n[1], m[2] - n[2]]);
      this.quad(b[0], b[1], b[2], b[3], [n[0] - m[0], n[1] - m[1], n[2] - m[2]]);
    }
  }
  /** A stretch of something that runs along a bridge: between offsets a and b, its underside and top at each end. */
  run(br: Bridge, s0: number, s1: number, a0: number, b0: number, a1: number, b1: number, lo0: number, hi0: number, lo1: number, hi1: number, ends = false): void {
    const end = (s: number, a: number, b: number, lo: number, hi: number): P3[] => {
      const [p, q] = [br.course.at(s, a), br.course.at(s, b)];
      return [[p[0], lo, p[1]], [q[0], lo, q[1]], [q[0], hi, q[1]], [p[0], hi, p[1]]];
    };
    this.loft(end(s0, a0, b0, lo0, hi0), end(s1, a1, b1, lo1, hi1), ends);
  }
  p(br: Bridge, s: number, off: number, y: number): P3 {
    const [x, z] = br.course.at(s, off);
    return [x, y, z];
  }
  rod(a: P3, b: P3, r: number, sides = 4): void {
    this.kit.tube([a, b], r, sides, 0, false);
  }
  /** A box standing across the bridge at `s`: off to the side from a to b, `deep` along it. */
  cross(br: Bridge, s: number, a: number, b: number, y0: number, y1: number, deep: number, soft = 0): void {
    const [x, z] = br.course.at(s);
    // The kit's own x runs the other way round than the offsets do.
    this.kit.put(x, 0, z, br.course.turn(s), () => void this.kit.box(-b, y0, -deep / 2, -a, y1, deep / 2, soft));
  }
  /** A block that gets thinner upward. */
  batter(br: Bridge, s: number, a: number, b: number, y0: number, y1: number, deep0: number, deep1: number, lean = 0): void {
    const end = (y: number, deep: number, k: number): P3[] => [this.p(br, s - deep / 2, a + k, y), this.p(br, s - deep / 2, b - k, y), this.p(br, s + deep / 2, b - k, y), this.p(br, s + deep / 2, a + k, y)];
    this.loft(end(y0, deep0, 0), end(y1, deep1, lean));
  }
}

const pick = (y: readonly (readonly [number, number])[], s: number): number => heightAt(y, s);

// ---------------------------------------------------------------- Decks

/** The stretch of each strip between two places: the deck itself, and near you what lies on it and stands at its edges. */
function* decks(d: Draw, b: Bridge, from: number, to: number): Generator<void, void> {
  for (const strip of stripsOf(b)) {
    const at = stations(strip, d.near ? 10 : 90, d.near ? 0.7 : 9).filter((s) => s >= from && s <= to);
    const lo = Math.max(from, strip.from), hi = Math.min(to, strip.to);
    if (hi - lo < 0.5) continue;
    const all = [lo, ...at.filter((s) => s > lo + 0.5 && s < hi - 0.5), hi];
    for (let i = 1; i < all.length; i++) {
      const [s0, s1] = [all[i - 1], all[i]], [a0, b0] = strip.edges(s0), [a1, b1] = strip.edges(s1), [y0, y1] = [pick(strip.y, s0), pick(strip.y, s1)];
      if (strip.walk) d.use('planks', WOOD, 0.4);
      else d.use('asphalt', ROAD, 0.3);
      // Near you the deck is the same shape, a hair higher, so that the plain one hides under it.
      const over = d.near ? 0.012 : 0;
      d.run(b, s0, s1, a0, b0, a1, b1, y0 - strip.thick - over, y0 + over, y1 - strip.thick - over, y1 + over);
      if (!strip.walk && !d.near && strip.thick > 1) {
        d.use('polymer', b.paint, 0.5);
        for (const side of [-1, 1]) d.run(b, s0, s1, side * b0 - 0.3, side * b0 + 0.3, side * b1 - 0.3, side * b1 + 0.3, y0 - 2.2, y0 + 0.5, y1 - 2.2, y1 + 0.5);
      }
    }
    if (d.near) {
      yield* dressDeck(d, b, strip, lo, hi);
      yield;
    }
  }
}

function* dressDeck(d: Draw, b: Bridge, strip: Strip, from: number, to: number): Generator<void, void> {
  const y = (s: number): number => pick(strip.y, s);
  const steps = (gap: number): number[] => {
    const out: number[] = [];
    for (let s = Math.ceil(from / gap) * gap; s < to; s += gap) out.push(s);
    return out;
  };
  // Rails: posts every two meters, a handrail and a rail at the knee.
  for (const [k, on] of strip.rails.entries()) {
    if (!on) continue;
    const off = (s: number): number => strip.edges(s)[k] + (k ? -0.1 : 0.1);
    for (const s of steps(2)) {
      if (y(s) < 1) continue;
      const next = Math.min(s + 2, to);
      d.use('polymer', strip.walk ? 0x3a352e : b.paint, 0.4);
      d.rod(d.p(b, s, off(s), y(s)), d.p(b, s, off(s), y(s) + 1.1), 0.045);
      for (const h of [1.1, 0.75, 0.4]) d.rod(d.p(b, s, off(s), y(s) + h), d.p(b, next, off(next), y(next) + h), h > 1 ? 0.05 : 0.022);
    }
  }
  yield;
  if (strip.walk) {
    // Boards, each a little its own color, and lamp posts of the old kind.
    for (const s of steps(0.5)) {
      const [a, c] = strip.edges(s);
      d.use('planks', Math.sin(s * 91.7) > 0.3 ? 0x553d29 : 0x452f20, 0.5);
      d.run(b, s + 0.02, s + 0.46, a + 0.25, c - 0.25, a + 0.25, c - 0.25, y(s), y(s) + 0.035, y(s + 0.5), y(s + 0.5) + 0.035);
    }
    for (const s of steps(24)) {
      const [a, c] = strip.edges(s);
      for (const off of [a + 0.15, c - 0.15]) {
        d.use('polymer', 0x22251f);
        d.rod(d.p(b, s, off, y(s)), d.p(b, s, off, y(s) + 3.6), 0.08, 6);
        d.use('polymer', 0xffd9a0, NIGHT_LAMP, 14);
        d.kit.spin([[0, 0], [0.16, 0.05], [0.22, 0.4], [0.06, 0.52], [0, 0.55]], ...d.p(b, s, off, y(s) + 3.6), 8);
      }
    }
    return;
  }
  // Lane lines, kerbs, the floor beams under the deck and tall lamps.
  const half = strip.edges(from)[1];
  for (const off of [-half * 0.72, -half * 0.44, half * 0.44, half * 0.72]) {
    d.use('concrete', 0xb9b6aa, 0.2);
    for (const s of steps(9)) d.run(b, s, s + 3, off - 0.07, off + 0.07, off - 0.07, off + 0.07, y(s) - 0.05, y(s) + 0.03, y(s + 3) - 0.05, y(s + 3) + 0.03);
  }
  yield;
  d.use('polymer', b.paint, 0.6);
  for (const s of steps(5)) d.cross(b, s, -half, half, y(s) - strip.thick - 0.7, y(s) - strip.thick, 0.35);
  for (const s of steps(36)) {
    for (const side of [-1, 1]) {
      const off = side * (half - 0.5);
      d.use('polymer', 0x3c4044);
      d.kit.tube([d.p(b, s, off, y(s)), d.p(b, s, off, y(s) + 6), d.p(b, s, off - side * 1.6, y(s) + 6.5)], 0.09, 5, 0.6, false);
      d.use('polymer', 0xffb766, NIGHT_LAMP, 18);
      d.cross(b, s, off - side * 1.6 - 0.25, off - side * 1.6 + 0.25, y(s) + 6.3, y(s) + 6.46, 0.3);
    }
  }
}

// ---------------------------------------------------------------- Cables

const saddle = (b: Bridge): number => b.top - (b.kind === 'brooklyn' ? 1 : 0.2);
/** How high a main cable hangs, `s` meters along. */
function cableAt(b: Bridge, s: number): number {
  const [a, z] = [b.towers[0], b.towers.at(-1)!], top = saddle(b);
  if (s >= a && s <= z) {
    const t = (s - a) / (z - a);
    return top - 4 * (top - pick(b.road, (a + z) / 2) - b.low) * t * (1 - t);
  }
  const [end, tower] = s < a ? [b.ends[0], a] : [b.ends[1], z];
  const t = Math.max(0, Math.min(1, (s - end) / (tower - end))), foot = pick(b.road, end) + 0.6;
  return foot + (top - foot) * t - (b.kind === 'williamsburg' ? 2 : 7) * t * (1 - t);
}
/** The main cables and the cords that hang the deck from them, between two places. */
function* cables(d: Draw, b: Bridge, from: number, to: number): Generator<void, void> {
  const lo = Math.max(from, b.ends[0]), hi = Math.min(to, b.ends[1]);
  if (!b.cables.length || hi <= lo) return;
  const marks = [lo, ...b.towers.filter((t) => t > lo && t < hi), hi];
  const thick = b.kind === 'gwb' ? 0.46 : b.kind === 'brooklyn' ? 0.22 : 0.3;
  for (const off of b.cables) {
    for (let i = 1; i < marks.length; i++) {
      const n = Math.max(2, Math.ceil((marks[i] - marks[i - 1]) / (d.near ? 6 : 52)));
      const line = Array.from({ length: n + 1 }, (_, k) => {
        const s = marks[i - 1] + ((marks[i] - marks[i - 1]) * k) / n;
        return d.p(b, s, off, cableAt(b, s));
      });
      d.use('polymer', b.kind === 'brooklyn' ? CABLE : b.paint, 0.35);
      d.kit.tube(line, d.near ? thick * 1.04 : thick, d.near ? 8 : 4, 0, false);
    }
    if (d.near) yield;
  }
  // A string of lamps along the outer cables.
  if (!d.near) for (const off of [b.cables[0], b.cables.at(-1)!]) {
    d.use('polymer', b.kind === 'brooklyn' ? 0xfff0d0 : 0xe8f2ff, NIGHT_LAMP, 16);
    for (let s = Math.ceil(lo / 24) * 24; s < hi; s += 24) d.cross(b, s, off - 0.35, off + 0.35, cableAt(b, s) + thick, cableAt(b, s) + thick + 0.55, 0.55);
  } else {
    for (const off of [b.cables[0], b.cables.at(-1)!]) {
      d.use('polymer', 0x55504a);
      for (let s = Math.ceil(lo / 16) * 16; s < hi; s += 16) d.cross(b, s, off - 0.4, off + 0.4, cableAt(b, s) - thick - 0.08, cableAt(b, s) + thick + 0.08, 0.5);
    }
  }
  const gap = b.kind === 'gwb' ? 18 : 2.4, far = gap * (b.kind === 'gwb' ? 3 : 12);
  // Williamsburg's side spans stand on piers of their own.
  const hung = (s: number): boolean => b.kind !== 'williamsburg' || (s > b.towers[0] && s < b.towers.at(-1)!);
  for (const off of b.cables) {
    d.use('polymer', b.kind === 'brooklyn' ? CABLE : b.paint, 0.3);
    for (let s = Math.ceil(lo / gap) * gap; s < hi; s += gap) {
      const coarse = Math.abs(s / far - Math.round(s / far)) < 0.01;
      if ((d.near ? coarse : !coarse) || !hung(s) || b.towers.some((t) => Math.abs(s - t) < 10)) continue;
      const foot = pick(b.road, s), head = cableAt(b, s);
      if (head - foot > 0.8) d.rod(d.p(b, s, off, foot), d.p(b, s, off, head), d.near ? 0.035 : 0.06, 3);
    }
    // Roebling's stays: a fan of wires from each tower down to the deck, which crosses the cords.
    if (b.kind === 'brooklyn') for (const t of b.towers) for (let out = 14, k = 0; out <= 130; out += d.near ? 4.6 : 4.6 * 6, k++) for (const way of [-1, 1]) {
      const s = t + way * out;
      // Each wire belongs to the part its foot is in.
      if (s < from || s >= to || (d.near && k % 6 === 0)) continue;
      d.rod(d.p(b, t + way * 7, off, b.top - 5), d.p(b, s, off, pick(b.road, s) + 0.2), d.near ? 0.04 : 0.065, 3);
    }
    if (d.near) yield;
  }
}

// ---------------------------------------------------------------- Trusses

/** Two walls of lattice along a bridge, between two heights over the road. */
function truss(d: Draw, b: Bridge, from: number, to: number, off: number, low: number, high: number, panel: number, thick: number): void {
  const [lo, hi] = [Math.max(from, b.ends[0]), Math.min(to, b.ends[1])];
  d.use('polymer', b.paint, 0.55);
  for (const side of [-off, off]) {
    for (let s = Math.ceil(lo / panel) * panel; s < hi; s += panel) {
      const next = Math.min(s + panel, hi), [y0, y1] = [pick(b.road, s), pick(b.road, next)];
      d.rod(d.p(b, s, side, y0 + high), d.p(b, next, side, y1 + high), thick);
      d.rod(d.p(b, s, side, y0 + low), d.p(b, s, side, y0 + high), thick * 0.8);
      d.rod(d.p(b, s, side, y0 + low), d.p(b, next, side, y1 + high), thick * 0.6);
      if (d.near) {
        d.rod(d.p(b, s, side, y0 + high), d.p(b, next, side, y1 + low), thick * 0.6);
        d.rod(d.p(b, s, side, y0 + low), d.p(b, next, side, y1 + low), thick);
      }
    }
  }
}
function trusses(d: Draw, b: Bridge, from: number, to: number): void {
  const coarse = d.near ? 1 : 7;
  if (b.kind === 'brooklyn') for (const off of [b.half + 0.15, 7.9]) truss(d, b, from, to, off, -1.2, 2.6, 4.6 * coarse, 0.12);
  if (b.kind === 'manhattan') truss(d, b, from, to, b.half + 0.2, -8.5, 0, 9 * coarse, 0.22);
  if (b.kind === 'williamsburg') truss(d, b, from, to, b.half + 0.3, -8, 4.5, 9 * coarse, 0.3);
  if (b.kind === 'gwb') truss(d, b, from, to, b.half + 0.3, -9, 0, 12 * coarse, 0.3);
  if (b.kind === 'triboro') truss(d, b, from, to, b.half + 0.2, -4, 0, 8 * coarse, 0.2);
}

// ---------------------------------------------------------------- Towers

/** The wall over a pointed or round opening, from `spring` to the block above, with the underside of the arch. */
function spandrel(d: Draw, br: Bridge, s: number, deep: number, a: number, b: number, spring: number, apex: number, top: number, pointed: boolean): void {
  const half = (b - a) / 2, mid = (a + b) / 2, rise = apex - spring, n = d.near ? 20 : 8;
  // Two arcs whose centers lie beyond the middle make the point.
  const c = Math.max(0, (rise * rise - half * half) / (2 * half));
  const curve = (x: number): number => spring + (pointed ? Math.sqrt(Math.max(0, (half + c) ** 2 - (Math.abs(x) + c) ** 2)) : rise * Math.sqrt(Math.max(0, 1 - (x / half) ** 2)));
  for (let i = 0; i < n; i++) {
    const [x0, x1] = [-half + (2 * half * i) / n, -half + (2 * half * (i + 1)) / n];
    const [y0, y1] = [curve(x0), curve(x1)];
    for (const way of [-1, 1]) {
      const at = s + (way * deep) / 2, out = br.course.at(s + way), here = br.course.at(s);
      d.quad(d.p(br, at, mid + x0, y0), d.p(br, at, mid + x1, y1), d.p(br, at, mid + x1, top), d.p(br, at, mid + x0, top), [out[0] - here[0], 0, out[1] - here[1]]);
    }
    d.quad(d.p(br, s - deep / 2, mid + x0, y0), d.p(br, s - deep / 2, mid + x1, y1), d.p(br, s + deep / 2, mid + x1, y1), d.p(br, s + deep / 2, mid + x0, y0), [0, -1, 0]);
  }
}

/** Granite and limestone, three buttressed shafts, two pointed arches and a heavy cornice. */
function* gothic(d: Draw, b: Bridge, t: number): Generator<void, void> {
  const { half, deep, middle, open, spring, apex } = STONE, road = pick(b.road, t), top = b.top;
  const cap = road + apex;
  d.use('concrete', STONE_DARK, 0.7);
  d.batter(b, t, -half - 2, half + 2, WATER - 2, WATER + 5, deep + 8, deep + 6);
  d.use('concrete', GRANITE, -0.16);
  d.batter(b, t, -half - 0.6, half + 0.6, WATER + 5, road - 1.4, deep + 3.4, deep + 0.6, 0.6);
  d.use('concrete', STONE_TINT, -0.22);
  for (const [a, c] of [[-half, -open], [-middle, middle], [open, half]] as const) d.batter(b, t, a, c, road - 1.4, cap, deep + 0.2, deep - 1.6);
  for (const [a, c] of [[-open, -middle], [middle, open]] as const) spandrel(d, b, t, deep - 1.4, a, c, road + spring, road + apex - 1.5, cap, true);
  d.use('concrete', STONE_TINT, -0.3);
  d.cross(b, t, -half + 0.4, half - 0.4, cap, top - 4, deep - 1.6);
  // Cornices, and the cap in two steps. The saddles of the cables sit on top.
  d.use('concrete', 0x635542, -0.2);
  for (const [y, h, out] of [[cap, 1, 1.1], [top - 4, 1.4, 1.5], [top - 2.6, 1.6, 0.2], [top - 1, 1, 0.9]] as const) d.cross(b, t, -half + 0.4 - out, half - 0.4 + out, y, y + h, deep - 1.6 + out * 2);
  // Buttresses run up every face of the shafts.
  d.use('concrete', STONE_TINT, -0.2);
  for (const x of [-half + 1.4, -open - 1.4, -middle + 1, middle - 1, open + 1.4, half - 1.4]) d.batter(b, t, x - 0.8, x + 0.8, WATER + 5, cap - 1, deep + 4.6, deep - 0.4);
  yield;
  if (!d.near) return;
  // Courses of stone: a thin joint round every shaft, dark, every 1.6 m.
  d.use('concrete', 0x342e27, 0.8);
  for (let y = WATER + 6, k = 0; y < cap; y += 1.6, k++) {
    const thin = deep + 0.24 - ((deep * 0.12) * Math.max(0, y - road)) / (cap - road);
    for (const [a, c] of y < road - 1.4 ? [[-half - 0.45, half + 0.45]] : [[-half, -open], [-middle, middle], [open, half]]) d.cross(b, t, a - 0.03, c + 0.03, y, y + 0.07, y < road - 1.4 ? deep + 3.2 - ((y - WATER) / (road - WATER)) * 2.6 : thin);
    if (k % 6 === 5) yield;
  }
  // Blocks under the cornice.
  d.use('concrete', 0x685945, 0.5);
  for (let x = -half + 1; x < half - 1; x += 1.5) d.cross(b, t, x, x + 0.7, top - 5, top - 4, deep + 0.6);
  // Bronze plates over the arches, and the saddles.
  d.use('polymer', 0x1e241c, 0.6);
  d.cross(b, t, -1.4, 1.4, road + 12, road + 13.8, deep + 0.05);
  for (const off of b.cables) d.cross(b, t, off - 0.6, off + 0.6, top - 0.4, top + 0.5, deep * 0.55);
}

/** X bracing between two uprights, in panels. */
function braces(d: Draw, b: Bridge, s: number, a: number, c: number, y0: number, y1: number, panel: number, r: number): void {
  const n = Math.max(1, Math.round((y1 - y0) / panel));
  for (let k = 0; k < n; k++) {
    const [lo, hi] = [y0 + ((y1 - y0) * k) / n, y0 + ((y1 - y0) * (k + 1)) / n];
    d.rod(d.p(b, s, a, lo), d.p(b, s, c, hi), r);
    d.rod(d.p(b, s, c, lo), d.p(b, s, a, hi), r);
    d.rod(d.p(b, s, a, hi), d.p(b, s, c, hi), r * 1.2);
  }
}

/** Steel towers: legs that lean in a little, braced between, on stone piers. */
function* steel(d: Draw, b: Bridge, t: number): Generator<void, void> {
  const road = pick(b.road, t), top = b.top, gwb = b.kind === 'gwb', out = b.half + 0.5;
  const leg = gwb ? 9 : 4.5, deep = gwb ? 16 : 9;
  d.use('concrete', GRANITE, 0.6);
  d.batter(b, t, -out - leg - 2, out + leg + 2, WATER - 2, up8(), deep + 9, deep + 6, 1);
  const lattice = gwb || b.kind === 'williamsburg';
  for (const side of [-1, 1]) {
    const [a, c] = side < 0 ? [-out - leg, -out] : [out, out + leg];
    if (lattice) {
      // Four corner posts with lattice on all faces.
      d.use('polymer', b.paint, -0.12);
      const r = gwb ? 0.9 : 0.5;
      for (const x of [a + r, c - r]) for (const z of [-deep / 2 + r, deep / 2 - r]) d.rod(d.p(b, t + z, x, up8()), d.p(b, t + z * 0.72, x, top - 1), r, d.near ? 8 : 4);
      for (const z of [-deep / 2 + r, deep / 2 - r]) braces(d, b, t + z * 0.86, a + r, c - r, up8(), top - 2, d.near ? (gwb ? 6 : 4.5) : gwb ? 20 : 15, gwb ? 0.28 : 0.2);
      for (const x of [a + r, c - r]) {
        const n = Math.round((top - 2 - up8()) / (d.near ? (gwb ? 7 : 5) : 22));
        for (let k = 0; k < n; k++) {
          const [lo, hi] = [up8() + ((top - 2 - up8()) * k) / n, up8() + ((top - 2 - up8()) * (k + 1)) / n], z = deep * 0.4;
          d.rod(d.p(b, t - z, x, lo), d.p(b, t + z, x, hi), 0.22);
          d.rod(d.p(b, t + z, x, lo), d.p(b, t - z, x, hi), 0.22);
        }
      }
    } else {
      // Manhattan and Triborough: solid columns, two to a side on the Manhattan Bridge, right under the cables.
      d.use('polymer', b.paint, -0.14);
      const cols = b.kind === 'manhattan' ? [5.4, 14.6].map((x) => side * x) : [side * (out + leg / 2)];
      for (const x of cols) {
        d.batter(b, t, x - 1.7, x + 1.7, up8(), top - 2, 8.5, 5.5, 0.3);
        if (d.near) for (const z of [-1, 1]) for (const dx of [-1.1, 0, 1.1]) d.batter(b, t + z * 3.5, x + dx - 0.14, x + dx + 0.14, up8(), top - 6, 1.6, 0.4);
        // A ball on top of each.
        d.use('polymer', b.paint, -0.25);
        d.kit.spin([[1.9, 0], [1.9, 0.8], [0.7, 1.4], [0.5, 2.2], [1, 3], [0.9, 3.7], [0, 4.2]], ...d.p(b, t, x, top - 1), d.near ? 12 : 6);
        d.use('polymer', b.paint, -0.14);
      }
    }
    yield;
  }
  d.use('polymer', b.paint, -0.18);
  if (b.kind === 'manhattan') {
    // Great crosses between the inner columns under and over the deck, and an arched brace at the top.
    for (const [a, c] of [[-14.6, -5.4], [5.4, 14.6], [-5.4, 5.4]] as const) braces(d, b, t, a, c, up8(), road - 10, 14, 0.5);
    for (const [a, c] of [[-14.6, -5.4], [5.4, 14.6]] as const) braces(d, b, t, a, c, road + 14, top - 10, 17, 0.5);
    spandrel(d, b, t, 2.4, -3.8, 3.8, road + 20, road + 30, top - 10, false);
    for (const [a, c] of [[-13, -7], [-3.8, 3.8], [7, 13]] as const) spandrel(d, b, t, 2.2, a, c, top - 13, top - 8, top - 4, false);
    d.cross(b, t, -17, 17, top - 4.4, top - 2, 3.5);
  } else {
    // A portal over the roadway and one under the top.
    braces(d, b, t, -out, out, up8(), road - 11, gwb ? 24 : 14, gwb ? 0.7 : 0.4);
    spandrel(d, b, t, deep * 0.4, -out, out, top - (gwb ? 44 : 18), top - (gwb ? 14 : 8), top - 2, false);
    braces(d, b, t, -out, out, top - (gwb ? 12 : 7), top - 2, 12, 0.45);
    d.cross(b, t, -out - leg, out + leg, top - 2, top, deep * 0.6);
    if (!gwb) braces(d, b, t, -out, out, road + 16, top - 18, 16, 0.4);
  }
  if (!d.near) return;
  yield;
  // Gusset plates and their rivets around the deck, where one comes close.
  for (const x of b.kind === 'manhattan' ? [-14.6, -5.4, 5.4, 14.6] : [-out, out]) for (const z of [-1, 1]) {
    const face = t + z * (lattice ? deep * 0.43 : 4.15);
    d.use('polymer', b.paint, -0.1);
    d.cross(b, face, x - 1.5, x + 1.5, road + 1, road + 9, 0.12);
    d.use('steel', b.paint, 0.2);
    for (let y = road + 1.3; y < road + 9; y += 0.45) for (const dx of [-1.3, -1, 1, 1.3]) d.cross(b, face + z * 0.07, x + dx - 0.05, x + dx + 0.05, y, y + 0.1, 0.06);
    yield;
  }
}
const up8 = (): number => WATER + 8;

// ---------------------------------------------------------------- The cantilever and the arch

/** The top chord of the Queensboro over its upper deck: high at the four towers, low between. */
const HUMP: readonly (readonly [number, number])[] = [[-143, 7], [-70, 22], [0, 54], [60, 32], [120, 17], [180, 13], [240, 17], [300, 32], [360, 54], [408, 34], [456, 27], [504, 34], [552, 54], [612, 30], [660, 17], [702, 13], [750, 17], [800, 32], [852, 54], [920, 22], [992, 7]];

function cantilever(d: Draw, b: Bridge, from: number, to: number): void {
  const panel = d.near ? 9 : 24, [lo, hi] = [Math.max(from, -143), Math.min(to, 992)];
  if (hi <= lo) return;
  d.use('polymer', b.paint, -0.1);
  const marks = [lo];
  for (let s = Math.ceil((lo + 0.1) / panel) * panel; s < hi; s += panel) marks.push(s);
  marks.push(hi);
  for (const off of [-b.half, b.half]) for (let i = 1; i < marks.length; i++) {
    const [s0, s1] = [marks[i - 1], marks[i]], [r0, r1] = [pick(b.road, s0), pick(b.road, s1)];
    const [t0, t1] = [r0 + pick(HUMP, s0), r1 + pick(HUMP, s1)];
    d.rod(d.p(b, s0, off, t0), d.p(b, s1, off, t1), 0.65);
    d.rod(d.p(b, s0, off, r0 - 9), d.p(b, s1, off, r1 - 9), 0.55);
    d.rod(d.p(b, s0, off, r0 - 9), d.p(b, s0, off, t0), 0.3);
    d.rod(d.p(b, s0, off, i % 2 ? r0 - 9 : t0), d.p(b, s1, off, i % 2 ? t1 : r1 - 9), 0.3);
    if (off < 0 && pick(HUMP, s0) > 9) {
      // Bracing overhead, from one wall to the other.
      d.rod(d.p(b, s0, -off, t0), d.p(b, s0, off, t0), 0.25);
      if (d.near) d.rod(d.p(b, s0, -off, t0), d.p(b, s1, off, t1), 0.15);
    }
  }
}
function* queensTower(d: Draw, b: Bridge, t: number): Generator<void, void> {
  const road = pick(b.road, t), top = b.top;
  d.use('concrete', STONE_TINT, 0.5);
  d.batter(b, t, -b.half - 3, b.half + 3, WATER - 2, road - 10, 14, 11, 1.5);
  d.use('polymer', b.paint, -0.14);
  for (const off of [-b.half, b.half]) {
    for (const z of [-3, 3]) d.rod(d.p(b, t + z, off, road - 9), d.p(b, t + z * 0.5, off, top - 4), 0.75, d.near ? 8 : 4);
    // The finials: a collar, a ball and a long point.
    d.kit.spin([[1.6, 0], [2, 1], [0.8, 2], [0.5, 4], [1.3, 5.2], [0.5, 6.4], [0.18, 9], [0, 13]], ...d.p(b, t, off, top - 5), d.near ? 10 : 5);
  }
  braces(d, b, t, -b.half, b.half, road + 14, top - 5, 13, 0.4);
  spandrel(d, b, t, 2, -b.half + 1, b.half - 1, road + 5, road + 11, road + 14, false);
  yield;
}

function arch(d: Draw, b: Bridge, from: number, to: number): void {
  const span = 310, n = d.near ? 40 : 20;
  const low = (s: number): number => WATER + 7 + 68 * (1 - ((s - span / 2) / (span / 2)) ** 2);
  const high = (s: number): number => { const k = (2 * s) / span - 1; return WATER + 64 + 29 * (1 - 2.2 * k * k + 1.2 * k * k * k * k); };
  d.use('polymer', b.paint, -0.14);
  for (const off of [-b.half, b.half]) for (let i = 0; i < n; i++) {
    const [s0, s1] = [(span * i) / n, (span * (i + 1)) / n];
    if (s0 < from || s0 >= to) continue;
    d.rod(d.p(b, s0, off, low(s0)), d.p(b, s1, off, low(s1)), 1.1, d.near ? 6 : 4);
    d.rod(d.p(b, s0, off, high(s0)), d.p(b, s1, off, high(s1)), 0.6);
    d.rod(d.p(b, s0, off, low(s0)), d.p(b, s0, off, high(s0)), 0.4);
    d.rod(d.p(b, s0, off, i % 2 ? low(s0) : high(s0)), d.p(b, s1, off, i % 2 ? high(s1) : low(s1)), 0.35);
    const road = pick(b.road, s0);
    if (low(s0) > road) d.rod(d.p(b, s0, off, road), d.p(b, s0, off, low(s0)), 0.22);
    else d.rod(d.p(b, s0, off, low(s0)), d.p(b, s0, off, road), 0.3);
    if (off < 0) d.rod(d.p(b, s0, -off, high(s0)), d.p(b, s0, off, high(s0)), 0.25);
  }
}
function* hellTower(d: Draw, b: Bridge, t: number): Generator<void, void> {
  const s = t + (t ? 12 : -12), road = pick(b.road, t), top = b.top, w = b.half + 3;
  d.use('concrete', 0x756e62, -0.12);
  d.batter(b, s, -w - 1, w + 1, WATER - 2, road - 1.4, 25, 23, 1);
  for (const side of [-1, 1]) d.batter(b, s, side < 0 ? -w : b.half - 3, side < 0 ? -b.half + 3 : w, road - 1.4, top - 10, 22, 19);
  spandrel(d, b, s, 19, -b.half + 3, b.half - 3, road + 14, road + 22, top - 10, false);
  d.cross(b, s, -w - 1, w + 1, top - 10, top - 7, 22);
  d.cross(b, s, -w + 2, w - 2, top - 7, top, 17);
  yield;
}

// ---------------------------------------------------------------- Approaches and the small bridges

/** What holds up the deck on land: arches of stone, or steel bents. */
function* approaches(d: Draw, b: Bridge, from: number, to: number): Generator<void, void> {
  const stone = b.kind === 'brooklyn' || b.kind === 'manhattan' || b.kind === 'highbridge', tint = b.kind === 'brooklyn' ? 0x5e4638 : b.kind === 'manhattan' ? 0x575042 : 0x55493c;
  const all = approachPiers(b), h = (s: number): number => pick(b.road, s) - 1.4 - (b.lower ?? 0);
  for (const [i, s] of all.entries()) {
    if (s < from || s >= to || h(s) < WATER + 3) continue;
    if (stone) {
      d.use(b.kind === 'brooklyn' ? 'brick' : 'concrete', tint, 0.6);
      d.cross(b, s, -b.half + 0.6, b.half - 0.6, WATER - 2, h(s), 4.4);
      const next = all[i + 1];
      if (next && next - s < 23) {
        const a = s + 2.2, z = next - 2.2, crown = Math.min(h(a), h(z)) - 1.2, spring = Math.max(1.5, crown - (z - a) / 2), n = d.near ? 14 : 4;
        const curve = (k: number): number => spring + (crown - spring) * Math.sqrt(Math.max(0, 1 - (2 * k - 1) ** 2));
        for (let j = 0; j < n; j++) {
          const [s0, s1] = [a + ((z - a) * j) / n, a + ((z - a) * (j + 1)) / n];
          d.run(b, s0, s1, -b.half + 0.8, b.half - 0.8, -b.half + 0.8, b.half - 0.8, curve(j / n), Math.max(curve(j / n) + 0.3, h(s0)), curve((j + 1) / n), Math.max(curve((j + 1) / n) + 0.3, h(s1)));
        }
        // The stone ring of the arch.
        if (d.near) {
          d.use('concrete', 0x7e735f, 0.4);
          for (let j = 0; j < n; j++) for (const off of [-b.half + 0.65, b.half - 0.65]) d.rod(d.p(b, a + ((z - a) * j) / n, off, curve(j / n) + 0.3), d.p(b, a + ((z - a) * (j + 1)) / n, off, curve((j + 1) / n) + 0.3), 0.32);
        }
      }
    } else {
      d.use('polymer', b.paint, 0.6);
      for (const off of [-b.half + 1.5, b.half - 1.5]) d.cross(b, s, off - 0.8, off + 0.8, WATER - 2, h(s), 1.6);
      braces(d, b, s, -b.half + 1.5, b.half - 1.5, Math.max(0, h(s) - 9), h(s), 9, 0.25);
    }
    if (d.near) yield;
  }
  // The anchorages: great blocks of stone that hold the cables.
  if (!b.cables.length) return;
  for (const end of b.ends) {
    const way = end < 0 ? -1 : 1, s = end + way * 25;
    if (s < from || s >= to) continue;
    const road = pick(b.road, end);
    d.use('concrete', b.kind === 'brooklyn' ? STONE_TINT : 0x575042, -0.08);
    d.batter(b, s, -b.half - 2, b.half + 2, WATER - 2, road - 1.4, 47, 45, 0.6);
    d.cross(b, s, -b.half - 2.3, b.half + 2.3, road - 3, road - 1.5, 47);
    if (d.near) for (let y = 1.4; y < road - 3.5; y += 1.4) {
      d.use('concrete', 0x353029, 0.8);
      d.cross(b, s, -b.half - 2.03, b.half + 2.03, y, y + 0.07, 46.7);
    }
    yield;
  }
}

/** The Manhattan Bridge's arch and colonnade at Canal Street. */
function* canalArch(d: Draw, b: Bridge): Generator<void, void> {
  const s = b.course.from + ARCH.back;
  d.use('concrete', 0x8a7d66, -0.25);
  for (const side of [-1, 1]) d.cross(b, s, side < 0 ? -ARCH.half : ARCH.open, side < 0 ? -ARCH.open : ARCH.half, 0, 17, ARCH.deep);
  spandrel(d, b, s, ARCH.deep, -ARCH.open, ARCH.open, 9, 16, 17, false);
  d.cross(b, s, -ARCH.half - 0.8, ARCH.half + 0.8, 17, 18.4, ARCH.deep + 1.6);
  d.cross(b, s, -ARCH.half, ARCH.half, 18.4, ARCH.high - 1, ARCH.deep - 0.4);
  d.cross(b, s, -ARCH.half - 0.5, ARCH.half + 0.5, ARCH.high - 1, ARCH.high, ARCH.deep + 0.6);
  for (const way of [-1, 1]) {
    const face = s + way * (ARCH.deep / 2 + 0.1);
    d.use('concrete', 0x5e5546, 0.6);
    d.cross(b, face, -ARCH.half + 0.6, ARCH.half - 0.6, 19.2, 21.4, 0.2);
    d.use('concrete', 0x9a8d74, -0.25);
    // Figures along the frieze, the keystone, and blocks under both cornices.
    for (let x = -ARCH.half + 1.4; x < ARCH.half - 1; x += 1.25) d.cross(b, face + way * 0.15, x, x + 0.5, 19.5, 20.5 + 0.6 * Math.abs(Math.sin(x * 7)), 0.2, 0.08);
    d.cross(b, face + way * 0.4, -0.9, 0.9, 15.4, 17.4, 0.8, 0.1);
    for (let x = -ARCH.half; x < ARCH.half; x += 1.1) for (const y of [16.55, ARCH.high - 1.45]) d.cross(b, face + way * 0.35, x, x + 0.5, y, y + 0.45, 0.6);
    for (const side of [-1, 1]) {
      const mid = side * (ARCH.open + ARCH.half) / 2;
      d.cross(b, face + way * 0.25, mid - 2.4, mid + 2.4, 0, 3, 0.5);
      d.cross(b, face + way * 0.3, mid - 2, mid + 2, 12.6, 13.4, 0.6);
      d.use('polymer', 0x8a7d66, -0.35);
      d.kit.spin([[1.3, 0], [0.8, 0.8], [1, 4], [0.5, 6], [0.7, 6.8], [0, 7.4]], ...d.p(b, face + way * 0.9, mid, 3), d.near ? 10 : 5);
      d.use('concrete', 0x9a8d74, -0.25);
    }
  }
  d.use('concrete', 0x8a7d66, -0.25);
  yield;
  // A curved row of columns runs out from each side.
  for (const side of [-1, 1]) {
    let before: P3 | null = null;
    for (let k = 0; k <= 7; k++) {
      const a = (k / 7) * 1.5, off = side * (ARCH.half + 1 + Math.sin(a) * 20), at = s - (1 - Math.cos(a)) * 22;
      d.use('concrete', 0x8a7d66, -0.2);
      d.kit.spin([[1, 0], [1, 0.6], [0.68, 0.8], [0.56, 9], [0.85, 9.5], [0.85, 10]], ...d.p(b, at, off, 0), d.near ? 14 : 6);
      const head = d.p(b, at, off, 10.6);
      if (before) d.rod(before, head, 0.75);
      before = head;
    }
    yield;
  }
}

function lowBridge(d: Draw, b: Bridge, from: number, to: number): void {
  const inside = (s: number): boolean => s >= from && s < to;
  for (const t of b.towers) {
    if (!inside(t)) continue;
    d.use('concrete', GRANITE, 0.6);
    d.cross(b, t, -b.half, b.half, WATER - 2, pick(b.road, t) - 1.2, 6, 0.1);
    if (b.kind !== 'low') continue;
    d.use('concrete', 0x756e62, 0.5);
    for (const off of [-b.half - 2, b.half + 2]) {
      d.cross(b, t, off - 2, off + 2, WATER - 2, pick(b.road, t) + 5, 5);
      d.use('rooftile', 0x4c5a54, 0.4).spin([[3.2, 0], [0.4, 2.6], [0, 3.4]], ...d.p(b, t, off, pick(b.road, t) + 5), 4);
      d.use('concrete', 0x756e62, 0.5);
    }
  }
  if (b.kind !== 'low') return;
  d.use('polymer', b.paint, 0.4);
  const panel = d.near ? 7.5 : 15;
  for (const off of [-b.half - 0.2, b.half + 0.2]) for (let s = -45, k = 0; s < 45; s += panel, k++) {
    if (!inside(s)) continue;
    const high = (x: number): number => pick(b.road, x) + 10 - 5 * (x / 45) ** 2;
    d.rod(d.p(b, s, off, high(s)), d.p(b, s + panel, off, high(s + panel)), 0.35);
    d.rod(d.p(b, s, off, pick(b.road, s)), d.p(b, s, off, high(s)), 0.25);
    d.rod(d.p(b, s, off, k % 2 ? pick(b.road, s) : high(s)), d.p(b, s + panel, off, k % 2 ? high(s + panel) : pick(b.road, s + panel)), 0.22);
    if (off < 0) d.rod(d.p(b, s, off, high(s)), d.p(b, s, -off, high(s)), 0.18);
  }
}

/** All of one bridge between two places along it. */
function* stretch(d: Draw, b: Bridge, from: number, to: number): Generator<void, void> {
  const here = (t: number): boolean => t >= from && t < to;
  yield* decks(d, b, from, to);
  trusses(d, b, from, to);
  if (d.near) yield;
  yield* cables(d, b, from, to);
  yield* approaches(d, b, from, to);
  if (b.kind === 'queensboro') cantilever(d, b, from, to);
  if (b.kind === 'hellgate') arch(d, b, from, to);
  if (b.kind === 'low' || b.kind === 'highbridge') lowBridge(d, b, from, to);
  if (b.kind === 'manhattan' && here(b.course.from + ARCH.back)) yield* canalArch(d, b);
  for (const t of b.towers) {
    if (!here(t)) continue;
    if (b.kind === 'brooklyn') yield* gothic(d, b, t);
    else if (b.kind === 'queensboro') yield* queensTower(d, b, t);
    else if (b.kind === 'hellgate') yield* hellTower(d, b, t);
    else if (b.cables.length) yield* steel(d, b, t);
  }
}

// ---------------------------------------------------------------- Piers, boats and the statue

/** The decks of the piers and the boats that lie there. What stands on the piers comes with the houses. */
function harbor(d: Draw): void {
  for (const [name, ring, parts] of PIERS) {
    const green = name === 'Little Island' || /Pier (1|3|6|45)\b/.test(name);
    if (name !== 'Little Island') {
      d.use(green ? 'concrete' : 'paving', green ? 0x35482c : 0x66625a, 0.5);
      for (const p of parts) {
        const way = (p[2] - p[0]) * (p[5] - p[3]) - (p[3] - p[1]) * (p[4] - p[2]) > 0;
        const ids = Array.from({ length: p.length / 2 }, (_, k) => d.kit.vertex(p[k * 2], 0, p[k * 2 + 1], 0, 1, 0));
        d.kit.face(...(way ? ids.toReversed() : ids));
      }
    }
    // The timber edge.
    d.use('wood', 0x3c332a, 0.8);
    for (let i = 0; i < ring.length; i += 2) {
      const j = (i + 2) % ring.length, [ax, az, bx, bz] = [ring[i], ring[i + 1], ring[j], ring[j + 1]];
      const l = Math.hypot(bx - ax, bz - az) || 1, n: P3 = [(bz - az) / l, 0, -(bx - ax) / l];
      // Seen from both sides, since the outlines run either way round.
      d.quad([ax, -0.9, az], [bx, -0.9, bz], [bx, 0.02, bz], [ax, 0.02, az], n);
      d.quad([ax, -0.9, az], [bx, -0.9, bz], [bx, 0.02, bz], [ax, 0.02, az], [-n[0], 0, -n[2]]);
    }
  }
  // Ferries and tour boats: white hulls, a cabin of windows and a wheelhouse.
  for (const [x, z, turn, tint] of BOATS) d.kit.put(x, WATER, z, turn, () => {
    const hull = (y: number, w: number, l: number): P3[] => [[-w, y, -l], [w, y, -l], [w, y, l * 0.72], [-w, y, l * 0.72]];
    d.use('polymer', tint, 0.4);
    d.loft(hull(-0.3, 3.4, 15), hull(2, 4.4, 17), true);
    d.loft([[-4.4, 2, 12], [4.4, 2, 12], [0.3, 2, 19], [-0.3, 2, 19]], [[-4.4, 1, 12], [4.4, 1, 12], [0.3, 1, 18], [-0.3, 1, 18]]);
    d.use('polymer', 0xcfd2cf, 0.3).box(-3.8, 2, -14, 3.8, 5, 8, 0);
    d.use('polymer', 0xffe2b0, NIGHT_LAMP, 5);
    for (let k = -13; k < 7; k += 2.4) for (const side of [-1, 1]) d.kit.box(side * 3.8 - 0.06, 3.1, k, side * 3.8 + 0.06, 4.3, k + 1.6, 0);
    d.use('polymer', 0xcfd2cf, 0.3).box(-2.2, 5, -2, 2.2, 7.4, 5, 0);
    d.use('polymer', 0x1d252c, 0.2).box(-2.25, 6, 5, 2.25, 7, 5.08, 0);
  });
  for (const p of tulips()) {
    // A tulip: a thin stem that opens into a pot, planted on top.
    d.use('concrete', 0x8e8a80, 0.6);
    d.kit.spin([[0.6, WATER - 1], [0.6, WATER + 1], [p.r * 0.5, p.y - 2.4], [p.r * 0.97, p.y - 0.5], [p.r, p.y]], p.x, 0, p.z, 6);
    d.use('concrete', Math.sin(p.x * 3.1 + p.z) > 0 ? 0x3a5228 : 0x465a2c, 0.5);
    d.kit.spin([[p.r, p.y], [p.r * 0.6, p.y + 0.08], [0, p.y + 0.1]], p.x, 0, p.z, 6);
  }
}
const BOATS: readonly (readonly [x: number, z: number, turn: number, tint: number])[] = [
  [950, 5262, 75, 0xd8d8d2], [1015, 5040, 100, 0xd9a21b], [-2080, -800, 90, 0xd8d8d2], [-2085, -690, 90, 0x1f3f66], [-1985, -175, 88, 0xd8d8d2], [1700, 5560, 20, 0xd8d8d2], [-655, 4640, 5, 0xd8d8d2], [-1740, 960, 90, 0x8a2a22],
];

/** The statue and what she stands on. */
function* liberty(d: Draw): Generator<void, void> {
  const { x, z, island, fort, base, heel, torch } = LIBERTY, near = d.near;
  const ring = (r: number, n: number, y: number, turn = 0): P3[] => Array.from({ length: n }, (_, k) => {
    const a = ((k + 0.5) / n) * Math.PI * 2 + turn;
    return [x + Math.sin(a) * r, y, z + Math.cos(a) * r];
  });
  const wall = (low: P3[], high: P3[]): void => low.forEach((a, i) => {
    const j = (i + 1) % low.length;
    d.quad(a, low[j], high[j], high[i], [a[0] + low[j][0] - 2 * x, 0, a[2] + low[j][2] - 2 * z]);
  });
  const lid = (pts: P3[]): void => pts.forEach((a, i) => d.quad([x, a[1], z], a, pts[(i + 1) % pts.length], [x, a[1], z], [0, 1, 0]));
  d.use('concrete', STONE_DARK, 0.7);
  wall(ring(island + 1.5, 12, WATER - 2), ring(island, 12, 0));
  d.use('concrete', 0x3c5230, 0.4);
  lid(ring(island, 12, 0));
  d.use('paving', 0x6a655c, 0.4);
  for (let k = 0; k < 48; k++) {
    const [a, c] = [(k / 48) * Math.PI * 2, ((k + 1) / 48) * Math.PI * 2];
    const at = (t: number, r: number): P3 => [x + Math.sin(t) * r, 0.03, z + Math.cos(t) * r];
    d.quad(at(a, 78), at(a, 86), at(c, 86), at(c, 78), [0, 1, 0]);
  }
  // A ring of round trees inside the walk, but open in front of her.
  for (let k = 0; k < 64; k++) {
    const a = (k / 64) * Math.PI * 2, r = 58 + (k % 3) * 8;
    if (Math.cos(a) > 0.85) continue;
    const [px, pz] = [x + Math.sin(a) * r, z + Math.cos(a) * r], h = 4 + ((k * 7) % 5) * 0.7;
    d.use('wood', 0x3a2c20, 0.5).spin([[0.35, 0], [0.25, h * 0.6]], px, 0, pz, 5);
    d.use('concrete', k % 2 ? 0x25401c : 0x2f4a20, 0.6).spin([[0, h * 0.4], [h * 0.42, h * 0.6], [h * 0.48, h * 0.95], [h * 0.25, h * 1.3], [0, h * 1.42]], px, 0, pz, near ? 9 : 5);
  }
  // Fort Wood, a star of eleven points.
  const star = (y: number, k: number): P3[] => Array.from({ length: 22 }, (_, i) => {
    const a = (i / 22) * Math.PI * 2, r = (i % 2 ? 27 : 42) * k;
    return [x + Math.sin(a) * r, y, z + Math.cos(a) * r];
  });
  d.use('concrete', 0x736a5e, -0.15);
  wall(star(0, 1.04), star(fort, 0.98));
  d.use('concrete', 0x6f695e, 0.4);
  lid(star(fort, 0.98));
  // The pedestal: a wide foot, then the shaft with its loggia and two cornices. Square to the compass of the game.
  const block = (half: number, y0: number, y1: number, top = half): void => {
    wall(ring(half * Math.SQRT2, 4, y0), ring(top * Math.SQRT2, 4, y1));
    lid(ring(top * Math.SQRT2, 4, y1));
  };
  d.use('concrete', 0x695c4a, -0.28);
  block(14, fort, fort + 3.5, 13.5);
  block(11.5, fort + 3.5, base, 11);
  block(9.4, base, base + 2);
  block(8.4, base + 2, heel - 9, 7.4);
  block(8.6, heel - 9, heel - 7.8);
  block(6.8, heel - 7.8, heel - 3.5, 6.5);
  block(7.8, heel - 3.5, heel - 2.4);
  block(5.6, heel - 2.4, heel, 5.2);
  // Columns of the loggia, and stones set in the faces.
  for (let q = 0; q < 4; q++) d.kit.put(x, 0, z, q * 90, () => {
    d.use('concrete', 0x4a4238, 0.6).box(-4, base + 11, 7.3, 4, heel - 9.6, 7.75, 0);
    d.use('concrete', 0x8a7d66, -0.25);
    for (const k of [-3.9, -1.3, 1.3, 3.9]) d.kit.spin([[0.5, 0], [0.42, heel - 9.6 - base - 11]], k, base + 11, 7.9, near ? 10 : 5);
    for (let k = -6; k <= 6; k += 2.4) d.kit.box(k - 0.6, base + 6.4, 7.7, k + 0.6, base + 7.8, 8.2, 0);
  });
  yield;
  // The gown, in copper gone green: a surface round her with deep folds, that gathers from the hem to the shoulders.
  const H = 28;
  const girth = (t: number): [number, number] => {
    const table = [[0, 5.2, 4.6], [0.08, 4.6, 4], [0.35, 3.7, 3.1], [0.55, 3.5, 2.7], [0.72, 3.9, 2.8], [0.84, 4.1, 2.5], [0.92, 2.8, 2], [1, 1.2, 1.2]];
    let i = 1;
    while (i < table.length - 1 && t > table[i][0]) i++;
    const k = (t - table[i - 1][0]) / (table[i][0] - table[i - 1][0]);
    return [table[i - 1][1] + (table[i][1] - table[i - 1][1]) * k, table[i - 1][2] + (table[i][2] - table[i - 1][2]) * k];
  };
  d.use('polymer', COPPER, -0.32);
  d.kit.sheet(near ? 96 : 28, near ? 40 : 12, (s, t) => {
    const a = -s * Math.PI * 2, [w, deep] = girth(t);
    // Folds hang straight below and run slantwise across the breast, where the cloak goes over her left shoulder.
    const fold = 1 + (0.085 * Math.sin(a * 13 + t * 2) + 0.05 * Math.sin(a * 7 - t * 9)) * (1 - t * 0.6) + (t > 0.5 && t < 0.88 ? 0.06 * Math.sin((t * 26 + Math.sin(a) * 5)) * Math.max(0, Math.cos(a)) : 0);
    return [x + Math.sin(a) * w * fold, heel + t * H, z + Math.cos(a) * deep * fold];
  });
  yield;
  const neck = heel + H;
  d.kit.sheet(near ? 40 : 12, near ? 8 : 3, (s, t) => {
    const a = -1.9 + s * 3.8, [w, deep] = girth(0.52 + 0.4 * s * 0.8 + t * 0.09);
    const out = 1.13 + 0.07 * Math.sin(t * 14 + s * 5) + 0.05 * Math.sin(s * 23);
    return [x + Math.sin(a) * w * out, heel + H * (0.47 + 0.42 * s + t * 0.11), z + Math.cos(a) * deep * out];
  }, true);
  // And the part that falls down her back and left side.
  d.kit.sheet(near ? 24 : 8, near ? 20 : 6, (s, t) => {
    const a = 1.1 + s * 3.2, [w, deep] = girth(0.08 + t * 0.82), out = 1.14 + 0.08 * Math.sin(s * 31 + t * 3) * (1 - t * 0.5);
    return [x + Math.sin(a) * w * out, heel + H * (0.08 + t * 0.82), z + Math.cos(a) * deep * out];
  }, true);
  // Neck, head and hair.
  d.kit.spin([[1.25, -0.4], [0.95, 0.6], [0.9, 1.6]], x, neck, z, near ? 16 : 8);
  d.kit.spin([[0.6, 0], [1.45, 0.7], [1.75, 2], [1.7, 3], [1.25, 4], [0, 4.4]], x, neck + 1, z, near ? 20 : 10);
  // The face is only hinted at: brow, nose, lips.
  d.use('polymer', 0x44806d, -0.34);
  d.kit.box(x - 0.9, neck + 3.55, z + 1.5, x + 0.9, neck + 3.85, z + 1.82, 0.1);
  d.kit.box(x - 0.17, neck + 2.6, z + 1.55, x + 0.17, neck + 3.6, z + 1.98, 0.12);
  d.kit.box(x - 0.45, neck + 2.05, z + 1.55, x + 0.45, neck + 2.3, z + 1.8, 0.1);
  // The crown: a band with windows, and seven rays.
  d.use('polymer', COPPER, -0.32);
  d.kit.spin([[1.72, 0], [1.9, 0.15], [1.8, 0.85], [1.55, 1]], x, neck + 4, z - 0.15, near ? 20 : 10);
  for (let k = -3; k <= 3; k++) {
    const a = (k / 3) * 1.75, foot: P3 = [x + Math.sin(a) * 1.5, neck + 4.6 + Math.cos(a) * 0.35, z + Math.cos(a) * 1.5 - 0.3];
    const tip: P3 = [x + Math.sin(a) * 4.4, neck + 6.1 + Math.cos(a) * 1.5, z + Math.cos(a) * 3 - 0.8];
    d.kit.tube([foot, tip], (t) => 0.38 * (1 - t) + 0.03, near ? 6 : 4);
  }
  // Her right arm goes up with the torch, in a loose sleeve.
  const shoulder: P3 = [x - 3.1, neck - 2.6, z], elbow: P3 = [x - 4.5, neck + 3.4, z + 0.2], hand: P3 = [x - 3.7, torch - 7.6, z - 0.4];
  d.kit.tube([shoulder, elbow], (t) => 1.55 - 0.65 * t, near ? 14 : 7);
  d.kit.tube([elbow, hand], (t) => 0.85 - 0.33 * t, near ? 12 : 6);
  d.kit.tube([[x - 3.3, neck - 3.5, z], [x - 4.3, neck + 0.5, z - 0.4]], (t) => 1.7 - 0.9 * t, near ? 12 : 6);
  // The torch: handle, balcony with its rail, and the flame in gilt.
  d.kit.spin([[0.3, 0], [0.55, 1.6], [0.6, 2.4], [1.6, 3.1], [1.7, 3.4], [1.1, 3.5]], hand[0], hand[1] - 0.6, hand[2], near ? 16 : 8);
  if (near) for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    d.rod([hand[0] + Math.sin(a) * 1.6, hand[1] + 2.8, hand[2] + Math.cos(a) * 1.6], [hand[0] + Math.sin(a) * 1.6, hand[1] + 3.7, hand[2] + Math.cos(a) * 1.6], 0.06);
  }
  const flame: [number, number][] = [[0.9, 0], [1.25, 0.9], [0.85, 2], [0.45, 2.9], [0, 4]];
  d.use('steel', 0xe0a63c, -0.9, 0, 1).spin(flame, hand[0], torch - 5, hand[2], near ? 14 : 7);
  d.use('polymer', 0xffc060, NIGHT_LAMP, 9).spin([[1.27, 0.85], [1.0, 1.7]], hand[0], torch - 5, hand[2], near ? 14 : 7);
  // Her left arm holds the tablet against her side.
  d.use('polymer', COPPER, -0.32);
  d.kit.tube([[x + 3, neck - 2.8, z], [x + 4.4, neck - 8, z + 0.6], [x + 3.4, neck - 9.2, z + 3]], (t) => 1.3 - 0.75 * t, near ? 12 : 6, 1.4);
  d.kit.put(x + 3.5, neck - 7, z + 2.9, 26, () => {
    d.kit.box(-2.1, -3.6, -0.45, 2.1, 3.6, 0.45, 0.12);
    if (near) for (let k = 0; k < 6; k++) d.use('polymer', 0x2a5247, -0.28).box(-1.4, 1.8 - k * 0.75, 0.45, 1.4, 2.05 - k * 0.75, 0.52, 0);
  }, 0, -12);
  yield;
}

// ---------------------------------------------------------------- Near and far

interface Part { x: number; y: number; z: number; r: number; steps: () => Generator<void, Draw>; mesh: Mesh | null }

function part(box: readonly (readonly [number, number])[], draw: (d: Draw) => Generator<void, void>): Part {
  const x = box.reduce((s, p) => s + p[0], 0) / box.length, z = box.reduce((s, p) => s + p[1], 0) / box.length;
  const r = Math.max(...box.map((p) => Math.hypot(p[0] - x, p[1] - z)));
  return { x, y: 40, z, r, mesh: null, *steps() { const d = new Draw(true); yield* draw(d); return d; } };
}

export class IslandBridges {
  readonly group = new Group();
  private readonly stuff: ShaderMaterial;
  private readonly parts: Part[] = [];
  private job: { part: Part; steps: Generator<void, Draw> } | null = null;
  /** How many triangles each plain shape has, for whoever counts. */
  readonly sums: Record<string, number> = {};

  constructor(stuff: ShaderMaterial) {
    this.stuff = floodable(stuff);
    const plainly = (name: string, draw: (d: Draw) => Generator<void, void>): void => {
      const d = new Draw(false);
      // Far off no edge is round.
      d.kit.coarse = () => true;
      const steps = draw(d);
      while (!steps.next().done);
      this.sums[name] = d.kit.size / 3;
      this.add(d);
    };
    for (const b of BRIDGES) {
      const { from, to } = b.course;
      plainly(b.name, (d) => stretch(d, b, from, to + 1));
      for (let s = from; s < to; s += PART) {
        const end = Math.min(s + PART, to);
        this.parts.push(part([b.course.at(s), b.course.at((s + end) / 2), b.course.at(end)], (d) => stretch(d, b, s, end >= to ? to + 1 : end)));
      }
    }
    // eslint-disable-next-line require-yield
    plainly('piers', function* (d) { harbor(d); });
    plainly('liberty', liberty);
    this.parts.push(part([[LIBERTY.x - 30, LIBERTY.z], [LIBERTY.x + 30, LIBERTY.z]], liberty));
  }

  private add(d: Draw): Mesh {
    const mesh = new Mesh(d.kit.geometry(), this.stuff);
    mesh.matrixAutoUpdate = false;
    this.group.add(mesh);
    return mesh;
  }

  /** Brings the parts near you, a little every frame, and drops those left behind. */
  update(eye: Vector3, spare = SPARE): void {
    const away = (p: Part): number => Math.hypot(p.x - eye.x, p.z - eye.z, Math.max(0, eye.y - 110)) - p.r;
    const until = performance.now() + spare;
    let next: Part | null = null, best = NEAR;
    for (const p of this.parts) {
      const a = away(p);
      if (p.mesh && a > NEAR + LATE) {
        this.group.remove(p.mesh);
        p.mesh.geometry.dispose();
        p.mesh = null;
      } else if (!p.mesh && a < best && p !== this.job?.part) [next, best] = [p, a];
    }
    do {
      if (!this.job) {
        const p: Part | undefined = next ?? this.parts.filter((q) => !q.mesh && away(q) < NEAR).toSorted((a, b) => away(a) - away(b))[0];
        next = null;
        if (!p) return;
        this.job = { part: p, steps: p.steps() };
      }
      const step = this.job.steps.next();
      if (step.done) {
        this.job.part.mesh = this.add(step.value);
        this.job = null;
      }
    } while (performance.now() < until);
  }
}
