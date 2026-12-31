import type { HalfId, Thing } from '../sim/powers.ts';
import type { Stand } from '../sim/world.ts';

/** What each half is called and does, for the stands and the pause page. The rules are in src/sim/powers.ts. */
export const HALVES: Record<HalfId, { name: string; line: string; tip: string }> = {
  take: { name: 'Take', line: 'Pull a feeling out of somebody', tip: 'The opposite is left behind. What you carry changes you' },
  throw: { name: 'Throw', line: 'Put it into somebody else', tip: 'They feel it about whoever they look at. Empty-handed, you tear out your own' },
  tie: { name: 'Tie', line: 'Tie two people together', tip: 'They go to each other. From then on, what one feels and suffers, both do. A shut door cuts it' },
  knot: { name: 'Knot', line: 'They walk when you walk', tip: 'Stand still and they are free again. Your wounds are theirs, and some of theirs are yours. Again to untie' },
  place: { name: 'Elsewhere', line: 'Hold and drag: you’re over there', tip: 'A quick press puts you behind them. Broken lies make people wary' },
  trade: { name: 'Trade', line: 'Two minds change bodies', tip: 'With whoever is nearest, or hold and drag to pick. Skill and fear go with the mind, the gun stays with the body' },
  forget: { name: 'Forget', line: 'Wipe you out of their mind', tip: 'They lose the last half minute. For five seconds you can’t read anybody' },
  echo: { name: 'Echo', line: 'Your last five seconds, once more', tip: 'People take it for you, and its Spikes hit again. Your hands are gone until it ends' },
  enter: { name: 'Enter', line: 'Look out of their eyes', tip: 'Again to jump on, or at nothing to go home. Your body stays behind' },
  borrow: { name: 'Borrow', line: 'Take it out of one mind', tip: 'A feeling, the memory of you, legs or a whole self. Holding it has its price' },
  give: { name: 'Give', line: 'Put it into another', tip: 'What it does depends on what you hold and who gets it' },
  twitch: { name: 'Twitch', line: 'Make their hands do their thing', tip: 'A gun fires, empty hands shove. Yours goes numb' },
};

/** What Borrow takes, and what it means to hold each. */
export const THING: Record<Thing, { name: string; line: string }> = {
  feeling: { name: 'A feeling', line: 'A feeling. You feel it while you hold it' },
  memory: { name: 'A memory', line: 'Their memory of you. Give it to somebody, or lay it down' },
  legs: { name: 'Legs', line: 'Legs. They walk when you walk, until you give them away' },
  self: { name: 'A self', line: 'A self. You look out of them, or give them another body' },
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
  { id: 'borrow', name: 'Borrow', color: 0x9be32d, left: 'borrow', right: 'give' },
  { id: 'throw', name: 'Take and throw', color: 0xff5a36, left: 'take', right: 'throw' },
  { id: 'wire', name: 'Wire', color: 0xffc21f, left: 'tie', right: 'knot' },
  { id: 'edit', name: 'Edit', color: 0x7a3cff, left: 'place', right: 'trade' },
  { id: 'memory', name: 'Memory', color: 0x18b7a0, left: 'forget', right: 'echo' },
  { id: 'ride', name: 'Ride', color: 0xff4fa0, left: 'enter', right: 'twitch' },
];

/** In a half circle before the player. The newest one stands in the middle. */
const SPOTS = [[0, 17], [-3.2, 18.7], [-1.6, 17.9], [1.5, 18.6], [3, 19.3], [3.9, 20.8]] as const;
export const STANDS: readonly Stand[] = KITS.map(({ id, left, right }, i) => ({ kit: id, left, right, x: SPOTS[i][0], y: 0, z: SPOTS[i][1] }));
/** The post that changes who waits in the plaza. */
export const POST = { x: -3.6, y: 0, z: 20.8 };
