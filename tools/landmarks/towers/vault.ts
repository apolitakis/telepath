import { chair, hasBench, hasDesk, hasLift, hasPot } from '../things.ts';
import { rect, type Mason, type P2 } from '../mason.ts';
import { door, hasDot, letters } from '../sketch.ts';

/**
 * After 33 Thomas Street in New York: a tower of granite without a window. The Office of Public Calm brings people with magic here. What it
 * takes from them, a little of their color, lies behind glass in a shaft as high as the tower. They live at its foot, in eleven rooms that are
 * meant to be kind: each has a lamp made like a window, and no handle on the inside.
 */
const TOP = 176, HX = 23, HZ = 17, CYAN = 0x58d8ff, RED = 0xff3838, STONE = 0x86827e, WARM = 0xffdcae, DAY = 0xdcecff;
/** The one color that nobody else's drawer has. */
const OWN = 0xff2fd0;
/** The ground floor, and how high its rooms are. */
const F = 1.28, LOW = 4.8, HALL = 8.4, DOOR = 3.2;
const VENTS: readonly (readonly [number, number])[] = [[50, 60], [142, 152]];
/** Shafts that stand out of the walls: the middle, half its width, and which wall. */
const SHAFTS = [[-14.5, 5], [0, 5], [14.5, 5]] as const, ENDS = [[-9, 4], [9, 4]] as const;
/** Bridges through the shaft: how high one walks on them, and which way they go. Those at 50 and 142 lead out to the vents. */
const BRIDGES = [[20.25, 'z'], [37.25, 'x'], [50, 'z'], [71.25, 'x'], [88.25, 'z'], [105.25, 'x'], [122.25, 'z'], [142, 'z'], [159.25, 'x']] as const;
/** Where a lift lets people out, at the end of a bridge toward -x. */
const STOPS = [37.25, 71.25, 105.25, 159.25] as const;
const PRIZE = 122.25;

/** The stairs to yours, as slopes for whoever walks there. */
export const ramps = [
  (x: number, z: number): number | null => (z > 5.4 && z < 6.6 && Math.abs(x) < 10.1 ? 105.25 + Math.min(1, Math.max(0, (9.6 - x) / 19.2)) * 12 : null),
  (x: number, z: number): number | null => (z > 4 && z < 5.2 && x > -10.1 && x < -1 ? 117.25 + Math.min(1, Math.max(0, (x + 9.6) / 8.1)) * 5 : null),
];

type Hole = readonly [from: number, to: number, low: number, high: number];
/** An upright wall that is seen from one side, with openings given as they lie in the building: on z it looks along +z or -z, on x likewise. */
function wall(m: Mason, axis: 'x' | 'z', at: number, way: 1 | -1, a: number, b: number, y0: number, y1: number, holes: readonly Hole[] = []): void {
  const turn = axis === 'z' ? (way > 0 ? 0 : 180) : way > 0 ? 90 : -90, flip = axis === 'z' ? way : -way;
  const cut = ([p, q, l, h]: Hole): P2[] => door(Math.min(p * flip, q * flip), l, Math.max(p * flip, q * flip), h);
  m.put(axis === 'x' ? at : 0, 0, axis === 'z' ? at : 0, turn, () => m.plate(cut([a, b, y0, y1]), 0, holes.map(cut)), 90);
}
/** A room from inside: walls with openings to -z, +x, +z and -x. */
function room(m: Mason, [x0, z0, x1, z1]: readonly number[], y0: number, y1: number, { n, e, s, w }: Partial<Record<'n' | 'e' | 's' | 'w', readonly Hole[]>>): void {
  wall(m, 'z', z0, 1, x0, x1, y0, y1, n);
  wall(m, 'x', x1, -1, z0, z1, y0, y1, e);
  wall(m, 'z', z1, -1, x0, x1, y0, y1, s);
  wall(m, 'x', x0, 1, z0, z1, y0, y1, w);
}
/** The way through a wall from one side to the other, along `axis`. */
function through(m: Mason, axis: 'x' | 'z', [x0, z0, x1, z1]: readonly number[], y0: number, y1: number): void {
  if (axis === 'z') { wall(m, 'x', x0, 1, z0, z1, y0, y1); wall(m, 'x', x1, -1, z0, z1, y0, y1); }
  else { wall(m, 'z', z0, 1, x0, x1, y0, y1); wall(m, 'z', z1, -1, x0, x1, y0, y1); }
  m.plate(rect(x0, z0, x1, z1), y0).plate(rect(x0, z0, x1, z1), y1, [], false);
}

export function build(m: Mason): void {
  m.pen.dirt = 0.3;
  hasDot(m, 'red', RED, 0.3, 12, 6); hasLift(m, 'lift', 0x9aa0a4); hasBench(m, 'bench', 2.2, WARM); hasPot(m, 'pot', 12, 1.5, 0xb8b4ac); hasDesk(m, 'desk');
  shell(m);
  vents(m);
  shaft(m);
  hall(m);
  ward(m);
  top(m);
  foot(m);
}

function shell(m: Mason): void {
  const outline = rect(-HX, -HZ, HX, HZ), inner = rect(-12.6, -7.6, 12.6, 7.6);
  m.section('stone', 1e9, 4, () => {
    for (const [y0, y1] of [[0, VENTS[0][0]], [VENTS[0][1], VENTS[1][0]], [VENTS[1][1], TOP]]) {
      m.use('concrete', STONE, { dirt: 0.35, rough: 1.6 });
      wall(m, 'z', HZ, 1, -HX, HX, y0, y1, y0 ? [] : [[-1.5, 1.5, F, F + DOOR]]);
      wall(m, 'z', -HZ, -1, -HX, HX, y0, y1);
      for (const s of [-1, 1] as const) wall(m, 'x', s * HX, s, -HZ, HZ, y0, y1);
      if (y0) m.plate(outline, y0, [inner], false);
      m.plate(outline, y1, [inner]);
      // Panels one floor and a half high: a dark joint all around.
      m.use('concrete', 0x34322f, { dirt: 0.5, rough: 2 });
      for (let y = y0 + 7; y < y1 - 2; y += 7) m.box(-HX - 0.02, y, -HZ - 0.02, HX + 0.02, y + 0.12, HZ + 0.02, 0, 'yY');
    }
    const pier = (x: number, z: number, hx: number, hz: number, from = 0): void => {
      m.use('concrete', 0x96928e, { dirt: 0.3, rough: 1.6 }).box(x - hx, from, z - hz, x + hx, TOP + 5, z + hz, 0.05, from ? '' : 'y');
      m.use('concrete', 0x34322f, { dirt: 0.5, rough: 2 }); for (let y = 7; y < TOP; y += 7) m.box(x - hx - 0.02, y, z - hz - 0.02, x + hx + 0.02, y + 0.12, z + hz + 0.02, 0, 'yY');
    };
    for (const s of [-1, 1]) { for (const [x, w] of SHAFTS) pier(x, s * (HZ + 1.4), w, 1.6, s > 0 && !x ? F + DOOR : 0); for (const [z, w] of ENDS) pier(s * (HX + 1.4), z, 1.6, w); }
    // The pier in the middle stands on two legs, and one goes in between them.
    for (const s of [-1, 1]) m.use('concrete', 0x96928e, { dirt: 0.3, rough: 1.6 }).box(Math.min(s * 1.5, s * 5), 0, HZ - 0.2, Math.max(s * 1.5, s * 5), F + DOOR, HZ + 3, 0.03, 'yY');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const [y0, y1] of VENTS) m.use('concrete', STONE, { dirt: 0.4 }).box(sx * HX - (sx > 0 ? 3 : 0), y0, sz * HZ - (sz > 0 ? 3 : 0), sx * HX + (sx > 0 ? 0 : 3), y1, sz * HZ + (sz > 0 ? 0 : 3), 0, 'yY');
  });
  m.section('seams', 1e9, 3, () => {
    m.light(RED, 3.5, 3); for (const [y0, y1] of VENTS) m.box(-HX - 0.1, y0 - 0.5, -HZ - 0.1, HX + 0.1, y0 - 0.25, HZ + 0.1, 0, 'yY').box(-HX - 0.1, y1 + 0.25, -HZ - 0.1, HX + 0.1, y1 + 0.5, HZ + 0.1, 0, 'yY');
    // One seam of light from the door to the top.
    m.light(CYAN, 3.2, 4).box(7.1, 12, HZ + 0.02, 7.3, TOP, HZ + 0.14, 0, 'z');
    // The other one is broken where somebody took the blades out.
    for (const [y0, y1] of [[12, 49.4], [53.3, 141.4], [145.3, TOP]]) m.box(-7.3, y0, HZ + 0.02, -7.1, y1, HZ + 0.14, 0, 'z');
  });
}

/** Two floors without walls, where the air goes in and out: rows of blades three times the height of a person. Somebody has taken a few out, front and back. */
function vents(m: Mason): void {
  m.section('vents', 1e9, 3, () => {
    for (const [y0, y1] of VENTS) {
      for (const s of [-1, 1]) for (const [x, w] of [[-7.2, 2.3], [7.2, 2.3], [-20.4, 1], [20.4, 1]]) {
        const from = x * s === -7.2 ? y0 + 3.3 : y0 + 0.5;
        m.use('metal', 0x2a2e32, { dirt: 0.4 }); for (let y = from; y < y1; y += 0.9) m.box(x - w, y, s * (HZ - 0.3) - 0.35, x + w, y + 0.12, s * (HZ - 0.3) + 0.35, 0);
        m.light(CYAN, 2.4, 3); for (let y = from + 0.45; y < y1 - 0.3; y += 0.9) m.box(x - w, y, s * (HZ - 0.9) - 0.03, x + w, y + 0.1, s * (HZ - 0.9) + 0.03, 0);
      }
      for (const s of [-1, 1]) { m.use('metal', 0x2a2e32, { dirt: 0.4 }); for (let y = y0 + 0.5; y < y1; y += 0.9) m.box(s * (HX - 0.3) - 0.35, y, -5, s * (HX - 0.3) + 0.35, y + 0.12, 5, 0); }
    }
  });
  for (const [y0, y1] of VENTS) m.section(`plant ${y0}`, 420, 2.5, () => {
    // The shaft from behind, and the way into it.
    m.use('rawConcrete', 0x8a8680, { dirt: 0.5 });
    const hole: Hole[] = [[-1.5, 1.5, y0, y0 + DOOR]];
    for (const s of [-1, 1] as const) { wall(m, 'z', s * 7.6, s, -12.6, 12.6, y0, y1, hole); wall(m, 'x', s * 12.6, s, -7.6, 7.6, y0, y1); m.use('steel', 0x50565c, { dirt: 0.3 }); through(m, 'z', [-1.5, s > 0 ? 7 : -7.6, 1.5, s > 0 ? 7.6 : -7], y0, y0 + DOOR); m.use('rawConcrete', 0x8a8680, { dirt: 0.5 }); }
    m.light(CYAN, 2.6, 5); for (const s of [-1, 1]) m.box(-1.72, y0, s * 7.66 - 0.05, -1.6, y0 + DOOR + 0.2, s * 7.66 + 0.05, 0).box(1.6, y0, s * 7.66 - 0.05, 1.72, y0 + DOOR + 0.2, s * 7.66 + 0.05, 0);
    // Fans as high as a bus, and the ducts they feed.
    for (const s of [-1, 1]) for (const z of [-3.4, 3.4]) m.put(s * 17.4, y0 + 3.4, z, 90, () => {
      m.use('painted', 0x5c6468, { dirt: 0.5 }).tube(Array.from({ length: 25 }, (_, i) => [Math.cos((i / 24) * 6.2832) * 2.7, Math.sin((i / 24) * 6.2832) * 2.7, 0] as const), 0.34, 8, 0, false);
      m.use('metal', 0x8a9094, { dirt: 0.3 }).tube([[0, 0, -0.5], [0, 0, 0.5]], 0.5, 12);
      for (let k = 0; k < 7; k++) m.put(0, 0, 0, 0, () => m.put(1.45, 0, 0, 0, () => m.box(-1, -0.34, -0.03, 1, 0.34, 0.03, 0.01), 32), 0, (k * 360) / 7);
      for (const q of [-1, 1]) m.use('steel', 0x3a3e42).box(q * 2.2 - 0.16, -3.4, -0.5, q * 2.2 + 0.16, -1.6, 0.5, 0.02);
    });
    m.use('corrugated', 0x9a9ea0, { dirt: 0.4 }); for (const s of [-1, 1]) m.box(-19, y0 + 7.4, s * 10.9 - 0.9, 19, y0 + 9, s * 10.9 + 0.9, 0.06).box(s * 17.4 - 0.9, y0 + 7.4, -10, s * 17.4 + 0.9, y0 + 9, 10, 0.06);
    m.use('painted', 0x8a3a2c, { dirt: 0.4 }); for (const s of [-1, 1]) for (const k of [0, 1]) m.tube([[-20, y0 + 6.4 + k * 0.42, s * 8.3], [20, y0 + 6.4 + k * 0.42, s * 8.3]], 0.14, 8);
    m.light(0xffb060, 4, 9); for (const s of [-1, 1]) for (const x of [-9, 9]) m.box(x - 0.9, y0 + 6.05, s * 9.4 - 0.08, x + 0.9, y0 + 6.15, s * 9.4 + 0.08, 0);
  });
}

/** What no other drawer stands in: openings, where lifts stop, and the wall around the one that is yours. */
function taken(side: 'f' | 'b' | 'l' | 'r', u: number, y: number): boolean {
  if (side === 'l') return Math.abs(u) < 2.4 && STOPS.some((s) => y > s - 1.6 && y < s + 4.9);
  if (side === 'r') return false;
  if (side === 'f' && Math.abs(u) < 2.6 && y < 6.2) return true;
  if (side === 'b' && Math.abs(u) < 3.7 && y > PRIZE - 1.7 && y < PRIZE + 5.5) return true;
  return Math.abs(u) < 2.6 && VENTS.some(([v]) => y > v - 1.6 && y < v + 4.8);
}
/** The colors of people. None comes near the one of `OWN`, and where a drawer is dark, nobody is left to ask whose it was. */
const COLORS = [0x58d8ff, 0x5a8cff, 0x40e0b0, 0x8ae06a, 0xffc060, 0xff8a48, 0xd8f0ff, 0x58d8ff, 0xffe08a] as const;

function shaft(m: Mason): void {
  // A drawer: a steel front with a handle, a number, and a slit of glass with what they took behind it.
  const front = (own: boolean) => (): void => {
    m.use('steel', own ? 0x2a2c30 : 0x50565c, { dirt: 0.2 }).box(-0.95, -1.4, 0, 0.95, 1.4, 0.24, 0.03, 'z');
    m.use('painted', 0x15181b, { dirt: 0.1 }).box(-0.34, -0.5, 0.24, 0.34, 1.06, 0.26, 0, 'z');
    m.light(own ? OWN : 0xffffff, own ? 3 : 2.6, own ? 26 : 4).box(-0.13, -0.36, 0.26, 0.13, 0.92, 0.31, 0, 'z');
    m.use('steel', 0xb0b4b8, { dirt: 0.1 }).box(-0.4, -0.98, 0.3, 0.4, -0.9, 0.36, 0.01).box(-0.4, -0.98, 0.24, -0.34, -0.9, 0.32, 0).box(0.34, -0.98, 0.24, 0.4, -0.9, 0.32, 0);
    m.use('paint', 0xc8c4b8, { dirt: 0.2 }).box(0.48, 0.78, 0.24, 0.84, 1.02, 0.25, 0, 'z');
  };
  m.part('drawer', 260, front(false), () => { m.use('steel', 0x50565c, { dirt: 0.2 }).box(-0.95, -1.4, 0, 0.95, 1.4, 0.24, 0, 'z'); m.light(0xffffff, 2.6, 4).box(-0.13, -0.36, 0.24, 0.13, 0.92, 0.3, 0, 'z'); });
  m.part('yours', 900, front(true), 'same');
  const inner = rect(-12, -7, 12, 7);
  const out: Hole[] = VENTS.map(([y]): Hole => [-1.5, 1.5, y, y + DOOR]);
  m.section('shaft', 500, 3.5, () => {
    m.use('painted', 0x2c3034, { dirt: 0.2 });
    wall(m, 'z', 7, -1, -12, 12, F, TOP, [[-1.5, 1.5, F, F + DOOR], ...out]);
    wall(m, 'z', -7, 1, -12, 12, F, TOP, out);
    for (const s of [-1, 1] as const) wall(m, 'x', s * 12, s > 0 ? -1 : 1, -7, 7, F, TOP);
    m.plate(inner, TOP, [], false);
    m.use('granite', 0x2c2e32, { dirt: 0.15, kind: 'polished' }).plate(inner, F);
    for (const [y, way] of BRIDGES) {
      // The ends stay clear of the drawers where nothing but drawers is there.
      const [x, z] = way === 'x' ? [12, 1.5] : [1.5, 7];
      m.use('checker', 0x5c6268, { dirt: 0.3 }).box(-x, y - 0.3, -z, x, y, z, 0.02);
      m.light(0xd8ecff, 3, 7); for (const s of [-1, 1]) if (way === 'x') m.box(-x, y - 0.38, s * 1.46 - 0.05, x, y - 0.3, s * 1.46 + 0.05, 0); else if (y !== PRIZE) m.box(s * 1.46 - 0.05, y - 0.38, -z, s * 1.46 + 0.05, y - 0.3, z, 0);
    }
    for (const y of STOPS) m.use('steel', 0x6a7074, { dirt: 0.15 }).box(-12, y, -1.9, -11.9, y + 3.4, 1.9, 0, 'x');
    // In front of yours the bridge is wider, and its own lamps are out.
    m.use('checker', 0x4c5258, { dirt: 0.3 }).box(-3.2, PRIZE - 0.3, -7, 3.2, PRIZE, -4, 0.02);
    m.use('painted', 0x15181b, { dirt: 0.1 }).box(-3.4, PRIZE, -7, 3.4, PRIZE + 5, -6.9, 0, 'z');
    m.light(OWN, 2.2, 3).box(-1.25, PRIZE + 0.1, -6.9, -1.2, PRIZE + 3.3, -6.86, 0, 'z').box(1.2, PRIZE + 0.1, -6.9, 1.25, PRIZE + 3.3, -6.86, 0, 'z').box(-1.25, PRIZE + 3.3, -6.9, 1.25, PRIZE + 3.35, -6.86, 0, 'z');
  });
  // From the ground one can't see the drawer itself, but its color on the underside of the bridge.
  m.section('sign', 1e9, 3, () => m.light(OWN, 2.6, 4).box(-3.1, PRIZE - 0.38, -4.16, 3.1, PRIZE - 0.3, -4.08, 0).box(-3.1, PRIZE - 0.38, -6.8, -3.02, PRIZE - 0.3, -4.16, 0).box(3.02, PRIZE - 0.38, -6.8, 3.1, PRIZE - 0.3, -4.16, 0));
  m.copy('yours', 0, PRIZE + 1.6, -6.88);
  m.section('rails', 320, 3, () => {
    const line = (a: readonly [number, number, number], b: readonly [number, number, number]): void => {
      const many = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 2.4));
      m.use('steel', 0x9aa0a4, { dirt: 0.1 }).beam([a[0], a[1] + 1.1, a[2]], [b[0], b[1] + 1.1, b[2]], 0.06, 0.06, 0, 0).beam([a[0], a[1] + 0.58, a[2]], [b[0], b[1] + 0.58, b[2]], 0.03, 0.03, 0, 0);
      for (let i = 0; i <= many; i++) { const [x, y, z] = [0, 1, 2].map((k) => a[k] + ((b[k] - a[k]) * i) / many); m.box(x - 0.03, y, z - 0.03, x + 0.03, y + 1.08, z + 0.03, 0, 'y'); }
    };
    for (const [y, way] of BRIDGES) for (const s of [-1, 1]) {
      const q = s * 1.46;
      if (way === 'x') { if (y === 105.25 && s > 0) line([-11.6, y, q], [9.6, y, q]); else line([-11.6, y, q], [11.6, y, q]); }
      else if (y === PRIZE) { line([q, y, -4], [q, y, s < 0 ? 3.9 : 6.6]); line([q, y, -4], [s * 3.16, y, -4]); line([s * 3.16, y, -4], [s * 3.16, y, -6.8]); }
      else line([q, y, -6.6], [q, y, 6.6]);
    }
    // For those who can't fly: from the third stop of the lift, stairs along the drawers up to where yours is.
    const [a, mid, b] = [105.25, 117.25, PRIZE];
    m.use('checker', 0x5c6268, { dirt: 0.3 }).box(9.6, a - 0.3, 1.5, 12, a, 6.6, 0.02).box(-12, mid - 0.3, 3.9, -9.6, mid, 6.6, 0.02);
    for (let i = 0; i < 48; i++) { const x = 9.6 - (i * 19.2) / 48; m.box(x - 0.45, a + i * 0.25 - 0.02, 5.3, x, a + (i + 1) * 0.25, 6.6, 0); }
    for (let i = 0; i < 20; i++) { const x = -9.6 + (i * 8.1) / 20; m.box(x, mid + i * 0.25 - 0.02, 3.9, x + 0.46, mid + (i + 1) * 0.25, 5.2, 0); }
    line([9.6, a, 5.3], [-9.6, mid, 5.3]); line([-9.6, mid, 3.9], [-1.5, b, 3.9]); line([9.64, a, 1.6], [9.64, a, 5.2]); line([-9.64, mid, 3.94], [-11.9, mid, 3.94]);
    m.light(WARM, 2.2, 3); for (const [x, y] of [[7, 107.9], [0, 111.9], [-7, 115.9]]) m.box(x - 0.4, y + 2.1, 6.55, x + 0.4, y + 2.16, 6.62, 0);
  });
  for (let r = 0; r < 56; r++) {
    const y = F + 1.55 + r * 3.05;
    if (y > TOP - 1.5) break;
    const tint = (i: number): number => { const k = (i * 7919 + r * 104729 + ((i * r) % 13) * 31) % 97; return k < 42 ? 0x14181c : COLORS[k % COLORS.length]; };
    for (let i = 0; i < 11; i++) for (const s of [-1, 1]) if (!taken(s > 0 ? 'f' : 'b', -10 + i * 2, y)) m.copy('drawer', -10 + i * 2, y, s * 7, s > 0 ? 180 : 0, tint(i + (s > 0 ? 20 : 0)));
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) if (!taken(s > 0 ? 'r' : 'l', -5 + i * 2, y)) m.copy('drawer', s * 12, y, -5 + i * 2, s > 0 ? -90 : 90, tint(i + (s > 0 ? 40 : 60)));
  }
}

/** Behind the door: a hall that wants nobody to be afraid, with guards' posts, an office for talks and a room with plants. */
function hall(m: Mason): void {
  const side: Hole = [10.4, 12.4, F, F + 2.5], back = (s: number): Hole => [Math.min(s * 16.6, s * 18.6), Math.max(s * 16.6, s * 18.6), F, F + 2.5];
  m.section('hall', 260, 1.4, () => {
    m.use('marble', 0xc8c0b4, { dirt: 0.06, rough: 1.4 });
    room(m, [-10, 7.6, 10, 16.2], F, HALL, { n: [[-1.5, 1.5, F, F + DOOR]], s: [[-1.5, 1.5, F, F + DOOR]], e: [side], w: [side] });
    m.use('granite', 0x5c544c, { dirt: 0.2 });
    through(m, 'z', [-1.5, 16.2, 1.5, 21.6], F, F + DOOR);
    through(m, 'z', [-1.5, 7, 1.5, 7.6], F, F + DOOR);
    m.use('granite', 0x8c847c, { dirt: 0.1, kind: 'polished' }).plate(rect(-10, 7.6, 10, 16.2), F);
    m.use('paint', 0xe4e0d8, { dirt: 0.05 }).plate(rect(-10, 7.6, 10, 16.2), HALL, [], false);
    // Light falls from long slots, and along the foot of the walls.
    m.light(WARM, 3, 5); for (const z of [9.6, 11.9, 14.2]) m.box(-8.6, HALL - 0.06, z - 0.12, 8.6, HALL - 0.02, z + 0.12, 0, 'Y');
    for (const s of [-1, 1]) m.use('veneer', 0xa07a54, { dirt: 0 }).box(s * 6 - 2.9, F, 7.6, s * 6 + 2.9, F + 3.4, 7.72, 0.01, 'z');
    // A frame of light that one goes through to the shaft, and the counter where names are written down.
    m.use('steel', 0x6a7074, { dirt: 0.1 }).box(-2, F, 8.1, -1.6, F + 3.5, 8.9, 0.03, 'y').box(1.6, F, 8.1, 2, F + 3.5, 8.9, 0.03, 'y').box(-2, F + 3.3, 8.1, 2, F + 3.7, 8.9, 0.03);
    m.light(CYAN, 2.6, 3).box(-1.6, F + 0.2, 8.46, -1.57, F + 3.2, 8.54, 0).box(1.57, F + 0.2, 8.46, 1.6, F + 3.2, 8.54, 0);
    for (const s of [-1, 1]) {
      m.use('veneer', 0x9a744e, { dirt: 0 }).box(s * 6.2 - 1.7, F, 10.5, s * 6.2 + 1.7, F + 1.06, 11.3, 0.03, 'y'); m.use('marble', 0xe8e4dc, { dirt: 0 }).box(s * 6.2 - 1.8, F + 1.06, 10.4, s * 6.2 + 1.8, F + 1.12, 11.4, 0.01);
      m.light(WARM, 2.2, 2).box(s * 6.2 - 1.6, F + 0.06, 11.3, s * 6.2 + 1.6, F + 0.1, 11.33, 0);
      // To the sides: on the right talks, on the left those who watch.
      const [a, b] = [Math.min(s * 10.4, s * 22.2), Math.max(s * 10.4, s * 22.2)];
      m.use('plaster', s > 0 ? 0xd8d2c4 : 0xb4b8ba, { dirt: 0.08 });
      room(m, [a, 8, b, 16.2], F, LOW, { n: [back(s)], [s > 0 ? 'w' : 'e']: [side] });
      m.use('steel', 0x6a7074, { dirt: 0.1 }); through(m, 'x', [Math.min(s * 10, s * 10.4), 10.4, Math.max(s * 10, s * 10.4), 12.4], F, F + 2.5);
      m.use(s > 0 ? 'carpet' : 'terrazzo', s > 0 ? 0x6a7468 : 0xa8a8a4, { dirt: 0.1 }).plate(rect(a, 8, b, 16.2), F); m.use('paint', 0xe4e0d8, { dirt: 0.05 }).plate(rect(a, 8, b, 16.2), LOW, [], false);
      m.light(s > 0 ? WARM : DAY, 3, 7).box(s * 16.3 - 2.4, LOW - 0.05, 11.9, s * 16.3 + 2.4, LOW - 0.02, 12.2, 0, 'Y');
      // And further on, a broad room on either side of the shaft.
      const [c, d] = [Math.min(s * 12.6, s * 22.2), Math.max(s * 12.6, s * 22.2)];
      m.use('plaster', s > 0 ? 0xc8ccd0 : 0xdcd4c0, { dirt: 0.08 });
      room(m, [c, -7.2, d, 7.6], F, LOW, { n: [back(s)], s: [back(s)] });
      m.use('steel', 0x6a7074, { dirt: 0.1 }); for (const z of [7.6, -7.6]) through(m, 'z', [back(s)[0], z, back(s)[1], z + 0.4], F, F + 2.5);
      m.use(s > 0 ? 'terrazzo' : 'parquet', s > 0 ? 0xc4c4c0 : 0xc8a070, { dirt: 0.08 }).plate(rect(c, -7.2, d, 7.6), F); m.use('paint', 0xe8e4dc, { dirt: 0.05 }).plate(rect(c, -7.2, d, 7.6), LOW, [], false);
    }
    // A sky of lamps over the plants, since none of them has seen the real one for a while.
    m.light(0xcfe6ff, 2.4, 3.4).box(-20.6, LOW - 0.06, -5, -14.2, LOW - 0.02, 5, 0, 'Y');
    m.light(DAY, 3, 6); for (const z of [-4, 0, 4]) m.box(14, LOW - 0.05, z - 0.1, 21, LOW - 0.02, z + 0.1, 0, 'Y');
    // Where somebody sits and shows what they can do: one chair, and glass from floor to ceiling before it.
    for (const z of [-2.4, 2.4]) m.pane([19, F, z], [14.4, F, z], [14.4, LOW, z], [19, LOW, z]);
    m.use('painted', 0x2c3034).box(18.9, F, -2.5, 19.05, LOW, -2.3, 0).box(18.9, F, 2.3, 19.05, LOW, 2.5, 0);
    chair(m, 16, 0, 90);
    for (const z of [11, 13.4]) chair(m, 17.8, z, z < 12 ? 0 : 180);
    m.use('veneer', 0xa07a54, { dirt: 0 }).box(16.6, F + 0.7, 11.75, 19, F + 0.75, 12.65, 0.01).box(16.7, F, 11.9, 16.8, F + 0.7, 12.5, 0).box(18.8, F, 11.9, 18.9, F + 0.7, 12.5, 0);
  });
  letters(m, '平穏庁', 0.95, 0, F + 5.9, 7.64, 0, { color: 0xfff2dc, glow: 2.4, deep: 0.08 });
  letters(m, 'OFFICE OF PUBLIC CALM', 0.42, 0, F + 4.95, 7.64, 0, { color: 0xfff2dc, glow: 2.2, deep: 0.05 });
  for (const x of [-7.4, -4.6, 4.6, 7.4]) m.copy('lift', x, F, 7.73);
  for (const s of [-1, 1]) { m.copy('pot', s * 9.2, F, 15.3, 40 * s, 0x5c7438); m.copy('bench', s * 6, F, 15.4, 180); m.copy('desk', -17 + s * 2.4, F, 13.4, 180, 0xb0b4b8); }
  for (let i = 0; i < 9; i++) m.copy('pot', -20.9 + (i % 3) * 0.9, F, -5.6 + i * 1.35, i * 70, [0x4a6a34, 0x5c7438, 0x6a7c3c][i % 3], [1.2, 1.1 + (i % 4) * 0.15, 1.2]);
  for (const z of [-3, 1]) m.copy('bench', -14.6, F, z, 90);
  m.copy('pot', 21.3, F, 15.2, 10, 0x5c7438);
}

/** Eleven rooms with glass to the corridor. All have been slept in, or are made for tonight. */
function ward(m: Mason): void {
  const many = 11, wide = 44.4 / many, end = -11, glass = F + 2.4;
  const way = (s: number): Hole => [Math.min(s * 16.6, s * 18.6), Math.max(s * 16.6, s * 18.6), F, F + 2.5];
  m.part('bed', 90, () => {
    m.use('veneer', 0xb08a60, { dirt: 0 }).box(-0.55, 0.16, -1.05, 0.55, 0.34, 1.05, 0.02).box(-0.55, 0, -1.1, 0.55, 0.95, -1.03, 0.02);
    for (const x of [-0.48, 0.48]) for (const z of [-0.98, 0.98]) m.box(x - 0.04, 0, z - 0.04, x + 0.04, 0.18, z + 0.04, 0);
    m.use('cloth', 0xf0ece4, { dirt: 0 }).box(-0.5, 0.34, -1, 0.5, 0.56, 1, 0.05).box(-0.34, 0.56, -0.92, 0.34, 0.68, -0.52, 0.055);
    m.use('cloth', 0xffffff, { dirt: 0 }).box(-0.53, 0.4, -0.34, 0.53, 0.6, 1.02, 0.045);
  }, 'same');
  m.part('vase', 50, () => {
    m.use('veneer', 0xb08a60, { dirt: 0 }).box(-0.24, 0, -0.2, 0.24, 0.52, 0.2, 0.015);
    m.use('paint', 0xe8eef0, { dirt: 0, rough: 0.4 }).lathe([[0.02, 0.52], [0.05, 0.53], [0.06, 0.62], [0.03, 0.72], [0.035, 0.74]], -0.06, 0, 0, 10);
    for (let i = 0; i < 6; i++) { const a = i * 1.05, r = 0.07 + (i % 2) * 0.03, h = 0.9 + (i % 3) * 0.05; m.use('paint', 0x4a6a34, { dirt: 0 }).tube([[-0.06, 0.73, 0], [-0.06 + Math.sin(a) * r, h, Math.cos(a) * r]], 0.005, 4); m.use('paint', 0xffffff, { dirt: 0 }).lathe([[0, -0.03], [0.045, 0.01], [0.03, 0.035], [0, 0.02]], -0.06 + Math.sin(a) * r, h, Math.cos(a) * r, 7); }
  });
  // A lamp made like a window, with a sill and curtains. Its light is that of a morning.
  m.part('morning', 160, () => {
    m.use('paint', 0xf0ece4, { dirt: 0 }).box(-0.86, -0.66, 0, 0.86, -0.58, 0.16, 0.01).box(-0.8, 0.56, 0, 0.8, 0.62, 0.06, 0).box(-0.8, -0.6, 0, -0.74, 0.6, 0.06, 0).box(0.74, -0.6, 0, 0.8, 0.6, 0.06, 0).box(-0.02, -0.58, 0.02, 0.02, 0.58, 0.05, 0).box(-0.74, -0.02, 0.02, 0.74, 0.02, 0.05, 0);
    m.light(0xffe6bc, 2.6, 5).quad([-0.74, -0.58, 0.015], [0.74, -0.58, 0.015], [0.74, 0.58, 0.015], [-0.74, 0.58, 0.015]);
    for (const s of [-1, 1]) m.use('cloth', 0xffffff, { dirt: 0 }).sheet(10, 3, (u, v) => [s * (0.72 + u * 0.42), 0.72 - v * 1.5, 0.11 + Math.sin(u * 22) * 0.035], true);
  }, 'same');
  m.section('ward', 200, 1.2, () => {
    m.use('plaster', 0xe0d8c8, { dirt: 0.06 });
    room(m, [-22.2, -16.2, 22.2, -7.6], F, LOW, { s: [way(-1), way(1)] });
    m.use('terrazzo', 0xc4bcb0, { dirt: 0.08 }).plate(rect(-22.2, end, 22.2, -7.6), F);
    m.use('parquet', 0xc8a070, { dirt: 0.05 }).plate(rect(-22.2, -16.2, 22.2, end), F);
    m.use('paint', 0xece8e0, { dirt: 0.04 }).plate(rect(-22.2, -16.2, 22.2, -7.6), LOW, [], false);
    m.light(WARM, 2.6, 5).box(-21, LOW - 0.05, -9.4, 21, LOW - 0.02, -9.2, 0, 'Y');
    // The long wall across from the rooms: wood as high as a hand, and a rail to hold on to.
    for (const [a, b] of [[-16.5, 16.5], [-22.2, -18.7], [18.7, 22.2]]) m.use('veneer', 0xa88058, { dirt: 0 }).box(a, F, -7.68, b, F + 1.02, -7.6, 0, 'yZ').tube([[a + 0.1, F + 0.9, -7.78], [b - 0.1, F + 0.9, -7.78]], 0.025, 8);
    for (let i = 0; i <= many; i++) { const x = -22.2 + i * wide; if (i && i < many) m.use('plaster', 0xe0d8c8, { dirt: 0.06 }).box(x - 0.08, F, -16.2, x + 0.08, LOW, end, 0, 'yYz'); }
    m.use('veneer', 0xa88058, { dirt: 0 }).box(-22.2, glass, end - 0.08, 22.2, LOW, end + 0.08, 0, 'Y');
    for (let i = 0; i < many; i++) {
      const x = -22.2 + i * wide;
      // The way in is at the left, and glass beside it.
      m.use('veneer', 0xa88058, { dirt: 0 }).box(x + 1.62, F, end - 0.05, x + 1.7, glass, end + 0.05, 0, 'yY').box(x + 0.08, F, end - 0.05, x + 0.2, glass, end + 0.05, 0, 'yY');
      m.pane([x + 1.7, F + 0.02, end], [x + wide - 0.08, F + 0.02, end], [x + wide - 0.08, glass, end], [x + 1.7, glass, end]);
      m.light(0xffe2b8, 2.2, 5).box(x + 1.4, LOW - 0.05, -13.9, x + 2.6, LOW - 0.02, -13.3, 0, 'Y');
    }
  });
  for (const x of [-9, 0, 9]) m.copy('bench', x, F, -8.15, 180);
  const covers = [0x7c98b0, 0xb0907c, 0x8aa88c, 0xc0a870, 0x9c88a8, 0x88a8a8], petals = [0xffffff, 0xffe08a, 0xffb0a0, 0xc8d8ff];
  for (let i = 0; i < many; i++) {
    const x = -22.2 + i * wide;
    m.copy('bed', x + 3.2, F, -15, 0, covers[(i * 5) % 6]);
    m.copy('vase', x + 2.25, F, -15.85, 0, petals[(i * 3) % 4]);
    m.copy('morning', x + 1.25, F + 1.75, -16.19, 0, covers[(i * 5 + 2) % 6]);
    letters(m, `${i + 1}`.padStart(2, '0'), 0.3, x + 0.91, glass + 0.42, end + 0.09, 0, { color: 0xfff2dc, glow: 1.8, deep: 0.02 });
    m.section('ward', 200, 1.2, () => chair(m, x + 0.9, -14.6, 120));
  }
}

function top(m: Mason): void {
  m.section('top', 1e9, 3, () => {
    m.use('granite', 0x5c5048, { dirt: 0.4 }).box(-HX - 0.4, TOP, -HZ - 0.4, HX + 0.4, TOP + 1.2, HZ + 0.4, 0.05, 'y');
    m.use('painted', 0x4c5054, { dirt: 0.5 }).box(-15, TOP + 1, -9, -3, TOP + 7, 6, 0.05).box(5, TOP + 1, -10, 17, TOP + 5.4, 2, 0.05);
    for (const [x, z, h] of [[-16, 8, 15], [-9, -4, 22], [14, 9, 12], [10, -6, 9]]) { m.use('steel', 0xb0b4b8, { dirt: 0.2 }).tube([[x, TOP, z], [x, TOP + h, z]], 0.16, 6); for (let k = 1; k < 4; k++) m.beam([x - 1.2, TOP + h * 0.25 * k + 2, z], [x + 1.2, TOP + h * 0.25 * k + 2, z], 0.06, 0.06); m.copy('red', x, TOP + h + 0.3, z); }
    for (const [x, z, a] of [[2, 11, 20], [-4, 12, -30]]) m.put(x, TOP + 3.6, z, a, () => m.use('paint', 0xd8dade, { dirt: 0.2 }).sheet(24, 6, (s, t) => { const q = s * 6.283, r = 2.2 * t; return [Math.sin(q) * r, Math.cos(q) * r, r * r * 0.2]; }, true, 0.05), -35);
    for (const [x, z] of [[-HX, -HZ], [HX, -HZ], [-HX, HZ], [HX, HZ]]) m.copy('red', x, TOP + 1.6, z);
  });
  letters(m, '平穏庁', 7.6, 0, 116, HZ + 3.05, 0, { color: 0xe8f6ff, down: true, glow: 1.6, power: 1.5 });
}

function foot(m: Mason): void {
  const lot: P2[] = rect(-38, -33, 38, 33);
  m.section('ground', 1e9, 3, () => {
    m.use('granite', 0x6a625c, { dirt: 0.5, kind: 'wet' }).plate(lot, 0, [rect(-HX, -HZ, HX, HZ)]);
    for (let k = 0; k < 4; k++) m.use('concrete', 0x78746f, { dirt: 0.4 }).slab(rect(-28 + k * 1.1, -22 + k * 1.1, 28 - k * 1.1, 30 - k * 1.1), k * 0.32, (k + 1) * 0.32, [rect(-HX + 0.1, -HZ + 0.1, HX - 0.1, HZ - 0.1)], false, 'y');
    // The door for people is small. Over it stands another one, four times as high, which has never been opened.
    const H = F + DOOR;
    for (const s of [-1, 1]) m.use('granite', 0x4c443e, { dirt: 0.3 }).box(Math.min(s * 1.5, s * 5.2), F, HZ + 2.9, Math.max(s * 1.5, s * 5.2), H, HZ + 4.6, 0.03, 'yY');
    m.box(-5.2, H, HZ + 2.9, 5.2, 15.4, HZ + 4.6, 0.06);
    m.use('steel', 0x70767c, { dirt: 0.25 }).box(-3.4, H + 0.5, HZ + 4.5, -0.05, 13, HZ + 4.75, 0.04).box(0.05, H + 0.5, HZ + 4.5, 3.4, 13, HZ + 4.75, 0.04);
    m.light(CYAN, 3.4, 4).box(-3.7, F, HZ + 4.58, -3.5, 13.3, HZ + 4.72, 0).box(3.5, F, HZ + 4.58, 3.7, 13.3, HZ + 4.72, 0).box(-3.7, 13.1, HZ + 4.58, 3.7, 13.3, HZ + 4.72, 0);
    m.light(WARM, 3, 8).box(-1.3, H - 0.05, 18, 1.3, H - 0.02, 18.2, 0, 'Y').box(-1.3, H - 0.05, 20.2, 1.3, H - 0.02, 20.4, 0, 'Y');
    // Blocks that keep cars away, and lamps in the ground that wash the walls.
    for (let i = 0; i < 12; i++) m.use('concrete', 0x8a8680, { dirt: 0.5 }).box(-33 + i * 5.8, 0, 31.1, -30.6 + i * 5.8, 0.9, 32.3, 0.06, 'y');
    for (const s of [-1, 1]) for (const x of [-20, -7.2, 7.2, 20]) m.flood(x, 1.5, s * 23.5, [0, 1, -s * 0.22], 0xf0ecff, 440, 0.7);
    for (const s of [-1, 1]) for (const z of [-9, 9]) m.flood(s * 29, 0.6, z, [-s * 0.2, 1, 0], 0xf0ecff, 380, 0.7);
  });
  letters(m, '平穏庁', 1.5, -0.1, 14.3, HZ + 4.65, 0, { color: 0xff5048, glow: 3 });
}
