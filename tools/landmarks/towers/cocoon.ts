import { circle, dice, rect, type Mason, type P2, type P3 } from '../mason.ts';
import { basin, bed, fill, GREENS, hasBollard, hasDrum, hasTable, strip, walls } from '../more.ts';
import { hasBench, hasBush, hasPot, hasTree, hasTuft, rail } from '../things.ts';

/** After Mode Gakuen Cocoon Tower in Tokyo: a school of fashion in a white web. The last thirty meters are empty, and cloth hangs there to dry. */
const TOP = 204, FLOOR = 4, GLASS = 168, BASE = 8;
const VIOLET = 0xc070ff, PINK = 0xff60c8, WARM = 0xffd8b0;
/** How wide it is at a height: a foot, a belly, and a tip that closes. */
const wide = (y: number): number => { const t = y / TOP; return 25.5 * (0.7 + 0.62 * t - 0.5 * t * t - 0.62 * Math.max(0, t) ** 3.6) * (t > 0.86 ? Math.sqrt(Math.max(0.06, 1 - ((t - 0.86) / 0.155) ** 2 * 0.86)) : 1); };
/** Three curved leaves that meet in three clefts. */
const skin = (a: number, y: number, by = 0): P2 => { const u = Math.abs(Math.cos(a * 1.5)), r = wide(y) * (0.885 + 0.115 * u ** 0.55) + by; return [Math.sin(a) * r, Math.cos(a) * r]; };
const SEGMENTS = 72;
const line = (y: number, by = 0): P2[] => Array.from({ length: SEGMENTS }, (_, i) => skin((i / SEGMENTS) * Math.PI * 2, y, by));
/** Clefts are where the cosine is zero: 60, 180 and 300 degrees. */
const cleft = (i: number): boolean => { const d = ((((i + 0.5) / SEGMENTS) * 360 - 60) % 120 + 120) % 120; return d < 7 || d > 113; };
const at = ([x, z]: P2, y: number): P3 => [x, y, z];

export function build(m: Mason): void {
  m.pen.dirt = 0.1;
  hasTree(m, 'tree', 7, 33, 0.15, 2800, 100); hasBush(m, 'bush', 0.5, 240, 4, 0.08); hasTuft(m, 'reed', 0.8, 0.5, 80, 5);
  hasBench(m, 'bench', 2.2, VIOLET); hasBollard(m, 'bollard', 0xe8d8ff); hasDrum(m, 'drum', WARM, 0xd0d0d4); hasTable(m, 'table', 3, 0x5c3a70, 0xd8d4d0); hasPot(m, 'pot', 12, 1.6, 0xd8d4d0);
  m.part('lift2', 200, () => { m.use('steel', 0xd0d0d6, { dirt: 0.02 }); for (const x of [-0.56, 0.56]) m.box(x - 0.55, 0.02, 0, x + 0.55, 2.3, 0.03, 0.006, 'z'); m.use('paint', 0x6a3c90, { dirt: 0 }).box(-1.3, 0, 0, -1.12, 2.5, 0.08, 0.01, 'z').box(1.12, 0, 0, 1.3, 2.5, 0.08, 0.01, 'z').box(-1.12, 2.31, 0, 1.12, 2.5, 0.08, 0.01, 'z'); m.light(VIOLET, 3.5, 3).box(-0.2, 2.38, 0.08, 0.2, 2.44, 0.085, 0, 'z'); }, 'same');
  body(m);
  web(m);
  silk(m);
  egg(m);
  hall(m);
  ground(m);
}

function body(m: Mason): void {
  const many = (GLASS - BASE) / FLOOR;
  for (let f = 0; f < many; f++) {
    const y = BASE + f * FLOOR, [a, b] = [line(y), line(y + FLOOR)];
    walls(m, a, b, y, y + FLOOR, { bay: 2, floor: FLOOR, kind: 0, seed: 91, awake: 0.5, far: 1, wall: 0x1c2a4c, post: 0.04, slab: 0.07, deep: 7 }, f, true, cleft);
    // In the clefts there are gardens of three floors, always lit.
    walls(m, a, b, y, y + FLOOR, { bay: 2, floor: FLOOR, kind: 0, seed: 92, awake: 1, far: 1, wall: 0xc8c8d0, post: 0.03, slab: f % 3 ? 0 : 0.1, deep: 9 }, f, true, (i) => !cleft(i));
  }
  m.section('bands', 1e9, 2.4, () => {
    for (let f = 0; f <= many; f += 3) { const y = BASE + f * FLOOR, out = line(y, 0.1); m.light(f % 2 ? VIOLET : PINK, 2.8, 3); for (let i = 0; i < SEGMENTS; i++) if (cleft(i)) m.beam(at(out[i], y), at(out[(i + 1) % SEGMENTS], y), 0.12, 0.2, 0, 0); }
    m.use('paint', 0xe4e4e8, { dirt: 0.05 }).slab(line(BASE, 0.5), BASE - 0.5, BASE + 0.1, [], true).slab(line(GLASS, 0.3), GLASS - 0.4, GLASS, [], true);
  });
}

/** The web: two families of curved bands that cross, thicker where they meet the clefts, and thin threads between them. */
function web(m: Mason): void {
  const rnd = dice(12), bend = (f: (y: number) => number, y0: number, y1: number, w: number, by: number): void => {
    const n = Math.max(6, Math.round((y1 - y0) / 4)), p: { a: number; y: number }[] = Array.from({ length: n + 1 }, (_, i) => { const y = y0 + ((y1 - y0) * i) / n; return { a: f(y), y }; });
    // A flat band that lies on the skin, with a front and two sides.
    const edge = (s: number, up: number): P3[] => p.map((k, i) => {
      const [q, r] = [p[Math.max(0, i - 1)], p[Math.min(n, i + 1)]], da = r.a - q.a, dy = r.y - q.y, R = wide(k.y), l = Math.hypot(da * R, dy), y = Math.min(TOP - 0.5, k.y - ((da * R) / l) * (w / 2) * s);
      return at(skin(k.a + ((dy / l) * (w / 2) * s) / R, y, by + up), y);
    });
    strip(m, edge(-1, 0.3), edge(1, 0.3)); for (const s of [-1, 1]) strip(m, edge(s, 0), edge(s, 0.3));
  };
  m.section('web', 1e9, 3, () => {
    m.use('paint', 0xf0f0f2, { dirt: 0.1, rough: 0.7 });
    const end = TOP - 0.6;
    for (let i = 0; i < 27; i++) for (const s of [-1, 1]) {
      const a = (i / 27) * 6.283 + rnd() * 0.16, k = s * (1.1 + rnd() * 1.5), b = rnd() * 0.5 - 0.25;
      bend((y) => a + k * (y / TOP) + b * Math.sin((y / TOP) * 5), 2, end, 0.7 + rnd() * 0.65, 0.12);
    }
    for (let i = 0; i < 110; i++) { const a = rnd() * 6.283, y = 6 + rnd() * 150, k = (rnd() < 0.5 ? -1 : 1) * (0.6 + rnd() * 2.2); bend((v) => a + k * ((v - y) / TOP), y, Math.min(end, y + 20 + rnd() * 50), 0.22 + rnd() * 0.3, 0.06); }
    // Each leaf has an edge along its cleft.
    for (let c = 0; c < 3; c++) for (const s of [-1, 1]) bend(() => (c * 120 + 60 + s * 7.4) * (Math.PI / 180), 1, end, 0.8, 0.16);
    m.use('paint', 0xf0f0f2, { dirt: 0.1 }).slab(line(TOP - 0.7, 0.4), TOP - 1, TOP - 0.4, [line(TOP - 0.7, -0.9)], true);
    m.light(0xff2418, 6, 3, 'blink').lathe([[0.01, 0.3], [0.25, 0], [0.01, -0.3]], 0, TOP + 0.4, skin(0, TOP)[1], 10);
  });
}

/** The tip: a deck of pale wood under open web, with bolts of silk as long as the room is high. */
function silk(m: Mason): void {
  const y = GLASS, rnd = dice(9), deck = line(y, -0.3);
  m.section('silk', 900, 0.8, () => {
    m.use('planks', 0xc8b090, { dirt: 0.04 }).plate(deck, y + 0.02);
    rail(m, line(y, -0.7), y + 0.02, true);
    // A ring for the cloth under the tip, and one halfway.
    m.use('steel', 0xd0d0d4, { dirt: 0 }); for (const [h, k] of [[28, 0.72], [14, 0.7]]) { const r = wide(y + h) * k; m.tube(Array.from({ length: 49 }, (_, i): P3 => [Math.sin((i / 48) * 6.283) * r, y + h, Math.cos((i / 48) * 6.283) * r]), 0.09, 8, 0, false); for (let i = 0; i < 6; i++) { const a = i * 1.047, q = skin(a, y + h); m.tube([[Math.sin(a) * r, y + h, Math.cos(a) * r], at(q, y + h)], 0.06, 6); } }
  });
  const silkOf = (x: number, z: number, top: number, low: number, w: number, turn: number, tint: number, seed: number): void => m.section('cloth', 700, 0.9, () => {
    m.use('cloth', tint, { dirt: 0, rough: 0.55 });
    m.put(x, y, z, turn, () => m.sheet(10, 26, (s, t) => { const h = top + (low - top) * t, k = 0.25 + 0.75 * Math.min(1, t * 3); return [(s - 0.5) * w * (0.35 + 0.65 * k), h, 0.34 * k * Math.sin(s * 9 + seed + t * 3) + 1.1 * Math.sin(t * 3.1 + seed) * t * 0.6]; }, true));
  });
  const tints = [0xd03878, 0x8a3cc0, 0xe8c8d8, 0x3c50c8, 0xf0e0c0, 0xc02840, 0x40a0b8];
  for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.283, r = wide(y + 28) * 0.72; silkOf(Math.sin(a) * r, Math.cos(a) * r, 28, 3.2 + rnd() * 8, 1.9 + rnd() * 0.6, (a * 180) / Math.PI + 30, tints[i % 7], i * 1.7); }
  for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * 6.283, r = wide(y + 14) * 0.7; if (i % 4 === 3) continue; silkOf(Math.sin(a) * r, Math.cos(a) * r, 14, 2.6 + rnd() * 4, 1.6, (a * 180) / Math.PI + 100, tints[(i * 3) % 7], i * 2.3); }
  // Tables to cut on, bolts, and dolls that wear what's half done.
  m.part('cutting', 120, () => { m.use('veneer', 0xc8a070, { dirt: 0 }).box(-1.5, 0.86, -0.7, 1.5, 0.92, 0.7, 0.01); m.use('steel', 0xb0b2b6); for (const x of [-1.4, 1.4]) for (const z of [-0.6, 0.6]) m.tube([[x, 0, z], [x, 0.86, z]], 0.025, 8); m.use('cloth', 0xffffff, { dirt: 0 }).sheet(14, 8, (s, t) => [(s - 0.5) * 2, 0.935 + 0.014 * Math.sin(s * 14 + t * 5), (t - 0.5) * 1.1], true); for (let i = 0; i < 4; i++) m.tube([[-1.2, 0.3, -0.45 + i * 0.28], [1.2, 0.3, -0.45 + i * 0.28]], 0.11, 14); m.light(WARM, 5, 12).box(-1, 2.3, -0.04, 1, 2.34, 0.04, 0); m.use('painted', 0x202226).tube([[-1.45, 0.9, 0], [-1.45, 2.36, 0], [1.45, 2.36, 0], [1.45, 0.9, 0]], 0.018, 6, 0.08); }, 'same');
  m.part('doll', 120, () => { m.use('veneer', 0x6a4a34).lathe([[0.22, 0], [0.22, 0.03], [0.025, 0.06], [0.025, 0.85]], 0, 0, 0, 18); m.use('cloth', 0xe8dcc8, { dirt: 0 }).sheet(24, 14, (s, t) => { const a = s * 6.283, h = 0.84 + t * 0.66, w = 0.17 - 0.055 * Math.sin(t * 5.2 - 0.6) + 0.02, k = t > 0.88 ? Math.max(0.28, 1 - (t - 0.88) * 7) : 1; return [Math.sin(a) * w * 1.1 * k, h, Math.cos(a) * w * 0.78 * k]; }); m.use('cloth', 0xffffff, { dirt: 0 }).sheet(40, 12, (s, t) => { const a = s * 6.283, w = 0.17 + 0.42 * t ** 1.3; return [Math.sin(a) * w * (1 + 0.1 * t * Math.sin(a * 9)), 1.12 - t * 0.98, Math.cos(a) * w * (1 + 0.1 * t * Math.sin(a * 9))]; }, true); }, 'same');
  for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.5; m.copy('cutting', Math.sin(a) * 5.2, y + 0.02, Math.cos(a) * 5.2, (a * 180) / Math.PI + 90, tints[(i * 2) % 7]); }
  for (let i = 0; i < 11; i++) { const a = i * 0.571; m.copy('doll', Math.sin(a) * 11, y + 0.02, Math.cos(a) * 11, rnd() * 360, tints[(i * 5) % 7]); }
  // Lamps on the floor shine up into the cloth.
  for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.2; m.section('silk', 900, 0.8, () => m.flood(Math.sin(a) * 9, y + 0.25, Math.cos(a) * 9, [-Math.sin(a) * 0.25, 1, -Math.cos(a) * 0.25], [PINK, WARM, 0xd8d0ff][i % 3], [60, 95, 80][i % 3], 0.45)); }
  m.section('silk', 900, 0.8, () => { m.use('paint', 0xe4e4e8, { dirt: 0 }).box(-1.5, y, -1.5, 1.5, y + 3, 1.5, 0.05, 'y'); m.sign('cocoon-silk', 0, y + 2.75, 1.53, 0, 2.6); });
  m.copy('lift2', 0, y + 0.02, 1.52);
  for (const [who, x, z, d] of [['clerk', 3.6, 7, 200], ['passer', -7.5, 3, 80], ['clerk', -2.4, -7.6, 20], ['you', 8.5, -3, 260]] as const) m.place(who, x, y + 0.02, z, d);
}

/** The small one beside it: a hall for shows in an egg of dark steel, which opens toward the street. */
function egg(m: Mason): void {
  const X = 27, Z = 24, [rx, ry, rz] = [13, 9.5, 11];
  const point = (s: number, t: number, k = 1): P3 => { const a = s * 6.283, b = t * Math.PI * 0.757; return [X + Math.sin(a) * Math.sin(b) ** 0.9 * rx * k, Math.max(0, ry * k * (0.42 + 0.58 * Math.cos(b)) - 0), Z + Math.cos(a) * Math.sin(b) ** 0.9 * rz * k]; };
  m.section('egg', 1e9, 1.3, () => {
    for (let i = 0; i < 48; i++) for (let j = 0; j < 12; j++) { const c = (i + 0.5) / 48, open = (c < 0.07 || c > 0.93) && j > 8; if (open) continue; m.use('steel', (i * 7 + j * 3) % 5 ? 0x3a3a4c : 0x50506a, { dirt: 0.06, rough: 0.8 }); const g = 0.0006; m.quad(point(i / 48 + g, (j + 0.96) / 12), point((i + 1) / 48 - g, (j + 0.96) / 12), point((i + 1) / 48 - g, j / 12 + 0.002), point(i / 48 + g, j / 12 + 0.002), true); }
    m.light(PINK, 3, 4); for (let j = 1; j < 12; j += 2) m.tube(Array.from({ length: 61 }, (_, i) => point(0.08 + (i / 60) * 0.84, (j + 0.98) / 12, 0.995)), 0.04, 4, 0, false);
    m.use('paint', 0xf0f0f2, { dirt: 0.02 }).sheet(20, 1, (s, t) => { const p = point(-0.075 + s * 0.15, 0.72, 1); return [p[0], p[1] + 0.05 + t * 0.35, p[2] + 0.3 + t * 0.2]; }, true, 0.3);
    m.use('terrazzo', 0x28242c, { kind: 'polished', dirt: 0 }).plate(Array.from({ length: 48 }, (_, i): P2 => { const p = point(i / 48, 1, 0.97); return [p[0], p[2]]; }), 0.04);
    // A runway with light in its edge, and seats in two rows.
    m.use('paint', 0xe8e4ec, { dirt: 0 }).box(X - 1.3, 0, Z - 7.5, X + 1.3, 0.5, Z + 5, 0.02); m.light(VIOLET, 3.4, 5).box(X - 1.34, 0.4, Z - 7.54, X + 1.34, 0.46, Z + 5.04, 0, 'yY');
    m.sign('cocoon-show', X, 5.2, Z - 7.6, 0, 5); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) m.flood(X + s * 3.6, 5.6, Z - 5 + i * 1.9, [-s * 0.6, -1, 0], i % 2 ? WARM : 0xe8d8ff, 42, 0.35);
  });
  m.part('chair', 60, () => { m.use('paint', 0xf0ecf4, { dirt: 0 }).sheet(8, 10, (s, t) => t < 0.5 ? [(s - 0.5) * 0.44, 0.45, 0.22 - t * 0.88] : [(s - 0.5) * 0.44, 0.45 + (t - 0.5) * 0.8, -0.22 - (t - 0.5) * 0.14], true, 0.02); m.use('steel', 0xc0c0c8); for (const x of [-0.19, 0.19]) for (const z of [-0.19, 0.19]) m.tube([[x, 0, z], [x, 0.44, z]], 0.011, 6); });
  for (let i = 0; i < 11; i++) for (const s of [-1, 1]) for (const k of [2.4, 3.3]) m.copy('chair', X + s * k, 0.04, Z - 6.4 + i * 1, -s * 90);
  m.place('clerk', X + 0.1, 0.52, Z + 0.6, 10); m.place('passer', X - 2.3, 0.04, Z + 5.8, 120);
}

function hall(m: Mason): void {
  const rnd = dice(14), low = line(0, -1.6), up = line(BASE, -1.6);
  for (let i = 0; i < SEGMENTS; i++) { const j = (i + 1) % SEGMENTS, door = i < 3 || i > 68, foot = door ? 3.35 : 0.06; m.pane(at(low[i], foot), at(low[j], foot), at(up[j], BASE - 0.5), at(up[i], BASE - 0.5)); if (i % 2 === 0) m.section('hall', 500, 1.4, () => m.use('steel', 0xc8c8d0, { dirt: 0.05 }).beam(at(low[i], 0), at(up[i], BASE - 0.4), 0.05, 0.22, 0, 0)); }
  for (const x of [-1.7, 1.7]) m.copy('drum', x, 0.03, low[0][1] - 0.05);
  m.section('hall', 300, 0.7, () => {
    m.use('terrazzo', 0xa49ea8, { kind: 'polished', dirt: 0.02 }).plate(low, 0.03);
    m.use('paint', 0xcac6ce, { dirt: 0.02 }).plate(line(BASE, 0.4), BASE - 0.53, [], false);
    m.use('veneer', 0xc8a478, { dirt: 0 }).wall(circle(5.4, 40), 0, BASE - 0.5, false, true, true); for (let i = 0; i < 90; i++) { const a = (i / 90) * 6.283; if (Math.abs(Math.sin(a * 2)) > 0.4) m.put(Math.sin(a) * 5.4, 0, Math.cos(a) * 5.4, (a * 180) / Math.PI, () => m.box(-0.06, 0.1, 0, 0.06, BASE - 0.6, 0.16, 0, 'zyY')); }
    m.light(VIOLET, 3, 7).wall(circle(5.44, 40), 0.04, 0.09, false, true, true); m.light(WARM, 3.4, 1.6).wall(circle(5.5, 40), BASE - 0.7, BASE - 0.58, false, true, true);
    for (let i = 0; i < 36; i++) { const a = i * 0.1745, r = i % 2 ? 9.4 : 13; m.light(0xfff0e0, 7, 4).plate(circle(0.16, 10, Math.sin(a) * r, Math.cos(a) * r), BASE - 0.535, [], false); }
  });
  for (let i = 0; i < 4; i++) { const a = i * 1.571; m.copy('lift2', Math.sin(a) * 5.42, 0.03, Math.cos(a) * 5.42, i * 90); }
  // Work by students in glass cases.
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.52, [x, z] = [Math.sin(a) * 9.6, Math.cos(a) * 9.6]; m.section('hall', 300, 0.7, () => { m.use('marble', 0xe8e4e8, { dirt: 0 }).slab(circle(0.95, 32, x, z), 0, 0.3, [], true); m.light(PINK, 3, 5).wall(circle(0.97, 32, x, z), 0.05, 0.09, false, true, true); }); m.copy('doll', x, 0.3, z, rnd() * 360, [0xd03878, 0x3c50c8, 0xf0e0c0, 0x8a3cc0, 0x202028, 0xc02840][i]); for (let k = 0; k < 4; k++) { const [p, q] = [circle(0.92, 4, x, z)[k], circle(0.92, 4, x, z)[(k + 1) % 4]]; m.pane(at(p, 0.3), at(q, 0.3), at(q, 2.3), at(p, 2.3)); } }
  for (const a of [0.9, 2.2, 3.6, 5.3]) m.copy('pot', Math.sin(a) * 14, 0.03, Math.cos(a) * 14, rnd() * 360, 0x5c8a5c, [1.3, 1.4, 1.3]);
  for (const [who, x, z, d] of [['passer', 6, 11.6, 210], ['clerk', -1.6, 7.3, 0], ['courier', -8, 11, 130]] as const) m.place(who, x, 0.03, z, d);
}

function ground(m: Mason): void {
  const rnd = dice(3), low = line(0, -1.6);
  m.section('ground', 900, 1.2, () => {
    m.use('paving', 0xa4a2a6, { kind: 'wet', dirt: 0.2 }).plate(rect(-43, -42.5, 43, 42.5), 0, [low, Array.from({ length: 36 }, (_, i): P2 => [27 + Math.sin(i * 0.1745) * 11.6, 24 + Math.cos(i * 0.1745) * 9.8])]);
    // Threads in the stone run from the egg to the tower.
    m.light(VIOLET, 2.6, 3); for (let i = 0; i < 9; i++) m.tube(Array.from({ length: 19 }, (_, k): P3 => { const t = k / 18; return [-40 + t * 80, 0.006, 25 + i * 1.5 + 2.4 * Math.sin(t * 5 + i * 0.3) * (1 - t * 0.6)]; }).filter((p) => Math.hypot((p[0] - 27) / 13.4, (p[2] - 24) / 11.4) > 1), 0.03, 4, 0, false);
    bed(m, -41, 22, -24, 31, 0, 0.5, 0x8c8a90, VIOLET); bed(m, -41, -40, -24, -30, 0, 0.5, 0x8c8a90, VIOLET); bed(m, 24, -40, 41, -30, 0, 0.5, 0x8c8a90, VIOLET);
    basin(m, 27, -22, 39, 2, 0.02, 0.5, 0x2a2830, VIOLET, 0.08);
  });
  // Lamps in the ground wash the web.
  m.section('ground', 900, 1, () => { for (let i = 0; i < 15; i++) { const a = i * 0.4189 + 0.2, r = wide(0) + 4.5; if (Math.hypot(Math.sin(a) * r - 27, Math.cos(a) * r - 24) < 15) continue; m.flood(Math.sin(a) * r, 0.25, Math.cos(a) * r, [-Math.sin(a) * 0.1, 1, -Math.cos(a) * 0.1], [0xe8d8ff, VIOLET, 0xe8d8ff, PINK][i % 4], 420, 0.6); } });
  // A spool as high as three people, with its thread let go across the water.
  m.section('ground', 900, 0.7, () => { m.put(33, 0.1, -14, 24, () => { m.use('veneer', 0xa87c50, { dirt: 0.1 }).lathe([[2, 0], [2, 0.4], [1, 0.75], [1, 4.2], [2, 4.55], [2, 4.95], [0.01, 4.95]], 0, 0, 0, 40); }); m.use('cloth', 0xe03c90, { dirt: 0, rough: 0.5 }); for (let i = 0; i < 26; i++) m.lathe([[1.5, 0.95 + i * 0.123], [1.56, 1.01 + i * 0.123], [1.5, 1.07 + i * 0.123]], 33, 0, -14, 32); m.light(PINK, 2.8, 4).tube([[33, 4, -12.45], [31, 3.6, -9], [33.5, 0.6, -5], [30, 0.15, -2], [26, 0.1, 6], [20, 0.1, 10]], 0.06, 7, 0.45); });
  for (const [a, b, c, d] of [[-41, 22, -24, 31], [-41, -40, -24, -30], [24, -40, 41, -30]]) { fill(m, ['bush', 'reed'], a, b, c, d, 0.44, 1.2, a + b + 70); for (let x = a + 3.5; x < c; x += 5) m.copy('tree', x, 0.44, (b + d) / 2 + rnd() * 2 - 1, rnd() * 360, rnd() < 0.5 ? 0xd890b0 : GREENS[Math.floor(rnd() * 5)]); m.copy('bench', (a + c) / 2, 0, b > 0 ? b - 1.4 : d + 1.4, b > 0 ? 180 : 0); }
  for (let i = 0; i < 9; i++) m.copy('bollard', -36 + i * 5.4, 0, 20 + (i % 2) * 15);
  m.section('ground', 900, 1, () => m.sign('cocoon-name', 0, 5.2, low[0][1] + 1.2, 0, 7));
  for (const [who, x, z, d] of [['passer', -12, 27, 140], ['passer', 11, 32, 90], ['courier', -22, 12, 70], ['guard', 4.6, 19, 10]] as const) m.place(who, x, 0, z, d);
}
