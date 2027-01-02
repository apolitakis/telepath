/**
 * Which powers you have at all. In the opening they come one by one, the moment the room asks for them. In the city Stream
 * and Black Hole wait for the first keepsakes. Everywhere else, and with all powers switched on, nothing is locked.
 *
 * What a power turns into halfway up, and what the landmarks teach, is a move: see `can` in growth.ts.
 */
import { powerLevel, type PowerId } from './growth.ts';
import { PLAYER } from './mind.ts';
import type { World } from './world.ts';

/** The level at which a power comes, for those that aren't there from the start. */
export const NEEDS: Partial<Record<PowerId, number>> = { pour: 1, orb: 2 };
/** What the opening teaches, in its order. */
export const FIRST: readonly PowerId[] = ['burst', 'slow', 'strike', 'leap'];

export function knows(w: World, p: PowerId): boolean {
  if (w.dark.has(p)) return false;
  return !w.powers.basic || w.growth.strength !== 'found' || powerLevel(w.growth.level, p) >= (NEEDS[p] ?? 0);
}

/** From now on you have it, and its key can light up. */
export function learn(w: World, p: PowerId): void {
  if (!w.dark.delete(p)) return;
  w.happened.push({ what: 'learned', how: 1, x: w.player.x, y: w.player.y + 1.4, z: w.player.z, who: PLAYER, power: p });
}

/** You press for something that you don't have yet. */
export function lacks(w: World, p: NonNullable<World['happened'][number]['power']>): void {
  w.happened.push({ what: 'unready', how: 1, x: w.player.x, y: w.player.y + 1.4, z: w.player.z, who: PLAYER, power: p });
}
