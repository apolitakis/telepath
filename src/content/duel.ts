import type { Arena } from '../sim/rival.ts';
import type { Kind } from '../sim/people.ts';
import { LOTS } from './mile/lots.ts';

/**
 * The end of act one: the roof where the two of you used to sit, the Floating Garden 168 m up. It is a ring around a round
 * hole with a pond at its rim, houses for the machines east and west, and beds with trees at their feet.
 */
const [X, Z] = LOTS.find((l) => l.id === 'halo')!.at;
export const DUEL: Arena = { x: X, y: 168.06, z: Z, hole: 13, round: [25, 18.6], waits: { x: X + 15, y: 168.06, z: Z + 14, yaw: 1.08 }, comes: { x: X + 2, y: 168.06, z: Z + 21, yaw: -1.08 } };

/** The one who taught you nearly all of it. No helmet, and no thought gets in: Mako knows how that is done. */
export const MAKO: Kind = { id: 'mako', name: 'Mako', health: 300, stroll: 1.6, hurry: 7.5, temper: { what: 'grief', much: 0.5 }, player: 'foe', gun: false, trained: true, far: 200, quick: 9 };

/** What time it is in each of the worlds you fight in. Null is the hour it was when you came. */
export const WORLDS: readonly (number | null)[] = [null, 6.35, 18.9];
