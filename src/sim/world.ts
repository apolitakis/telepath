import type { Box, DoorDef, LiftDef, LiftFront } from './types.ts';
import { newBirds, stepBirds, type Birds, type Roost } from './birds.ts';
import { newTraffic, stepStreets, type Streets, type Traffic } from './streets.ts';
import { knock, throughLimp } from './limp.ts';
import { shift } from './doll.ts';
import { BUTTON, type InputFrame } from './input.ts';
import { clamp, cos, length, length3, sin } from './math.ts';
import { PLAYER, ruling, type Feeling } from './mind.ts';
import type { Air } from './flight.ts';
import { Paths, type Spot } from './paths.ts';
import { blame, HEAD, headOf, hit, newPerson, sound, stepPeople, unhelm, type Cast, type Kind, type Person } from './people.ts';
import { newRiders, PAIR, stepHoists, stepRiders, takeOthers, type Hoists, type Riders, type Riding } from './riders.ts';
import { newPosts, stepPosts, type Posts, type Watch } from './posts.ts';
import { jumped, newPassers, stepPassers, thin } from './passers.ts';
import { stepChime } from './chime.ts';
import { DT, eyeHeight, movePlayer, newPlayer, type Player, type Waters } from './player.ts';
import { strike } from './lucid.ts';
import { hurtPlayer, stepDown, stepHealth, type Cause } from './health.ts';
import { stepLifts, takeLift, type Call } from './lifts.ts';
import { atLeastPlain, newGrowth, type Growth, type Strength } from './growth.ts';
import { meetKeepsakes, newMeeting, type Keepsake, type Meeting } from './keepsakes.ts';
import { aimed, carried, gaitOf, losesHost, idle, newPowers, stepPowers, type HalfId, type Powers } from './powers.ts';
import { newAlarm, stepAlarm, type Alarm } from './alarm.ts';
import { blast, dent, hullAhead } from './vehicles.ts';
import { armed, newArm, stepGuns, type Arm, type GunId } from './guns.ts';
import { Rng } from './rng.ts';
import { Space, type Door, type Tiles } from './solid.ts';
import { Ways, type Walks } from './ways.ts';
import { fighting, type Rival } from './rival.ts';
import { racing, readyRace, stepRace, type Race, type Trial } from './race.ts';
import { newSpike, stepSpike, type Spike } from './spike.ts';

/** Something that just happened, for eyes, ears and hands. */
export interface Happening {
  what: 'jump' | 'land' | 'dash' | 'climb' | 'splash' | 'stroke' | 'haul' | 'step' | 'soar' | 'sink' | 'door' | 'locked' | 'back'
    // An elevator opens to you, and lets you out somewhere else. How is the way you look then.
    | 'ding' | 'lift'
    // People: a footstep, words, a call to friends, taking aim, a shot, a bullet that lands, a fall, a shove, a lie that breaks.
    | 'tread' | 'say' | 'call' | 'aim' | 'shot' | 'impact' | 'fall' | 'shove' | 'doubt'
    // The player: a jab goes out, finds a mind, breaks its focus, or finds nothing. Hurt, and knocked out.
    | 'cast' | 'jab' | 'crack' | 'miss' | 'hurt' | 'out'
    // Powers, in powers.ts.
    | 'take' | 'throw' | 'soak' | 'tie' | 'knot' | 'cut' | 'draft' | 'lie' | 'trade' | 'forget' | 'echo' | 'faded' | 'enter' | 'leave' | 'twitch' | 'refuse'
    // A press that finds nobody: how is 1 when somebody is there but too far. A wound that comes through a wire.
    | 'fizzle' | 'share' | 'empty' | 'given' | 'cry'
    // A Listener hears a cast, a crowd covers one, a Listener shuts you up. A drone rams.
    | 'ring' | 'cover' | 'hush' | 'ram'
    // Pigeons take off all at once, and how is how many. A car or a train hits somebody, and how is its speed.
    | 'flock' | 'bump'
    // A helmet comes off. A kit leaves its stand. The post is touched. The prize is taken, dropped, and brought home.
    | 'helmet' | 'pick' | 'post' | 'prize' | 'drop' | 'win' | 'keys'
    // Borrow reaches for something else, or a mirage or a tone changes.
    | 'thing'
    // Suggest: somebody is picked, gets a wish, won't have it, and wonders whose idea it was.
    | 'whom' | 'wish' | 'wont' | 'wonder'
    // Mirage: one is set down, sent off, touched, or wears out.
    | 'dream' | 'send' | 'shatter' | 'unmade'
    // Choir: somebody joins or leaves, all of them get an order, draw breath, and shout.
    | 'join' | 'unjoin' | 'order' | 'breath' | 'shout'
    // Lucid: a leap, feet on a wall and off it, and the hard way down. Time crawls, and runs again. Somebody is gripped, pushed, lunged at, struck, or hits a wall.
    | 'leap' | 'wall' | 'kickoff' | 'plunge' | 'slam' | 'crawl' | 'resume' | 'grip' | 'push' | 'recoil' | 'lunge' | 'kick' | 'thud' | 'boom' | 'burst'
    // You came down so hard that the ground broke. How is the speed.
    | 'crater'
    // A hand goes up against bullets, one stops, they fall, or go home, and one goes past. A gun leaves a hand. Nothing left, and somebody can't believe it.
    | 'palm' | 'stopped' | 'spill' | 'return' | 'close' | 'snatch' | 'spent' | 'awe'
    // Vivid: a burst, every few ticks of a stream, somebody who runs over, and a color that is let go.
    | 'bloom' | 'pour' | 'brim' | 'release'
    // The player's guns, in guns.ts: out of the holster and back, a shot, nothing left, loading, and taken from a guard. Thrown, and it lands.
    | 'draw' | 'stow' | 'fire' | 'dry' | 'load' | 'loaded' | 'rob' | 'toss' | 'clatter'
    // One shell goes in, a pump or a bolt is worked, shelves of guns rush in, and one is taken from them.
    | 'feed' | 'rack' | 'racks' | 'choose'
    // Where the bullet ends: in a wall, on armor, in a plate that breaks, in somebody, and a dart.
    | 'hole' | 'ping' | 'plate' | 'flesh' | 'prick'
    // The police, in alarm.ts: somebody starts to call, is cut off, gets through, says it was nothing, forgets why. How is what it was worth.
    | 'report' | 'cutoff' | 'reported' | 'nothing' | 'hungup'
    // A squad that doesn't answer. What they think of you goes up or down, and how is the new level.
    | 'silence' | 'wanted' | 'cooler'
    // Vehicles: one is on its way, sets down, lets somebody out, leaves. A cannon, what it hits, a dent, and the end of one.
    | 'inbound' | 'touchdown' | 'deploy' | 'cannon' | 'blast' | 'clang' | 'wreck'
    // Time trials, in race.ts: three counts and off, a gate, the last one with its medal, and too late.
    | 'count' | 'off' | 'gate' | 'finish' | 'late'
    // Keepsakes, in keepsakes.ts: a glass cracks, a kite takes off, a watch hops away, one comes to you, and you have it. How is 1 for a new level, 2 for an extra, 3 when a power turns into something more.
    | 'shard' | 'kite' | 'hop' | 'drawn' | 'keepsake'
    // Knocked over in passing, focus that comes back, and a power that hasn't grown far enough.
    | 'plow' | 'refund' | 'unready'
    // You run into something in flight, how is the speed it took. A power that your body pays for.
    | 'crash' | 'strain'
    // Lightning jumps from `who` to this place, a fist on a front door, and the door flies in.
    | 'arc' | 'knock' | 'breach'
    // Somebody with powers like yours, in rival.ts: it begins, the hands light up and `of` says for what, it goes off. A blow that hardly goes in, one that
    // breaks off a move, two that meet. Bullets that stop, and go home. A leap, the ground under a dive, no focus left. The next world, with its number, and the same after a fall. You left.
    | 'rival' | 'winds' | 'strikes' | 'parry' | 'broken' | 'clash' | 'halted' | 'returns' | 'rises' | 'quakes' | 'spentout' | 'slip' | 'caught' | 'left';
  x: number; y: number; z: number;
  /** How strongly. */
  how: number;
  /** Which kind of keepsake, or of move. */
  of?: string;
  /** Which feeling moves, when one does. */
  feeling?: Feeling;
  /** Which hand did it, when a power did, or one of two guns. */
  hand?: 'left' | 'right';
  /** Which gun, when it was one. */
  gun?: GunId;
  /** Whose, or -1. The player is 0. */
  who: number;
}

/** One car of one train. */
export interface Ride { train: number; car: number }

export interface Place {
  boxes: readonly Box[];
  doors: readonly DoorDef[];
  lifts?: readonly LiftDef[];
  start: { x: number; y: number; z: number; yaw: number };
  /** Where those go who long for nothing in particular. */
  sea?: Spot & { yaw: number };
  /** Kits to pick up, half by half. */
  stands?: readonly Stand[];
  /** Touch it for the next situation. */
  post?: Spot;
  prize?: Spot;
  /** How far people can walk, and how high: x, z, x, z, y. */
  reach?: readonly [number, number, number, number, number];
  /** Floors above that, where people walk too: x, z, x, z, and from which height to which. */
  upstairs?: readonly (readonly [number, number, number, number, number, number])[];
  /** Where one can fly, and what stands in the way up there without ever being drawn by the block. */
  air?: Air;
  hulls?: readonly Box[];
  /** The rest of a large map: its ground, its houses and all that stands there. People walk only where `reach` says. */
  far?: readonly Box[];
  /** Where there is water to swim in. */
  waters?: Waters;
  /** And what comes and goes with the player, where a map is too large to hold at once. */
  tiles?: Tiles;
  /** What stands near a place at a moment and is gone at another: cars that land and take off. Time is in seconds. */
  comes?: (time: number, x: number, y: number, z: number) => readonly Box[];
  /** What takes along whoever stands in it or on it, such as a train, and where it takes a place between two moments, with how far it turns it in radians. */
  aboard?: (time: number, x: number, y: number, z: number, stands: boolean) => Ride | null;
  carried?: (ride: Ride, from: number, to: number, x: number, z: number) => { x: number; z: number; turn: number };
  /** Cars that drive, lights, and people who wait for them. */
  streets?: Streets;
  /** Where pigeons feed. */
  roosts?(): readonly Roost[];
  /** And where people sit and stand in it. */
  riding?: Riding;
  /** Guards of houses far out, who are there while you are near. */
  watches?: readonly Watch[];
  /** Cradles and elevators on the walls of towers. */
  hoists?: Hoists;
  /** Whether one comes at somebody, and how fast, in meters a second along x and z. */
  struck?: (time: number, x: number, y: number, z: number) => { vx: number; vz: number } | null;
  /** Its sidewalks out there, which take people on from where `reach` ends. */
  walks?: Walks;
  /** The same where a map is too large to hold at once: the sidewalks around a place. */
  walksAt?: (x: number, z: number) => Walks;
  /** The nearest pole with speakers that plays the tune of the hour, where there is one. */
  speaker?: (x: number, z: number) => Spot | null;
  /** How full those are, from 0 to 1 of all the people who can walk around you. */
  throng?: (x: number, z: number) => number;
  /** How strong the powers are here: as strong as what you found makes them, at their strongest, or if it doesn't say, as they were first built. */
  strength?: Strength;
  /** What people hid here. */
  keepsakes?: readonly Keepsake[];
  /** Where something is that rides along on a train, at a moment. */
  rides?: (ride: Ride, time: number) => { x: number; z: number; turn: number };
  /** Races that start from markers in it. */
  trials?: readonly Trial[];
}

export interface Stand extends Spot {
  kit: string;
  left: HalfId;
  right: HalfId;
}

export interface Situation {
  id: string;
  name: string;
  start?: Place['start'];
  people: readonly Cast[];
  /** What to do, in a line, where the name doesn't say it. */
  goal?: string;
  /** The office hides something worth taking home. */
  prize?: boolean;
  /** How many people walk the streets around you, wherever you go. They come after the others. */
  passers?: number;
}

export interface Shot {
  x: number; y: number; z: number;
  dx: number; dy: number; dz: number;
  by: number;
  age: number;
  /** Stands still in the air, before an open hand. And whether it has gone past you already. */
  held?: boolean;
  past?: boolean;
  /** From a cannon: slower, and it takes everybody nearby along. */
  shell?: boolean;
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
  /** Which of them are only passing through: from there on, so many. */
  readonly passers: { from: number; many: number; /** Where you were when one of them was last looked at. */ x: number; z: number } | null;
  /** And which of them are in a train. */
  readonly riders: Riders | null;
  readonly posts: Posts | null;
  readonly shots: Shot[];
  readonly spike: Spike;
  readonly powers: Powers;
  readonly arm: Arm;
  /** How strong the powers are, and the keepsakes near you that are on the move. */
  readonly growth: Growth;
  readonly meeting: Meeting;
  /** What the police know, and whom they send. */
  readonly alarm: Alarm;
  /** Somebody with powers like yours, if one is here. */
  rival: Rival | null;
  /** The time trial that is on, if one is. */
  readonly race: Race;
  /** A wound is on its way through the wires, and doesn't go around twice. */
  sharing: boolean;
  /** Where the prize is, and who carries it, or -1. */
  prize: (Spot & { by: number; won: boolean; woken: boolean }) | null;
  /** Taken off a guard who fell. They open every lock. */
  keys: boolean;
  tick: number;
  /** How many seconds the city's traffic had been going when this began. */
  sky: number;
  /** The cars and lights down in the streets, which have a clock of their own. */
  street: Traffic;
  /** The pigeons around you. */
  birds: Birds;
  /** The train the player is on, which takes them along. */
  aboard: Ride | null;
  /** The cradle or elevator you stand in or on. */
  hoist: number | null;
  /** The elevator whose doors are open to you. */
  lift: Call | null;
  /** The elevator doors you came out of, which shut behind you at some tick. */
  arrived: { front: LiftFront; until: number } | null;
  /** Everybody but the player stands still. */
  still: boolean;
  /** Nothing knocks the player out. For lessons and trying things. */
  mercy: boolean;
  /** Health and focus never run out, no gun does, and there is one of each. */
  god: boolean;
  /** The last tick somebody looked for a way. */
  pathAt: number;
  /** What happened in the last tick. */
  happened: Happening[];
  /** You, once you are knocked out: a body like any other. */
  fallen: Person | null;
  hurtPlayer(much: number, by: number, dx: number, dz: number, cause?: Cause): void;
}

const SHOT_SPEED = 42;
export const SHELL_SPEED = 26;

export function createWorld(place: Place, seed: string, situation: Situation = { id: 'empty', name: 'Nobody', people: [] }, kinds: Record<string, Kind> = {}, old?: World): World {
  const space = new Space(place.hulls ? [...place.boxes, ...place.hulls] : place.boxes, place.doors, place.far, place.tiles);
  const { x, y, z, yaw } = situation.start ?? place.start;
  space.move(x, z);
  const people = situation.people.map((cast, i) => newPerson(i + 1, kinds[cast.kind], cast));
  // People who start together know each other.
  for (const p of people) for (const o of people) if (p !== o && p.mind.trained === o.mind.trained) p.mind.sides.set(o.id, 'friend');
  const many = place.walks ? situation.passers ?? 0 : 0;
  const watch = place.watches && many ? newPosts(place.watches, kinds, people.length) : null;
  if (watch) people.push(...watch.people);
  // For every hundred in the streets, so many more are in a train and wait for one.
  const [ride, wait] = place.riding && many ? [Math.round(many * 0.18), Math.round(many * 0.05)] : [0, 0], above = place.hoists ? [0, 1, 2, 3].map((i) => ({ from: people.length + ride + wait + i * PAIR, at: -1 })) : [];
  const riders = ride ? { from: people.length, many: ride + wait + above.length * PAIR, walls: above, wait, train: -1, station: -1 } : null;
  if (riders) people.push(...newRiders(kinds.bystander, riders.many, people.length + 1));
  if (many) people.push(...newPassers(kinds.bystander, place.walksAt?.(x, z) ?? place.walks!, many, people.length + 1, { x, y, z }, new Rng(seed, 'looks')));
  const w: World = {
    place, situation, space, passers: many ? { from: people.length - many, many, x, z } : null, riders, posts: watch?.posts ?? null, rng: new Rng(seed, 'world'), dice: new Rng(seed, 'people'), player: newPlayer(x, y, z, yaw), people, shots: [], spike: newSpike(), powers: newPowers(old?.powers), arm: newArm(old?.arm), growth: newGrowth(old?.growth.found, place.strength), meeting: newMeeting(), alarm: newAlarm(seed, old?.alarm), rival: null, race: { run: null }, sharing: false,
    prize: situation.prize && place.prize ? { ...place.prize, by: -1, won: false, woken: false } : null,
    // The map takes a moment to make and never changes, so a restart hands it on.
    paths: old?.place.boxes === place.boxes ? old.paths.on(space) : place.reach ? (place.walks ? (place.upstairs ?? []).reduce((ways, floor) => ways.floor(floor), new Ways(space, ...place.reach, 0.02, place.walks)) : new Paths(space, ...place.reach, 0.02)) : new Paths(space, -30, -30, 30, 23),
    keys: false, tick: 0, sky: old ? old.sky + old.tick * DT : 0, aboard: null, hoist: null, lift: null, arrived: null, street: newTraffic(old?.street.time ?? 0), birds: newBirds(seed), still: false, mercy: false, god: false, pathAt: -1, happened: [],
    fallen: null,
    hurtPlayer: (much, by, dx, dz, cause) => hurtPlayer(w, much, by, dx, dz, cause),
  };
  thin(w);
  return w;
}

/** The same, for something a hand did. */
export function tellHand(w: World, what: Happening['what'], how: number, x: number, y: number, z: number, who: number, hand: 'left' | 'right'): void {
  w.happened.push({ what, how, x, y, z, who, hand });
}

/** Says that something happened. With `loud`, people within that many meters of walking hear it. */
export function tell(w: World, what: Happening['what'], how: number, x: number, y: number, z: number, who = -1, loud = 0, feeling?: Feeling): void {
  w.happened.push({ what, how, x, y, z, who, feeling });
  if (loud > 0) sound(w, what, x, y, z, who, loud);
}

/** Where the player looks from: their own head, or somebody else's. */
export function eyesOf(w: World): [number, number, number] {
  const { player: p, powers } = w;
  if (!powers.ride) return [p.x, p.y + eyeHeight(p), p.z];
  const host = w.people[powers.ride.who - 1];
  return [host.x, headOf(host), host.z];
}

/** The door the player looks at within arm's reach, or null. */
export function doorAhead(w: World): Door | null {
  const p = gaze(w);
  const [ex, ey, ez] = eyesOf(w);
  const flat = cos(p.pitch);
  const [dx, dy, dz] = [-sin(p.yaw) * flat, sin(p.pitch), -cos(p.yaw) * flat];
  let best: Door | null = null;
  let least = 0.86;
  for (const door of w.space.doors) {
    const { def } = door;
    let [ox, oz] = [(def.x0 + def.x1) / 2 - ex, (def.z0 + def.z1) / 2 - ez];
    if (Math.abs(ox) > 4.5 || Math.abs(oz) > 4.5) continue;
    const oy = Math.max(def.y0 + 0.9, Math.min(ey, def.y1 - 0.4)) - ey;
    if (def.pair) {
      // Two leaves are wide, and either will do.
      const t = def.pair.turn * (Math.PI / 180), [ax, az] = [cos(t), -sin(t)], along = clamp(-(ox * ax + oz * az), -def.pair.wide / 4, def.pair.wide / 4);
      [ox, oz] = [ox + ax * along, oz + az * along];
    }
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

/** What hands do, and so can't while you fly. */
const HANDS = BUTTON.spike | BUTTON.left | BUTTON.right | BUTTON.next | BUTTON.prev | BUTTON.one | BUTTON.two | BUTTON.three | BUTTON.four | BUTTON.gun | BUTTON.load;

/** How loud feet are, in meters of walking. */
const LOUD = { jump: 3, land: 1.1, dash: 7, climb: 3, step: 9, soar: 6, sink: 0, leap: 5, wall: 5, kickoff: 5, plunge: 0, slam: 26, splash: 9, stroke: 4, haul: 3 } as const;

/** Meters a second at which the ground gives way: a full leap, or less of a fall when you throw yourself down. */
const BREAKS = 17;
const SLAMS = 11;

export function step(w: World, input: InputFrame): void {
  w.space.move(w.player.x, w.player.z);
  if (w.place.walksAt && (w.tick % 30 === 0 || jumped(w)) && w.paths instanceof Ways) w.paths.roam(w.place.walksAt(w.player.x, w.player.z));
  w.happened = [];
  const p = w.player;
  // Nothing moves while you stand between shelves of guns.
  if (w.arm.shelves && !p.gone) {
    Object.assign(p, { pressed: input.buttons & ~p.held, held: input.buttons, yaw: input.yaw, pitch: input.pitch });
    stepGuns(w, input);
    w.tick++;
    return;
  }
  if (p.gone) {
    p.held = input.buttons;
    p.pressed = 0;
    stepDown(w);
  } else {
    const from = { x: p.x, y: p.y, z: p.z };
    burstDoors(w);
    if (readyRace(w, input)) {
      // Hanging over the marker until the count is over.
    } else if (w.powers.ride) {
      // The body stands where you left it.
      p.pressed = input.buttons & ~p.held;
      p.held = input.buttons;
      p.vx = p.vz = 0;
    } else movePlayer(w.space, p, input, { ...gaitOf(w, (input.buttons & BUTTON.listen) !== 0), waters: w.place.waters, ...(racing(w) ? { fly: true, frail: false, grown: atLeastPlain(w.growth) } : {}) }, (what, how) => {
      // Creeping is nearly silent, and running isn't.
      const loud = what === 'step' ? (how > 0.9 ? LOUD.step : how > 0.3 ? 4.5 : 0) : what === 'land' ? LOUD.land * how : LOUD[what];
      tell(w, what, how, p.x, p.y, p.z, PLAYER, loud * (carried(w)?.loud ?? 1));
      if (how > (what === 'slam' ? SLAMS : BREAKS) && (what === 'slam' || what === 'land')) tell(w, 'crater', what === 'slam' ? how * 1.2 : how, p.x, p.y, p.z, PLAYER, how);
    }, w.place.air);
    stepRace(w, from);
    if (!armed(w)) strike(w, input);
    // Both hands hold the air.
    if (p.flying) {
      input = { ...input, buttons: input.buttons & ~HANDS };
      p.pressed &= ~HANDS;
      p.held &= ~HANDS;
    }
    if (!pick(w, input)) stepPowers(w, input);
    stepGuns(w, input);
    meetKeepsakes(w, input);
    if (idle(w) && !armed(w) && !w.powers.basic) stepSpike(w, input);
    if (!w.keys && !w.powers.ride) {
      const fallen = w.people.find((o) => o.down && o.kind.gun && length(o.x - p.x, o.z - p.z) < 1.3 && Math.abs(o.y - p.y) < 1);
      if (fallen) {
        w.keys = true;
        tell(w, 'keys', 1, fallen.x, fallen.y + 0.4, fallen.z, PLAYER);
      }
    }
    use(w);
    if (w.place.lifts) stepLifts(w);
    stepPrize(w);
    if (w.god) p.lift = 1;
    stepHealth(w);
  }
  for (const door of w.space.doors) moveDoor(w, door);
  if (!w.still) {
    stepPeople(w);
    stepPassers(w);
    stepPosts(w);
    stepShots(w);
    if (!fighting(w)) stepAlarm(w);
    stepBirds(w);
    stepChime(w);
  }
  const { movers } = w.space;
  if (w.place.comes) {
    if (!w.alarm.response) movers.length = 0;
    // First whoever stands in a train goes along with it, and then its walls are where they belong.
    takeAlong(w);
    const now = w.sky + w.tick * DT;
    takeOthers(w, now - DT, now, (o, dx, dz) => {
      o.x += dx;
      o.z += dz;
      if (o.limp) shift(o.limp.doll, dx, dz);
    });
    stepRiders(w);
    stepHoists(w);
    stepStreets(w);
    if (w.place.streets) movers.push(...w.place.streets.comes(w.street.time, p.x, p.y, p.z));
    if (w.place.hoists) movers.push(...w.place.hoists.comes(now, p.x, p.y, p.z));
    movers.push(...w.place.comes(w.sky + w.tick * DT, p.x, p.y, p.z));
  }
  losesHost(w);

  // Out of the world somehow, so back to the start.
  if (p.y < -6 && !p.gone) {
    const { x, y, z } = w.situation.start ?? w.place.start;
    Object.assign(p, newPlayer(x, y, z, p.yaw), { held: p.held });
    tell(w, 'back', 1, x, y, z, PLAYER);
  }
  w.tick++;
}

/** What a train does to somebody: it carries whoever is in it or on its roof, and throws whoever stands in its way. */
function takeAlong(w: World): void {
  const { aboard, carried, struck } = w.place, p = w.player;
  if (!aboard || !carried) return;
  const now = w.sky + w.tick * DT, before = now - DT, was = w.aboard;
  const next = aboard(before, p.x, p.y, p.z, p.grounded || (was !== null && !p.flying));
  // Whoever jumps off keeps its speed.
  if (was && !next) {
    const at = carried(was, before, now, p.x, p.z);
    p.vx += (at.x - p.x) / DT;
    p.vz += (at.z - p.z) / DT;
  }
  w.aboard = next;
  if (next) {
    const at = carried(next, before, now, p.x, p.z);
    [p.x, p.z] = [at.x, at.z];
    return;
  }
  const hit = p.gone ? null : struck?.(now, p.x, p.y, p.z);
  if (!hit || w.tick - p.hurtAt < 40) return;
  const speed = length(hit.vx, hit.vz);
  w.hurtPlayer(speed * 4, PLAYER, hit.vx / speed, hit.vz / speed, 'train');
  Object.assign(p, { vx: hit.vx * 1.2, vy: 6, vz: hit.vz * 1.2, grounded: false });
  tell(w, 'bump', speed / 14, p.x, p.y + 1, p.z, PLAYER);
}

/** The stand within reach that the player looks at. */
export function standAhead(w: World): Stand | null {
  const { player: p, powers } = w;
  if (powers.ride) return null;
  let best: Stand | null = null;
  let least = 0.8;
  for (const s of w.place.stands ?? []) {
    const [dx, dz] = [s.x - p.x, s.z - p.z];
    const l = length(dx, dz);
    if (l > 2.1 || Math.abs(s.y - p.y) > 1.2) continue;
    const straight = (dx * -sin(p.yaw) + dz * -cos(p.yaw)) / Math.max(0.1, l);
    if (straight > least) {
      least = straight;
      best = s;
    }
  }
  return best;
}

/** Puts a kit, or half of one, into the hands. The hand's own button takes that hand's half. */
function pick(w: World, input: InputFrame): boolean {
  const { pressed } = w.player;
  if (w.race.run || !(pressed & (BUTTON.left | BUTTON.right | BUTTON.use))) return false;
  const s = standAhead(w);
  // A cast at somebody goes before the stand.
  if (!s || (!(pressed & BUTTON.use) && w.powers.left && aimed(w, input))) return false;
  const { powers } = w;
  if (pressed & (BUTTON.left | BUTTON.use)) powers.left = s.left;
  if (pressed & (BUTTON.right | BUTTON.use)) powers.right = s.right;
  // What the old hands held is gone.
  Object.assign(powers, { ...newPowers(powers) });
  tell(w, 'pick', pressed & BUTTON.use ? 3 : pressed & BUTTON.left ? 1 : 2, s.x, s.y + 1.2, s.z, PLAYER);
  return true;
}

export function postAhead(w: World): boolean {
  const { post } = w.place;
  const { player: p } = w;
  if (!post || w.powers.ride) return false;
  const [dx, dz] = [post.x - p.x, post.z - p.z];
  const l = length(dx, dz);
  return l < 2 && (dx * -sin(p.yaw) + dz * -cos(p.yaw)) / Math.max(0.1, l) > 0.7;
}

/** Where the eyes you look out of are turned. */
function gaze(w: World): { yaw: number; pitch: number } {
  return w.powers.ride ? w.people[w.powers.ride.who - 1] : w.player;
}

export function prizeAhead(w: World): boolean {
  if (!w.prize || w.prize.by >= 0 || w.prize.won) return false;
  const [x, y, z] = eyesOf(w);
  const [dx, dy, dz] = [w.prize.x - x, w.prize.y - y, w.prize.z - z];
  const l = length3(dx, dy, dz);
  const { yaw, pitch } = gaze(w);
  const flat = cos(pitch);
  return l < 2.5 && (l < 0.8 || (dx * -sin(yaw) * flat + dy * sin(pitch) + dz * -cos(yaw) * flat) / l > 0.6);
}

/** Whoever carries it brings it back to the start. A host carries it as well as you do. */
function stepPrize(w: World): void {
  const { prize } = w;
  if (!prize || prize.by < 0 || prize.won) return;
  const who = prize.by === PLAYER ? w.player : w.people[prize.by - 1];
  const { wants } = w.people[Math.max(0, prize.by - 1)]?.mind ?? { wants: { do: 'post' } };
  if (prize.by !== PLAYER && w.powers.ride?.who !== prize.by && !(wants.do === 'wish' && wants.act === 'fetch')) {
    // Let go of, it stays where it falls.
    Object.assign(prize, { by: -1, x: who.x, y: who.y + 0.5, z: who.z });
    tell(w, 'drop', 1, prize.x, prize.y, prize.z);
    return;
  }
  Object.assign(prize, { x: who.x, y: who.y + 1, z: who.z });
  const home = w.place.start;
  if (length(who.x - home.x, who.z - home.z) > 4) return;
  // Out of the hand it goes, and stays over the ring.
  Object.assign(prize, { won: true, by: -1, x: home.x, y: home.y + 1.5, z: home.z - 1.6 });
  tell(w, 'win', 1, who.x, who.y + 1, who.z, PLAYER);
}

/** Whether a door won't open for you. Guards have keys, so it does while you ride one, and from inside it always does. */
export function shutTo(w: World, door: Door): boolean {
  if (!door.locked || door.wide || w.keys || (w.powers.ride && w.people[w.powers.ride.who - 1].kind.gun)) return false;
  const { def } = door;
  const [x, , z] = eyesOf(w);
  return !def.room || (x - (def.x0 + def.x1) / 2) * def.room[0] + (z - (def.z0 + def.z1) / 2) * def.room[1] <= 0;
}

function use(w: World): void {
  // In a race the button starts it over.
  if (!(w.player.pressed & BUTTON.use) || w.race.run) return;
  if (postAhead(w)) return tell(w, 'post', 1, w.place.post!.x, 1, w.place.post!.z, PLAYER);
  if (prizeAhead(w)) {
    w.prize!.by = w.powers.ride?.who ?? PLAYER;
    // It wakes in your hand and cries out, unless whoever lifts it is calm.
    if (!w.prize!.woken) {
      const { ride, carry } = w.powers;
      const calm = carry?.what === 'calm' || (ride && ruling(w.people[ride.who - 1].mind) === 'calm');
      w.prize!.woken = true;
      if (!calm) {
        tell(w, 'cry', 1, w.prize!.x, w.prize!.y, w.prize!.z);
        sound(w, 'cry', w.prize!.x, w.player.y, w.prize!.z, ride?.who ?? PLAYER, 40);
      }
    }
    return tell(w, 'prize', 1, w.prize!.x, w.prize!.y, w.prize!.z, PLAYER);
  }
  const door = doorAhead(w);
  if (!door) return void takeLift(w);
  const { def } = door;
  const shut = shutTo(w, door);
  if (!shut) {
    door.wide = !door.wide;
    // Glass doors shut by themselves.
    door.shutAt = door.wide && def.clear ? w.tick + SHUTS : 0;
    if (door.wide) door.way = sideOfDoor(door, w.player.x, w.player.z);
  }
  tell(w, shut ? 'locked' : 'door', door.wide ? 1 : 0, (def.x0 + def.x1) / 2, def.y0 + 1, (def.z0 + def.z1) / 2, PLAYER, 6);
}

/** Ticks until a glass door falls shut. */
const SHUTS = 420;

/** Bullets are slow enough to be stepped out of, and hit whoever is in the way. */
function stepShots(w: World): void {
  for (let i = w.shots.length - 1; i >= 0; i--) {
    const s = w.shots[i];
    if (s.held) continue;
    const far = (s.shell ? SHELL_SPEED : SHOT_SPEED) * DT;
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
    const hull = hullAhead(w, s.x, s.y, s.z, s.dx, s.dy, s.dz, t, s.by);
    if (hull) t = hull.t;
    for (const o of w.people) if (o.limp) {
      const found = o.id === s.by ? null : throughLimp(o.limp, s.x, s.y, s.z, s.dx, s.dy, s.dz, t, 0.04);
      if (found) [t, who] = [found.t, o.id];
    } else if (!o.down) test(o.id, o.x, o.y, o.z, o.kind.flies ? 0.5 : HEAD + 0.15 - o.low * 0.6, 0.32);
    s.x += s.dx * t;
    s.y += s.dy * t;
    s.z += s.dz * t;
    s.age++;
    if (who === -1 && !wall && !hull && s.age < 90) continue;
    w.shots.splice(i, 1);
    if (s.age >= 90 && !wall && !hull && who === -1) continue;
    if (s.shell) {
      blast(w, s.x - s.dx * 0.2, s.y - s.dy * 0.2, s.z - s.dz * 0.2, 4.4, s.by);
      continue;
    }
    if (hull && who === -1) {
      dent(w, hull.v, 8, s.x, s.y, s.z);
      continue;
    }
    tell(w, 'impact', who === -1 ? 0.4 : 1, s.x, s.y, s.z, who);
    if (who === PLAYER) hurtPlayer(w, 9, s.by, s.dx, s.dz, 'shot');
    else if (who > 0) {
      const o = w.people[who - 1];
      unhelm(w, o);
      hit(w, o, { hurt: 30, daze: 20, dx: s.dx * 2, dz: s.dz * 2, by: s.by });
      knock(w, o, 'chest', s.x, s.y, s.z, s.dx, s.dy, s.dz);
      if (!o.down) blame(w, o, s.by);
    }
  }
}

/** On which side of a door something is: 1 is the one it looks at. */
export function sideOfDoor({ def }: Door, x: number, z: number): 1 | -1 {
  const t = (def.pair?.turn ?? 0) * (Math.PI / 180);
  return (x - (def.x0 + def.x1) / 2) * sin(t) + (z - (def.z0 + def.z1) / 2) * cos(t) >= 0 ? 1 : -1;
}

/** Faster than anybody runs, glass doors don't stop you: they fly open. In meters a second, and how many ticks ahead that is. */
const BURSTS = 9.5, AHEAD = 4;
function burstDoors(w: World): void {
  const p = w.player;
  const fast = length3(p.vx, p.vy, p.vz);
  if (fast < BURSTS || p.gone) return;
  for (const door of w.space.doors) {
    const { def } = door;
    if (!def.pair || door.wide || door.locked || Math.abs(p.x - def.x0) > 9 || Math.abs(p.z - def.z0) > 9 || p.y > def.y1 || p.y + p.h < def.y0) continue;
    const t = def.pair.turn * (Math.PI / 180), side = sideOfDoor(door, p.x, p.z);
    const [nx, nz] = [sin(t) * side, cos(t) * side], [ox, oz] = [p.x - (def.x0 + def.x1) / 2, p.z - (def.z0 + def.z1) / 2];
    const into = -(p.vx * nx + p.vz * nz), out = ox * nx + oz * nz;
    if (into < BURSTS * 0.6 || out > p.r + 0.1 + into * DT * AHEAD) continue;
    const at = Math.max(0, out) / into;
    if (Math.abs((ox + p.vx * at) * nz - (oz + p.vz * at) * nx) > def.pair.wide / 2) continue;
    Object.assign(door, { wide: true, swing: Math.max(door.swing, 0.6), way: side, shutAt: w.tick + SHUTS });
    tell(w, 'burst', 1, (def.x0 + def.x1) / 2, def.y0 + 1.1, (def.z0 + def.z1) / 2, PLAYER, 30);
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
