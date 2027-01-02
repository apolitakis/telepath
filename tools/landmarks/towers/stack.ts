import { circle, dice, rect, type Mason, type P2 } from '../mason.ts';
import { basin, bed, fill, GREENS, hasBollard, hasDrum, hasLounger, hasParasol, hasTable } from '../more.ts';
import { hasBench, hasBush, hasLift, hasPot, hasTree, hasTuft, rail } from '../things.ts';

/** After 56 Leonard in New York: houses of glass stacked by a child. Every shift leaves a terrace, so one can climb it in jumps. */
const FLOOR = 3.8, LOBBY = 7.6, N = 50, TOP = LOBBY + N * FLOOR;
const SUN = 0xffc860, WARM = 0xffd8a8;
/** The floor that stands open: a home of two storys under the roof. */
const HOME = 44;
/** Each floor has four rooms around the core, in the order +x+z, +x-z, -x-z, -x+z, and every one has its own reach. */
type Cell = readonly [x: number, z: number];
const SIGN: readonly Cell[] = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
const PLAN: readonly (readonly Cell[])[] = (() => {
  const rnd = dice(56), out: Cell[][] = [], now: Cell[] = SIGN.map(() => [12, 12]), left = [0, 0, 0, 0];
  for (let f = 0; f < N; f++) {
    // Calm in the middle, wild at the foot and under the roof.
    const wild = f < 7 ? 0.8 : f > 36 ? 1 : 0.5 + 0.24 * Math.sin(f * 0.7), stay = f < 7 ? 2 : f > 36 ? 2 : 4;
    for (let q = 0; q < 4; q++) {
      if (f === HOME + 1) continue;
      if (left[q]-- <= 0) { left[q] = Math.floor(rnd() * stay); now[q] = [12 + (rnd() * 2 - 0.75) * 4.2 * wild, 12 + (rnd() * 2 - 0.75) * 4.2 * wild]; }
      if (f === HOME) now[q] = ([[13.5, 12.5], [12, 14], [14.5, 12], [12, 11.5]] as const)[q] as Cell;
    }
    out.push(now.map((c): Cell => [c[0], c[1]]));
  }
  return out;
})();
const cellRect = (q: number, [a, b]: Cell, grow = 0): readonly [number, number, number, number] => { const [sx, sz] = SIGN[q], [x, z] = [sx * (a + grow), sz * (b + grow)]; return [Math.min(0, x), Math.min(0, z), Math.max(0, x), Math.max(0, z)]; };

export function build(m: Mason): void {
  m.pen.dirt = 0.12;
  hasTree(m, 'tree', 6.5, 84, 0.15, 2500, 90); hasTree(m, 'small', 3.2, 19, 0.15, 700, 90); hasBush(m, 'bush', 0.5, 220, 4, 0.08); hasTuft(m, 'reed', 0.8, 0.5, 70, 5);
  hasBench(m, 'bench', 2.2, SUN); hasBollard(m); hasDrum(m, 'drum', WARM); hasTable(m, 'table', 3, 0x8a6a2c, 0xd8d4cc); hasPot(m, 'pot', 12, 1.5, 0xb8b4ac); hasLift(m, 'lift', 0x8a8c8e); hasLounger(m); hasParasol(m);
  stack(m);
  home(m);
  roof(m);
  lobby(m);
  bean(m);
  ground(m);
}

function stack(m: Mason): void {
  const rnd = dice(3);
  const glass = { bay: 1.9, floor: FLOOR - 0.45, kind: 0 as const, seed: 560, awake: 0.44, far: 1 as const, wall: 0xb4b6b6, post: 0.035, slab: 0, deep: 6 };
  for (let f = 0; f < N; f++) {
    const y = LOBBY + f * FLOOR, [lo, hi] = [y + 0.42, y + FLOOR], row = f, plan = PLAN[f], open = f === HOME || f === HOME + 1;
    const pane = (ax: number, az: number, bx: number, bz: number, u: number): void => {
      const bays = Math.hypot(bx - ax, bz - az) / 1.9;
      if (bays < 0.1) return;
      if (!open) { m.glass([ax, lo, az], [bx, lo, bz], [bx, hi, bz], [ax, hi, az], glass, u, row, bays); return; }
      const n = Math.max(1, Math.round(bays / 1.3)); for (let k = 0; k < n; k++) { const at = (t: number): P2 => [ax + (bx - ax) * t, az + (bz - az) * t], [p, q] = [at(k / n), at((k + 1) / n)]; if (k !== 1 || n < 4 || f !== HOME) m.pane([p[0], lo - 0.1, p[1]], [q[0], lo - 0.1, q[1]], [q[0], hi, q[1]], [p[0], hi, p[1]]); m.section('frames', 400, 2, () => m.use('painted', 0x2c2e30, { metal: 0.6, dirt: 0.05 }).box(p[0] - 0.04, lo - 0.44, p[1] - 0.04, p[0] + 0.04, hi, p[1] + 0.04, 0, 'yY')); }
    };
    const [[ax, az], [bx, bz], [cx, cz], [dx, dz]] = plan;
    // Outer faces, each seen with its left end first, and the steps between neighbors.
    pane(0, az, ax, az, 0); pane(ax, az, ax, 0, 9); pane(bx, 0, bx, -bz, 18); pane(bx, -bz, 0, -bz, 27); pane(0, -cz, -cx, -cz, 36); pane(-cx, -cz, -cx, 0, 45); pane(-dx, 0, -dx, dz, 54); pane(-dx, dz, 0, dz, 63);
    if (ax > bx) pane(ax, 0, bx, 0, 70); else pane(ax, 0, bx, 0, 70);
    pane(0, -bz, 0, -cz, 74); pane(-cx, 0, -dx, 0, 78); pane(0, dz, 0, az, 82);
    const below = f ? PLAN[f - 1] : plan;
    m.section('slabs', 1e9, 2.6, () => {
      for (let q = 0; q < 4; q++) {
        if (f === HOME + 1) break;
        const reach: Cell = [Math.max(plan[q][0], below[q][0]) + 0.45, Math.max(plan[q][1], below[q][1]) + 0.45], [x0, z0, x1, z1] = cellRect(q, reach);
        m.use('paint', 0xdcdad4, { dirt: 0.16 }).box(x0, y - 0.02, z0, x1, y + 0.42, z1, 0.03);
        // A house that reaches out over the one below has light under its floor.
        const [gx, gz] = [plan[q][0] - below[q][0], plan[q][1] - below[q][1]], [sx, sz] = SIGN[q];
        const lines = (x0: number, z0: number, x1: number, z1: number, along: boolean): void => {
          const wide = along ? z1 - z0 : x1 - x0, n = Math.max(1, Math.round(wide / 1.5)); m.light([SUN, SUN, 0xff9a58, 0xffe4b8][Math.floor(rnd() * 4)], 2.6, 5);
          for (let k = 0; k < n; k++) { const t = ((k + 0.5) * wide) / n; if (along) m.box(sx * x0, y - 0.05, sz * (z0 + t - 0.05), sx * x1, y - 0.02, sz * (z0 + t + 0.05), 0, 'Y'); else m.box(sx * (x0 + t - 0.05), y - 0.05, sz * z0, sx * (x0 + t + 0.05), y - 0.02, sz * z1, 0, 'Y'); }
        };
        if (f && gx > 1.4) lines(below[q][0] + 0.4, 0.8, plan[q][0] + 0.1, plan[q][1] - 0.5, false);
        else if (f && gz > 1.4) lines(0.8, below[q][1] + 0.4, plan[q][0] - 0.5, plan[q][1] + 0.1, true);
      }
      if (f % 2 === 0 && !open) for (let q = 0; q < 4; q++) { const [sx, sz] = SIGN[q], [x, z] = plan[q]; m.use('paint', 0xc8c6c0, { dirt: 0.16 }).box(sx * (x - 0.28), y + 0.42, sz * (z - 0.28), sx * (x + 0.05), y + FLOOR, sz * (z + 0.05), 0, 'yY'); }
    });
    // Terraces where the house below reaches further.
    if (!f) continue;
    for (let q = 0; q < 4; q++) {
      const [sx, sz] = SIGN[q], [x, z] = plan[q], [X, Z] = below[q], yy = y + 0.42, wideX = X - x > 1.3, wideZ = Z - z > 1.3;
      if (!wideX && !wideZ) continue;
      m.section('rails', 320, 2, () => { const [e, g] = [sx * (Math.max(X, x) + 0.35), sz * (Math.max(Z, z) + 0.35)]; const line: P2[] = wideX && wideZ ? [[e, sz * 0.4], [e, g], [sx * 0.4, g]] : wideX ? [[sx * (x + 0.1), sz * 0.4], [e, sz * 0.4], [e, g], [sx * (x + 0.1), g]] : [[sx * 0.4, sz * (z + 0.1)], [sx * 0.4, g], [e, g], [e, sz * (z + 0.1)]]; rail(m, line, yy, false, 0, 1.1); });
      for (let k = 0; k < 4; k++) { const [px, pz] = wideX ? [sx * (x + 0.5 + rnd() * Math.max(0.1, X - x - 1)), sz * (1.5 + rnd() * (z - 3))] : [sx * (1.5 + rnd() * (x - 3)), sz * (z + 0.5 + rnd() * Math.max(0.1, Z - z - 1))]; m.copy(k ? (rnd() < 0.4 ? 'small' : 'bush') : 'pot', px, yy, pz, rnd() * 360, GREENS[Math.floor(rnd() * 5)], k ? [0.8, 0.8, 0.8] : [1, 1, 1]); }
      if (rnd() < 0.4 && (wideX ? X - x : Z - z) > 2.2) m.copy('lounger', wideX ? sx * (x + 1.2) : sx * 6, yy, wideX ? sz * 7 : sz * (z + 1.2), rnd() * 360, 0xe8e0d0);
    }
  }
  m.section('slabs', 1e9, 3, () => m.use('concrete', 0x8c8e90, { dirt: 0.1 }).box(-4.6, 0, -4.6, 4.6, LOBBY + HOME * FLOOR, 4.6, 0.02, 'yY').box(-4.6, LOBBY + (HOME + 2) * FLOOR, -4.6, 4.6, TOP, 4.6, 0.02, 'yY'));
}

/** Somebody's home on the forty-fifth floor: a room two storys high with a fire, books to the ceiling, a piano, and a kitchen of green stone. */
function home(m: Mason): void {
  const y = LOBBY + HOME * FLOOR + 0.42, H = 2 * FLOOR - 0.5, rnd = dice(12);
  m.section('home', 500, 0.7, () => {
    for (let q = 0; q < 4; q++) { const [x0, z0, x1, z1] = cellRect(q, PLAN[HOME][q], -0.02); m.use('parquet', 0xb08c60, { dirt: 0.02 }).plate(rect(x0, z0, x1, z1), y + 0.01); m.use('paint', 0xe4e0d8, { dirt: 0.02 }).plate(rect(x0, z0, x1, z1), y + H, [], false); }
    // The gallery upstairs runs along the core and over the kitchen. The floor between it and the glass is left out.
    m.use('paint', 0xd8d4cc, { dirt: 0.02 }).box(-4.7, y, -4.7, 4.7, y + H, 4.7, 0.02, 'yY');
    // Books on the side toward the big room, with light on every shelf.
    m.use('veneer', 0x7a5638, { dirt: 0 }); for (let k = 0; k <= 10; k++) m.box(-4.7, y + k * 0.7, 4.7, 4.7, y + k * 0.7 + 0.05, 5.1, 0); for (let i = 0; i <= 8; i++) m.box(-4.7 + i * 1.17, y, 4.7, -4.64 + i * 1.17, y + 7.05, 5.1, 0);
    for (let k = 0; k < 10; k++) { m.light(WARM, 2.6, 3).box(-4.6, y + k * 0.7 + 0.66, 4.74, 4.6, y + k * 0.7 + 0.69, 4.78, 0); for (let i = 0; i < 8; i++) { let x = -4.6 + i * 1.17; const end = x + 0.5 + rnd() * 0.5; while (x < end) { const w = 0.03 + rnd() * 0.035, h = 0.34 + rnd() * 0.22; m.use('cloth', [0x8a2c20, 0x24405c, 0xc8b890, 0x3c5a40, 0x1c1c20, 0xb07830, 0x6a3050][Math.floor(rnd() * 7)], { dirt: 0 }).box(x, y + k * 0.7 + 0.05, 4.8, x + w - 0.004, y + k * 0.7 + 0.05 + h, 5.06, 0, 'yz'); x += w; } } }
    // A fire in a drum of black steel that hangs from the ceiling.
    m.use('painted', 0x141416, { metal: 0.6, dirt: 0 }).tube([[8.2, y + 2.3, 6], [8.2, y + H, 6]], 0.16, 16).lathe([[0.16, 2.9], [0.95, 2], [0.95, 1.75]], 8.2, y, 6, 36).lathe([[0.95, 0.75], [0.9, 0.5], [0.3, 0.4], [0.01, 0.4]], 8.2, y, 6, 36); for (const a of [0.5, 2.6, 4.7]) m.tube([[8.2 + Math.sin(a) * 0.93, y + 0.7, 6 + Math.cos(a) * 0.93], [8.2 + Math.sin(a) * 0.93, y + 1.8, 6 + Math.cos(a) * 0.93]], 0.03, 8);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.1 + (i % 3) * 0.14, h = 0.35 + rnd() * 0.5; m.light(i % 2 ? 0xff7a20 : 0xffb040, 5, 20, 'burn').lathe([[0.09, 0], [0.11, h * 0.25], [0.05, h * 0.65], [0.005, h]], 8.2 + Math.sin(a) * r, y + 0.62, 6 + Math.cos(a) * r, 8); }
    m.use('planks', 0x3c2c20, { dirt: 0 }); for (let i = 0; i < 4; i++) m.put(8.2, y + 0.58, 6, i * 47, () => m.tube([[-0.5, 0, 0], [0.5, 0.06, 0]], 0.07, 8));
    // Sofas in a square around it.
    for (const [x, z, t] of [[8.2, 9.6, 180], [11.4, 6, -90]]) m.put(x, y, z, t, () => { m.use('cloth', 0xc8a468, { dirt: 0 }).box(-1.7, 0.12, -0.5, 1.7, 0.44, 0.5, 0.06).box(-1.7, 0.4, -0.5, 1.7, 0.86, -0.24, 0.07).box(-1.72, 0.12, -0.5, -1.45, 0.62, 0.5, 0.06).box(1.45, 0.12, -0.5, 1.72, 0.62, 0.5, 0.06); for (const s of [-0.72, 0.72]) m.box(s - 0.7, 0.42, -0.22, s + 0.7, 0.56, 0.5, 0.06); for (const [s, c] of [[-1.1, 0x8a2c20], [1, 0x24405c], [0.6, 0xe8dcc0]]) m.use('cloth', c as number, { dirt: 0 }).put(s as number, 0.72, -0.12, 0, () => m.box(-0.2, -0.17, -0.06, 0.2, 0.19, 0.06, 0.05), -16); });
    m.use('carpet', 0x6a2c28, { dirt: 0 }).plate(circle(3.1, 48, 8.2, 6.4), y + 0.02);
    // The piano, open, by the glass.
    m.put(-7.4, y, 8.2, 28, () => { const c: P2[] = [[-0.75, 0.85], [0.75, 0.85], [0.75, -0.2], ...Array.from({ length: 12 }, (_, i): P2 => { const t = i / 11; return [0.75 - 1.5 * t ** 1.5, -0.2 - 1.05 * Math.sin(Math.min(1, t * 1.25) * 1.571) + 0.2 * t]; }), [-0.75, -0.6]]; m.use('paint', 0x0c0c0e, { dirt: 0, rough: 0.18 }).slab(c, 0.62, 0.98); for (const [x, z] of [[-0.62, 0.6], [0.62, 0.6], [-0.3, -0.9]]) m.lathe([[0.06, 0], [0.05, 0.62]], x, 0, z, 12); m.put(-0.75, 1, 0, 0, () => m.slab(c.map(([x, z]): P2 => [x + 0.75, z]), 0, 0.03), 0, 34); m.box(-0.75, 0.68, 0.85, 0.75, 0.74, 1.08, 0.01); m.use('paint', 0xf0ece0, { dirt: 0, rough: 0.4 }).box(-0.68, 0.74, 0.88, 0.68, 0.76, 1.05, 0.002); m.use('paint', 0x0c0c0e, { dirt: 0 }); for (let i = 0; i < 36; i++) if (![2, 6].includes(i % 7)) m.box(-0.66 + i * 0.037, 0.76, 0.88, -0.645 + i * 0.037, 0.772, 0.98, 0); m.use('leather', 0x141414).box(-0.4, 0.42, 1.3, 0.4, 0.5, 1.64, 0.03); for (const s of [-0.34, 0.34]) m.box(s - 0.02, 0, 1.34, s + 0.02, 0.42, 1.6, 0); });
    // The kitchen, on the far side of the core.
    m.use('marble', 0x3c5c4c, { dirt: 0, rough: 0.5 }).box(-3.6, y, -9.4, 3.6, y + 0.94, -8.2, 0.02).box(-4.6, y + 0.9, -5.4, 4.6, y + 0.95, -4.7, 0.01); m.use('veneer', 0x7a5638, { dirt: 0 }).box(-4.6, y, -5.38, 4.6, y + 0.9, -4.7, 0.01).box(-4.6, y + 1.6, -5.1, 4.6, y + 2.6, -4.7, 0.01); m.light(WARM, 3, 7).box(-4.5, y + 1.56, -5, 4.5, y + 1.6, -4.96, 0, 'Y');
    for (const x of [-2, 0, 2]) { m.use('paint', 0xd8a850, { metal: 0.9, rough: 0.4, dirt: 0 }).lathe([[0.02, 2.5], [0.05, 2.46], [0.2, 2.2], [0.19, 2.2]], x, y, -8.8, 20).tube([[x, y + 2.5, -8.8], [x, y + H, -8.8]], 0.008, 4); m.light(WARM, 6, 20).lathe([[0.01, 2.2], [0.07, 2.24]], x, y, -8.8, 12); }
    m.use('steel', 0xd0d2d4, { dirt: 0 }).tube([[1.4, y + 0.94, -8.6], [1.4, y + 1.3, -8.6], [1.4, y + 1.36, -8.75], [1.4, y + 1.2, -8.9]], 0.014, 8, 0.05); for (let i = 0; i < 5; i++) m.use('paint', [0xd06020, 0xe0a020, 0x90a030][i % 3], { dirt: 0 }).lathe(Array.from({ length: 7 }, (_, k): [number, number] => [Math.max(0.002, Math.sin((k / 6) * 3.14)) * 0.045, 0.99 - Math.cos((k / 6) * 3.14) * 0.045]), -1.6 + Math.sin(i * 1.3) * 0.09, y, -8.8 + Math.cos(i * 1.3) * 0.09, 10);
    // Stairs along the core to the gallery, and the gallery with a bed.
    for (let i = 0; i < 20; i++) m.use('veneer', 0x9a7450, { dirt: 0 }).box(-5.9, y + (i + 1) * 0.187 - 0.06, 4.4 - i * 0.42, -4.7, y + (i + 1) * 0.187, 4.05 - i * 0.42, 0.005);
    m.use('veneer', 0x9a7450, { dirt: 0 }).box(-11.6, y + 3.68, -11.6, 11.6, y + 3.82, -4.7, 0.02); m.light(WARM, 3, 4).box(-11.6, y + 3.7, -4.7, 11.6, y + 3.76, -4.66, 0, 'z');
    m.use('cloth', 0xe8e4dc, { dirt: 0 }).box(6, y + 3.82, -10.6, 8.1, y + 4.3, -8.4, 0.08); m.use('cloth', 0x8a2c20, { dirt: 0 }).box(5.95, y + 4.1, -9.6, 8.15, y + 4.36, -8.36, 0.08); m.use('veneer', 0x7a5638).box(5.8, y + 3.82, -10.9, 8.3, y + 5, -10.7, 0.03); m.use('cloth', 0xf0ece4, { dirt: 0 }); for (const s of [6.5, 7.6]) m.box(s - 0.4, y + 4.28, -10.6, s + 0.4, y + 4.46, -10.15, 0.07);
    for (let i = 0; i < 14; i++) { const a = (i % 7) * 3.4 - 10.2; m.light(WARM, 8, 11).plate(circle(0.11, 10, a, i < 7 ? 8.2 : -8), y + H - 0.005, [], false); }
    // A lamp of many paper moons over the sofas.
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.35 * Math.sqrt(i), h = y + 4.2 + 0.28 * ((i * 5) % 7), s = 0.16 + 0.05 * (i % 3); m.light(0xffe8c8, 2.6, 5).lathe(Array.from({ length: 9 }, (_, k): [number, number] => [Math.max(0.002, Math.sin((k / 8) * 3.14)) * s, -Math.cos((k / 8) * 3.14) * s]), 4.6 + Math.sin(a) * r * 2, h, 8.4 + Math.cos(a) * r * 2, 16); m.use('painted', 0x202020).tube([[4.6 + Math.sin(a) * r * 2, h + s, 8.4 + Math.cos(a) * r * 2], [4.6 + Math.sin(a) * r * 2, y + H, 8.4 + Math.cos(a) * r * 2]], 0.004, 3, 0, false); }
  });
  m.section('rails', 320, 1, () => rail(m, [[-4.5, -4.75], [11.5, -4.75]], y + 3.82, false));
  for (const [x, z] of [[12.4, 1.2], [-11, 2], [-10.8, 10.4], [3.6, 11.4]]) m.copy('pot', x, y + 0.02, z, rnd() * 360, 0x4c7a40, [1.2, 1.4, 1.2]);
  m.copy('table', -8.4, y + 0.02, -1, 40); m.place('passer', 0.6, y + 0.02, 7.6, 30); m.place('cook', 1, y + 0.02, -6.6, 180);
}

function roof(m: Mason): void {
  const y = TOP, plan = PLAN[N - 1];
  m.section('roof', 1e9, 1.4, () => {
    for (let q = 0; q < 4; q++) { const [x0, z0, x1, z1] = cellRect(q, plan[q], 0.45); m.use('paint', 0xdcdad4, { dirt: 0.16 }).box(x0, y - 0.02, z0, x1, y + 0.42, z1, 0.03); m.use('paving', 0x8c8c88, { kind: 'wet', dirt: 0.2 }).plate(rect(x0 + 0.3, z0 + 0.3, x1 - 0.3, z1 - 0.3), y + 0.43); }
    // One more toy on top: three boxes, each turned a little, and a mast.
    for (const [i, [x, z, w, d, h, t, c]] of ([[-2, -2, 7, 6, 6, 8, 0xd8a838], [1, 0, 5, 5.4, 5, -14, 0xc84830], [-1, 1, 3.4, 3.2, 4.4, 24, 0x2c6c9c]] as const).entries()) m.put(x, y + 0.42 + [0, 6, 11][i], z, t, () => { m.use('paint', c, { dirt: 0.12 }).box(-w, 0, -d, w, h - 0.06, d, 0.08); m.light(WARM, 3, 7).box(-w - 0.02, h - 0.3, -d - 0.02, w + 0.02, h - 0.16, d + 0.02, 0, 'yY'); });
    m.use('painted', 0x303234, { metal: 0.6 }).tube([[-1, y + 15, 1], [-1, y + 30, 1]], (t) => 0.2 - 0.14 * t, 10); m.light(0xff2418, 7, 4, 'blink').lathe([[0.01, 0.35], [0.28, 0], [0.01, -0.35]], -1, y + 30.3, 1, 10);
  });
}

function lobby(m: Mason): void {
  const rnd = dice(2), W = 11, line = rect(-W, -W, W, W);
  for (let i = 0; i < 4; i++) { const [a, b] = [line[i], line[(i + 1) % 4]]; for (let k = 0; k < 8; k++) { const at = (t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], [p, q] = [at(k / 8), at((k + 1) / 8)], door = (i === 0 && (k === 3 || k === 4)), foot = door ? 3.35 : 0.06; m.pane([p[0], foot, p[1]], [q[0], foot, q[1]], [q[0], LOBBY, q[1]], [p[0], LOBBY, p[1]]); m.section('lobby', 500, 1.5, () => { m.use('painted', 0x2c2e30, { metal: 0.6, dirt: 0.05 }).box(p[0] - 0.05, 0, p[1] - 0.05, p[0] + 0.05, LOBBY, p[1] + 0.05, 0, 'yY').beam([p[0], 3.35, p[1]], [q[0], 3.35, q[1]], 0.06, 0.08, 0, 0); }); if (door) m.copy('drum', (p[0] + q[0]) / 2, 0.03, W, 0, 0xffffff, [0.95, 1, 0.95]); } }
  m.section('lobby', 500, 0.8, () => {
    m.use('terrazzo', 0x54524e, { kind: 'polished', dirt: 0.02 }).plate(line, 0.03); for (let q = 0; q < 4; q++) { const [x0, z0, x1, z1] = cellRect(q, PLAN[0][q], 0.4); m.use('paint', 0xdcdad4, { dirt: 0.06 }).plate(rect(x0, z0, x1, z1), LOBBY - 0.03, [], false); }
    for (let i = 0; i < 25; i++) { const [x, z] = [-9 + (i % 5) * 4.5, -9 + Math.floor(i / 5) * 4.5]; if (Math.abs(x) > 5 || Math.abs(z) > 5) m.light(WARM, 8, 26).plate(circle(0.16, 10, x, z), LOBBY - 0.035, [], false); }
    for (const [x, z] of [[-10.2, -10.2], [10.2, -10.2], [10.2, 10.2], [-10.2, 10.2]]) m.use('concrete', 0xb4b2ac, { dirt: 0.08 }).box(x - 0.55, 0, z - 0.55, x + 0.55, LOBBY, z + 0.55, 0.03, 'yY');
    // The wall behind the desk is made of the same toy, small and in color.
    const tints = [0xd8a838, 0xc84830, 0x2c6c9c, 0xe8e0d0, 0x3c7a54, 0xd8d4cc]; for (let i = 0; i < 14; i++) for (let k = 0; k < 11; k++) { const out = 0.1 + rnd() * 0.45; m.use('paint', tints[Math.floor(rnd() ** 1.4 * 6)], { dirt: 0.02, rough: 0.7 }).box(-4.6 + i * 0.657, k * 0.69, 4.6, -4.6 + (i + 0.97) * 0.657, (k + 0.97) * 0.69, 4.6 + out, 0.02, 'z'); }
    m.use('veneer', 0x9a7450, { dirt: 0 }).box(-3, 0.03, 7, 3, 1.04, 7.7, 0.03); m.light(SUN, 3, 6).box(-2.9, 0.08, 7.7, 2.9, 0.13, 7.73, 0, 'z'); m.sign('stack-number', 9, 4.6, W + 0.12, 0, 2.2);
  });
  for (const s of [1, 3]) for (const x of [-2.4, 0, 2.4]) { const t = s * 1.5708; m.copy('lift', x * Math.cos(t) + Math.sin(t) * 4.62, 0.03, -x * Math.sin(t) + Math.cos(t) * 4.62, s * 90); }
  for (const [x, z] of [[-8, 1], [8, -1], [-8, -7]]) m.copy('table', x, 0.03, z, rnd() * 360); for (const [x, z] of [[-9.4, 8.6], [9.4, 7.4], [8.8, -8]]) m.copy('pot', x, 0.03, z, rnd() * 360, 0x4c7a40, [1.4, 1.6, 1.4]);
  m.place('clerk', 0.6, 0.03, 6.3, 0); m.place('passer', -3.4, 0.03, 9.2, 120);
}

/** A drop of mirror under the corner, pressed flat by the whole tower. */
function bean(m: Mason): void {
  const [X, Z] = [18.5, 17];
  m.section('bean', 1e9, 0.5, () => {
    m.use('steel', 0xf4f6f8, { dirt: 0, rough: 0.06 });
    m.sheet(72, 40, (s, t) => { const a = s * 6.283, b = (t - 0.5) * Math.PI, c = Math.cos(b), h = Math.sin(b); const press = Math.max(0, h) ** 2 * Math.exp(-((Math.cos(a + 0.9) * c - 0.1) ** 2) * 2.4); const r = 1 + 0.12 * Math.sin(a * 2 + 0.6) + 0.06 * Math.sin(a * 3); return [X + Math.sin(a) * c * 7.6 * r, Math.max(0.02, 3.1 + h * 3.1 * (1 - 0.34 * press) + 0.5 * Math.sin(a + 1) * c - 1.2 * Math.max(0, 1 - Math.hypot(Math.sin(a) * c, Math.cos(a) * c) * 2.2) * (h < 0 ? -1.6 : 0)), Z + Math.cos(a) * c * 5.2 * r]; });
  });
}

function ground(m: Mason): void {
  const rnd = dice(23);
  m.section('ground', 900, 1.2, () => {
    m.use('paving', 0x94928c, { kind: 'wet', dirt: 0.25 }).plate(rect(-36.7, -42.4, 36.7, 42.4), 0, [rect(-11, -11, 11, 11)]);
    // Blocks to sit on and climb, scattered like the rest of the toy.
    const tints = [0xd8a838, 0xc84830, 0x2c6c9c, 0xd8d4cc, 0x3c7a54]; for (let i = 0; i < 17; i++) { const [x, z, s] = [-31 + rnd() * 24, 16 + rnd() * 22, 0.45 + rnd() * 0.9]; m.put(x, 0, z, rnd() * 90, () => { m.use('paint', tints[i % 5], { dirt: 0.14, rough: 0.9 }).box(-s, 0, -s, s, s * 1.2, s, 0.05, 'y'); m.light(SUN, 3, 4).box(-s - 0.02, 0.03, -s - 0.02, s + 0.02, 0.06, s + 0.02, 0, 'yY'); }); }
    for (const [a, b, c, d] of [[-34, -40, -18, -30], [18, -40, 34, -30], [-34, -24, -26, 8], [26, -24, 34, 4]]) bed(m, a, b, c, d, 0, 0.5, 0xb8b4ac, SUN); basin(m, -10, -36, 10, -28, 0.02, 0.5, 0x3a3c3e, SUN, 0.08);
  });
  for (const [a, b, c, d] of [[-34, -40, -18, -30], [18, -40, 34, -30], [-34, -24, -26, 8], [26, -24, 34, 4]]) { fill(m, ['bush', 'reed'], a, b, c, d, 0.44, 1.7, a + b + 500); for (let x = a + 3; x < c; x += 5.5) for (let z = b + 4; z < d; z += 6.5) m.copy('tree', x, 0.44, z, rnd() * 360, GREENS[Math.floor(rnd() * 5)]); }
  for (let i = 0; i < 8; i++) m.copy('bollard', -33 + i * 9.4, 0, 40); for (const x of [-20, 20]) m.copy('bench', x, 0, -27, 0);
  m.section('ground', 900, 1, () => m.sign('stack-name', -1, LOBBY + 0.1, PLAN[0][3][1] + 3.2, 0, 7));
  for (const [who, x, z, d] of [['passer', 9.6, 23, 120], ['courier', -6, 30, 180], ['passer', -22, 14, 60], ['guard', 4.6, 12.4, 0], ['passer', 27, 26, 230]] as const) m.place(who, x, 0, z, d);
}
