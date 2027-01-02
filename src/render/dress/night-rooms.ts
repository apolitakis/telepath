/** What stands in the company's rooms at night. Every piece fills the place of a box in src/content/block.ts that is marked `own`. */
import { CHAIRS, DESKS, SCREENS, TABLES } from '../../content/block.ts';
import { TERRACE } from '../../content/night.ts';
import { ART, type Part } from './art.ts';
import { hang, lerp, TAU, type Paint, type Shape, type V3 } from './shape.ts';

const BLACK: Paint = { mat: 'steel', color: 0x1d1f22 };
const STEEL: Paint = { mat: 'steel', color: 0x85898c };
const TOP: Paint = { mat: 'wood', color: 0x4a3627 };
const STONE: Paint = { mat: 'concrete', color: 0x4c4e52 };
const LEATHER: Paint = { mat: 'rubber', color: 0x15161a };
const CABLE: Paint = { mat: 'rubber', color: 0x101113 };
const PALE: Paint = { mat: 'rubber', color: 0x9a988f };
const light = (color: number): Paint => ({ mat: 'neon', color });
const COMPANY = 0x7f8cff;
const AMBER = 0xff7a24;
const UP = 4.2;

export function rooms(s: Shape): void {
  lobby(s);
  kitchenette(s);
  for (const z of [-23.2, -20.8]) s.put([10, 0, z], [0, 0, 0], 1, () => records(s, 3, 1.07, 0.83));
  s.put([7.1, 0, -19.3], [0, 90, 0], 1, () => sorting(s));
  s.put([12.2, 0, -18.3], [0, 0, 0], [0.68, 0.87, 0.82], () => s.thing('cargo'));
  DESKS.forEach(([x, z, turn], i) => s.put([x, UP, z], [0, turn, 0], 1, () => desk(s, i)));
  // What was taken upstairs stays there until somebody carries it down, and the machines that remember who it belonged to.
  s.put([-4.35, UP, -25.34], [0, 0, 0], 1, () => records(s, 4));
  s.put([9.1, UP, -16.9], [0, 180, 0], 1, () => rack(s, 4, 1));
  upstairs(s);
  vault(s);
  yard(s);
  outside(s);
  TABLES.forEach((t) => table(s, t));
}

/** Something flat and dark on the floor, where the floor itself has a hole. */
const mat = (s: Shape, x0: number, z0: number, x1: number, z1: number): void => s.box(x0, 0.001, z0, x1, 0.012, z1, LEATHER, 0.004);

/** A screen on a foot, facing z. */
export function monitor(s: Shape, which: number, w = 0.56): void {
  const h = w * 0.6;
  s.box(-0.11, 0, -0.09, 0.11, 0.012, 0.09, BLACK, 0.004);
  s.tube([[0, 0.01, -0.03], [0, 0.26, -0.03]], 0.014, STEEL, 8);
  s.box(-w / 2, 0.13, -0.015, w / 2, 0.13 + h, 0.012, BLACK, 0.006);
  s.grid(1, 1, (u, v) => [lerp(-w / 2 + 0.008, w / 2 - 0.008, u), lerp(0.14, 0.12 + h, v), 0.0135], ART.at(`desk${which % 4}` as Part, { mat: 'lightbox', color: 0x7fa0c8 }), () => [0, 0, -9]);
}

function lobby(s: Shape): void {
  // The desk where you say who you are: black ribs, a stone top, light under its lip.
  s.box(-1.52, 0, -13.32, -0.88, 1.02, -10.48, BLACK, 0.01);
  s.box(-0.9, 0, -11.12, 0.52, 1.02, -10.48, BLACK, 0.01);
  s.box(-1.62, 1.04, -13.42, -0.78, 1.1, -10.38, STONE, 0.012);
  s.box(-0.8, 1.04, -11.22, 0.62, 1.1, -10.38, STONE, 0.012);
  const rib = (x: number, z: number): void => s.box(x - 0.022, 0.09, z - 0.022, x + 0.022, 1.02, z + 0.022, TOP, 0.006);
  for (let x = -1.5; x <= 0.56; x += 0.092) rib(x, -10.46);
  for (let z = -13.28; z <= -10.5; z += 0.092) rib(-1.54, z);
  for (let z = -11.08; z <= -10.5; z += 0.092) rib(0.54, z);
  s.box(-1.58, 1.026, -10.425, 0.58, 1.038, -10.405, light(COMPANY), 0.003);
  s.box(-1.605, 1.026, -13.38, -1.585, 1.038, -10.4, light(COMPANY), 0.003);
  s.put([-1.2, 1.1, -12.4], [0, 68, 0], 1, () => monitor(s, 2));
  s.put([-1.22, 1.1, -11.65], [0, 96, 0], 1, () => monitor(s, 0));
  s.box(-1.3, 1.06, -10.9, 0.3, 1.072, -10.5, BLACK, 0.004);
  s.put([-0.52, 1.1, -10.7], [0, 0, 0], 1, () => s.thing('frontdesk'));
  s.put([-1.3, 1.1, -12.95], [0, 0, 0], 1, () => s.lathe([[0, 0], [0.034, 0], [0.036, 0.09], [0.032, 0.092], [0.03, 0.01], [0, 0.01]], PALE));

  // Leather benches, back to back.
  for (const x of [7.6, 10.8]) s.put([x, 0, -14.1], [0, 0, 0], 1, () => {
    mat(s, -1.2, -0.5, 1.2, 0.5);
    for (const turn of [0, 180]) s.put([0, 0, 0], [0, turn, 0], 1, () => s.put([0, 0, 0.255], [0, 0, 0], [1.32, 1, 0.97], () => s.thing('bench')));
  });

  // The company's claim on the back wall, and a shelf that throws light up the concrete.
  s.box(-3.25, 2.6, -15.94, 1.05, 3.2, -15.86, BLACK, 0.008);
  s.grid(1, 1, (u, v) => [lerp(-3.15, 0.95, u), lerp(2.65, 3.15, v), -15.852], ART.at('claim', { mat: 'lightbox', color: 0x9fb0ff }), () => [0, 0, -99]);
  s.box(-7.6, 3.42, -15.94, 13.6, 3.46, -15.72, BLACK, 0.006);
  s.box(-7.5, 3.462, -15.9, 13.5, 3.5, -15.82, light(COMPANY), 0.004);
  // Over the benches, other people's holidays.
  s.put([7.9, 1.85, -15.875], [0, 0, 0], 1, () => s.thing('wallpics'));
  // A skirting, and steel round the foot of both posts.
  for (const [a, b] of [[-7.68, -4.7], [-3.3, 1.1], [3.3, 8.9], [10.3, 13.68]]) s.box(a, 0, -15.94, b, 0.12, -15.915, BLACK, 0.004);
  for (const [x, z] of [[-5.4, -14.4], [5, -14.6]]) {
    s.box(x - 0.315, 0, z - 0.315, x + 0.315, 0.9, z + 0.315, { mat: 'steel', color: 0x35383c }, 0.012);
    s.box(x - 0.318, 0.93, z - 0.318, x + 0.318, 0.94, z + 0.318, light(COMPANY), 0.003);
  }
  // What keeps the building going runs under its ceiling.
  for (const [z, r] of [[-9.1, 0.05], [-9.25, 0.05], [-9.45, 0.08]]) s.tube([[-7.7, 3.72, z], [13.7, 3.72, z]], r, STEEL, 9);
  for (let x = -7; x < 13.5; x += 2.2) s.box(x, 3.6, -9.6, x + 0.05, 3.88, -8.95, BLACK, 0.006);
}

function upstairs(s: Shape): void {
  // Felt in steel frames between the desks, on flat feet, with what people pin to it.
  const r = s.rng;
  for (const [x, z] of SCREENS) s.put([x, UP, z], [0, 90, 0], 1, () => {
    s.box(-0.98, 0.1, -0.02, 0.98, 1.38, 0.02, { mat: 'cloth', color: 0x3c4450 }, 0.006);
    s.box(-1, 1.376, -0.026, 1, 1.4, 0.026, STEEL, 0.006);
    for (const a of [-1, 0, 1]) s.box(a * 0.985 - 0.015, 0, -0.026, a * 0.985 + 0.015, 1.39, 0.026, STEEL, 0.005);
    for (const a of [-0.985, 0.985]) s.box(a - 0.03, 0, -0.24, a + 0.03, 0.022, 0.24, STEEL, 0.006);
    for (const side of [0, 180]) s.put([0, 0, 0], [0, side, 0], 1, () => {
      for (let k = 0; k < 7; k++) {
        const [w, h] = r.next() < 0.5 ? [0.074, 0.074] : [0.148, 0.21];
        s.put([-0.8 + k * 0.25 + r.range(-0.05, 0.05), r.range(0.85, 1.15), 0.0215], [0, 0, r.range(-5, 5)], 1, () => s.box(-w / 2, 0, 0, w / 2, h, 0.0012, { mat: 'paper', color: w < 0.1 ? 0xa8945a : 0x9a9a94 }, 0));
      }
    });
  });
  // Under the ceiling: a duct with its grilles, trays of cable, and red pipe for the sprinklers.
  s.box(-7.68, 7.42, -15.2, 6.5, 7.84, -14.6, { mat: 'steel', color: 0x6a6e70 }, 0.012);
  for (let x = -7; x < 6.4; x += 1.25) s.box(x, 7.405, -15.215, x + 0.04, 7.855, -14.585, STEEL, 0.004);
  for (const x of [-6, -2.2, 1.6, 5]) {
    s.box(x - 0.3, 7.39, -15.08, x + 0.3, 7.425, -14.72, BLACK, 0.005);
    for (let k = 0; k < 6; k++) s.box(x - 0.28, 7.38, -15.05 + k * 0.058, x + 0.28, 7.392, -15.03 + k * 0.058, STEEL, 0);
  }
  for (const z of [-16.3, -9.2]) {
    s.box(-7.66, 7.66, z - 0.15, 6.5, 7.67, z + 0.15, STEEL, 0);
    for (const e of [-0.15, 0.15]) s.box(-7.66, 7.66, z + e - 0.005, 6.5, 7.72, z + e + 0.005, STEEL, 0);
    for (let k = 0; k < 5; k++) s.tube([[-7.66, 7.69, z - 0.1 + k * 0.048], [6.5, 7.69, z - 0.11 + k * 0.05]], 0.016, k % 3 ? CABLE : PALE, 6);
    for (let x = -7; x < 6.4; x += 1.7) for (const e of [-0.15, 0.15]) s.tube([[x, 7.66, z + e], [x, 8.1, z + e]], 0.005, STEEL, 4);
  }
  const red: Paint = { mat: 'steel', color: 0x6a1a14 };
  s.tube([[-7.68, 7.86, -11.7], [6.5, 7.86, -11.7]], 0.03, red, 9);
  s.tube([[-4.4, 7.86, -11.7], [-4.4, 7.86, -25.7]], 0.03, red, 9);
  for (const [x, z] of [[-6, -11.7], [-2.8, -11.7], [0.4, -11.7], [3.6, -11.7], [-4.4, -18.4], [-4.4, -22]]) {
    s.tube([[x, 7.86, z], [x, 7.7, z]], 0.012, red, 6);
    s.collar(x, 7.69, z, 0.034, 0.024, STEEL);
  }
  // Landscapes from customers who no longer need them, and a skirting.
  for (const [x, z, turn] of [[-5.2, -13, 90], [6.475, -10.6, -90]] as const) s.put([x < 0 ? -7.69 : x, UP + 1.6, z], [0, turn, 0], 1, () => s.thing('wallpics'));
  s.box(-7.7, UP, -25.7, -7.68, UP + 0.12, -8.3, BLACK, 0.004);
  s.box(6.455, UP, -12, 6.48, UP + 0.12, -8.3, BLACK, 0.004);
}

function kitchenette(s: Shape): void {
  // A lunch half eaten and a game nobody knows the rules of.
  mat(s, -6.7, -20.5, -5.1, -19.5);
  s.put([-5.9, 0, -20], [0, 180, 0], 1, () => s.thing('breaktable'));
  s.box(-6.78, 0.716, -20.48, -5.02, 0.734, -19.52, BLACK, 0);
  // Units along the wall, with a steel top, and on it coffee, tea and a microwave with a past.
  s.box(-7.6, 0, -24, -7.06, 0.88, -17, { mat: 'steel', color: 0x4b4f50 }, 0.006);
  s.box(-7.62, 0.88, -24.02, -6.98, 0.92, -16.98, STEEL, 0.01);
  for (let z = -23.97; z < -17.2; z += 0.5) {
    s.box(-7.055, 0.1, z, -7.03, 0.85, z + 0.47, { mat: 'steel', color: 0x5d6362 }, 0.006);
    s.tube([[-7.012, 0.76, z + 0.1], [-7.012, 0.76, z + 0.37]], 0.007, STEEL, 6);
  }
  s.put([-7.33, 0.92, -20.6], [0, -90, 0], 1, () => s.thing('coffeecorner'));
  s.box(-7.5, 0.94, -20.23, -7.18, 1.18, -19.78, BLACK, 0);
  mat(s, -7.66, -24.66, -7.02, -24.06);
  s.box(-7.64, 0.1, -24.64, -7.06, 1.58, -24.08, BLACK, 0);
  // Above it the board with everybody's shifts.
  s.put([-1.122, 1.55, -21.1], [0, 90, 0], 1, () => s.thing('corkboard'));
}

/** Shelves of what people paid to have kept, as many bays as asked. Jars, files, film and somebody's bear, and both sides can be read. */
export function records(s: Shape, bays: number, wide = 1, deep = 1): void {
  const w = bays * 1.24 * wide;
  mat(s, -w / 2, -0.3 * deep, w / 2, 0.3 * deep);
  for (let k = 0; k < bays; k++) s.put([(k - (bays - 1) / 2) * 1.24 * wide, 0, 0], [0, (k >> 1) % 2 ? 180 : 0, 0], [wide, 1, deep], () => s.thing(k % 2 ? 'archive2' : 'archive1'));
  // Inside the decks: what throws the shade, and the glow of the jars that are awake.
  for (let k = 0; k < 5; k++) s.box(-w / 2 + 0.02, 0.1226 + k * 0.43, -0.27 * deep, w / 2 - 0.02, 0.1244 + k * 0.43, 0.27 * deep, k === 2 ? light(0x2a1406) : BLACK, 0);
}

/** Somebody's desk. They sit on the side of z, and the screens face them. */
export function desk(s: Shape, i: number): void {
  const tidy = i % 2 === 0;
  mat(s, -0.8, -0.45, 0.8, 0.45);
  s.put([CHAIRS[i][0], 0, CHAIRS[i][1]], [0, CHAIRS[i][2], 0], 1, () => s.thing('chair'));
  s.put([0, 0, 0], [0, 0, 0], 1, () => s.thing(tidy ? 'clerk1' : 'clerk2'));
  // Inside the wood and inside the screens, for the baked light.
  s.box(-0.78, 0.74, -0.43, 0.78, 0.75, 0.43, BLACK, 0);
  s.box(0.32, 0.08, -0.22, 0.68, 0.58, 0.28, BLACK, 0);
  if (tidy) s.box(-0.46, 0.9, -0.24, -0.18, 1.06, -0.235, light(0xa8641c), 0);
  else s.put([-0.33, 0.89, -0.22], [-3, 14, 0], 1, () => s.box(-0.23, 0.02, -0.01, 0.23, 0.28, -0.004, light(0x3a6a90), 0));
}

/** Where memories come in. Two people stand at it, under two lamps. */
export function sorting(s: Shape): void {
  mat(s, -0.9, -0.7, 0.9, 0.7);
  s.thing('sorting');
  s.box(-0.88, 0.71, -0.68, 0.88, 0.73, 0.68, BLACK, 0);
  s.box(-0.8, 0.2, -0.56, 0.8, 0.208, 0.56, BLACK, 0);
  for (const x of [-0.45, 0.42]) s.box(x - 0.1, 1.5, -0.1, x + 0.1, 1.502, 0.1, light(0xffd9a0), 0);
}

/** The guards' post along a wall, its back to -z: screens, then a corner for the coffee, and so on. */
export function post(s: Shape, parts: number): void {
  mat(s, -parts * 0.7, -0.33, parts * 0.7, 0.33);
  for (let k = 0; k < parts; k++) s.put([(k - (parts - 1) / 2) * 1.4, 0, 0], [0, 0, 0], 1, () => {
    s.thing(k % 2 ? 'post1' : 'post2');
    s.box(-0.69, 0.09, -0.34, 0.69, 0.9, 0.31, BLACK, 0);
    if (k % 2) s.box(-0.62, 1.05, -0.3, 0.62, 1.6, -0.296, light(0x3f6a5c), 0);
    if (k % 2) s.put([0.1, 0, 0.78], [0, 200, 0], 1, () => s.thing('chair'));
  });
}

/** A table in the noodle bar: a worn top on steel legs, with what the last guests left, and stools pushed under it. */
export function table(s: Shape, [x0, z0, x1, z1]: readonly [number, number, number, number]): void {
  const r = s.rng;
  const [w, d] = [x1 - x0, z1 - z0];
  s.put([(x0 + x1) / 2, 0, (z0 + z1) / 2], [0, 0, 0], 1, () => {
    s.box(-w / 2 - 0.02, 0.001, -d / 2 - 0.02, w / 2 + 0.02, 0.008, d / 2 + 0.02, { mat: 'concrete', color: 0x3a2c22 }, 0.003);
    s.box(-w / 2, 0.7, -d / 2, w / 2, 0.74, d / 2, TOP, 0.008);
    s.box(-w / 2 + 0.06, 0.64, -d / 2 + 0.06, w / 2 - 0.06, 0.7, d / 2 - 0.06, BLACK, 0.004);
    for (const a of [-1, 1]) for (const b of [-1, 1]) s.tube([[a * (w / 2 - 0.09), 0, b * (d / 2 - 0.09)], [a * (w / 2 - 0.09), 0.66, b * (d / 2 - 0.09)]], 0.02, STEEL, 8);
    const seats = w > 1.5 ? [-0.45, 0.45] : [0];
    for (const x of seats) for (const side of [-1, 1]) {
      s.put([x + r.range(-0.06, 0.06), 0, side * (d / 2 - 0.02 + r.range(-0.04, 0.05))], [0, r.range(-25, 25), 0], 1, () => s.thing('stool'));
      if (r.next() < 0.55) s.put([x + r.range(-0.08, 0.08), 0.74, side * (d / 2 - 0.22)], [0, r.range(0, 360), 0], 1, () => s.thing('bowl'));
    }
    // Soy, vinegar and a steel cup of chopsticks stay in the middle.
    for (const [x, c, h] of [[-0.06, 0x2a120a, 0.15], [0.01, 0x8a2414, 0.13]] as const) s.put([x, 0.74, 0], [0, 0, 0], 1, () => s.lathe([[0, 0], [0.026, 0.002], [0.026, h * 0.65], [0.011, h * 0.85], [0.011, h], [0, h]], { mat: 'lacquer', color: c }, { round: 10 }));
    s.put([0.09, 0.74, 0.01], [0, 0, 0], 1, () => {
      s.lathe([[0, 0], [0.034, 0], [0.036, 0.11], [0.033, 0.11], [0.031, 0.01], [0, 0.01]], STEEL, { round: 12 });
      for (let k = 0; k < 9; k++) {
        const a = r.range(0, TAU);
        s.tube([[Math.cos(a) * 0.012, 0.015, Math.sin(a) * 0.012], [Math.cos(a) * 0.036, 0.21, Math.sin(a) * 0.036]], 0.003, { mat: 'wood', color: 0xb08a55 }, 4);
      }
    });
  });
}

/** What stands in the alleys in place of their boxes: dry ground under the wheels, and empties waiting to be fetched. */
function yard(s: Shape): void {
  const wet: Paint = { mat: 'concrete', color: 0x1b1c1e };
  const ground = (x0: number, z0: number, x1: number, z1: number): void => s.box(x0, 0.001, z0, x1, 0.01, z1, wet, 0.003);
  ground(-13.72, -25.02, -12.38, -22.58);
  ground(-13.72, -22.42, -12.58, -21.18);
  ground(16.68, -13.42, 17.92, -10.98);
  ground(14.18, -25.82, 15.62, -24.98);
  ground(-9.42, -13.02, -8.18, -11.38);
  ground(-1.02, -29.82, 2.42, -28.58);
  s.put([0.3, 0, -29.84], [0, 0, 0], [1.04, 1.12, 0.94], () => s.thing('dumpster'));
  const r = s.rng;
  /** Beer crates, as many across, deep and high. Nobody sees the ones in the middle. */
  const empties = (at: V3, turn: number, across: number, deep: number, high: number, gone = 0.3): void => s.put(at, [0, turn, 0], 1, () => {
    for (let i = 0; i < across; i++) for (let k = 0; k < deep; k++) {
      const n = high - (r.next() < gone ? 1 : 0);
      for (let j = i > 0 && i < across - 1 && k > 0 && k < deep - 1 ? n - 1 : 0; j < n; j++) {
        s.put([(i - (across - 1) / 2) * 0.465 + r.range(-0.012, 0.012), 0.01 + j * 0.3, (k - (deep - 1) / 2) * 0.39 + r.range(-0.012, 0.012)], [0, r.range(-2.5, 2.5), 0], 1, () => s.thing('crate'));
      }
    }
  });
  empties([14.9, 0, -25.4], 0, 3, 2, 4, 0.4);
  empties([-8.8, 0, -12.2], 90, 3, 3, 4);
  empties([2, 0, -29.2], 0, 1, 3, 4, 0.2);
}

/** The terrace at the end of an evening, freight that nobody asks about, and what hums on the roofs. */
function outside(s: Shape): void {
  const r = s.rng;
  for (const [x, z, turn] of [[-24, 14.5, 4], [-20.5, 18, -86], [-25, 19.5, 171]] as const) {
    s.put([x, 1.2, z], [0, turn, 0], 1, () => s.thing('beertable'));
    for (let k = 0; k < 4; k++) {
      const a = (k * 90 + turn + r.range(-14, 14)) * (Math.PI / 180);
      if (r.next() < 0.88) s.put([x + Math.sin(a) * r.range(0.8, 0.98), 1.2, z + Math.cos(a) * r.range(0.8, 0.98)], [0, r.range(0, 360), 0], 1, () => s.thing('stool'));
    }
  }
  // Cords with bulbs from the house to three posts at the canal.
  const { x: xs, from, to, sag, at } = TERRACE;
  xs.forEach((x, k) => {
    s.tube([[x, 1.2, to[1]], [x, to[0] + 0.1, to[1]]], 0.032, STEEL, 10);
    s.box(x - 0.09, 1.2, to[1] - 0.09, x + 0.09, 1.215, to[1] + 0.09, STEEL, 0.004);
    s.tube(hang([x, from[0], from[1]], [x, to[0], to[1]], sag, 30), 0.011, CABLE, 5);
    at.forEach((t, i) => {
      const [y, z] = [from[0] + (to[0] - from[0]) * t - sag * 4 * t * (1 - t), from[1] + (to[1] - from[1]) * t];
      s.tube([[x, y, z], [x, y - 0.09, z]], 0.018, CABLE, 6);
      if ((i + k) % 4 !== 2) s.ball([x, y - 0.13, z], 0.042, light((i + k) % 4 ? 0xff8f48 : 0xffb46a), 9);
    });
  });
  s.put([-17.8, 1.2, 11.1], [0, 90, 0], [1, 1.07, 1], () => s.thing('cargo'));
  s.put([-16.3, 1.2, 10.95], [0, 0, 0], [0.76, 0.565, 0.81], () => s.thing('cargo'));
  s.put([-24.7, 4.4, -3.8], [0, 0, 0], 1, () => s.thing('chiller'));
  s.put([-18.9, 4.4, 4.7], [0, 90, 0], [0.54, 0.69, 0.58], () => s.thing('chiller'));
  s.put([-20.25, 5.2, -21.5], [0, 180, 0], [1.34, 1.69, 1.25], () => s.thing('chiller'));
  s.put([-26.5, 5.2, -15.25], [0, 90, 0], [0.96, 1, 0.83], () => s.thing('chiller'));
  // Over the office, and over the workshop, which runs hotter than a workshop should.
  for (const x of [-3.125, -1.375]) s.put([x, 8.4, -20.25], [0, 90, 0], [1.19, 1.5, 0.69], () => s.thing('chiller'));
  s.put([4, 8.4, -22.5], [0, 90, 0], [1.02, 0.9, 0.79], () => s.thing('chiller'));
  for (const z of [-6.75, -4.25]) s.put([26, 5.6, z], [0, 0, 0], [1.34, 1.58, 0.98], () => s.thing('chiller'));
  for (const x of [23.25, 25.75]) s.put([x, 5.6, -22], [0, 90, 0], [1.33, 1.36, 0.98], () => s.thing('coolingtower'));
  s.put([24.3, 5.6, 2.2], [0, 0, 0], [0.92, 0.68, 0.95], () => s.thing('cargo'));
}

/** Everything the company bought this year, in a wall of small cells, as many squares of three by three as asked. The ones still awake glow. */
export function cells(s: Shape, across: number, up: number): void {
  const A = 0.72;
  const [w, h] = [across * A, up * A];
  s.box(-w / 2 - 0.03, -0.03, -0.01, w / 2 + 0.03, h + 0.03, 0.002, BLACK, 0.003);
  for (const k of [-1, 1]) s.box(Math.min(k * w / 2, k * (w / 2 + 0.03)), -0.03, 0, Math.max(k * w / 2, k * (w / 2 + 0.03)), h + 0.03, 0.212, BLACK, 0.004);
  for (const [y0, y1] of [[-0.03, 0], [h, h + 0.03]]) s.box(-w / 2, y0, 0, w / 2, y1, 0.212, BLACK, 0.004);
  let last = 0;
  for (let j = 0; j < up; j++) for (let i = 0; i < across; i++) {
    // Never the same square twice in a row.
    last = (last + 1 + s.rng.int(2)) % 3;
    const which = last + 1;
    s.put([-w / 2 + (i + 0.5) * A, j * A, 0], [0, 0, 0], 1, () => {
      s.thing(`memory${which}`);
      // The glow of its jars, inside the back.
      s.box(-0.3, 0.06, 0.004, 0.3, 0.66, 0.008, light([0x4a2408, 0x3c1d06, 0x2a1404][which - 1]), 0);
    });
  }
}

/** The room everybody wants into: racks of kept lives, and the machine that holds one of them awake. */
function vault(s: Shape): void {
  s.put([9.35, UP + 0.45, -16.43], [0, 0, 0], 1, () => cells(s, 6, 3));
  s.put([6.67, UP + 0.45, -10.35], [0, 90, 0], 1, () => cells(s, 4, 3));
  s.put([8.2, UP, -8.65], [0, 180, 0], 1, () => rack(s, 2, 0, 0.85));
  s.put([13.25, UP, -14.3], [0, -90, 0], 1, () => rack(s, 2.6, 1));
  s.put([10.2, UP, -12.6], [0, 0, 0], 1, () => {
    plinth(s);
    // Its cables go to the racks, flat on the floor.
    for (let k = 0; k < 5; k++) {
      s.tube([[-0.3 + k * 0.05, 0.1, 0.5], [-0.35 + k * 0.05, 0.025, 0.85], [-0.8 + k * 0.05, 0.02, 1.9], [-1.3 + k * 0.05, 0.02, 2.9], [-1.6 + k * 0.05, 0.03, 3.6]], 0.014, CABLE, 6);
      s.tube([[0.5, 0.1, -0.3 + k * 0.05], [0.9, 0.025, -0.4 + k * 0.05], [1.8, 0.02, -1.1 + k * 0.05], [2.6, 0.03, -1.5 + k * 0.05]], 0.014, CABLE, 6);
    }
  });
}

/** What holds a memory awake. */
export function plinth(s: Shape): void {
  mat(s, -0.6, -0.6, 0.6, 0.6);
  s.thing('reader');
  s.lathe([[0, 0.06], [0.5, 0.06], [0.5, 0.2], [0.34, 0.27], [0.34, 0.62], [0.48, 0.7], [0.48, 0.78], [0, 0.78]], BLACK, { round: 8 });
  ring(s, 0.35, 0.835, 0.012, light(AMBER), 40);
  ring(s, 0.585, 0.125, 0.006, light(AMBER), 8);
  // The tips of the four fingers around the place where the memory hangs.
  for (let k = 0; k < 4; k++) s.put([0, 0, 0], [0, 45 + k * 90, 0], 1, () => s.ball([0.345, 1.305, 0], 0.012, light(AMBER), 10));
}

export function ring(s: Shape, r: number, y: number, thick: number, paint: Paint, n: number): void {
  s.tube(Array.from({ length: n + 1 }, (_, i): V3 => [Math.cos((i / n) * TAU) * r, y, Math.sin((i / n) * TAU) * r]), thick, paint, 6);
}

/** Cabinets of machines, their fronts to z: every second one copies onto tape, the others keep what sleeps in them awake. */
export function rack(s: Shape, w: number, first: 0 | 1 = 0, deep = 1): void {
  const bays = Math.max(1, Math.round(w / 0.62 - 0.1));
  for (let i = 0; i < bays; i++) s.put([(i - (bays - 1) / 2) * 0.622, 0, 0], [0, 0, 0], [1, 1, deep], () => {
    const tape = (i + first) % 2 === 0;
    s.thing(tape ? 'rack1' : 'rack2');
    // Inside the cabinet, for the shade it throws, and the glow of its lamps.
    s.box(-0.29, 0.07, -0.28, 0.29, 2.04, 0.19, BLACK, 0);
    if (tape) s.box(-0.25, 1.3, 0.2, 0.25, 1.78, 0.204, light(0x3a2410), 0);
    else s.box(-0.25, 0.66, 0.2, 0.25, 1.95, 0.204, light(0x1a0d05), 0);
  });
}
