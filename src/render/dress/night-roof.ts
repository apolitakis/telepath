/** The roof across the canal: what a house keeps up there, and what people brought up to stay a while. */
import { BULBS } from '../../content/night.ts';
import { BEDS, DUCTS, LIFT, ROOF, SEATS } from '../../content/roof.ts';
import { ART } from './art.ts';
import type { Front } from './common.ts';
import { hang, lerp, TAU, type Paint, type Shape, type V3 } from './shape.ts';

const STEEL: Paint = { mat: 'steel', color: 0x6d7074 };
const DARK: Paint = { mat: 'steel', color: 0x26282b };
const ZINC: Paint = { mat: 'steel', color: 0x8d9190 };
const RUST: Paint = { mat: 'rust', color: 0x7a5f4c };
const CABLE: Paint = { mat: 'rubber', color: 0x141516 };
const WOOD: Paint = { mat: 'wood', color: 0x4a3627 };
const R = ROOF;

interface Tools { front: (s: Shape, f: Front) => void; cooler: (s: Shape, tone?: number) => void; posters: (s: Shape, at: V3, turn: number, n: number, first: number) => void }

export function rooftop(s: Shape, { front, cooler, posters }: Tools): void {
  // Somebody lives behind every wall around it.
  front(s, { name: 'roof-north', at: [28.5, 0, 64.5], turn: 180, long: 50, foot: 1.4, top: R - 0.5 });
  front(s, { name: 'roof-west', at: [-13, 0, 87.5], turn: 90, long: 23, foot: R + 2.9, top: R + 6.5 });
  front(s, { name: 'roof-south', at: [21, 0, 87.5], turn: 180, long: 34, foot: R + 3.3, top: R + 10 });
  course(s, cooler, posters);
  strings(s);
  zigzag(s);
  deck(s, cooler, posters);
  lift(s, cooler);
  above(s);
}

/** A flange every step along a duct, screws, and the legs it stands on. */
function course(s: Shape, cooler: Tools['cooler'], posters: Tools['posters']): void {
  const r = s.rng;
  DUCTS.forEach(([z0, z1, y0, y1], k) => {
    for (let x = -12.3; x < -3.4; x += 1.15) {
      const [a, b] = [y0 - (k ? 0.05 : 0), y1 + 0.04];
      for (const [za, zb] of [[z0 - 0.045, z0], [z1, z1 + 0.045]]) s.box(x - 0.03, a, za, x + 0.03, b, zb, ZINC, 0.008);
      s.box(x - 0.03, y1, z0 - 0.045, x + 0.03, b, z1 + 0.045, ZINC, 0.008);
      if (k) s.box(x - 0.03, a, z0 - 0.045, x + 0.03, y0, z1 + 0.045, ZINC, 0.008);
      for (const z of [z0 - 0.05, z1 + 0.05]) for (let y = a + 0.12; y < b - 0.1; y += 0.3) s.ball([x, y, z], 0.014, STEEL, 6);
    }
  });
  const [[a0, a1, , top]] = DUCTS;
  // Three fans in the first one, blades in a cage. The third stands still.
  for (const x of [-10.6, -8, -5.4]) s.put([x, top, (a0 + a1) / 2], [0, r.range(0, 60), 0], 1, () => {
    s.lathe([[0.62, 0], [0.62, 0.16], [0.58, 0.16], [0.56, 0.02]], DARK, { round: 28 });
    for (let k = 0; k < 7; k++) s.put([0, 0.07, 0], [0, (k * 360) / 7, 0], 1, () => s.grid(4, 2, (u, v) => [lerp(0.09, 0.54, u), 0.035 * (v - 0.5) * (1.4 - u) * 2, lerp(-0.09, 0.11, v) * (0.6 + 0.6 * u)], { mat: 'steel', color: 0x54585a }));
    s.ball([0, 0.08, 0], 0.1, STEEL, 12);
    for (const q of [0.14, 0.28, 0.42, 0.56]) s.tube(circle(q, 0.17), 0.006, STEEL, 4);
    for (let k = 0; k < 6; k++) s.tube([[0, 0.175, 0], [Math.cos((k / 6) * TAU) * 0.6, 0.165, Math.sin((k / 6) * TAU) * 0.6]], 0.008, STEEL, 4);
  });
  // Yellow and black where your shins would go, and a mat of rubber before it.
  for (let x = -12.9; x < -3.3; x += 0.36) s.put([x + 0.12, R + 0.03, a1 + 0.052], [0, 0, 0], 1, () => s.grid(1, 1, (u, v) => [u * 0.2 + v * 0.1, v * 0.14, 0], { mat: 'paint', color: 0xc79a1d }, () => [0, 0, -9]));
  const [, [b0, b1, low]] = DUCTS;
  for (let x = -12.9; x < -3.3; x += 0.36) s.put([x + 0.12, low + 0.02, b1 + 0.052], [0, 0, 0], 1, () => s.grid(1, 1, (u, v) => [u * 0.2 + v * 0.1, v * 0.14, 0], { mat: 'paint', color: 0xc79a1d }, () => [0, 0, -9]));
  for (const x of [-12.8, -8, -3.4]) for (const z of [b0 + 0.1, b1 - 0.1]) s.box(x - 0.05, R, z - 0.05, x + 0.05, low, z + 0.05, STEEL, 0.01);
  // Pipes along the wall, over the heads of the two who climb.
  for (const [y, t, p] of [[R + 2.5, 0.07, RUST], [R + 2.72, 0.05, ZINC], [R + 2.86, 0.03, STEEL]] as const) for (const x of [-3.3, -2.7]) s.tube([[x, y, 70.7], [x, y, 87.4]], t, p, 9);
  for (let z = 74.9; z < 86; z += 2.7) {
    s.put([-3.17, R + 1.6, z], [0, -90, 0], 1, () => cooler(s, r.next()));
    if (z > 79) s.put([-2.83, R + 1.7, z + 0.9], [0, 90, 0], 1, () => cooler(s, r.next()));
  }
  posters(s, [-3.17, R + 1.6, 80.3], -90, 2, 2);
  posters(s, [-12.98, R + 1.7, 82.6], 90, 3, 4);
  s.put([-12.98, R + 1.2, 70.4], [0, 90, 0], 1, () => s.thing('transformer'));
  for (let k = 0; k < 8; k++) s.put([-12.98, R + 1.25 + (k % 2) * 0.42, 71.9 + (k >> 1) * 0.28], [0, 90, 0], 1, () => s.thing('meter'));
  for (const [x, z, t] of [[-12.5, 84.6, 90], [-12.5, 79.3, 88], [-3.6, 71.6, -90]]) s.put([x, R, z], [0, t, 0], 1, () => s.thing('bags'));
  for (const [x, z, n] of [[-12.5, 87, 3], [-12, 87.1, 1], [-4, 87.1, 2], [-3.7, 78.7, 2]]) for (let k = 0; k < n; k++) s.put([x, R + k * 0.3, z], [0, r.range(-6, 6), 0], 1, () => s.thing('crate'));
  // The door they came through, and a lamp over it.
  s.put([-8, R, 87.48], [0, 180, 0], 1, () => {
    s.box(-0.62, 0, 0, 0.62, 2.25, 0.09, DARK, 0.02);
    s.box(-0.5, 0.02, 0.06, 0.5, 2.12, 0.13, { mat: 'rust', color: 0x5c4a3e }, 0.02);
    for (const y of [0.35, 1.05, 1.75]) s.box(-0.42, y - 0.03, 0.12, 0.42, y + 0.03, 0.15, { mat: 'rust', color: 0x6a5648 }, 0.008);
    s.tube([[0.36, 0.95, 0.13], [0.36, 0.95, 0.2], [0.24, 0.95, 0.2]], 0.014, ZINC, 6);
  });
}

const circle = (r: number, y: number): V3[] => Array.from({ length: 25 }, (_, i) => [Math.cos((i / 24) * TAU) * r, y, Math.sin((i / 24) * TAU) * r]);

/** Bulbs on three cords from house to house. */
function strings(s: Shape): void {
  for (const z of [70.5, 76, 81.5]) {
    s.tube(hang([-2.9, R + 3.05, z], [21, R + 3.1, z], 0.3, 30), 0.012, CABLE, 5);
    for (let x = -2.4; x < 20.8; x += 1.3) {
      const t = (x + 2.9) / 23.9;
      const y = R + 3.05 - 0.3 * 4 * t * (1 - t);
      s.tube([[x, y, z], [x, y - 0.09, z]], 0.018, CABLE, 6);
      s.ball([x, y - 0.13, z], 0.042, { mat: 'neon', color: BULBS.some((b) => Math.abs(b[0] - x) < 0.66) ? 0xffb46a : 0xff8f48 }, 9);
    }
  }
}

/** And two over the course. */
function zigzag(s: Shape): void {
  for (const [a, b] of [[[-12.95, R + 3.1, 86.5], [-3.1, R + 3.1, 77.6]], [[-12.95, R + 3.1, 67.1], [-3.1, R + 3.1, 70.6]]] as [V3, V3][]) {
    const line = hang(a, b, 0.3, 9);
    s.tube(hang(a, b, 0.3, 30), 0.012, CABLE, 5);
    for (const [x, y, z] of line.slice(1, -1)) {
      s.tube([[x, y, z], [x, y - 0.09, z]], 0.018, CABLE, 6);
      s.ball([x, y - 0.13, z], 0.042, { mat: 'neon', color: 0xffb46a }, 9);
    }
  }
}

function deck(s: Shape, cooler: Tools['cooler'], posters: Tools['posters']): void {
  const r = s.rng;
  // Rails on the low wall, and dead leaves of cable along it.
  for (let x = -12; x < 28; x += 2.02) s.put([x, R + 0.93, 64.68], [0, 0, 0], [1, 0.62, 1], () => s.thing('railing'));
  s.tube(Array.from({ length: 60 }, (_, i): V3 => [-12.9 + i * 0.7, R + 0.06 + 0.02 * Math.sin(i * 1.7), 64.98 + 0.04 * Math.sin(i * 0.9)]), 0.03, CABLE, 5);
  // What somebody waters.
  BEDS.forEach(([x0, z0, x1, z1], b) => {
    const long = z1 - z0;
    for (let k = 0; k < long / 0.55; k++) s.put([(x0 + x1) / 2 + r.range(-0.12, 0.12), R + (k % 2 ? 0.3 : 0.2), z0 + 0.35 + k * 0.55], [0, r.range(0, 360), 0], 1 + 0.35 * r.next(), () => s.thing((k + b) % 3 === 0 ? 'plant-low' : 'plant-tall'));
    s.box(x0 - 0.03, R + 0.68, z0 - 0.03, x1 + 0.03, R + 0.73, z1 + 0.03, DARK, 0.015);
  });
  // A skylight: somebody's ceiling.
  s.put([13.2, R + 0.5, 66.9], [0, 0, 0], 1, () => {
    for (let i = 0; i < 4; i++) {
      const [a, b] = [-1.72 + i * 0.87, -0.9 + i * 0.87];
      s.grid(1, 1, (u, v) => [lerp(a, b, u), 0.1 + 0.26 * v, lerp(0.92, 0, v)], { mat: 'pane', color: [0xffd9a8, 0xffb877, 0x8fb4ff, 0xffd9a8][i], uv: (u, v) => [(u - 0.5) * 0.8 + 16 * (i + 3), (v - 0.5) * 0.9] }, () => [0, -9, 0]);
      s.grid(1, 1, (u, v) => [lerp(a, b, u), 0.1 + 0.26 * v, lerp(-0.92, 0, v)], { mat: 'pane', color: [0xffd9a8, 0xffb877, 0x8fb4ff, 0xffd9a8][i], uv: (u, v) => [(u - 0.5) * 0.8 + 16 * (i + 3), (v - 0.5) * 0.9] }, () => [0, -9, 0]);
    }
    for (let i = 0; i <= 4; i++) s.tube([[-1.76 + i * 0.87, 0.1, 0.95], [-1.76 + i * 0.87, 0.38, 0], [-1.76 + i * 0.87, 0.1, -0.95]], 0.026, DARK, 6);
    s.tube([[-1.8, 0.385, 0], [1.76, 0.385, 0]], 0.03, DARK, 6);
    for (const z of [-0.95, 0.95]) s.box(-1.82, 0, z - 0.04, 1.8, 0.11, z + 0.04, DARK, 0.01);
  });
  // Two low tables with what is left of a long evening.
  SEATS.forEach(([x, z], k) => {
    s.put([x, R, z], [0, k * 20, 0], 1, () => {
      s.lathe([[0.4, 0.44], [0.42, 0.46], [0.42, 0.5], [0, 0.5]], WOOD, { round: 28 });
      s.lathe([[0.26, 0], [0.24, 0.03], [0.05, 0.06], [0.045, 0.44]], DARK, { round: 16 });
      for (let i = 0; i < 4; i++) s.put([Math.cos(i * 1.7 + k) * 0.24, 0.5, Math.sin(i * 1.7 + k) * 0.24], [0, i * 70, 0], 1, () => {
        if (i === 0) s.thing('bowl');
        else s.lathe([[0, 0], [0.03, 0.003], [0.033, 0.14], [0.013, 0.19], [0.013, 0.24], [0, 0.24]], { mat: 'lacquer', color: [0x23382a, 0x6b2510, 0x9fb1b4][i - 1] }, { round: 10 });
      });
    });
    for (const a of [20, 140, 260]) s.put([x + Math.cos((a * Math.PI) / 180 + k) * 0.85, R, z + Math.sin((a * Math.PI) / 180 + k) * 0.85], [0, a * 2, 0], 1, () => s.thing(a === 140 ? 'chair' : 'stool'));
  });
  s.put([-0.4, R, 65.6], [0, 4, 0], 1, () => s.thing('bench'));
  s.put([4, R, 65.55], [0, -3, 0], 1, () => s.thing('bench'));
  // Old sets in a heap, all tuned to nothing.
  for (const [x, y, z, t] of [[9.3, 0, 65.7, 8], [9.85, 0, 65.75, -14], [9.55, 0.342, 65.7, 20], [8.8, 0, 65.9, 30]]) s.put([x, R + y, z], [0, t, 0], 1.25, () => s.thing('tv'));
  // Crates under a tarp, beside the lift house.
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) for (let y = 0; y < 3; y++) if (!(y === 2 && (i + j) % 3 === 0)) s.put([19.8 + j * 0.27, R + y * 0.32, 67.22 + i * 0.4], [0, 90 + r.range(-3, 3), 0], [1, 1, 0.68], () => s.thing('crate'));
  s.grid(14, 10, (u, v) => [lerp(19.5, 20.95, u), R + 0.98 + 0.05 * Math.sin(u * 9) * Math.sin(v * 7) - (v > 0.8 ? (v - 0.8) * 2.6 : 0), lerp(66.9, 68.9, v)], { mat: 'cloth', color: 0x23485e, sway: (_, v) => v * 0.05 });
  for (const [z, t] of [[75.75, -90], [76.85, -90]]) s.put([21, R, z], [0, t, 0], 1, () => s.thing('vending'));
  s.put([20.95, R, 79.2], [0, -90, 0], 1, () => s.thing('cctv'));
  s.put([-2.83, R + 1.6, 72], [0, 90, 0], 1, () => cooler(s, 0.5));
  posters(s, [20.98, R + 1.6, 79.8], -90, 2, 6);
  posters(s, [3.4, R + 1.7, 87.48], 180, 4, 1);
  // Washing that nobody took in.
  const line = hang([-2.8, R + 2.5, 79.6], [6, R + 2.6, 87.3], 0.25, 14);
  s.tube(line, 0.008, CABLE, 4);
  for (let k = 2; k < 11; k++) {
    const [[ax, ay, az], [bx, by, bz]] = [line[k], line[k + 1]];
    const long = r.range(0.5, 0.95);
    if (k % 4 !== 1) s.grid(5, 6, (u, v) => [lerp(ax, bx, u * 0.85), lerp(ay, by, u * 0.85) - v * long, lerp(az, bz, u * 0.85) + Math.sin(u * 5 + v * 2 + k) * 0.03], { mat: 'cloth', color: [0x8d8d88, 0x7a2f2a, 0x24262a, 0x3b5068, 0x6d6a60][k % 5], sway: (_, v) => v * 0.12 });
  }
  // Pipes and dust along the tower's foot.
  for (const [y, t, p] of [[R + 0.25, 0.1, RUST], [R + 0.5, 0.07, ZINC], [R + 0.68, 0.045, STEEL]] as const) s.tube([[-2.8, y, 87.36], [18.6, y, 87.36]], t, p, 9);
  for (let x = -1.5; x < 18; x += 2.4) s.box(x - 0.03, R, 87.2, x + 0.03, R + 0.8, 87.5, STEEL, 0.01);
}

/** Two doors of dull steel, a button that glows, and a line of light on the floor. */
function lift(s: Shape, cooler: Tools['cooler']): void {
  s.put([21, R, LIFT.z - 1.7], [0, -90, 0], 1, () => {
    s.box(-1.15, 0, 0, 1.15, 2.5, 0.14, DARK, 0.03);
    for (const k of [-1, 1]) s.box(k < 0 ? -0.9 : 0.012, 0.03, 0.1, k < 0 ? -0.012 : 0.9, 2.2, 0.17, { mat: 'steel', color: 0x7d8283 }, 0.01);
    for (const k of [-1, 1]) for (const y of [0.5, 1.1, 1.7]) s.box(k * 0.45 - 0.36, y - 0.012, 0.165, k * 0.45 + 0.36, y + 0.012, 0.185, STEEL, 0.005);
    for (const x of [-1.02, 1.02]) s.box(x - 0.03, 0.05, 0.13, x + 0.03, 2.35, 0.17, { mat: 'neon', color: 0x36ff6a }, 0.01);
    s.box(1.25, 1, 0, 1.45, 1.36, 0.06, ZINC, 0.02);
    s.ball([1.35, 1.24, 0.06], 0.03, { mat: 'neon', color: 0x36ff6a }, 10);
    s.ball([1.35, 1.12, 0.06], 0.03, { mat: 'neon', color: 0xff5a36 }, 10);
    // Floors, as the lift knows them. None of its buttons says what this one is.
    s.grid(1, 1, (u, v) => [lerp(-0.5, 0.5, u), lerp(2.24, 2.46, v), 0.145], ART.at('claim', { mat: 'lightbox', color: 0x9dffb8 }), () => [0, 0, -9]);
  });
  for (const z of [69.6, 73.6, 85]) s.put([20.98, R + 2, z], [0, -90, 0], 1, () => cooler(s, s.rng.next()));
}

/** On the houses to the left and right: a water tower, dishes, and the frame of the sign that sells something to the whole city. */
function above(s: Shape): void {
  const top = R + 3.45;
  s.put([25, top, 82.5], [0, 15, 0], 1, () => {
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.tube([[x * 1.15, 0, z * 1.15], [x * 0.95, 2.6, z * 0.95]], 0.07, RUST, 8);
    for (let k = 0; k < 4; k++) {
      const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      const [a, b] = [c[k], c[(k + 1) % 4]];
      s.tube([[a[0] * 1.14, 0.1, a[1] * 1.14], [b[0] * 0.96, 2.5, b[1] * 0.96]], 0.025, RUST, 5);
      s.tube([[b[0] * 1.14, 0.1, b[1] * 1.14], [a[0] * 0.96, 2.5, a[1] * 0.96]], 0.025, RUST, 5);
    }
    s.lathe([[0, 2.55], [1.5, 2.6], [1.52, 2.72], [1.5, 5.4], [1.56, 5.44], [0.15, 6.5], [0, 6.52]], { mat: 'wood', color: 0x3c2d22 }, { round: 40 });
    for (const y of [2.9, 3.5, 4.1, 4.7, 5.2]) s.lathe([[1.51, y - 0.025], [1.54, y - 0.02], [1.54, y + 0.02], [1.51, y + 0.025]], ZINC, { round: 40 });
    s.tube([[1.62, 0, 0], [1.62, 5.5, 0]], 0.02, STEEL, 5);
    s.tube([[1.62, 0, 0.4], [1.62, 5.5, 0.4]], 0.02, STEEL, 5);
    for (let y = 0.3; y < 5.5; y += 0.32) s.tube([[1.62, y, 0], [1.62, y, 0.4]], 0.012, STEEL, 4);
  });
  for (const [x, y, z, t] of [[22.4, top, 69, 200], [26.6, top, 75.5, 30], [-15, R + 6.8, 84, 150]]) s.put([x, y, z], [0, t, 0], 1, () => s.thing('tank'));
  for (const [x, y, z, t, k] of [[22, top, 78.4, -120, 1.5], [22.3, top, 74, -95, 1.1], [-14.1, R + 6.8, 76, 60, 1.7], [-14.4, R + 6.8, 72.5, 95, 1.2]]) {
    s.tube([[x, y, z], [x, y + 1.3, z]], 0.045, STEEL, 8);
    s.put([x, y + 1.1, z], [0, t, 0], k, () => s.thing('dish'));
  }
  // The frame.
  const [x, y, z] = [-17.2, R + 6.8, 65.4];
  for (const dx of [-3.6, -1.2, 1.2, 3.6]) {
    s.tube([[x + dx, y, z + 0.25], [x + dx, y + 5.6, z + 0.25]], 0.06, RUST, 8);
    s.tube([[x + dx, y, z + 2.6], [x + dx, y + 4.4, z + 0.25]], 0.045, RUST, 6);
  }
  for (const dy of [1.6, 3.6, 5.5]) s.tube([[x - 4.1, y + dy, z + 0.27], [x + 4.1, y + dy, z + 0.27]], 0.045, RUST, 6);
  for (let k = 0; k < 6; k++) s.tube([[x - 3.6 + k * 1.2, y + (k % 2 ? 1.6 : 3.6), z + 0.27], [x - 2.4 + k * 1.2, y + (k % 2 ? 3.6 : 1.6), z + 0.27]], 0.025, RUST, 5);
  s.box(x - 4, y + 1.2, z + 0.3, x + 4, y + 1.24, z + 1, { mat: 'steel', color: 0x4b4e50 }, 0.01);
  // Red lamps, so that nobody flies into it.
  for (const p of [[x - 3.6, y + 5.7, z + 0.25], [x + 3.6, y + 5.7, z + 0.25], [25, top + 6.6, 82.5]] as V3[]) s.ball(p, 0.07, { mat: 'neon', color: 0xff2a1a }, 10);
  // Cables that leave for the other bank.
  for (const [a, b, sag] of [[[-14, R + 9, 66], [-6, 18, 22], 3], [[22, top + 1.4, 66.2], [24, 12, 22], 3.4], [[-2.9, R + 3.1, 70.6], [-12.9, R + 6, 70.6], 0.5], [[20.9, R + 3.2, 70], [9, R + 9.6, 87.4], 0.8]] as [V3, V3, number][])
    for (let k = 0; k < 3; k++) s.tube(hang([a[0], a[1] + k * 0.1, a[2] + k * 0.12], [b[0], b[1] + k * 0.1, b[2] + k * 0.1], sag + k * 0.15, 26), 0.02, CABLE, 4);
}
