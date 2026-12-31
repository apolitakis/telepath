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
