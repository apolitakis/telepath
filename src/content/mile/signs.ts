import { mile, type House } from './plan.ts';
import { dice } from './tower.ts';

/** A sign over the street, in the city's own script. Many share a design, so that one picture holds all of them. */
export interface MileSign {
  at: [number, number, number];
  wide: number;
  high: number;
  /** Where it looks, in degrees: 0 is south, 90 is east. */
  yaw: number;
  seed: number;
  /** Bent tubes on a dark board, or a lit box. */
  kind: 'glow' | 'box';
  color: number;
  /** A blade that stands out from the wall and is read from both ends of the street. */
  both: boolean;
  wall: number;
}

/** Ten inks that neon comes in. No street has one of them only. */
export const NEON = [0xff1f3a, 0xffa01c, 0x20d4ff, 0x35ff8e, 0xff4fc4, 0x4f7dff, 0xffe14a, 0xf2f6ff, 0xff5a1c, 0xa57bff];
const BLADES = [[0.9, 3.2], [1.1, 4.6], [1.3, 6]] as const;
const BOARDS = [[2.4, 0.7], [3.4, 0.9], [5, 1.1]] as const;
const LARGE = [[2.6, 11], [3.2, 16], [7, 2.4], [9, 3]] as const;
/** How many designs there are of each size. */
const DESIGNS = 20;

/** The fronts of a house: where each begins, its turn, and how long it is. In the order north, east, south, west. */
export const frontsOf = ({ x0, z0, x1, z1 }: House): readonly (readonly [x: number, z: number, turn: number, long: number])[] =>
  [[x1, z0, 180, x1 - x0], [x1, z1, 90, z1 - z0], [x0, z1, 0, x1 - x0], [x0, z0, -90, z1 - z0]];
/** A place on a front: so far along it, and so far out. */
export const onSide = ([x, z, turn]: readonly [number, number, number, number], along: number, out: number): [x: number, z: number] => {
  const a = (turn * Math.PI) / 180;
  return [x + along * Math.cos(a) + out * Math.sin(a), z - along * Math.sin(a) + out * Math.cos(a)];
};

const MANY: Record<House['quarter'], number> = { money: 0.75, homes: 0.8, old: 1.25, works: 0.3 };

function hang(): MileSign[] {
  const out: MileSign[] = [];
  let last = 0;
  for (const h of mile().houses) {
    const rnd = dice(h.seed * 71 + 13);
    frontsOf(h).forEach((f, side) => {
      if (h.sides[side] !== 'street') return;
      const [, , turn, long] = f;
      const add = (size: readonly [number, number], group: number, along: number, y: number, blade: boolean): void => {
        const design = Math.floor(rnd() * DESIGNS);
        // Neighbors never have the same color.
        let hue = Math.floor(rnd() * NEON.length);
        if (hue === last) hue = (hue + 3) % NEON.length;
        last = hue;
        const gap = 0.35;
        const [x, z] = onSide(f, along, blade ? gap + size[0] / 2 : 0.24);
        const [wide, high] = size;
        out.push({ at: [x, y + high / 2, z], wide, high, yaw: blade ? turn + 90 : turn, seed: 1000 + group * DESIGNS + design, kind: group >= 6 || design % 5 < 3 ? 'glow' : 'box', color: NEON[hue], both: blade, wall: blade ? gap : 0.08 });
      };
      const much = MANY[h.quarter];
      for (let a = 2 + rnd() * 8; a < long - 3; a += 7 + (rnd() * 14) / much) {
        const k = Math.floor(rnd() * 3);
        const room = h.top - 4.6;
        if (rnd() < 0.55) {
          const size = BLADES[room > 7 ? k : 0];
          if (size[1] < room) add(size, k, a, 4.5 + rnd() * Math.min(5, room - size[1]), true);
        } else {
          const size = BOARDS[k];
          if (a + size[0] / 2 < long - 0.5 && a - size[0] / 2 > 0.5) add(size, 3 + k, a, 4.7, false);
        }
      }
      // Now and then something that the whole street can read.
      if (long > 16 && rnd() < 0.2 * much) {
        const k = Math.floor(rnd() * 4);
        const size = LARGE[k];
        const room = h.top - 9 - size[1];
        if (room > 0) add(size, 6 + k, 3 + size[0] / 2 + rnd() * (long - 6 - size[0]), 8.4 + rnd() * room, false);
      }
    });
  }
  return out;
}
let all: MileSign[] | null = null;
export const mileSigns = (): readonly MileSign[] => (all ??= hang());
