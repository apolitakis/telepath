/** The roof you can only fly to: what a tower of flats keeps up there, and what people brought up to stay a while. */
import { BOARD, COOLERS, FRONT, FRONT_Z, HOUSE, POLES, RING, SKY, SKY_BENCHES, SKY_TABLE, SKYDECK } from '../../content/skydeck.ts';
import { ART } from './art.ts';
import { hang, lerp, TAU, type Paint, type Shape, type V3 } from './shape.ts';

const STEEL: Paint = { mat: 'steel', color: 0x6d7074 };
const DARK: Paint = { mat: 'steel', color: 0x26282b };
const ZINC: Paint = { mat: 'steel', color: 0x8d9190 };
const RUST: Paint = { mat: 'rust', color: 0x7a5f4c };
const CABLE: Paint = { mat: 'rubber', color: 0x141516 };
const WOOD: Paint = { mat: 'wood', color: 0x4a3627 };
const YELLOW: Paint = { mat: 'paint', color: 0xc79a1d };
const light = (color: number): Paint => ({ mat: 'neon', color });
const D = SKYDECK;
const [W, E, N, S] = [SKY.x - SKY.wide, SKY.x + SKY.wide, SKY.z - SKY.deep, SKY.z + SKY.deep];

interface Tools { cooler: (s: Shape, tone?: number) => void; posters: (s: Shape, at: V3, turn: number, n: number, first: number) => void }

export function skydeck(s: Shape, tools: Tools): void {
  edges(s);
  board(s);
  ring(s);
  house(s, tools);
  sign(s);
  front(s);
  cords(s);
  evening(s);
  machines(s);
  aerials(s);
}

/** Sheet metal over the curb, drips under it, and posts for the glass. */
function edges(s: Shape): void {
  const r = s.rng;
  const { x0, x1, z0, z1 } = SKY;
  const sides: [V3, V3, boolean][] = [
    [[x0, D, N], [x1, D, N], false], [[x1, D, N], [x1, D, z0], false], [[x1, D, z0], [E, D, z0], true], [[E, D, z0], [E, D, z1], true], [[E, D, z1], [x1, D, z1], true], [[x1, D, z1], [x1, D, S], true],
    [[x1, D, S], [x0, D, S], true], [[x0, D, S], [x0, D, z1], true], [[x0, D, z1], [W, D, z1], true], [[W, D, z1], [W, D, z0], true], [[W, D, z0], [x0, D, z0], true], [[x0, D, z0], [x0, D, N], false],
  ];
  for (const [a, b, glass] of sides) {
    const long = Math.hypot(b[0] - a[0], b[2] - a[2]);
    // Along the edge is x, and z points inward.
    s.put(a, [0, (-Math.atan2(b[2] - a[2], b[0] - a[0]) * 180) / Math.PI, 0], 1, () => {
      const top = glass ? 0.42 : 1.05;
      const gap = a[2] === S && b[2] === S;
      const parts: [number, number][] = gap ? [[0, x1 - BOARD.x1], [x1 - BOARD.x0, long]] : [[0, long]];
      for (const [p, q] of parts) {
        s.box(p, top, -0.04, q, top + 0.035, glass ? 0.1 : 0.33, ZINC, 0.01);
        for (let x = p + 1.1; x < q - 0.3; x += 1.9) s.box(x - 0.02, top + 0.03, -0.045, x + 0.02, top + 0.045, glass ? 0.105 : 0.335, STEEL, 0.004);
        if (glass) for (let x = p + 0.12; x <= q - 0.1; x += Math.max(0.8, (q - p - 0.24) / Math.max(1, Math.round((q - p) / 1.5)))) {
          s.box(x - 0.025, top, 0.1, x + 0.025, 1.06, 0.17, DARK, 0.006);
          s.box(x - 0.06, top + 0.03, 0.06, x + 0.06, top + 0.05, 0.22, STEEL, 0.006);
          for (const y of [0.56, 0.96]) s.ball([x, y, 0.1], 0.02, ZINC, 6);
        }
        // A thread of light under the edge shows the whole city where this roof ends.
        s.box(p, -0.21, -0.05, q, -0.17, -0.02, light(0xffa24d), 0.004);
        s.box(p, -0.165, -0.1, q, -0.14, 0, DARK, 0.004);
      }
      // Water has run down the outside for forty years.
      for (let k = 0; k < long / 1.6; k++) s.tube([[r.range(0.2, long - 0.2), -0.3, -0.02], [r.range(0.2, long - 0.2), -0.34, -0.03]], 0.012, RUST, 4);
    });
  }
  // Red lamps on the corners, so that nobody in a car flies into it.
  for (const [x, z] of [[W, z0], [W, z1], [E, z0], [E, z1], [x0, N], [x1, N], [x0, S], [x1, S]]) {
    const [ix, iz] = [x + Math.sign(SKY.x - x) * 0.14, z + Math.sign(SKY.z - z) * 0.14];
    const y = z === N ? D + 1.08 : D + 1.06;
    s.put([ix, y, iz], [0, 0, 0], 1, () => {
      s.lathe([[0.055, 0], [0.06, 0.05], [0.045, 0.07]], DARK, { round: 12 });
      s.ball([0, 0.11, 0], 0.05, light(0xff2a1a), 10);
      for (let k = 0; k < 3; k++) s.tube([[Math.cos((k * TAU) / 3) * 0.06, 0.05, Math.sin((k * TAU) / 3) * 0.06], [0, 0.18, 0]], 0.005, STEEL, 4);
    });
  }
}

/** A springboard of old planks, screwed to the roof, and nothing under its end. */
function board(s: Shape): void {
  const r = s.rng;
  const { x0, x1, out } = BOARD;
  const n = 6;
  const w = (x1 - x0) / n;
  for (let k = 0; k < n; k++) s.box(x0 + k * w + 0.008, D - 0.012, S - 1.5 + r.range(0, 0.15), x0 + (k + 1) * w - 0.008, D + 0.014 + r.range(0, 0.006), out + r.range(-0.02, 0.09), { mat: 'wood', color: [0x5a4331, 0x4a3627, 0x654c36][k % 3] }, 0.006);
  for (const z of [S - 1.2, S - 0.3, S + 0.9, S + 2.3]) {
    s.box(x0 + 0.02, D + 0.014, z - 0.035, x1 - 0.02, D + 0.026, z + 0.035, RUST, 0.004);
    for (let k = 0; k < n; k++) s.ball([x0 + (k + 0.5) * w, D + 0.028, z], 0.012, ZINC, 6);
  }
  // Two beams carry it, held back by struts from the wall.
  for (const x of [x0 + 0.25, x1 - 0.25]) {
    s.box(x - 0.05, D - 0.24, S - 0.1, x + 0.05, D - 0.1, out - 0.12, DARK, 0.01);
    s.tube([[x, D - 1.9, S - 0.1], [x, D - 0.22, S + 1.8]], 0.035, DARK, 8);
    s.box(x - 0.11, D - 2.1, S - 0.14, x + 0.11, D - 1.7, S - 0.05, STEEL, 0.01);
  }
  // Yellow and black at its very end, and tape on the rail beside it.
  for (let k = 0; k < 8; k++) s.box(x0 + (k * (x1 - x0)) / 8, D + 0.02, out - 0.16, x0 + ((k + 1) * (x1 - x0)) / 8, D + 0.032, out + 0.02, k % 2 ? CABLE : YELLOW, 0.003);
  for (const x of [x0 - 0.05, x1 + 0.05]) {
    s.tube([[x, D, S - 0.14], [x, D + 1.3, S - 0.14]], 0.028, YELLOW, 8);
    s.ball([x, D + 1.34, S - 0.14], 0.045, light(0xffb040), 10);
  }
}

/** Lamps let into the floor around the ring, every one with its rim of steel. */
function ring(s: Shape): void {
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * TAU;
    const [x, z] = [RING.x + Math.cos(a) * (RING.r + 0.2), RING.z + Math.sin(a) * (RING.r + 0.2)];
    s.put([x, D, z], [0, 0, 0], 1, () => {
      s.lathe([[0.075, 0], [0.072, 0.014], [0.05, 0.016]], STEEL, { round: 14 });
      s.lathe([[0.05, 0.012], [0.03, 0.022], [0, 0.024]], light(k % 6 === 0 ? 0xffffff : 0x5fd0ff), { round: 12 });
    });
  }
}

/** Doors of the lifts, a lamp, a notice nobody reads, and pipes that climb its sides. */
function house(s: Shape, { cooler, posters }: Tools): void {
  const r = s.rng;
  const { x0, x1, z0, z1, top } = HOUSE;
  const mid = (x0 + x1) / 2;
  s.put([mid - 0.5, D, z1], [0, 0, 0], 1, () => {
    s.box(-1.15, 0, 0, 1.15, 2.4, 0.14, DARK, 0.03);
    for (const k of [-1, 1]) s.box(k < 0 ? -0.9 : 0.012, 0.03, 0.1, k < 0 ? -0.012 : 0.9, 2.14, 0.17, { mat: 'steel', color: 0x7d8283 }, 0.01);
    for (const k of [-1, 1]) for (const y of [0.5, 1.1, 1.7]) s.box(k * 0.45 - 0.36, y - 0.012, 0.165, k * 0.45 + 0.36, y + 0.012, 0.185, STEEL, 0.005);
    s.box(-0.4, 2.2, 0.13, 0.4, 2.34, 0.16, light(0xff5a36), 0.006);
    s.box(1.3, 1, 0, 1.5, 1.36, 0.06, ZINC, 0.02);
    s.ball([1.4, 1.2, 0.06], 0.03, light(0xff5a36), 10);
    s.grid(1, 1, (u, v) => [lerp(1.62, 2.1, u), lerp(1.1, 1.8, v), 0.02], ART.at('claim', { mat: 'lightbox', color: 0x9dffb8 }), () => [0, 0, -9]);
  });
  // A long lamp under the lid.
  s.box(mid - 0.62, top - 0.13, z1 + 0.16, mid + 0.62, top - 0.02, z1 + 0.4, DARK, 0.02);
  s.box(mid - 0.58, top - 0.145, z1 + 0.19, mid + 0.58, top - 0.12, z1 + 0.37, light(0xffd9a8), 0.006);
  for (const [z, t, p] of [[z0 + 0.5, 0.07, RUST], [z0 + 0.72, 0.045, ZINC], [z0 + 2.6, 0.05, STEEL]] as const) for (const x of [x0 - t - 0.01, x1 + t + 0.01]) {
    s.tube([[x, D, z], [x, top + 0.02, z]], t, p, 9);
    for (const y of [0.5, 1.5, 2.5]) s.box(x - t - 0.015, D + y, z - t - 0.02, x + t + 0.015, D + y + 0.04, z + t + 0.02, STEEL, 0.006);
  }
  s.put([x1 + 0.02, D + 1.75, z0 + 1.7], [0, 90, 0], 1, () => cooler(s, r.next()));
  s.put([x0 - 0.02, D + 1.75, z0 + 2.9], [0, -90, 0], 1, () => cooler(s, r.next()));
  posters(s, [x1 + 0.02, D + 1.5, z1 - 0.6], 90, 2, 3);
  // A ladder to its lid, in a cage.
  s.put([x0 - 0.02, D, z1 - 0.55], [0, -90, 0], 1, () => {
    for (const x of [-0.22, 0.22]) s.tube([[x, 0.3, 0.16], [x, 3.9, 0.16], [x, 4, 0.06], [x, 4, -0.4]], 0.02, STEEL, 7);
    for (let y = 0.45; y < 3.2; y += 0.28) s.tube([[-0.22, y, 0.16], [0.22, y, 0.16]], 0.013, STEEL, 6);
  });
  // On the lid: a mast that the whole quarter listens to, and boxes that hum.
  s.put([mid + 1, top + 0.2, z0 + 0.9], [0, 20, 0], 1, () => {
    const high = 7.6;
    for (let k = 0; k < 3; k++) {
      const [a, b] = [(k * TAU) / 3, ((k + 1) * TAU) / 3];
      const at = (q: number, y: number): V3 => { const w = lerp(0.42, 0.07, y / high); return [Math.cos(q) * w, y, Math.sin(q) * w]; };
      s.tube([at(a, 0), at(a, high)], 0.03, { mat: 'paint', color: 0x9a2a1c }, 7);
      for (let y = 0; y < high - 0.5; y += 0.62) s.tube([at(a, y), at(b, y + 0.62)], 0.011, STEEL, 4);
    }
    s.ball([0, high + 0.1, 0], 0.11, light(0xff2a1a), 12);
    for (const [y, t] of [[3.1, 20], [4.2, 150], [5.1, 260]]) s.put([0, y, 0], [0, t, 0], 0.9, () => s.thing('dish'));
    for (let k = 0; k < 3; k++) s.put([0, 6.1, 0], [0, k * 120, 0], 1, () => s.box(-0.1, -0.7, 0.2, 0.1, 0.7, 0.3, { mat: 'paint', color: 0xb9b9b2 }, 0.02));
  });
  for (const [x, w] of [[x0 + 0.7, 0.9], [x0 + 1.9, 0.6]]) s.box(x - w / 2, top + 0.2, z0 + 0.5, x + w / 2, top + 0.2 + w, z0 + 1.3, ZINC, 0.03);
}

/** Two ladders of steel down the front of the tower, and the long words on them. */
function front(s: Shape): void {
  const z = FRONT_Z - 0.16;
  const low = FRONT[1][1] - 2.7;
  for (const dx of [-1.75, 1.75]) for (const dz of [0, -0.4]) s.tube([[SKY.x + dx, low, z + dz], [SKY.x + dx, D - 0.35, z + dz]], 0.05, RUST, 7);
  for (const dx of [-1.75, 1.75]) for (let y = low + 0.3; y < D - 0.5; y += 1.3) {
    s.tube([[SKY.x + dx, y, z], [SKY.x + dx, y, z - 1.1]], 0.03, RUST, 5);
    s.tube([[SKY.x + dx, y, z], [SKY.x + dx, y + 1.3 > D - 0.5 ? y : y + 1.3, z - 0.4]], 0.018, RUST, 4);
  }
  for (const [, y, wide] of FRONT) for (const dy of [-2.45, 0, 2.45]) s.tube([[SKY.x - wide / 2 - 0.1, y + dy, z], [SKY.x + wide / 2 + 0.1, y + dy, z]], 0.04, RUST, 6);
  for (let k = 0; k < 3; k++) s.tube(hang([SKY.x - 1.5 + k * 0.1, D - 0.3, z], [SKY.x - 1.6, FRONT[1][1] + 1.5 - k, z], 0.25 + k * 0.1, 12), 0.014, CABLE, 4);
}

/** What holds the sign over the lifts. */
function sign(s: Shape): void {
  const [y, z] = [HOUSE.top + 0.2, HOUSE.z1 + 0.02];
  for (const dx of [-3.4, -1.9, 1.9, 3.4]) {
    const inside = Math.abs(dx) < 2;
    s.tube([[SKY.x + dx, inside ? y : D, z], [SKY.x + dx, D + 6.2, z]], 0.055, RUST, 8);
    s.tube([[SKY.x + dx, inside ? y : D, z - 1.9], [SKY.x + dx, D + 5, z]], 0.035, RUST, 6);
  }
  for (const dy of [4, 5.1, 6.15]) s.tube([[SKY.x - 3.9, D + dy, z], [SKY.x + 3.9, D + dy, z]], 0.035, RUST, 6);
  for (let k = 0; k < 6; k++) s.tube([[SKY.x - 3.4 + k * 1.13, D + (k % 2 ? 4 : 6.15), z - 0.02], [SKY.x - 2.27 + k * 1.13, D + (k % 2 ? 6.15 : 4), z - 0.02]], 0.02, RUST, 5);
  // Its wires run down to a box that ticks.
  for (let k = 0; k < 4; k++) s.tube(hang([SKY.x + 3.2 - k * 0.3, D + 4, z], [HOUSE.x1 + 0.06, D + 2.1 + k * 0.05, HOUSE.z1 - 0.9], 0.3 + k * 0.1, 12), 0.012, CABLE, 4);
  s.put([HOUSE.x1 + 0.02, D + 1.3, HOUSE.z1 - 1.9], [0, 90, 0], 1, () => s.thing('transformer'));
}

/** Bulbs between the house and the poles. */
function cords(s: Shape): void {
  const [a, b, c, d] = POLES.map(([x, z]): V3 => [x, D + 2.95, z]);
  for (const [x, y, z] of [a, b, c, d]) {
    s.tube([[x, D, z], [x, y + 0.08, z]], 0.032, DARK, 8);
    s.box(x - 0.13, D, z - 0.13, x + 0.13, D + 0.025, z + 0.13, STEEL, 0.006);
    s.ball([x, y + 0.1, z], 0.045, STEEL, 8);
  }
  const [l, r]: V3[] = [[HOUSE.x0, HOUSE.top + 0.1, HOUSE.z1 + 0.45], [HOUSE.x1, HOUSE.top + 0.1, HOUSE.z1 + 0.45]];
  for (const [p, q, sag] of [[a, l, 0.32], [a, b, 0.5], [b, l, 0.5], [b, d, 0.3], [d, l, 0.5], [c, r, 0.5], [c, d, 0.35]] as [V3, V3, number][]) {
    s.tube(hang(p, q, sag, 24), 0.01, CABLE, 5);
    const n = Math.round(Math.hypot(q[0] - p[0], q[2] - p[2]) / 0.62);
    const line = hang(p, q, sag, n);
    for (const [x, y, z] of line.slice(1, -1)) {
      s.tube([[x, y, z], [x, y - 0.075, z]], 0.016, CABLE, 6);
      s.ball([x, y - 0.11, z], 0.038, light(0xffb060), 9);
    }
  }
}

/** Two benches that look over the avenue, a table with what is left of the evening, and shoes by the bed. */
function evening(s: Shape): void {
  const r = s.rng;
  for (const [x, z] of SKY_BENCHES) s.put([x + 0.25, D, z], [0, -90, 0], 1, () => s.thing('bench'));
  const [tx, tz] = SKY_TABLE;
  s.put([tx, D, tz], [0, 15, 0], 1, () => {
    s.lathe([[0.4, 0.44], [0.42, 0.46], [0.42, 0.5], [0, 0.5]], WOOD, { round: 28 });
    s.lathe([[0.26, 0], [0.24, 0.03], [0.05, 0.06], [0.045, 0.44]], DARK, { round: 16 });
    s.put([0.1, 0.5, 0.05], [0, 30, 0], 1, () => s.thing('bowl'));
    for (const [x, z, c] of [[-0.18, 0.12, 0x23382a], [-0.24, -0.08, 0x6b2510], [0.05, -0.24, 0x23382a]]) s.put([x, 0.5, z], [0, 0, 0], 1, () => s.lathe([[0, 0], [0.03, 0.003], [0.033, 0.14], [0.013, 0.19], [0.013, 0.24], [0, 0.24]], { mat: 'lacquer', color: c }, { round: 10 }));
  });
  for (const [x, z, t] of [[tx + 0.75, tz + 0.5, 30], [tx + 0.7, tz - 0.55, 200]]) s.put([x, D, z], [0, t, 0], 1, () => s.thing('stool'));
  s.put([tx - 0.1, D, tz - 2.2], [0, 50, 0], 1, () => s.thing('chair'));
  s.put([16.4, D, -35.15], [0, 185, 0], 1, () => s.thing('crate'));
  s.put([16.4, D + 0.3, -35.15], [0, 178, 0], 1, () => s.thing('crate'));
  // An old set that somebody carried up a hundred meters to watch the match.
  s.put([16.4, D + 0.61, -35.15], [0, 172, 0], 1.25, () => s.thing('tv'));
  s.tube(Array.from({ length: 24 }, (_, i): V3 => [lerp(16.6, 18.4, i / 23), D + 0.02, -35 - 0.35 * Math.sin(i * 0.5) - (i * 10.2) / 23]), 0.012, CABLE, 4);
  // Shoes at the edge of the wooden floor.
  for (const [x, z, t] of [[16.75, -41.5, 80], [16.72, -41.25, 95]]) s.put([x, D, z], [0, t, 0], 1, () => {
    s.box(-0.045, 0, -0.14, 0.045, 0.03, 0.13, { mat: 'rubber', color: 0xbab6a8 }, 0.01);
    s.box(-0.04, 0.03, -0.13, 0.04, 0.085, 0.02, { mat: 'cloth', color: 0x7a2f2a }, 0.02);
  });
  // Washing between the machines' poles, in the warm air.
  const line = hang([24.75, D + 2.5, -35.3], [28.6, D + 2.5, -37.2], 0.14, 9);
  for (const p of [line[0], line[9]]) s.tube([[p[0], D, p[2]], [p[0], p[1] + 0.05, p[2]]], 0.022, STEEL, 7);
  s.tube(line, 0.007, CABLE, 4);
  for (let k = 1; k < 8; k++) {
    const [[ax, ay, az], [bx, by, bz]] = [line[k], line[k + 1]];
    const long = r.range(0.45, 0.95);
    if (k !== 4) s.grid(6, 8, (u, v) => [lerp(ax, bx, u * 0.88), lerp(ay, by, u * 0.88) - v * long, lerp(az, bz, u * 0.88) + Math.sin(u * 5 + v * 2 + k) * 0.03], { mat: 'cloth', color: [0x8d8d88, 0x7a2f2a, 0x24262a, 0x3b5068, 0x6d6a60][k % 5], sway: (_, v) => v * 0.16 });
  }
}

/** What keeps four hundred flats cool: louvers, fans in cages, ducts to the house, and a drip that never stops. */
function machines(s: Shape): void {
  COOLERS.forEach(([x, z, w, h, d], i) => s.put([x, D, z], [0, 0, 0], 1, () => {
    for (let k = 0; k < 11; k++) for (const q of [-1, 1]) {
      s.box(-w / 2 + 0.08, 0.2 + (k * (h - 0.4)) / 11, q * (d / 2 + 0.01) - 0.02, w / 2 - 0.08, 0.24 + (k * (h - 0.4)) / 11, q * (d / 2 + 0.01) + 0.02, STEEL, 0.006);
      s.box(q * (w / 2 + 0.01) - 0.02, 0.2 + (k * (h - 0.4)) / 11, -d / 2 + 0.08, q * (w / 2 + 0.01) + 0.02, 0.24 + (k * (h - 0.4)) / 11, d / 2 - 0.08, STEEL, 0.006);
    }
    for (const u of [-1, 1]) for (const v of [-1, 1]) s.box(u * (w / 2 - 0.03) - 0.05, 0, v * (d / 2 - 0.03) - 0.05, u * (w / 2 - 0.03) + 0.05, h + 0.02, v * (d / 2 - 0.03) + 0.05, ZINC, 0.01);
    for (const v of i === 0 ? [-0.52, 0.52] : [0]) {
      const q = 0.46;
      s.put([0, h, v], [0, v * 40, 0], 1, () => {
        s.lathe([[q, 0], [q, 0.2], [q - 0.05, 0.2], [q - 0.07, 0.02]], DARK, { round: 24 });
        for (let k = 0; k < 6; k++) s.put([0, 0.09, 0], [0, k * 60, 0], 1, () => s.grid(3, 2, (a, b) => [lerp(0.08, q - 0.08, a), 0.05 * (b - 0.5), lerp(-0.1, 0.12, b)], { mat: 'steel', color: 0x54585a }));
        for (const t of [0.35, 0.7, 1]) s.tube(Array.from({ length: 21 }, (_, k): V3 => [Math.cos((k / 20) * TAU) * q * t, 0.215, Math.sin((k / 20) * TAU) * q * t]), 0.006, STEEL, 4);
      });
    }
    s.box(w / 2 + 0.005, h * 0.62, -0.18, w / 2 + 0.014, h * 0.62 + 0.24, 0.18, YELLOW, 0.002);
  }));
  // Ducts on feet, from the machines to the house.
  const z = -44.05;
  s.tube([[26.7, D + 1.3, -43], [26.7, D + 2.05, z + 0.3], [26.3, D + 2.05, z], [24.4, D + 2.05, z - 0.5], [23, D + 2.05, -46.4]], 0.24, ZINC, 14);
  s.tube([[28.4, D + 0.2, -43.5], [28.4, D + 0.2, -35]], 0.05, RUST, 8);
  for (const [x, y] of [[25.9, 2.05], [24.9, 2.05]]) s.tube([[x, D, z - 0.1], [x, D + y - 0.2, z - 0.1]], 0.03, STEEL, 6);
  for (let k = 0; k < 3; k++) s.tube([[24.85 + k * 0.13, D + 0.09, -43.2], [24.85 + k * 0.13, D + 0.09, -36.4], [25.2 + k * 0.13, D + 0.09, -35.9], [27, D + 0.09, -35.9 - k * 0.1]], 0.04, [RUST, STEEL, ZINC][k], 7);
  for (let q = -42.6; q < -36.5; q += 1.5) s.box(24.76, D, q - 0.05, 25.2, D + 0.05, q + 0.05, { mat: 'wood', color: 0x3c2d22 }, 0.008);
}

/** Aerials along the east edge, each for a flat that doesn't trust the others'. */
function aerials(s: Shape): void {
  const r = s.rng;
  for (const [x, z, h] of [[28.5, -43.6, 4.6], [28.6, -40.4, 3.2], [28.55, -37.5, 5.4], [28.5, -35.2, 3.8], [17.4, -49.5, 4.2], [24.1, -49.5, 3.4]]) {
    s.tube([[x, D, z], [x, D + h, z]], 0.02, STEEL, 6);
    s.put([x, D + h, z], [0, r.range(0, 180), 0], 1, () => {
      for (let k = 0; k < 6; k++) s.tube([[-0.5 + k * 0.05, -k * 0.16, 0], [0.5 - k * 0.05, -k * 0.16, 0]], 0.008, STEEL, 4);
      s.tube([[0, -0.9, 0], [0, 0.02, 0]], 0.014, STEEL, 5);
    });
    s.tube(hang([x, D + h - 1, z], [x + Math.sign(SKY.x - x) * 0.3, D + 0.05, z + 0.5], 0.2, 10), 0.008, CABLE, 4);
  }
  for (const [x, z, t, k] of [[28.45, -42, 60, 1.2], [28.5, -38.7, 110, 1], [17.35, -46, -80, 1.3]]) {
    s.tube([[x, D, z], [x, D + 1.5, z]], 0.04, STEEL, 7);
    s.put([x, D + 1.35, z], [0, t, 0], k, () => s.thing('dish'));
  }
}
