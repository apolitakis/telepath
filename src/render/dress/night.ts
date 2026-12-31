/**
 * What stands and hangs in the night city. Real things in real sizes: wall coolers, downpipes, shutters, sign frames.
 * Nearly all of it is gray, rusty or black. Color comes from the signs in src/content/night.ts and from what people sell.
 */
import { SHINES, type Shine } from '../../content/night.ts';
import { ART } from './art.ts';
import { each, FRONTS, onFront, stalls, type Front } from './common.ts';
import { tubesOf } from './letters.ts';
import { blend, hang, lerp, TAU, type Paint, type Shape, type V3 } from './shape.ts';

const STEEL: Paint = { mat: 'steel', color: 0x6d7074 };
const DARK: Paint = { mat: 'steel', color: 0x2b2d30 };
const RUST: Paint = { mat: 'rust', color: 0x7a5f4c };
const CONCRETE: Paint = { mat: 'concrete', color: 0x6a6a68 };
const WHITE: Paint = { mat: 'steel', color: 0xa9a79c };
const CABLE: Paint = { mat: 'rubber', color: 0x141516 };
const PLASTIC = (color: number): Paint => ({ mat: 'rubber', color });

export function night(s: Shape): void {
  for (const h of SHINES) shine(s, h);
  for (const f of FRONTS) front(s, f);
  market(s);
  bar(s);
  office(s);
  workshop(s);
  column(s);
  canal(s);
  bank(s);
  alleys(s);
  overhead(s);
  roofs(s);
}

/** Moves to a sign: x along it, y up, z out of its face. Lamps that look down keep x and z. */
function shine(s: Shape, h: Shine): void {
  const [w, t] = h.size;
  s.put(h.at, [0, h.way === 'down' ? 0 : h.way, 0], 1, () => {
    if (h.kind === 'lamp') {
      if (h.at[1] === 2.35) {
        // A bulb in a wire cage under a market roof.
        s.ball([0, 0.02, 0], 0.06, { mat: 'neon', color: h.color }, 10);
        s.lathe([[0, 0.2], [0.035, 0.19], [0.04, 0.09], [0.02, 0.06]], CABLE, { round: 8 });
        s.lathe([[0.03, 0.17], [0.2, 0.1], [0.21, 0.09]], WHITE, { round: 16 });
        s.tube([[0, 0.18, 0], [0, 0.3, 0]], 0.008, CABLE, 4);
        return;
      }
      // A flat street lamp on an arm.
      s.box(-w / 2, 0.02, -t / 2, w / 2, 0.09, t / 2, DARK, 0.03);
      s.box(-w / 2 + 0.04, 0, -t / 2 + 0.03, w / 2 - 0.04, 0.025, t / 2 - 0.03, { mat: 'neon', color: h.color }, 0.005);
      return;
    }
    if (h.kind === 'screen') {
      s.grid(1, 1, (u, v) => [lerp(-w / 2, w / 2, u), lerp(-t / 2, t / 2, v), 0.06], { mat: 'screen', color: h.color, uv: (u, v) => [u, v] }, () => [0, 0, -9]);
      s.box(-w / 2 - 0.18, -t / 2 - 0.18, -0.5, w / 2 + 0.18, t / 2 + 0.18, 0.02, DARK, 0.04);
      s.box(-w / 2 - 0.2, -t / 2 - 0.26, -0.3, w / 2 + 0.2, -t / 2 - 0.1, 0.16, STEEL, 0.02);
      s.box(-w / 2 - 0.2, t / 2 + 0.1, -0.3, w / 2 + 0.2, t / 2 + 0.26, 0.16, STEEL, 0.02);
      // The frame that holds it up on the roof.
      for (const x of [-5, -1.7, 1.7, 5]) {
        s.tube([[x, -t / 2 - 0.4, -0.6], [x, t / 2, -0.6]], 0.07, STEEL, 8);
        s.tube([[x, -t / 2 - 0.45, -2.6], [x, t / 2 - 1, -0.6]], 0.05, STEEL, 6);
      }
      for (const y of [-2.4, 0, 2.4]) s.tube([[-6, y, -0.62], [6, y, -0.62]], 0.045, STEEL, 6);
      s.put([0, 0, 0], [0, 0, 0], 1, () => {
        for (let i = 0; i < 6; i++) s.box(-6 + i * 2.1, t / 2 + 0.26, -0.1, -5.2 + i * 2.1, t / 2 + 0.36, 0.7, DARK, 0.02);
      });
      return;
    }
    const sides = h.both ? [0, 180] : [0];
    if (h.kind === 'box') {
      s.box(-w / 2, -t / 2, -0.14, w / 2, t / 2, 0.14, DARK, 0.03);
      for (const turn of sides) s.put([0, 0, 0], [0, turn, 0], 1, () => {
        s.grid(1, 1, (u, v) => [lerp(-w / 2 + 0.05, w / 2 - 0.05, u), lerp(-t / 2 + 0.05, t / 2 - 0.05, v), 0.146], ART.at(h.says as 'PARK IN', { mat: 'lightbox', color: h.color }), () => [0, 0, -9]);
        for (const y of [-t / 2, t / 2 - 0.05]) s.box(-w / 2, y, 0.13, w / 2, y + 0.05, 0.17, STEEL, 0.008);
        for (const x of [-w / 2, w / 2 - 0.05]) s.box(x, -t / 2, 0.13, x + 0.05, t / 2, 0.17, STEEL, 0.008);
      });
      brackets(s, h);
      return;
    }
    const tall = t > w;
    const word = h.says!;
    s.box(-w / 2, -t / 2, -0.05, w / 2, t / 2, 0.02, { mat: 'steel', color: 0x1a1b1e }, 0.015);
    for (const turn of sides) s.put([0, 0, 0], [0, turn, 0], 1, () => {
      const n = word.length;
      const [cw, ch] = tall ? [w * 0.62, Math.min((t * 0.92) / n, w * 1.35)] : [Math.min((w * 0.94) / n, t * 0.95), t * 0.72];
      const gap = tall ? 0.8 : 0.72;
      for (let i = 0; i < n; i++) {
        const x = tall ? -cw / 2 : (i - n / 2 + (1 - gap) / 2) * cw;
        const y = tall ? t * 0.46 - (i + 1) * ch * (t * 0.92 / n / ch) + ch * 0.1 : -ch / 2;
        const [lw, lh] = tall ? [cw, ch * gap] : [cw * gap, ch];
        const size = word === '+' ? { x: -w * 0.36, y: -t * 0.13, w: w * 0.72, h: w * 0.8 } : { x, y, w: lw, h: lh };
        for (const line of tubesOf(word[i], size.x, size.y, size.w, size.h)) s.put([0, 0, 0.12], [0, 0, 0], 1, () => {
          s.tube(line, 0.022 + 0.008 * Math.min(1.5, ch), { mat: 'neon', color: h.color }, 7);
          // Black paint at the ends, and glass feet that hold the tube off the board.
          for (const p of [line[0], line[line.length - 1]]) s.tube([p, [p[0], p[1], -0.1]], 0.02, CABLE, 5);
        });
      }
      // A thin second tube runs around everything.
      const [a, b] = [w / 2 - 0.07, t / 2 - 0.07];
      if (word !== 'TEETH') s.tube([[-a, -b, 0.09], [a, -b, 0.09], [a, b, 0.09], [-a, b, 0.09], [-a, -b, 0.09]], 0.014, { mat: 'neon', color: word === 'NOODLE' ? 0xffc36b : h.color }, 6);
      if (word === 'NOODLE') bowl(s, w, t);
      if (word === '+') for (const k of [-1, 1]) s.tube([[-w * 0.3, k * t * 0.32, 0.1], [w * 0.3, k * t * 0.32, 0.1]], 0.016, { mat: 'neon', color: 0xdffff0 }, 6);
    });
    brackets(s, h);
  });
}

function bowl(s: Shape, w: number, t: number): void {
  const at = (x: number, y: number): V3 => [w / 2 + 0.75 + x, y, 0.1];
  const line = (n: number, f: (k: number) => V3): V3[] => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  s.box(w / 2 + 0.05, -t * 0.62, -0.05, w / 2 + 1.5, t * 0.75, 0.02, { mat: 'steel', color: 0x1a1b1e }, 0.015);
  s.tube(line(14, (k) => at(Math.cos(Math.PI + k * Math.PI) * 0.58, Math.sin(Math.PI + k * Math.PI) * 0.5 - 0.05)), 0.026, { mat: 'neon', color: 0xffc36b }, 7);
  s.tube([at(-0.62, -0.05), at(0.62, -0.05)], 0.026, { mat: 'neon', color: 0xffc36b }, 7);
  for (const x of [-0.25, 0, 0.25]) s.tube(line(12, (k) => at(x + Math.sin(k * 7) * 0.05, 0.08 + k * 0.62)), 0.017, { mat: 'neon', color: 0xfff1de }, 6);
}

/** Two arms, a stay and a transformer in a dented case. A blade is held from its side, a board from behind. */
function brackets(s: Shape, h: Shine): void {
  const [w, t] = h.size;
  if (h.both) {
    // Which side the wall is on: the nearest front.
    const x = h.at[0];
    const wall = x < -20 ? -1 : x > 20 ? 1 : x > 10 ? 1 : x < -12 ? -1 : -1;
    const from = (wall * w) / 2;
    const out = h.way === 90 ? 0 : 1;
    for (const y of [-t * 0.36, t * 0.36]) {
      if (out) {
        s.box(Math.min(from, from + wall * 0.7), y - 0.04, -0.04, Math.max(from, from + wall * 0.7), y + 0.04, 0.04, STEEL, 0.01);
        s.tube([[from, y + 0.02, 0], [from + wall * 0.7, y + 0.6, 0]], 0.014, STEEL, 5);
      } else s.box(w / 2, y - 0.04, -0.04, w / 2 + 0.3, y + 0.04, 0.04, STEEL, 0.01);
    }
    return;
  }
  for (const x of [-w * 0.4, w * 0.4]) s.box(x - 0.03, -t / 2 - 0.15, -0.16, x + 0.03, t / 2 + 0.05, -0.05, STEEL, 0.01);
  s.box(w * 0.3, -t / 2 - 0.34, -0.14, w * 0.3 + 0.42, -t / 2 - 0.1, 0.02, WHITE, 0.02);
  s.tube(hang([w * 0.3, -t / 2 - 0.2, -0.05], [-w * 0.2, -t / 2 - 0.02, -0.05], 0.16, 8), 0.01, CABLE, 4);
}

/** A split air cooler's outside half: 80 by 55 by 30 centimeters, on two angle irons. */
export function cooler(s: Shape, tone = 0.5): void {
  const skin: Paint = { mat: 'steel', color: blend(0x8f8d82, 0x5d5a50, tone) };
  s.box(-0.4, -0.27, 0.06, 0.4, 0.28, 0.36, skin, 0.025);
  const ring = (r: number, paint: Paint, thick: number): void => s.tube(Array.from({ length: 21 }, (_, i): V3 => [-0.1 + Math.cos((i / 20) * TAU) * r, Math.sin((i / 20) * TAU) * r, 0.372]), thick, paint, 4);
  for (const r of [0.06, 0.12, 0.18, 0.225]) ring(r, skin, r > 0.2 ? 0.012 : 0.005);
  s.grid(12, 1, (u, v) => [-0.1 + Math.cos(u * TAU) * 0.22 * v, Math.sin(u * TAU) * 0.22 * v, 0.3612], { mat: 'rubber', color: 0x0b0c0d }, () => [0, 0, 0]);
  for (let k = 0; k < 3; k++) s.put([-0.1, 0, 0.365], [0, 0, k * 60 + tone * 90], 1, () => s.box(-0.22, -0.004, 0.0, 0.22, 0.004, 0.012, skin, 0.001));
  for (let k = 0; k < 6; k++) s.box(0.2, -0.2 + k * 0.06, 0.355, 0.36, -0.185 + k * 0.06, 0.368, { mat: 'rubber', color: 0x23241f }, 0.002);
  for (const x of [-0.28, 0.28]) {
    s.box(x - 0.02, -0.31, 0, x + 0.02, -0.27, 0.4, RUST, 0.004);
    s.tube([[x, -0.6, 0.01], [x, -0.29, 0.36]], 0.012, RUST, 4);
  }
  s.tube([[0.4, -0.16, 0.16], [0.5, -0.2, 0.14], [0.52, -0.5, 0.05], [0.52, -1.5, 0.03]], 0.02, { mat: 'rubber', color: 0xb8b3a4 }, 6);
}

/** A window of a flat: steel frame, a pane with a room behind it, sometimes a grille, a cooler, a rag of a curtain. */
function flat(s: Shape, w: number, h: number, rough: number): void {
  const r = s.rng;
  const lit = r.next() < 0.36;
  const warm = [0xffb877, 0xffd9a8, 0xcfe6ff, 0xfff0cf, 0xffa35e, 0xa9d4ff][r.int(6)];
  const color = lit ? blend(0x000000, warm, r.range(0.35, 1)) : 0x020203;
  const skin = r.next() < 0.6 ? { mat: 'steel', color: 0x4a4c4b } as const : RUST;
  s.grid(1, 1, (u, v) => [lerp(-w / 2, w / 2, u), lerp(-h / 2, h / 2, v), 0.03], { mat: 'pane', color, uv: (u, v) => [(u - 0.5) * w + r.int(1) + 16 * Math.floor(rough * 60), (v - 0.5) * h] }, () => [0, 0, -9]);
  for (const x of [-w / 2, -0.02, w / 2 - 0.05]) s.box(x, -h / 2, 0.02, x + 0.05, h / 2, 0.09, skin, 0.008);
  for (const y of [-h / 2, h / 2 - 0.05, h * 0.2]) s.box(-w / 2, y, 0.02, w / 2, y + 0.045, 0.085, skin, 0.008);
  s.box(-w / 2 - 0.12, -h / 2 - 0.1, 0, w / 2 + 0.12, -h / 2, 0.16, CONCRETE, 0.015);
  s.box(-w / 2 - 0.12, h / 2, 0, w / 2 + 0.12, h / 2 + 0.12, 0.24, CONCRETE, 0.015);
  const what = r.next();
  if (what < 0.34) {
    // A cage, half of the windows here have one.
    const d = 0.42;
    for (let i = 0; i <= 8; i++) {
      const x = lerp(-w / 2 - 0.05, w / 2 + 0.05, i / 8);
      s.tube([[x, -h / 2 - 0.05, 0], [x, -h / 2 - 0.05, d], [x, h / 2 + 0.05, d], [x, h / 2 + 0.05, 0]], 0.008, RUST, 4);
    }
    for (const y of [-h / 2 - 0.05, 0, h / 2 + 0.05]) s.tube([[-w / 2 - 0.05, y, 0], [-w / 2 - 0.05, y, d], [w / 2 + 0.05, y, d], [w / 2 + 0.05, y, 0]], 0.012, RUST, 4);
    if (r.next() < 0.6) s.box(-w * 0.35, -h / 2 - 0.03, 0.12, -w * 0.05, -h / 2 + 0.24, 0.36, { mat: 'rubber', color: [0x7c3b2a, 0x35506b, 0x6a6a66][r.int(3)] }, 0.03);
  } else if (what < 0.48) {
    s.grid(8, 3, (u, v) => [lerp(-w / 2 - 0.1, w / 2 + 0.1, u), h / 2 + 0.16 - v * 0.2, 0.05 + v * 0.75], { mat: 'cloth', color: [0x4d5250, 0x6d2a22, 0x2d4252, 0x5c5647][r.int(4)], sway: (_, v) => v * 0.02 });
  }
  if (r.next() < 0.55) s.put([w / 2 + 0.62, -h * 0.1 - r.range(0, 0.4), 0], [0, 0, 0], 1, () => cooler(s, r.next()));
}

/** A balcony: a slab, bars, and what people keep there. */
function balcony(s: Shape, w: number): void {
  const r = s.rng;
  const d = 1.05;
  s.box(-w / 2, -1.32, 0, w / 2, -1.18, d, CONCRETE, 0.02);
  const solid = r.next() < 0.45;
  if (solid) {
    s.box(-w / 2, -1.18, d - 0.09, w / 2, -0.28, d, { mat: 'plaster', color: 0x77736a }, 0.015);
    for (const x of [-w / 2, w / 2 - 0.09]) s.box(x, -1.18, 0, x + 0.09, -0.28, d - 0.09, { mat: 'plaster', color: 0x77736a }, 0.015);
  } else {
    for (let i = 0; i <= 14; i++) s.tube([[lerp(-w / 2 + 0.03, w / 2 - 0.03, i / 14), -1.2, d - 0.04], [lerp(-w / 2 + 0.03, w / 2 - 0.03, i / 14), -0.22, d - 0.04]], 0.009, RUST, 4);
    s.tube([[-w / 2 + 0.03, -0.22, 0], [-w / 2 + 0.03, -0.22, d - 0.04], [w / 2 - 0.03, -0.22, d - 0.04], [w / 2 - 0.03, -0.22, 0]], 0.022, RUST, 6);
  }
  if (r.next() < 0.5) {
    // Washing on a pole.
    s.tube([[-w / 2, 0.95, d - 0.15], [w / 2, 0.95, d - 0.15]], 0.015, STEEL, 5);
    let x = -w / 2 + 0.15;
    while (x < w / 2 - 0.5) {
      const [cw, ch] = [r.range(0.28, 0.6), r.range(0.4, 0.95)];
      const tone = [0x8d8d88, 0x3b4048, 0x6d6a60, 0x24262a, 0x7a2f2a][r.int(5)];
      const x0 = x;
      s.grid(4, 5, (u, v) => [x0 + u * cw, 0.95 - v * ch, d - 0.15 + Math.sin(u * 5 + v * 2) * 0.03], { mat: 'cloth', color: tone, sway: (_, v) => v * 0.09 });
      x += cw + r.range(0.06, 0.2);
    }
  }
  if (r.next() < 0.4) s.put([-w / 2 + 0.55, -0.88, 0.1], [0, 0, 0], 1, () => cooler(s, r.next()));
}

function front(s: Shape, f: Front): void {
  const r = s.rng;
  const wide = f.name.startsWith('back') ? 3 : 3.25;
  each(s, f, wide, 3, (i, j) => {
    const has = (i * 7 + f.name.length) % 5 === 2;
    flat(s, has ? 1.9 : 1.35, 1.45, (i * 13 + j * 7) / 100);
    if (has) balcony(s, 2.6);
  });
  onFront(s, f, () => {
    // Rain comes down in iron pipes, gas and water go up beside it.
    for (let x = wide; x < f.long - 1; x += wide * (1 + r.int(2))) {
      const paint = r.next() < 0.5 ? RUST : { mat: 'steel', color: 0x57564f } as const;
      const at = x + 0.1;
      s.tube([[at, 0.3, 0.1], [at, f.top - 0.2, 0.1]], 0.055, paint, 8);
      for (let y = 1.6; y < f.top; y += 3) s.collar(at, y, 0.1, 0.075, 0.12, paint);
      if (r.next() < 0.6) s.tube([[at + 0.18, 0.4, 0.06], [at + 0.18, f.top - 1.4, 0.06], [at + 0.55, f.top - 1.2, 0.06]], 0.022, WHITE, 6);
    }
    // Cables in bundles, pinned where somebody could reach.
    for (const y of [f.foot - 0.6, f.foot + 2.6]) for (let k = 0; k < 3; k++) {
      let x = 0;
      while (x < f.long - 0.5) {
        const to = Math.min(f.long, x + r.range(2.2, 4.4));
        s.tube(hang([x, y + k * 0.06, 0.07 + k * 0.02], [to, y + k * 0.06 + r.range(-0.05, 0.05), 0.07 + k * 0.02], r.range(0.05, 0.28), 8), 0.013, CABLE, 4);
        x = to;
      }
    }
    // The edge of the roof, and what stands on it.
    s.box(0, f.top - 0.02, -0.4, f.long, f.top + 0.5, 0.1, CONCRETE, 0.03);
    for (let x = 1.5; x < f.long; x += r.range(2.5, 5)) {
      const h = r.range(1.6, 4.2);
      s.tube([[x, f.top + 0.4, -0.2], [x, f.top + 0.4 + h, -0.2]], 0.02, STEEL, 5);
      for (let k = 0; k < 5; k++) s.tube([[x - 0.5 + k * 0.05, f.top + h - k * 0.17, -0.2], [x + 0.5 - k * 0.05, f.top + h - k * 0.17, -0.2]], 0.008, STEEL, 4);
    }
    if (f.long > 20) s.put([f.long * 0.7, f.top + 0.4, -2], [0, 0, 0], 1, () => {
      s.lathe([[1.1, 0.9], [1.15, 1], [1.15, 3], [1.1, 3.1], [0.2, 3.5], [0, 3.5]], { mat: 'steel', color: 0x66665f }, { round: 22 });
      for (const [x, z] of [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]]) s.tube([[x, 0, z], [x, 1, z]], 0.06, RUST, 6);
    });
    // Small signs, on every third pier or so.
    for (let x = 2.2, k = f.name.length; x < f.long - 1; x += 6.4, k++) if (f.foot > 3) s.put([x, f.foot + 0.15, 0.72], [0, 90, 0], 1, () => little(s, k % 8, 0.75, 1));
  });
}

/** A small light box on an arm, its face to the left and the right. */
function little(s: Shape, which: number, w: number, h: number): void {
  s.box(-w / 2, -h / 2, -0.09, w / 2, h / 2, 0.09, DARK, 0.02);
  for (const turn of [0, 180]) s.put([0, 0, 0], [0, turn, 0], 1, () => s.grid(1, 1, (u, v) => [lerp(-w / 2 + 0.03, w / 2 - 0.03, u), lerp(-h / 2 + 0.03, h / 2 - 0.03, v), 0.095], ART.at(`box${which}` as 'box0', { mat: 'lightbox', color: 0xffffff }), () => [0, 0, -9]));
  for (const y of [-h * 0.3, h * 0.3]) s.box(w / 2, y - 0.02, -0.02, w / 2 + 0.35, y + 0.02, 0.02, STEEL, 0.005);
}

/** Tarps, crates, tubs and things for sale, under one bulb each. */
function market(s: Shape): void {
  const r = s.rng;
  stalls(s, (i, w, d, _, counter) => {
    const tarp = [0x36444c, 0x5e5c55, 0x7a2018, 0x3b4a3e, 0x4a4a4d, 0x2e3b52][i];
    // A tarp that has held water before, tied down with cord.
    s.grid(18, 10, (u, v) => {
      const [x, z] = [lerp(-w - 0.45, w + 0.45, u), lerp(-d - 0.45, d + 0.45, v)];
      const over = 1 - Math.min(1, Math.max(Math.abs(x) / w, Math.abs(z) / d));
      return [x, 2.64 - 0.16 * Math.sin(Math.min(1, over * 1.6) * Math.PI * 0.5) * (0.8 + 0.3 * Math.sin(x * 3 + i)) - (over <= 0 ? 0.13 : 0) - 0.03 * Math.sin(u * 24), z];
    }, { mat: 'cloth', color: (u, v) => blend(tarp, 0x121212, 0.25 * Math.abs(Math.sin(u * 9 + v * 4))), sway: (u, v) => 0.05 * Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) });
    for (const [x, z] of [[-w, -d], [w, -d], [w, d], [-w, d]]) {
      s.tube([[x, 0, z], [x, 2.6, z]], 0.028, STEEL, 7);
      s.tube([[x, 2.55, z], [x * 1.22, 2.36, z * 1.3]], 0.006, CABLE, 3);
    }
    s.tube([[-w, 2.55, 0], [w, 2.55, 0]], 0.02, STEEL, 5);
    // The counter wears a sheet and a printed front.
    s.box(-counter - 0.02, 0.9, -d * 0.55 - 0.03, counter + 0.02, 0.945, d * 0.55 + 0.03, { mat: 'steel', color: 0x7b7f81 }, 0.012);
    goods(s, i, counter, d * 0.5);
    // Tubs and crates around it.
    for (let k = 0; k < 3; k++) {
      const x = r.range(-w + 0.3, w - 0.3);
      const z = (k % 2 ? 1 : -1) * (d * 0.55 + 0.24);
      if (r.next() < 0.5) s.put([x, 0, z], [0, r.range(0, 90), 0], 1, () => s.lathe([[0.13, 0], [0.17, 0.02], [0.2, 0.3], [0.215, 0.31], [0.2, 0.29], [0.165, 0.05], [0, 0.05]], PLASTIC([0x31566e, 0x70261c, 0x6c6f6c][r.int(3)]), { round: 16 }));
      else crate(s, [x, 0, z], r.range(-20, 20), [0x39566a, 0x6e6a5e, 0x7a3a22][r.int(3)]);
    }
  });
}

/** A plastic crate with ribs, 48 by 32 by 27. */
function crate(s: Shape, at: V3, turn: number, color: number): void {
  const p = PLASTIC(color);
  s.put(at, [0, turn, 0], 1, () => {
    s.box(-0.24, 0, -0.16, 0.24, 0.03, 0.16, p, 0.008);
    for (const y of [0.05, 0.12, 0.19]) {
      s.box(-0.24, y, -0.16, 0.24, y + 0.045, -0.145, p, 0.004);
      s.box(-0.24, y, 0.145, 0.24, y + 0.045, 0.16, p, 0.004);
      s.box(-0.24, y, -0.145, -0.225, y + 0.045, 0.145, p, 0.004);
      s.box(0.225, y, -0.145, 0.24, y + 0.045, 0.145, p, 0.004);
    }
    s.box(-0.25, 0.245, -0.17, 0.25, 0.27, -0.15, p, 0.006);
    s.box(-0.25, 0.245, 0.15, 0.25, 0.27, 0.17, p, 0.006);
    for (const [x, z] of [[-0.235, -0.155], [0.215, -0.155], [-0.235, 0.135], [0.215, 0.135]]) s.box(x, 0, z, x + 0.02, 0.26, z + 0.02, p, 0.004);
  });
}

function goods(s: Shape, i: number, w: number, d: number): void {
  const r = s.rng;
  const y = 0.945;
  if (i === 0 || i === 4) {
    // Bottles and jars.
    for (let x = -w + 0.12; x < w - 0.1; x += 0.15) for (let k = 0; k < 3; k++) {
      if (r.next() < 0.18) continue;
      const [h, thick] = [r.range(0.14, 0.32), r.range(0.03, 0.05)];
      const color = [0x23382a, 0x4a2c14, 0x9fb1b4, 0x5a1712, 0x1e2f44][r.int(5)];
      s.put([x + r.range(-0.02, 0.02), y, -d + 0.15 + k * 0.16], [0, 0, 0], 1, () => s.lathe([[0, 0], [thick, 0.004], [thick, h * 0.6], [thick * 0.35, h * 0.78], [thick * 0.35, h], [0, h]], { mat: 'lacquer', color }, { round: 10 }));
    }
  } else if (i === 1 || i === 3) {
    // Fruit in heaps on trays. The only bright things on the street that aren't lit.
    for (let k = 0; k < 4; k++) {
      const [cx, color] = [lerp(-w + 0.35, w - 0.35, k / 3), [0xb5451b, 0x7d9a2c, 0x9e1b1b, 0xc78a1d][(k + i) % 4]];
      s.box(cx - 0.27, y, -d + 0.06, cx + 0.27, y + 0.05, d - 0.06, { mat: 'steel', color: 0x3a3c3d }, 0.01);
      for (let n = 0; n < 22; n++) {
        const [a, q] = [r.range(0, TAU), Math.sqrt(r.next())];
        s.ball([cx + Math.cos(a) * q * 0.2, y + 0.08 + (1 - q) * 0.13, Math.sin(a) * q * (d - 0.2)], r.range(0.034, 0.045), { mat: 'lacquer', color: blend(color, 0x2a1a08, r.range(0, 0.25)) }, 8);
      }
    }
  } else {
    // Secondhand heads: helmets, old sets, coils of wire.
    for (let k = 0; k < 6; k++) {
      const x = lerp(-w + 0.25, w - 0.25, k / 5);
      s.put([x, y, r.range(-d * 0.4, d * 0.4)], [0, r.range(-40, 40), 0], 1, () => {
        if (k % 3 === 0) s.lathe([[0.1, 0], [0.125, 0.05], [0.13, 0.13], [0.1, 0.22], [0.04, 0.265], [0, 0.27]], { mat: 'lacquer', color: [0x1d1f22, 0x8b8d8c][k % 2] }, { round: 18 });
        else if (k % 3 === 1) {
          s.box(-0.17, 0, -0.13, 0.17, 0.25, 0.13, PLASTIC(0x2c2d2b), 0.03);
          s.grid(1, 1, (u, v) => [lerp(-0.12, 0.12, u), lerp(0.05, 0.21, v), 0.134], { mat: 'pane', color: 0x3f6a78, uv: (u, v) => [u + k * 16, v] }, () => [0, 0, -9]);
        } else for (let q = 0; q < 4; q++) s.tube(Array.from({ length: 17 }, (_, n): V3 => [Math.cos((n / 16) * TAU) * 0.11, 0.015 + q * 0.026, Math.sin((n / 16) * TAU) * 0.11]), 0.013, CABLE, 5);
      });
    }
  }
}

/** The noodle bar: a menu that lights the counter, a hood that has seen a lot of fat, stools, bottles. */
function bar(s: Shape): void {
  s.put([-21.8, 3.2, 0.5], [0, 90, 0], 1, () => {
    s.box(-3.5, -0.42, -0.1, 3.5, 0.42, 0.04, DARK, 0.02);
    s.grid(1, 1, (u, v) => [lerp(-3.44, 3.44, u), lerp(-0.38, 0.38, v), 0.05], ART.at('board', { mat: 'lightbox', color: 0xfff1d6 }), () => [0, 0, -9]);
  });
  // The hood over the kitchen, and its duct through the roof.
  s.grid(8, 2, (u, v) => {
    const [x, z] = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map((c) => c as [number, number])[Math.min(4, Math.round(u * 4))];
    const k = v === 0 ? 1 : v < 0.75 ? 1 : 0.35;
    return [-26 + x * 0.9 * k, [2.1, 2.25, 3.1][Math.round(v * 2)], 0.4 + z * 3 * k];
  }, { mat: 'steel', color: 0x8a8c8b }, () => [-26, 2.4, 0.4]);
  s.box(-26.4, 3.05, -0.1, -25.6, 4.1, 0.9, { mat: 'steel', color: 0x8a8c8b }, 0.02);
  for (const z of [-2.5, -1, 0.5, 2, 3.5]) s.put([-20.25, 0, z], [0, 0, 0], 1, () => {
    s.lathe([[0.2, 0.62], [0.215, 0.64], [0.21, 0.69], [0.15, 0.705], [0, 0.705]], { mat: 'lacquer', color: 0x7d1812 }, { round: 18 });
    s.lathe([[0.2, 0], [0.19, 0.03], [0.04, 0.05], [0.035, 0.62]], STEEL, { round: 14 });
  });
  const r = s.rng;
  for (let z = -2.9; z < 4; z += 0.17) if (r.next() < 0.75) s.put([-21.65, 1.02, z], [0, 0, 0], 1, () => {
    const h = r.range(0.16, 0.3);
    s.lathe([[0, 0], [0.034, 0.003], [0.034, h * 0.6], [0.013, h * 0.8], [0.013, h], [0, h]], { mat: 'lacquer', color: [0x6b2510, 0x20301f, 0xb8b5a6, 0x3c1508][r.int(4)] }, { round: 9 });
  });
  // A cloth over the opening, in five strips, and lanterns of plain paper.
  for (let k = 0; k < 6; k++) s.grid(5, 5, (u, v) => [-13.82 + Math.sin(u * 4 + k) * 0.02, 3 - v * 0.62, -3.9 + (k + u * 0.94) * 0.75], { mat: 'cloth', color: 0x47150f, sway: (_, v) => v * 0.08 });
  for (const z of [-5.4, 6.7]) s.put([-13.4, 2.55, z], [0, 0, 0], 1, () => {
    s.lathe([[0.09, -0.34], [0.2, -0.26], [0.25, 0], [0.2, 0.26], [0.09, 0.34]], { mat: 'neon', color: 0xff8a4a }, { round: 18, ribs: 0, fine: 3 });
    for (const y of [-0.36, 0.34]) s.lathe([[0.1, y], [0.1, y + 0.04]], DARK, { round: 14 });
    s.tube([[0, 0.36, 0], [0, 0.8, 0], [-0.55, 0.85, 0]], 0.012, CABLE, 4);
  });
  // Outside: coolers in a row over the south door, a gas bottle cage, posters.
  for (const x of [-26.5, -25.2, -17]) s.put([x, 3.2, 10], [0, 0, 0], 1, () => cooler(s, r.next()));
  posters(s, [-13.95, 1.75, 8.1], 90, 3, 5);
  posters(s, [-13.95, 1.8, -5.8], 90, 2, 1);
}

/** Bills pasted over older bills. */
function posters(s: Shape, at: V3, turn: number, n: number, first: number): void {
  const r = s.rng;
  s.put(at, [0, turn, 0], 1, () => {
    for (let k = 0; k < n; k++) for (let layer = 0; layer < 2; layer++) s.put([(k - (n - 1) / 2) * 0.72 + r.range(-0.08, 0.08), r.range(-0.12, 0.12), 0.012 + layer * 0.006 + k * 0.002], [0, 0, r.range(-5, 5)], 1, () => {
      s.grid(4, 5, (u, v) => [(u - 0.5) * 0.62, (v - 0.5) * 0.89, 0.008 * Math.sin(u * 9 + k) * Math.sin(v * 7)], ART.at(`bill${(first + k * 3 + layer * 5) % 8}` as 'bill0', { mat: 'art', color: 0x8a8274 }), () => [0, 0, -9]);
    });
  });
}

/** The company's own front: fins of black steel, a canopy with a line of light, glass that starts above eye level. */
function office(s: Shape): void {
  const fin: Paint = { mat: 'steel', color: 0x24262a };
  for (const x of [-7.9, -7.05, -2.9, -0.4, 1.2, 4.8, 6, 12.1, 13, 13.9]) s.box(x - 0.05, 0, -8, x + 0.05, 8.9, -7.72, fin, 0.012);
  s.box(1.3, 2.75, -8, 4.7, 2.95, -5.9, fin, 0.03);
  // Thin lines of light set into its underside.
  for (const z of [-7.45, -6.95, -6.45]) s.box(1.55, 2.735, z - 0.03, 4.45, 2.752, z + 0.03, { mat: 'neon', color: 0xc9dcff }, 0.004);
  for (const y of [3.95, 8.3]) s.box(-8, y, -8, 8.5, y + 0.14, -7.8, { mat: 'steel', color: 0x3a3c40 }, 0.02);
  // A dull sheet with the company's claim in thin light.
  s.box(-3.3, 3.2, -7.98, 1, 3.8, -7.9, fin, 0.01);
  s.grid(1, 1, (u, v) => [lerp(-3.2, 0.95, u), lerp(3.25, 3.75, v), -7.89], ART.at('claim', { mat: 'lightbox', color: 0xa8c4ff }), () => [0, 0, -99]);
  // Pipes and coolers on its blind sides.
  s.put([-8, 0, -12], [0, -90, 0], 1, () => side(s, 8, 8.1, 0));
  s.put([14, 0, -12], [0, 90, 0], 1, () => side(s, 7, 8.1, 1));
  s.put([-7.8, 0, -26], [0, 180, 0], 1, () => side(s, 4, 8.1, 2));
  posters(s, [-7.72 + 0.02, 1.7, -7.985], 0, 1, 3);
  posters(s, [5.4, 1.6, -7.985], 0, 1, 6);
}

/** Ducts, pipes and coolers on a wall, from x = 0 on. High enough to walk under. */
function side(s: Shape, long: number, top: number, kind: number): void {
  const r = s.rng;
  s.box(0.6 + kind, 2.6, 0, 1.15 + kind, top - 0.6, 0.5, { mat: 'steel', color: 0x707370 }, 0.02);
  for (let y = 3.2; y < top - 0.8; y += 1.1) s.box(0.56 + kind, y, 0, 1.19 + kind, y + 0.05, 0.53, STEEL, 0.008);
  for (let x = 2.2 + kind * 0.6; x < long; x += r.range(1.2, 2)) {
    if (r.next() < 0.5) s.put([x, r.range(2.9, top - 1), 0], [0, 0, 0], 1, () => cooler(s, r.next()));
    else s.tube([[x, 0.2, 0.08], [x, top - 0.3, 0.08]], 0.04, RUST, 7);
  }
  for (let k = 0; k < 4; k++) s.tube(hang([0, 2.9 + k * 0.07, 0.06], [long, 3.1 + k * 0.05, 0.06], 0.22, 14), 0.014, CABLE, 4);
}

/** Shutters down for the night, each with its fascia. The workshop's west side, seen across the plaza. */
function workshop(s: Shape): void {
  s.put([18, 0, 5.6], [0, -90, 0], 1, () => {
    for (let k = 0; k < 4; k++) s.put([1.9 + k * 3.35, 0, 0], [0, 0, 0], 1, () => shop(s, k));
  });
  s.put([-14, 0, -11.6], [0, 90, 0], 1, () => {
    for (let k = 0; k < 3; k++) s.put([1.9 + k * 3.6, 0, 0], [0, 0, 0], 1, () => shop(s, (k + 2) % 4));
  });
  s.put([-19, 0, -11], [0, 0, 0], 1, () => shop(s, 1));
}
function shop(s: Shape, k: number): void {
  const r = s.rng;
  s.box(-1.4, 0.02, 0, 1.4, 2.5, 0.05, { mat: 'shutter', color: [0x6d7073, 0x4f5a5c, 0x75706a, 0x5a5550][k] }, 0.005);
  for (const x of [-1.48, 1.4]) s.box(x, 0, 0, x + 0.08, 2.55, 0.12, STEEL, 0.01);
  s.box(-1.5, 2.5, 0, 1.5, 2.85, 0.3, DARK, 0.03);
  s.box(-1.4, 0.02, 0.05, 1.4, 0.1, 0.08, STEEL, 0.01);
  s.box(-0.12, 0.3, 0.05, 0.12, 0.36, 0.075, STEEL, 0.006);
  s.box(-1.5, 2.9, 0.02, 1.5, 3.36, 0.16, DARK, 0.02);
  s.grid(1, 1, (u, v) => [lerp(-1.47, 1.47, u), lerp(2.93, 3.33, v), 0.166], ART.at(`fascia${k}` as 'fascia0', { mat: 'art', color: 0x5f5b50 }), () => [0, 0, -9]);
  if (r.next() < 0.7) s.put([r.range(-0.9, 0.9), 4.2, 0], [0, 0, 0], 1, () => cooler(s, r.next()));
}

/** Where the fountain was: a four-sided screen on a steel foot, with a tangle at its feet. */
function column(s: Shape): void {
  const [x, z, w] = [1.5, 7.9, 0.62];
  s.box(x - w - 0.06, 1.3, z - w - 0.06, x + w + 0.06, 1.62, z + w + 0.06, DARK, 0.03);
  s.box(x - w, 1.6, z - w, x + w, 6.1, z + w, { mat: 'rubber', color: 0x0a0a0b }, 0.02);
  for (const turn of [0, 90, 180, 270]) s.put([x, 3.85, z], [0, turn, 0], 1, () => {
    s.grid(1, 1, (u, v) => [lerp(-w + 0.04, w - 0.04, u), lerp(-2.15, 2.15, v), w + 0.012], { mat: 'screen', color: 0xffd9c2, uv: (u, v) => [2 + turn / 90 + u * 0.999, v] }, () => [0, 0, -9]);
  });
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.box(x + i * w - 0.05, 1.5, z + j * w - 0.05, x + i * w + 0.05, 6.2, z + j * w + 0.05, STEEL, 0.012);
  s.box(x - w - 0.1, 6.1, z - w - 0.1, x + w + 0.1, 6.24, z + w + 0.1, STEEL, 0.02);
  const r = s.rng;
  for (let k = 0; k < 9; k++) {
    const a = r.range(0, TAU);
    s.tube(hang([x + Math.cos(a) * 0.6, 1.35, z + Math.sin(a) * 0.6], [x + Math.cos(a) * r.range(1.2, 2), 0.14, z + Math.sin(a) * r.range(1.2, 2)], r.range(0.1, 0.4), 8), 0.02, CABLE, 5);
  }
}

/** Across the water, on the houses of the far bank: large signs, far enough away that only their outline counts. */
function bank(s: Shape): void {
  const signs: [x: number, y: number, w: number, h: number, color: number, says: string][] = [
    [-49, 14, 9, 2.6, 0xff2d3d, 'SEND'], [-31, 27, 3, 15, 0x3df0ff, 'MOON'], [-14, 11, 7, 2.2, 0xffa21f, 'LAST'], [4, 20, 3.2, 14, 0xff4fa0, 'ZONE'], [21, 33, 11, 3.4, 0x4dff9a, 'NEMO'],
    [39, 10, 8, 2.4, 0xfff3d8, 'DOORS'], [57, 22, 3, 12, 0xff5a1f, 'HOTEL'], [74, 13, 9, 2.6, 0x6a8dff, 'MOTHS'], [-67, 23, 3.2, 14, 0xffd23f, 'SALT'], [-84, 9, 8, 2.4, 0x35e0c0, 'TRAMS'], [92, 26, 3, 13, 0xff2f8e, 'ROSE'], [-102, 15, 9, 2.6, 0xffffff, 'NORTH'],
  ];
  for (const [x, y, w, h, color, says] of signs) s.put([x, y, 63.4], [0, 180, 0], 1, () => {
    s.box(-w / 2, -h / 2, -0.4, w / 2, h / 2, 0, { mat: 'steel', color: 0x141517 }, 0.05);
    const tall = h > w;
    const n = says.length;
    const [cw, ch] = tall ? [w * 0.6, h / n] : [(w * 0.94) / n, h];
    for (let i = 0; i < n; i++) for (const line of tubesOf(says[i], tall ? -cw / 2 : (i - n / 2 + 0.14) * cw, tall ? h / 2 - (i + 0.86) * ch : -h * 0.34, tall ? cw : cw * 0.72, tall ? ch * 0.72 : h * 0.68)) s.put([0, 0, 0.2], [0, 0, 0], 1, () => s.tube(line, 0.11, { mat: 'neon', color }, 5));
    const [a, b] = [w / 2 - 0.15, h / 2 - 0.15];
    s.tube([[-a, -b, 0.15], [a, -b, 0.15], [a, b, 0.15], [-a, b, 0.15], [-a, -b, 0.15]], 0.07, { mat: 'neon', color: blend(color, 0xffffff, 0.3) }, 5);
  });
  for (let k = 0; k < 26; k++) s.put([-120 + k * 9.6, 3 + (k % 3) * 1.4, 64.9], [0, 180, 0], 3.2, () => little(s, k % 8, 0.9, 0.9));
}

/** Along the water: a rail on the wall, lamps, a ladder down, rings for boats nobody ties up. */
function canal(s: Shape): void {
  for (const y of [1.42, 1.78]) s.tube([[-30, y, 22.78], [30, y, 22.78]], 0.028, STEEL, 7);
  for (let x = -29; x <= 29; x += 2) s.tube([[x, 1, 22.78], [x, 1.8, 22.78]], 0.024, STEEL, 6);
  for (const x of [-20, -4, 4, 20]) {
    s.tube([[x, 1.05, 22.8], [x, 1.98, 22.8], [x, 2.02, 22.6]], 0.03, DARK, 7);
  }
}

function alleys(s: Shape): void {
  const r = s.rng;
  // Bags, crates and a wheelie bin where nobody walks.
  const bag = (x: number, z: number, k: number): void => {
    const lumps = r.range(0, 9);
    s.grid(12, 8, (u, v) => {
      const [a, b] = [u * TAU, v * Math.PI];
      const q = k * (1 + 0.12 * Math.sin(a * 5 + lumps) * Math.sin(b * 4 + lumps) + 0.05 * Math.sin(a * 11));
      const y = Math.cos(b) * q * 0.85;
      return [x + Math.cos(a) * Math.sin(b) * q, Math.max(0.01, k * 0.62 + y + (v < 0.12 ? 0.16 * k : 0)), z + Math.sin(a) * Math.sin(b) * q];
    }, { mat: 'lacquer', color: 0x0e0f10 }, () => [x, k * 0.6, z]);
  };
  for (const [x, z, k] of [[-13.4, -20.6, 0.34], [-13.2, -20, 0.28], [-8.7, -14.1, 0.33], [-8.6, -13.5, 0.25], [17.5, -10.4, 0.34], [17.4, -9.8, 0.27], [13.05, -29.3, 0.3], [13.4, -28.9, 0.34]]) bag(x, z, k);
  for (const [x, z, t] of [[-13.6, -18.4, 8], [-13.6, -17.9, 3], [17.6, -5.2, 90], [-14.6, 7.4, 85]]) crate(s, [x, 0, z], t, [0x39566a, 0x6e6a5e][r.int(2)]);
  // Pipes that cross the alleys overhead.
  for (const [z, y] of [[-12.4, 4.9], [-21.4, 6.2]]) s.tube([[-14, y, z], [-8, y, z]], 0.08, RUST, 8);
  s.tube([[14, 6.4, -12], [18, 6.4, -12]], 0.1, RUST, 8);
}

/** Cables between the houses, black against the smog. */
function overhead(s: Shape): void {
  const r = s.rng;
  const spans: [V3, V3, number][] = [
    [[-14, 4.9, 7], [18, 5.6, 5], 5], [[-14, 5, -6], [-8, 7.6, -8], 6], [[14, 7.8, -9], [18, 5.8, -6], 6], [[-28, 5, 9.6], [-30, 9, 20], 3],
    [[18, 5.7, -12], [14, 8.2, -20], 4], [[-14, 5.6, -22], [-8, 8, -24], 5], [[-6, 8.2, -26], [-2, 10, -30], 4], [[-14, 6.3, 2.6], [2.4, 6.2, 7.9], 3], [[18, 5.6, 1], [2.2, 6.2, 7.9], 3],
  ];
  for (const [a, b, n] of spans) for (let k = 0; k < n; k++) s.tube(hang([a[0], a[1] + r.range(-0.2, 0.2), a[2] + r.range(-0.3, 0.3)], [b[0], b[1] + r.range(-0.2, 0.2), b[2] + r.range(-0.3, 0.3)], r.range(0.25, 1.1), 14), r.range(0.008, 0.018), CABLE, 4);
}

function roofs(s: Shape): void {
  const r = s.rng;
  // Dishes on the masts that stand on every roof, and vents.
  for (const [x, y, z, k, turn] of [[-24.7, 8, -3.8, 0.7, 160], [-20.2, 9.7, -21.5, 0.9, 200], [24.5, 10.9, -22, 1.1, 170], [-18.9, 7.6, 4.7, 0.45, 150]]) {
    s.tube([[x, y - 2.4, z], [x, y, z]], 0.05, STEEL, 8);
    s.put([x, y, z], [0, turn, 0], 1, () => s.put([0, 0, 0], [0, 62, 0], 1, () => {
      s.lathe([[0, 0], [k * 0.4, k * 0.05], [k * 0.75, k * 0.17], [k, k * 0.31]], WHITE, { round: 24, up: true });
      s.tube([[k * 0.5, k * 0.08, 0], [0, k * 0.75, 0]], 0.012, STEEL, 4);
      s.ball([0, k * 0.78, 0], 0.05, DARK, 8);
    }));
  }
  for (const [x, y, z] of [[-26.5, 6.5, -15.2], [4, 9.6, -22.5], [26, 7.7, -5.5], [24.3, 6.7, 2.2]]) s.put([x, y, z], [0, 0, 0], 1, () => {
    s.lathe([[0.5, 0], [0.5, 0.9], [0.62, 0.92], [0.62, 1.5], [0.5, 1.56], [0.2, 1.8], [0, 1.82]], { mat: 'steel', color: 0x7a7c78 }, { round: 22 });
  });
  for (const [x0, y, z0, x1, z1] of [[-26, 4.4, -1, -16, -1], [-28, 5.2, -13, -16, -13], [-7, 8.4, -13, 8, -13], [19, 5.6, -12, 29, -12]]) for (let k = 0; k < 3; k++) s.tube([[x0, y + 0.14, z0 + k * 0.17], [x1, y + 0.14, z1 + k * 0.17]], 0.045, k === 1 ? RUST : STEEL, 7);
  for (const [x, y, z] of [[-24, 5.7, -3.9], [-2.4, 10.65, -20], [25, 8.6, -21]]) s.put([x, y - 0.1, z], [0, r.range(0, 90), 0], 1, () => cooler(s, 0.4));
}
