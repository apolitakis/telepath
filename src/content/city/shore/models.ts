import { dice } from '../../mile/tower.ts';
import type { Kit, V3 } from './kit.ts';

/** How high the water stands, as in render/water.ts. Streets lie at 0. */
export const SEA = -3.2;
const [WHITE, RED, DARK, RUST] = [0xcfd0cb, 0xa8281e, 0x1c1f22, 0x6a4636];
const range = (n: number): number[] => Array.from({ length: n }, (_, k) => k);

/** A railing around something round, with posts. */
function ringRail(m: Kit, r: number, y: number, many = 20): void {
  m.use('steel', 0x8d9498);
  const p = (k: number, h: number): V3 => { const a = (k / many) * Math.PI * 2; return [Math.cos(a) * r, y + h, Math.sin(a) * r]; };
  for (const k of range(many)) { m.beam(p(k, 0), p(k, 1.1), 0.06); for (const h of [0.55, 1.1]) m.beam(p(k, h), p(k + 1, h), 0.05); }
}
/** Blocks of concrete with four legs, as they lie before every harbor of Japan. */
export function tetrapods(m: Kit, from: V3, to: V3, many: number, wide: number, seed: number): void {
  const rnd = dice(seed);
  for (const k of range(many)) {
    const t = (k + rnd()) / many, up = rnd(), [dx, dz] = [to[0] - from[0], to[2] - from[2]], l = Math.hypot(dx, dz) || 1, off = (rnd() - 0.5) * wide;
    const at: V3 = [from[0] + dx * t - (dz / l) * off, SEA - 0.7 + up * 2.6 * (1 - Math.abs(off / wide) * 1.4), from[2] + dz * t + (dx / l) * off];
    m.use('concrete', [0x77776f, 0x66665f, 0x84847b][k % 3]).at(...at, rnd() * 360, () => {
      const lean = rnd() * 0.9 - 0.45;
      for (const q of range(3)) { const a = (q / 3) * Math.PI * 2; m.tube([0, 0, 0], [Math.cos(a) * 1.5, -0.55 + lean * Math.sin(a), Math.sin(a) * 1.5], 0.62, 7, 0.42); }
      m.tube([0, 0, 0], [lean * 0.5, 1.6, 0], 0.62, 7, 0.42);
    });
  }
}
/** A heap of rocks with a flat top that something stands on. */
function rocks(m: Kit, r: number, top: number, seed: number): void {
  const rnd = dice(seed), many = 15, wob = range(many).map(() => 0.82 + rnd() * 0.36);
  m.use('rock', 0x3d3d39).loft([[1.5, SEA - 3], [1.28, SEA + 0.1], [1.1, (SEA + top) / 2], [0.96, top - 0.2], [0.9, top]].map(([w, y], n) => range(many).map((k): V3 => { const a = (-k / many) * Math.PI * 2, q = r * w * (1 + (wob[(k + n) % many] - 1) * (n > 3 ? 0.3 : 1)); return [Math.cos(a) * q, y + (n > 0 && n < 3 ? (rnd() - 0.5) * 0.9 : 0), Math.sin(a) * q]; })));
  for (const k of range(16)) {
    const a = rnd() * Math.PI * 2, d = r * (1.12 + rnd() * 0.5), s = 0.9 + rnd() * 2.2;
    m.at(Math.cos(a) * d, SEA - 0.5, Math.sin(a) * d, rnd() * 360, () => m.loft([range(6).map((q): V3 => [Math.cos(-q * 1.047) * s, -1.2, Math.sin(-q * 1.047) * s * 0.8]), range(6).map((q): V3 => [Math.cos(-q * 1.047) * s * (0.55 + rnd() * 0.25) + 0.2, s * (0.5 + rnd() * 0.35), Math.sin(-q * 1.047) * s * 0.6])]));
    if (k % 5 === 0) m.use('rock', [0x35352f, 0x47473f, 0x3d3d39][k % 3]);
  }
}

/** How high the lamp of each kind of lighthouse is. */
export const LIGHTS = { banded: 41, stone: 33, frame: 46, old: 27, harbor: 19 } as const;
export type Light = keyof typeof LIGHTS;
/** A lighthouse on its rocks, with the keeper's house and a landing. Its beams turn in render/shore.ts. */
export function lighthouse(m: Kit, kind: Light, seed: number): void {
  const high = LIGHTS[kind], r = kind === 'harbor' ? 8 : 17, top = kind === 'harbor' ? 0.6 : 1.6;
  rocks(m, r, top, seed);
  m.solid(-r, SEA - 2, -r, r, top, r);
  m.use('concrete', 0x8b8a82).turned([[r * 0.72, top - 0.5], [r * 0.7, top + 0.5]], 28);
  m.solid(-r * 0.6, top, -r * 0.6, r * 0.6, top + 0.5, r * 0.6);
  const y = top + 0.5, neck = high - 2.6, foot = kind === 'harbor' ? 2 : kind === 'old' ? 4.4 : 4.1, thin = kind === 'harbor' ? 1.5 : kind === 'old' ? 2.8 : 2.35;
  const wide = (h: number): number => thin + (foot - thin) * (1 - (h - y) / (neck - y)) ** 1.7;
  if (kind === 'frame') {
    // Legs of steel around a stair in a tube.
    m.use('steel', 0xb9bcb8).turned([[1.25, y], [1.25, neck]], 14);
    const leg = (k: number, h: number): V3 => { const a = (k / 8) * Math.PI * 2 + 0.39, w = 6.4 - ((h - y) / (neck - y)) * 3.6; return [Math.cos(a) * w, h, Math.sin(a) * w]; };
    const steps = range(7).map((n) => y + ((neck - y) * n) / 6);
    for (const k of range(8)) {
      m.use('steel', RED).tube(leg(k, y), leg(k, neck), 0.24, 7, 0.16);
      for (const n of range(6)) {
        m.beam(leg(k, steps[n + 1]), leg(k + 1, steps[n + 1]), 0.2);
        m.use('steel', 0xa8aaa6).beam(leg(k, steps[n]), leg(k + 1, steps[n + 1]), 0.08).beam(leg(k + 1, steps[n]), leg(k, steps[n + 1]), 0.08).use('steel', RED);
      }
    }
  } else {
    const many = kind === 'stone' ? 8 : 28, bands = kind === 'banded' ? 5 : kind === 'harbor' ? 1 : 1;
    for (const b of range(bands)) {
      const [a, c] = [b / bands, (b + 1) / bands].map((t) => y + (neck - y) * t);
      m.use(kind === 'stone' || kind === 'old' ? 'concrete' : 'paint', kind === 'harbor' ? 0xb02a20 : kind === 'banded' && b % 2 ? RED : kind === 'old' ? 0xa79c86 : WHITE);
      m.turned(range(7).map((q) => { const h = a + ((c - a) * q) / 6; return [wide(h), h] as const; }), many, false);
    }
    // Windows up the stair, a light behind some of them, and a door.
    for (const n of range(Math.floor((neck - y) / 6))) {
      const h = y + 5 + n * 6, a = n * 1.9 + 0.5, w = wide(h + 0.6);
      if (h > neck - 3) continue;
      m.at(0, 0, 0, (a * 180) / Math.PI, () => { m.use('paint', 0x4a4a46).box(w - 0.3, h - 0.2, -0.55, w + 0.12, h + 1.6, 0.55); m.use(n % 2 ? 'paint' : 'lamp', n % 2 ? 0x101418 : 0xffc98a).box(w, h, -0.36, w + 0.16, h + 1.4, 0.36); });
    }
  }
  m.solid(-thin - 0.4, y, -thin - 0.4, thin + 0.4, high + 4, thin + 0.4);
  m.use('paint', 0x5a2018).box(foot - 0.5, y, -0.6, foot + 0.15, y + 2.3, 0.6);
  m.use('lamp', 0xffd9a8).box(foot + 0.05, y + 2.6, -0.14, foot + 0.35, y + 2.85, 0.14).glow([foot + 0.6, y + 2.6, 0], 0xffcf96, 1.6);
  // The gallery, the lantern with its lens, and the roof.
  const g = thin + (kind === 'harbor' ? 0.5 : 1.25), lamp = kind === 'harbor' ? 1.05 : 1.75;
  m.use('concrete', 0x94948c).turned([[thin, neck - 0.9], [g, neck - 0.1], [g, neck + 0.14]], 28);
  ringRail(m, g - 0.1, neck + 0.14, kind === 'harbor' ? 12 : 22);
  m.use('paint', kind === 'harbor' ? RED : DARK).turned([[lamp + 0.12, neck + 0.1], [lamp + 0.12, neck + 1]], 20);
  m.use('steel', 0x2a2d30);
  for (const k of range(10)) { const a = (k / 10) * Math.PI * 2; m.beam([Math.cos(a) * lamp, neck + 1, Math.sin(a) * lamp], [Math.cos(a + 0.3) * lamp, high + 1.7, Math.sin(a + 0.3) * lamp], 0.09); }
  m.use('lamp', 0xfff0cc).turned([[0.25, high - 1.2], [0.7, high - 0.6], [0.86, high], [0.7, high + 0.6], [0.25, high + 1.2]], 14);
  m.use('paint', kind === 'stone' ? 0x2f5a50 : DARK).turned([[lamp + 0.35, high + 1.6], [lamp + 0.3, high + 1.85], [lamp * 0.72, high + 2.7], [0.3, high + 3.3], [0.3, high + 3.6], [0.06, high + 3.8], [0.05, high + 5.6]], 20);
  m.glow([0, high, 0], kind === 'harbor' ? 0xff4030 : 0xfff2d4, kind === 'harbor' ? 5 : 9, kind === 'harbor' ? 3 : 0);
  if (kind === 'harbor') return;
  // The keeper's house with a light on, a shed, the boat's landing and its crane.
  m.at(-r * 0.5, y, r * 0.16, 24, () => {
    m.use('paint', 0xb7b3a8).box(-4.2, 0, -2.8, 4.2, 3, 2.8).use('paint', 0x4a2a24);
    for (const s of [-1, 1]) m.quad(...((s > 0 ? [[-4.6, 2.8, 3.2], [4.6, 2.8, 3.2], [4.6, 4.9, 0], [-4.6, 4.9, 0]] : [[4.6, 2.8, -3.2], [-4.6, 2.8, -3.2], [-4.6, 4.9, 0], [4.6, 4.9, 0]]) as unknown as [V3, V3, V3, V3]));
    m.use('paint', 0xa9a59a);
    for (const s of [-1, 1]) m.lid(s > 0 ? [[4.2, 3, 2.8], [4.2, 3, -2.8], [4.2, 4.7, 0]] : [[-4.2, 3, -2.8], [-4.2, 3, 2.8], [-4.2, 4.7, 0]]);
    m.use('concrete', 0x6a4a3e).box(2, 3, -0.9, 2.9, 5.6, -0.1);
    for (const x of [-2.6, 1.2]) m.use('paint', 0x3a3a36).box(x - 0.1, 0.8, 2.78, x + 1.3, 2.2, 2.86).use('lamp', x < 0 ? 0xffc27a : 0x3c3a34).box(x, 0.9, 2.8, x + 1.2, 2.1, 2.9);
    m.use('paint', 0x3c5a50).box(-0.6, 0, 2.78, 0.4, 2.1, 2.9).solid(-4.2, 0, -2.8, 4.2, 4, 2.8).glow([-2, 1.5, 3.3], 0xffb870, 1.4);
  });
  m.at(0, 0, 0, seed * 77, () => {
    m.use('concrete', 0x6f6f68).box(r * 0.7, SEA - 2, -1.6, r + 15, -1.2, 1.6).solid(r * 0.7, SEA - 2, -1.6, r + 15, -1.2, 1.6);
    for (const k of range(6)) m.box(r * 0.72 + k * 0.5, -1.2, -1.4, r * 0.72 + k * 0.5 + 4 - k * 0.5, -1.2 + (k + 1) * 0.45, 1.4);
    for (const k of range(5)) m.use('steel', 0x2c2c2a).tube([r + 3 + k * 2.8, -1.2, 1.3], [r + 3 + k * 2.8, -0.6, 1.3], 0.16, 7);
    m.use('steel', 0xc08a1c).beam([r + 2, -1.2, -1], [r + 2, 2.6, -1], 0.3).beam([r + 2, 2.5, -1], [r + 5.4, 3.5, -1], 0.24).beam([r + 5.3, 3.4, -1], [r + 5.3, 0.4, -1], 0.04);
    m.use('lamp', 0xff3a20).box(r + 14.3, -1.2, -0.2, r + 14.7, 0.6, 0.2).glow([r + 14.5, 0.8, 0], 0xff3a20, 1.8, 2);
  });
  tetrapods(m, [-r * 1.3, 0, -r * 1.2], [r * 1.2, 0, -r * 1.35], 34, 9, seed + 4);
}

const BOXES = [0x7c2f26, 0x23506e, 0x8a5a24, 0x2f6150, 0x5c5f63, 0x8d8a80, 0x3b3f78, 0x6b2440, 0xa07a28, 0x2a6c7c];
/** One container, 12 meters long or 6, along x. */
export function container(m: Kit, x: number, y: number, z: number, color: number, long = 12.19): void {
  m.use('ribbed', color).box(x - long / 2, y, z - 1.22, x + long / 2, y + 2.59, z + 1.22);
}
/** A block of containers: so many along x and z, up to `high` of them on each other. */
export function stack(m: Kit, x: number, z: number, long: number, wide: number, high: number, seed: number): void {
  const rnd = dice(seed);
  for (const a of range(long)) for (const b of range(wide)) {
    const up = Math.max(0, Math.round(high * (0.35 + 0.75 * rnd()) - 0.3)), hue = Math.floor(rnd() * BOXES.length), [cx, cz] = [x + (a - (long - 1) / 2) * 12.7, z + (b - (wide - 1) / 2) * 2.75];
    for (const k of range(up)) {
      const color = BOXES[(rnd() < 0.55 ? hue : Math.floor(rnd() * 10)) % 10];
      if (rnd() < 0.2) { container(m, cx - 3.1, k * 2.62, cz, color, 5.95); container(m, cx + 3.1, k * 2.62, cz, BOXES[Math.floor(rnd() * 10)], 5.95); } else container(m, cx, k * 2.62, cz, color);
    }
    if (up) m.solid(cx - 6.1, 0, cz - 1.25, cx + 6.1, up * 2.62, cz + 1.25);
  }
}

/** A crane that lifts containers off a ship, at 1 to 1: the quay runs along z, and it reaches out over the water to the east. */
export function quayCrane(m: Kit, color: number): void {
  const [A, B] = [-15, 15], H = 42, out = 62, back = -34, W = 9;
  m.use('steel', color);
  for (const z of [-W, W]) {
    for (const x of [A, B]) m.beam([x, 1.6, z], [x, H, z], 1.5, 1.5);
    m.beam([A, 12, z], [B, 12, z], 1.3, 1.6).beam([A, H - 1, z], [B, H - 1, z], 1.4, 1.8).beam([A, 13, z], [B, H - 2, z], 0.8);
  }
  for (const x of [A, B]) {
    m.use('steel', color).beam([x, 3, -W], [x, 3, W], 1.4, 1.8).beam([x, H - 1, -W], [x, H - 1, W], 1.3, 1.6).beam([x, 13, -W], [x, H - 2, W], 0.5).beam([x, 13, W], [x, H - 2, -W], 0.5);
    for (const z of [-W, W]) for (const k of range(4)) { m.use('steel', DARK).tube([x - 0.5, 0.45, z - 3.3 + k * 2.2], [x + 0.5, 0.45, z - 3.3 + k * 2.2], 0.45, 10); if (k % 2) m.use('steel', color).box(x - 0.45, 0.8, z - 2.3 + (k - 1) * 2.2, x + 0.45, 1.9, z - 0.9 + (k - 1) * 2.2); }
  }
  // The two girders of the boom with a web between them, and the frame that holds it.
  for (const z of [-3.1, 3.1]) {
    m.use('steel', color).beam([back, H + 1.6, z], [out, H + 1.6, z], 1.1, 2.2);
    for (const k of range(24)) m.use('steel', 0x9a9c98).beam([back + k * 4, H + 2.8, z + Math.sign(z) * 0.9], [back + k * 4, H + 3.9, z + Math.sign(z) * 0.9], 0.06);
    m.beam([back, H + 3.9, z + Math.sign(z) * 0.9], [out, H + 3.9, z + Math.sign(z) * 0.9], 0.07);
  }
  for (const k of range(13)) m.use('steel', color).beam([back + k * 8, H + 1.6, -3.1], [back + k * 8, H + 1.6, 3.1], 0.5, 1);
  const peak = H + 27;
  for (const z of [-1, 1]) m.beam([B, H, z * 6], [B - 3, peak, z * 1.6], 1, 1.2).beam([A, H, z * 6], [B - 3, peak, z * 1.6], 0.6);
  m.beam([B - 3, peak, -2.4], [B - 3, peak, 2.4], 1, 1);
  for (const z of [-3.1, 3.1]) for (const x of [back + 2, 34, out - 5]) m.use('steel', 0x8a8c88).tube([B - 3, peak, z * 0.5], [x, H + 2.6, z], 0.14, 5);
  // The house of its winches, the stair, and floodlights under the boom.
  m.use('ribbed', 0xa9aca6).box(back + 3, H + 2.8, -4.4, back + 19, H + 9.4, 4.4).use('rooms', 0x777a76).box(back + 19, H + 4, -2, back + 19.2, H + 7, 2);
  for (const k of range(9)) { const [a, b] = [1.6 + k * 4.4, 1.6 + (k + 1) * 4.4], s = k % 2 ? 1 : -1; m.use('steel', 0x8d9094).beam([A - 1.6, a, W + s * 2.6], [A - 1.6, b, W - s * 2.6], 0.8, 0.14).box(A - 2.2, b - 0.1, W - s * 2.6 - 0.7, A - 0.9, b, W - s * 2.6 + 0.7); }
  for (const x of [-8, 6, 22, 38, 54]) for (const z of [-3.9, 3.9]) m.use('lamp', 0xffe2b4).box(x - 0.5, H + 0.1, z - 0.25, x + 0.5, H + 0.34, z + 0.25).glow([x, H - 0.1, z], 0xffdca6, 2.6);
  m.use('blink', 0xff2a14).box(B - 3.2, peak + 0.5, -0.2, B - 2.8, peak + 1, 0.2).glow([B - 3, peak + 1, 0], 0xff2a14, 4, 2).glow([out, H + 3, 0], 0xff2a14, 3, 2);
  for (const z of [-W, W]) for (const x of [A, B]) m.solid(x - 0.8, 0, z - 0.8, x + 0.8, H, z + 0.8);
  m.solid(back, H - 1, -4.5, out, H + 4, 4.5).solid(back + 3, H + 2.8, -4.4, back + 19, H + 9.4, 4.4).solid(B - 4, H, -3, B + 1, peak, 3);
}
/** What runs along the boom: a cab, ropes, and a container in the grip. */
export function trolley(m: Kit, color: number): void {
  m.use('steel', 0xb0872a).box(-3, 41.4, -2.9, 3, 42.4, 2.9).use('rooms', 0xa0a4a0).box(3.2, 38.3, -1.3, 5.6, 41.2, 1.3);
  for (const x of [-2, 2]) for (const z of [-1, 1]) m.use('steel', DARK).beam([x, 24, z], [x * 1.1, 41.5, z], 0.06);
  m.use('steel', 0xc59a20).box(-1.1, 23.4, -6, 1.1, 24, 6).use('ribbed', color).box(-1.22, 20.8, -6.09, 1.22, 23.4, 6.09).glow([0, 23.2, 0], 0xffe0a8, 1.6);
}
/** A crane on tires that walks over the stacks, along x. */
export function yardCrane(m: Kit): void {
  for (const x of [-5, 5]) {
    for (const z of [-13, 13]) { m.use('steel', 0xb5832a).beam([x, 1.2, z], [x * 0.7, 21, z], 0.9).use('steel', DARK).tube([x - 1.1, 0.8, z - 0.4], [x - 1.1, 0.8, z + 0.4], 0.8, 12).tube([x + 1.1, 0.8, z - 0.4], [x + 1.1, 0.8, z + 0.4], 0.8, 12).solid(x - 1, 0, z - 0.7, x + 1, 21, z + 0.7); }
    m.use('steel', 0xb5832a).beam([x * 0.7, 21, -15], [x * 0.7, 21, 15], 1, 1.7);
  }
  for (const z of [-13, 13]) m.use('steel', 0xb5832a).beam([-5, 2.4, z], [5, 2.4, z], 0.8, 1).beam([-3.5, 20, z], [3.5, 20, z], 0.7, 0.9);
  m.use('steel', 0x8a6a2a).box(-3.4, 21.6, -3, 3.4, 23, 1).use('rooms', 0x9aa09c).box(-1.2, 18, 1.2, 1.2, 20.6, 3.4).use('blink', 0xffa020).box(-0.2, 23, -0.2, 0.2, 23.5, 0.2).glow([0, 23.5, 0], 0xffa020, 2.2, 1.2).solid(-4, 20, -15, 4, 23, 15);
  for (const z of [-9, 9]) m.use('lamp', 0xffe2b4).box(-0.8, 19.9, z - 0.2, 0.8, 20.1, z + 0.2).glow([0, 19.8, z], 0xffdca6, 2.2);
}

/** A hull along z with its bow at -z: how long, wide, and how high its deck is over the water. */
function hull(m: Kit, long: number, wide: number, deck: number, color: number, low: number, blunt = 0.72): void {
  const at = (t: number, k: number): V3 => {
    // From the stern at 0 to the bow at 1, and around from one side of the deck under the keel to the other.
    const bow = Math.max(0, (t - blunt) / (1 - blunt)), side = (wide / 2) * (1 - bow ** 2.1) * (0.84 + 0.16 * Math.min(1, t * 9));
    const s = (k - 6) / 6, up = Math.abs(s) ** 0.55, lift = bow ** 2 * deck * 0.34, y = -3.4 + (deck + 3.4 + lift) * Math.max(0, (Math.abs(s) - 0.28) / 0.72);
    return [-Math.sign(s) * side * Math.min(1, up * (0.72 + 0.28 * Math.min(1, (y + 3.4) / 3.4)) + bow * 0), y, (0.5 - t) * long - (y / deck) * bow * deck * 0.5];
  };
  const rings = [0, 0.03, 0.12, 0.4, blunt, blunt + (1 - blunt) * 0.35, blunt + (1 - blunt) * 0.65, blunt + (1 - blunt) * 0.86, 0.998].map((t) => range(13).map((k) => at(t, k)));
  m.use('hull', color).loft(rings, true);
  m.use('steel', low);
  // The deck, a hand under the rail.
  for (const n of range(rings.length - 1)) { const [a, b] = [rings[n], rings[n + 1]]; m.quad([a[0][0], a[0][1] - 0.7, a[0][2]], [a[12][0], a[12][1] - 0.7, a[12][2]], [b[12][0], b[12][1] - 0.7, b[12][2]], [b[0][0], b[0][1] - 0.7, b[0][2]]); }
}
/** A ship with containers, 260 meters long. */
export function containerShip(m: Kit, color: number, seed: number, full = 1): void {
  const rnd = dice(seed), L = 262, W = 36;
  hull(m, L, W, 13, color, 0x5a2f28, 0.8);
  m.solid(-W / 2, -3, -L * 0.3, W / 2, 13, L / 2).solid(-W * 0.3, -3, -L * 0.45, W * 0.3, 14, -L * 0.3);
  for (const bay of range(15)) {
    const z = 88 - bay * 13.4 - (bay > 2 ? 21 : 0);
    if (z < -100) continue;
    m.use('steel', 0x77706a).box(-W / 2 + 0.6, 12.4, z + 6.3, W / 2 - 0.6, 21.5, z + 6.7);
    const high = Math.round((3 + rnd() * 4) * full * (z < -70 ? 0.6 : 1));
    for (const c of range(13)) {
      const x = (c - 6) * 2.56, up = Math.max(0, high - Math.floor(rnd() * 2.4));
      for (const k of range(up)) m.at(x, 12.6 + k * 2.6, z, 90, () => container(m, 0, 0, 0, BOXES[Math.floor(rnd() * 10)]));
    }
    if (high) m.solid(-W / 2 + 1, 12, z - 6.2, W / 2 - 1, 12.6 + high * 2.6, z + 6.2);
  }
  // The bridge with its wings, the funnel, and lamps along the sides.
  m.at(0, 12.4, 53, 0, () => {
    m.use('rooms', 0xb4b6b0).box(-13, 0, -5, 13, 27, 5).use('paint', 0xb9bab4).box(-18, 27, -4, 18, 27.5, 4.4).use('glass', 0x9fb2b6).box(-17.4, 27.5, -3.8, 17.4, 30, 3).use('paint', 0xb9bab4).box(-17.8, 30, -4.2, 17.8, 30.5, 3.6);
    m.use('paint', color).box(-4.5, 27, 6, 4.5, 37, 13).use('paint', DARK).box(-3.6, 37, 7, 3.6, 38.6, 12).use('steel', WHITE).beam([0, 30.5, 0], [0, 42, 0], 0.5).beam([-3, 37, 0], [3, 37, 0], 0.25).box(-2.2, 39.4, -0.3, 2.2, 39.9, 0.3);
    m.solid(-13, 0, -5, 13, 30, 5).solid(-4.5, 0, 6, 4.5, 38, 13).glow([0, 42.4, 0], 0xffffff, 3.6).glow([-18, 29, 0], 0xff2a14, 3).glow([18, 29, 0], 0x2aff6a, 3);
    for (const x of [-11, 11]) m.glow([x, 26, -5.6], 0xffe0b0, 2.4);
  });
  m.use('steel', WHITE).beam([0, 15, -L * 0.44], [0, 27, -L * 0.44], 0.5).glow([0, 27.5, -L * 0.44], 0xffffff, 3.4);
  for (const k of range(9)) for (const s of [-1, 1]) m.glow([s * (W / 2 - 0.4), 14.4, 100 - k * 23], 0xffd6a0, 1.5);
}
/** A tug: all engine, with tires around it. */
export function tug(m: Kit, color: number): void {
  hull(m, 28, 9.4, 2.6, color, 0x3c3a36, 0.55);
  m.use('steel', DARK);
  for (const k of range(9)) for (const s of [-1, 1]) m.tube([s * 4.65, 1.6, 11 - k * 2.3], [s * 5.05, 1.6, 11 - k * 2.3], 0.62, 9);
  m.use('rooms', 0xb5b2a6).box(-3, 2, -5.5, 3, 5, 4).use('glass', 0x9fb0b4).box(-2.3, 5, -4.6, 2.3, 7.2, 0.4).use('paint', color).box(-2.6, 7.2, -5, 2.6, 7.5, 0.8).box(-2.4, 5, 1.6, -1, 8.4, 3.4).box(1, 5, 1.6, 2.4, 8.4, 3.4);
  m.use('steel', WHITE).beam([0, 7.5, -1], [0, 12.6, -1], 0.2).glow([0, 12.6, -1], 0xffffff, 2.2).glow([0, 11, -1], 0xffffff, 1.6).glow([-2.7, 7, -4], 0xff2a14, 1.6).glow([2.7, 7, -4], 0x2aff6a, 1.6).glow([0, 5, 4.4], 0xffd6a0, 2);
}
/** A ferry for people, long and full of light. */
export function ferry(m: Kit): void {
  hull(m, 38, 9, 2.1, 0xc9cbc6, 0x40444a, 0.7);
  m.use('glass', 0xd8c8a2).box(-3.9, 1.4, -9, 3.9, 4, 15).use('paint', 0x1d5a66).box(-4.1, 4, -10, 4.1, 4.3, 15.6).use('glass', 0xa8bcc0).box(-2.8, 4.3, -8.6, 2.8, 6.6, -3).use('paint', 0xc9cbc6).box(-3, 6.6, -9.2, 3, 6.9, -2.6);
  ringRail(m, 3.6, 4.3, 14);
  for (const k of range(7)) for (const s of [-1, 1]) m.use('lamp', 0xffcf96).box(s * 4 - 0.06, 3.5, -7 + k * 3.4, s * 4 + 0.06, 3.7, -6 + k * 3.4);
  m.glow([0, 2.8, 4], 0xffcf96, 3).glow([0, 8.6, -6], 0xffffff, 2).glow([-3.2, 6, -6], 0xff2a14, 1.4).glow([3.2, 6, -6], 0x2aff6a, 1.4);
}
/** A boat that somebody lives on, with paper lanterns under its roof. It lies along z. */
export function houseboat(m: Kit, seed: number): void {
  const rnd = dice(seed), long = 13 + rnd() * 6, wood = [0x5a3c28, 0x3f4a44, 0x4c3a44, 0x3c4450][seed % 4];
  hull(m, long, 3.9, 1.1, wood, 0x6a5238, 0.74);
  const [a, b] = [-long * 0.24, long * 0.4];
  m.use('paint', [0x7a5a3c, 0x6c6a5e, 0x5a4a3a][seed % 3]).box(-1.5, 0.5, a, 1.5, 2.9, b).solid(-1.9, -0.6, -long * 0.42, 1.9, 2.9, long / 2);
  m.use('ribbed', [0x3c2a24, 0x2c3434, 0x443a30][seed % 3]).loft([a - 0.5, b + 0.4].map((z) => [[-1.9, 2.8, z], [1.9, 2.8, z], [1.3, 3.3, z], [0, 3.55, z], [-1.3, 3.3, z]] as V3[]).toReversed());
  for (const k of range(Math.floor((b - a) / 2.1))) for (const s of [-1, 1]) { const z = a + 0.8 + k * 2.1, on = rnd() < 0.6; m.use(on ? 'lamp' : 'paint', on ? 0xffb765 : 0x14181a).box(s * 1.5 - 0.04, 1.3, z, s * 1.5 + 0.04, 2.2, z + 1.1); if (k % 2 === 0) { m.use('lamp', seed % 3 ? 0xff5a2c : 0xffc27a).turned([[0.1, 2.2], [0.2, 2.36], [0.1, 2.52]], 8, true, s * 1.78, z); m.glow([s * 1.8, 2.36, z], 0xff8a4a, 0.9); } }
  if (rnd() < 0.6) m.use('steel', DARK).tube([0.8, 3.3, b - 1.4], [0.8, 4.6, b - 1.4], 0.11, 7);
  for (const k of range(3)) m.use('paint', [0x2f5a34, 0x3c6a3a, 0x8a4a2a][k]).turned([[0.22, 3.4], [0.34, 3.8], [0.1, 4.2]], 7, true, -0.5 + k * 0.5, a + 1 + k * 1.2);
}
/** A flat barge, empty or with a heap of sand or scrap on it. */
export function barge(m: Kit, seed: number): void {
  m.use('hull', RUST).box(-4.6, -2.2, -19, 4.6, 1.3, 19).solid(-4.6, -2, -19, 4.6, 1.3, 19);
  const c = [0x6a5f4c, 0x4a4440, 0x3c3c3a][seed % 3], rnd = dice(seed);
  for (const k of range(3)) m.use('rock', c).at(0, 1.1, -11 + k * 11, 0, () => m.turned([[4.1, 0], [2.9, 1.3 + rnd()], [0.6, 2.4 + rnd() * 1.4]], 11));
  for (const z of [-18.4, 18.4]) m.use('steel', DARK).tube([-3, 1.3, z], [-3, 1.9, z], 0.2, 7).tube([3, 1.3, z], [3, 1.9, z], 0.2, 7);
  m.use('lamp', 0xffb050).box(-0.15, 1.3, -18.6, 0.15, 2.6, -18.3).glow([0, 2.8, -18.4], 0xffb050, 1.4);
}
/** A buoy that rocks and blinks. */
export function buoy(m: Kit, color: number): void {
  m.use('hull', color).turned([[0.9, -0.9], [1.5, -0.2], [1.5, 0.5], [0.9, 0.7]], 14).use('steel', color);
  for (const k of range(4)) { const a = (k / 4) * Math.PI * 2; m.beam([Math.cos(a) * 0.9, 0.6, Math.sin(a) * 0.9], [Math.cos(a) * 0.3, 3.4, Math.sin(a) * 0.3], 0.09); }
  m.turned([[0.42, 3.3], [0.42, 3.5]], 10).use('blink', color).turned([[0.16, 3.5], [0.18, 3.8], [0.06, 3.95]], 8);
}

/** A plane for 180 people, 38 meters long, with its nose at -z and its wheels on the ground at 0. Its tail takes the color of its airline. */
export function airliner(m: Kit, wheels = true): void {
  const R = 1.98, Y = 3.5, body: readonly (readonly [z: number, r: number, y: number])[] = [[-19, 0.12, -0.5], [-18.6, 0.62, -0.42], [-17.7, 1.16, -0.27], [-16.2, 1.68, -0.1], [-14, R, 0], [8, R, 0], [11.5, 1.72, 0.24], [15, 1.14, 0.72], [18, 0.5, 1.14], [19.2, 0.16, 1.3]];
  m.use('paint', 0xc6c8c6).loft(body.map(([z, r, y]) => range(18).map((k): V3 => { const a = (k / 18) * Math.PI * 2; return [Math.cos(a) * r, Y + y + Math.sin(a) * r, z]; })).toReversed());
  // Windows with the cabin's light behind them, the cockpit, doors.
  for (const s of [-1, 1]) {
    for (const k of range(38)) if (k % 13 !== 6) m.use('lamp', 0xffe3b8).box(s * 1.97 - 0.02, Y + 0.34, -13.1 + k * 0.66, s * 1.97 + 0.03 * s + 0.02, Y + 0.7, -12.84 + k * 0.66);
    for (const z of [-14.2, -4.5, 11]) m.use('paint', 0x8e9290).box(s * (z > 8 ? 1.76 : 1.99) - 0.03, Y - 0.7, z, s * (z > 8 ? 1.76 : 1.99) + 0.03, Y + 1.1, z + 0.9);
    m.use('paint', 0x12181c).quad(...((s > 0 ? [[1.3, Y + 0.42, -16.9], [0.08, Y + 0.3, -17.9], [0.08, Y + 0.95, -17.1], [1.25, Y + 0.98, -16.1]] : [[-0.08, Y + 0.3, -17.9], [-1.3, Y + 0.42, -16.9], [-1.25, Y + 0.98, -16.1], [-0.08, Y + 0.95, -17.1]]).map(([x, y, z]) => [x * 1.02, y + 0.06, z - 0.06]) as unknown as [V3, V3, V3, V3]));
    /** A wing or a fin: root and tip, each with where it begins, how long it is from front to back, and how thick. */
    const wing = (root: V3, tip: V3, deep: readonly [number, number], thick: number): void => {
      const foil = ([x, y, z]: V3, c: number, t: number): V3[] => [[0, 0], [0.12, 0.5], [0.4, 0.62], [1, 0.04], [0.4, -0.38], [0.12, -0.36]].map(([u, v]) => [x, y + v * t, z + u * c]);
      const rings = [foil(root, deep[0], thick), foil(tip, deep[1], thick * 0.35)];
      m.loft(s > 0 ? rings.toReversed() : rings);
    };
    m.use('paint', 0xa7abab);
    wing([s * 1.4, Y - 1.15, -5.2], [s * 6.2, Y - 0.72, -1.5], [7.4, 4.6], 0.9);
    wing([s * 6.2, Y - 0.72, -1.5], [s * 17.4, Y + 0.42, 5], [4.6, 1.5], 0.56);
    wing([s * 0.7, Y + 1, 14.2], [s * 6.3, Y + 1.5, 17.6], [3.9, 1.4], 0.34);
    m.use('tint', 0xffffff).beam([s * 17.4, Y + 0.42, 5.9], [s * 18, Y + 2.5, 7.6], 0.12, 1.2);
    // An engine under each wing, with its fan.
    m.at(s * 5.75, Y - 1.72, -2.3, 0, () => {
      const ring = (z: number, r: number): V3[] => range(16).map((k): V3 => { const a = (k / 16) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r, z]; });
      m.use('tint', 0xffffff).loft([[2.2, 0.72], [1, 1.06], [-1.2, 1.14], [-2.2, 1.02]].map(([z, r]) => ring(z, r)), false).use('steel', 0x8a8e90).loft([ring(-2.2, 1.02), ring(-2.26, 0.92), ring(-1.7, 0.86)], false).use('paint', 0x15181a).lid(ring(-1.7, 0.88).toReversed()).use('steel', 0x6a5a4c).loft([[3.1, 0.24], [1.9, 0.6]].map(([z, r]) => ring(z, r)));
      m.use('paint', 0xa7abab).box(-0.16, 0.7, -0.6, 0.16, 1.7, 2.6);
    });
    m.glow([s * 18, Y + 1.4, 6.6], s > 0 ? 0x2aff6a : 0xff2a14, 2);
  }
  m.use('tint', 0xffffff).loft([[[-0.2, Y + 1.5, 15.6], [0.2, Y + 1.5, 15.6], [0.06, Y + 1.4, 19], [-0.06, Y + 1.4, 19]], [[-0.07, Y + 8, 18.6], [0.07, Y + 8, 18.6], [0.03, Y + 8, 20.6], [-0.03, Y + 8, 20.6]]].map((r) => r.toReversed()) as unknown as V3[][]);
  m.quad([0.14, Y + 1.6, 15.7], [0.14, Y + 1.6, 11.8], [0.08, Y + 2.9, 16.3], [0.08, Y + 2.9, 16.4]).quad([-0.14, Y + 1.6, 11.8], [-0.14, Y + 1.6, 15.7], [-0.08, Y + 2.9, 16.4], [-0.08, Y + 2.9, 16.3]);
  if (wheels) for (const [x, z, r] of [[-3.8, 1.6, 0.58], [3.8, 1.6, 0.58], [0, -13.4, 0.4]]) {
    m.use('steel', 0x8a8e90).beam([x, r, z], [x, 2, z], 0.2).use('paint', 0x141414);
    for (const s of [-0.42, 0.42]) m.tube([x + s - 0.18, r, z], [x + s + 0.18, r, z], r, 10);
  }
  m.glow([0, Y + 2.1, -2], 0xff3a20, 2.6, 1.1).glow([0, Y + 1.3, 19.4], 0xffffff, 1.6);
}
/** The bridge that people walk through from the building to a plane's door, along -z from the wall at 0. */
export function jetway(m: Kit, long: number): void {
  m.use('rooms', 0x8d9294).box(-1.7, 3.2, -long, 1.7, 6, 0).use('steel', 0x6a7074).tube([0, 0, -long * 0.72], [0, 3.2, -long * 0.72], 0.5, 10).box(-2.2, 0.2, -long * 0.72 - 0.6, 2.2, 1.2, -long * 0.72 + 0.6);
  m.use('ribbed', 0x3a4046).box(-2.3, 2.9, -long - 3, 2.3, 6.4, -long).glow([0, 2.7, -long], 0xffe0b0, 1.8).solid(-1.8, 3, -long, 1.8, 6, 0);
}

/** A big wheel, 110 meters across, without its feet and cabins, turning around z at 0. */
export const WHEEL = { r: 55, cabins: 32 } as const;
export function wheelRim(m: Kit): void {
  const many = 64, p = (k: number, r: number, z: number): V3 => { const a = (k / many) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r, z]; };
  for (const z of [-2.6, 2.6]) for (const k of range(many)) {
    m.use('steel', 0xb6bab8).beam(p(k, WHEEL.r, z), p(k + 1, WHEEL.r, z), 0.34).beam(p(k, WHEEL.r - 3.4, z * 0.7), p(k + 1, WHEEL.r - 3.4, z * 0.7), 0.26).beam(p(k, WHEEL.r - 3.4, z * 0.7), p(k + (k % 2 ? 1 : -1), WHEEL.r, z), 0.14);
    if (k % 2 === 0) { m.beam(p(k, WHEEL.r, -2.6), p(k, WHEEL.r, 2.6), 0.2); m.use('steel', 0x8a8e90).beam(p(k, 2.4, z * 1.5), p(k, WHEEL.r - 3.4, z * 0.7), 0.07); }
    // Tubes of light around the rim and out along every fourth spoke.
    m.use('lamp', k % 16 < 8 ? 0xff3a8c : 0x2ac8ff).beam(p(k + 0.06, WHEEL.r - 1.7, z * 1.02), p(k + 0.94, WHEEL.r - 1.7, z * 1.02), 0.2);
    if (k % 4 === 0) m.beam(p(k, 8, z * 1.3), p(k, 30, z), 0.16);
  }
  m.use('steel', 0xa0a4a4).tube([0, 0, -6.5], [0, 0, 6.5], 2.1, 18);
}
export function wheelCabin(m: Kit): void {
  m.use('steel', 0x8a8e90).beam([0, 0, -1.6], [0, 0, 1.6], 0.16).beam([0, 0, 0], [0, -0.7, 0], 0.2);
  m.use('glass', 0xffdcae).box(-1.25, -2.9, -1.35, 1.25, -1, 1.35).use('tint', 0xffffff).box(-1.35, -1, -1.45, 1.35, -0.7, 1.45).box(-1.35, -3.3, -1.45, 1.35, -2.9, 1.45);
}
/** What the wheel stands on: two feet of four legs, a pier with planks, and a ticket house. */
export function wheelFeet(m: Kit, y: number): void {
  for (const s of [-1, 1]) for (const x of [-26, 26]) m.use('steel', 0xc2c5c2).tube([x, 0, s * 15], [Math.sign(x) * 1.2, y, s * 6], 1.1, 12, 0.7).solid(x - 1.3, 0, s * 15 - 1.3, x + 1.3, 8, s * 15 + 1.3).solid(x * 0.6 - 2, 8, s * 11 - 2, x * 0.6 + 2, y * 0.5, s * 11 + 2);
  m.use('steel', 0xa0a4a4).beam([-26, 1, -15], [-26, 1, 15], 0.8).beam([26, 1, -15], [26, 1, 15], 0.8);
  m.use('concrete', 0x5c5046).box(-40, -0.9, -24, 40, 0, 40).solid(-40, -1.6, -24, 40, 0, 40);
  for (const a of range(9)) for (const b of range(6)) m.use('concrete', 0x55554f).tube([-38 + a * 9.5, SEA - 2, -21 + b * 11.6], [-38 + a * 9.5, -0.9, -21 + b * 11.6], 0.5, 8);
  m.use('glass', 0xffd0a0).box(-5, 0, 20, 5, 3.6, 26).use('tint', 0xc02a70).box(-6, 3.6, 19, 6, 4.3, 27).solid(-5, 0, 20, 5, 4.3, 26).glow([0, 3, 18.6], 0xff5aa0, 3);
  m.use('steel', 0x8d9498);
  for (const [a, b] of [[[-40, -24], [40, -24]], [[-40, -24], [-40, 40]], [[40, -24], [40, 40]]]) { const many = 24, p = (k: number, h: number): V3 => [a[0] + ((b[0] - a[0]) * k) / many, h, a[1] + ((b[1] - a[1]) * k) / many]; for (const k of range(many)) { m.beam(p(k, 0), p(k, 1.1), 0.07); m.beam(p(k, 1.1), p(k + 1, 1.1), 0.06).beam(p(k, 0.55), p(k + 1, 0.55), 0.04); } }
}

/** A windmill out at sea, without its blades. They turn around z at the height of `HUB`. */
export const HUB = 96;
export function windmill(m: Kit): void {
  m.use('paint', 0xc0902a).turned([[3.1, SEA - 4], [3.1, 6], [4.4, 6.1], [4.4, 6.5]], 20).use('paint', 0xbfc3c3).turned([[2.7, 6.5], [1.6, HUB - 1.6]], 22).loft([-4.5, 7.5].map((z) => [[-1.9, HUB - 1.9, z], [1.9, HUB - 1.9, z], [1.9, HUB + 1.9, z], [-1.9, HUB + 1.9, z]] as V3[]).toReversed());
  ringRail(m, 4.3, 6.5, 14);
  m.solid(-3, SEA - 3, -3, 3, HUB + 2, 3).use('blink', 0xff2a14).box(-0.3, HUB + 1.9, 4, 0.3, HUB + 2.6, 4.6).glow([0, HUB + 2.6, 4.3], 0xff2a14, 5, 2.4);
}
export function blades(m: Kit): void {
  m.use('paint', 0xbfc3c3).loft([[0.2, -2.6], [1.3, -1.6], [1.7, 0]].map(([r, z]) => range(12).map((k): V3 => [Math.cos((k / 12) * Math.PI * 2) * r, Math.sin((k / 12) * Math.PI * 2) * r, z])).toReversed());
  for (const n of range(3)) {
    const a = (n / 3) * Math.PI * 2, [s, c] = [Math.sin(a), Math.cos(a)], at = (x: number, y: number, z: number): V3 => [x * c - y * s, x * s + y * c, z];
    m.loft([[1.2, 1.1, 0.9], [9, 3.1, 0.6], [26, 2, 0.34], [44, 1, 0.14], [50, 0.2, 0.05]].map(([y, w, t]) => [[-w * 0.3, -t], [w * 0.7, 0], [-w * 0.3, t]].map(([x, z]) => at(x, y, z - 0.8))));
  }
}
/** A red gate that stands in the sea, 24 meters high. One goes through it along x. */
export function seaGate(m: Kit): void {
  m.use('paint', 0xb52a18);
  for (const z of [-9, 9]) {
    m.turned([[1.5, SEA - 3], [1.35, 6], [1.15, 17.4]], 18, true, 0, z).solid(-1.3, SEA - 2, z - 1.3, 1.3, 18, z + 1.3);
    for (const x of [-5.4, 5.4]) m.turned([[0.72, SEA - 3], [0.62, 9.6]], 12, true, x, z).solid(x - 0.6, SEA - 2, z - 0.6, x + 0.6, 9.6, z + 0.6);
    for (const h of [2.4, 7.6]) m.box(-6.6, h, z - 0.3, 6.6, h + 1, z + 0.3);
  }
  m.box(-0.5, 12.6, -12, 0.5, 14, 12).box(-0.9, 17.2, -12.6, 0.9, 18.5, 12.6).box(-0.35, 14, -0.9, 0.35, 17.2, 0.9);
  // The roof along its top, with ends that bend up.
  const roof = (w: number, y: number): V3[][] => range(13).map((k) => { const z = -15 + k * 2.5, up = y + Math.abs(z / 15) ** 3 * 1.7; return [[-w, up, z], [w, up, z], [0.3, up + w * 0.55, z], [-0.3, up + w * 0.55, z]] as V3[]; });
  m.use('paint', 0x23282a).loft(roof(1.9, 18.5).toReversed());
  m.solid(-1.6, 17, -14.5, 1.6, 21, 14.5).solid(-0.6, 12.5, -12, 0.6, 14, 12);
  for (const z of [-7, 7]) for (const x of [-4, 4]) m.use('lamp', 0xffa860).box(x - 0.4, SEA + 0.1, z - 0.4, x + 0.4, SEA + 0.5, z + 0.4).glow([x, SEA + 0.6, z], 0xff8a4a, 2.4);
}
