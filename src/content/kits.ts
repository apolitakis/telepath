import type { Shape } from '../sim/mirage.ts';
import type { HalfId, Thing } from '../sim/powers.ts';
import type { Act } from '../sim/wishes.ts';
import type { Stand } from '../sim/world.ts';

/**
 * What each half is called and does, for the stands and the hints. The rules are in src/sim/powers.ts.
 * `line` says what it does in about six words, and `tip` gives the details and the cost. Wording: `docs/WRITING.md`.
 */
export const HALVES: Record<HalfId, { name: string; line: string; tip: string }> = {
  take: { name: 'Take', line: 'Pull an emotion out of a target', tip: 'Leaves the opposite emotion behind. The emotion you carry affects you.' },
  throw: { name: 'Throw', line: 'Give that emotion to another target', tip: 'They feel it toward whoever they are looking at. With nothing carried, you give your own.' },
  tie: { name: 'Tie', line: 'Link two targets together', tip: 'Linked targets walk to each other and share emotions and damage. A closed door breaks the link.' },
  knot: { name: 'Knot', line: 'Link a target to yourself', tip: 'They move when you move and are free when you stop. You share damage. Use again to unlink.' },
  place: { name: 'Elsewhere', line: 'Hold and drag to fake your position', tip: 'Tap to appear behind the target. A lie that is exposed makes targets wary.' },
  trade: { name: 'Trade', line: 'Swap the minds of two targets', tip: 'Swaps with the nearest person, or hold and drag to choose. Skill and fear move with the mind. Weapons stay with the body.' },
  forget: { name: 'Forget', line: 'Erase yourself from a target’s memory', tip: 'The target loses the last 30 seconds. You cannot Listen for 5 seconds.' },
  echo: { name: 'Echo', line: 'Replay your last 5 seconds', tip: 'Enemies mistake the replay for you, and its Spikes hit again. Your powers are disabled until it ends.' },
  enter: { name: 'Enter', line: 'See through a target’s eyes', tip: 'Use again to jump to another target, or on empty space to return. Your body stays behind.' },
  borrow: { name: 'Borrow', line: 'Take something from a target’s mind', tip: 'An emotion, their memory of you, their legs or their self. Holding each has a cost.' },
  give: { name: 'Give', line: 'Give it to another target', tip: 'The effect depends on what you hold and who receives it.' },
  whom: { name: 'Select', line: 'Select who receives commands', tip: 'The target stays selected until you select another, or use it on empty space.' },
  wish: { name: 'Suggest', line: 'Aim to give the target a command', tip: 'Aim at a person, a door, a place or your own feet. Commands queue in order. Afterward the target looks for the source.' },
  dream: { name: 'Dream', line: 'Place an illusion', tip: 'A Decoy, a Wall, a Beast or a Veil. It lasts until someone touches it, which damages you.' },
  send: { name: 'Send', line: 'Move the illusion to where you aim', tip: 'Moves your most recent illusion. Walls slide and Beasts run.' },
  join: { name: 'Gather', line: 'Add a target to your choir', tip: 'Hostile targets must be stunned with Spike first. Each member slows you, and you share their damage.' },
  conduct: { name: 'Conduct', line: 'Tap to command, hold to Shout', tip: 'Tap at a person, a door or a place to command the choir. A Shout grows with each member: 2 knock off helmets, 3 break doors.' },
  hold: { name: 'Hold', line: 'Lift a body or stop bullets', tip: 'Release to drop, or swing and release to throw. Tap to take a weapon or pull a target closer. Works through helmets and on drones.' },
  push: { name: 'Push', line: 'Knock back whoever you aim at', tip: 'Throws a held body and returns held bullets. With no target, pushes off the surface and launches you back.' },
  burst: { name: 'Burst', line: 'Blast everyone in front of you', tip: 'Strongest up close. Also bursts doors open and pushes you back.' },
  pour: { name: 'Stream', line: 'Hold to fill targets with color', tip: 'A full target goes down and spills onto anyone nearby.' },
  twitch: { name: 'Twitch', line: 'Trigger the target’s hands', tip: 'Armed targets fire, unarmed targets shove. Your own hand is numb briefly.' },
};

/** The modes of Borrow, and what it means to hold each. `line` shows the first time a mode is chosen. */
export const THING: Record<Thing, { name: string; line: string }> = {
  feeling: { name: 'Emotion', line: 'Emotion: affects you while you carry it' },
  memory: { name: 'Memory', line: 'Memory: their memory of you. Give it away or place it' },
  legs: { name: 'Legs', line: 'Legs: they walk when you walk, until you give them away' },
  self: { name: 'Self', line: 'Self: see through their eyes, or give them another body' },
};

/** The other modes the wheel switches between. */
export const SHAPE: Record<Shape, { name: string; line: string }> = {
  you: { name: 'Decoy', line: 'Decoy: enemies chase it instead of you' },
  wall: { name: 'Wall', line: 'Wall: blocks sight and movement' },
  beast: { name: 'Beast', line: 'Beast: anyone who sees it flees' },
  veil: { name: 'Veil', line: 'Veil: hides anyone standing inside it' },
};
export const TONE = [{ name: 'Friendly', line: 'Friendly commands: go, talk, open, follow' }, { name: 'Hostile', line: 'Hostile commands: watch, attack, lock, leave' }] as const;
/** The command that follows from what you aim at. */
export const ACT: Record<Act, string> = {
  talk: 'Talk to them', hit: 'Attack them', open: 'Open it', shut: 'Lock it', fetch: 'Bring it to me', go: 'Go there', watch: 'Watch that spot', follow: 'Follow me', leave: 'Go away', rest: 'Sit and rest',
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
  { id: 'vivid', name: 'Vivid', color: 0xff5fb0, left: 'pour', right: 'burst' },
  { id: 'borrow', name: 'Borrow', color: 0x9be32d, left: 'borrow', right: 'give' },
  { id: 'suggest', name: 'Suggest', color: 0x2fa8ff, left: 'whom', right: 'wish' },
  { id: 'mirage', name: 'Mirage', color: 0xd9f4ff, left: 'dream', right: 'send' },
  { id: 'choir', name: 'Choir', color: 0xff8a2f, left: 'join', right: 'conduct' },
  { id: 'throw', name: 'Take and Throw', color: 0xff5a36, left: 'take', right: 'throw' },
  { id: 'wire', name: 'Wire', color: 0xffc21f, left: 'tie', right: 'knot' },
  { id: 'edit', name: 'Edit', color: 0x7a3cff, left: 'place', right: 'trade' },
  { id: 'memory', name: 'Memory', color: 0x18b7a0, left: 'forget', right: 'echo' },
  { id: 'ride', name: 'Ride', color: 0xff4fa0, left: 'enter', right: 'twitch' },
];

/** Whole systems in front of the player, and the five that mix in a second row to the right. */
const SPOTS = [[0, 18.1], [-4.4, 19.8], [-3, 19.1], [-1.5, 18.4], [1.5, 18.4], [3, 19.1], [4.4, 19.3], [5.7, 19.3], [7, 19.3], [5, 21.6], [6.3, 21.6]] as const;
export const STANDS: readonly Stand[] = KITS.map(({ id, left, right }, i) => ({ kit: id, left, right, x: SPOTS[i][0], y: 0, z: SPOTS[i][1] }));
/** The post that changes who waits in the plaza. */
export const POST = { x: -3.6, y: 0, z: 20.8 };
