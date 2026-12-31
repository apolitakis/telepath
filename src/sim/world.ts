import type { Box, DoorDef } from './types.ts';
import { BUTTON, type InputFrame } from './input.ts';
import { cos, length, sin } from './math.ts';
import { PLAYER } from './mind.ts';
import { Paths, type Spot } from './paths.ts';
import { blame, HEAD, hit, newPerson, sound, stepPeople, type Cast, type Kind, type Person } from './people.ts';
import { DT, eyeHeight, movePlayer, newPlayer, PLAIN, type Player } from './player.ts';
import { Rng } from './rng.ts';
import { Space, type Door } from './solid.ts';
import { newSpike, stepSpike, type Spike } from './spike.ts';

/** Something that just happened, for eyes, ears and hands. */
export interface Happening {
  what: 'jump' | 'land' | 'dash' | 'climb' | 'step' | 'door' | 'locked' | 'back'
    // People: a footstep, words, a call to friends, taking aim, a shot, a bullet that lands, a fall, a shove, a lie that breaks.
    | 'tread' | 'say' | 'call' | 'aim' | 'shot' | 'impact' | 'fall' | 'shove' | 'doubt'
    // The player: a jab goes out, finds a mind, breaks its focus, or finds nothing. Hurt, and knocked out.
    | 'cast' | 'jab' | 'crack' | 'miss' | 'hurt' | 'out';
  x: number; y: number; z: number;
  /** How strongly. */
  how: number;
  /** Whose, or -1. The player is 0. */
  who: number;
}

export interface Place {
  boxes: readonly Box[];
  doors: readonly DoorDef[];
  start: { x: number; y: number; z: number; yaw: number };
  /** Where those go who long for nothing in particular. */
  sea?: Spot & { yaw: number };
}

export interface Situation {
  id: string;
  name: string;
  start?: Place['start'];
  people: readonly Cast[];
}

export interface Shot {
  x: number; y: number; z: number;
  dx: number; dy: number; dz: number;
  by: number;
  age: number;
}

export interface World {
  readonly place: Place;
  readonly situation: Situation;
  readonly space: Space;
  readonly paths: Paths;
  readonly rng: Rng;
  /** For what people do, so that it never disturbs the rest. */
  readonly dice: Rng;
  readonly player: Player;
  readonly people: Person[];
  readonly shots: Shot[];
  readonly spike: Spike;
  tick: number;
  /** Everybody but the player stands still. */
  still: boolean;
  /** The last tick somebody looked for a way. */
  pathAt: number;
  /** What happened in the last tick. */
  happened: Happening[];
  hurtPlayer(much: number, by: number, dx: number, dz: number): void;
}

const SHOT_SPEED = 42;
/** Health comes back after this long without a scratch. */
const REST = 240;

export function createWorld(place: Place, seed: string, situation: Situation = { id: 'empty', name: 'Nobody', people: [] }, kinds: Record<string, Kind> = {}, old?: World): World {
  const space = new Space(place.boxes, place.doors);
  const { x, y, z, yaw } = situation.start ?? place.start;
  const people = situation.people.map((cast, i) => newPerson(i + 1, kinds[cast.kind], cast));
  // People who start together know each other.
  for (const p of people) for (const o of people) if (p !== o && p.kind.gun === o.kind.gun) p.mind.sides.set(o.id, 'friend');
  const w: World = {
    place, situation, space, rng: new Rng(seed, 'world'), dice: new Rng(seed, 'people'), player: newPlayer(x, y, z, yaw), people, shots: [], spike: newSpike(),
    // The map takes a moment to make and never changes, so a restart hands it on.
    paths: old ? old.paths.on(space) : new Paths(space, -30, -30, 30, 23),
    tick: 0, still: false, pathAt: -1, happened: [],
    hurtPlayer: (much, by, dx, dz) => hurtPlayer(w, much, by, dx, dz),
  };
  return w;
}

/** Says that something happened. With `loud`, people within that many meters of walking hear it. */
export function tell(w: World, what: Happening['what'], how: number, x: number, y: number, z: number, who = -1, loud = 0): void {
  w.happened.push({ what, how, x, y, z, who });
  if (loud > 0) sound(w, what, x, y, z, who, loud);
}

export function eyesOf(p: Player): [number, number, number] {
  return [p.x, p.y + eyeHeight(p), p.z];
}

function hurtPlayer(w: World, much: number, by: number, dx: number, dz: number): void {
  const p = w.player;
  if (p.gone) return;
  p.health -= much;
  p.hurtAt = w.tick;
  p.hurtX = dx;
  p.hurtZ = dz;
  tell(w, 'hurt', much / 20, p.x, p.y + 1.2, p.z, by);
  if (p.health > 0) return;
  p.health = 0;
  p.gone = true;
  tell(w, 'out', 1, p.x, p.y, p.z, by);
}

/** The door the player looks at within arm's reach, or null. */
export function doorAhead(w: World): Door | null {
  const p = w.player;
  const [ex, ey, ez] = [p.x, p.y + eyeHeight(p), p.z];
  const flat = cos(p.pitch);
  const [dx, dy, dz] = [-sin(p.yaw) * flat, sin(p.pitch), -cos(p.yaw) * flat];
  let best: Door | null = null;
  let least = 0.86;
  for (const door of w.space.doors) {
    const { def } = door;
    const [ox, oy, oz] = [(def.x0 + def.x1) / 2 - ex, Math.max(def.y0 + 0.9, Math.min(ey, def.y1 - 0.4)) - ey, (def.z0 + def.z1) / 2 - ez];
    const l = Math.sqrt(ox * ox + oy * oy + oz * oz);
    if (l > 2.4) continue;
    const straight = l < 0.7 ? 1 : (ox * dx + oy * dy + oz * dz) / l;
    if (straight > least) {
      least = straight;
      best = door;
    }
  }
  return best;
}

/** How loud feet are, in meters of walking. */
const LOUD = { jump: 3, land: 1.1, dash: 7, climb: 3, step: 9 } as const;

/** Nobody runs with their hands at their temples. */
const LISTENING = { speed: 0.62, jump: 1, run: false };

export function step(w: World, input: InputFrame): void {
  w.happened = [];
  const p = w.player;
  if (p.gone) {
    p.held = input.buttons;
    p.pressed = 0;
  } else {
    movePlayer(w.space, p, input, input.buttons & BUTTON.listen ? LISTENING : PLAIN, (what, how) => {
      // Creeping is nearly silent, and running isn't.
      const loud = what === 'step' ? (how > 0.9 ? LOUD.step : how > 0.3 ? 4.5 : 0) : what === 'land' ? LOUD.land * how : LOUD[what];
      tell(w, what, how, p.x, p.y, p.z, PLAYER, loud);
    });
    stepSpike(w, input);
    use(w);
    if (p.health < 100 && w.tick - p.hurtAt > REST) p.health = Math.min(100, p.health + 25 * DT);
  }
  for (const door of w.space.doors) moveDoor(w, door);
  if (!w.still) {
    stepPeople(w);
    stepShots(w);
  }

  // Out of the world somehow, so back to the start.
  if (p.y < -6) {
    const { x, y, z } = w.situation.start ?? w.place.start;
    Object.assign(p, newPlayer(x, y, z, p.yaw), { held: p.held });
    tell(w, 'back', 1, x, y, z, PLAYER);
  }
  w.tick++;
}

function use(w: World): void {
  if (!(w.player.pressed & BUTTON.use)) return;
  const door = doorAhead(w);
  if (!door) return;
  const { def } = door;
  if (!door.locked || door.wide) {
    door.wide = !door.wide;
    door.shutAt = 0;
  }
  tell(w, door.locked && !door.wide ? 'locked' : 'door', door.wide ? 1 : 0, (def.x0 + def.x1) / 2, def.y0 + 1, (def.z0 + def.z1) / 2, PLAYER, 6);
}

/** Bullets are slow enough to be stepped out of, and hit whoever is in the way. */
function stepShots(w: World): void {
  for (let i = w.shots.length - 1; i >= 0; i--) {
    const s = w.shots[i];
    const far = SHOT_SPEED * DT;
    const wall = w.space.ray(s.x, s.y, s.z, s.dx, s.dy, s.dz, far);
    let t = wall?.t ?? far;
    let who = -1;
    const test = (id: number, x: number, y: number, z: number, h: number, r: number): void => {
      if (id === s.by) return;
      const along = Math.max(0, Math.min(t, (x - s.x) * s.dx + (z - s.z) * s.dz));
      const [cx, cy, cz] = [s.x + s.dx * along, s.y + s.dy * along, s.z + s.dz * along];
      if (cy < y || cy > y + h || length(cx - x, cz - z) > r) return;
      t = along;
      who = id;
    };
    if (!w.player.gone) test(PLAYER, w.player.x, w.player.y, w.player.z, w.player.h, 0.3);
    for (const o of w.people) if (!o.down) test(o.id, o.x, o.y, o.z, HEAD + 0.15 - o.low * 0.6, 0.32);
    s.x += s.dx * t;
    s.y += s.dy * t;
    s.z += s.dz * t;
    s.age++;
    if (who === -1 && !wall && s.age < 90) continue;
    w.shots.splice(i, 1);
    if (s.age >= 90 && !wall && who === -1) continue;
    tell(w, 'impact', who === -1 ? 0.4 : 1, s.x, s.y, s.z, who);
    if (who === PLAYER) hurtPlayer(w, 15, s.by, s.dx, s.dz);
    else if (who > 0) {
      const o = w.people[who - 1];
      hit(w, o, { hurt: 30, daze: 20, dx: s.dx * 2, dz: s.dz * 2, by: s.by });
      if (!o.down) blame(w, o, s.by);
    }
  }
}

function moveDoor(w: World, door: Door): void {
  if (door.wide && door.shutAt > 0 && w.tick >= door.shutAt) door.wide = false;
  const to = door.wide ? 1 : 0;
  if (door.swing === to) return;
  const next = Math.max(0, Math.min(1, door.swing + Math.sign(to - door.swing) * DT * 3.4));
  // It doesn't shut on anybody.
  if (!door.wide && door.swing >= 0.6 && next < 0.6 && [w.player, ...w.people].some((p) => {
    const b = door.box;
    return p.x > b.x0 - 0.35 && p.x < b.x1 + 0.35 && p.z > b.z0 - 0.35 && p.z < b.z1 + 0.35 && p.y < b.y1 && p.y + p.h > b.y0;
  })) return;
  door.swing = next;
}
