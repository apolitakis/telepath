import { CABIN, GAUGE, HANG, MASTS, mastAt, railsOf, RISE, STAND, stairsIn, STATIONS, TREAD, TURN, WAY, WEST, type Home } from '../../content/ropeway.ts';
import type { Glow } from '../../content/mile/places.ts';
import { add, lerp, Shape, TAU, type Paint, type V2, type V3 } from './shape.ts';

/** The ropeway: its cabins, masts and stations. Where they are and what of them is solid is in src/content/ropeway.ts, and what moves is moved by src/render/ropeway.ts. */
const STEEL: Paint = { mat: 'steel', color: 0x6d7074 }, DARK: Paint = { mat: 'steel', color: 0x2b2d30 }, BRIGHT: Paint = { mat: 'metal', color: 0xa8a6a0 }, WHITE: Paint = { mat: 'paint', color: 0xc4c5c0 };
const RUBBER: Paint = { mat: 'rubber', color: 0x141516 }, YELLOW: Paint = { mat: 'paint', color: 0xc8a020 }, CONCRETE: Paint = { mat: 'concrete', color: 0x8b8a84 }, FLOOR: Paint = { mat: 'rubber', color: 0x34373a };
const WOOD: Paint = { mat: 'wood', color: 0x7d5f3f }, DARKWOOD: Paint = { mat: 'wood', color: 0x3c2a1c };
const glow = (color: number): Paint => ({ mat: 'neon', color });
const SAME: V3 = [0, 0, 0];
/** The color of the line, on its stations, its masts and most of its cabins. */
const LINE = 0x35e0c8;

/** Seven strokes, as on any old clock: from the top, clockwise, and the one in the middle last. */
const STROKES: readonly (readonly [V2, V2])[] = [[[0, 2], [1, 2]], [[1, 2], [1, 1]], [[1, 1], [1, 0]], [[0, 0], [1, 0]], [[0, 1], [0, 0]], [[0, 2], [0, 1]], [[0, 1], [1, 1]]];
const LIT = [0b0111111, 0b0000110, 0b1011011, 0b1001111, 0b1100110, 0b1101101, 0b1111101, 0b0000111, 0b1111111, 0b1101111];
/** A number of two digits, `high` tall, around the origin and read from +z. */
function digits(out: Shape, n: number, high: number, color: number): void {
  const w = high * 0.44;
  [Math.floor(n / 10), n % 10].forEach((d, k) => STROKES.forEach(([a, b], i) => {
    if (!((LIT[d] >> i) & 1)) return;
    const at = ([x, y]: V2): V3 => [(k - 0.5) * w * 1.5 + (x - 0.5) * w, (y - 1) * high * 0.5, 0], [p, q] = [at(a), at(b)], t = 0.14;
    out.tube([[lerp(p[0], q[0], t), lerp(p[1], q[1], t), 0], [lerp(p[0], q[0], 1 - t), lerp(p[1], q[1], 1 - t), 0]], high * 0.045, glow(color), 6);
  }));
}

// --- Cabins ---

/** Their colors: the shell, the band around it, and the light inside. */
const COATS: readonly (readonly [shell: number, band: number])[] = [[0xb9bbb6, LINE], [0x2b2e33, 0xff5a1c], [0xb9bbb6, 0xff4fa8], [0x2f5a6a, 0xffe14a], [0x8a2a20, 0xf2f6ff]];
const HOME: Readonly<Record<Home, { shell?: number; band?: number; glows: readonly Glow[]; thing?: { file: string; at: V3; turn: number; size?: number } }>> = {
  plain: { glows: [{ x: 0, y: 2.05, z: 0, color: 0xffe2b8, power: 2.2 }] },
  garden: { shell: 0x3a4a34, band: 0x7dff6a, glows: [{ x: 0, y: 2.0, z: 0, color: 0xd8ffc0, power: 2.0 }, { x: 0.4, y: 1.5, z: 0.7, color: 0xff9ad8, power: 0.6 }] },
  arcade: { shell: 0x26222e, band: 0xff4fc4, glows: [{ x: 0, y: 1.4, z: 0.1, color: 0xff5ad0, power: 2.0 }, { x: -1, y: 2, z: 0, color: 0x3ad0ff, power: 1.6 }], thing: { file: 'arcade1', at: [0, 0, 0.62], turn: 180 } },
  fish: { shell: 0x1e3c50, band: 0x20d4ff, glows: [{ x: 0, y: 1.6, z: 0.3, color: 0x3ac8ff, power: 2.6 }], thing: { file: 'fishtank', at: [0, 0, 1.0], turn: 180 } },
  tea: { shell: 0x3c2a1c, band: 0xffb45a, glows: [{ x: 0, y: 1.6, z: 0.35, color: 0xffb45a, power: 2.4 }] },
  books: { shell: 0x5a4632, band: 0xffc98a, glows: [{ x: 0.9, y: 1.7, z: 0.4, color: 0xffc98a, power: 2.0 }, { x: -0.6, y: 2, z: 0, color: 0xffd8a8, power: 0.8 }], thing: { file: 'mangashelf', at: [0, 0, 1.0], turn: 180 } },
  song: { shell: 0x3a1a3c, band: 0xa57bff, glows: [{ x: 0, y: 1.9, z: 0, color: 0xff4fc4, power: 1.8 }, { x: 0, y: 1.2, z: 0.5, color: 0x6a7bff, power: 1.8 }], thing: { file: 'tv', at: [0, 0.78, 0.84], turn: 180 } },
};
export const homeThing = (home: Home): { file: string; at: V3; turn: number } | undefined => HOME[home].thing;
export const cabinGlows = (home: Home): readonly Glow[] => HOME[home].glows;
/** How warm it looks from afar. */
export const cabinLight = (home: Home): number => HOME[home].glows[0].color;

const { long, wide, high, door, wall } = CABIN;
/** One cabin. It looks toward +x, its door is at -z, and y = 0 is its floor. `coat` picks its colors, and `n` is the number on both its ends. */
export function cabinShape(home: Home, coat: number, n: number): Shape {
  const out = new Shape(`cabin ${home} ${n}`), own = HOME[home], [shell, band] = [own.shell ?? COATS[coat % COATS.length][0], own.band ?? COATS[coat % COATS.length][1]], paint: Paint = { mat: 'paint', color: shell };
  // Below: a tub that is narrower at the bottom, with skids.
  const loop = (r: number, y: number, k = 9): V3[] => { const c = 0.42, pts: V3[] = []; for (const [sx, sz, from] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]] as const) for (let i = 0; i <= k; i++) { const a = ((from + i / k) * Math.PI) / 2; pts.push([sx * (long - c) + Math.cos(a) * (c - r), y, sz * (wide - c) + Math.sin(a) * (c - r)]); } pts.push(pts[0]); return pts; };
  const skin = (rows: readonly (readonly [inset: number, y: number])[], p: Paint, inner = false): void => { const all = rows.map(([r, y]) => loop(r, y)), k = all[0].length - 1; out.grid(k, rows.length - 1, (u, v) => all[Math.round(v * (rows.length - 1))][Math.round(u * k)], p, inner ? (u) => { const q = all[0][Math.round(u * k)]; return [q[0] * 3, q[1], q[2] * 3]; } : () => [0, 1, 0]); };
  skin([[0.5, -0.2], [0.16, -0.19], [0.05, -0.1], [0.02, 0.0]], DARK);
  // Walls up to the windows, with a gap for the door on one side, so they come as five plates with round corners between them.
  const plate = (pts: readonly V2[], y0: number, y1: number, p: Paint, thick: number): void => { for (const [k, off] of [[0, 0], [1, thick]] as const) out.grid(pts.length - 1, 1, (u, v) => { const q = pts[Math.round(u * (pts.length - 1))], l = Math.hypot(...q); return [q[0] * (1 - off / l), lerp(y0, y1, v), q[1] * (1 - off / l)]; }, k ? { mat: 'paint', color: home === 'tea' ? 0x8a6a44 : 0x6c6f70 } : p, k ? (u) => { const q = pts[Math.round(u * (pts.length - 1))]; return [q[0] * 3, 1, q[1] * 3]; } : () => [0, 1, 0]); };
  const ringOf = loop(0, 0).slice(0, -1), cut = ringOf.map(([x, , z]): V2 => [x, z]);
  // The ring runs from the front over the right side, the back, and the left side. The door is cut out of the last stretch.
  const start = cut.findIndex(([x, z]) => z < -wide + 0.01 && x > door), body: V2[] = [[door, -wide], ...cut.slice(start), ...cut.slice(0, start)].filter(([x, z], i) => i === 0 || !(z < -wide + 0.01 && Math.abs(x) < door)) as V2[];
  body.push([-door, -wide]);
  plate(body, 0, wall, paint, 0.06);
  plate(body, high - 0.3, high, paint, 0.06);
  for (const y of [0.3, wall - 0.05]) out.tube(body.map(([x, z]): V3 => [x * 1.006, y, z * 1.006]), y < 0.5 ? 0.016 : 0.028, y < 0.5 ? glow(band) : BRIGHT, 5);
  // Posts between the windows, and a rail under the roof.
  for (const [x, z] of [[long - 0.1, wide - 0.1], [long - 0.1, -wide + 0.1], [-long + 0.1, wide - 0.1], [-long + 0.1, -wide + 0.1], [0, wide - 0.03], [door + 0.03, -wide + 0.03], [-door - 0.03, -wide + 0.03]]) out.tube([[x, wall - 0.05, z], [x, high - 0.25, z]], 0.034, paint, 6);
  for (const k of [-1, 1]) out.tube([[k * door, 0, -wide + 0.02], [k * door, high - 0.28, -wide + 0.02]], 0.024, YELLOW, 6);
  out.box(-door, -0.01, -wide - 0.05, door, 0.012, -wide + 0.06, YELLOW, 0.005);
  // The roof, and a number at both ends and on top.
  skin([[0.0, high - 0.01], [-0.05, high + 0.03], [0.0, high + 0.1], [0.14, high + 0.135]], { mat: 'paint', color: home === 'tea' ? 0x23262a : shell });
  for (const [ring, lid] of [[loop(0.14, high + 0.135), 0], [loop(0.02, high - 0.01), 1]] as const) out.grid(ring.length - 1, 4, (u, v) => { const q = ring[Math.round(u * (ring.length - 1))]; return [q[0] * (1 - v), q[1], q[2] * (1 - v)]; }, lid ? { mat: 'paint', color: home === 'plain' ? 0xa4a69f : shell } : { mat: 'paint', color: home === 'tea' ? 0x23262a : shell }, lid ? () => [0, 99, 0] : () => [0, 0, 0]);
  for (const k of [-1, 1]) out.put([k * (long + 0.035), 0.58, 0], [0, k * 90, 0], 1, () => digits(out, n, 0.34, band));
  // Lamps to both sides, white to the front and red behind.
  for (const k of [-1, 1]) for (const z of [-0.72, 0.72]) out.put([k * (long - 0.02), 0.16, z], [0, 0, -90 * k], 1, () => { out.lathe([[0, 0], [0.08, 0], [0.08, 0.05], [0.066, 0.06], [0.066, 0.052], [0, 0.052]], DARK, { round: 12 }); out.ball([0, 0.045, 0], 0.045, glow(k > 0 ? 0xfff2d8 : 0xff2414), 8); });
  // A floor of rubber studs, two benches, a strip of light, a rail to hold on to, and an intercom beside the door.
  out.box(-long + 0.08, -0.01, -wide + 0.08, long - 0.08, 0.008, wide - 0.08, home === 'tea' ? { mat: 'cloth', color: 0x8a8a58 } : home === 'garden' ? { mat: 'leaf', color: 0x3a5a24, uv: () => [0, 0] } : FLOOR, 0);
  for (const k of [-1, 1]) {
    const [a, b] = [k * (long - 0.06), k * (long - 0.52)], [x0, x1] = [Math.min(a, b), Math.max(a, b)], seat: Paint = { mat: home === 'tea' || home === 'books' ? 'wood' : 'cloth', color: { plain: 0x2a4a58, garden: 0x4a5a3a, arcade: 0x402048, fish: 0x203c58, tea: 0x5c4026, books: 0x5c4026, song: 0x6a1f4a }[home] };
    out.box(x0, 0.06, -0.74, x1, 0.34, 0.74, DARK, 0.02); out.box(x0, 0.35, -0.82, x1, 0.45, 0.82, seat, 0.03);
    out.box(k > 0 ? long - 0.13 : -long + 0.07, 0.48, -0.78, k > 0 ? long - 0.07 : -long + 0.13, wall - 0.05, 0.78, seat, 0.025);
    if (home === 'books' || home === 'tea') for (const z of [-0.45, 0.45]) out.box(x0 + 0.03, 0.45, z - 0.2, x1 - 0.03, 0.51, z + 0.2, { mat: 'cloth', color: home === 'tea' ? 0x7a2a20 : 0x2c4a5a }, 0.025);
  }
  if (home !== 'tea') out.box(-long + 0.5, high - 0.035, -0.07, long - 0.5, high - 0.015, 0.07, glow(own.glows[0].color), 0.005);
  if (home !== 'tea') out.tube([[-0.95, high - 0.02, 0.45], [-0.95, high - 0.3, 0.45], [0.95, high - 0.3, 0.45], [0.95, high - 0.02, 0.45]], 0.014, BRIGHT, 6);
  for (const x of [-0.6, -0.2, 0.2, 0.6]) if (home === 'plain' || home === 'fish') { out.tube([[x, high - 0.3, 0.45], [x, high - 0.48, 0.45]], 0.008, { mat: 'cloth', color: 0xbcb8a8 }, 4); out.tube(Array.from({ length: 11 }, (_, i): V3 => [x + Math.sin((i / 10) * TAU) * 0.055, high - 0.54 + Math.cos((i / 10) * TAU) * 0.055, 0.45]), 0.009, { mat: 'paint', color: 0xd8d4c4 }, 5); }
  out.put([door + 0.2, 1.3, -wide + 0.06], SAME, 1, () => { out.box(-0.09, -0.15, -0.02, 0.09, 0.15, 0.02, DARK, 0.01); out.box(-0.06, 0.02, 0.02, 0.06, 0.11, 0.024, glow(0x6ad0ff), 0); for (let i = 0; i < 4; i++) out.box(-0.05, -0.1 + i * 0.022, 0.02, 0.05, -0.09 + i * 0.022, 0.024, RUBBER, 0); out.ball([0.0, -0.005, 0.02], 0.012, glow(0xff3020), 6); });
  hanger(out);
  ({ plain: () => undefined, garden, arcade, fish: () => undefined, tea, books, song })[home](out);
  const t = own.thing;
  if (t) out.put(t.at, [0, t.turn, 0], t.size ?? 1, () => out.thing(t.file));
  return out;
}

/** The arm that a cabin hangs from. It goes around the outside, so that the wheels of a mast fit under the cable. */
function hanger(out: Shape): void {
  const top = HANG - 0.02, off = -0.62, y = high + 0.13;
  out.box(-0.34, y, -0.3, 0.34, y + 0.1, 0.3, DARK, 0.02);
  for (const x of [-0.2, 0.2]) out.tube([[x, y + 0.08, 0], [x * 0.8, y + 0.42, -0.08], [x * 0.5, y + 0.8, off * 0.8], [x * 0.3, y + 1.25, off], [x * 0.2, top - 0.2, off], [x * 0.2, top + 0.14, off * 0.72], [x * 0.2, top + 0.2, -0.12]], 0.045, WHITE, 7);
  for (const v of [0.45, 0.75, 1.1, 1.5]) out.box(-0.15, y + v, off * Math.min(1, v) - 0.03, 0.15, y + v + 0.035, off * Math.min(1, v) + 0.03, STEEL, 0.005);
  // The grip, which bites on the cable, and its rollers for the rail in a station.
  out.box(-0.24, top + 0.03, -0.2, 0.24, top + 0.27, 0.07, { mat: 'machine', color: 0xb0502a }, 0.03); out.box(-0.16, top - 0.07, -0.05, 0.16, top + 0.05, 0.05, DARK, 0.015);
  for (const x of [-0.19, 0.19]) out.put([x, top + 0.31, -0.06], [90, 0, 0], 1, () => out.lathe([[0, -0.03], [0.07, -0.03], [0.07, 0.03], [0, 0.03]], RUBBER, { round: 12 }));
}
const FLOWERS = [0xff7ab8, 0xfff0d0, 0xffb040, 0xc080ff];
function leaves(out: Shape, [x, y, z]: V3, r: number, many: number, tone: number): void {
  for (let i = 0; i < many; i++) {
    const a = out.rng.next() * TAU, e = out.rng.next(), l = r * (0.6 + out.rng.next() * 0.8), w = l * 0.3, [dx, dz] = [Math.cos(a), Math.sin(a)], up = 0.3 + e * 0.9;
    out.grid(2, 1, (u, v) => { const k = (v - 0.5) * w * Math.sin(Math.min(0.97, u + 0.12) * Math.PI); return [x + dx * u * l - dz * k, y + up * l * (u - u * u * 0.75), z + dz * u * l + dx * k]; }, { mat: 'leaf', color: [0x3f6a2a, 0x2f5a30, 0x5a7d34, 0x6a8a3c][(i + tone) % 4], sway: (u) => u * 0.02, uv: () => [0, 0] });
  }
}
/** Somebody grows flowers and herbs in theirs, and a small tree on its roof. */
function garden(out: Shape): void {
  for (let i = 0; i < 5; i++) { const x = -0.72 + i * 0.36; out.put([x, wall - 0.02, wide - 0.17], SAME, 1, () => out.lathe([[0, 0], [0.07, 0], [0.1, 0.16], [0.085, 0.16], [0.08, 0.13], [0, 0.13]], { mat: 'paint', color: [0xa85a38, 0x3a5a6a, 0xb8b0a0][i % 3] }, { round: 12 })); leaves(out, [x, wall + 0.12, wide - 0.17], 0.24, 14, i); for (let k = 0; k < 4; k++) out.ball([x + (out.rng.next() - 0.5) * 0.22, wall + 0.28 + out.rng.next() * 0.14, wide - 0.2 - out.rng.next() * 0.12], 0.026, { mat: 'paint', color: FLOWERS[(i + k) % 4] }, 6); }
  for (let i = 0; i < 12; i++) { const x = -1.2 + (i % 6) * 0.48, z = i < 6 ? 0.8 : -0.8, l = 0.35 + out.rng.next() * 0.5; if (i >= 6 && Math.abs(x) < door) continue; out.tube([[x, high - 0.05, z], [x + 0.03, high - l * 0.5, z - Math.sign(z) * 0.05], [x, high - l, z - Math.sign(z) * 0.03]], 0.007, { mat: 'leaf', color: 0x3f5a2a, uv: () => [0, 0] }, 4); for (let k = 1; k < 5; k++) leaves(out, [x, high - (l * k) / 5, z - Math.sign(z) * 0.04], 0.1, 4, k); }
  // Grass and stones on top, and a pine with a bent trunk.
  out.box(-long + 0.3, high + 0.13, -wide + 0.3, -0.42, high + 0.19, wide - 0.3, { mat: 'leaf', color: 0x3a5a24, uv: () => [0, 0] }, 0.03); out.box(0.42, high + 0.13, -wide + 0.3, long - 0.3, high + 0.19, wide - 0.3, { mat: 'leaf', color: 0x425f28, uv: () => [0, 0] }, 0.03);
  for (let i = 0; i < 46; i++) leaves(out, [(i % 2 ? 1 : -1) * (0.5 + out.rng.next() * 0.65), high + 0.18, (out.rng.next() - 0.5) * 1.4], 0.13, 4, i);
  out.tube([[0.85, high + 0.16, 0.3], [0.95, high + 0.4, 0.24], [0.8, high + 0.62, 0.34], [0.92, high + 0.85, 0.3]], (t) => 0.05 - t * 0.03, DARKWOOD, 7);
  for (const [x, y, z, r] of [[0.92, 0.92, 0.3, 0.26], [1.08, 0.64, 0.14, 0.18], [0.66, 0.7, 0.46, 0.2]]) leaves(out, [x, high + y, z], r, 60, 1);
  out.ball([-0.85, high + 0.24, -0.25], 0.13, { mat: 'concrete', color: 0x77766e }, 10);
}
/** Strips of light in every corner, and posters. */
function arcade(out: Shape): void {
  for (const k of [-1, 1]) { out.tube([[k * (long - 0.16), wall + 0.02, wide - 0.14], [k * (long - 0.16), high - 0.32, wide - 0.14], [k * (long - 0.16), high - 0.32, -wide + 0.14], [k * (long - 0.16), wall + 0.02, -wide + 0.14]], 0.014, glow(k > 0 ? 0x20d4ff : 0xff4fc4), 5); out.box(k * 0.72 - 0.24, wall + 0.1, wide - 0.1, k * 0.72 + 0.24, high - 0.4, wide - 0.08, { mat: 'paint', color: k > 0 ? 0x2a2c60 : 0x602a48 }, 0); out.put([k * 0.72, 1.4, wide - 0.11], [0, 180, 0], 1, () => digits(out, k > 0 ? 99 : 20, 0.3, k > 0 ? 0xffe14a : 0x35ff8e)); }
  for (let i = 0; i < 9; i++) out.box(-0.9 + i * 0.22, high - 0.05, -0.5, -0.82 + i * 0.22, high - 0.03, 0.5, glow([0xff1f3a, 0xffa01c, 0x35ff8e, 0x20d4ff, 0xa57bff][i % 5]), 0);
}
/** Paper windows, a hearth with a kettle, a scroll, and a roof of tiles. */
function tea(out: Shape): void {
  const bar: Paint = DARKWOOD, paper: Paint = { mat: 'paper', color: 0xe0d4b4 };
  for (const [x0, x1] of [[-long + 0.35, -0.06], [0.06, long - 0.35]]) {
    out.box(x0, wall + 0.02, wide - 0.075, x1, high - 0.3, wide - 0.07, paper, 0);
    for (let i = 0; i <= 3; i++) out.box(lerp(x0, x1, i / 3) - 0.012, wall, wide - 0.095, lerp(x0, x1, i / 3) + 0.012, high - 0.28, wide - 0.06, bar, 0);
    for (let i = 0; i <= 3; i++) out.box(x0, lerp(wall + 0.02, high - 0.31, i / 3) - 0.01, wide - 0.095, x1, lerp(wall + 0.02, high - 0.31, i / 3) + 0.01, wide - 0.06, bar, 0);
  }
  out.box(-0.3, 0.0, 0.34, 0.3, 0.2, 0.94, bar, 0.02); out.box(-0.24, 0.19, 0.4, 0.24, 0.205, 0.88, { mat: 'concrete', color: 0x8a867c }, 0); out.ball([0, 0.19, 0.64], 0.07, glow(0xff5a1c), 8);
  out.put([0, 0.24, 0.64], SAME, 1, () => out.lathe([[0, 0], [0.09, 0.01], [0.13, 0.08], [0.11, 0.16], [0.05, 0.18], [0.05, 0.19], [0, 0.2]], DARK, { round: 16 })); out.tube([[-0.11, 0.38, 0.64], [-0.08, 0.5, 0.64], [0, 0.54, 0.64], [0.08, 0.5, 0.64], [0.11, 0.38, 0.64]], 0.008, DARK, 5); out.tube([[0, high - 0.05, 0.64], [0, 0.54, 0.64]], 0.007, DARK, 4);
  for (const [x, z] of [[-0.2, 0.44], [0.2, 0.84]]) out.put([x, 0.205, z], SAME, 1, () => out.lathe([[0.02, 0], [0.04, 0.05], [0.035, 0.05], [0, 0.02]], { mat: 'lacquer', color: 0x7a2a20 }, { round: 10 }));
  for (const x of [-0.85, 0.85]) {
    out.put([x, high - 0.3, 0.45], SAME, 1, () => {
      out.lathe([[0.05, 0.12], [0.12, 0.08], [0.14, -0.04], [0.11, -0.15], [0.05, -0.18]], paper, { round: 14, fine: 3 });
      for (const y of [-0.1, -0.03, 0.04]) out.tube(Array.from({ length: 15 }, (_, i): V3 => [Math.cos((i / 14) * TAU) * 0.139, y, Math.sin((i / 14) * TAU) * 0.139]), 0.003, DARK, 3);
    });
    out.tube([[x, high, 0.45], [x, high - 0.18, 0.45]], 0.005, DARK, 4);
  }
  // The roof sweeps out at its edges.
  for (const k of [-1, 1]) { out.grid(18, 8, (u, v) => [lerp(-long - 0.28, long + 0.28, u), high + 0.52 - v * 0.44 + v * v * 0.1 + (2 * u - 1) ** 4 * 0.1 * v, k * v * (wide + 0.3)], { mat: 'kawara', color: 0x3c4146 }, () => [0, 0, 0]); out.grid(18, 1, (u, v) => [lerp(-long - 0.28, long + 0.28, u), high + 0.17 + (2 * u - 1) ** 4 * 0.1 - v * 0.05, k * (wide + 0.3 - v * 0.05)], bar, () => [0, high + 1, 0]); out.grid(18, 2, (u, v) => [lerp(-long - 0.25, long + 0.25, u), high + 0.12 + (2 * u - 1) ** 4 * 0.1 * (1 - v), k * (wide + 0.27 - v * 0.5)], DARKWOOD, () => [0, 9, 0]); out.put([k * (long + 0.2), high + 0.5, 0], SAME, 1, () => out.ball(SAME, 0.09, { mat: 'paint', color: 0x3c4146 }, 8)); }
  out.box(-long - 0.26, high + 0.48, -0.08, long + 0.26, high + 0.62, 0.08, { mat: 'paint', color: 0x3c4146 }, 0.04);
}
/** A reading lamp, more books than the shelf holds, and a rug. */
function books(out: Shape): void {
  out.box(-0.8, 0.008, -0.6, 0.8, 0.02, 0.66, { mat: 'cloth', color: 0x6a2c24 }, 0); out.box(-0.7, 0.02, -0.5, 0.7, 0.024, 0.56, { mat: 'cloth', color: 0x8a5a3a }, 0);
  const tones = [0x7a2a24, 0x2a4a6a, 0xb89a5a, 0x3a5a3a, 0xa8a090, 0x4a2a4a, 0xc06a2a];
  for (const [x, z, y, n] of [[-0.66, 0.84, 0.02, 7], [0.66, 0.84, 0.02, 9], [-1.2, 0.72, 0.46, 4], [0.7, 0.55, 0.02, 4]]) for (let i = 0, at = y; i < n; i++) { const h = 0.025 + out.rng.next() * 0.025; out.put([x, at, z], [0, (out.rng.next() - 0.5) * 40, 0], 1, () => { out.box(-0.08, 0, -0.11, 0.08, h, 0.11, { mat: 'paint', color: tones[Math.floor(out.rng.next() * 7)] }, 0.004); out.box(-0.072, 0.004, -0.106, 0.084, h - 0.004, 0.106, { mat: 'paper', color: 0xcfc6ae }, 0); }); at += h; }
  for (const k of [-1, 1]) for (let i = 0; i < 9; i++) out.box(k * 0.95 - 0.2 + i * 0.045, high - 0.28, wide - 0.24, k * 0.95 - 0.16 + i * 0.045, high - 0.28 + 0.17 + (i % 3) * 0.02, wide - 0.1, { mat: 'paint', color: tones[(i * 3 + k + 7) % 7] }, 0.004);
  for (const k of [-1, 1]) out.box(k * 0.95 - 0.26, high - 0.3, wide - 0.26, k * 0.95 + 0.26, high - 0.28, wide - 0.07, WOOD, 0.004);
  out.put([0.92, 1.75, 0.4], SAME, 1, () => { out.lathe([[0.05, 0.12], [0.15, -0.06], [0.14, -0.06], [0.045, 0.11]], { mat: 'cloth', color: 0xd8b070 }, { round: 16 }); out.ball([0, 0, 0], 0.04, glow(0xffd090), 8); out.tube([[0, 0.1, 0], [0, high - 1.75, 0]], 0.006, DARK, 4); });
}
/** A ball of mirrors, a stand for the screen, two speakers, and songs that have no end. */
function song(out: Shape): void {
  out.tube([[0, high, 0], [0, high - 0.18, 0]], 0.006, DARK, 4);
  for (let j = 0; j < 9; j++) { const a = ((j + 0.5) / 9) * Math.PI, n = Math.max(4, Math.round(Math.sin(a) * 16)); for (let i = 0; i < n; i++) { const b = (i / n) * TAU, r = 0.17, c: V3 = [Math.cos(b) * Math.sin(a) * r, high - 0.35 + Math.cos(a) * r, Math.sin(b) * Math.sin(a) * r], k = (i * 7 + j * 3) % 11; out.put(c, [0, 90 - (b * 180) / Math.PI, 0], 1, () => out.put(SAME, [(a * 180) / Math.PI - 90, 0, 0], 1, () => out.box(-0.027, -0.025, -0.006, 0.027, 0.025, 0.006, k === 0 ? glow(0xff8ae0) : k === 5 ? glow(0x8ad0ff) : { mat: 'metal', color: 0xc8ccd4 }, 0))); } }
  out.box(-0.3, 0, 0.6, 0.3, 0.78, 0.98, DARKWOOD, 0.02);
  for (const k of [-1, 1]) { out.box(k * 0.56 - 0.16, 0, 0.66, k * 0.56 + 0.16, 0.95, 0.98, { mat: 'machine', color: 0x1c1d20 }, 0.02); for (const [y, r] of [[0.28, 0.12], [0.62, 0.1], [0.83, 0.045]]) out.put([k * 0.56, y, 0.655], [-90, 0, 0], 1, () => { out.lathe([[r, 0], [r, 0.02], [r * 0.85, 0.02], [r * 0.3, -0.03], [0, -0.01]], RUBBER, { round: 16, up: true }); }); out.tube([[k * (long - 0.18), wall + 0.04, -wide + 0.2], [k * (long - 0.18), wall + 0.04, wide - 0.2]], 0.014, glow(k > 0 ? 0xff4fc4 : 0xa57bff), 5); }
  out.tube([[0.12, 0.8, 0.66], [0.3, 0.84, 0.62]], 0.016, DARK, 7); out.ball([0.32, 0.845, 0.615], 0.032, BRIGHT, 8);
}
/** The bar across the door, which slides along the wall. */
export function gateShape(): Shape {
  const out = new Shape('gate');
  for (const y of [0.18, 0.5, 0.84]) out.tube([[-door, y, 0], [door, y, 0]], y > 0.8 ? 0.026 : 0.014, y > 0.8 ? YELLOW : BRIGHT, 6);
  for (let i = 0; i <= 6; i++) out.tube([[-door + (i * door) / 3, 0.08, 0], [-door + (i * door) / 3, 0.84, 0]], 0.011, BRIGHT, 5);
  return out;
}
/** Where a cabin has glass: four corners each, in its own space. */
export const PANES: readonly (readonly V3[])[] = ((): V3[][] => {
  const [a, b] = [wall, high - 0.28], [l, w] = [long - 0.03, wide - 0.03], up = (p: V2, q: V2): V3[] => [[p[0], a, p[1]], [q[0], a, q[1]], [q[0], b, q[1]], [p[0], b, p[1]]], c = 0.38;
  return [up([l, -w + c], [l, w - c]), up([-l, w - c], [-l, -w + c]), up([l - c, w], [0, w]), up([0, w], [-l + c, w]), up([-l + c, -w], [-door, -w]), up([door, -w], [l - c, -w]), up([l - c, w], [l, w - c]), up([-l, w - c], [-l + c, w]), up([-l + c, -w], [-l, -w + c]), up([l, -w + c], [l - c, -w])];
})();

// --- Masts ---

/** One mast, where it stands in the city. */
export function mastShape(k: number): Shape {
  const m = MASTS[k], out = new Shape(`mast ${k}`), cable = m.floor + HANG + 0.2, top = cable + 1.5, h = top - m.foot;
  const r = (t: number): number => mastAt(t) * 1.06;
  out.put([WEST.x + WAY[0] * m.s, m.foot, WEST.z + WAY[1] * m.s], [0, (TURN * 180) / Math.PI, 0], 1, () => {
    // A tube in sections with flanges, on a block of concrete.
    out.box(-1.2, -0.02, -1.2, 1.2, 0.35, 1.2, CONCRETE, 0.06);
    const many = Math.max(2, Math.round(h / 11)), bolts = 18;
    out.lathe(Array.from({ length: many + 1 }, (_, i): V2 => [r(i / many), 0.3 + (i / many) * (h - 0.3)]), WHITE, { round: 28 });
    for (let i = 0; i <= many; i++) { const y = 0.3 + (i / many) * (h - 0.3), q = r(i / many) + 0.11; out.put([0, y - 0.05, 0], SAME, 1, () => out.lathe([[q - 0.13, 0], [q, 0], [q, 0.1], [q - 0.13, 0.1]], STEEL, { round: 28 })); if (i < 2) for (let b = 0; b < bolts; b++) { const a = (b / bolts) * TAU; out.put([Math.cos(a) * (q - 0.05), y + 0.05, Math.sin(a) * (q - 0.05)], SAME, 1, () => out.lathe([[0, 0], [0.028, 0], [0.028, 0.07], [0, 0.07]], BRIGHT, { round: 6 })); } }
    // A ladder in a cage on one side, and a line of light on the other two.
    const side = (t: number): number => r(t) + 0.16;
    for (const z of [-0.2, 0.2]) out.tube([[-side(0), 0.4, z], [-side(1), h - 1.7, z]], 0.022, BRIGHT, 5);
    for (let y = 0.6; y < h - 1.8; y += 0.3) { const x = -side(y / h); out.tube([[x, y, -0.2], [x, y, 0.2]], 0.012, BRIGHT, 4); }
    for (let y = 2.6; y < h - 1.8; y += 1.5) { const x = -side(y / h); out.tube(Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * Math.PI; return [x - Math.sin(a) * 0.62, y, Math.cos(a) * 0.34]; }), 0.014, STEEL, 4); out.tube([[x, y, 0], [x + 0.18, y, 0]], 0.02, STEEL, 4); }
    for (const a of [-0.6, 0, 0.6]) out.tube([[-side(0.05) - Math.cos(a) * 0.62, 2.6, Math.sin(a) * 0.5], [-side(1) - Math.cos(a) * 0.62, h - 1.8, Math.sin(a) * 0.5]], 0.012, STEEL, 4);
    for (const z of [-1, 1]) out.tube([[0.1, 3.5, z * (r(0.05) + 0.03)], [0.1, h - 2.4, z * (r(1) + 0.03)]], 0.035, glow(LINE), 5);
    out.put([r(0.06) + 0.04, 3.2, 0], [0, 90, 0], 1, () => digits(out, k + 1, 0.9, LINE));
    // The arms, a walkway along them, and the wheels under both cables.
    const y = cable - m.foot, reach = GAUGE + 0.5;
    for (const x of [-0.24, 0.24]) out.grid(1, 4, (u, v) => { const a = v * TAU, z = (u * 2 - 1) * reach, tall = 0.24 - Math.abs(u * 2 - 1) * 0.06; return [x + Math.cos(a + 0.785) * 0.14, y + 0.55 + Math.sin(a + 0.785) * tall, z]; }, { mat: 'paint', color: 0x8f918c }, () => [x, y + 0.55, 0]);
    for (let i = 0; i <= 6; i++) { const z = ((i / 6) * 2 - 1) * (reach - 0.1); out.box(-0.24, y + 0.5, z - 0.05, 0.24, y + 0.6, z + 0.05, STEEL, 0.01); }
    for (const e of [-1, 1]) {
      const z = e * GAUGE, near = z - e * 0.34, train = 2.1;
      // It hangs from the arm on the inner side, where no cabin's arm comes by.
      for (const x of [-0.24, 0.24]) out.tube([[x, y + 0.45, near], [x * 1.6, y - 0.14, near]], 0.06, STEEL, 6);
      out.box(-train, y - 0.27, near - 0.05, train, y - 0.13, near + 0.05, { mat: 'paint', color: 0x8f918c }, 0.02);
      for (let i = 0; i < 8; i++) { const x = (i / 7 - 0.5) * 2 * (train - 0.15); out.put([x, y - 0.2, z], [90, 0, 0], 1, () => out.lathe([[0, -0.07], [0.19, -0.07], [0.19, -0.04], [0.15, -0.03], [0.15, 0.03], [0.19, 0.04], [0.19, 0.07], [0, 0.07]], DARK, { round: 18 })); out.tube([[x, y - 0.2, near], [x, y - 0.2, z + e * 0.09]], 0.03, BRIGHT, 6); }
      // A catwalk beside them, with a rail.
      const walk = near - e * 0.5; out.box(-train, y - 0.5, walk - 0.3, train, y - 0.46, walk + 0.3, STEEL, 0);
      for (const t of [0.55, 1.0]) out.tube([[-train, y - 0.46 + t, walk - e * 0.28], [train, y - 0.46 + t, walk - e * 0.28]], 0.018, YELLOW, 4);
      for (let i = 0; i <= 4; i++) { const x = (i / 4 - 0.5) * 2 * train; out.tube([[x, y - 0.5, walk - e * 0.28], [x, y + 0.54, walk - e * 0.28]], 0.018, YELLOW, 4); }
    }
    for (const x of [-0.3, 0.3]) out.tube([[x, y + 0.6, 0], [0, y + 1.5, 0]], 0.05, STEEL, 5);
    out.ball([0, y + 1.52, 0], 0.1, glow(0xff2414), 10);
  });
  return out;
}

// --- Stations ---

/** Lamps of a station, in the city: under its roof, and at its stairs. */
export function stationGlows(k: number): Glow[] {
  const { at, flip } = STATIONS[k], on = (a: number, b: number, y: number, color: number, power: number): Glow => ({ x: at.x + (WAY[0] * a - WAY[1] * b) * flip, z: at.z + (WAY[1] * a + WAY[0] * b) * flip, y: at.floor + y, color, power });
  return [-6.5, -2.2, 2.2, 6.5].flatMap((a) => [-4.5, 0, 4.5].map((b) => on(a, b, 5.9, b ? 0xffe8c8 : 0xc8f0ff, 5))).concat([on(STAND.from - 2.5, 4.9, 1.6, 0xffe8c8, 2), on(0, 0, 2.5, LINE, 2)]);
}
/** What one sees of a station from far off, and with `near` what one only sees up close. */
export function stationShape(k: number, near: boolean): Shape {
  const { at, flip } = STATIONS[k], out = new Shape(`station ${k} ${near}`), { from, to, wide: w, roof, stair: [s0, s1], post } = STAND, base = at.roof - at.floor;
  out.put([at.x, at.floor, at.z], [0, (TURN * 180) / Math.PI + (flip > 0 ? 0 : 180), 0], 1, near ? () => details() : () => shell());
  return out;

  function shell(): void {
    out.box(from, -0.3, -w, to, 0, w, { mat: 'concrete', color: 0x6e6f6c }, 0.02);
    out.box(from - 0.04, -0.34, -w - 0.04, to + 0.04, -0.12, w + 0.04, STEEL, 0.02);
    for (const b of [-w - 0.05, w + 0.05]) out.box(from, -0.24, b - 0.02, to, -0.18, b + 0.02, glow(LINE), 0);
    for (const a of [from - 0.05, to + 0.05]) out.box(a - 0.02, -0.24, -w, a + 0.02, -0.18, w, glow(LINE), 0);
    for (const a of [from + 1, to - 1]) for (const b of [-w + 0.8, w - 0.8]) { out.tube([[a, base, b], [a, -0.3, b]], 0.19, STEEL, 12); out.box(a - 0.34, base - 0.01, b - 0.34, a + 0.34, base + 0.06, b + 0.34, DARK, 0.01); }
    for (const b of [-w + 0.8, w - 0.8]) { out.tube([[from + 1, base + 0.3, b], [to - 1, -0.4, b]], 0.06, DARK, 6); out.tube([[from + 1, -0.4, b], [to - 1, base + 0.3, b]], 0.06, DARK, 6); }
    for (const a of [from + 1, to - 1]) { out.tube([[a, base + 0.3, -w + 0.8], [a, -0.4, w - 0.8]], 0.06, DARK, 6); out.tube([[a, -0.4, -w + 0.8], [a, base + 0.3, w - 0.8]], 0.06, DARK, 6); }
    // Two thick posts with arms that open upward, and a roof like a wing.
    for (const [a] of post) { out.put([a, 0, 0], SAME, 1, () => { out.lathe([[0.62, base], [0.5, base + 0.3], [0.42, 1], [0.42, roof - 1.5], [0.5, roof - 1.1]], WHITE, { round: 24 }); for (const b of [-1, 1]) out.tube([[0, roof - 1.6, b * 0.1], [0, roof - 0.5, b * 2.4], [0, roof + 0.05, b * (w - 1.1)]], (t) => 0.24 - t * 0.12, WHITE, 10); for (const d of [-1, 1]) out.tube([[0, roof - 1.6, 0], [d * 1.2, roof - 0.2, 0]], 0.12, WHITE, 8); }); }
    const [a0, a1, b1] = [from - 0.2, to + 0.9, w + 0.3], lift = (u: number, v: number): number => { const b = Math.abs(v * 2 - 1); return roof + 0.28 + b * b * 0.5 + Math.max(0, u - 0.72) * 2.2; };
    out.grid(20, 20, (u, v) => [lerp(a0, a1, u), lift(u, v) + 0.16, lerp(-b1, b1, v)], { mat: 'sheet', color: 0x3c4246 }, () => [0, 0, 0]);
    out.grid(20, 20, (u, v) => [lerp(a0, a1, u), lift(u, v) - 0.14, lerp(-b1, b1, v)], { mat: 'paint', color: 0xa9aaa4 }, () => [0, 99, 0]);
    for (const v of [0, 1]) { out.grid(20, 1, (u, t) => [lerp(a0, a1, u), lift(u, v) - 0.14 + t * 0.3, lerp(-b1, b1, v)], WHITE, () => [0, roof, 0]); out.tube(Array.from({ length: 21 }, (_, i): V3 => [lerp(a0, a1, i / 20), lift(i / 20, v), lerp(-b1, b1, v) + (v * 2 - 1) * 0.03]), 0.045, glow(LINE), 5); }
    for (const u of [0, 1]) { out.grid(20, 1, (v, t) => [lerp(a0, a1, u), lift(u, v) - 0.14 + t * 0.3, lerp(-b1, b1, v)], WHITE, () => [0, roof, 0]); out.tube(Array.from({ length: 21 }, (_, i): V3 => [lerp(a0, a1, u) + (u * 2 - 1) * 0.03, lift(u, i / 20), lerp(-b1, b1, i / 20)]), 0.045, glow(LINE), 5); }
    for (const a of [-6.5, -2.2, 2.2, 6.5]) for (const b of [-4.5, 0, 4.5]) { const y = lift((a - a0) / (a1 - a0), (b + b1) / (2 * b1)) - 0.17; out.box(a - 1.1, y - 0.03, b - 0.06, a + 1.1, y, b + 0.06, glow(0xfff0dc), 0); }
    for (const [a, y] of [[to + 0.86, roof + 2.2], [from - 0.16, roof + 1.6]]) for (const b of [-3, 3]) { out.tube([[a, roof + 0.2, b], [a, y + 0.5, b]], 0.05, DARK, 6); out.tube([[a + (a > 0 ? -1.3 : 1.3), roof + 0.4, b], [a, y + 0.3, b]], 0.035, DARK, 5); }
    const n = stairsIn(at);
    for (const b of [s0 - 0.03, s1 + 0.03]) out.tube([[from - 0.2, -0.2, b], [from - 0.2, 3.1, b]], 0.045, DARK, 7);
    for (const b of [s0 - 0.03, s1 + 0.03]) out.tube([[from, -0.2, b], [from - n * TREAD, base + 0.1, b]], 0.13, STEEL, 6);
    for (let i = 1; i < n; i++) { out.box(from - i * TREAD - 0.03, -i * RISE - 0.06, s0, from - (i - 1) * TREAD, -i * RISE, s1, { mat: 'steel', color: 0x54585c }, 0.01); out.box(from - i * TREAD - 0.035, -i * RISE - 0.03, s0, from - i * TREAD - 0.02, -i * RISE + 0.002, s1, YELLOW, 0); }
  }

  function details(): void {
    // Where a cabin's floor passes, the platform is dark, with bumps to feel along both edges.
    const path = (r: number, y: number, far: number = to): V3[] => [[far, y, -r], ...Array.from({ length: 49 }, (_, i): V3 => { const a = Math.PI * 1.5 - (i / 48) * Math.PI; return [Math.cos(a) * r, y, Math.sin(a) * r]; }), [far, y, r]];
    const band = (r0: number, r1: number, y: number, p: Paint): void => { const [q0, q1] = [path(r0, y), path(r1, y)]; out.grid(q0.length - 1, 1, (u, v) => { const i = Math.round(u * (q0.length - 1)); return v ? q1[i] : q0[i]; }, p, () => [0, -99, 0]); };
    band(GAUGE - 1.16, GAUGE + 1.16, 0.006, { mat: 'rubber', color: 0x1a1b1d });
    band(GAUGE + 1.2, GAUGE + 1.5, 0.012, YELLOW); band(GAUGE - 1.3, GAUGE - 1.2, 0.01, YELLOW); band(GAUGE - 0.05, GAUGE + 0.05, 0.009, STEEL);
    for (let i = 0; i < 90; i++) { const t = i / 89, l = path(GAUGE + 1.35, 0.012), turn = Math.PI * (GAUGE + 1.35), all = to * 2 + turn, d = t * all, p: V3 = d < to ? [to - d, 0.012, -GAUGE - 1.35] : d > to + turn ? [d - to - turn, 0.012, GAUGE + 1.35] : (() => { const a = Math.PI * 1.5 - ((d - to) / turn) * Math.PI; return [Math.cos(a) * (GAUGE + 1.35), 0.012, Math.sin(a) * (GAUGE + 1.35)]; })(); if (l) for (const o of [-0.08, 0.08]) out.put(add(p, [0, 0, o]), SAME, 1, () => out.lathe([[0.045, 0], [0.03, 0.01], [0, 0.011]], YELLOW, { round: 7 })); }
    // The rail that carries a cabin once it has let go of the cable, its hangers, and a row of driving wheels.
    const y = HANG + 0.62;
    out.tube(path(GAUGE, y, to - 1), 0.055, DARK, 7); out.tube(path(GAUGE, y + 0.34, to - 1), 0.08, STEEL, 7);
    const along = path(GAUGE, y, to - 1);
    for (let i = 0; i < along.length; i += 6) { out.tube([along[i], add(along[i], [0, 0.34, 0])], 0.03, STEEL, 5); if (i % 12 === 0) out.tube([add(along[i], [0, 0.34, 0]), [along[i][0], roof + 0.3, along[i][2]]], 0.05, STEEL, 6); }
    for (let i = 0; i < 15; i++) for (const b of [-1, 1]) out.put([0.3 + i * 0.52, y + 0.16, b * (GAUGE - 0.2)], [90, 0, 0], 1, () => out.lathe([[0, -0.05], [0.16, -0.05], [0.16, 0.05], [0, 0.05]], RUBBER, { round: 14 }));
    // What turns the wheel: a motor over it, in the east only.
    if (k) { out.box(-0.9, y + 0.95, -0.55, 0.9, y + 1.75, 0.55, { mat: 'machine', color: 0x3c5a60 }, 0.05); for (let i = 0; i < 9; i++) out.box(-0.8 + i * 0.18, y + 0.9, -0.6, -0.75 + i * 0.18, y + 1.7, 0.6, DARK, 0.01); }
    out.tube([[0, y - 0.1, 0], [0, roof + 0.35, 0]], 0.14, BRIGHT, 10);
    // Rods for the signs that hang, and legs for those that stand on the roof.
    for (const b of [-1, 1]) for (const a of [-2.2, 0.2]) out.tube([[a, 3.38, b * (w - 0.9)], [a, roof + 0.3, b * (w - 0.9)]], 0.018, DARK, 5);
    // Rails of steel, and the pairs along the stairs.
    for (const [a0, b0, a1, b1] of railsOf()) { const l = Math.hypot(a1 - a0, b1 - b0), m = Math.max(1, Math.round(l / 1.5)); out.tube([[a0, 1.05, b0], [a1, 1.05, b1]], 0.03, BRIGHT, 7); for (const h of [0.15, 0.37, 0.6, 0.82]) out.tube([[a0, h, b0], [a1, h, b1]], 0.011, BRIGHT, 4); for (let i = 0; i <= m; i++) { const t = i / m; out.tube([[lerp(a0, a1, t), 0, lerp(b0, b1, t)], [lerp(a0, a1, t), 1.05, lerp(b0, b1, t)]], 0.024, DARK, 6); } }
    const n = stairsIn(at), foot = from - (n - 1) * TREAD;
    for (const b of [s0 + 0.04, s1 - 0.04]) { out.tube([[from, 1.02, b], [foot, -(n - 1) * RISE + 1.02, b], [foot - 0.25, -(n - 1) * RISE + 1.02, b]], 0.025, BRIGHT, 6); for (let i = 1; i < n; i += 3) out.tube([[from - (i - 0.5) * TREAD, -i * RISE, b], [from - (i - 0.5) * TREAD, -(i - 0.5) * RISE + 1.02, b]], 0.018, DARK, 5); }
    // A control desk at the far post, a bench along the back, a map of the line on the near post.
    out.put([to - 2.3, 0, 0], [0, -90, 0], 1, () => { out.box(-0.5, 0, -0.25, 0.5, 0.92, 0.2, { mat: 'machine', color: 0x50585c }, 0.03); out.put([0, 0.94, -0.02], [-18, 0, 0], 1, () => { out.box(-0.5, -0.02, -0.26, 0.5, 0.04, 0.24, DARK, 0.015); for (let i = 0; i < 12; i++) out.ball([-0.38 + (i % 6) * 0.15, 0.045, i < 6 ? -0.12 : 0.02], 0.022, glow([0x35ff8e, 0x35ff8e, 0xffa01c, 0x35ff8e, 0xff1f3a, 0x20d4ff][(i * 5) % 6]), 6); out.tube([[0.36, 0.04, 0.12], [0.36, 0.16, 0.1]], 0.012, BRIGHT, 5); out.ball([0.36, 0.17, 0.1], 0.03, { mat: 'paint', color: 0xb02418 }, 8); }); });
    for (const a of [-3.4, 1.2]) out.put([a, 0, -w + 0.42], SAME, 1, () => { for (let i = 0; i < 4; i++) out.box(-0.95, 0.42, -0.2 + i * 0.115, 0.95, 0.455, -0.11 + i * 0.115, WOOD, 0.01); for (let i = 0; i < 3; i++) out.box(-0.95, 0.56 + i * 0.12, -0.27, 0.95, 0.65 + i * 0.12, -0.24, WOOD, 0.01); for (const x of [-0.8, 0.8]) { out.box(x - 0.03, 0, -0.24, x + 0.03, 0.42, 0.2, DARK, 0.01); out.box(x - 0.03, 0.42, -0.28, x + 0.03, 0.94, -0.24, DARK, 0.01); } });
    // The line as a row of lights: five masts between two stations.
    out.put([post[0][0] + 0.47, 1.7, 0], [0, 90, 0], 1, () => { out.box(-0.36, -0.55, -0.02, 0.36, 0.55, 0.02, { mat: 'paint', color: 0x16181b }, 0.01); out.tube([[-0.24, 0.3, 0.03], [-0.02, 0.38, 0.03], [0.1, -0.05, 0.03], [0.24, -0.42, 0.03]], 0.01, glow(LINE), 5); for (const [x, h, c] of [[-0.24, 0.3, 0xffffff], [-0.12, 0.345, LINE], [-0.02, 0.38, LINE], [0.06, 0.1, LINE], [0.1, -0.05, LINE], [0.17, -0.24, LINE], [0.24, -0.42, 0xffffff]]) out.ball([x, h, 0.035], 0.022, glow(c), 7); });
  }
}
/** The large wheel that the cable goes around, in the middle of its station. */
export function wheelShape(): Shape {
  const out = new Shape('bullwheel'), r = GAUGE - 0.06;
  out.lathe([[r - 0.2, -0.1], [r + 0.08, -0.1], [r + 0.08, -0.05], [r, -0.03], [r, 0.03], [r + 0.08, 0.05], [r + 0.08, 0.1], [r - 0.2, 0.1], [r - 0.2, -0.1]], YELLOW, { round: 48 });
  for (let i = 0; i < 8; i++) out.put(SAME, [0, i * 45, 0], 1, () => { out.box(0.3, -0.05, -0.07, r - 0.16, 0.05, 0.07, STEEL, 0.015); out.box(0.6, -0.09, -0.02, r - 0.2, 0.09, 0.02, STEEL, 0.005); });
  out.lathe([[0.1, -0.2], [0.4, -0.2], [0.4, 0.2], [0.1, 0.2]], DARK, { round: 20 });
  return out;
}
