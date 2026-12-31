import type { Situation } from '../sim/world.ts';

/** What waits in the plaza. */
export const SITUATIONS: readonly Situation[] = [
  {
    id: 'pair', name: 'Two guards', people: [
      { kind: 'guard', at: [-3.5, 0, -5.5], yaw: 180, route: [[-3.5, 0, -5.5], [-11, 0, -1], [-11, 0, 6]] },
      { kind: 'guard', at: [4.6, 0, -6.6], yaw: 165, temper: { what: 'fear', much: 0.45 } },
    ],
  },
  { id: 'empty', name: 'Nobody', people: [] },
];
