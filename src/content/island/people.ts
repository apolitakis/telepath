import type { Situation } from '../../sim/world.ts';

/** Who waits on the island. Nobody yet. */
export const ISLAND_SITUATIONS: readonly Situation[] = [{ id: 'manhattan', name: 'Manhattan', people: [] }];
