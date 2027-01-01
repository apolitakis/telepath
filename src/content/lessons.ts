import { length } from '../sim/math.ts';
import { believe, PLAYER, ruling } from '../sim/mind.ts';
import { sings } from '../sim/choir.ts';
import { hides, VEIL } from '../sim/mirage.ts';
import type { Cast } from '../sim/people.ts';
import { COURSE, DECK } from './roof.ts';
import type { HalfId } from '../sim/powers.ts';
import type { Happening, World } from '../sim/world.ts';

/** What a step remembers, from its first tick. */
export interface Learned {
  /** Ticks since the step began, and ticks spent listening. */
  t: number;
  listened: number;
  /** Where the player was. */
  x: number; z: number;
}
export interface Step {
  /** What to do. {left} becomes the button for the left hand. */
  say: string;
  /** What it means, in a smaller line. */
  why?: string;
  /** Somebody by number, or a place, that wears a mark. */
  mark?: number | ((w: World) => { x: number; y: number; z: number } | null);
  /** Gets things ready. */
  begin?: (w: World) => void;
  done: (w: World, m: Learned) => boolean;
  /** Only with the basic powers, or only with all of them. */
  only?: 'basic' | 'all';
}
export interface Lesson {
  id: string;
  name: string;
  hands: readonly [HalfId, HalfId] | null;
  people: readonly Cast[];
  /** Where it starts, when that isn't the deck. */
  start?: typeof DECK;
  steps: readonly Step[];
}

/** What a lesson goes through, with the basic powers or with all of them. */
export const stepsFor = (plan: Lesson, basic: boolean): readonly Step[] => plan.steps.filter((s) => s.only !== (basic ? 'all' : 'basic'));

const did = (w: World, what: Happening['what'], who?: number): boolean => w.happened.some((e) => e.what === what && (who === undefined || e.who === who));
/** Turns somebody around, so that they don't see you, and makes them somebody who hunts you. */
const hunts = (w: World, id: number): void => {
  const p = w.people[id - 1];
  p.mind.sides.set(PLAYER, 'foe');
  p.mind.sees.delete(PLAYER);
  p.mind.wants = { do: 'post' };
  p.post = { x: p.x, y: p.y, z: p.z, yaw: Math.PI * 0 };
};
/** And makes them see you and fire, whatever happened to them before. */
const shoots = (w: World, id: number): void => {
  const p = w.people[id - 1];
  Object.assign(p, { down: false, health: p.kind.health, disarmed: false });
  p.mind.feels = { ...p.mind.temper };
  p.mind.sides.set(PLAYER, 'foe');
  p.mind.sees.set(PLAYER, 1);
  believe(p.mind, PLAYER, w.player.x, w.player.y, w.player.z, 1, w.tick);
};
/** Lessons take place on the roof across the canal. Here x is to the right of where you start and z how far away, both from 0. */
const on = (x: number, z: number): [number, number, number] => [DECK.x + x, DECK.y, DECK.z - z];
const guard = (x: number, z: number, yaw = 180): Cast => ({ kind: 'guard', at: on(x, z), yaw, side: 'none' });
const passerby = (x: number, z: number, yaw = 180, temper?: Cast['temper']): Cast => ({ kind: 'bystander', at: on(x, z), yaw, temper });
/** Somewhere on the course beside the deck. */
const along = (z: number, y = 0) => () => ({ x: COURSE.x, y: COURSE.y + y, z });

export const LESSONS: readonly Lesson[] = [
  {
    id: 'basics', name: 'First steps', hands: null, start: COURSE,
    people: [passerby(-8, 11.6, 90, { what: 'grief', much: 0.7 }), guard(-3.4, 14, 110)],
    steps: [
      { say: 'Walk to the light', mark: along(80.6), done: (w) => w.player.z < 82 },
      { say: 'Climb over with {jump}', why: 'Hold it in front of anything you could reach', mark: along(75.4), done: (w) => w.player.z < 76.5 },
      { say: 'Crawl under with {crouch}', mark: along(71.6), done: (w) => w.player.z < 72.5 },
      { say: 'Tap {dash} to dash', why: 'In the air too', mark: along(67.4), done: (w) => did(w, 'dash') },
      { only: 'all', say: 'Somebody is behind that wall. Hold {listen}', why: 'What they think and feel shows, even through walls', mark: 1, done: (_, m) => m.listened > 80 },
      { only: 'all', say: 'Go around, look at the guard and Spike him with {spike}', why: 'Three in a row go deep and break what he’s doing', mark: 2, done: (w) => did(w, 'crack') },
    ],
  },
  {
    id: 'lucid', name: 'Lucid', hands: ['hold', 'push'],
    people: [guard(-1.6, 13, 180), guard(3.6, 10, 190)],
    steps: [
      { say: 'Hold {jump} to Leap', why: 'The longer you hold it, the higher you go', done: (w) => did(w, 'leap') },
      { say: 'Press {jump} in mid-air to Fly', why: 'You fly where you look. Hold {sprint} to go faster, {crouch} to come down', done: (w) => did(w, 'soar') },
      { only: 'all', say: 'Leap, then press {crouch} in mid-air to Slam', why: 'The landing throws everybody around you', begin: land, done: (w) => did(w, 'slam') },
      { say: 'The guard is about to shoot. Hold {listen} for Bullet Time', why: 'The ring in the middle shows your focus. Everything you do uses it', mark: 1, begin: (w) => shoots(w, 1), done: (w, m) => w.powers.slow === 1 && m.listened > 50 },
      { say: 'Face the guard and hold {left} to Stop Bullets', why: 'Keep holding until they hang in the air', mark: 1, begin: (w) => shoots(w, 1), done: (w) => did(w, 'stopped') },
      { say: 'Stop them again, then press {right} to send them back', why: 'Keep {left} held while you press it', mark: 1, begin: (w) => shoots(w, 1), done: (w) => did(w, 'return') },
      { only: 'basic', say: 'Look at a guard and press {spike} to Strike', why: 'You lunge from a few steps away. It works from the air too', mark: (w) => w.people.find((p) => !p.down) ?? null, begin: calmDown, done: (w) => did(w, 'kick') },
      { only: 'all', say: 'Hold {left} on the other guard to lift him', why: 'Let go to drop him, or press {right} to throw him', mark: 2, begin: calmDown, done: (w) => did(w, 'thud') },
      { only: 'all', say: 'Tap {left} on a guard to take his gun', why: 'People without a gun are pulled to you', mark: (w) => w.people.find((p) => !p.down && !p.disarmed) ?? null, begin: calmDown, done: (w) => did(w, 'snatch') },
      { only: 'all', say: 'Press {right} at the ground to Push', why: 'It launches you. Aimed at people, it throws them', done: (w) => did(w, 'recoil') || did(w, 'push') },
    ],
  },
  {
    id: 'borrow', name: 'Borrow', hands: ['borrow', 'give'],
    people: [passerby(-4.2, 9.6, 180, { what: 'grief', much: 0.6 }), guard(-2.2, 11.6, 180), guard(-4.4, 16, 180)],
    steps: [
      { say: 'Point at her and press {left}', why: 'You take what she feels. It weighs on you now', mark: 1, begin: (w) => void (w.powers.thing = 'feeling'), done: (w) => did(w, 'take') },
      { say: 'Point at the guard and press {right}', why: 'It’s his now. A grieving guard lowers his gun', mark: 2, done: (w) => did(w, 'throw') },
      { say: 'Turn {next} until your hand shows a small figure', why: 'You can borrow four things. This one is a memory', done: (w) => w.powers.thing === 'memory' },
      { say: 'This one hunts you. Take his memory of you with {left}', why: 'He forgets you were ever here', mark: 3, begin: (w) => hunts(w, 3), done: (w) => w.powers.memory !== null },
      { say: 'Look at the ground, far from you, and press {right}', why: 'He remembers you there, and goes to look', done: (w) => did(w, 'lie') },
      { say: 'Turn {next} to the legs, and take hers with {left}', mark: 1, done: (w) => w.powers.thing === 'legs' && w.powers.wires.some((o) => o.a === PLAYER) },
      { say: 'Walk. She walks as you do', why: '{right} at somebody else ties the two together', done: (w, m) => length(w.player.x - m.x, w.player.z - m.z) > 3 },
      { say: 'Turn {next} to the eye, and press {left} at the guard', why: 'You look out of him, and walk him around', mark: 2, done: (w) => w.powers.ride !== null },
      { say: 'Press {left} at nobody to go home', done: (w) => w.powers.ride === null },
    ],
  },
  {
    id: 'suggest', name: 'Suggest', hands: ['whom', 'wish'],
    people: [guard(-3.8, 10, 180), guard(-2, 14, 200), passerby(1.6, 7.4, 150)],
    steps: [
      { say: 'Pick him with {left}', why: 'He stays picked until you pick somebody else', mark: 1, begin: (w) => void (w.powers.rough = false), done: (w) => w.powers.whom === 1 },
      { say: 'Point at the ground, away from him, and press {right}', why: 'He thinks it was his own idea', done: (w) => did(w, 'wish') && acts(w, 1, 'go') },
      { say: 'He’s still picked. Point at the other guard and press {right}', why: 'What you point at decides the verb. A person means talk', mark: 2, begin: calmDown, done: (w) => did(w, 'wish') && acts(w, 1, 'talk') },
      { say: 'Turn {next} to be rough', why: 'The same things now mean: attack, watch, lock, go away', done: (w) => w.powers.rough },
      { say: 'Point at the other guard and press {right}', why: 'Now it means attack', mark: 2, begin: calmDown, done: (w) => did(w, 'wish') && acts(w, 1, 'hit') },
      { say: 'Turn {next} back, pick her, and press {right} at two places in a row', why: 'Ideas wait their turn, so you can tell a whole story', mark: 3, begin: (w) => { calmDown(w); w.powers.whom = -1; }, done: (w) => w.people[2].mind.plans.length > 0 },
      { say: 'Now walk away from this spot', why: 'When they’re done, they look where the idea came from', done: (w, m) => length(w.player.x - m.x, w.player.z - m.z) > 5 },
    ],
  },
  {
    id: 'mirage', name: 'Mirage', hands: ['dream', 'send'],
    people: [{ kind: 'guard', at: on(-3.2, 10.5), yaw: 0 }, { kind: 'guard', at: on(6.4, 12), yaw: -60, side: 'none' }],
    steps: [
      { say: 'He hunts you. Hold {left}, look at the ground past him, and let go', why: 'He sees you there, and forgets you here', mark: 1, begin: (w) => { w.powers.shape = 'you'; hunts(w, 1); }, done: (w) => w.powers.mirages.some((m) => m.shape === 'you') },
      { say: 'Look somewhere else and press {right}', why: 'It walks there, and he follows. If he touches it, set down another', done: (w) => did(w, 'send') },
      { say: 'Turn {next} to the wall. Set it down between you and him', why: 'He can’t see through it, and stops at it', begin: (w) => { w.powers.mirages = []; }, mark: 1, done: (w) => hides(w, w.people[0], w.player.x, w.player.y + 1.2, w.player.z) },
      { say: 'Turn {next} to the beast. Set it down where he can see it', why: 'He runs. Touching it would break it, and that hurts you', mark: 1, begin: (w) => { w.powers.mirages = []; }, done: (w) => ruling(w.people[0].mind) === 'fear' },
      { say: 'Turn {next} to the veil, and stand in it', why: 'From outside, nobody is in there', done: (w) => w.powers.mirages.some((m) => m.shape === 'veil' && length(m.x - w.player.x, m.z - w.player.z) < VEIL) },
    ],
  },
  {
    id: 'choir', name: 'Choir', hands: ['join', 'conduct'],
    people: [passerby(-4.4, 9, 180), passerby(-3, 10, 180, { what: 'grief', much: 0.45 }), passerby(-1.7, 8.8, 180, { what: 'calm', much: 0.4 }), { kind: 'officer', at: on(2.6, 7.4), yaw: 180, side: 'none' }],
    steps: [
      { say: 'Gather her with {left}', why: 'She sings along with you, and follows', mark: 1, done: (w) => sings(w, w.people[0]) },
      { say: 'Gather the other two', why: 'Each one slows you a little, and what hurts them hurts you', mark: (w) => w.people.slice(1, 3).find((p) => !sings(w, p)) ?? null, done: (w) => w.powers.choir.length >= 3 },
      { say: 'Look at the ground over there and tap {right}', why: 'All of them go at once', done: (w) => did(w, 'order') && w.people.some((p) => acts(w, p.id, 'go')) },
      { say: 'Look at your own feet and tap {right}', why: 'All of them come back', done: (w) => did(w, 'order') && w.people.some((p) => acts(w, p.id, 'follow')) },
      { say: 'Walk them up to the helmet. Hold {right}, then let go', why: 'Four voices at once knock a helmet off, and break doors open', mark: 4, done: (w) => did(w, 'shout') && w.people[3].daze > 0 },
    ],
  },
  {
    id: 'mix', name: 'Mixed hands', hands: ['take', 'throw'],
    people: [passerby(-4, 10, 180, { what: 'grief', much: 0.6 }), guard(-2.4, 12.4, 180)],
    steps: [
      { say: 'Walk to a stand on the right', why: 'Each holds two halves, one for each hand', mark: () => ({ x: 15.7, y: DECK.y + 1.6, z: 83.6 }), done: (w) => length(w.player.x - 15.7, w.player.z - 84) < 2.4 },
      { say: 'Take only its left half with {left}, or only its right one with {right}', why: 'Your other hand keeps what it had', done: (w) => did(w, 'pick') },
      { say: 'Try it on these two', why: 'Halves of different kits work together. {use} at a stand takes both', mark: 2, done: (w, m) => m.t > 60 && w.happened.some((e) => ['take', 'throw', 'tie', 'knot', 'lie', 'trade', 'forget', 'echo', 'enter', 'twitch', 'wish', 'join', 'dream'].includes(e.what)) },
    ],
  },
];

function acts(w: World, id: number, act: string): boolean {
  const { mind } = w.people[id - 1];
  return (mind.wants.do === 'wish' && mind.wants.act === act) || mind.plans.some((p) => p.act === act);
}
/** Both feet on the ground, and a full store. */
function land(w: World): void {
  w.player.flying = false;
  w.player.lift = 1;
}
/** The last idea ends, so that the next one is seen at once. */
function calmDown(w: World): void {
  for (const p of w.people) {
    p.mind.plans = [];
    p.mind.wary = 0;
    p.mind.sides.set(PLAYER, 'none');
    p.health = p.kind.health;
    p.down = false;
    if (p.mind.wants.do === 'wish') p.mind.wants = { do: 'post' };
  }
}
