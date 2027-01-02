import type { Cast } from '../sim/people.ts';
import type { Box } from '../sim/types.ts';
import type { Place } from '../sim/world.ts';
import { AT, BLAST, CEILING, FLOOR, LANDING, ROOMS } from './flat.ts';

/**
 * The opening: you wake up in a flat that your own colors blew apart, and the police are at the door. What happens when is
 * in src/app/opening.ts, and why it is built this way in docs/OPENING.md. Places are in the city's meters.
 */

const inside = (x: number, z: number): [number, number, number] => [AT[0] + x, FLOOR, AT[1] + z];

/** Where you lie, with your eyes toward the hole. Degrees, as everywhere. */
export const WAKE: Place['start'] = { x: AT[0] + 1.15, y: FLOOR, z: AT[1] - 0.15, yaw: (128 * Math.PI) / 180 };

/** The front door as long as it holds. */
export const DOOR: Box = { skin: 'wood', x0: AT[0] + 1.6, x1: AT[0] + 2.55, y0: FLOOR, y1: FLOOR + 2.1, z0: AT[1] - 4.5, z1: AT[1] - 4.3 };

/** Where people can walk up here, which the city's own ways don't know: x, z, x, z, and from which height to which. */
export const UPSTAIRS: readonly (readonly [number, number, number, number, number, number])[] = [
  [AT[0] + ROOMS.x0 - 0.2, AT[1] + LANDING[1] - 0.2, AT[0] + LANDING[2] + 0.2, AT[1] + ROOMS.z1, FLOOR - 0.5, CEILING],
];

/** Two at the door, and who comes up after them. Each has a place on the landing, and one inside to go to. */
export const SQUAD: readonly (Cast & { to: readonly [x: number, y: number, z: number] })[] = [
  { kind: 'guard', at: inside(2.05, -5.1), yaw: 180, side: 'none', temper: { what: 'calm', much: 0.3 }, to: inside(1.5, -1.5) },
  { kind: 'guard', at: inside(1, -5.4), yaw: 200, side: 'none', temper: { what: 'calm', much: 0.3 }, to: inside(2.6, -1.3) },
  { kind: 'guard', at: inside(4.9, -5.4), yaw: 90, side: 'none', to: inside(2, -2.6) },
  { kind: 'guard', at: inside(5.7, -5.2), yaw: 90, side: 'none', to: inside(1.7, -3.6) },
  { kind: 'guard', at: inside(5.5, -5.8), yaw: 90, side: 'none', to: inside(2.3, -3.8) },
];

/** Across the street, where the first leap goes: the garden on the Registry. */
export const ACROSS = { x: -17, y: 12, z: -25 } as const;

/** Where the floor ends. */
export const BRINK = { x: BLAST[0], y: FLOOR + 0.7, z: BLAST[2] } as const;

export const PROMPTS = {
  up: { say: 'Press {jump} to get up' },
  burst: { say: 'Aim at the guards and press {right} to Burst', why: 'Strongest up close. Everyone in front of you is hit' },
  slow: { say: 'Hold {listen} for Bullet Time', why: 'The ring at the crosshair shows your Focus. Every power drains it' },
  strike: { say: 'Aim at a guard and press {spike} to Strike', why: 'You lunge from a few steps away. Also works in mid-air' },
  leave: { say: 'Run to the hole in the wall', why: 'More of them are on their way up' },
  leap: { say: 'Hold {jump} to Leap', why: 'The longer you hold it, the higher you go. Falls don’t hurt you' },
} as const;
export type PromptId = keyof typeof PROMPTS;
