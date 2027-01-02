import type { Part } from '../cells.ts';
import { dice, plain } from '../kit.ts';
import type { Manner } from './manner.ts';
import { cornerOf, flat, isStone, line, near as fine } from './pieces.ts';
import { along, around, framed, holeOf, OWN } from './tools.ts';

const SIZE: Manner['size'] = [1.9, 4.2], [B, F] = SIZE;
const GLASS: Manner['glass'] = [0.1, 0.15, 0.9, 0.84], HOLE = holeOf(SIZE, GLASS), [X0, Y0, X1, Y1] = HOLE, MID = B / 2;
const FRAMES = [0x23282a, 0x2f4034, 0x5a2a1e, 0xcfc9bb];
/** The fire escape is drawn for the bays of a tenement and stretches to these. */
const ESCAPE: Manner['size'] = [1.75, 3.3];
/** Where shops are not, the floor stands on a loading dock this high. */
const DOCK = 1.05;

const wallOf = (skin: 'brick' | 'concrete'): Part => ({
  draw(kit, near) {
    const box = plain(kit, near);
    around(kit, near, SIZE, HOLE, 0.12, skin);
    // Stone sill and a heavy stone lintel, wide as the window.
    kit.use('concrete', 0xada48f);
    if (near) box(X0 - 0.05, Y0 - 0.13, 0.09, X1 + 0.05, Y0, 0.24, 0.012);
    box(X0 - 0.07, Y1, 0.09, X1 + 0.07, Y1 + 0.27, 0.17, 0.012);
    if (!near) return;
    kit.box(X0 - 0.09, Y1 + 0.27, 0.09, X1 + 0.09, Y1 + 0.33, 0.21, 0.01);
    // A panel of brick set back below the sill.
    kit.use(skin, OWN);
    framed(kit, [X0, 0.08, X1, Y0 - 0.22], 0.07, 0.15);
    // Iron plates where the rods through the floors end.
    kit.use('rust', 0x4a3b30);
    for (const x of [0.12, B - 0.12]) kit.put(x, F - 0.18, 0.125, 0, () => kit.spin([[0.08, 0], [0.07, 0.02], [0.02, 0.035], [0, 0.035]], 0, 0, 0, 8), 90);
  },
});

/** Wooden sashes nearly as wide as the bay: two lights over two, and deep frames. */
const sash: Part = {
  small: true,
  draw(kit) {
    const mid = (Y0 + Y1) / 2;
    kit.use('enamel', OWN);
    framed(kit, [X0, Y0, X1, Y1], 0.07, 0.09);
    framed(kit, [X0 + 0.05, Y0 + 0.05, X1 - 0.05, mid + 0.02], 0.06, 0.045);
    kit.box(X0, mid - 0.04, 0, X1, mid + 0.04, 0.08, 0.006).box(MID - 0.03, Y0, 0, MID + 0.03, Y1, 0.07, 0.006);
  },
};

export const loftParts: Record<string, Part> = {
  loftWall: wallOf('brick'),
  loftStone: wallOf('concrete'),
  loftSash: sash,
  /** The top floor's round head: bricks on end, and brick to fill the corners of the square hole. Hung in the color of the wall. */
  loftArch: {
    draw(kit, near) {
      const box = plain(kit, near), rise = 0.6, n = near ? 14 : 4;
      const head = (u: number): number => Y1 - rise + rise * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2));
      kit.use('brick', OWN);
      for (let k = 0; k < n; k++) {
        const [u, v] = [k / n, (k + 1) / n], [p, q] = [X0 + u * (X1 - X0), X0 + v * (X1 - X0)];
        flat(kit, [p, head(u), 0.185], [q, head(v), 0.185], [q, Y1 + 0.35, 0.185], [p, Y1 + 0.35, 0.185]);
      }
      kit.use('concrete', 0xada48f);
      box(MID - 0.1, Y1 - 0.06, 0.12, MID + 0.1, Y1 + 0.36, 0.25, 0.015);
      if (!near) return;
      kit.use('brick', 0x8a5545);
      for (let k = 0; k <= 18; k++) {
        const u = k / 18, x = X0 + u * (X1 - X0);
        if (k === 9) continue;
        const lean = Math.atan2(head(Math.min(1, u + 0.03)) - head(Math.max(0, u - 0.03)), 0.06 * (X1 - X0));
        kit.put(x, head(u) - 0.01, 0.185, 0, () => kit.box(-0.04, 0, 0, 0.04, 0.22, 0.03, 0.004), 0, (lean * 180) / Math.PI);
      }
      kit.use('concrete', 0xada48f);
      for (const x of [X0 - 0.1, X1 - 0.08]) kit.box(x, Y1 - rise - 0.09, 0.12, x + 0.18, Y1 - rise + 0.05, 0.22, 0.012);
    },
  },
  /** A pier from floor to floor, between groups of windows. Centered on the line between two bays. */
  loftPier: {
    draw(kit, near) {
      const box = plain(kit, near);
      kit.use('brick', OWN);
      box(-0.2, 0, 0.05, 0.2, F, 0.3, 0.012);
      if (!near) return;
      kit.box(-0.11, 0.1, 0.3, 0.11, F - 0.4, 0.34, 0.01);
      kit.use('concrete', 0xada48f).box(-0.23, F - 0.3, 0.05, 0.23, F - 0.12, 0.35, 0.015);
    },
  },
  loftPierStone: {
    draw(kit, near) {
      const box = plain(kit, near);
      kit.use('concrete', OWN);
      box(-0.2, 0, 0.05, 0.2, F, 0.3, 0.012);
      if (!near) return;
      kit.box(-0.11, 0.1, 0.3, 0.11, F - 0.4, 0.34, 0.01);
      kit.box(-0.23, F - 0.3, 0.05, 0.23, F - 0.12, 0.35, 0.015);
    },
  },
  /** A cornice of stone over one floor: over the second, and under the top. */
  loftBelt: {
    draw(kit, near) {
      const box = plain(kit, near);
      kit.use('concrete', 0xada48f);
      box(0, -0.14, 0.05, B, 0.04, 0.24, 0);
      box(0, 0.04, 0.05, B, 0.13, 0.42, 0);
      if (near) for (let k = 0; k < 9; k++) kit.box(k * 0.211 + 0.03, -0.22, 0.12, k * 0.211 + 0.13, -0.14, 0.23, 0);
    },
  },
  /** Iron shutters against fire, folded back on both sides of a window. */
  loftShutters: {
    draw(kit, near) {
      const box = plain(kit, near);
      kit.use('worn', OWN, { rough: 1.2, dirt: 1 });
      for (const x of [X0 - 0.16, X1 - 0.02]) {
        box(x, Y0, 0.19, x + 0.18, Y1, 0.23, 0.006);
        if (near) for (const y of [Y0 + 0.12, (Y0 + Y1) / 2, Y1 - 0.18]) kit.box(x - 0.01, y, 0.23, x + 0.19, y + 0.06, 0.25, 0);
      }
    },
  },
  /** One meter of a big crown of stone or tin: panels, teeth, deep brackets and a shelf far out. */
  loftCornice: {
    both: true,
    draw(kit, near) {
      const box = plain(kit, near);
      kit.use('enamel', OWN, { rough: 1.6, dirt: 0.8 });
      box(0, -0.68, 0.05, 1, 0.08, 0.2, 0);
      box(0, 0.08, 0.05, 1, 0.3, 0.7, 0);
      box(0, 0.3, 0.05, 1, 0.43, 0.82, 0);
      box(0, 0.43, -0.15, 1, 0.7, 0.14, 0);
      if (!near) {
        box(0.08, -0.62, 0.2, 0.26, 0.08, 0.55, 0);
        return;
      }
      kit.box(0, -0.74, 0.05, 1, -0.66, 0.26, 0);
      kit.box(0.08, -0.62, 0.18, 0.26, 0.08, 0.3, 0.015).box(0.08, -0.34, 0.18, 0.26, 0.08, 0.46, 0.025).box(0.08, -0.14, 0.18, 0.26, 0.08, 0.66, 0.025);
      kit.put(0.17, -0.55, 0.3, 0, () => kit.spin([[0, -0.1], [0.09, -0.1], [0.09, 0.1], [0, 0.1]], 0, 0, 0, 10), 0, 90);
      framed(kit, [0.4, -0.55, 0.94, -0.18], 0.045, 0.23);
      for (let k = 0; k < 6; k++) kit.box(0.35 + k * 0.11, -0.06, 0.2, 0.42 + k * 0.11, 0.07, 0.36, 0);
    },
  },
  /** A bay of the ground floor without a shop: an iron door that rolls down, or two leaves of it. */
  loftGate: {
    draw(kit, near) {
      const box = plain(kit, near), top = 3.15;
      kit.use('worn', OWN, { rough: 1.3, dirt: 1 });
      box(X0, 0.02, -0.02, X1, top, 0.05, 0);
      kit.use('concrete', 0xada48f);
      box(0.02, top, 0.08, B - 0.02, top + 0.3, 0.24, 0.012);
      if (!near) return;
      kit.use('worn', OWN, { rough: 1.3, dirt: 1 });
      for (let k = 0; k < 24; k++) kit.box(X0, 0.08 + k * 0.125, 0.05, X1, 0.16 + k * 0.125, 0.075, 0);
      kit.use('worn', 0x1c1e1f);
      framed(kit, [X0, 0, X1, top], 0.07, 0.13);
      kit.box(X0, top - 0.28, 0.05, X1, top, 0.2, 0.02);
    },
  },
};

/** Store-and-loft houses of brick or stone, 1880 to 1925: wide windows in groups between piers, round heads on top, and a crown that one sees from blocks away. */
export const loft: Manner = {
  size: SIZE, glass: GLASS, like: 5, awake: 0.3, bare: 'oldbrick', corner: ['loftCorner', 0.6],
  paints: [0xc2b393, 0x453228, 0x2f4034, 0x1d1e1f, 0x8f8a7c],
  parts: Object.assign(loftParts, { loftCorner: cornerOf('brick') }),
  dress(cells, wall, front, about) {
    const rnd = dice(about.seed * 89 + 3);
    const stone = isStone(front.skin), n = front.bays;
    const arched = rnd() < 0.65, frames = FRAMES[Math.floor(rnd() * 4)];
    const group = n % 3 === 0 ? 3 : n % 2 === 0 && rnd() < 0.5 ? 2 : 3;
    const shutters = rnd() < 0.18, belt = rnd() < 0.75;
    const climbs = front.street && rnd() < 0.4 && n >= 2 ? Math.floor(rnd() * (n - 1)) : -1;
    const ground = front.street && !about.shops && front.y0 > 0.5 && front.y0 < 1.5, door = Math.floor(n / 2);
    const put = (part: string, i: number, j: number, tint: number, dx = 0): void => cells.hang(part, wall, i, j, SIZE, tint, dx);
    for (let j = 0; j < front.floors; j++) for (let i = 0; i < n; i++) {
      const gate = ground && j === 0;
      put(stone ? 'loftStone' : 'loftWall', i, j, front.skin);
      if (gate && i !== door) put('loftGate', i, j, [0x5d6466, 0x35433c, 0x5a3026][about.seed % 3]);
      else {
        put('loftSash', i, j, frames);
        if (arched && j === front.floors - 1 && front.floors > 2) put('loftArch', i, j, front.skin);
        else if (shutters && j > 0 && (!front.street || i === 0 || i === n - 1)) put('loftShutters', i, j, 0x4a5052);
      }
      // Piers at both ends and between the groups.
      if (front.street) {
        const pier = stone ? 'loftPierStone' : 'loftPier';
        if (i % group === 0) put(pier, i, j, front.skin, i === 0 ? 0.08 : 0);
        if (i === n - 1) put(pier, i, j, front.skin, 0.92);
        if (belt && ((j === 1 && front.floors > 3) || (j === front.floors - 1 && j > 1))) put('loftBelt', i, j, front.skin);
      }
    }
    if (climbs < 0) return;
    const low = ground ? 1 : 0;
    for (let j = low; j < front.floors; j++) {
      cells.hang('tenementBalcony', wall, climbs, j, ESCAPE, 0x151617);
      if (j < front.floors - 1) cells.hang(j % 2 ? 'tenementStairB' : 'tenementStairA', wall, climbs, j, ESCAPE, 0x151617);
    }
    if (low < front.floors) cells.hang('tenementDrop', wall, climbs, low, ESCAPE, 0x151617);
  },
  crown(b, front) {
    line(b, front, front.y1, () => [['loftCornice', front.paint]]);
  },
  foot: {
    high: () => DOCK,
    draw(b, front, about) {
      const long = Math.hypot(front.b[0] - front.a[0], front.b[1] - front.a[1]), steel = about.seed % 2 ? 0x4c4a46 : 0x5a4a40;
      // A dock of stone with an iron edge, and iron steps up at one end.
      if (b.far) along(b, front, (kit) => {
        const box = plain(kit, false);
        kit.use('concrete', 0x77726a);
        box(0, 0, -0.1, long, DOCK - 0.08, 0.5, 0);
        kit.use('worn', steel);
        box(0, DOCK - 0.08, -0.1, long, DOCK, 0.62, 0);
        for (let k = 0; k < 4; k++) box(0.15 + k * 0.26, 0, 0.5, 0.41 + k * 0.26, (DOCK * (k + 1)) / 5, 1.0, 0);
      });
      if (b.near) fine(b, front, (kit) => {
        kit.use('worn', steel);
        for (let x = 0.3; x < long - 0.2; x += 0.9) kit.box(x, 0.35, 0.5, x + 0.06, DOCK - 0.08, 0.6, 0);
        for (const z of [0.5, 0.98]) kit.tube([[0.15, 0.9, z], [1.2, DOCK + 0.9, z], [1.2, DOCK, z]], 0.022, 5, 0.05, false);
        // Round glass set into iron, which lights the cellar under the sidewalk.
        kit.use('enamel', 0x6f8a86, { rough: 0.1 });
        for (let x = 1.4; x < long - 0.1; x += 0.16) for (let y = 0.14; y < 0.4; y += 0.11) kit.box(x, y, 0.49, x + 0.08, y + 0.07, 0.515, 0.02);
      });
    },
  },
  /** A band of stone with a signboard's frame over the shops. */
  over(b, front) {
    if (!front.street) return;
    const high = front.y1 - front.y0;
    if (b.far) along(b, front, (kit, long) => {
      const box = plain(kit, false);
      kit.use('concrete', 0xa29a87);
      box(0, high - 0.3, -0.02, long, high + 0.02, 0.2, 0);
      box(0, high + 0.02, -0.02, long, high + 0.16, 0.4, 0);
    });
    if (b.near) fine(b, front, (kit, long) => {
      kit.use('concrete', 0xa29a87);
      for (let x = 0.2; x < long - 0.1; x += 0.3) kit.box(x, high - 0.38, 0.1, x + 0.14, high - 0.3, 0.3, 0);
    });
  },
};
