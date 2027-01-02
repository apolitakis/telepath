import type { House } from '../mile/plan.ts';
import type { Look } from './districts.ts';

/** How the houses of the districts are built. What draws their floors is in src/lab/art/grow/facades.ts, and what stands on the sidewalk in front of them in src/render/dress/mile.ts. */
export type HouseMake = 'iron' | 'mill' | 'brick' | 'stone' | 'timber' | 'pencil' | 'shed' | 'estate';

export interface Facade {
  make: HouseMake;
  /** What shines through its windows, see `opening` in glass.ts, and how many of them have light on. */
  kind: 1 | 3 | 4 | 5 | 6 | 7;
  awake: number;
  /** The colors its walls come in, and those of its ironwork, cornice or roof. */
  walls: readonly number[];
  paints: readonly number[];
  /** What the walls without windows are made of. */
  bare: 'oldbrick' | 'concrete' | 'planks' | 'corrugated' | 'plaster';
  lid: number;
  cornice: boolean;
}

export const FACADES: Record<HouseMake, Facade> = {
  iron: { make: 'iron', kind: 4, awake: 0.34, walls: [0x8a8578, 0x6f7672, 0x9a9484, 0x5f5a52], paints: [0xa8a294, 0x6d7570, 0x8f8b80, 0x45525a, 0x7c3f34, 0xb7ae98], bare: 'oldbrick', lid: 0x2f2e2c, cornice: true },
  mill: { make: 'mill', kind: 4, awake: 0.3, walls: [0x8d5646, 0x7c4a3c, 0x6b5548, 0x94705c, 0x8b8479], paints: [0x39413d, 0x5b5348, 0x2e3438], bare: 'oldbrick', lid: 0x33312e, cornice: true },
  brick: { make: 'brick', kind: 5, awake: 0.42, walls: [0x8b4b3c, 0x7a4234, 0x9a5f48, 0x6d4a3e, 0xa9785c, 0x5f4038, 0x9b938a], paints: [0x2f3a34, 0x1f2224, 0x6b5b48, 0x45323a, 0xa39a86], bare: 'oldbrick', lid: 0x3a3632, cornice: true },
  stone: { make: 'stone', kind: 5, awake: 0.32, walls: [0xb5ab96, 0xa89d88, 0xbab3a4, 0x9a9484], paints: [0xb5ab96, 0xa89d88, 0x6f8478], bare: 'concrete', lid: 0x45443f, cornice: true },
  timber: { make: 'timber', kind: 6, awake: 0.45, walls: [0xb0a58e, 0x8f8372, 0xa79a7c, 0x7d6a58, 0x5d4f44, 0x9c9a90], paints: [0x4b5158, 0x3d4247, 0x5a5148, 0x46525a], bare: 'planks', lid: 0x45443f, cornice: false },
  pencil: { make: 'pencil', kind: 1, awake: 0.55, walls: [0xa79f90, 0x8a5b4a, 0x6f7a80, 0xb7b2a6, 0x54504c, 0x7d6f5c, 0x8d8f86], paints: [0x6a6862, 0x4c4b48], bare: 'concrete', lid: 0x45443f, cornice: false },
  shed: { make: 'shed', kind: 7, awake: 0.3, walls: [0x7c8688, 0x5f6f6c, 0x8a7f6e, 0x6e5a4c, 0x566470, 0x8f9088], paints: [0x5d6466, 0x6b5148], bare: 'corrugated', lid: 0x3a3b3a, cornice: false },
  estate: { make: 'estate', kind: 3, awake: 0.44, walls: [0xb4b0a2, 0xa7aaa2, 0xb3a894], paints: [0x77766f, 0x6d8078, 0x8f6f5a], bare: 'plaster', lid: 0x45443f, cornice: false },
};
const MADE: Record<Exclude<Look, 'mixed'>, readonly HouseMake[]> = { loft: ['iron', 'mill', 'mill'], brick: ['brick'], timber: ['timber'], pencil: ['pencil'], stone: ['stone'], shed: ['shed'], slab: ['estate'] };

/** How one house is built, and in which colors. Houses of the square mile have nothing here. */
export function facadeOf(h: House): { how: Facade; wall: number; paint: number } | null {
  if (!h.look || h.look === 'mixed') return null;
  const pick = <T>(list: readonly T[], k: number): T => list[Math.abs(Math.imul(h.seed + k * 7919, 0x9e3779b1) >>> 8) % list.length];
  const how = FACADES[pick(MADE[h.look], 1)];
  return { how, wall: pick(how.walls, 2), paint: pick(how.paints, 3) };
}
