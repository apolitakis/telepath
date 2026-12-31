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
  /** Which set of surfaces the block wears: 0 bare, 1 seaside plaster, 2 wet concrete, 3 paper and lacquer. */
  style: 0 | 1 | 2 | 3;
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

export const LOOKS: readonly Look[] = [
  {
    id: 'gray', name: 'Gray boxes', skins: plain(0xa9a9a6),
    sun: { around: 222, up: 38, color: 0xfff1dc, power: 2.3 },
    sky: { top: 0x6fb6e8, rim: 0xe9eef0, glow: 0xfff3dd, power: 0.85 },
    sea: { near: 0x2f8fa6, far: 0xa8d6de }, haze: 0xdfe9ee, lamps: 17,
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
    sea: { near: 0x087f8c, far: 0x86cfd2 }, haze: 0xd9dfe0, lamps: 13,
    style: 1, extra: [0xd9684a, 0x1c8d98, 0xc98d2c], leaves: { second: 0x4aa07c, thick: 1.3, size: 1 },
  },
  {
    id: 'hothouse', name: 'Hothouse',
    skins: {
      paving: 0xbfb9a8, road: 0x9f9a8d, plaster: 0xcfcabb, plaster2: 0xd8d2c2, plaster3: 0xc4bfb0, trim: 0xdcd6c6, tile: 0x1f9c86, floor: 0xb9ab93, wood: 0xb07a3c,
      counter: 0x8d5a2e, metal: 0x9fb0a8, pipe: 0x16937c, roof: 0xb4ae9f, glass: 0xa9e0cf, cloth: 0xf0930f, cloth2: 0xf4b13c, crate: 0xa87436, planter: 0xcfc9ba,
      leaf: 0xb01467, sign: 0xf2e6c4, screen: 0xf2e6c4, prize: 0xffc14a, lamp: 0xfff0cc,
    },
    sun: { around: 148, up: 48, color: 0xffeec4, power: 1.95 },
    sky: { top: 0x189a9e, rim: 0xd9efd8, glow: 0xfff0b8, power: 0.62 },
    sea: { near: 0x12836f, far: 0x9ed8c0 }, haze: 0xd2e6d2, lamps: 13,
    style: 2, extra: [0x5f7d2c, 0xa03a68, 0xb9c2bd], leaves: { second: 0xe04488, thick: 1.5, size: 1.25 },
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
