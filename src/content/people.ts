import type { Kind } from '../sim/people.ts';

/** Everybody a telepath can meet. Each asks the player a different question. */
export const KINDS: Record<string, Kind> = {
  guard: { id: 'guard', name: 'Guard', health: 100, stroll: 1.5, hurry: 4.2, temper: { what: 'calm', much: 0.35 }, player: 'foe', gun: true, far: 26, quick: 1 },
  officer: { id: 'officer', name: 'Officer', health: 130, stroll: 1.3, hurry: 3.9, temper: { what: 'anger', much: 0.4 }, player: 'foe', gun: true, far: 28, quick: 1.2, shut: true },
  // Runs at every cast, and sees as good as nothing.
  listener: { id: 'listener', name: 'Listener', health: 90, stroll: 1.1, hurry: 3.7, temper: { what: 'grief', much: 0.35 }, player: 'none', gun: false, trained: true, ears: true, far: 2.5, quick: 1 },
  chorus: { id: 'chorus', name: 'Chorus', health: 100, stroll: 1.3, hurry: 3.6, temper: { what: 'calm', much: 0.3 }, player: 'foe', gun: true, choir: true, far: 24, quick: 0.7 },
  drone: { id: 'drone', name: 'Drone', health: 40, stroll: 2.2, hurry: 5, temper: { what: 'calm', much: 0 }, player: 'none', gun: false, flies: true, far: 9, quick: 1 },
  // Can do what you can, and was taught not to feel it. The glasses let nothing in.
  agent: { id: 'agent', name: 'Agent', health: 210, stroll: 1.5, hurry: 7, temper: { what: 'calm', much: 0.2 }, player: 'foe', gun: true, agent: true, far: 70, quick: 2.2, shut: true },
  // Sits in a gunship's door or stands in a tank's hatch. An ordinary head, and that is the way in.
  crew: { id: 'crew', name: 'Gunner', health: 80, stroll: 1.4, hurry: 4, temper: { what: 'anger', much: 0.35 }, player: 'foe', gun: true, far: 48, quick: 1.5 },
  bystander: { id: 'bystander', name: 'Bystander', health: 50, stroll: 1.2, hurry: 4.6, temper: { what: 'longing', much: 0.45 }, player: 'none', gun: false, far: 20, quick: 0.8 },
};
