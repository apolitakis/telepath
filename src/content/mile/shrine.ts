import type { PieceKind } from './places.ts';

/**
 * The large shrine: a stone way through a tunnel of gates, a court, and on both sides of it what people come for after the prayer. Bamboo with
 * a path through it in the west, a pond with a tea house in the east, a stage, a tree older than the street, and a wall of lanterns to the south.
 * src/content/mile/places.ts hands it the tools, src/render/dress/shrine.ts draws what is only here.
 */
type Rect = readonly [x0: number, z0: number, x1: number, z1: number];
type Size = readonly [w: number, d: number, h: number];

export interface Tools {
  at: Rect;
  rnd: () => number;
  add: (kind: PieceKind, x: number, z: number, size: Size, turn?: number, y?: number) => void;
  prop: (file: string, x: number, z: number, turn?: number, size?: number) => void;
  lamp: (x: number, z: number, turn: number) => void;
  string: (ax: number, az: number, bx: number, bz: number, high?: number) => void;
  lawn: (at: Rect) => void;
  free: (x: number, z: number, r: number) => boolean;
  trees: (many: number, kinds: readonly ('tree' | 'cherry' | 'pine')[], ways: (x: number, z: number) => boolean) => void;
}

/** Ways people walk here: points, and which are joined. Those at a street are its `doors`. */
export interface Ways { spots: readonly (readonly [x: number, z: number])[]; links: readonly (readonly [number, number])[]; doors: readonly number[] }

/** Where everything lies, from the block alone. */
function lie([x0, z0, x1, z1]: Rect) {
  const [cx, d] = [(x0 + x1) / 2, z1 - z0];
  const south = z1 - 3, hall = z0 + d * 0.2, court = hall + 7.2, cross = z0 + d * 0.5 + 3.4;
  // The bamboo's path comes in from the crossway and goes out to the street in the south.
  const grove: Rect = [x0 + 2.4, cross + 7.4, cx - 7.4, z1 - 4.6];
  const pond: Rect = [cx + 7.4, cross + 7.4, x1 - 2.4, z1 - 4.6];
  return { cx, south, hall, court, cross, grove, pond };
}
/** The bamboo's path, 0 to 1 from north to south. */
function bend([x0, z0, x1, z1]: Rect, t: number): [x: number, z: number] {
  // Two slow turns. A wave of fifth order stands in for the sine, which the rules can't use.
  const u = t * 2 - 1, wave = 2.6 * u * (1 - u * u);
  return [x0 + (x1 - x0) * (0.5 + 0.3 * wave), z0 - 1.4 + (z1 - z0 + 2.6) * t];
}

export function waysOf(at: Rect): Ways {
  const { cx, south, court, cross, grove, pond } = lie(at);
  const spots: [number, number][] = [[cx, at[3] + 0.4], [cx, south - 4], [cx, cross], [cx, court + 2.4], [cx - 9, court + 2.4], [cx + 9, court + 2.4], [at[0] - 0.4, cross], [at[2] + 0.4, cross]];
  const links: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4], [3, 5], [2, 6], [2, 7]];
  const from = spots.length;
  for (let i = 0; i <= 10; i++) { spots.push(bend(grove, i / 10)); if (i) links.push([from + i - 1, from + i]); }
  const out = spots.push([bend(grove, 1)[0], at[3] + 0.4]) - 1;
  links.push([from + 10, out]);
  const north = spots.push([bend(grove, 0)[0], cross]) - 1;
  links.push([from, north], [north, 2], [north, 6]);
  const tea = spots.push([pond[0] + 2.6, cross], [pond[0] + 2.6, pond[1] + (pond[3] - pond[1]) * 0.28]) - 2;
  links.push([tea, 2], [tea, 7], [tea, tea + 1]);
  return { spots, links, doors: [0, 6, 7, out] };
}

export function shrine({ at, rnd, add, prop, lamp, string, lawn, free, trees }: Tools): void {
  const [x0, z0, x1, z1] = at, w = x1 - x0;
  const { cx, south, hall, court, cross, grove, pond } = lie(at);

  // The stone way, the crossway, and the court in front of the hall.
  add('sando', cx, (court + 6 + z1) / 2, [4.6, z1 - court - 6, 0.05]);
  add('sando', (x0 + cx - 2.3) / 2, cross, [3, cx - 2.3 - x0, 0.05], 90); add('sando', (x1 + cx + 2.3) / 2, cross, [3, x1 - cx - 2.3, 0.05], 90);
  add('sando', cx, court + 3, [15, 6, 0.05]);

  add('torii', cx, south, [7, 1, 7.5]);
  const gates = 20, long = south - 7 - (cross + 3);
  for (let i = 0; i < gates; i++) add('torii', cx, south - 7 - (i * long) / (gates - 1), [3.4, 0.4, 3.9]);
  // After the crossway the way goes on through a second, shorter tunnel.
  for (let i = 0; i < 5; i++) add('torii', cx, cross - 3 - i * 1.5, [3.1, 0.36, 3.6]);
  add('hall', cx, hall, [15, 10, 9.5]);
  for (const k of [-1, 1]) {
    add('fox', cx + k * 5, court + 0.9, [1, 1.4, 2.4]);
    for (let i = 0; i < 6; i++) add('toro', cx + k * 4.4, south - 6 - (i * long) / 6, [0.8, 0.8, 2.1]);
    for (let i = 0; i < 6; i++) add('nobori', cx + k * 5.7, south - 3.4 - (i * long) / 6, [0.7, 0.3, 5.2]);
    add('barrels', cx + k * 10.4, hall + 2.2, [3.6, 1.1, 2.6]);
    // Walls of paper lanterns, each with the name of somebody who gave one.
    add('lanterns', cx + k * 11.6, z1 - 3.2, [9, 0.7, 4.3]); add('lanterns', cx + k * 8.6, cross - 4.4, [5.4, 0.7, 3.6]);
    prop('kadomatsu', cx + k * 4.6, south); prop('kadomatsu', cx + k * 3, court + 0.6);
  }
  string(cx - 7.4, court + 0.4, cx - 15, cross - 4, 4.8); string(cx + 7.4, court + 0.4, cx + 15, cross - 4, 4.8);

  // A tree that stood here before the street did, with a rope around it, and the stage across from it.
  add('sacred', cx - w * 0.3, z0 + 11.5, [8.4, 8.4, 9]);
  add('stage', cx + w * 0.3, z0 + 10.5, [9, 7.6, 6.4]);
  for (const k of [-1, 1]) add('hall', cx + k * w * 0.36, cross - 11, [7, 6, 5], k > 0 ? 270 : 90);

  // Raked gravel in the quiet corner behind the wishes, and blankets under cherries across from it.
  const [gx, gz, deep] = [w * 0.29, (z0 + 16 + cross - 15.5) / 2, Math.min(13, cross - 15.5 - z0 - 16)];
  if (deep > 5) {
    add('raked', cx - gx, gz, [Math.min(17, w / 2 - gx + w * 0.13), deep, 0.1]);
    add('toro', cx - gx + Math.min(8.5, w * 0.08) + 1.6, gz - deep / 2 + 0.4, [0.9, 0.9, 1.9]); add('toro', cx - gx + 1, gz + deep / 2 + 1, [0.9, 0.9, 1.9]);
    add('nodate', cx + gx - 4, gz - 1, [2.6, 2.6, 2.6]); add('nodate', cx + gx + 4.4, gz + 1.4, [2.6, 2.6, 2.6], 180);
    for (const [u, v] of [[-8, 1.5], [0.4, -2.4], [8, -1.4], [0.8, 3.2]] as const) if (Math.abs(v) < deep / 2) add('cherry', cx + gx + u, gz + v, [2.6, 2.6, 5 + rnd() * 1.4]);
    prop('foodtable1', cx + gx - 0.6, gz + 0.6, 20); prop('foodtable2', cx + gx + 8, gz + 2.2, 70);
    string(cx + gx - 8.5, gz - 3.4, cx + gx + 9, gz + 3.4, 3.9);
  }

  // Wishes to the west of the way and stone men to the east, where one washes one's hands before.
  for (let i = 0; i < 4; i++) prop('wishes', cx - 14.6 - i * 2.9, cross - 3, 180);
  for (let i = 0; i < 9; i++) prop('jizo', cx + 13.2 + i * 1.1, cross - 3.2, 180);
  lamp(cx - 19, cross + 2.2, 180); lamp(cx + 17.6, cross + 2.2, 180);
  add('basin', cx + 8.6, court + 5.6, [3, 2, 0.9]);
  // Something to eat along the crossway.
  for (const x of [-30, -25.6, -21.4, -17.2, -13, 14, 18.2, 22.4, 26.6, 30.8]) if (Math.abs(x) < w / 2 - 4 && Math.abs(cx + x - bend(grove, 0)[0]) > 3.4) add('stall', cx + x, cross + 4.2, [3.2, 2.2, 2.7], 180);
  prop('lottery', cx - 9.4, cross + 3.2, 0); prop('fortune', cx + 7, cross + 3.4, 0);

  // Bamboo in clumps with a path through it, and lamps in the ground that light it from below.
  lawn(grove);
  const [gw, gd] = [grove[2] - grove[0], grove[3] - grove[1]];
  const path = Array.from({ length: 61 }, (_, i) => bend(grove, i / 60));
  const off = (x: number, z: number): number => Math.min(...path.map(([a, b]) => Math.hypot(a - x, b - z)));
  for (let i = 0; i < 12; i++) {
    const [[a, b], [c, e]] = [path[i * 5], path[i * 5 + 5]];
    add('steps', (a + c) / 2, (b + e) / 2, [c - a, e - b, 0.1]);
  }
  for (let j = 0; j < Math.floor(gd / 3); j++) for (let i = 0; i < Math.floor(gw / 3); i++) {
    const [x, z] = [grove[0] + 1.5 + i * 3 + rnd() * 0.9, grove[1] + 1.5 + j * 3 + rnd() * 0.9], far = off(x, z);
    if (far > 2.5 && x < grove[2] - 1.2 && rnd() < 0.93) add('bamboo', x, z, [2.8, 2.8, 8.5 + rnd() * 4.5]);
  }
  for (let i = 1; i < 9; i++) { const [x, z] = path[i * 7 - 3], k = i % 2 ? 1 : -1; add('uplight', x + k * 1.75, z, [0.3, 0.3, 0.3]); }

  // A pond with a gate in the water, stones to cross it, and a tea house that looks at all of it.
  const [pw, pd] = [pond[2] - pond[0], pond[3] - pond[1]], [px, pz] = [pond[0] + pw * 0.56, pond[1] + pd * 0.6];
  const [lw, ld] = [Math.min(24, pw * 0.7), Math.min(18, pd * 0.58)];
  const [a, b, c, e] = [px - lw / 2 - 1.6, pz - ld / 2 - 1.6, px + lw / 2 + 1.6, pz + ld / 2 + 1.6];
  add('mere', px, pz, [lw, ld, 0.3]);
  for (const g of [[pond[0], pond[1], pond[2], b], [pond[0], e, pond[2], pond[3]], [pond[0], b, a, e], [c, b, pond[2], e]] as const) if (g[2] - g[0] > 0.6 && g[3] - g[1] > 0.6) lawn(g);
  add('torii', px + lw * 0.16, pz + ld * 0.1, [3.6, 0.5, 4.6]);
  for (let i = 0; i < 7; i++) add('stone', px - lw * 0.33 + (i % 2) * 0.5, pz - ld * 0.42 + (i * ld * 0.84) / 6, [0.95, 0.85, 0.24], (i * 90) % 360);
  add('teahouse', px + lw * 0.06, pond[1] + Math.min(4, (b - pond[1]) / 2 + 0.6), [8, 5.4, 5]);
  add('nodate', pond[0] + 3.2, pz - ld * 0.2, [2.6, 2.6, 2.6]); add('nodate', pond[0] + 3.4, pz + ld * 0.3, [2.6, 2.6, 2.6]);
  for (const [u, v, s] of [[-0.52, -0.5, 1.5], [0.54, -0.42, 1.1], [0.52, 0.5, 1.7], [-0.5, 0.52, 1.2], [0.1, 0.57, 0.9], [-0.56, 0.05, 1]] as const) {
    add('rock', px + u * lw, pz + v * ld, [s * 1.4, s, s * 0.75], Math.floor(rnd() * 4) * 90);
    add('azalea', px + u * (lw + 2.6), pz + v * (ld + 3), [1.5, 1.5, 0.9]);
  }
  for (const [u, v] of [[-0.62, -0.36], [0.62, 0.1], [0.3, 0.66]] as const) add('toro', px + u * lw, pz + v * ld, [0.9, 0.9, 1.9]);
  for (const [x, z] of [[c + 1, b - 1.2], [c + 0.9, pz + 1.5], [px + 1, e + 1.2], [a - 1.6, e + 0.9], [a - 1.2, b - 1.4], [cx - w * 0.3 + 6, court + 1], [cx + w * 0.3 - 6.4, court + 2]] as const) {
    if (x > x0 + 2 && x < x1 - 1.4 && z < z1 - 1.8 && free(x, z, 0.5)) { add('maple', x, z, [3.2, 3.2, 4.6 + rnd() * 1.6]); add('uplight', x + (x > px ? 0.9 : -0.9), z + (z > pz ? 0.8 : -0.8), [0.3, 0.3, 0.3]); }
  }

  // A low fence of stone around everything, open where the ways go in.
  const fence = (ax: number, az: number, bx: number, bz: number): void => { const n = Math.hypot(bx - ax, bz - az); if (n > 1) add('tamagaki', (ax + bx) / 2, (az + bz) / 2, [n, 0.3, 1.15], ax === bx ? 90 : 0); };
  const [fx0, fz0, fx1, fz1, out] = [x0 + 0.7, z0 + 0.7, x1 - 0.7, z1 - 1.1, bend(grove, 1)[0]];
  fence(fx0, fz0, fx1, fz0);
  for (const x of [fx0, fx1]) { fence(x, fz0, x, cross - 2.4); fence(x, cross + 2.4, x, fz1); }
  fence(fx0, fz1, out - 1.6, fz1); fence(out + 1.6, fz1, cx - 5, fz1); fence(cx + 5, fz1, fx1, fz1);

  // Loose stones on everything that is neither way nor lawn, in pieces as wide as the gaps between those.
  const stones: readonly Rect[] = [[x0 + 1, z0 + 1, x1 - 1, court], [x0 + 1, court, cx - 7.6, cross - 1.7], [cx + 7.6, court, x1 - 1, cross - 1.7], [cx - 7.6, court + 6.1, cx - 2.5, cross - 1.7], [cx + 2.5, court + 6.1, cx + 7.6, cross - 1.7], [x0 + 1, cross + 1.7, cx - 2.5, grove[1]], [cx + 2.5, cross + 1.7, x1 - 1, pond[1]], [cx - 7.4, grove[1], cx - 2.5, z1 - 1.4], [cx + 2.5, pond[1], cx + 7.4, z1 - 1.4]];
  for (const [a0, b0, a1, b1] of stones) for (let n = Math.max(1, Math.round((a1 - a0) / 24)), i = 0; i < n; i++) {
    const wide = (a1 - a0) / n;
    if (b1 - b0 > 0.5) add('gravel', a0 + (i + 0.5) * wide, (b0 + b1) / 2, [wide, b1 - b0, 0.03]);
  }
  // Clipped hedges behind the stalls and along the fence, where nobody walks.
  for (const [hx, hz, long, turn] of [[x0 + 1.6, (z0 + cross) / 2 - 4, 20, 90], [x1 - 1.6, (z0 + cross) / 2 - 4, 20, 90], [cx - w * 0.16, z0 + 1.6, 12, 0], [cx + w * 0.16, z0 + 1.6, 12, 0]] as const) add('hedge', hx, hz, [Math.min(long, turn ? cross - z0 - 16 : w * 0.2), 0.9, 1.1], turn);

  trees(Math.round(w * 0.3), ['pine', 'cherry', 'tree'], (x, z) => Math.abs(x - cx) < 7 || z > cross - 3.8 || (z > court - 2 && Math.abs(x - cx) < 16));
  lamp(x0 + 3, cross - 2.9, 0); lamp(x1 - 3, cross - 2.9, 0);
  // On the bank, a cane that fills with water, tips and knocks on its stone. One hears it all over the garden.
  add('spout', px - lw * 0.43, pz + ld * 0.33, [1.1, 1.7, 1.1], 120);
}

/** Ties the ways of a place to the sidewalks around it: each door to the two corners it lies between. */
export function joinWays(spots: { x: number; y: number; z: number }[], links: (readonly [number, number])[], [x0, z0, x1, z1]: Rect, { spots: own, links: ties, doors }: Ways, corners = spots.length): void {
  const from = spots.length;
  for (const [x, z] of own) spots.push({ x, y: 0, z });
  for (const [a, b] of ties) links.push([a + from, b + from]);
  for (const k of doors) {
    const [x, z] = own[k];
    // Which street it opens to, how far a corner is from that edge, and how far along it.
    const [alongX, out] = z > z1 - 0.1 ? [true, (c: number) => c - z1] : z < z0 + 0.1 ? [true, (c: number) => z0 - c] : x < x0 + 0.1 ? [false, (c: number) => x0 - c] : [false, (c: number) => c - x1];
    let [left, right, near] = [-1, -1, 8];
    for (let i = 0; i < corners; i++) { const o = out(alongX ? spots[i].z : spots[i].x); if (o > 0 && o < near - 0.05) near = o; }
    for (let i = 0; i < corners; i++) {
      const s = spots[i], [o, d] = alongX ? [out(s.z), s.x - x] : [out(s.x), s.z - z];
      if (Math.abs(o - near) > 0.4 || Math.abs(d) > 150) continue;
      const of = (j: number): number => Math.abs(alongX ? spots[j].x - x : spots[j].z - z);
      if (d < 0 && (left < 0 || of(i) < of(left))) left = i;
      if (d >= 0 && (right < 0 || of(i) < of(right))) right = i;
    }
    const at = left >= 0 ? left : right;
    if (at < 0) continue;
    const mid = spots.push(alongX ? { x, y: 0, z: spots[at].z } : { x: spots[at].x, y: 0, z }) - 1;
    links.push([mid, k + from]);
    for (const c of [left, right]) if (c >= 0) links.push([c, mid]);
  }
}
