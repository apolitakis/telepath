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
  /** What to do: the button and the action, as an instruction. {left} becomes the button for the left hand. Wording: `docs/WRITING.md`. */
  say: string;
  /** What that does, in a smaller line. */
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
/** About a second of the stream. Nobody has to be left standing for it. */
const poured = (w: World): boolean => (w.powers.flow?.t ?? 0) > 60 || did(w, 'brim');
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
    id: 'basics', name: 'Basics', hands: null, start: COURSE,
    people: [passerby(-8, 11.6, 90, { what: 'grief', much: 0.7 }), guard(-3.4, 14, 110)],
    steps: [
      { say: 'Walk to the marker', mark: along(80.6), done: (w) => w.player.z < 82 },
      { say: 'Hold {jump} to climb over', why: 'Works on any ledge within reach', mark: along(75.4), done: (w) => w.player.z < 76.5 },
      { say: 'Hold {crouch} to crouch under', mark: along(71.6), done: (w) => w.player.z < 72.5 },
      { say: 'Tap {dash} to Dash', why: 'Also works in mid-air', mark: along(67.4), done: (w) => did(w, 'dash') },
      { only: 'all', say: 'Hold {listen} to Listen', why: 'Shows nearby thoughts and emotions, even through walls', mark: 1, done: (_, m) => m.listened > 80 },
      { only: 'all', say: 'Aim at the guard and press {spike} to Spike 3 times', why: 'Three Spikes in a row stun the target and interrupt them', mark: 2, done: (w) => did(w, 'crack') },
    ],
  },
  {
    id: 'lucid', name: 'Lucid', hands: ['hold', 'push'],
    people: [guard(-1.6, 13, 180), guard(3.6, 10, 190)],
    steps: [
      { say: 'Hold {jump} to Leap', why: 'The longer you hold it, the higher you go', done: (w) => did(w, 'leap') },
      { say: 'Press {jump} in mid-air to Fly', why: 'You fly where you look. Hold {sprint} to boost, {crouch} to descend', done: (w) => did(w, 'soar') },
      { only: 'all', say: 'Leap, then press {crouch} in mid-air to Slam', why: 'The landing knocks back everyone nearby', begin: land, done: (w) => did(w, 'slam') },
      { say: 'Hold {listen} for Bullet Time', why: 'The ring at the crosshair shows your Focus. Every power drains it', mark: 1, begin: (w) => shoots(w, 1), done: (w, m) => w.powers.slow === 1 && m.listened > 50 },
      { say: 'Face the guard and hold {left} to Stop Bullets', why: 'Keep holding until the bullets hang in the air', mark: 1, begin: (w) => shoots(w, 1), done: (w) => did(w, 'stopped') },
      { say: 'Stop the bullets again, then press {right} to return them', why: 'Keep {left} held while you press {right}', mark: 1, begin: (w) => shoots(w, 1), done: (w) => did(w, 'return') },
      { only: 'basic', say: 'Aim at the other guard and press {right} to Burst', why: 'Strongest up close. Everyone in front of you is hit', mark: 2, begin: fresh, done: (w) => did(w, 'bloom') && w.people[1].soak > 0.3 },
      { only: 'basic', say: 'Hold {right} on a guard to Stream', why: 'Fills them with color. A full target bursts onto everyone nearby', mark: (w) => w.people.find((p) => !p.down) ?? null, begin: fresh, done: poured },
      { only: 'basic', say: 'Hold {orb}, then release to throw a Black Hole', why: 'The longer you hold it, the larger it gets. It pulls everyone nearby into the blast', mark: (w) => w.people.find((p) => !p.down) ?? null, begin: fresh, done: (w) => did(w, 'nova') },
      { only: 'basic', say: 'Aim at a guard and press {spike} to Strike', why: 'You lunge from a few steps away. Also works in mid-air', mark: (w) => w.people.find((p) => !p.down) ?? null, begin: calmDown, done: (w) => did(w, 'kick') },
      { only: 'all', say: 'Hold {left} on the other guard to lift them', why: 'Release to drop them, or press {right} to throw them', mark: 2, begin: calmDown, done: (w) => did(w, 'thud') },
      { only: 'all', say: 'Tap {left} on a guard to take their weapon', why: 'Unarmed targets are pulled toward you', mark: (w) => w.people.find((p) => !p.down && !p.disarmed) ?? null, begin: calmDown, done: (w) => did(w, 'snatch') },
      { only: 'all', say: 'Press {right} at the ground to Push', why: 'Pushing the ground launches you. Pushing people throws them', done: (w) => did(w, 'recoil') || did(w, 'push') },
    ],
  },
  {
    id: 'vivid', name: 'Vivid', hands: ['pour', 'burst'],
    people: [guard(-3.2, 8, 180), guard(1.2, 9, 180), guard(2.8, 10, 190)],
    steps: [
      { say: 'Aim at the guard on the left and press {right} to Burst', why: 'Strongest up close. Everyone in front of you is hit', mark: 1, done: (w) => did(w, 'bloom') && w.people[0].soak > 0.3 },
      { say: 'Hold {left} on another guard to Stream', why: 'Fills them with color. A full target bursts onto everyone nearby', mark: 2, done: poured },
      { say: 'Press {right} at the ground in mid-air', why: 'The Burst carries you higher', begin: land, done: (w) => did(w, 'bloom') && w.player.vy > 2 },
    ],
  },
  {
    id: 'borrow', name: 'Borrow', hands: ['borrow', 'give'],
    people: [passerby(-4.2, 9.6, 180, { what: 'grief', much: 0.6 }), guard(-2.2, 11.6, 180), guard(-4.4, 16, 180)],
    steps: [
      { say: 'Aim at the bystander and press {left} to take their emotion', why: 'You now carry their grief, and it affects you', mark: 1, begin: (w) => void (w.powers.thing = 'feeling'), done: (w) => did(w, 'take') },
      { say: 'Aim at the guard and press {right} to give it', why: 'A grieving guard lowers their weapon', mark: 2, done: (w) => did(w, 'throw') },
      { say: 'Use {next} to switch mode to Memory', why: 'Borrow has four modes: Emotion, Memory, Legs and Self', done: (w) => w.powers.thing === 'memory' },
      { say: 'Press {left} on the hostile guard to take their memory of you', why: 'The guard forgets you were here', mark: 3, begin: (w) => hunts(w, 3), done: (w) => w.powers.memory !== null },
      { say: 'Aim at the ground far away and press {right} to place it', why: 'The guard remembers you there and goes to investigate', done: (w) => did(w, 'lie') },
      { say: 'Switch to Legs with {next}, then press {left} on the bystander', mark: 1, done: (w) => w.powers.thing === 'legs' && w.powers.wires.some((o) => o.a === PLAYER) },
      { say: 'Walk around', why: 'The bystander moves when you move. {right} on another target links the two', done: (w, m) => length(w.player.x - m.x, w.player.z - m.z) > 3 },
      { say: 'Switch to Self with {next}, then press {left} on the guard', why: 'You see through the guard’s eyes and control their movement', mark: 2, done: (w) => w.powers.ride !== null },
      { say: 'Press {left} on empty space to return to your body', done: (w) => w.powers.ride === null },
    ],
  },
  {
    id: 'suggest', name: 'Suggest', hands: ['whom', 'wish'],
    people: [guard(-3.8, 10, 180), guard(-2, 14, 200), passerby(1.6, 7.4, 150)],
    steps: [
      { say: 'Press {left} on the guard to select them', why: 'They stay selected until you select someone else', mark: 1, begin: (w) => void (w.powers.rough = false), done: (w) => w.powers.whom === 1 },
      { say: 'Aim at the ground away from the guard and press {right}', why: 'The guard walks there and believes it was their own idea', done: (w) => did(w, 'wish') && acts(w, 1, 'go') },
      { say: 'Aim at the other guard and press {right}', why: 'What you aim at sets the command. A person means Talk', mark: 2, begin: calmDown, done: (w) => did(w, 'wish') && acts(w, 1, 'talk') },
      { say: 'Use {next} to switch to Hostile commands', why: 'The same targets now mean Attack, Watch, Lock and Go Away', done: (w) => w.powers.rough },
      { say: 'Aim at the other guard and press {right} again', why: 'A person now means Attack', mark: 2, begin: calmDown, done: (w) => did(w, 'wish') && acts(w, 1, 'hit') },
      { say: 'Switch back with {next}, select the bystander, then press {right} on two places', why: 'Commands queue and run in order', mark: 3, begin: (w) => { calmDown(w); w.powers.whom = -1; }, done: (w) => w.people[2].mind.plans.length > 0 },
      { say: 'Move away from this spot', why: 'When a command ends, the target looks for where it came from', done: (w, m) => length(w.player.x - m.x, w.player.z - m.z) > 5 },
    ],
  },
  {
    id: 'mirage', name: 'Mirage', hands: ['dream', 'send'],
    people: [{ kind: 'guard', at: on(-3.2, 10.5), yaw: 0 }, { kind: 'guard', at: on(6.4, 12), yaw: -60, side: 'none' }],
    steps: [
      { say: 'Hold {left}, aim at the ground past the guard, then release', why: 'Places a Decoy. The guard sees you there and loses track of you', mark: 1, begin: (w) => { w.powers.shape = 'you'; hunts(w, 1); }, done: (w) => w.powers.mirages.some((m) => m.shape === 'you') },
      { say: 'Aim somewhere else and press {right} to move the Decoy', why: 'The guard follows it. If they touch it, it breaks', done: (w) => did(w, 'send') },
      { say: 'Switch to Wall with {next}, then place it between you and the guard', why: 'Blocks the guard’s sight and path', begin: (w) => { w.powers.mirages = []; }, mark: 1, done: (w) => hides(w, w.people[0], w.player.x, w.player.y + 1.2, w.player.z) },
      { say: 'Switch to Beast with {next}, then place it in the guard’s view', why: 'Anyone who sees it flees. A broken illusion damages you', mark: 1, begin: (w) => { w.powers.mirages = []; }, done: (w) => ruling(w.people[0].mind) === 'fear' },
      { say: 'Switch to Veil with {next}, place it, and stand inside', why: 'You are invisible from outside the Veil', done: (w) => w.powers.mirages.some((m) => m.shape === 'veil' && length(m.x - w.player.x, m.z - w.player.z) < VEIL) },
    ],
  },
  {
    id: 'choir', name: 'Choir', hands: ['join', 'conduct'],
    people: [passerby(-4.4, 9, 180), passerby(-3, 10, 180, { what: 'grief', much: 0.45 }), passerby(-1.7, 8.8, 180, { what: 'calm', much: 0.4 }), { kind: 'officer', at: on(2.6, 7.4), yaw: 180, side: 'none' }],
    steps: [
      { say: 'Press {left} on the bystander to Gather them', why: 'They join your choir and follow you', mark: 1, done: (w) => sings(w, w.people[0]) },
      { say: 'Gather the other two bystanders', why: 'Each member slows you slightly, and you share their damage', mark: (w) => w.people.slice(1, 3).find((p) => !sings(w, p)) ?? null, done: (w) => w.powers.choir.length >= 3 },
      { say: 'Aim at the ground and tap {right}', why: 'The whole choir moves there', done: (w) => did(w, 'order') && w.people.some((p) => acts(w, p.id, 'go')) },
      { say: 'Aim at your feet and tap {right}', why: 'The choir returns to you', done: (w) => did(w, 'order') && w.people.some((p) => acts(w, p.id, 'follow')) },
      { say: 'Lead them to the officer, then hold and release {right} to Shout', why: 'A Shout from four voices knocks off helmets and breaks doors', mark: 4, done: (w) => did(w, 'shout') && w.people[3].daze > 0 },
    ],
  },
  {
    id: 'mix', name: 'Custom Loadout', hands: ['take', 'throw'],
    people: [passerby(-4, 10, 180, { what: 'grief', much: 0.6 }), guard(-2.4, 12.4, 180)],
    steps: [
      { say: 'Walk to a power stand on the right', why: 'Each stand holds two powers, one for each hand', mark: () => ({ x: 15.7, y: DECK.y + 1.6, z: 83.6 }), done: (w) => length(w.player.x - 15.7, w.player.z - 84) < 2.4 },
      { say: 'Press {left} or {right} to equip one hand only', why: 'Your other hand keeps its current power', done: (w) => did(w, 'pick') },
      { say: 'Try your powers on these two targets', why: 'Powers from different sets work together. {use} at a stand equips both', mark: 2, done: (w, m) => m.t > 60 && w.happened.some((e) => ['take', 'throw', 'tie', 'knot', 'lie', 'trade', 'forget', 'echo', 'enter', 'twitch', 'wish', 'join', 'dream'].includes(e.what)) },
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
/** Everybody is up again, without a drop on them. */
function fresh(w: World): void {
  calmDown(w);
  for (const p of w.people) p.soak = 0;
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
