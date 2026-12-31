import { WEAR, worn } from './night.ts';
import type { Skin } from './shape.ts';

/** sRGB hex, as painted. The baker and the game read the same colors, so what bounces is what is seen. */
export interface Look {
  id: string;
  name: string;
  skins: Record<Skin, number>;
  /** Where the sun stands: degrees around from north toward east, and up. */
  sun: { around: number; up: number; color: number; power: number };
  /** Straight up, at the horizon, and near the sun. */
  sky: { top: number; rim: number; glow: number; power: number };
  sea: { near: number; far: number };
  haze: number;
  /** How bright ceiling panels are. */
  lamps: number;
  /** Mirrors that throw sun somewhere it can't reach: from, to, how wide the spot is there, and its strength. Only baked, so nothing that moves casts a shadow in it. */
  mirrors?: readonly { from: readonly [number, number, number]; to: readonly [number, number, number]; wide: number; power: number }[];
  /** How bright a place should look once the eyes are used to it. Strong paint needs less, or it bleaches. */
  eyes: number;
  /** Which set of surfaces the block wears: 0 bare, 1 seaside plaster, 2 wet concrete, 3 paper and lacquer, 4 the night city's photographs. */
  style: 0 | 1 | 2 | 3 | 4;
  /** How fast far things sink into the haze, a meter. */
  thick?: number;
  /** What the eye does to the picture: dark parts and light parts lean to these colors. */
  grade?: { dark: readonly [number, number, number]; light: readonly [number, number, number]; saturation: number; glow: number; film: number };
  /** Small lights with no panel, like a lantern in a dark corner. Only baked. */
  glows?: readonly { at: readonly [number, number, number]; color: number; power: number }[];
  /** More colors for those surfaces: the second, the third, and the metal. */
  extra: readonly [number, number, number];
  /** Bushes and trees: their other color, how many leaves against the plain block, and how large. */
  leaves: { second: number; thick: number; size: number; strip?: boolean };
}

const plain = (value: number): Record<Skin, number> => ({
  paving: value, road: value - 0x101010, plaster: 0xc9c9c6, plaster2: 0xbdbdbd, plaster3: 0xb0b0ae, trim: 0xdededb, tile: 0xb8b8b8, floor: 0xb0b0ae, wood: 0xa2a2a0,
  counter: 0x8f8f8d, metal: 0x9c9c9e, pipe: 0x8a8a8c, roof: 0xbcbcba, glass: 0xd5e2e4, cloth: 0xe4e4e2, cloth2: 0xa9a9a7, crate: 0x989896, planter: 0xadadab,
  leaf: 0xc9cdc6, sign: 0xf4f4f2, screen: 0xf4f4f2, prize: 0xff7a3c, lamp: 0xfff0d6,
});

/** Linear light to sRGB hex. */
function hex(c: readonly number[]): number {
  const [r, g, b] = c.map((v) => Math.round(255 * Math.min(1, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)));
  return (r << 16) | (g << 8) | b;
}

export const LOOKS: readonly Look[] = [
  {
    id: 'night', name: 'Night',
    skins: { ...Object.fromEntries(Object.entries(WEAR).map(([k, w]) => [k, hex(worn(w))])) as Record<Skin, number>, glass: 0x8fa3ad, prize: 0xff8a3c, lamp: 0xffffff, leaf: 0x1c2a1e },
    // Not a sun but the glow of the towers across the canal, from high in the south.
    sun: { around: 158, up: 52, color: 0x9db4e6, power: 0.085 },
    sky: { top: 0x22242b, rim: 0x4f4846, glow: 0x000000, power: 1 },
    sea: { near: 0x05080a, far: 0x14181e }, haze: 0x453f3d, lamps: 24, eyes: 0.3, thick: 0.0028,
    grade: { dark: [0.94, 1, 1.07], light: [1.02, 1, 0.98], saturation: 1.05, glow: 1.5, film: 1.9 },
    style: 4, extra: [0xffffff, 0xffffff, 0xffffff], leaves: { second: 0x2c3d2a, thick: 1.1, size: 1 },
  },
  {
    id: 'gray', name: 'Gray boxes', skins: plain(0xa9a9a6),
    sun: { around: 222, up: 38, color: 0xfff1dc, power: 2.3 },
    sky: { top: 0x6fb6e8, rim: 0xe9eef0, glow: 0xfff3dd, power: 0.85 },
    sea: { near: 0x2f8fa6, far: 0xa8d6de }, haze: 0xdfe9ee, lamps: 17, eyes: 0.62,
    style: 0, extra: [0xffffff, 0xffffff, 0xffffff], leaves: { second: 0xc9cdc6, thick: 1, size: 1 },
  },
  {
    id: 'coral', name: 'Coral exchange',
    skins: {
      paving: 0xe2ab8a, road: 0xb8785e, plaster: 0xd65a3e, plaster2: 0xe58462, plaster3: 0xc8452f, trim: 0xf0dcc4, tile: 0x0f929c, floor: 0xe0ac8c, wood: 0x7c4329,
      counter: 0x0c7280, metal: 0xc08a34, pipe: 0xbd7f30, roof: 0xb84a33, glass: 0x6fcfd0, cloth: 0x0a8d9c, cloth2: 0xd8492f, crate: 0x6f3f29, planter: 0x0c8390,
      leaf: 0x1f7a5e, sign: 0xf2dfc8, screen: 0xf2dfc8, prize: 0xffc14a, lamp: 0xffe2b8,
    },
    sun: { around: 211, up: 29, color: 0xffd6a2, power: 1.85 },
    sky: { top: 0x1f7cc0, rim: 0xbfe2e6, glow: 0xffc48c, power: 0.62 },
    sea: { near: 0x087f8c, far: 0x86cfd2 }, haze: 0xd9dfe0, lamps: 13, eyes: 0.42,
    style: 1, extra: [0xd9684a, 0x1c8d98, 0xc98d2c], leaves: { second: 0x4aa07c, thick: 1.3, size: 1 },
  },
  {
    id: 'hothouse', name: 'Hothouse',
    skins: {
      paving: 0xb9b9b0, road: 0x989a94, plaster: 0xc6c8c2, plaster2: 0xd2d2ca, plaster3: 0xbabdb8, trim: 0xd8d8d0, tile: 0x1f9c86, floor: 0xb9ab93, wood: 0xb07a3c,
      counter: 0x8d5a2e, metal: 0x9fb0a8, pipe: 0x16937c, roof: 0xb4ae9f, glass: 0xa9e0cf, cloth: 0xee9a08, cloth2: 0xf0b428, crate: 0xa87436, planter: 0xcfc9ba,
      leaf: 0xb01467, sign: 0xf2e6c4, screen: 0xf2e6c4, prize: 0xffc14a, lamp: 0xfff0cc,
    },
    sun: { around: 148, up: 48, color: 0xfff6e4, power: 2 },
    sky: { top: 0x0a86c0, rim: 0xcfeef0, glow: 0xffeec8, power: 0.7 },
    sea: { near: 0x12836f, far: 0x9ed8c0 }, haze: 0xd3e6e2, lamps: 13, eyes: 0.44,
    style: 2, extra: [0x5f7d2c, 0xa03a68, 0xb9c2bd], leaves: { second: 0xe04488, thick: 1.5, size: 1.25 },
  },
  {
    id: 'festival', name: 'Festival of the dead net',
    skins: {
      paving: 0x1d459e, road: 0xc9a98a, plaster: 0xbf2c17, plaster2: 0xe2cfac, plaster3: 0x1c3f9a, trim: 0xe9dabb, tile: 0xc9381f, floor: 0xb98a55, wood: 0x8a2417,
      counter: 0xcdbfa2, metal: 0xc4b696, pipe: 0xc62d16, roof: 0x8f6a52, glass: 0xbfd8e0, cloth: 0xc62d16, cloth2: 0x17399a, crate: 0xcdbd9b, planter: 0xb92a17,
      leaf: 0xf0e4cc, sign: 0xecdcbc, screen: 0x24506a, prize: 0xffc14a, lamp: 0xffe6bc,
    },
    sun: { around: 128, up: 36, color: 0xffe8c4, power: 2 },
    sky: { top: 0x0f50cc, rim: 0xdfe6e6, glow: 0xffe2b0, power: 0.62 },
    sea: { near: 0x123f8f, far: 0x8fb4dc }, haze: 0xd9dde4, lamps: 24, eyes: 0.42,
    // The gold dish in the locked room.
    mirrors: [{ from: [7.3, 6.4, -14.75], to: [10.2, 5.2, -12.6], wide: 0.95, power: 1.6 }],
    // Lanterns under the stairs, and behind the archive's door. The dress hangs them at the same places.
    glows: [{ at: [4.7, 2.15, -21], color: 0xffcf94, power: 2.4 }, { at: [4.7, 2.75, -18.7], color: 0xffcf94, power: 2.6 }, { at: [12.3, 3.55, -17.1], color: 0xffcf94, power: 1.8 }],
    style: 3, extra: [0x2f66c9, 0xc62d16, 0xe0a83a], leaves: { second: 0xd13a1f, thick: 0.9, size: 1.1, strip: true },
  },
];

export function sunWay(look: Look): [number, number, number] {
  const a = (look.sun.around * Math.PI) / 180;
  const u = (look.sun.up * Math.PI) / 180;
  return [Math.sin(a) * Math.cos(u), Math.sin(u), -Math.cos(a) * Math.cos(u)];
}

/** sRGB hex to linear light. */
export function linear(hex: number): [number, number, number] {
  const one = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return [one(((hex >> 16) & 255) / 255), one(((hex >> 8) & 255) / 255), one((hex & 255) / 255)];
}

/** How bright the sky is in a direction, without the sun itself. The sky's shader in render/sky.ts does the same. */
export function skyLight(look: Look, x: number, y: number, z: number, sun = sunWay(look)): [number, number, number] {
  const [top, rim, glow, sea] = [linear(look.sky.top), linear(look.sky.rim), linear(look.sky.glow), linear(look.sea.far)];
  const up = Math.max(0, y) ** 0.55;
  const near = Math.max(0, x * sun[0] + y * sun[1] + z * sun[2]);
  const g = 0.55 * near ** 6 + 0.9 * near ** 60;
  const mix = (k: 0 | 1 | 2): number => (y < 0 ? sea[k] * 0.55 : (rim[k] + (top[k] - rim[k]) * up) * look.sky.power + glow[k] * g);
  return [mix(0), mix(1), mix(2)];
}
