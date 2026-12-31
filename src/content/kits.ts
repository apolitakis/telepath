import type { HalfId } from '../sim/powers.ts';
import type { Stand } from '../sim/world.ts';

/** What each half is called and does, for the stands and the pause page. The rules are in src/sim/powers.ts. */
export const HALVES: Record<HalfId, { name: string; line: string; tip: string }> = {
  take: { name: 'Take', line: 'Pull a feeling out of somebody', tip: 'The opposite is left behind. What you carry changes you' },
  throw: { name: 'Throw', line: 'Put it into somebody else', tip: 'They feel it about whoever they look at. Empty-handed, you tear out your own' },
  tie: { name: 'Tie', line: 'Tie two people together', tip: 'What happens to one happens to both. A shut door cuts it' },
  knot: { name: 'Knot', line: 'Tie somebody to yourself', tip: 'Your wounds are theirs, and some of theirs are yours. Again to untie' },
  place: { name: 'Elsewhere', line: 'Hold and drag: you’re over there', tip: 'A quick press puts you behind them. Broken lies make people wary' },
  swap: { name: 'Turncoat', line: 'Turn friend and foe around', tip: 'A quick press makes you a friend. Hold and drag to pick somebody else' },
  enter: { name: 'Enter', line: 'Look out of their eyes', tip: 'Again to jump on, or at nothing to go home. Your body stays behind' },
  twitch: { name: 'Twitch', line: 'Make their hands do their thing', tip: 'A gun fires, empty hands shove. Yours goes numb' },
};

export interface Kit {
  id: string;
  name: string;
  /** The paint of its stand. */
  color: number;
  left: HalfId;
  right: HalfId;
}
export const KITS: readonly Kit[] = [
  { id: 'throw', name: 'Take and throw', color: 0xff5a36, left: 'take', right: 'throw' },
  { id: 'wire', name: 'Wire', color: 0x1f49d6, left: 'tie', right: 'knot' },
  { id: 'edit', name: 'Edit', color: 0xffbe1a, left: 'place', right: 'swap' },
  { id: 'ride', name: 'Ride', color: 0xd8265a, left: 'enter', right: 'twitch' },
];

/** In a half circle before the player, with a way through the middle. */
const SPOTS = [[-2.9, 18.8], [-1.25, 17.75], [1.25, 17.75], [2.9, 18.8]] as const;
export const STANDS: readonly Stand[] = KITS.map(({ id, left, right }, i) => ({ kit: id, left, right, x: SPOTS[i][0], y: 0, z: SPOTS[i][1] }));
/** The post that changes who waits in the plaza. */
export const POST = { x: 4.7, y: 0, z: 19.9 };
