/**
 * Which powers you have at all. In the opening they come one by one, the moment the room asks for them. In the city Stream
 * and Black Hole wait for the first keepsakes. Everywhere else, and with all powers switched on, nothing is locked.
 *
 * What a power turns into halfway up, and what the landmarks teach, is a move: see `can` in growth.ts.
 */
import { can, EXTRAS, powerLevel, POWERS, type Extra, type PowerId } from './growth.ts';
import { PLAYER } from './mind.ts';
import { tell, type World } from './world.ts';

/** The level at which a power comes, for those that aren't there from the start. */
export const NEEDS: Partial<Record<PowerId, number>> = { pour: 1, orb: 2 };
/** What the opening teaches, in its order. */
export const FIRST: readonly PowerId[] = ['burst', 'slow', 'strike', 'leap'];
/** Whatever has a key of its own: a power, what Bullet Time turns into, or something a landmark taught. */
export type Known = PowerId | 'stop' | Extra;

export function knows(w: World, p: Known): boolean {
  if (p === 'stop' || EXTRAS.includes(p as Extra)) return can(w.growth, w.powers.basic, p as Extra);
  if (w.dark.has(p as PowerId)) return false;
  return !w.powers.basic || w.growth.strength !== 'found' || powerLevel(w.growth.level, p as PowerId) >= (NEEDS[p as PowerId] ?? 0);
}

/** You press for something that you don't have yet. */
export function lacks(w: World, p: Known): void {
  tell(w, 'unready', 1, w.player.x, w.player.y + 1.4, w.player.z, PLAYER);
  w.happened[w.happened.length - 1].lacks = p;
}

/** How far along something is, from 0 to 1, for the light of its key. */
export const grownTo = (w: World, p: Known): number => (p in POWERS ? powerLevel(w.growth.level, p as PowerId) / 20 : 1);
