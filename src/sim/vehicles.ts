/**
 * What the police come in. None of them is a machine you fight: somebody sits in each, with a mind like any other, and
 * the vehicle does what that mind wants. Fear drives it off, anger picks whoever is closest, grief switches it off.
 * Take them out of it, and it's a wreck or a gift.
 *
 *   patrol   a flyer that sets down, lets a squad out and leaves
 *   gunship  circles you with a lamp, and a gunner in its open door
 *   tank     falls out of the sky, hovers on the street, and has a cannon. Its commander stands in the hatch
 */
import { behind, enlist, inSight, spotNear } from './alarm.ts';
import { fling } from './lucid.ts';
import { clamp, cos, length, length3, sin } from './math.ts';
import { PLAYER, ruling } from './mind.ts';
import { clearView, hit, known, sound, unhelm, type Person } from './people.ts';
import type { Spot } from './paths.ts';
import { DT } from './player.ts';
import type { Box } from './types.ts';
import { turnTo } from './walker.ts';
import { tell, type World } from './world.ts';

export type Ride = 'patrol' | 'gunship' | 'tank';

export interface Vehicle {
  /** Never used twice. */
  readonly id: number;
  readonly kind: Ride;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  yaw: number;
  /** Where its turret or its lamp points, and how far up. */
  turret: number;
  pitch: number;
  health: number;
  /** Whose hands it is in, or 0. */
  crew: number;
  phase: 'come' | 'stay' | 'work' | 'go' | 'fall' | 'wreck';
  t: number;
  /** Where it sets down, and from where it came. */
  spot: Spot;
  from: Spot;
  /** Who still sits in it. */
  load: string[];
  squad: number[];
  /** Ticks until the gun is ready. */
  rest: number;
  /** Around what it circles: how far along, and which way. */
  turn: number;
  way: number;
  /** Where the lamp shines. */
  lamp: Spot;
  path: Spot[];
  pathAt: number;
  boxes: Box[];
  /** The last hit, for the body to answer. */
  knock: number;
}

/** Half its width, height and length, and what it takes. */
export const SIZE: Record<Ride, { w: number; h: number; l: number; health: number }> = {
  patrol: { w: 1.25, h: 1.7, l: 2.9, health: 400 }, gunship: { w: 1.35, h: 2.3, l: 4.2, health: 260 }, tank: { w: 1.7, h: 2.1, l: 3.3, health: 360 },
};
/** Where the one who works it stands: to the right, up, and ahead. In a tank, from the middle of the turret. */
export const SEAT: Record<Ride, readonly [number, number, number]> = { patrol: [0, 0, 0], gunship: [-0.98, 0.42, 0.15], tank: [0.42, 1.18, -0.6] };
/** The end of the barrel, seen from where it turns: how high that is, how far it reaches. */
export const BARREL = { tank: { y: 1.52, z: 0.1, long: 3.3 }, gunship: { y: 1.5, z: 0.15, long: 1.2 } } as const;
/** How high it floats over the street. */
const FLOAT = 0.42;
const COME = 260;
/** And how far behind you it is given up. */
const LEFT = 340;
/** The long fall of a tank. */
const FALL = 130;
const TANK_AIM = 84;
const SHIP_AIM = 44;

const ahead = (yaw: number): [number, number] => [-sin(yaw), -cos(yaw)];
/** A place on a vehicle, in the world. */
export function onIt(v: Vehicle, right: number, up: number, front: number): [number, number, number] {
  const [s, c] = [sin(v.yaw), cos(v.yaw)];
  return [v.x + c * right - s * front, v.y + up, v.z - s * right - c * front];
}

// --- Arriving ---

/** Nothing over it but sky, and room for wings. */
function open(w: World, s: Spot, r: number): boolean {
  return w.space.fits(s.x, s.y + 0.75, s.z, r, 40, false);
}

/** The towers around the block are only scenery to whoever walks. */
function inTower(w: World, x: number, y: number, z: number, r: number): boolean {
  for (const t of w.alarm.response?.towers ?? []) if (y < t.h + r && Math.abs(x - t.x) < t.w / 2 + r && Math.abs(z - t.z) < t.d / 2 + r) return true;
  return false;
}
/** Whether something can fly there in a straight line. */
function straight(w: World, a: Spot, b: Spot, r: number): boolean {
  if (!w.space.clear(a.x, a.y, a.z, b.x, b.y, b.z)) return false;
  for (let i = 0; i <= 12; i++) if (inTower(w, a.x + ((b.x - a.x) * i) / 12, a.y + ((b.y - a.y) * i) / 12, a.z + ((b.z - a.z) * i) / 12, r)) return false;
  return true;
}

/** Sends one, if there is a place for it. Looks at a few places a call. */
export function summon(w: World, kind: Ride, load: string[]): boolean {
  const { alarm } = w;
  const { dice } = alarm;
  if (kind === 'gunship') {
    // From far down a street if there is one, and else from straight above.
    for (let i = 0; i < 12; i++) {
      const turn = dice.range(0, 6.283);
      const far = i < 8 ? 76 - i * 6 : 20;
      const y = Math.max(alarm.at.y, 0) + (i < 8 ? 30 : 74);
      const [x, z] = [alarm.at.x + cos(turn) * far, alarm.at.z + sin(turn) * far];
      if (!free(w, x, y, z) || !straight(w, { x: alarm.at.x, y, z: alarm.at.z }, { x, y, z }, 3)) continue;
      board(w, add(w, kind, { x, y, z }, { x, y, z }, [], turn), load[0]);
      return true;
    }
    return false;
  }
  const r = kind === 'tank' ? 2.1 : 1.9;
  let asked = 0;
  const wide = Math.min(90, 38 + alarm.tries++ * 5);
  for (let i = 0; i < 10; i++) {
    const s = spotNear(w, alarm.at, kind === 'tank' ? 12 : 9, wide);
    if (!s || length(s.x - w.player.x, s.z - w.player.z) < 8 || !open(w, s, r)) continue;
    if (alarm.vehicles.some((v) => length(v.spot.x - s.x, v.spot.z - s.z) < 7)) continue;
    if (kind === 'tank') {
      if (!rooms(w, s)) continue;
      const v = add(w, kind, s, { x: s.x, y: s.y + 70, z: s.z }, [], dice.range(0, 6.283));
      v.y = v.from.y;
      board(w, v, load[0]);
      return true;
    }
    // Only where its people can walk to you, or as near as anybody gets.
    if (++asked > 2) return false;
    if (!w.paths.find(s, alarm.at, true, true)) continue;
    for (let k = 0; k < 6; k++) {
      const turn = dice.range(0, 6.283);
      const from = { x: s.x + cos(turn) * 62, y: s.y + 40, z: s.z + sin(turn) * 62 };
      if (!straight(w, { x: s.x, y: s.y + 4, z: s.z }, from, 2)) continue;
      add(w, kind, s, from, load, turn);
      return true;
    }
  }
  return false;
}

function add(w: World, kind: Ride, spot: Spot, from: Spot, load: string[], turn: number): Vehicle {
  const v: Vehicle = {
    id: ++w.alarm.made, kind, x: from.x, y: from.y, z: from.z, vx: 0, vy: 0, vz: 0, yaw: turnTo(spot.x - from.x || 1, spot.z - from.z), turret: 0, pitch: 0, health: SIZE[kind].health, crew: 0,
    phase: kind === 'gunship' ? 'work' : 'come', t: 0, spot: { ...spot }, from: { ...from }, load, squad: [], rest: 120, turn, way: w.alarm.dice.next() < 0.5 ? 1 : -1, lamp: { ...w.alarm.at }, path: [], pathAt: -999, boxes: [], knock: 0,
  };
  v.turret = v.yaw;
  w.alarm.vehicles.push(v);
  w.alarm.tries = 0;
  tell(w, 'inbound', kind === 'tank' ? 2 : 1, spot.x, spot.y, spot.z);
  return v;
}

function board(w: World, v: Vehicle, kind: string): void {
  const p = enlist(w, kind, v, v.yaw);
  if (!p) return;
  v.crew = p.id;
  p.aboard = v.id;
  p.route = [];
  seat(v, p);
}

function seat(v: Vehicle, p: Person): void {
  const [right, up, front] = SEAT[v.kind];
  if (v.kind === 'tank') {
    // The hatch goes around with the turret.
    const [x, , z] = onIt(v, 0, 0, BARREL.tank.z);
    const [s, c] = [sin(v.turret), cos(v.turret)];
    [p.x, p.y, p.z] = [x + c * right - s * front, v.y + up, z - s * right - c * front];
  } else [p.x, p.y, p.z] = onIt(v, right, up, front);
  p.vy = 0;
  p.grounded = true;
}

/** Out of the hatch, whether they wanted to or not. */
export function offBoard(w: World, p: Person): void {
  const v = w.alarm.vehicles.find((o) => o.id === p.aboard);
  p.aboard = 0;
  if (!v) return;
  v.crew = 0;
  p.y += 0.7;
  if (v.phase === 'work') [v.phase, v.t] = [v.kind === 'gunship' ? 'go' : 'wreck', 0];
}

// --- Every tick ---

export function stepVehicles(w: World): void {
  const { alarm, space } = w;
  for (const v of alarm.vehicles) {
    v.t++;
    if (v.rest > 0) v.rest--;
    v.knock *= 0.9;
    if (v.kind === 'patrol') patrol(w, v);
    else if (v.phase === 'fall') plunge(w, v);
    else if (v.phase === 'come') drop(w, v);
    else if (v.phase === 'wreck') halt(w, v);
    else if (v.kind === 'gunship') fly(w, v);
    else drive(w, v);
    const p = w.people[v.crew - 1];
    if (p) seat(v, p);
  }
  alarm.vehicles = alarm.vehicles.filter((v) => !over(w, v));
  space.movers.length = 0;
  for (const v of alarm.vehicles) if (v.kind === 'tank' ? v.y < v.spot.y + 20 || v.phase !== 'come' : v.phase === 'wreck' || v.phase === 'stay') space.movers.push(...hull(v));
}

/** Whether it may be taken away: gone over the roofs, or burnt out where nobody looks. */
function over(w: World, v: Vehicle): boolean {
  const done = v.phase === 'go' ? v.t > 420 || (v.t > 200 && !inSight(w, v.x, v.y, v.z)) : v.phase === 'wreck' && v.t > 1800 && !inSight(w, v.x, v.y, v.z);
  // In a city of many districts you can be gone at once, and then others come from nearer.
  if (!done && length(v.x - w.player.x, v.z - w.player.z) < LEFT) return false;
  const p = w.people[v.crew - 1];
  if (p?.aboard === v.id) Object.assign(p, { aboard: 0, gone: true, down: true, y: -60, report: 0, call: 0, says: null, limp: null, rise: null, borne: null });
  return true;
}

/** Three squares in a row: upright boxes can't turn, and this is close enough at every angle. */
function hull(v: Vehicle): Box[] {
  const { w, h, l } = SIZE[v.kind];
  const r = w * 0.94;
  const [dx, dz] = ahead(v.yaw);
  return [-1, 0, 1].map((k) => {
    const [x, z] = [v.x + dx * k * (l - r), v.z + dz * k * (l - r)];
    return { x0: x - r, y0: v.y, z0: z - r, x1: x + r, y1: v.y + h * 0.72, z1: z + r, skin: 'metal', clear: true };
  });
}

function patrol(w: World, v: Vehicle): void {
  const { spot, from } = v;
  const low = spot.y + FLOAT;
  const [ox, oy, oz] = [v.x, v.y, v.z];
  if (v.phase === 'come' || v.phase === 'go') {
    // Fast over the roofs and slow over the street. The last of it is straight down.
    const t = clamp(v.phase === 'come' ? 1 - v.t / COME : v.t / (COME * 0.9), 0, 1.4);
    const far = t * t;
    const up = Math.max(0, t - 0.12) / 0.88;
    v.x = spot.x + (from.x - spot.x) * far;
    v.z = spot.z + (from.z - spot.z) * far;
    v.y = low + (from.y - low) * (0.35 * up + 0.65 * up * up) + Math.min(1, t * 8) * 1.2;
    if (v.phase === 'come' && v.t >= COME) {
      [v.phase, v.t] = ['stay', 0];
      tell(w, 'touchdown', 0.5, v.x, spot.y, v.z, -1, 24);
    } else if (v.phase === 'go') {
      const want = turnTo(from.x - spot.x, from.z - spot.z, v.yaw);
      v.yaw += turned(v.yaw, want) * 0.03;
    }
  } else {
    v.y = low + sin(v.t * 0.06) * 0.04;
    if (v.load.length > 0 && v.t > 26 && v.t % 22 === 0) {
      const kind = v.load.shift()!;
      const sides = [1, -1].map((k): Spot => {
        const [x, , z] = onIt(v, k * 1.95, 0, v.load.length % 2 ? 0.4 : -0.6);
        return { x, y: spot.y + 0.3, z };
      });
      const at = sides.find((s, i) => (i + v.load.length) % 2 === 0 && w.space.fits(s.x, s.y + 0.1, s.z, 0.32, 1.6)) ?? sides.find((s) => w.space.fits(s.x, s.y + 0.1, s.z, 0.32, 1.6)) ?? spot;
      const p = kind === 'drone' ? release(w, v) : enlist(w, kind, at, v.yaw);
      if (p) {
        v.squad.push(p.id);
        tell(w, 'deploy', 1, p.x, p.y + 1, p.z, p.id, 9);
      }
    }
    if (v.load.length === 0 && v.t > 90) {
      if (v.squad.length > 0) w.alarm.squads.push({ ids: v.squad, since: w.tick, told: 0 });
      [v.phase, v.t, v.squad] = ['go', 0, []];
    }
  }
  [v.vx, v.vy, v.vz] = [(v.x - ox) / DT, (v.y - oy) / DT, (v.z - oz) / DT];
}

/** A drone goes up, in the hands of whoever got out last. */
function release(w: World, v: Vehicle): Person | null {
  const pilot = v.squad.at(-1);
  const p = pilot === undefined ? null : enlist(w, 'drone', { x: v.x, y: v.y + 3.2, z: v.z }, v.yaw);
  if (p) Object.assign(p, { pilot });
  return p;
}

const turned = (from: number, to: number): number => {
  const d = to - from;
  return d - Math.PI * 2 * Math.floor(d / (Math.PI * 2) + 0.5);
};

/** Out of the sky, and the brakes at the very end. */
function drop(w: World, v: Vehicle): void {
  // First only a light on the ground.
  const t = clamp((v.t - 110) / FALL, 0, 1);
  const was = v.y;
  const low = v.spot.y + FLOAT;
  const left = 1 - t;
  v.y = low + (v.from.y - low) * (t < 0.8 ? 1 - (t / 0.8) * (t / 0.8) * 0.95 : 0.05 * (left / 0.2) * (left / 0.2));
  v.vy = (v.y - was) / DT;
  if (t < 1) return;
  [v.phase, v.t, v.vy] = ['work', 0, 0];
  tell(w, 'touchdown', 2, v.x, v.spot.y, v.z, -1, 40);
  for (const o of w.people) if (!o.aboard) shake(o, v.x, v.spot.y, v.z, 3.6);
  const l = length(w.player.x - v.x, w.player.z - v.z);
  if (l < 3.4 && Math.abs(w.player.y - v.spot.y) < 2) w.hurtPlayer(25, v.crew, (w.player.x - v.x) / Math.max(0.1, l), (w.player.z - v.z) / Math.max(0.1, l), 'car');
}

/** What the one inside is after: whom, where, and how they feel about it. */
function intent(w: World, v: Vehicle): { p: Person | null; who: number; at: Spot; sure: boolean; rules: ReturnType<typeof ruling> } {
  const p = w.people[v.crew - 1] ?? null;
  const { at } = w.alarm;
  if (!p || p.down) return { p: null, who: -1, at, sure: false, rules: null };
  const rules = ruling(p.mind);
  const { wants } = p.mind;
  if (p.call > 0) p.call--;
  const who = wants.do === 'fight' ? wants.who : PLAYER;
  const b = known(p.mind, who, 0.25);
  return { p, who, at: b ?? at, sure: wants.do === 'fight' && b !== null && b.sure > 0.6, rules };
}

/** Whether a shell gets near enough. What you hide behind doesn't help against one. */
function reaches(w: World, x: number, y: number, z: number, at: Spot): boolean {
  const [dx, dy, dz] = [at.x - x, at.y + 0.7 - y, at.z - z];
  const l = Math.max(0.1, length3(dx, dy, dz));
  const hit = w.space.ray(x, y, z, dx / l, dy / l, dz / l, l);
  return l < 60 && (!hit || l - hit.t < 2.6);
}

/** Aims and fires, with the same four steps as a gun in a hand, so that whoever watches for those sees this one too. */
function trigger(w: World, v: Vehicle, p: Person, at: Spot, sure: boolean, aim: number, lined: boolean): void {
  const { gun } = p;
  const b = p.mind.where.get(PLAYER);
  const chest = at.y + 1.1 - (b && b.x === at.x ? b.low * 0.5 : 0);
  const sees = sure && (v.kind === 'tank' ? reaches(w, v.x, v.y + 1.8, v.z, at) : clearView(w, p.x, p.y + 1.5, p.z, at.x, chest, at.z));
  if (p.daze > 0 || !sure) {
    gun.phase = 'down';
    return;
  }
  switch (gun.phase) {
    case 'down':
      Object.assign(gun, { phase: 'rest', t: 30 });
      break;
    case 'rest':
      if (--gun.t <= 0 && sees && lined && v.rest === 0) {
        Object.assign(gun, { phase: 'aim', t: aim });
        tell(w, 'aim', 1, p.x, p.y + 1.5, p.z, p.id);
      }
      break;
    case 'aim':
      if (gun.t > 14) Object.assign(gun, { x: at.x, y: v.kind === 'tank' ? at.y + 0.5 : chest, z: at.z });
      if (--gun.t <= 0) Object.assign(gun, { phase: 'fire', t: 0, left: v.kind === 'tank' ? 1 : 9 });
      break;
    case 'fire':
      if (--gun.t > 0) break;
      gun.t = 6;
      gun.left--;
      fire(w, v, p, v.kind === 'tank' ? 0.006 : p.mind.feels.what === 'fear' ? 0.06 : 0.032);
      if (gun.left <= 0) Object.assign(gun, { phase: 'rest', t: v.kind === 'tank' ? 130 : 75 });
      break;
  }
}

function fire(w: World, v: Vehicle, p: Person, spread: number): void {
  const { gun } = p;
  const b = v.kind === 'tank' ? BARREL.tank : BARREL.gunship;
  const flat = cos(v.pitch);
  const [cx, cy, cz] = v.kind === 'tank' ? onIt(v, 0, b.y, b.z) : [p.x, p.y + 1.15, p.z];
  const [x, y, z] = [cx - sin(v.turret) * flat * b.long, cy + sin(v.pitch) * b.long, cz - cos(v.turret) * flat * b.long];
  const [dx, dy, dz] = [gun.x - x, gun.y - y, gun.z - z];
  const l = Math.max(0.1, length3(dx, dy, dz));
  const d = w.alarm.dice;
  w.shots.push({ x, y, z, by: p.id, age: 0, shell: v.kind === 'tank', dx: dx / l + d.range(-spread, spread), dy: dy / l + d.range(-spread, spread), dz: dz / l + d.range(-spread, spread) });
  tell(w, v.kind === 'tank' ? 'cannon' : 'shot', 1, x, y, z, p.id);
  sound(w, 'shot', x, 0, z, p.id, 45);
  if (v.kind === 'tank') {
    v.knock = 1;
    v.rest = 100;
  } else v.rest = 5;
}

/** Somebody else's hand on the trigger: it fires where their eyes point, whenever it's ready. */
export function fireAboard(w: World, p: Person): void {
  const v = w.alarm.vehicles.find((o) => o.id === p.aboard);
  if (v && v.phase === 'work' && v.rest === 0) fire(w, v, p, 0.006);
}

/** Turns the barrel, and says whether it is there. */
function point(v: Vehicle, at: Spot, speed: number): boolean {
  const [x, y, z] = onIt(v, 0, 1.6, 0);
  const want = turnTo(at.x - x, at.z - z, v.turret);
  const d = turned(v.turret, want);
  v.turret += clamp(d * 0.12, -speed * DT, speed * DT);
  // Small angles, where the angle and its slope are nearly the same.
  const rise = clamp((at.y + 1 - y) / Math.max(1, length(at.x - x, at.z - z)), -0.9, 1.3);
  v.pitch += clamp(rise / (1 + 0.28 * rise * rise) - v.pitch, -0.02, 0.02);
  return Math.abs(d) < 0.12;
}

const free = (w: World, x: number, y: number, z: number): boolean => w.space.fits(x, y - 0.6, z, 3, 3.4, false) && !inTower(w, x, y, z, 3.5);

/** Where you must be by now if you kept going, up to the next wall. From the air they follow a street for a few seconds. */
function guess(w: World): Spot {
  const { at, drift, news } = w.alarm;
  const t = Math.min(5, (w.tick - news) * DT);
  for (let k = 1; k > 0; k -= 0.25) {
    const s = { x: at.x + drift.x * t * k, y: Math.max(at.y + drift.y * Math.min(t, 1) * k, at.y * 0.5), z: at.z + drift.z * t * k };
    if (w.space.clear(at.x, at.y + 1, at.z, s.x, s.y + 1, s.z)) return s;
  }
  return at;
}

/** Where a gunship heads for: its place on the circle, else a street corner that sees both, else over the roofs. */
function course(w: World, v: Vehicle, at: Spot, wide: number, high: number): Spot {
  for (const r of [wide, wide * 0.5, 3]) {
    const s = { x: at.x + cos(v.turn) * r, y: high, z: at.z + sin(v.turn) * r };
    if (free(w, s.x, s.y, s.z) && straight(w, v, s, 3.5)) return s;
  }
  const above = { x: at.x, y: high, z: at.z };
  let best: Spot | null = null;
  let least = Infinity;
  for (let i = 0; i < 24; i++) {
    const [turn, r] = [(i % 8) * 0.7854, [18, 38, 62][i >> 3]];
    const s = { x: at.x + cos(turn) * r, y: high, z: at.z + sin(turn) * r };
    const far = length(s.x - v.x, s.z - v.z) + r;
    if (far < least && free(w, s.x, s.y, s.z) && straight(w, s, above, 3.5) && straight(w, v, s, 3.5)) [best, least] = [s, far];
  }
  if (best) return best;
  const over = { x: at.x, y: Math.max(high, v.y), z: at.z };
  return straight(w, v, over, 3.5) ? over : { x: v.x, y: v.y + 12, z: v.z };
}

function fly(w: World, v: Vehicle): void {
  const { p, who, at: told, sure, rules } = intent(w, v);
  const at = sure || who !== PLAYER ? told : guess(w);
  const ridden = p?.ridden ?? false;
  const leaves = v.phase === 'go' || !p || rules === 'longing' || (w.alarm.level === 0 && !ridden);
  if (leaves && v.phase !== 'go') [v.phase, v.t] = ['go', 0];
  let [wx, wy, wz] = [0, 0, 0];
  if (ridden) {
    // It goes where you walk, and up or down with your eyes.
    [wx, wz] = [p!.vx * 2.4, p!.vz * 2.4];
    wy = length(p!.vx, p!.vz) > 0.5 ? clamp(p!.pitch * 9, -6, 6) : 0;
    v.turret = p!.yaw;
    v.pitch = p!.pitch;
    v.yaw += turned(v.yaw, p!.yaw - Math.PI / 2) * 0.05;
  } else if (v.phase === 'go') [wx, wy, wz] = [cos(v.turn) * Math.min(13, v.t / 16), 9, sin(v.turn) * Math.min(13, v.t / 16)];
  else if (rules === 'grief') wy = w.space.floor(v.x, v.y, v.z, 2) < v.y - 1 ? -2.2 : 0;
  else {
    const scared = rules === 'fear';
    const wide = scared ? 48 : rules === 'anger' ? 11 : sure ? 15 : 21;
    const high = Math.max(at.y, 0) + (scared ? 34 : rules === 'anger' ? 7.5 : 12);
    v.turn += v.way * (sure ? 0.24 : 0.34) * DT;
    if (w.tick - v.pathAt >= 15 || v.path.length === 0) [v.pathAt, v.path] = [w.tick, [course(w, v, at, wide, high)]];
    const [to] = v.path;
    const [dx, dy, dz] = [to.x - v.x, to.y - v.y, to.z - v.z];
    const l = Math.max(0.1, length(dx, dz));
    const speed = Math.min(length(at.x - v.x, at.z - v.z) > 34 ? 19 : scared ? 15 : 12, l * 0.9);
    [wx, wy, wz] = [(dx / l) * speed, clamp(dy * 0.8, -11, 9), (dz / l) * speed];
    const way = turnTo(at.x - v.x, at.z - v.z, v.yaw);
    // The gunner's door looks at you, and on a long way it flies nose first.
    const want = l > 26 ? turnTo(dx, dz, v.yaw) : way - Math.PI / 2;
    v.yaw += clamp(turned(v.yaw, want) * 0.05, -1.3 * DT, 1.3 * DT);
  }
  const ease = 0.035;
  v.vx += (wx - v.vx) * ease;
  v.vy += (wy - v.vy) * ease * 1.6;
  v.vz += (wz - v.vz) * ease;
  const [x, y, z] = [v.x + v.vx * DT, v.y + v.vy * DT, v.z + v.vz * DT];
  // A tower in the way: over it, and around the other side.
  if (!free(w, x + v.vx * 0.7, y, z + v.vz * 0.7) && v.phase !== 'go') {
    if (v.t % 40 === 0) v.way = -v.way;
    v.vx *= 0.9;
    v.vz *= 0.9;
    v.vy = Math.min(8, v.vy + 0.5);
  }
  if (free(w, x, y, z)) [v.x, v.y, v.z] = [x, y, z];
  else if (free(w, v.x, v.y + 0.12, v.z)) v.y += 0.12;
  else if (v.phase === 'go') v.y += 0.12;
  const k = p ? 0.06 : 0.02;
  const slow = p && !sure ? 1 : 0;
  // Without an idea where you are, the lamp wanders over the place somebody named.
  v.lamp.x += (at.x + sin(v.t * 0.021) * 7 * slow - v.lamp.x) * k;
  v.lamp.y += (at.y - v.lamp.y) * k;
  v.lamp.z += (at.z + cos(v.t * 0.016) * 7 * slow - v.lamp.z) * k;
  if (!p || ridden) return;
  const lined = point(v, at, 2.4);
  p.yaw = v.turret;
  p.pitch = v.pitch;
  trigger(w, v, p, at, sure && rules !== 'calm' && rules !== 'grief', rules === 'anger' ? SHIP_AIM * 0.6 : SHIP_AIM, lined);
}

// --- On the street ---

const CELL = 1.5;
/** Whether a tank has room here. Curbs and boxes lower than it floats don't count. */
function rooms(w: World, s: Spot): boolean {
  return w.space.fits(s.x, s.y + FLOAT + 0.12, s.z, 1.85, 2.5, false) && w.space.floor(s.x, s.y + 0.6, s.z, 0.3) > s.y - 0.7;
}

/** A way for something this wide, on a grid made as it goes. As near as it gets, in a few hundred steps. */
function route(w: World, from: Spot, to: Spot, near: number): Spot[] {
  const nodes = new Map<number, { x: number; y: number; z: number; cost: number; rank: number; by: number; done: boolean }>();
  const key = (i: number, j: number): number => (i + 2000) * 4000 + j + 2000;
  const gap = (x: number, z: number): number => length(x - to.x, z - to.z);
  nodes.set(key(0, 0), { x: from.x, y: from.y, z: from.z, cost: 0, rank: gap(from.x, from.z), by: -1, done: false });
  let best = key(0, 0);
  for (let n = 0; n < 420; n++) {
    let k = -1;
    let least = Infinity;
    for (const [id, o] of nodes) if (!o.done && o.rank < least) [k, least] = [id, o.rank];
    if (k < 0) break;
    const o = nodes.get(k)!;
    o.done = true;
    if (gap(o.x, o.z) < gap(nodes.get(best)!.x, nodes.get(best)!.z)) best = k;
    if (gap(o.x, o.z) < near && reaches(w, o.x, o.y + 1.8 + FLOAT, o.z, to)) {
      best = k;
      break;
    }
    const [i, j] = [Math.floor(k / 4000) - 2000, (k % 4000) - 2000];
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const id = key(i + di, j + dj);
      const cost = o.cost + CELL;
      const old = nodes.get(id);
      if (old && old.cost <= cost) continue;
      const [x, z] = [from.x + (i + di) * CELL, from.z + (j + dj) * CELL];
      const y = w.space.floor(x, o.y + 0.5, z, 0.3);
      if (Math.abs(y - o.y) > 0.5 || !rooms(w, { x, y, z })) continue;
      nodes.set(id, { x, y, z, cost, rank: cost + gap(x, z) * 1.3, by: k, done: false });
    }
  }
  const way: Spot[] = [];
  for (let k = best; k >= 0; k = nodes.get(k)!.by) way.push(nodes.get(k)!);
  return way.toReversed().slice(1);
}

function drive(w: World, v: Vehicle): void {
  const { p, at, sure, rules } = intent(w, v);
  if (!p) return void ([v.phase, v.t] = ['wreck', 0]);
  const ground = v.y - FLOAT;
  let want: [number, number] = [0, 0];
  let speed = 4.6;
  if (p.ridden) {
    want = [p.vx, p.vz];
    speed = 6.5;
    v.turret = p.yaw;
    v.pitch = clamp(p.pitch, -0.2, 0.9);
  } else {
    const leaves = rules === 'longing' || rules === 'fear' || w.alarm.level === 0;
    const here = { x: v.x, y: ground, z: v.z };
    const sees = sure && reaches(w, v.x, v.y + 1.8, v.z, at);
    const far = length(at.x - v.x, at.z - v.z);
    const stays = rules === 'calm' || rules === 'grief' || (sees && !leaves && far < (rules === 'anger' ? 5 : 22));
    if (stays) v.path = [];
    else if (w.tick - v.pathAt > (v.path.length > 0 ? 150 : 70)) {
      v.pathAt = w.tick;
      // Away is a place on the far side of where you are.
      const l = Math.max(1, far);
      v.path = route(w, here, leaves ? { x: v.x - ((at.x - v.x) / l) * 40, y: ground, z: v.z - ((at.z - v.z) / l) * 40 } : at, leaves ? 3 : rules === 'anger' ? 4 : 18);
    }
    while (v.path.length > 0 && length(v.path[0].x - v.x, v.path[0].z - v.z) < 0.9) v.path.shift();
    const next = v.path[Math.min(1, v.path.length - 1)];
    if (next) want = [next.x - v.x, next.z - v.z];
    if (rules === 'fear' || rules === 'anger') speed = 7;
    const lined = point(v, at, rules === 'anger' ? 1.7 : 1.05);
    p.yaw = v.turret;
    p.pitch = v.pitch;
    trigger(w, v, p, at, sure && rules !== 'calm' && rules !== 'grief' && rules !== 'longing', rules === 'anger' ? TANK_AIM * 0.7 : TANK_AIM, lined);
    if (rules === 'longing' && v.t > 600 && !inSight(w, v.x, v.y, v.z)) [v.phase, v.t] = ['go', 300];
    if ((w.alarm.level === 0 || behind(w, v)) && v.t > 600 && !inSight(w, v.x, v.y, v.z)) [v.phase, v.t] = ['go', 300];
  }
  const l = length(want[0], want[1]);
  let go = 0;
  if (l > 0.3 && p.daze === 0) {
    const d = turned(v.yaw, turnTo(want[0], want[1], v.yaw));
    v.yaw += clamp(d * 0.09, -1.1 * DT, 1.1 * DT);
    // It floats, so it can slide a little while it turns.
    go = speed * clamp(0.9 - Math.abs(d) * 0.55, 0.12, 1) * (p.ridden ? Math.min(1, l / 4) : 1);
  }
  const ease = go > 0 ? 0.03 : 0.05;
  v.vx += ((go > 0 ? (want[0] / l) * go : 0) - v.vx) * ease;
  v.vz += ((go > 0 ? (want[1] / l) * go : 0) - v.vz) * ease;
  const fits = (x: number, z: number): boolean => w.space.fits(x, v.y + 0.12, z, 1.72, 2.4, false);
  // Once it stands too close to something it may still get out.
  const stuck = !fits(v.x, v.z);
  if (stuck || fits(v.x + v.vx * DT, v.z)) v.x += v.vx * DT;
  else v.vx = 0;
  if (stuck || fits(v.x, v.z + v.vz * DT)) v.z += v.vz * DT;
  else v.vz = 0;
  const floor = w.space.floor(v.x, v.y + 0.3, v.z, 0.6);
  v.vy += ((floor + FLOAT + (rules === 'grief' ? -0.34 : sin(v.t * 0.05) * 0.03) - v.y) * 5 - v.vy) * 0.12;
  v.y += v.vy * DT;
  v.spot = { x: v.x, y: v.y - FLOAT, z: v.z };
  // Nobody stays in front of it.
  const fast = length(v.vx, v.vz);
  if (fast > 2.5) for (const o of w.people) {
    if (o.down || o.aboard || o.borne || Math.abs(o.y - v.y) > 1.4 || length(o.x - v.x - (v.vx / fast) * 2.6, o.z - v.z - (v.vz / fast) * 2.6) > 1.5) continue;
    fling(w, o, v.vx * 0.9, 2.6, v.vz * 0.9, v.crew);
  }
}

/** Nobody in it anymore. It sinks onto its skids. */
function halt(w: World, v: Vehicle): void {
  const floor = w.space.floor(v.x, v.y + 0.3, v.z, 0.6);
  v.vx *= 0.94;
  v.vz *= 0.94;
  if (w.space.fits(v.x + v.vx * DT, v.y + 0.5, v.z + v.vz * DT, 1.72, 2, false)) {
    v.x += v.vx * DT;
    v.z += v.vz * DT;
  }
  v.y += (floor + 0.04 - v.y) * 0.07;
  v.vy = 0;
  v.pitch += (-0.12 - v.pitch) * 0.03;
}

/** Hit too often. It turns around itself on the way down. */
function plunge(w: World, v: Vehicle): void {
  v.vy -= 13 * DT;
  v.yaw += (1.5 + v.t * 0.03) * v.way * DT;
  const floor = w.space.floor(v.x, v.y + 1, v.z, 1);
  const [x, z] = [v.x + v.vx * DT, v.z + v.vz * DT];
  if (w.space.fits(x, v.y + 0.5, z, 2, 2, false)) [v.x, v.z] = [x, z];
  else [v.vx, v.vz] = [-v.vx * 0.3, -v.vz * 0.3];
  v.y += v.vy * DT;
  if (v.y > floor + 0.1 && v.t < 600) return;
  v.y = Math.max(floor, -5) + 0.04;
  [v.phase, v.t, v.vx, v.vy, v.vz] = ['wreck', 0, 0, 0, 0];
  blast(w, v.x, v.y + 1, v.z, 6.5, -1);
}

// --- Getting hit ---

/** The first vehicle on a short way, and how far off it is. Whoever sits in one doesn't hit it. */
export function hullAhead(w: World, x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number, by = PLAYER): { v: Vehicle; t: number } | null {
  let best: { v: Vehicle; t: number } | null = null;
  for (const v of w.alarm.vehicles) {
    if ((by > 0 && v.crew === by) || length3(v.x - x, v.y - y, v.z - z) > far + 7) continue;
    const size = SIZE[v.kind];
    const [s, c] = [sin(v.yaw), cos(v.yaw)];
    const [ox, oz] = [x - v.x, z - v.z];
    // The same way, seen from the vehicle: to its right, up, and ahead.
    const from = [ox * c - oz * s, y - v.y, -ox * s - oz * c];
    const way = [dx * c - dz * s, dy, -dx * s - dz * c];
    const [lo, hi] = [[-size.w, 0, -size.l], [size.w, size.h * 0.85, size.l]];
    let a = 0;
    let b: number = best ? best.t : far;
    for (let k = 0; k < 3 && a < b; k++) {
      if (Math.abs(way[k]) < 1e-9) {
        if (from[k] <= lo[k] || from[k] >= hi[k]) a = Infinity;
        continue;
      }
      const [p, q]: [number, number] = [(lo[k] - from[k]) / way[k], (hi[k] - from[k]) / way[k]];
      a = Math.max(a, Math.min(p, q));
      b = Math.min(b, Math.max(p, q));
    }
    if (a < b) best = { v, t: a };
  }
  return best;
}

export function dent(w: World, v: Vehicle, much: number, x: number, y: number, z: number): void {
  tell(w, 'clang', much > 40 ? 1.5 : 1, x, y, z);
  if (v.phase === 'wreck' || v.phase === 'fall') return;
  v.health -= much;
  v.knock = Math.max(v.knock, much / 120);
  if (v.health > 0) return;
  tell(w, 'wreck', 1, v.x, v.y + 1, v.z, -1, 40);
  const p = w.people[v.crew - 1];
  [v.phase, v.t] = [v.kind === 'tank' ? 'wreck' : 'fall', 0];
  if (p) {
    p.aboard = v.crew = 0;
    unhelm(w, p);
    fling(w, p, v.vx + w.alarm.dice.range(-3, 3), 6.5, v.vz + w.alarm.dice.range(-3, 3));
    hit(w, p, { hurt: 45, daze: 60, dx: 0, dz: 0, by: PLAYER });
  }
  if (v.kind === 'tank') blast(w, v.x, v.y + 1.4, v.z, 5.5, -1);
}

function shake(o: Person, x: number, y: number, z: number, r: number): void {
  if (o.down || Math.abs(o.y - y) > 2 || length(o.x - x, o.z - z) > r) return;
  o.daze = o.dazed = Math.max(o.daze, 40);
}

/** Whoever is near goes with it, on whatever side they are. */
export function blast(w: World, x: number, y: number, z: number, r: number, by: number): void {
  tell(w, 'blast', r / 4.4, x, y, z, by);
  sound(w, 'shot', x, Math.max(0, y - 1), z, by, 60);
  for (const v of w.alarm.vehicles) {
    const l = length3(v.x - x, v.y + 1 - y, v.z - z);
    if (l < r + 2 && v.phase !== 'come') dent(w, v, 130 * (1 - l / (r + 3)) + 20, x, y, z);
  }
  for (const o of w.people) {
    if ((o.down && !o.limp) || o.gone || o.aboard) continue;
    const [dx, dy, dz] = [o.x - x, o.y + 0.9 - y, o.z - z];
    const l = Math.max(0.3, length3(dx, dy, dz));
    if (l > r) continue;
    const near = 1 - l / r;
    if (!o.down) {
      unhelm(w, o);
      hit(w, o, { hurt: 25 + 90 * near, daze: 60, dx: dx / l, dz: dz / l, by });
    }
    fling(w, o, (dx / l) * (4 + near * 8), 3.5 + near * 4, (dz / l) * (4 + near * 8), by);
  }
  const { player: p } = w;
  const [dx, dy, dz] = [p.x - x, p.y + 0.9 - y, p.z - z];
  const l = Math.max(0.3, length3(dx, dy, dz));
  if (l > r || p.gone) return;
  const near = 1 - l / r;
  w.hurtPlayer(10 + 45 * near, by, dx / l, dz / l, 'blast');
  if (w.powers.ride) return;
  p.vx += (dx / l) * 9 * near;
  p.vz += (dz / l) * 9 * near;
  p.vy += 4 * near;
  p.grounded = false;
}
