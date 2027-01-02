import type { Part } from '../cells.ts';
import { dice, plain, type Kit } from '../kit.ts';
import type { Manner } from './manner.ts';
import { flat } from './pieces.ts';
import { levelOf, line, onFront, pane, wallOf } from './tall.ts';
import { framed, holeOf, OWN } from './tools.ts';

// Midtown in the 1980s: granite in two colors, square punched windows, a tall base with arches and a top that steps up to a gable.
const SIZE: Manner['size'] = [3, 3.7], [B, F] = SIZE;
const GLASS: Manner['glass'] = [0.18, 0.2, 0.82, 0.8], HOLE = holeOf(SIZE, GLASS), [X0, Y0, X1, Y1] = HOLE, MID = B / 2;
const BASE = 15, LOBBY = 7;
const DARK = 'granite';

/** The frame and the mullions of a window. */
function window(kit: Kit): void {
  kit.use('enamel', 0x2a2e30, { rough: 0.4 });
  framed(kit, [X0, Y0, X1, Y1], 0.06, 0.07);
  kit.box(MID - 0.03, Y0, 0, MID + 0.03, Y1, 0.07, 0.004).box(X0, Y1 - 0.62, 0, X1, Y1 - 0.57, 0.065, 0.002);
}
const shaft: Part = {
  draw(kit, near) {
    const box = plain(kit, near);
    wallOf(kit, near, SIZE, HOLE, 0.16, 'polymer');
    if (!near) return;
    box(X0 - 0.04, Y0 - 0.1, 0.1, X1 + 0.04, Y0, 0.24, 0.012);
    box(X0, Y1, 0.1, X1, Y1 + 0.06, 0.2, 0.008);
    window(kit);
  },
};
/** The band in the darker stone at a floor, with its little square. */
const accent: Part = {
  draw(kit, near) {
    const box = plain(kit, near);
    kit.use(DARK, OWN, { rough: 0.35 });
    box(0, -0.18, 0.1, B, 0.22, near ? 0.2 : 0.24, 0.012);
    if (!near) return;
    kit.put(MID, 0.5, 0.17, 0, () => kit.box(-0.13, -0.13, 0, 0.13, 0.13, 0.04, 0.012), 0, 45);
  },
};
/** A round head over a window, with the corners of the square hole filled by stone. */
function arch(kit: Kit, near: boolean, y: number, z: number): void {
  const n = near ? 10 : 3, r = (X1 - X0) / 2, head = (u: number): number => y - r + Math.sqrt(Math.max(0, r * r - (u * 2 * r - r) ** 2));
  for (let k = 0; k < n; k++) {
    const [u, v] = [k / n, (k + 1) / n], [p, q] = [X0 + u * (X1 - X0), X0 + v * (X1 - X0)];
    flat(kit, [p, head(u), z], [q, head(v), z], [q, y, z], [p, y, z]);
  }
  if (near) for (let k = 0; k <= 12; k++) {
    const a = (Math.PI * k) / 12;
    kit.put(MID - Math.cos(a) * r, y - r + Math.sin(a) * r, z, 0, () => kit.box(-0.07, -0.03, 0, 0.07, 0.17, 0.05, 0.006), 0, 90 - (a * 180) / Math.PI);
  }
}

export const postmodern: Manner = {
  size: SIZE, glass: GLASS, like: 0, awake: 0.4, bare: 'oldbrick', corner: ['postmodernCorner', 0.7],
  walls: ({ seed }) => [0xc4a294, 0xc9b394, 0xbcb4aa, 0xb89080, 0xd0bfa6][seed % 5],
  paints: [0x6e3e36, 0x50504e, 0x7a4c3c, 0x3e5c54, 0x5a3c40],
  parts: {
    postmodernShaft: shaft,
    postmodernAccent: accent,
    postmodernCorner: { draw(kit, near) { kit.use('polymer', OWN); plain(kit, near)(-0.5, 0.002, -0.5, 0.5, 0.998, 0.5, 0.015); } },
    /** The base: darker stone, cut in courses, around a deeper window. */
    postmodernBase: {
      draw(kit, near) {
        const box = plain(kit, near);
        wallOf(kit, near, SIZE, HOLE, 0.34, DARK);
        if (!near) return;
        window(kit);
        kit.use('polymer', 0x2a2420);
        for (let y = 0.4; y < F; y += 0.62) {
          box(0, y, 0.34, X0, y + 0.02, 0.345, 0);
          box(X1, y, 0.34, B, y + 0.02, 0.345, 0);
        }
      },
    },
    postmodernArch: {
      draw(kit, near) {
        kit.use('polymer', OWN);
        arch(kit, near, Y1, near ? 0.17 : 0.24);
      },
    },
    postmodernCap: {
      both: true,
      draw(kit, near) {
        const box = plain(kit, near);
        kit.use('polymer', OWN);
        box(0, -0.1, -0.2, B, 1.1, 0.2, 0.012);
        kit.use(DARK, 0x5a3c36);
        box(0, 1.1, -0.24, B, 1.32, 0.34, 0.02);
      },
    },
  },
  dress(cells, wall, front, about) {
    const rnd = dice(about.seed * 19 + 2), every = 3 + Math.floor(rnd() * 4), dark = front.paint;
    const base = about.top > 40 ? BASE : LOBBY + F;
    for (let j = 0; j < front.floors; j++) {
      const y = levelOf(front, j), low = front.street && y < base, last = j === front.floors - 1;
      for (let i = 0; i < front.bays; i++) {
        const put = (part: string, tint: number): void => cells.hang(part, wall, i, j, SIZE, tint);
        put(low ? 'postmodernBase' : 'postmodernShaft', low ? dark : front.skin);
        if (!low && (levelOf(front, j - 1) < base || j % every === 0 || last)) put('postmodernAccent', dark);
        if (last || (low && levelOf(front, j + 1) >= base)) put('postmodernArch', low ? dark : front.skin);
      }
    }
  },
  crown(b, front, about) {
    line(b, front, 'postmodernCap', B, front.skin);
    const long = Math.hypot(front.b[0] - front.a[0], front.b[1] - front.a[1]);
    if (long < 9 || !b.near) return;
    // Steps up to a gable in the middle of the face, with a round window in it.
    const w = Math.min(long * 0.6, 14), mid = long / 2, skin = front.skin, round = dice(about.seed)() < 0.5;
    onFront(b.fine, front, () => {
      const kit = b.fine;
      kit.use('polymer', skin);
      kit.box(mid - w / 2, 1.2, -0.3, mid + w / 2, 2.8, 0.22, 0.03).box(mid - w / 3, 2.8, -0.3, mid + w / 3, 4.2, 0.22, 0.03);
      if (round) kit.tube([[mid - w / 4, 4.2, 0], [mid - w / 6, 5.4, 0], [mid, 5.9, 0], [mid + w / 6, 5.4, 0], [mid + w / 4, 4.2, 0]], 0.28, 8, 0.6);
      flat(kit, [mid - w / 4, 4.2, 0.2], [mid + w / 4, 4.2, 0.2], [mid, 6, 0.2]);
      flat(kit, [mid + w / 4, 4.2, -0.2], [mid - w / 4, 4.2, -0.2], [mid, 6, -0.2]);
      for (const s of [-1, 1]) kit.tube([[mid + (s * w) / 4, 4.2, 0], [mid, 6, 0]], 0.2, 4, 0, false);
      kit.use('enamel', 0x1c262c, { rough: 0.08 }).put(mid, 3.5, 0.2, 0, () => kit.spin([[1, 0], [0.9, 0.04], [0, 0.05]], 0, 0, 0, 24), 90);
      kit.use(DARK, 0x5a3c36);
      for (const [half, y] of [[w / 2, 2.8], [w / 3, 4.2]]) kit.box(mid - half - 0.15, y, -0.35, mid + half + 0.15, y + 0.2, 0.36, 0.02);
    });
  },
  foot: {
    high: () => LOBBY,
    draw(b, front, about) {
      const long = Math.hypot(front.b[0] - front.a[0], front.b[1] - front.a[1]), wide = long / front.bays, door = front.bays >= 3 ? Math.floor(front.bays / 2) : -1;
      const dark = front.paint, glow = dice(about.seed * 5)() < 0.5 ? 0xffd9a0 : 0xffe8c4;
      if (b.far) onFront(b.kit, front, () => {
        const kit = b.kit, box = plain(kit, true);
        kit.use(DARK, dark, { rough: 0.35 });
        pane(kit, 0, 0, long, LOBBY, 0.12);
        box(0, LOBBY - 0.35, 0, long, LOBBY + 0.1, 0.5, 0.03);
        kit.use(DARK, 0x3c302c, { rough: 0.3 });
        box(0, 0, 0, long, 0.8, 0.4, 0.02);
        for (let i = 0; i <= front.bays; i++) {
          const x = Math.min(long - 0.35, Math.max(0.35, i * wide));
          kit.use(DARK, dark, { rough: 0.35 });
          box(x - 0.35, 0.8, 0.1, x + 0.35, LOBBY - 0.35, 0.44, 0.03);
        }
        for (let i = 0; i < front.bays; i++) {
          const x = (i + 0.5) * wide, half = wide / 2 - 0.5, deep = i === door;
          kit.use('polymer', glow, { glow: deep ? 1.4 : 0.35 });
          pane(kit, x - half, deep ? 0 : 0.8, x + half, LOBBY - 1.3, 0.14);
          kit.use('enamel', 0x141a1e, { rough: 0.06 });
          pane(kit, x - half, deep ? 3 : 2.6, x + half, LOBBY - 1.3, 0.15);
          kit.use('zinc', 0xb08c50, { metal: 1, rough: 0.4 });
          for (let k = 0; k <= 3; k++) box(x - half + (k * half * 2) / 3 - 0.035, deep ? 0 : 0.8, 0.14, x - half + (k * half * 2) / 3 + 0.035, LOBBY - 1.3, 0.2, 0);
          box(x - half, 3, 0.14, x + half, 3.1, 0.21, 0);
          // Half a ring of dark stone over each opening.
          kit.use(DARK, dark, { rough: 0.35 });
          const points: [number, number, number][] = Array.from({ length: 9 }, (_, k) => [x - Math.cos((k * Math.PI) / 8) * half, LOBBY - 1.3 + Math.sin((k * Math.PI) / 8) * Math.min(half, 0.75), 0.2]);
          kit.tube(points, 0.13, 4, 0, false);
        }
      });
    },
  },
};
