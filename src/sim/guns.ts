/**
 * The player's gun, an experiment that can be taken out again: this file, src/content/guns.ts, src/render/guns.ts,
 * src/audio/guns.ts, and every line elsewhere that names `arm`.
 *
 * Three rules. Armor sits in four places, each breaks by itself, and what is under it is soft. Your hand was never
 * trained, so the barrel wanders, and the bullet goes exactly where it points. And while you Listen to somebody who was
 * trained, your hand knows how, until the bang throws you out of their head.
 */
import { knock, throughLimp } from './limp.ts';
import { BUTTON, type InputFrame } from './input.ts';
import { cos, length, length3, sin } from './math.ts';
import { believe, feel, PLAYER, remember, sideOf, type Feeling } from './mind.ts';
import { AIM, blame, HEAD, hit, known, unhelm, type Person } from './people.ts';
import { DT } from './player.ts';
import { share } from './powers.ts';
import { dent, hullAhead } from './vehicles.ts';
import { doorAhead, eyesOf, postAhead, prizeAhead, standAhead, tell, type World } from './world.ts';

export interface GunKind {
  id: 'pistol' | 'taken';
  name: string;
  rounds: number;
  /** What a bullet does to bare skin. */
  hurt: number;
  /** Ticks between two shots. */
  rest: number;
  auto: boolean;
  /** How far a shot throws the barrel up, in radians. */
  kick: number;
  /** Ticks to load it again, for somebody who never learned it. */
  load: number;
  /** Whether you have more magazines for it. */
  spare: boolean;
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
}

export interface Arm {
  /** What the player owns. Without guns at all, none of this happens. */
  kinds: Record<GunKind['id'], GunKind> | null;
  armor: ArmorOf;
  kind: GunKind['id'];
  /** In the hand, or put away. */
  out: boolean;
  /** How far up it is, 0 to 1. */
  up: number;
  rounds: number;
  /** What is left in the pistol while the hand holds somebody else's. */
  kept: number;
  rest: number;
  /** A press waits a few ticks for a gun that is nearly ready. */
  want: number;
  /** Ticks left of loading, and how long it takes in all. */
  load: number;
  loads: number;
  /** Ticks in which the right hand casts instead. */
  away: number;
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
  /** Where the last bullet ended, and in whom, or -1: for whoever draws the mark. */
  struck: { who: number; zone: Zone; thrown: boolean; x: number; y: number; z: number; dx: number; dy: number; dz: number } | null;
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
/** What the feeling you carry does to your hand. */
const NERVES: Record<Feeling, { stray: number; quick: number }> = {
  fear: { stray: 1.9, quick: 2.6 }, anger: { stray: 1.35, quick: 1.4 }, calm: { stray: 0.4, quick: 0.6 }, grief: { stray: 1, quick: 0.5 }, longing: { stray: 0.9, quick: 0.8 },
};

export function newArm(old?: Arm): Arm {
  const arm: Arm = {
    kinds: old?.kinds ?? null, armor: old?.armor ?? {}, kind: 'pistol', out: false, up: 0, rounds: 0, kept: 0, rest: 0, want: 0, load: 0, loads: 1, away: 0,
    yaw: 0, pitch: 0, kickYaw: 0, kickPitch: 0, steady: 0, from: -1, deaf: 0, time: 0, bullets: [], plates: new Map(), robbed: [], struck: null,
  };
  arm.rounds = arm.kept = arm.kinds?.pistol.rounds ?? 0;
  return arm;
}

/** Puts another gun into the hand, full. */
export function take(arm: Arm, kind: GunKind['id']): void {
  if (!arm.kinds) return;
  if (arm.kind === 'pistol') arm.kept = arm.rounds;
  Object.assign(arm, { kind, rounds: kind === 'pistol' ? arm.kept : arm.kinds[kind].rounds, load: 0, up: 0, want: 0, rest: 0 });
}

/** Whether the gun is what the Spike button works right now. */
export function armed(w: World): boolean {
  const { arm, powers } = w;
  if (!arm.kinds || !arm.out || powers.echo) return false;
  return !powers.ride || w.people[powers.ride.who - 1].kind.gun;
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
  if (!arm.kinds) return;
  arm.time++;
  for (const k of ['rest', 'want', 'away', 'deaf'] as const) if (arm[k] > 0) arm[k]--;
  if (p.pressed & BUTTON.gun) draw(w);
  // The right hand can cast at any time. The gun goes down for it, and comes back by itself.
  if (p.pressed & BUTTON.right && arm.out && !powers.ride) {
    arm.away = 34;
    arm.load = 0;
  }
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
    if (arm.load > 0 && --arm.load === 0) {
      arm.rounds = kind.rounds;
      tell(w, 'loaded', 1, p.x, p.y + 1.3, p.z, PLAYER);
    }
    if (p.pressed & BUTTON.load && !inReach(w)) load(w);
    if (p.pressed & BUTTON.spike) arm.want = 8;
    if (arm.up === 1 && arm.load === 0 && arm.rest === 0 && (arm.want > 0 || (kind.auto && arm.rounds > 0 && p.held & BUTTON.spike))) fire(w, input);
  }
  if (!w.still) {
    for (let i = arm.bullets.length - 1; i >= 0; i--) if (fly(w, arm.bullets[i])) arm.bullets.splice(i, 1);
  }
  if (arm.up === 1 && w.tick % 9 === 0) stare(w);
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
    return tell(w, 'rob', 1, fallen.x, fallen.y + 0.4, fallen.z, fallen.id);
  }
  arm.out = !arm.out;
  arm.load = arm.want = 0;
  tell(w, arm.out ? 'draw' : 'stow', 1, p.x, p.y + 1.2, p.z, PLAYER);
}

function load(w: World): void {
  const { arm, player: p } = w;
  const kind = arm.kinds![arm.kind];
  if (!kind.spare || arm.load > 0 || arm.rounds === kind.rounds) return;
  // Fingers that learned it need half the time.
  arm.load = arm.loads = Math.round(kind.load * (1 - arm.steady * 0.48));
  tell(w, 'load', arm.loads / 60, p.x, p.y + 1.2, p.z, PLAYER);
}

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
  const stray = (STRAY * body * nerves.stray) * (1 - arm.steady) + TRAINED * arm.steady;
  const t = arm.time * DT * nerves.quick;
  arm.kickYaw *= 0.94 - arm.steady * 0.14;
  arm.kickPitch *= 0.94 - arm.steady * 0.14;
  arm.yaw = stray * (sin(t * 1.27) * 0.75 + sin(t * 2.83 + 1.3) * 0.4 + sin(t * 9.1) * 0.08) + arm.kickYaw;
  arm.pitch = stray * (sin(t * 1.71 + 0.6) * 0.6 + sin(t * 2.39 + 2.1) * 0.35 + sin(t * 10.3) * 0.08) + arm.kickPitch;
}

function fire(w: World, input: InputFrame): void {
  const { arm } = w;
  const kind = arm.kinds![arm.kind];
  arm.want = 0;
  const [x, y, z] = eyesOf(w);
  if (arm.rounds === 0) {
    arm.rest = 16;
    if (kind.spare) {
      tell(w, 'dry', 1, x, y, z, PLAYER);
      return load(w);
    }
    // No more bullets, but it is still a kilo and a half of steel.
    arm.bullets.push({ x, y: y - 0.1, z, ...toward(input.yaw, input.pitch + 0.06), hurt: 9, age: 0, thrown: true, past: [] });
    take(arm, 'pistol');
    return tell(w, 'toss', 1, x, y, z, PLAYER);
  }
  arm.rounds--;
  const angry = w.powers.carry?.what === 'anger';
  arm.rest = Math.round(kind.rest * (angry ? 0.7 : 1));
  const helped = help(w, input, x, y, z);
  arm.bullets.push({ x, y, z, ...toward(helped.yaw, helped.pitch), hurt: kind.hurt, age: 0, thrown: false, past: [] });
  const k = kind.kick * (1 - arm.steady * 0.6) * (angry ? 1.3 : 1);
  arm.kickPitch = Math.min(0.24, arm.kickPitch + k);
  arm.kickYaw += k * w.dice.range(-0.55, 0.45);
  arm.deaf = DEAF;
  tell(w, 'fire', kind.auto ? 0.75 : 1, x, y, z, PLAYER);
  scare(w);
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
function fly(w: World, b: Bullet): boolean {
  if (b.thrown) b.dy -= (9 / THROWN) * DT;
  const far = (b.thrown ? THROWN : SPEED) * DT;
  const wall = w.space.ray(b.x, b.y, b.z, b.dx, b.dy, b.dz, far);
  let t = wall?.t ?? far;
  let who: Person | null = null;
  let zone: Zone = 'chest';
  const hull = hullAhead(w, b.x, b.y, b.z, b.dx, b.dy, b.dz, t);
  if (hull) t = hull.t;
  for (const o of w.people) {
    if ((o.down && !o.limp) || o.ridden) continue;
    const found = o.limp ? throughLimp(o.limp, b.x, b.y, b.z, b.dx, b.dy, b.dz, t, b.thrown ? 0.1 : 0.02) : o.kind.flies ? through(b, o.x, o.y + 0.2, o.z, 0.3, 0.3, t) : body(b, o, t);
    if (!found || found.t >= t) continue;
    t = found.t;
    who = o;
    zone = found.zone;
  }
  for (const o of w.people) if (o !== who && !o.down && !b.thrown && !b.past.includes(o.id) && passes(b, o, t)) {
    b.past.push(o.id);
    graze(o);
  }
  b.x += b.dx * t;
  b.y += b.dy * t;
  b.z += b.dz * t;
  b.age++;
  if (who || wall) w.arm.struck = { who: who?.id ?? -1, zone, thrown: b.thrown, x: b.x, y: b.y, z: b.z, dx: b.dx, dy: b.dy, dz: b.dz };
  if (who?.down) {
    // It is past caring, and it still has weight.
    knock(w, who, zone, b.x, b.y, b.z, b.dx, b.dy, b.dz);
    const plate = platesOf(w, who)[zone] > 0;
    tell(w, b.thrown ? 'clatter' : plate ? 'ping' : 'flesh', 0.7, b.x, b.y, b.z, who.id);
  } else if (who) {
    struck(w, who, zone, b);
    knock(w, who, zone, b.x, b.y, b.z, b.dx, b.dy, b.dz);
  } else if (hull) {
    dent(w, hull.v, b.hurt * 0.15, b.x, b.y, b.z);
    return true;
  }
  else if (wall) tell(w, b.thrown ? 'clatter' : 'hole', 1, b.x, b.y, b.z, -1, b.thrown ? 14 : 0);
  return who !== null || wall !== null || b.age > 60;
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

function struck(w: World, o: Person, zone: Zone, b: Bullet): void {
  const how = { dx: b.dx * 1.6, dz: b.dz * 1.6, by: PLAYER };
  if (o.kind.flies) {
    tell(w, 'ping', 1, b.x, b.y, b.z, o.id);
    return hit(w, o, { hurt: b.hurt, daze: 12, ...how });
  }
  if (b.thrown) {
    // Something heavy, right in the face.
    unhelm(w, o);
    hit(w, o, { hurt: b.hurt, daze: 58, ...how });
    tell(w, 'shove', 1, b.x, b.y, b.z, o.id, 8);
    return angered(w, o);
  }
  const plates = platesOf(w, o);
  // A helmet only helps while it's on.
  const bare = plates[zone] <= 0 || (zone === 'head' && o.kind.shut && !o.shut);
  if (bare) {
    hit(w, o, { hurt: b.hurt * { head: 2.4, chest: 1, back: 1.1, legs: 0.55 }[zone], daze: zone === 'legs' ? 26 : 15, ...how });
    tell(w, 'flesh', zone === 'head' ? 1.4 : 1, b.x, b.y, b.z, o.id);
    if (!o.mind.trained) feel(o.mind, 'fear', 1, PLAYER);
    return angered(w, o);
  }
  plates[zone] -= b.hurt;
  const through = b.hurt * THROUGH;
  if (plates[zone] > 0 && o.health > through) {
    // It rocks them, and that's all. They go on with what they were doing.
    o.health -= through;
    o.knock = { x: how.dx * 0.35, z: how.dz * 0.35, how: 4, tick: w.tick };
    remember(o.mind, 'hurt', w.tick, PLAYER, o.x, o.y, o.z);
    share(w, o.id, { hurt: through, daze: 0, ...how });
    tell(w, 'ping', 1, b.x, b.y, b.z, o.id);
    return angered(w, o);
  }
  plates[zone] = 0;
  if (zone === 'head') unhelm(w, o);
  hit(w, o, { hurt: through, daze: 34, ...how });
  tell(w, 'plate', 1, b.x, b.y, b.z, o.id, 10);
  // Somebody paid for that plate so that he wouldn't have to be brave.
  feel(o.mind, 'fear', 0.42, PLAYER);
  angered(w, o);
}

/** Now they know what you are, and about where. */
function angered(w: World, o: Person): void {
  if (o.down) return;
  if (sideOf(o.mind, PLAYER) !== 'friend') o.mind.sides.set(PLAYER, 'foe');
  blame(w, o, PLAYER);
  if (!known(o.mind, PLAYER, 0.6)) believe(o.mind, PLAYER, w.player.x, w.player.y, w.player.z, 0.7, w.tick);
}

/** A bang in a street full of people. It goes straight through the air, and a wall only takes some of it. */
function scare(w: World): void {
  const { player: p } = w;
  for (const o of w.people) {
    if (o.down || o.kind.flies || o.kind.ears || o.ridden) continue;
    const { mind } = o;
    const l = length3(o.x - p.x, (o.y - p.y) * 2, o.z - p.z) * (w.space.clear(p.x, p.y + 1.5, p.z, o.x, o.y + 1.5, o.z) ? 1 : 1.8);
    if (l > 45) continue;
    remember(mind, 'shot', w.tick, PLAYER, p.x, p.y, p.z);
    if (!mind.trained) feel(mind, 'fear', 0.75 * Math.max(0, 1 - l / 26), sees(o) ? PLAYER : undefined);
    else {
      if (mind.wants.do === 'post') mind.wants = { do: 'look', x: p.x, y: p.y + 1, z: p.z, until: w.tick + 100 };
      if (mind.temper.what === 'fear') feel(mind, 'fear', 0.06);
    }
  }
}

/** Whoever looks at a gun for a while starts to sweat. */
function stare(w: World): void {
  for (const o of w.people) {
    if (o.down || o.kind.flies || o.kind.ears || !sees(o) || sideOf(o.mind, PLAYER) === 'friend') continue;
    if (!o.mind.trained) feel(o.mind, 'fear', 0.055, PLAYER);
    else if (sideOf(o.mind, PLAYER) === 'none') o.mind.sides.set(PLAYER, 'foe');
  }
}
