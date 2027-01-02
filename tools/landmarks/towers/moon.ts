import { circle, dice, rect, type Mason, type P2, type P3 } from '../mason.ts';
import { basin, bed, fill, GREENS, hasBollard, hasDrum, hasTable, strip } from '../more.ts';
import { hasBench, hasBush, hasLift, hasPot, hasTree, hasTuft, rail } from '../things.ts';

/** After the Fuji TV Building in Tokyo: two houses, a cage of corridors between them, and a ball in the cage. Here the ball is a moon with a bar in it, and a radio station pays the rent. */
const FLOOR = 4, L = { x: -37, w: 12, d: 14, floors: 25 }, R = { x: 37, w: 10, d: 12, floors: 33 };
const HALLS = [44, 58, 90] as const, TUBE = 2.6, IN = L.x + L.w, OUT = R.x - R.w;
const MX = 4, MY = 75.5, MR = 13.3, BAR = 70, REACH = Math.sqrt((MR - 1) ** 2 - (MY - BAR) ** 2);
const PALE = 0xe8f0ff, BLUE = 0x58a0ff, WARM = 0xffcf90, PINK = 0xff5c98;
/** The columns of the cage, each a bundle of four. */
const POSTS: readonly P2[] = [[-17, -8], [-17, 8], [21, -8], [21, 8]];

/** Where the escalators begin and end, the deck they lead to, and the stairs from there to the moon: where, from, to, and which way they climb. */
const RIDE: readonly [P3, P3] = [[23.5, 0.4, 32], [-11, HALLS[0] + 0.1, 15]];
const LANDING: P2[] = [[-19, 18.5], [-11.85, 18.5], [-11.85, 16.75], [-10.2, 13.2], [-8, 13.2], [-8, 10.7], [-19, 10.7]];
/** Half the length of a flight on the ground. */
const RUN = 4.1;
const FLIGHTS = [[-22.6, 44, 51, -1], [-19.5, 51, 58, 1], [-22.6, 58, 64, -1], [-19.5, 64, 70, 1]] as const;
/** Slopes that people climb, each as its height at a place: tools/landmarks/boxes.ts. */
export const ramps: readonly ((x: number, z: number) => number | null)[] = [
  (x, z) => {
    const [a, b] = RIDE, [dx, dz] = [b[0] - a[0], b[2] - a[2]], long = Math.hypot(dx, dz), t = ((x - a[0]) * dx + (z - a[2]) * dz) / long ** 2, s = ((x - a[0]) * -dz + (z - a[2]) * dx) / long;
    return t < -0.012 || t > 1.02 || Math.abs(s) > 1.5 ? null : Math.min(HALLS[0], Math.max(0.08, a[1] + (b[1] - a[1]) * t));
  },
  ...FLIGHTS.map(([x0, y0, y1, way]) => (x: number, z: number): number | null => Math.abs(x - x0) > 1.15 || Math.abs(z) > RUN + 0.3 ? null : y0 + Math.min(1, Math.max(0, (z * way + RUN) / (2 * RUN))) * (y1 - y0)),
];

export function build(m: Mason): void {
  m.pen.dirt = 0.12;
  hasTree(m, 'tree', 6.4, 91, 0.15, 2400, 90); hasBush(m, 'bush', 0.5, 220, 4, 0.08); hasTuft(m, 'reed', 0.9, 0.5, 80, 5);
  hasBench(m, 'bench', 2.2, BLUE); hasBollard(m, 'bollard', PALE); hasDrum(m, 'drum', PALE); hasTable(m, 'table', 3, 0x2c3c64, 0x141820, PALE); hasPot(m, 'pot', 12, 1.5, 0x8a8c90); hasLift(m, 'lift', 0x8a8c90);
  m.part('stool', 60, () => { m.use('steel', 0xc8ccd0, { dirt: 0 }).lathe([[0.24, 0], [0.22, 0.02], [0.03, 0.04], [0.03, 0.72]], 0, 0, 0, 18); m.use('leather', 0x2c3c64, { dirt: 0 }).lathe([[0.01, 0.72], [0.2, 0.72], [0.23, 0.77], [0.2, 0.82], [0.01, 0.83]], 0, 0, 0, 18); }, 'same');
  m.part('dish', 500, () => { m.use('paint', 0xe4e6e8, { dirt: 0.15 }).put(0, 2.6, 0, 0, () => m.sheet(30, 7, (s, t) => { const a = s * 6.283, r = 1.9 * t; return [Math.sin(a) * r, Math.cos(a) * r, r * r * 0.22]; }, true, 0.05), -38); m.use('steel', 0x8c9094).tube([[0, 0, 0], [0, 2.4, -0.1]], 0.16, 12).tube([[-0.9, 0.05, -0.9], [0, 2, -0.1], [0.9, 0.05, -0.9]], 0.05, 7).tube([[0, 1.3, 1.1], [0, 3.6, 1.35]], 0.04, 7); m.light(0xff2418, 6, 2, 'blink').lathe([[0.01, 0], [0.07, 0.07], [0.01, 0.14]], 0, 3.6, 1.35, 8); }, 'same');
  house(m, L, 0); house(m, R, 1);
  cage(m);
  moon(m);
  bar(m);
  stairs(m);
  lobby(m);
  roofs(m);
  ground(m);
}

function house(m: Mason, { x, w, d, floors }: typeof L, n: number): void {
  const front = { bay: 2, floor: FLOOR, kind: 0 as const, seed: 810 + n, awake: 0.5, far: 1 as const, wall: 0x9aa4ae, post: 0.1, slab: 0.22, deep: 6 }, line = rect(x - w, -d, x + w, d);
  for (let f = 1; f < floors; f++) for (let i = 0; i < 4; i++) { const [a, b] = [line[i], line[(i + 1) % 4]], y = f * FLOOR, bays = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2); m.glass([a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + FLOOR, b[1]], [a[0], y + FLOOR, a[1]], front, i * 14, f, bays); }
  m.section('bones', 1e9, 2.6, () => {
    // Ribs of bright metal at every second bay, and a belt at every fifth floor.
    m.use('steel', 0xd4dae0, { dirt: 0.1, rough: 0.6 });
    for (let i = 0; i < 4; i++) { const [a, b] = [line[i], line[(i + 1) % 4]], long = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.round(long / 4); for (let j = 0; j <= k; j++) { const t = j / k, [px, pz] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], [nx, nz] = [(b[1] - a[1]) / long, -(b[0] - a[0]) / long]; m.box(Math.min(px - 0.14, px - nx * 0.1 + 0.0), FLOOR, Math.min(pz - 0.14, pz), Math.max(px + 0.14, px - nx * 0.5), floors * FLOOR + 1.4, Math.max(pz + 0.14, pz - nz * 0.5), 0, 'yY'); } }
    for (let f = 1; f <= floors; f += f === 1 ? 4 : 5) m.box(x - w - 0.5, f * FLOOR - 0.6, -d - 0.5, x + w + 0.5, f * FLOOR + 0.3, d + 0.5, 0.03, f === floors ? 'Y' : '');
    m.use('paint', 0x6c7278, { dirt: 0.2 }).slab(line, floors * FLOOR - 0.2, floors * FLOOR);
  });
  // Lines of light run up two corners.
  m.section('bones', 1e9, 5, () => { for (const [a, b] of [[x - w - 0.35, d + 0.35], [x + w + 0.35, d + 0.35], [x - w - 0.35, -d - 0.35], [x + w + 0.35, -d - 0.35]]) m.light(n ? PINK : BLUE, 4, 3).box(a - 0.1, FLOOR, b - 0.1, a + 0.1, floors * FLOOR, b + 0.1, 0, 'yY'); });
}

/** A corridor: a long box of glass with a floor one can walk and frames every four meters. */
function corridor(m: Mason, y: number, z: number, x0: number, x1: number, open: readonly string[] = []): void {
  const H = 3.4, n = Math.round((x1 - x0) / 4);
  for (let i = 0; i < n; i++) { const [a, b] = [x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n]; for (const s of [-1, 1]) { if (open.includes(`${s} ${i}`)) continue; const q = z + s * TUBE; if (s > 0) m.pane([a, y + 0.05, q], [b, y + 0.05, q], [b, y + H, q], [a, y + H, q]); else m.pane([b, y + 0.05, q], [a, y + 0.05, q], [a, y + H, q], [b, y + H, q]); } }
  m.section('cage', 1e9, 1.5, () => {
    m.use('steel', 0xd4dae0, { dirt: 0.1, rough: 0.6 }).box(x0, y - 0.7, z - TUBE - 0.15, x1, y - 0.04, z + TUBE + 0.15, 0.02, 'xX').box(x0, y + H, z - TUBE - 0.15, x1, y + H + 0.4, z + TUBE + 0.15, 0.02, 'xX');
    for (let i = 0; i <= n; i++) { const a = x0 + ((x1 - x0) * i) / n; for (const s of [-1, 1]) { m.box(a - 0.09, y, z + s * (TUBE + 0.06) - 0.09, a + 0.09, y + H, z + s * (TUBE + 0.06) + 0.09, 0, 'yY'); if (i < n && i % 2 === (s > 0 ? 0 : 1) && !open.includes(`${s} ${i}`)) m.tube([[a, y, z + s * (TUBE + 0.14)], [a + (x1 - x0) / n, y + H, z + s * (TUBE + 0.14)]], 0.05, 7, 0, false); } }
    m.light(BLUE, 3.4, 5).box(x0, y - 0.74, z - 0.12, x1, y - 0.7, z + 0.12, 0, 'Yx');
  });
  m.section('way', 300, 1.5, () => { m.use('carpet', 0x3c4450, { dirt: 0.05 }).plate(rect(x0, z - TUBE, x1, z + TUBE), y); for (let i = 0; i < n; i++) m.light(PALE, 5, 6).box(x0 + ((i + 0.3) * (x1 - x0)) / n, y + H - 0.05, z - 0.07, x0 + ((i + 0.7) * (x1 - x0)) / n, y + H - 0.01, z + 0.07, 0, 'Y'); });
}

function cage(m: Mason): void {
  for (const y of HALLS) for (const z of [-8, 8]) corridor(m, y, z, IN, OUT, z < 0 ? [] : y === HALLS[0] ? ['1 3', '-1 0'] : y === HALLS[1] ? ['-1 0', '-1 1'] : []); // Doors to the deck of the escalators and to the stairs.
  m.section('cage', 1e9, 2.4, () => {
    for (const [x, z] of POSTS) {
      for (const [a, b] of [[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9]]) m.use('steel', 0xd4dae0, { dirt: 0.12, rough: 0.6 }).tube([[x + a, 0, z + (z > 0 ? 3.9 : -3.9) + b], [x + a, 96, z + (z > 0 ? 3.9 : -3.9) + b]], 0.28, 12);
      for (let y = 4; y < 95; y += 4) { const c = z + (z > 0 ? 3.9 : -3.9); m.box(x - 0.95, y - 0.08, c - 0.95, x + 0.95, y + 0.08, c + 0.95, 0); m.tube([[x - 0.9, y, c + 0.9], [x + 0.9, y + 4, c + 0.9]], 0.05, 6, 0, false).tube([[x - 0.9, y, c - 0.9], [x + 0.9, y + 4, c - 0.9]], 0.05, 6, 0, false); }
    }
    // Ties across, and the four arms that hold the moon.
    for (const y of HALLS) for (const x of [-17, 21]) m.use('steel', 0xd4dae0, { dirt: 0.12, rough: 0.6 }).beam([x, y - 0.4, -11], [x, y - 0.4, 11], 0.4, 0.7);
    for (const [s, t] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) for (const h of [62.4, 88.8]) m.tube([[s < 0 ? -17 : 21, h, t * 5.2], [MX + s * 7, h + (h < 74 ? 1.8 : -1.8), t * 4]], 0.34, 12);
  });
}

/** The ball. It's pale and full of dents, with one door for the corridor and a round window to the city. */
function moon(m: Mason): void {
  const rnd = dice(1969), dents = Array.from({ length: 44 }, () => { const u = rnd() * 2 - 1, a = rnd() * 6.283, r = Math.sqrt(1 - u * u); return { to: [Math.sin(a) * r, u, Math.cos(a) * r] as P3, r: 0.08 + 0.3 * rnd() ** 3, d: 0.3 + rnd() * 0.5 }; });
  // Dark seas, soft edged, so that it reads as the moon from a mile off.
  const seas: readonly (readonly [P3, number])[] = [[[0.35, 0.4, 0.85], 0.42], [[-0.25, 0.55, 0.8], 0.34], [[0.72, 0.1, 0.68], 0.3], [[-0.6, 0.15, 0.78], 0.3], [[0.2, 0.5, -0.84], 0.46], [[-0.5, 0.2, -0.84], 0.3], [[0.75, -0.3, -0.6], 0.3]];
  const unit = (s: number, t: number): P3 => { const a = s * 6.283, b = (t - 0.5) * Math.PI; return [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)]; };
  const lift = (p: P3): number => { let h = 0; for (const { to, r, d } of dents) { const q = Math.acos(Math.min(1, p[0] * to[0] + p[1] * to[1] + p[2] * to[2])) / r; if (q < 1.5) h += (q < 1 ? -d * (1 - q * q) + 0.16 * q ** 4 : 0.16 * (1.5 - q) * 2) * r * 3.2; } return h; };
  const at = (s: number, t: number): P3 => { const p = unit(s, t), r = MR + lift(p); return [MX + p[0] * r, MY + p[1] * r, p[2] * r]; };
  // The window lies in front (angle 0), 0.5 wide and high around the bar; the doors lie at the sides.
  const A = 168, B = 84, hole = (i: number, k: number): boolean => { const p = unit((i + 0.5) / A, (k + 0.5) / B), y = p[1] * MR + MY; return (y > BAR + 0.2 && y < BAR + 5.6 && p[2] > 0 && Math.abs(p[0]) < 0.62) || (y > BAR - 0.3 && y < BAR + 3.3 && Math.abs(p[2]) < 0.17); };
  const shade = (p: P3): number => { let v = 1; for (const [c, r] of seas) { const n = Math.hypot(...c), q = Math.acos(Math.min(1, (p[0] * c[0] + p[1] * c[1] + p[2] * c[2]) / n)) / r; v = Math.min(v, 0.52 + 0.48 * Math.min(1, Math.max(0, (q - 0.72) * 2.6))); } return v; };
  // The shell glows like paper with a lamp in it. Every corner has its own tone: gray for the seas, darker where a dent falls away from the light.
  const P = (A + 1) * (B + 1), spots = Array.from({ length: P }, (_, k) => at((k % (A + 1)) / A, Math.floor(k / (A + 1)) / B));
  m.section('moon', 1e9, 1.2, () => {
    const ids = spots.map((p, k) => {
      const i = k % (A + 1), j = Math.floor(k / (A + 1)), u = unit(i / A, j / B), e = 0.012, slope = lift(unit(i / A + e, j / B - e)) - lift(unit(i / A - e, j / B + e));
      const v = Math.min(1, Math.max(0.12, shade(u) * (0.8 + slope * 1.5))), c = Math.round(v * 255);
      m.light((c << 16) | (Math.round(c * 0.985) << 8) | Math.min(255, Math.round(c * 0.93 + 8)), 0.72, 3);
      return m.vertex(...p, u[0], u[1], u[2], i * 0.5, j * 0.5);
    });
    for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) if (!hole(i, j)) { const q = [j * (A + 1) + i, j * (A + 1) + i + 1, (j + 1) * (A + 1) + i + 1, (j + 1) * (A + 1) + i].map((k) => ids[k]); if (j) m.face(q[0], q[1], q[2]); if (j < B - 1 || !j) m.face(q[0], q[2], q[3]); }
  });
  const [a0, a1] = [-0.72, 0.72], n = 10, r = MR - 0.35, rows = 3;
  for (let i = 0; i < n; i++) for (let k = 0; k < rows; k++) { const p = (t: number, y: number): P3 => { const a = a0 + (a1 - a0) * t, q = Math.sqrt(Math.max(0, r * r - (y - MY) ** 2)); return [MX + Math.sin(a) * q, y, Math.cos(a) * q]; }, [y0, y1] = [BAR + (k * 5.6) / rows, BAR + ((k + 1) * 5.6) / rows]; m.pane(p(i / n, y0), p((i + 1) / n, y0), p((i + 1) / n, y1), p(i / n, y1)); m.section('bar', 300, 1, () => m.use('steel', 0x9aa0a8, { dirt: 0 }).tube([p(i / n, y0), p(i / n, y1)], 0.05, 7, 0, false).tube([p(i / n, y1), p((i + 1) / n, y1)], 0.04, 7, 0, false)); }
}

/** The Moon Bar: a round floor in the ball, a ring of glass to lean on, and the whole sky of an older year on the ceiling. */
function bar(m: Mason): void {
  const rnd = dice(20), y = BAR, r = REACH, inner = MR - 1;
  m.section('bar', 400, 0.7, () => {
    m.use('terrazzo', 0x4c5874, { kind: 'polished', dirt: 0 }).plate(circle(r + 1.2, 72, MX, 0), y + 0.015);
    // The dome. Its lower edge glows, as the sky does an hour after the sun is down.
    m.use('plaster', 0x3450a0, { dirt: 0 }); m.sheet(64, 18, (s, t) => { const a = -s * 6.283, h = BAR + 5.7 - MY + t * (inner - (BAR + 5.7 - MY)), q = Math.sqrt(Math.max(0, inner * inner - h * h)); return [MX + Math.sin(a) * q, MY + h, Math.cos(a) * q]; });
    // A wall of wood all around but for the window, with a door at both sides where the corridors come in.
    m.use('veneer', 0x8a6444, { dirt: 0 });
    for (const [a0, a1, low] of [[0.69, 1.41, 0], [1.41, 1.732, 3.3], [1.732, 4.551, 0], [4.551, 4.873, 3.3], [4.873, 5.593, 0]]) m.sheet(Math.ceil((a1 - a0) * 15), 4, (s, t) => { const a = -(a0 + s * (a1 - a0)), h = BAR + low - MY + t * (5.7 - low), q = Math.sqrt(inner * inner - h * h); return [MX + Math.sin(a) * q, MY + h, Math.cos(a) * q]; });
    const cove = (h: number, a: number, q = inner - 0.25): P3 => { const k = Math.sqrt(q * q - (h - MY) ** 2); return [MX + Math.sin(a) * k, h, Math.cos(a) * k]; };
    m.light(0x6c8cff, 3, 14); m.tube(Array.from({ length: 73 }, (_, i) => cove(BAR + 5.75, (i / 72) * 6.283)), 0.05, 6, 0, false); m.light(WARM, 3, 12); for (const [a0, a1] of [[0.72, 1.41], [1.732, 4.551], [4.873, 5.56]]) m.tube(Array.from({ length: 25 }, (_, i) => cove(BAR + 0.12, a0 + (i / 24) * (a1 - a0))), 0.03, 6, 0, false);
    // Stars: many small, some large, and a band of them for the Milky Way.
    for (let i = 0; i < 620; i++) { let a = rnd() * 6.283, u = rnd() ** 0.8; if (i % 2) { const t = rnd() * 2 - 1; a = t > 0 ? 0.8 : 3.94; u = 1 - Math.abs(t) * 0.9; a += (rnd() - 0.5) * 0.5 / Math.max(0.25, Math.sqrt(1 - u * u)); } const h = BAR + 6.1 - MY + u * (inner - 0.15 - (BAR + 6.1 - MY)), q = Math.sqrt(Math.max(0, (inner - 0.1) ** 2 - h * h)), s = 0.014 + 0.05 * rnd() ** 5, [px, py, pz] = [MX + Math.sin(a) * q, MY + h, Math.cos(a) * q]; m.light([PALE, 0xfff0d0, 0xb8d0ff, 0xffd0a0][Math.floor(rnd() * 4)], 5, 2, rnd() < 0.1 ? 'blink' : 'burn').box(px - s, py - s, pz - s, px + s, py + s, pz + s, 0, 'Y'); }
    // The ring bar, with the earth over it.
    const c: P2 = [MX, -2.5];
    m.use('veneer', 0x241c20, { dirt: 0 }).put(c[0], y, c[1], 0, () => { m.spin([[3.1, 0], [3.1, 1.02]], 0, 0, 0, 56, 20, 340); m.spin([[2.5, 1.02], [2.5, 0]], 0, 0, 0, 56, 20, 340); m.use('marble', 0xdfe6f4, { dirt: 0, rough: 0.5 }).spin([[2.4, 1.02], [3.35, 1.02], [3.35, 1.09], [2.4, 1.09]].toReversed() as [number, number][], 0, 0, 0, 56, 20, 340); m.light(BLUE, 3, 12).spin([[3.2, 0.96], [3.2, 1]], 0, 0, 0, 56, 20, 340); });
    m.use('steel', 0xc8ccd0, { dirt: 0 }).put(c[0], y, c[1], 0, () => { m.spin([[3.3, 0.24], [3.34, 0.22], [3.34, 0.26]], 0, 0, 0, 56, 20, 340); m.lathe([[0.7, 0], [0.7, 2.7], [0.5, 2.9], [0.02, 2.9]], 0, 0, 0, 40); });
    for (let k = 0; k < 4; k++) { m.light(WARM, 3, 4).put(c[0], y + 0.9 + k * 0.45, c[1], 0, () => m.lathe([[0.72, 0], [0.72, 0.03]], 0, 0, 0, 40)); m.use('steel', 0xd8e0e8, { dirt: 0 }).put(c[0], y + 0.95 + k * 0.45, c[1], 0, () => m.slab(circle(0.95, 40), 0, 0.02)); for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283; m.use('paint', [0x3c6a3c, 0xb0741c, 0x7c2018, 0x24507c, 0xc8c8b8][Math.floor(rnd() * 5)], { dirt: 0, rough: 0.25 }).lathe([[0.034, 0], [0.034, 0.17], [0.012, 0.22], [0.012, 0.28]], c[0] + Math.sin(a) * 0.85, y + 0.97 + k * 0.45, c[1] + Math.cos(a) * 0.85, 8); } }
    for (let i = 0; i < 16; i++) { const a = 0.5 + (i / 15) * 5.28, s = 0.07; m.light(WARM, 4, 30).lathe([[0.002, -s], [s * 0.7, -s * 0.7], [s, 0], [s * 0.7, s * 0.7], [0.002, s]], c[0] + Math.sin(a) * 2.9, y + 2.7, c[1] + Math.cos(a) * 2.9, 12); m.use('painted', 0x181818, { dirt: 0 }).tube([[c[0] + Math.sin(a) * 2.9, y + 2.77, c[1] + Math.cos(a) * 2.9], [c[0] + Math.sin(a) * 2.9, y + 5, c[1] + Math.cos(a) * 2.9]], 0.006, 4, 0, false); }
    m.use('steel', 0xc8ccd0, { dirt: 0 }).put(c[0], y + 5, c[1], 0, () => m.spin([[2.86, 0], [2.94, 0], [2.94, 0.06], [2.86, 0.06], [2.86, 0]].toReversed() as [number, number][], 0, 0, 0, 56)); for (const a of [0.8, 2.9, 5]) m.tube([[c[0] + Math.sin(a) * 2.9, y + 5, c[1] + Math.cos(a) * 2.9], [c[0], y + 15, c[1]]], 0.012, 5, 0, false);
    m.sign('moon-bar', MX, y + 4.2, -9.1, 0, 4.4);
    // Benches in the curve of the wall on both sides.
    for (const s of [-1, 1]) for (const [a0, a1] of [[0.78, 1.36], [1.8, 2.5]]) { const o = (q: number, k: number): P2 => { const a = s * (a0 + (a1 - a0) * q); return [MX + Math.sin(a) * (r + k), Math.cos(a) * (r + k)]; }; const line = (k: number): P2[] => Array.from({ length: 13 }, (_, i) => o(i / 12, k)), seat = s > 0 ? [...line(-0.4), ...line(-1.2).toReversed()] : [...line(-1.2), ...line(-0.4).toReversed()]; m.use('leather', 0x2c3c64, { dirt: 0 }).slab(seat, y + 0.12, y + 0.46); const back = s > 0 ? [...line(-0.1), ...line(-0.45).toReversed()] : [...line(-0.45), ...line(-0.1).toReversed()]; m.slab(back, y + 0.12, y + 0.98); }
  });
  for (let i = 0; i < 13; i++) { const a = 0.55 + (i / 12) * 5.18; m.copy('stool', MX + Math.sin(a) * 3.85, y, -2.5 + Math.cos(a) * 3.85); }
  for (const s of [-1, 1]) { for (const a of [0.95, 1.95, 2.3]) m.copy('table', MX + Math.sin(a) * s * (r - 2.4), y, Math.cos(a) * (r - 2.4), rnd() * 360); m.copy('table', MX + s * 3.4, y, 7.4, rnd() * 360); }
  m.place('cook', MX + 0.9, y, -0.9, 20); m.place('passer', MX - 4.4, y, 0.4, 130); m.place('passer', MX + 1.8, y, 9.4, 15); m.place('courier', MX + 4.2, y, -4.8, 300);
  // Arms to both houses at the height of its floor. On the left, stairs in the cage lead there from the lowest corridor.
  corridor(m, y, 0, -16.2, MX - r - 0.5); corridor(m, y, 0, MX + r + 0.5, OUT);
  const flight = (x: number, y0: number, y1: number, way: number): void => {
    const n = Math.round((y1 - y0) / 0.19);
    m.section('cage', 1e9, 1.4, () => {
      m.use('checker', 0xa8b0b8, { dirt: 0.1 }); for (let i = 0; i < n; i++) { const z = way * (-RUN + ((i + 0.5) / n) * 2 * RUN), h = y0 + ((i + 1) / n) * (y1 - y0); m.box(x - 1.2, h - 0.06, z - 0.17, x + 1.2, h, z + 0.17, 0.004); }
      for (const s of [-1, 1]) { m.use('steel', 0xd4dae0, { dirt: 0.1, rough: 0.6 }).beam([x + s * 1.26, y0 - 0.1, -way * (RUN - 0.25)], [x + s * 1.26, y1 - 0.1, way * (RUN - 0.25)], 0.1, 0.36, 0, 0); for (const u of [0.55, 1.05]) m.tube([[x + s * 1.26, y0 + u, -way * (RUN - 0.25)], [x + s * 1.26, y1 + u, way * (RUN - 0.25)]], 0.03, 7, 0, false); m.light(BLUE, 3, 4).beam([x + s * 1.19, y0 - 0.2, -way * (RUN - 0.25)], [x + s * 1.19, y1 - 0.2, way * (RUN - 0.25)], 0.03, 0.05, 0, 0); }
    });
  };
  const deck = (x0: number, z0: number, x1: number, z1: number, h: number): void => m.section('cage', 1e9, 1.4, () => m.use('checker', 0xa8b0b8, { dirt: 0.1 }).box(x0, h - 0.24, z0, x1, h, z1, 0.02));
  for (const [x, y0, y1, way] of FLIGHTS) flight(x, y0, y1, way);
  for (const h of [44, 58]) deck(-23.9, RUN, -18.2, 5.5, h); for (const h of [51, 64]) deck(-23.9, -6.4, -18.2, -RUN, h); deck(-20.8, RUN, -16.2, 6.2, y); deck(-18.1, -2.6, -16.2, RUN, y);
  m.section('rails', 320, 1.4, () => { for (const h of [51, 64]) rail(m, [[-23.9, -RUN], [-23.9, -6.35], [-18.2, -6.35], [-18.2, -RUN]], h, false, 0, 1.1); rail(m, [[-20.8, RUN + 0.1], [-20.8, 6.15], [-16.25, 6.15], [-16.25, 2.7]], y, false, 0, 1.1); rail(m, [[-16.25, -2.55], [-18.05, -2.55], [-18.05, RUN - 0.1]], y, false, 0, 1.1); });
}

/** A tube with two escalators goes from the square up to the lowest corridor. Inside it is striped with light. */
function stairs(m: Mason): void {
  const [a, b] = RIDE, n = 24, long = Math.hypot(b[0] - a[0], b[2] - a[2]), d: P2 = [(b[0] - a[0]) / long, (b[2] - a[2]) / long], side: P2 = [-d[1], d[0]];
  const p = (t: number, s: number, up: number): P3 => [a[0] + (b[0] - a[0]) * t + side[0] * s, a[1] + (b[1] - a[1]) * t + up, a[2] + (b[2] - a[2]) * t + side[1] * s];
  const ring = (t: number, q: number, r = 2.15): P3 => { const g = -2.3 + q * 4.6; return p(t, Math.sin(g) * r, 1.45 + Math.cos(g) * r * 1.15); };
  for (let i = 1; i < n; i++) for (let k = 0; k < 6; k++) { const [t0, t1, q0, q1] = [i / n, (i + 1) / n, k / 6, (k + 1) / 6]; m.pane(ring(t0, q0), ring(t1, q0), ring(t1, q1), ring(t0, q1)); }
  m.section('tube', 1e9, 1.6, () => {
    for (let i = 1; i <= n; i++) { m.use('steel', 0xd4dae0, { dirt: 0.08, rough: 0.6 }).tube(Array.from({ length: 19 }, (_, k) => ring(i / n, k / 18, 2.24)), 0.11, 7, 0, false); m.light([BLUE, 0x8c70ff, PINK][Math.floor((i / (n + 1)) * 3)], 4, 1.3).tube(Array.from({ length: 19 }, (_, k) => ring(i / n, k / 18, 2.06)), 0.035, 5, 0, false); }
    m.use('steel', 0xb8bec4, { dirt: 0.08 }); strip(m, Array.from({ length: n + 1 }, (_, i) => p(i / n, -1.75, -0.35)), Array.from({ length: n + 1 }, (_, i) => p(i / n, 1.75, -0.35)));
    const steps = 220; for (const s of [-0.75, 0.75]) { m.use('corrugated', 0x5c6268, { dirt: 0.05 }); for (let i = 0; i < steps; i++) { const [q, w] = [p((i + 0.5) / steps, s, 0), p((i + 1) / steps, s, 0)]; m.put(q[0], w[1] - 0.1, q[2], (Math.atan2(d[0], d[1]) * 180) / Math.PI, () => m.box(-0.5, 0, -0.1, 0.5, 0.1, 0.12, 0, 'y')); } }
  });
  // The belts to hold on to.
  m.section('belts', 1e9, 1.6, () => {
    for (const s of [-1.35, -0.15, 0.15, 1.35]) { m.use('leather', 0x141416, { dirt: 0 }).tube([p(0.002, s, 0.95), p(0.998, s, 0.95)], 0.05, 8); m.use('steel', 0x8c9298, { dirt: 0.05 }); strip(m, [p(0.002, s, 0), p(0.998, s, 0)], [p(0.002, s, 0.9), p(0.998, s, 0.9)]); }
  });
  // It stands on three legs and ends on a deck in front of the cage.
  m.section('cage', 1e9, 2, () => {
    for (const t of [0.35, 0.62, 0.85]) { const q = p(t, 0, -0.5); m.use('steel', 0xd4dae0, { dirt: 0.12, rough: 0.6 }); for (const s of [-1, 1]) m.tube([[q[0] + s * 1.9, 0, q[2]], [q[0] + s * 0.5, q[1], q[2]]], 0.26, 12); }
    m.use('steel', 0xd4dae0, { dirt: 0.1, rough: 0.6 }).slab(LANDING, HALLS[0] - 0.55, HALLS[0] - 0.01); m.use('carpet', 0x3c4450, { dirt: 0.05 }).plate(LANDING, HALLS[0]); m.light(BLUE, 3, 4).box(-18.6, HALLS[0] - 0.6, 14, -12.4, HALLS[0] - 0.55, 14.2, 0, 'Y');
    m.use('steel', 0xd4dae0).tube([[-18, 0, 17.6], [-18, HALLS[0] - 0.5, 17.6]], 0.35, 14).tube([[-12.7, 0, 17.6], [-12.7, HALLS[0] - 0.5, 17.6]], 0.35, 14);
  });
  m.section('rails', 320, 1.4, () => { rail(m, [[-18.9, 10.8], [-18.9, 18.4], [-11.95, 18.4], [-11.95, 16.9]], HALLS[0], false, 0, 1.1); rail(m, [[-10.1, 13.1], [-8.1, 13.1], [-8.1, 10.8]], HALLS[0], false, 0, 1.1); });
}

function lobby(m: Mason): void {
  const rnd = dice(4);
  for (const [n, h] of [L, R].entries()) {
    const line = rect(h.x - h.w, -h.d, h.x + h.w, h.d);
    for (let i = 0; i < 4; i++) { const [a, b] = [line[i], line[(i + 1) % 4]], k = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.5); for (let j = 0; j < k; j++) { const at = (t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], [p, q] = [at(j / k), at((j + 1) / k)], door = i === 0 && j === Math.floor(k / 2); m.pane([p[0], door ? 3.3 : 0.06, p[1]], [q[0], door ? 3.3 : 0.06, q[1]], [q[0], FLOOR, q[1]], [p[0], FLOOR, p[1]]); if (door) m.copy('drum', (p[0] + q[0]) / 2, 0.03, p[1], 0, 0xffffff, [0.9, 0.98, 0.9]); } }
    m.section('lobby', 500, 0.9, () => {
      m.use('terrazzo', n ? 0x584c54 : 0x4c5460, { kind: 'polished', dirt: 0.02 }).plate(line, 0.03); m.use('paint', 0xd4d8dc, { dirt: 0.03 }).plate(line, FLOOR - 0.03, [], false); m.use('steel', 0xa8b0b8, { dirt: 0.03, rough: 0.8 }).box(h.x - 4.5, 0, -5, h.x + 4.5, FLOOR, 3, 0.02, 'yY');
      for (let i = 0; i < 20; i++) { const [x, z] = [h.x - h.w + 2 + (i % 5) * ((2 * h.w - 4) / 4), -h.d + 2 + Math.floor(i / 5) * ((2 * h.d - 4) / 3)]; if (Math.abs(x - h.x) > 4.8 || z > 3.3 || z < -5.3) m.light(PALE, 7, 15).plate(circle(0.13, 10, x, z), FLOOR - 0.035, [], false); }
      m.use('veneer', 0x3c2c24, { dirt: 0 }).box(h.x - 2.4, 0.03, 6.4, h.x + 2.4, 1.05, 7.1, 0.03); m.light(n ? PINK : BLUE, 3, 6).box(h.x - 2.3, 0.1, 7.1, h.x + 2.3, 0.15, 7.13, 0, 'z');
      // A studio one can look into from the street: a round table, arms with microphones, and a red lamp.
      if (!n) { const [x, z] = [h.x + 7.6, 9.4]; m.use('carpet', 0x24304c, { dirt: 0 }).plate(rect(x - 3.2, z - 3.4, x + 3.2, z + 3.4), 0.05); m.use('veneer', 0x6a4c34, { dirt: 0 }).lathe([[0.4, 0.04], [0.3, 0.7], [1.3, 0.72], [1.3, 0.78], [0.01, 0.78]], x, 0, z, 36); for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.4, [sx, cz] = [Math.sin(a), Math.cos(a)]; m.use('painted', 0x181a1c, { metal: 0.5, dirt: 0 }).tube([[x + sx * 0.35, 0.78, z + cz * 0.35], [x + sx * 0.45, 1.35, z + cz * 0.45], [x + sx * 1, 1.22, z + cz * 1]], 0.014, 6).tube([[x + sx * 0.95, 1.26, z + cz * 0.95], [x + sx * 1.14, 1.16, z + cz * 1.14]], 0.045, 10); } m.light(0xff2018, 5, 8).box(x - 0.5, 3.1, z - 3.3, x + 0.5, 3.4, z - 3.24, 0, 'z'); m.use('painted', 0x202428).box(x - 3.2, 0, z - 3.5, x + 3.2, FLOOR, z - 3.36, 0); }
    });
    for (const s of [-2.4, 0, 2.4]) m.copy('lift', h.x + s, 0.03, 3.02); for (const s of [-1, 1]) m.copy('pot', h.x + s * (h.w - 1.6), 0.03, n || s < 0 ? h.d - 1.8 : -h.d + 1.8, rnd() * 360, 0x4c7a40, [1.2, 1.3, 1.2]); m.copy('table', h.x - h.w + 2.6, 0.03, 6, 20); m.place('clerk', h.x + 0.4, 0.03, 5.8, 0);
  }
  m.place('passer', L.x + 7.6, 0.05, 7.6, 0); m.place('courier', L.x + 9.3, 0.05, 10, 260);
}

function roofs(m: Mason): void {
  for (const h of [L, R]) { const y = h.floors * FLOOR; m.section('roof', 1e9, 1.8, () => { m.use('asphalt', 0x4c4e50, { dirt: 0.2 }).plate(rect(h.x - h.w, -h.d, h.x + h.w, h.d), y + 0.01); m.use('steel', 0xa8b0b8, { dirt: 0.2 }).box(h.x - 4, y, -5, h.x + 4, y + 4, 3, 0.03, 'y'); for (let i = 0; i < 3; i++) m.use('steel', 0xa4a8ac).box(h.x - 8 + i * 1.1, y, -10 + i, h.x - 7.3 + i * 1.1, y + 1.6, 9, 0.03, 'y'); }); }
  const y = R.floors * FLOOR, low = L.floors * FLOOR;
  for (const [x, z, s, t] of [[41.5, 7, 1.5, 20], [33, 8, 1.1, 70], [42, -8, 1.2, 130], [32, -8.4, 1.4, 250]]) m.copy('dish', x, y, z, t, 0xffffff, [s, s, s]); for (const [x, z, s, t] of [[-31, 9, 1.2, 50], [-43, -9, 1.5, 200], [-43, 9.4, 0.9, 320]]) m.copy('dish', x, low, z, t, 0xffffff, [s, s, s]);
  // The mast, in red and white, as they have to be.
  m.section('roof', 1e9, 2, () => { for (let k = 0; k < 9; k++) { const y0 = y + 4 + k * 5, w = (q: number): number => 2 - q * 0.19; m.use('paint', k % 2 ? 0xe8e6e0 : 0xd03820, { dirt: 0.12 }); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { m.tube([[37 + a * w(k), y0, -1 + b * w(k)], [37 + a * w(k + 1), y0 + 5, -1 + b * w(k + 1)]], 0.13, 8, 0, false); const [c, d] = [a * b > 0 ? [-a, b] : [a, -b]][0]; m.tube([[37 + a * w(k), y0, -1 + b * w(k)], [37 + c * w(k + 1), y0 + 5, -1 + d * w(k + 1)]], 0.05, 6, 0, false); } m.box(37 - w(k), y0 - 0.06, -1 - w(k), 37 + w(k), y0 + 0.06, -1 + w(k), 0); } for (const q of [14, 29, 45.5]) m.light(0xff2418, 7, 4, 'blink').lathe([[0.01, 0.35], [0.28, 0], [0.01, -0.35]], 37, y + 4 + q, -1, 10); });
  m.section('signs', 1e9, 4, () => { m.sign('moon-blade', R.x + R.w + 0.7, 92, R.d - 2.2, 90, 4); m.sign('moon-blade', R.x + 5.5, 98, R.d + 0.75, 0, 4.6); m.sign('moon-name', L.x, low - 5, L.d + 0.75, 0, 18); });
}

function ground(m: Mason): void {
  const rnd = dice(44), holes = [L, R].map((h) => rect(h.x - h.w, -h.d, h.x + h.w, h.d));
  m.section('ground', 900, 1.2, () => {
    m.use('paving', 0x888c94, { kind: 'wet', dirt: 0.25 }).plate(rect(-52.6, -42.4, 52.6, 42.4), 0, holes);
    // A round pool lies under the moon, so that there are two of them, and rings of light go out from it.
    const ring = (r: number, w: number): void => { m.light(PALE, 3, 2.4).put(MX, 0, 0, 0, () => m.spin([[r + w, 0.03], [r, 0.03]], 0, 0, 0, 90)); }; for (const r of [13, 16, 19.5]) ring(r, 0.14);
    m.use('granite', 0x3c4046, { dirt: 0.1 }).put(MX, 0, 0, 0, () => m.spin([[10.9, 0], [10.9, 0.42], [10.2, 0.42], [10.2, 0.2]], 0, 0, 0, 90)); m.light(BLUE, 3, 4).put(MX, 0, 0, 0, () => m.spin([[10.18, 0.36], [10.18, 0.3]].toReversed() as [number, number][], 0, 0, 0, 90));
    for (const [a, b, c, d] of [[-50, -40, -28, -30], [-22, -40, -4, -30], [12, -40, 30, -30], [-50, 27, -32, 36], [34, 27, 50, 36]]) bed(m, a, b, c, d, 0, 0.5, 0x6c7078, BLUE);
  });
  m.section('ground', 900, 0.8, () => m.use('concrete', 0x202a3c, { kind: 'water', dirt: 0 }).put(MX, 0, 0, 0, () => m.plate(circle(10.25, 90), 0.3)));
  basin(m, -24, 30, -6, 36, 0.02, 0.5, 0x3a3e44, BLUE, 0.08);
  for (const [a, b, c, d] of [[-50, -40, -28, -30], [-22, -40, -4, -30], [12, -40, 30, -30], [-50, 27, -32, 36], [34, 27, 50, 36]]) { fill(m, ['bush', 'reed'], a, b, c, d, 0.44, 1.8, a * 3 + b + 900); for (let x = a + 3; x < c - 1; x += 6) m.copy('tree', x, 0.44, (b + d) / 2, rnd() * 360, GREENS[Math.floor(rnd() * 5)]); }
  for (let i = 0; i < 10; i++) m.copy('bollard', -48 + i * 10.6, 0, 40.4); for (const [x, z, t] of [[-10, 8, 125], [18, 8, 235], [-10, -8, 55], [18, -8, 305]]) m.copy('bench', x, 0, z, t);
  m.section('ground', 900, 1, () => { m.use('steel', 0xa8b0b8, { dirt: 0.1 }).box(-3, 0, 21.4, 9, 0.5, 22, 0.03); m.sign('moon-name', 3, 1.5, 21.9, 0, 9); });
  for (const [who, x, z, d] of [['passer', -7, 13, 150], ['courier', 15, 26, 60], ['passer', 9, 15.6, 200], ['guard', 30, 15.8, 0], ['passer', -22, 20, 100], ['courier', 18, 30, 320]] as const) m.place(who, x, 0, z, d);
}
