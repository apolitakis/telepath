import type { IslandHouse } from '../../../content/island/index.ts';
import type { Builder } from '../../../lab/art/grow/city.ts';
import { plain, type Kit } from '../../../lab/art/grow/kit.ts';
import { pane } from '../../../lab/art/grow/newyork/tall.ts';
import { glass, lettering, lids, onWall, rib, runs, type Landmark, type Run } from './common.ts';

// Grand Central Terminal: the south front with three great arched windows between paired columns, the clock under its sculpture, and copper roofs.
// And the slab behind it: an octagon with a grid of precast concrete, cut twice by open machine floors.
const STONE = 0xa2947a, COPPER = 0x6fa08a, PRECAST = 0xaca493;
/** The front looks downtown, from here across, at this z. */
const HALF = 42.8, Z = 44.1;

const at = (kit: Kit, pts: [number, number][], z: number): void => kit.face(...pts.map(([x, y]) => kit.vertex(x, y, z, 0, 0, 1)));

function front(kit: Kit): void {
  const box = plain(kit, true);
  kit.use('polymer', STONE);
  pane(kit, -HALF, 0, HALF, 33.5, 0.15);
  // The ground floor, cut in courses.
  for (let y = 0.5; y < 8; y += 1.25) box(-HALF, y, 0, HALF, y + 1.1, 0.55, 0);
  for (const x of [-34, -17, 0, 17, 34]) {
    kit.use('enamel', 0x15181a, { rough: 0.15 });
    box(x - 3.2, 0, 0.4, x + 3.2, 5.6, 0.62, 0);
    kit.use('enamel', 0xffd9a0, { glow: 1.5 });
    box(x - 2.8, 0.2, 0.4, x + 2.8, 4.6, 0.66, 0);
    kit.use('zinc', 0x8a6c3c, { metal: 1, rough: 0.4 });
    for (const k of [-2.8, -1.4, 0, 1.4, 2.8]) box(x + k - 0.06, 0, 0.5, x + k + 0.06, 5, 0.72, 0);
  }
  kit.use('polymer', STONE);
  box(-HALF, 8, 0, HALF, 9.2, 1.1, 0.04);
  for (const x of [-17, 0, 17]) {
    // The great window: glass with a warm hall behind it, a grid of iron, and a round head.
    const r = 5.2, foot = 9.2, spring = 21.5, round = (k: number): [number, number] => [x - Math.cos((k / 14) * Math.PI) * r, spring + Math.sin((k / 14) * Math.PI) * r];
    kit.use('enamel', 0x3a4a52, { rough: 0.08, glow: 0 });
    pane(kit, x - r, foot, x + r, spring, 0.2);
    for (let k = 0; k < 14; k++) at(kit, [[x, spring], round(k + 1), round(k)].toReversed() as [number, number][], 0.2);
    kit.use('enamel', 0xffc97a, { glow: 0.9 });
    for (let i = -2; i <= 2; i++) for (let y = foot + 0.5; y < spring - 1; y += 2.6) pane(kit, x + i * 2 - 0.75, y, x + i * 2 + 0.75, y + 2.1, 0.22);
    kit.use('zinc', 0x2b302c, { metal: 0.8, rough: 0.5 });
    for (let i = -2; i <= 2; i++) box(x + i * 2 - 0.1, foot, 0.2, x + i * 2 + 0.1, spring + Math.sqrt(r * r - 4 * i * i) - 0.1, 0.42, 0);
    for (let y = foot + 2.6; y <= spring; y += 2.6) box(x - r, y, 0.2, x + r, y + 0.14, 0.38, 0);
    kit.tube(Array.from({ length: 15 }, (_, k): [number, number, number] => [x + (round(k)[0] - x) * 0.55, spring + (round(k)[1] - spring) * 0.55, 0.35]), 0.12, 4, 0, false);
    // The stone around the arch and its keystone.
    kit.use('polymer', STONE);
    kit.tube(Array.from({ length: 15 }, (_, k): [number, number, number] => [...round(k), 0.4]), 0.55, 6, 0, false);
    box(x - 0.8, spring + r - 0.4, 0.3, x + 0.8, spring + r + 1.6, 1.25, 0.15);
  }
  // Pairs of fluted columns between the windows.
  for (const c of [-25.5, -8.5, 8.5, 25.5]) for (const x of [c - 1.35, c + 1.35]) {
    kit.use('polymer', 0xab9f85);
    kit.spin([[1.25, 0], [1.25, 0.5], [1, 0.9], [1.02, 6], [0.84, 16.4], [1.15, 17.1], [1.2, 17.5]], x, 9.2, 1.5, 12);
    box(x - 1.25, 26.6, 0.2, x + 1.25, 27.2, 2.75, 0);
  }
  // The wings at both ends.
  for (const s of [-1, 1]) {
    for (const x of [31, 38.5]) { kit.use('polymer', STONE); box(s * x - 1.1, 9, 0, s * x + 1.1, 27, 0.75, 0.05); }
    kit.use('enamel', 0x262c30, { rough: 0.1 });
    for (const [y0, y1] of [[10.5, 16], [18, 25]]) { box(s * 34.75 - 2, y0, 0, s * 34.75 + 2, y1, 0.3, 0); }
  }
  kit.use('polymer', STONE);
  box(-HALF, 27.2, 0, HALF, 28.6, 2.9, 0.05);
  box(-HALF, 28.6, 0, HALF, 29.6, 2.2, 0.05);
  box(-HALF, 29.6, 0, HALF, 33.6, 0.9, 0.03);
  box(-HALF, 33.6, 0, HALF, 34.5, 1.5, 0.05);
  for (let x = -40; x <= 40; x += 2.2) box(x, 28.9, 2.2, x + 0.9, 29.5, 2.6, 0);
  kit.use('zinc', 0x3d3326, { metal: 0.9, rough: 0.4, glow: 0.35 });
  lettering(kit, 'GRAND CENTRAL TERMINAL', 0, 30.6, 0.95, 1.7);
  // The clock and the group over it: Mercury with his arms out, two who lie beside, and an eagle's wings behind.
  kit.use('polymer', STONE);
  box(-7, 34.5, -0.5, 7, 36, 1.8, 0.2);
  box(-3.4, 36, -0.5, 3.4, 40, 1.5, 1);
  kit.put(0, 38, 1.5, 0, () => kit.spin([[2.7, 0], [2.7, 0.35], [2.2, 0.4]], 0, 0, 0, 20), 90);
  kit.use('enamel', 0xfff2c8, { glow: 2 });
  kit.put(0, 38, 1.95, 0, () => kit.spin([[2.2, 0], [0.01, 0.02]], 0, 0, 0, 20), 90);
  kit.use('enamel', 0x14140f);
  box(-0.09, 38, 1.98, 0.09, 39.7, 2.02, 0); box(0, 37.91, 1.98, 1.3, 38.09, 2.02, 0);
  kit.use('polymer', 0x958870);
  box(-0.8, 40, 0, 0.8, 43, 1.1, 0.4); box(-0.45, 43, 0.15, 0.45, 44, 0.95, 0.4); box(-1.1, 43.85, 0.3, 1.1, 44.1, 0.8, 0.1);
  for (const s of [-1, 1]) {
    kit.put(s * 0.7, 42.4, 0.5, 0, () => kit.box(0, -0.25, -0.25, 2.6, 0.25, 0.25, 0.2), 0, s > 0 ? 22 : 158);
    // The wings of the eagle behind.
    for (let k = 0; k < 4; k++) kit.put(s * 1, 40.3 + k * 0.5, -0.1, 0, () => kit.box(0, -0.2, -0.15, 4.6 - k * 0.7, 0.2, 0.15, 0.1), 0, s > 0 ? 12 + k * 7 : 168 - k * 7);
    // The two who lie beside the clock.
    kit.put(s * 3.2, 37.3, 0.8, 0, () => kit.box(0, -0.6, -0.6, 4, 0.6, 0.6, 0.5), 0, s > 0 ? -22 : 202);
    box(s * 3.6 - 0.5, 37.6, 0.3, s * 3.6 + 0.5, 39.4, 1.3, 0.45);
  }
}

function stone(b: Builder, r: Run): void {
  const many = Math.max(1, Math.round(r.long / 4.5)), m = r.long / many;
  onWall(b.kit, r.a, r.b, () => {
    b.kit.use('polymer', STONE);
    for (let i = 0; i <= many; i++) rib(b.kit, Math.max(0, i * m - 0.9), r.y0, Math.min(r.long, i * m + 0.9), r.y1, 0.35);
    for (let y = r.y0; y < r.y1; y += 7) pane(b.kit, 0, y, r.long, Math.min(r.y1, y + 2), 0.2);
    plain(b.kit, false)(0, r.y1 - 0.9, 0, r.long, r.y1 + 0.3, 0.8, 0);
  });
  glass(b, r, 0, r.long, r.y0, r.y1, m / 2, 7, STONE, r.seed, 0.3);
}

function build(b: Builder, h: IslandHouse): void {
  if (!b.far) return;
  for (const r of runs(h)) {
    // Where the front stands, the front is the wall.
    if (r.y0 < 30 && r.a[1] > Z - 1.5 && r.b[1] > Z - 1.5 && r.a[0] < r.b[0]) continue;
    stone(b, r);
  }
  b.kit.use('zinc', COPPER, { metal: 0.25, rough: 0.7 });
  lids(b.kit, h);
  b.kit.put(0, 0, Z, 0, () => front(b.kit));
  // The roof of copper over the front, which slopes up behind the parapet.
  b.kit.use('zinc', COPPER, { metal: 0.25, rough: 0.6 });
  for (const [x0, x1] of [[-HALF, -8], [8, HALF]]) {
    const pts: [number, number, number][] = [[x0, 34.3, Z - 1], [x1, 34.3, Z - 1], [x1, 39, Z - 9], [x0, 39, Z - 9]];
    b.kit.face(...pts.map((p) => b.kit.vertex(...p, 0, 0.86, 0.5)));
  }
}

export const terminal: Landmark = { build, far: { wall: STONE, bay: 4.5 } };

function slab(b: Builder, h: IslandHouse): void {
  if (!b.far) return;
  const top = h.top;
  for (const r of runs(h)) {
    const many = Math.max(1, Math.round(r.long / 1.9)), m = r.long / many;
    const floors = Math.max(1, Math.round((r.y1 - r.y0) / 3.95)), f = (r.y1 - r.y0) / floors;
    // Two bands where one looks into the machines.
    const plant = [top * 0.36, top * 0.72].filter((y) => y > r.y0 && y + 8 < r.y1);
    onWall(b.kit, r.a, r.b, () => {
      b.kit.use('concrete', PRECAST);
      for (let j = 0; j <= floors; j++) pane(b.kit, 0, Math.max(r.y0, r.y0 + j * f - 0.6), r.long, Math.min(r.y1, r.y0 + j * f + 0.6), 0.12);
      for (let i = 0; i <= many; i++) rib(b.kit, Math.max(0, i * m - 0.22), r.y0, Math.min(r.long, i * m + 0.22), r.y1, 0.34);
      for (const y of plant) {
        b.kit.use('enamel', 0x1b1d20);
        pane(b.kit, 0, y, r.long, y + 8, 0.4);
        b.kit.use('concrete', PRECAST);
        for (let x = 1; x < r.long; x += 5) rib(b.kit, x - 0.5, y, x + 0.5, y + 8, 0.55);
        plain(b.kit, false)(0, y - 0.8, 0, r.long, y, 0.7, 0);
        plain(b.kit, false)(0, y + 8, 0, r.long, y + 8.8, 0.7, 0);
      }
      b.kit.use('concrete', PRECAST);
      if (r.y1 > top - 1) plain(b.kit, false)(0, r.y1 - 7, 0, r.long, r.y1 + 1, 0.5, 0);
    });
    glass(b, r, 0, r.long, r.y0, r.y1, m, f, 0x3a3f42, r.seed, 0.36);
  }
  b.kit.use('concrete', 0x77746c);
  lids(b.kit, h);
}

export const slabTower: Landmark = { build: slab, far: { wall: PRECAST, bay: 1.9 } };
