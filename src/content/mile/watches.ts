import type { Cast } from '../../sim/people.ts';
import type { Watch } from '../../sim/posts.ts';

/** The middle of The Vault. Its hall and its rooms have no guards, its bridges do: docs/LANDMARKS.md. */
const [X, Z] = [1250, 2990];
/** One who walks up and down a bridge, from end to end. */
const walks = (y: number, a: readonly [x: number, z: number], b: readonly [x: number, z: number], knows: readonly string[], temper?: Cast['temper']): Cast =>
  ({ kind: 'guard', at: [X + a[0], y, Z + a[1]], yaw: 0, route: [[X + a[0], y, Z + a[1]], [X + b[0], y, Z + b[1]]], knows, temper });

/** Who keeps which house in the city, while you are near. */
export const WATCHES: readonly Watch[] = [
  {
    at: [X, Z], people: [
      walks(50, [0, 5.6], [0, -5.6], ['Blades fell out of the vent again. I reported it twice.'], { what: 'longing', much: 0.45 }),
      walks(88.25, [-0.5, -5.8], [-0.5, -0.9], ['Don’t look down.'], { what: 'fear', much: 0.45 }),
      walks(88.25, [0.5, 5.8], [0.5, 1.1], ['One of these is my brother’s. I never found out which.'], { what: 'grief', much: 0.5 }),
      walks(105.25, [-9.6, -0.5], [8.8, -0.5], ['The elevator opens right behind me. I never hear it.']),
      { kind: 'officer', at: [X + 10.8, 105.25, Z + 2.6], yaw: 90, knows: ['Nobody goes up these stairs. Not even me.'] },
    ],
  },
];
