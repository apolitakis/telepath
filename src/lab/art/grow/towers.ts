import { CORNER } from '../../corner.ts';
import type { Front, Windows } from './glass.ts';
import { dice, type Kit } from './kit.ts';

type P2 = [number, number];

/** How a tower's outside is built. */
interface Style {
  bay: number;
  floor: number;
  kind: 0 | 1;
  awake: number;
  wall: number;
  /** Posts that stand out from the glass: every how many bays, how far, how wide. */
  post: [every: number, out: number, wide: number];
  /** The edge of every floor: every how many floors, how far out, how high. */
  slab: [every: number, out: number, high: number];
  metal: number;
}

const STYLES: Style[] = [
  { bay: 1.5, floor: 4, kind: 0, awake: 0.42, wall: 0x2a3034, post: [1, 0.22, 0.07], slab: [1, 0.05, 0.22], metal: 0x5a5f64 },
  { bay: 3, floor: 3.9, kind: 0, awake: 0.34, wall: 0x1d2024, post: [1, 0.75, 0.55], slab: [1, 0.35, 0.8], metal: 0x77736b },
  { bay: 3.1, floor: 2.95, kind: 1, awake: 0.36, wall: 0x8d8778, post: [3, 0.5, 0.35], slab: [1, 0.06, 0.12], metal: 0x857f72 },
  { bay: 1.5, floor: 4.1, kind: 0, awake: 0.30, wall: 0x14191d, post: [6, 1.1, 0.35], slab: [3, 0.25, 0.35], metal: 0x34383c },
  { bay: 2.6, floor: 3, kind: 1, awake: 0.40, wall: 0x6f7674, post: [2, 0.25, 0.25], slab: [1, 0.9, 0.18], metal: 0x8b8b86 },
  { bay: 2, floor: 4.2, kind: 0, awake: 0.5, wall: 0x3a3530, post: [2, 0.4, 0.2], slab: [1, 0.6, 0.12], metal: 0x4b4640 },
];

/** A closed outline, counterclockwise from above when x is right and z is toward you. */
const rect = (w: number, d: number): P2[] => [[-w, d], [w, d], [w, -d], [-w, -d]];
function chamfer(w: number, d: number, c: number): P2[] {
  return [[-w + c, d], [w - c, d], [w, d - c], [w, -d + c], [w - c, -d], [-w + c, -d], [-w, -d + c], [-w, d - c]];
}
function cross(w: number, a: number): P2[] {
  return [[-a, w], [a, w], [a, a], [w, a], [w, -a], [a, -a], [a, -w], [-a, -w], [-a, -a], [-w, -a], [-w, a], [-a, a]];
}
function round(r: number, sides: number): P2[] {
  return Array.from({ length: sides }, (_, i) => [Math.sin(((i + 0.5) / sides) * Math.PI * 2) * r, Math.cos(((i + 0.5) / sides) * Math.PI * 2) * r]);
}

/** One stretch of tower: windows, posts and floors around an outline. */
function shaft(kit: Kit, windows: Windows, x: number, z: number, outline: P2[], y0: number, y1: number, s: Style, seed: number): void {
  const floors = Math.max(1, Math.round((y1 - y0) / s.floor));
  const floor = (y1 - y0) / floors;
  let u = 0;
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % outline.length];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const bays = Math.max(1, Math.round(long / s.bay));
    const bay = long / bays;
    const front: Front = { bay, floor, kind: s.kind, seed: seed * 17 + (s.kind ? i : 0), awake: s.awake, far: 1, wall: s.wall };
    windows.pane([x + a[0], z + a[1]], [x + b[0], z + b[1]], y0, y1, front, u);
    u += bays;
    const turn = (Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / Math.PI;
    kit.put(x + a[0], 0, z + a[1], turn, () => {
      kit.use('concrete', s.metal, { rough: 0.8 });
      const [every, out, wide] = s.post;
      for (let k = 0; k <= bays; k += every) kit.box(k * bay - wide / 2, y0, -0.1, k * bay + wide / 2, y1 + 0.4, out, 0.03);
      const [often, far, high] = s.slab;
      for (let k = 0; k <= floors; k += often) kit.box(-far * 0.4, y0 + k * floor - high * 0.35, -0.1, long + far * 0.4, y0 + k * floor + high * 0.65, far, 0.03);
    });
  });
}

/** A flat roof with a parapet over an outline. */
function roof(kit: Kit, x: number, z: number, outline: P2[], y: number, tint: number): void {
  kit.use('concrete', tint);
  const mid = kit.vertex(x, y, z, 0, 1, 0);
  const ids = outline.map(([a, b]) => kit.vertex(x + a, y, z + b, 0, 1, 0));
  ids.forEach((id, i) => kit.face(mid, id, ids[(i + 1) % ids.length]));
}

/** What gathers on top: machines, masts, lamps for aircraft, dishes and a crane to wash the windows. */
function crown(kit: Kit, x: number, z: number, w: number, y: number, rnd: () => number, mast: number): void {
  kit.use('concrete', 0x6a6a68);
  kit.box(x - w * 0.55, y, z - w * 0.45, x + w * 0.35, y + 5 + rnd() * 4, z + w * 0.5, 0.05);
  kit.use('zinc', 0xffffff);
  for (let i = 0; i < 9; i++) {
    const [a, b, s] = [x + (rnd() - 0.5) * w * 1.6, z + (rnd() - 0.5) * w * 1.6, 1 + rnd() * 2];
    kit.box(a - s, y, b - s * 0.7, a + s, y + 1.4 + rnd() * 2, b + s * 0.7, 0.05);
  }
  // The arm of the window-cleaning crane reaches past the edge.
  const side = rnd() > 0.5 ? 1 : -1;
  kit.use('worn', 0xb0a48c);
  kit.box(x + side * w * 0.5 - 1, y, z + w * 0.4, x + side * w * 0.5 + 1, y + 3.5, z + w * 0.4 + 2, 0.05);
  kit.tube([[x + side * w * 0.5, y + 3.3, z + w * 0.4 + 1], [x + side * w * 0.8, y + 6.5, z + w * 0.9], [x + side * w * 0.95, y + 5.6, z + w + 2.6]], 0.28, 5);
  const top = y + mast;
  kit.use('worn', 0x8a3b30);
  const [mx, mz] = [x - w * 0.1, z];
  if (mast > 6) {
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) kit.tube([[mx + a * 1.1, y + 4, mz + b * 1.1], [mx + a * 0.2, top * 0.75 + y * 0.25, mz + b * 0.2], [mx, top, mz]], 0.13, 4);
    for (let h = y + 5; h < top - 6; h += 2.4) {
      const r = 1.1 * (1 - ((h - y) / mast) * 0.95);
      kit.box(mx - r, h, mz - r, mx + r, h + 0.12, mz + r, 0.01);
    }
    for (let i = 0; i < 5; i++) kit.put(mx, y + mast * (0.35 + 0.1 * i), mz, i * 77, () => kit.use('enamel', 0xd8d8d4).spin([[0, 0], [0.7, 0.12], [1.1, 0.4]], 1.2, 0, 0, 12));
  }
  kit.use('polymer', 0xff2b1c, { glow: 26 });
  kit.box(mx - 0.35, top, mz - 0.35, mx + 0.35, top + 0.7, mz + 0.35, 0.1);
  for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) kit.box(x + a * w - 0.25, y + 1.2, z + b * w - 0.25, x + a * w + 0.25, y + 1.7, z + b * w + 0.25, 0.05);
}

/** Every tower that isn't ours, near to far. */
export function skyline(kit: Kit, windows: Windows): void {
  kit.pen.dirt = 0.6;
  const extra: [number, number, number, number][] = [[-120, -190, 40, 260], [120, -200, 38, 220], [4, -330, 46, 300], [-60, -330, 50, 330], [90, -330, 50, 280], [-150, -90, 40, 170], [140, -60, 40, 200], [-64, 24, 30, 160], [66, 40, 30, 190]];
  [...CORNER.far, ...extra].forEach(([x, z, wide, high], i) => {
    const rnd = dice(i * 101 + 7);
    const w = wide / 2;
    const s = STYLES[[4, 0, 3, 2, 1, 0, 5, 2, 4, 3, 2, 1][i % 12]];
    const shape = i % 6;
    const seed = i + 1;
    let top: P2[] = rect(w, w);
    kit.use('concrete', s.metal);
    if (shape === 0 || s.kind === 1) {
      // Homes: four wings around a stair.
      top = s.kind === 1 ? cross(w, w * 0.45) : chamfer(w, w, w * 0.25);
      shaft(kit, windows, x, z, rect(w, w), 0, 16, { ...STYLES[1], awake: 0.7 }, seed + 300);
      roof(kit, x, z, rect(w, w), 16, 0x55534e);
      shaft(kit, windows, x, z, top, 16, high, s, seed);
    } else if (shape === 1) {
      // Set back twice on its way up.
      const [a, b] = [high * 0.45, high * 0.78];
      shaft(kit, windows, x, z, chamfer(w, w, 3), 0, a, s, seed);
      roof(kit, x, z, chamfer(w, w, 3), a, 0x55534e);
      shaft(kit, windows, x, z, chamfer(w * 0.8, w * 0.8, 3), a, b, s, seed + 40);
      roof(kit, x, z, chamfer(w * 0.8, w * 0.8, 3), b, 0x55534e);
      shaft(kit, windows, x, z, (top = chamfer(w * 0.55, w * 0.55, 2)), b, high, s, seed + 80);
    } else if (shape === 2) shaft(kit, windows, x, z, (top = round(w, 28)), 0, high, s, seed);
    else if (shape === 3) {
      // Two slabs with a gap that glows.
      shaft(kit, windows, x - w * 0.55, z, rect(w * 0.42, w), 0, high, s, seed);
      shaft(kit, windows, x + w * 0.55, z, rect(w * 0.42, w), 0, high * 0.92, s, seed + 40);
      kit.use('concrete', 0x3a3c40).box(x - w * 0.15, 0, z - w * 0.7, x + w * 0.15, high * 0.95, z + w * 0.7);
      roof(kit, x + w * 0.55, z, rect(w * 0.42, w), high * 0.92, 0x55534e);
      top = rect(w * 0.42, w);
      roof(kit, x - w * 0.55, z, top, high, 0x55534e);
    } else {
      top = shape === 4 ? chamfer(w, w * 0.8, w * 0.3) : rect(w, w * 0.85);
      shaft(kit, windows, x, z, top, 0, high, s, seed);
    }
    if (shape !== 3 || s.kind === 1) roof(kit, x, z, top, high, 0x55534e);
    crown(kit, shape === 3 && s.kind === 0 ? x - w * 0.55 : x, z, w * (shape === 1 ? 0.5 : shape === 3 ? 0.4 : 0.8), high, rnd, 14 + rnd() * 30);
  });
}
