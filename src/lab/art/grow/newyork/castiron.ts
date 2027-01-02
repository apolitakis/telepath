import type { Part } from '../cells.ts';
import { dice, plain, type Kit } from '../kit.ts';
import type { Manner } from './manner.ts';
import { cornerOf, flat, line, near as fine, type P3 } from './pieces.ts';
import { along, framed, holeOf, OWN } from './tools.ts';

const SIZE: Manner['size'] = [2.1, 4.2], [B, F] = SIZE;
const GLASS: Manner['glass'] = [0.11, 0.13, 0.89, 0.83], HOLE = holeOf(SIZE, GLASS), [X0, Y0, X1, Y1] = HOLE, MID = B / 2;
/** Where shops are not, iron steps lead up to the floor this high. */
const STOOP = 1.0;

const iron = (kit: Kit): Kit => kit.use('enamel', OWN, { rough: 1.1, dirt: 0.3 });

/** A fluted column on its block, with leaves on top, from floor to shelf. Centered on the line between two bays. */
function column(kit: Kit, near: boolean): void {
  const box = plain(kit, near);
  iron(kit);
  if (!near) {
    box(-0.15, 0, 0.05, 0.15, F - 0.4, 0.4, 0);
    return;
  }
  kit.box(-0.17, 0.02, 0.02, 0.17, Y0 - 0.08, 0.36, 0.015).box(-0.12, 0.14, 0.36, 0.12, Y0 - 0.2, 0.38, 0.008);
  kit.box(-0.19, Y0 - 0.08, 0.02, 0.19, Y0 + 0.04, 0.4, 0.012);
  kit.spin([[0.17, Y0 + 0.04], [0.18, Y0 + 0.1], [0.14, Y0 + 0.16], [0.145, Y0 + 0.9], [0.115, F - 0.86], [0.15, F - 0.83], [0.118, F - 0.79], [0.122, F - 0.74], [0.19, F - 0.55], [0.17, F - 0.5]], 0, 0, 0.24, 14);
  for (let k = -3; k <= 3; k++) {
    const a = (k * Math.PI) / 8;
    kit.tube([[Math.sin(a) * 0.142, Y0 + 0.22, 0.24 + Math.cos(a) * 0.142], [Math.sin(a) * 0.117, F - 0.9, 0.24 + Math.cos(a) * 0.117]], 0.009, 4, 0, false);
  }
  // Leaves of the capital, and its square top.
  for (let k = -2; k <= 2; k++) {
    const a = (k * Math.PI) / 5;
    kit.tube([[Math.sin(a) * 0.11, F - 0.75, 0.22 + Math.cos(a) * 0.11], [Math.sin(a) * 0.16, F - 0.62, 0.22 + Math.cos(a) * 0.16], [Math.sin(a) * 0.2, F - 0.6, 0.22 + Math.cos(a) * 0.2]], 0.022, 4, 0.03, false);
  }
  kit.box(-0.2, F - 0.5, 0.02, 0.2, F - 0.4, 0.42, 0.012);
}

/** The shelf that marks every floor: a frieze, teeth and a lip far out. */
function shelf(kit: Kit, near: boolean): void {
  const box = plain(kit, near);
  iron(kit);
  if (!near) {
    box(0, F - 0.4, -0.02, B, F + 0.02, 0.4, 0);
    return;
  }
  box(0, F - 0.4, -0.02, B, F - 0.17, 0.26, 0);
  box(0, F - 0.17, -0.02, B, F + 0.02, 0.48, 0);
  kit.box(0, F - 0.22, -0.02, B, F - 0.17, 0.34, 0).box(0, F + 0.02, -0.02, B, F + 0.07, 0.4, 0);
  for (let k = 0; k < 14; k++) kit.box(0.03 + k * 0.15, F - 0.24, 0.26, 0.11 + k * 0.15, F - 0.17, 0.39, 0);
  for (const x of [0.3, B - 0.42]) kit.box(x, F - 0.4, 0.26, x + 0.12, F - 0.22, 0.34, 0.025);
}

/** What lies below a window and beside it. */
function under(kit: Kit, near: boolean): void {
  const box = plain(kit, near);
  iron(kit);
  box(0, 0, -0.02, B, Y0, 0.07, 0);
  box(0, Y0, -0.02, X0, Y1, 0.07, 0);
  box(X1, Y0, -0.02, B, Y1, 0.07, 0);
  if (near) box(X0 - 0.05, Y0 - 0.07, 0.05, X1 + 0.05, Y0 + 0.01, 0.22, 0.008);
  if (near) framed(kit, [X0 + 0.02, 0.08, X1 - 0.02, Y0 - 0.14], 0.05, 0.14);
}

/** Tall sashes, two over two. */
const sashes = (kit: Kit): void => {
  const mid = (Y0 + Y1) / 2;
  kit.use('enamel', OWN);
  framed(kit, HOLE, 0.06, 0.06);
  kit.box(X0, mid - 0.035, 0, X1, mid + 0.035, 0.05, 0.005).box(MID - 0.025, Y0, 0, MID + 0.025, Y1, 0.045, 0.005);
};

export const castironParts: Record<string, Part> = {
  /** A flat head with rounded corners. */
  castironBay: {
    draw(kit, near) {
      under(kit, near);
      plain(kit, near)(0, Y1, -0.02, B, F - 0.4, 0.07, 0);
      shelf(kit, near);
      if (!near) return;
      const r = 0.34;
      for (const s of [0, 1]) {
        const cx = s ? X1 - r : X0 + r, way = s ? 1 : -1;
        for (let k = 0; k < 6; k++) {
          const [a, b] = [(k / 6) * (Math.PI / 2), ((k + 1) / 6) * (Math.PI / 2)];
          const at = (t: number): P3 => [cx + way * Math.sin(t) * r, Y1 - r + Math.cos(t) * r, 0.07];
          const corner: P3 = [s ? X1 : X0, Y1, 0.07];
          if (s) flat(kit, corner, at(b), at(a));
          else flat(kit, corner, at(a), at(b));
        }
      }
      kit.box(MID - 0.08, Y1 - 0.05, 0.08, MID + 0.08, Y1 + 0.18, 0.18, 0.02);
    },
  },
  /** A round arch on its own little columns, as the show houses on Broadway and Greene Street have. */
  castironArch: {
    draw(kit, near) {
      const rise = 0.72, n = near ? 14 : 4, spring = Y1 - rise;
      const head = (u: number): number => spring + rise * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2));
      under(kit, near);
      for (let k = 0; k < n; k++) {
        const [u, v] = [k / n, (k + 1) / n], [p, q] = [X0 + u * (X1 - X0), X0 + v * (X1 - X0)];
        flat(kit, [p, head(u), 0.07], [q, head(v), 0.07], [q, F - 0.4, 0.07], [p, F - 0.4, 0.07]);
      }
      for (const [a, c] of [[0, X0], [X1, B]]) {
        if (near) kit.box(a, Y1, -0.02, c, F - 0.4, 0.07, 0);
        else flat(kit, [a, Y1, 0.07], [c, Y1, 0.07], [c, F - 0.4, 0.07], [a, F - 0.4, 0.07]);
      }
      shelf(kit, near);
      if (!near) return;
      const ring: P3[] = Array.from({ length: 17 }, (_, k): P3 => [X0 + (k / 16) * (X1 - X0), head(k / 16), 0.13]);
      kit.tube(ring, 0.055, 6, 0, false).tube(ring.map(([x, y]): P3 => [x, y + 0.11, 0.1]), 0.025, 4, 0, false);
      kit.box(MID - 0.07, Y1 - 0.08, 0.08, MID + 0.07, Y1 + 0.19, 0.22, 0.025);
      for (const x of [X0 - 0.02, X1 + 0.02]) {
        kit.spin([[0.07, Y0], [0.055, Y0 + 0.06], [0.048, spring - 0.14], [0.08, spring - 0.03], [0.085, spring]], x, 0, 0.14, 10);
        kit.box(x - 0.1, spring, 0.06, x + 0.1, spring + 0.07, 0.24, 0.01);
      }
    },
  },
  castironColumn: { draw: column },
  castironSash: { small: true, draw: sashes },
  /** A cast iron pier at the bottom of the house, beside a door: plain and heavy. */
  castironDoor: {
    draw(kit, near) {
      const box = plain(kit, near), top = 3.2;
      kit.use('wood', 0x35261c, { rough: 0.6 });
      box(X0, 0, -0.02, X1, top, 0.1, 0);
      iron(kit);
      box(0, top, -0.02, B, top + 0.2, 0.3, 0);
      if (!near) return;
      kit.use('enamel', 0x121618, { rough: 0.08 });
      for (const x of [X0 + 0.12, MID + 0.08]) kit.box(x, 0.95, 0.1, x + (X1 - X0) / 2 - 0.2, 2.45, 0.115, 0);
      kit.box(X0 + 0.08, 2.62, 0.1, X1 - 0.08, 3.1, 0.115, 0);
      kit.use('wood', 0x4a3424, { rough: 0.6 });
      framed(kit, [X0, 0, MID, 2.55], 0.09, 0.14);
      framed(kit, [MID, 0, X1, 2.55], 0.09, 0.14);
      for (const x of [X0, MID]) kit.box(x + 0.15, 0.22, 0.1, x + (X1 - X0) / 2 - 0.15, 0.75, 0.13, 0.015);
    },
  },
  castironCorner: cornerOf('enamel'),
};

/** Cast iron from a catalog, 1860 to 1890, painted: a column between all windows, a shelf on every floor. */
export const castiron: Manner = {
  walls: ({ seed }, wall) => (seed % 3 === 0 ? wall : [0xd9d2c0, 0xc4bfae, 0x9aa09a, 0xb9a98c, 0x7d8a86, 0xe2dfd4][seed % 6]),
  size: SIZE, glass: GLASS, like: 5, awake: 0.35, bare: 'oldbrick', corner: ['castironCorner', 0.34],
  paints: [0xd6cdb4, 0xcfcdc6, 0x9c9e9a, 0x5f6b64],
  parts: castironParts,
  dress(cells, wall, front, about) {
    const rnd = dice(about.seed * 61 + 11);
    const arched = rnd() < 0.45, frames = [0x16191b, 0x1d2a23, 0x3a332c][Math.floor(rnd() * 3)];
    // The data's color is pale where it knows of iron, and all parts are painted in it, as the corners and the far wall are.
    const paint = front.skin, n = front.bays;
    const climbs = front.street && rnd() < 0.6 && n >= 2 ? Math.floor(rnd() * (n - 1)) : -1;
    const ground = front.street && !about.shops && front.y0 > 0.5 && front.y0 < 1.5, door = Math.floor(n / 2);
    const put = (part: string, i: number, j: number, tint: number, dx = 0): void => cells.hang(part, wall, i, j, SIZE, tint, dx);
    for (let j = 0; j < front.floors; j++) for (let i = 0; i < n; i++) {
      put(arched ? 'castironArch' : 'castironBay', i, j, paint);
      if (ground && j === 0 && i === door) put('castironDoor', i, j, paint);
      else put('castironSash', i, j, frames);
      if (front.street) {
        put('castironColumn', i, j, paint, i === 0 ? 0.08 : 0);
        if (i === n - 1) put('castironColumn', i, j, paint, 0.92);
      }
    }
    if (climbs < 0) return;
    const low = ground ? 1 : 0, black = rnd() < 0.7 ? 0x151617 : paint;
    for (let j = low; j < front.floors; j++) {
      cells.hang('tenementBalcony', wall, climbs, j, [1.75, 3.3], black);
      if (j < front.floors - 1) cells.hang(j % 2 ? 'tenementStairB' : 'tenementStairA', wall, climbs, j, [1.75, 3.3], black);
    }
    if (low < front.floors) cells.hang('tenementDrop', wall, climbs, low, [1.75, 3.3], black);
  },
  crown(b, front) {
    const long = Math.hypot(front.b[0] - front.a[0], front.b[1] - front.a[1]), many = Math.max(1, Math.round(long));
    // In the wall's own paint, and in the middle the gable that carries the builder's name.
    line(b, front, front.y1, (k) => [['loftCornice', front.skin], ...(long > 7 && k === Math.floor(many / 2) ? [['tenementCrest', front.skin] as [string, number]] : [])]);
  },
  foot: {
    high: () => STOOP,
    draw(b, front) {
      const count = front.bays, long = Math.hypot(front.b[0] - front.a[0], front.b[1] - front.a[1]), bay = long / count;
      if (b.far) along(b, front, (kit) => {
        const box = plain(kit, false);
        kit.use('enamel', front.skin, { rough: 1.1, dirt: 0.4 });
        box(0, 0, -0.1, long, STOOP, 0.16, 0);
        for (let k = 0; k < 5; k++) box(0.1, 0, 0.16, long - 0.1, (STOOP * (5 - k)) / 5, 0.36 + k * 0.2, 0);
      });
      if (b.near) fine(b, front, (kit) => {
        kit.use('enamel', front.skin, { rough: 1.1, dirt: 0.4 });
        // The feet of the columns stand on the steps' risers.
        for (let i = 0; i <= count; i++) kit.box(Math.min(long - 0.2, Math.max(0, i * bay - 0.15)), 0, 0.14, Math.min(long, Math.max(0.2, i * bay + 0.15)), STOOP, 0.3, 0.015);
      });
    },
  },
  /** The storefront's columns and its own shelf. */
  over(b, front) {
    if (!front.street) return;
    const high = front.y1 - front.y0, long = Math.hypot(front.b[0] - front.a[0], front.b[1] - front.a[1]);
    const n = Math.max(1, Math.round(long / 2.1));
    if (b.far) along(b, front, (kit) => {
      const box = plain(kit, false);
      kit.use('enamel', front.skin, { rough: 1.1, dirt: 0.4 });
      box(0, high - 0.4, -0.02, long, high - 0.12, 0.26, 0);
      box(0, high - 0.12, -0.02, long, high + 0.06, 0.48, 0);
      for (let i = 0; i <= n; i++) { const x = Math.min(long - 0.1, Math.max(0.1, (i * long) / n)); box(x - 0.09, 0, 0.02, x + 0.09, high - 0.4, 0.3, 0); }
    });
    if (b.near) fine(b, front, (kit) => {
      kit.use('enamel', front.skin, { rough: 1.1, dirt: 0.4 });
      for (let x = 0.05; x < long - 0.1; x += 0.16) kit.box(x, high - 0.2, 0.26, x + 0.08, high - 0.12, 0.4, 0);
      for (let i = 0; i <= n; i++) {
        const x = Math.min(long - 0.1, Math.max(0.1, (i * long) / n));
        kit.box(x - 0.13, 0, 0.02, x + 0.13, 0.5, 0.36, 0.015).box(x - 0.15, high - 0.62, 0.02, x + 0.15, high - 0.4, 0.4, 0.02);
        kit.spin([[0.11, 0.5], [0.1, 0.6], [0.085, high - 0.75], [0.13, high - 0.62]], x, 0, 0.24, 12);
      }
    });
  },
};
