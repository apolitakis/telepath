import { circle, dice, rect, type Mason, type P2, type P3 } from '../mason.ts';
import { bed, fill, GREENS, hasBollard, hasDrum, hasPalm, hasTable } from '../more.ts';
import { hasBench, hasBush, hasCar, hasLift, hasPot, hasTuft, rail } from '../things.ts';

/** After Burj Al Arab in Dubai: two wings spread from a mast, and a sail of white cloth closes the hall between them, a hundred and eighty meters high. */
const FLOOR = 3.8, BASE = 7.6, N = 46, TOP = BASE + N * FLOOR, TAN = Math.tan(0.611), BACK = -27, INNER = -13;
const SKY = 0x58c0ff, GOLD = 0xffcf80;
/** How far forward the wings reach at a height. This curve is the sail. */
const edge = (y: number): number => BACK + 47 * Math.max(0, 1 - (Math.max(0, y) / 216) ** 2.3) ** 0.62;
const outer = (y: number, s: number): P2 => [s * TAN * (edge(y) - BACK), edge(y)];
const inner = (y: number, s: number): P2 => [s * TAN * Math.max(0, edge(y) - INNER), Math.max(INNER, edge(y))];
const at = ([x, z]: P2, y: number): P3 => [x, y, z];
/** Colors from the sea at the foot to the evening at the top. */
const hue = (t: number): number => { const c = [[0x28, 0x70, 0xff], [0x30, 0xc8, 0xe8], [0x70, 0xe0, 0x90], [0xff, 0xc8, 0x50], [0xff, 0x70, 0x60], [0xff, 0x58, 0xa8]], k = Math.min(4.999, Math.max(0, t * 5)), i = Math.floor(k), f = k - i; return c[i].reduce((n, v, j) => n * 256 + Math.round(v + (c[i + 1][j] - v) * f), 0); };
/** The cloth between the two front edges: s across, y up. It bellies out between its bows. */
const cloth = (s: number, y: number): P3 => { const [x, z] = inner(y, 1), u = s * 2 - 1, w = x + 0.4; return [u * w, y, z + (1 - u * u) * (2.2 + w * 0.3) + 0.5 * Math.abs(Math.sin(((y - BASE) / (FLOOR * 6)) * Math.PI)) * (1 - u ** 4)]; };

/** The rooms in both wings, which nobody can enter: tools/landmarks/boxes.ts. */
export const solid = (y: number): P2[][] => y < BASE || y > TOP ? [] : [-1, 1].flatMap((s): P2[][] => { const i = inner(y, s); return [[outer(y, s), [0, BACK], [0, INNER - 0.8], ...(i[1] > INNER + 0.5 ? [[i[0] + s * 1.1, i[1] - 0.8] as P2] : [])]]; });

export function build(m: Mason): void {
  m.pen.dirt = 0.08;
  hasPalm(m, 'palm', 7, 6); hasPalm(m, 'palm2', 5.4, 21); hasBush(m, 'bush', 0.55, 240, 4, 0.08); hasTuft(m, 'reed', 0.9, 0.5, 80, 5);
  hasBench(m, 'bench', 2.2, SKY); hasBollard(m, 'bollard', 0xffe8c0); hasDrum(m, 'drum', GOLD, 0xc8a050); hasTable(m, 'table', 3, 0x24508c, 0xe8e0d0); hasPot(m, 'pot', 12, 1.7, 0xc8a050); hasLift(m, 'lift', 0xc8a050); hasCar(m, 'car', GOLD);
  wings(m);
  sail(m);
  bones(m);
  hall(m);
  sky(m);
  ground(m);
}

function wings(m: Mason): void {
  for (const s of [-1, 1]) {
    for (let f = 0; f < N; f++) {
      const y = BASE + f * FLOOR, y1 = y + FLOOR, [o, o1] = [outer(y, s), outer(y1, s)], p: P2 = [0, BACK], long = Math.hypot(o[0], o[1] - BACK) / 1.9;
      const front = { bay: 1.9, floor: FLOOR, kind: 0 as const, seed: 70 + s, awake: 0.46, far: 1 as const, wall: 0xa8b8c4, post: 0.06, slab: 0.1, deep: 6 };
      if (o1[1] > BACK + 1) { if (s > 0) m.glass(at(o, y), at(p, y), at(p, y1), at(o1, y1), front, -long, f, long); else m.glass(at(p, y), at(o, y), at(o1, y1), at(p, y1), front, 0, f, long); }
    }
    m.section('wings', 1e9, 2.2, () => {
      for (let f = 0; f <= N; f++) {
        const y = BASE + f * FLOOR, [o, i] = [outer(y, s), inner(y, s)], [b, c] = [[0, BACK - 0.4], [0, INNER]] as P2[];
        // Every floor shows as a white line outside, and as a gallery with light in its edge toward the hall.
        m.use('paint', 0xe8ecee, { dirt: 0.1 }).beam(at(o, y), at(b, y), 0.5, 0.34, 0, 0);
        if (i[1] <= INNER + 0.5) continue;
        m.use('paint', 0xe8e4da, { dirt: 0.02 }).beam(at(i, y - 0.1), at(c, y - 0.1), 1.3, 0.5, 0, 0);
        const n: P2 = [-s * Math.cos(0.611) * 0.68, Math.sin(0.611) * 0.68], [q, r] = [[i[0] + n[0], i[1] + n[1]], [c[0] + n[0], c[1] + n[1]]] as P2[];
        m.light(hue(f / 40), 2.6, 2.4).beam(at(q, y - 0.12), at(r, y - 0.12), 0.04, 0.3, 0, 0);
        if (f < N) { m.use('paint', 0xd0a860, { metal: 0.85, rough: 0.5, dirt: 0 }); m.tube([at([q[0] * 0.99, q[1]], y + 1.05), at(r, y + 1.05)], 0.03, 5, 0, false); }
      }
      // The narrow front ends of both wings, white, with the color of their height in a slot.
      for (let f = 0; f < N; f++) {
        const y = BASE + f * FLOOR, y1 = y + FLOOR, [a, b, a1, b1] = [inner(y, s), outer(y, s), inner(y1, s), outer(y1, s)], mix = (p: P2, q: P2, t: number): P2 => [p[0] + (q[0] - p[0]) * t, p[1] + 0.02];
        m.use('paint', 0xe8ecee, { dirt: 0.1 }); const q: P3[] = [at(a, y), at(b, y), at(b1, y1), at(a1, y1)]; if (Math.abs(b1[0]) > 0.5) m.quad(...((s > 0 ? q : [q[1], q[0], q[3], q[2]]) as [P3, P3, P3, P3]));
        if (Math.abs(b1[0] - a1[0]) > 4) { m.light(hue(f / N), 1.8, 1.5); const g: P3[] = [at(mix(a, b, 0.44), y + 0.5), at(mix(a, b, 0.56), y + 0.5), at(mix(a1, b1, 0.56), y1 - 0.1), at(mix(a1, b1, 0.44), y1 - 0.1)]; m.quad(...((s > 0 ? g : [g[1], g[0], g[3], g[2]]) as [P3, P3, P3, P3])); }
      }
    });
    // Rooms behind the galleries.
    for (let f = 0; f < N; f++) { const y = BASE + f * FLOOR, y1 = y + FLOOR, [i, i1] = [inner(y, s), inner(y1, s)], c: P2 = [0, INNER]; if (i1[1] <= INNER + 0.5) break; const long = Math.hypot(i[0], i[1] - INNER) / 3.2, front = { bay: 3.2, floor: FLOOR, kind: 3 as const, seed: 74 + s, awake: 0.8, far: 1 as const, wall: 0xc8b898, deep: 4 }; const d = (p: P2): P3 => [p[0] + s * 1.1, 0, p[1] - 0.8]; const [A, B, A1] = [d(i), d(c), d(i1)]; if (s > 0) m.glass([B[0], y, B[2]], [A[0], y, A[2]], [A1[0], y1, A1[2]], [B[0], y1, B[2]], front, 0, f, long); else m.glass([A[0], y, A[2]], [B[0], y, B[2]], [B[0], y1, B[2]], [A1[0], y1, A1[2]], front, -long, f, long); }
  }
}

/** White cloth in eight fields, held by bows of steel. Lamps on the ground and on the bows throw color on it. */
function sail(m: Mason): void {
  const top = 191, bows = Array.from({ length: 9 }, (_, i) => Math.min(top, BASE + 1 + i * FLOOR * 6));
  m.section('cloth', 1e9, 2.4, () => {
    m.use('cloth', 0xf4f4f0, { dirt: 0.03, kind: 'leaf', rough: 0.9 });
    for (let i = 0; i < 8; i++) m.sheet(18, 9, (s, t) => cloth(s, bows[i] + (bows[i + 1] - bows[i]) * t), true);
  });
  m.section('bows', 1e9, 2.4, () => {
    for (const [i, y] of bows.entries()) {
      const line = (by: number, up = 0): P3[] => Array.from({ length: 19 }, (_, k) => { const p = cloth(k / 18, y); return [p[0], y + up, p[2] + by]; });
      m.use('paint', 0xf0f2f2, { dirt: 0.06, rough: 0.6 }).tube(line(0.9), 0.24, 8).tube(line(0.35, 0.9), 0.12, 6); for (let k = 0; k < 18; k += 1) m.tube([line(0.9)[k], line(0.35, 0.9)[k + 1]], 0.06, 5, 0, false);
      m.light(hue(i / 8), 3.2, 4).tube(line(1.18), 0.06, 5, 0, false);
      if (i < 8) for (let k = 2; k < 18; k += 4) { const p = cloth(k / 18, y); m.flood(p[0], y + 0.5, p[2] + 2, [0, 1, -0.12], hue((i + 0.5) / 8), 150, 0.45); }
    }
    // Two long crosses of cable over the whole of it.
    m.use('steel', 0xd8dcdc, { dirt: 0.05 }); for (const s of [-1, 1]) for (let i = 0; i < 8; i++) m.tube(Array.from({ length: 7 }, (_, k): P3 => { const t = k / 6, p = cloth(0.5 + s * (t - 0.5) * 0.96, bows[i] + (bows[i + 1] - bows[i]) * t); return [p[0], p[1], p[2] + 0.5]; }), 0.07, 5, 0, false);
  });
  // Big lamps on the ground.
  m.section('bows', 1e9, 2.4, () => { for (const [x, c] of [[-18, 0x3c80ff], [-9, 0x30c8e8], [0, 0x58a0ff], [9, 0x30c8e8], [18, 0x3c80ff]]) m.flood(x, 0.7, 33, [0, 1, -0.16], c, 380, 0.9); });
}

/** The bones outside: two bows along the wings' front edges, crosses on the wings, and the mast. */
function bones(m: Mason): void {
  m.section('bones', 1e9, 2.4, () => {
    for (const s of [-1, 1]) {
      const bow = (by: number): P3[] => Array.from({ length: 41 }, (_, i) => { const y = (i / 40) * 206, [x, z] = outer(y, s), t = i / 40, w = by * Math.sin(t * Math.PI) ** 0.6; return [x + s * (0.8 + w), y, z + 0.6 + w * 0.5]; });
      const [a, b] = [bow(0.4), bow(4.2)];
      m.use('paint', 0xf0f2f2, { dirt: 0.06, rough: 0.6 }).tube(a, 0.42, 10).tube(b, 0.5, 10); for (let i = 1; i < 40; i++) m.tube([a[i], b[i]], 0.16, 6, 0, false).tube([a[i], b[i + 1]], 0.1, 5, 0, false);
      m.light(0xffffff, 3.2, 5).tube(b.map(([x, y, z]): P3 => [x + s * 0.5, y, z]), 0.07, 5, 0, false);
      // Crosses on the wing, four storys of them.
      for (let i = 0; i < 4; i++) { const [y, y1] = [BASE + i * 42, Math.min(TOP, BASE + (i + 1) * 42)], [p, q] = [outer(y, s), outer(y1, s)], n: P2 = [s * 1.1, -0.8]; m.use('paint', 0xf0f2f2, { dirt: 0.06 }).tube([[p[0] + n[0], y, p[1] + n[1]], [s * 1.1, y1, BACK - 0.8]], 0.5, 8).tube([[s * 1.1, y, BACK - 0.8], [q[0] + n[0], y1, q[1] + n[1]]], 0.5, 8).tube([[q[0] + n[0], y1, q[1] + n[1]], [s * 1.1, y1, BACK - 0.8]], 0.36, 8); }
    }
    m.use('paint', 0xf0f2f2, { dirt: 0.06, rough: 0.6 }).lathe([[2.6, 0], [2.4, 60], [2, 180], [1.5, 206], [1, 222], [0.3, 244], [0.05, 252]], 0, 0, BACK - 2, 24);
    for (const s of [-1, 1]) { const [x, z] = outer(206, s); m.tube([[x + s * 0.8, 206, z + 0.6], [0, 224, BACK - 2]], 0.3, 8); }
    m.light(SKY, 3.4, 5); for (let y = 212; y < 244; y += 5) m.lathe([[1.4 - (y - 212) * 0.034, 0], [1.42 - (y - 212) * 0.034, 0.3]], 0, y, BACK - 2, 16); m.light(0xff2418, 7, 4, 'blink').lathe([[0.01, 0.4], [0.3, 0], [0.01, -0.4]], 0, 252, BACK - 2, 10);
  });
  for (const s of [-1, 1]) m.movers.push({ part: 'car', path: [[s * 3.4, 0.4, INNER + 1.9], [s * 3.4, 90, INNER + 1.9], [s * 3.4, 150, INNER + 1.9]], seconds: 58 + s * 7, phase: 0.4 + s * 0.2, turn: 0 });
}

/** The hall: gold columns, a carpet of waves, and water that climbs the steps to the desk. */
function hall(m: Mason): void {
  const rnd = dice(17);
  const E = edge(0);
  m.section('hall', 500, 1, () => {
    m.use('marble', 0xd8d0c0, { kind: 'polished', dirt: 0.01 }).plate([[-TAN * (E - BACK), E], [TAN * (E - BACK), E], [0, BACK]], 0.03);
    // Waves of colored stone.
    for (let k = 0; k < 7; k++) { m.use('marble', hue(k / 9), { kind: 'polished', dirt: 0 }); const z = -5 + k * 3.2, w = TAN * (z - INNER) * 0.86; const top = Array.from({ length: 21 }, (_, i): P2 => { const u = i / 10 - 1; return [u * w, z + 0.9 * Math.sin(u * 4 + k)]; }); m.plate([...top.map(([x, q]): P2 => [x, q + 0.8]), ...top.toReversed()], 0.036); }
    // Feet of the wings: walls of gold leaf with niches.
    for (const s of [-1, 1]) {
      const [i, c] = [inner(0, s), [0, INNER] as P2], n: P2 = [-s * Math.cos(0.611), Math.sin(0.611)];
      m.use('veneer', 0xc89a58, { dirt: 0 }); const q: P3[] = [at(c, 0), at(i, 0), at(i, BASE), at(c, BASE)]; m.quad(...((s > 0 ? q : [q[1], q[0], q[3], q[2]]) as [P3, P3, P3, P3]));
      for (let k = 1; k < 7; k++) { const t = k / 7, [x, z] = [i[0] * t + n[0] * 1.6, INNER + (i[1] - INNER) * t + n[1] * 1.6]; m.use('paint', 0xd8a850, { metal: 0.92, rough: 0.42, dirt: 0 }).lathe([[1, 0], [1, 0.3], [0.72, 0.6], [0.62, 1.2], [0.62, 6], [0.9, 7], [1.3, 7.6]], x, 0, z, 28); m.light(hue(t), 3, 5).lathe([[1.03, 0.08], [1.03, 0.16]], x, 0, z, 28); }
      m.light(GOLD, 3, 7).beam([c[0] + n[0] * 0.1, 7.3, c[1] + n[1] * 0.1], [i[0] + n[0] * 0.1, 7.3, i[1] + n[1] * 0.1], 0.06, 0.08, 0, 0);
      // The outer foot of each wing, glass to the water.
      const [o, p] = [outer(0, s), [0, BACK] as P2], [o1] = [outer(BASE, s)]; for (let k = 0; k < 12; k++) { const a = (t: number, u: P2): P2 => [u[0] + (p[0] - u[0]) * t, u[1] + (p[1] - u[1]) * t], [A, B, A1, B1] = [a(k / 12, o), a((k + 1) / 12, o), a(k / 12, o1), a((k + 1) / 12, o1)]; m.pane(at(A, 0.1), at(B, 0.1), at(B1, BASE), at(A1, BASE)); m.use('paint', 0xe8ecee, { dirt: 0.08 }).beam(at(A, 0), at(A1, BASE), 0.14, 0.4, 0, 0); }
    }
    m.use('paint', 0xe8ecee, { dirt: 0.04 }); for (const s of [-1, 1]) m.plate([inner(BASE, s), outer(BASE, s), [0, BACK], [0, INNER]].map(([x, z]): P2 => [x, z]), BASE - 0.1, [], false);
    // Water on steps, each with its own color.
    for (let k = 0; k < 6; k++) { const z = -7.2 + k * 1.1, w = 3.2 + k * 0.5, h = 1.9 - k * 0.3; m.use('marble', 0xe4dccc, { dirt: 0 }).box(-w, 0, z, w, h, z + 1.1, 0.02, 'y'); m.use('concrete', 0x2c6c88, { kind: 'water', dirt: 0 }).plate(rect(-w + 0.25, z + 0.1, w - 0.25, z + 1), h + 0.01); m.light(hue(0.1 + k * 0.13), 3, 6).box(-w, h - 0.12, z + 1.1, w, h - 0.06, z + 1.13, 0, 'z'); }
    for (let k = 0; k < 11; k++) { const x = -2.5 + k * 0.5, h = 3.4 + 1.2 * Math.cos(k - 5); m.light(0xc8ecff, 1.6, 4).lathe([[0.04, 0], [0.03, h * 0.7], [0.1, h], [0.02, h * 1.03]], x, 1.9, -6.7, 7); }
    for (const s of [-1, 1]) { const c: P2[] = Array.from({ length: 17 }, (_, i): P2 => { const a = -0.9 + i * 0.1125; return [s * 9 + Math.sin(a) * 3.2, 1 + Math.cos(a) * 2.4]; }); const d = [...c, ...c.map(([x, z]): P2 => [s * 9 + (x - s * 9) * 0.76, 1 + (z - 1) * 0.72]).toReversed()]; m.use('paint', 0xd8a850, { metal: 0.9, rough: 0.45, dirt: 0 }).slab(d, 0.03, 1.02, [], true); m.use('marble', 0xf0ece4, { dirt: 0 }).slab(d.map(([x, z]): P2 => [x * 1.003, z]), 1.02, 1.08, [], true); m.sign('sail-desk', s * 9, 2.6, 2.9, 0, 2.4); }
  });
  // Glass doors under the first bow.
  const line = Array.from({ length: 19 }, (_, k) => cloth(k / 18, BASE + 1)), foot = line.map(([x, , z]): P2 => [x * 1.02, z + 0.2]);
  for (let k = 0; k < 18; k++) { const [p, q] = [foot[k], foot[k + 1]], door = k > 6 && k < 11; m.pane(at(p, door ? 3.35 : 0.05), at(q, door ? 3.35 : 0.05), at(q, BASE + 1), at(p, BASE + 1)); m.section('hall', 500, 1.6, () => { m.use('paint', 0xe8ecee, { dirt: 0.05 }).box(p[0] - 0.07, 0, p[1] - 0.2, p[0] + 0.07, BASE + 1, p[1] + 0.05, 0.01).beam(at(p, 3.35), at(q, 3.35), 0.1, 0.12, 0, 0); }); }
  for (const x of [-4, 0, 4]) m.copy('drum', x, 0.03, 26.4 + (x ? 0 : 0.5) - 1);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const t = 0.3 + k * 0.28, [i] = [inner(0, s)], n: P2 = [-s * Math.cos(0.611), Math.sin(0.611)]; m.copy('lift', i[0] * t + n[0] * 0.05, 0.03, INNER + (i[1] - INNER) * t + n[1] * 0.05, (Math.atan2(n[0], n[1]) * 180) / Math.PI); }
  for (const [x, z] of [[-13, 9], [13, 9], [-15, 14], [15, 14], [-6, 15], [6, 15]]) m.copy('table', x, 0.03, z, rnd() * 360);
  for (const [x, z] of [[-4.6, 2], [4.6, 2], [-10.5, 18], [10.5, 18], [-19, 17.6], [19, 17.6]]) m.copy('pot', x, 0.03, z, rnd() * 360, 0x4c7a50, [1.5, 1.7, 1.5]);
  for (const s of [-1, 1]) m.place('clerk', s * 9, 0.03, 1.5, 0);
  for (const [who, x, z, d] of [['passer', 2.6, 10, 190], ['courier', -7.6, 7, 200], ['passer', 8, 13, 250], ['guard', -2.2, 21.4, 10]] as const) m.place(who, x, 0.03, z, d);
}

/** High up: a disc to land on that reaches out over the sail, and a dining room behind the mast. */
const PAD: P3 = [0, 178, 11];
function sky(m: Mason): void {
  const [x, y, z] = PAD, R = 12.5;
  m.section('pad', 1e9, 1.3, () => {
    m.use('asphalt', 0x3c5a78, { kind: 'wet', dirt: 0.15 }).slab(circle(R, 64, x, z), y - 0.5, y, [], true); m.use('paint', 0xf0f2f2, { dirt: 0.06 }).slab(circle(R + 0.5, 64, x, z), y - 0.9, y - 0.1, [circle(R, 64, x, z)], true);
    m.use('paint', 0xf0ece0, { dirt: 0.2 }).plate(circle(9.4, 64, x, z), y + 0.01, [circle(8.9, 64, x, z)]).plate(rect(x - 2.8, z - 3.6, x - 1.9, z + 3.6), y + 0.01).plate(rect(x + 1.9, z - 3.6, x + 2.8, z + 3.6), y + 0.01).plate(rect(x - 1.9, z - 0.45, x + 1.9, z + 0.45), y + 0.01);
    m.light(SKY, 4, 7).wall(circle(R + 0.53, 64, x, z), y - 0.6, y - 0.4, false, true, true); m.light(0x50ffa0, 5, 4); for (let i = 0; i < 20; i++) { const a = i * 0.314; m.lathe([[0.09, 0], [0.09, 0.08], [0.01, 0.09]], x + Math.sin(a) * (R - 0.5), y, z + Math.cos(a) * (R - 0.5), 8); }
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.5; m.flood(x + Math.sin(a) * (R + 0.1), y + 0.6, z + Math.cos(a) * (R + 0.1), [-Math.sin(a), -0.3, -Math.cos(a)], 0xe8f4ff, 110, 0.35); }
    // Arms from both wings, and a walk back to the hall's top.
    m.use('paint', 0xf0f2f2, { dirt: 0.06, rough: 0.6 }); for (const s of [-1, 1]) { const [i, o] = [inner(158, s), outer(174, s)]; m.tube([[s * 8, y - 0.8, z + 5], at([i[0] + s * 2, i[1]], 158)], 0.45, 12).tube([[s * 7, y - 0.8, z - 8], at(o, 174)], 0.4, 12).tube([[s * 2, y - 0.8, z + 9], at([i[0] + s * 1, i[1]], 158)], 0.3, 10); }
    m.use('checker', 0xa8b0b4, { dirt: 0.1 }).box(-1.4, y - 0.3, edge(y) - 1, 1.4, y - 0.015, z - R + 0.6, 0.02);
  });
  m.section('rails', 500, 1.4, () => { for (const s of [-1, 1]) rail(m, [[s * 1.35, edge(y) - 0.8], [s * 1.35, z - R + 0.4]], y, false, SKY); });
  // The dining room: a long flat egg of glass that hangs on the mast, 190 meters up.
  const Y = 190, Zc = BACK - 4, oval = (k: number): P2[] => circle(1, 48).map(([u, w]): P2 => [u * 19 * k, Zc + w * 7.4 * k]);
  m.section('dining', 1e9, 1, () => {
    m.use('paint', 0xf0f2f2, { dirt: 0.06 }); m.sheet(48, 8, (s, t) => { const a = -s * 6.283, b = (t * Math.PI) / 2; return [Math.sin(a) * 19.4 * Math.cos(b * 0.98), Y - 0.1 - 2.8 * Math.sin(b), Zc + Math.cos(a) * 7.8 * Math.cos(b * 0.98)]; }, true); m.slab(oval(1.03), Y + 4.2, Y + 4.8, [], true); m.sheet(48, 6, (s, t) => { const a = s * 6.283, b = (t * Math.PI) / 2; return [Math.sin(a) * 19.4 * Math.cos(b * 0.98), Y + 4.8 + 1.5 * Math.sin(b), Zc + Math.cos(a) * 7.6 * Math.cos(b * 0.98)]; }, true);
    m.light(GOLD, 3.4, 6).wall(oval(1.035), Y + 4.3, Y + 4.42, false, true, true); // The line of light below the glass ends at the terrace. Under its boards it shone through the joints.
    const line = oval(1.025), end = (side: number): P2 => [19 * 1.025 * Math.sqrt(1 - (2.46 / (7.4 * 1.025)) ** 2), Zc + Math.sign(line[side][1] - Zc) * 2.46];
    m.light(SKY, 3.4, 5).wall([end(15), ...line.slice(15), ...line.slice(0, 10), end(9)], Y - 0.1, Y + 0.02, false, false, true);
    m.use('carpet', 0x8c4038, { dirt: 0 }).plate(oval(0.99), Y + 0.03); m.use('veneer', 0xa87c50, { dirt: 0 }).plate(oval(1), Y + 4.18, [], false);
    for (let i = 0; i < 26; i++) { const a = i * 0.2417, k = i % 2 ? 0.8 : 0.5; m.light(GOLD, 7, 24).plate(circle(0.15, 10, Math.sin(a) * 19 * k, Zc + Math.cos(a) * 7.4 * k), Y + 4.17, [], false); }
    m.use('paint', 0xd8a850, { metal: 0.9, rough: 0.45, dirt: 0 }); for (let i = 0; i < 24; i++) { if (i === 6) continue; const p = oval(1.005)[i * 2]; m.box(p[0] - 0.05, Y, p[1] - 0.05, p[0] + 0.05, Y + 4.2, p[1] + 0.05, 0); }
    m.use('veneer', 0x8a5c34, { dirt: 0 }).lathe([[3, 0], [3, 4.15]], 0, Y, BACK - 2, 40); m.light(GOLD, 3, 5).lathe([[3.03, 2.6], [3.03, 2.68]], 0, Y, BACK - 2, 40);
  });
  // At its east end the glass is open, and a small terrace lets people land.
  // Its boards begin where the round floor ends, under a strip of brass.
  const rim = (k: number): P2[] => Array.from({ length: 9 }, (_, i): P2 => { const w = -2.5 + (i / 8) * 5; return [19 * k * Math.sqrt(1 - (w / (7.4 * k)) ** 2), Zc + w]; });
  m.section('dining', 1e9, 1, () => { m.use('planks', 0xa08060, { dirt: 0.08 }).slab([...rim(0.99), [24, Zc + 2.5], [24, Zc - 2.5]], Y - 0.25, Y + 0.03); m.use('paint', 0xd8a850, { metal: 0.9, rough: 0.45, dirt: 0 }).slab([...rim(0.986), ...rim(0.994).toReversed()], Y, Y + 0.04); m.light(SKY, 3.4, 5).box(24, Y - 0.2, Zc - 2.4, 24.03, Y - 0.1, Zc + 2.4, 0, 'x'); m.use('paint', 0xf0f2f2, { dirt: 0.06 }); for (const s of [-1, 1]) m.tube([[23.4, Y - 0.25, Zc + s * 2], [15.5, Y - 2.1, Zc + s * 1.2]], 0.12, 8); });
  m.section('rails', 500, 1.4, () => { rail(m, [[19.2, Zc - 2.4], [23.9, Zc - 2.4], [23.9, Zc + 2.4], [19.2, Zc + 2.4]], Y + 0.03, false, SKY); });
  const o = oval(1); for (let i = 0; i < 48; i++) if (i < 10 || i > 13) m.pane(at(o[i], Y + 0.05), at(o[(i + 1) % 48], Y + 0.05), at(o[(i + 1) % 48], Y + 4.2), at(o[i], Y + 4.2));
  for (let i = 0; i < 12; i++) { const a = i * 0.5236 + 0.26, [u, w] = [Math.sin(a) * 15.6, Zc + Math.cos(a) * 5.4]; if (Math.hypot(u, w - BACK + 2) > 4) m.copy('table', u, Y + 0.04, w, (i * 47) % 360); }
  for (const [who, u, w, d] of [['clerk', -5, Zc + 3, 60], ['passer', 12, Zc - 1, 200], ['cook', 4.4, Zc + 1.6, -40]] as const) m.place(who, u, Y + 0.04, w, d);
}

function ground(m: Mason): void {
  const rnd = dice(3);
  const isle: P2[] = Array.from({ length: 64 }, (_, i): P2 => { const a = (i / 64) * 6.283, [s, c] = [Math.sin(a), Math.cos(a)], r = 1 / ((Math.abs(s) / 37.5) ** 2.6 + (Math.abs(c) / 33) ** 2.6) ** (1 / 2.6); return [s * r, c * r + 1]; });
  const E = edge(0), house: P2[] = [[-TAN * (E - BACK), E], [TAN * (E - BACK), E], [0, BACK]];
  m.section('ground', 900, 1.2, () => {
    m.use('paving', 0xb0aca4, { kind: 'wet', dirt: 0.15 }).plate(rect(-45.5, -40, 45.5, 40), 0, [rect(-44, -38.5, 44, 38.5)]).plate(isle, 0.02, [house]); m.use('granite', 0xd0ccc4, { dirt: 0.1 }).wall(isle, -0.9, 0.02, false, true, true).wall(rect(-44, -38.5, 44, 38.5), -0.9, 0, true);
    m.light(SKY, 3.2, 8).wall(isle.map(([x, z]): P2 => [x * 1.001, z * 1.001]), -0.25, -0.17, false, true, true).wall(rect(-43.98, -38.48, 43.98, 38.48), -0.3, -0.22, true);
    for (const x of [-27, 27]) { bed(m, x - 5, 20, x + 5, 27, 0.02, 0.45, 0xa8a49c, SKY); }
  });
  m.section('ground', 900, 0.9, () => m.use('concrete', 0x1c5068, { kind: 'water', dirt: 0 }).plate(rect(-44, -38.5, 44, 38.5), -0.4, [isle]));
  // Two bridges, and palms on both sides of the way.
  for (const x of [-8, 8]) { m.section('ground', 900, 1, () => m.use('marble', 0xd8d0c0, { kind: 'wet', dirt: 0.1 }).box(x - 2.4, -0.35, 31, x + 2.4, 0.05, 39.4, 0.03)); m.section('rails', 500, 1.2, () => { for (const s of [-2.3, 2.3]) rail(m, [[x + s, 33], [x + s, 38.6]], 0.05, false, SKY); }); }
  for (const x of [-27, 27]) { fill(m, ['bush', 'reed'], x - 5, 20, x + 5, 27, 0.42, 1.2, x + 50); for (const d of [-3, 2.6]) m.copy('palm', x + d, 0.42, 23 + rnd(), rnd() * 360, 0x5c8a48); }
  for (let i = 0; i < 9; i++) { const a = 2.1 + i * 0.26, k = 0.9; m.copy(i % 2 ? 'palm' : 'palm2', Math.sin(a) * 33 * k, 0, Math.cos(a) * 29 * k, rnd() * 360, GREENS[i % 5]); }
  for (let i = 0; i < 8; i++) m.copy('bollard', -14 + i * 4, 0.02, 31);
  for (const s of [-1, 1]) m.copy('bench', s * 17, 0.02, 29.6, 180);
  m.section('ground', 900, 1, () => { m.sign('sail-name', 0, 10.2, 27.4, 0, 9); });
  for (const [who, x, z, d] of [['passer', -7.4, 35, 170], ['courier', 9, 32, 190], ['passer', 20, 28.4, 260]] as const) m.place(who, x, 0.05, z, d);
}
