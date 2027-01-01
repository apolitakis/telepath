import { circle, dice, type Mason, type P2, type P3 } from './mason.ts';

/** Things that more than one landmark has: plants, rails, seats, lifts and lamps. Each `has...` makes the part, and copies go where they are wanted. */

/** A tree of `high` meters. Its leaves are white, so every copy brings its own color. */
export function hasTree(m: Mason, name: string, high: number, seed: number, leaf = 0.16, many = 2600, reach = 90): void {
  const grow = (leaves: number, size: number, sides: number) => (): void => {
    const rnd = dice(seed);
    const tips: P3[] = [];
    m.use('planks', 0x4a3a2c, { dirt: 0.5 });
    const branch = (a: P3, way: P3, long: number, thick: number, deep: number): void => {
      const bend = (k: number): number => (rnd() - 0.5) * k;
      const mid: P3 = [a[0] + way[0] * long * 0.5 + bend(long * 0.16), a[1] + way[1] * long * 0.5, a[2] + way[2] * long * 0.5 + bend(long * 0.16)];
      const b: P3 = [a[0] + way[0] * long, a[1] + way[1] * long + long * 0.05, a[2] + way[2] * long];
      if (thick > 0.012 || sides > 5) m.tube([a, mid, b], (t) => thick * (1 - t * 0.42), deep ? Math.max(3, sides - deep * 2) : sides, 0, false);
      if (deep >= 2) tips.push(mid, b);
      if (deep === 4) return;
      const kids = deep === 0 ? 4 : deep < 3 ? 3 : 2;
      for (let i = 0; i < kids; i++) {
        const turn = (i / kids) * Math.PI * 2 + rnd() * 1.6, lean = 0.42 + rnd() * 0.5;
        const up: P3 = [Math.sin(turn) * lean + way[0] * 0.55, 0.5 + rnd() * 0.35 + way[1] * 0.25, Math.cos(turn) * lean + way[2] * 0.55];
        const l = Math.hypot(...up);
        branch(rnd() > 0.45 || deep === 0 ? b : mid, [up[0] / l, up[1] / l, up[2] / l], long * (0.62 + rnd() * 0.18), thick * 0.56, deep + 1);
      }
    };
    branch([0, -0.1, 0], [bendy(rnd), 1, bendy(rnd)], high * 0.34, high * 0.026, 0);
    m.use('paint', 0xffffff, { kind: 'leaf', rough: 1, dirt: 0 });
    for (let i = 0; i < leaves; i++) {
      const t = tips[Math.floor(rnd() * tips.length)];
      const r = high * 0.085 * Math.cbrt(rnd()), a = rnd() * 6.28, c = rnd() * 2 - 1, s = Math.sqrt(1 - c * c);
      leafAt(m, [t[0] + Math.cos(a) * s * r, t[1] + c * r * 0.7, t[2] + Math.sin(a) * s * r], rnd, size);
    }
  };
  m.part(name, reach, grow(many, leaf, 9), grow(Math.round(many / 7), leaf * 2.5, 4));
}
const bendy = (rnd: () => number): number => (rnd() - 0.5) * 0.24;
function leafAt(m: Mason, p: P3, rnd: () => number, size: number): void {
  const a = rnd() * 6.28, tilt = rnd() * 1.1 - 0.35, s = size * (0.7 + rnd() * 0.6);
  const x: P3 = [Math.cos(a) * s, Math.sin(tilt) * s * 0.6, Math.sin(a) * s], z: P3 = [-Math.sin(a) * s * 0.42, s * 0.12, Math.cos(a) * s * 0.42];
  const n: P3 = [-Math.cos(a) * Math.sin(tilt) * 0.7, 0.9, -Math.sin(a) * Math.sin(tilt) * 0.7];
  const q = ([[-1, 0], [0, 1], [1, 0], [0, -1]] as const).map(([u, w]) => m.vertex(p[0] + x[0] * u + z[0] * w, p[1] + x[1] * u + z[1] * w, p[2] + x[2] * u + z[2] * w, ...n, u, w));
  m.face(...q);
}
/** Low green: grass blades, or a bush. */
export function hasTuft(m: Mason, name: string, high: number, wide: number, blades: number, seed: number, reach = 38): void {
  const grow = (n: number, k: number) => (): void => {
    const rnd = dice(seed);
    m.use('paint', 0xffffff, { kind: 'leaf', dirt: 0 });
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.28, r = wide * Math.sqrt(rnd()) * 0.6, lean = (0.15 + rnd() * 0.6) * high, h = high * (0.55 + rnd() * 0.45), w = 0.012 * k * (1 + high);
      const [x, z, dx, dz] = [Math.cos(a) * r, Math.sin(a) * r, Math.cos(a + bendy(rnd) * 5), Math.sin(a + bendy(rnd) * 5)];
      const ids = [0, 0.55, 1].flatMap((t) => [-1, 1].map((s) => m.vertex(x + dx * lean * t * t - dz * s * w * (1 - t * 0.85), h * t * (1 - 0.15 * t), z + dz * lean * t * t + dx * s * w * (1 - t * 0.85), -dx * 0.45, 0.85, -dz * 0.45, s, t)));
      m.face(ids[0], ids[1], ids[3], ids[2]);
      m.face(ids[2], ids[3], ids[5], ids[4]);
    }
  };
  m.part(name, reach, grow(blades, 1), grow(Math.round(blades / 6), 3));
}
export function hasBush(m: Mason, name: string, r: number, leaves: number, seed: number, leaf = 0.07, reach = 45): void {
  const grow = (n: number, size: number) => (): void => {
    const rnd = dice(seed);
    m.use('paint', 0xffffff, { kind: 'leaf', dirt: 0 });
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.28, c = rnd(), s = Math.sqrt(1 - c * c), k = r * (0.72 + rnd() * 0.32);
      leafAt(m, [Math.cos(a) * s * k, c * k * 0.8, Math.sin(a) * s * k], rnd, size);
    }
    m.use('paint', 0x0c120a).spin([[r * 0.7, 0], [r * 0.66, r * 0.3], [r * 0.35, r * 0.55], [0.01, r * 0.6]], 0, 0, 0, 8);
  };
  m.part(name, reach, grow(leaves, leaf), grow(Math.round(leaves / 7), leaf * 2.5));
}

/** A glass balustrade along a line, with a steel rail on top and, if wanted, a line of light at its foot. */
export function rail(m: Mason, line: readonly P2[], y: number, closed: boolean, light = 0, high = 1.15): void {
  const n = line.length, last = closed ? n : n - 1;
  const rails: P3[] = [];
  for (let i = 0; i < last; i++) {
    const [a, b] = [line[i], line[(i + 1) % n]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), many = Math.max(1, Math.round(long / 1.6));
    const at = (t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    rails.push([a[0], y + high, a[1]]);
    for (let k = 0; k < many; k++) {
      const [p, q] = [at((k + 0.015 / (long / many)) / many), at((k + 1 - 0.015 / (long / many)) / many)];
      m.pane([p[0], y + 0.09, p[1]], [q[0], y + 0.09, q[1]], [q[0], y + high - 0.03, q[1]], [p[0], y + high - 0.03, p[1]]);
      m.use('steel', 0x8a8d90, { dirt: 0.1 });
      for (const t of [0.2, 0.8]) { const [x, z] = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; m.box(x - 0.04, y, z - 0.04, x + 0.04, y + 0.2, z + 0.04, 0.008, 'y'); }
    }
    if (light) m.light(light, 2.6, 2.5).beam([a[0], y + 0.03, a[1]], [b[0], y + 0.03, b[1]], 0.03, 0.03, 0, 0);
  }
  if (!closed) rails.push([line[n - 1][0], y + high, line[n - 1][1]]);
  else rails.push(rails[0]);
  m.use('steel', 0xa8abae, { dirt: 0.05, rough: 0.7 }).tube(rails, 0.026, 10);
}

/** A bench of `long` meters: dark wood on steel, with light under it. */
export function hasBench(m: Mason, name: string, long: number, light = 0xffc890): void {
  m.part(name, 60, () => {
    m.use('veneer', 0x6e4a30, { dirt: 0.1 });
    for (let i = 0; i < 6; i++) m.box(-long / 2, 0.4, -0.26 + i * 0.088, long / 2, 0.45, -0.26 + i * 0.088 + 0.074, 0.008);
    m.use('painted', 0x202226, { metal: 0.6, dirt: 0.2 });
    for (const x of [-long / 2 + 0.25, 0, long / 2 - 0.25]) m.box(x - 0.03, 0, -0.24, x + 0.03, 0.4, 0.24, 0.006);
    m.light(light, 3, 1.5).box(-long / 2 + 0.1, 0.37, -0.02, long / 2 - 0.1, 0.395, 0.02, 0);
  }, () => m.use('veneer', 0x6e4a30).box(-long / 2, 0.36, -0.26, long / 2, 0.45, 0.26, 0));
}

/** A ring of corners between two radii, flat, in pieces that follow it round. */
export function ring(m: Mason, r0: number, r1: number, y: number, x = 0, z = 0, sides = 72, up = true): void {
  const rows = Math.max(1, Math.ceil((r1 - r0) / m.grain));
  const ids: number[][] = [];
  for (let j = 0; j <= rows; j++) ids.push(Array.from({ length: sides + 1 }, (_, i) => {
    const a = (i / sides) * Math.PI * 2, r = r0 + ((r1 - r0) * j) / rows;
    return m.vertex(x + Math.sin(a) * r, y, z + Math.cos(a) * r, 0, up ? 1 : -1, 0, a * (r0 + r1) * 0.5, r);
  }));
  for (let j = 0; j < rows; j++) for (let i = 0; i < sides; i++) { const q = [ids[j][i], ids[j + 1][i], ids[j + 1][i + 1], ids[j][i + 1]]; m.face(...(up ? q : q.toReversed())); }
}

/** A glass lift car, 2 m square, lit from its ceiling. */
export function hasCar(m: Mason, name: string, color = 0xfff0dc): void {
  m.part(name, 400, () => {
    m.use('steel', 0x9a9da0, { dirt: 0.05 }).box(-1.05, -0.3, -1.05, 1.05, 0, 1.05, 0.02).box(-1.05, 2.5, -1.05, 1.05, 2.9, 1.05, 0.02);
    for (const x of [-1, 1]) for (const z of [-1, 1]) m.box(x - 0.04, 0, z - 0.04, x + 0.04, 2.5, z + 0.04, 0.005, 'yY');
    m.use('granite', 0x3a3c40).plate([[-0.98, 0.98], [0.98, 0.98], [0.98, -0.98], [-0.98, -0.98]], 0.005);
    m.use('steel', 0xc0c2c4).tube([[-0.92, 1, -0.9], [0.92, 1, -0.9]], 0.02, 8);
    m.light(color, 7).quad([-0.8, 2.49, -0.8], [0.8, 2.49, -0.8], [0.8, 2.49, 0.8], [-0.8, 2.49, 0.8]);
    m.light(color, 2).box(-1.06, 2.44, -1.06, 1.06, 2.49, 1.06, 0, 'y');
  }, 'same');
}

/** Lift doors in a wall that looks along +z: steel leaves in a frame, a lit number over them. */
export function hasLift(m: Mason, name: string, tint = 0x9c9488): void {
  m.part(name, 70, () => {
    m.use('steel', tint, { dirt: 0.1 });
    for (const x of [-0.56, 0.56]) m.box(x - 0.55, 0.02, 0, x + 0.55, 2.4, 0.03, 0.006, 'z');
    m.use('steel', 0x2c2e31, { dirt: 0.05, rough: 0.8 });
    m.box(-1.32, 0, 0, -1.12, 2.6, 0.1, 0.01, 'z').box(1.12, 0, 0, 1.32, 2.6, 0.1, 0.01, 'z').box(-1.12, 2.41, 0, 1.12, 2.6, 0.1, 0.01, 'z');
    m.light(0xffa040, 3.5).box(-0.2, 2.47, 0.1, 0.2, 2.54, 0.105, 0, 'z');
    m.use('steel', 0x707376).box(1.5, 1, 0, 1.64, 1.35, 0.02, 0.006, 'z');
    m.light(0xffffff, 4).box(1.55, 1.15, 0.02, 1.59, 1.19, 0.026, 0, 'z');
  }, 'same');
}

/** A spot sunk in a ceiling: a dark ring and a bright eye. Looks down from y 0. */
export function hasSpot(m: Mason, name: string, color: number, glow = 22, power = 3, r = 0.07): void {
  m.part(name, 90, () => {
    m.use('painted', 0x1c1d20, { dirt: 0 }).spin([[r * 1.5, 0], [r * 1.5, -0.012], [r, -0.012], [r, 0]], 0, 0, 0, 14);
    m.light(color, glow, power);
    const mid = m.vertex(0, -0.004, 0, 0, -1, 0, 0, 0), rim = circle(r, 12).map(([x, z]) => m.vertex(x, -0.004, z, 0, -1, 0, x, z));
    for (let i = 0; i < 12; i++) m.face(mid, rim[(i + 1) % 12], rim[i]);
  }, 'same');
}

/** A desk with two screens, papers and a lamp, for somebody who sits at -z and looks along +z. White paint takes the copy's color. */
export function hasDesk(m: Mason, name: string, reach = 42): void {
  m.part(name, reach, () => {
    m.use('veneer', 0xb08858, { dirt: 0 }).box(-0.9, 0.7, -0.4, 0.9, 0.74, 0.4, 0.006);
    m.use('paint', 0xd8d8d6, { dirt: 0 });
    for (const x of [-0.84, 0.84]) m.box(x - 0.025, 0, -0.36, x + 0.025, 0.7, 0.36, 0.004);
    m.box(-0.8, 0.25, 0.33, 0.8, 0.68, 0.35, 0.004).box(0.42, 0.05, -0.32, 0.8, 0.66, 0.3, 0.008);
    m.use('painted', 0x141518, { dirt: 0 });
    for (const [x, t] of [[-0.32, 8], [0.3, -8]]) m.put(x, 0.74, 0.12, t, () => {
      m.box(-0.11, 0, -0.08, 0.11, 0.012, 0.08, 0.003).box(-0.02, 0.01, 0.01, 0.02, 0.24, 0.035, 0.004).box(-0.29, 0.16, -0.01, 0.29, 0.5, 0.012, 0.006);
      m.light(t > 0 ? 0x9cc8ff : 0xc8e0f0, 1.3, 1).quad([0.28, 0.172, -0.0115], [-0.28, 0.172, -0.0115], [-0.28, 0.49, -0.0115], [0.28, 0.49, -0.0115]);
      m.use('painted', 0x141518, { dirt: 0 });
    });
    m.box(-0.24, 0.742, -0.24, 0.2, 0.757, -0.1, 0.003).box(0.27, 0.742, -0.2, 0.33, 0.765, -0.1, 0.01);
    m.use('paint', 0xe8e6e0, { dirt: 0 });
    m.put(-0.66, 0.742, -0.12, 12, () => m.box(-0.1, 0, -0.14, 0.1, 0.02, 0.14, 0.001));
    m.use('paint', 0xb03828, { dirt: 0, rough: 0.5 }).spin([[0.036, 0.09], [0.04, 0.09], [0.04, 0], [0.01, 0]].toReversed() as [number, number][], 0.62, 0.742, -0.1, 12);
    chair(m, 0, -0.75, 0);
  }, () => { m.use('veneer', 0xb08858).box(-0.9, 0.68, -0.4, 0.9, 0.74, 0.4, 0); m.use('paint', 0xd8d8d6).box(-0.84, 0, 0.3, 0.84, 0.68, 0.35, 0); m.use('painted', 0x141518).box(-0.6, 0.88, 0.1, 0.6, 1.24, 0.13, 0).box(-0.25, 0.3, -1, 0.25, 0.95, -0.6, 0.03); });
}
/** An office chair at x, z that looks along +z after `turn`. */
export function chair(m: Mason, x: number, z: number, turn: number): void {
  m.put(x, 0, z, turn, () => {
    m.use('steel', 0x8a8c90, { dirt: 0 });
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; m.beam([0, 0.07, 0], [Math.sin(a) * 0.3, 0.05, Math.cos(a) * 0.3], 0.03, 0.025, 0, 0).box(Math.sin(a) * 0.3 - 0.02, 0, Math.cos(a) * 0.3 - 0.02, Math.sin(a) * 0.3 + 0.02, 0.05, Math.cos(a) * 0.3 + 0.02, 0.006); }
    m.tube([[0, 0.06, 0], [0, 0.44, 0]], 0.025, 8).tube([[0, 0.45, -0.2], [0, 0.6, -0.27]], 0.02, 6);
    m.use('cloth', 0x2a2d33, { dirt: 0 }).box(-0.24, 0.44, -0.22, 0.24, 0.51, 0.24, 0.03).box(-0.22, 0.6, -0.3, 0.22, 1.06, -0.25, 0.022);
    m.use('painted', 0x17181b).box(-0.29, 0.66, -0.16, -0.25, 0.69, 0.1, 0.008).box(0.25, 0.66, -0.16, 0.29, 0.69, 0.1, 0.008);
  });
}
/** A plant with long leaves in a round pot. */
export function hasPot(m: Mason, name: string, seed: number, high = 1.5, pot = 0x6a6c6e): void {
  const grow = (n: number, k: number) => (): void => {
    const rnd = dice(seed);
    m.use('concrete', pot, { dirt: 0.05 }).spin([[0.17, 0], [0.22, 0.04], [0.26, 0.44], [0.235, 0.44], [0.22, 0.38], [0.01, 0.38]], 0, 0, 0, k > 1 ? 8 : 24);
    m.use('soil', 0x3a2e24, { dirt: 0 }).plate(circle(0.22, 12), 0.385);
    for (let i = 0; i < 5; i++) { const a = rnd() * 6.28; m.use('planks', 0x5a5038, { dirt: 0 }).tube([[Math.sin(a) * 0.05, 0.38, Math.cos(a) * 0.05], [Math.sin(a) * 0.16, 0.38 + high * 0.42, Math.cos(a) * 0.16]], 0.012, 5); }
    m.use('paint', 0xffffff, { kind: 'leaf', dirt: 0 });
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.28, from = 0.42 + rnd() * high * 0.5, long = high * (0.28 + rnd() * 0.3), up = 0.5 + rnd() * 1.1, w = 0.035 * k * (0.7 + rnd() * 0.6);
      const [sx, sz] = [Math.sin(a), Math.cos(a)];
      const ids = [0, 0.3, 0.62, 1].flatMap((t) => [-1, 1].map((s) => { const r = 0.08 + long * t, h = from + long * (up * t - 1.1 * t * t), wide = w * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.12)); return m.vertex(sx * r + sz * s * wide, h, sz * r - sx * s * wide, sx * (t - 0.3) * 0.7, 0.8, sz * (t - 0.3) * 0.7, s, t); }));
      for (let j = 0; j < 6; j += 2) m.face(ids[j], ids[j + 1], ids[j + 3], ids[j + 2]);
    }
  };
  m.part(name, 60, grow(74, 1), grow(18, 2.4));
}
/** A tube of light for a ceiling, `long` meters along x. Looks down from y 0. */
export function hasTube(m: Mason, name: string, long: number, color: number, glow: number, power: number, wide = 0.12): void {
  m.part(name, 400, () => {
    m.use('painted', 0xc8cacb, { dirt: 0 }).box(-long / 2, -0.05, -wide / 2 - 0.02, long / 2, 0, wide / 2 + 0.02, 0.004, 'Yy');
    m.light(color, glow, power).quad([-long / 2 + 0.01, -0.045, -wide / 2], [long / 2 - 0.01, -0.045, -wide / 2], [long / 2 - 0.01, -0.045, wide / 2], [-long / 2 + 0.01, -0.045, wide / 2]);
  }, 'same');
}

/** A skin over rings: each has its middle, half width, half height and how square it is (2 is round, 6 nearly a box). They stand across the line that runs through them. */
export interface Ring { at: P3; w: number; h: number; sq?: number }
export function loft(m: Mason, rings: readonly Ring[], around = 24, each = 5): void {
  const n = rings.length - 1;
  const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
  const get = (t: number): { at: P3; w: number; h: number; sq: number } => {
    const i = Math.min(n - 1, Math.floor(t * n)), k = t * n - i, f = k * k * (3 - 2 * k) * 0.5 + k * 0.5, [a, b] = [rings[i], rings[i + 1]];
    return { at: [mix(a.at[0], b.at[0], k), mix(a.at[1], b.at[1], f), mix(a.at[2], b.at[2], k)], w: mix(a.w, b.w, f), h: mix(a.h, b.h, f), sq: mix(a.sq ?? 2, b.sq ?? 2, k) };
  };
  m.sheet(around, n * each, (s, t) => {
    const r = get(t), p = get(Math.min(1, t + 0.01)), q = get(Math.max(0, t - 0.01));
    const dy = p.at[1] - q.at[1], dz = p.at[2] - q.at[2], l = Math.hypot(dy, dz) || 1;
    const a = s * Math.PI * 2, c = Math.cos(a), z = Math.sin(a), e = 2 / r.sq;
    const [u, v] = [Math.sign(c) * Math.abs(c) ** e * r.w, Math.sign(z) * Math.abs(z) ** e * r.h];
    return [r.at[0] + u, r.at[1] + (v * dz) / l, r.at[2] - (v * dy) / l];
  });
}
/** A wall at z 0 that looks along +z, with a round window in it: `w` by `h`, and the hole's middle `up` from its foot. */
export function porthole(m: Mason, w: number, h: number, up: number, r: number, sides = 40): void {
  m.sheet(sides, 3, (s, t) => {
    const a = s * Math.PI * 2, [x, y] = [Math.sin(a), Math.cos(a)];
    const k = Math.min(x ? w / 2 / Math.abs(x) : 1e9, y ? (y > 0 ? h - up : up) / Math.abs(y) : 1e9), q = r + (k - r) * t;
    return [x * q, up + y * q, 0];
  }, true);
}
