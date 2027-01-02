import { AT, BATH, BATH_DOOR, BLAST, blown, CEILING, DOOR_HIGH, FLOOR, FRONT_DOOR, HALL, LANDING, ROOM, ROOMS, SOUTH_WINDOW, WEST_WINDOW } from '../../../src/content/flat.ts';
import { circle, dice, rect, type Mason, type P2, type P3 } from '../mason.ts';

/** The flat where the game begins, src/content/flat.ts: one room, a nook with a bed, a hall, a bath and the landing, and what color left of them. */
const [X, Z] = AT;
/** Where it went off, in the flat's own meters. */
const C: P3 = [BLAST[0] - X, BLAST[1], BLAST[2] - Z];
const Y = FLOOR;
const ROW = [18.8, 22.8] as const;
const PAPER = 0xe9e2d0, WALL = 0xc2b49c, WOOD = 0x9a6a42, TEAL = 0x2f6f68, OCHRE = 0xc07c2e;

export function build(m: Mason): void {
  m.pen.dirt = 0.25;
  const rnd = dice(1207);
  m.section('shell', 1e9, 0.3, () => shell(m, rnd));
  m.section('inside', 45, 0.17, () => {
    walls(m, rnd);
    floor(m, rnd);
    ceiling(m, rnd);
  });
  m.section('things', 45, 0.12, () => {
    kitchen(m, rnd);
    sofa(m, rnd);
    notes(m, rnd);
    desk(m, rnd);
    nook(m, rnd);
    hall(m, rnd);
    bath(m);
    landing(m);
    rubble(m, rnd);
  });
}

type Rnd = () => number;
const near = (rnd: Rnd, much: number): number => (rnd() - 0.5) * 2 * much;

/** A lump of something broken: a box whose corners went their own ways. */
function lump(m: Mason, x: number, y: number, z: number, size: P3, rnd: Rnd): void {
  const p = Array.from({ length: 8 }, (_, i): P3 => [(i & 1 ? 1 : -1) * size[0] * (0.28 + rnd() * 0.3), (i & 2 ? 1 : -1) * size[1] * (0.28 + rnd() * 0.3), (i & 4 ? 1 : -1) * size[2] * (0.28 + rnd() * 0.3)]);
  m.put(x, y, z, rnd() * 360, () => {
    for (const [a, b, c, d] of [[4, 5, 7, 6], [1, 0, 2, 3], [5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4]]) m.quad(p[a], p[b], p[c], p[d]);
  }, near(rnd, 40), near(rnd, 40));
}

/** An upright piece of wall between two depths. Its outline is in meters along the wall and up, with holes. `way` 0 for the south wall, along x, and 1 for the west one, along z. */
function upright(m: Mason, way: 0 | 1, outline: readonly P2[], from: number, to: number, holes: readonly (readonly P2[])[] = [], no = ''): void {
  const flip = (o: readonly P2[]): P2[] => o.map(([a, y]): P2 => [way ? -a : a, -y]);
  m.put(0, 0, 0, way ? 90 : 0, () => m.put(0, 0, 0, 0, () => m.slab(flip(outline), from, to, holes.map(flip), false, no), 90));
}

/** Where a wall breaks off, from the floor of the row up: how far along it, at height y. The hole is nearest to the corner. */
function edge(way: 0 | 1, depth: number, y: number, more: number): number | null {
  let last: number | null = null;
  for (let i = 0; i <= 90; i++) {
    const s = i * 0.05;
    const [x, z] = way ? [depth, C[2] - s] : [C[0] + s, depth];
    if (blown(x + X, y, z + Z) - more < 0) last = way ? z : x;
  }
  return last;
}
/** The outline of a wall with the corner blown out of it, from y0 to y1, and as far as `end`. */
function torn(way: 0 | 1, depth: number, more: number, y0: number, y1: number, end: number, rnd: Rnd): { all: P2[]; rim: P2[] } {
  const corner = way ? ROOMS.z1 : ROOMS.x0, rim: P2[] = [];
  for (let y = y0; y < y1 - 0.01; y += 0.055 + rnd() * 0.05) {
    const e = edge(way, depth, y, more);
    if (e === null) break;
    rim.push([e + near(rnd, 0.025), y]);
  }
  const top = rim.at(-1)![1] + 0.05;
  const all: P2[] = top < y1 - 0.1 ? [...rim, [corner, top], [corner, y1], [end, y1], [end, y0]] : [...rim, [rim.at(-1)![0], y1], [end, y1], [end, y0]];
  return { all, rim };
}
const hole = ([a, b, lo, hi]: readonly number[], more = 0): P2[] => [[a - more, Y + lo - more], [b + more, Y + lo - more], [b + more, Y + hi + more], [a - more, Y + hi + more]];

/** Concrete: the two outer walls with the corner gone, floors over and under, and rods that hold on to what's left. */
function shell(m: Mason, rnd: Rnd): void {
  const south = torn(0, 4.3, 0, ROW[0], ROW[1], ROOMS.x1, rnd), west = torn(1, -4.8, 0, ROW[0], ROW[1], -4.53, rnd);
  m.use('rawConcrete', 0x8b857a, { dirt: 0.35 });
  upright(m, 0, south.all, 3.92, 4.27, [hole(SOUTH_WINDOW)]);
  upright(m, 1, west.all, -4.77, -4.42, [hole(WEST_WINDOW)]);
  // Brick under the plaster, where that came off.
  for (const [way, rim, depth] of [[0, south.rim, 4.1], [1, west.rim, -4.6]] as const) rim.forEach(([a, y], i) => {
    if (i % 4 === 1) {
      const long = 0.15 + rnd() * 0.5, d = depth + near(rnd, 0.1), to = way ? a + long : a - long, droop = near(rnd, 0.16);
      m.use('steel', 0x6b4a36, { dirt: 0.6 });
      const line: P3[] = [0, 0.35, 0.7, 1].map((t): P3 => { const q = a + (to - a) * t, h = y + droop * t * t; return way ? [d, h, q] : [q, h, d]; });
      m.tube(line, 0.009, 5);
    }
    m.use('rawConcrete', 0x9a9488, { dirt: 0.2 });
    if (rnd() < 0.8) { const q = a + near(rnd, 0.07), d = depth + near(rnd, 0.13), s = 0.07 + rnd() * 0.14; lump(m, way ? d : q, y, way ? q : d, [s, s, s], rnd); }
  });
  // The post between the last two bays of each side, bitten off where the hole begins.
  m.use('concrete', 0x77736b, { dirt: 0.45 });
  m.box(-5.3, ROW[0], -1.89, -4.79, ROW[1], -1.29, 0.04).box(-5.54, ROW[0], -1.76, -5.3, ROW[1], -1.42, 0.04);
  m.box(-1.88, ROW[1] - 0.52, 4.29, -1.28, ROW[1], 4.8, 0.04).box(-5.3, ROW[1] - 0.44, 1.06, -4.79, ROW[1], 1.66, 0.04);
  m.box(-5.3, ROW[1] - 0.34, 3.9, -4.5, ROW[1], 4.8, 0.05);
  // What stands in front of the walls between posts: the band under a window.
  m.box(-0.1, ROW[0] - 0.28, 4.27, 1.35, ROW[0] + 0.66, 4.56, 0.03).box(-5.06, ROW[0] - 0.28, -1.29, -4.77, ROW[0] + 0.66, 0.1, 0.03);
  m.use('concrete', 0x77736b, { dirt: 0.45 }).box(-0.1, ROW[0] + 0.65, 4.27, 1.35, ROW[0] + 0.78, 4.7, 0.02).box(-5.2, ROW[0] + 0.65, -1.29, -4.77, ROW[0] + 0.78, 0.1, 0.02);
  for (let i = 0; i < 26; i++) {
    // Crumbs on what is left of the post's foot and the ledges.
    const on = i % 2; m.use('rawConcrete', 0x9a9488, { dirt: 0.2 });
    lump(m, on ? -1.6 + near(rnd, 0.35) : -4.95 + near(rnd, 0.25), ROW[0] + 0.02 + rnd() * 0.22, on ? 4.45 + near(rnd, 0.2) : 1.36 + near(rnd, 0.35), [0.3 * rnd() + 0.08, 0.24, 0.2], rnd);
  }
  // Floors under and over it: slabs with the corner bitten off.
  const bite = (r: number, seed: number): P2[] => {
    const d = dice(seed), out: P2[] = [];
    for (let i = 0; i <= 16; i++) { const a = (i / 16) * 1.5708, q = r * (0.86 + d() * 0.3); out.push([ROOMS.x0 + Math.sin(a) * q, ROOMS.z1 - Math.cos(a) * q]); }
    return out;
  };
  const slab = (r: number, seed: number): P2[] => { const b = bite(r, seed); return [[ROOMS.x0, ROOMS.z0 - 0.2], [ROOMS.x0, b[0][1]], ...b.slice(1, -1), [b.at(-1)![0], ROOMS.z1], [ROOMS.x1, ROOMS.z1], [ROOMS.x1, ROOMS.z0 - 0.2]]; };
  m.use('rawConcrete', 0x7d786e, { dirt: 0.3 });
  const [under, over] = [slab(0.95, 5), slab(1.5, 9)];
  m.slab(under, Y - 0.45, Y - 0.045).slab(over, ROW[1] - 0.3, ROW[1] + 0.02);
  for (const [line, y, long] of [[under, Y - 0.2, 0.55], [over, ROW[1] - 0.14, 0.9]] as const) line.slice(1, 18).forEach(([x, z], i) => {
    if (i % 2) return;
    const a = (i / 16) * 1.5708, [dx, dz] = [-Math.sin(a + near(rnd, 0.3)), Math.cos(a + near(rnd, 0.3))], l = long * (0.4 + rnd() * 0.8), sag = near(rnd, 0.3) - (y > 20 ? 0.25 : 0);
    m.use('steel', 0x6b4a36, { dirt: 0.6 }).tube([0, 0.4, 0.75, 1].map((t): P3 => [x + dx * l * t, y + sag * t * t, z + dz * l * t]), 0.01, 5);
  });
  // The corner post is a cage of rods now. Some still reach from floor to floor.
  m.use('steel', 0x6b4a36, { dirt: 0.5 });
  for (let i = 0; i < 9; i++) {
    const [x, z] = [-4.95 + (i % 3) * 0.13, 4.12 + Math.floor(i / 3) * 0.13], whole = i % 4 === 0, h = whole ? 3.6 : 0.6 + rnd() * 1.4, [u, v] = [near(rnd, 0.5) - 0.2, near(rnd, 0.5) + 0.2];
    if (whole) m.tube([0, 0.25, 0.5, 0.75, 1].map((t): P3 => [x + Math.sin(t * 3.14) * (u - 0.2), ROW[0] + 0.1 + t * h, z + Math.sin(t * 3.14) * (v + 0.15)]), 0.014, 6);
    else m.tube([0, 0.4, 0.75, 1].map((t): P3 => [x + u * t * t, ROW[1] - 0.3 - t * h, z + v * t * t]), 0.014, 6);
  }
  // Windows that are still there: broken in the south, whole in the nook.
  frame(m, 0, SOUTH_WINDOW, 4.02);
  frame(m, 1, WEST_WINDOW, -4.52);
  const [a, b, lo, hi] = SOUTH_WINDOW;
  const mid = (a + b) / 2;
  for (const [p, q, l, h, top] of [[a + 0.05, mid - 0.03, lo + 0.05, 1.05, 0.7], [mid + 0.03, b - 0.05, lo + 0.05, 1.5, 1.3]]) m.pane([p, Y + l, 4.04], [q, Y + l, 4.04], [q, Y + top, 4.04], [p, Y + h, 4.04]);
  m.pane([mid + 0.03, Y + 2.1, 4.04], [b - 0.05, Y + 1.75, 4.04], [b - 0.05, Y + hi - 0.05, 4.04], [mid + 0.03, Y + hi - 0.05, 4.04]);
  const [c, d, lo2, hi2] = WEST_WINDOW;
  m.pane([-4.54, Y + lo2, c], [-4.54, Y + lo2, d], [-4.54, Y + hi2, d], [-4.54, Y + hi2, c]);
}
export function frame(m: Mason, way: 0 | 1, [a, b, lo, hi]: readonly number[], depth: number): void {
  const bar = (p: number, q: number, y0: number, y1: number): void => void (way ? m.box(depth - 0.03, Y + y0, p, depth + 0.03, Y + y1, q, 0.005) : m.box(p, Y + y0, depth - 0.03, q, Y + y1, depth + 0.03, 0.005));
  m.use('painted', 0x2c3032, { dirt: 0.3, metal: 0.4 });
  bar(a, a + 0.05, lo, hi); bar(b - 0.05, b, lo, hi); bar(a, b, lo, lo + 0.05); bar(a, b, hi - 0.05, hi); bar((a + b) / 2 - 0.03, (a + b) / 2 + 0.03, lo, hi);
  m.use('veneer', 0xb9a78c, { dirt: 0.15 });
  if (way) m.box(depth + 0.06, Y + lo - 0.03, a - 0.05, -4.2, Y + lo + 0.01, b + 0.05, 0.006); else m.box(a - 0.05, Y + lo - 0.03, 3.68, b + 0.05, Y + lo + 0.01, depth - 0.06, 0.006);
}

/** Plaster, and the brick under it around the hole. */
function walls(m: Mason, rnd: Rnd): void {
  const [x0, z0, x1, z1] = ROOM, top = CEILING;
  const skin = (from: number, to: number, more: number, way: 0 | 1, end: number, window: readonly number[]): void => {
    const t = torn(way, way ? x0 : z1, more, Y, top + 0.02, end, rnd);
    upright(m, way, t.all, from, to, [hole(window)], way ? 'y' : 'Y');
  };
  m.use('brick', 0x8d5a46, { dirt: 0.2 });
  skin(z1 + 0.02, z1 + 0.13, 0.05, 0, ROOM[2] + 0.05, SOUTH_WINDOW);
  skin(x0 - 0.13, x0 - 0.02, 0.05, 1, -4.35, WEST_WINDOW);
  m.use('plaster', WALL, { dirt: 0.12 });
  skin(z1, z1 + 0.02, 0.26, 0, ROOM[2] + 0.05, SOUTH_WINDOW);
  skin(x0 - 0.02, x0, 0.26, 1, -4.35, WEST_WINDOW);
  const wall = (a: P2, b: P2, lo = Y, hi = ROW[1] - 0.3): void => void m.quad([a[0], lo, a[1]], [b[0], lo, b[1]], [b[0], hi, b[1]], [a[0], hi, a[1]]);
  const door = Y + DOOR_HIGH;
  // East wall, then the north side from the nook to the kitchen.
  wall([x1, z0], [x1, z1]);
  m.use('plaster', 0x7d8f84, { dirt: 0.12 });
  wall([-1.25, z0], [HALL[0], z0]);
  m.use('plaster', WALL, { dirt: 0.12 });
  wall([HALL[2], z0], [x1, z0]);
  wall([HALL[0], z0], [HALL[2], z0], Y + 2.35);
  // Nook.
  wall([x0, -4.3], [-1.25, -4.3]); wall([-1.25, -4.3], [-1.25, z0]);
  // Hall: its two sides, and the wall of the front door.
  wall([HALL[0], HALL[3]], [HALL[0], BATH_DOOR[1]]); wall([HALL[0], BATH_DOOR[1]], [HALL[0], BATH_DOOR[0]], door); wall([HALL[0], BATH_DOOR[0]], [HALL[0], HALL[1]]);
  wall([HALL[2], HALL[1]], [HALL[2], HALL[3]]);
  wall([HALL[0], HALL[1]], [FRONT_DOOR[0], HALL[1]]); wall([FRONT_DOOR[0], HALL[1]], [FRONT_DOOR[1], HALL[1]], door); wall([FRONT_DOOR[1], HALL[1]], [HALL[2], HALL[1]]);
  // Baseboards, where there is a wall to hold them.
  m.use('veneer', 0xd8ccb4, { dirt: 0.15 });
  m.box(x1 - 0.015, Y, 1.32, x1, Y + 0.09, z1, 0.004).box(-1.25, Y, z0, HALL[0], Y + 0.09, z0 + 0.015, 0.004).box(0.6, Y, z1 - 0.015, x1, Y + 0.09, z1, 0.004).box(-1.265, Y, -4.3, -1.25, Y + 0.09, z0, 0.004);
  m.box(HALL[2] - 0.015, Y, -4.3, HALL[2], Y + 0.09, z0, 0.004);
  // Frames of the two doors and of the way into the hall.
  m.use('veneer', 0x6b4a34, { dirt: 0.15 });
  for (const x of [FRONT_DOOR[0], FRONT_DOOR[1]]) m.box(x - 0.045, Y, -4.52, x + 0.045, door + 0.045, -4.27, 0.006);
  m.box(FRONT_DOOR[0], door - 0.005, -4.52, FRONT_DOOR[1], door + 0.045, -4.27, 0.006).box(FRONT_DOOR[0], Y, -4.5, FRONT_DOOR[1], Y + 0.02, -4.3, 0.004);
  for (const z of BATH_DOOR) m.box(1.18, Y, z - 0.04, 1.37, door + 0.04, z + 0.04, 0.006);
  m.box(1.18, door, BATH_DOOR[0], 1.37, door + 0.04, BATH_DOOR[1], 0.006);
  // Cracks that run from the hole, dark and thin.
  m.use('paint', 0x2a2622, { dirt: 0 });
  const crack = (at: (a: number, y: number) => P3, a: number, y: number, way: number, long: number, wide: number): void => {
    let [p, q, w] = [a, y, way];
    for (let s = 0; s < long; s += 0.09) {
      w += near(rnd, 0.55);
      const [p1, q1, t] = [p + Math.cos(w) * 0.1, q + Math.sin(w) * 0.1, wide * (1 - s / long) + 0.0015], [nx, ny] = [-Math.sin(w) * t, Math.cos(w) * t];
      if (q1 < Y + 0.1 || q1 > top - 0.02) break;
      m.quad(at(p - nx, q - ny), at(p1 - nx, q1 - ny), at(p1 + nx, q1 + ny), at(p + nx, q + ny), true);
      if (rnd() < 0.16 && long > 0.5) crack(at, p1, q1, w + (rnd() < 0.5 ? -0.9 : 0.9), long * 0.4, wide * 0.6);
      [p, q] = [p1, q1];
    }
  };
  for (const y of [0.5, 1.2, 1.9, 2.4]) {
    crack((a, h) => [a, h, z1 - 0.003], 0.35, Y + y, near(rnd, 0.5), 1.6, 0.007);
    crack((a, h) => [x0 + 0.003, h, -a], 0.3, Y + y, near(rnd, 0.5), 1.8, 0.007);
  }
  for (const [x, w] of [[-0.9, 1.4], [0.1, 1.9], [0.6, 2]]) crack((a, h) => [a, h, z0 + 0.003], x, Y + 0.12, w, 1.9, 0.005);
}

/** Boards that the blast set up like petals, all pointing away from where it was, and a bare middle. */
function floor(m: Mason, rnd: Rnd): void {
  const [x0, z0, x1, z1] = ROOM;
  const ring = (r: number, k: number, seed: number): P2[] => { const d = dice(seed); return Array.from({ length: 30 }, (_, i): P2 => { const a = (i / 30) * 6.2832, q = r * (0.9 + d() * 0.22); return [C[0] + Math.sin(a) * q * k, C[2] + Math.cos(a) * q]; }); };
  const out = ring(2.15, 1.05, 3);
  // Only the part of the ring that lies inside the room is cut out of the floor.
  const gone = out.map(([x, z]): P2 => [Math.max(x0 - 0.45, x), Math.min(z1 + 0.45, z)]);
  m.use('parquet', 0xa9805a, { dirt: 0.2 });
  const room: P2[] = [[x0, -4.3], [-1.25, -4.3], [-1.25, z0], [HALL[0], z0], [HALL[0], -4.3], [HALL[2], -4.3], [HALL[2], z0], [x1, z0], [x1, z1]];
  // Along the south wall west to the ring, around it, and up the west wall.
  const arc = gone.filter(([x, z]) => x > x0 - 0.4 && z < z1 + 0.4 && (x > C[0] || z < C[2])).toSorted((a, b) => Math.atan2(b[0] - C[0], b[1] - C[2]) - Math.atan2(a[0] - C[0], a[1] - C[2]));
  const turn = arc.toSorted((a, b) => { const q = (p: P2): number => (Math.atan2(p[0] - C[0], p[1] - C[2]) + 6.2832 + 0.9) % 6.2832; return q(a) - q(b); });
  m.plate([...room, [turn[0][0], z1], ...turn, [x0, turn.at(-1)![1]]], Y);
  // Two hundred boards, each a little further out and higher than it was laid.
  for (let i = 0; i < 230; i++) {
    const a = rnd() * 6.2832, r = 0.75 + Math.sqrt(rnd()) * 1.9, [x, z] = [C[0] + Math.sin(a) * r, C[2] + Math.cos(a) * r];
    if (x < x0 - 0.25 || z > z1 + 0.25 || Math.hypot(x - ROOMS.x0, z - ROOMS.z1) < 1.15) continue;
    const long = 0.32 + rnd() * 0.3, lift = Math.max(0, 1 - Math.abs(r - 1.75) / 0.9) * (8 + rnd() * 30);
    m.use(rnd() < 0.5 ? 'planks' : 'veneer', [0xa9805a, 0x8f6a48, 0xb98f66, 0x6b4c34][i % 4], { dirt: 0.15 + rnd() * 0.3 });
    m.put(x, Y - 0.03 + rnd() * 0.02, z, (a * 180) / Math.PI + near(rnd, 14), () => m.box(-0.036, 0, -long / 2, 0.036, 0.016, long / 2, 0.002, 'y'), -lift * (r < 1.75 ? 0.35 : 1), near(rnd, 12));
  }
  // A rug, pushed up into folds against the sofa.
  m.use('carpet', 0x9c2f33, { dirt: 0.1 });
  m.sheet(44, 20, (s, t) => { const u = s * 2.1, v = t * 1.5, fold = 0.5 - 0.5 * Math.cos(Math.min(1, v / 1.1) * 18); return [-0.75 + u + 0.16 * v, Y + 0.008 + (1 - t) * fold * 0.085 * (0.7 + 0.3 * Math.sin(u * 3)), 0.75 - v * 0.98 + 0.07 * Math.sin(u * 2.1)]; }, true, 0.008);
  m.use('carpet', 0xe0b04a, { dirt: 0.1 });
}

/** Panels, and over the blast only what hangs above them: a duct, pipes, wires and the slab. */
function ceiling(m: Mason, rnd: Rnd): void {
  const [x0, z0, x1, z1] = ROOM;
  m.use('plaster', 0xbfb8aa, { dirt: 0.2 });
  const S = 0.61;
  for (let i = 0; i < 15; i++) for (let j = 0; j < 14; j++) {
    const [ax, az] = [x0 + i * S, -4.3 + j * S], [bx, bz] = [Math.min(x1, ax + S), Math.min(z1, az + S)], [cx, cz] = [(ax + bx) / 2, (az + bz) / 2];
    if (ax > x1 - 0.05 || az > z1 - 0.05 || (cz < z0 && cx > -1.25 && (cx < HALL[0] || cx > HALL[2]))) continue;
    const r = Math.hypot(cx - C[0], cz - C[2]);
    if (r < 2.35 + near(rnd, 0.3) || (r < 3.6 && rnd() < 0.3)) continue;
    const hangs = r < 3.9 && rnd() < 0.4;
    m.use('plaster', hangs ? 0xb0a896 : 0xbfb8aa, { dirt: 0.15 + 0.5 * Math.max(0, 1 - (r - 2.3) / 1.6) });
    m.put(cx, CEILING + (hangs ? -0.06 : 0), cz, 0, () => m.box(ax - cx + 0.008, 0, az - cz + 0.008, bx - cx - 0.008, 0.02, bz - cz - 0.008, 0.002), hangs ? near(rnd, 24) : 0, hangs ? near(rnd, 24) : 0);
  }
  // The grid that held them, bent down toward the hole.
  m.use('painted', 0xc9c5ba, { dirt: 0.25 });
  for (let i = 0; i < 15; i++) {
    const x = x0 + i * S, away = Math.abs(x - C[0]);
    const end = away < 2.1 ? C[2] - Math.sqrt(Math.max(0, 2.1 ** 2 - away ** 2)) - 0.2 : z1, from = x < -1.25 ? -4.3 : z0;
    m.tube([[x, CEILING + 0.005, from], [x, CEILING + 0.005, end - 0.3], [x + near(rnd, 0.1), CEILING - (away < 2.1 ? 0.35 * rnd() : 0), end]], 0.011, 4);
  }
  const up = ROW[1] - 0.3;
  m.use('corrugated', 0x9aa0a2, { dirt: 0.35, metal: 0.6 }).tube([[1.1, up - 0.28, z0 + 0.1], [1.1, up - 0.28, 1.3], [0.2, up - 0.3, 2.2], [-0.9, up - 0.34, 2.6]], 0.17, 18, 0.5, false);
  m.use('painted', 0x8a4b36, { dirt: 0.4 }).tube([[-3.6, up - 0.1, -2], [-3.6, up - 0.1, 1.5], [-3.5, up - 0.5, 1.9]], 0.035, 9, 0.2).tube([[x1, up - 0.16, 0.5], [-1.6, up - 0.16, 0.5], [-2, up - 0.3, 0.56]], 0.028, 9, 0.15);
  // Wires hang out of it, and one tube still has a contact, now and then.
  for (let i = 0; i < 17; i++) {
    const a = 1.2 + rnd() * 3.4, r = 1.7 + rnd() * 1.1, [x, z] = [C[0] + Math.sin(a) * r, C[2] + Math.cos(a) * r], l = 0.4 + rnd() * 1.3, [u, v] = [near(rnd, 0.25), near(rnd, 0.25)];
    m.use('painted', [0x181818, 0x24406a, 0x8a2a22, 0x9a8a3a][i % 4], { dirt: 0.1 }).tube([0, 0.3, 0.65, 1].map((t): P3 => [x + u * Math.sin(t * 2.6), up - t * l, z + v * Math.sin(t * 2.2)]), 0.006, 5);
  }
  m.put(-0.1, CEILING - 0.42, 0.55, 24, () => {
    m.use('painted', 0xd6d8d6, { dirt: 0.2 }).box(-0.62, 0.02, -0.09, 0.62, 0.07, 0.09, 0.006);
    m.light(0xdce8ff, 7, 9, 'stutter').tube([[-0.58, 0, 0], [0.58, 0, 0]], 0.014, 8);
    m.use('painted', 0x181818).tube([[0.5, 0.07, 0], [0.55, 0.5, -0.1]], 0.005, 5).tube([[-0.5, 0.07, 0], [-0.4, 0.95, 0.1]], 0.005, 5);
  }, 0, -14);
}

/** A cupboard's front with its handle, hinged on the left and open by `open` degrees. It hangs at z 0 and looks along +z. */
function front(m: Mason, x: number, y: number, w: number, h: number, open = 0, tilt = 0): void {
  m.put(x, y, 0, -open, () => {
    m.use('painted', TEAL, { dirt: 0.15 }).box(0.006, 0.006, 0, w - 0.006, h - 0.006, 0.02, 0.005);
    m.use('steel', 0xb9b6ac, { dirt: 0.1 }).tube([[w - 0.06, h * 0.5 - 0.06, 0.02], [w - 0.06, h * 0.5 - 0.06, 0.045], [w - 0.06, h * 0.5 + 0.06, 0.045], [w - 0.06, h * 0.5 + 0.06, 0.02]], 0.005, 6, 0.01);
  }, 0, tilt);
}
export function mug(m: Mason, x: number, y: number, z: number, tint: number, turn = 0, tilt = 0): void {
  m.put(x, y, z, turn, () => {
    m.use('paint', tint, { dirt: 0.05, rough: 0.5 }).lathe([[0.005, 0.004], [0.034, 0], [0.04, 0.01], [0.04, 0.09], [0.036, 0.09], [0.035, 0.012], [0.005, 0.01]], 0, 0, 0, 18);
    m.tube([[0.038, 0.075, 0], [0.068, 0.07, 0], [0.068, 0.03, 0], [0.038, 0.022, 0]], 0.006, 6, 0.02);
  }, tilt);
}
export const plate = (m: Mason, x: number, y: number, z: number, r: number, tint = 0xe6e2d6): void => void m.use('paint', tint, { dirt: 0.04, rough: 0.45 }).lathe([[0.005, 0.006], [r * 0.55, 0.006], [r, 0.022], [r, 0.026], [r * 0.55, 0.01], [0.005, 0.01]], x, y, z, 24);

/** Along the east wall, seen from the room: x runs to the south end, and it looks west. */
export function kitchen(m: Mason, rnd: Rnd, tidy = false): void {
  m.put(ROOM[2], Y, 1.3, -90, () => {
    // From here x runs from the south end to the north, z out into the room.
    const [L, D] = [2.6, 0.6];
    m.use('veneer', 0x3a3632, { dirt: 0.1 }).box(0, 0, 0, L, 0.1, D - 0.06, 0.004);
    m.use('painted', 0x29524d, { dirt: 0.15 }).box(0, 0.1, 0, L, 0.86, D - 0.022, 0.004);
    m.put(0, 0, D - 0.02, 0, () => { (tidy ? [0, 0, 0, 0] : [0, 4, 0, 62]).forEach((open, i) => front(m, 0.65 * i, 0.12, 0.65, 0.72, open)); });
    m.use('steel', 0xb4b6b4, { dirt: 0.12 }).box(-0.01, 0.86, 0, L + 0.01, 0.9, D + 0.02, 0.006);
    // Sink with its tap, then two rings of a hob.
    m.use('steel', 0x8f9292, { dirt: 0.15 }).box(0.45, 0.9, 0.1, 1, 0.906, 0.5, 0.004);
    m.use('painted', 0x1c1e20, { dirt: 0.1 }).box(0.49, 0.9, 0.14, 0.96, 0.909, 0.46, 0.02);
    m.use('steel', 0xc9cac6, { dirt: 0.05 }).tube([[0.72, 0.9, 0.08], [0.72, 1.16, 0.08], [0.72, 1.2, 0.14], [0.72, 1.18, 0.26], [0.72, 1.1, 0.27]], 0.011, 10, 0.06);
    m.use('painted', 0x16181a, { dirt: 0.15, rough: 0.5 }).box(1.55, 0.9, 0.08, 2.1, 0.915, 0.52, 0.006);
    for (const x of [1.69, 1.96]) { m.use('steel', 0x3c3e40, { dirt: 0.2 }).lathe([[0.1, 0], [0.1, 0.012], [0.07, 0.012], [0.07, 0.002]], x, 0.915, 0.3, 24); }
    // A pot that boiled dry, a kettle, plates, and what was for dinner.
    m.use('paint', 0xb8342c, { dirt: 0.1, rough: 0.5 }).lathe([[0.005, 0], [0.1, 0], [0.11, 0.02], [0.11, 0.13], [0.117, 0.135], [0.104, 0.135], [0.1, 0.02], [0.005, 0.015]], 1.69, 0.93, 0.3, 28);
    for (const s of [-1, 1]) m.tube([[1.69 + s * 0.11, 1.03, 0.27], [1.69 + s * 0.145, 1.035, 0.28], [1.69 + s * 0.145, 1.035, 0.32], [1.69 + s * 0.11, 1.03, 0.33]], 0.007, 6, 0.01);
    for (let i = 0; i < 5; i++) plate(m, 0.24 + near(rnd, 0.008), 0.9 + i * 0.013, 0.24 + near(rnd, 0.008), 0.12);
    m.put(1.24, 0.9, 0.22, 20, () => {
      m.use('steel', 0xd0cfca, { dirt: 0.04 }).lathe([[0.005, 0], [0.085, 0], [0.09, 0.02], [0.065, 0.19], [0.05, 0.2], [0.012, 0.205], [0.012, 0.225], [0.005, 0.228]], 0, 0, 0, 26);
      m.use('painted', 0x1a1a1c).tube([[-0.06, 0.18, 0], [-0.13, 0.17, 0], [-0.135, 0.06, 0], [-0.085, 0.04, 0]], 0.01, 7, 0.04);
    });
    for (let i = 0; i < 4; i++) { const h = 0.2 + rnd() * 0.1; m.use('paint', [0x2e5a34, 0x7a3b1c, 0xd8c9a0, 0x1e2c3c][i], { dirt: 0.03, rough: 0.35 }).lathe([[0.005, 0], [0.032, 0], [0.034, 0.02], [0.034, h * 0.62], [0.012, h * 0.82], [0.013, h], [0.005, h]], 2.28 + i * 0.075, 0.9, 0.1 + (i % 2) * 0.05, 16); }
    // Tiles, and the lamp under the upper cupboards that nobody turned off.
    m.use('tiles', 0xe4ddca, { dirt: 0.15 }).quad([0, 0.9, 0.004], [L, 0.9, 0.004], [L, 1.5, 0.004], [0, 1.5, 0.004]);
    m.use('painted', 0x29524d, { dirt: 0.15 }).box(0, 1.5, 0, L, 2.2, 0.34, 0.004, 'Z').box(0.02, 1.84, 0.03, L - 0.02, 1.86, 0.33, 0.002);
    m.use('veneer', 0x54473a, { dirt: 0.1 }).quad([0.01, 1.52, 0.03], [L - 0.01, 1.52, 0.03], [L - 0.01, 2.18, 0.03], [0.01, 2.18, 0.03]);
    for (let i = 0; i < 9; i++) { const x = 0.12 + i * 0.28; if (i % 3) plate(m, x, 1.86, 0.18, 0.09, [0xe6e2d6, 0x6a8aa0, 0xd0a060][i % 3]); else mug(m, x, 1.86, 0.18, [0xc9452e, 0x3f6f8f, 0xe0b04a][(i / 3) % 3], rnd() * 360); m.use('paint', [0xd8c9a0, 0xb06a3a, 0x8a9a5a][i % 3], { dirt: 0.05 }).lathe([[0.005, 0], [0.045, 0], [0.045, 0.13], [0.035, 0.15], [0.005, 0.15]], x + 0.08, 1.52, 0.2, 14); }
    m.put(0, 0, 0.34, 0, () => { (tidy ? [0, 0, 0, 0] : [0, 96, 0, 128]).forEach((open, i) => front(m, 0.65 * i, 1.5, 0.65, 0.7, open, open > 100 ? -11 : 0)); });
    m.use('painted', 0xd6d8d6).box(0.5, 1.475, 0.06, 2, 1.5, 0.14, 0.004);
    m.light(0xffe9c4, 7, 12).quad([0.52, 1.4745, 0.13], [0.52, 1.4745, 0.07], [1.98, 1.4745, 0.07], [1.98, 1.4745, 0.13]);
  });
  // The fridge, its door not quite shut, and light in the gap.
  m.put(ROOM[2], Y, -1.37, -90, () => {
    const [W, H, D] = [0.66, 1.78, 0.64];
    m.use('paint', 0xd9cfae, { dirt: 0.15, rough: 0.5 }).box(0, 0.03, 0, 0.03, H, D, 0.01).box(W - 0.03, 0.03, 0, W, H, D, 0.01).box(0, H - 0.04, 0, W, H, D, 0.01).box(0, 0.03, 0, W, 0.1, D, 0.01).box(0, 0.03, 0, W, H, 0.03, 0.01);
    for (const y of [0.45, 0.8, 1.15, 1.45]) m.use('steel', 0xc8ccca).box(0.03, y, 0.03, W - 0.03, y + 0.008, D - 0.06, 0.002);
    for (let i = 0; i < 9; i++) { const h = 0.12 + rnd() * 0.13; m.use('paint', [0xc9452e, 0xe0b04a, 0x5a8a4a, 0xe6e2d6][i % 4], { dirt: 0, rough: 0.5 }).lathe([[0.005, 0], [0.035, 0], [0.035, h * 0.7], [0.015, h], [0.005, h]], 0.12 + (i % 3) * 0.2, [0.458, 0.808, 1.158][Math.floor(i / 3)], 0.35 + near(rnd, 0.12), 12); }
    m.light(0xfff2dc, 9, 9).box(0.25, H - 0.07, 0.2, 0.41, H - 0.045, 0.3, 0.004);
    m.put(0.01, 0.04, D, tidy ? 0 : -24, () => {
      m.use('paint', 0xd9cfae, { dirt: 0.15, rough: 0.5 }).box(0, 0, 0.005, W - 0.01, H - 0.05, 0.06, 0.02);
      m.use('steel', 0xb9b6ac).tube([[W - 0.06, 0.9, 0.06], [W - 0.06, 0.9, 0.1], [W - 0.06, 1.3, 0.1], [W - 0.06, 1.3, 0.06]], 0.01, 8, 0.02);
      for (let i = 0; i < 11; i++) { const [x, y] = [0.08 + rnd() * 0.45, 0.75 + rnd() * 0.85]; m.use('paint', [PAPER, 0xd9a441, 0xbf4a3a, 0x4a8a9a, 0xe9e2d0][i % 5], { dirt: 0 }); m.put(x, y, 0.0625, 0, () => m.box(0, 0, 0, 0.05 + rnd() * 0.07, 0.04 + rnd() * 0.08, 0.002, 0), 0, near(rnd, 12)); }
    });
  });
}

/** On its back against the wall of notes, as far as it could go. */
function sofa(m: Mason, rnd: Rnd): void {
  m.put(0.1, Y + 0.02, -1.95, 3, () => {
    m.use('cloth', OCHRE, { dirt: 0.2 });
    m.box(-0.92, 0.42, 0.02, 0.92, 0.82, 0.8, 0.07).box(-0.92, 0, 0.02, 0.92, 0.4, 0.24, 0.07);
    for (const x of [-1.02, 0.84]) m.box(x, 0.02, 0.05, x + 0.18, 0.8, 0.62, 0.06);
    for (const x of [-0.45, 0.42]) m.box(x - 0.4, 0.28, 0.24, x + 0.4, 0.44, 0.78, 0.06);
    m.use('veneer', 0x4a3424, { dirt: 0.1 });
    for (const x of [-0.84, 0.84]) for (const y of [0.48, 0.76]) m.lathe([[0.005, 0], [0.018, 0], [0.026, 0.12], [0.005, 0.12]], x, y, 0.8, 10);
    // Cut open, with what it was filled with.
    for (let i = 0; i < 60; i++) { const s = 0.02 + 0.045 * rnd() ** 2; m.use('cloth', 0xcfc5ae, { dirt: 0.2 }); lump(m, near(rnd, 0.4) * (0.4 + rnd()), 0.5 + rnd() * 0.22, 0.83 + rnd() * 0.03, [s * 1.5, s, s * 0.8], rnd); }
  }, -4);
  for (const [x, z, t, c] of [[1.0, -0.72, 30, 0x2f5f78], [-1.05, -0.35, -50, 0xb04030]] as const) m.put(x, Y + 0.06, z, t, () => m.use('cloth', c, { dirt: 0.1 }).box(-0.21, 0, -0.21, 0.21, 0.13, 0.21, 0.06), 9, 6);
}

/** A wall of notes about things nobody was supposed to know. Circles in circles, always the same seven, and the paper on the side of the hole is scorched. */
export function notes(m: Mason, rnd: Rnd): void {
  const z = ROOM[1];
  const hues = [0xff2a4a, 0xff8a1e, 0xffd21a, 0x2ee06a, 0x19d8e6, 0x3a6aff, 0xd23cff];
  const ring = (x: number, y: number, r: number, tint: number, wide = 0.004): void => {
    m.use('paint', tint, { dirt: 0 });
    const a = circle(r, 26), b = circle(r - wide, 26);
    for (let i = 0; i < 26; i++) { const j = (i + 1) % 26; m.quad([x + a[i][0], y + a[i][1], 0], [x + a[i][0], y + a[i][1], 0], [x + a[j][0], y + a[j][1], 0], [x + b[j][0], y + b[j][1], 0]); m.quad([x + a[i][0], y + a[i][1], 0], [x + b[j][0], y + b[j][1], 0], [x + b[i][0], y + b[i][1], 0], [x + b[i][0], y + b[i][1], 0]); }
  };
  for (let i = 0; i < 46; i++) {
    const x = -1.1 + rnd() * 2.3, y = Y + 0.95 + rnd() * 1.5, [w, h] = rnd() < 0.3 ? [0.28, 0.2] : [0.15 + rnd() * 0.07, 0.21 + rnd() * 0.08], loose = rnd() < 0.3;
    m.put(x, y, z + 0.004 + i * 0.0007, 0, () => {
      m.use('paint', [PAPER, 0xd9ceb0, 0xcfd6d8, 0xe6c98a, 0x22324a][i % 5], { dirt: x < -0.5 ? 0.5 : 0.08 });
      if (loose) m.sheet(4, 5, (s, t) => [(s - 0.5) * w, -t * h, 0.002 + 0.06 * t * t], true); else m.quad([-w / 2, -h, 0], [w / 2, -h, 0], [w / 2, 0, 0], [-w / 2, 0, 0]);
      if (loose) return;
      m.put(0, 0, 0.0012, 0, () => {
        const ink = i % 5 === 4 ? 0xcfd6d8 : 0x2a2a30;
        if (i % 3 === 0) { const k = i % 2 ? 7 : 3; for (let q = 0; q < k; q++) ring(near(rnd, 0.008), -h * 0.45, (Math.min(w, h) * 0.42 * (q + 1)) / k, k === 7 ? hues[q] : ink, 0.003); }
        else for (let q = 0; q < 7; q++) { m.use('paint', ink, { dirt: 0 }); const v = -0.025 - (q * (h - 0.04)) / 7; m.quad([-w * 0.42, v - 0.0035, 0], [-w * 0.42 + w * (0.4 + rnd() * 0.44), v - 0.0035, 0], [-w * 0.42 + w * (0.4 + rnd() * 0.44), v, 0], [-w * 0.42, v, 0]); }
      });
      m.use('paint', hues[i % 7], { rough: 0.5 }).put(0, -0.01, 0.004, 0, () => m.lathe([[0.005, 0.01], [0.006, 0], [0.001, 0]], 0, 0, 0, 8), 90);
    }, 0, near(rnd, 9));
  }
  // The large one in the middle: two rooms drawn over each other, in red and in blue.
  m.put(0.05, Y + 1.78, z + 0.04, 0, () => {
    m.use('paint', PAPER, { dirt: 0.06 }).quad([-0.36, -0.27, 0], [0.36, -0.27, 0], [0.36, 0.27, 0], [-0.36, 0.27, 0]);
    for (const [tint, dx, dy, d] of [[0xd02038, 0, 0, 0.002], [0x1c50c8, 0.05, 0.035, 0.003]] as const) m.put(dx - 0.02, dy - 0.02, d, 0, () => {
      m.use('paint', tint, { dirt: 0 });
      const line = (a: P2, b: P2): void => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), [nx, ny] = [(-(b[1] - a[1]) / l) * 0.0022, ((b[0] - a[0]) / l) * 0.0022]; m.quad([a[0] - nx, a[1] - ny, 0], [b[0] - nx, b[1] - ny, 0], [b[0] + nx, b[1] + ny, 0], [a[0] + nx, a[1] + ny, 0]); };
      const [o, n]: [P2[], P2[]] = [[[-0.27, -0.2], [0.25, -0.2], [0.25, 0.18], [-0.27, 0.18]], [[-0.12, -0.09], [0.12, -0.09], [0.12, 0.09], [-0.12, 0.09]]];
      for (let i = 0; i < 4; i++) { line(o[i], o[(i + 1) % 4]); line(n[i], n[(i + 1) % 4]); line(o[i], n[i]); }
    });
  });
}

/** Under the south window, and what was on it. */
export function desk(m: Mason, rnd: Rnd, tidy = false): void {
  m.put(2.62, Y, 3.4, 180, () => {
    m.use('veneer', WOOD, { dirt: 0.1 }).box(-0.9, 0.7, -0.35, 0.9, 0.74, 0.35, 0.006).box(0.44, 0.06, -0.3, 0.86, 0.68, 0.3, 0.006);
    m.use('painted', 0x2a2c2e).box(-0.87, 0, -0.32, -0.83, 0.7, -0.28, 0.004).box(-0.87, 0, 0.28, -0.83, 0.7, 0.32, 0.004);
    for (const y of [0.1, 0.3, 0.5]) { m.use('veneer', 0xb07a4c).box(0.455, y, 0.3, 0.845, y + 0.18, 0.318, 0.004); m.use('steel', 0xb9b6ac).box(0.6, y + 0.09, 0.318, 0.7, y + 0.105, 0.33, 0.002); }
    m.put(-0.1, 0.74, -0.14, -14, () => {
      m.use('painted', 0x1b1c1f, { dirt: 0.1 }).box(-0.13, 0, -0.08, 0.13, 0.015, 0.1, 0.004).box(-0.02, 0.01, -0.03, 0.02, 0.18, 0, 0.004).box(-0.31, 0.12, -0.02, 0.31, 0.5, 0.01, 0.008);
      m.light(0x6a8ac0, 0.5, 1).quad([-0.29, 0.14, 0.0115], [0.29, 0.14, 0.0115], [0.29, 0.48, 0.0115], [-0.29, 0.48, 0.0115]);
      if (!tidy) m.use('painted', 0x050608).quad([-0.29, 0.3, 0.0125], [0.1, 0.48, 0.0125], [0.1, 0.48, 0.0125], [-0.29, 0.48, 0.0125]).quad([0.02, 0.14, 0.0125], [0.29, 0.14, 0.0125], [0.29, 0.36, 0.0125], [0.06, 0.33, 0.0125]);
    });
    m.use('painted', 0x26282b).put(-0.05, 0.742, 0.15, 7, () => m.box(-0.22, 0, -0.07, 0.22, 0.02, 0.07, 0.005));
    for (let i = 0; i < 11; i++) m.put(-0.6 + rnd() * 1.3, 0.742 + i * 0.001, near(rnd, 0.24), rnd() * 360, () => m.use('paint', [PAPER, 0xd9ceb0, 0xcfd6d8][i % 3], { dirt: 0.05 }).box(-0.1, 0, -0.14, 0.1, 0.001, 0.14, 0));
    stack(m, 0.68, 0.74, -0.1, 6, rnd);
  });
  if (tidy) return;
  // Its chair went over.
  m.put(1.35, Y + 0.24, 2.25, 130, () => {
    m.use('veneer', 0x7a4f30, { dirt: 0.15 }).box(-0.2, 0.42, -0.2, 0.2, 0.45, 0.2, 0.01);
    for (const [x, z] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) m.box(x - 0.016, z < 0 ? 0 : 0, z - 0.016, x + 0.016, z < 0 ? 0.88 : 0.42, z + 0.016, 0.005);
    for (const y of [0.58, 0.7, 0.82]) m.box(-0.17, y, -0.18, 0.17, y + 0.04, -0.165, 0.004);
  }, 84);
  // Books, thrown against the south wall and the desk.
  for (let i = 0; i < 34; i++) { const a = rnd() * 2.4 - 0.6; m.put(0.15 + rnd() * 2.6, Y + 0.03 + rnd() * 0.05, 2.4 + rnd() * 1.1, rnd() * 360, () => book(m, rnd), near(rnd, 14), near(rnd, 14) + a); }
}
export function book(m: Mason, rnd: Rnd): void {
  const [w, h, t] = [0.11 + rnd() * 0.05, 0.17 + rnd() * 0.07, 0.015 + rnd() * 0.025];
  m.use('cloth', [0x8a2a2a, 0x24405c, 0xc08a34, 0x2c4c34, 0x1f1f22, 0xb8ab90, 0x6a3a5a][Math.floor(rnd() * 7)], { dirt: 0.15 }).box(-w / 2, 0, -h / 2, w / 2, 0.003, h / 2, 0.001).box(-w / 2, t, -h / 2, w / 2, t + 0.003, h / 2, 0.001).box(-w / 2 - 0.002, 0, -h / 2, -w / 2 + 0.002, t + 0.003, h / 2, 0.001);
  m.use('paint', 0xddd2ba, { dirt: 0.05 }).box(-w / 2 + 0.002, 0.003, -h / 2 + 0.004, w / 2 - 0.004, t, h / 2 - 0.004, 0);
}
export function stack(m: Mason, x: number, y: number, z: number, n: number, rnd: Rnd): void {
  for (let i = 0, h = y; i < n; i++) { const t = h; m.put(x + near(rnd, 0.02), t, z + near(rnd, 0.02), near(rnd, 16), () => book(m, rnd)); h += 0.036; }
}

/** The bed, a blind, and clothes on a rail. */
export function nook(m: Mason, rnd: Rnd): void {
  m.put(-3.28, Y, -3.45, 0, () => {
    m.use('veneer', 0x5f4530, { dirt: 0.1 }).box(-1.02, 0, -0.8, 1.02, 0.28, 0.76, 0.01).box(-1.02, 0, -0.84, 1.02, 0.85, -0.79, 0.01);
    m.use('cloth', 0xd8d2c4, { dirt: 0.08 }).box(-1, 0.28, -0.78, 1, 0.48, 0.74, 0.06);
    // Somebody got up in a hurry.
    m.use('cloth', 0x3f5f80, { dirt: 0.1 });
    m.sheet(46, 34, (s, t) => { const [x, z] = [-0.35 + s * 1.5, -0.6 + t * 1.5], over = Math.max(0, x - 1), down = Math.max(0, z - 0.76); return [Math.min(x, 1.02 + over * 0.12), 0.56 + 0.035 * Math.sin(x * 9 + 2.4 * Math.sin(z * 3.1)) * Math.cos(z * 7 + x * 2) + 0.05 * Math.sin(z * 4.3 - x * 5) - over * 1.5 - down * 1.4, Math.min(z, 0.78 + down * 0.15)]; }, true, 0.012);
    for (const z of [-0.45, 0.28]) m.put(-0.72, 0.49, z, near(rnd, 20), () => m.use('cloth', z < 0 ? 0xe4dfd2 : 0xc9a06a, { dirt: 0.08 }).box(-0.2, 0, -0.29, 0.2, 0.12, 0.29, 0.055), 0, 6);
  });
  // The blind came down on one side.
  m.put(-4.27, Y + 2.55, (WEST_WINDOW[0] + WEST_WINDOW[1]) / 2, 90, () => {
    const w = (WEST_WINDOW[1] - WEST_WINDOW[0]) / 2 + 0.06;
    m.use('painted', 0xb4ac98, { dirt: 0.2 }).box(-w, -0.03, 0, w, 0.03, 0.05, 0.005);
    for (let i = 0; i < 24; i++) { const k = i / 24; m.put(0, -0.06 - i * 0.048 - 0.12 * k, 0.025, 0, () => m.use('painted', 0xb4ac98, { dirt: 0.25 }).box(-w + 0.01, -0.001, -0.02, w - 0.01, 0.001, 0.02, 0), 34, -14 * k * k - (i === 15 ? 6 : 0)); }
  });
  m.use('painted', 0x2a2c2e).tube([[-2.1, Y + 1.72, -4.05], [-1.35, Y + 1.72, -4.05]], 0.012, 8).tube([[-2.1, Y, -4.05], [-2.1, Y + 1.72, -4.05]], 0.012, 8);
  for (let i = 0; i < 9; i++) {
    const x = -2.02 + i * 0.078, l = 0.65 + rnd() * 0.5, tint = [0x22252c, 0x6a2a2e, 0x31485a, 0xa9843e, 0x3a4a3a, 0x8f8a80][i % 6];
    m.use('cloth', tint, { dirt: 0.08 }).sheet(7, 9, (s, t) => { const q = s * 6.2832, w = 0.03 + 0.012 * Math.sin(t * 5 + i), d = (0.1 + 0.15 * Math.min(1, t * 5)) * (1 + 0.06 * Math.sin(t * 7)); return [x + Math.sin(q) * w, Y + 1.66 - t * l, -4.05 + Math.cos(q) * d]; });
  }
  // A lamp that fell off the bed's shelf and still burns.
  m.put(-1.72, Y + 0.1, -2.35, 35, () => {
    m.use('painted', 0x2f2c28).lathe([[0.005, 0], [0.07, 0], [0.07, 0.015], [0.012, 0.03], [0.01, 0.22], [0.005, 0.22]], 0, 0, 0, 16);
    m.light(0xff9a4a, 3.4, 22).lathe([[0.005, 0.2], [0.05, 0.2], [0.05, 0.28], [0.005, 0.29]], 0, 0, 0, 14);
    m.use('cloth', 0xd8a860, { dirt: 0.05 }).sheet(24, 3, (s, t) => { const a = s * 6.2832, r = 0.13 - 0.045 * t; return [Math.sin(a) * r, 0.16 + 0.17 * t, Math.cos(a) * r]; }, true);
  }, 78);
}

export function hall(m: Mason, rnd: Rnd): void {
  // Hooks with coats, shoes, a lamp, and a mirror that cracked from one corner.
  m.put(HALL[2], Y, -3.2, -90, () => {
    m.use('veneer', WOOD, { dirt: 0.1 }).box(-0.55, 1.62, 0, 0.55, 1.72, 0.02, 0.004);
    for (let i = 0; i < 4; i++) {
      const x = -0.42 + i * 0.28;
      m.use('steel', 0x9a968a).tube([[x, 1.68, 0.02], [x, 1.66, 0.07], [x, 1.7, 0.08]], 0.006, 6, 0.01);
      if (i === 2) continue;
      m.use('cloth', [0x35322e, 0x7a5a2c, 0, 0x2a3a52][i], { dirt: 0.1 }).sheet(14, 14, (s, t) => { const a = s * 6.2832, k = Math.min(1, 0.25 + t * 2.4); return [x + Math.sin(a) * 0.14 * k * (1 + 0.1 * Math.sin(a * 4 + i)), 1.66 - t * (0.85 + i * 0.07), 0.075 + Math.cos(a) * 0.055 * k]; });
    }
    for (let i = 0; i < 6; i++) m.put(-0.5 + i * 0.16 + near(rnd, 0.03), 0, 0.17 + (i === 4 ? 0.2 : 0), near(rnd, i === 4 ? 90 : 9), () => { m.use('leather', [0x1e1c1a, 0x6a4226, 0x8f2a26][Math.floor(i / 2)], { dirt: 0.2 }).box(-0.045, 0.012, -0.13, 0.045, 0.07, 0.13, 0.03).box(-0.042, 0.05, -0.13, 0.042, 0.11, -0.01, 0.025); m.use('painted', 0x15151a).box(-0.048, 0, -0.135, 0.048, 0.014, 0.135, 0.005); });
  });
  m.use('painted', 0xcfc7b2).lathe([[0.005, 0], [0.11, 0], [0.11, -0.02], [0.005, -0.02]], 2.05, CEILING, -3.3, 20);
  m.light(0xffc27a, 5, 7).lathe([[0.005, -0.1], [0.07, -0.09], [0.095, -0.05], [0.09, -0.02], [0.005, -0.02]], 2.05, CEILING, -3.3, 20);
  m.use('carpet', 0x3a3d40, { dirt: 0.3 }).put(2.05, Y, -3.9, 4, () => m.box(-0.38, 0.001, -0.24, 0.38, 0.014, 0.24, 0.004));
}

/** Small and tiled, its door open. */
function bath(m: Mason): void {
  const [x0, z0, x1, z1] = BATH, h = CEILING - 0.25;
  const wall = (a: P2, b: P2, lo = Y, hi = h): void => void m.quad([a[0], lo, a[1]], [b[0], lo, b[1]], [b[0], hi, b[1]], [a[0], hi, a[1]]);
  m.use('tiles', 0xa9c4bc, { dirt: 0.2 });
  wall([x0, z1], [x0, z0]); wall([x0, z0], [x1, z0]); wall([x1, z1], [x0, z1]);
  wall([x1, z0], [x1, BATH_DOOR[0]]); wall([x1, BATH_DOOR[1]], [x1, z1]); wall([x1, BATH_DOOR[0]], [x1, BATH_DOOR[1]], Y + DOOR_HIGH);
  m.use('tiles', 0x5c6a66, { dirt: 0.25 }).plate(rect(x0, z0, x1 + 0.15, z1), Y + 0.002);
  m.use('plaster', 0xbdb8aa, { dirt: 0.2 }).plate(rect(x0, z0, x1, z1), h, [], false);
  m.light(0xe8f2ff, 4, 2.5).box(-0.25, h - 0.03, -3.4, 0.25, h - 0.005, -3.15, 0.005);
  m.put(x0, Y, -3.05, 90, () => {
    m.use('paint', 0xe4e2da, { dirt: 0.08, rough: 0.4 }).box(-0.26, 0.72, 0, 0.26, 0.86, 0.42, 0.05).lathe([[0.005, 0], [0.09, 0], [0.06, 0.2], [0.07, 0.74], [0.005, 0.74]], 0, 0, 0.16, 18);
    m.use('paint', 0x9aa09a, { dirt: 0.15 }).box(-0.19, 0.855, 0.09, 0.19, 0.863, 0.37, 0.003);
    m.use('steel', 0xd0d0ca).tube([[0, 0.86, 0.05], [0, 0.98, 0.05], [0, 1, 0.14]], 0.011, 8, 0.03);
    m.use('steel', 0xdfe4e6, { rough: 0.12, dirt: 0.04 }).box(-0.28, 1.15, 0.005, 0.28, 1.85, 0.015, 0.002);
    mug(m, 0.2, 0.863, 0.06, 0x3f6f8f);
  });
  m.put(0.1, Y, z0, 0, () => {
    m.use('paint', 0xe4e2da, { dirt: 0.08, rough: 0.4 }).box(-0.19, 0.38, 0.01, 0.19, 0.76, 0.18, 0.03).lathe([[0.005, 0], [0.11, 0], [0.1, 0.16], [0.18, 0.36], [0.19, 0.4], [0.005, 0.4]], 0, 0, 0.38, 22);
    m.use('paint', 0xd2cfc4, { rough: 0.5 }).lathe([[0.005, 0], [0.19, 0], [0.19, 0.02], [0.005, 0.025]], 0, 0.4, 0.38, 22);
  });
  // The leaf stands open along the wall inside.
  m.put(x1 - 0.02, Y + 0.01, BATH_DOOR[0] + 0.01, 196, () => leaf(m, 0xb9a98c));
}
/** A door's leaf on its hinge at x 0, along +x. */
function leaf(m: Mason, tint: number, wide = BATH_DOOR[1] - BATH_DOOR[0] - 0.02): void {
  const h = DOOR_HIGH - 0.02;
  m.use('veneer', tint, { dirt: 0.15 }).box(0, 0, -0.02, wide, h, 0.02, 0.005);
  for (const z of [-0.022, 0.022]) for (const [a, b] of [[0.18, 0.9], [1.05, 1.9]]) m.box(0.12, a, Math.min(z, z * 0.9), wide - 0.12, b, Math.max(z, z * 0.9) + 0.002, 0.004);
  m.use('steel', 0xb9b6ac); for (const s of [-1, 1]) m.tube([[wide - 0.07, 1, 0.02 * s], [wide - 0.07, 1, 0.06 * s], [wide - 0.18, 1, 0.06 * s]], 0.009, 7, 0.012);
}

/** Outside the front door: a long landing with the neighbors' doors, a lift at its end, and tubes that hum. */
function landing(m: Mason): void {
  const [x0, z0, x1, z1] = LANDING, h = 2.6 + Y;
  const wall = (a: P2, b: P2, lo = Y, hi = h): void => void m.quad([a[0], lo, a[1]], [b[0], lo, b[1]], [b[0], hi, b[1]], [a[0], hi, a[1]]);
  const both = (lo: number, hi: number): void => {
    wall([x0, z1], [x0, z0], lo, hi); wall([x0, z0], [x1, z0], lo, hi); wall([x1, z0], [x1, z1], lo, hi);
    wall([FRONT_DOOR[0], z1], [x0, z1], lo, hi); wall([x1, z1], [FRONT_DOOR[1], z1], lo, hi);
  };
  m.use('paint', 0x3f6257, { dirt: 0.35 }); both(Y, Y + 1.15);
  m.use('plaster', 0xb5ad98, { dirt: 0.35 }); both(Y + 1.15, h);
  wall([FRONT_DOOR[1], z1], [FRONT_DOOR[0], z1], Y + DOOR_HIGH);
  m.use('terrazzo', 0x8f8a7e, { dirt: 0.4 }).plate(rect(x0, z0, x1, z1), Y);
  m.use('plaster', 0x9a9486, { dirt: 0.45 }).plate(rect(x0, z0, x1, z1), h, [], false);
  for (const x of [-2.6, 1.0, 4.6]) { m.use('painted', 0xc8cacb, { dirt: 0.2 }).box(x - 0.62, h - 0.05, -5.42, x + 0.62, h, -5.28, 0.004); m.light(0xe2ffe9, 9, 3).quad([x - 0.58, h - 0.052, -5.39], [x + 0.58, h - 0.052, -5.39], [x + 0.58, h - 0.052, -5.31], [x - 0.58, h - 0.052, -5.31]); }
  for (const [x, tint] of [[-3, 0x7a2f2a], [0.4, 0x2f4a62], [3.6, 0x6b5a2c]] as const) m.put(x - 0.45, Y + 0.005, z0 + 0.03, 0, () => { leaf(m, tint, 0.9); m.use('painted', 0x4a4640).box(-0.06, 0, -0.03, 0, DOOR_HIGH + 0.05, 0.03, 0.004).box(0.9, 0, -0.03, 0.96, DOOR_HIGH + 0.05, 0.03, 0.004).box(-0.06, DOOR_HIGH, -0.03, 0.96, DOOR_HIGH + 0.06, 0.03, 0.004); });
  m.put(x1, Y, (z0 + z1) / 2, -90, () => {
    m.use('steel', 0x8d9094, { dirt: 0.25 }).box(-0.5, 0, 0, -0.004, 2.1, 0.03, 0.003).box(0.004, 0, 0, 0.5, 2.1, 0.03, 0.003);
    m.use('painted', 0x3a3c3e).box(-0.6, 0, 0, -0.5, 2.2, 0.06, 0.005).box(0.5, 0, 0, 0.6, 2.2, 0.06, 0.005).box(-0.6, 2.1, 0, 0.6, 2.2, 0.06, 0.005);
  });
  m.sign('B1207', FRONT_DOOR[1] + 0.32, Y + 1.7, z1 - 0.004, 180, 0.3);
  m.sign('exit', x1 - 0.02, Y + 2.4, (z0 + z1) / 2, -90, 0.5);
  m.use('painted', 0x7d786c, { dirt: 0.4 }).tube([[x0, h - 0.16, z1 - 0.07], [x1, h - 0.16, z1 - 0.07]], 0.035, 8).tube([[x0, h - 0.26, z1 - 0.05], [x1, h - 0.26, z1 - 0.05]], 0.018, 8);
}

/** What fell, heaped along the walls and thin in the middle, with the glass of the corner. */
function rubble(m: Mason, rnd: Rnd): void {
  const inside = (x: number, z: number): boolean => x > ROOM[0] + 0.05 && x < ROOM[2] - 0.05 && z > ROOM[1] + 0.05 && z < ROOM[3] - 0.05 && Math.hypot(x - ROOMS.x0, z - ROOMS.z1) > 1.35;
  for (let i = 0; i < 620; i++) {
    const a = rnd() * 6.2832, r = 1.1 + Math.sqrt(rnd()) * 4.6, [x, z] = [C[0] + Math.sin(a) * r, C[2] + Math.cos(a) * r];
    if (!inside(x, z) || (x > 3.8 && z < 1.4) || (x > 1.4 && x < 3.8 && z < 0 && rnd() < 0.7)) continue;
    const s = 0.018 + rnd() ** 4 * 0.2, k = rnd();
    m.use(k < 0.5 ? 'rawConcrete' : k < 0.72 ? 'brick' : k < 0.9 ? 'plaster' : 'veneer', k < 0.5 ? 0x9a9488 : k < 0.72 ? 0x8d5a46 : k < 0.9 ? WALL : WOOD, { dirt: 0.15 });
    lump(m, x, Y + s * 0.22, z, k < 0.72 ? [s * 1.3, s, s * 1.1] : [s * 2, s * 0.35, s * 1.6], rnd);
  }
  // Heaps at the foot of both broken walls.
  for (let i = 0; i < 120; i++) {
    const on = i % 2 === 0, d = rnd() ** 2, s = 0.06 + rnd() ** 2 * 0.26, [x, z] = on ? [-0.3 + rnd() * 1.1 + d * 0.3, 3.7 - d * 0.9] : [-4.2 + d * 0.9, 0.15 - rnd() * 1.2 - d * 0.2];
    m.use(rnd() < 0.55 ? 'rawConcrete' : 'brick', rnd() < 0.55 ? 0x9a9488 : 0x8d5a46, { dirt: 0.15 });
    lump(m, x, Y + s * 0.3 + (1 - d) * rnd() * 0.3, z, [s * 1.2, s * 0.8, s], rnd);
  }
  for (let i = 0; i < 150; i++) {
    const a = rnd() * 6.2832, r = 1.5 + rnd() * 3.2, [x, z] = [C[0] + Math.sin(a) * r, C[2] + Math.cos(a) * r], s = 0.02 + rnd() * 0.07;
    if (!inside(x, z)) continue;
    m.put(x, Y + 0.012, z, rnd() * 360, () => m.pane([0, 0, 0], [s, 0, 0.3 * s], [s * 0.7, 0, s], [0.1 * s, 0, s * 0.8]), near(rnd, 18), near(rnd, 18));
  }
}
