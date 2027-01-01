import type { Response } from '../sim/alarm.ts';
import { KINDS } from './people.ts';

/**
 * Who comes, in five steps. Each step asks something new of the player:
 * company, a second pair of eyes, somebody you can't reach, something in the air, and something you can't outrun.
 */
export const RESPONSE: Response = {
  kinds: KINDS,
  worth: { gun: 0.9, flight: 0.8, force: 1, mind: 0.9, hurt: 1, body: 1.2, war: 3 },
  threats: [
    { name: 'Disturbance', from: 1, feet: 2, squads: [['guard', 'guard']], gunships: 0, tanks: 0 },
    { name: 'Dangerous person', from: 3.5, feet: 4, squads: [['guard', 'guard', 'drone'], ['guard', 'guard', 'guard']], gunships: 0, tanks: 0 },
    { name: 'Telepath', from: 7.5, feet: 6, squads: [['officer', 'guard', 'listener'], ['officer', 'guard', 'drone', 'guard']], gunships: 0, tanks: 0 },
    { name: 'Threat to the city', from: 13, feet: 7, squads: [['chorus', 'chorus', 'chorus'], ['officer', 'guard', 'guard', 'listener']], gunships: 1, tanks: 0 },
    { name: 'Act of war', from: 21, feet: 8, squads: [['officer', 'officer', 'guard', 'guard'], ['chorus', 'chorus', 'chorus']], gunships: 1, tanks: 1 },
  ],
};
