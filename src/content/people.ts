import type { Kind } from '../sim/people.ts';

/** Everybody a telepath can meet. Each asks the player a different question. */
export const KINDS: Record<string, Kind> = {
  guard: { id: 'guard', name: 'Guard', health: 100, stroll: 1.5, hurry: 4.2, temper: { what: 'calm', much: 0.35 }, player: 'foe', gun: true, far: 26, quick: 1 },
  officer: { id: 'officer', name: 'Officer', health: 130, stroll: 1.3, hurry: 3.9, temper: { what: 'anger', much: 0.4 }, player: 'foe', gun: true, far: 28, quick: 1.2, shut: true },
  bystander: { id: 'bystander', name: 'Bystander', health: 50, stroll: 1.2, hurry: 4.6, temper: { what: 'longing', much: 0.45 }, player: 'none', gun: false, far: 20, quick: 0.8 },
};
