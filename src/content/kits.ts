import type { Shape } from '../sim/mirage.ts';
import type { HalfId, Thing } from '../sim/powers.ts';
import type { Act } from '../sim/wishes.ts';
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
  whom: { name: 'Pick', line: 'Pick who it’s for', tip: 'They stay picked until you pick somebody else, or press at nobody' },
  wish: { name: 'Suggest', line: 'Point, and they want to do it', tip: 'A person, a door, a place, your own feet. Several in a row wait their turn. Then they look where the idea came from' },
  dream: { name: 'Dream', line: 'Set down something that isn’t there', tip: 'You, a wall, a beast or a veil. It lasts until somebody touches it, and that hurts you' },
  send: { name: 'Send', line: 'Move it to where you look', tip: 'The last one you made. Walls slide, beasts run' },
  join: { name: 'Gather', line: 'They sing along with you', tip: 'Whoever fights you won’t, unless a Spike dazes them. Each one slows you, and what hurts them hurts you' },
  conduct: { name: 'Conduct', line: 'Tap to lead, hold to shout', tip: 'Tap at a person, a door or a place. A shout grows with every voice: helmets at two, doors at three' },
  hold: { name: 'Hold', line: 'Bodies and bullets stay where you want', tip: 'Let go to drop them, or swing and let go to throw. A quick press takes a gun, or pulls somebody close. Helmets and drones are no help against it' },
  push: { name: 'Push', line: 'Away with whoever you look at', tip: 'What you hold flies, and held bullets go home. With nobody there you push the wall, and it pushes you' },
  twitch: { name: 'Twitch', line: 'Make their hands do their thing', tip: 'A gun fires, empty hands shove. Yours goes numb' },
};

/** What Borrow takes, and what it means to hold each. */
export const THING: Record<Thing, { name: string; line: string }> = {
  feeling: { name: 'A feeling', line: 'A feeling. You feel it while you hold it' },
  memory: { name: 'A memory', line: 'Their memory of you. Give it to somebody, or lay it down' },
  legs: { name: 'Legs', line: 'Legs. They walk when you walk, until you give them away' },
  self: { name: 'A self', line: 'A self. You look out of them, or give them another body' },
};

/** The other things the wheel chooses between. */
export const SHAPE: Record<Shape, { name: string; line: string }> = {
  you: { name: 'You', line: 'You. They chase it instead' },
  wall: { name: 'Wall', line: 'A wall. Nobody sees or walks through it' },
  beast: { name: 'Beast', line: 'A beast. Whoever sees it runs' },
  veil: { name: 'Veil', line: 'A veil. Whoever stands in it isn’t there' },
};
export const TONE = [{ name: 'Kindly', line: 'Kindly: go, talk, open, come along' }, { name: 'Roughly', line: 'Roughly: watch, attack, lock, go away' }] as const;
/** The verb that follows from what you point at. */
export const ACT: Record<Act, string> = {
  talk: 'Talk to them', hit: 'Attack them', open: 'Open it', shut: 'Lock it', fetch: 'Bring it to me', go: 'Go there', watch: 'Watch that spot', follow: 'Come with me', leave: 'Go away', rest: 'Sit down, eyes shut',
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
  { id: 'lucid', name: 'Lucid', color: 0x35ff8a, left: 'hold', right: 'push' },
  { id: 'borrow', name: 'Borrow', color: 0x9be32d, left: 'borrow', right: 'give' },
  { id: 'suggest', name: 'Suggest', color: 0x2fa8ff, left: 'whom', right: 'wish' },
  { id: 'mirage', name: 'Mirage', color: 0xd9f4ff, left: 'dream', right: 'send' },
  { id: 'choir', name: 'Choir', color: 0xff8a2f, left: 'join', right: 'conduct' },
  { id: 'throw', name: 'Take and throw', color: 0xff5a36, left: 'take', right: 'throw' },
  { id: 'wire', name: 'Wire', color: 0xffc21f, left: 'tie', right: 'knot' },
  { id: 'edit', name: 'Edit', color: 0x7a3cff, left: 'place', right: 'trade' },
  { id: 'memory', name: 'Memory', color: 0x18b7a0, left: 'forget', right: 'echo' },
  { id: 'ride', name: 'Ride', color: 0xff4fa0, left: 'enter', right: 'twitch' },
];

/** Whole systems in front of the player, and the five that mix in a second row to the right. */
const SPOTS = [[0, 18.1], [-3, 19.1], [-1.5, 18.4], [1.5, 18.4], [3, 19.1], [4.4, 19.3], [5.7, 19.3], [7, 19.3], [5, 21.6], [6.3, 21.6]] as const;
export const STANDS: readonly Stand[] = KITS.map(({ id, left, right }, i) => ({ kit: id, left, right, x: SPOTS[i][0], y: 0, z: SPOTS[i][1] }));
/** The post that changes who waits in the plaza. */
export const POST = { x: -3.6, y: 0, z: 20.8 };
