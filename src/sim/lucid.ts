/**
 * Lucid: the city is something everybody agrees on, and you stopped. Weight, bullets and time are habits, and habits
 * can be dropped.
 *
 * With either half in a hand your own body is free: it leaps, runs along walls, comes down like a hammer, and flies.
 * Listen so hard that you hear a shot before it's fired, and time crawls. The left hand holds: a body, or every bullet
 * on its way to you. The right hand pushes: whatever you hold, whoever you look at, or with nobody there, yourself.
 *
 * All of it comes out of one store, `player.lift`. Standing still in the world fills it, and so does a bullet that only
 * just misses. And whoever sees you do it loses a little of their own hold on what is possible: that is fear.
 *
 * `powers.basic` leaves five of these: leap, fly, slow time, stop bullets and send them back, and a strike that lunges.
 * The right hand then has the two of vivid.ts instead of the push.
 */
import { cutOff } from './alarm.ts';
import { hurl, weight, type Doll } from './doll.ts';
import { take as takeGun } from './guns.ts';
import { can, weaker } from './growth.ts';
import { BUTTON, type InputFrame } from './input.ts';
import { bodyAhead, getUp, giveWay, RISE, seize, stepLimp, type Limp } from './limp.ts';
import { clamp, cos, length, length3, sin } from './math.ts';
import { believe, feel, NOBODY, PLAYER, ruling, sideOf } from './mind.ts';
import { blame, headOf, hit, landed, unhelm, type Person } from './people.ts';
import { knows, lacks } from './known.ts';
import { DASH_SPEED, DT } from './player.ts';
import { nothing, tire, type Side } from './powers.ts';
import { moveBody, type Door } from './solid.ts';
import { glassAhead } from './keepsakes.ts';
import { mindAhead } from './spike.ts';
import { burst } from './vivid.ts';
import { eyesOf, tell, tellHand, type Shot, type World } from './world.ts';

/** What the left hand has hold of: somebody, or with nobody, the bullets in the air. */
export interface Grip {
  hand: Side;
  who: number;
  /** How far in front of the eyes, and ticks so far. */
  far: number;
  t: number;
  /** It began without focus, so the body pays. */
  strains: boolean;
  /** The button that has to stay down. */
  by: number;
}

/** How far the left hand reaches for a body. How far off bullets stop is in growth.ts, and close enough to see them turn. */
export const GRASP = 20;
/** A press shorter than this takes a gun, or pulls somebody close. */
export const TAP = 11;
/** How much of time is left when you Listen as hard as you can. */
export const CRAWL = 0.2;
/** What things take out of the store. Per tick for what goes on, and time crawls for about seven seconds. */
const COST = { slow: 0.0115, hold: 0.0026, bullet: 0.02, push: 0.13, slam: 0.12, kick: 0.05, door: 0.4, tap: 0.08 } as const;
/** What a bullet gives back that goes past your ear. */
const CLOSE = 0.16;
const FLING = 17;

/** Whether the body is free. Either half is enough. */
export const lucid = (w: World): boolean => (w.powers.left === 'hold' || w.powers.right === 'push' || w.powers.left === 'pour' || w.powers.right === 'burst') && !w.powers.ride && w.powers.hushed === 0;

/** What something takes out of the ring. Whoever has more focus pays less of it, and whoever has learned to, half while time crawls. */
export const costs = (w: World, price: number): number => (price / w.growth.now.store) * (w.powers.slow > 0.5 && w.growth.moves.has('clarity') ? 0.5 : 1);

/** Gives some of it back, as a share of the ring. */
export function refund(w: World, much: number, x: number, y: number, z: number): void {
  if (w.player.lift > 0.995) return;
  w.player.lift = Math.min(1, w.player.lift + much);
  tell(w, 'refund', much, x, y, z, PLAYER);
}

/** What is left of a power that your body pays for, where nothing in `weaker` says it better. */
export const WEAK = 0.5;
/** Takes what it costs, out of your focus and the rest out of your health. Says how much of the power that leaves: all of it, or `WEAK`. */
export function spend(w: World, price: number): number {
  const { player: me } = w;
  const short = costs(w, price) - me.lift;
  me.lift = Math.max(0, -short);
  if (short <= 0) return 1;
  me.owes += short;
  return WEAK;
}
/** The same for what goes on. Without `strains` it stops at nothing. */
export function drain(w: World, price: number, strains: boolean): void {
  const { player: me } = w;
  const short = costs(w, price) - me.lift;
  me.lift = Math.max(0, -short);
  if (strains && short > 0) me.owes += short;
}

/** How fast the game's clock runs, 1 or less. */
export const pace = (w: World): number => (w.arm.shelves ? SHELVES : 1 - (1 - CRAWL) * w.powers.slow);
/** Between shelves of guns the world all but stops. */
const SHELVES = 0.06;

const ahead = (input: InputFrame): [number, number, number] => {
  const flat = cos(input.pitch);
  return [-sin(input.yaw) * flat, sin(input.pitch), -cos(input.yaw) * flat];
};

/** Whoever sees the impossible believes a little less in everything else. */
export function awe(w: World, much: number, but = NOBODY): void {
  for (const p of w.people) {
    if (p.down || p.id === but || p.kind.flies || p.kind.ears || ruling(p.mind) === 'calm' || (p.mind.sees.get(PLAYER) ?? 0) < 0.6) continue;
    feel(p.mind, 'fear', (p.mind.trained ? 0.26 : 0.5) * much, PLAYER);
    if (p.gun.phase === 'aim') p.gun.t += 8;
    tell(w, 'awe', much, p.x, headOf(p), p.z, p.id);
  }
}

/** A shot on its way to you that the hand can still catch. */
export function incoming(w: World, s: Shot): boolean {
  if (s.by === PLAYER || s.held) return false;
  const [x, y, z] = [w.player.x - s.x, w.player.y + 1.2 - s.y, w.player.z - s.z];
  const l = length3(x, y, z);
  return l < 13 && (x * s.dx + y * s.dy + z * s.dz) / Math.max(0.1, l) > 0.6;
}

/** Bullets are in the air, or about to be. Nobody raises a hand at that and wants the man. */
export const danger = (w: World): boolean => w.shots.some((o) => incoming(w, o))
  || w.people.some((p) => !p.down && (p.gun.phase === 'fire' || (p.gun.phase === 'aim' && p.gun.t < 16)) && length3(p.gun.x - w.player.x, p.gun.y - w.player.y - 1.2, p.gun.z - w.player.z) < 1.5);

/** Whom a hand would get hold of. What it grips is a body, so helmets and machines are no help against it. */
export function graspable(w: World, input: InputFrame): Person | null {
  const help = Math.max(0.04, input.help ?? 0);
  // Somebody awake goes before somebody who lies there.
  return mindAhead(w, { ...input, help }, GRASP, (p) => !p.borne) ?? bodyAhead(w, ...eyesOf(w), ...ahead(input), GRASP, help);
}

// --- The hands ---

export function hold(w: World, input: InputFrame, hand: Side): void {
  const s = w.powers;
  const by = s.by[hand], lifts = can(w.growth, s.basic, 'hold');
  // A controller has one button for both, and bullets go first.
  const p = by === BUTTON.stop || !lifts || (by !== BUTTON.lift && danger(w)) ? null : graspable(w, input);
  // Slow time has to grow before it stops anything.
  if (by === BUTTON.lift ? !lifts : !p && !can(w.growth, s.basic, 'stop')) {
    lacks(w, by === BUTTON.lift ? 'hold' : 'stop');
    return tire(w, hand, 24);
  }
  if (!p && by === BUTTON.lift) return nothing(w, input, hand);
  s.grip = { by, hand, who: p?.id ?? NOBODY, far: p ? clamp(length3(p.x - w.player.x, p.y - w.player.y, p.z - w.player.z), 2.4, GRASP) : 0, t: 0, strains: w.player.lift < 0.04 };
  if (!p) return tellHand(w, 'palm', 1, w.player.x, w.player.y + 1.4, w.player.z, PLAYER, hand);
  s.last[hand] = p.id;
  lift(w, p);
  // It has them by whatever you looked at.
  if (p.limp) seize(p.limp, ...eyesOf(w), ...ahead(input));
  tellHand(w, 'grip', 1, p.x, headOf(p), p.z, p.id, hand);
  awe(w, 1, p.id);
}

/** Off the ground, and out of their own hands. */
function lift(w: World, p: Person, by = PLAYER): void {
  Object.assign(p, { borne: 'held', grounded: false, call: 0, says: null, way: null, cover: null });
  if (!p.kind.flies) giveWay(w, p, by);
  if (p.down) return;
  p.gun.phase = 'down';
  if (p.report > 0) cutOff(w, p);
  p.daze = p.dazed = Math.max(p.daze, 30);
  if (p.kind.flies) return;
  if (by === PLAYER && sideOf(p.mind, PLAYER) !== 'friend') p.mind.sides.set(PLAYER, 'foe');
  believe(p.mind, PLAYER, w.player.x, w.player.y, w.player.z, 0.9, w.tick);
  if (!p.mind.trained) feel(p.mind, 'fear', 0.7, PLAYER);
}

/** Sends a body through the air. It lands by itself. */
export function fling(w: World, p: Person, vx: number, vy: number, vz: number, by = PLAYER): void {
  lift(w, p, by);
  Object.assign(p, { borne: 'flung', flew: 0, vx, vy, vz });
  if (p.limp) toss(p.limp, vx, vy, vz);
  const l = Math.max(0.1, length(vx, vz));
  p.knock = { x: vx / l, z: vz / l, how: 50, tick: w.tick };
}

export function push(w: World, input: InputFrame, hand: Side): void {
  const s = w.powers;
  const [dx, dy, dz] = ahead(input);
  const [ex, ey, ez] = eyesOf(w);
  const { player: me } = w;
  tire(w, hand, 22);
  const { grip } = s;
  if (grip && grip.who > 0) {
    // What the other hand holds leaves it, fast.
    const p = w.people[grip.who - 1];
    s.grip = null;
    tire(w, grip.hand, 16);
    fling(w, p, dx * FLING, dy * FLING + 2.5, dz * FLING);
    return tellHand(w, 'push', 1.3, p.x, p.y + 1.1, p.z, p.id, hand);
  }
  const caught = w.shots.filter((o) => o.held);
  if (caught.length > 0) return giveBack(w, caught, hand);
  if (s.basic && !knows(w, 'burst')) {
    lacks(w, 'burst');
    return tire(w, hand, 24);
  }
  if (s.basic) return burst(w, input, hand);
  const p = graspable(w, input);
  const far = p ? length3(p.x - ex, p.y + 1 - ey, p.z - ez) : 0;
  const wall = p ? null : w.space.ray(ex, ey, ez, dx, dy, dz, 6);
  const door = p ? undefined : w.space.doors.find((d) => wall?.box === d.box && !d.wide);
  if (!p && !wall) return nothing(w, input, hand);
  const left = spend(w, COST.push);
  if (door) return breach(w, door);
  if (!p) {
    // You push the world. The world weighs more.
    const much = 12 * (1 - (wall!.t / 6) * 0.55) * left;
    me.vx -= dx * much;
    me.vz -= dz * much;
    me.vy = Math.max(me.vy, 0) * 0.5 - dy * much + 1.5;
    Object.assign(me, { grounded: false, offGround: 30, dash: 0, drop: false, wall: null });
    return tellHand(w, 'recoil', much / 12, ex + dx * wall!.t, ey + dy * wall!.t, ez + dz * wall!.t, PLAYER, hand);
  }
  s.last[hand] = p.id;
  // Whoever stands beside them gets some of it.
  for (const o of w.people) {
    if (o.down && !o.limp) continue;
    const [x, y, z] = [o.x - ex, o.y + (o.down ? 0.2 : 1) - ey, o.z - ez];
    const l = Math.max(0.3, length3(x, y, z));
    const straight = (x * dx + y * dy + z * dz) / l;
    if (o !== p && (straight < 0.9 || l > far + 2.5 || !w.space.clear(ex, ey, ez, o.x, o.y + 1.2, o.z))) continue;
    const much = (o === p ? 15 : 10) * (1 - (l / GRASP) * 0.45) * left;
    fling(w, o, (x / l) * much, 3.6 + Math.max(0, dy) * much, (z / l) * much);
  }
  tellHand(w, 'push', 1, p.x, p.y + 1.1, p.z, p.id, hand);
  tell(w, 'boom', 0.5, me.x, me.y + 1.3, me.z, PLAYER, 12);
  awe(w, 0.8, p.id);
}

/** A door flies open. A locked one takes more out of you. */
export function breach(w: World, door: Door): void {
  const [x, z] = [(door.def.x0 + door.def.x1) / 2, (door.def.z0 + door.def.z1) / 2];
  if (door.locked) spend(w, COST.door);
  Object.assign(door, { wide: true, locked: false, shutAt: 0 });
  tell(w, 'burst', 1, x, door.def.y0 + 1.1, z, PLAYER, 30);
}

/** Every bullet goes home. */
function giveBack(w: World, caught: readonly Shot[], hand: Side): void {
  for (const o of caught) {
    const by = w.people[o.by - 1];
    const to = by && !by.down ? by : w.people.find((p) => !p.down && sideOf(p.mind, PLAYER) === 'foe');
    if (!to) continue;
    const [x, y, z] = [to.x - o.x, to.y + 1.15 - o.y, to.z - o.z];
    const l = Math.max(0.1, length3(x, y, z));
    Object.assign(o, { held: false, by: PLAYER, age: 0, dx: x / l, dy: y / l, dz: z / l });
  }
  // Each of them has a second one to go to.
  if (w.growth.moves.has('ricochet')) for (const o of caught.filter((c) => !c.held)) {
    const first = o.by;
    const more = w.people.filter((p) => !p.down && !p.kind.flies && sideOf(p.mind, PLAYER) === 'foe' && (p.x - o.x) * o.dx + (p.z - o.z) * o.dz < 0.985 * length3(p.x - o.x, p.y + 1.15 - o.y, p.z - o.z) && w.space.clear(o.x, o.y, o.z, p.x, p.y + 1.15, p.z));
    const to = more[caught.indexOf(o) % Math.max(1, more.length)];
    if (!to) continue;
    const [x, y, z] = [to.x - o.x, to.y + 1.15 - o.y, to.z - o.z];
    const l = Math.max(0.1, length3(x, y, z));
    w.shots.push({ ...o, by: first, dx: x / l, dy: y / l, dz: z / l });
  }
  w.powers.grip = null;
  tellHand(w, 'return', caught.length, w.player.x, w.player.y + 1.3, w.player.z, PLAYER, hand);
  awe(w, 1.6);
}

// --- Every tick ---

export function stepLucid(w: World, input: InputFrame): void {
  const s = w.powers;
  const { player: me } = w;
  const free = lucid(w);
  if (me.pressed & BUTTON.listen && free && !knows(w, 'slow')) lacks(w, 'slow');
  // The button of a controller also crouches, so there it means nothing by itself.
  if (me.pressed & BUTTON.slam && !(me.pressed & BUTTON.crouch) && free && !me.grounded && !knows(w, 'hammer')) lacks(w, 'hammer');
  slow(w, free && (input.buttons & BUTTON.listen) !== 0 && s.blank === 0 && knows(w, 'slow'));
  if (!free) {
    if (s.grip) letGo(w);
    return;
  }
  if (s.grip) grasp(w, input);
  dodge(w);
  if (s.chain > 0) s.chain--;
  if (me.dash > 2) kick(w, input);
  if (me.flying) pass(w);
  for (const e of w.happened) {
    if (e.what === 'slam') slam(w, e.how);
    else if (e.what === 'crater' && e.who === PLAYER && !w.happened.some((o) => o.what === 'slam')) quake(w, e.how);
  }
}

/** How slow time gets without focus. */
const STRAINED = 0.6;
/** Listening so hard that time crawls. Once the store is empty it runs again until you let go and try anew. Then your body pays, and it crawls less. */
function slow(w: World, wants: boolean): void {
  const s = w.powers;
  const slows = (COST.slow * w.growth.now.crawl) / w.growth.now.store;
  if (!wants) s.spent = s.strains = false;
  else if (w.player.lift < slows * 2 && !s.strains) s[s.slow === 0 && !s.spent ? 'strains' : 'spent'] = true;
  const on = wants && !s.spent;
  const most = s.strains ? STRAINED : 1;
  if (on) {
    w.player.lift -= slows * s.slow;
    if (w.player.lift < 0) {
      // It lasts, so it has to be cheaper than the rest.
      w.player.owes -= w.player.lift * 0.5;
      w.player.lift = 0;
    }
    if (s.slow === 0) tell(w, 'crawl', 1, w.player.x, w.player.y + 1.5, w.player.z, PLAYER);
  } else if (s.crawls && s.slow >= STRAINED) tell(w, 'resume', 1, w.player.x, w.player.y + 1.5, w.player.z, PLAYER);
  s.crawls = on;
  s.slow = clamp(s.slow + (on ? 0.2 : -0.1), 0, on ? most : 1);
}

function grasp(w: World, input: InputFrame): void {
  const s = w.powers;
  const g = s.grip!;
  const { player: me } = w;
  g.t++;
  const p = g.who > 0 ? w.people[g.who - 1] : null;
  if (!(me.held & g.by) || (me.lift <= 0 && !g.strains) || me.gone || (p?.down && !p.limp)) return letGo(w);
  drain(w, COST.hold * (p ? 1 : 0.6), g.strains);
  if (!p) {
    const many = w.shots.filter((o) => o.held).length;
    const { palm } = g.strains ? weaker(w.growth.now) : w.growth.now;
    // One behind the other, so that they don't hang in a clump.
    for (const o of w.shots) if (incoming(w, o) && facing(input, me, o) && length3(o.x - me.x, o.y - me.y - 1.3, o.z - me.z) < palm - (many % 3) * 0.5) {
      o.held = true;
      drain(w, COST.bullet * (o.shell ? 8 : 1), g.strains);
      tell(w, 'stopped', 1, o.x, o.y, o.z, PLAYER);
      if (w.shots.filter((b) => b.held).length === 1) awe(w, 1.4);
    }
    return;
  }
  // They come a little closer, and then hang where you look.
  g.far += (clamp(g.far, 3, 5.5) - g.far) * 0.06;
  const [dx, dy, dz] = ahead(input);
  const [ex, ey, ez] = eyesOf(w);
  const room = Math.max(1.2, Math.min(g.far, (w.space.ray(ex, ey, ez, dx, dy, dz, g.far + 0.6)?.t ?? 99) - 0.5));
  const [x, y, z] = [ex + dx * room, Math.max(ey + dy * room - 1, me.y - 2), ez + dz * room];
  if (p.limp) {
    const { hook } = p.limp.doll;
    if (!hook) return;
    // Hung by a leg, they hang lower, and nobody is pulled through the floor.
    const to: [number, number, number] = [x, Math.max(ey + dy * room, me.y - 1) + sin(w.tick * 0.07) * 0.05, z];
    const soft = Math.min(1, g.t / 24) * 0.3;
    for (let k = 0; k < 3; k++) {
      const next = hook.to[k] + clamp((to[k] - hook.to[k]) * soft, -0.2, 0.2);
      hook.go[k] = (next - hook.to[k]) / DT;
      hook.to[k] = next;
    }
    p.daze = p.dazed = Math.max(p.daze, 24);
    return;
  }
  const pull = Math.min(1, g.t / 20) * 9;
  const most = 15;
  const way = (to: number, at: number, v: number): number => v + (clamp((to - at) * pull, -most, most) - v) * 0.2;
  Object.assign(p, { vx: way(x, p.x, p.vx), vy: way(y + sin(w.tick * 0.07) * 0.06, p.y, p.vy), vz: way(z, p.z, p.vz) });
  p.daze = p.dazed = Math.max(p.daze, 24);
}

const facing = (input: InputFrame, me: { x: number; z: number }, o: Shot): boolean => {
  const l = Math.max(0.1, length(o.x - me.x, o.z - me.z));
  return ((o.x - me.x) * -sin(input.yaw) + (o.z - me.z) * -cos(input.yaw)) / l > 0.1;
};

/** The hand opens. A quick press takes the gun instead, or brings them to you. */
function letGo(w: World): void {
  const s = w.powers;
  const g = s.grip!;
  s.grip = null;
  tire(w, g.hand, 14);
  const { player: me } = w;
  const fallen = w.shots.filter((o) => o.held);
  for (const o of fallen) tell(w, 'spill', 1, o.x, o.y, o.z, PLAYER);
  if (fallen.length > 0) w.shots.splice(0, w.shots.length, ...w.shots.filter((o) => !o.held));
  const p = g.who > 0 ? w.people[g.who - 1] : null;
  if (!p || (p.down && !p.limp)) return;
  if (g.t >= TAP) return fling(w, p, p.vx, p.vy, p.vz);
  const [dx, dz] = [me.x - p.x, me.z - p.z];
  const l = Math.max(0.5, length(dx, dz));
  spend(w, COST.tap);
  if (p.kind.gun && !p.disarmed && !p.down) {
    p.disarmed = true;
    p.borne = null;
    // It was quick, so they never left their feet for long.
    getUp(w, p, true);
    hit(w, p, { hurt: 0, daze: 44, dx: dx / l, dz: dz / l, by: PLAYER });
    tell(w, 'snatch', 1, p.x, p.y + 1.2, p.z, p.id);
    if (w.arm.kinds) {
      w.arm.robbed.push(p.id);
      takeGun(w.arm, 'taken');
      w.arm.out = true;
    }
    return awe(w, 1);
  }
  const fast = Math.min(13, 3 + l * 1.5);
  fling(w, p, (dx / l) * fast, 2.6 + clamp(me.y - p.y, 0, 4) * 2, (dz / l) * fast);
}

/** A bullet that nearly had you wakes you up further. */
function dodge(w: World): void {
  const { player: me } = w;
  for (const o of w.shots) {
    if (o.by === PLAYER || o.held || o.past) continue;
    const [x, y, z] = [me.x - o.x, me.y + me.h * 0.62 - o.y, me.z - o.z];
    // Only once it is behind you.
    if (x * o.dx + y * o.dy + z * o.dz > 0) continue;
    o.past = true;
    const off = length3(x, y, z);
    if (off > 2.2) continue;
    const along = x * o.dx + y * o.dy + z * o.dz;
    if (length3(x - o.dx * along, y - o.dy * along, z - o.dz * along) > 1.15) continue;
    me.lift = Math.min(1, me.lift + CLOSE);
    tell(w, 'close', 1, me.x - x, me.y + 1.5, me.z - z, PLAYER);
  }
}

/** After a strike that chains, so many ticks in which the next one comes at once and finds somebody from the corner of your eye. */
const CHAIN = 55;
/** With the basic powers the main button strikes. You lunge at whoever you look at, down from the air and out of flight too. */
export function strike(w: World, input: InputFrame): void {
  const { player: me } = w;
  if (!w.powers.basic || !lucid(w) || me.gone || me.climb || me.dashRest > 0 || me.dash > 0 || !(me.held & BUTTON.spike)) return;
  if (!knows(w, 'strike')) return void (me.pressed & BUTTON.spike && lacks(w, 'strike'));
  const { lunge, again } = w.growth.now;
  const p = mindAhead(w, { ...input, help: w.powers.chain > 0 ? 0.6 : Math.max(0.08, input.help ?? 0) }, lunge, (o) => !o.borne);
  // Glass that holds a keepsake can be struck like a jaw.
  const glass = p ? null : glassAhead(w, input, lunge);
  const to = p ?? (glass && { x: glass.x, y: glass.y - 1, z: glass.z });
  // At nobody it's a short step, once for each press.
  if (!to && (!(me.pressed & BUTTON.spike) || me.flying || !(me.grounded || me.airDash))) return;
  const [dx, dy, dz] = to ? [to.x - me.x, to.y - me.y, to.z - me.z] : [0, 0, 0];
  const l = length(dx, dz);
  // Farther than nine meters it only gets faster.
  const ticks = to ? Math.ceil(clamp((Math.max(l - 0.7, Math.abs(dy)) * 60) / DASH_SPEED, 4, 36)) : 7;
  // From high up there is less way to go than time to fall, so it's slower along the ground.
  const far = to ? clamp(((l - 0.7) * 60) / DASH_SPEED / ticks, 0.1, 2.4) : 1;
  Object.assign(me, {
    dashX: (l > 0.05 ? dx / l : -sin(input.yaw)) * far, dashZ: (l > 0.05 ? dz / l : -cos(input.yaw)) * far, dashY: to && (!me.grounded || dy > 0.5) ? (dy * 60) / ticks : 0,
    dash: ticks + 2, dashRest: Math.round(again), airDash: me.grounded, flying: false, rise: 0,
  });
  tell(w, 'dash', 1, me.x, me.y, me.z, PLAYER, 7);
  tell(w, 'lunge', ticks, me.x, me.y + 1.2, me.z, p?.id ?? PLAYER);
}

/** A dash ends in whoever fights you, or whoever you look at. */
function kick(w: World, input: InputFrame): void {
  const { player: me } = w;
  const meant = mindAhead(w, input, 3.2, (p) => !p.borne);
  const p = w.people.find((o) => !o.down && !o.borne && (o === meant || sideOf(o.mind, PLAYER) === 'foe') && Math.abs(o.y + 0.9 - me.y - 0.9) < 1.6
    && length(o.x - me.x, o.z - me.z) < 1.15 && (o.x - me.x) * me.dashX + (o.z - me.z) * me.dashZ > 0);
  if (!p) return;
  const chains = w.growth.moves.has('chain');
  const left = chains ? 1 : spend(w, COST.kick);
  const l = length(me.dashX, me.dashZ);
  const [dx, dz] = [me.dashX / l, me.dashZ / l];
  const blow = w.growth.now.blow * left;
  hit(w, p, { hurt: 16 * blow, daze: 40, dx: dx * 2, dz: dz * 2, by: PLAYER });
  p.soak = Math.min(0.9, p.soak + 0.3);
  unhelm(w, p);
  if (!p.down || p.limp) fling(w, p, dx * 12 * blow, 4.2 * (0.6 + 0.4 * blow), dz * 12 * blow);
  // You stop where they stood, and come off them a little.
  me.dash = me.dashY = 0;
  me.vx *= 0.25;
  me.vz *= 0.25;
  me.vy = 3.4;
  me.grounded = false;
  me.airDash = true;
  if (chains) {
    w.powers.chain = CHAIN;
    me.dashRest = Math.min(me.dashRest, 7);
  }
  tell(w, 'kick', 1, p.x, p.y + 1.1, p.z, p.id, 7);
  awe(w, 0.6, p.id);
}

/** What fast flight does to whatever it passes: whoever stands in the way is thrown, and a wall close by pushes back. Both are learned. */
function pass(w: World): void {
  const { player: me, growth: { moves, now } } = w;
  const fast = length3(me.vx, me.vy, me.vz);
  if (moves.has('ram') && fast > now.cruise * 1.15) for (const o of w.people) {
    if (o.down || o.borne || o.ridden || o.gone) continue;
    const [x, y, z] = [o.x - me.x, o.y - me.y, o.z - me.z];
    const l = Math.max(0.3, length(x, z));
    if (l > 2.8 || Math.abs(y) > 2.6) continue;
    hit(w, o, { hurt: 24 * now.blow, daze: 50, dx: me.vx / fast, dz: me.vz / fast, by: PLAYER });
    unhelm(w, o);
    if (!o.down || o.limp) fling(w, o, me.vx * 0.35 + (x / l) * 4, 4.5, me.vz * 0.35 + (z / l) * 4);
    tell(w, 'plow', 1, o.x, o.y + 1.1, o.z, o.id, 14);
    awe(w, 0.5, o.id);
  }
  if (!moves.has('skim') || w.tick % 6 !== 0 || fast < 12) return;
  const flat = Math.max(0.1, length(me.vx, me.vz)), [sx, sz] = [-me.vz / flat, me.vx / flat];
  const close = ([[sx, 0, sz], [-sx, 0, -sz], [0, -1, 0], [0, 1, 0]] as const).find(([x, y, z]) => w.space.ray(me.x, me.y + 0.9, me.z, x, y, z, SKIM, false));
  if (close) refund(w, 0.014, me.x + close[0] * 1.5, me.y + 0.9 + close[1] * 1.5, me.z + close[2] * 1.5);
}
/** How close a wall, a street or a roof has to be, from the middle of the body. */
const SKIM = 3.4;

/** You come down, and the street gives way first. */
function slam(w: World, how: number): void {
  const { player: me } = w;
  const wide = slamWidth(how);
  const much = spend(w, COST.slam);
  for (const o of w.people) {
    const [x, z] = [o.x - me.x, o.z - me.z];
    const l = Math.max(0.2, length(x, z));
    if ((o.down && !o.limp) || l > wide * much || Math.abs(o.y - me.y) > 1.6) continue;
    const near = 1 - l / (wide + 1);
    if (!o.down) hit(w, o, { hurt: 20 * near, daze: 50, dx: x / l, dz: z / l, by: PLAYER });
    if (near > 0.6) unhelm(w, o);
    if (!o.down || o.limp) fling(w, o, (x / l) * (4 + near * 7), 3 + near * 3.4, (z / l) * (4 + near * 7));
  }
  awe(w, 1.2);
}
/** You fell a long way, and whoever stands on the ground you broke loses their feet. It costs nothing and hurts little, since you didn't mean it. */
function quake(w: World, how: number): void {
  if (how < 23) return;
  const { player: me } = w;
  const wide = Math.min(4.5, (how - 14) * 0.13);
  for (const o of w.people) {
    const [x, z] = [o.x - me.x, o.z - me.z];
    const l = Math.max(0.2, length(x, z));
    if (o.down || o.kind.flies || l > wide || Math.abs(o.y - me.y) > 1) continue;
    const near = 1 - l / (wide + 1);
    hit(w, o, { hurt: 8 * near, daze: 40, dx: x / l, dz: z / l, by: PLAYER });
    fling(w, o, (x / l) * (2 + near * 4), 2 + near * 2.4, (z / l) * (2 + near * 4));
  }
  awe(w, 1);
}
/** How far it reaches, from how fast you came down. */
export const slamWidth = (how: number): number => Math.min(7, 1.6 + how * 0.17);

// --- Bodies in the air ---

/** One tick for somebody whose feet aren't on the ground, and who had no say in it. */
export function stepBorne(w: World, p: Person): void {
  if (p.daze > 0 && p.borne === 'flung') p.daze = Math.max(p.daze - 1, 2);
  if (p.borne === 'held' && w.powers.grip?.who !== p.id) p.borne = 'flung';
  const [vx, vz] = [p.vx, p.vz];
  if (p.borne === 'flung') {
    p.flew++;
    p.vy -= 19 * DT;
  }
  p.grounded = false;
  const fell = moveBody(w.space, p, DT);
  // A wall takes the speed away, and the body keeps the rest.
  const lost = length(vx - p.vx, vz - p.vz);
  if (lost > 4.5) crash(w, p, lost, vx, vz);
  if (p.down) return;
  const fast = length3(p.vx, p.vy, p.vz);
  if (fast > 4.5) for (const o of w.people) {
    if (o === p || o.down || o.borne || length(o.x - p.x, o.z - p.z) > 0.75 || Math.abs(o.y - p.y) > 1.5) continue;
    hit(w, o, { hurt: fast * 1.1, daze: 40, dx: p.vx / fast, dz: p.vz / fast, by: PLAYER });
    unhelm(w, o);
    if (!o.down) fling(w, o, p.vx * 0.6, 2.5, p.vz * 0.6);
    hit(w, p, { hurt: fast * 0.7, daze: 40, dx: -p.vx / fast, dz: -p.vz / fast, by: PLAYER });
    p.vx *= 0.45;
    p.vz *= 0.45;
    tell(w, 'thud', fast / 14, (o.x + p.x) / 2, o.y + 1.1, (o.z + p.z) / 2, o.id, 9);
    if (p.down) return;
  }
  if (p.borne !== 'flung' || !p.grounded) return;
  p.borne = null;
  if (p.kind.flies) {
    hit(w, p, { hurt: 200, daze: 0, dx: 0, dz: 0, by: PLAYER });
    return;
  }
  tell(w, 'thud', Math.min(1, fell / 12), p.x, p.y, p.z, p.id, 8);
  landed(w, p, fell);
  if (!p.down) hit(w, p, { hurt: 4, daze: 64, dx: vx * 0.1, dz: vz * 0.1, by: PLAYER });
  if (!p.down) blame(w, p, PLAYER);
}

/** One tick for somebody whose body does what bodies do. */
export function stepFallen(w: World, p: Person, l: Limp, others: readonly Doll[]): void {
  if (p.borne === 'held' && w.powers.grip?.who !== p.id) {
    p.borne = 'flung';
    p.flew = 0;
  }
  if (p.borne !== 'held') l.doll.hook = null;
  if (p.borne === 'flung') p.flew++;
  const blow = stepLimp(w, p, l, others);
  if (blow.wall > 0) crash(w, p, blow.wall, blow.vx, blow.vz, l.by);
  if (p.borne) {
    strikeDown(w, p, l.by);
    if (p.daze > 2 && p.borne === 'flung') p.daze--;
    if (p.borne === 'flung' && (blow.ground > 0 || p.flew > 420)) {
      p.borne = null;
      tell(w, 'thud', Math.min(1, blow.ground / 12), p.x, p.y, p.z, p.id, 8);
      landed(w, p, blow.ground);
      if (!p.down && l.by === PLAYER) hit(w, p, { hurt: 4, daze: 64, dx: blow.vx * 0.02, dz: blow.vz * 0.02, by: PLAYER });
      p.daze = p.dazed = Math.max(p.daze, 64);
      if (!p.down && l.by === PLAYER) blame(w, p, PLAYER);
    }
    return;
  }
  if (p.down) return;
  // They lie there until the worst is over, and get up with what is left of the daze.
  if (p.daze > RISE) p.daze--;
  else {
    p.daze = p.dazed = RISE;
    getUp(w, p);
  }
}

/** A body that flies into somebody takes them along. */
function strikeDown(w: World, p: Person, by: number): void {
  const fast = length3(p.vx, p.vy, p.vz);
  if (fast < 4.5) return;
  const d = p.limp!.doll;
  for (const o of w.people) {
    if (o === p || o.down || o.borne || length(o.x - p.x, o.z - p.z) > 0.8 || Math.abs(o.y + 0.9 - d.p[1]) > 1.2) continue;
    hit(w, o, { hurt: fast * 1.1, daze: 40, dx: p.vx / fast, dz: p.vz / fast, by });
    unhelm(w, o);
    if (!o.down) fling(w, o, p.vx * 0.6, 2.5, p.vz * 0.6);
    hit(w, p, { hurt: fast * 0.7, daze: 40, dx: 0, dz: 0, by });
    hurl(d, -p.vx * 0.5, 0, -p.vz * 0.5);
    tell(w, 'thud', fast / 14, (o.x + p.x) / 2, o.y + 1.1, (o.z + p.z) / 2, o.id, 9);
    return;
  }
}

/** A throw takes the trunk first, and the limbs come after. */
function toss(l: Limp, vx: number, vy: number, vz: number): void {
  const { doll } = l;
  doll.hook = null;
  l.drop = 0;
  l.past.length = 0;
  const now = weight(doll);
  hurl(doll, vx - now[3], vy - now[4], vz - now[5]);
  // Nobody is pushed through their middle exactly.
  const fast = length3(vx, vy, vz);
  const [x, z] = [vz / Math.max(fast, 1), -vx / Math.max(fast, 1)];
  const much = Math.min(1, fast / 12) * (1.2 + 2.4 * l.luck % 1);
  for (let i = 0; i < doll.n; i++) {
    const [ox, oy, oz] = [doll.p[i * 3] - now[0], doll.p[i * 3 + 1] - now[1], doll.p[i * 3 + 2] - now[2]];
    doll.v[i * 3] -= z * oy * much;
    doll.v[i * 3 + 1] += (z * ox - x * oz) * much;
    doll.v[i * 3 + 2] += x * oy * much;
    doll.w[i * 3] += x * much;
    doll.w[i * 3 + 2] += z * much;
  }
}

function crash(w: World, p: Person, lost: number, vx: number, vz: number, by: number = PLAYER): void {
  const l = Math.max(0.1, length(vx, vz));
  tell(w, 'thud', lost / 12, p.x + (vx / l) * p.r, p.y + 1.1, p.z + (vz / l) * p.r, p.id, 12);
  unhelm(w, p);
  hit(w, p, { hurt: p.kind.flies ? 200 : (lost - 3) * 4.2, daze: 70, dx: p.limp ? 0 : -vx / l, dz: p.limp ? 0 : -vz / l, by });
}
