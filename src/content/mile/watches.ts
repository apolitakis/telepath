import type { Cast } from '../../sim/people.ts';
import type { Watch } from '../../sim/posts.ts';

type At = readonly [x: number, z: number];
/** People who walk up and down a line around a middle, from end to end. */
const around = ([X, Z]: At) => (y: number, a: At, b: At, knows: readonly string[], temper?: Cast['temper'], kind = 'guard'): Cast =>
  ({ kind, at: [X + a[0], y, Z + a[1]], yaw: 0, route: [[X + a[0], y, Z + a[1]], [X + b[0], y, Z + b[1]]], knows, temper });

const VAULT: At = [1250, 2990], BANK: At = [1942, 3144], BASE: At = [3800, -3800];
const [vault, bank, base] = [VAULT, BANK, BASE].map(around);

/** Who keeps which house in the city, while you are near. The Vault's hall and its rooms have no guards, its bridges do: docs/LANDMARKS.md. */
export const WATCHES: readonly Watch[] = [
  {
    at: VAULT, people: [
      vault(50, [0, 5.6], [0, -5.6], ['Blades fell out of the vent again. I reported it twice.'], { what: 'longing', much: 0.45 }),
      vault(88.25, [-0.5, -5.8], [-0.5, -0.9], ['Don’t look down.'], { what: 'fear', much: 0.45 }),
      vault(88.25, [0.5, 5.8], [0.5, 1.1], ['One of these is my brother’s. I never found out which.'], { what: 'grief', much: 0.5 }),
      vault(105.25, [-9.6, -0.5], [8.8, -0.5], ['The elevator opens right behind me. I never hear it.']),
      { kind: 'officer', at: [VAULT[0] + 10.8, 105.25, VAULT[1] + 2.6], yaw: 90, knows: ['Nobody goes up these stairs. Not even me.'] },
    ],
  },
  {
    at: BANK, people: [
      bank(0.05, [-12, 24], [12, 24], ['A guest lost a whole summer at cards last night. She tipped me a Tuesday.']),
      bank(0.05, [14, -14], [14, 12], ['The pond goes all the way down. People keep throwing coins in.'], { what: 'longing', much: 0.4 }),
      bank(-24, [-14, 12], [12, 12], ['There’s a knocking behind the gold. They told me it’s the pipes.'], { what: 'fear', much: 0.45 }),
      { kind: 'officer', at: [BANK[0] + 8, -24, BANK[1] - 9], yaw: 180, knows: ['The door opens for the director and for the train. Nobody else.'] },
      bank(216.3, [-12, 10], [10, 10], ['They don’t play for money up here.'], { what: 'grief', much: 0.4 }),
      bank(-22.95, [-130, 9.5], [-96, 9.5], ['Gold goes out. Glass comes in. I don’t ask what’s in the glass.']),
      bank(-22.95, [-52, 44], [10, 44], ['The tubes still run at night. Nobody knows who’s writing.'], { what: 'fear', much: 0.4 }),
    ],
  },
  {
    at: BASE, people: [
      base(0.05, [-6, 172], [6, 172], ['Every truck that comes in is heavier than when it leaves.']),
      base(0.05, [6, 150], [6, 128], ['I passed the screening. My sister didn’t.'], { what: 'grief', much: 0.5 }),
      base(0.07, [-20, 112], [20, 112], ['The table shows where you are. I saw my own street on it.'], { what: 'fear', much: 0.45 }),
      { kind: 'officer', at: [BASE[0] + 14, 0.07, BASE[1] + 104], yaw: 0, knows: ['If a light on the table turns red, we have nine minutes.'] },
      base(0.05, [-110, -70], [-69, -70], ['The rocket in the third hangar has a chair in it. Who signs up for that?']),
      base(0.05, [150, -70], [90, -70], ['The dish turns once in forty seconds. I hum along.'], { what: 'longing', much: 0.4 }),
      base(0.05, [-164, 160], [-164, 90], ['They listen for thoughts. So I think of the sea all day.'], { what: 'longing', much: 0.5 }),
      base(0.05, [-20, 20], [17, 20], ['One of the lids is open. Nobody will say why.'], { what: 'fear', much: 0.4 }),
    ],
  },
];
