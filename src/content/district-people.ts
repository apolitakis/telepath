import type { Situation, Stand } from '../sim/world.ts';
import { DEEP, PODIUM, WALK } from './district.ts';
import { SKY_GUEST } from './skydeck.ts';
import { KITS } from './kits.ts';

/** Who is about in the crossing, and what waits there. Heights: the station, the street, the skywalk, the roofs. */

const calm = { what: 'calm', much: 0.5 } as const;
const grief = { what: 'grief', much: 0.5 } as const;
const fear = { what: 'fear', much: 0.45 } as const;
const longing = { what: 'longing', much: 0.5 } as const;
const anger = { what: 'anger', much: 0.45 } as const;

/** People with somewhere to be. They cross the streets, ride up, buy noodles and wait for trains. */
const CROWD: Situation['people'] = [
  { kind: 'bystander', at: [-9.6, 0, -13], yaw: 180, route: [[-9.6, 0, -13], [-9.6, 0, -30], [-9.6, 0, -46]], temper: calm },
  { kind: 'bystander', at: [9.4, 0, 12.2], yaw: 0, route: [[9.4, 0, 12.2], [9.4, 0, 30], [9.6, 0, 47]], temper: longing },
  { kind: 'bystander', at: [-25, 0, -9.3], yaw: 90, route: [[-25, 0, -9.3], [-9.4, 0, -8.4], [9.4, 0, -8.4], [24, 0, -9]], temper: calm },
  { kind: 'bystander', at: [46, 0, 8.4], yaw: 90, route: [[46, 0, 8.4], [24, 0, 7.6], [9.4, 0, 8.4], [-9.4, 0, 8.4]], temper: fear },
  { kind: 'bystander', at: [0, WALK, -8.5], yaw: 0, temper: longing }, { kind: 'bystander', at: [1, WALK, -8.9], yaw: 60, temper: grief },
  { kind: 'bystander', at: [-10, WALK, 4], yaw: 180, route: [[-10, WALK, 4], [-10, WALK, -8], [10, WALK, -8.5], [10, WALK, 8.5]], temper: calm },
  // Waiting for a bus.
  { kind: 'bystander', at: [7.95, 0, 21.4], yaw: 90, temper: longing }, { kind: 'bystander', at: [-7.95, 0, -19.4], yaw: -90, temper: calm }, { kind: 'bystander', at: [45.4, 0, 6.3], yaw: 0, temper: anger },
  // The market and the square.
  { kind: 'bystander', at: [38, 0, -20.6], yaw: 180, temper: calm }, { kind: 'bystander', at: [47, 0, -20.4], yaw: 20, route: [[47, 0, -20.4], [47, 0, -12.6], [55, 0, -18.4]], temper: longing },
  { kind: 'bystander', at: [29, 0, 20], yaw: -90, route: [[29, 0, 20], [35, 0, 21.6], [28.6, 0, 27]], temper: calm }, { kind: 'bystander', at: [37.6, 0, 25.4], yaw: -90, temper: grief },
  { kind: 'bystander', at: [16.8, 0, -13.6], yaw: 200, temper: longing }, { kind: 'bystander', at: [55, 0, 20.5], yaw: 90, temper: fear },
  // Indoors, upstairs and down below.
  { kind: 'bystander', at: [18, WALK, -22.8], yaw: 0, temper: anger }, { kind: 'bystander', at: [22, WALK, 31.4], yaw: -90, route: [[22, WALK, 31.4], [41, WALK, 33.6], [41, WALK, 43.6]], temper: calm },
  { kind: 'bystander', at: [20, 0, 42.6], yaw: 180, temper: longing }, { kind: 'bystander', at: [8, DEEP, -3.4], yaw: 0, temper: grief }, { kind: 'bystander', at: [22, DEEP, 1], yaw: 90, route: [[22, DEEP, 1], [34, DEEP, -3], [4, DEEP, 1]], temper: calm },
  { kind: 'bystander', at: [-12, DEEP, 2.6], yaw: 180, temper: fear }, { kind: 'bystander', at: [32, PODIUM, 32], yaw: 0, temper: longing },
  // And one who comes up to the roof after work.
  { kind: 'bystander', ...SKY_GUEST, temper: longing },
];

/** How many walk the streets around you where they are fullest, at the middle level of the setting. Each part of the city has its share of them. */
const PASSERS = 160;

export const DISTRICT_SITUATIONS: readonly Situation[] = [
  {
    id: 'crossing', name: 'Street Crowd', passers: PASSERS, people: [
      ...CROWD,
      { kind: 'guard', at: [-22, 0, -8.8], yaw: 180, knows: ['Lobby’s open. Upstairs isn’t.'] },
      { kind: 'guard', at: [-10.8, 0, -23], yaw: -90, route: [[-10.8, 0, -23], [-10.8, 0, -12.4]], temper: longing },
    ],
  },
  {
    id: 'registry', name: 'Registry Break-In', passers: PASSERS, goal: 'Objective: steal the memory from the Registry, one floor up, and bring it back here', prize: true, people: [
      // The front door, the lobby, and behind the gates.
      { kind: 'guard', at: [-22, 0, -8.8], yaw: 180, knows: ['Nobody comes in the front.', 'There’s a ledge up there. Who’d walk on that?'] },
      { kind: 'guard', at: [-19.6, 0, -19.6], yaw: 180, temper: longing, knows: ['The kitchen alley. They never lock that roof.'] },
      { kind: 'guard', at: [-31, 0, -28], yaw: -90, route: [[-31, 0, -28], [-16, 0, -28.6]], knows: ['My keys. Good, still here.'] },
      { kind: 'guard', at: [-39, 0, -28.6], yaw: 90, temper: grief, knows: ['One window won’t shut. I told them.'] },
      // The gallery.
      { kind: 'guard', at: [-15.4, WALK, -14], yaw: -90, route: [[-15.4, WALK, -14], [-15.4, WALK, -29], [-31, WALK, -29]], knows: ['Everybody on the skywalk can look in here.'] },
      { kind: 'officer', at: [-38.6, WALK, -20], yaw: 0, knows: ['That room opens with a key or not at all.'] },
      { kind: 'guard', at: [-20, PODIUM, -32.6], yaw: 0, temper: fear, knows: ['Who would come over that bridge?'] },
      ...CROWD.slice(0, 12),
    ],
  },
  {
    id: 'patrol', name: 'Checkpoint', passers: PASSERS, people: [
      { kind: 'officer', at: [7.9, 0, 12.6], yaw: 40 }, { kind: 'guard', at: [-9.4, 0, 11.6], yaw: -40, route: [[-9.4, 0, 11.6], [9.4, 0, 8.4]] }, { kind: 'guard', at: [0, WALK, 8.5], yaw: 180, route: [[0, WALK, 8.5], [10, WALK, 8.5], [10, WALK, -8.5]], temper: fear },
      { kind: 'guard', at: [30, 0, 9], yaw: 0, temper: grief }, { kind: 'drone', at: [0, 9, 0], pilot: 1, route: [[0, 9, 0], [26, 8, 20], [6, 8, 30], [-6, 8, -24]] },
      ...CROWD.slice(0, 10),
    ],
  },
  { id: 'nobody', name: 'Empty', people: [] },
];

/** The powers wait on the square in a shallow bow, where you come up. */
export const DISTRICT_STANDS: readonly Stand[] = KITS.map(({ id, left, right }, i) => {
  const a = -0.38 + (i / (KITS.length - 1)) * 1.2;
  return { kit: id, left, right, x: 26 + Math.sin(a) * 7.7, y: 0, z: 27.2 - Math.cos(a) * 7.7 };
});
