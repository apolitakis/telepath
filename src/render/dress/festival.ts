/**
 * Festival of the dead net. The network died, and people have been decorating it ever since.
 * Its shape is the fan: dishes, parasols, pleats, cooling fans. Its odd things are a dish turned parasol with silk running
 * from it to every roof, a dragon with a television for a head, and faces for sale.
 */
import { ART } from './art.ts';
import { awning, each, FRONTS, onFront, ring, stalls, string } from './common.ts';
import { deepInside, inside } from './festival-inside.ts';
import { over } from './festival-over.ts';
import { banner, COBALT, CREAM, dish, dragon, GOLD, gold, lantern, machine, mask, pinwheel, PLUM, RED, red, ribbon, television } from './festival-parts.ts';
import { add, curve, hang, lerp, mix3, Shape, TAU, type V3 } from './shape.ts';

export function festival(s: Shape): void {
  // The market sells faces, paper flowers and lanterns.
  stalls(s, (i, w, d, second, counter) => {
    const [a, b] = second ? [COBALT, RED] : [RED, COBALT];
    awning(s, -w - 0.35, -d - 0.35, w + 0.35, d + 0.35, 2.62, { top: { mat: 'cloth', color: (u, v) => (Math.abs(u - 0.5) > 0.46 || Math.abs(v - 0.5) > 0.44 ? GOLD : a) }, sag: 0.2, hem: 0.34, bite: 1.1, hemPaint: { mat: 'cloth', color: (_, v) => (v > 0.9 ? GOLD : a) } });
    for (const [z, t] of [[d + 0.42, 0], [-d - 0.42, 180]]) s.put([0, 2.62, z], [0, t, 0], 1, () => s.grid(12, 2, (u, v) => [(u - 0.5) * (2 * w + 0.7), (v - 1) * 0.5 - 0.2, 0], { ...ART.at(second ? 'strip' : 'strip2', { mat: 'art', color: b }), sway: (_, v) => (1 - v) * 0.05 }));
    (counter > 1 ? [-1.2, -0.6, 0, 0.6, 1.2] : [-0.62, 0, 0.62]).forEach((x, k) => {
      if (i % 3 === 0) s.put([x, 1.27, s.rng.range(-0.1, 0.25)], [-14, s.rng.range(-14, 14), 0], 1, () => mask(s, 0.52, i + k));
      else if (i % 3 === 1) s.put([x, 1.42 + (k % 2) * 0.08, 0], [0, 0, 0], 1, () => lantern(s, 0.2, 0.34, [RED, CREAM, COBALT][k % 3], [CREAM, RED, GOLD][k % 3]));
      else s.put([x, 1.2, 0.1], [-60, 0, 0], 1, () => pinwheel(s, 0.27, [RED, COBALT, CREAM][k % 3], [CREAM, GOLD, RED][k % 3]));
    });
    if (i % 3 === 0) for (const x of [-1, 0, 1]) s.put([x, 2.05, -0.2], [0, 0, 0], 1, () => {
      s.tube([[0, 0.55, 0], [0, 0.3, 0]], 0.008, gold, 3);
      mask(s, 0.46, i + 7 + x);
    });
  });
  awning(s, -14, -5, -12.1, 7, 3.2, { top: { mat: 'cloth', color: (_, v) => (Math.floor(v * 11.99) % 2 ? COBALT : 0x2750ba) }, sag: 0.06, hem: 0.34, hemPaint: { mat: 'cloth', color: GOLD } });

  // The shrine: machines nobody dares to throw away, tied together and crowned with a dish.
  let y = 1.3;
  for (const [w, h, d, c, t] of [[1.5, 0.62, 1.4, CREAM, 4], [1.25, 0.5, 1.3, COBALT, -7], [1.4, 0.74, 1.2, 0x9c9384, 3], [1.1, 0.42, 1.15, RED, 11], [1.2, 0.66, 1.05, CREAM, -5]] as const) {
    s.put([1.5, y, 7.9], [0, t, 0], 1, () => s.box(-w / 2, 0, -d / 2, w / 2, h, d / 2, machine(c), 0.04));
    y += h;
  }
  for (const [x, yy, z, t, k, c] of [[1.5, 3.0, 8.75, 6, 0.95, CREAM], [0.62, 2.1, 8.5, -24, 0.72, RED], [2.42, 2.35, 8.5, 28, 0.66, COBALT], [2.35, 3.7, 8.3, 40, 0.6, CREAM]] as const) s.put([x, yy, z], [0, t, 0], 1, () => television(s, k, { mat: 'lacquer', color: c }, 0x1b4a5c));
  for (const yy of [2.55, 3.95]) {
    s.tube(ring(1.0, 0, 32).map(([a, b]) => [1.5 + a * (1 + 0.03 * Math.sin(a * 40)), yy + 0.05 * Math.sin(a * 3), 7.9 + b] as V3), 0.085, { mat: 'cable', color: 0xd9b878 }, 8);
    for (let i = 0; i < 9; i++) s.put([1.5, yy - 0.05, 7.9], [0, i * 40, 0], 1, () => {
      // Folded paper, in a zigzag.
      for (let k = 0; k < 4; k++) s.grid(1, 1, (u, v) => [(u - 0.5) * 0.17 + (k % 2 ? 0.07 : -0.03), -k * 0.13 - v * 0.15, 1.08 + (k % 2 ? v : 1 - v) * 0.05], { mat: 'paper', color: 0xf5ead2, sway: 0.03 + k * 0.02 });
    });
  }
  s.tube([[1.5, y, 7.9], [1.42, 6.6, 7.85]], 0.13, gold, 10);
  const top: V3 = [1.4, 6.5, 7.8];
  s.put(top, [192, 10, 0], 1, () => dish(s, 3.5, 0.95, RED, COBALT, 16, 2));
  s.put(top, [12, 10, 0], 1, () => {
    s.tube([[0, 0, 0], [0, 1.6, 0]], 0.06, gold, 8);
    for (const [k, r] of [[0.45, 0.42], [0.8, 0.32], [1.1, 0.23], [1.36, 0.15]]) s.lathe([[0.03, k + 0.05], [r, k], [r, k - 0.04], [0.03, k - 0.06]], gold, { round: 20 });
    s.ball([0, 1.72, 0], 0.17, red, 14);
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * TAU;
      const c = [CREAM, RED, COBALT, GOLD][i % 4];
      const long = 0.7 + 0.35 * ((i * 7) % 5) / 4;
      s.grid(1, 5, (u, v) => [Math.cos(a) * 3.5 + (u - 0.5) * 0.2 * -Math.sin(a), -0.95 - v * long, Math.sin(a) * 3.5 + (u - 0.5) * 0.2 * Math.cos(a)], { mat: 'paper', color: c, sway: (_, v) => v * 0.14 });
    }
  });

  // Silk from the dish to every roof.
  const roofs: [V3, number, number][] = [
    [[-7.4, 9.1, -8], COBALT, 1.2], [[4.6, 9.1, -8], GOLD, 1.0], [[13.6, 9.1, -8], RED, 1.5], [[18, 6.3, -2.5], COBALT, 1.0], [[29.8, 12, 8], CREAM, 2.2], [[-14, 5, -4.5], RED, 0.9], [[-29.8, 10.4, 5], CREAM, 2.0], [[-29.8, 9.8, 15], RED, 2.0],
  ];
  roofs.forEach(([to, c, sag], i) => ribbon(s, hang(add(top, [0, 0.55, 0]), to, sag, 34), 0.62, (u) => (Math.abs(u - 0.5) > 0.4 ? (c === GOLD ? RED : GOLD) : c), i * 1.7));

  // The dragon has come over the roofs to look at the shrine.
  const route: V3[] = [[-31, 15.5, -24], [-23, 13, -12], [-15.5, 10.8, -14], [-9.8, 11.8, -8], [-13.2, 9.4, 0.5], [-9.4, 8.6, 5.8], [-4.6, 9.4, 3], [-3.2, 8.2, 8.6]];
  dragon(s, route, 0.78);
  for (const [a, b] of [[[-7.7, 9, -8.2], [-9.8, 11.4, -8]], [[-14.2, 5, 9.8], [-9.4, 8, 5.8]], [[-14, 5, 1], [-13.2, 8.8, 0.5]]] as [V3, V3][]) s.tube(curve([a, add(mix3(a, b, 0.5), [0.5, 0.4, 0]), b], 6), 0.045, red, 6);

  // The office wears its best.
  for (const [x, w, h, k] of [[-7.35, 1.0, 5.1, 0], [-0.35, 1.1, 4.6, 1], [5.1, 1.35, 5.2, 0], [7.7, 1.35, 4.6, 1], [13.4, 1.0, 5.3, 0]]) s.put([x, 8.85, -8], [0, 0, 0], 1, () => banner(s, w, h, k === 1));
  for (const x of [1.45, 4.55]) s.box(x - 0.18, 0, -8.05, x + 0.18, 3.1, -7.72, red, 0.04);
  s.box(-8.05, 3.86, -8.05, 8.6, 4.24, -7.93, red, 0.02);
  s.box(0.9, 2.9, -8.05, 5.1, 3.2, -7.6, red, 0.05);
  s.box(0.7, 3.2, -8.05, 5.3, 3.32, -7.5, gold, 0.03);
  s.put([3, 3.95, -7.9], [0, 0, 0], 1, () => {
    for (const [x, k] of [[-1.35, 0.52], [1.35, 0.52], [0, 0.82]]) s.put([x, 0, 0], [0, 0, 0], 1, () => pinwheel(s, k, RED, CREAM));
  });
  for (const [x0, x1, y0, y1] of [[-6.6, -3.4, 0.9, 2.9], [6.6, 11.6, 0.9, 2.9], [-6.8, -1, 5.1, 7.1], [0.4, 3.4, 5.1, 7.1]]) {
    for (const [a, b] of [[y0 - 0.12, y0], [y1, y1 + 0.12]]) s.box(x0 - 0.12, a, -8.06, x1 + 0.12, b, -7.88, red, 0.02);
    for (const x of [x0 - 0.12, x1]) s.box(x, y0, -8.06, x + 0.12, y1, -7.9, red, 0.02);
    for (let x = x0 + 0.42; x < x1 - 0.1; x += 0.42) s.box(x - 0.014, y0, -8.1, x + 0.014, y1, -8.03, red, 0.004);
    for (const at of [y0 + 0.5, y1 - 0.5]) s.box(x0, at - 0.014, -8.1, x1, at + 0.014, -8.03, red, 0.004);
  }
  for (let i = 0; i < 12; i++) s.put([-6 + i * 1.72, 9.0, -7.8], [0, s.rng.range(-20, 20), 0], 1, () => {
    if (i % 3 === 1) s.put([0, 1.15, 0.25], [62, 0, 0], 1, () => dish(s, 0.85, 0.24, i % 2 ? COBALT : RED, PLUM, 10));
    else s.box(-0.55, 0, -0.45, 0.55, s.rng.range(0.6, 1.5), 0.4, machine([CREAM, COBALT, RED, 0x9c9384][i % 4]), 0.04);
  });

  // Lanterns, and paper with the sun coming through the holes.
  const lamps = (a: V3, b: V3, sag: number, step: number, r: number): void => string(s, a, b, sag, step, 0x6d2418, (i) => {
    const k = r * [1, 0.8, 1.15][i % 3];
    s.tube([[0, 0, 0], [0, -0.14, 0]], 0.01, gold, 3);
    s.put([0, -0.13, 0], [0, i * 40, 0], 1, () => lantern(s, k, k * [1.5, 2.3, 1.2][i % 3], [RED, CREAM, COBALT][i % 3], [GOLD, RED, CREAM][i % 3]));
  });
  lamps([18.1, 6, 3.5], [8.3, 8.7, -8], 0.9, 1.25, 0.32);
  lamps([-13.9, 4.8, 9.6], [18.1, 5.9, 5.6], 1.5, 1.7, 0.3);
  lamps([-13.9, 4.8, -7], [-7.9, 8.6, -8], 0.6, 1.1, 0.27);
  const papers = (a: V3, b: V3, sag: number, second: boolean): void => {
    s.tube(hang(a, b, sag, 24), 0.012, { mat: 'cable', color: 0xd9b878 }, 3);
    // As many strips as fit, so that the cuts keep their shape.
    const strips = Math.max(1, Math.round(Math.hypot(...add(b, a, -1)) / 5.6));
    const line = hang(a, b, sag, strips * 10);
    for (let k = 0; k < strips; k++) {
      const at = ART.at((k % 2 === 0) === second ? 'strip2' : 'strip', { mat: 'art', color: [RED, CREAM, COBALT][k % 3] });
      s.grid(10, 2, (u, v) => add(line[k * 10 + Math.round(u * 10)], [0, (v - 1) * 0.64, 0]), { ...at, sway: (_, v) => 0.04 + (1 - v) * 0.1 });
    }
  };
  papers([-13.9, 4.9, 5], [18.1, 6, 1], 1.0, false);
  papers([-13.9, 4.9, 1], [13.9, 7.7, -7.9], 1.2, true);
  papers([18.1, 6, 6], [30, 9, 14], 0.8, true);
  papers([-15.4, 5, 10], [-29.9, 8, 18], 0.9, false);

  // Fronts: racks upon racks, each with a tenant.
  for (const f of FRONTS) {
    each(s, f, 3.1, 2.75, (i, j) => {
      const c = [CREAM, RED, COBALT, 0x9c9384, CREAM, 0xb98b4a][s.rng.int(6)];
      const deep = s.rng.range(0.25, 1.0);
      const w = s.rng.range(1.0, 1.4);
      if (s.rng.next() < 0.14) {
        s.put([0, 0, 0.5], [68, s.rng.range(-25, 25), 0], 1, () => dish(s, 1.25, 0.38, s.rng.next() < 0.5 ? RED : COBALT, PLUM, 12));
        s.tube([[0, 0, 0], [0, 0, 0.6]], 0.08, gold, 6);
        return;
      }
      s.box(-w, -1.15, -0.05, w, 1.12, deep, machine(c), 0.05);
      const what = s.rng.int(6);
      if (what === 0) s.put([0, 0, deep], [0, 0, 0], 1, () => pinwheel(s, 0.75, s.rng.next() < 0.5 ? RED : COBALT, CREAM));
      else if (what === 1) s.put([0, 1.0, deep - 0.05], [0, 0, 0], 1, () => banner(s, 0.95, s.rng.range(1.8, 3.6), i % 2 === 0));
      else if (what === 2) {
        s.box(-w * 0.72, -0.8, deep - 0.02, w * 0.72, 0.8, deep + 0.05, red, 0.03);
        s.box(-w * 0.62, -0.7, deep, w * 0.62, 0.7, deep + 0.07, { mat: 'paper', color: 0xf3e2bd }, 0.01);
        for (let k = 1; k < 4; k++) s.box(-w * 0.62 + k * w * 0.31 - 0.015, -0.7, deep, -w * 0.62 + k * w * 0.31 + 0.015, 0.7, deep + 0.09, red, 0.004);
      } else if (what === 3) s.put([-w * 0.7, 0.9, deep + 0.4], [0, 0, 0], 1, () => {
        s.tube([[0, 0, 0], [0, 0, -0.5]], 0.025, gold, 4);
        lantern(s, 0.34, 0.5, RED, GOLD);
      });
      else if (what === 4) for (const x of [-0.5, 0.5]) s.put([x * w, 0.1, deep], [0, 0, 0], 1, () => television(s, 0.8, { mat: 'lacquer', color: j % 2 ? CREAM : COBALT }, 0x1b4a5c));
    });
    onFront(s, f, () => {
      s.box(-0.1, f.top - 0.15, -0.3, f.long + 0.1, f.top + 0.2, 0.7, red, 0.08);
      s.box(-0.1, f.top + 0.2, -0.3, f.long + 0.1, f.top + 0.28, 0.76, gold, 0.03);
      const n = Math.round(f.long / 4);
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.3 + s.rng.next() * 0.4) * f.long) / n;
        const h = s.rng.range(1.5, 5);
        s.tube([[x, f.top, -0.5], [x, f.top + h, -0.5]], 0.05, red, 5);
        ribbon(s, hang([x, f.top + h, -0.5], [x + s.rng.range(1.8, 3), f.top + h * 0.7, -0.2], -0.2, 10), 0.5, () => [RED, COBALT, GOLD, CREAM][i % 4], i, 0.3);
      }
    });
  }
  // Mothers of the dead net, on the horizon.
  for (const [x, z, h, r, c] of [[-20, -46, 30, 6, RED], [6, -56, 43, 8, COBALT], [27, -45, 31, 6.5, RED], [-46, -10, 27, 6, COBALT], [47, 2, 33, 7, RED], [-46, 26, 21, 5, RED]] as const) {
    s.put([x, 0, z], [0, s.rng.range(-20, 20), 0], 1, () => {
      for (let yy = 4; yy < h - 3; yy += 3.4) {
        const w = lerp(3.4, 1.6, yy / h) * s.rng.range(0.85, 1.15);
        s.put([0, yy, 0], [0, s.rng.range(-12, 12), 0], 1, () => s.box(-w, 0, -w, w, 3.1, w, machine([CREAM, COBALT, RED, 0x9c9384][s.rng.int(4)]), 0.1));
      }
      s.put([0, h - 2, 1], [58, (Math.atan2(-x, -z) * 180) / Math.PI, 0], 1, () => dish(s, r * 0.82, r * 0.25, c, PLUM, 16));
      s.tube([[0, h - 4, 0], [0, h + 7, 0]], 0.16, gold, 6);
      ribbon(s, hang([0, h + 6.5, 0], [9, h + 3.5, 2], -1, 14), 1.5, () => (c === RED ? COBALT : RED), 1, 0.5);
    });
  }
  inside(s);
  over(s);
  s.far = s.index.length;
  deepInside(s);
}
