import { length } from '../sim/math.ts';
import { believe, PLAYER } from '../sim/mind.ts';
import type { Cast } from '../sim/people.ts';
import type { HalfId, Powers } from '../sim/powers.ts';
import type { BUTTON } from '../sim/input.ts';
import type { Place, World } from '../sim/world.ts';
import { KITS } from './kits.ts';
import { DECK } from './roof.ts';

/** Somebody by number, or a place. */
export type Aim = number | readonly [x: number, y: number, z: number];

/** One thing an invisible player does, and what is said about it. */
export interface Move {
  /** Gets things ready, unseen. */
  first?: (w: World) => void;
  /** What to press and what it does, with the button as {left}. It stays until the next one. Wording: `docs/WRITING.md`. */
  say?: string;
  why?: string;
  /** Where to look, before and while pressing. */
  at?: Aim | ((w: World) => Aim);
  press?: keyof typeof BUTTON;
  /** Ticks it stays pressed. 3 is a tap. */
  hold?: number;
  /** Held all along with it, from the moment the eyes set out. */
  also?: keyof typeof BUTTON;
  /** Lets go early when this has happened. */
  enough?: (w: World) => boolean;
  /** Where the eyes go while it's pressed. */
  drag?: Aim;
  /** Right and ahead, from -1 to 1, from the press until the wait is over. */
  walk?: readonly [right: number, ahead: number];
  /** What to look at afterwards. */
  after?: Aim | ((w: World) => Aim);
  /** Ticks until the next move. */
  wait?: number;
  /** Goes on early when this has happened. */
  until?: (w: World) => boolean;
}

export interface Scene {
  id: string;
  /** The system it belongs to, or nothing for what every system has. */
  system: string;
  name: string;
  hands: readonly [HalfId, HalfId] | null;
  where: 'roof' | 'plaza';
  start: NonNullable<Place['start']>;
  people: readonly Cast[];
  /** What the wheel is set to, and who is already picked. */
  set?: Partial<Pick<Powers, 'thing' | 'rough' | 'shape' | 'whom'>>;
  moves: readonly Move[];
  /** Only with the basic powers, or only with all of them. */
  only?: 'basic' | 'all';
}

/** On the roof, x is to the right of the middle and z how far off, both from 0. */
const on = (x: number, z: number): [number, number, number] => [DECK.x + x, DECK.y, DECK.z - z];
const guard = (x: number, z: number, yaw = 180, temper?: Cast['temper']): Cast => ({ kind: 'guard', at: on(x, z), yaw, side: 'none', temper });
const passerby = (x: number, z: number, yaw = 180, temper?: Cast['temper']): Cast => ({ kind: 'bystander', at: on(x, z), yaw, temper });
const officer = (x: number, z: number, yaw = 180): Cast => ({ kind: 'officer', at: on(x, z), yaw, side: 'none' });
const hands = (id: string): readonly [HalfId, HalfId] => {
  const { left, right } = KITS.find((k) => k.id === id)!;
  return [left, right];
};
/** Makes them somebody who hunts you: looking away, or on the way to where they think you are. */
const hunts = (id: number, x?: number, z = 0) => (w: World): void => {
  const p = w.people[id - 1];
  p.mind.sides.set(PLAYER, 'foe');
  p.mind.sees.delete(PLAYER);
  p.mind.wants = { do: 'post' };
  p.post = { x: p.x, y: p.y, z: p.z, yaw: p.yaw };
  if (x !== undefined) believe(p.mind, PLAYER, DECK.x + x, DECK.y, DECK.z - z, 0.8, w.tick);
};
/** Makes them somebody who sees you and fires. */
const shoots = (id: number) => (w: World): void => {
  const p = w.people[id - 1];
  p.mind.sides.set(PLAYER, 'foe');
  p.mind.sees.set(PLAYER, 1);
  believe(p.mind, PLAYER, w.player.x, w.player.y, w.player.z, 1, w.tick);
};
const middle = (a: number, b: number) => (w: World): Aim => {
  const [p, q] = [w.people[a - 1], w.people[b - 1]];
  return [(p.x + q.x) / 2, p.y + 1.2, (p.z + q.z) / 2];
};
const feet = (w: World): Aim => [w.player.x, w.player.y, w.player.z - 0.3];
const NOBODY: Aim = [DECK.x, 90, DECK.z - 40];

type Loose = Omit<Scene, 'where' | 'start' | 'system' | 'hands'> & Partial<Pick<Scene, 'where' | 'start' | 'hands'>>;
const scenes = (system: string, list: readonly Loose[], kit = system): Scene[] => list.map((s) => ({ where: 'roof', start: { ...DECK, z: DECK.z - 1 }, system, hands: kit ? hands(kit) : null, ...s }));

/** What the demonstration shows, in order, with the basic powers or with all of them. */
export const scenesFor = (basic: boolean): readonly Scene[] => DEMO.filter((s) => (basic ? s.system === 'lucid' && s.only !== 'all' : s.only !== 'basic'));

export const DEMO: readonly Scene[] = [
  ...scenes('', [
    {
      id: 'listen', name: 'Listen', people: [passerby(-2.4, 7, 200, { what: 'grief', much: 0.7 }), guard(0.4, 9, 150), passerby(3, 8, 170, { what: 'calm', much: 0.6 })],
      moves: [
        { say: 'Hold {listen} to Listen', why: 'Shows thoughts and emotions, even through walls', at: 1, press: 'listen', hold: 170, drag: 3, wait: 30 },
      ],
    },
    {
      id: 'spike', name: 'Spike', people: [guard(0, 7)],
      moves: [
        { say: 'Press {spike} to Spike a target', why: 'Deals damage and interrupts their action', at: 1, press: 'spike', wait: 26 },
        { say: 'Land three Spikes in a row', why: 'The third hit stuns the target', at: 1, press: 'spike', wait: 26 },
        { at: 1, press: 'spike', after: 1, wait: 150 },
      ],
    },
  ]),
  ...scenes('lucid', [
    {
      id: 'leap', name: 'Leap', people: [guard(-1.8, 7.5, 150), guard(1.6, 8.4, 200), passerby(0.2, 10.4, 180)],
      moves: [
        { say: 'Hold {jump} to Leap', why: 'The longer you hold it, the higher you go', at: on(0, 8), press: 'jump', hold: 40, walk: [0, 0.75], wait: 130, after: on(0, 9) },
      ],
    },
    {
      id: 'slam', name: 'Slam', only: 'all', people: [guard(-1.8, 7.5, 150), guard(1.6, 8.4, 200), passerby(0.2, 10.4, 180)],
      moves: [
        { say: 'Leap first', why: 'The higher you are, the harder you land', at: on(0, 8), press: 'jump', hold: 40, walk: [0, 0.75], wait: 6, after: on(0, 9) },
        { say: 'Press {crouch} in mid-air to Slam', why: 'The landing knocks back everyone nearby', at: on(0, 9.4), press: 'crouch', hold: 6, after: on(0, 12), wait: 130 },
      ],
    },
    {
      id: 'fly', name: 'Fly', where: 'plaza', start: { x: 2, y: 0, z: 12, yaw: 0.1 }, people: [],
      moves: [
        { say: 'Press {jump} in mid-air to Fly', why: 'You fly where you look', at: [0, 10, -10], press: 'jump', hold: 16, wait: 0 },
        { at: [0, 12, -10], press: 'jump', wait: 110, walk: [0, 1] },
        { say: 'Land to refill your Focus', why: 'Without Focus you fall', at: [4, 2, -12], walk: [0.5, 0.8], wait: 130, after: [-6, 3, -14] },
      ],
    },
    {
      id: 'crawl', name: 'Bullet Time', people: [guard(0, 12)],
      moves: [
        { first: shoots(1), say: 'The guard sees you', at: 1, after: 1, wait: 400, until: (w) => w.shots.length > 0 && length(w.shots[0].x - w.player.x, w.shots[0].z - w.player.z) < 9 },
        { say: 'Hold {listen} for Bullet Time', why: 'You stay faster than everyone else', at: 1, also: 'listen', press: 'listen', hold: 46, walk: [1, 0], after: 1, wait: 90 },
      ],
    },
    {
      id: 'stop', name: 'Stop Bullets', people: [guard(0.4, 10)],
      moves: [
        { first: shoots(1), say: 'The guard is about to shoot', at: 1, after: 1, wait: 300, until: (w) => w.people[0].gun.phase === 'aim' && w.people[0].gun.t < 30 },
        { say: 'Hold {left} to Stop Bullets', why: 'The bullets hang in the air while you hold', at: 1, press: 'left', hold: 400, enough: (w) => w.shots.filter((s) => s.held).length > 2 && w.shots.every((s) => s.held), wait: 0 },
        { say: 'Press {right} to return them', why: 'Each bullet hits whoever fired it', at: 1, also: 'left', press: 'right', after: 1, wait: 130 },
      ],
    },
    {
      id: 'burst', name: 'Burst', only: 'basic', people: [guard(-1, 6, 180), guard(0.6, 6.6, 190), passerby(-0.2, 9.5)],
      moves: [
        { say: 'Press {right} to Burst', why: 'Strongest up close. Everyone in front of you is hit', at: 2, press: 'right', after: 2, wait: 150 },
      ],
    },
    {
      id: 'stream', name: 'Stream', only: 'basic', people: [guard(-0.6, 9.2, 180), guard(1.3, 9.8, 190), officer(3, 10.6)],
      moves: [
        { say: 'Hold {right} to Stream', why: 'Fills a target with color. A full target bursts onto everyone nearby', at: 1, press: 'right', hold: 200, enough: (w) => w.people.some((p) => p.down), after: 2, wait: 170 },
      ],
    },
    {
      id: 'orb', name: 'Black Hole', only: 'basic', people: [guard(-1.7, 11.5, 180), guard(1.5, 12.5, 190), passerby(0.2, 15)],
      moves: [
        { say: 'Hold {orb} to form a Black Hole', why: 'The longer you hold it, the larger it gets', at: on(0, 12), press: 'orb', hold: 46, after: on(0, 12), wait: 20 },
        { say: 'Release to throw it', why: 'It pulls everyone nearby into the blast', at: on(0, 12), wait: 150 },
      ],
    },
    {
      id: 'strike', name: 'Strike', only: 'basic', people: [guard(-1.6, 7, 180), guard(1.8, 9, 200)],
      moves: [
        { say: 'Press {spike} to Strike', why: 'You lunge at the target you aim at', at: 1, press: 'spike', after: 1, wait: 110 },
        { say: 'Strike also works in mid-air', at: 2, press: 'jump', hold: 26, wait: 4 },
        { at: 2, press: 'spike', after: 2, wait: 150 },
      ],
    },
    {
      id: 'lift', name: 'Hold', only: 'all', people: [guard(-2.4, 6.6, 170), guard(3.4, 9, 200)],
      moves: [
        { say: 'Hold {left} on a target to lift them', why: 'Helmets do not protect against it', at: 1, press: 'left', hold: 100, drag: [DECK.x - 1.6, DECK.y + 2.9, DECK.z - 5], wait: 0 },
        { say: 'Press {right} to throw them', at: 2, also: 'left', press: 'right', after: 2, wait: 170 },
      ],
    },
    {
      id: 'push', name: 'Push', only: 'all', people: [guard(-1, 6, 180), guard(0.8, 6.8, 190), officer(0, 8.4)],
      moves: [
        { say: 'Press {right} on a target to Push them', why: 'Also hits anyone standing beside them', at: 2, press: 'right', after: 2, wait: 120 },
        { say: 'Press {right} at the ground to launch yourself', at: feet, press: 'right', after: on(0, 12), wait: 75 },
      ],
    },
    {
      id: 'snatch', name: 'Disarm', only: 'all', people: [guard(-0.4, 5.6, 180)],
      moves: [
        { say: 'Tap {left} on a guard to take their weapon', at: 1, press: 'left', after: 1, wait: 70 },
        { say: 'Dash into the guard with {dash} to Strike', why: 'The hit sends them flying', at: 1, walk: [0, 1], after: 1, wait: 90, until: (w) => length(w.people[0].x - w.player.x, w.people[0].z - w.player.z) < 4 },
        { at: 1, press: 'dash', walk: [0, 1], after: 1, wait: 140 },
      ],
    },
  ]),
  ...scenes('vivid', [
    {
      id: 'bloom', name: 'Burst', people: [guard(-1, 6, 180), guard(0.6, 6.6, 190), passerby(-0.2, 9.5)],
      moves: [
        { say: 'Press {right} to Burst', why: 'Strongest up close. Everyone in front of you is hit', at: 2, press: 'right', after: 2, wait: 120 },
        { say: 'Press {right} at the ground to launch yourself', at: feet, press: 'right', after: on(0, 12), wait: 75 },
      ],
    },
    {
      id: 'pour', name: 'Stream', people: [guard(-0.6, 7, 180), guard(1.1, 7.8, 190), officer(2.5, 9)],
      moves: [
        { say: 'Hold {left} to Stream', why: 'Fills a target with color. A full target bursts onto everyone nearby', at: 1, press: 'left', hold: 200, enough: (w) => w.people.filter((p) => p.down).length > 1, after: 2, wait: 170 },
      ],
    },
  ]),
  ...scenes('borrow', [
    {
      id: 'feeling', name: 'Emotion', people: [passerby(-2.4, 7, 180, { what: 'grief', much: 0.7 }), guard(1.6, 9, 180)],
      set: { thing: 'feeling' },
      moves: [
        { say: 'Press {left} to take the bystander’s grief', why: 'You carry it now, and it affects you', at: 1, press: 'left', after: 1, wait: 110 },
        { say: 'Press {right} to give it to the guard', why: 'A grieving guard lowers their weapon', at: 2, press: 'right', after: 2, wait: 190 },
      ],
    },
    {
      id: 'memory', name: 'Memory', people: [guard(-3, 7, 0)],
      set: { thing: 'memory' },
      moves: [
        { first: hunts(1, 5, 14), say: 'The guard is searching for you in the wrong place', at: 1, after: 1, wait: 60 },
        { say: 'Press {left} to take their memory of you', why: 'The guard forgets you were here', at: 1, press: 'left', after: 1, wait: 110 },
        { say: 'Press {right} to place it somewhere else', why: 'The guard remembers you there and investigates', at: on(-5.4, 14), press: 'right', after: 1, wait: 230 },
      ],
    },
    {
      id: 'legs', name: 'Legs', people: [passerby(-2, 6.4, 180), guard(3.4, 9, 200)],
      set: { thing: 'legs' },
      moves: [
        { say: 'Press {left} to take a target’s legs', at: 1, press: 'left', after: 1, wait: 40 },
        { say: 'The target moves when you move', why: 'Stand still to release them', at: 1, walk: [0.8, 0], after: 1, wait: 85 },
        { at: 1, walk: [-0.8, 0], after: 1, wait: 85 },
        { say: 'Press {right} to give the legs to the guard', why: 'The two targets walk to each other', at: 2, press: 'right', after: middle(1, 2), wait: 190 },
      ],
    },
    {
      id: 'self', name: 'Self', people: [guard(-2, 8, 180), passerby(2.6, 9.4, 180)],
      set: { thing: 'self' },
      moves: [
        { say: 'Press {left} to see through the guard’s eyes', why: 'Your own body stays behind, unprotected', at: 1, press: 'left', after: [DECK.x + 1, DECK.y + 1.4, DECK.z - 4], wait: 60 },
        { say: 'Move to control the guard', at: [DECK.x + 2, DECK.y + 1.4, DECK.z - 3], walk: [0, 0.7], wait: 70 },
        { say: 'Press {right} on another target to swap their bodies', why: 'The two trade places, and you return to your body', at: 2, press: 'right', after: middle(1, 2), wait: 190 },
      ],
    },
  ]),
  ...scenes('suggest', [
    {
      id: 'go', name: 'Go There', people: [guard(-2, 8, 180)],
      set: { rough: false },
      moves: [
        { say: 'Press {left} to select a target', at: 1, press: 'left', after: 1, wait: 40 },
        { say: 'Aim at a place and press {right}', why: 'The guard goes there and believes it was their own idea', at: on(2, 9), press: 'right', after: 1, wait: 600, until: (w) => w.happened.some((e) => e.what === 'wonder') },
        { say: 'Afterward, the guard looks for the source', why: 'This is the cost of Suggest', at: 1, after: 1, wait: 170 },
      ],
    },
    {
      id: 'talk', name: 'Talk', people: [guard(-3.6, 8, 180), guard(3, 10, 200)],
      set: { rough: false, whom: 1 },
      moves: [
        { say: 'Aim at another person and press {right}', why: 'Guards who are talking stop watching the door', at: 2, press: 'right', after: 1, wait: 260 },
      ],
    },
    {
      id: 'follow', name: 'Follow', people: [passerby(-3, 10, 150)],
      set: { rough: false, whom: 1 },
      moves: [
        { say: 'Aim at your feet and press {right}', why: 'The target follows you', at: feet, press: 'right', after: 1, wait: 150 },
        { at: 1, walk: [-0.6, -0.5], after: 1, wait: 100 },
      ],
    },
    {
      id: 'rest', name: 'Rest', people: [guard(0.6, 7.4, 180)],
      set: { rough: false, whom: 1 },
      moves: [
        { say: 'Press {right} on the selected target', why: 'The target sits down and sees nothing for a while', at: 1, press: 'right', after: 1, wait: 230 },
      ],
    },
    {
      id: 'hit', name: 'Attack', people: [guard(-3.4, 8, 180), guard(3.2, 10, 190)],
      set: { rough: false, whom: 1 },
      moves: [
        { say: 'Use {next} to switch to Hostile commands', why: 'The same input now gives a different command', at: 2, press: 'next', wait: 60 },
        { say: 'Aim at the other guard and press {right}', at: 2, press: 'right', after: middle(1, 2), wait: 300 },
      ],
    },
    {
      id: 'leave', name: 'Go Away', people: [guard(-0.6, 6, 180)],
      set: { rough: true, whom: 1 },
      moves: [
        { say: 'With Hostile commands, aim at your feet and press {right}', why: 'The target moves away from you', at: feet, press: 'right', after: 1, wait: 230 },
      ],
    },
    {
      id: 'door', name: 'Open or Lock', where: 'plaza', start: { x: -2.6, y: 0, z: -9.6, yaw: 0.2 }, people: [{ kind: 'guard', at: [0.8, 0, -13.2], yaw: 180, side: 'none' }],
      set: { rough: false, whom: 1 },
      moves: [
        { say: 'Aim at a door and press {right}', why: 'Anyone can open a door. Guards can also unlock them', at: [-4, 1.2, -16], press: 'right', after: 1, wait: 190 },
        { at: 1, press: 'next', wait: 20 },
        { say: 'With Hostile commands, the target locks it', why: 'Only characters with a key can get through', at: [-4.95, 1.4, -16], press: 'right', after: 1, wait: 190 },
      ],
    },
    {
      id: 'plans', name: 'Command Queue', people: [passerby(-3, 7.4, 180), guard(4, 12, 180)],
      set: { rough: false, whom: 1 },
      moves: [
        { say: 'Press {right} on one place', at: on(1.5, 6), press: 'right', after: on(-1, 12), wait: 4 },
        { say: 'Then press {right} on the next', why: 'Commands queue and run in order', at: on(-1, 12), press: 'right', after: 2, wait: 4 },
        { at: 2, press: 'right', after: 1, wait: 800, until: (w) => { const { wants } = w.people[0].mind; return wants.do === 'wish' && wants.act === 'talk' && wants.there > 110; } },
      ],
    },
  ]),
  ...scenes('mirage', [
    {
      id: 'you', name: 'Decoy', people: [guard(-2, 7, 0)],
      set: { shape: 'you' },
      moves: [
        { first: hunts(1), say: 'Hold {left}, aim at the ground, then release', why: 'The guard sees you there and loses track of you', at: on(2.4, 11), press: 'left', hold: 30, after: 1, wait: 110 },
        { say: 'Press {right} to move the Decoy', why: 'If the guard touches it, it breaks and you take damage', at: on(-5, 16), press: 'right', after: 1, wait: 220 },
      ],
    },
    {
      id: 'wall', name: 'Wall', people: [guard(0, 11)],
      set: { shape: 'wall' },
      moves: [
        { say: 'Hold {left} to place a Wall', why: 'Only minds perceive it. It blocks their sight and path', at: on(0, 5), press: 'left', hold: 24, after: 1, wait: 70 },
        { first: hunts(1, 0, 3), say: 'The guard searches for you, and the Wall blocks them', why: 'Hold {listen} to see the guard through it', at: 1, wait: 50 },
        { at: 1, press: 'listen', hold: 160, wait: 5 },
      ],
    },
    {
      id: 'beast', name: 'Beast', people: [guard(-1.5, 9, 180), guard(1.8, 10, 180)],
      set: { shape: 'beast' },
      moves: [
        { say: 'Hold {left} to place a Beast in front of them', why: 'Anyone who sees it flees', at: on(0.2, 6), press: 'left', hold: 24, after: middle(1, 2), wait: 230 },
      ],
    },
    {
      id: 'veil', name: 'Veil', people: [guard(-1, 10, 0)],
      set: { shape: 'veil' },
      moves: [
        { say: 'Hold {left} to place a Veil around yourself', why: 'You are invisible from outside', at: on(0, 2.2), press: 'left', hold: 24, after: 1, wait: 20 },
        { at: 1, walk: [0, 0.35], after: 1, wait: 50 },
        { first: hunts(1, 0.6, 5), say: 'The guard comes close and cannot see you', at: 1, after: 1, wait: 240 },
      ],
    },
  ]),
  ...scenes('choir', [
    {
      id: 'gather', name: 'Gather', people: [passerby(-3.4, 7.6), passerby(-0.4, 8.6, 190, { what: 'grief', much: 0.45 }), passerby(2.6, 7.4, 170, { what: 'calm', much: 0.4 })],
      moves: [
        { say: 'Press {left} on each target to Gather them', why: 'They join your choir. Each member slows you slightly', at: 1, press: 'left', wait: 4 },
        { at: 2, press: 'left', wait: 4 },
        { at: 3, press: 'left', after: on(0, 8), wait: 70 },
        { say: 'Tap {right} on a place to send the choir there', at: on(-5, 13), press: 'right', after: on(-3, 12), wait: 230 },
        { say: 'Tap {right} at your feet to call them back', at: feet, press: 'right', after: on(-2, 9), wait: 170 },
      ],
    },
    {
      id: 'shout', name: 'Shout', people: [passerby(-3.6, 5), passerby(3.8, 5.4), passerby(5.4, 7.6), officer(0, 8)],
      moves: [
        { say: 'A helmet blocks your powers', at: 4, press: 'left', after: 4, wait: 50 },
        { say: 'Gather several targets with {left}', at: 1, press: 'left', wait: 4 },
        { at: 2, press: 'left', wait: 4 },
        { at: 3, press: 'left', after: 4, wait: 50 },
        { at: 4, walk: [0, 1], wait: 120, until: (w) => length(w.people[3].x - w.player.x, w.people[3].z - w.player.z) < 3 },
        { at: 4, wait: 70 },
        { say: 'Hold {right}, then release to Shout', why: 'Four voices together knock a helmet off', at: 4, press: 'right', hold: 100, after: 4, wait: 170 },
      ],
    },
  ]),
  ...scenes('mix', [
    {
      id: 'throw', name: 'Take and Throw', people: [guard(-2.4, 7), guard(1.4, 7.6, 60), guard(-1.4, 11, 180)],
      moves: [
        { first: (w) => void (w.people[0].mind.feels = { what: 'anger', much: 1, about: -1 }), say: 'Press {left} to take the guard’s anger', why: 'The opposite emotion is left behind', at: 1, press: 'left', after: 1, wait: 100 },
        { say: 'Press {right} to throw it at another target', why: 'They feel it toward whoever they are looking at', first: (w) => void w.people[1].mind.sees.set(3, 1), at: 2, press: 'right', after: middle(2, 3), wait: 240 },
      ],
    },
  ], 'throw'),
  ...scenes('mix', [
    {
      id: 'tie', name: 'Tie', people: [guard(-3.4, 8, 180), guard(3.4, 9, 180)],
      moves: [
        { say: 'Press {left} on the first target', at: 1, press: 'left', wait: 20 },
        { say: 'Press {left} on the second target to link them', why: 'Linked targets walk to each other', at: 2, press: 'left', after: middle(1, 2), wait: 170 },
        { say: 'Spike one with {spike}, and both take the hit', at: 1, press: 'spike', after: middle(1, 2), wait: 80 },
      ],
    },
    {
      id: 'knot', name: 'Knot', people: [guard(0, 6.6, 180)],
      moves: [
        { say: 'Press {right} to link a target to yourself', why: 'You share damage with each other', at: 1, press: 'right', after: 1, wait: 40 },
        { say: 'The target moves when you move', at: 1, walk: [0.9, 0], after: 1, wait: 90 },
        { at: 1, walk: [-0.9, 0], after: 1, wait: 110 },
      ],
    },
  ], 'wire'),
  ...scenes('mix', [
    {
      id: 'place', name: 'Elsewhere', people: [guard(-2, 7, 0)],
      moves: [
        { first: hunts(1, -5, 14), say: 'The guard is searching for you in the wrong place', at: 1, after: 1, wait: 40 },
        { say: 'Hold {left} and drag to a new position', why: 'The guard now believes you are where you released', at: 1, press: 'left', hold: 60, drag: on(5.4, 13), after: 1, wait: 210 },
      ],
    },
    {
      id: 'trade', name: 'Trade', people: [guard(-1.6, 7.4, 0), passerby(1.6, 8.4, 180)],
      moves: [
        { first: hunts(1), say: 'Press {right} to swap two minds', why: 'Weapons stay with the body. Skill moves with the mind', at: 1, press: 'right', after: middle(1, 2), wait: 200 },
      ],
    },
  ], 'edit'),
  ...scenes('mix', [
    {
      id: 'forget', name: 'Forget', people: [guard(-3, 7, 0)],
      moves: [
        { first: hunts(1, 4, 15), say: 'The guard is searching for you', at: 1, after: 1, wait: 50 },
        { say: 'Press {left} to erase yourself from their memory', why: 'The guard loses 30 seconds. You cannot Listen for a short time', at: 1, press: 'left', after: 1, wait: 210 },
      ],
    },
    {
      id: 'echo', name: 'Echo', people: [guard(-1, 10)],
      moves: [
        { say: 'Perform any actions…', at: 1, walk: [0.9, 0], wait: 80 },
        { at: 1, walk: [0.2, -0.9], wait: 60 },
        { say: '…then press {right} to replay them', why: 'Enemies mistake the Echo for you. Your powers are disabled until it ends', at: 1, press: 'right', wait: 2 },
        { first: hunts(1), at: on(0, 3), wait: 260 },
      ],
    },
  ], 'memory'),
  ...scenes('mix', [
    {
      id: 'ride', name: 'Enter and Twitch', people: [guard(-1.4, 6, 0), guard(0.6, 12, 0)],
      moves: [
        { say: 'Press {left} to enter a target’s mind', at: 1, press: 'left', after: 2, wait: 70 },
        { at: 2, walk: [0.5, 0.4], wait: 50 },
        { say: 'Press {right} to trigger their hands', why: 'Their weapon fires, and they take the blame', at: 2, press: 'right', after: 2, wait: 130 },
        { say: 'Press {left} on empty space to return to your body', at: NOBODY, press: 'left', after: middle(1, 2), wait: 130 },
      ],
    },
  ], 'ride'),
];
