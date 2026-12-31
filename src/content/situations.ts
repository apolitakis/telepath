import type { Situation } from '../sim/world.ts';

/** What waits in the plaza. The post goes through these in order. */
export const SITUATIONS: readonly Situation[] = [
  { id: 'one', name: 'One guard', people: [{ kind: 'guard', at: [2.4, 0, -4.6], yaw: 170, route: [[2.4, 0, -4.6], [-5.6, 0, 0.5], [-5.6, 0, 11]] }] },
  {
    id: 'break-in', name: 'Break-in', goal: 'Somebody’s memory is locked away upstairs. Bring it back here', prize: true, people: [
      { kind: 'guard', at: [2.6, 0, -6.4], yaw: 180, knows: ['Nobody comes in the front.', 'All this fuss over one memory.'] },
      { kind: 'guard', at: [2, 0, -11.5], yaw: 180, temper: { what: 'longing', much: 0.45 }, knows: ['The roof door doesn’t even shut.'] },
      { kind: 'guard', at: [-4, 0, -14.5], yaw: 200, route: [[-4, 0, -14.5], [2, 0, -15.6]], knows: ['Any of us could open that room.', 'My keys. Good, still here.'] },
      { kind: 'guard', at: [-3, 4.2, -15.5], yaw: 0, route: [[-3, 4.2, -15.5], [4.6, 4.2, -12.6]], knows: ['Locked. My key, nobody else’s.', 'It cries out if you lift it. Unless you’re calm.'] },
      { kind: 'officer', at: [11.6, 4.2, -10.2], yaw: 0, knows: ['Who would come over the roofs?'] },
      { kind: 'bystander', at: [-5.6, 0, 3], yaw: 90, knows: ['They carried it up those stairs.'] },
      { kind: 'bystander', at: [7.4, 0, 9.4], yaw: -90, temper: { what: 'grief', much: 0.5 }, knows: ['It was the only one I had of her.'] },
    ],
  },
  {
    id: 'three', name: 'Three guards', people: [
      { kind: 'guard', at: [-0.4, 0, -4.4], yaw: 180, route: [[-0.4, 0, -4.4], [-6.6, 0, -1.6], [-11, 0, 6]] },
      { kind: 'guard', at: [4.6, 0, -6.6], yaw: 165, temper: { what: 'fear', much: 0.45 } },
      { kind: 'guard', at: [11.9, 0, 6], yaw: 90, route: [[11.9, 0, 6], [6.6, 0, -2], [12, 0, -4]], temper: { what: 'grief', much: 0.4 } },
    ],
  },
  {
    id: 'mixed', name: 'Mixed company', people: [
      { kind: 'officer', at: [1.5, 0, -2.2], yaw: 180 },
      { kind: 'guard', at: [-6.6, 0, -2.4], yaw: 200, route: [[-6.6, 0, -2.4], [-11, 0, 0], [-5.6, 0, 6]] },
      { kind: 'guard', at: [11.9, 0, 11], yaw: 90, route: [[11.9, 0, 11], [11.9, 0, -3], [6, 0, -1.5]], temper: { what: 'fear', much: 0.45 } },
      { kind: 'bystander', at: [-5.6, 0, 3], yaw: 90 },
      { kind: 'bystander', at: [7.4, 0, 9.4], yaw: -90, temper: { what: 'grief', much: 0.5 } },
      { kind: 'bystander', at: [6.4, 0, 12.6], yaw: 40, temper: { what: 'calm', much: 0.5 }, route: [[6.4, 0, 12.6], [-3.6, 0, 13.4]] },
    ],
  },
  {
    id: 'above', name: 'Eyes above', people: [
      { kind: 'guard', at: [-8.6, 0, 1.4], yaw: -100, temper: { what: 'fear', much: 0.45 } },
      { kind: 'drone', at: [0, 3.6, 4], pilot: 1, route: [[0, 3.6, 4], [-5, 3.6, 9], [5, 3.6, 9], [6, 3.6, -1]] },
      { kind: 'guard', at: [4.6, 0, -6.6], yaw: 165, temper: { what: 'longing', much: 0.4 } },
      { kind: 'drone', at: [8, 3.6, 10], pilot: 3, route: [[8, 3.6, 10], [2, 3.6, -2], [-6, 3.6, 0]] },
      { kind: 'guard', at: [-0.4, 0, -4.4], yaw: 180 },
      { kind: 'bystander', at: [7.4, 0, 9.4], yaw: -90, temper: { what: 'grief', much: 0.5 } },
    ],
  },
  {
    id: 'quiet', name: 'Quiet, please', people: [
      { kind: 'listener', at: [-7, 0, 3], yaw: -90, route: [[-7, 0, 3], [5.6, 0, -2]] },
      { kind: 'listener', at: [8, 0, 6], yaw: 90, route: [[8, 0, 6], [-4, 0, 11]] },
      { kind: 'guard', at: [1.4, 0, -5], yaw: 180 },
      { kind: 'guard', at: [11.9, 0, 0], yaw: 90, temper: { what: 'grief', much: 0.4 } },
      { kind: 'bystander', at: [-1.6, 0, 5.4], yaw: 150 },
      { kind: 'bystander', at: [-2.9, 0, 4.6], yaw: 220, temper: { what: 'calm', much: 0.5 } },
      { kind: 'bystander', at: [6.4, 0, 12.6], yaw: 40, temper: { what: 'fear', much: 0.45 } },
    ],
  },
  {
    id: 'chorus', name: 'Three as one', people: [
      { kind: 'chorus', at: [-0.4, 0, -4.4], yaw: 180 },
      { kind: 'chorus', at: [-9, 0, 1], yaw: 200, route: [[-9, 0, 1], [-6.6, 0, -2.4]] },
      { kind: 'chorus', at: [10, 0, 2], yaw: 120, route: [[10, 0, 2], [6, 0, -2]] },
      { kind: 'guard', at: [4.6, 0, -6.6], yaw: 165, temper: { what: 'anger', much: 0.45 } },
      { kind: 'bystander', at: [-5.6, 0, 8], yaw: 90, temper: { what: 'fear', much: 0.45 } },
    ],
  },
  // For tools.
  {
    id: 'pair', name: 'Two guards', people: [
      { kind: 'guard', at: [-0.4, 0, -4.4], yaw: 180, route: [[-0.4, 0, -4.4], [-6.6, 0, -1.6], [-11, 0, 6]] },
      { kind: 'guard', at: [4.6, 0, -6.6], yaw: 165, temper: { what: 'fear', much: 0.45 } },
    ],
  },
  {
    id: 'line', name: 'Everybody in a row', people: ([['bystander', -6.6], ['bystander', -5.7], ['bystander', -4.8], ['bystander', -3.9], ['guard', -3], ['officer', -2.1], ['listener', -1.1], ['chorus', -0.1]] as const)
      .map(([kind, x]) => ({ kind, at: [x, 0, 12.4], yaw: 180, side: 'none' })),
  },
  { id: 'empty', name: 'Nobody', people: [] },
];
/** How many of them the post offers. */
export const OFFERED = 7;
