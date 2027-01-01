/**
 * What stands and hangs in the crossing at night. The same real things as on the plaza, and what a whole block needs besides:
 * street lamps, signals, shop windows, a station with its tracks, and the insides of the houses.
 */
import { AROUND, AV, AW, CR, CW, DECK_TOP, DEEP, DISTRICT, DISTRICT_STALLS, EDGE, FLIGHTS, HALL, HALL_ROOF, LAMPS, LEVELS, LIFTS, PIECES, PODIUM, RAMP, ROAD, STILTS, STOOD, SX0, SZ1, TRAIN, VAULT, WALK, type PieceKind } from '../../content/district.ts';
import { CROSSING } from '../../content/district-city.ts';
import type { Shine } from '../../content/night.ts';
import { ART } from './art.ts';
import { each, onFront, type Front } from './common.ts';
import { bed } from './green.ts';
import { CROSSING_SELLERS, column, cooler, doorCloth, front, little, market, posters, shine, shop, side } from './night.ts';
import { cells, desk, monitor, plinth, rack, table } from './night-rooms.ts';
import { skydeck } from './skydeck.ts';
import { washing } from './washing.ts';
import { hang, lerp, TAU, type Paint, type Shape, type V3 } from './shape.ts';

const STEEL: Paint = { mat: 'steel', color: 0x6d7074 };
const DARK: Paint = { mat: 'steel', color: 0x2b2d30 };
const BLACK: Paint = { mat: 'steel', color: 0x1b1d20 };
const ZINC: Paint = { mat: 'steel', color: 0x8d9190 };
const RUST: Paint = { mat: 'rust', color: 0x7a5f4c };
const CONCRETE: Paint = { mat: 'concrete', color: 0x6a6a68 };
const STONE: Paint = { mat: 'concrete', color: 0x4c4e52 };
const WOOD: Paint = { mat: 'wood', color: 0x4a3627 };
const CABLE: Paint = { mat: 'rubber', color: 0x141516 };
const YELLOW: Paint = { mat: 'paint', color: 0xc79a1d };
const light = (color: number): Paint => ({ mat: 'neon', color });
const COMPANY = 0x7f8cff;
const AMBER = 0xff7a24;
const SAME: V3 = [0, 0, 0];

/** The tall shelves in the mall. */
const SELLING = new Set(['lampwall', 'sweets', 'hatwall', 'tvwall', 'kioskwall']);

export function district(s: Shape): void {
  for (const h of CROSSING.shines) if (!h.own) (h.kind === 'screen' ? screen : shine)(s, h);
  lampposts(s);
  houses(s);
  streets(s);
  market(s, DISTRICT_STALLS, CROSSING_SELLERS);
  registry(s);
  noodles(s);
  hall(s);
  square(s);
  mall(s);
  trades(s);
  garage(s);
  flights(s);
  skywalk(s);
  station(s);
  train(s);
  for (const { kind, box: b } of PIECES) PIECE[kind](s, b.x0, b.y0, b.z0, b.x1, b.y1, b.z1);
  overhead(s);
  roofs(s);
  skydeck(s, { cooler, posters });
  // Something green in every planter, and nobody knows who waters it.
  for (const [i, b] of DISTRICT.filter((q) => q.skin === 'planter').entries()) bed(s, b.x0, b.z0, b.x1, b.z1, b.y1, `crossing bed ${i}`);
  // Things from files aren't in the baked light, so something dark inside them throws their shadow.
  for (const { file, x, y, z, turn } of STOOD) if (file !== 'bollard') s.put([x, y, z], [0, turn, 0], 1, () => {
    const dark: Paint = { mat: 'rubber', color: 0x050505 };
    if (SELLING.has(file)) { s.box(-0.77, 0.05, 0.004, 0.77, 2.1, 0.014, dark, 0); s.box(-0.77, 0.05, 0.03, 0.77, 0.15, 0.38, dark, 0.01); }
    else if (file === 'fishtank') s.box(-0.7, 0.06, 0.08, 0.7, 0.09, 0.5, dark, 0);
    else if (file === 'records') s.box(-0.5, 0.1, 0.1, 0.5, 0.4, 0.6, dark, 0.02);
    else if (file === 'taxi' || file === 'coupe') s.box(-0.72, 0.19, -1.9, 0.72, 0.24, 1.9, dark, 0.02);
    else if (file === 'kei') s.box(-0.56, 0.18, -1.3, 0.56, 0.23, 1.3, dark, 0.02);
    else if (file === 'workbench') { s.box(-0.9, 0.05, 0.002, 0.9, 1.95, 0.006, dark, 0); s.box(-0.86, 0.84, 0.05, 0.86, 0.87, 0.62, dark, 0); }
    else if (file === 'tyres') for (const y of [0.3, 0.92, 1.54]) s.box(-1.08, y, 0.1, 0.4, y + 0.3, 0.45, dark, 0.02);
    else if (file === 'lift') for (const i of [-1, 1]) s.box(i * 1.34 - 0.06, 0.05, -0.12, i * 1.34 + 0.06, 2.2, 0.12, dark, 0);
    else if (file === 'van') s.box(-0.62, 0.2, -1.6, 0.62, 0.34, 1.6, dark, 0.05);
    else if (file === 'lockers') s.box(-0.7, 0.05, 0.05, 0.7, 1.8, 0.45, dark, 0.03);
    else if (file === 'ticket') s.box(-0.38, 0.05, 0.05, 0.38, 1.7, 0.4, dark, 0.03);
    else if (file === 'scooter') s.box(-0.1, 0.12, -0.4, 0.1, 0.2, 0.4, dark, 0.03);
    else if (file === 'vending') s.box(-0.44, 0.06, 0.05, 0.44, 1.7, 0.6, dark, 0.03);
    else if (file === 'dumpster') s.box(-1.1, 0.2, 0.2, 1.1, 0.9, 1.1, dark, 0.05);
    else if (file === 'battery') s.box(-0.5, 0.1, 0.1, 0.5, 2, 0.5, dark, 0.05);
  });
}

// --- In the street ---

/** The posts are models. What burns in them is ours, since each lamp has aged to a color of its own. */
function lampposts(s: Shape): void {
  for (const [x, z, turn, color] of LAMPS) s.put([x, 0, z], [0, turn, 0], 1, () => s.box(-0.1, 6.889, 1.78, 0.1, 6.897, 2.2, { mat: 'neon', color }, 0.002));
}

/** A shop that is still open: a deep window under a board, a door of glass, goods against the pane. */
function store(s: Shape, k: number, w: number): void {
  const r = s.rng;
  const warm = [0xffd9a0, 0xe6f2ff, 0xffc489, 0xfff3da, 0xd6ffe9][k % 5];
  const pane = (x0: number, x1: number, y0: number, y1: number, z: number): void => s.grid(1, 1, (u, v) => [lerp(x0, x1, u), lerp(y0, y1, v), z], { mat: 'pane', color: warm, uv: (u, v) => [(u - 0.5) * (x1 - x0) + 16 * (40 + k), (v - 0.5) * (y1 - y0)] }, () => [0, 0, -9]);
  const door = k % 2 ? w / 2 - 1.05 : -w / 2 + 0.1;
  const [a, b] = k % 2 ? [-w / 2 + 0.1, w / 2 - 1.15] : [-w / 2 + 1.15, w / 2 - 0.1];
  pane(a, b, 0.55, 2.5, 0.03);
  pane(door + 0.06, door + 0.89, 0.06, 2.36, 0.03);
  for (const x of [a - 0.05, b, lerp(a, b, 0.5) - 0.02, door, door + 0.9]) s.box(x, 0, 0, x + 0.05, 2.55, 0.1, DARK, 0.01);
  s.box(-w / 2, 2.5, 0, w / 2, 2.58, 0.12, DARK, 0.01);
  s.box(a - 0.05, 0, 0, b + 0.05, 0.55, 0.14, [CONCRETE, { mat: 'wood', color: 0x3a2a20 } as Paint, { mat: 'steel', color: 0x3c4446 } as Paint][k % 3], 0.02);
  s.tube([[door + (k % 2 ? 0.14 : 0.8), 0.9, 0.1], [door + (k % 2 ? 0.14 : 0.8), 1.4, 0.1]], 0.014, ZINC, 6);
  // What is for sale, dark against the light.
  for (let x = a + 0.2; x < b - 0.15; x += r.range(0.2, 0.42)) {
    const h = r.range(0.12, 0.5);
    s.box(x, 0.56, 0.035, x + r.range(0.08, 0.2), 0.56 + h, 0.05, { mat: 'rubber', color: [0x1c1a18, 0x2c1a12, 0x141c22, 0x3a1410][r.int(4)] }, 0.01);
  }
  // The board over it, a lamp for it, and an awning that has seen weather.
  s.box(-w / 2, 2.62, 0, w / 2, 3.16, 0.18, DARK, 0.02);
  const lit = r.next() < 0.5;
  s.grid(1, 1, (u, v) => [lerp(-w / 2 + 0.05, w / 2 - 0.05, u), lerp(2.66, 3.12, v), 0.19], ART.at(`fascia${k % 4}` as 'fascia0', { mat: lit ? 'lightbox' : 'art', color: lit ? 0xffffff : 0x5f5b50 }), () => [0, 0, -9]);
  if (r.next() < 0.6) {
    const tone = [0x3b4a3e, 0x6d2a22, 0x2d3a48, 0x4b473c][r.int(4)];
    s.grid(40, 8, (u, v) => [lerp(-w / 2, w / 2, u), 2.6 - v * 0.42 - (v > 0.9 ? 0.06 * Math.abs(Math.sin(u * 20)) : 0) - 0.02 * Math.abs(Math.sin(u * 20)) * Math.sin(v * Math.PI), 0.16 + v * 1.05], { mat: 'cloth', color: tone, sway: (_, v) => v * 0.02 });
    for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) s.tube([[x, 2.15, 0.1], [x, 2.2, 1.15]], 0.012, STEEL, 5);
  }
}

/** A door to the stairs: steel, a grille, bells for everybody who lives up there, and a light over it. */
function entry(s: Shape, k: number): void {
  s.box(-0.62, 0, 0, 0.62, 2.35, 0.08, DARK, 0.02);
  s.box(-0.5, 0.02, 0.05, 0.5, 2.15, 0.12, k % 2 ? { mat: 'rust', color: 0x5c4a3e } : { mat: 'steel', color: [0x39443f, 0x45332c, 0x2c3540][k % 3] }, 0.015);
  for (let i = 0; i < 5; i++) s.tube([[-0.34 + i * 0.17, 1.2, 0.13], [-0.34 + i * 0.17, 2, 0.13]], 0.009, STEEL, 5);
  s.box(0.72, 1.15, 0, 0.94, 1.6, 0.04, ZINC, 0.008);
  for (let i = 0; i < 8; i++) s.box(0.76 + (i % 2) * 0.09, 1.2 + (i >> 1) * 0.09, 0.04, 0.8 + (i % 2) * 0.09, 1.23 + (i >> 1) * 0.09, 0.046, i === k % 8 ? light(0xffb46a) : BLACK, 0.003);
  s.box(-0.2, 2.42, 0, 0.2, 2.5, 0.16, DARK, 0.01);
  s.box(-0.17, 2.4, 0.02, 0.17, 2.42, 0.14, light([0xffd9a0, 0xcfe2ff, 0xffb46a][k % 3]), 0.004);
}

/** The ground floor of a house: shops that are open, shops that aren't, doors and bills. `open` is how many of ten are. */
function ground(s: Shape, f: Front, seed: number, open = 4): void {
  const r = s.rng;
  onFront(s, f, () => {
    const n = Math.max(1, Math.floor(f.long / 3.5));
    const w = f.long / n;
    for (let i = 0; i < n; i++) s.put([(i + 0.5) * w, 0, 0], SAME, 1, () => {
      const k = seed * 5 + i * 3;
      const what = (k * 7 + seed) % 10;
      if (i % 4 === seed % 4) {
        s.put([-0.5, 0, 0], SAME, 1, () => entry(s, k));
        posters(s, [1.15, 1.65, 0.01], 0, 1, k);
        if (r.next() < 0.5) s.put([0.4, 3, 0], SAME, 1, () => cooler(s, r.next()));
      } else if (what < open) store(s, k, Math.min(w - 0.35, 3.2));
      else if (what < 9) shop(s, k % 4);
      else {
        posters(s, [0, 1.7, 0.01], 0, 3, k);
        s.put([-1.3, 0, 0], SAME, 1, () => s.thing('downpipe'));
        for (const x of [-0.6, 0.7]) s.put([x, 3, 0], SAME, 1, () => cooler(s, r.next()));
      }
    });
    // A band of concrete where the houses begin.
    s.box(0, 3.4, 0, f.long, 3.58, 0.16, CONCRETE, 0.02);
  });
}

/** Windows seen only from far down the street: panes, sills, and a cooler here and there. */
function plain(s: Shape, f: Front): void {
  const r = s.rng;
  each(s, f, 3.3, 3, (i, j) => {
    const color = r.next() < 0.4 ? [0xffb877, 0xffd9a8, 0xcfe6ff, 0xffa35e][r.int(4)] : 0x020203;
    s.grid(1, 1, (u, v) => [lerp(-0.7, 0.7, u), lerp(-0.72, 0.72, v), 0.03], { mat: 'pane', color, uv: (u, v) => [(u - 0.5) * 1.4 + 16 * ((i * 5 + j * 3) % 50), (v - 0.5) * 1.45] }, () => [0, 0, -9]);
    s.box(-0.82, -0.84, 0, 0.82, -0.72, 0.16, CONCRETE, 0.015);
    if (r.next() < 0.3) s.put([1.3, -0.3, 0], SAME, 1, () => cooler(s, r.next()));
  });
}

function houses(s: Shape): void {
  const [EX, EZ] = EDGE;
  const clip = (v: number, far: number): number => Math.max(-far, Math.min(far, v));
  AROUND.forEach(([x0, z0, x1, z1, top], i) => {
    const near = Math.max(Math.abs(x0), Math.abs(x1)) <= EX + 6 && Math.max(Math.abs(z0), Math.abs(z1)) <= EZ + 6;
    const list: Front[] = [];
    const face = (turn: number, at: V3, long: number): void => void (long > 2 && list.push({ name: `house${'-'.repeat(i % 5)}`, at, turn, long, foot: 3.6, top }));
    if (near) {
      if (z1 === -EZ) face(0, [clip(x0, EX), 0, z1], clip(x1, EX) - clip(x0, EX));
      else if (z0 === EZ) face(180, [clip(x1, EX), 0, z0], clip(x1, EX) - clip(x0, EX));
      else if (x1 === -EX) face(90, [x1, 0, clip(z1, EZ)], clip(z1, EZ) - clip(z0, EZ));
      else if (x0 === EX) face(-90, [x0, 0, clip(z0, EZ)], clip(z1, EZ) - clip(z0, EZ));
      for (const f of list) {
        front(s, f);
        ground(s, f, i);
      }
      return;
    }
    if (x1 === -AW) face(90, [x1, 0, z1], z1 - z0);
    else if (x0 === AW) face(-90, [x0, 0, z0], z1 - z0);
    else if (z1 === -CW) face(0, [x0, 0, z1], x1 - x0);
    else if (z0 === CW) face(180, [x1, 0, z0], x1 - x0);
    for (const f of list) plain(s, f);
  });
  // The houses of the block itself. Towers stand on two of them.
  const own: [Front, number, number][] = [
    [{ name: 'annex', at: [-46, 0, -37], turn: 0, long: 33.5, foot: 4.9, top: 14 }, 3, 0], [{ name: 'annex-n', at: [-AW, 0, -50], turn: 180, long: 33.5, foot: 3.6, top: 14 }, 6, 2], [{ name: 'annex-w', at: [-46, 0, -50], turn: -90, long: 13, foot: 3.6, top: 14 }, 2, 3], [{ name: 'annex-ea', at: [-AW, 0, -37], turn: 90, long: 13, foot: 3.6, top: 14 }, 8, 6],
    [{ name: 'home', at: [AW, 0, -50], turn: -90, long: 21, foot: 3.6, top: PODIUM - 0.3 }, 1, 6], [{ name: 'home-n', at: [29, 0, -50], turn: 180, long: 16.5, foot: 3.6, top: PODIUM - 0.3 }, 5, 3], [{ name: 'home-ea', at: [29, 0, -29], turn: 90, long: 21, foot: 3.6, top: PODIUM - 0.3 }, 4, 1],
    [{ name: 'low-east', at: [46, 0, -29], turn: 90, long: 21, foot: 3.6, top: DECK_TOP }, 7, 2], [{ name: 'low-n', at: [46, 0, -50], turn: 180, long: 14, foot: 3.6, top: DECK_TOP }, 9, 3], [{ name: 'low-s', at: [32, 0, -29], turn: 0, long: 14, foot: 3.6, top: DECK_TOP }, 2, 3],
    [{ name: 'high-w', at: [49, 0, -50], turn: -90, long: 21, foot: 3.6, top: PODIUM - 0.3 }, 3, 2], [{ name: 'high-ea', at: [62, 0, -29], turn: 90, long: 21, foot: 3.6, top: PODIUM - 0.3 }, 6, 4], [{ name: 'high-n', at: [62, 0, -50], turn: 180, long: 13, foot: 3.6, top: PODIUM - 0.3 }, 1, 4], [{ name: 'high-s', at: [49, 0, -29], turn: 0, long: 13, foot: 3.6, top: PODIUM - 0.3 }, 8, 3],
    [{ name: 'twin-w', at: [-62, 0, 12], turn: -90, long: 36, foot: 3.6, top: PODIUM - 0.3 }, 5, 4], [{ name: 'twin-s', at: [-44, 0, 48], turn: 180, long: 18, foot: 3.6, top: PODIUM - 0.3 }, 4, 3],
  ];
  for (const [f, seed, open] of own) {
    front(s, f);
    ground(s, f, seed, open);
  }
  // Blind sides, with everything that keeps a house going.
  for (const [x, z, turn, long, top, kind] of [
    [-AW, -34, 180, 33, PODIUM - 0.4, 1], [-46, -34, -90, 23, PODIUM - 0.4, 2], [29, -10.5, 90, 15, 8.6, 0], [29, -26, 180, 16, 8.6, 2], [AW, -29, 0, 16, PODIUM - 0.4, 1], [32, -26, -90, 15, 7.4, 1], [62, -10.5, 90, 15, 7.4, 0], [62, -26, 180, 30, 7.4, 2],
    [14, 50, 0, 48, PODIUM - 0.4, 0], [62, 50, 90, 20, PODIUM - 0.4, 2],
  ] as const) s.put([x, 0, z], [0, turn, 0], 1, () => side(s, long, top, kind));
  for (const [x, y, z, turn, n, k] of [[-46.02, 1.7, -30, -90, 3, 1], [29.02, 1.7, -19, 90, 2, 4], [31.98, 1.7, -24.4, -90, 2, 6], [-13.98, 1.5, 15, 90, 1, 2], [40, 1.7, -26.02, 180, 3, 3], [52, 1.7, -26.02, 180, 3, 7], [33, 1.7, 50.02, 0, 3, 5], [56.4, 1.7, 29.98, 180, 3, 0], [AW - 0.02, 1.7, -12, -90, 1, 2]] as const) posters(s, [x, y, z], turn, n, k);
}

/** Concrete across the ends of the streets, painted so that somebody stops, with a fence and lamps that blink no more. */
function streets(s: Shape): void {
  const [EX, EZ] = EDGE;
  const gate = (at: V3, turn: number, half: number): void => s.put(at, [0, turn, 0], 1, () => {
    for (let x = -half; x < half; x += 0.42) s.put([x, 0.34, 0.31], SAME, 1, () => s.grid(1, 1, (u, v) => [u * 0.2 + v * 0.3, v * 0.42, 0], YELLOW, () => [0, 0, -9]));
    for (let x = -half; x <= half + 0.01; x += half / 5) {
      s.box(x - 0.04, 0.95, -0.04, x + 0.04, 3.3, 0.04, STEEL, 0.008);
      s.ball([x, 3.38, 0], 0.07, light(0xff3a1c), 8);
    }
    for (const y of [1.1, 2.1, 3.15]) s.tube([[-half, y, 0], [half, y, 0]], 0.018, STEEL, 5);
    for (let x = -half + 0.2; x < half; x += 0.24) s.tube([[x, 1.1, 0], [x, 3.15, 0]], 0.008, STEEL, 3);
    s.put([-half * 0.35, 2.4, 0.05], SAME, 1.3, () => posters(s, SAME, 0, 1, 6));
  });
  gate([0, 0, -EZ + 0.6], 0, AW - 0.4);
  gate([0, 0, EZ - 0.6], 180, AW - 0.4);
  gate([-EX + 0.6, 0, 0], 90, CW - 0.4);
  gate([EX - 0.6, 0, 0], -90, CW - 0.4);
  // Gullies in the curb where the water goes.
  for (const k of [-1, 1]) {
    for (let z = -50; z <= 50; z += 12.5) if (Math.abs(z) > 14) grate(s, k * (AV - 0.28), ROAD, z, 0.44, 0.8);
    for (let x = -60; x <= 60; x += 15) if (Math.abs(x) > 16) grate(s, x, ROAD, k * (CR - 0.28), 0.8, 0.44);
  }
  // And grates over the vents.
  for (const [x, y, z, wide] of CROSSING.vents) if (Math.abs(y) < 0.2) grate(s, x, y, z, wide, wide);
}
function grate(s: Shape, x: number, y: number, z: number, w: number, d: number): void {
  s.box(x - w / 2, y + 0.001, z - d / 2, x + w / 2, y + 0.012, z + d / 2, { mat: 'rubber', color: 0x070808 }, 0.004);
  const n = Math.round(d / 0.075);
  for (let i = 0; i <= n; i++) s.box(x - w / 2, y + 0.008, lerp(z - d / 2, z + d / 2, i / n) - 0.012, x + w / 2, y + 0.022, lerp(z - d / 2, z + d / 2, i / n) + 0.012, STEEL, 0.004);
}

/** A screen as large as a house front: a case, a walkway under it for whoever changes its lamps, and the arms that hold it. */
function screen(s: Shape, h: Shine): void {
  const [w, t] = h.size;
  s.put(h.at, [0, h.way as number, 0], 1, () => {
    s.box(-w / 2 - 0.25, -t / 2 - 0.25, -0.5, w / 2 + 0.25, t / 2 + 0.25, 0.02, DARK, 0.05);
    for (const y of [-t / 2 - 0.34, t / 2 + 0.14]) s.box(-w / 2 - 0.3, y, -0.5, w / 2 + 0.3, y + 0.2, 0.18, STEEL, 0.03);
    s.box(-w / 2, -t / 2 - 1.5, -0.3, w / 2, -t / 2 - 1.44, 0.75, DARK, 0.01);
    for (let x = -w / 2; x <= w / 2 + 0.01; x += w / 10) {
      s.tube([[x, -t / 2 - 1.45, 0.72], [x, -t / 2 - 0.5, 0.72]], 0.018, STEEL, 5);
      s.tube([[x, -t / 2 - 1.46, 0.6], [x, -t / 2 - 2, -0.3]], 0.025, STEEL, 5);
    }
    for (const y of [-0.95, -0.52]) s.tube([[-w / 2, -t / 2 + y, 0.72], [w / 2, -t / 2 + y, 0.72]], 0.018, STEEL, 5);
    s.box(-w * 0.3, -t / 2 - 2.7, -0.3, w * 0.3, -t / 2 - 1.75, 0.05, DARK, 0.03);
    s.grid(1, 1, (u, v) => [lerp(-w * 0.295, w * 0.295, u), lerp(-t / 2 - 2.66, -t / 2 - 1.79, v), 0.06], ART.at('claim', { mat: 'lightbox', color: 0xd9ccff }), () => [0, 0, -9]);
  });
}

/** A handrail up a flight of stairs: from its foot to its head, on posts. */
function banister(s: Shape, a: V3, b: V3, paint: Paint = ZINC): void {
  // It starts on the first step, so that nobody at the foot stands in it.
  a = [lerp(a[0], b[0], 0.05), lerp(a[1], b[1], 0.05), lerp(a[2], b[2], 0.05)];
  const up = (p: V3, y: number): V3 => [p[0], p[1] + y, p[2]];
  const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.5));
  s.tube([up(a, 0.95), up(b, 0.95)], 0.024, paint, 8);
  for (const y of [0.35, 0.65]) s.tube([up(a, y), up(b, y)], 0.01, paint, 5);
  for (let i = 0; i <= n; i++) {
    const p: V3 = [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n), lerp(a[2], b[2], i / n)];
    s.tube([p, up(p, 0.95)], 0.016, paint, 6);
  }
}
const both = (s: Shape, a: V3, b: V3, off: V3, paint?: Paint): void => {
  banister(s, a, b, paint);
  banister(s, [a[0] + off[0], a[1], a[2] + off[2]], [b[0] + off[0], b[1], b[2] + off[2]], paint);
};

/** Steel cheeks on both sides of every flight, a smooth underside, and a worn edge on every step. */
function flights(s: Shape): void {
  for (const [x0, z0, x1, z1, y0, y1, way, skin] of FLIGHTS) {
    const alongX = way.endsWith('x'), back = way.startsWith('-');
    const [from, to, p, q] = alongX ? [back ? x1 : x0, back ? x0 : x1, z0, z1] : [back ? z1 : z0, back ? z0 : z1, x0, x1];
    const at = (t: number, y: number, v: number): V3 => (alongX ? [lerp(from, to, t), y, v] : [v, y, lerp(from, to, t)]);
    const rise = y1 - y0, n = Math.ceil(rise / 0.21), low = Math.min(0.9, 0.52 / rise);
    const paint: Paint = skin === 'wood' ? WOOD : skin === 'trim' ? { mat: 'concrete', color: 0x55575a } : DARK;
    const under = (t: number): number => Math.max(y0 + 0.01, y0 + rise * t - 0.52);
    s.grid(8, 1, (u, v) => at(lerp(low, 1, u), under(lerp(low, 1, u)), lerp(p, q, v)), paint);
    for (const v of [p - 0.03, q + 0.03]) {
      s.grid(12, 1, (u, w) => at(u, w > 0.5 ? y0 + rise * u + 0.24 : under(u), v), paint);
      s.tube([at(0, y0 + 0.24, v), at(1, y1 + 0.24, v)], 0.022, paint, 5);
      s.tube([at(low, y0 + 0.01, v), at(1, y1 - 0.52, v)], 0.022, paint, 5);
    }
    for (let i = 0; i < n; i++) {
      const top = y0 + (rise * (i + 1)) / n, [a, b] = [at(i / n, top, p + 0.02), at(i / n, top, q - 0.02)];
      s.box(Math.min(a[0], b[0]) - (alongX ? 0.012 : 0), top - 0.03, Math.min(a[2], b[2]) - (alongX ? 0 : 0.012), Math.max(a[0], b[0]) + (alongX ? 0.03 : 0), top + 0.004, Math.max(a[2], b[2]) + (alongX ? 0 : 0.03), i === 0 || i === n - 1 ? YELLOW : ZINC, 0.003);
    }
  }
}

// --- The Registry ---

function registry(s: Shape): void {
  const r = s.rng;
  const fin: Paint = { mat: 'steel', color: 0x24262a };
  // Black fins at every pier, two floors high, and a thin line of light where the floors meet.
  for (let i = 0; i <= 7; i++) s.box(-36 + i * 3.357 - 0.05, 0, -CW, -36 + i * 3.357 + 0.05, PODIUM + 0.9, -CW + 0.34, fin, 0.012);
  for (const x of [-45.9, -43.4, -40.8, -38.3]) s.box(x - 0.05, 0, -CW, x + 0.05, PODIUM + 0.9, -CW + 0.34, fin, 0.012);
  for (let i = 0; i <= 7; i++) s.box(-AW, 0, -33.7 + i * 3.271 - 0.05, -AW + 0.34, i === 3 ? PODIUM - 0.05 : PODIUM + 0.9, -33.7 + i * 3.271 + 0.05, fin, 0.012);
  for (const y of [PODIUM - 0.34]) {
    s.box(-46, y, -CW, -AW + 0.3, y + 0.05, -CW + 0.28, fin, 0.01);
    s.box(-45.9, y - 0.02, -CW + 0.2, -AW + 0.2, y, -CW + 0.235, light(COMPANY), 0.004);
    s.box(-AW + 0.2, y - 0.02, -33.8, -AW + 0.235, y, -CW + 0.2, light(COMPANY), 0.004);
  }
  // Canopies over the two doors.
  s.box(-25.4, 3.2, -CW, -18.4, 3.42, -CW + 2.2, fin, 0.03);
  for (const z of [0.5, 1.1, 1.7]) s.box(-25.1, 3.185, -CW + z - 0.03, -18.7, 3.202, -CW + z + 0.03, light(0xc9dcff), 0.004);
  s.grid(1, 1, (u, v) => [lerp(-24.6, -19.2, u), lerp(3.44, 4.06, v), -CW + 2.12], ART.at('claim', { mat: 'lightbox', color: 0xa8c4ff }), () => [0, 0, -99]);
  s.box(-24.7, 3.42, -CW + 2.04, -19.1, 4.1, -CW + 2.11, BLACK, 0.01);
  s.box(-AW, 3.2, -24.5, -AW + 1.8, 3.4, -20.5, fin, 0.03);
  for (const x of [0.5, 1.2]) s.box(-AW + x - 0.03, 3.185, -24.2, -AW + x + 0.03, 3.202, -20.8, light(0xc9dcff), 0.004);
  // The wall of what they keep, around the lifts: every cell a year of somebody's.
  s.put([-32, 0.5, LIFTS[3]], SAME, 1, () => cells(s, 31, 16));
  s.put([-32, WALK + 0.5, LIFTS[3]], SAME, 1, () => cells(s, 31, 18));
  for (const y of [0, WALK]) [-25.6, -23.5, -21.4].forEach((z, i) => s.put([LIFTS[2], y + 0.02, z], [0, 90, 0], 1, () => {
    s.box(-0.78, 0, 0, 0.78, 2.5, 0.05, BLACK, 0.01);
    for (const k of [-1, 1]) s.box(Math.min(0.008 * k, 0.62 * k), 0.02, 0.03, Math.max(0.008 * k, 0.62 * k), 2.2, 0.065, { mat: 'steel', color: 0x777b7e }, 0.006);
    s.box(-0.2, 2.28, 0.05, 0.2, 2.42, 0.058, light([COMPANY, AMBER, COMPANY][i]), 0.002);
    s.box(0.86, 1, 0, 0.96, 1.22, 0.03, ZINC, 0.006);
  }));
  // A skirting, a shelf of light, steel round the feet of the columns.
  for (const [x, z] of [[-18, -12.6], [-18, -20], [-18, -27], [-27, -12.6], [-35.4, -12.6]]) for (const y of [0, WALK]) {
    s.box(x - 0.37, y, z - 0.37, x + 0.37, y + 0.9, z + 0.37, { mat: 'steel', color: 0x35383c }, 0.012);
    s.box(x - 0.374, y + 0.92, z - 0.374, x + 0.374, y + 0.935, z + 0.374, light(COMPANY), 0.003);
  }
  // Light that hangs in the hall: bars at many heights, like a chord.
  for (let i = 0; i < 26; i++) {
    const [x, z, y] = [-34 + r.range(0, 15), -24 + r.range(0, 9.5), r.range(6.4, 9.3)];
    if (x < -27.4 && z < -19.6) continue;
    const long = r.range(0.9, 2.2);
    s.box(x - 0.016, y, z - 0.016, x + 0.016, y + long, z + 0.016, light(i % 7 === 0 ? AMBER : 0xa9b6ff), 0.004);
    s.tube([[x, y + long, z], [x, PODIUM - 0.3, z]], 0.004, CABLE, 3);
  }
  both(s, [-26.45, 0.02, -18], [-26.45, WALK, -27], [3.4, 0, 0]);
  s.put([-44.55, 0, -23.5], SAME, 1, () => {
    banister(s, [0.8, 0, 0], [0.8, WALK, -8.5], STEEL);
    banister(s, [0.8, WALK, 0], [0.8, PODIUM, -8.5], STEEL);
  });
  // The machine room for memories, behind its lock.
  const [vx0, vz0, vx1] = VAULT;
  s.put([vx0 + 0.13, WALK + 0.4, (vz0 - 10.8) / 2], [0, 90, 0], 1, () => cells(s, 21, 18));
  s.put([(vx0 + vx1) / 2 - 1.5, WALK, vz0 + 0.55], SAME, 1, () => rack(s, 1.5, 2, 0.8));
  s.put([-39.1, WALK, -13.6], SAME, 1, () => plinth(s));
  for (let k = 0; k < 6; k++) s.tube([[-39.5 + k * 0.05, WALK + 0.1, -14.1], [-39.8 + k * 0.05, WALK + 0.03, -14.6], [-41 + k * 0.05, WALK + 0.03, -15], [-41.7, WALK + 0.03, -14.6 + k * 0.05]], 0.014, CABLE, 6);
  // Racks upstairs, where the years are copied.

  for (const [x, y, z, t, w] of [[-33.5, WALK, -33.35, 0, 3.4], [-20, WALK, -33.35, 0, 3.4], [-37, 0, -33.35, 0, 1.6]] as const) s.put([x, y, z], [0, t, 0], 1, () => rack(s, w, 2.1, 0.6));
  // The roof garden: lights in the path, a rail.
  for (const [x, z] of [[-16.9, -25], [-16.9, -22.4], [-14.2, -28.4], [-14.2, -18], [-30, -12.9], [-20.6, -12.9], [-42, -12.2]]) s.put([x, PODIUM, z], SAME, 1, () => {
    s.lathe([[0.05, 0], [0.05, 0.5], [0.09, 0.52], [0.09, 0.6], [0, 0.62]], DARK, { round: 10 });
    s.lathe([[0.045, 0.46], [0.052, 0.47], [0.052, 0.505], [0.045, 0.515]], light(0xffe0b0), { round: 10 });
  });
  for (const [a, b] of [[[-45.8, PODIUM + 1.1, -CW - 0.2], [-AW - 0.2, PODIUM + 1.1, -CW - 0.2]], [[-AW - 0.2, PODIUM + 1.1, -CW - 0.2], [-AW - 0.2, PODIUM + 1.1, -22.7]], [[-AW - 0.2, PODIUM + 1.1, -24.9], [-AW - 0.2, PODIUM + 1.1, -33.8]]] as [V3, V3][]) s.tube([a, b], 0.025, ZINC, 7);
  // The park: a fence, and what the hut is for.
  s.put([-54, 0, -45.5], [0, 90, 0], 1, () => {
    for (let k = 0; k < 9; k++) s.box(-2.2, 0.5 + k * 0.24, 0, 0.6, 0.64 + k * 0.24, 0.05, STEEL, 0.008);
    s.box(1, 0.05, 0, 2.1, 2.3, 0.06, { mat: 'steel', color: 0x49514a }, 0.012);
    s.grid(1, 1, (u, v) => [1.35 + u * 0.4, 1.4 + v * 0.38, 0.07], YELLOW, () => [0, 0, -9]);
  });
  for (const x of [-61.8, -50.9]) for (let k = 0; k <= (x < -60 ? 9 : 9); k++) s.tube([[x + k * 0.52, 0.9, -11], [x + k * 0.52, 1.9, -11]], 0.014, DARK, 5);
  for (const [a, b] of [[-61.8, -57.1], [-50.9, -46.2]]) for (const y of [1, 1.8]) s.tube([[a, y, -11], [b, y, -11]], 0.02, DARK, 6);
}

// --- Noodles, and the games over them ---

function noodles(s: Shape): void {
  const r = s.rng;
  // A cloth over the opening in strips, and a hood over the stove.
  for (let k = 0; k < 8; k++) doorCloth(s, (x, y, z) => [AW + 0.02 + z, 3 - y, -20.5 + k * 0.8 + x], 0.752, 0.6, k);
  // The hooks of the lanterns.
  for (const z of [-23.6, -21.1, -13.5]) s.tube([[AW - 0.45, 3.32, z], [AW - 0.45, 3.35, z], [AW + 0.05, 3.39, z]], 0.012, CABLE, 5);
  s.put([22.46, 3.02, -17.4], [0, -90, 0], 1, () => {
    s.box(-2.6, -0.34, -0.1, 2.6, 0.34, 0.04, DARK, 0.02);
    s.grid(1, 1, (u, v) => [lerp(-2.55, 2.55, u), lerp(-0.3, 0.3, v), 0.05], ART.at('board', { mat: 'lightbox', color: 0xa08c6c }), () => [0, 0, -9]);
  });
  s.box(23.7, 2.2, -20.2, 25.2, 2.5, -14.8, { mat: 'steel', color: 0x8a8c8b }, 0.02);
  s.box(24.1, 2.5, -18, 24.8, 3.6, -17, { mat: 'steel', color: 0x8a8c8b }, 0.02);
  // Bottles on the counter, bowls in front of the stools.
  for (let z = -20.3; z < -14.2; z += 0.21) if (r.next() < 0.6) s.put([20.2, 1.02, z], SAME, 1, () => {
    const h = r.range(0.16, 0.3);
    s.lathe([[0, 0], [0.034, 0.003], [0.034, h * 0.6], [0.013, h * 0.8], [0.013, h], [0, h]], { mat: 'lacquer', color: [0x6b2510, 0x20301f, 0xb8b5a6, 0x3c1508][r.int(4)] }, { round: 9 });
  });
  for (const z of [-19.7, -18.4, -15.3]) s.put([19.65, 1.02, z], [0, z * 50, 0], 1, () => s.thing('bowl'));
  both(s, [26.66, 0.02, -14.5], [26.66, WALK, -23.5], [1.78, 0, 0], WOOD);
  // Upstairs: lines of light that run into the corners, and a sign for prizes.
  for (const [y, c] of [[8.5, 0xff3f8e], [8.38, 0x2fb8ff]] as const) {
    s.tube([[12.9, y, -25.6], [28.6, y, -25.6], [28.6, y, -10.9], [12.9, y, -10.9], [12.9, y, -25.6]], 0.016, light(c), 6);
  }
  for (const x of [15.6, 20.4]) s.put([x, 7.74, -25.66], SAME, 1, () => {
    for (let k = 0; k < 4; k++) s.put([(k - 1.5) * 1.02, 0, 0], SAME, 1, () => little(s, (k * 3 + Math.round(x)) % 8, 0.9, 1.1, 0x8a8480));
  });
  s.put([24.47, WALK, -20], [0, -90, 0], 1, () => posters(s, [0, 1.7, 0], 0, 3, 1));
}

// --- The covered market ---

function hall(s: Shape): void {
  const [x0, z0, x1, z1] = HALL;
  const top = HALL_ROOF - 0.34;
  // Trusses as thin as they could be made.
  for (let x = x0 + 2; x < x1; x += 4.25) {
    for (const y of [top, top - 0.85]) s.tube([[x, y, z0 + 0.3], [x, y, z1 - 0.3]], 0.05, RUST, 6);
    const n = 10;
    for (let i = 0; i < n; i++) s.tube([[x, i % 2 ? top : top - 0.85, lerp(z0 + 0.3, z1 - 0.3, i / n)], [x, i % 2 ? top - 0.85 : top, lerp(z0 + 0.3, z1 - 0.3, (i + 1) / n)]], 0.026, RUST, 5);
  }
  for (const z of [-23.6, -18.3, -13]) s.tube([[x0 + 0.3, top - 0.9, z], [x1 - 0.3, top - 0.9, z]], 0.035, STEEL, 6);
  // A duct as fat as a barrel, and the cold water.
  s.tube([[33, 5.9, -20.2], [61, 5.9, -20.2]], 0.34, ZINC, 16);
  for (let x = 34; x < 61; x += 2.4) s.put([x, 5.9, -20.2], [0, 0, 90], 1, () => s.collar(0, 0, 0, 0.37, 0.08, STEEL));
  for (const [z, r] of [[-25.4, 0.06], [-25.1, 0.04]] as const) s.tube([[32.4, 4.6, z], [61.6, 4.6, z]], r, RUST, 7);
  // Shutters rolled up over every gate.
  for (const [x, w, z, turn, y] of [[36.5, 5, -CW, 0, 4.2], [46.5, 5, -CW, 0, 4.2], [56.5, 5, -CW, 0, 4.2], [36.5, 3, -26, 180, 3], [46.5, 3, -26, 180, 3], [56.5, 3, -26, 180, 3]] as const) s.put([x, y, z], [0, turn, 0], 1, () => {
    s.box(-w / 2 - 0.1, 0, 0, w / 2 + 0.1, 0.5, 0.42, { mat: 'shutter', color: 0x5f6466 }, 0.05);
    for (const k of [-1, 1]) s.box(k * (w / 2) - 0.05, -y, 0, k * (w / 2) + 0.05, 0, 0.14, STEEL, 0.01);
    s.box(-w / 2, -0.12, 0.1, w / 2, 0.02, 0.24, { mat: 'shutter', color: 0x5f6466 }, 0.02);
  });
  // Numbers of the rows, on boxes that hang from the trusses.
  for (const [x, z, k] of [[38.8, -18.4, 1], [45.6, -14.6, 5], [48.6, -22.4, 0], [57.2, -18.4, 3]] as const) {
    s.put([x + 1, 4.9, z], SAME, 1, () => little(s, k, 1, 1));
    for (const d of [-0.4, 0.4]) s.tube([[x + 1 + d, 5.4, z], [x + 1 + d, top - 0.85, z]], 0.006, CABLE, 3);
  }
  // Crates against the walls, where the vans unload.
  const r = s.rng;
  for (const [x, z, n, t] of [[33, -24.9, 4, 90], [33, -24.4, 3, 92], [60.9, -24.8, 5, 88], [60.9, -24.3, 3, 90], [60.9, -12, 4, 90], [42.1, -11.3, 3, 0], [42.6, -11.3, 2, 3], [51.4, -25.2, 4, 0], [51.9, -25.2, 4, 2]]) for (let k = 0; k < n; k++) s.put([x, 0.02 + k * 0.3, z], [0, t + r.range(-4, 4), 0], 1, () => s.thing('crate'));
}

// --- The square, and the tower over it ---

function square(s: Shape): void {
  s.put([41 - 1.5, 0, 25.6 - 7.9], SAME, 1, () => column(s));
  // Steel shoes on the stilts, braces between them, and light in their joints.
  for (const [x, z] of STILTS) {
    s.box(x - 0.8, 0, z - 0.8, x + 0.8, 1.3, z + 0.8, { mat: 'steel', color: 0x35383c }, 0.02);
    s.box(x - 0.805, 1.34, z - 0.805, x + 0.805, 1.37, z + 0.805, light(0xffc98a), 0.004);
    s.box(x - 0.95, PODIUM - 0.9, z - 0.95, x + 0.95, PODIUM - 0.32, z + 0.95, { mat: 'steel', color: 0x35383c }, 0.03);
  }
  for (const [z, a, b] of [[12, 45.4, 52.9], [28.8, 52.9, 60.6]]) {
    s.tube([[a, 5.6, z], [b, 10, z]], 0.13, DARK, 10);
    s.tube([[b, 5.6, z], [a, 10, z]], 0.13, DARK, 10);
  }
  // The underside: panels of steel with a grid of thin lines, as if the tower were still landing.
  for (let x = 46; x < 62; x += 3.6) s.box(x - 0.06, PODIUM - 0.46, CW + 0.2, x + 0.06, PODIUM - 0.3, 29.9, DARK, 0.01);
  for (let z = 12; z < 30; z += 3.6) s.box(44.2, PODIUM - 0.42, z - 0.05, 61.9, PODIUM - 0.3, z + 0.05, DARK, 0.01);
  s.box(44, PODIUM - 0.5, CW - 0.06, 62.1, PODIUM + 0.2, CW + 0.06, BLACK, 0.02);
  s.box(44, PODIUM - 0.54, CW - 0.1, 62.1, PODIUM - 0.5, CW - 0.04, light(0xffc98a), 0.005);
  // Over the station's mouth, and a map for those who go down.
  s.put([19, 3.2, 23.62], SAME, 1, () => {
    s.box(-2.3, 0, -0.14, 2.3, 0.62, 0, BLACK, 0.02);
    for (const [i, x] of [-1.7, -0.9].entries()) s.put([x, 0.31, 0], SAME, 1, () => s.grid(1, 1, (u, v) => [lerp(-0.3, 0.3, u), lerp(-0.27, 0.27, v), 0.006], ART.at(i ? 'box3' : 'box0', { mat: 'lightbox', color: 0xffffff }), () => [0, 0, -9]));
    s.box(-0.3, 0.27, 0, 2.1, 0.33, 0.012, light(0x3fd0ff), 0.004);
    for (const x of [0.2, 0.9, 1.6]) s.ball([x, 0.3, 0.012], 0.055, light(0xf2f8ff), 8);
  });
  for (const x of [17.1, 20.9]) s.box(x - 0.03, 3.16, 14, x + 0.03, 3.2, 23.4, light(0xdfeaff), 0.004);
}

// --- The mall ---

/** How each shop in the mall has dressed its walls: boards, striped paper, tiles or bare steel, a shelf of light over the goods, spots on a rail. */
function trades(s: Shape): void {
  const looks: { at: [number, number]; y: number; wall: Paint; other: Paint; line: number; kind: 'boards' | 'stripes' | 'tiles' | 'steel' }[] = [
    { at: [SX0 + 0.3, 24.1], y: 0.02, wall: { mat: 'lacquer', color: 0x4a2c1a }, other: { mat: 'wood', color: 0x2a1a10 }, line: 0xffc07a, kind: 'boards' },
    { at: [24.3, 35.3], y: 0.02, wall: { mat: 'paper', color: 0xe6c8c4 }, other: { mat: 'paper', color: 0xb04a58 }, line: 0xffd0d8, kind: 'stripes' },
    { at: [35.5, 50], y: 0.02, wall: { mat: 'lacquer', color: 0x1c5064 }, other: { mat: 'lacquer', color: 0x2f8fa8 }, line: 0x7fe0ff, kind: 'tiles' },
    { at: [SX0 + 0.3, 24.1], y: WALK, wall: { mat: 'lacquer', color: 0x1f3a30 }, other: { mat: 'wood', color: 0x15281f }, line: 0xd8ffdc, kind: 'boards' },
    { at: [24.3, 35.3], y: WALK, wall: { mat: 'paper', color: 0xc8772a }, other: { mat: 'paper', color: 0x5a2a1a }, line: 0xffb04a, kind: 'stripes' },
    { at: [35.5, 50], y: WALK, wall: { mat: 'steel', color: 0x33363c }, other: { mat: 'steel', color: 0x202226 }, line: 0x9fe8ff, kind: 'steel' },
  ];
  const Z = SZ1 - 0.3, HIGH = 4.96;
  looks.forEach(({ at: [x0, x1], y, wall, other, line, kind }, shop) => {
    const r = s.rng;
    // The back wall whole, the sides from the front to the back. Each is drawn from its left end, seen from the room.
    const sides: [V3, number, number][] = [[[x1, y, Z], 180, x1 - x0]];
    // One can look in from the street on one end, and the other stays open.
    if (shop % 3) sides.push([[x0, y, Z], 90, Z - 45.1]);
    if (shop % 3 < 2) sides.push([[x1, y, 45.1], -90, Z - 45.1]);
    for (const [from, turn, long] of sides) s.put(from, [0, turn, 0], 1, () => {
      const wide = { boards: 0.16, stripes: 0.3, tiles: 0.3, steel: 1.2 }[kind];
      const n = Math.max(1, Math.round(long / wide)), b = long / n;
      const shade = (p: Paint): Paint => { const k = r.range(0.85, 1.12), c = p.color as number; return { ...p, color: [16, 8, 0].reduce((sum, q) => sum | (Math.min(255, Math.round(((c >> q) & 255) * k)) << q), 0) }; };
      for (let i = 0; i < n; i++) {
        const [a, c] = [i * b, (i + 1) * b];
        if (kind === 'boards') s.box(a + 0.002, 0.14, 0, c - 0.002, HIGH, 0.014 + r.range(0, 0.004), shade(wall), 0.004);
        else if (kind === 'stripes') s.box(a, 0.14, 0, c, HIGH, 0.006, i % 2 ? wall : other, 0);
        else if (kind === 'tiles') for (let k = 0; k < 9; k++) s.box(a + 0.003, 0.14 + k * 0.3, 0, c - 0.003, 0.434 + k * 0.3, 0.012, shade((i * 5 + k * 3) % 11 === 0 ? other : wall), 0.004);
        else {
          s.box(a + 0.01, 0.14, 0, c - 0.01, 2.5, 0.02, wall, 0.006); s.box(a + 0.01, 2.52, 0, c - 0.01, HIGH, 0.02, other, 0.006);
          for (const u of [a + 0.06, c - 0.06]) for (const v of [0.24, 2.4, 2.62, HIGH - 0.1]) s.ball([u, v, 0.02], 0.012, ZINC, 6);
        }
      }
      if (kind === 'tiles') s.box(0, 2.84, 0, long, HIGH, 0.008, { mat: 'plaster', color: 0x24404a }, 0);
      s.box(0, 0, 0, long, 0.14, 0.03, other, 0.005);
      s.box(0, HIGH - 0.1, 0, long, HIGH, 0.05, other, 0.008);
    });
    // Over the goods: a deep board with a line of light below and boxes from the last delivery on top.
    const [a, c] = [x0 + 0.5, x1 - (shop % 3 === 2 ? 3.4 : 0.5)];
    s.box(a, y + 2.62, Z - 0.5, c, y + 2.68, Z - 0.02, kind === 'steel' || kind === 'tiles' ? ZINC : WOOD, 0.008);
    s.box(a + 0.05, y + 2.608, Z - 0.46, c - 0.05, y + 2.62, Z - 0.43, light(line), 0.002);
    for (let x = a + 0.4; x < c; x += 1.7) s.tube([[x, y + 2.62, Z - 0.44], [x, y + 2.25, Z - 0.03]], 0.014, DARK, 6);
    for (let x = a + 0.1; x < c - 0.7;) {
      const [w, h, d] = [r.range(0.3, 0.62), r.range(0.2, 0.44), r.range(0.28, 0.38)];
      const card: Paint = { mat: 'paper', color: [0x8a6a44, 0x9a7a52, 0x7a5c3c, 0xb8b0a0][r.int(4)] };
      if (r.next() < 0.78) s.put([x + w / 2, y + 2.68, Z - 0.24], [0, r.range(-7, 7), 0], 1, () => {
        s.box(-w / 2, 0, -d / 2, w / 2, h, d / 2, card, 0.006);
        s.box(-0.03, 0.01, -d / 2 - 0.002, 0.03, h + 0.002, d / 2 + 0.002, { mat: 'paper', color: 0xc8a878 }, 0);
        s.box(-w / 2 + 0.04, h * 0.3, -d / 2 - 0.003, -w / 2 + 0.16, h * 0.62, -d / 2, { mat: 'paper', color: 0xe8e4da }, 0);
        if (r.next() < 0.4) s.box(-w / 2 + 0.05, h, -d / 2 + 0.03, w / 2 - 0.09, h + r.range(0.1, 0.24), d / 2 - 0.05, { ...card, color: 0x6e5236 }, 0.006);
      });
      x += w + r.range(0.03, 0.2);
    }
    // Spots on a rail, each turned toward something for sale, and a pipe that came with the building.
    s.box(x0 + 0.8, y + 4.62, 47.9, x1 - 0.8, y + 4.66, 47.94, BLACK, 0.006);
    for (let x = x0 + 1.4; x < x1 - 1; x += 1.45) {
      s.tube([[x, y + 4.62, 47.92], [x, y + 4.5, 47.92]], 0.01, BLACK, 6);
      s.put([x, y + 4.44, 47.92], [-38, r.range(-16, 16), 0], 1, () => {
        s.lathe([[0, 0.1], [0.04, 0.1], [0.05, 0.06], [0.056, -0.08], [0.05, -0.08], [0.045, -0.05]], BLACK, { round: 18 });
        s.lathe([[0.046, -0.06], [0, -0.055]], light(line), { round: 18 });
      });
    }
    for (const x of [x0 + 1, (x0 + x1) / 2, x1 - 1]) s.tube([[x, y + 4.66, 47.92], [x, y + 5.08, 47.92]], 0.012, BLACK, 6);
    s.tube([[x0 + 0.02, y + 4.3, 46.1], [x1 - 0.02, y + 4.3, 46.1]], 0.05, ZINC, 10);
  });
}

function mall(s: Shape): void {
  const r = s.rng;
  const fin: Paint = { mat: 'steel', color: 0x2e3033 };
  for (let i = 0; i <= 12; i++) if (i !== 4) s.box(14 + i * 4 - 0.07, i === 3 || i === 8 || i === 9 ? 3.4 : 0, 29.7, 14 + i * 4 + 0.07, PODIUM + 0.9, 30, fin, 0.015);
  for (const [x, w] of [[28, 5], [48, 5]]) {
    s.box(x - w / 2, 3.3, 27.9, x + w / 2, 3.5, 30, fin, 0.03);
    for (const z of [28.3, 28.9, 29.5]) s.box(x - w / 2 + 0.2, 3.285, z - 0.03, x + w / 2 - 0.2, 3.302, z + 0.03, light(0xffe6c4), 0.004);
  }
  s.box(12.3, 3.2, 35.6, 14, 3.4, 39.4, fin, 0.03);
  for (const x of [12.8, 13.4]) s.box(x - 0.03, 3.185, 35.9, x + 0.03, 3.202, 39.1, light(0xffe6c4), 0.004);
  // Stairs that used to move: glass on both sides, and a belt of rubber to hold.
  for (const z of [37.97, 40.03]) {
    s.grid(1, 1, (u, v) => [lerp(28, 37, u), lerp(0.1, WALK + 0.1, u) + v * 0.8, z], { mat: 'glass', color: 0x1c2a30 });
    s.tube([[27.3, 0.3, z], [27.2, 0.7, z], [27.5, 0.96, z], [28, 1.0, z], [37, WALK + 0.98, z], [37.5, WALK + 0.98, z], [37.7, WALK + 0.7, z], [37.6, WALK + 0.3, z]], 0.04, { mat: 'rubber', color: 0x0d0e10 }, 8);
    s.box(28, 0.02, z - 0.06, 28.02, 0.1, z + 0.06, STEEL, 0.004);
    s.tube([[28, 0.16, z], [37, WALK + 0.16, z]], 0.014, light(0x8fd0ff), 6);
    s.tube([[28, -0.02, z], [37, WALK - 0.02, z]], 0.07, ZINC, 8);
  }
  // Under the hole in the roof: cloth in long strips, and lamps that hang between them.
  for (let i = 0; i < 7; i++) {
    const x = 28.6 + i * 0.82;
    const tone = [0x6d1d18, 0x8a8478, 0x24384a, 0x6d1d18, 0x4a473f, 0x8a5a1c, 0x24384a][i];
    const [y0, z] = [r.range(6.6, 7.6), 37 + (i % 3) * 1.5];
    s.grid(18, 20, (u, v) => [x + (u - 0.5) * (0.5 - 0.05 * Math.sin(v * Math.PI)), lerp(PODIUM - 0.2, y0, v), z + Math.sin(v * 5 + i) * 0.06 + (0.01 + 0.025 * v) * (Math.sin(u * 13 + i) * 0.6 + Math.sin(u * 27 - v * 3 + i) * 0.4)], { mat: 'cloth', color: tone, sway: (_, v) => v * 0.06 });
    s.tube([[x - 0.27, PODIUM - 0.18, z], [x + 0.27, PODIUM - 0.18, z]], 0.014, STEEL, 5);
  }
  for (let i = 0; i < 9; i++) {
    const [x, z, y] = [28.4 + r.range(0, 5.2), 37 + r.range(0, 4), r.range(6.2, 9)];
    s.tube([[x, y + 0.3, z], [x, PODIUM, z]], 0.005, CABLE, 3);
    s.ball([x, y, z], 0.16, light(0xffe2b8), 14);
    s.lathe([[0.03, y + 0.15], [0.05, y + 0.2], [0.03, y + 0.3]], DARK, { round: 8 });
  }
  for (const [a, b] of [[[28, 36.5], [34, 36.5]], [[28, 41.5], [34, 41.5]], [[31, 36.5], [31, 41.5]], [[28, 39], [34, 39]]]) s.box(Math.min(a[0], b[0]) - 0.05, PODIUM + 0.3, Math.min(a[1], b[1]) - 0.05, Math.max(a[0], b[0]) + 0.05, PODIUM + 0.44, Math.max(a[1], b[1]) + 0.05, DARK, 0.01);
  // Ducts and sprinklers under both ceilings.
  for (const y of [4.72, 10.12]) {
    for (const z of [31.6, 34.4]) s.tube([[14.6, y, z], [51.6, y, z]], 0.16, ZINC, 12);
    for (let x = 16; x < 51; x += 3.1) s.tube([[x, y + 0.34, 32.2], [x, y + 0.34, 35]], 0.02, { mat: 'paint', color: 0x8e1f16 }, 5);
    s.tube([[14.6, y + 0.3, 33], [51.6, y + 0.3, 33]], 0.03, { mat: 'paint', color: 0x8e1f16 }, 6);
  }
  s.put([52, 0, 40], [0, -90, 0], 1, () => {
    for (const y of [0.02, WALK]) for (const x of [-3, -1, 1, 3]) {
      s.box(x - 0.7, y, 0, x + 0.7, y + 2.4, 0.05, BLACK, 0.01);
      for (const k of [-1, 1]) s.box(x + Math.min(0.008 * k, 0.58 * k), y + 0.02, 0.03, x + Math.max(0.008 * k, 0.58 * k), y + 2.15, 0.065, { mat: 'steel', color: 0x777b7e }, 0.006);
      s.box(x - 0.18, y + 2.22, 0.05, x + 0.18, y + 2.34, 0.058, light(0xffb46a), 0.002);
    }
  });
  both(s, [15.06, WALK, 34], [15.06, PODIUM, 43], [1.88, 0, 0], STEEL);
  // The roof, where people sit: bulbs on cords between poles in the beds, and a long bar nobody has opened yet.
  for (const [a, b] of [[[23, PODIUM + 3.1, 32.6], [39, PODIUM + 3.1, 47.2]], [[39, PODIUM + 3.1, 47.2], [23, PODIUM + 3.1, 47.2]], [[23, PODIUM + 3.1, 47.2], [23, PODIUM + 3.1, 32.6]]] as [V3, V3][]) {
    const line = hang(a, b, 0.55, 18);
    s.tube(line, 0.009, CABLE, 4);
    for (let i = 1; i < 18; i++) s.ball([line[i][0], line[i][1] - 0.07, line[i][2]], 0.045, light(0xffb869), 8);
  }
  for (const [x, z] of [[23, 32.6], [39, 47.2], [23, 47.2]]) s.tube([[x, PODIUM, z], [x, PODIUM + 3.2, z]], 0.035, DARK, 8);
}

// --- The parking house ---

function garage(s: Shape): void {
  const r = s.rng;
  const [x0, z0, x1, z1] = RAMP;
  for (const i of [1, 2, 3]) {
    const [a, b] = [LEVELS[i - 1], LEVELS[i]];
    // The ramp as one sheet, grooved across for wet wheels.
    for (const [y, paint] of [[0, { mat: 'concrete', color: 0x50504e }], [-0.24, { mat: 'concrete', color: 0x3e3e3d }]] as const) s.grid(14, 6, (u, v) => [lerp(x0, x1, u), lerp(a, b, u) + y + 0.012, lerp(z1, z0, v)], paint);
    for (const z of [z0 + 0.08, z1 - 0.08]) {
      s.tube([[x0, a - 0.1, z], [x1, b - 0.1, z]], 0.13, { mat: 'concrete', color: 0x5d5d5a }, 6);
      for (let x = x0 + 0.3; x < x1; x += 1.1) s.put([x, lerp(a, b, (x - x0) / (x1 - x0)) + 0.02, z < 30 ? z + 0.2 : z - 0.3], [0, 0, 11], 1, () => s.box(0, 0, 0, 0.5, 0.008, 0.1, YELLOW, 0.002));
    }
    both(s, [-43.55, a, 14.5], [-43.55, b, 19], [1.5, 0, 0], STEEL);
  }
  for (const [i, y] of LEVELS.entries()) {
    const top = i < 3 ? LEVELS[i + 1] - 0.3 : 0;
    // Something to stop the wheels in every bay.
    for (let k = 0; k < 11; k++) for (const z of [13, 47]) if (!(i === 0 && ((k >= 6 && z === 13) || (k === 5 && z === 47))) && !(k < 1)) s.box(-44 + 2.72 * k + 0.5, y + 0.02, z - 0.09, -44 + 2.72 * k + 2.2, y + 0.13, z + 0.09, CONCRETE, 0.03);
    // Lines between the bays, rubbed thin where wheels turn, and a number in each.
    for (let k = 0; k <= 11; k++) for (const z of [15.1, 44.9]) {
      if (z < 20 && k < 1) continue;
      for (let q = 0; q < 6; q++) if (r.next() < 0.9) s.box(-44 + 2.72 * k - 0.05, y + 0.021, z - 2.4 + q * 0.8, -44 + 2.72 * k + 0.05, y + 0.0235, z - 1.62 + q * 0.8 - r.range(0, 0.12), { mat: 'paint', color: 0x8d8a80 }, 0);
    }
    if (i === 3) continue;
    // The long wall in the color of its floor up to the hip, and arrows on the ground that point around the ramp.
    const tone: Paint = { mat: 'paint', color: [0x4c5157, 0x24405c, 0x5c2a1a][i] };
    s.box(-43.998, y + 0.02, 12.2, -43.985, y + 1.12, 47.8, tone, 0);
    s.box(-43.998, y + 1.16, 12.2, -43.984, y + 1.2, 47.8, tone, 0);
    for (const [x, z, way] of [[-31, 21.6, 1], [-20, 38.4, -1]] as const) s.put([x, y + 0.0225, z], [0, way > 0 ? 0 : 180, 0], 1, () => {
      const worn: Paint = { mat: 'paint', color: 0x8d8a80 };
      s.box(-1.1, 0, -0.09, 0.5, 0.002, 0.09, worn, 0);
      for (let k = 0; k < 9; k++) s.box(0.5 + k * 0.08, 0, -0.34 + k * 0.038, 0.58 + k * 0.08, 0.002, 0.34 - k * 0.038, worn, 0);
    });
    // Posts with their corners painted, a number on each, pipes and a tray of cables overhead.
    for (const [a, x] of [-43.6, -34, -24.2, -14.4].entries()) for (const [b, z] of [12.4, 24, 36.4, 47.6].entries()) {
      for (let k = 0; k < 4; k++) s.box(x - 0.295, y + 0.1 + k * 0.24, z - 0.295, x + 0.295, y + 0.22 + k * 0.24, z + 0.295, k % 2 ? { mat: 'rubber', color: 0x131313 } : YELLOW, 0.01);
      s.put([x, y + 1.7, z], [0, x < -30 ? 90 : -90, 0], 1, () => {
        s.box(-0.2, -0.16, 0.28, 0.2, 0.16, 0.292, { mat: 'paint', color: [0x9a9a92, 0x2e5c8a, 0x8e3a1c][i] }, 0.004);
        for (let k = 0; k < 1 + ((a + b) % 3); k++) s.box(-0.1 + k * 0.08, -0.09, 0.292, -0.06 + k * 0.08, 0.09, 0.298, BLACK, 0.002);
      });
    }
    for (const [z, t, paint] of [[20.4, 0.07, { mat: 'paint', color: 0x8e1f16 }], [20.75, 0.05, ZINC], [39.6, 0.09, ZINC], [39.9, 0.05, RUST]] as [number, number, Paint][]) s.tube([[-43.8, top - 0.14, z], [-14.2, top - 0.14, z]], t, paint, 8);
    for (let x = -42; x < -15; x += 3) for (const z of [20.5, 39.7]) s.box(x - 0.03, top - 0.3, z - 0.3, x + 0.03, top, z + 0.3, STEEL, 0.006);
    s.box(-43.8, top - 0.16, 25.4, -14.2, top - 0.08, 25.7, DARK, 0.01);
    // Cables between the posts on the sides that stand open.
    for (const yy of [1.2, 1.45, 1.7]) s.tube([[-13.95, y + yy, 12.4], [-13.95, y + yy, 47.6]], 0.008, STEEL, 4);
  }
  // The way in: a bar for height, a box that takes money, an arm that stays up.
  s.tube([[-13.6, 2.25, 21.9], [-13.6, 2.25, 25.1]], 0.06, YELLOW, 8);
  for (const z of [22.1, 24.9]) s.tube([[-13.6, 2.25, z], [-13.6, 3, z]], 0.006, CABLE, 3);
  s.box(-14.6, 0.02, 25.1, -14.25, 1.25, 25.45, YELLOW, 0.03);
  s.box(-14.24, 0.9, 25.17, -14.235, 1.1, 25.38, light(0x7fe0ff), 0.001);
  s.tube([[-14.42, 1.05, 25], [-14.42, 3.3, 24.2]], 0.035, { mat: 'paint', color: 0xb8b4a8 }, 7);
  for (let k = 0; k < 5; k++) s.put([-14.42, 1.3 + k * 0.45, 24.91 - k * 0.16], [-20, 0, 0], 1, () => s.lathe([[0.038, 0], [0.038, 0.2]], { mat: 'paint', color: 0xa3201a }, { round: 7 }));
  // Puddles of oil, where a car stood for years.
  for (let k = 0; k < 16; k++) s.put([r.range(-42, -16), LEVELS[k % 4] + 0.022, r.next() < 0.5 ? 15 : 45], [0, r.range(0, 360), 0], [r.range(0.3, 0.8), 1, r.range(0.2, 0.5)], () => s.lathe([[0, 0.003], [0.8, 0.003], [1, 0]], { mat: 'rubber', color: 0x0c0c0d }, { round: 14 }));
  both(s, [-19, DECK_TOP, 45.06], [-14.3, PODIUM, 45.06], [0, 0, 1.48], STEEL);
  // The twins' own door, on the street: two floors of glass with somebody's taste behind it.
  s.put([-53, 0, 12], [0, 180, 0], 1, () => {
    const fin: Paint = { mat: 'steel', color: 0x3a342c };
    for (let x = -9; x <= 9.01; x += 1.5) s.box(x - 0.05, 0, 0, x + 0.05, PODIUM + 0.6, 0.4, fin, 0.012);
    for (let i = 0; i < 12; i++) for (const [row, [y0, y1]] of [[0.3, 2.36], [2.56, 5.14], [5.4, 7.7], [7.84, 10.24]].entries()) {
      if (row === 0 && Math.abs(i - 5.5) < 1.2) continue;
      if (row === 2 && Math.abs(i - 5.5) < 3.2) continue;
      const color = (i * 7 + row * 4) % 5 < 3 ? (row === 0 ? 0xffe2bd : 0xffd2a0) : 0x1a140e;
      s.grid(1, 1, (u, v) => [-9 + i * 1.5 + 0.08 + u * 1.34, lerp(y0, y1, v), 0.02], { mat: 'pane', color, uv: (u, v) => [(u - 0.5) * 1.34 + 16 * (i + 3), (v - 0.5) * (y1 - y0)] }, () => [0, 0, -9]);
    }
    for (const y of [0.2, 7.72]) s.box(-9, y, 0, y < 1 ? -1.5 : 9, y + 0.1, 0.1, fin, 0.01);
    s.box(1.5, 0.2, 0, 9, 0.3, 0.1, fin, 0.01);
    for (const y of [2.4, 5.2, 10.3]) s.box(-9, y, 0, 9, y + 0.14, 0.45, fin, 0.015);
    s.box(-2.4, 2.9, 0, 2.4, 3.1, 1.9, fin, 0.03);
    s.box(-2.2, 2.885, 1.7, 2.2, 2.9, 1.76, light(0xffd9a0), 0.004);
  });
}

// --- The skywalk ---

function skywalk(s: Shape): void {
  // Beams under every piece of it, and a thread of light along its edges.
  for (const b of DISTRICT) {
    if (b.skin !== 'trim' || b.hidden || Math.abs(b.y1 - WALK) > 0.01 || Math.abs(b.y0 - (WALK - 0.3)) > 0.01 || Math.abs(b.x0) > 46) continue;
    const alongX = b.x1 - b.x0 > b.z1 - b.z0;
    const [a, c, p, q] = alongX ? [b.x0, b.x1, b.z0, b.z1] : [b.z0, b.z1, b.x0, b.x1];
    const bar = (u0: number, y0: number, v0: number, u1: number, y1: number, v1: number, paint: Paint): void => (alongX ? s.box(u0, y0, v0, u1, y1, v1, paint, 0.008) : s.box(v0, y0, u0, v1, y1, u1, paint, 0.008));
    for (const v of [p + 0.3, q - 0.3]) {
      bar(a + 0.05, WALK - 0.72, v - 0.02, c - 0.05, WALK - 0.3, v + 0.02, DARK);
      for (const y of [WALK - 0.74, WALK - 0.33]) bar(a + 0.05, y, v - 0.14, c - 0.05, y + 0.035, v + 0.14, DARK);
    }
    for (let u = a + 1; u < c - 0.4; u += 2.2) bar(u - 0.04, WALK - 0.55, p + 0.3, u + 0.04, WALK - 0.3, q - 0.3, DARK);
    for (const v of [p - 0.03, q + 0.005]) bar(a + 0.02, WALK - 0.2, v, c - 0.02, WALK - 0.17, v + 0.025, light(0xbcd6ff));
  }
  both(s, [-27, 0, -8.44], [-18, WALK, -8.44], [0, 0, 1.88]);
  both(s, [8.56, 0, -27], [8.56, WALK, -18], [1.88, 0, 0]);
  both(s, [-10.44, 0, 27], [-10.44, WALK, 18], [1.88, 0, 0]);
  both(s, [39, 0, CW + 0.06], [30, WALK, CW + 0.06], [0, 0, 1.88]);
  // Where each arm leads, on boxes over people's heads.
  for (const [x, z, turn, k] of [[-10.5, -6.6, 0, 1], [10.5, -6.6, 0, 4], [-10.5, 6.6, 180, 2], [10.5, 6.6, 180, 7], [-17.9, -9.4, 90, 0], [26, 8.5, 90, 5]] as const) s.put([x, WALK + 2.75, z], [0, turn, 0], 1, () => {
    s.box(-1.5, -0.24, -0.07, 1.5, 0.24, 0.07, BLACK, 0.02);
    for (const t of [0, 180]) s.put(SAME, [0, t, 0], 1, () => {
      s.grid(1, 1, (u, v) => [lerp(-1.42, -0.92, u), lerp(-0.2, 0.2, v), 0.074], ART.at(`box${k}` as 'box0', { mat: 'lightbox', color: 0xffffff }), () => [0, 0, -9]);
      s.box(-0.7, -0.015, 0.07, 1.2, 0.015, 0.08, light(0xffc04a), 0.003);
      s.tube([[1.02, 0.12, 0.078], [1.22, 0, 0.078], [1.02, -0.12, 0.078]], 0.014, light(0xffc04a), 5);
    });
    for (const px of [-1.42, 1.42]) s.tube([[px, -2.75, 0], [px, 0.5, 0], [0, 0.72, 0]], 0.028, STEEL, 7);
  });
  // Litter bins and a bill or two on the legs.
  for (const [x, z, k] of [[-11.9, -9.6, 0], [11.9, 10.2, 3], [20, 10.2, 5]] as const) posters(s, [x, 1.7, z + 0.01], 0, 1, k);
}

// --- The station ---

function station(s: Shape): void {
  const r = s.rng;
  const y = DEEP;
  // Two rails, sleepers in gravel, a third rail that hums, and a tunnel at the end of it.
  for (const z of [-7.48, -8.92]) {
    s.box(-4, -5.6, z - 0.06, 39.9, -5.585, z + 0.06, STEEL, 0.004);
    s.box(-4, -5.59, z - 0.018, 39.9, -5.45, z + 0.018, STEEL, 0.004);
    s.box(-4, -5.46, z - 0.036, 39.9, -5.42, z + 0.036, { mat: 'steel', color: 0xa4a7a8 }, 0.01);
  }
  for (let x = -3.6; x < 39.8; x += 0.72) s.box(x - 0.11, -5.6, -9.45, x + 0.11, -5.55, -6.95, x % 2 > 1 ? WOOD : { mat: 'wood', color: 0x33281f }, 0.015);
  s.box(-4, -5.5, -9.75, 39.9, -5.4, -9.65, RUST, 0.01);
  s.put([39.96, 0, -8.2], [0, -90, 0], 1, () => {
    s.box(-1.5, -5.6, 0, 1.5, -1.9, 0.03, { mat: 'rubber', color: 0x020202 }, 0.01);
    for (const k of [-1, 1]) s.box(k * 1.6 - 0.14, -5.6, 0, k * 1.6 + 0.14, -1.8, 0.14, CONCRETE, 0.02);
    s.box(-1.74, -1.95, 0, 1.74, -1.65, 0.14, CONCRETE, 0.02);
    s.box(1.1, -3.6, 0.03, 1.3, -3, 0.2, BLACK, 0.02);
    s.ball([1.2, -3.15, 0.2], 0.06, light(0xff2a18), 8);
  });
  s.box(-4, y - 0.06, -6.68, 40, y - 0.02, -6.6, light(0xdcecff), 0.006);
  // Pipes and trays under the ceiling, nobody hid them.
  for (const [z, t, p] of [[4.9, 0.09, ZINC], [5.2, 0.05, RUST], [5.45, 0.04, { mat: 'paint', color: 0x8e1f16 }]] as [number, number, Paint][]) s.tube([[-3.8, -1.06, z], [39.8, -1.06, z]], t, p, 9);
  for (let x = -2; x < 40; x += 3.5) s.box(x - 0.025, -1.18, 4.7, x + 0.025, -0.8, 5.6, STEEL, 0.006);
  s.box(-3.8, -1.12, -1.5, 39.8, -1.06, -0.9, DARK, 0.008);
  for (let k = 0; k < 5; k++) s.tube([[-3.8, -1.04, -1.4 + k * 0.1], [39.8, -1.04, -1.4 + k * 0.1]], 0.02, CABLE, 4);
  s.tube([[-23.8, -1.05, 6.4], [-4.4, -1.05, 6.4]], 0.11, ZINC, 10);
  // Steel round every pillar, and the name of this place on most.
  for (const x of [3, 10, 17, 24, 31, 38]) {
    s.box(x - 0.315, y, -1.515, x + 0.315, y + 0.5, -0.885, { mat: 'steel', color: 0x4a4e50 }, 0.01);
    s.box(x - 0.31, y + 1.9, -1.51, x + 0.31, y + 2.25, -0.89, { mat: 'paint', color: 0x1d4f6a }, 0.006);
    for (const k of [0, 1, 2]) s.box(x - 0.18 + k * 0.13, y + 1.98, -0.889, x - 0.1 + k * 0.13, y + 2.17, -0.884, { mat: 'paint', color: 0xd8d4c8 }, 0.002);
  }
  for (const x of [-18, -10]) for (const z of [-8, 1]) s.box(x - 0.365, y, z - 0.365, x + 0.365, y + 0.5, z + 0.365, { mat: 'steel', color: 0x4a4e50 }, 0.01);
  // Advertising nobody has paid for since, in lit frames.
  const ad = (at: V3, turn: number, k: number): void => s.put(at, [0, turn, 0], 1, () => {
    s.box(-0.72, -0.95, 0, 0.72, 0.95, 0.1, STEEL, 0.015);
    s.grid(1, 1, (u, v) => [lerp(-0.66, 0.66, u), lerp(-0.89, 0.89, v), 0.104], ART.at(`bill${k % 8}` as 'bill0', { mat: 'lightbox', color: 0xc8c8c8 }), () => [0, 0, -9]);
  });
  for (let i = 0; i < 11; i++) if (![4, 5, 6].includes(i)) ad([-1 + i * 3.7, y + 1.75, 5.99], 180, i * 3);
  for (let i = 0; i < 9; i++) ad([-1.6 + i * 4.8, y + 1.5, -9.99], 0, i * 5 + 2);
  for (const z of [-4, -1.6, 3.4]) ad([-23.99, y + 1.75, z], 90, Math.round(z + 9));
  for (const x of [-12.4, -8.6]) ad([x, y + 1.75, -13.99], 0, Math.round(x + 30));
  for (const x of [-31, -27.6]) ad([x, y + 1.75, -9.69], 0, Math.round(-x));
  // Signs that hang: which way, how long still.
  for (const x of [5, 19.5, 33]) s.put([x, -1.5, 1.6], [0, 90, 0], 1, () => {
    s.box(-1.1, -0.2, -0.06, 1.1, 0.2, 0.06, BLACK, 0.015);
    for (const t of [0, 180]) s.put(SAME, [0, t, 0], 1, () => {
      s.grid(1, 1, (u, v) => [lerp(-1.04, -0.66, u), lerp(-0.17, 0.17, v), 0.064], ART.at(`box${Math.round(x) % 8}` as 'box0', { mat: 'lightbox', color: 0xffffff }), () => [0, 0, -9]);
      for (let k = 0; k < 9; k++) s.box(-0.5 + k * 0.16, -0.03 - (k % 3) * 0.02, 0.06, -0.4 + k * 0.16, 0.04, 0.066, light(0xffa01c), 0.002);
    });
    for (const px of [-0.9, 0.9]) s.tube([[px, 0.2, 0], [px, 0.7, 0]], 0.012, STEEL, 5);
  });
  // Handrails down, on both walls.
  for (const [a, b, off] of [
    [[17.12, y, 14], [17.12, 0, 22.5], [3.76, 0, 0]], [[-33, y, -9.58], [-42, 0, -9.58], [0, 0, 1.96]], [[8.62, y, -28], [8.62, 0, -36.5], [1.96, 0, 0]], [[-19.88, y, 12], [-19.88, 0, 20.5], [2.26, 0, 0]],
  ] as [V3, V3, V3][]) both(s, a, b, off);
  // A light strip where the corridors are long.
  for (const [a, b, z, x] of [[-27.8, -11.2, 0, 8.6], [-27.8, -11.2, 0, 10.6]]) s.box(x - 0.012, y + 0.12, a + z, x + 0.012, y + 0.14, b, light(0xa9d0ff), 0.003);
  // Paper, cups and a lost glove along the wall.
  for (let k = 0; k < 40; k++) s.put([r.range(-3, 39), y + 0.004, r.next() < 0.6 ? r.range(4.6, 5.8) : r.range(-5.6, 5)], [0, r.range(0, 360), 0], 1, () => s.grid(2, 2, (u, v) => [u * 0.15, 0.012 * Math.sin(u * 5 + v * 4) + 0.012, v * 0.21], { mat: 'paper', color: [0x8a8678, 0x6d6a60, 0x9a7a52][k % 3] }));
}

function train(s: Shape): void {
  const y = DEEP;
  TRAIN.forEach(([a, b], car) => {
    const doors = [a + 2.6, (a + b) / 2 - 0.7, b - 4];
    // Outside: one band of color, black around the windows, a seam at every panel.
    for (const [z, k] of [[-6.8, 1], [-9.6, -1]] as const) {
      const at = (d: number): number => z + k * d;
      const strip = (x0: number, y0: number, x1: number, y1: number, d: number, paint: Paint): void => s.box(x0, y0, Math.min(at(0), at(d)), x1, y1, Math.max(at(0), at(d)), paint, 0.004);
      const gaps = k > 0 ? [a, ...doors.flatMap((x) => [x, x + 1.4]), b] : [a, b];
      for (let i = 0; i < gaps.length; i += 2) {
        strip(gaps[i], y + 0.52, gaps[i + 1], y + 0.66, 0.012, { mat: 'paint', color: 0xb04a14 });
        strip(gaps[i], y + 0.7, gaps[i + 1], y + 0.73, 0.012, { mat: 'paint', color: 0xa8a294 });
        strip(gaps[i], y - 0.3, gaps[i + 1], y - 0.02, 0.02, DARK);
      }
      if (k > 0) for (const x of doors) {
        for (const e of [x - 0.05, x + 1.4]) strip(e, y, e + 0.05, y + 2.1, 0.03, ZINC);
        strip(x - 0.05, y + 2.05, x + 1.45, y + 2.14, 0.03, ZINC);
        strip(x + 0.5, y + 2.2, x + 0.9, y + 2.26, 0.03, light(0xffb04a));
      }
    }
    // Under it: bogies, in the dark.
    for (const x of [a + 3, b - 3]) for (const d of [-0.9, 0.9]) for (const z of [-7.48, -8.92]) s.put([x + d, -5.08, z], [90, 0, 0], 1, () => s.lathe([[0, -0.06], [0.36, -0.06], [0.39, -0.03], [0.39, 0.03], [0.36, 0.06], [0, 0.06]], DARK, { round: 18 }));
    s.box(a + 1.6, -5.2, -9.2, a + 4.4, -4.9, -7.2, BLACK, 0.04);
    s.box(b - 4.4, -5.2, -9.2, b - 1.6, -4.9, -7.2, BLACK, 0.04);
    // Inside: bars to hold, straps, a map over the door, and a light that has gone pink.
    for (const z of [-8.9, -7.4]) s.tube([[a + 0.4, y + 2.02, z], [b - 0.4, y + 2.02, z]], 0.016, ZINC, 7);
    for (let x = a + 1; x < b - 0.8; x += 0.55) for (const z of [-8.9]) s.put([x, y + 2, z], SAME, 1, () => {
      s.box(-0.012, -0.26, -0.003, 0.012, 0, 0.003, { mat: 'rubber', color: 0x2b2b2b }, 0.001);
      s.tube(Array.from({ length: 11 }, (_, i): V3 => [Math.cos((i / 10) * TAU) * 0.06, -0.32 + Math.sin((i / 10) * TAU) * 0.06, 0]), 0.009, { mat: 'paint', color: 0xa39c8a }, 5);
    });
    for (const x of doors) for (const d of [-0.12, 1.52]) s.tube([[x + d, y, -7.1], [x + d, y + 2.4, -7.1]], 0.018, { mat: 'paint', color: 0xb08a1c }, 7);
    for (const x of doors) s.put([x + 0.7, y + 2.22, -6.9], [0, 180, 0], 1, () => {
      s.box(-0.9, -0.1, 0, 0.9, 0.1, 0.012, { mat: 'paint', color: 0xb8b4a8 }, 0.003);
      s.box(-0.8, -0.01, 0.012, 0.8, 0.01, 0.016, light(0x3fd0ff), 0.001);
      for (let k = 0; k < 7; k++) s.ball([-0.75 + k * 0.25, 0, 0.016], 0.018, k === 3 ? light(0xff5a3c) : BLACK, 6);
    });
    if (car === 0) for (const z of [-9.3, -7.1]) s.ball([a - 0.01, y + 0.55, z], 0.11, light(0xfff3dc), 12);
  });
}

// --- What stands in the rooms, by its kind ---

type Piece = (s: Shape, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => void;
const mid = (a: number, b: number): number => (a + b) / 2;
/** Moves into the middle of a box's foot, with x along its longer side. */
const along = (call: (s: Shape, w: number, h: number, d: number) => void): Piece => (s, x0, y0, z0, x1, y1, z1) => {
  const long = x1 - x0 >= z1 - z0;
  s.put([mid(x0, x1), y0, mid(z0, z1)], [0, long ? 0 : 90, 0], 1, () => call(s, long ? x1 - x0 : z1 - z0, y1 - y0, long ? z1 - z0 : x1 - x0));
};
const mat = (s: Shape, w: number, d: number): void => s.box(-w / 2, 0.021, -d / 2, w / 2, 0.03, d / 2, { mat: 'rubber', color: 0x15161a }, 0.003);
const PIECE: Record<PieceKind, Piece> = {
  'desk-stone': along((s, w, h, d) => {
    s.box(-w / 2 + 0.06, 0, -d / 2 + 0.06, w / 2 - 0.06, h - 0.08, d / 2 - 0.06, BLACK, 0.01);
    s.box(-w / 2, h - 0.06, -d / 2, w / 2, h, d / 2, STONE, 0.012);
    for (const k of [-1, 1]) for (let x = -w / 2 + 0.1; x < w / 2 - 0.05; x += 0.1) s.box(x - 0.022, 0.08, Math.min(k * (d / 2 - 0.06), k * (d / 2 - 0.02)), x + 0.022, h - 0.1, Math.max(k * (d / 2 - 0.06), k * (d / 2 - 0.02)), WOOD, 0.006);
    for (const k of [-1, 1]) s.box(-w / 2 + 0.03, h - 0.075, k * (d / 2 - 0.035) - 0.01, w / 2 - 0.03, h - 0.062, k * (d / 2 - 0.035) + 0.01, light(COMPANY), 0.003);
    // The lower one is the arcade's. Its screens stand close, so that the prizes fit beside them.
    for (let k = 0; -w / 2 + 0.7 + k * 1.5 < w / 2 - 0.4; k++) s.put([-w / 2 + (h < 1.08 ? 0.45 + k * 0.95 : 0.7 + k * 1.5), h, 0.05], [0, 180, 0], 1, () => monitor(s, Math.round((-w / 2 + 0.7 + k * 1.5) * 3 + 20)));
  }),
  gate: (s, x0, y0, z0, x1, _, z1) => {
    const alongX = x1 - x0 > z1 - z0;
    s.put([mid(x0, x1), y0 + 0.02, mid(z0, z1)], [0, alongX ? 90 : 0, 0], 1, () => {
      s.box(-0.14, 0, -0.65, 0.14, 0.94, 0.65, { mat: 'steel', color: 0x777b7e }, 0.05);
      s.box(-0.145, 0.94, -0.66, 0.145, 0.98, 0.66, BLACK, 0.02);
      for (const k of [-1, 1]) s.box(-0.06, 0.981, k * 0.5 - 0.06, 0.06, 0.984, k * 0.5 + 0.06, light(k > 0 ? 0x35ff8e : 0xff3a1c), 0.001);
      // Two wings of glass that stand half open.
      for (const k of [-1, 1]) s.grid(1, 1, (u, v) => [k * (0.14 + u * 0.2), lerp(0.3, 0.9, v), 0], { mat: 'glass', color: 0x2c4a55 });
    });
  },
  bench: along((s, w, _, d) => {
    // What is under the seat throws the shade, since things from files aren't in the baked light.
    s.box(-w / 2 + 0.06, 0.28, -d / 2 + 0.06, w / 2 - 0.06, 0.34, d / 2 - 0.06, BLACK, 0.01);
    s.put(SAME, SAME, [w / 1.8, 1, Math.max(0.9, d / 0.52)], () => s.thing('bench'));
  }),
  shelf: along((s, w, h) => {
    const r = s.rng;
    mat(s, w, 0.6);
    for (let x = -w / 2; x <= w / 2 + 0.01; x += w / 4) for (const z of [-0.27, 0.27]) s.box(x - 0.02, 0, z - 0.02, x + 0.02, h, z + 0.02, STEEL, 0.003);
    for (let k = 0; k < 5; k++) {
      const y = 0.1 + k * 0.43;
      s.box(-w / 2, y, -0.28, w / 2, y + 0.025, 0.28, STEEL, 0.004);
      if (k < 4) for (let x = -w / 2 + 0.06; x < w / 2 - 0.12;) {
        const b = r.range(0.07, 0.22);
        if (r.next() > 0.16) {
          s.box(x, y + 0.026, -r.range(0.18, 0.26), x + b - 0.008, y + r.range(0.22, 0.34), r.range(0.18, 0.26), { mat: 'steel', color: [0x1c1e21, 0x23262a, 0x2c2a27, 0x3a2c1c][r.int(4)] }, 0.005);
          if (r.next() < 0.22) s.box(x + 0.02, y + 0.2, 0.262, x + 0.05, y + 0.21, 0.264, light(r.next() < 0.8 ? COMPANY : AMBER), 0.0005);
        }
        x += b;
      }
    }
  }),
  table: (s, x0, _, z0, x1, __, z1) => table(s, [x0, z0, x1, z1]),
  units: along((s, w, h, d) => {
    s.box(-w / 2, 0, -d / 2, w / 2, h - 0.04, d / 2 - 0.05, { mat: 'steel', color: 0x4b4f50 }, 0.006);
    s.box(-w / 2, h - 0.04, -d / 2, w / 2, h, d / 2, ZINC, 0.01);
    for (let x = -w / 2 + 0.03; x < w / 2 - 0.3; x += 0.55) s.box(x, 0.1, d / 2 - 0.05, x + 0.5, h - 0.1, d / 2 - 0.025, { mat: 'steel', color: 0x5d6362 }, 0.006);
    [-w * 0.3, 0, w * 0.3].forEach((x, k) => s.box(x, h, -0.18, x + 0.4, h + [0.32, 0.44, 0.24][k], 0.12, k === 1 ? { mat: 'steel', color: 0x2f3234 } : BLACK, 0.015));
  }),
  desk: (s, x0, y0, z0, x1, _, z1) => s.put([mid(x0, x1), y0, mid(z0, z1)], [0, Math.round(x0) % 2 ? 180 : 0, 0], 1, () => desk(s, Math.abs(Math.round(x0 * 3)) % 4)),
  stool: (s, x0, y0, z0, x1, _, z1) => s.put([mid(x0, x1), y0 + 0.02, mid(z0, z1)], SAME, [0.95, 0.9, 0.95], () => {
    s.lathe([[0.2, 0.62], [0.215, 0.64], [0.21, 0.69], [0.15, 0.705], [0, 0.705]], { mat: 'lacquer', color: 0x7d1812 }, { round: 18 });
    s.lathe([[0.2, 0], [0.19, 0.03], [0.04, 0.05], [0.035, 0.62]], STEEL, { round: 14 });
  }),
  empties: along((s, w, _, d) => {
    const r = s.rng;
    const [n, m] = [Math.max(1, Math.floor(w / 0.465)), Math.max(1, Math.floor((d + 0.1) / 0.4))];
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) for (let j = 0; j < 4 - (r.next() < 0.4 ? 1 : 0); j++) s.put([(i - (n - 1) / 2) * 0.465, 0.01 + j * 0.3, (k - (m - 1) / 2) * 0.39], [0, r.range(-2.5, 2.5), 0], 1, () => s.thing('crate'));
  }),
  /** A counter in the colors of its shop: lamps, sweets and fish below, hats, records and televisions above. */
  till: (s, x0, y0, z0, x1, y1, z1) => s.put([mid(x0, x1), y0, mid(z0, z1)], SAME, 1, () => {
    const [w, h, d] = [x1 - x0, y1 - y0, z1 - z0];
    const shop = (x0 < 24 ? 0 : x0 < 35 ? 1 : 2) + (y0 > 3 ? 3 : 0);
    const [body, trim, line, top] = ([
      [{ mat: 'wood', color: 0x3a2418 }, { mat: 'steel', color: 0xa8803c }, 0xffc07a, WOOD], [{ mat: 'paint', color: 0xe9dcd2 }, { mat: 'paint', color: 0xb8203a }, 0xffd0d8, STONE], [{ mat: 'paint', color: 0x123a4c }, { mat: 'paint', color: 0x2f8fa8 }, 0x7fe0ff, STONE],
      [{ mat: 'wood', color: 0x1c3028 }, { mat: 'steel', color: 0x8a7a4a }, 0x8dff9a, WOOD], [{ mat: 'wood', color: 0x6a3a1a }, BLACK, 0xffb04a, WOOD], [DARK, ZINC, 0x9fe8ff, { mat: 'steel', color: 0x3c4446 }],
    ] as [Paint, Paint, number, Paint][])[shop];
    const f = -d / 2;
    s.box(-w / 2, 0.1, f, w / 2, h - 0.05, d / 2, body, 0.012);
    s.box(-w / 2 + 0.05, 0, f + 0.06, w / 2 - 0.05, 0.1, d / 2, BLACK, 0.004);
    s.box(-w / 2 - 0.04, h - 0.05, f - 0.06, w / 2 + 0.04, h, d / 2 + 0.03, top, 0.012);
    s.box(-w / 2 + 0.04, h - 0.062, f - 0.05, w / 2 - 0.04, h - 0.05, f - 0.03, light(line), 0.002);
    const n = [6, 15, 20, 5, 9, 12][shop], step = (w - 0.12) / n;
    for (let i = 0; i < n; i++) {
      const [a, b] = [-w / 2 + 0.06 + i * step, -w / 2 + 0.06 + (i + 1) * step];
      // Panels in frames, stripes, tiles, or slots, as the trade likes it.
      if (shop === 0 || shop === 3) for (const [q0, q1, r0, r1] of [[a + 0.02, b - 0.02, 0.16, 0.2], [a + 0.02, b - 0.02, 0.76, 0.8], [a + 0.02, a + 0.06, 0.2, 0.76], [b - 0.06, b - 0.02, 0.2, 0.76]]) s.box(q0, r0, f - 0.022, q1, r1, f, body, 0.006);
      else if (shop === 1) { if (i % 2 === 0) s.box(a, 0.12, f - 0.014, b, h - 0.08, f, trim, 0.005); }
      else if (shop === 2) for (let k = 0; k < 5; k++) s.box(a + 0.004, 0.12 + k * 0.16, f - 0.01, b - 0.004, 0.272 + k * 0.16, f, (i * 7 + k * 5) % 6 === 0 ? trim : body, 0.004);
      else if (shop === 4) for (let k = 0; k < 2; k++) s.box(a + 0.03, 0.2 + k * 0.34, f - 0.016, b - 0.03, 0.48 + k * 0.34, f, k === i % 2 ? trim : { mat: 'wood', color: 0x8a5228 }, 0.01);
      else s.box(a + step / 2 - 0.012, 0.12, f - 0.03, a + step / 2 + 0.012, h - 0.08, f, trim, 0.006);
    }
    if (shop === 0 || shop === 3 || shop === 4) {
      // A rail for the feet.
      s.tube([[-w / 2 + 0.08, 0.16, f - 0.12], [w / 2 - 0.08, 0.16, f - 0.12]], 0.018, trim, 10);
      for (const x of [-w / 2 + 0.2, 0, w / 2 - 0.2]) s.tube([[x, 0.16, f - 0.12], [x, 0.16, f]], 0.01, trim, 6);
    }
    s.put([w * 0.36, h, 0.02], SAME, 1, () => monitor(s, Math.round(w * 7) + shop * 5, 0.4));
    // A bell, a pad for the card, and paper that somebody will sort tomorrow.
    s.lathe([[0, h + 0.05], [0.006, h + 0.049], [0.03, h + 0.04], [0.042, h + 0.016], [0.046, h + 0.012], [0.046, h], [0, h]], trim, { round: 20 });
    s.put([w * 0.16, h, -0.16], [0, 12, 0], 1, () => { s.box(-0.04, 0, -0.08, 0.04, 0.035, 0.08, BLACK, 0.008); s.box(-0.03, 0.035, -0.07, 0.03, 0.037, -0.01, light(line), 0.001); });
    for (let i = 0; i < 4; i++) s.put([-w * 0.42, h + i * 0.003, 0.05], [0, i * 23 - 30, 0], 1, () => s.box(-0.1, 0, -0.07, 0.1, 0.003, 0.07, { mat: 'paper', color: [0xe8e2d0, 0xd8c8a8, 0xf0ece0, 0xc8d4dc][i] }, 0.001));
  }),

  kiosk: along((s, w, h, d) => {
    const r = s.rng;
    s.box(-w / 2, 0, -d / 2, w / 2, h - 0.05, d / 2, { mat: 'steel', color: 0x39443f }, 0.015);
    s.box(-w / 2 - 0.04, h - 0.05, -d / 2 - 0.06, w / 2 + 0.04, h, d / 2 + 0.04, ZINC, 0.012);
    s.box(-w / 2, 2.35, -d / 2 - 0.3, w / 2, 2.8, d / 2 + 0.2, DARK, 0.02);
    for (let k = 0; k < 4; k++) s.put([(k - 1.5) * (w / 4), 2.575, -d / 2 - 0.3], [0, 180, 0], 1, () => s.grid(1, 1, (u, v) => [lerp(-w / 8 + 0.04, w / 8 - 0.04, u), lerp(-0.19, 0.19, v), 0.006], ART.at(`fascia${k}` as 'fascia0', { mat: 'lightbox', color: 0xffffff }), () => [0, 0, -9]));
    for (const x of [-w / 2 + 0.06, w / 2 - 0.06]) s.tube([[x, h, d / 2], [x, 2.35, d / 2]], 0.03, STEEL, 7);
    for (let x = -w / 2 + 0.3; x < w / 2 - 0.3; x += 0.48) {
      const what = r.int(4);
      s.put([x, h, -0.1], [0, r.range(-5, 5), 0], 1, () => (what === 0 ? s.thing('bottles') : what === 1 ? s.thing('fruit') : what === 2 ? s.thing('steamer') : s.box(-0.18, 0, -0.14, 0.18, r.range(0.05, 0.2), 0.14, { mat: 'paper', color: [0x8a8678, 0x6d2a22, 0x2d4a5c][r.int(3)] }, 0.01)));
    }
  }),
  seats: along((s, w, h, d) => {
    s.box(-w / 2, 0.12, -d / 2, w / 2, h - 0.08, d / 2 - 0.05, { mat: 'steel', color: 0x3a3e42 }, 0.015);
    const n = Math.floor(w / 0.48);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.48;
      s.box(x - 0.22, h - 0.09, -d / 2, x + 0.22, h, d / 2, { mat: 'rubber', color: i % 7 === 3 ? 0x6a3a1c : 0x27424a }, 0.03);
      s.box(x - 0.22, h + 0.06, -d / 2 - 0.02, x + 0.22, h + 0.44, -d / 2 + 0.05, { mat: 'rubber', color: i % 7 === 3 ? 0x6a3a1c : 0x27424a }, 0.03);
    }
  }),
};

// --- Over everybody's heads ---

function overhead(s: Shape): void {
  const r = s.rng;
  // Cables across the alleys and the far ends of the streets, never over the crossing itself.
  const spans: [V3, V3, number][] = [
    [[29, 7, -30], [32, 6.4, -31], 4], [[29, 8, -38], [32, 7.4, -36], 4], [[29, 6.2, -44], [32, 7, -46], 3], [[46, 6.8, -33], [49, 7.6, -35], 4], [[46, 7.2, -41], [49, 8.4, -40], 4], [[46, 6, -47], [49, 7, -48], 3], [[29, 6.6, -14], [32, 6.2, -17], 4], [[29, 7.4, -22], [32, 6.6, -20], 3],
    [[-40, 8.6, -34], [-38, 9.4, -37], 4], [[-20, 9, -34], [-23, 8, -37], 4], [[-AW, 12.6, -44], [AW, 9.8, -40], 5], [[-AW, 12, -49], [AW, 10, -47], 4], [[-14, 7.6, 40], [14, 9.6, 41], 5], [[-14, 7.4, 33], [14, 9, 34], 4],
    [[-46, 9.6, -20], [-68, 14, -24], 4], [[-46, 9, -44], [-68, 12, -42], 4], [[62, 9.4, -38], [68, 12, -40], 4], [[62, 9, 40], [68, 11, 36], 4], [[-62, 9.4, 20], [-68, 12, 24], 4], [[-62, 9, 38], [-68, 10, 42], 4], [[-36, 12.4, -50], [-34, 13, -56], 4], [[20, 9.6, -50], [22, 12, -56], 4], [[40, 7.4, -50], [38, 13, -56], 4],
    [[30, 9.6, 50], [28, 12, 56], 4], [[50, 9.6, 50], [53, 11, 56], 4], [[-30, 7.6, 48], [-33, 12, 56], 4], [[-52, 9.6, 48], [-50, 12, 56], 4],
  ];
  for (const [a, b, n] of spans) for (let k = 0; k < n; k++) s.tube(hang([a[0], a[1] + r.range(-0.25, 0.25), a[2] + r.range(-0.35, 0.35)], [b[0], b[1] + r.range(-0.25, 0.25), b[2] + r.range(-0.35, 0.35)], r.range(0.15, 0.7) * Math.min(1.6, Math.hypot(a[0] - b[0], a[2] - b[2]) / 8), 12), r.range(0.008, 0.018), CABLE, 4);
  // Washing over the alleys.
  for (const [x0, x1, y, z] of [[29, 32, 5.6, -34.4], [46, 49, 5.2, -37], [46, 49, 6.6, -44.2], [29, 32, 6.6, -41.5]]) {
    s.tube(hang([x0, y, z], [x1, y, z], 0.08, 8), 0.006, CABLE, 4);
    washing(s, { from: [x0, y, z], to: [x1, y, z], sag: 0.08, seed: `alley ${x0} ${z}` });
  }
  // Pipes that cross from house to house.
  for (const [a, b, t] of [[[29, 4.9, -36], [32, 4.9, -36], 0.08], [[46, 4.4, -31], [49, 4.4, -31], 0.1], [[29, 5.4, -11.6], [32, 5.4, -11.6], 0.09], [[-32, 6.4, -34], [-32, 6.4, -37], 0.1]] as [V3, V3, number][]) s.tube([a, b], t, RUST, 8);
  // A house that somebody is still mending.
  s.put([-AW, 0, -37.4], [0, 90, 0], 1, () => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) s.put([2 + i * 2.4, 3.7 + j * 2.4, 0.02], SAME, 1, () => s.thing('scaffold'));
  });
}

function roofs(s: Shape): void {
  const r = s.rng;
  const mast = (x: number, y: number, z: number, h: number): void => {
    s.tube([[x, y, z], [x, y + h, z]], 0.02, STEEL, 5);
    for (let k = 0; k < 5; k++) s.tube([[x - 0.5 + k * 0.05, y + h - k * 0.17, z], [x + 0.5 - k * 0.05, y + h - k * 0.17, z]], 0.008, STEEL, 4);
  };
  for (const [x, y, z, h] of [[13.4, 9, -25, 3.2], [28, 9, -11.6, 2.6], [45, DECK_TOP, -48.6, 3.4], [33, DECK_TOP, -30.4, 2.8], [60.8, HALL_ROOF, -11.6, 3], [42.6, PODIUM, 49, 3.6], [-43.4, DECK_TOP, 47.4, 3], [-45, PODIUM, -33, 4]]) mast(x, y, z, h);
  for (const [x, y, z, t, k] of [[14.2, 9, -20, 160, 1.2], [44.4, DECK_TOP, -36, 200, 1.4], [33.4, HALL_ROOF, -24.4, 130, 1.1], [18, PODIUM, 48.6, 170, 1.3]]) {
    s.tube([[x, y, z], [x, y + 0.9, z]], 0.04, STEEL, 7);
    s.put([x, y + 0.7, z], [0, t, 0], k, () => s.thing('dish'));
  }
  // A lamp on a pole for the top deck.
  s.tube([[-24, DECK_TOP, 47.86], [-24, 11.1, 47.86], [-24, 11.32, 47.7]], 0.04, DARK, 8);
  // Coolers as large as a car, with a fan on top.
  for (const [x, y, z, w, h, d] of [[20.5, 9, -13.5, 3, 1.9, 2.2], [57, HALL_ROOF, -15, 4, 2.1, 4], [37.5, HALL_ROOF, -13, 3, 1.4, 2], [42, DECK_TOP, -44, 4, 2.4, 4], [39.5, PODIUM, 36, 4, 2, 4]]) s.put([x, y, z], SAME, 1, () => {
    for (let i = 0; i < 12; i++) for (const k of [-1, 1]) s.box(-w / 2 + 0.1, 0.2 + (i * (h - 0.4)) / 12, k * (d / 2 + 0.01) - 0.02, w / 2 - 0.1, 0.24 + (i * (h - 0.4)) / 12, k * (d / 2 + 0.01) + 0.02, STEEL, 0.006);
    const q = Math.min(w, d) * 0.36;
    s.lathe([[q, h], [q, h + 0.22], [q - 0.05, h + 0.22], [q - 0.07, h + 0.02]], DARK, { round: 24 });
    for (let k = 0; k < 6; k++) s.put([0, h + 0.1, 0], [0, k * 60, 0], 1, () => s.grid(3, 2, (u, v) => [lerp(0.1, q - 0.08, u), 0.05 * (v - 0.5), lerp(-0.12, 0.14, v)], { mat: 'steel', color: 0x54585a }));
    for (const t of [0.35, 0.7, 1]) s.tube(Array.from({ length: 21 }, (_, i): V3 => [Math.cos((i / 20) * TAU) * q * t, h + 0.235, Math.sin((i / 20) * TAU) * q * t]), 0.007, STEEL, 4);
  });
  // Pipes that lie about on tar.
  for (const [x0, y, z0, x1, z1] of [[13, 9, -16, 24, -16], [34, HALL_ROOF, -22, 60, -22], [33, DECK_TOP, -37, 40, -37], [-16, PODIUM, -33, -40, -33], [20, PODIUM, 44.8, 42, 44.8]]) for (let k = 0; k < 2; k++) s.tube([[x0, y + 0.14, z0 + k * 0.17], [x1, y + 0.14, z1 + k * 0.17]], 0.045, k ? RUST : STEEL, 7);
  for (let k = 0; k < 10; k++) s.put([r.range(33, 45), DECK_TOP, r.range(-49, -47)], [0, r.range(0, 90), 0], 1, () => k < 5 && s.thing('crate'));
}

