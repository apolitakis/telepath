import { TRADES, type Shop, type Trade } from '../../content/mile/index.ts';
import { lerp, TAU, type Paint, type Shape, type V3 } from './shape.ts';

/**
 * The street side of every kind of shop. What lies in front of it says what it is before one can read the sign: greens on crates, a cloth
 * over the door, a wall of lamps, dummies in coats, a striped pole. The signs themselves are in src/render/signage.ts.
 */
const STEEL: Paint = { mat: 'steel', color: 0x6d7074 };
const DARK: Paint = { mat: 'steel', color: 0x2b2d30 };
const ZINC: Paint = { mat: 'steel', color: 0x8d9190 };
const light = (color: number): Paint => ({ mat: 'neon', color });
const SAME: V3 = [0, 0, 0];

/** What stands at the wall as a whole piece of furniture, half as wide. It takes the place of the window. */
const WALLS: Partial<Record<Trade, readonly (readonly [file: string, half: number])[]>> = {
  furniture: [['lampwall', 0.81]], gifts: [['masks', 0.81], ['hatwall', 0.81]], sweets: [['sweets', 0.81]], tea: [['sweets', 0.81]], electronics: [['tvwall', 0.81]], phones: [['kioskwall', 0.81]], tobacco: [['kioskwall', 0.81]], camera: [['tvwall', 0.81], ['kioskwall', 0.81]],
  vintage: [['hatwall', 0.81]], bags: [['hatwall', 0.81]], grocer: [['greens', 0.81]], curry: [['spices', 0.81]], southeast: [['greens', 0.81]], garage: [['tyres', 1.17]], metalwork: [['workbench', 0.95]], hardware: [['workbench', 0.95]], bikes: [['workbench', 0.95]],
  books: [['mangashelf', 0.46], ['mangashelf', 0.46]], records: [['records', 0.58], ['mangashelf', 0.46]], hobby: [['mangashelf', 0.46], ['capsules', 0.51]], karaoke: [['arcade2', 0.38], ['arcade3', 0.38]], liquor: [['beerfridge', 0.31], ['beerfridge', 0.31], ['beerfridge', 0.31]], konbini: [['beerfridge', 0.31], ['snacks', 0.56]], deli: [['beerfridge', 0.31], ['beerfridge', 0.31]],
  sushi: [['fishtank', 0.78]], butcher: [['fishtank', 0.78]], vet: [['fishtank', 0.78]], locker: [['lockers', 0.8]], hotel: [['lampwall', 0.81]], mexican: [['spices', 0.81]],
};
const LOW = new Set(['greens', 'spices', 'masks', 'fishtank', 'mangashelf', 'records']);
/** Who hangs a cloth in the door and a lantern beside it. */
const CLOTH = new Set<Trade>(['ramen', 'izakaya', 'washoku', 'sushi', 'grill', 'korean', 'curry', 'liquor', 'acupuncture', 'tea']);
const LANTERNS = new Set<Trade>(['ramen', 'izakaya', 'grill', 'washoku', 'chinese', 'bar']);
const DUMMIES = new Set<Trade>(['clothes', 'boutique', 'vintage', 'fabric', 'bags', 'shoes']);
/** Behind dark glass, so that nobody sees who is in there. */
const SHY = new Set<Trade>(['bar', 'cocktails', 'club', 'livehouse', 'massage', 'tattoo', 'lawyer', 'hotel']);
const TONES = [0x3b4a3e, 0x6d2a22, 0x2d3a48, 0x4b473c, 0x1f2023, 0x5a4a2c, 0x7a3a1c, 0x28443c];

/** A shop that is open, `w` wide, its middle at the origin and the wall at z 0. */
export function shopfront(s: Shape, shop: Shop, w: number): void {
  const { trade, seed: k } = shop;
  const r = s.rng, card = TRADES[trade];
  const shy = SHY.has(trade);
  const glass = shy ? dim(card.light, 0.28) : card.light;
  // Which room lies behind it. A high number leaves the card too few digits for the millimeters, and the glass breaks into squares.
  const room = 16 * (k % 60);
  const pane = (x0: number, x1: number, y0: number, y1: number, z: number): void => s.grid(1, 1, (u, v) => [lerp(x0, x1, u), lerp(y0, y1, v), z], { mat: 'pane', color: glass, uv: (u, v) => [(u - 0.5) * (x1 - x0) + room, (v - 0.5) * (y1 - y0)] }, () => [0, 0, -9]);
  const right = k % 2 === 1;
  const door = right ? w / 2 - 1.05 : -w / 2 + 0.1;
  const [a, b] = right ? [-w / 2 + 0.1, w / 2 - 1.15] : [-w / 2 + 1.15, w / 2 - 0.1];
  const frame: Paint = [DARK, { mat: 'wood', color: 0x3a2a20 } as Paint, ZINC, { mat: 'paint', color: TONES[k % 8] } as Paint][(k >> 3) % 4];
  // The door, and what it opens onto.
  pane(door + 0.06, door + 0.89, 0.06, 2.36, 0.03);
  for (const x of [door, door + 0.9]) s.box(x, 0, 0, x + 0.05, 2.55, 0.1, frame, 0.01);
  s.box(door + 0.05, 1.02, 0.03, door + 0.9, 1.07, 0.07, frame, 0.008);
  s.tube([[door + (right ? 0.14 : 0.8), 0.9, 0.1], [door + (right ? 0.14 : 0.8), 1.4, 0.1]], 0.014, ZINC, 6);
  s.box(door - 0.05, 0, 0.08, door + 1, 0.02, 0.62, { mat: 'rubber', color: 0x1d1f20 }, 0.004);
  s.box(-w / 2, 2.5, 0, w / 2, 2.58, 0.12, frame, 0.01);

  // A wall of goods or a window.
  const walls = WALLS[trade];
  const open = walls && b - a > 1.1;
  // Stands that reach the hip leave the glass behind them free.
  const low = walls?.every(([file]) => LOW.has(file));
  if (open) {
    if (low) {
      pane(a, b, 0.5, 2.5, 0.025);
      for (const x of [a - 0.05, b]) s.box(x, 0, 0, x + 0.05, 2.55, 0.1, frame, 0.01);
      s.box(a - 0.05, 0, 0, b + 0.05, 0.5, 0.06, { mat: 'steel', color: 0x3c4446 }, 0.01);
    } else s.box(a - 0.05, 0, 0, b + 0.05, 2.5, 0.02, { mat: 'paint', color: 0x2a2825 }, 0);
    let x = a + 0.02;
    for (const [file, half] of walls) {
      if (x + half * 2 > b + 0.12) continue;
      // The stands with slopes come out of the wall, the shelves lean on it.
      s.put([x + half, 0, file === 'greens' ? 0.5 : file === 'spices' || file === 'masks' ? 0.47 : 0.03], SAME, 1, () => s.thing(file));
      x += half * 2 + 0.05;
    }
    // A tube under the lintel for all of it.
    s.box(a + 0.1, 2.44, 0.3, b - 0.1, 2.48, 0.36, light(card.light), 0.006);
    for (const p of [a + 0.15, b - 0.15]) s.box(p - 0.015, 2.46, 0, p + 0.015, 2.49, 0.34, DARK, 0.004);
  } else {
    const sill = DUMMIES.has(trade) ? 0.18 : shy ? 0.9 : 0.55;
    pane(a, b, sill, 2.5, 0.03);
    for (const x of [a - 0.05, b, ...(b - a > 1.4 ? [lerp(a, b, 0.5) - 0.02] : [])]) s.box(x, 0, 0, x + 0.05, 2.55, 0.1, frame, 0.01);
    s.box(a - 0.05, 0, 0, b + 0.05, sill, 0.14, (k >> 2) % 3 === 0 ? { mat: 'concrete', color: 0x6a6a68 } : (k >> 2) % 3 === 1 ? { mat: 'wood', color: 0x3a2a20 } : { mat: 'steel', color: 0x3c4446 }, 0.02);
    if (DUMMIES.has(trade)) for (let x = a + 0.32, i = 0; x < b - 0.2; x += 0.62, i++) dummy(s, x, sill, 0.1, [0x17181c, 0x6d2a22, 0xb8b0a0, 0x2d3a48, 0x5a4a2c, 0xd8d4ca][(k + i) % 6], r.range(-25, 25));
    else if (!shy) for (let x = a + 0.15; x < b - 0.15; x += r.range(0.16, 0.34)) goods(s, x, sill, trade, r.next(), r.next());
  }
  over(s, shop, w, door, [a, b], !!open);
  extras(s, shop, w, door);
}

/** The awning, the cloth in the door, the lanterns. */
function over(s: Shape, { trade, seed: k }: Shop, w: number, door: number, [a, b]: readonly [number, number], open: boolean): void {
  const r = s.rng;
  // The case the sign sits on, with the lamp's cable.
  s.box(-w / 2, 2.6, 0, w / 2, 3.18, 0.14, DARK, 0.02);
  if (CLOTH.has(trade)) {
    s.tube([[door - 0.1, 2.3, 0.17], [door + 1.05, 2.3, 0.17]], 0.014, { mat: 'wood', color: 0x6a4c30 }, 6);
    const tone = [0x1e2c4c, 0x7a1f1a, 0x2a4a3c, 0xcfc4ac][k % 4];
    for (let i = 0; i < 4; i++) {
      const x = door + 0.02 + i * 0.235;
      s.grid(6, 6, (u, v) => [x + u * 0.225, 2.29 - v * 0.62, 0.17 + 0.02 * Math.sin(u * 7 + i * 2) * v], { mat: 'cloth', color: (u, v) => (Math.hypot(u - 0.5, (v - 0.45) * 2.6) < 0.34 ? (k % 4 === 3 ? 0x7a1f1a : 0xe8e0cc) : tone), sway: (_, v) => v * 0.05 });
    }
  }
  if (LANTERNS.has(trade)) for (const x of k % 3 === 0 ? [door - 0.28, door + 1.24] : [door - 0.28]) if (Math.abs(x) < w / 2 + 0.1) s.put([x, 2.36, 0.34], SAME, 1, () => s.thing('lantern'));
  if (trade === 'ramen' || trade === 'washoku' || trade === 'izakaya') s.put([(a + b) / 2, 1.35, 0.06], SAME, Math.min(1, (b - a) / 2.4), () => s.thing('menutags'));
  const canopy = open ? 0.85 : ['cafe', 'bakery', 'italian', 'florist', 'deli', 'grocer', 'butcher'].includes(trade) ? 0.9 : 0.34;
  if (CLOTH.has(trade) ? r.next() < 0.2 : r.next() < canopy) {
    const tone = TONES[(k >> 1) % 8], other = r.next() < 0.5 ? 0xcfc8b6 : tone;
    const out = open ? 1.25 : 0.95;
    s.grid(48, 8, (u, v) => [lerp(-w / 2, w / 2, u), 2.59 - v * 0.42 - (v > 0.9 ? 0.06 * Math.abs(Math.sin(u * 20)) : 0) - 0.02 * Math.abs(Math.sin(u * 20)) * Math.sin(v * Math.PI), 0.16 + v * out], { mat: 'cloth', color: (u) => (Math.floor((u * w) / 0.24) % 2 ? other : tone), sway: (_, v) => v * 0.02 });
    for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) s.tube([[x, 2.15, 0.1], [x, 2.2, 0.1 + out]], 0.012, STEEL, 5);
  }
}

/** What belongs to one trade only. */
function extras(s: Shape, { trade, seed: k }: Shop, w: number, door: number): void {
  const r = s.rng;
  const edge = door > 0 ? -w / 2 + 0.1 : w / 2 - 0.1;
  if (trade === 'hair') {
    // The striped pole.
    const x = door > 0 ? door - 0.16 : door + 1.1;
    s.put([x, 1.35, 0.2], SAME, 1, () => {
      s.grid(24, 30, (u, v) => [Math.cos(u * TAU) * 0.075, v * 0.72, Math.sin(u * TAU) * 0.075], { mat: 'neon', color: (u, v) => [0x56544e, 0x5c0a10, 0x56544e, 0x0a2050][Math.floor(((u + v * 1.6) % 1) * 4)] }, () => [0, 0.36, 0]);
      for (const y of [-0.05, 0.72]) s.box(-0.09, y, -0.2, 0.09, y + 0.05, 0.09, ZINC, 0.02);
    });
  } else if (trade === 'pharmacy' || trade === 'clinic') {
    s.put([edge, 3.62, 0.45], [0, 90, 0], 1, () => {
      for (const [x, y] of [[0.3, 0.1], [0.1, 0.3]]) s.box(-x, -y, -0.06, x, y, 0.06, DARK, 0.01);
      for (const z of [-0.075, 0.07]) for (const t of [0.24, 0.15]) s.tube([[-0.06, -t, z], [0.06, -t, z], [0.06, -0.06, z], [t, -0.06, z], [t, 0.06, z], [0.06, 0.06, z], [0.06, t, z], [-0.06, t, z], [-0.06, 0.06, z], [-t, 0.06, z], [-t, -0.06, z], [-0.06, -0.06, z], [-0.06, -t, z]], 0.011, light(0x35ff8e), 6);
      s.box(-0.02, -0.02, -0.06, 0.02, 0.02, 0.06, STEEL, 0.004);
    });
  } else if (trade === 'florist') {
    const [a, b] = door > 0 ? [-w / 2 + 0.2, door - 0.2] : [door + 1.15, w / 2 - 0.2];
    for (let i = 0; i < 9; i++) pot(s, lerp(a, b, i / 8) + r.range(-0.05, 0.05), 0.32 + (i % 2) * 0.28, r.range(0.7, 1.25), [0xe0457b, 0xffe14a, 0xf2f6ff, 0xff7d26, 0xa57bff, 0xd01f2a][(k + i) % 6]);
  } else if (trade === 'cafe' || trade === 'bakery' || trade === 'italian' || trade === 'tea') {
    board(s, edge * 0.9, 0.62, k);
    if (trade === 'cafe') s.put([-edge * 0.1, 0, 0.66], [0, 90, 0], 1, () => s.thing('stool'));
  } else if (trade === 'bikes') for (let i = 0; i < 3; i++) s.put([lerp(-w * 0.3, w * 0.3, i / 2), 0, 1.02], [0, r.range(-12, 12), 0], 1, () => s.thing('bicycle'));
  else if (trade === 'fabric') for (let i = 0; i < 9; i++) {
    // Rolls that lean on the wall, each of its own cloth.
    const x = lerp(-w / 2 + 0.2, w / 2 - 0.2, i / 8);
    if (x > door - 0.1 && x < door + 1.05) continue;
    s.tube([[x, 0.02, 0.36], [x + r.range(-0.05, 0.05), 1.35 + r.range(-0.2, 0.15), 0.14]], 0.06, { mat: 'cloth', color: [0x8e2a3c, 0x2d5a6c, 0xc9a24a, 0x4b473c, 0xd8d4ca, 0x3c6a4a][(k + i) % 6] }, 12);
  } else if (['konbini', 'hobby', 'grocer', 'butcher', 'liquor'].includes(trade)) {
    for (let i = 0; i < 2 + (k % 2); i++) s.put([edge * 0.82 - Math.sign(edge) * i * 0.44, 0, 0.72], [0, r.range(-8, 8), 0], 1, () => s.thing('crate'));
  } else if (trade === 'theatre' || trade === 'cinema') marquee(s, w, k);
  else if (r.next() < 0.3) board(s, edge * 0.9, 0.6, k);
}

/** A canopy of bulbs over the entrance, with room for what is on. */
function marquee(s: Shape, w: number, k: number): void {
  s.box(-w / 2, 3.24, 0, w / 2, 3.4, 1.5, DARK, 0.02);
  const warm = light(0xffd9a0);
  for (let x = -w / 2 + 0.14; x < w / 2 - 0.05; x += 0.2) for (const y of [3.255, 3.385]) s.ball([x, y, 1.52], 0.022, warm, 6);
  for (let x = -w / 2 + 0.25; x < w / 2; x += 0.42) for (const z of [0.35, 0.75, 1.15]) s.ball([x, 3.225, z], 0.03, warm, 6);
  void k;
}

/** A board on the sidewalk that says what there is today, in chalk. */
function board(s: Shape, x: number, z: number, k: number): void {
  s.put([x, 0, z], [0, (k % 5) * 8 - 16, 0], 1, () => {
    for (const side of [-1, 1]) s.put([0, 0, side * 0.15], [side * -9, 0, 0], 1, () => {
      s.box(-0.24, 0.1, -0.012, 0.24, 0.86, 0.012, { mat: 'wood', color: 0x5a4028 }, 0.006);
      s.box(-0.2, 0.16, side * 0.006 - 0.01, 0.2, 0.82, side * 0.006 + 0.01, { mat: 'rubber', color: 0x15191a }, 0.002);
      for (let i = 0; i < 6; i++) s.box(-0.15, 0.68 - i * 0.085, side * 0.017 - 0.001, -0.15 + 0.1 + ((k * 7 + i * 5) % 9) * 0.022, 0.695 - i * 0.085, side * 0.017 + 0.001, { mat: 'paint', color: [0xd8d4ca, 0xe8c25a, 0xd98a8a][(k + i) % 3] }, 0);
      for (const p of [-0.22, 0.2]) s.box(p, 0, -0.012, p + 0.025, 0.12, 0.012, { mat: 'wood', color: 0x5a4028 }, 0.004);
    });
  });
}

/** A pot or a bucket of flowers. */
function pot(s: Shape, x: number, z: number, high: number, color: number): void {
  const r = s.rng;
  s.put([x, 0, z], SAME, 1, () => {
    s.lathe([[0.09, 0], [0.12, 0.3], [0.125, 0.3]], r.next() < 0.5 ? ZINC : { mat: 'paint', color: 0x7a4a36 }, { round: 14 });
    for (let i = 0; i < 11; i++) {
      const t = r.range(0, TAU), o = r.range(0.03, 0.19), y = high * r.range(0.5, 0.8);
      s.tube([[0, 0.26, 0], [Math.cos(t) * o * 0.5, y * 0.7, Math.sin(t) * o * 0.5], [Math.cos(t) * o, y, Math.sin(t) * o]], 0.004, { mat: 'leaf', color: 0x3d6a3a }, 4);
      s.ball([Math.cos(t) * o, y, Math.sin(t) * o], r.range(0.022, 0.045), { mat: 'leaf', color }, 7);
      if (i % 2) s.sprig([Math.cos(t) * o * 0.8, y * 0.62, Math.sin(t) * o * 0.8], [Math.cos(t), 0.6, Math.sin(t)], 0.16);
    }
  });
}

/** Somebody without a face, in a coat. */
function dummy(s: Shape, x: number, y: number, z: number, cloth: number, turn: number): void {
  s.put([x, y, z], [0, turn, 0], [0.92, 0.94, 0.42], () => {
    const skin: Paint = { mat: 'lacquer', color: 0xcfc6b8 };
    const wear: Paint = { mat: 'cloth', color: cloth };
    s.lathe([[0.17, 0.02], [0.17, 0.035], [0.012, 0.045], [0.012, 0.55]], ZINC, { round: 16 });
    s.lathe([[0.24, 0.5], [0.2, 0.75], [0.165, 1], [0.15, 1.12], [0.19, 1.3], [0.2, 1.42], [0.12, 1.5], [0.06, 1.53]], wear, { round: 20, ribs: 7, deep: 0.03 });
    s.lathe([[0.05, 1.5], [0.045, 1.58], [0.075, 1.64], [0.09, 1.72], [0.07, 1.81], [0.02, 1.84]], skin, { round: 16 });
    for (const k of [-1, 1]) s.tube([[k * 0.17, 1.42, 0], [k * 0.25, 1.2, 0.02], [k * 0.24, 0.92, 0.08]], (t) => 0.055 - t * 0.02, wear, 8);
  });
}

/** One thing behind a shop's glass, dark against the light: bottles in a bar, books, boxes. */
function goods(s: Shape, x: number, y: number, trade: Trade, a: number, b: number): void {
  const { group } = TRADES[trade];
  const z = 0.055;
  if (group === 'drinks' || group === 'food') {
    const h = 0.16 + a * 0.16;
    s.put([x, y, z], SAME, 1, () => s.lathe(a < 0.5 ? [[0.035, 0], [0.035, h * 0.6], [0.012, h * 0.78], [0.012, h]] : [[0.03, 0], [0.075, 0.05], [0.08, 0.065]], { mat: 'lacquer', color: [0x2c3a1c, 0x4a1c14, 0xb8b0a0, 0x1c2c3a][Math.floor(b * 4)] }, { round: 10 }));
  } else {
    const h = 0.1 + a * 0.32;
    s.box(x - 0.05 - b * 0.05, y, z - 0.02, x + 0.05 + b * 0.05, y + h, z + 0.03, { mat: group === 'style' || group === 'care' ? 'lacquer' : 'paint', color: [0x8e2a3c, 0xd8d4ca, 0x2d4a6c, 0xc9a24a, 0x3c4446][Math.floor(a * 5)] }, 0.008);
  }
}

/** A color with so much of its light. */
const dim = (c: number, k: number): number => ((Math.round(((c >> 16) & 255) * k) << 16) | (Math.round(((c >> 8) & 255) * k) << 8) | Math.round((c & 255) * k));

/** A shop that has closed for the night: its shutter, and the case of its sign. */
export function shuttered(s: Shape, shop: Shop, w: number): void {
  const k = shop.seed % 6, half = w / 2;
  s.box(-half + 0.1, 0.02, 0, half - 0.1, 2.5, 0.05, { mat: 'shutter', color: [0x6d7073, 0x4f5a5c, 0x75706a, 0x5a5550, 0x4a5a50, 0x6a4c44][k] }, 0.005);
  for (const x of [-half + 0.02, half - 0.1]) s.box(x, 0, 0, x + 0.08, 2.55, 0.12, STEEL, 0.01);
  s.box(-half, 2.5, 0, half, 2.6, 0.3, DARK, 0.03);
  s.box(-half + 0.1, 0.02, 0.05, half - 0.1, 0.1, 0.08, STEEL, 0.01);
  s.box(-0.12, 0.3, 0.05, 0.12, 0.36, 0.075, STEEL, 0.006);
  s.box(-half, 2.6, 0, half, 3.18, 0.14, DARK, 0.02);
}
