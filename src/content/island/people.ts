import type { Situation } from '../../sim/world.ts';

/** Who waits on the island: nobody in particular, and the people of its sidewalks, as many as in the other city. */
export const ISLAND_SITUATIONS: readonly Situation[] = [{ id: 'manhattan', name: 'Manhattan', people: [], passers: 90 }];
