import type { Situation } from '../sim/world.ts';

/** What waits in the plaza. The post goes through these in order. */
export const SITUATIONS: readonly Situation[] = [
  { id: 'one', name: 'One guard', people: [{ kind: 'guard', at: [2.4, 0, -4.6], yaw: 170, route: [[2.4, 0, -4.6], [-5.6, 0, 0.5], [-5.6, 0, 11]] }] },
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
    id: 'break-in', name: 'Break-in', prize: true, people: [
      { kind: 'guard', at: [2.6, 0, -6.4], yaw: 180 },
      { kind: 'guard', at: [2, 0, -11.5], yaw: 180, temper: { what: 'longing', much: 0.45 } },
      { kind: 'guard', at: [-4, 0, -14.5], yaw: 200, route: [[-4, 0, -14.5], [2, 0, -15.6]] },
      { kind: 'guard', at: [-3, 4.2, -15.5], yaw: 0, route: [[-3, 4.2, -15.5], [4.6, 4.2, -12.6]] },
      { kind: 'officer', at: [11.6, 4.2, -10.2], yaw: 0 },
      { kind: 'bystander', at: [-5.6, 0, 3], yaw: 90 },
      { kind: 'bystander', at: [7.4, 0, 9.4], yaw: -90, temper: { what: 'grief', much: 0.5 } },
    ],
  },
  // For tools.
  {
    id: 'pair', name: 'Two guards', people: [
      { kind: 'guard', at: [-0.4, 0, -4.4], yaw: 180, route: [[-0.4, 0, -4.4], [-6.6, 0, -1.6], [-11, 0, 6]] },
      { kind: 'guard', at: [4.6, 0, -6.6], yaw: 165, temper: { what: 'fear', much: 0.45 } },
    ],
  },
  { id: 'empty', name: 'Nobody', people: [] },
];
/** How many of them the post offers. */
export const OFFERED = 4;
