/** What stands in the company's rooms at night. Every piece fills the place of a box in src/content/block.ts that is marked `own`. */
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
  for (const z of [-23.2, -20.8]) s.put([10, 0, z], [0, 0, 0], 1, () => shelves(s));
  ([[-6, -13, 0], [-6, -22, 180], [-2.6, -11.4, 180], [1.6, -13.4, 0]] as const).forEach(([x, z, turn], i) => s.put([x, UP, z], [0, turn, 0], 1, () => desk(s, i)));
  vault(s);
}

/** Something flat and dark on the floor, where the floor itself has a hole. */
const mat = (s: Shape, x0: number, z0: number, x1: number, z1: number): void => s.box(x0, 0.001, z0, x1, 0.012, z1, LEATHER, 0.004);

/** A screen on a foot, facing z. */
function monitor(s: Shape, which: number, w = 0.56): void {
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
  s.box(-0.02, 1.1, -10.95, 0.3, 1.112, -10.72, BLACK, 0.004);
  s.lathe([[0, 0], [0.034, 0], [0.036, 0.09], [0.032, 0.092], [0.03, 0.01], [0, 0.01]].map(([a, b]) => [a, b + 1.1]) as [number, number][], PALE);

  // Benches nobody has ever been comfortable on.
  for (const x of [7.6, 10.8]) s.put([x, 0, -14.1], [0, 0, 0], 1, () => {
    mat(s, -1.2, -0.5, 1.2, 0.5);
    s.box(-1.05, 0.01, -0.36, 1.05, 0.2, 0.36, BLACK, 0.01);
    for (const k of [-1, 0, 1]) s.box(k * 0.8 - 0.39, 0.22, -0.48, k * 0.8 + 0.39, 0.45, 0.48, LEATHER, 0.045);
    s.box(-1.03, 0.03, 0.362, 1.03, 0.045, 0.372, light(COMPANY), 0.003);
  });

  // The company's claim on the back wall, and a shelf that throws light up the concrete.
  s.box(-3.25, 2.6, -15.94, 1.05, 3.2, -15.86, BLACK, 0.008);
  s.grid(1, 1, (u, v) => [lerp(-3.15, 0.95, u), lerp(2.65, 3.15, v), -15.852], ART.at('claim', { mat: 'lightbox', color: 0x9fb0ff }), () => [0, 0, -99]);
  s.box(-7.6, 3.42, -15.94, 13.6, 3.46, -15.72, BLACK, 0.006);
  s.box(-7.5, 3.462, -15.86, 13.5, 3.478, -15.83, light(COMPANY), 0.004);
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

function kitchenette(s: Shape): void {
  // A table with cups nobody took away.
  mat(s, -6.8, -20.6, -5, -19.4);
  s.box(-6.8, 0.7, -20.6, -5, 0.74, -19.4, PALE, 0.012);
  for (const [x, z] of [[-6.65, -20.45], [-5.15, -20.45], [-6.65, -19.55], [-5.15, -19.55]]) s.tube([[x, 0, z], [x, 0.7, z]], 0.022, STEEL, 8);
  for (const [x, z, c] of [[-6.2, -20.1, 0xb9b4a6], [-5.5, -19.8, 0x7d2a1c], [-5.95, -19.65, 0xb9b4a6]] as const) s.put([x, 0.74, z], [0, x * 90, 0], 1, () => {
    s.lathe([[0, 0], [0.034, 0.002], [0.04, 0.09], [0.036, 0.09], [0.032, 0.012], [0, 0.012]], { mat: 'lacquer', color: c });
    s.tube([[0.038, 0.075, 0], [0.062, 0.065, 0], [0.06, 0.03, 0], [0.036, 0.02, 0]], 0.006, { mat: 'lacquer', color: c }, 6);
  });
  // Units along the wall, with a steel top, a machine for coffee and one for heat.
  s.box(-7.6, 0, -24, -7.06, 0.88, -17, { mat: 'steel', color: 0x4b4f50 }, 0.006);
  s.box(-7.62, 0.88, -24.02, -6.98, 0.92, -16.98, STEEL, 0.01);
  for (let z = -23.97; z < -17.2; z += 0.5) {
    s.box(-7.055, 0.1, z, -7.03, 0.85, z + 0.47, { mat: 'steel', color: 0x5d6362 }, 0.006);
    s.tube([[-7.012, 0.76, z + 0.1], [-7.012, 0.76, z + 0.37]], 0.007, STEEL, 6);
  }
  s.box(-7.55, 0.92, -20.9, -7.12, 1.24, -20.3, BLACK, 0.012);
  s.box(-7.119, 0.97, -20.85, -7.114, 1.2, -20.45, light(0x3a5a50), 0.001);
  s.box(-7.55, 0.92, -22.6, -7.15, 1.36, -22.25, { mat: 'steel', color: 0x2f3234 }, 0.03);
  s.box(-7.15, 1.2, -22.53, -7.143, 1.225, -22.32, light(AMBER), 0.001);
}

/** Four meters of what people paid to have kept: black cartridges, and a light on those somebody still pays for. */
function shelves(s: Shape): void {
  const r = s.rng;
  mat(s, -2, -0.25, 2, 0.25);
  for (const x of [-1.98, -0.66, 0.66, 1.98]) for (const z of [-0.22, 0.22]) s.box(x - 0.02, 0, z - 0.02, x + 0.02, 2.2, z + 0.02, STEEL, 0.003);
  for (let k = 0; k < 5; k++) {
    const y = 0.1 + k * 0.43;
    s.box(-2, y, -0.24, 2, y + 0.025, 0.24, STEEL, 0.004);
    if (k === 4) continue;
    for (let x = -1.92; x < 1.9;) {
      const w = r.range(0.055, 0.075);
      if (r.next() < 0.13 || Math.abs(Math.abs(x + w / 2) - 0.66) < 0.06) {
        x += r.range(0.08, 0.3);
        continue;
      }
      const deep = r.range(0.16, 0.2);
      s.box(x, y + 0.026, -deep, x + w - 0.006, y + 0.31, deep, { mat: 'steel', color: [0x1c1e21, 0x23262a, 0x2c2a27][r.int(3)] }, 0.005);
      if (r.next() < 0.3) for (const z of [-1, 1]) s.box(x + 0.014, y + 0.24, z * (deep + 0.001) - 0.001, x + w - 0.02, y + 0.25, z * (deep + 0.001) + 0.001, light(r.next() < 0.8 ? COMPANY : AMBER), 0.0005);
      x += w;
    }
  }
}

/** Somebody's desk. They sit on the side of z, and the screens face them. */
function desk(s: Shape, i: number): void {
  const r = s.rng;
  mat(s, -0.8, -0.45, 0.8, 0.45);
  s.box(-0.8, 0.722, -0.45, 0.8, 0.76, 0.45, TOP, 0.008);
  s.box(-0.76, 0.35, -0.42, 0.76, 0.7, -0.4, BLACK, 0.004);
  for (const x of [-0.74, 0.74]) {
    s.box(x - 0.03, 0.02, -0.4, x + 0.03, 0.06, 0.4, BLACK, 0.006);
    s.box(x - 0.03, 0.05, -0.06, x + 0.03, 0.72, 0.06, BLACK, 0.006);
  }
  s.box(0.28, 0.06, -0.3, 0.68, 0.6, 0.3, { mat: 'steel', color: 0x55595b }, 0.008);
  for (const y of [0.09, 0.27, 0.44]) s.box(0.3, y, 0.3, 0.66, y + 0.145, 0.31, { mat: 'steel', color: 0x6a6e70 }, 0.004);
  const two = i % 2 === 0;
  s.put([two ? -0.3 : -0.05, 0.76, -0.2], [0, two ? 9 : 0, 0], 1, () => monitor(s, i));
  if (two) s.put([0.31, 0.76, -0.2], [0, -12, 0], 1, () => monitor(s, i + 1));
  s.box(-0.24, 0.762, 0.12, 0.2, 0.778, 0.26, BLACK, 0.004);
  for (let k = 0; k < 4; k++) s.box(-0.23, 0.778, 0.13 + k * 0.032, 0.19, 0.783, 0.153 + k * 0.032, { mat: 'rubber', color: 0x2c2e31 }, 0.002);
  s.put([0.6, 0.76, 0.1], [0, r.range(-20, 20), 0], 1, () => {
    for (let k = 0; k < 4; k++) s.put([r.range(-0.01, 0.01), k * 0.012, 0], [0, r.range(-9, 9), 0], 1, () => s.box(-0.1, 0, -0.14, 0.1, 0.011, 0.14, k === 2 ? { mat: 'paper', color: 0x7c3a22 } : { mat: 'paper', color: 0x9d998c }, 0.002));
  });
  s.put([-0.62, 0.76, 0.16], [0, 40, 0], 1, () => s.lathe([[0, 0], [0.036, 0.002], [0.04, 0.095], [0.036, 0.095], [0.033, 0.012], [0, 0.012]], { mat: 'lacquer', color: [0x1d3a4a, 0xa09b8d, 0x5c1d16, 0x22262a][i] }));
  s.tube(hang([-0.2, 0.75, -0.44], [0.5, 0.75, -0.44], 0.3, 12), 0.006, CABLE, 5);
}

/** The room everybody wants into: racks of kept lives, and the machine that holds one of them awake. */
function vault(s: Shape): void {
  s.put([8.2, UP, -8.65], [0, 180, 0], 1, () => rack(s, 2, 1.9, 0.5));
  s.put([13.25, UP, -14.3], [0, -90, 0], 1, () => rack(s, 2.6, 1.6, 0.7));
  s.put([10.2, UP, -12.6], [0, 0, 0], 1, () => {
    mat(s, -0.6, -0.6, 0.6, 0.6);
    // Eight sides of black steel, narrower at the waist, where the heat comes out.
    s.lathe([[0, 0.02], [0.56, 0.02], [0.58, 0.05], [0.58, 0.2], [0.54, 0.24], [0.4, 0.27], [0.4, 0.62], [0.52, 0.68], [0.56, 0.7], [0.56, 0.82], [0.53, 0.85], [0.36, 0.85], [0.34, 0.8], [0, 0.8]], BLACK, { round: 8 });
    for (let k = 0; k < 9; k++) s.lathe([[0.4, 0.29 + k * 0.036], [0.47, 0.295 + k * 0.036], [0.47, 0.305 + k * 0.036], [0.4, 0.31 + k * 0.036]], STEEL, { round: 32 });
    ring(s, 0.35, 0.835, 0.012, light(AMBER), 40);
    ring(s, 0.585, 0.125, 0.006, light(AMBER), 8);
    // Four fingers round the place where the memory hangs.
    for (let k = 0; k < 4; k++) s.put([0, 0, 0], [0, 45 + k * 90, 0], 1, () => {
      s.tube([[0.46, 0.84, 0], [0.5, 1.0, 0], [0.46, 1.18, 0], [0.34, 1.31, 0]], (v) => lerp(0.03, 0.012, v), STEEL, 8);
      s.ball([0.34, 1.31, 0], 0.017, light(AMBER), 10);
      s.box(0.41, 0.84, -0.05, 0.53, 0.9, 0.05, BLACK, 0.01);
    });
    // Its cables go to the racks, flat on the floor.
    for (let k = 0; k < 5; k++) {
      s.tube([[-0.3 + k * 0.05, 0.1, 0.5], [-0.35 + k * 0.05, 0.025, 0.85], [-0.8 + k * 0.05, 0.02, 1.9], [-1.3 + k * 0.05, 0.02, 2.9], [-1.6 + k * 0.05, 0.03, 3.6]], 0.014, CABLE, 6);
      s.tube([[0.5, 0.1, -0.3 + k * 0.05], [0.9, 0.025, -0.4 + k * 0.05], [1.8, 0.02, -1.1 + k * 0.05], [2.6, 0.03, -1.5 + k * 0.05]], 0.014, CABLE, 6);
    }
  });
}

function ring(s: Shape, r: number, y: number, thick: number, paint: Paint, n: number): void {
  s.tube(Array.from({ length: n + 1 }, (_, i): V3 => [Math.cos((i / n) * TAU) * r, y, Math.sin((i / n) * TAU) * r]), thick, paint, 6);
}

/** A cabinet of machines, its open front to z. */
function rack(s: Shape, w: number, h: number, d: number): void {
  const r = s.rng;
  const bays = Math.round(w / 0.62);
  s.box(-w / 2, 0, -d / 2, w / 2, h, d / 2 - 0.09, { mat: 'steel', color: 0x0e0f11 }, 0.006);
  s.box(-w / 2, h - 0.05, -d / 2, w / 2, h, d / 2, BLACK, 0.006);
  s.box(-w / 2, 0, -d / 2, w / 2, 0.08, d / 2, BLACK, 0.006);
  for (let i = 0; i <= bays; i++) s.box(lerp(-w / 2, w / 2 - 0.035, i / bays), 0, d / 2 - 0.1, lerp(-w / 2 + 0.035, w / 2, i / bays), h, d / 2, BLACK, 0.004);
  for (let i = 0; i < bays; i++) {
    const [a, b] = [lerp(-w / 2, w / 2, i / bays) + 0.045, lerp(-w / 2, w / 2, (i + 1) / bays) - 0.045];
    for (let y = 0.1; y < h - 0.12;) {
      const tall = [0.045, 0.045, 0.09][r.int(3)];
      if (y + tall > h - 0.06) break;
      if (r.next() < 0.9) {
        s.box(a, y, d / 2 - 0.1, b, y + tall - 0.006, d / 2 - r.range(0.02, 0.035), { mat: 'steel', color: [0x24272b, 0x303438, 0x1a1c1f][r.int(3)] }, 0.003);
        const n = 2 + r.int(5);
        for (let k = 0; k < n; k++) s.box(b - 0.03 - k * 0.022, y + 0.014, d / 2 - 0.02, b - 0.018 - k * 0.022, y + 0.022, d / 2 - 0.016, light(r.next() < 0.75 ? AMBER : r.next() < 0.5 ? COMPANY : 0xff2a18), 0.0005);
        if (r.next() < 0.25) s.box(a + 0.03, y + 0.012, d / 2 - 0.02, a + 0.2, y + 0.026, d / 2 - 0.016, light(0x8a3c10), 0.0005);
      }
      y += tall;
    }
    if (r.next() < 0.8) s.tube(hang([a + 0.05, h * r.range(0.6, 0.9), d / 2 - 0.015], [a + r.range(0.2, 0.4), h * r.range(0.2, 0.5), d / 2 - 0.015], r.range(0.05, 0.2), 10), 0.007, { mat: 'rubber', color: r.next() < 0.4 ? 0x6e2412 : 0x15171a }, 5);
  }
}
