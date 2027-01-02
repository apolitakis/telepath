/**
 * The player's guns. What each one is stands in src/content/guns.ts, how they look in src/render/guns.ts.
 *
 * Three rules. Armor sits in four places, each breaks by itself, and what is under it is soft. Your hand was never
 * trained, so the barrel wanders, and the bullet goes exactly where it points. And while you Listen to somebody who was
 * trained, your hand knows how, until the bang throws you out of their head.
 *
 * Hold the gun's button, and shelves of them rush in from the dark. What you look at when you let go is in your hand.
 */
import { goOut, knock, throughLimp } from './limp.ts';
import { BUTTON, type InputFrame } from './input.ts';
import { cos, length, length3, sin } from './math.ts';
import { believe, feel, PLAYER, remember, sideOf, type Feeling } from './mind.ts';
import { dodge } from './agents.ts';
import { isRival, parries } from './rival.ts';
import { AIM, blame, HEAD, hit, known, unhelm, type Person } from './people.ts';
import { fling } from './lucid.ts';
import { DT } from './player.ts';
import { share } from './powers.ts';
import { dent, hullAhead } from './vehicles.ts';
import type { Box } from './types.ts';
import { doorAhead, eyesOf, postAhead, prizeAhead, standAhead, tell, type World } from './world.ts';

export const GUN_IDS = ['pistol', 'revolver', 'twins', 'shotgun', 'carbine', 'rifle', 'dart', 'taken'] as const;
export type GunId = (typeof GUN_IDS)[number];

export interface GunKind {
  id: GunId;
  name: string;
  rounds: number;
  /** What a bullet does to bare skin. */
  hurt: number;
  /** Ticks between two shots. */
  rest: number;
  /** Shots for one press. With Infinity it goes on until you let go. */
  auto: number;
  /** Ticks after the last shot of a press, if that is longer. */
  pause?: number;
  /** How far a shot throws the barrel up, in radians. */
  kick: number;
  /** How much your hand strays with it, next to the pistol. */
  stray: number;
  /** How loud it is, next to the pistol. At 0 nobody hears it. */
  loud: number;
  /** How it is filled again: nothing at all, or both are thrown away and two new ones drawn. */
  feed: 'magazine' | 'drum' | 'shells' | 'hinge' | 'fresh' | 'none';
  /** Ticks for that, for somebody who never learned it. For one shell, if they go in one by one. */
  load: number;
  /** A hand has to work it after every shot: ticks until it does, and ticks it takes. */
  cock?: readonly [after: number, takes: number];
  /** Many at once, and how far apart they fly. */
  pellets?: number;
  spread?: number;
  /** How many bodies or thin walls it goes through. */
  through?: number;
  /** It carries sleep instead of lead. */
  sleeps?: boolean;
  /** Meters a second. */
  speed?: number;
  /** Where it hangs when the shelves come: to the left and up, as angles. */
  shelf?: readonly [left: number, up: number];
  /** Only ever taken from somebody, so it hangs there in God Mode alone. */
  found?: boolean;
  /** What it's good for, in a few words. */
  line: string;
}

export const ZONES = ['head', 'chest', 'back', 'legs'] as const;
export type Zone = (typeof ZONES)[number];
export type ArmorOf = Record<string, Record<Zone, number>>;

export interface Bullet {
  x: number; y: number; z: number;
  dx: number; dy: number; dz: number;
  hurt: number;
  age: number;
  /** An empty gun, thrown. */
  thrown: boolean;
  /** Who has already felt it fly past. */
  past: number[];
  /** Which gun it came from, and which shot. Pellets of one share it. */
  from: GunId;
  shot: number;
  /** How many bodies and walls it still goes through, and who is behind it already. */
  left: number;
  done: number[];
}

/** What a bullet did in this tick. Happenings are for ears, and say it once a shot. */
export interface Strike {
  what: 'hole' | 'ping' | 'plate' | 'flesh' | 'prick' | 'shove' | 'clatter';
  who: number;
  zone: Zone;
  from: GunId;
  x: number; y: number; z: number;
  dx: number; dy: number; dz: number;
}

export interface Arm {
  /** What the player owns. Without guns at all, none of this happens. */
  kinds: Record<GunId, GunKind> | null;
  armor: ArmorOf;
  kind: GunId;
  /** What the hand goes back to when a guard's gun is gone. */
  own: GunId;
  /** In the hand, or put away. */
  out: boolean;
  /** How far up it is, 0 to 1. */
  up: number;
  rounds: number;
  /** What is left in the others. */
  kept: Partial<Record<GunId, number>>;
  rest: number;
  /** A press waits a few ticks for a gun that is nearly ready. */
  want: number;
  /** Ticks left of loading, and how long it takes in all. */
  load: number;
  loads: number;
  /** Ticks until a hand has worked the pump or the bolt. Whoever wants to load meanwhile does it right after. */
  cock: number;
  later: boolean;
  /** Shots of this press that are still to come, and how many there have been at all. */
  burst: number;
  shots: number;
  /** Ticks in which the right hand casts instead, or the left one, which only matters when it holds a gun too. */
  away: number;
  leftAway: number;
  /** Ticks the gun's button has been down. */
  hold: number;
  /** The shelves, while they are there: which way they stand, and what you look at. */
  shelves: { yaw: number; pitch: number; pick: GunId | null } | null;
  /** Where the barrel points, next to where the eyes do: to the left, and up. */
  yaw: number;
  pitch: number;
  /** What the last shots did to it, on top of its wandering. */
  kickYaw: number;
  kickPitch: number;
  /** 0 is your own hand, 1 is theirs. */
  steady: number;
  /** Whose training it is right now, or -1. */
  from: number;
  /** Ticks in which a bang keeps you out of other heads. */
  deaf: number;
  time: number;
  bullets: Bullet[];
  /** What is left of everybody's plates. */
  plates: Map<number, Record<Zone, number>>;
  /** Fallen guards whose guns are gone. */
  robbed: number[];
  /** Where bullets ended in this tick, for whoever draws the marks. */
  strikes: Strike[];
  /** Who has a dart in them, and ticks until they sleep. */
  drowsy: Map<number, number>;
}

const SPEED = 130;
const THROWN = 15;
const DRAW = 1 / 13;
/** What gets through armor, as a part. */
const THROUGH = 0.08;
/** How far somebody's training reaches, and how long a bang rings. */
const LEND = 18;
const DEAF = 30;
/** How far the barrel strays when you stand still, and how far with their help. */
const STRAY = 0.019;
const TRAINED = 0.0016;
/** Ticks the button has to be down for the shelves to come. */
const REACH = 11;
/** How thick a wall a bullet can go through that goes through things. */
const THICK = 0.5;
/** Ticks from a dart to sleep. */
const DOZE = 150;
/** What the feeling you carry does to your hand. */
const NERVES: Record<Feeling, { stray: number; quick: number }> = {
  fear: { stray: 1.9, quick: 2.6 }, anger: { stray: 1.35, quick: 1.4 }, calm: { stray: 0.4, quick: 0.6 }, grief: { stray: 1, quick: 0.5 }, longing: { stray: 0.9, quick: 0.8 },
};

export function newArm(old?: Arm): Arm {
  const arm: Arm = {
    kinds: old?.kinds ?? null, armor: old?.armor ?? {}, kind: old?.own ?? 'pistol', own: old?.own ?? 'pistol', out: false, up: 0, rounds: 0, kept: {}, rest: 0, want: 0, load: 0, loads: 1,
    cock: 0, later: false, burst: 0, shots: 0, away: 0, leftAway: 0, hold: 0, shelves: null,
    yaw: 0, pitch: 0, kickYaw: 0, kickPitch: 0, steady: 0, from: -1, deaf: 0, time: 0, bullets: [], plates: new Map(), robbed: [], strikes: [], drowsy: new Map(),
  };
  arm.rounds = arm.kinds?.[arm.kind].rounds ?? 0;
  return arm;
}

/** Puts another gun into the hand, with what was left in it. A guard's is always full. */
export function take(arm: Arm, kind: GunId): void {
  if (!arm.kinds) return;
  arm.kept[arm.kind] = arm.rounds;
  if (kind !== 'taken') arm.own = kind;
  Object.assign(arm, { kind, rounds: kind === 'taken' ? arm.kinds.taken.rounds : arm.kept[kind] ?? arm.kinds[kind].rounds, load: 0, up: 0, want: 0, rest: 0, cock: 0, later: false, burst: 0 });
}

/** Whether the gun is what the Spike button works right now. */
export function armed(w: World): boolean {
  const { arm, powers } = w;
  if (!arm.kinds || !arm.out || powers.echo) return false;
  return !powers.ride || w.people[powers.ride.who - 1].kind.gun;
}

/** Something the gun in the hand did, with its name on it. */
function mine(w: World, ...[what, ...more]: Parameters<typeof tell> extends [World, ...infer R] ? R : never): void {
  tell(w, what, ...more);
  w.happened[w.happened.length - 1].gun = w.arm.kind;
}

const NONE: Record<Zone, number> = { head: 0, chest: 0, back: 0, legs: 0 };
/** What is left of somebody's plates. */
export function platesOf(w: World, p: Person): Record<Zone, number> {
  let own = w.arm.plates.get(p.id);
  if (!own) w.arm.plates.set(p.id, (own = { ...(w.arm.armor[p.kind.id] ?? NONE) }));
  return own;
}

/** A fallen guard within reach, whose gun nobody has taken yet. */
export function gunNear(w: World): Person | null {
  const { player: p, arm } = w;
  if (!arm.kinds || arm.kind === 'taken' || w.powers.ride) return null;
  return w.people.find((o) => o.down && o.kind.gun && !arm.robbed.includes(o.id) && length(o.x - p.x, o.z - p.z) < 1.7 && Math.abs(o.y - p.y) < 1.2) ?? null;
}

export function stepGuns(w: World, input: InputFrame): void {
  const { arm, player: p, powers } = w;
  if (arm.strikes.length > 0) arm.strikes = [];
  if (!arm.kinds) return;
  // Between the shelves you only choose.
  if (arm.shelves) return reach(w, input);
  arm.time++;
  for (const k of ['rest', 'want', 'away', 'leftAway', 'deaf'] as const) if (arm[k] > 0) arm[k]--;
  if (p.pressed & BUTTON.gun) draw(w);
  reach(w, input);
  // The right hand can cast at any time. The gun goes down for it, and comes back by itself.
  if (p.pressed & BUTTON.right && arm.out && !powers.ride) {
    arm.away = 34;
    arm.load = 0;
  }
  // With a gun in each, the left one goes down for as long as that hand is busy.
  if (p.held & BUTTON.left) arm.leftAway = 26;
  const ready = arm.out && !powers.ride && !powers.echo && arm.away === 0 && !p.climb;
  arm.up = Math.max(0, Math.min(1, arm.up + (ready ? DRAW : -DRAW * 1.8)));

  lend(w, input);
  wander(w);

  const kind = arm.kinds[arm.kind];
  if (powers.ride) {
    // Behind their eyes it is their gun, and their hands.
    const host = w.people[powers.ride.who - 1];
    if (arm.out && host.kind.gun && p.held & BUTTON.spike && arm.rest === 0 && host.daze === 0) {
      host.twitch = 1;
      arm.rest = 7;
    }
  } else if (ready) {
    if (kind.cock && arm.cock > 0) {
      if (arm.cock-- === kind.cock[1]) mine(w, 'rack', kind.cock[1] / 60, p.x, p.y + 1.3, p.z, PLAYER, 6);
      if (arm.cock === 0 && arm.later) load(w);
    }
    if (arm.load > 0 && --arm.load === 0) filled(w, kind);
    if (p.pressed & BUTTON.load && !inReach(w)) load(w);
    // One dart at a time, so nobody has to ask for the next.
    if (kind.feed === 'hinge' && arm.rounds === 0 && arm.rest === 0 && arm.load === 0) load(w);
    if (p.pressed & BUTTON.spike) arm.want = 8;
    // Whoever has a shell in can stop putting in more.
    const stops = kind.feed === 'shells' && arm.rounds > 0 && arm.want > 0;
    if (arm.up === 1 && (arm.load === 0 || stops) && arm.cock === 0 && arm.rest === 0) {
      const goes = kind.auto === Infinity && arm.rounds > 0 && (p.held & BUTTON.spike) !== 0;
      if (arm.burst > 0 && arm.rounds > 0) fire(w, input);
      else if (arm.want > 0 || goes) {
        arm.load = 0;
        arm.burst = Number.isFinite(kind.auto) ? kind.auto : 1;
        fire(w, input);
      }
    }
  }
  if (w.still) return;
  const shoved = new Map<Person, Strike[]>();
  for (let i = arm.bullets.length - 1; i >= 0; i--) if (fly(w, arm.bullets[i], shoved)) arm.bullets.splice(i, 1);
  for (const [o, all] of shoved) shove(w, o, all);
  if (arm.up === 1 && w.tick % 9 === 0) stare(w);
  for (const [who, left] of arm.drowsy) doze(w, w.people[who - 1], left);
}

/** The button stays down, and every gun there is comes to you. */
function reach(w: World, input: InputFrame): void {
  const { arm, player: p } = w;
  if (!(p.held & BUTTON.gun) || w.powers.ride || w.powers.echo || p.climb) {
    const pick = arm.shelves?.pick;
    if (arm.shelves) arm.shelves = null;
    arm.hold = 0;
    if (!pick) return;
    if (pick !== arm.kind) take(arm, pick);
    arm.out = true;
    return mine(w, 'choose', 1, p.x, p.y + 1.3, p.z, PLAYER);
  }
  // A guard's gun, and the hand is full.
  if (arm.hold < 0) return;
  if (++arm.hold === REACH) {
    // What the press did to the one you have is taken back.
    arm.out = !arm.out;
    arm.shelves = { yaw: input.yaw, pitch: Math.max(-0.3, Math.min(0.3, input.pitch)), pick: null };
    mine(w, 'racks', 1, p.x, p.y + 1.3, p.z, PLAYER);
  }
  const { shelves } = arm;
  if (!shelves) return;
  const [around, up] = [input.yaw - shelves.yaw, input.pitch - shelves.pitch];
  const left = around - 6.28318530718 * Math.round(around / 6.28318530718);
  // Whoever hasn't looked around yet hasn't chosen.
  if (!shelves.pick && length(left, up) < 0.05) return;
  let least = Infinity;
  for (const kind of Object.values(arm.kinds!)) {
    if (!kind.shelf || (kind.found && !w.god)) continue;
    // Long guns lie across, so up and down count for more.
    const off = length(left - kind.shelf[0], (up - kind.shelf[1]) * 1.6);
    if (off >= least) continue;
    least = off;
    shelves.pick = kind.id;
  }
}

/** On a controller one button opens doors and loads. Doors come first. */
function inReach(w: World): boolean {
  return (w.player.held & BUTTON.use) !== 0 && (doorAhead(w) !== null || postAhead(w) || prizeAhead(w) || standAhead(w) !== null);
}

function draw(w: World): void {
  const { arm, player: p } = w;
  const fallen = gunNear(w);
  if (fallen && !w.powers.ride) {
    arm.robbed.push(fallen.id);
    take(arm, 'taken');
    arm.out = true;
    arm.hold = -1;
    return mine(w, 'rob', 1, fallen.x, fallen.y + 0.4, fallen.z, fallen.id);
  }
  arm.out = !arm.out;
  arm.load = arm.want = arm.burst = 0;
  arm.later = false;
  mine(w, arm.out ? 'draw' : 'stow', 1, p.x, p.y + 1.2, p.z, PLAYER);
}

function load(w: World): void {
  const { arm, player: p } = w;
  const kind = arm.kinds![arm.kind];
  if (kind.feed === 'none' || arm.load > 0 || arm.rounds === kind.rounds) return;
  if (kind.feed === 'fresh') return discard(w);
  arm.later = arm.cock > 0;
  if (arm.later) return;
  // Fingers that learned it need half the time.
  arm.load = arm.loads = Math.round(kind.load * (1 - arm.steady * 0.48));
  arm.burst = 0;
  mine(w, 'load', arm.loads / 60, p.x, p.y + 1.2, p.z, PLAYER);
}

/** The new rounds are in, or one of them is. */
function filled(w: World, kind: GunKind): void {
  const { arm, player: p } = w;
  const one = kind.feed === 'shells';
  arm.rounds = one ? arm.rounds + 1 : kind.rounds;
  if (one) mine(w, 'feed', arm.loads / 60, p.x, p.y + 1.3, p.z, PLAYER);
  if (one && arm.rounds < kind.rounds) arm.load = arm.loads = Math.round(kind.load * (1 - arm.steady * 0.48));
  else mine(w, 'loaded', 1, p.x, p.y + 1.3, p.z, PLAYER);
}

/** Nobody fills these again. They go at whoever stands there, and there are more where they came from. */
function discard(w: World): void {
  const { arm, player: p } = w;
  const kind = arm.kinds![arm.kind];
  const [x, y, z] = eyesOf(w);
  const pair = kind.feed === 'fresh';
  for (const side of pair ? [-1, 1] : [0]) arm.bullets.push({ ...bullet(arm, x, y - 0.1, z), ...toward(p.yaw + side * 0.05, p.pitch + 0.06), hurt: 9, thrown: true });
  mine(w, 'toss', 1, x, y, z, PLAYER);
  arm.burst = 0;
  if (!pair) return take(arm, arm.own);
  arm.load = arm.loads = kind.load;
  mine(w, 'draw', kind.load / 60, p.x, p.y + 1.2, p.z, PLAYER);
}

const bullet = (arm: Arm, x: number, y: number, z: number): Bullet => ({ x, y, z, dx: 0, dy: 0, dz: 0, hurt: 0, age: 0, thrown: false, past: [], from: arm.kind, shot: arm.shots, left: 0, done: [] });

/** Finds somebody trained whom you can hear thinking, near where you look. */
function lend(w: World, input: InputFrame): void {
  const { arm, powers } = w;
  arm.from = -1;
  if (arm.out && input.buttons & BUTTON.listen && arm.deaf === 0 && powers.blank === 0 && powers.hushed === 0 && !powers.ride) {
    const [ex, ey, ez] = eyesOf(w);
    let most = 0.6;
    for (const o of w.people) {
      if (o.down || o.shut || !o.mind.trained || !o.kind.gun) continue;
      const [dx, dz] = [o.x - ex, o.z - ez];
      const l = length(dx, dz);
      const ahead = (dx * -sin(input.yaw) + dz * -cos(input.yaw)) / Math.max(0.1, l);
      if (l > LEND || ahead < most || !w.space.clear(ex, ey, ez, o.x, o.y + HEAD - o.low * 0.6, o.z)) continue;
      most = ahead;
      arm.from = o.id;
    }
  }
  arm.steady += ((arm.from > 0 ? 1 : 0) - arm.steady) * (arm.from > 0 ? 0.13 : 0.22);
}

/** A hand that never learned it is never still. Slow circles, a tremble, and what the last shot left. */
function wander(w: World): void {
  const { arm, player: p, powers } = w;
  const nerves = powers.carry ? NERVES[powers.carry.what] : { stray: 1, quick: 1 };
  const fast = length(p.vx, p.vz);
  const body = (p.grounded ? 1 + Math.min(1, fast / 4.4) * 0.9 + Math.max(0, fast - 5) * 0.5 : 2.6) * (1 - p.low * 0.4) * (1 + (1 - p.health / 100) * 0.7);
  const stray = (STRAY * body * nerves.stray * (arm.kinds?.[arm.kind].stray ?? 1)) * (1 - arm.steady) + TRAINED * arm.steady;
  const t = arm.time * DT * nerves.quick;
  arm.kickYaw *= 0.94 - arm.steady * 0.14;
  arm.kickPitch *= 0.94 - arm.steady * 0.14;
  arm.yaw = stray * (sin(t * 1.27) * 0.75 + sin(t * 2.83 + 1.3) * 0.4 + sin(t * 9.1) * 0.08) + arm.kickYaw;
  arm.pitch = stray * (sin(t * 1.71 + 0.6) * 0.6 + sin(t * 2.39 + 2.1) * 0.35 + sin(t * 10.3) * 0.08) + arm.kickPitch;
}

function fire(w: World, input: InputFrame): void {
  const { arm, player: p } = w;
  const kind = arm.kinds![arm.kind];
  arm.want = 0;
  const [x, y, z] = eyesOf(w);
  if (arm.rounds === 0) {
    arm.rest = 16;
    arm.burst = 0;
    // No more bullets, but it is still a kilo and a half of steel.
    if (kind.feed === 'none' || kind.feed === 'fresh') return discard(w);
    mine(w, 'dry', 1, x, y, z, PLAYER);
    return load(w);
  }
  arm.rounds--;
  if (w.god && arm.rounds === 0) arm.rounds = kind.rounds;
  arm.shots++;
  arm.burst--;
  const angry = w.powers.carry?.what === 'anger';
  // Two guns take turns, until the left hand has something better to do.
  const pair = kind.feed === 'fresh';
  const alone = pair && (arm.leftAway > 0 || w.powers.grip !== null);
  const hand = pair && !alone && arm.rounds % 2 === 0 ? 'left' : 'right';
  arm.rest = Math.round((arm.burst > 0 ? kind.rest : kind.pause ?? kind.rest) * (angry ? 0.7 : 1) * (alone ? 2 : 1));
  if (kind.cock) arm.cock = kind.cock[0] + kind.cock[1];
  const helped = help(w, input, x, y, z);
  for (let i = 0; i < (kind.pellets ?? 1); i++) {
    const [round, off] = [w.dice.range(0, 6.283), kind.spread ? kind.spread * Math.sqrt(w.dice.range(0, 1)) : 0];
    arm.bullets.push({ ...bullet(arm, x, y, z), ...toward(helped.yaw + cos(round) * off, helped.pitch + sin(round) * off), hurt: kind.hurt, left: kind.through ?? 0 });
  }
  const k = kind.kick * (1 - arm.steady * 0.6) * (angry ? 1.3 : 1);
  arm.kickPitch = Math.min(0.24, arm.kickPitch + k);
  arm.kickYaw += k * w.dice.range(-0.55, 0.45);
  arm.deaf = Math.round(DEAF * kind.loud);
  mine(w, 'fire', kind.auto > 1 ? 0.75 : 1, x, y, z, PLAYER);
  w.happened[w.happened.length - 1].hand = hand;
  // A big one moves you as well.
  if (kind.pellets && !p.grounded) {
    const way = toward(input.yaw, input.pitch);
    p.vx -= way.dx * 3;
    p.vy -= way.dy * 3;
    p.vz -= way.dz * 3;
  }
  if (kind.loud > 0) scare(w, kind.loud);
}

function toward(yaw: number, pitch: number): { dx: number; dy: number; dz: number } {
  const flat = cos(pitch);
  return { dx: -sin(yaw) * flat, dy: sin(pitch), dz: -cos(yaw) * flat };
}

/** Aim help bends a bullet a little toward a body it would have just missed. Never as much as it does for a thought. */
function help(w: World, input: InputFrame, x: number, y: number, z: number): { yaw: number; pitch: number } {
  const out = { yaw: input.yaw + w.arm.yaw, pitch: input.pitch + w.arm.pitch };
  const most = (input.help ?? 0) * 0.14 * (w.powers.carry?.what === 'longing' ? 2.5 : 1);
  if (most === 0) return out;
  const { dx, dy, dz } = toward(out.yaw, out.pitch);
  let least = most;
  let by: [number, number] | null = null;
  for (const o of w.people) {
    if (o.down) continue;
    const l = length(o.x - x, o.z - z);
    if (l < 1.5 || l > 40) continue;
    const ahead = (o.x - x) * dx + (o.z - z) * dz;
    if (ahead <= 0) continue;
    // How far it goes past, to the left.
    const side = ((o.x - x) * dz - (o.z - z) * dx) / l;
    const over = Math.max(0, Math.abs(side) - 0.2) / l;
    const at = y + (dy / Math.max(0.2, length(dx, dz))) * l;
    if (over === 0 || over > least || at < o.y || at > o.y + 1.8 || !w.space.clear(x, y, z, o.x, o.y + 1.2, o.z)) continue;
    least = over;
    by = [side > 0 ? over : -over, 0];
  }
  return by ? { yaw: out.yaw + by[0], pitch: out.pitch } : out;
}

/** One tick of flight. True when it is over. */
function fly(w: World, b: Bullet, shoved: Map<Person, Strike[]>): boolean {
  const kind = w.arm.kinds![b.from];
  if (b.thrown) b.dy -= (9 / THROWN) * DT;
  const far = (b.thrown ? THROWN : kind.speed ?? SPEED) * DT;
  const wall = w.space.ray(b.x, b.y, b.z, b.dx, b.dy, b.dz, far);
  let t = wall?.t ?? far;
  let who: Person | null = null;
  let zone: Zone = 'chest';
  const hull = hullAhead(w, b.x, b.y, b.z, b.dx, b.dy, b.dz, t);
  if (hull) t = hull.t;
  for (const o of w.people) {
    if ((o.down && !o.limp) || o.ridden || b.done.includes(o.id)) continue;
    const found = o.limp ? throughLimp(o.limp, b.x, b.y, b.z, b.dx, b.dy, b.dz, t, b.thrown ? 0.1 : 0.02) : o.kind.flies ? through(b, o.x, o.y + 0.2, o.z, 0.3, 0.3, t) : body(b, o, t);
    if (!found || found.t >= t) continue;
    if (o.agent && !b.thrown && !kind.pellets && dodge(w, o, b.x - b.dx * 9, b.z - b.dz * 9)) {
      b.done.push(o.id);
      continue;
    }
    t = found.t;
    who = o;
    zone = found.zone;
  }
  if (kind.loud > 0) for (const o of w.people) if (o !== who && !o.down && !b.thrown && !b.past.includes(o.id) && !b.done.includes(o.id) && passes(b, o, t)) {
    b.past.push(o.id);
    graze(o);
  }
  b.x += b.dx * t;
  b.y += b.dy * t;
  b.z += b.dz * t;
  b.age++;
  const strike = (what: Strike['what']): Strike => {
    const s: Strike = { what, who: who?.id ?? -1, zone, from: b.from, x: b.x, y: b.y, z: b.z, dx: b.dx, dy: b.dy, dz: b.dz };
    w.arm.strikes.push(s);
    return s;
  };
  // It is past caring, and it still has weight.
  const much = b.thrown ? 1 : kind.sleeps ? 0 : Math.min(3, kind.hurt / 24);
  if (who?.down) {
    const what = b.thrown ? 'clatter' : kind.sleeps ? 'prick' : platesOf(w, who)[zone] > 0 ? 'ping' : 'flesh';
    strike(what);
    knock(w, who, zone, b.x, b.y, b.z, b.dx, b.dy, b.dz, much);
    if (!w.happened.some((e) => e.what === what && e.who === who.id)) tell(w, what, 0.7, b.x, b.y, b.z, who.id);
    b.done.push(who.id);
    return b.left-- <= 0;
  }
  if (who) {
    const s = strike(struck(w, who, zone, b, kind));
    if (kind.pellets && !b.thrown && !who.kind.flies) shoved.set(who, [...(shoved.get(who) ?? []), s]);
    knock(w, who, zone, b.x, b.y, b.z, b.dx, b.dy, b.dz, much);
    b.done.push(who.id);
    return b.left-- <= 0;
  }
  if (hull) {
    strike(b.thrown ? 'clatter' : 'ping');
    dent(w, hull.v, kind.hurt * 0.15, b.x, b.y, b.z);
    return true;
  }
  if (wall) {
    strike(b.thrown ? 'clatter' : 'hole');
    // One bang of many pellets is one noise in the wall.
    if (b.thrown) {
      tell(w, 'clatter', 1, b.x, b.y, b.z, -1, 14);
      w.happened[w.happened.length - 1].gun = b.from;
    } else if (!w.happened.some((e) => e.what === 'hole')) tell(w, 'hole', Math.max(0.3, kind.loud), b.x, b.y, b.z);
    if (kind.pellets && !b.thrown) lock(w, wall.box, b);
    if (b.left-- > 0) return !pierces(w, b, wall.box);
  }
  return wall !== null || b.age > 60;
}

/** Out on the other side of a wall that isn't too thick for it, slower by nothing and louder by a hole. */
function pierces(w: World, b: Bullet, box: Box): boolean {
  let out = THICK + 1;
  for (const [at, way, lo, hi] of [[b.x, b.dx, box.x0, box.x1], [b.y, b.dy, box.y0, box.y1], [b.z, b.dz, box.z0, box.z1]] as const) if (Math.abs(way) > 1e-6) out = Math.min(out, Math.max((lo - at) / way, (hi - at) / way));
  if (out > THICK) return false;
  const on = out + 0.01;
  Object.assign(b, { x: b.x + b.dx * on, y: b.y + b.dy * on, z: b.z + b.dz * on });
  w.arm.strikes.push({ what: 'hole', who: -1, zone: 'chest', from: b.from, x: b.x, y: b.y, z: b.z, dx: -b.dx, dy: -b.dy, dz: -b.dz });
  return true;
}

/** A lock is made for keys. Close up, half of the pellets are enough for it. */
function lock(w: World, box: Box, b: Bullet): void {
  const door = w.space.doors.find((d) => d.box === box && !d.wide);
  const { player: p } = w;
  if (!door || length(b.x - p.x, b.z - p.z) > 4.5) return;
  if (w.arm.strikes.filter((s) => s.what === 'hole' && s.x > box.x0 - 0.05 && s.x < box.x1 + 0.05 && s.z > box.z0 - 0.05 && s.z < box.z1 + 0.05).length < 5) return;
  Object.assign(door, { wide: true, locked: false, shutAt: 0 });
  tell(w, 'burst', 1, b.x, b.y, b.z, PLAYER, 30);
}

/** Enough lead at once moves anybody, whatever they wear. */
function shove(w: World, o: Person, all: Strike[]): void {
  if (o.down || o.borne || all.length < 4) return;
  const l = length(o.x - w.player.x, o.z - w.player.z);
  const much = (all.length / 9) * Math.max(0, 1 - l / 11);
  if (much < 0.3) return;
  const { dx, dz } = all[0];
  unhelm(w, o);
  fling(w, o, dx * 11 * much, 1.2 + 2.6 * much, dz * 11 * much);
  tell(w, 'shove', much, o.x, o.y + 1.1, o.z, o.id, 8);
}

/** First they stop caring, then they sit down. Nobody hears a thing. */
function doze(w: World, o: Person, left: number): void {
  const { drowsy } = w.arm;
  if (o.down) return void drowsy.delete(o.id);
  drowsy.set(o.id, left - 1);
  o.call = 0;
  if (left % 20 === 0) feel(o.mind, 'calm', 0.3);
  if (left < DOZE * 0.6) o.mind.sides.delete(PLAYER);
  if (left > 1) return;
  drowsy.delete(o.id);
  Object.assign(o, { down: true, health: 0, way: null, borne: null, says: null, knock: { x: 0, z: 0, how: 0, tick: w.tick } });
  o.gun.phase = 'down';
  goOut(w, o, 0, 0, PLAYER);
  tell(w, 'fall', 0.5, o.x, o.y, o.z, o.id, 2);
}

type Found = { t: number; zone: Zone };
/** An upright capsule is close enough to a body, if it is a different one for head, trunk and legs. */
function body(b: Bullet, o: Person, far: number): Found | null {
  const low = o.low * 0.62;
  const ahead = -sin(o.yaw) * b.dx - cos(o.yaw) * b.dz;
  let best: Found | null = null;
  const grow = b.thrown ? 0.12 : 0;
  for (const [zone, middle, half, r] of [['head', HEAD - low, 0.14, 0.15], [ahead < 0 ? 'chest' : 'back', 1.17 - low * 0.8, 0.31, 0.25], ['legs', 0.43 - low * 0.35, 0.43 - low * 0.3, 0.21]] as const) {
    const found = through(b, o.x, o.y + middle, o.z, half + grow, r + grow, far);
    if (found && (!best || found.t < best.t)) best = { t: found.t, zone };
  }
  return best;
}

/** Where a bullet enters an upright cylinder, if it does before `far`. */
function through(b: Bullet, x: number, y: number, z: number, half: number, r: number, far: number): Found | null {
  const [ox, oz] = [b.x - x, b.z - z];
  const a = b.dx * b.dx + b.dz * b.dz;
  const k = ox * b.dx + oz * b.dz;
  const c = ox * ox + oz * oz - r * r;
  if (a < 1e-6) return null;
  const d = k * k - a * c;
  if (d < 0) return null;
  const t = Math.max(0, (-k - Math.sqrt(d)) / a);
  if (t > far || (c > 0 && k > 0)) return null;
  return Math.abs(b.y + b.dy * t - y) <= half ? { t, zone: 'chest' } : null;
}

/** Whether it goes past somebody's ears in this tick. */
function passes(b: Bullet, o: Person, far: number): boolean {
  const [x, y, z] = [o.x - b.x, o.y + 1.4 - o.low * 0.6 - b.y, o.z - b.z];
  const along = x * b.dx + y * b.dy + z * b.dz;
  if (along < 0 || along > far) return false;
  return length3(x - b.dx * along, y - b.dy * along, z - b.dz * along) < 1;
}

/** Nobody likes that sound. It spoils an aim, and frightens those who aren't paid for this. */
function graze(o: Person): void {
  if (o.kind.flies) return;
  if (o.gun.phase === 'aim') o.gun.t = Math.min(AIM, o.gun.t + 12);
  feel(o.mind, 'fear', o.mind.trained ? 0.07 : 0.5, sees(o) ? PLAYER : undefined);
}

const sees = (o: Person): boolean => (o.mind.sees.get(PLAYER) ?? 0) >= 1;

/** What it did to them. Told once a shot, however many pellets there were. */
function struck(w: World, o: Person, zone: Zone, b: Bullet, kind: GunKind): Strike['what'] {
  const how = { dx: b.dx * 1.6, dz: b.dz * 1.6, by: PLAYER };
  const say = (what: 'ping' | 'plate' | 'flesh', much = 1, noise = 0): typeof what => {
    if (!w.happened.some((e) => e.what === what && e.who === o.id)) tell(w, what, much, b.x, b.y, b.z, o.id, noise);
    return what;
  };
  if (b.thrown) {
    if (o.kind.flies) hit(w, o, { hurt: 24, daze: 12, ...how });
    else {
      // Something heavy, right in the face.
      unhelm(w, o);
      hit(w, o, { hurt: b.hurt, daze: 58, ...how });
      angered(w, o);
    }
    tell(w, 'shove', 1, b.x, b.y, b.z, o.id, 8);
    return 'shove';
  }
  if (o.kind.flies) {
    if (!kind.sleeps) hit(w, o, { hurt: b.hurt, daze: 12, ...how });
    return say('ping');
  }
  if (isRival(w, o) && parries(w, o)) return say('ping');
  const plates = platesOf(w, o);
  // A helmet only helps while it's on.
  const bare = plates[zone] <= 0 || (zone === 'head' && o.kind.shut && !o.shut);
  if (kind.sleeps) {
    // From behind and close up there is always the neck.
    const neck = zone !== 'legs' && -sin(o.yaw) * b.dx - cos(o.yaw) * b.dz > 0.5 && length(o.x - w.player.x, o.z - w.player.z) < 3.2;
    if (!bare && !neck) return say('ping', 0.3);
    if (!w.arm.drowsy.has(o.id)) w.arm.drowsy.set(o.id, DOZE);
    feel(o.mind, 'calm', 0.7);
    tell(w, 'prick', 1, b.x, b.y, b.z, o.id);
    return 'prick';
  }
  if (bare) {
    hit(w, o, { hurt: b.hurt * { head: 2.4, chest: 1, back: 1.1, legs: 0.55 }[zone], daze: zone === 'legs' ? 26 : 15, ...how });
    if (!o.mind.trained) feel(o.mind, 'fear', 1, PLAYER);
    angered(w, o);
    return say('flesh', zone === 'head' ? 1.4 : 1);
  }
  // What goes through things brings along what the plate didn't stop.
  const rest = kind.through ? Math.max(0, b.hurt - plates[zone]) : 0;
  const some = b.hurt * THROUGH + rest;
  plates[zone] -= b.hurt;
  if (plates[zone] > 0 && o.health > some) {
    // It rocks them, and that's all. They go on with what they were doing.
    o.health -= some;
    o.knock = { x: how.dx * 0.35, z: how.dz * 0.35, how: 4, tick: w.tick };
    remember(o.mind, 'hurt', w.tick, PLAYER, o.x, o.y, o.z);
    share(w, o.id, { hurt: some, daze: 0, ...how });
    angered(w, o);
    return say('ping');
  }
  plates[zone] = 0;
  if (zone === 'head') unhelm(w, o);
  hit(w, o, { hurt: some, daze: 34, ...how });
  // Somebody paid for that plate so that he wouldn't have to be brave.
  feel(o.mind, 'fear', 0.42, PLAYER);
  angered(w, o);
  return say('plate', 1, 10);
}

/** Now they know what you are, and about where. */
function angered(w: World, o: Person): void {
  if (o.down) return;
  if (sideOf(o.mind, PLAYER) !== 'friend') o.mind.sides.set(PLAYER, 'foe');
  blame(w, o, PLAYER);
  if (!known(o.mind, PLAYER, 0.6)) believe(o.mind, PLAYER, w.player.x, w.player.y, w.player.z, 0.7, w.tick);
}

/** A bang in a street full of people. It goes straight through the air, and a wall only takes some of it. */
function scare(w: World, loud: number): void {
  const { player: p } = w;
  for (const o of w.people) {
    if (o.down || o.kind.flies || o.kind.ears || o.ridden) continue;
    const { mind } = o;
    const l = length3(o.x - p.x, (o.y - p.y) * 2, o.z - p.z) * (w.space.clear(p.x, p.y + 1.5, p.z, o.x, o.y + 1.5, o.z) ? 1 : 1.8) / loud;
    if (l > 45) continue;
    remember(mind, 'shot', w.tick, PLAYER, p.x, p.y, p.z);
    if (!mind.trained) feel(mind, 'fear', Math.min(1, 0.75 * loud) * Math.max(0, 1 - l / 26), sees(o) ? PLAYER : undefined);
    else {
      if (mind.wants.do === 'post') mind.wants = { do: 'look', x: p.x, y: p.y + 1, z: p.z, until: w.tick + 100 };
      if (mind.temper.what === 'fear' || loud > 1.3) feel(mind, 'fear', 0.06 * loud);
    }
  }
}

/** Whoever looks at a gun for a while starts to sweat. */
function stare(w: World): void {
  if (w.arm.kinds![w.arm.kind].sleeps) return;
  for (const o of w.people) {
    if (o.down || o.kind.flies || o.kind.ears || !sees(o) || sideOf(o.mind, PLAYER) === 'friend') continue;
    if (!o.mind.trained) feel(o.mind, 'fear', 0.055, PLAYER);
    else if (sideOf(o.mind, PLAYER) === 'none') o.mind.sides.set(PLAYER, 'foe');
  }
}
