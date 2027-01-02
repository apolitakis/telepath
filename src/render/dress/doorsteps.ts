import type { HouseMake } from '../../content/city/index.ts';
import { entry } from './district.ts';
import { cooler, posters } from './night.ts';
import { lerp, Shape, type Mat, type Paint, type V3 } from './shape.ts';

/** What people find at street level in each district, where there is no shop: stoops, loading docks, sliding doors, factory gates. One piece is about 3.5 m wide and has its middle at 0. */

const STEEL: Paint = { mat: 'steel', color: 0x6d7074 };
const BLACK: Paint = { mat: 'steel', color: 0x17191a };
const IRON: Paint = { mat: 'paint', color: 0x1a1d1c };
const STONE: Paint = { mat: 'concrete', color: 0x86796a };
const WOOD: Paint = { mat: 'wood', color: 0x5a4436 };
const DARKWOOD: Paint = { mat: 'wood', color: 0x33271f };
const ZINC: Paint = { mat: 'steel', color: 0x8f9394 };
const SAME: V3 = [0, 0, 0];
const light = (color: number): Paint => ({ mat: 'neon', color });
const WARM = [0xffd9a0, 0xffc27a, 0xffe3bf] as const;

/** What the wall behind it all is made of. */
export const STREET_WALL: Record<HouseMake, Mat> = { iron: 'paint', mill: 'brick', brick: 'brick', stone: 'concrete', timber: 'boards', pencil: 'concrete', shed: 'sheet', estate: 'plaster' };

/** A pane with a room behind it, in a frame. */
function glazed(s: Shape, x0: number, y0: number, x1: number, y1: number, frame: Paint, panes: [across: number, up: number], seed: number, z = 0.02, tint = 0xffffff): void {
  s.grid(1, 1, (u, v) => [lerp(x0, x1, u), lerp(y0, y1, v), z], { mat: 'pane', color: tint, uv: (u, v) => [(u - 0.5) * (x1 - x0) + 16 * (seed % 61), (v - 0.5) * (y1 - y0)] }, () => [0, 0, -9]);
  for (const [a, b, c, d] of [[x0 - 0.07, y0 - 0.07, x0, y1 + 0.07], [x1, y0 - 0.07, x1 + 0.07, y1 + 0.07], [x0, y0 - 0.07, x1, y0], [x0, y1, x1, y1 + 0.07]]) s.box(a, b, 0, c, d, 0.12, frame, 0.008);
  for (let k = 1; k < panes[0]; k++) { const x = lerp(x0, x1, k / panes[0]); s.box(x - 0.016, y0, z, x + 0.016, y1, 0.09, frame, 0.004); }
  for (let k = 1; k < panes[1]; k++) { const y = lerp(y0, y1, k / panes[1]); s.box(x0, y - 0.016, z, x1, y + 0.016, 0.085, frame, 0.004); }
}

/** A lamp beside a door. */
function lamp(s: Shape, x: number, y: number, z: number, tint: number): void {
  s.box(x - 0.05, y - 0.02, z - 0.02, x + 0.05, y + 0.3, z + 0.03, IRON, 0.01);
  s.box(x - 0.06, y + 0.02, z + 0.06, x + 0.06, y + 0.24, z + 0.18, light(tint), 0.01);
  s.box(x - 0.075, y + 0.24, z + 0.02, x + 0.075, y + 0.28, z + 0.2, IRON, 0.008);
  s.box(x - 0.075, y - 0.01, z + 0.02, x + 0.075, y + 0.02, z + 0.2, IRON, 0.008);
}

const pot = (s: Shape, x: number, z: number, k: number, size = 1): void => s.put([x, 0, z], [0, k * 71, 0], size, () => {
  s.lathe([[0.1, 0], [0.15, 0.24], [0.16, 0.26], [0.14, 0.26], [0.13, 0.2], [0, 0.2]], [{ mat: 'plaster', color: 0x8a4c34 }, { mat: 'concrete', color: 0x6a6c68 }, { mat: 'lacquer', color: 0x2c4658 }][k % 3] as Paint, { round: 12 });
  s.put([0, 0.2, 0], SAME, k % 2 ? 0.5 : 0.7, () => s.thing(k % 3 ? 'plant-low' : 'plant-tall'));
});

/** Steps up to a door that is a little better than its street, with an iron rail on each side. */
function stoop(s: Shape, seed: number, door: number): void {
  const [n, rise, run, w] = [6, 0.165, 0.27, 0.72];
  const top = n * rise;
  for (let k = 0; k < n; k++) {
    s.box(-w, 0, 0, w, top - k * rise, 0.35 + k * run, STONE, 0.012);
    s.box(-w - 0.03, top - k * rise - 0.045, 0, w + 0.03, top - k * rise, 0.38 + k * run, { mat: 'concrete', color: 0x988b7a }, 0.012);
  }
  const foot = 0.35 + (n - 1) * run;
  for (const m of [-1, 1]) {
    const x = m * (w + 0.05);
    s.tube([[x, top + 0.9, 0.06], [x, top + 0.9, 0.36], [x, 0.95, foot + 0.02]], 0.025, IRON, 8);
    for (let k = 0; k <= 9; k++) { const z = lerp(0.1, foot, k / 9), y = z < 0.36 ? top : lerp(top, 0.1, (z - 0.36) / (foot - 0.36)); s.tube([[x, y, z], [x, y + 0.88, z]], 0.01, IRON, 5); }
    s.box(x - 0.05, 0, foot - 0.02, x + 0.05, 1.12, foot + 0.08, IRON, 0.015);
    s.ball([x, 1.18, foot + 0.03], 0.065, IRON, 10);
    if (seed % 3 === 0) pot(s, x + m * 0.25, 0.9, seed + m + 2, 0.9);
  }
  s.put([0, top, 0], SAME, 1, () => {
    const paint: Paint = { mat: 'lacquer', color: door };
    // A frame of stone with a shelf over it, glass over the door, panels in it.
    for (const m of [-1, 1]) s.box(m > 0 ? 0.56 : -0.8, 0, 0, m > 0 ? 0.8 : -0.56, 2.72, 0.16, STONE, 0.015);
    s.box(-0.88, 2.72, 0, 0.88, 2.92, 0.22, STONE, 0.02);
    s.box(-0.98, 2.92, 0, 0.98, 3.02, 0.38, STONE, 0.02);
    s.box(-0.56, 0, 0, 0.56, 2.15, 0.05, paint, 0.008);
    for (const m of [-1, 1]) for (const [a, b] of [[0.18, 0.72], [0.86, 1.98]]) s.box(m > 0 ? 0.06 : -0.48, a, 0.05, m > 0 ? 0.48 : -0.06, b, 0.075, paint, 0.012);
    s.box(-0.012, 0.02, 0.05, 0.012, 2.13, 0.062, BLACK, 0);
    s.ball([0.1, 1.02, 0.11], 0.035, { mat: 'metal', color: 0xb08d4a }, 10);
    s.box(-0.14, 1.12, 0.05, -0.06, 1.16, 0.08, { mat: 'metal', color: 0xb08d4a }, 0.005);
    s.box(-0.56, 2.2, 0.01, 0.56, 2.68, 0.03, { mat: 'lightbox', color: WARM[seed % 3] === 0xffd9a0 ? 0x9a7a4c : 0x8a6a42 }, 0);
    for (let k = 0; k < 5; k++) { const a = (k / 4) * Math.PI; s.tube([[0, 2.2, 0.05], [Math.cos(a) * 0.54, 2.2 + Math.sin(a) * 0.46, 0.05]], 0.012, IRON, 4); }
    for (const m of seed % 2 ? [-1, 1] : [1]) lamp(s, m * 0.95, 1.75, 0.02, WARM[seed % 3]);
  });
}

/** The window of a front room behind an iron grille, and a small yard fenced off from the sidewalk. */
function parlor(s: Shape, w: number, seed: number): void {
  for (const x of [-w / 4, w / 4]) {
    glazed(s, x - 0.48, 1.35, x + 0.48, 3.15, { mat: 'paint', color: 0x26292a }, [1, 2], seed + Math.round(x * 3), 0.02, 0xffe2c0);
    s.box(x - 0.64, 1.14, 0, x + 0.64, 1.28, 0.26, STONE, 0.015);
    s.box(x - 0.66, 3.22, 0, x + 0.66, 3.46, 0.16, STONE, 0.015);
    if (seed % 3) for (let k = 0; k <= 7; k++) s.tube([[x - 0.46 + k * 0.131, 1.3, 0.16], [x - 0.46 + k * 0.131, 2.5, 0.16]], 0.009, IRON, 4);
    // The cellar has one too.
    s.box(x - 0.42, 0.25, 0, x + 0.42, 0.85, 0.02, BLACK, 0);
    for (let k = 0; k < 6; k++) s.box(x - 0.38 + k * 0.14, 0.25, 0.02, x - 0.36 + k * 0.14, 0.85, 0.05, IRON, 0);
  }
  const z = 0.95, n = Math.round(w / 0.13);
  for (const y of [0.16, 0.86]) s.box(-w / 2 + 0.05, y, z - 0.015, w / 2 - 0.05, y + 0.03, z + 0.015, IRON, 0.004);
  for (let k = 0; k <= n; k++) { const x = lerp(-w / 2 + 0.06, w / 2 - 0.06, k / n); s.tube([[x, 0.02, z], [x, 0.98, z]], 0.008, IRON, 4); if (k % 2 === 0) s.ball([x, 1, z], 0.018, IRON, 5); }
  if (seed % 2) s.put([w * 0.2, 0, 0.45], [0, seed * 40, 0], 1, () => s.thing('bags'));
  else for (const k of [0, 1, 2]) pot(s, -w * 0.3 + k * w * 0.28, 0.5, seed + k);
}

/** A dock where trucks unloaded cotton, and a door of steel that rolls up. */
function dock(s: Shape, w: number, seed: number, paint: number): void {
  const a = Math.min(w / 2 - 0.35, 1.5);
  s.box(-a - 0.25, 0, 0, a + 0.25, 1, 0.95, { mat: 'concrete', color: 0x5c5a55 }, 0.03);
  s.box(-a - 0.27, 0.86, 0.9, a + 0.27, 1.02, 0.99, { mat: 'rust', color: 0x5e5048 }, 0.01);
  for (const x of [-a + 0.15, 0, a - 0.15]) s.box(x - 0.1, 0.35, 0.95, x + 0.1, 0.85, 1.05, { mat: 'rubber', color: 0x101011 }, 0.03);
  if (seed % 2) s.grid(1, 44, (u, v) => [lerp(-a, a, u), lerp(1, 3.35, v), 0.05 + 0.014 * Math.abs(Math.sin(v * 69))], { mat: 'shutter', color: [0x59615f, 0x6b5b4e, 0x4a5660][seed % 3] }, () => [0, 0, -9]);
  else {
    // Folding doors of wood, with glass on top.
    for (let k = 0; k < 4; k++) { const [x0, x1] = [lerp(-a, a, k / 4) + 0.015, lerp(-a, a, (k + 1) / 4) - 0.015]; s.box(x0, 1, 0, x1, 2.3, 0.07, { mat: 'lacquer', color: paint }, 0.01); s.box(x0 + 0.09, 1.15, 0.07, x1 - 0.09, 2.15, 0.09, { mat: 'lacquer', color: paint }, 0.012); glazed(s, x0 + 0.07, 2.4, x1 - 0.07, 3.28, { mat: 'lacquer', color: paint }, [1, 2], seed + k, 0.02, 0xffdcb0); }
  }
  // A roof of iron and glass hangs on rods.
  s.put([0, 3.55, 0], [6, 0, 0], 1, () => {
    s.box(-a - 0.3, 0, 0, a + 0.3, 0.05, 1.9, { mat: 'sheet', color: 0x50575a }, 0.01);
    s.box(-a - 0.32, -0.08, 1.86, a + 0.32, 0.12, 1.92, IRON, 0.01);
    for (let k = 0; k <= 4; k++) s.box(lerp(-a - 0.28, a + 0.22, k / 4), -0.07, 0, lerp(-a - 0.28, a + 0.22, k / 4) + 0.05, 0, 1.88, IRON, 0.005);
  });
  for (const x of [-a, a]) s.tube([[x, 4.08, 0.05], [x, 3.45, 1.7]], 0.014, IRON, 5);
  s.box(-0.16, 3.36, 0.1, 0.16, 3.42, 0.4, light(WARM[seed % 3]), 0.01);
  s.put([a - 0.3, 1.02, 0.45], [0, seed * 50, 0], 1, () => s.thing('crate'));
  for (let k = 0; k < 4; k++) s.box(-a - 0.75, 0, 0.1 + k * 0.01, -a - 0.28, 1 - k * 0.25, 0.3 + k * 0.24, { mat: 'rust', color: 0x554a42 }, 0.01);
}

/** Tall windows between iron columns. */
function hall(s: Shape, w: number, seed: number, paint: number): void {
  const a = w / 2 - 0.35;
  s.box(-a - 0.05, 0, 0, a + 0.05, 0.75, 0.12, { mat: 'paint', color: paint }, 0.01);
  for (const m of [-1, 1]) s.box(m > 0 ? 0.08 : -a + 0.08, 0.15, 0.12, m > 0 ? a - 0.08 : -0.08, 0.62, 0.15, { mat: 'paint', color: paint }, 0.012);
  glazed(s, -a, 0.85, a, 3.3, { mat: 'paint', color: 0x1e2122 }, [4, 4], seed, 0.02, [0xffe6c8, 0xe6f0ff, 0xffd8a8][seed % 3]);
}
function column(s: Shape, x: number, paint: number): void {
  const p: Paint = { mat: 'paint', color: paint };
  s.box(x - 0.2, 0, 0, x + 0.2, 0.45, 0.36, p, 0.02);
  s.put([x, 0.45, 0.17], SAME, 1, () => s.lathe([[0.17, 0], [0.18, 0.06], [0.14, 0.12], [0.135, 1.2], [0.115, 2.5], [0.15, 2.54], [0.12, 2.6], [0.19, 2.86], [0.15, 2.92]], p, { round: 16 }));
  s.box(x - 0.22, 3.34, 0, x + 0.22, 3.5, 0.4, p, 0.015);
}

/** A sliding door behind wooden bars, warm light in the paper, and what the family keeps in front of it. */
function slidingDoor(s: Shape, seed: number): void {
  const [a, h] = [0.92, 2.15];
  s.box(-a - 0.1, 0, 0, -a, h + 0.3, 0.16, DARKWOOD, 0.01);
  s.box(a, 0, 0, a + 0.1, h + 0.3, 0.16, DARKWOOD, 0.01);
  s.box(-a - 0.1, h, 0, a + 0.1, h + 0.1, 0.18, DARKWOOD, 0.01);
  s.box(-a, 0, 0, a, 0.1, 0.5, { mat: 'concrete', color: 0x77736a }, 0.015);
  for (const m of [0, 1]) {
    const [x0, x1, z] = [m ? -0.03 : -a, m ? a : 0.03, m ? 0.05 : 0.09];
    s.grid(1, 1, (u, v) => [lerp(x0 + 0.06, x1 - 0.06, u), lerp(0.5, h - 0.05, v), z - 0.02], { mat: 'lightbox', color: [0xb98a50, 0xa67a46, 0x6e5a44][seed % 3] }, () => [0, 0, -9]);
    for (const [p, q, r, t] of [[x0, 0.1, x0 + 0.07, h], [x1 - 0.07, 0.1, x1, h], [x0, 0.1, x1, 0.5], [x0, h - 0.08, x1, h]]) s.box(p, q, z - 0.02, r, t, z + 0.02, WOOD, 0.004);
    for (let k = 1; k < 12; k++) s.box(lerp(x0 + 0.05, x1 - 0.05, k / 12) - 0.007, 0.5, z - 0.01, lerp(x0 + 0.05, x1 - 0.05, k / 12) + 0.007, h - 0.08, z + 0.015, WOOD, 0);
  }
  s.box(-a, h + 0.1, 0.01, a, h + 0.3, 0.03, { mat: 'lightbox', color: 0x7a5c38 }, 0);
  s.put([a + 0.34, 1.75, 0.1], SAME, 0.55, () => s.thing('lantern'));
  s.box(a + 0.16, 1.15, 0, a + 0.4, 1.35, 0.06, { mat: 'wood', color: 0x8a6a48 }, 0.006);
  pot(s, -a - 0.35, 0.3, seed);
  pot(s, -a - 0.62, 0.42, seed + 1, 0.8);
  if (seed % 3 === 0) s.put([a + 0.5, 0, 0.5], [0, 88, 0], 1, () => s.thing('bicycle'));
  if (seed % 2) s.lathe([[0.1, 0], [0.13, 0.22], [0.12, 0.22], [0.1, 0.03], [0, 0.03]], { mat: 'rubber', color: [0x2d5a86, 0x7c3b2a][seed % 2] }, { round: 12 });
}
/** Bars of wood in front of a low window, boards below it, and pots in rows. */
function latticeWindow(s: Shape, w: number, seed: number): void {
  const a = Math.min(w / 2 - 0.25, 1.35);
  glazed(s, -a, 1, a, 2.1, WOOD, [4, 1], seed, 0.02, 0xffd4a0);
  const n = Math.round(a * 2 / 0.075);
  for (let k = 0; k <= n; k++) { const x = lerp(-a - 0.06, a + 0.06, k / n); s.box(x - 0.012, 0.92, 0.2, x + 0.012, 2.2, 0.235, DARKWOOD, 0); }
  for (const y of [0.92, 1.55, 2.17]) s.box(-a - 0.08, y, 0.1, a + 0.08, y + 0.05, 0.2, DARKWOOD, 0.004);
  // A strip of bamboo keeps cats and umbrellas off the boards.
  for (let k = 0; k < 16; k++) s.tube([[lerp(-a, a, k / 15), 0.02, 0.42], [lerp(-a, a, k / 15), 0.35, 0.34], [lerp(-a, a, k / 15), 0.62, 0.06]], 0.014, { mat: 'wood', color: 0x8c7a4e }, 5);
  for (let k = 0; k < 3 + (seed % 3); k++) pot(s, -a + 0.2 + k * 0.42, 0.66, seed + k, 0.75 + (k % 2) * 0.25);
  if (seed % 4 === 1) s.put([a - 0.2, 2.75, 0], SAME, 1, () => cooler(s, 0.5));
}

/** A gate for trucks with stripes around it, and a small door for people beside it. */
function gate(s: Shape, w: number, seed: number): void {
  const a = Math.min(w / 2 - 0.3, 1.55), open = seed % 5 === 0 ? 1.4 : 0;
  const tone = [0x6b7476, 0x8a5a3a, 0x46605c, 0x7a7f80][seed % 4];
  if (open) { s.grid(1, 1, (u, v) => [lerp(-a, a, u), lerp(0, open + 0.1, v), 0.02], { mat: 'pane', color: 0xffe0b0, uv: (u, v) => [(u - 0.5) * 2 * a + 16 * (seed % 61), v * 2 - 1] }, () => [0, 0, -9]); }
  s.grid(1, 60, (u, v) => [lerp(-a, a, u), lerp(open, 3.35, v), 0.06 + 0.02 * Math.abs(Math.sin(v * 60))], { mat: 'shutter', color: tone }, () => [0, 0, -9]);
  s.box(-a - 0.12, 3.35, 0, a + 0.12, 3.75, 0.42, { mat: 'sheet', color: tone }, 0.02);
  for (const m of [-1, 1]) {
    s.box(m > 0 ? a : -a - 0.14, 0, 0, m > 0 ? a + 0.14 : -a, 3.35, 0.2, STEEL, 0.01);
    for (let k = 0; k < 6; k++) s.box(m > 0 ? a - 0.005 : -a - 0.145, 0.1 + k * 0.24, 0, m > 0 ? a + 0.145 : -a + 0.005, 0.22 + k * 0.24, 0.206, { mat: 'paint', color: 0xb48a1e }, 0);
    s.lathe([[0.09, 0], [0.09, 0.95], [0.05, 1]], { mat: 'paint', color: 0xa8801c }, { round: 12 });
  }
  // A dish of enamel throws light on whatever comes out.
  s.tube([[0, 3.95, 0], [0, 4.02, 0.5], [0, 3.9, 0.72]], 0.02, STEEL, 6);
  s.put([0, 3.78, 0.72], SAME, 1, () => { s.lathe([[0.24, 0], [0.2, 0.08], [0.06, 0.16], [0.04, 0.22]], { mat: 'metal', color: 0x2c4a42 }, { round: 16 }); s.ball([0, 0.03, 0], 0.07, light(0xffc070), 8); });
}
/** A wall of sheet metal with what grows on one: meters, pipes, drums, pallets. */
function yard(s: Shape, w: number, seed: number): void {
  const a = w / 2;
  s.tube([[-a + 0.2, 0, 0.16], [-a + 0.2, 2.6, 0.16], [-a + 0.5, 2.9, 0.16], [a, 2.9, 0.16]], 0.07, { mat: 'rust', color: 0x6a5648 }, 9);
  s.tube([[-a, 3.15, 0.2], [a, 3.15, 0.2]], 0.045, ZINC, 7);
  if (seed % 3 === 0) {
    for (let k = 0; k < 3; k++) s.put([-0.5 + k * 0.62, 0, 0.5 + (k % 2) * 0.1], [0, k * 50, 0], 1, () => { s.lathe([[0.29, 0], [0.3, 0.02], [0.29, 0.3], [0.305, 0.31], [0.29, 0.33], [0.29, 0.6], [0.305, 0.61], [0.29, 0.63], [0.29, 0.88], [0.3, 0.9], [0.27, 0.88], [0, 0.88]], { mat: 'rust', color: [0x2f5570, 0x7a4a2a, 0x3a5a44][(seed + k) % 3] }, { round: 18 }); });
  } else if (seed % 3 === 1) {
    for (let k = 0; k < 5 + (seed % 4); k++) for (let j = 0; j < 7; j++) s.box(-0.6, k * 0.144 + 0.1, 0.25 + j * 0.15, 0.6, k * 0.144 + 0.125, 0.35 + j * 0.15, { mat: 'boards', color: 0x77634c }, 0.003);
    for (let k = 0; k < 5 + (seed % 4); k++) for (const x of [-0.58, -0.05, 0.48]) s.box(x, k * 0.144, 0.25, x + 0.1, k * 0.144 + 0.1, 1.25, { mat: 'boards', color: 0x69553f }, 0.003);
  } else {
    s.put([0, 0.9, 0.02], SAME, 1, () => s.thing('meter'));
    posters(s, [0.9, 1.6, 0.03], 0, 1, seed);
  }
}

/** The entrance of a slab of flats: a canopy, a board with names, and bicycles nobody has moved in years. */
function stairwell(s: Shape, seed: number): void {
  s.box(-1.35, 2.55, 0, 1.35, 2.75, 1.5, { mat: 'concrete', color: 0x8e8b80 }, 0.03);
  for (const x of [-1.2, 1.2]) s.box(x - 0.09, 0, 1.28, x + 0.09, 2.55, 1.46, { mat: 'concrete', color: 0x8e8b80 }, 0.02);
  s.box(-0.7, 2.48, 0.5, 0.7, 2.54, 0.64, light(0xe8f2ff), 0.006);
  glazed(s, -0.85, 0.05, 0.1, 2.3, ZINC, [1, 1], seed, 0.03, 0xe6f0ff);
  for (let j = 0; j < 5; j++) for (let k = 0; k < 4; k++) s.box(0.3 + k * 0.23, 0.85 + j * 0.2, 0, 0.51 + k * 0.23, 1.03 + j * 0.2, 0.1, { mat: 'steel', color: [0x8a8f90, 0x868078][(j + k + seed) % 2] }, 0.006);
  // The number of the house, as tall as a door.
  s.box(-0.95, 2.78, 0.02, 0.95, 3.3, 0.06, { mat: 'paint', color: [0x35606a, 0x7a4a34, 0x4a6a44][seed % 3] }, 0.01);
}
function bikes(s: Shape, w: number, seed: number): void {
  glazed(s, -w / 2 + 0.5, 1.2, w / 2 - 0.5, 2.2, ZINC, [2, 1], seed, 0.02, 0xfff0da);
  for (let k = 0; k <= 10; k++) s.tube([[lerp(-w / 2 + 0.5, w / 2 - 0.5, k / 10), 1.15, 0.12], [lerp(-w / 2 + 0.5, w / 2 - 0.5, k / 10), 2.25, 0.12]], 0.01, ZINC, 4);
  if (seed % 2) for (let k = 0; k < 3; k++) s.put([-w * 0.28 + k * 0.62, 0, 0.95], [0, 12 + k * 3, 0], 1, () => s.thing('bicycle'));
  else for (let k = 0; k < 4; k++) pot(s, -w * 0.34 + k * 0.6, 0.35, seed + k);
}

/** What stands in one place of a front that has no shop. `stairs` is where the house has its door. */
export function doorstep(s: Shape, make: HouseMake, w: number, seed: number, stairs: boolean, paint: number): void {
  switch (make) {
    case 'iron': case 'mill':
      if (stairs) dock(s, w, seed, paint);
      else hall(s, w, seed, make === 'iron' ? paint : 0x2c3134);
      return;
    case 'brick':
      if (stairs) stoop(s, seed, [0x3a1414, 0x14281f, 0x16202e, 0x0f1011, 0x4a2c12][seed % 5]);
      else parlor(s, w, seed);
      return;
    case 'timber':
      if (stairs) slidingDoor(s, seed);
      else latticeWindow(s, w, seed);
      return;
    case 'shed':
      if (stairs || seed % 4 === 0) gate(s, w, seed);
      else yard(s, w, seed);
      return;
    case 'estate':
      if (stairs) stairwell(s, seed);
      else bikes(s, w, seed);
      return;
    case 'stone':
      if (stairs) { s.put([0, 0, 0], SAME, 1, () => entry(s, seed)); for (const m of [-1, 1]) lamp(s, m * 1.05, 2, 0.03, WARM[seed % 3]); } else {
        glazed(s, -w / 2 + 0.55, 0.9, w / 2 - 0.55, 3.2, { mat: 'metal', color: 0x5a4a30 }, [3, 2], seed, 0.02, 0xfff0da);
        s.box(-w / 2 + 0.35, 0.7, 0, w / 2 - 0.35, 0.83, 0.24, STONE, 0.02);
      }
      return;
    case 'pencil':
      if (stairs) { s.put([-0.5, 0, 0], SAME, 1, () => entry(s, seed)); posters(s, [1.15, 1.65, 0.01], 0, 1, seed); } else {
        posters(s, [0, 1.7, 0.01], 0, 1 + (seed % 3), seed);
        for (const x of [-0.6, 0.7]) s.put([x, 3, 0], SAME, 1, () => cooler(s, (seed % 7) / 7));
      }
  }
}

/** What divides a front and runs along it: columns of iron, posts of wood, courses of stone. */
export function along(s: Shape, make: HouseMake, long: number, n: number, high: number, wall: number, paint: number): void {
  const w = long / n;
  if (make === 'iron' || make === 'mill') {
    for (let k = 0; k <= n; k++) if (make === 'iron') column(s, Math.min(long - 0.2, Math.max(0.2, k * w)), paint); else s.box(Math.max(0, k * w - 0.24), 0, 0, Math.min(long, k * w + 0.24), 3.5, 0.3, { mat: 'brick', color: wall }, 0.012);
    s.box(0, 3.5, 0, long, 3.72, 0.3, { mat: 'paint', color: paint }, 0.012);
    s.box(0, 3.72, 0, long, 3.8, 0.46, { mat: 'paint', color: paint }, 0.015);
    for (let x = 0.1; x < long; x += 0.34) s.box(x, 3.6, 0.3, x + 0.12, 3.72, 0.42, { mat: 'paint', color: paint }, 0.01);
  } else if (make === 'timber') {
    for (let k = 0; k <= n * 2; k++) { const x = Math.min(long - 0.06, Math.max(0.06, (k * w) / 2)); if (k % 2 === 0) s.box(x - 0.06, 0, 0, x + 0.06, high, 0.1, DARKWOOD, 0.008); }
    s.box(0, 2.55, 0, long, 2.72, 0.12, DARKWOOD, 0.01);
    s.box(0, 0, 0, long, 0.22, 0.14, { mat: 'concrete', color: 0x6a675f }, 0.015);
    // A roof of tiles over the door, as deep as an umbrella.
    const rows = Math.round(long / 0.28);
    s.grid(rows * 6, 4, (u, v) => [u * long, 3.25 - v * 0.42 + 0.03 * Math.abs(Math.sin(u * rows * Math.PI)), v * 0.95], { mat: 'kawara', color: paint }, () => [0, -9, 0]);
    s.grid(1, 1, (u, v) => [u * long, 2.78 + v * 0.38, 0.93 - v * 0.93], { mat: 'boards', color: 0x4a3a2e });
    s.box(0, 2.78, 0.88, long, 2.84, 0.95, DARKWOOD, 0.006);
    for (let x = 0.2; x < long; x += 0.45) s.tube([[x, 2.8, 0.9], [x, 3.12, 0.05]], 0.025, DARKWOOD, 5);
  } else if (make === 'brick') {
    s.box(0, 0, 0, long, 1.02, 0.09, STONE, 0.015);
    s.box(0, 1.02, 0, long, 1.12, 0.15, STONE, 0.02);
    s.box(0, 3.66, 0, long, 3.84, 0.2, STONE, 0.02);
  } else if (make === 'shed') {
    s.box(0, 0, 0, long, 0.45, 0.12, { mat: 'concrete', color: 0x56554f }, 0.02);
  } else {
    s.box(0, 3.5, 0, long, 3.68, 0.2, { mat: 'concrete', color: make === 'stone' ? wall : 0x77746c }, 0.02);
    if (make === 'stone') { s.box(0, 0, 0, long, 0.6, 0.14, STONE, 0.02); for (let k = 1; k < 7; k++) s.box(0, 0.6 + k * 0.41, 0, long, 0.615 + k * 0.41, 0.002, { mat: 'concrete', color: 0x3a3630 }, 0); }
  }
}
