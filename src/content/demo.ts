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
  /** What happens, with the button as {left}. It stays until the next one. */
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
        { say: 'Hold {listen} to hear what they think', why: 'Every mind shows its feeling, even through walls', at: 1, press: 'listen', hold: 170, drag: 3, wait: 30 },
      ],
    },
    {
      id: 'spike', name: 'Spike', people: [guard(0, 7)],
      moves: [
        { say: 'Press {spike} at a head', why: 'It hurts, and stops what they’re doing', at: 1, press: 'spike', wait: 26 },
        { say: 'Three in a row go deep', why: 'The third one breaks their thought', at: 1, press: 'spike', wait: 26 },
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
        { say: 'Press {crouch} in mid-air to Slam', why: 'The landing throws everybody around you', at: on(0, 9.4), press: 'crouch', hold: 6, after: on(0, 12), wait: 130 },
      ],
    },
    {
      id: 'fly', name: 'Fly', where: 'plaza', start: { x: 2, y: 0, z: 12, yaw: 0.1 }, people: [],
      moves: [
        { say: 'Press {jump} in mid-air to Fly', why: 'You fly where you look', at: [0, 10, -10], press: 'jump', hold: 16, wait: 0 },
        { at: [0, 12, -10], press: 'jump', wait: 110, walk: [0, 1] },
        { say: 'Land to refill your focus', why: 'Without focus you fall', at: [4, 2, -12], walk: [0.5, 0.8], wait: 130, after: [-6, 3, -14] },
      ],
    },
    {
      id: 'crawl', name: 'Bullet time', people: [guard(0, 12)],
      moves: [
        { first: shoots(1), say: 'The guard sees you', at: 1, after: 1, wait: 400, until: (w) => w.shots.length > 0 && length(w.shots[0].x - w.player.x, w.shots[0].z - w.player.z) < 9 },
        { say: 'Hold {listen} for Bullet Time', why: 'You stay faster than everybody else', at: 1, also: 'listen', press: 'listen', hold: 46, walk: [1, 0], after: 1, wait: 90 },
      ],
    },
    {
      id: 'stop', name: 'Stop Bullets', people: [guard(0.4, 10)],
      moves: [
        { first: shoots(1), say: 'The guard is about to shoot', at: 1, after: 1, wait: 300, until: (w) => w.people[0].gun.phase === 'aim' && w.people[0].gun.t < 30 },
        { say: 'Hold {left} to Stop Bullets', why: 'They hang in the air as long as you hold it', at: 1, press: 'left', hold: 400, enough: (w) => w.shots.filter((s) => s.held).length > 2 && w.shots.every((s) => s.held), wait: 0 },
        { say: 'Press {right} to send them back', why: 'Each one hits whoever fired it', at: 1, also: 'left', press: 'right', after: 1, wait: 130 },
      ],
    },
    {
      id: 'strike', name: 'Strike', only: 'basic', people: [guard(-1.6, 7, 180), guard(1.8, 9, 200)],
      moves: [
        { say: 'Press {spike} to Strike', why: 'You lunge at whoever you look at', at: 1, press: 'spike', after: 1, wait: 110 },
        { say: 'It works from the air too', at: 2, press: 'jump', hold: 26, wait: 4 },
        { at: 2, press: 'spike', after: 2, wait: 150 },
      ],
    },
    {
      id: 'lift', name: 'Hold', only: 'all', people: [guard(-2.4, 6.6, 170), guard(3.4, 9, 200)],
      moves: [
        { say: 'Hold {left} on somebody to lift them', why: 'Helmets don’t protect them from it', at: 1, press: 'left', hold: 100, drag: [DECK.x - 1.6, DECK.y + 2.9, DECK.z - 5], wait: 0 },
        { say: 'Press {right} to throw them', at: 2, also: 'left', press: 'right', after: 2, wait: 170 },
      ],
    },
    {
      id: 'push', name: 'Push', only: 'all', people: [guard(-1, 6, 180), guard(0.8, 6.8, 190), officer(0, 8.4)],
      moves: [
        { say: 'Press {right} on somebody to Push them', why: 'It also hits whoever stands beside them', at: 2, press: 'right', after: 2, wait: 120 },
        { say: 'Press {right} at the ground to launch yourself', at: feet, press: 'right', after: on(0, 12), wait: 75 },
      ],
    },
    {
      id: 'snatch', name: 'Take the gun', only: 'all', people: [guard(-0.4, 5.6, 180)],
      moves: [
        { say: 'Tap {left} on a guard to take his gun', at: 1, press: 'left', after: 1, wait: 70 },
        { say: 'Dash into him with {dash} to Strike', why: 'It sends him flying', at: 1, walk: [0, 1], after: 1, wait: 90, until: (w) => length(w.people[0].x - w.player.x, w.people[0].z - w.player.z) < 4 },
        { at: 1, press: 'dash', walk: [0, 1], after: 1, wait: 140 },
      ],
    },
  ]),
  ...scenes('borrow', [
    {
      id: 'feeling', name: 'A feeling', people: [passerby(-2.4, 7, 180, { what: 'grief', much: 0.7 }), guard(1.6, 9, 180)],
      set: { thing: 'feeling' },
      moves: [
        { say: 'One of them grieves. Take it with {left}', why: 'Now you carry it, and it weighs on you', at: 1, press: 'left', after: 1, wait: 110 },
        { say: 'Give it to the guard with {right}', why: 'A grieving guard lowers his gun', at: 2, press: 'right', after: 2, wait: 190 },
      ],
    },
    {
      id: 'memory', name: 'A memory', people: [guard(-3, 7, 0)],
      set: { thing: 'memory' },
      moves: [
        { first: hunts(1, 5, 14), say: 'He hunts you, and thinks you’re over there', at: 1, after: 1, wait: 60 },
        { say: 'Take his memory of you with {left}', why: 'He forgets that you were ever here', at: 1, press: 'left', after: 1, wait: 110 },
        { say: 'Lay it down somewhere else with {right}', why: 'He remembers you there, and goes to look', at: on(-5.4, 14), press: 'right', after: 1, wait: 230 },
      ],
    },
    {
      id: 'legs', name: 'Legs', people: [passerby(-2, 6.4, 180), guard(3.4, 9, 200)],
      set: { thing: 'legs' },
      moves: [
        { say: 'Take their legs with {left}', at: 1, press: 'left', after: 1, wait: 40 },
        { say: 'They walk when you walk', why: 'Stand still, and they’re free again', at: 1, walk: [0.8, 0], after: 1, wait: 85 },
        { at: 1, walk: [-0.8, 0], after: 1, wait: 85 },
        { say: 'Give them to the guard with {right}', why: 'Now these two walk to each other', at: 2, press: 'right', after: middle(1, 2), wait: 190 },
      ],
    },
    {
      id: 'self', name: 'A self', people: [guard(-2, 8, 180), passerby(2.6, 9.4, 180)],
      set: { thing: 'self' },
      moves: [
        { say: 'Look out of his eyes with {left}', why: 'Your own body stays behind, and stands open', at: 1, press: 'left', after: [DECK.x + 1, DECK.y + 1.4, DECK.z - 4], wait: 60 },
        { say: 'Walk in his boots', at: [DECK.x + 2, DECK.y + 1.4, DECK.z - 3], walk: [0, 0.7], wait: 70 },
        { say: 'Give him another body with {right}', why: 'The two change places, and you go home', at: 2, press: 'right', after: middle(1, 2), wait: 190 },
      ],
    },
  ]),
  ...scenes('suggest', [
    {
      id: 'go', name: 'Go there', people: [guard(-2, 8, 180)],
      set: { rough: false },
      moves: [
        { say: 'Pick him with {left}', at: 1, press: 'left', after: 1, wait: 40 },
        { say: 'Point at a place and press {right}', why: 'He thinks it was his own idea', at: on(2, 9), press: 'right', after: 1, wait: 600, until: (w) => w.happened.some((e) => e.what === 'wonder') },
        { say: 'Then he looks where the idea came from', why: 'That is what it costs', at: 1, after: 1, wait: 170 },
      ],
    },
    {
      id: 'talk', name: 'Talk to them', people: [guard(-3.6, 8, 180), guard(3, 10, 200)],
      set: { rough: false, whom: 1 },
      moves: [
        { say: 'Point at somebody else and press {right}', why: 'Two who talk don’t watch the door', at: 2, press: 'right', after: 1, wait: 260 },
      ],
    },
    {
      id: 'follow', name: 'Come with me', people: [passerby(-3, 10, 150)],
      set: { rough: false, whom: 1 },
      moves: [
        { say: 'Point at your own feet and press {right}', why: 'They come along, wherever you go', at: feet, press: 'right', after: 1, wait: 150 },
        { at: 1, walk: [-0.6, -0.5], after: 1, wait: 100 },
      ],
    },
    {
      id: 'rest', name: 'Sit down, eyes shut', people: [guard(0.6, 7.4, 180)],
      set: { rough: false, whom: 1 },
      moves: [
        { say: 'Press {right} at the one you picked', why: 'For a while he sees nothing at all', at: 1, press: 'right', after: 1, wait: 230 },
      ],
    },
    {
      id: 'hit', name: 'Attack them', people: [guard(-3.4, 8, 180), guard(3.2, 10, 190)],
      set: { rough: false, whom: 1 },
      moves: [
        { say: 'Turn {next} to be rough', why: 'The same gesture, and the other verb', at: 2, press: 'next', wait: 60 },
        { say: 'Point at his friend and press {right}', at: 2, press: 'right', after: middle(1, 2), wait: 300 },
      ],
    },
    {
      id: 'leave', name: 'Go away', people: [guard(-0.6, 6, 180)],
      set: { rough: true, whom: 1 },
      moves: [
        { say: 'Roughly, at your own feet with {right}', why: 'He wants to be anywhere but near you', at: feet, press: 'right', after: 1, wait: 230 },
      ],
    },
    {
      id: 'door', name: 'Open, or lock', where: 'plaza', start: { x: -2.6, y: 0, z: -9.6, yaw: 0.2 }, people: [{ kind: 'guard', at: [0.8, 0, -13.2], yaw: 180, side: 'none' }],
      set: { rough: false, whom: 1 },
      moves: [
        { say: 'Point at a door and press {right}', why: 'Anybody can open one. A guard has keys too', at: [-4, 1.2, -16], press: 'right', after: 1, wait: 190 },
        { at: 1, press: 'next', wait: 20 },
        { say: 'Roughly, and it’s locked', why: 'Nobody gets through, unless they have a key', at: [-4.95, 1.4, -16], press: 'right', after: 1, wait: 190 },
      ],
    },
    {
      id: 'plans', name: 'Several in a row', people: [passerby(-3, 7.4, 180), guard(4, 12, 180)],
      set: { rough: false, whom: 1 },
      moves: [
        { say: 'Press {right} at one place', at: on(1.5, 6), press: 'right', after: on(-1, 12), wait: 4 },
        { say: 'Then at the next, with {right}', why: 'Ideas wait their turn, so you can tell a whole story', at: on(-1, 12), press: 'right', after: 2, wait: 4 },
        { at: 2, press: 'right', after: 1, wait: 800, until: (w) => { const { wants } = w.people[0].mind; return wants.do === 'wish' && wants.act === 'talk' && wants.there > 110; } },
      ],
    },
  ]),
  ...scenes('mirage', [
    {
      id: 'you', name: 'Another you', people: [guard(-2, 7, 0)],
      set: { shape: 'you' },
      moves: [
        { first: hunts(1), say: 'Hold {left}, look at the ground, let go', why: 'He sees you there, and forgets you here', at: on(2.4, 11), press: 'left', hold: 30, after: 1, wait: 110 },
        { say: 'Send it on with {right}', why: 'If he touches it, it breaks, and that hurts you', at: on(-5, 16), press: 'right', after: 1, wait: 220 },
      ],
    },
    {
      id: 'wall', name: 'A wall', people: [guard(0, 11)],
      set: { shape: 'wall' },
      moves: [
        { say: 'Set a wall down with {left}', why: 'Only minds see it. They stop at it', at: on(0, 5), press: 'left', hold: 24, after: 1, wait: 70 },
        { first: hunts(1, 0, 3), say: 'Now he hunts you, and there is a wall', why: 'Hold {listen} to see him through it', at: 1, wait: 50 },
        { at: 1, press: 'listen', hold: 160, wait: 5 },
      ],
    },
    {
      id: 'beast', name: 'A beast', people: [guard(-1.5, 9, 180), guard(1.8, 10, 180)],
      set: { shape: 'beast' },
      moves: [
        { say: 'Set a beast before them with {left}', why: 'Whoever sees it runs', at: on(0.2, 6), press: 'left', hold: 24, after: middle(1, 2), wait: 230 },
      ],
    },
    {
      id: 'veil', name: 'A veil', people: [guard(-1, 10, 0)],
      set: { shape: 'veil' },
      moves: [
        { say: 'Set a veil around yourself with {left}', why: 'From outside, nobody is in here', at: on(0, 2.2), press: 'left', hold: 24, after: 1, wait: 20 },
        { at: 1, walk: [0, 0.35], after: 1, wait: 50 },
        { first: hunts(1, 0.6, 5), say: 'He comes close, and sees nobody', at: 1, after: 1, wait: 240 },
      ],
    },
  ]),
  ...scenes('choir', [
    {
      id: 'gather', name: 'Gather', people: [passerby(-3.4, 7.6), passerby(-0.4, 8.6, 190, { what: 'grief', much: 0.45 }), passerby(2.6, 7.4, 170, { what: 'calm', much: 0.4 })],
      moves: [
        { say: 'Gather them one by one with {left}', why: 'They sing along. Each one slows you a little', at: 1, press: 'left', wait: 4 },
        { at: 2, press: 'left', wait: 4 },
        { at: 3, press: 'left', after: on(0, 8), wait: 70 },
        { say: 'Tap {right} at a place, and all of them go', at: on(-5, 13), press: 'right', after: on(-3, 12), wait: 230 },
        { say: 'Tap {right} at your feet, and they come back', at: feet, press: 'right', after: on(-2, 9), wait: 170 },
      ],
    },
    {
      id: 'shout', name: 'Shout', people: [passerby(-3.6, 5), passerby(3.8, 5.4), passerby(5.4, 7.6), officer(0, 8)],
      moves: [
        { say: 'A helmet keeps you out', at: 4, press: 'left', after: 4, wait: 50 },
        { say: 'So gather a few with {left}', at: 1, press: 'left', wait: 4 },
        { at: 2, press: 'left', wait: 4 },
        { at: 3, press: 'left', after: 4, wait: 50 },
        { at: 4, walk: [0, 1], wait: 120, until: (w) => length(w.people[3].x - w.player.x, w.people[3].z - w.player.z) < 3 },
        { at: 4, wait: 70 },
        { say: 'Now hold {right}, then let go', why: 'Four voices at once knock a helmet off', at: 4, press: 'right', hold: 100, after: 4, wait: 170 },
      ],
    },
  ]),
  ...scenes('mix', [
    {
      id: 'throw', name: 'Take and throw', people: [guard(-2.4, 7), guard(1.4, 7.6, 60), guard(-1.4, 11, 180)],
      moves: [
        { first: (w) => void (w.people[0].mind.feels = { what: 'anger', much: 1, about: -1 }), say: 'Pull his anger out with {left}', why: 'The opposite is left behind', at: 1, press: 'left', after: 1, wait: 100 },
        { say: 'Throw it at somebody else with {right}', why: 'He feels it about whoever he looks at', first: (w) => void w.people[1].mind.sees.set(3, 1), at: 2, press: 'right', after: middle(2, 3), wait: 240 },
      ],
    },
  ], 'throw'),
  ...scenes('mix', [
    {
      id: 'tie', name: 'Tie', people: [guard(-3.4, 8, 180), guard(3.4, 9, 180)],
      moves: [
        { say: 'Tie two together with {left}', at: 1, press: 'left', wait: 20 },
        { why: 'They go to each other', say: 'Then the other, {left}', at: 2, press: 'left', after: middle(1, 2), wait: 170 },
        { say: 'Hurt one with {spike}, and both feel it', at: 1, press: 'spike', after: middle(1, 2), wait: 80 },
      ],
    },
    {
      id: 'knot', name: 'Knot', people: [guard(0, 6.6, 180)],
      moves: [
        { say: 'Knot him to you with {right}', why: 'Your wounds are his, and some of his are yours', at: 1, press: 'right', after: 1, wait: 40 },
        { say: 'He walks when you walk', at: 1, walk: [0.9, 0], after: 1, wait: 90 },
        { at: 1, walk: [-0.9, 0], after: 1, wait: 110 },
      ],
    },
  ], 'wire'),
  ...scenes('mix', [
    {
      id: 'place', name: 'Elsewhere', people: [guard(-2, 7, 0)],
      moves: [
        { first: hunts(1, -5, 14), say: 'He hunts you, and thinks you’re over there', at: 1, after: 1, wait: 40 },
        { say: 'Hold {left} and drag yourself away', why: 'Now he believes you’re where you let go', at: 1, press: 'left', hold: 60, drag: on(5.4, 13), after: 1, wait: 210 },
      ],
    },
    {
      id: 'trade', name: 'Trade', people: [guard(-1.6, 7.4, 0), passerby(1.6, 8.4, 180)],
      moves: [
        { first: hunts(1), say: 'Two minds change bodies with {right}', why: 'The gun stays where it was. The training doesn’t', at: 1, press: 'right', after: middle(1, 2), wait: 200 },
      ],
    },
  ], 'edit'),
  ...scenes('mix', [
    {
      id: 'forget', name: 'Forget', people: [guard(-3, 7, 0)],
      moves: [
        { first: hunts(1, 4, 15), say: 'He hunts you', at: 1, after: 1, wait: 50 },
        { say: 'Wipe yourself out of his mind with {left}', why: 'He loses half a minute. You can’t read anybody for a while', at: 1, press: 'left', after: 1, wait: 210 },
      ],
    },
    {
      id: 'echo', name: 'Echo', people: [guard(-1, 10)],
      moves: [
        { say: 'Whatever you just did…', at: 1, walk: [0.9, 0], wait: 80 },
        { at: 1, walk: [0.2, -0.9], wait: 60 },
        { say: '…{right} does it once more', why: 'They take it for you. Your hands are gone until it ends', at: 1, press: 'right', wait: 2 },
        { first: hunts(1), at: on(0, 3), wait: 260 },
      ],
    },
  ], 'memory'),
  ...scenes('mix', [
    {
      id: 'ride', name: 'Enter and twitch', people: [guard(-1.4, 6, 0), guard(0.6, 12, 0)],
      moves: [
        { say: 'Go into his head with {left}', at: 1, press: 'left', after: 2, wait: 70 },
        { at: 2, walk: [0.5, 0.4], wait: 50 },
        { say: 'Make his hands do their thing with {right}', why: 'The gun fires, and the blame is his', at: 2, press: 'right', after: 2, wait: 130 },
        { say: 'Press {left} at nobody to go home', at: NOBODY, press: 'left', after: middle(1, 2), wait: 130 },
      ],
    },
  ], 'ride'),
];
