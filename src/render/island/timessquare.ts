import { BufferAttribute, BufferGeometry, CanvasTexture, Color, LinearFilter, LinearMipmapLinearFilter, Mesh, ShaderMaterial, Vector3 } from 'three';
import { hasTile, islandTileAside, tileOf, type IslandHouse } from '../../content/island/index.ts';
import { dice } from '../../lab/art/grow/kit.ts';
import { LIGHT_PARS, shared, sharedBlock } from '../light.ts';
import type { Patch } from '../mile-light.ts';
import { sidesOf, type Side } from './house.ts';
// Inside the page, since a private page may not serve letters as files.
import inter from './inter.woff2?inline';

/**
 * Times Square: screens on the real walls of the houses around the bow tie, theater marquees in the side streets and the red steps over the
 * ticket booth. Everything is one mesh in one draw, there from the start, so it is also seen from far off. The pictures are drawn by the shader.
 */

/** Where the two roads run through the square, as the island's streets have them. */
const BROADWAY = [-451, -692, -470, -777, -486, -857, -504, -938, -528, -1016, -549, -1094, -567, -1174];
const SEVENTH = [-503, -692, -503, -1175];
const TOP = -1185, BOTTOM = -685;
/** One Times Square at the south end and Two at the north: screens all the way up, on every face. */
const TOWERS: [x: number, z: number][] = [[-480, -730], [-531, -1135]];
const SIDE_STREETS = [-857, -938, -1016];
/** How high screens may go: some twenty floors. */
const HIGHEST = 66;
/** How far the face of a screen stands off the wall, and its frame's back. */
const OFF = 0.46, BACK = 0.3;

/** What a piece of the mesh is. */
const PICTURE = 0, FRAME = 1, BULB = 2, STEP_GLASS = 3;

/** The words on the sheet, all of made-up things. */
const WORDS = [
  'AURELLE', 'eau de nuit', 'MERIDIAN', 'STRIDE ONE', 'THE PAPER MOON', 'A NEW MUSICAL', 'GLASS HARBOR',
  'ORBX 214.6 ▲2.4   LUMA 88.1 ▼0.8   QRTZ 41.9 ▲1.1', 'TANGELO', 'NIMBUS', 'TONIGHT', 'IT STARTS IN', 'TICKETS', 'MARGOT AT MIDNIGHT', 'RUN LIGHTER', 'FIZZ OF SUNSHINE',
];
const ROW = 64, SHEET = 1024;
/** Which picture: the numbers the shader knows. */
const FIELD = 0, PERFUME = 1, WATCH = 2, SNEAKER = 3, MUSICAL = 4, TICKER = 5, CLOCK = 6, SODA = 7, PHONE = 8, HARBOR = 9, MARQUEE = 10, STEPS_SIGN = 11;
const TALL = [PERFUME, WATCH, FIELD, PHONE, MUSICAL, SODA], WIDE = [SNEAKER, FIELD, MUSICAL, HARBOR, SODA, PHONE, WATCH, CLOCK];
/** About the color each picture throws on the street. */
const TINT = [0xc850ff, 0xff9ac0, 0x8fb4ff, 0xffb040, 0x6a7cff, 0x60ff9a, 0xff4a3a, 0xffa020, 0x40d8ff, 0x50ffd0, 0xffd8a0, 0xff3028];

type P3 = [number, number, number];

/** Collects the quads. */
class Sheet {
  readonly position: number[] = [];
  readonly normal: number[] = [];
  readonly uv: number[] = [];
  readonly what: number[] = [];
  readonly index: number[] = [];

  /** Corners counterclockwise as seen from the front: lower left, lower right, upper right, upper left. */
  quad(p: P3[], uv: readonly number[], what: readonly [number, number, number, number]): void {
    const first = this.position.length / 3;
    const [a, b, , d] = p.map((q) => new Vector3(...q));
    const n = b.sub(a).cross(d.sub(a)).normalize();
    p.forEach((q, i) => {
      this.position.push(...q);
      this.normal.push(n.x, n.y, n.z);
      this.uv.push(uv[i * 2], uv[i * 2 + 1]);
      this.what.push(...what);
    });
    this.index.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
}

/** A wall as a frame of reference: s meters along it, y up, out meters toward the street. */
interface Face { at: (s: number, y: number, out: number) => P3; long: number; way: [number, number] }
function faceOf(h: IslandHouse, { a, b }: Side): Face {
  const [ax, az, bx, bz] = [h.x + a[0], h.z + a[1], h.x + b[0], h.z + b[1]];
  const long = Math.hypot(bx - ax, bz - az), [ux, uz] = [(bx - ax) / long, (bz - az) / long], way: [number, number] = [-uz, ux];
  return { at: (s, y, out) => [ax + ux * s + way[0] * out, y, az + uz * s + way[1] * out], long, way };
}

/** A box in the frame of a wall, without its back. */
function box(sheet: Sheet, f: Face, s0: number, y0: number, o0: number, s1: number, y1: number, o1: number, what: readonly [number, number, number, number]): void {
  const q = (p: [number, number, number][]): void => sheet.quad(p.map((c) => f.at(...c)), [0, 0, 1, 0, 1, 1, 0, 1], what);
  q([[s0, y0, o1], [s1, y0, o1], [s1, y1, o1], [s0, y1, o1]]);
  q([[s0, y0, o0], [s0, y0, o1], [s0, y1, o1], [s0, y1, o0]]);
  q([[s1, y0, o1], [s1, y0, o0], [s1, y1, o0], [s1, y1, o1]]);
  q([[s0, y1, o1], [s1, y1, o1], [s1, y1, o0], [s0, y1, o0]]);
  q([[s0, y0, o0], [s1, y0, o0], [s1, y0, o1], [s0, y0, o1]]);
}
const DARK: [number, number, number, number] = [FRAME, 0, 0, 0];

/** A frame around a screen, and the struts that hold it off the wall. */
function framed(sheet: Sheet, f: Face, s0: number, s1: number, y0: number, y1: number): void {
  const w = 0.14;
  box(sheet, f, s0 - w, y0 - w, BACK, s1 + w, y0, OFF + 0.08, DARK);
  box(sheet, f, s0 - w, y1, BACK, s1 + w, y1 + w, OFF + 0.08, DARK);
  box(sheet, f, s0 - w, y0, BACK, s0, y1, OFF + 0.08, DARK);
  box(sheet, f, s1, y0, BACK, s1 + w, y1, OFF + 0.08, DARK);
  for (const s of [s0 + 0.3, (s0 + s1) / 2, s1 - 0.38]) for (const y of [y0 + 0.2, y1 - 0.3]) box(sheet, f, s, y, 0, s + 0.08, y + 0.08, BACK, DARK);
}

interface Screen { f: Face; s0: number; s1: number; y0: number; y1: number; id: number; seed: number }

function picture(sheet: Sheet, { f, s0, s1, y0, y1, id, seed }: Screen, lit: Patch[], u0 = 0, u1 = 1, wide = s1 - s0): void {
  sheet.quad([f.at(s0, y0, OFF), f.at(s1, y0, OFF), f.at(s1, y1, OFF), f.at(s0, y1, OFF)], [u0, 0, u1, 0, u1, 1, u0, 1], [PICTURE + id * 8, seed, wide, y1 - y0]);
  // What hangs low throws its color on the street.
  if (y0 > 24) return;
  const [a, b] = [f.at(s0, y0, OFF), f.at(s1, y0, OFF)];
  const much = Math.min(1.6, ((s1 - s0) * (y1 - y0)) / 60);
  lit.push({ line: [a[0], a[2], b[0], b[2]], color: new Color(TINT[id]).multiplyScalar(much * 1.1), high: y0 + 3, reach: 30, kind: 1, way: f.way });
}

/** How far a point is from a road given as a line, and the nearest point on it. */
function toward(line: readonly number[], x: number, z: number): [number, number, number] {
  let best: [number, number, number] = [1e9, 0, 0];
  for (let k = 0; k + 3 < line.length; k += 2) {
    const [ax, az, bx, bz] = line.slice(k, k + 4);
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
    const [px, pz] = [ax + (bx - ax) * t, az + (bz - az) * t], d = Math.hypot(px - x, pz - z);
    if (d < best[0]) best = [d, px, pz];
  }
  return best;
}

/** Whether a wall looks onto the square. */
function fronts(f: Face): boolean {
  const [x, , z] = f.at(f.long / 2, 0, 0);
  if (z < TOP || z > BOTTOM) return false;
  return [BROADWAY, SEVENTH].some((road) => {
    const [d, px, pz] = toward(road, x, z);
    return d < 34 && d > 2 && ((px - x) * f.way[0] + (pz - z) * f.way[1]) / d > 0.45;
  });
}

interface Wall { h: IslandHouse; side: Side; f: Face; tower: boolean }

/** Fills one wall with screens from `from` up to `to`, in columns, and says which stretches are left for the corners. */
function fill(sheet: Sheet, w: Wall, from: number, to: number, s0: number, s1: number, seed: number, lit: Patch[]): void {
  const rnd = dice(seed), { f, tower } = w;
  const columns: [number, number][] = [];
  for (let s = s0; s1 - s > 3; ) {
    let wide = tower ? 6 + rnd() * 9 : 4 + rnd() * 10;
    if (s1 - s - wide < 4) wide = s1 - s;
    columns.push([s, s + wide]);
    s += wide + 0.45;
  }
  for (const [a, b] of columns) {
    const wide = b - a;
    let y = from;
    while (to - y > 2.4) {
      const ticker = rnd() < 0.08 && wide > 6;
      let high = ticker ? 1.5 : Math.min(to - y, wide * (0.35 + rnd() * 1.5), 22);
      high = Math.max(2.4, high);
      if (ticker) high = 1.5;
      if (to - y - high < 2.4) high = to - y;
      const skip = !tower && rnd() < 0.16;
      if (!skip) {
        const pool = high > wide * 1.05 ? TALL : WIDE, id = ticker || high < 2 ? TICKER : pool[Math.floor(rnd() * pool.length)];
        picture(sheet, { f, s0: a, s1: b, y0: y, y1: y + high, id, seed: Math.floor(rnd() * 997) }, lit);
        framed(sheet, f, a, b, y, y + high);
      }
      y += high + 0.5;
    }
  }
}

/** A marquee over a theater's door: a box that stands out over the sidewalk with the show's name, and chasing bulbs around it. */
function marquee(sheet: Sheet, w: Wall, mid: number, wide: number, seed: number, lit: Patch[]): void {
  const { f } = w, s0 = mid - wide / 2, s1 = mid + wide / 2, out = 2.5, y0 = 4, y1 = 5.9;
  box(sheet, f, s0, y0, 0, s1, y1, out - 0.06, DARK);
  const q = (p: [number, number, number][], long: number, n: number): void => sheet.quad(p.map((c) => f.at(...c)), [0, 0, 1, 0, 1, 1, 0, 1], [PICTURE + MARQUEE * 8, seed + n, long, y1 - y0 - 0.3]);
  q([[s0 + 0.1, y0 + 0.15, out], [s1 - 0.1, y0 + 0.15, out], [s1 - 0.1, y1 - 0.15, out], [s0 + 0.1, y1 - 0.15, out]], wide - 0.2, 0);
  q([[s0 - 0.01, y0 + 0.15, 0.2], [s0 - 0.01, y0 + 0.15, out - 0.15], [s0 - 0.01, y1 - 0.15, out - 0.15], [s0 - 0.01, y1 - 0.15, 0.2]], out - 0.35, 1);
  q([[s1 + 0.01, y0 + 0.15, out - 0.15], [s1 + 0.01, y0 + 0.15, 0.2], [s1 + 0.01, y1 - 0.15, 0.2], [s1 + 0.01, y1 - 0.15, out - 0.15]], out - 0.35, 2);
  const bulb = (s: number, y: number, o: number, k: number): void => box(sheet, f, s - 0.05, y - 0.05, o - 0.05, s + 0.05, y + 0.05, o + 0.05, [BULB, k, 0, 0]);
  let k = 0;
  for (let s = s0; s <= s1; s += 0.28) for (const y of [y0 + 0.07, y1 - 0.07]) bulb(s, y, out + 0.02, k++);
  for (let o = 0.2; o < out; o += 0.28) for (const s of [s0, s1]) for (const y of [y0 + 0.07, y1 - 0.07]) bulb(s, y, o, k++);
  // Rows of bulbs under it light the doors.
  for (let s = s0 + 0.3; s < s1 - 0.2; s += 0.45) for (let o = 0.4; o < out - 0.2; o += 0.5) bulb(s, y0 - 0.01, o, k++);
  // The blade over it, with the name again.
  if (w.side.y1 > 13) {
    const y = y1 + 0.2, top = Math.min(w.side.y1 - 0.5, y + 7), at = s0 + 0.8;
    box(sheet, f, at - 0.14, y, 0.2, at + 0.14, top, 1.5, DARK);
    for (const [s, turn] of [[at - 0.15, 1], [at + 0.15, -1]]) sheet.quad(
      turn > 0 ? [f.at(s, y, 0.28), f.at(s, y, 1.42), f.at(s, top, 1.42), f.at(s, top, 0.28)] : [f.at(s, y, 1.42), f.at(s, y, 0.28), f.at(s, top, 0.28), f.at(s, top, 1.42)],
      [0, 0, 1, 0, 1, 1, 0, 1], [PICTURE + MARQUEE * 8, seed + 3, 1.14, top - y]);
    for (let v = y; v < top; v += 0.3) bulb(at, v, 1.53, k++);
  }
  const [a, b] = [f.at(s0, y0, out), f.at(s1, y0, out)];
  lit.push({ line: [a[0], a[2], b[0], b[2]], color: new Color(0xffc880).multiplyScalar(1.1), high: 4, reach: 13, kind: 1, way: f.way });
}

/** A screen that stands on a low roof on its own steel. */
function onRoof(sheet: Sheet, w: Wall, seed: number, lit: Patch[]): void {
  const rnd = dice(seed), { f } = w, roof = w.side.y1, wide = Math.min(f.long - 0.6, 8 + rnd() * 8), s0 = (f.long - wide) * rnd(), y0 = roof + 1.4, high = 4 + rnd() * 8;
  picture(sheet, { f, s0, s1: s0 + wide, y0, y1: y0 + high, id: WIDE[Math.floor(rnd() * WIDE.length)], seed: Math.floor(rnd() * 997) }, lit);
  box(sheet, f, s0 - 0.15, y0 - 0.15, OFF - 0.25, s0 + wide + 0.15, y0 + high + 0.15, OFF - 0.04, DARK);
  for (let s = s0 + 0.4; s < s0 + wide; s += 3) {
    box(sheet, f, s - 0.08, roof, OFF - 0.5, s + 0.08, y0 + high * 0.8, OFF - 0.3, DARK);
    box(sheet, f, s - 0.05, roof + high * 0.4, -2, s + 0.05, roof + high * 0.4 + 0.1, OFF - 0.4, DARK);
    box(sheet, f, s - 0.07, roof, -2.1, s + 0.07, roof + high * 0.4, -1.9, DARK);
  }
}

/** The red glass steps of Duffy Square, climbing to the north, so that whoever sits there looks south down the square. */
function duffy(sheet: Sheet, lit: Patch[]): void {
  const x0 = -530, x1 = -516, z0 = -1043, STEPS = 16, rise = 0.32, run = 0.72;
  // A face that looks south, its s running east.
  const f: Face = { at: (s, y, out) => [x0 + s, y, z0 + out], long: x1 - x0, way: [0, 1] };
  const red: [number, number, number, number] = [STEP_GLASS, 0, 0, 0], long = f.long;
  for (let k = 0; k < STEPS; k++) {
    const y = k * rise, o = -k * run;
    const q = (p: P3[]): void => sheet.quad(p.map((c) => f.at(...c)), [0, 0, 1, 0, 1, 1, 0, 1], red);
    q([[0, y, o], [long, y, o], [long, y + rise, o], [0, y + rise, o]]);
    q([[0, y + rise, o], [long, y + rise, o], [long, y + rise, o - run], [0, y + rise, o - run]]);
    // The sides, and a rail of steel along them.
    q([[0, 0, o - run], [0, 0, o], [0, y + rise, o], [0, y + rise, o - run]]);
    q([[long, 0, o], [long, 0, o - run], [long, y + rise, o - run], [long, y + rise, o]]);
    for (const s of [0, long - 0.07, long / 2]) box(sheet, f, s, y + rise + 0.85, o - run, s + 0.07, y + rise + 0.92, o, DARK);
    for (const s of [0, long - 0.07, long / 2]) box(sheet, f, s, y + rise, o - 0.4, s + 0.05, y + rise + 0.86, o - 0.35, DARK);
  }
  // The back, over the windows of the ticket booth.
  const back = -STEPS * run, top = STEPS * rise;
  const north: Face = { at: (s, y, out) => [x1 - s, y, z0 + back - out], long, way: [0, -1] };
  box(sheet, north, 0, 0, -0.01, long, top, 0.05, red);
  box(sheet, north, 0.5, 2.9, 0, long - 0.5, 4.4, 0.18, DARK);
  picture(sheet, { f: { ...north, at: (s, y, out) => north.at(s, y, out - OFF + 0.2) }, s0: 0.7, s1: long - 0.7, y0: 3, y1: 4.3, id: STEPS_SIGN, seed: 1 }, lit);
  for (let s = 0.8; s < long - 1.6; s += 1.75) box(sheet, north, s, 0.9, 0, s + 1.4, 2.5, 0.07, [BULB, -1, 0, 0]);
  lit.push({ line: [x0, z0, x1, z0], color: new Color(0xff2818).multiplyScalar(1.5), high: 3, reach: 16, kind: 1, way: [0, 1] });
}

const VERTEX = /* glsl */ `
  attribute vec4 what;
  varying vec3 vPlace, vNormal;
  varying vec2 vUv;
  flat varying vec4 vWhat;
  void main() {
    vPlace = position; vNormal = normal; vUv = uv; vWhat = what;
    gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (position - cameraPosition), 1.0);
  }`;

const FRAGMENT = /* glsl */ `
  ${LIGHT_PARS}
  uniform sampler2D words;
  uniform float time;
  uniform float wide[16];
  varying vec3 vPlace, vNormal;
  varying vec2 vUv;
  flat varying vec4 vWhat;
  /** A word in the middle of c, h meters high: 1 on a letter. p in meters. A word too long for the screen shrinks. */
  float word(int row, vec2 p, vec2 c, float h, float room) {
    float w = wide[row] / ${ROW.toFixed(1)} * h;
    if (w > room) { h *= room / w; w = room; }
    vec2 q = (p - c) / h; q.x += 0.5 * w / h; q.y += 0.5;
    if (q.y <= 0.0 || q.y >= 1.0 || q.x <= 0.0 || q.x >= w / h) return 0.0;
    return texture2D(words, vec2(q.x * ${ROW.toFixed(1)} / ${SHEET.toFixed(1)}, (float(row) + 1.0 - q.y) * ${ROW.toFixed(1)} / ${SHEET.toFixed(1)})).r;
  }
  float ring(vec2 p, float r, float w) { return smoothstep(w, w * 0.5, abs(length(p) - r)); }
  float inside(float d) { return smoothstep(0.02, -0.02, d); }
  float rect(vec2 p, vec2 c, vec2 half_, float round_) { vec2 q = abs(p - c) - half_ + round_; return inside(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - round_); }
  float seg(vec2 p, vec2 a, vec2 b, float r) { vec2 q = p - a, d = b - a; return inside(length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)) - r); }
  /** A figure of a clock, in a box two by four. */
  float digit(vec2 p, int n) {
    int bits = n == 0 ? 63 : n == 1 ? 6 : n == 2 ? 91 : n == 3 ? 79 : n == 4 ? 102 : n == 5 ? 109 : n == 6 ? 125 : n == 7 ? 7 : n == 8 ? 127 : 111;
    float v = 0.0;
    vec2 a[7]; vec2 b[7];
    a[0] = vec2(0.0, 2.0); b[0] = vec2(1.0, 2.0); a[1] = vec2(1.0, 2.0); b[1] = vec2(1.0, 1.0); a[2] = vec2(1.0, 1.0); b[2] = vec2(1.0, 0.0);
    a[3] = vec2(0.0, 0.0); b[3] = vec2(1.0, 0.0); a[4] = vec2(0.0, 0.0); b[4] = vec2(0.0, 1.0); a[5] = vec2(0.0, 1.0); b[5] = vec2(0.0, 2.0); a[6] = vec2(0.0, 1.0); b[6] = vec2(1.0, 1.0);
    for (int i = 0; i < 7; i++) if ((bits >> i & 1) == 1) v = max(v, seg(p, a[i], b[i], 0.13));
    return v;
  }
  /** The picture. p is from the middle in meters, s its size, t the seconds of this screen. */
  vec3 show(int id, vec2 p, vec2 s, float t, float seed) {
    float h = s.y, w = s.x, m = min(w, h);
    vec2 u = p / m;
    if (id == ${FIELD}) {
      // Slow fields of color that flow into one another.
      vec2 q = p / max(w, h) * 3.0;
      q += 0.45 * vec2(sin(q.y * 2.1 + t * 0.4 + seed), sin(q.x * 2.6 - t * 0.33));
      q += 0.25 * vec2(sin(q.y * 4.3 - t * 0.55), cos(q.x * 3.7 + t * 0.47));
      vec3 a = 0.5 + 0.5 * cos(6.283 * (vec3(0.0, 0.33, 0.66) + seed * 0.013 + q.x * 0.22 + 0.5));
      vec3 b = 0.5 + 0.5 * cos(6.283 * (vec3(0.6, 0.9, 0.2) + seed * 0.031 + q.y * 0.2));
      vec3 f = mix(a, b, smoothstep(-0.4, 0.4, sin(q.x * 1.7 + q.y * 2.3 + t * 0.2)));
      // Deep colors, each screen around one of its own.
      vec3 own = 0.5 + 0.5 * cos(6.283 * (seed * 0.0137 + vec3(0.0, 0.33, 0.67)));
      return f * f * mix(vec3(0.15), vec3(1.15), own);
    }
    if (id == ${PERFUME}) {
      vec3 c = mix(vec3(0.16, 0.02, 0.12), vec3(0.75, 0.28, 0.42), smoothstep(-0.5, 0.6, p.y / h + 0.25 * sin(p.x / w * 3.0 + t * 0.2)));
      vec2 b = p - vec2(0.0, -0.04 * h);
      float k = min(w, h * 0.62);
      c += vec3(1.0, 0.6, 0.5) * exp(-dot(b, b) / (k * k * 0.18)) * 0.35;
      float body = rect(b, vec2(0.0, -0.06 * k), vec2(0.24, 0.3) * k, 0.09 * k), neck = rect(b, vec2(0.0, 0.28 * k), vec2(0.07, 0.06) * k, 0.01), cap = rect(b, vec2(0.0, 0.39 * k), vec2(0.13, 0.08) * k, 0.03 * k);
      vec3 glass_ = mix(vec3(1.0, 0.62, 0.22), vec3(0.7, 0.2, 0.28), smoothstep(-0.3, 0.3, b.y / k)) * (0.8 + 0.5 * smoothstep(0.08, 0.0, abs(b.x / k + 0.14 + 0.02 * sin(t * 0.7))));
      c = mix(c, glass_, body);
      c = mix(c, vec3(1.0, 0.85, 0.55), max(neck, cap));
      c = mix(c, vec3(1.0), word(0, p, vec2(0.0, -0.36 * h), 0.14 * min(w, h), w * 0.9));
      return mix(c, vec3(1.0, 0.86, 0.8), word(1, p, vec2(0.0, -0.36 * h - 0.11 * min(w, h)), 0.065 * min(w, h), w * 0.8));
    }
    if (id == ${WATCH}) {
      vec3 c = mix(vec3(0.005, 0.01, 0.03), vec3(0.04, 0.09, 0.18), 1.0 - length(p / s));
      vec2 q = p - vec2(0.0, 0.07 * h);
      float r = min(w, h * 0.72) * 0.38, l = length(q), a = atan(q.x, q.y);
      c = mix(c, vec3(0.5, 0.36, 0.2), rect(q, vec2(0.0), vec2(r * 0.46, r * 1.55), r * 0.1));
      c = mix(c, vec3(0.9, 0.75, 0.45) * (0.75 + 0.25 * cos(a * 2.0 - 0.8)), inside(l - r * 1.1));
      c = mix(c, vec3(0.9, 0.92, 0.9), inside(l - r * 0.96));
      float tick = smoothstep(0.08, 0.03, abs(fract(a / 6.2832 * 12.0 + 0.5) - 0.5)) * step(r * 0.74, l) * step(l, r * 0.9);
      c = mix(c, vec3(0.05), tick);
      float sec = t * 6.2832 / 60.0, mins = sec / 60.0 + 1.75, hour = mins / 12.0 + 5.24;
      c = mix(c, vec3(0.03, 0.04, 0.07), seg(q, vec2(0.0), vec2(sin(hour), cos(hour)) * r * 0.5, r * 0.04));
      c = mix(c, vec3(0.03, 0.04, 0.07), seg(q, vec2(0.0), vec2(sin(mins), cos(mins)) * r * 0.76, r * 0.028));
      c = mix(c, vec3(0.9, 0.1, 0.05), seg(q, -vec2(sin(sec), cos(sec)) * r * 0.2, vec2(sin(sec), cos(sec)) * r * 0.86, r * 0.012));
      c = mix(c, vec3(0.9, 0.75, 0.45), inside(l - r * 0.07));
      return mix(c, vec3(0.95, 0.85, 0.6), word(2, p, vec2(0.0, -0.4 * h), 0.13 * m, w * 0.85));
    }
    if (id == ${SNEAKER}) {
      float band = step(0.5, fract((p.x - p.y * 0.8) / m * 1.4 - t * 0.25));
      vec3 c = mix(vec3(1.0, 0.42, 0.02), vec3(1.0, 0.6, 0.05), band);
      vec2 q = (p - vec2(0.0, 0.03 * h + 0.02 * m * sin(t * 1.7))) / min(w * 0.42, h * 0.55);
      float a = 0.12; q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q;
      // The sole, the upper, the toe and the laces.
      float upper = max(seg(q, vec2(-0.7, -0.05), vec2(0.55, -0.18), 0.22), max(seg(q, vec2(-0.72, 0.0), vec2(-0.55, 0.3), 0.2), seg(q, vec2(-0.6, 0.1), vec2(0.25, -0.05), 0.2)));
      c = mix(c, vec3(0.96), upper);
      c = mix(c, vec3(0.08, 0.2, 0.9), max(seg(q, vec2(-0.55, -0.16), vec2(0.35, 0.02), 0.06), seg(q, vec2(0.6, -0.16), vec2(0.88, -0.2), 0.11)));
      for (int i = 0; i < 4; i++) c = mix(c, vec3(0.05), seg(q, vec2(-0.3 + float(i) * 0.17, 0.2 - float(i) * 0.055), vec2(-0.2 + float(i) * 0.17, 0.08 - float(i) * 0.05), 0.022));
      c = mix(c, vec3(0.06, 0.05, 0.08), seg(q, vec2(-0.82, -0.34), vec2(0.86, -0.38), 0.075));
      c = mix(c, vec3(0.98), seg(q, vec2(-0.82, -0.26), vec2(0.88, -0.3), 0.055));
      c = mix(c, vec3(0.03), word(3, p, vec2(0.0, 0.38 * h), 0.18 * m, w * 0.9));
      return mix(c, vec3(1.0), word(14, p, vec2(0.0, -0.38 * h), 0.11 * m, w * 0.85));
    }
    if (id == ${MUSICAL}) {
      vec3 c = mix(vec3(0.02, 0.015, 0.09), vec3(0.14, 0.07, 0.32), p.y / h + 0.5);
      // Stars, and a moon cut from paper.
      vec2 g = floor(p / (m * 0.055)); float star = fract(sin(dot(g, vec2(12.9, 78.2))) * 43758.5);
      c += step(0.93, star) * (0.5 + 0.5 * sin(t * 2.0 + star * 90.0)) * smoothstep(0.35, 0.0, length(fract(p / (m * 0.055)) - 0.5));
      vec2 q = p - vec2(0.0, 0.1 * h + 0.015 * h * sin(t * 0.6)); float r = min(w, h) * 0.27;
      float moon = inside(length(q) - r) * (1.0 - inside(length(q - vec2(r * 0.45, r * 0.2)) - r * 0.85));
      c = mix(c, vec3(1.0, 0.86, 0.45), moon);
      // A small figure sits on it.
      c = mix(c, vec3(0.9, 0.15, 0.2), max(seg(q, vec2(-r * 0.5, -r * 0.55), vec2(-r * 0.4, -r * 0.2), r * 0.08), inside(length(q - vec2(-r * 0.38, -r * 0.05)) - r * 0.09)));
      c = mix(c, vec3(1.0, 0.92, 0.6), word(4, p, vec2(0.0, -0.24 * h), 0.17 * m, w * 0.94));
      return mix(c, vec3(0.95, 0.5, 0.6), word(5, p, vec2(0.0, -0.38 * h), 0.085 * m, w * 0.8));
    }
    if (id == ${TICKER}) {
      float row = word(7, vec2(mod(p.x + t * 3.0, 40.0) - 20.0, p.y), vec2(0.0), h * 0.8, 39.0);
      float x = mod(p.x + t * 3.0, 40.0);
      vec3 ink = fract(x / 13.3) > 0.62 ? vec3(1.0, 0.22, 0.14) : vec3(0.2, 1.0, 0.4);
      return mix(vec3(0.004, 0.008, 0.02), ink, row);
    }
    if (id == ${CLOCK}) {
      vec3 c = vec3(0.01, 0.004, 0.012) + vec3(0.5, 0.03, 0.15) * exp(-length(u) * 2.2);
      float left = mod(5999.0 - time, 6000.0);
      int mm = int(left / 60.0), ss = int(mod(left, 60.0));
      float k = min(w * 0.9 / 7.2, h * 0.3 / 2.0);
      vec2 q = p / k + vec2(3.1, 1.0);
      float v = digit(q, mm / 10) + digit(q - vec2(1.5, 0.0), mm - mm / 10 * 10) + digit(q - vec2(3.7, 0.0), ss / 10) + digit(q - vec2(5.2, 0.0), ss - ss / 10 * 10);
      v += inside(length(q - vec2(3.1, 1.45)) - 0.14) + inside(length(q - vec2(3.1, 0.55)) - 0.14);
      c = mix(c, vec3(1.0, 0.25, 0.3), min(v, 1.0));
      c = mix(c, vec3(1.0), word(11, p, vec2(0.0, 0.3 * h), 0.11 * m, w * 0.85));
      c = mix(c, vec3(1.0, 0.75, 0.4), word(10, p, vec2(0.0, -0.32 * h), 0.14 * m, w * 0.85));
      return c;
    }
    if (id == ${SODA}) {
      vec3 c = mix(vec3(1.0, 0.75, 0.02), vec3(1.0, 0.25, 0.01), p.y / h + 0.5);
      // Bubbles rise.
      for (int i = 0; i < 3; i++) {
        float size = m * (0.09 + 0.05 * float(i)); vec2 g = (p + vec2(float(i) * 1.7, -t * (0.5 + 0.3 * float(i)))) / size; vec2 cell = floor(g);
        float r = fract(sin(dot(cell, vec2(41.3, 289.1) + float(i))) * 45758.5);
        c += step(0.72, r) * ring(fract(g) - 0.5, 0.28 * r, 0.07) * 0.5;
      }
      vec2 q = p - vec2(0.0, 0.06 * h); float r = min(w, h) * 0.28;
      c = mix(c, vec3(1.0, 0.94, 0.7), inside(length(q) - r));
      float a = atan(q.y, q.x) + t * 0.3;
      c = mix(c, vec3(1.0, 0.55, 0.02), inside(length(q) - r * 0.84) * smoothstep(0.04, 0.1, abs(fract(a / 6.2832 * 9.0) - 0.5) - 0.0 * r));
      c = mix(c, vec3(0.08, 0.3, 0.12), word(8, p, vec2(0.0, -0.3 * h), 0.2 * m, w * 0.92));
      return mix(c, vec3(1.0), word(15, p, vec2(0.0, -0.43 * h), 0.08 * m, w * 0.85));
    }
    if (id == ${PHONE}) {
      vec3 c = mix(vec3(0.0, 0.06, 0.16), vec3(0.0, 0.4, 0.55), p.x / w + 0.5);
      for (int i = 1; i < 5; i++) c += vec3(0.2, 0.9, 1.0) * ring(p - vec2(0.0, 0.05 * h), m * (float(i) * 0.14 + mod(t * 0.05, 0.14)), m * 0.012) * (1.0 - float(i) / 5.0);
      vec2 q = p - vec2(0.0, 0.05 * h); float k = min(w, h) * 0.34;
      c = mix(c, vec3(0.01), rect(q, vec2(0.0), vec2(0.5, 1.0) * k, 0.14 * k));
      c = mix(c, vec3(0.5, 0.2, 0.9) + 0.5 * vec3(sin(q.y / k * 3.0 + t), 0.4, cos(q.x / k * 4.0 - t * 0.7)), rect(q, vec2(0.0), vec2(0.43, 0.93) * k, 0.09 * k));
      return mix(c, vec3(1.0), word(9, p, vec2(0.0, -0.38 * h), 0.17 * m, w * 0.85));
    }
    if (id == ${HARBOR}) {
      float y = p.y / h;
      vec3 c = mix(vec3(1.0, 0.5, 0.25), vec3(0.05, 0.12, 0.35), smoothstep(-0.1, 0.5, y));
      c += vec3(1.0, 0.8, 0.4) * inside(length(p - vec2(0.18 * w, 0.02 * h)) - m * 0.14);
      if (y < -0.08) {
        float wave = sin(p.x * 2.4 / m * 4.0 + t + 30.0 * y) * sin(y * 70.0 - t * 1.4);
        c = mix(vec3(0.01, 0.08, 0.16), vec3(0.9, 0.5, 0.3), smoothstep(0.55, 0.9, wave) * exp(-abs(p.x - 0.18 * w) / (m * 0.3)));
      }
      c = mix(c, vec3(0.03), max(seg(p, vec2(-0.2 * w, -0.1 * h), vec2(-0.2 * w, 0.12 * h), m * 0.008), inside(max(abs(p.x + 0.2 * w) - (0.12 * h - p.y) * 0.4, -p.y - 0.06 * h))));
      c = mix(c, vec3(1.0), word(6, p, vec2(0.0, 0.32 * h), 0.18 * m, w * 0.92));
      return mix(c, vec3(1.0, 0.85, 0.6), word(5, p, vec2(0.0, -0.36 * h), 0.09 * m, w * 0.8));
    }
    if (id == ${STEPS_SIGN}) return mix(vec3(0.7, 0.01, 0.005), vec3(1.0), word(12, p, vec2(0.0), h * 0.7, w * 0.8));
    // A theater's board: black letters on a lit cream face, or the name down a blade.
    int row = int(mod(seed, 3.0)) == 0 ? 4 : int(mod(seed, 3.0)) == 1 ? 6 : 13;
    if (h > w * 2.0) {
      float ink = word(row, vec2(-p.y, p.x), vec2(0.0), w * 0.7, h * 0.92);
      return mix(vec3(0.35, 0.02, 0.03), vec3(1.0, 0.85, 0.5), ink);
    }
    vec3 c = vec3(1.0, 0.9, 0.68) * (0.92 + 0.08 * step(0.5, fract(p.y / 0.22)));
    float ink = max(word(row, p, vec2(0.0, -0.1 * h), h * 0.46, w * 0.92), word(w > 3.0 ? 5 : 10, p, vec2(0.0, 0.28 * h), h * 0.24, w * 0.8));
    return mix(c, vec3(0.12, 0.01, 0.02), ink);
  }
  void main() {
    int kind = int(vWhat.x) & 7, id = int(vWhat.x) >> 3;
    vec3 n = normalize(vNormal), c;
    float day = clamp(dayHow.x, 0.0, 1.0), far = distance(cameraPosition, vPlace);
    float sun = max(dot(n, sunWay), 0.0);
    if (sun > 0.0) sun *= sunny(vPlace, n);
    vec3 light = air(vPlace, n) + sunColor * sun;
    if (kind == ${FRAME}) c = vec3(0.022, 0.024, 0.027) * light;
    else if (kind == ${BULB}) {
      // Every third bulb is dark, and the dark ones run around.
      float on = vWhat.y < 0.0 ? 0.25 : 0.25 + 0.75 * step(0.34, fract((vWhat.y - time * 7.0) / 3.0));
      c = vec3(1.0, 0.72, 0.36) * on * mix(2.6, 3.0, day);
    } else if (kind == ${STEP_GLASS}) {
      // Red glass lit from inside, with the edge of each step bright.
      vec2 g = fract(vPlace.xz / 0.9);
      float joint = step(0.02, g.x), nose = smoothstep(0.05, 0.0, abs(fract(vPlace.y / 0.32 + 0.5) - 0.5) * 0.32);
      c = vec3(0.55, 0.005, 0.003) * mix(0.42, 0.85, day) * (0.6 + 0.4 * joint) + vec3(1.0, 0.25, 0.2) * nose * 0.5 + light * vec3(0.08, 0.0, 0.0);
    } else {
      vec2 s = vWhat.zw, p = (vUv - 0.5) * s;
      float seed = vWhat.y;
      // Every so often a screen goes to its next film.
      float turn = time / 11.0 + fract(seed * 0.137), run = floor(turn), cut = smoothstep(0.0, 0.03, fract(turn)) * smoothstep(1.0, 0.97, fract(turn));
      if (id < ${TICKER} || (id > ${TICKER} && id < ${MARQUEE})) {
        // Tall and wide screens have films of their own.
        if (mod(run + seed, 3.0) < 1.0) { int k = int(mod(run * 5.0 + seed, 4.0)); id = s.y > s.x * 1.05 ? (k == 0 ? ${PERFUME} : k == 1 ? ${WATCH} : k == 2 ? ${MUSICAL} : ${FIELD}) : (k == 0 ? ${HARBOR} : k == 1 ? ${SODA} : k == 2 ? ${SNEAKER} : ${PHONE}); }
      }
      c = show(id, p, s, time + seed, seed);
      // Lamps in rows, which one sees up close.
      vec2 dot_ = p / 0.05, w_ = fwidth(dot_);
      float lamps = length(fract(dot_) - 0.5);
      c *= mix(1.25 * smoothstep(0.62, 0.28, lamps) + 0.18, 1.0, smoothstep(0.15, 0.5, max(w_.x, w_.y)));
      if (id != ${MARQUEE}) c *= 0.35 + 0.65 * cut;
      c = c * c * 0.6 + c * 0.4;
      // Bright enough to stand against the sun, and not so bright at night that the colors burn out.
      c *= mix(0.78, 2.1, day) * (id == ${MARQUEE} ? 0.8 : id == ${STEPS_SIGN} ? 0.55 : 1.0);
    }
    gl_FragColor = vec4(hazed(c, far), 1.0);
  }`;

/** The words, painted white on black once the letters are here. */
function sheetOfWords(): { map: CanvasTexture; wide: number[] } {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SHEET;
  const map = new CanvasTexture(canvas), wide = WORDS.map(() => 0);
  map.flipY = false;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.anisotropy = 8;
  const paint = (): void => {
    const pen = canvas.getContext('2d')!;
    pen.fillStyle = '#000';
    pen.fillRect(0, 0, SHEET, SHEET);
    pen.fillStyle = '#fff';
    pen.textBaseline = 'middle';
    WORDS.forEach((text, i) => {
      pen.font = `800 46px 'Island Square', sans-serif`;
      const w = pen.measureText(text).width + 8;
      wide[i] = Math.min(SHEET, w);
      pen.fillText(text, 4, i * ROW + ROW / 2 + 3, SHEET - 8);
    });
    map.needsUpdate = true;
  };
  paint();
  void new FontFace('Island Square', `url(${inter})`).load().then((face) => { document.fonts.add(face); paint(); }, (e: unknown) => console.warn('The letters for Times Square are missing.', e));
  return { map, wide };
}

export interface Square { mesh: Mesh; lit: Patch[] }

/** Builds it all from the houses as they stand. */
export function timesSquare(): Square {
  const sheet = new Sheet(), lit: Patch[] = [];
  const houses: IslandHouse[] = [];
  const [i0, j0] = tileOf(-660, TOP - 20), [i1, j1] = tileOf(-380, BOTTOM + 20);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (hasTile(i, j)) houses.push(...islandTileAside(i, j)!.houses);
  let marquees = 0;
  for (const h of houses) {
    const tower = TOWERS.some(([x, z]) => Math.hypot(h.x - x, h.z - z) < 26);
    for (const t of h.tiers) {
      const walls = sidesOf(h, t).filter((s) => s.toward === 0 && !s.joined).map((side): Wall => ({ h, side, f: faceOf(h, side), tower }));
      const seen = walls.map((w) => w.f.long > 3.5 && w.side.y1 - w.side.from > 3 && (tower ? w.f.long > 3.5 : fronts(w.f)));
      const from = (w: Wall): number => Math.max(w.side.from + 0.6, w.side.y0 < 1 ? (tower ? 4.6 : 6.4) : w.side.y0 + 0.8), to = (w: Wall): number => Math.min(w.side.y1 - (tower ? 0.4 : 1.3), tower ? 100 : HIGHEST);
      // Where two walls of one ring meet, a screen may run around the corner.
      const used = walls.map(() => [0, 0]);
      walls.forEach((w, k) => {
        const m = walls.findIndex((o) => o.side.ring === w.side.ring && Math.abs(o.side.a[0] - w.side.b[0]) + Math.abs(o.side.a[1] - w.side.b[1]) < 0.1);
        if (m < 0 || !seen[k] || !seen[m]) return;
        const o = walls[m], turn = Math.acos(Math.max(-1, Math.min(1, w.f.way[0] * o.f.way[0] + w.f.way[1] * o.f.way[1])));
        // Only corners that go outward.
        if (turn < 0.5 || turn > 2.2 || w.f.way[0] * o.f.way[1] - w.f.way[1] * o.f.way[0] < 0) return;
        const rnd = dice(h.id * 7 + k * 13 + 1), y0 = Math.max(from(w), from(o)), high = Math.min(Math.min(to(w), to(o)) - y0, 7 + rnd() * 13);
        if (high < 4 || rnd() < 0.25) return;
        const a = Math.min(w.f.long - 0.5, 3 + rnd() * 6), b = Math.min(o.f.long - 0.5, 3 + rnd() * 6), over = OFF * Math.tan(turn / 2);
        const id = high > (a + b) ? PERFUME : [FIELD, MUSICAL, SODA, PHONE, HARBOR][Math.floor(rnd() * 5)], seed = Math.floor(rnd() * 997), lift = rnd() < 0.5 ? 0 : Math.max(0, Math.min(to(w), to(o)) - y0 - high);
        picture(sheet, { f: w.f, s0: w.f.long - a, s1: w.f.long + over, y0: y0 + lift, y1: y0 + lift + high, id, seed }, lit, 0, (a + over) / (a + b + 2 * over), a + b + 2 * over);
        picture(sheet, { f: o.f, s0: -over, s1: b, y0: y0 + lift, y1: y0 + lift + high, id, seed }, lit, (a + over) / (a + b + 2 * over), 1, a + b + 2 * over);
        for (const [f, s0, s1] of [[w.f, w.f.long - a, w.f.long + over], [o.f, -over, b]] as const) {
          box(sheet, f, s0, y0 + lift - 0.14, BACK, s1, y0 + lift, OFF + 0.08, DARK);
          box(sheet, f, s0, y0 + lift + high, BACK, s1, y0 + lift + high + 0.14, OFF + 0.08, DARK);
        }
        // The rest of both walls keeps clear of it: above or below it the columns would not line up, so that stretch is left alone.
        used[k][1] = a + 0.4;
        used[m][0] = b + 0.4;
      });
      walls.forEach((w, k) => {
        const seed = h.id * 31 + w.side.i * 7 + Math.floor(t.y0);
        if (seen[k]) {
          fill(sheet, w, from(w), to(w), 0.25 + used[k][0], w.f.long - 0.25 - used[k][1], seed, lit);
          if (w.side.edge && w.side.y1 < 28 && w.f.long > 9 && !tower && dice(seed + 5)() < 0.75) onRoof(sheet, w, seed + 9, lit);
          return;
        }
        // Theaters in the side streets.
        const [x, , z] = w.f.at(w.f.long / 2, 0, 0);
        const street = SIDE_STREETS.find((s) => Math.abs(z - s) < 15 && (s - z) * w.f.way[1] > 0);
        if (w.side.y0 > 1 || street === undefined || Math.abs(w.f.way[1]) < 0.9 || x < -625 || x > -420 || toward(BROADWAY, x, z)[0] > 110 || w.f.long < 7) return;
        if (marquees++ % 2 === 0) marquee(sheet, w, w.f.long / 2, Math.min(9, w.f.long - 1), marquees, lit);
        else if (w.side.y1 > 16) fill(sheet, w, 8, Math.min(w.side.y1 - 2, 22), 1, Math.min(w.f.long - 1, 9), seed, lit);
      });
    }
  }
  duffy(sheet, lit);

  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(sheet.position), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(sheet.normal), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(sheet.uv), 2));
  g.setAttribute('what', new BufferAttribute(new Float32Array(sheet.what), 4));
  g.setIndex(sheet.index);
  g.computeBoundingSphere();
  const { map, wide } = sheetOfWords();
  const mesh = new Mesh(g, new ShaderMaterial({ uniformsGroups: [sharedBlock], uniforms: { ...shared, words: { value: map }, wide: { value: wide } }, vertexShader: VERTEX, fragmentShader: FRAGMENT }));
  mesh.name = 'times square';
  return { mesh, lit };
}
