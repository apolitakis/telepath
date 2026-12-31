/**
 * The festival indoors. Every room has one color, one kind of shape and one thing to remember it by:
 * noodles pouring out of a dish, a press that never stops, a face over the guard post, televisions full of fish,
 * letters flying up the stairs, a knot too big to undo, a horn that listens, and faces that won't look.
 */
import { UP } from '../../content/block.ts';
import { ART } from './art.ts';
import { ring } from './common.ts';
import { banner, blue, COBALT, CREAM, dish, GOLD, gold, lantern, machine, PLUM, RED, red, television } from './festival-parts.ts';
import { add, blend, curve, hang, lerp, TAU, type Paint, type Shape, type V3 } from './shape.ts';

const NOODLE: Paint = { mat: 'paint', color: 0xf0dca6 };
const JADE = 0x1f9a8c;
const COPPER: Paint = { mat: 'metal', color: 0xb05020 };
const HOOD: Paint = { mat: 'lacquer', color: 0xb85a26 };
const rod = (s: Shape, a: V3, b: V3, r = 0.02): void => s.tube([a, b], r, gold, 5);
/** Sheets that hang flat against a wall. The wall faces +z before turning. */
const sheet = (s: Shape, w: number, h: number, paint: Paint, sway = 0.03): void => s.grid(6, 3, (u, v) => [(u - 0.5) * w, (v - 1) * h, 0], { ...paint, sway: (_, v) => (1 - v) * sway });

/** What can be seen from the plaza, through a window or a door. */
export function inside(s: Shape): void {
  noodleBar(s);
  kitchen(s);
  lobby(s);
  stairHall(s);
  upstairs(s);
}

/** Rooms behind closed doors. Nobody has to draw them from the plaza. */
export function deepInside(s: Shape): void {
  breakRoom(s);
  archive(s);
  vault(s);
}

/** A bowl with noodles in it, and chopsticks across. Its foot is at the origin. */
function bowl(s: Shape, r: number, color: number, full = true): void {
  s.lathe([[r * 0.4, 0], [r * 0.42, r * 0.12], [r * 0.8, r * 0.4], [r, r * 0.85], [r * 0.95, r * 0.86], [r * 0.7, r * 0.45], [0.005, r * 0.3]], { mat: 'lacquer', color: (_, v) => (v > 0.55 ? CREAM : v > 0.42 ? GOLD : color) }, { round: 16 });
  if (!full) return;
  s.lathe([[r * 0.88, r * 0.66], [r * 0.5, r * 0.72], [0.004, r * 0.7]], { mat: 'glass', color: 0x8a4a1c }, { round: 14 });
  for (let i = 0; i < 4; i++) s.tube(ring(r * (0.3 + 0.12 * i), 0, 14, i, i + 5).map(([x, y], k) => [x * 0.9, r * (0.74 + 0.06 * Math.sin(k * 1.3 + i)), y] as V3), 0.012, NOODLE, 4);
  for (const x of [0, 0.03]) s.tube([[-r * 1.2, r * 0.9, x], [r * 1.15, r * 0.9, x * 2.4]], 0.007, red, 4);
}

function noodleBar(s: Shape): void {
  const z0 = 0.5;
  // An old dish pours noodles into the pot on the counter, and nobody has seen it stop.
  s.put([-21.5, 2.98, z0], [0, 90, 0], 1, () => s.put([0, 0, 0], [60, 0, 0], 1, () => {
    dish(s, 1.12, 0.42, RED, COBALT, 12, 2);
    s.lathe(Array.from({ length: 6 }, (_, i) => [Math.max(0.01, i * 0.17), (i * 0.17 / 1.12) ** 2 * 0.42 + 0.015] as const), blue, { round: 36, up: true });
    for (let i = 0; i < 20; i++) {
      const a = i * 2.4;
      const r = 0.2 + 0.035 * i;
      s.tube(ring(r, 0, 12, a, a + 2.6).map(([x, y], k) => [x, 0.14 + r * r * 0.34 + 0.05 * Math.sin(k + i), y + 0.12] as V3), 0.028, NOODLE, 4);
    }
  }));
  s.tube(curve([[-21.88, 3.7, z0], [-21.75, 3.4, z0], [-21.55, 3.0, z0]], 4), 0.07, red, 8);
  for (let i = 0; i < 46; i++) {
    const a = (i / 45 - 0.5) * 1.1;
    const lip: V3 = [-20.72 - 0.4 * a * a, 2.32 + 0.55 * a * a, z0 + a];
    const [r, t] = [0.3 * Math.sqrt(s.rng.next()), s.rng.range(0, TAU)];
    const foot: V3 = [-21.25 + Math.cos(t) * r, 1.4, z0 + Math.sin(t) * r];
    s.tube(curve([add(lip, [-0.32, 0.2, 0]), lip, [lerp(lip[0], foot[0], 0.35), 1.95, lerp(lip[2], foot[2], 0.5)], [foot[0] + 0.06, 1.62, foot[2]], foot], 4), 0.017, NOODLE, 4);
  }
  s.put([-21.25, 1.06, z0], [0, 0, 0], 1, () => {
    s.lathe([[0.4, 0], [0.47, 0.06], [0.48, 0.42], [0.52, 0.45], [0.52, 0.49], [0.44, 0.49], [0.43, 0.3], [0.005, 0.3]], COPPER, { round: 24 });
    for (const x of [-1, 1]) s.tube(ring(0.09, 0, 10, 0, Math.PI).map(([a, b]) => [a, 0.36, x * (0.48 + b)] as V3), 0.018, gold, 5);
  });
  // The counter: a thick lacquered board, and a front of folded cloth.
  s.box(-21.92, 1.0, -3.26, -20.78, 1.07, 4.26, red, 0.02);
  s.box(-20.8, 0.99, -3.27, -20.76, 1.08, 4.27, gold, 0.01);
  for (let i = 0; i < 5; i++) s.put([-20.87, 0.98, -2.45 + i * 1.5], [0, 90, 0], 1, () => s.grid(18, 3, (u, v) => [(u - 0.5) * 1.42, (v - 1) * 0.86, 0.03 + 0.022 * Math.sin(u * 50)], { mat: 'cloth', color: (_, v) => (v < 0.12 ? GOLD : i % 2 ? CREAM : JADE), sway: (_, v) => (1 - v) * 0.02 }));
  for (const [z, c] of [[-2.5, COBALT], [-1.05, RED], [2, COBALT], [3.5, RED]] as const) s.put([-21.1, 1.07, z], [0, z * 40, 0], 1, () => bowl(s, 0.17, c));
  for (const z of [-2.5, -1, 0.5, 2, 3.5]) s.put([-20.25, 0.6, z], [0, 0, 0], 1, () => s.lathe([[0.02, 0], [0.24, 0.01], [0.27, 0.05], [0.24, 0.1], [0.02, 0.12]], { mat: 'cloth', color: (_, v) => (v > 0.9 ? GOLD : RED) }, { round: 14 }));
  // What there is to eat, on slips over the hatch.
  s.put([-21.82, 4.02, -5], [0, 90, 0], 1, () => sheet(s, 3.4, 1.35, ART.at('menu', { mat: 'art', color: CREAM })));
  s.put([-21.82, 4.02, 6.1], [0, 90, 0], 1, () => sheet(s, 3.4, 1.35, ART.at('menu', { mat: 'art', color: CREAM })));
  // Curtains in the way in and over the window.
  s.put([-14.15, 3.02, -1.7], [0, 90, 0], 1, () => sheet(s, 4.5, 0.56, ART.at('noren', { mat: 'art', color: COBALT }), 0.09));
  rod(s, [-14.15, 3.02, -4], [-14.15, 3.02, 0.6], 0.03);
  // Fresh noodles dry on rods under the ceiling.
  for (const [x, za, zb] of [[-19.3, -7.2, -1.6], [-19.3, 2.2, 9.2], [-16.2, -7.2, -2.4], [-16.2, 3.4, 9.2]]) {
    rod(s, [x, 3.72, za], [x, 3.72, zb], 0.025);
    for (const z of [za + 0.3, zb - 0.3]) rod(s, [x, 3.72, z], [x, 4.1, z], 0.012);
    const n = Math.floor((zb - za - 0.8) / 0.075);
    for (let i = 0; i < n; i++) {
      if (i % 23 > 17) continue;
      const z = za + 0.45 + i * 0.075;
      const long = 0.85 + 0.12 * Math.sin(i * 1.7) + 0.1 * Math.sin(i * 0.21);
      s.tube([[x - 0.1, 3.72 - long, z], [x - 0.07, 3.6, z], [x, 3.755, z], [x + 0.07, 3.6, z], [x + 0.1, 3.72 - long * 0.97, z]], 0.011, NOODLE, 3);
    }
  }
  for (const [x, y, z, c] of [[-17.5, 0.74, -6.1, RED], [-17.9, 0.74, 7.2, COBALT], [-17.1, 0.74, 6.95, RED], [-16.6, 0.74, 3.0, COBALT]] as const) s.put([x, y, z], [0, z * 33, 0], 1, () => bowl(s, 0.18, c));
  for (const [x, z, k] of [[-17.5, -6.1, 0], [-17.5, 7.1, 1], [-17.6, 1, 2]] as const) s.put([x, 3.4, z], [0, 0, 0], 1, () => {
    rod(s, [0, 0, 0], [0, 0.7, 0], 0.01);
    lantern(s, 0.36, 0.42, [RED, CREAM, RED][k], [CREAM, RED, GOLD][k]);
  });
  s.put([-21.7, 3.3, 9.3], [0, 135, 0], 1, () => television(s, 0.9, { mat: 'lacquer', color: RED }, 0x1b4a5c));
}

function kitchen(s: Shape): void {
  // The press: keys go in at the top, noodles come out at the bottom.
  s.put([-26.1, 0.92, 2.6], [0, 0, 0], 1, () => {
    s.lathe([[0.02, 0.42], [0.6, 0.42], [0.66, 0.36], [0.64, 0.06], [0.7, 0]], { mat: 'lacquer', color: RED }, { round: 24 });
    s.lathe([[0.44, 0.42], [0.46, 0.5], [0.3, 0.62], [0.42, 1.2], [0.7, 1.55], [0.66, 1.56], [0.3, 1.1], [0.02, 1.05]], COPPER, { round: 24, fine: 2 });
    s.tube(ring(0.62, 0, 26).map(([x, y]) => [0.5, 0.98 + y, x] as V3), 0.035, gold, 6);
    for (let i = 0; i < 3; i++) s.tube([[0.5, 0.98 + Math.sin(i * 2.09) * 0.62, Math.cos(i * 2.09) * 0.62], [0.5, 0.98, 0]], 0.022, gold, 5);
    s.tube([[0.2, 0.98, 0], [0.56, 0.98, 0]], 0.05, gold, 6);
    for (let i = 0; i < 34; i++) s.box(-0.28 + (i % 6) * 0.1, 1.42 + 0.06 * (i % 4), -0.3 + Math.floor(i / 6) * 0.1, -0.2 + (i % 6) * 0.1, 1.5 + 0.06 * (i % 4), -0.22 + Math.floor(i / 6) * 0.1, { mat: 'paint', color: [CREAM, CREAM, COBALT, RED][i % 4] }, 0.015);
  });
  // Dishes make good pans.
  for (const [z, k] of [[-3.1, 0], [-1.6, 1], [0.2, 0]] as const) s.put([-26.1, 0.94, z], [0, 0, 0], 1, () => {
    s.lathe([[0.02, 0], [0.3, 0.04], [0.52, 0.18], [0.6, 0.32], [0.57, 0.33], [0.48, 0.2], [0.02, 0.08]], k ? COPPER : { mat: 'metal', color: 0x8d8a86 }, { round: 22 });
    s.tube([[0.55, 0.3, 0], [0.75, 0.42, 0]], 0.03, red, 5);
    for (let i = 0; i < 7; i++) s.tube(ring(0.1 + 0.05 * i, 0, 12, i * 2, i * 2 + 4.6).map(([x, y], q) => [x, 0.14 + 0.05 * Math.sin(q + i), y] as V3), 0.018, k ? NOODLE : { mat: 'leaf', color: 0x2f8a4c }, 4);
  });
  // A copper hood as long as the stoves.
  s.grid(14, 4, (u, v) => [-25.4 - 0.7 * v, 2.43 + v * 1.57, lerp(-4.2, 5.2, u)], HOOD, () => [-27, 1, 0.5]);
  for (const z of [-4.3, 5.3]) s.grid(1, 3, (u, v) => [lerp(-27.8, -25.4 - 0.75 * v, u), 2.35 + v * 1.7, z], HOOD, () => [-27, 1, 0.5]);
  for (let z = -4.3; z <= 5.31; z += 1.6) s.tube(Array.from({ length: 4 }, (_, i) => [-25.38 - 0.75 * (i / 3), 2.35 + (i / 3) * 1.7, z] as V3), 0.03, gold, 5);
  s.box(-25.46, 2.28, -4.35, -25.32, 2.4, 5.35, gold, 0.02);
  // Things on hooks.
  for (let i = 0; i < 11; i++) s.put([-25.3, 2.3, -3.9 + i * 0.86], [0, 90, 0], 1, () => {
    if (i % 3 === 0) {
      s.tube([[0, 0, 0], [0, -0.42, 0]], 0.012, gold, 4);
      s.lathe([[0.01, -0.56], [0.09, -0.52], [0.11, -0.44], [0.1, -0.44], [0.01, -0.53]], COPPER, { round: 10 });
    } else if (i % 3 === 1) for (let j = 0; j < 12; j++) s.ball([0.05 * Math.sin(j * 2.4), -0.08 - j * 0.04, 0.05 * Math.cos(j * 2.4)], 0.035, { mat: 'lacquer', color: RED }, 5);
    else for (let j = 0; j < 6; j++) s.ball([0.05 * Math.sin(j * 2.4), -0.1 - j * 0.07, 0.04 * Math.cos(j * 2.4)], 0.055, { mat: 'paint', color: CREAM }, 6);
  });
  for (let i = 0; i < 6; i++) s.put([-25.0 + i * 0.36, 2.0, 7.3], [0, 0, 0], 1 + 0.15 * (i % 2), () => s.lathe([[0.02, 0], [0.11, 0.01], [0.14, 0.12], [0.12, 0.24], [0.07, 0.3], [0.08, 0.33], [0.02, 0.34]], { mat: 'lacquer', color: [COBALT, CREAM, JADE, RED][i % 4] }, { round: 12 }));
}

function lobby(s: Shape): void {
  // The face over the guard post. It was carved to frighten callers.
  s.put([-1.2, 2.06, -15.87], [0, 0, 0], 1, () => {
    const at = (x: number, y: number, lift = 0): V3 => [x, y, 0.17 * Math.sqrt(Math.max(0, 1 - (x / 1.18) ** 2 - (y / 1.72) ** 4)) + 0.01 + lift];
    s.grid(20, 20, (u, v) => {
      const y = (v * 2 - 1) * 1.68;
      const w = 1.14 * Math.sqrt(Math.max(0, 1 - Math.abs(y / 1.7) ** 2.8)) * (0.86 + 0.1 * (y / 1.7));
      return at((u * 2 - 1) * w, y);
    }, { mat: 'lacquer', color: 0xf0e2c6 }, () => [0, 0, -4]);
    const flat = (outline: readonly (readonly [number, number])[], color: number, lift: number): void => {
      const mid = outline.reduce((m, p) => [m[0] + p[0] / outline.length, m[1] + p[1] / outline.length], [0, 0]);
      s.grid(outline.length, 3, (u, v) => {
        const p = outline[Math.round(u * outline.length) % outline.length];
        return at(lerp(mid[0], p[0], v), lerp(mid[1], p[1], v), lift);
      }, { mat: 'lacquer', color }, () => [mid[0], mid[1], -4]);
    };
    const oval = (x: number, y: number, a: number, b: number, n = 24): [number, number][] => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * TAU) * a, y + Math.sin((i / n) * TAU) * b]);
    for (const m of [-1, 1]) {
      flat(oval(m * 0.47, 0.28, 0.36, 0.4), RED, 0.004);
      flat(oval(m * 0.47, 0.26, 0.27, 0.24), PLUM, 0.01);
      s.put(at(m * 0.47, 0.26, 0.02), [90, 0, 0], 1, () => s.lathe([[0.005, 0.12], [0.1, 0.1], [0.12, 0.05], [0.15, 0.04], [0.17, -0.02]], { mat: 'lacquer', color: (_, v) => (v < 0.42 ? 0x3a1030 : GOLD) }, { round: 20 }));
      flat(oval(m * 0.62, -0.5, 0.2, 0.2), RED, 0.004);
      s.tube(ring(0.27, 0, 18, 0.3, TAU + 0.3).map(([a, b]) => at(m * 0.62 + a, -0.5 + b, 0.015) as V3), 0.02, gold, 5);
      // Brows like the arcs of the old sign for being connected.
      for (const [r, k] of [[0.52, 0.045], [0.68, 0.035], [0.84, 0.025]]) s.tube(ring(r, 0, 16, 0.55, Math.PI - 0.55).map(([a, b]) => at(m * 0.47 + a * 0.86, 0.26 + b * 1.12, 0.02) as V3), k, r === 0.68 ? { mat: 'lacquer', color: COBALT } : gold, 6);
    }
    s.tube(curve([at(0, 0.3, 0), at(0, 0, 0.01), at(0, -0.3, 0.02), at(0, -0.4, 0)], 5), (t) => 0.04 + 0.04 * t, { mat: 'lacquer', color: 0xf0e2c6 }, 8);
    flat(oval(0, -0.98, 0.42, 0.2), RED, 0.006);
    flat(oval(0, -0.98, 0.33, 0.11), PLUM, 0.012);
    for (let i = 0; i < 6; i++) s.box(-0.27 + i * 0.092, -0.95, 0.13, -0.195 + i * 0.092, -0.87, 0.18, { mat: 'paint', color: i === 4 ? GOLD : CREAM }, 0.012);
  });
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * TAU;
    const [x, y] = [Math.cos(a) * 1.16, Math.sin(a) * 1.66];
    if (y < -0.9) continue;
    s.grid(1, 3, (u, v) => [-1.2 + x * (0.86 + v * 0.42) + (u - 0.5) * 0.2 * -Math.sin(a), Math.min(3.86, 2.06 + y * (0.86 + v * 0.42) + (u - 0.5) * 0.2 * Math.cos(a)), -15.84 + 0.05 * v + 0.03 * Math.sin(i * 2)], { mat: 'paper', color: [GOLD, CREAM, COBALT][i % 3], sway: (_, v) => v * 0.03 });
  }
  // The old net, as a sea chart.
  s.put([-7.66, 3.45, -12], [0, 90, 0], 1, () => {
    s.grid(8, 3, (u, v) => [(u - 0.5) * 6.6, (v - 1) * 2.62, 0.02], ART.at('cables', { mat: 'art', color: 0x2a5a9c }));
    for (const y of [0.06, -2.7]) s.box(-3.4, y - 0.05, -0.02, 3.4, y + 0.05, 0.07, gold, 0.02);
    for (const x of [-3.38, 3.38]) s.box(x - 0.05, -2.7, -0.02, x + 0.05, 0.06, 0.07, gold, 0.02);
  });
  // Screens the guards still sit behind.
  for (const [x, z, t, c] of [[-1.2, -12.9, 100, CREAM], [-1.2, -12.05, 84, COBALT], [-1.2, -11.2, 72, CREAM]] as const) s.put([x, 1.4, z], [0, t, 0], 1, () => television(s, 0.68, { mat: 'lacquer', color: c }, 0x1b4a5c));
  s.box(-1.68, 1.08, -13.48, -0.72, 1.15, -10.32, red, 0.02);
  s.box(-0.88, 1.08, -11.28, 0.68, 1.15, -10.32, red, 0.02);
  s.put([0.25, 1.15, -10.8], [0, 0, 0], 1, () => {
    s.lathe([[0.16, 0], [0.14, 0.04], [0.03, 0.06], [0.02, 0.12], [0.13, 0.15], [0.15, 0.24], [0.13, 0.24], [0.01, 0.17]], gold, { round: 14 });
    for (let i = 0; i < 5; i++) s.tube([[0.03 * Math.cos(i * 1.3), 0.2, 0.03 * Math.sin(i * 1.3)], [0.05 * Math.cos(i * 1.3), 0.44, 0.05 * Math.sin(i * 1.3)]], 0.006, red, 3);
  });
  // A round gate around the way to the stairs.
  s.tube(ring(1.62, 0, 40, -0.62, Math.PI + 0.62).map(([x, y]) => [2.2 + x, 1.95 + y, -15.84] as V3), 0.1, gold, 8);
  s.tube(ring(1.84, 0, 40, -0.52, Math.PI + 0.52).map(([x, y]) => [2.2 + x, 1.95 + y, -15.85] as V3), 0.055, red, 6);
  // Pillars in silk, lanterns in bunches.
  for (const [x, z] of [[-5.4, -14.4], [5, -14.6]]) {
    for (const y of [0.12, 1.2, 1.32, 3.1, 3.76]) s.box(x - 0.34, y, z - 0.34, x + 0.34, y + 0.07, z + 0.34, gold, 0.015);
    s.box(x - 0.32, 1.39, z - 0.32, x + 0.32, 3.1, z + 0.32, blue, 0.05);
  }
  for (const [x, z] of [[-6.4, -9.4], [5.6, -10], [12.8, -14.9], [7.4, -11.6]]) for (let i = 0; i < 4; i++) s.put([x + 0.42 * Math.cos(i * 1.9), 3.5 - 0.2 * i, z + 0.42 * Math.sin(i * 1.9)], [0, i * 50, 0], 1, () => {
    rod(s, [0, 0, 0], [0, 0.4 + 0.2 * i, 0], 0.008);
    lantern(s, 0.17 + 0.03 * (i % 3), 0.26, [RED, CREAM, COBALT, CREAM][i], [GOLD, RED, CREAM, COBALT][i]);
  });
  for (const x of [7.6, 10.8]) for (const k of [-0.7, 0, 0.7]) s.put([x + k, 0.45, -14.1], [0, k * 9, 0], 1, () => cushion(s, 0.32, k ? COBALT : CREAM));
}

/** A square cushion with a button. */
function cushion(s: Shape, r: number, color: number): void {
  for (const side of [1, -1]) s.grid(6, 6, (u, v) => {
    const [x, y] = [u * 2 - 1, v * 2 - 1];
    return [x * r * (1 - 0.1 * y * y), 0.07 + side * 0.07 * (Math.max(0, 1 - x ** 4) * Math.max(0, 1 - y ** 4)) ** 0.5 * (1 - 0.6 * Math.exp(-(x * x + y * y) * 12)), y * r * (1 - 0.1 * x * x)];
  }, { mat: 'cloth', color: (u, v) => (Math.abs(u - 0.5) + Math.abs(v - 0.5) < 0.12 ? GOLD : color) }, () => [0, 0.07, 0]);
}

/** A television with its tube taken out and fish put in. It looks toward +z. */
function tank(s: Shape, w: number, color: number): void {
  const h = w * 0.82;
  const body: Paint = { mat: 'lacquer', color };
  s.box(-w / 2, -h / 2, -w * 0.3, w / 2, -h * 0.36, w * 0.2, body, 0.02);
  s.box(-w / 2, h * 0.36, -w * 0.3, w / 2, h / 2, w * 0.2, body, 0.02);
  for (const x of [-1, 1]) s.box(x > 0 ? w * 0.4 : -w / 2, -h * 0.37, -w * 0.3, x > 0 ? w / 2 : -w * 0.4, h * 0.37, w * 0.2, body, 0.02);
  s.grid(3, 4, (u, v) => [(u - 0.5) * w * 0.84, (v - 0.5) * h * 0.76, -w * 0.27], { mat: 'paint', color: (_, v) => blend(0x0e5a78, 0x5fd0cc, v) });
  s.tube([[-w * 0.4, -h * 0.36, w * 0.2], [w * 0.4, -h * 0.36, w * 0.2], [w * 0.4, h * 0.36, w * 0.2], [-w * 0.4, h * 0.36, w * 0.2], [-w * 0.4, -h * 0.36, w * 0.2]], 0.014, gold, 4);
  for (let i = 0; i < 4; i++) {
    const x = s.rng.range(-0.34, 0.34) * w;
    s.grid(1, 5, (u, v) => [x + (u - 0.5) * 0.05 * w * (1 - v) + 0.03 * w * Math.sin(v * 5 + i), -h * 0.36 + v * h * s.rng.range(0.42, 0.46), -w * 0.2 + i * 0.03], { mat: 'cloth', color: i % 2 ? 0x2f9a5c : 0x1f7a5e, sway: (_, v) => v * 0.05 });
  }
  for (let i = 0; i < 3; i++) s.put([s.rng.range(-0.2, 0.2) * w, (i - 1) * h * 0.2, w * (0.1 - i * 0.1)], [0, i % 2 ? 14 : 194, 0], w * 0.4, () => koi(s, i));
}

/** A paper carp, one unit long, swimming toward +x. */
function koi(s: Shape, which: number): void {
  const at = (u: number, v: number): V3 => {
    const x = 0.5 - u;
    const r = 0.17 * Math.sin(Math.PI * Math.min(1, u * 1.12) ** 0.7) + (u > 0.86 ? (u - 0.86) * 1.5 : 0) + 0.006;
    return [x, Math.sin(v * TAU) * r, Math.cos(v * TAU) * r * (u > 0.86 ? 0.08 : 0.6) + 0.06 * Math.sin(u * 5)];
  };
  const [a, b] = ([[RED, CREAM], [CREAM, RED], [GOLD, CREAM]] as const)[which % 3];
  s.grid(9, 8, at, { mat: 'cloth', color: (u, v) => (Math.sin(u * 13 + which) + Math.cos(v * TAU + u * 4) > 0.5 ? a : b), sway: (u) => 0.02 + u * 0.05 });
}

function breakRoom(s: Shape): void {
  // Televisions full of fish. It is still the best thing on.
  for (const [y, z, w, c, t] of [[1.36, -17.75, 1.02, RED, 4], [1.42, -18.95, 1.14, CREAM, -3], [1.33, -20.15, 0.94, COBALT, 3], [1.42, -21.3, 1.12, CREAM, -4], [1.36, -22.5, 1.0, RED, 2], [2.18, -18.3, 0.9, COBALT, -6], [2.2, -19.55, 0.98, RED, 5], [2.15, -20.75, 0.88, CREAM, -2], [2.2, -21.9, 0.96, COBALT, 6], [2.92, -19.0, 0.8, CREAM, 6], [2.92, -20.15, 0.84, RED, -5], [2.92, -21.3, 0.78, CREAM, 4]] as const) {
    s.put([-7.28, y, z], [0, 90 + t, 0], 1, () => tank(s, w, c));
  }
  s.box(-7.66, 0.9, -24.05, -6.94, 0.97, -16.95, red, 0.02);
  // The table: tiles made of old keys, tea, and cushions around it.
  s.box(-6.88, 0.72, -20.68, -4.92, 0.79, -19.32, red, 0.03);
  s.box(-6.7, 0.785, -20.5, -5.1, 0.8, -19.5, { mat: 'cloth', color: JADE }, 0.005);
  for (let i = 0; i < 44; i++) {
    const [side, k] = [i % 4, Math.floor(i / 4)];
    const [x, z] = side < 2 ? [-6.45 + k * 0.11, side ? -20.35 : -19.65] : [side === 2 ? -6.55 : -5.25, -20.3 + k * 0.058];
    s.box(x, 0.8, z, x + (side < 2 ? 0.09 : 0.06), 0.9, z + (side < 2 ? 0.06 : 0.05), { mat: 'paint', color: i % 9 === 4 ? RED : CREAM }, 0.012);
  }
  for (const [x, z, t, c] of [[-7.0 + 0.55, -21.35, 8, COBALT], [-5.4, -21.4, -10, GOLD], [-5.9, -18.65, 5, COBALT], [-4.35, -20, 0, GOLD], [-2.2, -24.7, 30, RED], [-2.9, -25.1, 60, COBALT], [-1.75, -23.9, 12, GOLD]] as const) s.put([x, 0.03, z], [0, t, 0], 1, () => cushion(s, 0.36, c));
  s.put([-5.9, 3.25, -20], [0, 0, 0], 1, () => {
    rod(s, [0, 0, 0], [0, 0.65, 0], 0.012);
    s.put([0, 0, 0], [180, 0, 0], 1, () => dish(s, 0.95, 0.3, 0xe8903c, RED, 12));
  });
  // Paper cuts along the ceiling.
  for (const [x, z, t] of [[-4.4, -16.2, 180], [-4.4, -25.6, 0]] as const) s.put([x, 3.72, z], [0, t, 0], 1, () => s.grid(12, 2, (u, v) => [(u - 0.5) * 5.6, (v - 1) * 0.62, 0], { ...ART.at(t ? 'strip' : 'strip2', { mat: 'art', color: CREAM }), sway: (_, v) => (1 - v) * 0.04 }));
  s.put([-1.2, 3.72, -19.8], [0, -90, 0], 1, () => s.grid(12, 2, (u, v) => [(u - 0.5) * 6.4, (v - 1) * 0.66, 0], { ...ART.at('strip', { mat: 'art', color: RED }), sway: (_, v) => (1 - v) * 0.04 }));
}

function stairHall(s: Shape): void {
  // Letters nobody could send any more, folded into birds.
  const n = 150;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const a = t * TAU * 3.6;
    const r = 0.5 + 0.55 * Math.sin(t * Math.PI) + 0.14 * Math.sin(i * 2.1);
    const p: V3 = [2.4 + Math.cos(a) * r, 2.35 + t * 5.3 + 0.16 * Math.sin(i * 3.3), -20.9 + Math.sin(a) * r * 1.35];
    const c = i % 11 === 3 ? RED : i % 17 === 5 ? GOLD : [0xf3e8cf, 0xe9dcbc, 0xf6efe0][i % 3];
    s.put(p, [-14 + 9 * Math.sin(i), (-a * 180) / Math.PI + 180 + 16 * Math.sin(i * 1.7), 14 * Math.sin(i * 0.9)], 0.2 + 0.07 * Math.sin(i * 1.3), () => bird(s, c, 0.35 + 0.5 * Math.sin(i * 2.7)));
  }
  s.tube(ring(1.5, 0, 36).map(([x, y]) => [2.4 + x * 0.72, 7.85, -20.9 + y] as V3), 0.03, gold, 5);
  for (const [x, z] of [[0.05, -25.62], [2.4, -25.62], [4.8, -25.62]] as const) s.put([x, 7.9, z], [0, 0, 0], 1, () => banner(s, 1.05, x === 2.4 ? 4.6 : 3.3, x === 2.4));
  // Under the stairs, where letters wait to be folded.
  for (const [y, z, c] of [[2.15, -21, CREAM], [2.75, -18.7, RED]] as const) s.put([4.7, y + 0.23, z], [0, 0, 0], 1, () => {
    rod(s, [0, 0, 0], [0, 0.4, 0], 0.008);
    lantern(s, 0.2, 0.3, c, c === RED ? CREAM : RED);
  });
  for (let i = 0; i < 26; i++) s.put([4.75 + 0.75 * Math.sin(i * 2.4) * Math.sqrt(i / 26), 0.03 + 0.012 * (i % 6), -20.3 + 1.3 * Math.cos(i * 2.4) * Math.sqrt(i / 26)], [0, i * 47, 0], 1, () => s.box(-0.13, 0, -0.18, 0.13, 0.01, 0.18, { mat: 'paper', color: [CREAM, 0xf6efe0, 0xe6d3a8][i % 3] }, 0.003));
  for (const [x, z, c] of [[4.2, -19.2, GOLD], [5.3, -21.2, RED]] as const) s.put([x, 0.03, z], [0, z * 30, 0], 1, () => cushion(s, 0.34, c));
  // Rails rubbed bright by hands.
  s.tube([[-0.94, 5.22, -25.6], [-0.94, 5.22, -17.46], [3.4, 5.22, -17.46]], 0.045, gold, 6);
  s.tube([[5.94, 5.22, -25.6], [5.94, 5.22, -17.4]], 0.045, gold, 6);
}

/** A folded bird about two units across, flying toward +z. */
function bird(s: Shape, color: number, flap: number): void {
  const paint: Paint = { mat: 'paper', color, sway: 0.03 };
  for (const x of [-1, 1]) s.grid(1, 2, (u, v) => [x * v * 0.95, v * flap * 0.7, (u - 0.5) * 0.75 * (1 - v * 0.85) - v * 0.22], paint);
  s.grid(1, 2, (u, v) => [0, (u - 0.5) * 0.26 * (1 - Math.abs(v * 2 - 1)) + 0.36 * (v - 0.4) ** 2 * 2.4, (v - 0.45) * 1.5], paint);
}

function archive(s: Shape): void {
  // Since the net died, whatever has to be remembered is tied into cords.
  const cords = (from: V3, to: V3, count: number, long: number): void => {
    s.tube([from, to], 0.035, { mat: 'wood', color: 0x7c3a1c }, 6);
    for (let i = 0; i < count; i++) {
      const p = add(from, [(to[0] - from[0]) * ((i + 0.5) / count), 0, (to[2] - from[2]) * ((i + 0.5) / count)]);
      const h = long * (0.62 + 0.38 * Math.abs(Math.sin(i * 0.37 + from[0]))) * s.rng.range(0.85, 1);
      const c = [RED, RED, 0xe0703a, COBALT, JADE, GOLD, 0x7c1c12][s.rng.int(7)];
      const cord: Paint = { mat: 'cable', color: c };
      const lean = s.rng.range(-0.03, 0.03);
      s.tube([p, add(p, [lean, -h * 0.5, lean]), add(p, [lean * 0.4, -h, 0])], 0.011, cord, 4);
      for (let k = 0; k < 4; k++) if (s.rng.next() < 0.75) s.ball(add(p, [lean * 0.8, -h * (0.22 + 0.24 * k + 0.06 * s.rng.next()), lean * 0.5]), s.rng.range(0.024, 0.042), cord, 5);
    }
  };
  cords([6.2, 3.45, -25.5], [6.2, 3.45, -16.4], 74, 2.5);
  cords([6.5, 3.45, -16.2], [8.8, 3.45, -16.2], 20, 2.2);
  cords([10.5, 3.45, -16.2], [13.5, 3.45, -16.2], 24, 1.9);
  for (const z of [-23.5, -22.9, -21.1, -20.5]) cords([8.1, 2.16, z], [11.9, 2.16, z], 30, 1.5);
  s.put([12.3, 3.78, -17.1], [0, 0, 0], 1, () => lantern(s, 0.18, 0.26, CREAM, RED));
  // One knot nobody has managed to undo.
  s.tube([[10, 3.9, -19.4], [10, 3.55, -19.4]], 0.05, gold, 6);
  for (const [k, c, r] of [[0, 0xd8381c, 0.1], [0.42, 0xe8743a, 0.07]] as const) s.tube(Array.from({ length: 141 }, (_, i) => {
    const a = (i / 140) * TAU;
    const q = 0.5 + 0.2 * Math.cos(7 * a + k * 9);
    return [10 + Math.cos(4 * a + k) * q * 1.15, 2.98 + Math.sin(7 * a + k * 9) * 0.36 + 0.24 * Math.sin(4 * a), -19.4 + Math.sin(4 * a + k) * q * 1.15] as V3;
  }), r, { mat: 'cloth', color: c }, 7);
  for (let i = 0; i < 9; i++) s.box(8.2 + i * 0.42, 2.2, -23.4, 8.54 + i * 0.42, 2.36 + 0.1 * (i % 3), -23.02, { mat: 'lacquer', color: [RED, CREAM, COBALT][i % 3] }, 0.02);
}

/** A horn like the ones that once played music. The small end is at the origin, and it opens toward +y. */
function horn(s: Shape, r: number, long: number, color: number, fine = 1): void {
  const profile = Array.from({ length: 11 }, (_, i) => [r * (0.05 + 0.95 * (i / 10) ** 3), long * (1 - (1 - i / 10) ** 1.25)] as const);
  s.lathe(profile, { mat: 'lacquer', color: (u, v) => (v > 0.95 ? GOLD : (u * 9) % 1 < 0.08 ? GOLD : v < 0.3 ? GOLD : color) }, { round: 27 * fine, ribs: 9, deep: 0.045 });
  s.lathe(profile.map(([q, y]) => [q * 0.985, y + 0.01] as const), { mat: 'lacquer', color: (u, v) => (v < 0.4 ? PLUM : (u * 9) % 1 < 0.08 ? GOLD : blend(color, CREAM, color === CREAM ? 0 : 0.3 * v)) }, { round: 27 * fine, ribs: 9, deep: 0.045, up: true });
}

function upstairs(s: Shape): void {
  // The horn that listens to the plaza. The desk under it has been bent for years.
  const foot: V3 = [-6, UP + 0.76, -22];
  s.put(foot, [0, 20, 0], 1, () => {
    s.box(-0.42, 0, -0.36, 0.42, 0.24, 0.36, machine(CREAM), 0.03);
    s.lathe([[0.34, 0.24], [0.34, 0.28], [0.02, 0.29]], { mat: 'lacquer', color: PLUM }, { round: 20 });
  });
  s.tube(curve([add(foot, [0, 0.26, 0]), add(foot, [-0.2, 1.0, -0.1]), add(foot, [-0.1, 1.75, 0]), add(foot, [0.35, 2.05, 0.6])], 7), (t) => 0.045 + 0.05 * t, gold, 9);
  s.put(add(foot, [0.3, 2.03, 0.5]), [82, 32, 0], 1, () => horn(s, 0.98, 1.9, RED, 2));
  s.tube([[-5, 8.1, -20.6], [-5, 7.35, -20.6]], 0.02, gold, 4);
  // Smaller ones on the desks and along the walls, each on its own line.
  for (const [x, z, c, t] of [[-6, -13, COBALT, 30], [-2.6, -11.4, RED, -20], [1.6, -13.4, CREAM, 10]] as const) s.put([x, UP + 0.76, z], [0, t, 0], 1, () => {
    s.box(-0.62, 0, -0.2, -0.12, 0.14, 0.2, { mat: 'lacquer', color: c }, 0.03);
    s.tube(curve([[-0.37, 0.14, 0], [-0.37, 0.3, -0.05], [-0.3, 0.38, 0.05]], 5), 0.018, gold, 6);
    s.put([-0.3, 0.36, 0.02], [64, 30, 0], 1, () => horn(s, 0.19, 0.4, c));
    for (let i = 0; i < 3; i++) s.box(0.12, 0.002 + i * 0.03, -0.24 + i * 0.02, 0.56, 0.03 + i * 0.03, 0.12 + i * 0.02, { mat: 'paper', color: i === 2 ? CREAM : 0xe6d3a8 }, 0.004);
    s.tube(hang([-0.5, 0.05, -0.2], [-0.5, 3.1, -0.2], -0.01, 4), 0.012, { mat: 'cable', color: RED }, 4);
  });
  for (let i = 0; i < 7; i++) s.put([-7.68, UP + 2.45 + 0.35 * (i % 2), -25 + i * 0.86], [90, 90, 0], 1, () => horn(s, 0.36, 0.55, [RED, CREAM, COBALT][i % 3]));
  for (let i = 0; i < 5; i++) s.put([7.4 + i * 1.25, UP + 2.95 + 0.3 * (i % 2), -16.72], [90, 180, 0], 1, () => horn(s, 0.4, 0.6, [CREAM, RED, COBALT][i % 3]));
  // Fans that open under the ceiling.
  for (const [x, z, c] of [[-4.4, -10.2, RED], [1.8, -10.2, COBALT], [-5.2, -16.4, COBALT], [9.6, -19.4, RED]] as const) s.put([x, 7.55, z], [0, 0, 0], 1, () => {
    rod(s, [0, 0, 0], [0, 0.5, 0], 0.014);
    s.lathe([[0.03, 0.12], [0.7, 0.06], [1.05, -0.12]], { mat: 'paper', color: (u, v) => (v > 0.94 ? GOLD : Math.floor(u * 40) % 2 ? c : CREAM) }, { round: 80, ribs: 20, deep: 0.03 });
  });
  s.put([9.6, 7.9, -25.62], [0, 0, 0], 1, () => s.grid(12, 2, (u, v) => [(u - 0.5) * 7.4, (v - 1) * 0.8, 0], { ...ART.at('strip2', { mat: 'art', color: CREAM }), sway: (_, v) => (1 - v) * 0.03 }));
}

function vault(s: Shape): void {
  const [x, z] = [10.2, -12.6];
  // The stand is a lotus on a drum, and what it holds is somebody else's.
  s.put([x, UP, z], [0, 0, 0], 1, () => {
    s.lathe([[1.1, 0], [1.1, 0.07], [0.98, 0.09], [0.98, 0.18], [0.87, 0.24], [0.862, 0.78], [0.875, 0.82], [0.875, 0.93], [0.86, 0.965], [0.02, 0.965]], { mat: 'lacquer', color: (_, v) => (v < 0.3 || v > 0.62 ? GOLD : 0x17399a) }, { round: 48 });
    for (const [r, y] of [[0.99, 0.13], [0.84, 0.86]]) s.tube(ring(r, 0, 48).map(([a, b]) => [a, y, b] as V3), 0.028, gold, 6);
    // Closed eyes in gold, all the way around.
    for (let i = 0; i < 12; i++) s.put([0, 0.52, 0], [0, i * 30, 0], 1, () => {
      s.tube(ring(0.13, 0, 10, Math.PI * 1.12, Math.PI * 1.88).map(([a, b]) => [a * 1.25, b * 0.8 + 0.06, 0.872 - a * a * 0.9] as V3), 0.013, gold, 5);
      for (const a of [-0.1, -0.035, 0.035, 0.1]) s.tube([[a, -0.04 + a * a * 2, 0.875], [a * 1.5, -0.1 + a * a * 3, 0.872]], 0.008, gold, 3);
    });
    for (const [count, r0, r1, h, off, c] of [[16, 0.42, 0.76, 0.06, 0, 0xd8472a], [12, 0.3, 0.68, 0.17, 0.13, 0xe0603a], [8, 0.18, 0.4, 0.2, 0.3, CREAM]] as const) for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + off;
      const wide = (TAU / count) * r1 * 0.62;
      s.put([0, 0.965, 0], [0, (-a * 180) / Math.PI, 0], 1, () => s.grid(4, 6, (u, v) => {
        const k = u * 2 - 1;
        const w = wide * Math.sin(Math.PI * (0.16 + 0.84 * v) ** 1.1);
        return [lerp(r0, r1, v), 0.01 + h * v * v + 0.05 * k * k * (1 - v), k * w];
      }, { mat: 'lacquer', color: (u, v) => (v > 0.86 || Math.abs(u - 0.5) > 0.44 ? GOLD : blend(c, CREAM, 0.35 * (1 - v))) }));
    }
  });
  // A gold dish catches the sun from the skylight and throws it onto the stand.
  s.tube(curve([[6.72, UP + 2.9, -15], [6.85, UP + 2.8, -15], [7.0, UP + 2.6, -14.95]], 4), 0.05, gold, 8);
  s.put([7.0, UP + 2.55, -14.95], [104, 53, 0], 1, () => {
    const cut = Array.from({ length: 7 }, (_, i) => [Math.max(0.01, (i / 6) * 0.7), (i / 6) ** 2 * 0.17] as const);
    s.lathe(cut, { mat: 'lacquer', color: (_, v) => (v > 0.88 ? RED : 0xe8ab2c) }, { round: 40, up: true });
    s.lathe(cut.map(([r, y]) => [r, y - 0.03] as const), red, { round: 40 });
    s.tube(ring(0.71, 0, 40).map(([a, b]) => [a, 0.17, b] as V3), 0.03, red, 6);
  });
  // Rings let into the floor.
  for (const r of [1.35, 1.5, 2.3]) s.grid(56, 1, (u, v) => [x + Math.cos(u * TAU) * (r + v * 0.05), UP + 0.006, z + Math.sin(u * TAU) * (r + v * 0.05)], gold);
  // Faces on every wall. They were given blindfolds, so that nobody in here sees what it is.
  const row = (from: V3, turn: number, count: number, step: number, rows: readonly number[]): void => rows.forEach((y, j) => {
    for (let i = 0; i < count - (j % 2); i++) {
      const d = (i + (j % 2) * 0.5) * step;
      const a = (turn * Math.PI) / 180;
      s.put([from[0] + Math.cos(a) * d, UP + y, from[2] - Math.sin(a) * d], [0, turn, 0], 1, () => blind(s, i + j * 3));
    }
  });
  row([7.4, 0, -16.34], 0, 6, 0.86, [1.9, 2.62, 3.34]);
  row([12.7, 0, -16.34], 0, 2, 0.7, [1.9, 2.62, 3.34]);
  row([6.76, 0, -8.8], 90, 4, 0.82, [1.5, 2.22, 2.94, 3.6]);
  row([6.76, 0, -13.75], 90, 1, 0.86, [1.6, 2.4, 3.2]);
  row([13.66, 0, -15.6], -90, 9, 0.82, [2.05, 2.77, 3.49]);
  row([9.3, 0, -8.36], 180, 4, 0.8, [2.5, 3.2]);
  s.put([10.7, UP + 2.5, -8.36], [0, 180, 0], 1, () => sheet(s, 1.6, 0.3, { mat: 'cloth', color: RED }));
}

/** A plain face about half a meter high with cloth tied over its eyes. */
function blind(s: Shape, i: number): void {
  s.put([0, 0, 0], [0, 0, 5 * Math.sin(i * 2.3)], 1, () => {
    s.grid(8, 9, (u, v) => {
      const [x, y] = [u * 2 - 1, v * 2 - 1];
      const w = Math.sqrt(Math.max(0, 1 - Math.abs(y) ** 2.6)) * (0.74 + 0.12 * y);
      const nose = 0.05 * Math.exp(-((x * 4) ** 2)) * Math.max(0, 1 - Math.abs(y + 0.1) * 2.4);
      return [x * w * 0.25, y * 0.31, 0.13 * Math.sqrt(Math.max(0, 1 - x * x * 0.95)) * (1 - 0.35 * y * y) + nose];
    }, { mat: 'lacquer', color: [0xeadcbf, 0xe3cfa6, 0xd9a441, 0xeadcbf][i % 4] });
    const c = i % 4 === 2 ? COBALT : RED;
    s.grid(8, 2, (u, v) => [(u * 2 - 1) * 0.225, 0.02 + v * 0.13 + 0.01 * Math.sin(u * 20), 0.012 + 0.14 * Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 2)) + 0.012 * Math.sin(v * Math.PI)], { mat: 'cloth', color: c });
    for (const k of [0, 1]) s.grid(1, 3, (u, v) => [0.2 + u * 0.05 + k * 0.03 + v * 0.05, 0.08 - v * (0.3 + 0.1 * k), 0.02 + 0.02 * k], { mat: 'cloth', color: c, sway: (_, v) => v * 0.03 });
    s.tube(ring(0.07, 0, 6, Math.PI * 1.2, Math.PI * 1.8).map(([a, b]) => [a, b - 0.08, 0.13] as V3), 0.007, { mat: 'paint', color: PLUM }, 4);
  });
}
