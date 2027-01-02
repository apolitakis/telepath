import type { Part } from '../cells.ts';
import { dice, plain } from '../kit.ts';
import type { Manner } from './manner.ts';
import { cornerOf, flat, gable, isStone, line, near as fine } from './pieces.ts';
import { along, around, framed, holeOf, OWN, sashes } from './tools.ts';

const SIZE: Manner['size'] = [1.75, 3.3], [B, F] = SIZE;
const GLASS: Manner['glass'] = [0.22, 0.2, 0.78, 0.77], HOLE = holeOf(SIZE, GLASS), [X0, Y0, X1, Y1] = HOLE, MID = B / 2;
/** Trim: limestone, brownstone, painted white, terracotta. Frames: white, black, oxblood, green. Iron: black, mostly, or red lead. */
const TRIM = [0xbfb59e, 0x7e6252, 0xd6d1c2, 0xa25a40], FRAMES = [0xd8d4c8, 0x24282a, 0x4a251c, 0x27382e], IRON = [0x131415, 0x131415, 0x33180f, 0x1d2a24];
const LINTELS = ['tenementFlat', 'tenementPediment', 'tenementArch', 'tenementHead'];
/** Where the balcony of a fire escape lies over the floor line, how far it comes out, and how high its rail is. */
const DECK = 0.34, OUT = 0.9, RAIL = 0.95;
/** The stoop without shops: how high the door is. */
const UP = 0.75;

const wallOf = (skin: 'brick' | 'concrete'): Part => ({ draw: (kit, near) => around(kit, near, SIZE, HOLE, 0.11, skin) });

/** The stone sill with its two ears, under every window. */
const sill: Part['draw'] = (kit, near) => {
  plain(kit, near)(X0 - 0.09, Y0 - 0.12, 0.08, X1 + 0.09, Y0, 0.22, 0.012);
  if (near) for (const x of [X0 - 0.06, X1 - 0.03]) kit.box(x, Y0 - 0.22, 0.1, x + 0.09, Y0 - 0.12, 0.17, 0.012);
};

/** Stairs of one floor, from the balcony below to the one above, the other way every floor. */
const stair = (flip: boolean): Part => ({
  draw(kit, near) {
    const box = plain(kit, near), at = (x: number): number => (flip ? 2 * B - x : x);
    const [from, to] = [0.55, 2.75], z = [0.42, 0.78];
    kit.use('enamel', OWN, { rough: 1.6, dirt: 0.9 });
    for (const w of z) kit.tube([[at(from), DECK, w], [at(to), DECK + F, w]], near ? 0.028 : 0.035, 4, 0, false);
    const steps = near ? 13 : 3;
    for (let k = 1; k <= steps; k++) {
      const x = at(from + ((to - from) * k) / (steps + 1)), y = DECK + (F * k) / (steps + 1);
      box(x - 0.08, y, z[0], x + 0.08, y + 0.025, z[1], 0);
    }
    if (near) kit.tube([[at(from), DECK + 0.8, z[1] + 0.02], [at(to - 0.25), DECK + F + 0.45, z[1] + 0.02]], 0.014, 4, 0, false);
  },
});

export const tenementParts: Record<string, Part> = {
  tenementWall: wallOf('brick'),
  tenementStone: wallOf('concrete'),
  /** A plain slab of stone over the window. */
  tenementFlat: {
    draw(kit, near) {
      kit.use('concrete', OWN);
      sill(kit, near);
      plain(kit, near)(X0 - 0.12, Y1, 0.08, X1 + 0.12, Y1 + 0.25, 0.17, 0.012);
      if (near) kit.box(X0 - 0.15, Y1 + 0.25, 0.08, X1 + 0.15, Y1 + 0.3, 0.22, 0.01);
    },
  },
  /** A small gable of pressed metal on two brackets. */
  tenementPediment: {
    draw(kit, near) {
      const box = plain(kit, near);
      kit.use('concrete', OWN);
      sill(kit, near);
      box(X0 - 0.1, Y1, 0.08, X1 + 0.1, Y1 + 0.16, 0.16, 0.012);
      box(X0 - 0.18, Y1 + 0.16, 0.08, X1 + 0.18, Y1 + 0.23, 0.3, 0.012);
      gable(kit, near, X0 - 0.15, X1 + 0.15, Y1 + 0.23, 0.24, 0.24);
      if (near) for (const x of [X0 - 0.12, X1 + 0.02]) kit.box(x, Y1 - 0.08, 0.1, x + 0.1, Y1 + 0.16, 0.23, 0.02);
    },
  },
  /** A low arch of bricks on end with a keystone: hung in the color of the wall. */
  tenementArch: {
    draw(kit, near) {
      const box = plain(kit, near), rise = 0.24, many = 12;
      const head = (u: number): number => Y1 - rise * (2 * u - 1) ** 2;
      // Brick fills what the arch leaves of the square hole.
      kit.use('brick', OWN);
      for (let k = 0; k < (near ? many : 4); k++) {
        const n = near ? many : 4, [u, v] = [k / n, (k + 1) / n], [p, q] = [X0 + u * (X1 - X0), X0 + v * (X1 - X0)];
        flat(kit, [p, head(u), 0.1], [q, head(v), 0.1], [q, Y1 + 0.01, 0.1], [p, Y1 + 0.01, 0.1]);
      }
      kit.use('concrete', 0xb4aa94);
      sill(kit, near);
      box(MID - 0.085, Y1 - 0.08, 0.1, MID + 0.085, Y1 + 0.27, 0.19, 0.012);
      if (!near) return;
      kit.use('brick', 0x8d5a48);
      for (let k = 0; k < 13; k++) {
        const u = (k + 0.5) / 13, x = X0 - 0.06 + u * (X1 - X0 + 0.12);
        if (k === 6) continue;
        kit.put(x, head(u) - 0.01, 0.1, 0, () => kit.box(-0.038, 0, 0, 0.038, 0.24, 0.035, 0.004), 0, (u - 0.5) * 46);
      }
      kit.use('concrete', 0xb4aa94);
      for (const x of [X0 - 0.14, X1]) kit.box(x, head(0) - 0.07, 0.1, x + 0.14, head(0) + 0.06, 0.16, 0.01);
    },
  },
  /** A molded head with teeth and a rosette, as terracotta came from the catalog. */
  tenementHead: {
    draw(kit, near) {
      const box = plain(kit, near);
      kit.use('concrete', OWN);
      sill(kit, near);
      box(X0 - 0.1, Y1, 0.08, X1 + 0.1, Y1 + 0.3, 0.15, 0.012);
      box(X0 - 0.17, Y1 + 0.3, 0.08, X1 + 0.17, Y1 + 0.38, 0.27, 0.015);
      if (!near) return;
      for (let k = 0; k < 11; k++) kit.box(X0 - 0.06 + k * 0.104, Y1 + 0.23, 0.15, X0 - 0.01 + k * 0.104, Y1 + 0.3, 0.2, 0);
      for (const x of [X0 - 0.16, X1 + 0.05]) kit.box(x, Y1 - 0.14, 0.1, x + 0.11, Y1 + 0.3, 0.2, 0.025);
      kit.put(MID, Y1 + 0.12, 0.15, 0, () => kit.spin([[0.1, 0], [0.075, 0.035], [0.045, 0.02], [0.025, 0.05], [0, 0.055]], 0, 0, 0, 9), 90);
      for (const s of [-1, 1]) kit.tube([[MID + s * 0.12, Y1 + 0.08, 0.16], [MID + s * 0.24, Y1 + 0.16, 0.17], [MID + s * 0.36, Y1 + 0.09, 0.16]], 0.022, 4, 0.08, false);
    },
  },
  tenementSash: { small: true, draw: (kit) => sashes(kit, HOLE, OWN) },
  /** The same with a bar down the middle of each: two over two. */
  tenementTwo: {
    small: true,
    draw(kit) {
      sashes(kit, HOLE, OWN);
      kit.box(MID - 0.014, Y0, 0, MID + 0.014, (Y0 + Y1) / 2, 0.034, 0).box(MID - 0.014, (Y0 + Y1) / 2, 0, MID + 0.014, Y1, 0.068, 0);
    },
  },
  /** A course of stone at a floor line. */
  tenementBelt: {
    draw(kit, near) {
      kit.use('concrete', OWN);
      plain(kit, near)(0, -0.07, 0.08, B, 0.08, 0.17, 0.008);
      if (near) kit.box(0, 0.08, 0.08, B, 0.12, 0.2, 0);
    },
  },
  /** An air conditioner in the lower sash, hanging out over the sill. */
  tenementCooler: {
    small: true,
    draw(kit) {
      kit.use('enamel', 0xbbb9ad, { dirt: 1 }).box(MID - 0.32, Y0 + 0.01, -0.01, MID + 0.32, Y0 + 0.43, 0.42, 0.025);
      kit.use('polymer', 0x303234);
      for (let k = 0; k < 6; k++) kit.box(MID - 0.28, Y0 + 0.07 + k * 0.055, 0.42, MID + 0.28, Y0 + 0.095 + k * 0.055, 0.426, 0);
      kit.use('enamel', 0x8a887c).box(X0, Y0, 0, MID - 0.32, Y0 + 0.43, 0.06, 0).box(MID + 0.32, Y0, 0, X1, Y0 + 0.43, 0.06, 0);
    },
  },
  /** Two or three pots on a sill. */
  tenementPots: {
    small: true,
    draw(kit) {
      for (const [x, r] of [[0.5, 0.09], [0.82, 0.07], [1.16, 0.1]]) {
        kit.use('concrete', 0x9a5038).spin([[0, 0], [r * 0.7, 0], [r, r * 1.5], [0, r * 1.5]], x, Y0, 0.15, 8);
        kit.use('wood', 0x44602c).spin([[0, r * 1.4], [r * 1.5, r * 2.1], [r, r * 3], [0, r * 3.4]], x, Y0, 0.15, 7);
        kit.use('wood', 0xa8333a);
        if (r > 0.08) kit.box(x - 0.04, Y0 + r * 3, 0.17, x + 0.02, Y0 + r * 3 + 0.05, 0.23, 0.02);
      }
    },
  },
  /** The balcony of a fire escape, as wide as two bays. */
  tenementBalcony: {
    draw(kit, near) {
      const box = plain(kit, near), [a, c] = [0.14, 2 * B - 0.14];
      kit.use('enamel', OWN, { rough: 1.6, dirt: 0.9 });
      box(a, DECK + RAIL, OUT - 0.035, c, DECK + RAIL + 0.04, OUT, 0.004);
      if (!near) {
        box(a, DECK - 0.07, 0.12, c, DECK, OUT, 0);
        for (const x of [a, c - 0.05]) box(x, DECK, OUT - 0.05, x + 0.05, DECK + RAIL, OUT, 0);
        flat(kit, [a, DECK + 0.45, OUT], [c, DECK + 0.45, OUT], [c, DECK + 0.49, OUT], [a, DECK + 0.49, OUT]);
        return;
      }
      // A floor of flat bars, so that one sees through it.
      for (let k = 0; k < 8; k++) kit.box(a, DECK - 0.025, 0.14 + k * 0.102, c, DECK, 0.19 + k * 0.102, 0);
      for (const z of [0.13, OUT - 0.035]) kit.box(a, DECK - 0.07, z, c, DECK - 0.01, z + 0.035, 0);
      for (const x of [a, 1.2, 2.3, c - 0.035]) kit.box(x, DECK - 0.07, 0.11, x + 0.035, DECK - 0.025, OUT, 0);
      for (let k = 0; k <= 24; k++) kit.box(a + ((c - a - 0.018) * k) / 24, DECK, OUT - 0.026, a + ((c - a - 0.018) * k) / 24 + 0.018, DECK + RAIL, OUT - 0.008, 0);
      kit.box(a, DECK + 0.5, OUT - 0.03, c, DECK + 0.53, OUT - 0.004, 0);
      for (const x of [a, c - 0.03]) {
        for (const y of [DECK + 0.5, DECK + RAIL]) kit.box(x, y, 0.1, x + 0.03, y + 0.035, OUT, 0);
        for (let k = 1; k < 5; k++) kit.box(x + 0.006, DECK, 0.1 + k * 0.165, x + 0.024, DECK + RAIL, 0.118 + k * 0.165, 0);
      }
      // What holds it up.
      for (const x of [a + 0.12, B, c - 0.12]) {
        kit.tube([[x, DECK - 0.55, 0.12], [x, DECK - 0.06, OUT - 0.18]], 0.018, 4, 0, false);
        kit.box(x - 0.015, DECK - 0.6, 0.1, x + 0.015, DECK - 0.05, 0.13, 0);
      }
    },
  },
  tenementStairA: stair(false), tenementStairB: stair(true),
  /** The ladder that hangs over the sidewalk and slides down when somebody steps on it. */
  tenementDrop: {
    draw(kit, near) {
      kit.use('enamel', OWN, { rough: 1.6, dirt: 0.9 });
      const [x, z] = [2.7, OUT + 0.04];
      for (const w of [x, x + 0.4]) kit.tube([[w, DECK - 1.55, z], [w, DECK + 1.15, z]], 0.022, 4, 0, false);
      for (let k = 0; k < (near ? 9 : 2); k++) plain(kit, near)(x, DECK - 1.45 + k * (near ? 0.28 : 1.1), z - 0.01, x + 0.4, DECK - 1.42 + k * (near ? 0.28 : 1.1), z + 0.01, 0);
      if (near) kit.tube([[x + 0.4, DECK + 1.15, z], [x + 0.55, DECK + 1.3, z], [x + 0.62, DECK + 0.2, z]], 0.008, 4, 0.1, false);
    },
  },
  /** The front door over its steps: stone around it, a hood on brackets and a light over two leaves. Hung in the color of the wall. */
  tenementDoor: {
    draw(kit, near) {
      const box = plain(kit, near), [a, c] = [0.28, B - 0.28], top = 2.65;
      kit.use('brick', OWN);
      box(0, 0, -0.02, a, F, 0.11, 0); box(c, 0, -0.02, B, F, 0.11, 0); box(a, top, -0.02, c, F, 0.11, 0);
      kit.use('concrete', 0xb4aa94);
      if (near) for (const x of [a - 0.14, c]) box(x, 0, 0.08, x + 0.14, top, 0.22, 0.012);
      if (near) box(a - 0.2, top, 0.08, c + 0.2, top + 0.22, 0.26, 0.015);
      box(a - 0.26, top + 0.22, 0.08, c + 0.26, top + 0.32, 0.46, 0.015);
      kit.use('wood', 0x3a2419, { rough: 0.7 });
      box(a, 0, -0.02, c, 2.2, 0.03, 0);
      kit.use('enamel', 0x101214, { rough: 0.1 });
      if (near) box(a + 0.03, 2.27, -0.02, c - 0.03, top - 0.04, 0.02, 0);
      if (!near) return;
      kit.use('concrete', 0xb4aa94);
      for (const x of [a - 0.17, c + 0.05]) kit.box(x, top - 0.22, 0.2, x + 0.12, top + 0.2, 0.34, 0.03);
      gable(kit, true, a - 0.22, c + 0.22, top + 0.32, 0.24, 0.24);
      kit.use('wood', 0x4a3022, { rough: 0.6 });
      for (const x of [a, MID]) {
        const w = (c - a) / 2;
        framed(kit, [x + 0.01, 0.02, x + w - 0.01, 2.2], 0.09, 0.06);
        kit.box(x + 0.15, 0.2, 0.02, x + w - 0.15, 0.75, 0.05, 0.015);
        kit.use('enamel', 0x14181b, { rough: 0.08 }).box(x + 0.13, 0.95, 0.02, x + w - 0.13, 1.98, 0.035, 0);
        kit.use('enamel', 0x141414).box(x + w / 2 - 0.01, 0.95, 0.035, x + w / 2 + 0.01, 1.98, 0.05, 0);
        kit.use('wood', 0x4a3022, { rough: 0.6 });
      }
      kit.use('zinc', 0xb08a3c, { metal: 1, rough: 0.4 });
      for (const x of [MID - 0.07, MID + 0.05]) kit.box(x, 0.9, 0.05, x + 0.022, 1.1, 0.09, 0.008);
      kit.use('enamel', 0x141414);
      kit.box(MID - 0.012, 2.27, 0, MID + 0.012, top - 0.04, 0.04, 0);
    },
  },
  /** Iron bars over a window of the ground floor. */
  tenementGrille: {
    small: true,
    draw(kit) {
      kit.use('enamel', 0x121314, { rough: 1.5 });
      for (let k = 0; k <= 7; k++) { const x = X0 - 0.02 + (k * (X1 - X0 + 0.04)) / 7; kit.box(x - 0.01, Y0 - 0.02, 0.18, x + 0.01, Y1 - 0.25, 0.2, 0); }
      for (const y of [Y0 + 0.02, Y0 + 0.8, Y1 - 0.3]) kit.box(X0 - 0.06, y, 0.17, X1 + 0.06, y + 0.03, 0.19, 0);
      for (const x of [X0 - 0.06, X1 + 0.03]) for (const y of [Y0 + 0.02, Y1 - 0.3]) kit.box(x, y, 0.1, x + 0.03, y + 0.03, 0.19, 0);
    },
  },
  /** One meter of the crown: a frieze with panels, brackets, teeth, and a shelf far out. Pressed metal, painted. */
  tenementCornice: {
    both: true,
    draw(kit, near) {
      const box = plain(kit, near);
      kit.use('enamel', OWN, { rough: 1.5, dirt: 0.85 });
      box(0, -0.52, 0.05, 1, 0.06, 0.16, 0);
      box(0, 0.06, 0.05, 1, 0.24, 0.52, 0);
      box(0, 0.24, 0.05, 1, 0.34, 0.62, 0);
      box(0, 0.34, -0.15, 1, 0.5, 0.1, 0);
      if (!near) {
        box(0.05, -0.48, 0.16, 0.19, 0.06, 0.4, 0);
        return;
      }
      kit.box(0, -0.57, 0.05, 1, -0.5, 0.21, 0);
      // A long bracket, its scroll under the shelf.
      for (const x of [0.04]) {
        kit.box(x, -0.48, 0.14, x + 0.14, 0.06, 0.24, 0.012).box(x, -0.22, 0.14, x + 0.14, 0.06, 0.36, 0.02).box(x, -0.08, 0.14, x + 0.14, 0.06, 0.48, 0.02);
        kit.put(x + 0.07, -0.42, 0.24, 0, () => kit.spin([[0, -0.075], [0.07, -0.075], [0.07, 0.075], [0, 0.075]], 0, 0, 0, 8), 0, 90);
      }
      // A sunk panel between two of them, and the teeth over it.
      framed(kit, [0.28, -0.42, 0.9, -0.1], 0.04, 0.19);
      for (let k = 0; k < 7; k++) kit.box(0.24 + k * 0.11, -0.02, 0.16, 0.3 + k * 0.11, 0.06, 0.28, 0);
    },
  },
  /** The end of a crown: a bracket that reaches further down. */
  tenementEnd: {
    draw(kit, near) {
      const box = plain(kit, near);
      kit.use('enamel', OWN, { rough: 1.5, dirt: 0.85 });
      box(-0.1, -0.74, 0.05, 0.1, 0.06, 0.3, 0.02);
      box(-0.12, 0.34, 0.0, 0.12, 0.58, 0.64, 0.02);
      if (near) kit.box(-0.1, -0.2, 0.3, 0.1, 0.06, 0.5, 0.04).box(-0.07, -0.86, 0.05, 0.07, -0.74, 0.2, 0.03);
    },
  },
  /** A gable in the middle of the crown, over three meters, with the year's sunburst. */
  tenementCrest: {
    draw(kit, near) {
      const box = plain(kit, near);
      kit.use('enamel', OWN, { rough: 1.5, dirt: 0.85 });
      box(-1.45, 0.34, 0.3, 1.45, 0.48, 0.66, 0.012);
      gable(kit, near, -1.35, 1.35, 0.48, 0.55, 0.52);
      for (const x of [-1.45, 1.27]) box(x, 0.48, 0.34, x + 0.18, 0.72, 0.62, 0.02);
      if (!near) return;
      for (let k = 0; k < 7; k++) { const a = ((k - 3) * Math.PI) / 8; kit.tube([[0, 0.52, 0.53], [Math.sin(a) * 0.36, 0.52 + Math.cos(a) * 0.36, 0.53]], 0.017, 4, 0, false); }
    },
  },
  tenementCorner: cornerOf('brick'),
};

/** Walk-ups of five and six floors from 1870 to 1915: brick, two windows to a room, iron stairs down the front and a big tin cornice. */
export const tenement: Manner = {
  size: SIZE, glass: GLASS, like: 5, awake: 0.5, bare: 'oldbrick', corner: ['tenementCorner', 0.34],
  paints: [0x34483c, 0x4a3226, 0xc4b594, 0x17181a, 0x6b7a70, 0x5a2e24],
  parts: tenementParts,
  dress(cells, wall, front, about) {
    const rnd = dice(about.seed * 97 + 13);
    const stone = isStone(front.skin), lintel = stone ? [0, 1, 3][Math.floor(rnd() * 3)] : Math.floor(rnd() * 4);
    const trim = stone ? [front.skin, 0xcfc8b6][Math.floor(rnd() * 2)] : TRIM[lintel === 3 ? (rnd() < 0.6 ? 3 : 0) : Math.floor(rnd() * 3)];
    const frames = FRAMES[Math.floor(rnd() * 4)], two = rnd() < 0.55, iron = IRON[Math.floor(rnd() * 4)];
    // Which floor lines carry a course of stone: all, every second, or only the first and the last.
    const belts = Math.floor(rnd() * 3), escapes = front.street && front.bays >= 2 && front.floors >= 2 && rnd() < 0.93;
    const at = new Set<number>();
    if (escapes) {
      if (front.bays >= 7) at.add(1 + Math.floor(rnd() * (front.bays / 2 - 3))).add(Math.ceil(front.bays / 2) + Math.floor(rnd() * (front.bays / 2 - 2)));
      else at.add(Math.floor((front.bays - 2) / 2 + rnd() * 0.99));
    }
    const ground = front.street && !about.shops && front.y0 > 0.4 && front.y0 < 1.5, door = Math.floor(front.bays / 2);
    const put = (part: string, i: number, j: number, tint: number): void => cells.hang(part, wall, i, j, SIZE, tint);
    const busy = dice(front.seed * 31 + 7);
    for (let j = 0; j < front.floors; j++) for (let i = 0; i < front.bays; i++) {
      const r = busy();
      if (ground && j === 0 && i === door) {
        put('tenementDoor', i, j, front.skin);
        continue;
      }
      put(stone ? 'tenementStone' : 'tenementWall', i, j, front.skin);
      // Yards got the plain stone and nothing else.
      const head = front.street ? lintel : 0;
      put(LINTELS[head], i, j, head === 2 ? front.skin : trim);
      put(two ? 'tenementTwo' : 'tenementSash', i, j, frames);
      if (front.street && (belts === 0 ? j > 0 : belts === 1 ? j % 2 === 1 : j === 1 || (j === front.floors - 1 && j > 0))) put('tenementBelt', i, j, trim);
      if (ground && j === 0) put('tenementGrille', i, j, OWN);
      else if (r < 0.2) put('tenementCooler', i, j, OWN);
      else if (r < 0.27 && front.street) put('tenementPots', i, j, OWN);
    }
    // The lowest balcony is on the second floor of the house, which is the grid's first only over shops.
    const low = ground ? 1 : 0;
    for (const i of at) {
      for (let j = low; j < front.floors; j++) {
        put('tenementBalcony', i, j, iron);
        if (j < front.floors - 1) put(j % 2 ? 'tenementStairB' : 'tenementStairA', i, j, iron);
      }
      if (low < front.floors) put('tenementDrop', i, low, iron);
    }
  },
  crown(b, front, about) {
    const rnd = dice(about.seed * 53 + 5), long = Math.hypot(front.b[0] - front.a[0], front.b[1] - front.a[1]);
    const crest = rnd() < 0.45 && long > 5.5;
    line(b, front, front.y1, (k, many) => [
      ['tenementCornice', front.paint],
      ...(k === 0 ? [['tenementEnd', front.paint] as [string, number]] : []),
      ...(crest && k === Math.floor(many / 2) ? [['tenementCrest', front.paint] as [string, number]] : []),
    ]);
  },
  foot: {
    high: () => UP,
    draw(b, front, about) {
      const count = front.bays, long = Math.hypot(front.b[0] - front.a[0], front.b[1] - front.a[1]);
      const at = (Math.floor(count / 2) + 0.5) * (long / count), stone = about.seed % 2 ? 0x8a8272 : 0x6e5a4e;
      if (b.far) along(b, front, (kit) => {
        const box = plain(kit, false);
        kit.use('concrete', stone);
        box(0, 0, -0.1, long, UP - 0.1, 0.13, 0); box(0, UP - 0.1, -0.1, long, UP, 0.2, 0);
        for (let k = 0; k < 4; k++) box(at - 0.75, 0, 0.1, at + 0.75, (UP * (4 - k)) / 4, 0.4 + k * 0.28, 0);
      });
      if (b.near) fine(b, front, (kit) => {
        kit.use('enamel', 0x131415, { rough: 1.5 });
        // Rails down the steps, and low windows of the cellar behind bars.
        for (const x of [at - 0.72, at + 0.72]) {
          kit.tube([[x, UP + 0.9, 0.18], [x, UP + 0.85, 0.42], [x, 1.05, 1.22], [x, 0, 1.24]], 0.024, 5, 0.06);
          kit.box(x - 0.012, UP / 2, 0.8, x + 0.012, UP / 2 + 0.9, 0.824, 0);
        }
        for (let i = 0; i < count; i++) {
          const x = (i + 0.5) * (long / count);
          if (Math.abs(x - at) < 1.2) continue;
          kit.use('enamel', 0x0a0b0c, { rough: 0.15 }).box(x - 0.4, 0.14, 0.1, x + 0.4, UP - 0.2, 0.14, 0);
          kit.use('enamel', 0x131415, { rough: 1.5 });
          for (let k = 0; k <= 5; k++) kit.box(x - 0.4 + k * 0.16 - 0.008, 0.14, 0.15, x - 0.4 + k * 0.16 + 0.008, UP - 0.2, 0.17, 0);
        }
      });
    },
  },
  /** A band of stone, or of tin in the crown's paint, between the shops and the flats. */
  over(b, front, about) {
    if (!b.far || !front.street) return;
    const tin = about.seed % 3 === 0;
    along(b, front, (kit, long) => {
      const box = plain(kit, false), high = front.y1 - front.y0;
      kit.use(tin ? 'enamel' : 'concrete', tin ? front.paint : 0xb4aa94, { dirt: 0.8 });
      box(0, high - 0.16, -0.02, long, high + 0.06, 0.18, 0);
      box(0, high + 0.06, -0.02, long, high + 0.15, 0.3, 0);
    });
  },
};
