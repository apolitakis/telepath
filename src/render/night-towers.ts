import { Color } from 'three';
import { SURFACES, type SurfaceId } from '../content/night.ts';
import type { Glow } from '../lab/art/grow/cells.ts';
import type { Photo, Photos } from '../lab/art/grow/fabric.ts';
import type { Skin } from '../lab/art/grow/surfaces.ts';
import { surfaces } from './night-surfaces.ts';

/** What the towers wear: the same photographs as the street, painted in each tower's own colors. */
const WORN: Partial<Record<Skin, readonly [of: SurfaceId, hue: number, rough: number, metal?: number, much?: number]>> = {
  concrete: ['dirty_concrete', 0.5, 0.95], plaster: ['worn_plaster_wall', 0.4, 1, 0, 0.6], tile: ['rectangular_facade_tiles', 0.3, 0.5], enamel: ['green_metal_rust', 0.25, 0.6, 0.2, 0.7],
  worn: ['rusty_painted_metal', 0.45, 0.75, 0.25, 0.8], zinc: ['metal_plate_02', 0.15, 0.6, 0.7], steel: ['metal_plate_02', 0.1, 0.45, 0.9], rust: ['rusty_metal_04', 0.9, 1, 0.2],
  wood: ['dark_wooden_planks', 0.8, 1], cloth: ['dirty_carpet', 0.1, 1, 0, 0.4], film: ['hangar_concrete_floor', 0.1, 0.7, 0, 0.5],
  brick: ['brick_wall_10', 0.42, 1], oldbrick: ['castle_brick_07', 0.45, 1], rooftile: ['grey_roof_tiles', 0.25, 0.7], corrugated: ['corrugated_iron_02', 0.3, 0.9, 0.25], planks: ['weathered_brown_planks', 0.6, 1],
};
const PLAIN = ['hangar_concrete_floor', 0.1, 0.6, 0, 0.35] as const;

export const TOWER_PHOTOS: Photos = {
  uniforms: surfaces,
  of: (skin): Photo => {
    const [of, hue, rough, metal, much] = WORN[skin] ?? PLAIN;
    const layer = SURFACES.findIndex((s) => s.id === of);
    return { layer, wide: SURFACES[layer].wide, mean: SURFACES[layer].mean, hue, rough, metal, much };
  },
};

/** What a sign sends out, from its place, size, color and power. */
export function glowOf(at: readonly [number, number, number], size: readonly [number, number], color: number, power: number, own?: number): Glow {
  const c = new Color(color);
  const much = size[0] * size[1] * power;
  return { at: [...at], color: [c.r * much, c.g * much, c.b * much], own };
}
