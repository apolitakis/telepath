import { dice, rect, type Mason, type P2, type P3 } from '../mason.ts';
import { hasBench, hasCar, hasDesk, hasPot, hasTree, hasTube, hasTuft, rail } from '../things.ts';

/** After the HSBC Building in Hong Kong: floors that hang from eight masts like coats, and a hall with no ground floor but the city's own. */
const MAST = 17, EDGE = 27, ROWS = [-27, -9, 9, 27];
/** Where the trusses are, and how high each of the three slabs goes: back, middle, front. */
const TRUSS = [64, 96, 128, 160], DEEP = 8;
const TOPS = [144, 176, 112];
const HALL = 16, FLOOR = 4;
const RED = 0xff2a3a;

export function build(m: Mason): void {
  m.pen.dirt = 0.25;
  hasTree(m, 'tree', 8, 31, 0.18, 3600, 80);
  hasTuft(m, 'grass', 0.42, 0.5, 90, 3);
  hasBench(m, 'bench', 2.4, 0xfff0dc);
  hasDesk(m, 'desk');
  hasPot(m, 'pot', 4, 1.7);
  hasTube(m, 'tube', 3, 0xfff1de, 7, 4.5);
  hasCar(m, 'car', 0xffe8d0);
  ground(m);
  masts(m);
  trusses(m);
  fronts(m);
  hall(m);
  sides(m);
  roof(m);
}
/** The highest point of a mast row: that of the taller slab beside it. */
const topOf = (row: number): number => Math.max(row > 0 ? TOPS[row - 1] : 0, row < 3 ? TOPS[row] : 0);

/** Each mast is four tubes, thick at the foot and thin at the head, tied together at every floor. */
function masts(m: Mason): void {
  m.section('masts', 1e9, 2, () => {
    ROWS.forEach((z, row) => {
      for (const x of [-MAST, MAST]) {
        const top = topOf(row) + 5;
        const R = 1.9;
        m.use('metal', 0x8b959b, { dirt: 0.28 });
        for (const dx of [-R, R]) for (const dz of [-R, R]) {
          m.tube([[x + dx, 0, z + dz], [x + dx, top, z + dz]], (t) => 0.62 - t * 0.24, 20, 0, true);
          m.lathe([[0.9, 0], [0.9, 0.5], [0.72, 0.6], [0.62, 0.6]], x + dx, 0, z + dz, 24);
        }
        for (let y = HALL; y < top; y += FLOOR) for (const s of [-R, R]) {
          m.use('metal', 0x7d878d, { dirt: 0.28 });
          m.box(x - R, y - 0.5, z + s - 0.22, x + R, y + 0.2, z + s + 0.22, 0.03, 'xX').box(x + s - 0.22, y - 0.5, z - R, x + s + 0.22, y + 0.2, z + R, 0.03, 'zZ');
        }
        // A line of light in the middle of each, red where the last trains of money went.
        m.light(row % 2 ? RED : 0xfff0e0, row % 2 ? 2.6 : 2.2, 3);
        for (let y = 2; y < top - 3; y += FLOOR * 2) m.box(x - 0.06, y, z - 0.06, x + 0.06, y + FLOOR * 2 - 1.2, z + 0.06, 0);
      }
    });
  });
}

/** Two floors high, five times: from the mast's head out and down to the edge, and in and down to the middle. */
function trusses(m: Mason): void {
  m.section('trusses', 1e9, 2, () => {
    ROWS.forEach((z, row) => {
      for (const y of TRUSS) {
        if (y > topOf(row) - 4) continue;
        for (const dz of [-1.9, 1.9]) {
          const q = z + dz;
          m.use('metal', 0x9ba5ab, { dirt: 0.25 });
          for (const s of [-1, 1]) {
            m.beam([s * (MAST + 1.5), y + DEEP - 0.6, q], [s * EDGE, y + 0.5, q], 0.5, 0.95).beam([s * (MAST - 1.5), y + DEEP - 0.6, q], [s * 0.6, y + 0.5, q], 0.5, 0.95);
            // Round joints where the forces meet.
            for (const [jx, jy, r] of [[s * EDGE, y + 0.3, 0.75], [s * (MAST + 1.9), y + DEEP - 0.5, 0.85], [s * (MAST - 1.9), y + DEEP - 0.5, 0.85]]) m.put(jx, jy, q, 0, () => m.lathe([[0.01, -0.36], [r, -0.36], [r + 0.04, -0.3], [r + 0.04, 0.3], [r, 0.36], [0.01, 0.36]], 0, 0, 0, 24), 90);
          }
          const out = dz > 0 ? 1 : -1;
          if (row === 0 ? dz < 0 : row === 3 ? dz > 0 : TOPS[row - 1] !== TOPS[row] && y >= Math.min(TOPS[row - 1], TOPS[row]) && (TOPS[row] > TOPS[row - 1] ? dz < 0 : dz > 0)) {
            m.light(0xfff1e0, 3.2, 3);
            for (const s of [-1, 1]) m.beam([s * (MAST + 1.9), y + DEEP - 0.8, q + out * 0.5], [s * (EDGE - 0.6), y + 0.9, q + out * 0.5], 0.12, 0.12, 0, 0).beam([s * (MAST - 1.9), y + DEEP - 0.8, q + out * 0.5], [s * 1, y + 0.7, q + out * 0.5], 0.12, 0.12, 0, 0);
            m.light(RED, 2.6, 2).box(-EDGE, y - 0.1, q + out * 0.27 - 0.02, EDGE, y + 0.02, q + out * 0.27 + 0.02, 0);
          }
          m.use('metal', 0x9ba5ab, { dirt: 0.25 });
          m.put(0, y + 0.3, q, 0, () => m.lathe([[0.01, -0.36], [0.8, -0.36], [0.84, -0.3], [0.84, 0.3], [0.8, 0.36], [0.01, 0.36]], 0, 0, 0, 24), 90);
          m.box(-EDGE, y - 0.35, q - 0.25, EDGE, y + 0.35, q + 0.25, 0.03);
          // What hangs from it: one rod at each end and one in the middle.
          const low = y === TRUSS[0] ? HALL : y - 32 + DEEP;
          for (const x of [-EDGE, 0, EDGE]) m.tube([[x, y, q], [x, low, q]], 0.19, 12, 0, false);
        }
        // Light from within the truss, so that it's read from across the city.
        for (const s of [-1, 1]) if ((s > 0 ? row < 3 && TOPS[row] : row > 0 && TOPS[row - 1]) && y < (s > 0 ? TOPS[row] : TOPS[row - 1])) for (const x of [-12, 12]) m.flood(x, y + 0.4, z + s * 3.2, [0, 0.9, -s], 0xffe6c8, 130, 0.5);
      }
    });
  });
}

/** Glass on hung floors, from the hall's roof up. Fins and sun blades are real from close by. */
function fronts(m: Mason): void {
  m.part('frame', 140, () => {
    m.use('metal', 0x6c757b, { dirt: 0.25 });
    for (const x of [0, 1.5, 3, 4.5]) m.box(x - 0.035, 0, 0, x + 0.035, 4, x % 3 ? 0.1 : 0.2, 0.006, 'zyY');
    m.box(0, 3.3, 0, 6, 3.36, 0.09, 0.005, 'zxX');
    // A walkway outside for those who clean, and its grate.
    m.use('steel', 0x8e979d, { dirt: 0.35 }).box(0, -0.28, 0, 6, 0.02, 0.14, 0.012, 'zxX').box(0, -0.12, 0.72, 6, 0.02, 0.8, 0.01, 'xX');
    for (let i = 0; i < 6; i++) m.box(0, -0.04, 0.17 + i * 0.09, 6, 0, 0.2 + i * 0.09, 0, 'xXyz');
    for (const x of [0.02, 3]) m.box(x - 0.03, -0.24, 0.1, x + 0.03, -0.05, 0.78, 0.005);
  });
  TOPS.forEach((top, slab) => {
    const [z0, z1] = [ROWS[slab] , ROWS[slab + 1]];
    for (let y = HALL; y < top; y += FLOOR) {
      const inTruss = TRUSS.some((t) => y >= t && y < t + DEEP);
      const open = y < TRUSS[0];
      for (const [side, z] of [[1, z1], [-1, z0]] as const) {
        // Where a taller or equal slab stands behind, there is no front.
        const other = slab + side;
        if (other >= 0 && other <= 2 && TOPS[other] > y) continue;
        const face = z + side * (inTruss ? -1.2 : 2.6);
        m.put(0, y, face, side > 0 ? 0 : 180, () => {
          const [a, b] = [-EDGE, EDGE];
          if (open) { for (let x = a; x < b; x += 3) m.pane([x, 0.05, 0], [x + 3, 0.05, 0], [x + 3, 3.7, 0], [x, 3.7, 0]); }
          else m.glass([a, 0, 0], [b, 0, 0], [b, 4, 0], [a, 4, 0], { bay: 1.5, floor: 4, kind: 0, seed: 200 + slab * 9 + side, awake: inTruss ? 0.9 : 0.5, far: 1, wall: 0x3a4348, post: 0.06, slab: 0.08, deep: 9 }, 0, y / 4);
          for (let x = a; x < b; x += 6) m.copy('frame', x, 0, 0);
        });
      }
      for (const s of [-1, 1]) m.put(s * EDGE, y, 0, s * 90, () => {
        const [a, b] = s > 0 ? [-z1, -z0] : [z0, z1];
        if (open) for (let x = a; x < b - 0.1; x += 3) m.pane([x, 0.05, 0], [x + 3, 0.05, 0], [x + 3, 3.7, 0], [x, 3.7, 0]);
        else m.glass([a, 0, 0], [b, 0, 0], [b, 4, 0], [a, 4, 0], { bay: 1.5, floor: 4, kind: 0, seed: 260 + slab * 9 + s, awake: 0.45, far: 1, wall: 0x3a4348, post: 0.06, slab: 0.08, deep: 9 }, 0, y / 4);
        for (let x = a; x < b - 1; x += 6) m.copy('frame', x, 0, 0);
      });
    }
    m.section('slabs', 1e9, 3, () => {
      m.use('concrete', 0x8c8e8e, { dirt: 0.3 }).plate(rect(-EDGE, z0 - (slab ? 0 : 2.6), EDGE, z1 + (slab === 2 ? 2.6 : 0)), top);
      // Two floors in the truss are open decks between the glass and the steel.
      for (const t of TRUSS) if (t < top) for (const [side, z] of [[1, z1], [-1, z0]] as const) {
        if (slab + side >= 0 && slab + side <= 2 && TOPS[slab + side] > t) continue;
        m.use('metal', 0x59626a, { dirt: 0.3 }).box(-EDGE, t - 0.3, z + side * 2.6, EDGE, t, z - side * 1.4, 0.02).box(-EDGE, t + DEEP - 0.3, z + side * 2.6, EDGE, t + DEEP, z - side * 1.4, 0.02);
        m.light(0xffe2c0, 3, 9).box(-EDGE + 1, t + DEEP - 0.36, z - side * 0.95, EDGE - 1, t + DEEP - 0.3, z - side * 0.8, 0, 'Y');
      }
    });
  });
}

/** The hall: galleries around a well eleven floors high, lit by a mirror at the top, over a belly of glass. */
function hall(m: Mason): void {
  const rnd = dice(18);
  const well = rect(-10.5, -19, 10.5, 19);
  const [zs, ze] = [-29, 29];
  m.section('hall', 260, 0.9, () => {
    for (let f = 0; f < 12; f++) {
      const y = HALL + f * FLOOR;
      const out = rect(-EDGE + 0.15, zs, EDGE - 0.15, ze);
      if (!f) m.use('granite', 0x8e8a84, { kind: 'polished', dirt: 0, rough: 0.8 }).plate(out, y, [well]);
      else m.use('carpet', 0x4c5660, { dirt: 0 }).plate(out, y, [well]);
      // Ceiling tiles of steel, with the next floor's edge in white.
      m.use('paint', 0xb8bcbe, { dirt: 0, rough: 1.1 }).plate(out, y + 3.55, f === 11 ? [] : [well], false);
      m.use('painted', 0x50565a, { dirt: 0 });
      for (let x = 12; x < 26; x += 1.5) for (const s of [-1, 1]) m.box(s * x - 0.012, y + 3.54, zs, s * x + 0.012, y + 3.55, ze, 0, 'zZy');
      for (let z = -28.5; z < 29; z += 1.5) for (const s of [-1, 1]) m.box(Math.min(s * 10.6, s * 26.8), y + 3.54, z - 0.012, Math.max(s * 10.6, s * 26.8), y + 3.55, z + 0.012, 0, 'xXy');
      if (f < 11) {
        m.use('metal', 0xaab2b7, { dirt: 0.05 }).wall(well, y + 3.5, y + 4.02, true);
        m.light(0xfff2e0, 3, 1).box(-10.48, y + 3.52, -19, -10.44, y + 3.57, 19, 0).box(10.44, y + 3.52, -19, 10.48, y + 3.57, 19, 0);
      }
    }
  });
  for (let f = 1; f < 12; f++) rail(m, well.map(([x, z]): P2 => [x * 1.02, z * 1.01]), HALL + f * FLOOR, true, 0, 1.1);
  rail(m, [[-10.7, 19.2], [-10.7, -19.2], [10.7, -19.2], [10.7, 19.2]], HALL, false, 0, 1.1);
  for (let f = 0; f < 12; f++) {
    const y = HALL + f * FLOOR;
    for (const s of [-1, 1]) {
      for (let z = -24; z <= 24; z += 3.9) { m.copy('tube', s * 13.5, y + 3.55, z, 0).copy('tube', s * 19.5, y + 3.55, z, 0); if (f < 6) m.copy('tube', s * 24.6, y + 3.55, z, 90); }
      // Rows of desks back to back, and a few where nobody works any more.
      for (let z = -24; z <= 23; z += 4.6) for (const x of [14.6, 21.8]) for (const t of [0, 1]) {
        if (rnd() < 0.14 || Math.abs(x - MAST) < 2.6 && ROWS.some((r) => Math.abs(r - z) < 3)) continue;
        m.copy('desk', s * x, y, z + (t ? 0.42 : -0.42), t ? 180 : 0);
      }
      for (const z of [-25.5, -12, 2, 15.5, 26]) if (rnd() < 0.8) m.copy('pot', s * 11.7, y, z, rnd() * 360, [0x4c7040, 0x3c6444, 0x66803c][Math.floor(rnd() * 3)]);
    }
  }
  m.section('hall', 260, 0.7, () => {
    // Counters of the bank, black stone with a lit glass front.
    for (const s of [-1, 1]) {
      m.use('granite', 0x1b1c1e, { dirt: 0 }).box(s * 12.5, HALL, -15, s * 13.2, HALL + 1.05, 15, 0.02);
      m.light(0xffe0b8, 2.2, 3).box(s * 12.49, HALL + 0.12, -14.8, s * 12.47, HALL + 0.2, 14.8, 0);
      m.sign('hung-desk', s * 12.4, HALL + 2.9, 0, s > 0 ? -90 : 90, 3);
      m.use('steel', 0x50555a).box(s * 12.42, HALL + 3.2, -0.9, s * 12.46, HALL + 3.55, -0.86, 0).box(s * 12.42, HALL + 3.2, 0.86, s * 12.46, HALL + 3.55, 0.9, 0);
    }
    // At the top of the well: a shell of mirrors, and the lamps that shine into it.
    const y = HALL + 11 * FLOOR;
    for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) {
      const at = (u: number, v: number): P3 => [(-10 + (20 * v)), y + 3.4 - 2.6 * Math.sin((u * Math.PI) / 2) ** 2 * (1 - 0.35 * Math.sin(v * Math.PI)), -18.5 + 37 * u];
      const [u0, u1, v0, v1] = [(i + 0.03) / 12, (i + 0.97) / 12, (j + 0.02) / 7, (j + 0.98) / 7];
      m.use('steel', 0xe2e6e8, { dirt: 0, rough: 0.35 }).quad(at(u0, v0), at(u0, v1), at(u1, v1), at(u1, v0)).quad(at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1));
    }
    m.light(0xfff4e4, 9, 9);
    for (const x of [-9.9, 9.9]) for (let z = -16; z <= 16; z += 4) m.box(x - 0.1, y + 0.2, z - 1.4, x + 0.1, y + 0.32, z + 1.4, 0);
    // Banners down the well, in two languages.
    for (const [x, z, t] of [[0, -18.6, 0], [0, 18.6, 180]]) m.sign('hung-bank', x, HALL + 30, z, t, 2.9, 2.6);
  });
  // The belly: panes that sag like cloth between the edges of the well.
  m.section('belly', 300, 0.8, () => {
    const sag = (u: number, v: number): P3 => [-10.5 + 21 * u, HALL - 0.6 - 3.4 * Math.sin(u * Math.PI) ** 0.9 * (0.55 + 0.45 * Math.sin(v * Math.PI)), -19 + 38 * v];
    const [nu, nv] = [12, 18];
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const open = (a: number, b: number): boolean => (a >= 0 && a < 3 && b > 10 && b < 15) || (a > 8 && a < nu && b > 1 && b < 6);
      const hole = open(i, j);
      const q = [sag(i / nu, j / nv), sag((i + 1) / nu, j / nv), sag((i + 1) / nu, (j + 1) / nv), sag(i / nu, (j + 1) / nv)];
      if (!hole) m.pane(q[0], q[1], q[2], q[3]);
      m.use('steel', 0xa2abb0, { dirt: 0.12 });
      if (!hole || !open(i, j - 1)) m.beam(q[0], q[1], 0.07, 0.14, 0, 0);
      if (!hole || !open(i - 1, j)) m.beam(q[0], q[3], 0.05, 0.1, 0, 0);
    }
    // The underside of the floor around it, for those who stand in the square.
    m.use('metal', 0x9aa3a8, { dirt: 0.15 }).plate(rect(-EDGE, zs, EDGE, ze), HALL - 0.6, [well], false);
    m.use('steel', 0x6d767c, { dirt: 0.15 });
    for (let x = -24; x <= 24; x += 3) if (Math.abs(x) > 10.6) m.box(x - 0.03, HALL - 0.66, zs, x + 0.03, HALL - 0.6, ze, 0, 'Y');
    for (let z = -27; z <= 27; z += 3) for (const s of [-1, 1]) m.box(s * 10.6, HALL - 0.66, z - 0.03, s * EDGE, HALL - 0.6, z + 0.03, 0, 'Y');
    m.light(0xfff0dc, 8, 11);
    for (const s of [-1, 1]) for (const x of [13.5, 19.5, 25.5]) for (let z = -25.5; z <= 25.5; z += 6) m.quad([s * x - 0.5, HALL - 0.67, z - 0.09], [s * x + 0.5, HALL - 0.67, z - 0.09], [s * x + 0.5, HALL - 0.67, z + 0.09], [s * x - 0.5, HALL - 0.67, z + 0.09]);
    m.use('steel', 0x8e979c, { dirt: 0.2 }).wall(rect(-EDGE, zs, EDGE, ze), HALL - 0.6, HALL + 0.05);
    m.light(RED, 2.6, 2).wall(rect(-EDGE - 0.02, zs - 0.02, EDGE + 0.02, ze + 0.02), HALL - 0.35, HALL - 0.22);
  });
  // Two escalators through the belly, past the masts, at a slant, as the spirits of the place asked.
  for (const [s, z] of [[-1, 5.6], [1, -12.9]]) m.put(0, 0, z, 0, () => moving(m, s));
}
/** An escalator from the square up to the hall, 16 meters at once. */
function moving(m: Mason, s: number): void {
  const end: P3 = [s * 6.6, HALL, 0];
  const foot: P3 = [s * (6.6 + HALL / 0.577 - 15), 0, 0];
  const [x0, x1] = [foot[0], end[0]];
  const long = Math.hypot(x1 - x0, HALL), ux = (x1 - x0) / long, uy = HALL / long;
  const at = (t: number, u: number, h: number): P3 => [x0 + ux * t - uy * h * Math.sign(ux), uy * t + Math.abs(ux) * h, u];
  m.section('moving', 200, 0.9, () => {
    for (const u of [-0.75, 0.75]) {
      m.use('steel', 0xb8bec2, { dirt: 0.06 });
      m.beam(at(0, u, -0.35), at(long, u, -0.35), 0.12, 0.95);
      m.pane(at(0, u, 0.15), at(long, u, 0.15), at(long, u, 0.95), at(0, u, 0.95));
      m.use('leather', 0x141416, { dirt: 0, rough: 0.7 }).tube([at(0.1, u, 0.3), at(-0.35, u, 0.65), at(0, u, 1), at(long, u, 1), at(long + 0.35, u, 0.65), at(long - 0.1, u, 0.3)], 0.045, 8, 0.25);
      m.light(0xfff0e0, 3.4, 5).tube([at(0.2, u, 0.93), at(long - 0.2, u, 0.93)], 0.014, 5);
    }
    m.use('steel', 0x6f787e, { dirt: 0.12 });
    m.quad(at(0, 0.8, -0.85), at(long, 0.8, -0.85), at(long, -0.8, -0.85), at(0, -0.8, -0.85), true);
    m.light(RED, 2.4, 2).beam(at(0.4, 0.82, -0.6), at(long - 0.4, 0.82, -0.6), 0.03, 0.05, 0, 0).beam(at(0.4, -0.82, -0.6), at(long - 0.4, -0.82, -0.6), 0.03, 0.05, 0, 0);
  });
  if (!m.parts.has('step')) m.part('step', 60, () => {
    m.use('tread', 0x8c9094, { dirt: 0.1 }).box(-0.005, -0.23, -0.66, 0.4, 0, 0.66, 0.004, 'xy');
    m.use('steel', 0x6c7074);
    for (let i = -15; i <= 15; i++) m.box(0, 0, i * 0.042 - 0.008, 0.4, 0.009, i * 0.042 + 0.008, 0, 'y');
    m.light(0xf0d030, 0.5).box(0.37, 0.009, -0.66, 0.4, 0.011, 0.66, 0, 'y');
  }, () => m.use('tread', 0x8c9094).box(0, -0.23, -0.66, 0.4, 0, 0.66, 0, 'xy'));
  const run = (0.4 * long) / Math.abs(x1 - x0);
  for (let t = 0; t < long - 0.3; t += run) { const [x, y, z] = at(t, 0, 0.02); m.copy('step', x, y, z, ux > 0 ? 0 : 180); }
}

/** What hangs on the sides: rooms of pipes in steel boxes, stairs in cages, and lifts in glass. */
function sides(m: Mason): void {
  m.part('module', 260, () => {
    m.use('metal', 0x868f95, { dirt: 0.4 }).box(0, 0.12, -2.9, 4.6, 3.88, 2.9, 0.1);
    m.use('steel', 0x50585e, { dirt: 0.4 });
    for (const z of [-1.95, 0, 1.95]) m.box(4.58, 0.3, z - 0.03, 4.64, 3.7, z + 0.03, 0.005);
    for (let i = 0; i < 9; i++) m.box(4.56, 0.7 + i * 0.16, -1.7, 4.66, 0.76 + i * 0.16, -0.25, 0.004);
    m.use('painted', 0x2a2d30, { dirt: 0.4 }).lathe([[0.01, 0.02], [0.5, 0.02], [0.55, 0], [0.55, -0.06]], 0, 0, 0, 4);
  }, () => m.use('metal', 0x868f95, { dirt: 0.4 }).box(0, 0.12, -2.9, 4.6, 3.88, 2.9, 0));
  TOPS.forEach((top, slab) => {
    const mid = (ROWS[slab] + ROWS[slab + 1]) / 2;
    for (let y = HALL; y < top; y += FLOOR) {
      m.copy('module', EDGE + 1.1, y, mid + 4.6).copy('module', -EDGE - 1.1, y, mid - 4.6, 180);
    }
    m.section('sides', 1e9, 3, () => {
      // Stairs on one side, turning up in a cage, each landing lit.
      const x = EDGE + 1, z = mid - 4;
      m.use('steel', 0x7c868c, { dirt: 0.35 });
      for (const dx of [0, 4.4]) for (const dz of [-2.6, 2.6]) m.box(x + dx - 0.12, 0, z + dz - 0.12, x + dx + 0.12, top, z + dz + 0.12, 0.02, 'y');
      for (let y = 0; y < top; y += FLOOR) {
        m.use('tread', 0x707a80, { dirt: 0.3 }).box(x, y - 0.1, z - 2.6, x + 4.4, y, z - 1.4, 0.01).box(x, y + 1.9, z + 1.4, x + 4.4, y + 2, z + 2.6, 0.01);
        m.beam([x + 1.1, y, z - 1.4], [x + 1.1, y + 2, z + 1.4], 1.9, 0.12).beam([x + 3.3, y + 2, z + 1.4], [x + 3.3, y + 4, z - 1.4], 1.9, 0.12);
        m.use('steel', 0x8c969c, { dirt: 0.3 }).beam([x + 4.4, y + 1, z - 2.6], [x + 4.4, y + 1, z + 2.6], 0.05, 0.05).beam([x + 4.4, y + 3, z - 2.6], [x + 4.4, y + 3, z + 2.6], 0.05, 0.05);
        m.light(0xffd8a0, 4, 5).box(x + 1.9, y + 1.84, z + 2.2, x + 2.5, y + 1.9, z + 2.3, 0, 'Y');
      }
      // Lifts on the other, three shafts of glass and steel.
      const lx = -EDGE - 1, lz = mid + 4;
      m.use('steel', 0x8c969c, { dirt: 0.25 });
      for (const dz of [-2.6, 0, 2.6]) for (const dx of [0, -2.6]) m.box(lx + dx - 0.1, 0, lz + dz - 0.1, lx + dx + 0.1, top + 2, lz + dz + 0.1, 0.015, 'y');
      for (let y = FLOOR; y < top + 2; y += FLOOR) { m.box(lx - 2.6, y - 0.08, lz - 2.6, lx - 2.5, y + 0.08, lz + 2.6, 0.01); for (const dz of [-2.6, 0, 2.6]) m.box(lx - 2.6, y - 0.08, lz + dz - 0.05, lx, y + 0.08, lz + dz + 0.05, 0.01); }
      m.light(0xfff0e0, 2, 3).box(lx - 2.66, 1, lz - 0.03, lx - 2.62, top + 2, lz + 0.03, 0);
    });
    for (let y = 0; y < top; y += 8) for (const [a, b] of [[-2.6, 0], [0, 2.6]]) m.pane([-EDGE - 3.62, y, mid + 4 + a], [-EDGE - 3.62, y, mid + 4 + b], [-EDGE - 3.62, y + 8, mid + 4 + b], [-EDGE - 3.62, y + 8, mid + 4 + a]);
    for (const k of [0, 1]) m.movers.push({ part: 'car', path: [[-EDGE - 2.3, 0.3, mid + 2.7 + k * 2.6], [-EDGE - 2.3, top - 4, mid + 2.7 + k * 2.6]], seconds: 38 + slab * 7 + k * 5, phase: slab * 0.31 + k * 0.47, turn: 0 });
  });
}

/** Cranes on the roofs, machines, and the sign. */
function roof(m: Mason): void {
  m.part('crane', 900, () => {
    m.use('painted', 0xb4342c, { dirt: 0.35 }).box(-1.4, 0, -1.4, 1.4, 1.6, 1.4, 0.06, 'y').box(-0.55, 1.6, -0.55, 0.55, 4.6, 0.55, 0.05);
    m.use('painted', 0xc4bdb0, { dirt: 0.35 }).box(-0.9, 2, 0.6, 0.9, 3.8, 2.1, 0.08);
    m.light(0xffe0b0, 1.6, 2).quad([-0.7, 2.7, 2.11], [0.7, 2.7, 2.11], [0.7, 3.6, 2.11], [-0.7, 3.6, 2.11]);
    m.use('painted', 0xb4342c, { dirt: 0.3 });
    const n = 9, [y0, z0, y1, z1] = [4.2, -0.4, 8.4, 11.5];
    const at = (t: number, x: number, h: number): P3 => [x * (1 - t * 0.45), y0 + (y1 - y0) * t + h * (1 - t * 0.5), z0 + (z1 - z0) * t];
    for (const x of [-0.5, 0.5]) { m.tube([at(0, x, 0), at(1, x, 0)], 0.07, 8).tube([at(0, x, 0.9), at(1, x, 0.9)], 0.07, 8); }
    for (let i = 0; i < n; i++) for (const x of [-0.5, 0.5]) { m.tube([at(i / n, x, 0), at((i + 1) / n, x, 0.9)], 0.035, 6, 0, false).tube([at(i / n, x, 0.9), at(i / n, x, 0)], 0.035, 6, 0, false); if (x < 0) m.tube([at(i / n, -0.5, 0.9), at(i / n, 0.5, 0.9)], 0.03, 5, 0, false).tube([at(i / n, -0.5, 0), at((i + 1) / n, 0.5, 0)], 0.03, 5, 0, false); }
    m.use('steel', 0x202224).tube([at(1, 0, 0), [0, 3.4, 11.5]], 0.015, 4).box(-0.12, 2.9, 11.38, 0.12, 3.4, 11.62, 0.03);
    m.light(0xff2418, 6, 3, 'blink').lathe([[0.01, 0.12], [0.12, 0], [0.01, -0.12]], 0, y1 + 0.7, z1, 10);
  }, 'same');
  const rnd = dice(3);
  TOPS.forEach((top, slab) => {
    const [z0, z1] = [ROWS[slab] - (slab ? 0 : 2.6), ROWS[slab + 1] + (slab === 2 ? 2.6 : 0)];
    const mid = (z0 + z1) / 2;
    m.copy('crane', -12, top, mid, slab === 1 ? 150 : slab ? 25 : 200).copy('crane', 13, top, mid, slab === 1 ? -35 : slab ? -40 : 130);
    m.section('roof', 420, 0.9, () => {
      m.use('paving', 0x7c7e80, { kind: 'wet', dirt: 0.35 }).plate(rect(-EDGE + 0.1, z0 + 0.1, EDGE - 0.1, z1 - 0.1), top + 0.02);
      m.use('steel', 0x6c757b, { dirt: 0.35 });
      for (const [x, z, w, d, h] of [[0, mid, 7, 8, 3.4], [-21, mid + 3, 5, 6, 2.4], [21, mid - 3, 5, 6, 2.8]]) {
        m.use('corrugated', 0x5c656b, { dirt: 0.4 }).box(x - w / 2, top, z - d / 2, x + w / 2, top + h, z + d / 2, 0.04, 'y');
        m.use('steel', 0x8b949a, { dirt: 0.3 }).box(x - w / 2 - 0.15, top + h, z - d / 2 - 0.15, x + w / 2 + 0.15, top + h + 0.18, z + d / 2 + 0.15, 0.03);
        for (let i = 0; i < 2; i++) { m.use('painted', 0x2c2f32, { dirt: 0.3 }).lathe([[0.85, 0], [0.85, 0.4], [0.78, 0.45], [0.74, 0.2], [0.01, 0.2]], x - w / 4 + (i * w) / 2, top + h + 0.18, z, 24); }
        m.light(0xffdcae, 5, 20).box(x - 0.5, top + h - 0.5, z + d / 2, x + 0.5, top + h - 0.42, z + d / 2 + 0.12, 0);
      }
      for (let i = 0; i < 5; i++) { const x = -18 + rnd() * 34, z = z0 + 3 + rnd() * (z1 - z0 - 6); m.use('painted', 0x9a9c98, { dirt: 0.5 }).tube([[x, top + 0.35, z0 + 2], [x, top + 0.35, z], [x + 4, top + 0.35, z]], 0.13, 10, 0.4); }
      m.use('steel', 0x8b949a, { dirt: 0.3 }).tube([[3, top + 3.5, mid - 2], [3, top + 15, mid - 2]], (t) => 0.13 - 0.09 * t, 8);
      m.light(0xff2418, 6, 3, 'blink').lathe([[0.01, 0.14], [0.14, 0], [0.01, -0.14]], 3, top + 15.1, mid - 2, 10);
    });
    rail(m, rect(-EDGE + 0.3, z0 + 0.3, EDGE - 0.3, z1 - 0.3), top + 0.02, true, slab === 1 ? RED : 0xfff0e0);
  });
  m.section('signs', 1e9, 3, () => {
    m.sign('hung-name', 0, TRUSS[1] + 4.4, 30.8, 0, 22, 3).sign('hung-name', 0, TRUSS[2] + 4.4, -30.8, 180, 22, 3);
    m.use('painted', 0x15171a, { dirt: 0.3 }).box(EDGE + 0.5, 26, 30.4, EDGE + 1.4, 50, 30.9, 0.03);
    m.sign('hung-bank', EDGE + 3.3, 38, 30.8, 0, 4.6, 3.2).sign('hung-bank', EDGE + 3.3, 38, 30.2, 180, 4.6, 3.2);
  });
}

/** The square under it: stone that runs out to the streets, seats, trees in the rain and a stall for noodles. */
function ground(m: Mason): void {
  const rnd = dice(9);
  const [x, z] = [43, 53.5];
  m.section('ground', 900, 1.1, () => {
    m.use('paving', 0x8a8a88, { kind: 'wet', dirt: 0.3 }).plate(rect(-x, -z, x, z), 0);
    m.use('granite', 0x26282b, { kind: 'wet', dirt: 0.15 });
    for (const s of [-1, 1]) for (const k of [EDGE + 1.5, 9]) m.box(s * k - 0.25, 0, -z + 4, s * k + 0.25, 0.012, z - 4, 0, 'y');
    // Beds on both ends.
    for (const s of [-1, 1]) for (const bx of [-28, 0, 28]) {
      m.use('concrete', 0x6f7274, { dirt: 0.3 }).box(bx - 6, 0, s * 41 - 1.6, bx + 6, 0.5, s * 41 + 1.6, 0.04, 'yY');
      m.use('soil', 0x4a3c30, { dirt: 0 }).plate(rect(bx - 5.97, s * 41 - 1.57, bx + 5.97, s * 41 + 1.57), 0.44);
      m.light(0xffd8a8, 3, 4).box(bx - 6.03, 0.04, s * 41 - 1.63, bx + 6.03, 0.07, s * 41 + 1.63, 0, 'yY');
    }
    m.put(-22, 0, 35.5, 0, () => {
      m.use('rawConcrete', 0x77797b, { dirt: 0.35 }).box(-5, 0, -0.3, 5, 2, 0.3, 0.03, 'y');
      m.sign('hung-name', 0, 1.1, 0.34, 0, 8).sign('hung-name', 0, 1.1, -0.34, 180, 8);
    });
  });
  for (const s of [-1, 1]) for (const bx of [-28, 0, 28]) {
    for (const k of [-3.5, 3.5]) m.copy('tree', bx + k, 0.44, s * 41, rnd() * 360, [0x4a6a34, 0x5c7438, 0x3e5e3a][Math.floor(rnd() * 3)], [1, 0.9 + rnd() * 0.25, 1]);
    for (let i = 0; i < 46; i++) m.copy('grass', bx + (rnd() - 0.5) * 11.6, 0.44, s * 41 + (rnd() - 0.5) * 2.8, rnd() * 360, [0x5d7a3a, 0x46683a][i % 2]);
    m.copy('bench', bx, 0, s * 38.4, s > 0 ? 180 : 0);
  }
  for (const [bx, bz, t] of [[-11, -14, 90], [11, 17, -90], [-11, -3, 90]]) m.copy('bench', bx, 0, bz, t);
  // A noodle counter in the lee of a mast, lit warm.
  m.put(23.5, 0, 17, -90, () => m.section('stall', 140, 0.3, () => {
    m.use('painted', 0x7c2420, { dirt: 0.3 }).box(-2.4, 0, -1.1, 2.4, 1, 0.5, 0.02, 'y').box(-2.4, 1, -1.1, -2.3, 2.5, -1, 0.01).box(2.3, 1, -1.1, 2.4, 2.5, -1, 0.01).box(-2.4, 1, -1.12, 2.4, 2.5, -1.06, 0.01);
    m.use('veneer', 0xa8703e, { dirt: 0.1 }).box(-2.6, 1, 0.3, 2.6, 1.05, 0.85, 0.01);
    m.use('painted', 0x22252a, { dirt: 0.3 }).box(-2.7, 2.5, -1.3, 2.7, 2.62, 1.5, 0.02);
    m.sign('noodles', 0, 2.95, 1.4, 0, 2.2);
    m.light(0xffb868, 6, 22).box(-1.9, 2.44, -0.1, 1.9, 2.5, 0, 0, 'Y');
    m.use('cloth', 0x8a1c1c, { dirt: 0.1 });
    for (let i = 0; i < 5; i++) m.box(-2.2 + i * 0.9, 1.95, 1.42, -1.38 + i * 0.9, 2.48, 1.44, 0.003);
    m.use('steel', 0xb8bcc0, { dirt: 0.1 });
    for (const px of [-1.5, -0.6, 0.5]) m.lathe([[0.01, 0], [0.24, 0], [0.26, 0.04], [0.26, 0.34], [0.24, 0.34], [0.22, 0.05], [0.01, 0.04]], px, 1, -0.55, 20);
    m.use('paint', 0xe8e0d0, { dirt: 0, rough: 0.4 });
    for (let i = 0; i < 5; i++) m.lathe([[0.04, 0], [0.1, 0.04], [0.12, 0.09], [0.11, 0.09], [0.08, 0.04], [0.01, 0.03]], -1.8 + i * 0.86, 1.05, 0.55, 16);
    for (let i = 0; i < 4; i++) { m.use('steel', 0x9a9ca0).tube([[-1.65 + i * 1.1, 0, 1.35], [-1.65 + i * 1.1, 0.66, 1.35]], 0.03, 8); m.use('leather', 0x8a2a20, { dirt: 0.1 }).lathe([[0.01, 0.08], [0.17, 0.07], [0.19, 0.03], [0.17, 0], [0.01, 0]], -1.65 + i * 1.1, 0.66, 1.35, 20); }
  }));
  for (const [who, px, pz, t] of [['passer', 20.6, 17.6, 90], ['courier', 3, 27, 200], ['clerk', -7, 12, 110], ['passer', 14, 36, 20], ['clerk', -17, 33, 160], ['cook', 24.1, 16.6, -90]] as const) m.place(who, px, 0, pz, t);
  m.place('clerk', -14, HALL, 4, 90);
  m.place('clerk', 11.4, HALL + 8, -6, -100);

}
