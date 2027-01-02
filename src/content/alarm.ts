import type { Response } from '../sim/alarm.ts';
import { KINDS } from './people.ts';

/**
 * Who comes, in five steps. Each step asks something new of the player:
 * company, a second pair of eyes, somebody you can't reach, something in the air, and something you can't outrun.
 * From the third on an agent is among them, who can do what you can. From the fourth there are two.
 */
export const RESPONSE: Response = {
  kinds: KINDS,
  worth: { gun: 0.9, flight: 0.8, force: 1, mind: 0.9, hurt: 1, body: 1.2, war: 3 },
  threats: [
    { name: 'Disturbance', from: 1, feet: 2, squads: [['guard', 'guard']], gunships: 0, tanks: 0, agents: 0 },
    { name: 'Dangerous Person', from: 4, feet: 4, squads: [['guard', 'guard', 'drone'], ['guard', 'guard', 'guard']], gunships: 0, tanks: 0, agents: 0 },
    { name: 'Telepath', from: 10, feet: 6, squads: [['officer', 'guard', 'listener'], ['officer', 'guard', 'drone', 'guard']], gunships: 0, tanks: 0, agents: 1 },
    { name: 'Threat to the City', from: 19, feet: 7, squads: [['chorus', 'chorus', 'chorus'], ['officer', 'guard', 'guard', 'listener']], gunships: 1, tanks: 0, agents: 2 },
    { name: 'Act of War', from: 32, feet: 8, squads: [['officer', 'officer', 'guard', 'guard'], ['chorus', 'chorus', 'chorus']], gunships: 1, tanks: 1, agents: 2 },
  ],
};
