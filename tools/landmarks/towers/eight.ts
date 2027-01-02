import { circle, dice, rect, type Mason, type P2, type P3 } from '../mason.ts';
import { basin, bed, fill, GREENS, hasBollard, hasDrum, hasTable, walls } from '../more.ts';
import { hasBench, hasBush, hasLift, hasPot, hasTree, hasTuft, rail, ring } from '../things.ts';

/** After Taipei 101: a foot like a pyramid, then eight cups stacked like a bamboo. A ball of gold as heavy as a ship hangs in the top and keeps it still. */
const JADE = 0x50f0a0, GOLD = 0xffd070, FLOOR = 4, FOOT = 64, CUP = 20, CUPS = 8, TOP = FOOT + CUP * CUPS;
/** A square whose corners step in twice. */
const notched = (r: number, c = 0.16): P2[] => {
  const k = r * c, out: P2[] = [];
  for (let i = 0; i < 4; i++) { const t = i * 1.5708, [s, n] = [Math.sin(t), Math.cos(t)]; for (const [x, z] of [[-(r - 2 * k), r], [r - 2 * k, r], [r - 2 * k, r - k], [r - k, r - k], [r - k, r - 2 * k]] as const) out.push([x * n + z * s, -x * s + z * n]); }
  return out;
};
/** The ball's room takes the two highest cups, apart from their glass. */
const HALL = TOP - 2 * CUP + 2, IN = 13.4;

export function build(m: Mason): void {
  m.pen.dirt = 0.12;
  hasTree(m, 'tree', 6.5, 54, 0.15, 2600, 90); hasBush(m, 'bush', 0.55, 240, 4, 0.08); hasTuft(m, 'reed', 0.9, 0.5, 80, 5);
  hasBench(m, 'bench', 2.2, JADE); hasBollard(m); hasDrum(m, 'drum', GOLD, 0xa89460); hasTable(m, 'table', 3, 0x1c4a38, 0x202422); hasPot(m, 'pot', 12, 1.5, 0x5c6a60); hasLift(m, 'lift', 0xb89a58);
  parts(m);
  foot(m);
  cups(m);
  top(m);
  weight(m);
  hall(m);
  ground(m);
}

function parts(m: Mason): void {
  // A curl of cloud in steel, for the corners of every cup.
  m.part('cloud', 1200, () => {
    m.use('paint', 0xc8d0c0, { metal: 0.8, rough: 0.5, dirt: 0.1 });
    const curl = (s: number): P3[] => Array.from({ length: 26 }, (_, i) => { const t = i / 25, a = t * 7.2, r = 1.15 * (1 - t * 0.82); return [s * (1.15 - Math.cos(a) * r), 0.5 + Math.sin(a) * r, 0.25]; });
    for (const s of [-1, 1]) m.tube(curl(s), (t) => 0.3 - 0.16 * t, 10);
    m.lathe([[0.01, 2.6], [0.34, 2.1], [0.42, 1.5], [0.3, 0.9], [0.01, 0.6]], 0, 0, 0.2, 14).box(-2.5, -1.1, -0.1, 2.5, -0.7, 0.5, 0.06);
    m.light(JADE, 3, 4).box(-2.3, -0.68, 0, 2.3, -0.6, 0.3, 0);
  }, 'same');
  // An old coin with a square hole, as wide as five floors are high.
  m.part('coin', 1500, () => {
    m.use('paint', 0xc89a48, { metal: 0.9, rough: 0.5, dirt: 0.15 });
    const hole: P2[] = [[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]];
    m.put(0, 0, 0, 0, () => { m.slab(circle(5.2, 64), 0, 0.5, [hole], true).slab(circle(5.2, 64), 0.5, 0.8, [circle(4.5, 64)], true).slab([[-2, 2], [2, 2], [2, -2], [-2, -2]], 0.5, 0.8, [hole]); for (let i = 0; i < 4; i++) { const a = i * 1.5708; m.box(Math.sin(a) * 3.2 - 0.6, 0.5, Math.cos(a) * 3.2 - 0.6, Math.sin(a) * 3.2 + 0.6, 0.75, Math.cos(a) * 3.2 + 0.6, 0.15, 'y'); } m.light(GOLD, 3, 7).wall(circle(5.24, 64), 0.05, 0.16, false, true, true); }, 90);
  }, 'same');
}

const footAt = (y: number): number => 25 - (y / FOOT) * 8.5;
function foot(m: Mason): void {
  const many = FOOT / FLOOR;
  for (let f = 3; f < many; f++) { const y = f * FLOOR, [a, b] = [notched(footAt(y), 0.1), notched(footAt(y + FLOOR), 0.1)]; walls(m, a, b, y + 0.7, y + FLOOR, { bay: 1.6, floor: FLOOR - 0.7, kind: 0, seed: 41, awake: 0.5, far: 1, wall: 0x2c4a40, post: 0.05, slab: 0.04, deep: 8 }, f); }
  m.section('foot', 1e9, 2.4, () => {
    for (let f = 3; f <= many; f++) { const y = f * FLOOR, r = footAt(y); m.use('painted', 0x3c6a58, { metal: 0.4, dirt: 0.15 }).slab(notched(r + 0.22, 0.1), y - 0.1, y + 0.7); if (f % 4 === 3) m.light(JADE, 2.8, 3).slab(notched(r + 0.27, 0.1), y + 0.5, y + 0.58); }
    for (let i = 0; i < 4; i++) m.put(0, 0, 0, i * 90, () => { for (const x of [-0.62, -0.31, 0, 0.31, 0.62]) m.use('steel', 0x9ab0a4, { dirt: 0.1 }).beam([x * footAt(12), 12, footAt(12) + 0.3], [x * footAt(FOOT), FOOT, footAt(FOOT) + 0.3], 0.5, 0.6, 0, 0.02); });
  });
  for (let i = 0; i < 4; i++) { const r = footAt(FOOT - 5) + 0.9, t = i * 1.5708; m.copy('coin', Math.sin(t) * r, FOOT - 5, Math.cos(t) * r, i * 90); }
}

function cups(m: Mason): void {
  for (let c = 0; c < CUPS; c++) {
    const y0 = FOOT + c * CUP, open = y0 + CUP > HALL;
    const at = (y: number): number => 15.2 + ((y - y0) / CUP) * 3.1;
    for (let f = 0; f < CUP / FLOOR; f++) {
      const y = y0 + f * FLOOR, [a, b] = [notched(at(y)), notched(at(y + FLOOR))];
      // On the ledge between the two highest cups the glass is left out on all four sides, so people who land there can walk in.
      if (open) { for (let i = 0; i < 20; i++) if (c < CUPS - 1 || f || i % 5) { const j = (i + 1) % 20; m.pane([a[i][0], y, a[i][1]], [a[j][0], y, a[j][1]], [b[j][0], y + FLOOR, b[j][1]], [b[i][0], y + FLOOR, b[i][1]]); } }
      else walls(m, a, b, y + 0.8, y + FLOOR, { bay: 1.5, floor: FLOOR - 0.8, kind: 0, seed: 50 + c, awake: 0.52, far: 1, wall: 0x2c4a40, post: 0.045, slab: 0.03, deep: 7 }, f);
    }
    m.section('cups', 1e9, 2.6, () => {
      for (let f = 0; f < CUP / FLOOR; f++) { const y = y0 + f * FLOOR, r = at(y) + 0.2; if (open) m.use('steel', 0x9ab0a4, { dirt: 0.08 }).slab(notched(r), y - 0.1, y + 0.25, [notched(r - 0.5)]); else m.use('painted', 0x3c6a58, { metal: 0.4, dirt: 0.15 }).slab(notched(r), y - (f ? 0.1 : 0.14), y + 0.8); }
      for (let i = 0; i < 4; i++) m.put(0, 0, 0, i * 90, () => { for (let k = -5; k <= 5; k++) m.use('steel', 0x9ab0a4, { dirt: 0.1 }).beam([k * 1.9 * 0.97, y0, at(y0) + 0.28], [k * 1.9 * 1.1, y0 + CUP, at(y0 + CUP) + 0.28], 0.14, 0.4, 0, 0); });
      // The lip: a roof that sticks out, with a band of light under it.
      const r = at(y0 + CUP);
      m.use('painted', 0x4a8068, { metal: 0.5, dirt: 0.12 }).slab(notched(r + 0.9), y0 + CUP - 0.5, y0 + CUP + 0.5, c === CUPS - 1 || !open ? [] : [notched(IN + 0.9)]);
      m.light(JADE, 3.4, 5).slab(notched(r + 0.94), y0 + CUP + 0.1, y0 + CUP + 0.24, [notched(r + 0.85)]);
      m.light(GOLD, 3, 5).slab(notched(r + 0.5), y0 + CUP - 0.62, y0 + CUP - 0.5, [notched(r + 0.2)]);
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const a = i * 1.5708, q = 15.2 * 0.62, [x, z] = [s * q, 15.3]; m.flood(x * Math.cos(a) + z * Math.sin(a) * 1.07, y0 + 0.9, -x * Math.sin(a) + z * Math.cos(a) * 1.07, [Math.sin(a) * 0.35, 1, Math.cos(a) * 0.35], 0xa0ffd0, 130, 0.5); }
    });
    for (let i = 0; i < 4; i++) { const t = i * 1.5708, r = at(y0 + CUP) + 0.7; m.copy('cloud', Math.sin(t) * r, y0 + CUP + 1.4, Math.cos(t) * r, i * 90); const d = (at(y0 + CUP) - 2.2) * 1.02, u = t + 0.7854; m.copy('cloud', Math.sin(u) * d * 1.3, y0 + CUP + 1.2, Math.cos(u) * d * 1.3, i * 90 + 45, 0xffffff, [0.8, 0.8, 0.8]); }
  }
}

function top(m: Mason): void {
  m.section('top', 1e9, 2, () => {
    m.use('paving', 0x50605a, { kind: 'wet', dirt: 0.3 }).plate(notched(18), TOP + 0.52);
    for (let i = 0; i < 5; i++) { const y = TOP + 0.5 + i * 4.2, r = 10.5 - i * 1.5; m.use('painted', 0x3c6a58, { metal: 0.4, dirt: 0.15 }).slab(notched(r), y, y + 3.6); m.use('painted', 0x4a8068, { metal: 0.5 }).slab(notched(r + 0.5), y + 3.6, y + 4.2); m.light(i % 2 ? JADE : GOLD, 3.2, 6).slab(notched(r + 0.54), y + 3.8, y + 3.92); for (let k = 0; k < 4; k++) m.put(0, 0, 0, k * 90, () => { for (let j = -3; j <= 3; j++) m.light(GOLD, 2.4, 3).box(j * r * 0.19 - 0.12, y + 0.7, r, j * r * 0.19 + 0.12, y + 3, r + 0.05, 0, 'z'); }); }
    const y = TOP + 21.5; m.use('steel', 0xc8d4cc, { dirt: 0.08 }).lathe([[3, 0], [2.4, 2], [1.4, 3], [1.1, 9], [1.6, 9.6], [1.1, 10.2], [0.8, 19], [1.2, 19.5], [0.8, 20], [0.4, 32], [0.05, 41]], 0, y, 0, 20);
    m.light(JADE, 3.4, 6); for (const h of [3.1, 9.4, 19.3]) m.lathe([[1.7, h], [1.75, h + 0.15], [1.7, h + 0.3]], 0, y, 0, 20); m.light(0xff2418, 7, 4, 'blink').lathe([[0.01, 0.4], [0.3, 0], [0.01, -0.4]], 0, y + 41, 0, 10);
    for (let i = 0; i < 4; i++) m.flood(Math.sin(i * 1.5708) * 13, TOP + 1, Math.cos(i * 1.5708) * 13, [-Math.sin(i * 1.5708) * 0.5, 1, -Math.cos(i * 1.5708) * 0.5], 0xa0ffd0, 260, 0.7);
  });
  m.section('signs', 1e9, 2, () => { for (const s of [0, 180]) m.put(0, 0, 0, s, () => { m.use('painted', 0x141c18, { metal: 0.4 }).box(-1.35, 36.2, footAt(44) + 1.1, 1.35, 51.8, footAt(44) + 1.5, 0.04).box(-0.2, 40, footAt(44), 0.2, 41, footAt(44) + 1.2, 0).box(-0.2, 48, footAt(50), 0.2, 49, footAt(44) + 1.2, 0); m.sign('eight-blade', 0, 44, footAt(44) + 1.53, 0, 2.5); }); });
}

/** The room of the weight: two galleries around a ball of forty-one steel plates that hangs on sixteen ropes and sways a hand's width. */
function weight(m: Mason): void {
  const y = HALL, MID = y + 15.5, R = 4.6, rnd = dice(2), square = notched(IN + 1.2);
  const well = circle(7.6, 64);
  m.section('weight', 900, 0.8, () => {
    m.use('terrazzo', 0x2c3a34, { kind: 'polished', dirt: 0.02 }).plate(square, y + 0.02, [circle(5.6, 56)]); m.use('paint', 0x1c2420).plate(square, y - 0.4, [], false); m.use('granite', 0x3a4640, { dirt: 0 }).wall(circle(5.6, 56), y - 0.4, y + 0.02, true, true, true);
    m.light(JADE, 3, 7).wall(circle(5.58, 56), y - 0.16, y - 0.06, true, true, true);
    // Two galleries, one level with the ball's belly and one above it.
    for (const [k, h] of [[0, 9.4], [1, 18.4]]) {
      m.use('terrazzo', 0x4c5a52, { kind: 'polished', dirt: 0.02 }).plate(square, y + h, [well]); m.use('veneer', 0x8a6434, { dirt: 0 }).plate(square, y + h - 0.45, [well], false); m.use('paint', 0xc89a48, { metal: 0.9, rough: 0.5, dirt: 0 }).wall(well, y + h - 0.45, y + h, true, true, true);
      m.light(GOLD, 3, 3).wall(circle(7.57, 64), y + h - 0.3, y + h - 0.2, true, true, true); for (let i = 0; i < 24; i++) { const a = i * 0.2618; m.light(0xfff0d8, 7, 6).plate(circle(0.11, 10, Math.sin(a) * 10.4, Math.cos(a) * 10.4), y + h - 0.455, [], false); }
      for (let i = 0; i < 8; i++) { const a = i * 0.7854 + 0.39; m.use('paint', 0x3c6a58, { dirt: 0.02, rough: 0.6 }).tube([[Math.sin(a) * 9, y + (k ? 9.4 : 0), Math.cos(a) * 9], [Math.sin(a) * 9, y + h - 0.45, Math.cos(a) * 9]], 0.24, 20); m.use('paint', 0xc89a48, { metal: 0.9, rough: 0.5, dirt: 0 }).lathe([[0.3, 0], [0.3, 0.25], [0.25, 0.3]], Math.sin(a) * 9, y + (k ? 9.4 : 0), Math.cos(a) * 9, 20); }
    }
    // Where the ropes come from.
    m.use('painted', 0x2c3a34, { dirt: 0.1 }).plate(square, TOP - 1.2, [], false); for (const s of [-1, 1]) m.box(-10, TOP - 2.6, s * 3.2 - 0.4, 10, TOP - 1.2, s * 3.2 + 0.4, 0.03).box(s * 3.2 - 0.4, TOP - 2.6, -10, s * 3.2 + 0.4, TOP - 1.2, 10, 0.03);
    for (let i = 0; i < 6; i++) { const a = i * 1.047; m.flood(Math.sin(a) * 7.2, y + 0.4, Math.cos(a) * 7.2, [-Math.sin(a) * 0.45, 1, -Math.cos(a) * 0.45], GOLD, 75, 0.45); m.flood(Math.sin(a + 0.5) * 8.3, TOP - 3, Math.cos(a + 0.5) * 8.3, [-Math.sin(a + 0.5) * 0.5, -1, -Math.cos(a + 0.5) * 0.5], 0xfff0d8, 75, 0.45); }
    m.put(0, y + 9.4, 0, 0, () => m.sign('eight-ball', 0, 1.9, IN + 0.9, 180, 4.4));
  });
  for (const h of [9.4, 18.4]) m.section('rails', 300, 1.2, () => rail(m, circle(7.85, 40), y + h, true, 0));
  const ball = (): void => {
    m.use('paint', 0xd8a038, { metal: 0.95, rough: 0.38, dirt: 0.02 });
    const plates = 41, rows: [number, number][] = [];
    for (let i = 0; i < plates; i++) { const a = -R + (i * 2 * R) / plates, b = -R + ((i + 0.72) * 2 * R) / plates, r = Math.sqrt(Math.max(0.05, R * R - ((a + b) / 2) ** 2)); rows.push([r, a], [r, b], [r - 0.07, b], [r - 0.07, a + (2 * R) / plates]); }
    m.turned(rows, 0, 0, 0, 56);
    m.use('painted', 0x2c3a34, { dirt: 0 }); for (let i = 0; i < 8; i++) { const a = i * 0.7854; m.put(0, 0, 0, i * 45, () => m.sheet(2, 10, (s, t) => { const u = -1.1 + t * 0.95; return [(s - 0.5) * 0.7, Math.sin(u) * (R + 0.16), Math.cos(u) * (R + 0.16)]; }, true, 0.1)); m.use('steel', 0xd0d4d0, { dirt: 0 }); const q = a + 0.2; m.tube([[Math.sin(q) * 3.1, 3.3, Math.cos(q) * 3.1], [Math.sin(q) * 3.1, TOP - 2 - MID, Math.cos(q) * 3.1]], 0.055, 8).tube([[Math.sin(q + 0.12) * 3.1, 3.3, Math.cos(q + 0.12) * 3.1], [Math.sin(q + 0.12) * 3.1, TOP - 2 - MID, Math.cos(q + 0.12) * 3.1]], 0.055, 8); m.use('painted', 0x2c3a34, { dirt: 0 }); }
    m.lathe([[0.01, -R - 0.9], [0.7, -R - 0.8], [0.9, -R - 0.1], [1.4, -R + 0.3]], 0, 0, 0, 24);
  };
  m.part('ball', 2000, ball, 'same');
  m.movers.push({ part: 'ball', path: [[-0.35, MID, -0.12], [0.35, MID, 0.12]], seconds: 7, phase: 0, turn: 0 });
  // Dampers under it, from the lower gallery's edge to the ball.
  m.section('weight', 900, 0.8, () => { for (let i = 0; i < 8; i++) { const a = i * 0.7854 + 0.39, [s, c] = [Math.sin(a), Math.cos(a)]; m.use('painted', 0xb83020, { dirt: 0.05 }).tube([[s * 7.2, y + 7.6, c * 7.2], [s * 5.6, y + 9.6, c * 5.6]], 0.26, 16); m.use('steel', 0xe0e4e0, { dirt: 0 }).tube([[s * 5.6, y + 9.6, c * 5.6], [s * 3.9, y + 11.8, c * 3.9]], 0.13, 12); m.use('painted', 0x2c3a34, { dirt: 0 }).box(s * 7.3 - 0.35, y + 7.2, c * 7.3 - 0.35, s * 7.3 + 0.35, y + 8, c * 7.3 + 0.35, 0.05); } });
  for (const [a, h] of [[0.4, 0], [2, 0], [3.6, 0], [5.2, 0], [1.2, 9.4], [4.4, 9.4], [2.8, 18.4]] as const) m.copy(h ? 'bench' : 'table', Math.sin(a) * 11.2, y + h + 0.02, Math.cos(a) * 11.2, (a * 180) / Math.PI);
  for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.7854; m.copy('pot', Math.sin(a) * 13.6, y + 0.02, Math.cos(a) * 13.6, rnd() * 360, 0x4c7a50, [1.3, 1.5, 1.3]); }
  for (const [who, x, z, h, d] of [['passer', 7.6, 7.2, 0, 230], ['guard', -11.5, 1, 9.4, 90], ['passer', 2.2, 9.7, 9.4, 190], ['clerk', -8.2, -7, 0, 40]] as const) m.place(who, x, y + h + 0.02, z, d);
}

/** The lobby: twelve meters of green stone and brass, with a coin in the floor. */
function hall(m: Mason): void {
  const rnd = dice(7), low = notched(25, 0.1), up = notched(footAt(12), 0.1);
  for (let i = 0; i < 20; i++) { const j = (i + 1) % 20, n = Math.max(1, Math.round(Math.hypot(low[j][0] - low[i][0], low[j][1] - low[i][1]) / 3)); for (let k = 0; k < n; k++) { const mix = (u: P2, v: P2, t: number): P2 => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t], [p, q, p1, q1] = [mix(low[i], low[j], k / n), mix(low[i], low[j], (k + 1) / n), mix(up[i], up[j], k / n), mix(up[i], up[j], (k + 1) / n)], door = Math.abs(p[1]) > 24 && Math.abs(p[0] + q[0]) < 8, foot = door ? 3.35 : 0.05; m.pane([p[0], foot, p[1]], [q[0], foot, q[1]], [q1[0], 11.9, q1[1]], [p1[0], 11.9, p1[1]]); m.section('hall', 400, 1.6, () => { m.use('paint', 0xb08c48, { metal: 0.9, rough: 0.5, dirt: 0.05 }).beam([p[0], 0, p[1]], [p1[0], 11.9, p1[1]], 0.09, 0.3, 0, 0).beam([p[0], 3.35, p[1]], [q[0], 3.35, q[1]], 0.08, 0.1, 0, 0); }); } }
  for (const s of [-1, 1]) for (const x of [-2.5, 2.5]) m.copy('drum', x, 0.03, s * 24.9);
  m.section('hall', 400, 0.9, () => {
    m.use('marble', 0x98aca0, { kind: 'polished', dirt: 0.02 }).plate(low, 0.03); m.use('marble', 0x1c2c24, { kind: 'polished', dirt: 0 }).plate(circle(7.6, 64, 0, 15), 0.045, [circle(6.9, 64, 0, 15)]).plate(rect(-2.4, 12.6, 2.4, 17.4), 0.045, [rect(-1.8, 13.2, 1.8, 16.8)]); m.use('paint', 0xc89a48, { metal: 0.9, rough: 0.5, dirt: 0 }).plate(circle(6.9, 64, 0, 15), 0.045, [circle(6.75, 64, 0, 15)]);
    m.use('veneer', 0xb08850, { dirt: 0 }).plate(notched(footAt(12), 0.1), 11.86, [], false);
    for (let i = 0; i < 9; i++) for (let k = 0; k < 9; k++) { const [x, z] = [-20 + i * 5, -20 + k * 5]; if (Math.abs(x) < 9 && Math.abs(z) < 9) continue; m.light(0xfff0d8, 8, 40).plate(circle(0.17, 10, x, z), 11.89, [], false); }
    m.use('granite', 0x2c4a3c, { dirt: 0, rough: 0.8 }).wall(notched(8.6), 0, 11.9); m.light(JADE, 3, 2.5).slab(notched(8.66), 0.06, 0.12).slab(notched(8.66), 3.2, 3.28);
    for (let i = 0; i < 4; i++) m.put(0, 0, 0, i * 90, () => { m.use('paint', 0xc89a48, { metal: 0.9, rough: 0.45, dirt: 0 }); for (let k = -6; k <= 6; k++) m.box(k * 0.42 - 0.05, 3.5, 8.6, k * 0.42 + 0.05, 11.8, 8.74, 0, 'zyY'); });
    for (const x of [-17, 17]) for (const z of [-17, 17]) { m.use('granite', 0x2c4a3c, { dirt: 0 }).box(x - 1, 0, z - 1, x + 1, 11.9, z + 1, 0.06, 'yY'); m.light(JADE, 3, 2).box(x - 1.03, 0.1, z - 1.03, x + 1.03, 0.16, z + 1.03, 0, 'yY'); }
    m.use('granite', 0x2c4a3c, { dirt: 0 }).box(-4, 0, 10.6, 4, 1.05, 11.3, 0.04); m.use('paint', 0xc89a48, { metal: 0.9, rough: 0.4, dirt: 0 }).box(-4.1, 1.05, 10.5, 4.1, 1.1, 11.4, 0.01); m.light(GOLD, 3, 5).box(-3.9, 0.06, 11.3, 3.9, 0.12, 11.34, 0);
    m.sign('eight-name', 0, 5.4, 8.9, 0, 6.4);
  });
  for (const s of [1, 3]) for (let k = 0; k < 3; k++) { const t = s * 1.5708, x = -2.6 + k * 2.6; m.copy('lift', x * Math.cos(t) + Math.sin(t) * 8.64, 0.03, -x * Math.sin(t) + Math.cos(t) * 8.64, s * 90); }
  for (const x of [-14, 14]) for (const z of [-9, 0, 9]) m.copy(z ? 'table' : 'bench', x, 0.03, z, x > 0 ? -90 : 90);
  for (const x of [-20, 20]) for (const z of [-12, 12]) m.copy('pot', x, 0.03, z, rnd() * 360, 0x4c7a50, [1.5, 1.7, 1.5]);
  for (const [who, x, z, d] of [['clerk', 1.2, 10.1, 0], ['passer', -2.4, 14.8, 160], ['courier', 9, 19.4, 210], ['passer', -13, 7.4, 20]] as const) m.place(who, x, 0.03, z, d);
}

function ground(m: Mason): void {
  const rnd = dice(13);
  m.section('ground', 900, 1.2, () => {
    m.use('paving', 0x848a84, { kind: 'wet', dirt: 0.28 }).plate(rect(-47.6, -46.6, 47.6, 46.6), 0, [notched(25, 0.1)]);
    for (const s of [-1, 1]) basin(m, s > 0 ? 8 : -24, 31, s > 0 ? 24 : -8, 37, 0.02, 0.5, 0x2c3a34, JADE, 0.08);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bed(m, sx > 0 ? 31 : -45, sz > 0 ? 30 : -44, sx > 0 ? 45 : -31, sz > 0 ? 44 : -30, 0, 0.5, 0x50605a, JADE);
    for (const s of [-1, 1]) bed(m, s > 0 ? 34 : -42, -14, s > 0 ? 42 : -34, 14, 0, 0.5, 0x50605a, JADE);
    m.light(JADE, 2.6, 3); for (let i = 1; i < 6; i++) m.slab(notched(25 + i * 1.1, 0.1).filter(() => true), 0, 0.006, [notched(25 + i * 1.1 - 0.06, 0.1)]);
  });
  for (const s of [-1, 1]) m.section('ground', 900, 0.7, () => m.put(s * 16, 0, 34, 0, () => { m.use('granite', 0x3a4640, { dirt: 0.1 }).box(-1.3, -0.1, -1.3, 1.3, 1, 1.3, 0.08); m.use('paint', 0xc89a48, { metal: 0.9, rough: 0.45, dirt: 0.05 }); ring(m, 0.01, 0.02, 1, 0, 0, 8); m.put(0, 4, 0, 30 * s, () => { m.tube(Array.from({ length: 49 }, (_, i): P3 => [Math.sin(i * 0.1309) * 2.6, Math.cos(i * 0.1309) * 2.6, 0]), 0.34, 14, 0, false); m.box(-1.1, -1.1, -0.18, 1.1, -0.8, 0.18, 0.04).box(-1.1, 0.8, -0.18, 1.1, 1.1, 0.18, 0.04).box(-1.1, -0.8, -0.18, -0.8, 0.8, 0.18, 0.04).box(0.8, -0.8, -0.18, 1.1, 0.8, 0.18, 0.04); for (let i = 0; i < 4; i++) { const a = i * 1.5708; m.beam([Math.sin(a) * 1, Math.cos(a) * 1, 0], [Math.sin(a) * 2.4, Math.cos(a) * 2.4, 0], 0.3, 0.3, 0, 0.04); } }); m.light(GOLD, 3, 9).lathe([[1, 1.01], [1, 1.06], [0.9, 1.06]], 0, 0, 0, 24); }));
  for (const sx of [-1, 1]) { for (const sz of [-1, 1]) { const [a, b] = [sx > 0 ? 31 : -45, sz > 0 ? 30 : -44]; for (const [dx, dz] of [[3.5, 4], [10, 3], [7, 10.5]]) m.copy('tree', a + dx, 0.44, b + dz, rnd() * 360, GREENS[Math.floor(rnd() * 5)]); fill(m, ['bush', 'reed', 'reed'], a, b, a + 14, b + 14, 0.44, 2, a + b + 200); } const a = sx > 0 ? 34 : -42; fill(m, ['bush', 'reed'], a, -14, a + 8, 14, 0.44, 2, a + 300); for (const z of [-9, 0, 9]) m.copy('tree', a + 4, 0.44, z, rnd() * 360, GREENS[Math.floor(rnd() * 5)]); m.copy('bench', sx * 30, 0, 8, sx * -90); }
  for (let i = 0; i < 8; i++) m.copy('bollard', -28 + i * 8, 0, 28.5);
  for (const [who, x, z, d] of [['passer', -5, 31, 170], ['courier', 4, 39, 200], ['passer', 27, 27, -60], ['guard', 5.6, 26.8, 0]] as const) m.place(who, x, 0, z, d);
}
