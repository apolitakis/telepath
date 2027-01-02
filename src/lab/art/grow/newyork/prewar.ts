import type { Part } from '../cells.ts';
import { dice, plain, type Kit } from '../kit.ts';
import type { About, Front, Manner } from './manner.ts';
import { levelOf, line, onFront, pane, wallOf } from './tall.ts';
import { framed, holeOf, OWN, sashes, type Hole } from './tools.ts';

const SIZE: Manner['size'] = [2.4, 3.1], [B, F] = SIZE;
const GLASS: Manner['glass'] = [0.24, 0.23, 0.76, 0.79], HOLE = holeOf(SIZE, GLASS), [X0, Y0, X1, Y1] = HOLE;
const LIME = 0xada28a, JOINT = 0x6f6757, TERRA = 0xcdbd9c, IRON = 0x1a1b1c, FRAMES = 0xd8d4c8, DARKFRAMES = 0x2b2622;
/** Limestone and terracotta are fine in the grain; the skin of concrete has the joints of its boards. */
const STONE = 'polymer';
const AWNINGS = [0x1f3b2c, 0x57201f, 0x1b2440, 0x16171a];
/** What of the one hole each kind of window leaves open. Brick fills the rest. */
const OPEN: Hole[] = [HOLE, [X0 + 0.11, Y0, X1 - 0.11, Y1], [X0 + 0.28, Y0 + 0.35, X1 - 0.28, Y1]];
const [PAIR, SINGLE, SMALL] = [0, 1, 2];
/** Rows of kinds from a corner to the middle of a front: the same from both ends, as architects drew them. */
const RHYTHMS = [[SINGLE, PAIR, PAIR, SMALL, SINGLE], [PAIR, SMALL, SINGLE, PAIR, SINGLE], [SINGLE, SINGLE, PAIR, SMALL, PAIR], [PAIR, SINGLE, SMALL, SINGLE, PAIR]];
/** The ground floor, over which two more floors are of limestone. */
const LOBBY = 4.2;
const BASE = LOBBY + 2 * F - 0.4;

const window = (kind: number, six: boolean, stone: boolean): Part => ({
  draw(kit, near) {
    const box = plain(kit, near), hole = OPEN[kind], [x0, y0, x1, y1] = hole, mid = (x0 + x1) / 2;
    const skin = stone ? STONE : 'brick', tint = stone ? LIME : OWN;
    wallOf(kit, near, SIZE, hole, 0.1, skin, stone && near ? JOINT : tint);
    if (stone) rustic(kit, near, hole);
    // A stone sill, and a brick between the two of a pair.
    kit.use(STONE, LIME);
    box(x0 - 0.08, y0 - 0.1, 0.05, x1 + 0.08, y0, stone ? 0.24 : 0.2, 0.012);
    if (kind === PAIR) {
      kit.use(skin, tint);
      if (near) kit.box(mid - 0.08, y0, 0, mid + 0.08, y1, 0.1, 0.006);
      else pane(kit, mid - 0.08, y0, mid + 0.08, y1, 0.17);
    }
    if (!near) return;
    // Bricks on end over the head, or a keystone where it is all stone.
    if (stone) { kit.use(STONE, LIME).box(mid - 0.09, y1, 0.14, mid + 0.09, y1 + 0.3, 0.2, 0.012); } else {
      kit.use('brick', 0xb49a8c);
      for (let x = x0 - 0.06; x < x1 + 0.02; x += 0.085) kit.box(x, y1 + 0.005, 0.08, x + 0.072, y1 + 0.22, 0.112, 0.004);
    }
    const color = six ? FRAMES : DARKFRAMES;
    const halves: Hole[] = kind === PAIR ? [[x0, y0, mid - 0.08, y1], [mid + 0.08, y0, x1, y1]] : [hole];
    for (const h of halves) {
      sashes(kit, h, color);
      if (!six || kind === SMALL) continue;
      // Six panes in each sash.
      const m = (h[1] + h[3]) / 2;
      for (const [a, c, out] of [[h[1], m, 0.03], [m, h[3], 0.065]]) {
        for (const k of [1, 2]) { const x = h[0] + ((h[2] - h[0]) * k) / 3; kit.box(x - 0.009, a, 0, x + 0.009, c, out, 0); }
        kit.box(h[0], (a + c) / 2 - 0.009, 0, h[2], (a + c) / 2 + 0.009, out - 0.002, 0);
      }
    }
  },
});
/** Blocks of limestone: deep joints between the courses. */
function rustic(kit: Kit, near: boolean, [x0, y0, x1, y1]: Hole): void {
  const rows = 6, h = F / rows;
  kit.use(STONE, LIME);
  for (let j = 0; j < rows; j++) {
    const [a, b] = [j * h + 0.04, (j + 1) * h - 0.04];
    const cut = b > y0 - 0.1 && a < y1;
    for (const [l, r] of cut ? [[0, x0 - 0.06], [x1 + 0.06, B]] : [[0, B]]) {
      if (near) {
        const m = l + (r - l) * (j % 2 ? 0.35 : 0.65);
        if (r - l > 0.9) kit.box(l, a, 0.08, m - 0.025, b, 0.17, 0.02).box(m + 0.025, a, 0.08, r, b, 0.17, 0.02);
        else kit.box(l, a, 0.08, r, b, 0.17, 0.02);
      } else if (j % 2) pane(kit, l, a, r, b, 0.19);
    }
  }
}
const parts: Record<string, Part> = {};
for (const [k, name] of ['Pair', 'Single', 'Small'].entries()) {
  parts[`prewar${name}`] = window(k, false, false);
  parts[`prewar${name}Six`] = window(k, true, false);
  parts[`prewar${name}Base`] = window(k, true, true);
}
const NAMES = ['Pair', 'Single', 'Small'];

export const prewar: Manner = {
  size: SIZE, glass: GLASS, like: 5, awake: 0.45, bare: 'oldbrick', corner: ['corner', 0.34],
  paints: [TERRA, 0xbcab8a, 0x566b5f, 0x8d7c68, 0xd8d0ba],
  parts: {
    ...parts,
    /** Terracotta around a window: a frame, a hood and what sits on it. */
    prewarTerra: {
      draw(kit, near) {
        const box = plain(kit, near);
        kit.use(STONE, TERRA);
        box(X0 - 0.14, Y1 + 0.18, 0.1, X1 + 0.14, Y1 + 0.34, 0.27, 0.015);
        for (const x of [X0 - 0.12, X1 + 0.01]) box(x, Y0, 0.1, x + 0.11, Y1 + 0.18, near ? 0.17 : 0.21, 0.012);
        if (!near) return;
        box(X0 - 0.01, Y1, 0.1, X1 + 0.01, Y1 + 0.18, 0.14, 0.01);
        const mid = (X0 + X1) / 2;
        for (let k = 0; k < 5; k++) kit.box(mid - 0.34 + k * 0.06, Y1 + 0.34 + k * 0.05, 0.1, mid + 0.34 - k * 0.06, Y1 + 0.39 + k * 0.05, 0.22, 0.01);
        kit.spin([[0, -0.01], [0.1, 0], [0.07, 0.05], [0, 0.07]], mid, Y1 + 0.44, 0.22, 10);
        for (const x of [X0 - 0.13, X1 - 0.01]) {
          kit.box(x, Y1 + 0.04, 0.14, x + 0.14, Y1 + 0.18, 0.26, 0.04);
          kit.box(x + 0.02, Y0 - 0.16, 0.1, x + 0.12, Y0, 0.2, 0.03);
        }
        for (let x = X0; x < X1; x += 0.11) kit.box(x, Y1 + 0.05, 0.13, x + 0.07, Y1 + 0.14, 0.17, 0.015);
      },
    },
    /** A balcony too small to stand on: a stone shelf on brackets and an iron rail. */
    prewarBalconette: {
      draw(kit, near) {
        const box = plain(kit, near), [a, b] = [X0 - 0.2, X1 + 0.2];
        kit.use(STONE, TERRA);
        box(a, Y0 - 0.18, 0.1, b, Y0 - 0.06, 0.58, 0.015);
        kit.use('enamel', IRON);
        box(a, Y0 + 0.62, 0.52, b, Y0 + 0.66, 0.56, 0.004);
        if (!near) { pane(kit, a, Y0 - 0.06, b, Y0 + 0.08, 0.54); return; }
        kit.box(a, Y0, 0.52, b, Y0 + 0.03, 0.56, 0);
        for (let k = 0; k <= 12; k++) { const x = a + ((b - a - 0.025) * k) / 12; kit.box(x, Y0 - 0.06, 0.53, x + 0.022, Y0 + 0.62, 0.55, 0); }
        for (const x of [a, b - 0.04]) kit.box(x, Y0 + 0.62, 0.1, x + 0.04, Y0 + 0.66, 0.55, 0).box(x, Y0, 0.1, x + 0.04, Y0 + 0.03, 0.55, 0);
        kit.use(STONE, TERRA);
        for (const x of [a + 0.14, b - 0.26]) kit.box(x, Y0 - 0.4, 0.1, x + 0.12, Y0 - 0.18, 0.28, 0.03).box(x, Y0 - 0.3, 0.1, x + 0.12, Y0 - 0.18, 0.48, 0.03);
      },
    },
    /** The sleeve of an air conditioner, through the wall under a window. */
    prewarSleeve: {
      draw(kit, near) {
        const box = plain(kit, near), mid = B / 2, [y0, y1] = [Y0 - 0.56, Y0 - 0.16];
        kit.use('zinc', 0x8e8a7e, { metal: 0.6 });
        box(mid - 0.34, y0, 0.08, mid + 0.34, y1, near ? 0.14 : 0.2, 0.008);
        if (!near) return;
        kit.use('enamel', 0x2a2a28);
        for (let y = y0 + 0.04; y < y1 - 0.03; y += 0.055) kit.box(mid - 0.3, y, 0.14, mid + 0.3, y + 0.02, 0.148, 0);
      },
    },
    /** A unit that somebody hung in the lower sash. */
    prewarUnit: {
      small: true,
      draw(kit) {
        const mid = (OPEN[PAIR][0] + B / 2) / 2;
        kit.use('enamel', 0xbdb9ac, { dirt: 1 }).box(mid - 0.23, Y0 + 0.01, -0.02, mid + 0.23, Y0 + 0.36, 0.4, 0.015);
        for (let k = 0; k < 6; k++) kit.box(mid - 0.2, Y0 + 0.05 + k * 0.045, 0.4, mid + 0.2, Y0 + 0.072 + k * 0.045, 0.41, 0);
        kit.use('rust', 0x453a30).box(mid - 0.18, Y0 - 0.03, 0.1, mid - 0.15, Y0, 0.36, 0).box(mid + 0.15, Y0 - 0.03, 0.1, mid + 0.18, Y0, 0.36, 0);
      },
    },
    /** A course of stone that runs around the house, with teeth under it. */
    prewarBelt: {
      draw(kit, near) {
        const box = plain(kit, near);
        kit.use(STONE, LIME);
        box(0, -0.16, 0.05, B, 0.02, 0.24, 0.012);
        box(0, 0.02, 0.05, B, 0.12, 0.36, 0.015);
        if (near) for (let k = 0; k < 14; k++) kit.box(0.03 + (k * B) / 14, -0.25, 0.1, 0.11 + (k * B) / 14, -0.16, 0.21, 0.01);
      },
    },
    /** Blocks of stone up the corner of the base, over the brick post that stands there. */
    prewarQuoin: {
      draw(kit, near) {
        const box = plain(kit, near);
        kit.use(STONE, LIME);
        if (!near) { box(-0.19, 0, -0.02, 0.02, F, 0.24, 0); return; }
        for (let j = 0; j < 6; j++) box(-0.19, (j * F) / 6 + 0.025, -0.02, 0.02, ((j + 1) * F) / 6 - 0.025, 0.19, 0.012);
        box(-0.17, 0, -0.02, 0.02, F, 0.17, 0);
      },
    },
    prewarCornice: {
      both: true,
      draw(kit, near) {
        const box = plain(kit, near);
        kit.use(STONE, OWN);
        box(0, -0.55, 0, B, -0.35, 0.18, 0.012);
        box(0, 0.05, -0.1, B, 0.2, 0.72, 0.015);
        box(0, 0.2, -0.1, B, 0.34, 0.86, 0.02);
        box(0, -0.35, -0.02, B, 0.05, 0.2, 0.01);
        // A low wall behind it hides the roof.
        box(0, 0.34, -0.25, B, 0.85, 0.08, 0.012);
        if (!near) return;
        for (let k = 0; k < 6; k++) {
          const x = 0.08 + (k * B) / 6;
          kit.box(x, -0.2, 0.18, x + 0.17, 0.05, 0.42, 0.03).box(x, -0.08, 0.18, x + 0.17, 0.05, 0.64, 0.025);
        }
        for (let k = 0; k < 24; k++) kit.box(0.02 + (k * B) / 24, -0.33, 0.18, 0.07 + (k * B) / 24, -0.23, 0.24, 0);
        kit.use(STONE, LIME).box(0, 0.85, -0.29, B, 0.95, 0.13, 0.015);
      },
    },
    /** The other way to end: brick, a panel in it, and a coping of stone. */
    prewarParapet: {
      both: true,
      draw(kit, near) {
        const box = plain(kit, near);
        kit.use('brick', OWN);
        box(0, -0.1, -0.25, B, 0.95, 0.12, 0.01);
        kit.use(STONE, LIME);
        box(0, 0.95, -0.3, B, 1.1, 0.2, 0.015);
        if (!near) return;
        box(0, -0.1, 0.1, B, 0.04, 0.19, 0.012);
        for (const [a, b, c, d] of [[0.4, 0.25, B - 0.4, 0.33], [0.4, 0.7, B - 0.4, 0.78], [0.4, 0.33, 0.48, 0.7], [B - 0.48, 0.33, B - 0.4, 0.7]]) kit.box(a, b, 0.1, c, d, 0.15, 0.008);
        kit.box(-0.12, 0.6, 0.1, 0.12, 0.95, 0.18, 0.03);
      },
    },
  },
  dress(cells, wall, front, about) {
    const rnd = dice(front.seed), taste = dice(about.seed * 17 + 3);
    const rhythm = RHYTHMS[Math.floor(taste() * RHYTHMS.length)], six = taste() < 0.5, sleeves = taste() < 0.5, terra = taste(), rails = taste();
    const top = front.y1 > about.top - 1.5, railed = 1 + Math.floor(taste() * 3);
    // Houses under eight floors have less limestone.
    const base = about.top > 24 ? BASE : LOBBY + F - 0.4;
    for (let i = 0; i < front.bays; i++) {
      const k = Math.min(i, front.bays - 1 - i), kind = front.bays < 3 ? SINGLE : rhythm[k % rhythm.length];
      for (let j = 0; j < front.floors; j++) {
        const y = levelOf(front, j), stone = y < base && front.street;
        const under = top ? front.floors - 1 - j : 9;
        const put = (part: string, tint = front.skin, dx = 0): void => cells.hang(part, wall, i, j, SIZE, tint, dx);
        put(`prewar${NAMES[kind]}${stone ? 'Base' : six ? 'Six' : ''}`);
        const r = rnd();
        if (kind !== SMALL) {
          if (sleeves && !stone) put('prewarSleeve', OWN);
          else if (!sleeves && r < 0.22) put('prewarUnit', OWN);
        }
        if (!front.street) continue;
        if (stone) {
          if (i === 0) put('prewarQuoin', OWN);
          if (i === front.bays - 1) put('prewarQuoin', OWN, 1 + 0.17 / B);
          continue;
        }
        // The course over the base, and the one under the top two floors.
        if ((y - F < base && front.y0 < base) || under === 1) put('prewarBelt', OWN);
        // Ornament where the eye goes: the first floor of brick and the top ones, on some rows of windows.
        const first = y - F < base && front.y0 < base;
        if (kind !== SMALL && ((first && terra < 0.8) || (under === 0 && terra > 0.2 && kind === PAIR) || (under === 1 && terra < 0.5) || (terra > 0.7 && k === 1))) put('prewarTerra', OWN);
        else if (kind === PAIR && rails < 0.55 && (under === 2 || j % 5 === railed) && k % 2 === 1) put('prewarBalconette', OWN);
      }
    }
  },
  crown(b, front, about) {
    const corniced = about.year < 1925 ? dice(about.seed * 5 + 1)() < 0.75 : dice(about.seed * 5 + 1)() < 0.2;
    // A setback has a plain wall and coping; the cornice is for the top of the house.
    const high = front.y1 > about.top - 1.5;
    line(b, front, high && corniced ? 'prewarCornice' : 'prewarParapet', B, high && corniced ? front.paint : front.skin);
  },
  over(b, front) {
    if (b.far) onFront(b.kit, front, (long) => {
      b.kit.use(STONE, LIME);
      const box = plain(b.kit, true), y = front.y1 - front.y0;
      box(0, y - 0.25, -0.05, long, y + 0.05, 0.22, 0.02);
      box(0, y + 0.05, -0.05, long, y + 0.14, 0.34, 0.015);
    });
  },
  foot: {
    high: () => LOBBY,
    draw: lobby,
  },
};

/** The ground floor of limestone over a plinth of granite, and on a front that is wide enough the way in. */
function lobby(b: Parameters<NonNullable<Manner['foot']>['draw']>[0], front: Front, about: About): void {
  const rnd = dice(about.seed * 13 + 7);
  const awning = rnd() < 0.55, color = AWNINGS[Math.floor(rnd() * AWNINGS.length)];
  const long = Math.hypot(front.b[0] - front.a[0], front.b[1] - front.a[1]), bay = long / front.bays;
  const door = front.bays >= 4 ? Math.floor(front.bays / 2) : -1, at = (door + 0.5) * bay;
  const [w, top] = [1.05, 3.1];
  const windows: number[] = [];
  for (let i = 0; i < front.bays; i++) if (door < 0 || Math.abs((i + 0.5) * bay - at) > w + 1) windows.push((i + 0.5) * bay);
  if (b.far) onFront(b.kit, front, () => {
    const kit = b.kit, box = plain(kit, true);
    kit.use(STONE, LIME);
    pane(kit, 0, 0, long, LOBBY, 0.1);
    for (let j = 0; j < 6; j++) box(0, 0.62 + j * 0.57, 0.05, door < 0 ? long : at - w - 0.35, 1.13 + j * 0.57, 0.15, 0);
    if (door >= 0) for (let j = 0; j < 6; j++) box(at + w + 0.35, 0.62 + j * 0.57, 0.05, long, 1.13 + j * 0.57, 0.15, 0);
    kit.use('granite', 0x5b5450);
    box(0, 0, 0, long, 0.6, 0.2, 0.01);
    for (const x of windows) {
      kit.use(STONE, LIME);
      box(x - 0.72, 1.02, 0.1, x + 0.72, 1.17, 0.28, 0.01); box(x - 0.72, 3.1, 0.1, x + 0.72, 3.34, 0.22, 0.01);
      kit.use('enamel', 0x0d1012, { rough: 0.1 });
      box(x - 0.6, 1.17, 0.1, x + 0.6, 3.1, 0.165, 0);
    }
    kit.use(STONE, LIME);
    box(0, LOBBY - 0.28, 0.05, long, LOBBY - 0.05, 0.28, 0.02); box(0, LOBBY - 0.05, 0.05, long, LOBBY + 0.08, 0.4, 0.02);
    if (door < 0) return;
    // The way in: a frame of carved stone, dark glass and two lamps.
    for (const x of [at - w - 0.35, at + w]) box(x, 0, 0.05, x + 0.35, top + 0.1, 0.32, 0.02);
    box(at - w - 0.45, top + 0.1, 0.05, at + w + 0.45, top + 0.5, 0.36, 0.02); box(at - w - 0.55, top + 0.5, 0.05, at + w + 0.55, top + 0.62, 0.48, 0.02);
    kit.use('enamel', 0x100e0c, { rough: 0.12 });
    box(at - w, 0, 0.05, at + w, top + 0.1, 0.16, 0);
    kit.use('polymer', 0xffdca8, { glow: 5 });
    for (const x of [at - w - 0.18, at + w + 0.18]) box(x - 0.09, 2.15, 0.34, x + 0.09, 2.52, 0.5, 0.01);
    if (!awning) return;
    // Canvas to the curb on four posts of brass.
    const out = 3.6, [l, r] = [at - w - 0.1, at + w + 0.1];
    kit.use('cloth', color);
    box(l, 2.92, 0.3, r, 3.02, out, 0.02); box(l, 2.62, out - 0.05, r, 3.02, out, 0.005);
    box(l, 2.72, 0.3, l + 0.04, 2.92, out, 0.005); box(r - 0.04, 2.72, 0.3, r, 2.92, out, 0.005);
    kit.use('zinc', 0xb08a3c, { metal: 1, rough: 0.4 });
    for (const x of [l + 0.05, r - 0.11]) for (const z of [1.7, out - 0.12]) box(x, 0, z, x + 0.06, 2.92, z + 0.06, 0.005);
  });
  if (!b.near) return;
  onFront(b.fine, front, () => {
    const kit = b.fine;
    for (const x of windows) {
      kit.use('enamel', IRON);
      framed(kit, [x - 0.6, 1.17, x + 0.6, 3.1], 0.06, 0.2);
      kit.box(x - 0.025, 1.17, 0.15, x + 0.025, 3.1, 0.2, 0).box(x - 0.6, 2.55, 0.15, x + 0.6, 2.6, 0.2, 0);
      // Bars on the lower panes.
      for (let k = 1; k < 8; k++) kit.box(x - 0.6 + k * 0.15, 1.17, 0.24, x - 0.588 + k * 0.15, 2.1, 0.255, 0);
      kit.box(x - 0.62, 2.08, 0.24, x + 0.62, 2.12, 0.26, 0);
    }
    if (door < 0) return;
    // Two leaves of glass in brass, their handles, and a light over them.
    kit.use('zinc', 0xb08a3c, { metal: 1, rough: 0.35 });
    for (const [a, c] of [[at - w + 0.06, at - 0.01], [at + 0.01, at + w - 0.06]]) {
      framed(kit, [a, 0.05, c, 2.45], 0.07, 0.17);
      kit.box(a, 0.05, 0.1, c, 0.35, 0.18, 0.01);
    }
    for (const x of [-0.12, 0.09]) kit.box(at + x, 0.9, 0.18, at + x + 0.03, 1.45, 0.23, 0.01);
    framed(kit, [at - w + 0.04, 2.52, at + w - 0.04, top + 0.06], 0.05, 0.17);
    for (let k = 1; k < 8; k++) kit.box(at - w + k * (w / 4) - 0.012, 2.52, 0.13, at - w + k * (w / 4) + 0.012, top, 0.16, 0);
    kit.use(STONE, TERRA);
    for (let x = at - w - 0.4; x < at + w + 0.35; x += 0.16) kit.box(x, top + 0.18, 0.36, x + 0.1, top + 0.4, 0.4, 0.02);
    kit.use('enamel', IRON);
    for (const x of [at - w - 0.18, at + w + 0.18]) kit.box(x - 0.11, 2.52, 0.32, x + 0.11, 2.62, 0.52, 0.02).box(x - 0.11, 2.08, 0.32, x + 0.11, 2.15, 0.52, 0.01).box(x - 0.02, 2.62, 0.3, x + 0.02, 2.75, 0.44, 0);
  });
}
