/** The festival over your head and under your feet: roofs where carp swim in the wind, and alleys roofed with parasols, silk and lanterns. */
import { ART } from './art.ts';
import { ring, string } from './common.ts';
import { blue, COBALT, CREAM, dish, GOLD, gold, lantern, machine, pinwheel, PLUM, RED, red } from './festival-parts.ts';
import { blend, hang, lerp, TAU, type Paint, type Shape, type V3 } from './shape.ts';

const PINK = 0xe0786a;
const JADE = 0x1f9a8c;

export function over(s: Shape): void {
  roofs(s);
  alleys(s);
}

/** A windsock in the shape of a carp, its mouth at the origin, streaming toward +x. */
function carp(s: Shape, long: number, color: number): void {
  const r = long * 0.13;
  s.tube(ring(r, 0, 14).map(([a, b]) => [0, b, a] as V3), 0.02, gold, 4);
  s.grid(12, 14, (u, v) => {
    const a = u * TAU;
    const tail = Math.max(0, v - 0.82) / 0.18;
    const k = r * (1 - 0.62 * v ** 1.5) * (1 + tail * 1.1);
    const wave = 0.05 * long * v * Math.sin(v * 7);
    return [v * long, Math.sin(a) * k - v * v * long * 0.16 + wave, Math.cos(a) * k * (1 - tail * 0.92)];
  }, { mat: 'cloth', color: (u, v) => {
    if (v < 0.07) return GOLD;
    const eye = Math.hypot((v - 0.15) * long, Math.abs(Math.cos(u * TAU)) < 0.4 ? 9 : (Math.sin(u * TAU) - 0.35) * r);
    if (eye < r * 0.55) return eye < r * 0.24 ? PLUM : CREAM;
    if (v < 0.24) return color;
    const scale = (Math.floor(v * 22) + Math.floor(u * 12)) % 2;
    return Math.sin(u * TAU) < -0.6 ? CREAM : scale ? color : blend(color, CREAM, 0.55);
  }, sway: (_, v) => 0.05 + v * 0.42 });
}

/** A pole with carp on it, standing on something nobody walks through. */
function pole(s: Shape, at: V3, high: number, fish: readonly number[], turn: number): void {
  s.put(at, [0, turn, 0], 1, () => {
    s.tube([[0, 0, 0], [0, high, 0]], (t) => 0.06 - 0.03 * t, red, 6);
    s.ball([0, high + 0.12, 0], 0.13, gold, 10);
    s.put([0, high - 0.15, 0], [90, 0, 0], 1, () => pinwheel(s, 0.34, GOLD, CREAM));
    fish.forEach((c, i) => s.put([0.1, high - 0.8 - i * 1.15, 0], [0, i * 7 - 6, 0], 1, () => carp(s, 3.3 - i * 0.5, c)));
  });
}

function roofs(s: Shape): void {
  // Carp over every roof, on its corners.
  pole(s, [-14.3, 4.95, 9.7], 5.6, [RED, CREAM, COBALT], -160);
  pole(s, [-14.4, 5.8, -25.6], 6, [COBALT, RED], 175);
  pole(s, [18.3, 6.2, -25.6], 7, [RED, COBALT, CREAM], -20);
  pole(s, [29.6, 6.2, 5.6], 7.4, [CREAM, RED, COBALT, PINK], 190);
  pole(s, [-2.2, 10.4, -20.2], 5.4, [RED, CREAM], -165);
  pole(s, [13.7, 9, -25.7], 6, [COBALT, CREAM], -10);

  // On the boxes that stick out of the roofs.
  s.put([-24.7, 5.7, -3.8], [0, 0, 0], 1, () => {
    s.tube([[0, 0, 0], [0, 2.6, 0]], 0.09, gold, 8);
    s.put([0, 2.6, 0], [38, 120, 0], 1, () => dish(s, 1.9, 0.6, 0x2aa394, RED, 14));
  });
  s.put([-18.9, 5.3, 4.7], [0, 0, 0], 1, () => {
    s.box(-0.5, 0, -0.5, 0.5, 0.58, 0.5, machine(RED), 0.04);
    s.put([0.52, 2.8, 0], [0, 90, 0], 1, () => pinwheel(s, 1.0, COBALT, CREAM));
    s.tube([[0, 0.55, 0], [0, 2.8, 0], [0.5, 2.8, 0]], 0.05, gold, 6);
  });
  s.put([-20.2, 7.4, -21.5], [0, 0, 0], 1, () => {
    s.tube([[0, 0, 0], [0, 2.9, 0]], 0.12, gold, 8);
    s.put([0, 2.9, 0], [30, 130, 0], 1, () => dish(s, 2.6, 0.8, COBALT, RED, 16));
  });
  for (const [x, y, z, c] of [[-26.5, 6.5, -15.2, CREAM], [4, 9.6, -22.5, COBALT], [26, 7.7, -5.5, RED], [24.3, 6.7, 2.2, CREAM]] as const) s.put([x, y, z], [0, 0, 0], 1, () => {
    s.box(-0.6, 0, -0.5, 0.6, 0.75, 0.5, machine(c), 0.05);
    for (let i = 0; i < 5; i++) s.put([-0.45 + i * 0.22, 0.75, 0], [0, 0, 0], 1, () => {
      s.tube([[0, 0, 0], [0.1 * (i - 2), 0.8 + 0.25 * (i % 2), 0]], 0.014, gold, 4);
      s.put([0.1 * (i - 2), 0.85 + 0.25 * (i % 2), 0.02], [0, 110, 0], 1, () => pinwheel(s, 0.24, [RED, COBALT, GOLD][i % 3], CREAM));
    });
  });
  s.put([24.5, 8.6, -22], [0, 0, 0], 1, () => {
    s.tube([[0, 0, 0], [0, 3.1, 0]], 0.13, gold, 8);
    s.put([0, 3.1, 0], [34, -130, 0], 1, () => dish(s, 2.9, 0.9, RED, COBALT, 16));
  });
  // Kites tied to the workshop. Whoever holds the other end has gone home.
  for (const [x, y, z, k, c] of [[21, 12.5, -6, 1.5, RED], [25.5, 15, -12, 1.9, COBALT], [22.5, 16.5, -17.5, 1.4, CREAM], [27.5, 12.8, 0, 1.2, GOLD]] as const) {
    s.tube(hang([x, y - 0.4, z], [26, 7.7, -5.5], 1.2, 12), 0.012, { mat: 'cable', color: 0xd9b878 }, 3);
    s.put([x, y, z], [-24, 200 + x * 3, 8], k, () => {
      s.grid(8, 4, (u, v) => {
        const a = lerp(0.15, 0.85, u) * Math.PI;
        const r = lerp(0.25, 1.25, v);
        return [Math.cos(a) * r, Math.sin(a) * r - 0.6, 0.14 * Math.cos(u * 25)];
      }, { mat: 'paper', color: (u, v) => (v > 0.9 ? GOLD : Math.hypot(u - 0.5, (v - 0.55) * 0.7) < 0.16 ? CREAM : Math.floor(u * 8) % 2 ? c : blend(c, CREAM, 0.4)), sway: 0.08 });
      for (const q of [-0.3, 0, 0.3]) s.grid(1, 7, (u, v) => [q + (u - 0.5) * 0.1 + 0.1 * Math.sin(v * 6 + q * 9), -0.4 - v * 2.2, 0.1 * Math.sin(v * 5)], { mat: 'cloth', color: q ? CREAM : c, sway: (_, v) => 0.05 + v * 0.4 });
    });
  }
  // Low things to land among: cushions and trays of paper flowers.
  for (const [x, y, z] of [[-26, 4.4, 6.5], [-16.4, 4.4, -6.2], [-5.6, 8.4, -10.4], [6, 8.4, -23.4], [20.4, 5.6, -11.6], [27.6, 5.6, -13.4], [-17.2, 5.2, -13.4]]) for (let i = 0; i < 5; i++) s.put([x + 0.55 * Math.cos(i * 2.4) * Math.sqrt(i), y, z + 0.55 * Math.sin(i * 2.4) * Math.sqrt(i)], [0, i * 50, 0], 1, () => {
    if (i % 2) s.lathe([[0.02, 0.01], [0.3, 0.02], [0.36, 0.09], [0.3, 0.17], [0.02, 0.19]], { mat: 'cloth', color: (u, v) => (v > 0.88 ? GOLD : Math.floor(u * 8) % 2 ? RED : PINK) }, { round: 16 });
    else s.lathe([[0.3, 0.01], [0.34, 0.2], [0.31, 0.2], [0.29, 0.06], [0.02, 0.06]], i ? blue : red, { round: 14 });
  });
}

/** An open parasol of paper, its top at the origin. */
function parasol(s: Shape, r: number, a: number, b: number, how: number): void {
  const paint: Paint = { mat: 'paper', color: (u, v) => (v > 0.95 ? GOLD : how === 0 ? (v > 0.55 && v < 0.75 ? b : a) : how === 1 ? (Math.floor(u * 12) % 2 ? a : b) : v > 0.45 ? a : b), sway: 0.03 };
  s.lathe([[0.02, 0], [r * 0.36, -r * 0.08], [r * 0.72, -r * 0.24], [r, -r * 0.42]], paint, { round: 24, ribs: 12, deep: 0.025 });
  s.tube([[0, 0.12, 0], [0, -r * 0.95, 0]], 0.014, gold, 4);
  for (let i = 0; i < 12; i += 2) {
    const t = (i / 12) * TAU;
    s.tube([[0, -r * 0.42, 0], [Math.cos(t) * r * 0.62, -r * 0.23, Math.sin(t) * r * 0.62]], 0.008, gold, 3);
  }
}

function alleys(s: Shape): void {
  // West: a ceiling of parasols. They hang clear of the pipe that people cross on.
  let k = 0;
  for (let z = -25; z < -8.6; z += 1.55) for (const x of [-12.6, -11, -9.4]) {
    k++;
    if (k % 3 === 0 || (Math.abs(z + 18.3) < 1.3 && k % 3 !== 1)) continue;
    const y = 3.95 + 0.4 * Math.sin(k * 2.3) + (Math.abs(z + 18.3) < 1.3 ? -0.35 : x < -12 && z > -23 && z < -20.5 ? 0.9 : 0);
    s.put([x + 0.22 * Math.sin(k * 1.7), y, z + 0.3 * Math.cos(k * 2.9)], [9 * Math.sin(k), k * 40, 9 * Math.cos(k * 1.3)], 1, () => parasol(s, 0.82 + 0.1 * Math.sin(k * 3.1), [RED, CREAM, COBALT, GOLD, PINK, CREAM, JADE][k % 7], [CREAM, RED, GOLD, RED, CREAM, COBALT, CREAM][k % 7], k % 3));
  }
  for (const x of [-12.6, -11, -9.4]) s.tube(hang([x, 4.5, -26], [x, 4.5, -8.4], 0.1, 10), 0.012, { mat: 'cable', color: 0xd9b878 }, 3);
  // East: silk from the dyers, still drying.
  for (let i = 0; i < 9; i++) {
    const z = -24.6 + i * 1.95;
    if (Math.abs(z + 21) < 1.0) continue;
    const y = 5 + 0.5 * Math.sin(i * 2.1);
    s.tube(hang([14, y, z], [18, y + 0.2, z], 0.12, 8), 0.014, { mat: 'cable', color: 0xd9b878 }, 3);
    const [c, d] = ([[RED, PINK], [JADE, CREAM], [COBALT, 0x5a8fd0], [GOLD, RED], [PINK, CREAM], [COBALT, JADE]] as const)[i % 6];
    for (const [x0, w, h] of [i % 2 ? [14.35, 1.5, 1.7 + 0.3 * Math.sin(i)] : [16.1, 1.5, 1.8 + 0.3 * Math.cos(i * 1.7)]] as const) s.grid(8, 8, (u, v) => [x0 + u * w, y - 0.05 - 0.1 * Math.sin((x0 - 14 + u * w) * 0.78) - v * h, z + 0.09 * Math.sin(u * 8 + i) * v], { mat: 'cloth', color: (_, v) => blend(c, d, v * v), sway: (_, v) => v * 0.26 });
  }
  // Behind: lanterns the whole way, and paper cuts across.
  const lamps = (a: V3, b: V3): void => string(s, a, b, 0.7, 1.3, 0x6d2418, (i) => s.put([0, -0.05, 0], [0, i * 40, 0], 1, () => lantern(s, [0.3, 0.22, 0.34][i % 3], [0.44, 0.5, 0.4][i % 3], [RED, CREAM, COBALT, PINK][i % 4], [GOLD, RED, CREAM, CREAM][i % 4])));
  lamps([-29.8, 5.6, -27.4], [-8, 5.8, -28.6]);
  lamps([-8, 5.8, -28.6], [18, 5.6, -27]);
  for (const [x, z0, z1, y, second] of [[-4, -29.9, -26, 5, true], [5.5, -29.9, -26, 5.2, false], [14.5, -29.9, -26.2, 5, true], [-19, -29.9, -26, 5, false]] as const) s.grid(10, 2, (u, v) => {
    const z = lerp(z0, z1, u);
    return [x, y - 0.35 * 4 * u * (1 - u) + (v - 1) * 0.6, z];
  }, { ...ART.at(second ? 'strip2' : 'strip', { mat: 'art', color: RED }, 0, 0.7), sway: (_, v) => 0.03 + (1 - v) * 0.1 });
}
