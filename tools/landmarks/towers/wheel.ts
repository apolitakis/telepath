import { dice, rect, type Mason, type P2, type P3 } from '../mason.ts';
import { hasDot, hasLantern, letters } from '../sketch.ts';
import { rail } from '../things.ts';

/** After the Ebisu Tower in Osaka: a discount store with a long oval wheel up its front. It never closes. */
const YELLOW = 0xffc818, RED = 0xff3038, PINK = 0xff50b0, BLUE = 0x48b8ff, GREEN = 0x58f090, WHITE = 0xfff0d8;
const HX = 33, Z0 = -42, Z1 = 24, TOP = 46, MID = 43, STRAIGHT = 22, R = 11.5, WZ = 31;
/** A place on the track, from 0 to 1, going up on the left. */
const track = (t: number, r = R): P2 => {
  const arc = Math.PI * r, side = STRAIGHT * 2, all = 2 * (arc + side);
  let s = (((t % 1) + 1) % 1) * all;
  if (s < side) return [-r, MID - STRAIGHT + s];
  s -= side; if (s < arc) { const a = s / r; return [-Math.cos(a) * r, MID + STRAIGHT + Math.sin(a) * r]; }
  s -= arc; if (s < side) return [r, MID + STRAIGHT - s];
  const a = (s - side) / r; return [Math.cos(a) * r, MID - STRAIGHT - Math.sin(a) * r];
};

export function build(m: Mason): void {
  m.pen.dirt = 0.2;
  hasDot(m, 'dot', 0xffffff, 0.17, 7, 2.5); hasDot(m, 'red', 0xff3030, 0.28, 12, 6);
  m.part('car', 900, () => m.fine(4, () => {
    m.use('painted', YELLOW, { dirt: 0.15 }).lathe([[0.4, -2.3], [1.15, -2.1], [1.3, -1.3]], 0, 0, 0, 16).lathe([[1.3, 0], [1.1, 0.4], [0.3, 0.7]], 0, 0, 0, 16);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; m.use('steel', 0xd8dce0).tube([[Math.sin(a) * 1.28, -1.3, Math.cos(a) * 1.28], [Math.sin(a) * 1.28, 0, Math.cos(a) * 1.28]], 0.05, 5, 0, false); }
    m.light(WHITE, 2.8, 4).lathe([[0, -0.05], [0.9, -0.05], [0.9, 0.02]], 0, 0, 0, 12); m.light(PINK, 3, 2).lathe([[1.32, -0.06], [1.36, 0], [1.32, 0.06]], 0, 0, 0, 16);
    m.use('steel', 0x9aa0a6).tube([[0, 0.7, 0], [0, 1.4, 0], [0, 1.4, -1.2]], 0.1, 6);
  }), 'same');
  hasLantern(m, 'lantern', 0xff8a58, 0.7);
  m.part('stool', 120, () => { m.use('steel', 0xb0b4b8).lathe([[0.2, 0], [0.04, 0.05], [0.04, 0.62]], 0, 0, 0, 10); m.use('leather', 0xa82018).lathe([[0, 0.6], [0.19, 0.6], [0.2, 0.68], [0, 0.7]], 0, 0, 0, 12); });
  // Two sides of one shelf board, eight meters long, full of packets and tins.
  for (const [name, seed] of [['goods', 5], ['tins', 9], ['boxes', 13]] as const) { const rnd = dice(seed); m.part(name, 90, () => m.fine(4, () => { for (const s of [-1, 1]) for (let z = -3.9; z < 3.8;) { const w = name === 'tins' ? 0.12 : 0.14 + rnd() * 0.2, h = name === 'boxes' ? 0.3 + rnd() * 0.16 : 0.16 + rnd() * 0.22, tint = [0xffffff, 0xe8e0d0, 0xffe090, 0xc8d8e8, 0xd88878, 0x90a8c8][Math.floor(rnd() * 6)], x = s * (0.46 - rnd() * 0.05); m.use(name === 'tins' ? 'steel' : 'paint', tint, { dirt: 0 }).box(Math.min(x, x - s * 0.3), 0, z, Math.max(x, x - s * 0.3), h, z + w - 0.015, 0, 'y'); m.light(0xffffff, 0.9, 0).box(x - 0.004, h * 0.3, z + 0.02, x + 0.004, h * 0.6, z + w - 0.04, 0, 'yY'); z += w; } }), () => m.use('paint', 0xd8d0c0, { dirt: 0 }).box(-0.44, 0, -3.9, 0.44, 0.3, 3.9, 0, 'y')); }
  store(m); wheel(m); signs(m); roofs(m); foot(m); inside(m);
}

function store(m: Mason): void {
  const line = rect(-HX, Z0, HX, Z1);
  // Goods up to the ceiling behind every pane.
  for (let f = 1; f < 11; f++) for (let i = 0; i < 4; i++) { const [a, b] = [line[i], line[(i + 1) % 4]], y = f * 4.2; m.glass([a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + 4.2, b[1]], [a[0], y + 4.2, a[1]], { bay: 2.2, floor: 4.2, kind: i ? 1 : 0, seed: 77, awake: i ? 0.6 : 1, far: 1, wall: 0x4a4440, post: 0.06, slab: 0.1, deep: 5 }, i * 40, f); }
  m.section('store', 1e9, 3, () => {
    m.use('painted', 0xd8a010, { dirt: 0.3 }); for (let f = 1; f <= 11; f++) m.box(-HX - 0.5, f * 4.2 - 0.5, Z0 - 0.5, HX + 0.5, f * 4.2 + 0.2, Z1 + 0.5, 0.04, f === 11 ? '' : '');
    m.use('painted', 0x3c3a38, { dirt: 0.5 }).slab(line, TOP, TOP + 0.6);
    for (const x of [-HX, -15.5, 15.5, HX]) m.use('painted', 0xd8a010, { dirt: 0.3 }).box(x - 0.7, 0, Z1 - 0.4, x + 0.7, TOP, Z1 + 0.9, 0.05, 'y');
    // Stripes of colored light run around the house.
    [RED, YELLOW, PINK, BLUE, GREEN].forEach((c, k) => m.light(c, 2.8, 2).box(-HX - 0.6, 8.3 + k * 8.4, Z0 - 0.6, HX + 0.6, 8.45 + k * 8.4, Z1 + 0.6, 0, 'yY'));
  });
}

function wheel(m: Mason): void {
  const many = 120;
  m.section('wheel', 1e9, 3, () => {
    for (const z of [WZ - 2.1, WZ + 0.2]) for (const [r, w] of [[R + 1.5, 0.34], [R - 1.3, 0.28]]) m.use('painted', YELLOW, { dirt: 0.2 }).tube(Array.from({ length: many + 1 }, (_, i): P3 => { const [x, y] = track(i / many, r); return [x, y, z]; }), w, 8, 0, false);
    m.use('painted', 0xd8a010, { dirt: 0.25 }); for (let i = 0; i < many; i++) { const [a, b, c] = [track(i / many, R + 1.5), track((i + 0.5) / many, R - 1.3), track((i + 1) / many, R + 1.5)]; for (const z of [WZ - 2.1, WZ + 0.2]) { m.tube([[a[0], a[1], z], [b[0], b[1], z]], 0.1, 5, 0, false); m.tube([[b[0], b[1], z], [c[0], c[1], z]], 0.1, 5, 0, false); } if (i % 3 === 0) m.tube([[a[0], a[1], WZ - 2.1], [a[0], a[1], WZ + 0.2]], 0.1, 5, 0, false); }
    // Neon follows the track, and bars hold it to the house.
    m.light(RED, 3, 3).tube(Array.from({ length: many + 1 }, (_, i): P3 => { const [x, y] = track(i / many, R + 2.1); return [x, y, WZ + 0.5]; }), 0.13, 6, 0, false); m.light(WHITE, 2.4, 2).tube(Array.from({ length: many + 1 }, (_, i): P3 => { const [x, y] = track(i / many, R + 2.6); return [x, y, WZ + 0.4]; }), 0.08, 6, 0, false);
    for (let y = 16; y < 46; y += 7) for (const s of [-1, 1]) m.use('steel', 0x9aa0a6, { dirt: 0.3 }).beam([s * (R + 1.5), y, WZ - 2.1], [s * (R + 1.5), y, Z1], 0.4, 0.4, 0.08);
    // Legs behind, above the roof of the store.
    for (const s of [-1, 1]) { for (const z of [WZ - 3, WZ - 9]) m.use('painted', 0xd8a010, { dirt: 0.3 }).tube([[s * 9, 46, z], [s * 9, 76, z - (z < WZ - 5 ? -3 : 0)]], 0.4, 8); for (let y = 48; y < 76; y += 4) m.beam([s * 9, y, WZ - 3], [s * 9, y + 4, WZ - 8 + (y - 46) * 0.09], 0.2, 0.2); }
  });
  // The cars go round, and never turn over.
  const round = Array.from({ length: 96 }, (_, i): P3 => { const [x, y] = track(i / 96); return [x, y + 0.3, WZ + 1.7]; });
  for (let i = 0; i < 28; i++) m.movers.push({ part: 'car', path: round, seconds: 260, phase: i / 28, turn: 0, round: true, still: true });
  for (let i = 0; i < 150; i++) { const [x, y] = track(i / 150, R + 3.1); m.copy('dot', x, y, WZ + 0.3, 0, [RED, YELLOW, WHITE][i % 3]); }
  // The round face of luck in the middle of it: a cat with a raised paw.
  m.section('cat', 1e9, 2, () => {
    const [cy, z] = [MID + 15, WZ - 1.5];
    m.use('paint', 0xf4ece0, { dirt: 0.1 }); m.lathe(Array.from({ length: 13 }, (_, i): [number, number] => { const a = (i / 12) * Math.PI; return [Math.sin(a) * 6, -Math.cos(a) * 5.2]; }), 0, cy, z - 2, 32);
    for (const s of [-1, 1]) { m.use('paint', 0xf4ece0).lathe([[2, 0], [1.2, 2], [0, 3.6]], s * 3.6, cy + 3.3, z - 1.6, 12); m.light(PINK, 2, 1).lathe([[1.1, 0], [0.6, 1.2], [0, 2]], s * 3.6, cy + 3.9, z - 0.3, 10); m.light(0xffd850, 2.4, 1).lathe([[0, -1.2], [1, -0.5], [1.1, 0], [1, 0.5], [0, 1.2]], s * 2.4, cy + 0.6, z + 2.6, 16); m.use('paint', 0x101010).lathe([[0, -0.9], [0.24, 0], [0, 0.9]], s * 2.45, cy + 0.6, z + 3.8, 8); for (const q of [-0.5, 0, 0.5]) m.light(WHITE, 2, 0.5).tube([[s * 3, cy - 1.2 + q * 0.6, z + 3.2], [s * 6.4, cy - 1.2 + q * 2.6, z + 2.4]], 0.06, 5); }
    m.light(PINK, 2.6, 1).lathe([[0, -0.4], [0.5, 0], [0, 0.4]], 0, cy - 0.7, z + 4.2, 10); m.light(RED, 2.4, 1).tube([[-1.4, cy - 2.2, z + 3.6], [-0.7, cy - 2.7, z + 3.7], [0, cy - 2, z + 3.9], [0.7, cy - 2.7, z + 3.7], [1.4, cy - 2.2, z + 3.6]], 0.1, 6);
    // Its body below, a bib, a coin as large as a car, and the paw that waves.
    m.use('paint', 0xf4ece0).lathe([[5.4, 0], [6.6, 3], [6, 8], [4, 12]], 0, cy - 16, z - 2, 28); m.light(RED, 2, 1.5).lathe([[4.3, 0], [5, 0.5], [4.3, 1]], 0, cy - 4.9, z - 1.8, 28); m.light(0xffd040, 2.2, 3).put(0, cy - 10.6, z + 4.4, 0, () => m.lathe([[0, 0.3], [2.1, 0.3], [2.3, 0], [0, -0.1]], 0, 0, 0, 24), 90);
    m.use('paint', 0xf4ece0).tube([[5.4, cy - 7, z - 0.4], [7.4, cy - 3, z + 0.4], [7.2, cy + 2.4, z + 1]], 1.5, 12, 1).lathe([[0, -1.9], [1.6, -1.2], [1.9, 0], [1.6, 1.2], [0, 1.9]], 7.2, cy + 3, z + 1.2, 16);
    m.flood(0, MID - 14, WZ + 1, [0, 1, -0.16], 0xffe8c8, 420, 0.6);
  });
  letters(m, '8', 2.4, 0, MID + 4.4, WZ + 3.3, 0, { color: 0x8a5a10, glow: 0.7, deep: 0.1, power: 0.1 });
}

function signs(m: Mason): void {
  const put = (text: string, size: number, x: number, y: number, color: number, back: number, wide: number, high: number, down = false, glow = 1.7): void => { m.section('signs', 1e9, 3, () => { m.use('painted', back, { dirt: 0.15 }).box(x - wide / 2, y - high / 2, Z1 + 0.6, x + wide / 2, y + high / 2, Z1 + 1.5, 0.05); const [a, b, c, d] = [x - wide / 2, x + wide / 2, y - high / 2, y + high / 2]; m.light(color, 2.6, 1.5).tube([[a, c, Z1 + 1.6], [b, c, Z1 + 1.6], [b, d, Z1 + 1.6], [a, d, Z1 + 1.6], [a, c, Z1 + 1.6]], 0.08, 5); }); letters(m, text, size, x, y, Z1 + 1.52, 0, { color, down, glow, deep: 0.15 }); };
  put('終夜', 8, -24, 32, YELLOW, 0xb01018, 10.4, 18, true); put('ALL', 4.2, 24, 38, WHITE, 0xb01018, 13, 5.4); put('NIGHT', 3.2, 24, 32.6, YELLOW, 0xb01018, 13, 4.4);
  put('年中無休', 2.7, 24, 27.6, WHITE, 0x1c3c9c, 13, 4);
  put('酒', 3.6, 19.5, 22.4, GREEN, 0x10301c, 4.6, 4.6); put('薬', 3.6, 24.4, 22.4, BLUE, 0x101c3c, 4.6, 4.6); put('本', 3.6, 29.3, 22.4, PINK, 0x3c1030, 4.6, 4.6);
  put('OPEN 24', 2, -24, 20.4, GREEN, 0x10301c, 10.4, 3.2); put('質', 2.8, -27.4, 16.4, YELLOW, 0x302008, 3.6, 3.6); put('買', 2.8, -23.6, 16.4, YELLOW, 0x302008, 3.6, 3.6); put('食', 2.8, -19.8, 16.4, RED, 0x301008, 3.6, 3.6); put('電', 3, 21, 16.6, BLUE, 0x101c3c, 4, 4); put('安', 3, 27, 16.6, RED, 0xf4d020, 6.6, 4);
  // The name on both flanks as well.
  letters(m, '終夜', 11, HX + 0.9, 28, -8, 90, { color: YELLOW, down: true, glow: 1.8 }); letters(m, '終夜', 11, -HX - 0.9, 28, -8, -90, { color: YELLOW, down: true, glow: 1.8 });
}

function roofs(m: Mason): void {
  const rnd = dice(3);
  m.section('roofs', 1e9, 3, () => {
    for (let k = 0; k < 9; k++) { const [x, z] = [-26 + (k % 5) * 12, -36 + Math.floor(k / 5) * 9]; m.use('painted', 0x6c7074, { dirt: 0.5 }).box(x - 2.4, TOP + 0.6, z - 1.8, x + 2.4, TOP + 2.6 + rnd() * 2, z + 1.8, 0.05, 'y'); }
  });
  for (let k = 0; k < 60; k++) m.copy('dot', -32 + (k % 30) * 2.2, TOP + 4.6 - Math.sin(((k % 10) / 9) * Math.PI), k < 30 ? 12 : -2, 0, [0xffc070, PINK, GREEN][k % 3]);
  for (const s of [-1, 1]) m.copy('red', s * 9, 77, WZ - 3);
}

function foot(m: Mason): void {
  m.section('foot', 1e9, 2.4, () => {
    m.use('paving', 0x74706c, { kind: 'wet', dirt: 0.5 }).plate(rect(-38, -48, 38, 48), 0.02);
    m.use('terrazzo', 0xd8d0c4, { kind: 'polished', dirt: 0.2 }).plate(rect(-HX, Z0, HX, Z1), 0.06).use('paint', 0xe8e0d0).plate(rect(-HX, Z0, HX, Z1), 3.69, [], false); m.use('painted', 0x8c8478).box(-HX, 0, Z0, HX, 4, Z0 + 0.4, 0).box(-HX, 0, Z0, -HX + 0.4, 4, Z1 - 12, 0).box(HX - 0.4, 0, Z0, HX, 4, Z1 - 12, 0);
    m.light(0xf4f8ff, 2.8, 2.6); for (let k = 0; k < 11; k++) m.box(-30 + k * 6 - 0.1, 3.6, Z0 + 2, -30 + k * 6 + 0.1, 3.68, Z1 - 1, 0, 'Y');
    // A tank of fish by the door.
    m.use('steel', 0x50565c).box(-30, 0, Z1 - 1, -19, 0.7, Z1 + 2, 0.04); m.light(BLUE, 1.3, 3).box(-29.8, 0.7, Z1 - 0.6, -19.2, 3.3, Z1 + 1.7, 0);
  });
}

const SHELVES: readonly (readonly [x: number, z: number])[] = Array.from({ length: 10 }, (_, k) => [-36, -25.5, -15].map((z): [number, number] => [-27 + k * 6, z + 4])).flat().slice(0, 30);
/** The ground floor: aisles so full that one can't see across, tills by the street, and the elevator at the back. */
function inside(m: Mason): void {
  const rnd = dice(8), tints = [0xffffff, 0xffb0a0, 0xffe48c, 0xa8d0ff, 0xb0e8b0, 0xffb8dc];
  m.section('aisles', 260, 2, () => {
    for (const [x, z] of SHELVES) {
      m.use('painted', 0xe8e4dc, { dirt: 0.15 }).box(x - 0.04, 0.06, z - 4, x + 0.04, 2.5, z + 4, 0.01, 'y');
      for (let q = 0; q < 5; q++) m.box(x - 0.5, 0.16 + q * 0.5, z - 4, x + 0.5, 0.2 + q * 0.5, z + 4, 0.005);
      for (const s of [-1, 1]) m.use('painted', RED, { dirt: 0 }).box(x - 0.5, 0.06, z + s * 4 - 0.03, x + 0.5, 2.5, z + s * 4 + 0.03, 0.01, 'y');
      for (let q = 0; q < 5; q++) for (const s of [-1, 1]) m.light(YELLOW, 1.3, 0.4).box(x + s * 0.5 - 0.006, 0.15 + q * 0.5, z - 3.9, x + s * 0.5 + 0.006, 0.21 + q * 0.5, z + 3.9, 0);
    }
    // Tills, five in a row, each with a belt and a lamp that says it is open.
    for (let k = 0; k < 5; k++) {
      const x = -2 + k * 4.4, loud = [YELLOW, RED, 0xffffff];
      m.use('painted', 0x1c1e20).box(x - 0.4, 0.06, 12.05, x + 0.4, 0.18, 15.35, 0.01);
      m.use('paint', YELLOW, { dirt: 0.15 }).box(x - 0.45, 0.18, 12, x + 0.45, 0.82, 15.4, 0.03, 'y');
      m.use('paint', RED, { dirt: 0.1 }).box(x - 0.46, 0.44, 11.99, x + 0.46, 0.56, 15.41, 0.004);
      m.use('steel', 0xa4a8ac, { dirt: 0.2 }).box(x - 0.48, 0.82, 11.97, x + 0.48, 0.9, 15.43, 0.015);
      m.use('painted', 0x202224).box(x - 0.34, 0.9, 12.1, x + 0.3, 0.925, 14.2, 0.005);
      // What somebody is buying.
      for (let q = 0; q < 7; q++) { const z = 12.3 + q * 0.27, w = 0.06 + rnd() * 0.07, h = 0.1 + rnd() * 0.2, at = x - 0.16 + rnd() * 0.3; if (rnd() < 0.3) continue; m.use(rnd() < 0.5 ? 'paint' : 'painted', tints[Math.floor(rnd() * 6)], { dirt: 0.1 }).box(at - w, 0.925, z - 0.07, at + w, 0.925 + h, z + 0.07, 0.008); }
      // The screen on its neck, the keys, the drawer and the slip that nobody takes.
      m.use('steel', 0x6c7074).tube([[x - 0.05, 0.9, 14.72], [x - 0.05, 1.16, 14.72]], 0.025, 8); m.use('painted', 0x2c3034).box(x - 0.26, 1.14, 14.68, x + 0.16, 1.44, 14.73, 0.012).box(x - 0.24, 0.9, 14.44, x + 0.14, 0.97, 14.66, 0.01);
      m.light(BLUE, 1.8, 1).box(x - 0.24, 1.16, 14.73, x + 0.14, 1.42, 14.735, 0).box(x - 0.24, 1.16, 14.675, x + 0.14, 1.42, 14.68, 0); m.use('painted', 0xf4f0e8).box(x + 0.2, 0.9, 14.5, x + 0.3, 0.98, 14.62, 0.01);
      for (let q = 0; q < 12; q++) m.use('painted', q % 4 === 3 ? 0xc83028 : 0xd8d8d4).box(x - 0.2 + (q % 4) * 0.08, 0.97, 14.47 + Math.floor(q / 4) * 0.06, x - 0.14 + (q % 4) * 0.08, 0.985, 14.515 + Math.floor(q / 4) * 0.06, 0.004);
      m.use('steel', 0x9aa0a6).tube([[x + 0.38, 0.9, 15.2], [x + 0.38, 2.2, 15.2]], 0.02, 6); m.light(k % 3 === 1 ? RED : GREEN, 3, 0.3).box(x + 0.24, 2.2, 15.06, x + 0.52, 2.5, 15.34, 0.03); m.use('painted', 0x1c1e20).box(x + 0.22, 2.5, 15.04, x + 0.54, 2.53, 15.36, 0.006).box(x + 0.22, 2.17, 15.04, x + 0.54, 2.2, 15.36, 0.006);
      letters(m, String(k + 1), 0.22, x + 0.38, 2.35, 15.35, 0, { color: 0x101010, glow: 0.2, deep: 0.01, power: 0 });
      // Sweets at the height of a child's hand, on the side where one waits.
      m.use('steel', 0xb0b4b8).box(x - 0.66, 0.1, 12.3, x - 0.64, 1.25, 12.33, 0).box(x - 0.66, 0.1, 14.07, x - 0.64, 1.25, 14.1, 0);
      for (let r = 0; r < 4; r++) { m.use('steel', 0xb0b4b8).box(x - 0.66, 0.2 + r * 0.27, 12.3, x - 0.46, 0.215 + r * 0.27, 14.1, 0); m.light(loud[(r + k) % 3], 0.9, 0.2).box(x - 0.668, 0.19 + r * 0.27, 12.3, x - 0.66, 0.235 + r * 0.27, 14.1, 0); for (let q = 0; q < 15; q++) { const z = 12.36 + q * 0.116; m.use('painted', tints[Math.floor(rnd() * 6)], { dirt: 0 }).box(x - 0.64, 0.216 + r * 0.27, z, x - 0.49, 0.3 + r * 0.27 + rnd() * 0.08, z + 0.1, 0.006); } }
    }
    // Bins of bargains at the front.
    for (let k = 0; k < 6; k++) { const x = -14 + k * 5.2; m.use('steel', 0xb0b4b8).box(x - 0.9, 0.06, 20, x + 0.9, 0.8, 21.4, 0.02, 'y'); for (let j = 0; j < 16; j++) m.use('paint', tints[Math.floor(rnd() * 6)], { dirt: 0 }).put(x - 0.7 + rnd() * 1.4, 0.72 + rnd() * 0.2, 20.15 + rnd() * 1.1, rnd() * 360, () => m.box(-0.16, 0, -0.1, 0.16, 0.14, 0.1, 0.01)); }
    m.use('painted', 0x2c3034, { dirt: 0.2 }).box(-2.6, 0.06, Z0 + 0.4, 2.6, 3.7, Z0 + 1, 0.02, 'y');
  });
  SHELVES.forEach(([x, z], k) => { for (let q = 0; q < 5; q++) m.copy(['goods', 'tins', 'boxes'][(k + q * 2) % 3], x, 0.2 + q * 0.5, z, (k + q) % 2 ? 180 : 0, tints[(k * 5 + q * 3) % 6]); });
  // What is where, on boxes of light under the ceiling.
  const over: readonly (readonly [string, string, number])[] = [['酒', 'DRINKS', GREEN], ['菓子', 'SWEETS', PINK], ['薬', 'DRUGS', BLUE], ['魚', 'FISH', BLUE], ['本', 'BOOKS', YELLOW], ['電', 'GADGETS', RED]];
  over.forEach(([ja, en, c], k) => { const x = -24 + k * 9.6; m.section('over', 200, 2, () => m.use('painted', 0x16181c, { dirt: 0 }).box(x - 1.7, 2.72, -5.1, x + 1.7, 3.58, -4.9, 0.02)); for (const [z, turn] of [[-4.88, 0], [-5.12, 180]] as const) { const s = turn ? -1 : 1; letters(m, ja, 0.62, x - s * 1.05, 3.15, z, turn, { color: c, glow: 2.2, deep: 0.02, power: 1 }); letters(m, en, 0.34, x + s * 0.55, 3.13, z, turn, { color: WHITE, glow: 2, deep: 0.02, power: 1 }); } });
  letters(m, '屋上 ROOF', 0.5, 0, 3.25, Z0 + 1.02, 0, { color: YELLOW, glow: 2.4, deep: 0.03 });
  for (const [who, x, z, d] of [['clerk', 1.1, 13.4, -90], ['clerk', 9.9, 13.4, -90], ['passer', 3.1, 13.2, 90], ['courier', -24, -20, 200], ['passer', -12, -9.4, 0], ['passer', 12, -31, 90], ['courier', 6, -18, -90], ['passer', 24.2, -25, 70], ['clerk', -18, -33, 30], ['passer', -6, 18.6, 200]] as const) m.place(who, x, 0.08, z, d);
  bar(m);
}

/** Noodles on the roof, between the machines: one counter, seven stools, and the back of the cat. */
function bar(m: Mason): void {
  const y = TOP + 0.6, [x0, z0, x1, z1] = [15, 0, 27, 6.6];
  m.section('bar', 700, 1.4, () => {
    m.use('planks', 0x6c4630, { dirt: 0.3 }).box(x0, y, z0, x1, y + 0.1, z1 + 2.2, 0.01, 'y').box(x0, y + 0.1, z0, x1, y + 2.9, z0 + 0.15, 0, 'y').box(x0, y + 0.1, z0, x0 + 0.12, y + 2.9, z1 - 2, 0, 'y').box(x1 - 0.12, y + 0.1, z0, x1, y + 2.9, z1 - 2, 0, 'y');
    for (const x of [x0 + 0.1, x1 - 0.1]) for (const z of [z1, z1 + 2]) m.box(x - 0.08, y, z - 0.08, x + 0.08, y + 2.9, z + 0.08, 0.01, 'y');
    m.use('corrugated', 0xa82c20, { dirt: 0.3, metal: 0.2 }).quad([x0 - 0.5, y + 2.7, z1 + 2.7], [x1 + 0.5, y + 2.7, z1 + 2.7], [x1 + 0.5, y + 3.5, z0 - 0.3], [x0 - 0.5, y + 3.5, z0 - 0.3], true);
    m.use('veneer', 0x8c5230, { dirt: 0.1 }).box(x0 + 0.4, y + 0.1, z1 - 0.7, x1 - 0.4, y + 1.02, z1 - 0.45, 0, 'y').box(x0 + 0.3, y + 1.02, z1 - 0.8, x1 - 0.3, y + 1.08, z1, 0.01);
    m.use('steel', 0xb8bcc0, { dirt: 0.1 }).box(x0 + 0.4, y + 0.1, z0 + 0.3, x1 - 2.6, y + 0.95, z0 + 1.1, 0.01, 'y'); for (const x of [17, 18.2, 19.4]) { m.lathe([[0.36, 0], [0.38, 0.5], [0.34, 0.5], [0, 0.42]], x, y + 0.95, z0 + 0.7, 18); m.light(0xff7030, 3, 1.5).lathe([[0.3, -0.04], [0.37, 0], [0.3, 0.02]], x, y + 0.96, z0 + 0.7, 14); }
    for (let k = 0; k < 7; k++) { const x = x0 + 1.4 + k * 1.55; m.use('paint', [0xf0e8dc, 0xb03024, 0x284c6c][k % 3], { dirt: 0, rough: 0.4 }).lathe([[0.07, 0], [0.17, 0.11], [0.15, 0.11], [0, 0.07]], x, y + 1.08, z1 - 0.3, 14); }
    for (const q of [1.5, 2]) { m.use('veneer', 0x6a3c24).box(x0 + 0.3, y + q, z0 + 0.15, x1 - 0.3, y + q + 0.04, z0 + 0.45, 0.01); for (let k = 0; k < 24; k++) m.use('paint', [0xf0e8dc, 0x8c5020, 0x2c5c34, 0xd8d8c8, 0xb03024][(k * 3) % 5], { dirt: 0, rough: 0.4 }).lathe([[0.06, 0], [0.07, 0.2], [0.02, 0.28], [0, 0.28]], x0 + 0.7 + k * 0.46, y + q + 0.04, z0 + 0.3, 8); }
    m.light(0xffd8a8, 3, 26).box(x0 + 0.6, y + 2.74, z0 + 1.6, x1 - 0.6, y + 2.78, z0 + 1.7, 0).box(x0 + 0.6, y + 2.7, z1 - 0.9, x1 - 0.6, y + 2.74, z1 - 0.8, 0);
    // Short curtains over the counter.
    for (let k = 0; k < 7; k++) m.use('cloth', 0xb02018, { dirt: 0.1 }).sheet(3, 3, (s, t) => [x0 + 0.5 + k * 1.58 + s * 1.5, y + 2.72 - t * 0.62, z1 + 0.06 + 0.04 * Math.sin(s * 5 + k) * t], true, 0.01);
    // Where the elevator comes up.
    m.use('painted', 0x8c8478, { dirt: 0.4 }).box(4, y, -9, 8, y + 3.3, -6, 0.04, 'y');
  });
  for (let k = 0; k < 7; k++) m.copy('stool', x0 + 1.4 + k * 1.55, y + 0.1, z1 + 0.6);
  for (let k = 0; k < 5; k++) m.copy('lantern', x0 + 0.6 + k * 2.7, y + 2.6, z1 + 2.5);
  '味噌麺'.split('').forEach((c, k) => letters(m, c, 0.44, x0 + 2.9 + k * 3.1, y + 2.4, z1 + 0.13, 0, { font: 'zena', color: 0xfff0e0, glow: 1.5, deep: 0.01 }));
  letters(m, '屋上', 0.6, 6, y + 2.9, -5.98, 0, { color: YELLOW, glow: 2.2, deep: 0.03 });
  for (const [who, x, z, d] of [['cook', 20.6, 3.4, 0], ['passer', 18.1, 7.3, 180], ['courier', 22.7, 7.3, 180]] as const) m.place(who, x, y + 0.12, z, d);
  m.section('edge', 320, 2, () => rail(m, rect(-HX + 0.2, Z0 + 0.2, HX - 0.2, Z1 - 0.2), y, true, 0));
}
