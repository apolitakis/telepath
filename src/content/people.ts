import type { Kind } from '../sim/people.ts';

/** Everybody a telepath can meet. Each asks the player a different question. */
export const KINDS: Record<string, Kind> = {
  guard: { id: 'guard', name: 'Guard', health: 100, stroll: 1.5, hurry: 4.2, temper: { what: 'calm', much: 0.35 }, player: 'foe', gun: true, far: 26, quick: 1 },
};
