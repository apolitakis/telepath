import type { Part } from '../cells.ts';
import { dice, plain, type Kit } from '../kit.ts';
import type { About, Front, Manner } from './manner.ts';
import { levelOf, line, onFront, pane } from './tall.ts';
import { framed, holeOf, OWN, type Hole } from './tools.ts';

// The glass runs from floor to floor: from far off a tower then shows its piers, unbroken. The panel under each window is hung over it.
const SIZE: Manner['size'] = [2.8, 3.7], [B, F] = SIZE;
const GLASS: Manner['glass'] = [0.2, 0.03, 0.8, 0.97], HOLE = holeOf(SIZE, GLASS), [X0, , X1] = HOLE;
/** The sill of the windows, and their head. */
const SILL = 1.18, HEAD = F - 0.16;
const STONE = 'polymer', BRONZE = 0x9a7a45;
/** How high the stone base reaches, and the ground floor without shops. */
const BASE = 10.5, LOBBY = 6.2;

/** A pier from each side of the bay. Two of them make one between neighbors. */
function piers(kit: Kit, near: boolean, deep: number): void {
  kit.use(STONE, OWN);
  if (near) {
    const box = plain(kit, near);
    for (const [a, b, c, d] of [[0, X0 - 0.14, X0 - 0.14, X0], [X1 + 0.14, B, X1, X1 + 0.14]]) {
      box(a, 0, -0.02, b, F, deep, 0.015);
      box(c, 0, -0.02, d, F, deep - 0.14, 0.012);
    }
    return;
  }
  pane(kit, 0, 0, X0, F, deep);
  pane(kit, X1, 0, B, F, deep);
  // The sides that face the window throw the shadow that draws the pier.
  kit.face(kit.vertex(X0, 0, 0, 1, 0, 0), kit.vertex(X0, F, 0, 1, 0, 0), kit.vertex(X0, F, deep, 1, 0, 0), kit.vertex(X0, 0, deep, 1, 0, 0));
  kit.face(kit.vertex(X1, 0, deep, -1, 0, 0), kit.vertex(X1, F, deep, -1, 0, 0), kit.vertex(X1, F, 0, -1, 0, 0), kit.vertex(X1, 0, 0, -1, 0, 0));
}
/** Two windows side by side in frames of dark metal. */
function pair(kit: Kit, y0: number, y1: number): void {
  const mid = B / 2;
  kit.use('enamel', 0x262a27);
  kit.box(mid - 0.07, y0, -0.02, mid + 0.07, y1, 0.1, 0.006);
  for (const [a, b] of [[X0, mid - 0.07], [mid + 0.07, X1]]) {
    framed(kit, [a, y0, b, y1], 0.055, 0.07);
    const m = y0 + (y1 - y0) * 0.52;
    kit.box(a, m - 0.03, 0, b, m + 0.03, 0.075, 0);
  }
}
/** The panel of cast metal under a window, recessed between the piers. */
const spandrel = (kind: number): Part => ({
  draw(kit, near) {
    const box = plain(kit, near), mid = B / 2;
    kit.use('enamel', OWN, { rough: 1.6 });
    if (!near) {
      pane(kit, X0, 0, X1, SILL, 0.16);
      pane(kit, X0, SILL - 0.14, X1, SILL, 0.2);
      return;
    }
    box(X0, -0.08, -0.02, X1, SILL, 0.08, 0.006);
    box(X0, SILL - 0.1, 0, X1, SILL, 0.17, 0.01);
    box(X0, -0.08, 0, X1, 0.04, 0.13, 0.008);
    for (const [a, b] of [[X0 + 0.08, mid - 0.06], [mid + 0.06, X1 - 0.08]]) {
      const cx = (a + b) / 2, w = (b - a) / 2;
      framed(kit, [a, 0.14, b, SILL - 0.2], 0.035, 0.11);
      // Chevrons, flutes or a sunburst.
      if (kind === 0) for (let k = 0; k < 4; k++) for (const s of [-1, 1]) kit.put(cx + (s * w) / 2.2, 0.28 + k * 0.17, 0.08, 0, () => kit.box(-w * 0.46, -0.025, 0, w * 0.46, 0.025, 0.04, 0.005), 0, -s * 24);
      else if (kind === 1) for (let k = 0; k < 7; k++) kit.box(a + 0.08 + (k * (b - a - 0.2)) / 6, 0.22, 0.07, a + 0.12 + (k * (b - a - 0.2)) / 6, SILL - 0.28 - Math.abs(k - 3) * 0.07, 0.125, 0.008);
      else {
        for (let k = 0; k < 7; k++) kit.put(cx, 0.22, 0.08, 0, () => kit.box(0.14, -0.018, 0, Math.min(w - 0.1, 0.62), 0.018, 0.035, 0), 0, 12 + k * 26);
        kit.spin([[0, -0.01], [0.12, 0], [0.1, 0.03], [0, 0.04]], cx, 0.22, 0.1, 10);
      }
    }
  },
});
const bay = (base: boolean): Part => ({
  draw(kit, near) {
    const box = plain(kit, near);
    piers(kit, near, base ? 0.46 : 0.34);
    if (base) {
      // A band of stone under a tall window.
      kit.use(STONE, OWN);
      if (near) box(X0, -0.08, -0.02, X1, 0.55, 0.26, 0.015);
      else pane(kit, X0, 0, X1, 0.55, 0.26);
    }
    if (!near) return;
    const y0 = base ? 0.55 : SILL;
    pair(kit, y0, HEAD);
    kit.use(STONE, OWN);
    box(X0, HEAD, -0.02, X1, F, 0.16, 0.01);
    box(X0, y0 - 0.08, 0, X1, y0 + 0.02, base ? 0.36 : 0.22, 0.012);
    if (!base) return;
    // Joints cut into the piers of the base.
    kit.use('polymer', 0x4a453c);
    for (let y = 0.35; y < F; y += 0.6) kit.box(0, y, 0.462, X0 - 0.14, y + 0.025, 0.466, 0).box(X1 + 0.14, y, 0.462, B, y + 0.025, 0.466, 0);
  },
});

export const limestone: Manner = {
  size: SIZE, glass: GLASS, like: 0, awake: 0.38, bare: 'oldbrick', corner: ['limestoneCorner', 0.85],
  paints: [0x3f5a4c, 0x4a3a2a, 0x2c2e31, 0x5c4034, 0x35483f],
  // Warm pale gray to buff, as it is when it was cleaned.
  walls: ({ seed }) => [0xbab1a0, 0xb2ada2, 0xc0b49a, 0xada595, 0xc2bbab][seed % 5],
  parts: {
    limestoneBay: bay(false),
    limestoneBase: bay(true),
    limestoneChevron: spandrel(0),
    limestoneFlute: spandrel(1),
    limestoneSunburst: spandrel(2),
    limestoneCorner: {
      draw(kit, near) {
        kit.use(STONE, OWN);
        plain(kit, near)(-0.5, 0.002, -0.5, 0.5, 0.998, 0.5, 0);
      },
    },
    /** The last window under a setback ends in steps, with a carved panel over it. */
    limestoneHead: {
      draw(kit, near) {
        const box = plain(kit, near), mid = B / 2;
        kit.use(STONE, OWN);
        for (const [x, y] of [[0.44, HEAD - 0.22], [0.22, HEAD - 0.44]]) {
          box(X0, y, -0.02, X0 + x, y + 0.22, 0.22, 0.012);
          box(X1 - x, y, -0.02, X1, y + 0.22, 0.22, 0.012);
        }
        box(X0, HEAD, -0.02, X1, F, 0.24, 0.012);
        if (!near) return;
        for (let k = 0; k < 5; k++) kit.box(mid - 0.5 + k * 0.22, HEAD - 0.06, 0.24, mid - 0.38 + k * 0.22, F - 0.02 - Math.abs(k - 2) * 0.03, 0.3, 0.015);
      },
    },
    /** The stone cap on the base, before the shaft begins. */
    limestoneBand: {
      draw(kit, near) {
        const box = plain(kit, near);
        kit.use(STONE, OWN);
        box(0, F - 0.3, -0.02, B, F + 0.06, 0.56, 0.02);
        box(0, F + 0.06, -0.02, B, F + 0.2, 0.68, 0.02);
        if (near) for (let k = 0; k < 12; k++) kit.box(0.05 + (k * B) / 12, F - 0.44, 0.44, 0.16 + (k * B) / 12, F - 0.3, 0.53, 0.012);
      },
    },
    /** The flat crest on top of a setback: every pier goes on past the roof and steps in. */
    limestoneCrest: {
      both: true,
      draw(kit, near) {
        const box = plain(kit, near);
        kit.use(STONE, OWN);
        box(0, -0.1, -0.2, B, 0.75, 0.18, 0.012);
        for (const [x, s] of [[0, 1], [B, -1]]) for (const [w, h, out] of near ? [[0.56, 1.1, 0.36], [0.4, 1.55, 0.4], [0.2, 1.95, 0.44]] : [[0.5, 1.2, 0.36], [0.26, 1.95, 0.44]]) box(Math.min(x, x + s * w), -0.35, -0.1, Math.max(x, x + s * w), h, out, 0.015);
        if (!near) return;
        box(0, 0.75, -0.24, B, 0.85, 0.24, 0.012);
        // A fan of carved leaves in the middle.
        const mid = B / 2;
        for (let k = -3; k <= 3; k++) kit.put(mid, 0.05, 0.18, 0, () => kit.box(-0.045, 0.1, 0, 0.045, 0.62 - Math.abs(k) * 0.06, 0.07, 0.02), 0, k * 20);
        for (const x of [0.07, B - 0.16]) kit.box(x, 0.2, 0.44, x + 0.09, 1.7, 0.47, 0.012);
      },
    },
  },
  dress(cells, wall, front, about) {
    const taste = dice(about.seed * 23 + 11);
    const relief = ['limestoneChevron', 'limestoneFlute', 'limestoneSunburst'][Math.floor(taste() * 3)];
    const base = about.top > 30 ? BASE : LOBBY;
    for (let j = 0; j < front.floors; j++) {
      const y = levelOf(front, j), low = front.street && y < base;
      const last = j === front.floors - 1;
      for (let i = 0; i < front.bays; i++) {
        const put = (part: string, tint = front.skin): void => cells.hang(part, wall, i, j, SIZE, tint);
        put(low ? 'limestoneBase' : 'limestoneBay');
        if (!low) put(relief, front.paint);
        if (!front.street) continue;
        if (low && levelOf(front, j + 1) >= base) put('limestoneBand');
        else if (last && !low) put('limestoneHead');
      }
    }
  },
  crown(b, front) {
    line(b, front, 'limestoneCrest', B, front.skin);
  },
  over(b, front) {
    if (b.far) onFront(b.kit, front, (long) => {
      b.kit.use(STONE, front.skin);
      const box = plain(b.kit, true), y = front.y1 - front.y0;
      box(0, y - 0.45, -0.05, long, y + 0.05, 0.4, 0.02);
      box(0, y + 0.05, -0.05, long, y + 0.22, 0.6, 0.02);
    });
  },
  foot: {
    high: () => LOBBY,
    draw: hall,
  },
};

/** A ground floor of two stories in stone, and the portal with its bronze doors. */
function hall(b: Parameters<NonNullable<Manner['foot']>['draw']>[0], front: Front, about: About): void {
  const long = Math.hypot(front.b[0] - front.a[0], front.b[1] - front.a[1]), wide = long / front.bays;
  const door = front.bays >= 4 ? Math.floor(front.bays / 2) : -1, at = (door + 0.5) * wide;
  const w = 1.7, top = 4.2;
  const windows: Hole[] = [];
  for (let i = 0; i < front.bays; i++) {
    const x = (i + 0.5) * wide, half = wide * 0.31;
    if (door < 0 || Math.abs(x - at) > w + 0.6 + half) windows.push([x - half, 1.15, x + half, 5.05]);
  }
  const glow = dice(about.seed * 3 + 2)() < 0.7;
  if (b.far) onFront(b.kit, front, () => {
    const kit = b.kit, box = plain(kit, true);
    kit.use(STONE, front.skin);
    pane(kit, 0, 0, long, LOBBY, 0.14);
    for (let i = 0; i <= front.bays; i++) {
      const x = i * wide;
      if (door < 0 || Math.abs(x - at) > w + 0.6) box(Math.max(0, x - 0.38), 0.9, 0.05, Math.min(long, x + 0.38), LOBBY - 0.5, 0.42, 0.015);
    }
    box(0, LOBBY - 0.5, 0.05, long, LOBBY - 0.1, 0.44, 0.02); box(0, LOBBY - 0.1, 0.05, long, LOBBY + 0.08, 0.62, 0.02);
    kit.use('granite', 0x77706a);
    box(0, 0, 0, long, 0.9, 0.44, 0.015);
    for (const [x0, y0, x1, y1] of windows) {
      kit.use('enamel', 0x0d1114, { rough: 0.08 });
      box(x0, y0, 0.1, x1, y1, 0.21, 0);
      kit.use('enamel', 0x2a2620);
      box((x0 + x1) / 2 - 0.05, y0, 0.2, (x0 + x1) / 2 + 0.05, y1, 0.24, 0); box(x0, 3.4, 0.2, x1, 3.52, 0.25, 0);
    }
    if (door < 0) return;
    // The portal: frames that step back into the wall, and a crest over them.
    kit.use(STONE, front.skin);
    for (const [k, out] of [[0, 0.62], [1, 0.5], [2, 0.38]]) {
      const inner = w + 0.6 - k * 0.2, h = top + 0.6 - k * 0.2;
      for (const s of [-1, 1]) box(Math.min(at + s * inner, at + s * (inner - 0.2)), 0, 0.1, Math.max(at + s * inner, at + s * (inner - 0.2)), h, out, 0.015);
      box(at - inner, h - 0.2, 0.1, at + inner, h, out, 0.015);
    }
    for (const [half, y, h] of [[1.6, top + 0.6, 0.35], [1.1, top + 0.95, 0.3], [0.5, top + 1.25, 0.3]]) box(at - half, y, 0.1, at + half, y + h, 0.6, 0.02);
    kit.use('zinc', BRONZE, { metal: 1, rough: 0.5 });
    box(at - w, 0, 0.05, at + w, top, 0.18, 0);
    kit.use('enamel', 0x14100c, { rough: 0.1 });
    for (const [a, c] of [[-w + 0.12, -0.6], [-0.48, 0.48], [0.6, w - 0.12]]) box(at + a, 0.35, 0.18, at + c, 2.75, 0.24, 0);
    kit.use('polymer', 0xffd9a0, { glow: glow ? 3 : 0.6 });
    box(at - w + 0.2, 3.15, 0.18, at + w - 0.2, top - 0.25, 0.24, 0);
    kit.use('polymer', 0xffdca8, { glow: 6 });
    for (const s of [-1, 1]) box(at + s * (w + 0.9) - 0.13, 2.6, 0.5, at + s * (w + 0.9) + 0.13, 3.15, 0.7, 0.02);
  });
  if (!b.near) return;
  onFront(b.fine, front, () => {
    const kit = b.fine;
    for (const [x0, y0, x1, y1] of windows) {
      kit.use('zinc', BRONZE, { metal: 1, rough: 0.6 });
      framed(kit, [x0, y0, x1, y1], 0.09, 0.26);
      for (let k = 1; k < 4; k++) kit.box(x0 + ((x1 - x0) * k) / 4 - 0.015, 3.52, 0.2, x0 + ((x1 - x0) * k) / 4 + 0.015, y1, 0.25, 0);
      kit.use(STONE, front.skin).box(x0 - 0.1, y0 - 0.15, 0.1, x1 + 0.1, y0, 0.48, 0.015);
    }
    if (door < 0) return;
    kit.use('zinc', BRONZE, { metal: 1, rough: 0.35 });
    for (const [a, c] of [[-w + 0.12, -0.6], [-0.48, -0.01], [0.01, 0.48], [0.6, w - 0.12]]) {
      framed(kit, [at + a, 0.06, at + c, 2.8], 0.07, 0.29);
      kit.box(at + a, 0.06, 0.18, at + c, 0.4, 0.3, 0.01).box(at + a, 1.02, 0.28, at + c, 1.09, 0.33, 0.01);
    }
    // The grille of the light over the doors.
    for (let k = 0; k <= 12; k++) kit.put(at, 3.05, 0.22, 0, () => kit.box(0.1, -0.012, 0, 0.98, 0.012, 0.03, 0), 0, k * 15);
    kit.box(at - w + 0.1, 2.95, 0.18, at + w - 0.1, 3.06, 0.28, 0.01);
    for (const s of [-1, 1]) {
      const x = at + s * (w + 0.9);
      kit.box(x - 0.17, 3.15, 0.46, x + 0.17, 3.28, 0.74, 0.03).box(x - 0.17, 2.47, 0.46, x + 0.17, 2.6, 0.74, 0.03).box(x - 0.03, 3.28, 0.4, x + 0.03, 3.5, 0.58, 0.01);
    }
  });
}
