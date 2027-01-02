import type { Part } from '../cells.ts';
import { dice, plain, type Kit } from '../kit.ts';
import type { About, Front, Manner } from './manner.ts';
import { levelOf, line, onFront, pane, wallOf } from './tall.ts';
import { framed, holeOf, OWN, type Hole } from './tools.ts';

const SIZE: Manner['size'] = [3.4, 2.9], [B] = SIZE;
const GLASS: Manner['glass'] = [0.13, 0.3, 0.87, 0.82], HOLE = holeOf(SIZE, GLASS), [X0, Y0, X1, Y1] = HOLE;
const NARROW: Hole = [X0 + 0.7, Y0 + 0.15, X1 - 0.7, Y1];
const ALU = 0xb9bdbe, SLAB = 0x86827a;
const LOBBY = 4;

/** Thin frames of aluminum: a fixed pane between two that open. */
function frames(kit: Kit, near: boolean, [x0, y0, x1, y1]: Hole, three: boolean): void {
  kit.use('zinc', ALU, { metal: 0.7, rough: 0.8, dirt: 0.25 });
  const posts = three ? [x0 + (x1 - x0) * 0.27, x0 + (x1 - x0) * 0.73] : [(x0 + x1) / 2];
  if (!near) {
    for (const x of posts) pane(kit, x - 0.025, y0, x + 0.025, y1, 0.05);
    return;
  }
  framed(kit, [x0, y0, x1, y1], 0.045, 0.06);
  for (const x of posts) kit.box(x - 0.025, y0, 0, x + 0.025, y1, 0.055, 0.004);
  const edges = [x0, ...posts, x1];
  for (let k = 0; k < edges.length - 1; k += 2) kit.box(edges[k], y0 + 0.4, 0, edges[k + 1], y0 + 0.435, 0.05, 0);
}
const window = (narrow: boolean, grille: boolean): Part => ({
  draw(kit, near) {
    const box = plain(kit, near), hole = narrow ? NARROW : HOLE, [x0, y0, x1] = hole;
    wallOf(kit, near, SIZE, hole, 0.09, 'brick');
    kit.use('zinc', ALU, { metal: 0.5, rough: 1 });
    if (near) box(x0 - 0.04, y0 - 0.05, 0, x1 + 0.04, y0, 0.15, 0.006);
    else pane(kit, x0, y0 - 0.06, x1, y0, 0.19);
    frames(kit, near, hole, !narrow);
    if (!grille) return;
    // The air conditioner sits in the wall behind a grille.
    const [a, b] = [x0 + 0.25, x0 + 1.25];
    kit.use('zinc', 0x77756c, { metal: 0.5 });
    if (!near) return pane(kit, a, y0 - 0.55, b, y0 - 0.13, 0.19);
    box(a, y0 - 0.55, 0.05, b, y0 - 0.13, 0.12, 0.008);
    kit.use('enamel', 0x232321);
    for (let y = y0 - 0.51; y < y0 - 0.17; y += 0.05) kit.box(a + 0.04, y, 0.12, b - 0.04, y + 0.022, 0.128, 0);
  },
});
/** A balcony of concrete, with a low wall or a rail of thin bars. */
const balcony = (solid: boolean): Part => ({
  draw(kit, near) {
    const box = plain(kit, near), [a, b, out] = [0.12, B - 0.12, 1.25], high = 1.05;
    kit.use('concrete', SLAB);
    box(a, -0.14, 0, b, 0.04, out, 0.012);
    if (solid) {
      // A low wall of the house's own brick around it, with a cap of stone.
      kit.use('brick', OWN);
      box(a, 0.04, out - 0.1, b, high - 0.07, out, 0.012);
      box(a, 0.04, 0, a + 0.08, high - 0.07, out - 0.1, 0.012); box(b - 0.08, 0.04, 0, b, high - 0.07, out - 0.1, 0.012);
      kit.use('concrete', SLAB);
      box(a, high - 0.07, out - 0.13, b, high, out + 0.03, 0.01);
      if (!near) return;
      box(a, high - 0.07, 0, a + 0.11, high, out - 0.13, 0.008); box(b - 0.11, high - 0.07, 0, b, high, out - 0.13, 0.008);
      return;
    }
    kit.use('enamel', 0x303133);
    box(a, high, out - 0.06, b, high + 0.05, out, 0.005);
    if (!near) return pane(kit, a, 0.5, b, 0.56, out - 0.02);
    for (const x of [a, b - 0.05]) kit.box(x, high, 0, x + 0.05, high + 0.05, out, 0).box(x, 0.04, out - 0.05, x + 0.05, high, out, 0);
    for (let k = 1; k < 24; k++) kit.box(a + ((b - a) * k) / 24 - 0.009, 0.04, out - 0.04, a + ((b - a) * k) / 24 + 0.009, high, out - 0.022, 0);
    for (const x of [a + 0.02, b - 0.04]) for (let k = 1; k < 9; k++) kit.box(x, 0.04, (out * k) / 9, x + 0.018, high, (out * k) / 9 + 0.018, 0);
  },
});

export const whitebrick: Manner = {
  walls: ({ seed, year }, wall) => (seed % 10 < 3 || year > 1985 ? wall : [0xd8d6cc, 0xcfcabb, 0xc7b795, 0xb9a88c, 0xa9a39a, 0xdcdad4, 0xbfae92][seed % 7]),
  size: SIZE, glass: GLASS, like: 1, awake: 0.5, bare: 'oldbrick', corner: ['corner', 0.3],
  paints: [ALU],
  parts: {
    whitebrickWindow: window(false, true),
    whitebrickPlain: window(false, false),
    whitebrickKitchen: window(true, false),
    whitebrickSolid: balcony(true),
    whitebrickRail: balcony(false),
    whitebrickUnit: {
      small: true,
      draw(kit) {
        const x = X1 - 0.65;
        kit.use('enamel', 0xc2beb0, { dirt: 1 }).box(x, Y0 + 0.02, -0.02, x + 0.55, Y0 + 0.38, 0.38, 0.015);
        for (let k = 0; k < 6; k++) kit.box(x + 0.04, Y0 + 0.06 + k * 0.047, 0.38, x + 0.51, Y0 + 0.083 + k * 0.047, 0.39, 0);
      },
    },
    /** A thin line of stone or metal on a low wall: all the roof there is. */
    whitebrickCoping: {
      both: true,
      draw(kit, near) {
        const box = plain(kit, near);
        kit.use('brick', OWN);
        box(0, -0.1, -0.2, B, 1, 0.09, 0.01);
        kit.use('concrete', SLAB);
        box(0, 1, -0.24, B, 1.09, 0.15, 0.012);
        if (near) box(0, -0.1, 0.05, B, -0.02, 0.12, 0.008);
      },
    },
  },
  dress(cells, wall, front, about) {
    const taste = dice(about.seed * 29 + 5), rnd = dice(front.seed);
    // Which columns have balconies, which are kitchens, and what the balconies are made of.
    const every = 3 + Math.floor(taste() * 3), phase = Math.floor(taste() * every), solid = taste() < 0.5, balconies = taste() < 0.65 && about.top > 25;
    const grilles = taste() < 0.75, kitchen = Math.floor(taste() * 4);
    for (let i = 0; i < front.bays; i++) {
      const k = Math.min(i, front.bays - 1 - i);
      const small = front.bays > 3 && k % 4 === kitchen;
      const hung = balconies && front.street && !small && k % every === phase;
      for (let j = 0; j < front.floors; j++) {
        const put = (part: string): void => cells.hang(part, wall, i, j, SIZE, front.skin);
        put(small ? 'whitebrickKitchen' : grilles && !hung ? 'whitebrickWindow' : 'whitebrickPlain');
        if (hung && levelOf(front, j) > LOBBY + 2) put(solid ? 'whitebrickSolid' : 'whitebrickRail');
        else if (!small && !grilles && rnd() < 0.25) put('whitebrickUnit');
      }
    }
  },
  crown(b, front) {
    line(b, front, 'whitebrickCoping', B, front.skin);
  },
  foot: {
    high: () => LOBBY,
    draw: lobby,
  },
};

/** A low lobby behind glass, with a thin slab of a canopy over the door. */
function lobby(b: Parameters<NonNullable<Manner['foot']>['draw']>[0], front: Front, about: About): void {
  const long = Math.hypot(front.b[0] - front.a[0], front.b[1] - front.a[1]), wide = long / front.bays;
  const door = front.bays >= 3 ? Math.floor(front.bays / 2) : -1, at = (door + 0.5) * wide;
  const half = Math.min(long / 2 - 0.5, wide * 1.2);
  const dark = dice(about.seed)() < 0.5;
  const windows: Hole[] = [];
  for (let i = 0; i < front.bays; i++) {
    const x = (i + 0.5) * wide;
    if (door < 0 || Math.abs(x - at) > half + 1) windows.push([x - 0.9, 1.3, x + 0.9, 2.8]);
  }
  if (b.far) onFront(b.kit, front, () => {
    const kit = b.kit, box = plain(kit, true);
    kit.use('brick', front.skin);
    pane(kit, 0, 0, long, LOBBY, 0.09);
    kit.use('granite', dark ? 0x3a3a3c : 0x8a847a);
    box(0, 0, 0, long, 0.5, 0.14, 0.01);
    for (const [x0, y0, x1, y1] of windows) {
      kit.use('enamel', 0x0e1215, { rough: 0.08 });
      box(x0, y0, 0.05, x1, y1, 0.15, 0);
      kit.use('zinc', ALU, { metal: 0.6 });
      box((x0 + x1) / 2 - 0.03, y0, 0.15, (x0 + x1) / 2 + 0.03, y1, 0.18, 0); box(x0 - 0.05, y0 - 0.06, 0.05, x1 + 0.05, y0, 0.2, 0);
    }
    if (door < 0) return;
    kit.use('enamel', 0x11171a, { rough: 0.06 });
    box(at - half, 0.05, 0.05, at + half, 3.2, 0.15, 0);
    kit.use('polymer', 0xffe6bd, { glow: 1.4 });
    box(at - half + 0.15, 2.72, 0.15, at + half - 0.15, 3.05, 0.19, 0);
    kit.use('zinc', ALU, { metal: 0.7 });
    for (let x = at - half; x <= at + half + 0.01; x += half / 2) box(x - 0.035, 0, 0.15, x + 0.035, 3.2, 0.22, 0);
    box(at - half, 2.62, 0.15, at + half, 2.7, 0.21, 0); box(at - half, 3.18, 0.15, at + half, 3.26, 0.23, 0);
    // The canopy, on two thin posts.
    const out = 2.6;
    kit.use('concrete', SLAB);
    box(at - 1.7, 3.28, 0, at + 1.7, 3.46, out, 0.02);
    kit.use('zinc', ALU, { metal: 0.8 });
    for (const x of [at - 1.55, at + 1.48]) box(x, 0, out - 0.2, x + 0.07, 3.28, out - 0.13, 0.005);
    kit.use('polymer', 0xfff0cf, { glow: 4 });
    box(at - 1.4, 3.27, 0.6, at + 1.4, 3.28, out - 0.4, 0);
  });
  if (b.near && door >= 0) onFront(b.fine, front, () => {
    const kit = b.fine;
    kit.use('zinc', ALU, { metal: 0.8, rough: 0.6 });
    framed(kit, [at - half / 2 + 0.06, 0.05, at - 0.01, 2.6], 0.06, 0.25);
    framed(kit, [at + 0.01, 0.05, at + half / 2 - 0.06, 2.6], 0.06, 0.25);
    for (const x of [-0.14, 0.1]) kit.box(at + x, 0.95, 0.22, at + x + 0.04, 1.25, 0.3, 0.01);
    kit.use('concrete', 0x4d4a43);
    for (const x of [at - half - 0.55, at + half + 0.05]) kit.box(x, 0, 0.1, x + 0.5, 0.55, 0.6, 0.04);
    kit.use('cloth', 0x2c4326);
    for (const x of [at - half - 0.3, at + half + 0.3]) kit.spin([[0.18, 0.55], [0.3, 0.75], [0.25, 1.05], [0.1, 1.25], [0, 1.3]], x, 0, 0.36, 9);
  });
}
