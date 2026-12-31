/**
 * Coral exchange. An old seaside town with a trading house on top of it: limewash, shells and boats below, turquoise glass and brass above.
 * Its shape is the scallop. Its odd things are an abacus as wide as the building, a nautilus cut open, and the gilded bones of a whale.
 */
import { arch, awning, each, FRONTS, heap, onFront, ring, stalls, string } from './common.ts';
import { ART } from './art.ts';
import { add, blend, curve, hang, lerp, Shape, TAU, type Paint, type V3 } from './shape.ts';

const CORAL = 0xd8492f;
const BLUSH = 0xe98a68;
const SHELL = 0xf2dfc8;
const SEA = 0x0a8d9c;
const DEEP = 0x0a5568;
const BRASS = 0xd0922c;
const brass: Paint = { mat: 'metal', color: BRASS };
const glass: Paint = { mat: 'glass', color: 0x138f94 };

/** A scallop standing on its hinge, leaning out of a wall. */
function scallop(s: Shape, r: number, lean: number, ribs: number, inside: number, edge: Paint | null = brass): void {
  const bump = (u: number): number => Math.abs(Math.cos(u * ribs * Math.PI));
  const at = (u: number, v: number): V3 => {
    const a = lerp(Math.PI * 1.04, -Math.PI * 0.04, u);
    const k = v * r * (1 + 0.07 * bump(u) * v) * (0.82 + 0.18 * Math.sin(a));
    return [Math.cos(a) * k, Math.sin(a) * k, lean * v ** 1.8 + 0.09 * r * (bump(u) - 0.5) * v];
  };
  s.grid(ribs * (r < 1 ? 3 : 6), r < 1 ? 4 : 8, at, { mat: 'paint', color: (u, v) => blend(blend(inside, SHELL, 0.75 * (1 - v) + 0.3 * (1 - bump(u))), CORAL, v > 0.85 ? 0.5 : 0) });
  if (edge) s.tube(Array.from({ length: ribs * 4 + 1 }, (_, i) => at(i / (ribs * 4), 1)), 0.03 * Math.sqrt(r), edge, 5);
  s.ball([0, 0.02, 0.05], r * 0.13, edge ?? brass, r < 1 ? 6 : 10);
}

/** The shell in the fountain. One side is gone, so its rooms show. */
function nautilus(s: Shape, r: number): void {
  const turns = 2.7;
  const outer = (a: number): number => r * Math.exp((-a / TAU) * Math.log(2.9));
  const spot = (a: number): { c: V3; half: number; out: V3 } => {
    const [o, i] = [outer(a), outer(a + TAU)];
    const out: V3 = [Math.cos(a + 0.5), Math.sin(a + 0.5), 0];
    return { c: [out[0] * ((o + i) / 2), out[1] * ((o + i) / 2), 0], half: (o - i) / 2, out };
  };
  const wall = (a: number, turn: number, k = 1): V3 => {
    const { c, half, out } = spot(a);
    const x = Math.cos(turn) * half * k;
    return [c[0] + out[0] * x, c[1] + out[1] * x, -Math.sin(turn) * half * 0.95 * k];
  };
  const stripes = (u: number, v: number): number => {
    const a = u * turns * TAU;
    const flame = Math.sin(a * 9) * 0.5 + 0.5;
    return blend(SHELL, 0xd9472f, flame > 0.45 + 0.4 * Math.abs(v * 2 - 1) && a < 5 ? 0.95 : 0.08);
  };
  s.grid(130, 14, (u, v) => wall(u * turns * TAU, v * Math.PI), { mat: 'paint', color: stripes });
  s.grid(130, 14, (u, v) => wall(u * turns * TAU, v * Math.PI, 0.96), { mat: 'pearl', color: 0xffd9cf });
  for (const side of [0, Math.PI]) s.tube(Array.from({ length: 150 }, (_, i) => wall((i / 149) * turns * TAU, side, 0.98)), (t) => 0.055 * Math.exp(-t * 2.3) + 0.008, brass, 6);
  // Walls between the rooms, each a bowl of glass.
  for (let i = 0; i < 30; i++) {
    const a = 1.35 + i * 0.36;
    const { half } = spot(a);
    s.grid(10, 6, (u, v) => {
      const p = wall(a, u * Math.PI, v * 0.95);
      const back = Math.sqrt(1 - v * v * 0.9) * half * 0.55;
      return [p[0] - Math.sin(a + 0.5) * back, p[1] + Math.cos(a + 0.5) * back, p[2]];
    }, i % 5 === 2 ? brass : { mat: 'glass', color: i % 2 ? 0x1fb5b0 : 0x0f8791 });
  }
}

/** A bead with a belly and a waist, as on an abacus. */
function bead(s: Shape, y: number, r: number, paint: Paint): void {
  s.put([0, y, 0], [0, 0, 0], 1, () => s.lathe([[0.05, -r * 0.55], [r * 0.45, -r * 0.5], [r, -0.05], [r, 0.05], [r * 0.45, r * 0.5], [0.05, r * 0.55]], paint, { round: 14 }));
}

function abacus(s: Shape, w: number, h: number): void {
  const wood: Paint = { mat: 'lacquer', color: 0xc93a2b };
  for (const y of [0, h * 0.68, h]) s.box(-0.25, y - 0.16, -0.22, w + 0.25, y + 0.16, 0.22, wood, 0.05);
  for (const x of [0, w]) s.box(x - 0.2, -0.3, -0.26, x + 0.2, h + 0.35, 0.26, wood, 0.05);
  for (const x of [0, w]) for (const y of [0, h * 0.68, h]) s.box(x - 0.27, y - 0.24, -0.3, x + 0.27, y + 0.24, 0.3, brass, 0.03);
  const rods = Math.round(w / 1.12);
  const r = 0.47;
  for (let i = 0; i < rods; i++) s.put([((i + 0.5) * w) / rods, 0, 0], [0, 0, 0], 1, () => {
    s.tube([[0, 0, 0], [0, h, 0]], 0.045, brass, 6);
    const up = s.rng.int(5);
    for (let k = 0; k < 4; k++) {
      const y = 0.16 + r * 0.55 + k * r * 1.12 + (k >= up ? h * 0.68 - 0.32 - r * 1.12 * 4 : 0);
      const c = [0xd8492f, 0xd8492f, 0xf2dfc8, 0xe98a68][k];
      bead(s, y, r, { mat: k === 2 ? 'pearl' : 'lacquer', color: c });
    }
    bead(s, h * 0.68 + 0.16 + r * 0.55 + (s.rng.next() < 0.5 ? h * 0.32 - 0.32 - r * 1.1 : 0), r, { mat: 'glass', color: 0x0b8f9e });
  });
}

/** A fishing boat, bow at +x. */
function boat(s: Shape, long: number, hull: number, band: number): void {
  const at = (u: number, v: number, k = 1): V3 => {
    const x = (u - 0.5) * 2;
    const full = Math.max(0, 1 - Math.abs(x) ** 2.6);
    const a = lerp(-1, 1, v);
    const beam = long * 0.17 * full * k;
    const keel = long * 0.13 * (0.55 + 0.45 * full) * k;
    const sheer = long * 0.075 * x * x;
    return [x * long * 0.5 * (0.94 + 0.06 * Math.abs(a)), sheer - keel * (1 - Math.abs(a) ** 2.2), Math.sign(a) * beam * Math.abs(a) ** 0.6];
  };
  s.grid(28, 16, (u, v) => at(u, v), { mat: 'paint', color: (_, v) => { const a = Math.abs(v * 2 - 1); return a > 0.86 ? SHELL : a > 0.68 ? band : a > 0.6 ? SHELL : hull; } });
  s.grid(28, 10, (u, v) => add(at(u, v, 0.94), [0, 0.02, 0]), { mat: 'wood', color: 0xb98a5c });
  for (const v of [0, 1]) s.tube(Array.from({ length: 29 }, (_, i) => at(i / 28, v)), 0.05, { mat: 'wood', color: 0x9a5b38 }, 6);
  for (const x of [-0.2, 0.05, 0.25]) s.box(x * long - 0.12, -0.1, -long * 0.15, x * long + 0.12, -0.04, long * 0.15, { mat: 'wood', color: 0xc99a68 });
  // The eye that sees the way home.
  for (const z of [1, -1]) s.put([long * 0.36, 0.0, z * long * 0.098], [0, z > 0 ? 24 : 156, 0], 1, () => {
    s.plate(ring(0.17, 0, 16).slice(1).map(([x, y]) => [x * 1.5, y] as const), 0.03, { mat: 'paint', color: SHELL });
    s.plate(ring(0.085, 0, 12).slice(1).map(([x, y]) => [x, y] as const), 0.06, { mat: 'paint', color: DEEP });
  });
}

/** What is left of a whale, covered in brass. Nose at +x. */
function whale(s: Shape, long: number): void {
  const spine = (t: number): V3 => [lerp(-0.5, 0.36, t) * long, Math.sin(t * 2.6) * long * 0.07 - 0.02 * long, Math.sin(t * 3.4 + 0.4) * long * 0.05];
  const line = Array.from({ length: 41 }, (_, i) => spine(i / 40));
  s.tube(line, (t) => long * (0.006 + 0.009 * Math.sin(Math.min(1, t * 1.1) * Math.PI)), brass, 7);
  for (let i = 3; i < 40; i++) {
    const p = spine(i / 40);
    const r = long * (0.011 + 0.015 * Math.sin((i / 40) * Math.PI));
    s.put(p, [0, 0, 0], 1, () => {
      s.box(-r * 0.3, -r, -r * 0.8, r * 0.3, r, r * 0.8, brass, 0.03);
      s.box(-r * 0.22, r * 0.5, -0.03, r * 0.22, r * 2.6, 0.03, brass, 0.01);
    });
  }
  for (let i = 0; i < 13; i++) {
    const t = 0.5 + i * 0.037;
    const p = spine(t);
    const big = long * 0.135 * Math.sin(0.55 + (i / 12) * 2.1);
    for (const side of [1, -1]) {
      s.tube(curve([p, add(p, [0.1, 0.06 * big, side * big * 0.55]), add(p, [-0.1 * big, -0.7 * big, side * big * 0.82]), add(p, [-0.35 * big, -1.45 * big, side * big * 0.28])], 5), (k) => long * 0.0052 * (1.15 - k * 0.75), brass, 6);
    }
  }
  // Skull and jaws.
  const head = spine(1);
  s.put(head, [0, 0, -4], long, () => {
    s.grid(14, 10, (u, v) => {
      const a = (v - 0.5) * Math.PI;
      const w = 0.055 * (1 - u) ** 0.6 + 0.012;
      return [u * 0.2 - 0.01, 0.028 * Math.cos(a) * (1.4 - u) + 0.03 * u * (1 - u), Math.sin(a) * w];
    }, brass);
    for (const side of [1, -1]) s.tube(curve([[0, -0.015, side * 0.055], [0.07, -0.065, side * 0.075], [0.16, -0.05, side * 0.045], [0.205, -0.02, 0]], 6), 0.0055, brass, 6);
  });
  // Flukes.
  s.put(spine(0), [90, 0, 0], long, () => s.plate([[0.02, -0.012], [0.02, 0.012], [-0.03, 0.07], [-0.075, 0.12], [-0.06, 0.04], [-0.045, 0], [-0.06, -0.04], [-0.075, -0.12], [-0.03, -0.07]], 0.006, brass));
}

/** A ribbed dome with a point on it. */
function dome(s: Shape, r: number, h: number, paint: Paint, ribs = 16): void {
  const profile = Array.from({ length: 13 }, (_, i) => {
    const a = (i / 12) * Math.PI * 0.5;
    return [Math.max(0.02, Math.cos(a) * r * (1 + 0.08 * Math.sin(a * 2))), Math.sin(a) * h] as const;
  });
  s.lathe(profile, paint, { round: ribs * 4, ribs, deep: 0.035 });
  for (let i = 0; i < ribs; i++) s.tube(profile.map(([q, y]) => [Math.cos(((i + 0.5) / ribs) * TAU) * q * 1.0, y, Math.sin(((i + 0.5) / ribs) * TAU) * q * 1.0] as V3), 0.012 * r, brass, 4);
  s.lathe([[r * 1.06, -0.25], [r * 1.1, 0], [r * 1.04, 0.2]], brass, { round: 40 });
  s.put([0, h, 0], [0, 0, 0], r * 0.16, () => s.lathe([[0.5, -0.2], [0.7, 0.2], [0.2, 0.5], [0.55, 1], [0.12, 1.5], [0.05, 3.4]], brass, { round: 14, fine: 3 }));
}

/** An arched window with its shutters. */
function windowOf(s: Shape, w: number, h: number, shut: number): void {
  const o = arch(w, h);
  s.put([0, 0, 0.03], [0, 0, 0], 1, () => s.plate(o, 0.02, glass));
  s.tube([...o.map(([x, y]) => [x, y, 0.05] as V3), [o[0][0], o[0][1], 0.05]], 0.06, { mat: 'paint', color: SHELL }, 5);
  s.box(-w * 0.62, -0.16, 0, w * 0.62, -0.02, 0.32, { mat: 'paint', color: SHELL }, 0.03);
  s.box(-0.03, 0, 0.03, 0.03, h - 0.05, 0.08, brass);
  s.box(-w / 2, h * 0.52, 0.03, w / 2, h * 0.52 + 0.05, 0.08, brass);
  if (shut > 0) for (const side of [-1, 1]) s.put([(side * w) / 2, 0, 0.07], [0, side * -shut, 0], 1, () => {
    const c = blend(SEA, DEEP, s.rng.next() * 0.7);
    s.box(side > 0 ? 0.02 : -w * 0.48, 0, 0, side > 0 ? w * 0.48 : -0.02, h * 0.72, 0.05, { mat: 'wood', color: c, uv: (a, b) => [b * h, a] });
  });
}

export function coral(s: Shape): void {
  // Awnings and what is sold under them.
  const stripe = (c: number) => (u: number): number => (Math.floor(u * 7.99) % 2 ? SHELL : c);
  stalls(s, (i, w, d, second) => {
    const c = second ? CORAL : SEA;
    awning(s, -w - 0.35, -d - 0.35, w + 0.35, d + 0.35, 2.62, { top: { mat: 'cloth', color: stripe(c) }, sag: 0.16, hem: 0.36, bite: 2.2, hemPaint: { mat: 'cloth', color: c } });
    const wares: [number[], number][] = [[[0xff8a3c, 0xff6f4a, 0xffb347], 0.075], [[0x0b8f9e, 0x6fd0c4, 0x0e7f8c], 0.09], [[0xf2dfc8, 0xf9c3ac, 0xe98a68], 0.07]];
    [-1.1, 0, 1.1].forEach((x, k) => {
      const [colors, r] = wares[(i + k) % 3];
      s.box(x - 0.48, 0.92, -0.42, x + 0.48, 1.0, 0.42, { mat: 'wood', color: 0xb27a4c });
      if ((i + k) % 4 === 3) for (let j = 0; j < 6; j++) s.put([x + s.rng.range(-0.3, 0.3), 1.0, s.rng.range(-0.25, 0.25)], [-60 + s.rng.range(-15, 15), s.rng.range(0, 360), 0], 1, () => scallop(s, 0.15, 0.03, 7, BLUSH, null));
      else heap(s, x, 0, 0.86, 0.74, r, colors, (i + k) % 3 === 1 ? 'glass' : 'paint');
    });
  });
  // The noodle bar's awning, and a shell over its counter.
  awning(s, -14, -5, -12.1, 7, 3.2, { top: { mat: 'cloth', color: (_, v) => (Math.floor(v * 23.99) % 2 ? SHELL : CORAL) }, sag: 0.05, hem: 0.42, bite: 2, hemPaint: { mat: 'cloth', color: CORAL } });

  // The nautilus on its brass foot.
  s.put([1.5, 1.3, 7.9], [0, 0, 0], 1, () => {
    s.lathe([[0.85, 0], [0.8, 0.12], [0.42, 0.3], [0.2, 0.75], [0.17, 1.1], [0.34, 1.35], [0.1, 1.5]], brass, { round: 24, fine: 3 });
    for (let i = 0; i < 5; i++) s.put([0, 1.05, 0], [0, i * 72, 0], 1, () => s.tube(curve([[0.15, 0, 0], [0.7, 0.05, 0], [1.0, 0.5, 0], [0.75, 0.95, 0]], 6), (t) => 0.06 * (1.2 - t), brass, 6));
  });
  s.put([1.45, 5.05, 7.9], [-4, 10, -14], 1, () => nautilus(s, 2.75));

  // The exchange: its abacus, and shells over everything that opens.
  s.put([-7, 10, -8.2], [0, 0, 0], 1, () => abacus(s, 20, 4.9));
  for (const x of [-7, -0.4, 6.3, 13]) {
    s.box(x - 0.13, 8.9, -8.33, x + 0.13, 9.9, -8.07, brass, 0.03);
    s.tube([[x, 13.6, -8.4], [x, 9, -10.6]], 0.05, brass, 5);
  }
  s.put([3, 2.7, -7.98], [0, 0, 0], 1, () => scallop(s, 2.05, 1.15, 11, BLUSH));
  for (const [x, y, r] of [[-5, 3.0, 1.55], [-3.9, 7.15, 1.2], [1.9, 7.15, 1.2], [10.7, 6.5, 1.35]]) s.put([x, y, -7.98], [0, 0, 0], 1, () => scallop(s, r, r * 0.45, 9, BLUSH));
  for (const [x0, x1, y0, y1] of [[-6.6, -3.4, 0.9, 2.9], [6.6, 11.6, 0.9, 2.9], [-6.8, -1, 5.1, 7.1], [0.4, 3.4, 5.1, 7.1]]) {
    s.tube([[x0, y0, -7.97], [x1, y0, -7.97], [x1, y1, -7.97], [x0, y1, -7.97], [x0, y0, -7.97]], 0.055, brass, 5);
    for (let x = x0 + 0.8; x < x1 - 0.3; x += 0.8) s.box(x - 0.02, y0, -8.1, x + 0.02, y1, -8.02, brass, 0.005);
  }
  for (const x of [-7.6, 0.9, 5.3, 13.6]) {
    s.put([x, 0, -7.95], [0, 0, 0], 1, () => s.lathe([[0.3, 0], [0.3, 0.3], [0.2, 0.42], [0.18, 3.5], [0.3, 3.75], [0.34, 4.05], [0.2, 4.15], [0.17, 7.9], [0.3, 8.1], [0.36, 8.5]], { mat: 'paint', color: SHELL }, { round: 20, ribs: 10, deep: 0.05 }));
  }
  s.box(-8.1, 4.0, -8.02, 8.5, 4.2, -7.8, { mat: 'paint', color: SHELL }, 0.05);
  s.put([5.95, 4.95, -7.93], [0, 0, 0], 1, () => {
    s.box(-1.7, -0.5, -0.05, 1.7, 2.1, 0.06, brass, 0.03);
    s.put([0, 0.8, 0.08], [0, 0, 0], 1, () => s.grid(1, 1, (u, v) => [lerp(-1.58, 1.58, u), lerp(-1.18, 1.18, v), 0], ART.at('prices', { mat: 'art', color: 0x1b6f78 })));
  });

  // Fronts. Rows of arches with sea-green shutters, and bays of glass that bulge.
  for (const f of FRONTS) {
    if (f.name === 'back') {
      onFront(s, f, () => {
        for (const x of [3, 9, 15]) s.put([x, 0, 0], [0, 0, 0], 1, () => {
          s.lathe([[0.1, 9.4], [0.9, 9.8], [1.7, 10.8], [1.75, 11]], brass, { round: 20, from: 0, to: Math.PI, fine: 3 });
          s.lathe([[1.75, 11], [1.75, 19.2]], glass, { round: 40, ribs: 20, deep: 0.03, from: 0, to: Math.PI });
          for (let y = 11; y < 19.4; y += 1.64) s.lathe([[1.76, y - 0.06], [1.86, y], [1.76, y + 0.06]], brass, { round: 24, from: 0, to: Math.PI });
          s.lathe([[1.85, 19.2], [1.5, 20.1], [0.7, 20.7], [0.05, 20.9]], { mat: 'scales', color: 0xcf4a30 }, { round: 24, from: 0, to: Math.PI, fine: 2 });
        });
        for (const x of [0.4, 6, 12, 17.6]) s.put([x, 0, 0.05], [0, 0, 0], 1, () => s.lathe([[0.28, 9], [0.24, 20.4], [0.42, 21]], { mat: 'paint', color: SHELL }, { round: 14, ribs: 8, deep: 0.06, from: 0, to: Math.PI }));
        s.box(-0.3, 20.9, -0.4, 18.3, 21.4, 0.35, { mat: 'paint', color: SHELL }, 0.08);
      });
      continue;
    }
    each(s, f, 2.55, 3.3, (i, j, rows) => {
      if (s.rng.next() < 0.1) return;
      s.put([0, -1.05, 0], [0, 0, 0], 1, () => windowOf(s, 1.15, 2.15, s.rng.next() < 0.75 ? s.rng.range(14, 70) * (s.rng.next() < 0.25 ? -0 : 1) + 8 : 0));
      if (j === rows - 1 || (i * 3 + j) % 5 === 0) s.put([0, 1.12, 0.03], [0, 0, 0], 1, () => scallop(s, 0.66, 0.34, 7, BLUSH, null));
    });
    onFront(s, f, () => {
      s.box(-0.1, f.top - 0.3, -0.3, f.long + 0.1, f.top + 0.15, 0.32, { mat: 'paint', color: SHELL }, 0.06);
      const n = Math.round(f.long / 1.6);
      for (let i = 0; i < n; i++) s.put([((i + 0.5) * f.long) / n, f.top + 0.12, -0.1], [0, 0, 0], 1, () => scallop(s, 0.72, 0.1, 7, 0xf2876d, null));
    });
  }
  // Domes over the fronts, and more of the town behind them.
  s.put([3, 21.4, -35], [0, 0, 0], 1, () => dome(s, 5.6, 6.4, { mat: 'glass', color: 0x0f929c }));
  for (const [x, z, r, y, h, c] of [[-20, -40, 4.2, 15, 5, 0xcf4a30], [24, -40, 5, 17.5, 6, 0x0f929c], [-41, -18, 4.6, 18, 5.5, 0x0f929c], [42, 8, 5, 21, 6, 0xcf4a30], [-13, -58, 6, 26, 8, 0x0f929c], [40, -46, 7, 24, 9, 0xe98a68]]) {
    s.put([x, 0, z], [0, 0, 0], 1, () => {
      s.lathe([[r * 1.02, 0], [r * 1.02, y]], { mat: 'paint', color: blend(c === 0x0f929c ? CORAL : BLUSH, SHELL, 0.2) }, { round: 40, ribs: 14, deep: 0.02 });
      for (let j = 1; j <= 3; j++) for (let i = 0; i < 14; i++) s.put([0, y - j * 3.2, 0], [0, (i / 14) * 360, 0], 1, () => s.put([0, 0, r * 1.02], [0, 0, 0], 1, () => s.plate(arch(r * 0.22, 2.1, 6), 0.1, glass)));
      s.put([0, y, 0], [0, 0, 0], 1, () => dome(s, r, h, { mat: c === 0x0f929c ? 'glass' : 'scales', color: c }, 12));
    });
  }

  // The whale swims over the market on four wires.
  s.put([-10.5, 11.4, -1.5], [0, 6, 6], 1, () => whale(s, 17));
  for (const [a, b] of [[[-14, 5, -7.8], [-13.4, 11.2, -1.8]], [[-7.8, 9.2, -8.2], [-9.5, 11.6, -1.8]], [[-29.9, 14, -4], [-18, 11, -1.4]], [[-7.2, 15, -8.4], [-6, 12.2, -1.8]]] as [V3, V3][]) s.tube(hang(a, b, 0.35), 0.022, brass, 4);
  // Boats have moved up in the world.
  s.put([-11, 7.4, -13], [0, 84, 0], 1, () => boat(s, 5.4, SEA, CORAL));
  for (const z of [-14.6, -11.4]) s.tube([[-14, 9.6, z], [-11, 9.6, z], [-11, 7.4, z]], 0.05, brass, 5);
  for (const z of [-14.6, -11.4]) s.tube([[-11, 9.6, z], [-8, 8.9, z]], 0.05, brass, 5);
  s.put([24, 8.6, 7.2], [0, 6, 0], 1, () => boat(s, 6, CORAL, SEA));
  for (const x of [22.2, 25.8]) s.tube([[x, 8.7, 7.2], [x + 0.4, 13, 7.6], [29.9, 13.6, 7.6]], 0.05, brass, 5);

  // Lines of glass floats and brass tallies.
  const line = (a: V3, b: V3, sag: number): void => string(s, a, b, sag, 0.62, 0x8a5a3a, (i) => {
    const what = i % 4;
    if (what === 0) s.plate(ring(0.13, -0.24, 14).slice(1).map(([x, y]) => [x, y] as const), 0.02, brass);
    else if (what === 2) s.ball([0, -0.2, 0], 0.13, { mat: 'glass', color: [0x1fb5b0, 0x0f8791, 0xf0785e][i % 3] }, 10);
    else s.grid(1, 3, (u, v) => [(u - 0.5) * 0.26 * (1 - v * v * 0.9), -v * 0.42 - 0.02, 0], { mat: 'cloth', color: i % 8 < 4 ? CORAL : SHELL, sway: (_, v) => v * 0.1 });
  });
  line([-13.9, 4.7, 9], [9.2, 8.6, -8], 1.5);
  line([-13.9, 4.7, -6], [-6, 8.7, -8], 0.6);
  line([18.1, 6, 4], [-1, 8.8, -8], 1.4);
  line([18.1, 6, -4], [12.6, 5.2, -6.4], 0.5);
  line([18.1, 5.8, 5.5], [-15, 4.8, 9.7], 2.2);

  // A tide table painted on the workshop, for people who can't wait.
  s.put([17.95, 0.5, -1], [0, -90, 0], 1, () => s.grid(1, 1, (u, v) => [lerp(-5.8, 5.8, u), lerp(0, 4.6, v), 0], ART.at('tides', { mat: 'art', color: 0xf0b49a })));
}
