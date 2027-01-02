import { fly, keepIn, mayFly, regain, takeOff, type Air } from './flight.ts';
import { PLAINLY, weaker, type Grown } from './growth.ts';
import type { Cause } from './health.ts';
import { BUTTON, type InputFrame } from './input.ts';
import { clamp, cos, length, sin } from './math.ts';
import { moveBody, pushOut, type Body, type Space } from './solid.ts';

export const DT = 1 / 60;
const TALL = 1.75;
const LOW = 0.95;
/** Eyes sit this far under the top of the head. */
const BROW = 0.13;
const WALK = 4.4;
const RUN = 7;
const CREEP = 2.3;
const GRAVITY = 19;
const JUMP = 6.7;
export const DASH_SPEED = 16;
const DASH_TICKS = 9;
const DASH_REST = 48;
/** Jumping still works this long after walking off an edge, and a press counts this long before landing. */
const GRACE = 7;
/** Gliding: how fast you sink, and how fast you get on. */
const SAIL = 2.6;
const SAILS = 11;
/** How high hands reach over the feet. */
const REACH = 2.35;

export interface Climb {
  t: number;
  time: number;
  from: { x: number; y: number; z: number };
  to: { x: number; y: number; z: number };
  /** Where the edge is that the hands press on, and which way it lies. */
  edge: { x: number; z: number; dx: number; dz: number };
}

export interface Player extends Body {
  yaw: number;
  pitch: number;
  /** 0 standing, 1 crouched, and every height between. */
  low: number;
  dash: number;
  dashRest: number;
  dashX: number;
  dashZ: number;
  /** How fast a lunge through the air goes up or down. 0 for a plain dash. */
  dashY: number;
  climb: Climb | null;
  offGround: number;
  wantJump: number;
  /** One dash until the next landing. */
  airDash: boolean;
  /** In the air for good, until `lift` is used up, 1 to 0. For how many ticks. Leaps and slow time are paid with it as well. */
  flying: boolean;
  lift: number;
  flown: number;
  running: boolean;
  /** Ticks left in which a held jump goes on rising. */
  rise: number;
  /** Feet on a wall: which way it pushes you, and for how long. Then a moment before the next one. */
  wall: { nx: number; nz: number; t: number } | null;
  wallRest: number;
  /** Coming down as hard as you can. */
  drop: boolean;
  /** What goes up to the hands: how far feet have walked, and how hard the last landing was. */
  strode: number;
  held: number;
  pressed: number;
  health: number;
  /** When and from which way the last hit came. */
  hurtAt: number;
  hurtX: number;
  hurtZ: number;
  /** What hurt you last, and how high the fall was in meters or how fast the crash. */
  cause: Cause;
  fell: number;
  /** What the body ran into in this tick, for health.ts: how fast, and which way it was going. */
  blow: { what: 'fall' | 'crash'; speed: number; x: number; z: number } | null;
  /** This leap or flight began without focus, so it is weaker and the body pays. What it owes in this tick, in rings, and when it last paid. */
  strains: boolean;
  owes: number;
  strainedAt: number;
  /** Knocked out. */
  gone: boolean;
}

/** How a carried feeling or a grip changes the way you move. */
export interface Gait {
  speed: number;
  jump: number;
  run: boolean;
  /** Whether a jump in the air takes off. */
  fly: boolean;
  /** Weight is a habit, so a held jump leaps. */
  free?: boolean;
  /** And there are walls to run on, and hard landings, for whoever knows how. */
  walls?: boolean;
  drops?: boolean;
  /** A held jump lets you down slowly. */
  glides?: boolean;
  /** Walls hit back. In a race they don't. */
  frail?: boolean;
  /** Something else is drinking from the same store, so feet on the ground don't fill it. */
  busy?: boolean;
  /** How strong the powers are. */
  grown: Grown;
}

export const PLAIN: Gait = { speed: 1, jump: 1, run: true, fly: true, grown: PLAINLY };

export type MoveEvent = 'jump' | 'land' | 'dash' | 'climb' | 'step' | 'soar' | 'sink' | 'leap' | 'wall' | 'kickoff' | 'plunge' | 'slam';

export function newPlayer(x: number, y: number, z: number, yaw: number): Player {
  return {
    x, y, z, vx: 0, vy: 0, vz: 0, r: 0.3, h: TALL, grounded: true, yaw, pitch: 0, low: 0, dash: 0, dashRest: 0, dashX: 0, dashZ: 0, dashY: 0,
    climb: null, offGround: 0, wantJump: 0, airDash: true, flying: false, lift: 1, flown: 0, running: false, rise: 0, wall: null, wallRest: 0, drop: false,
    strode: 0, held: 0, pressed: 0,
    health: 100, hurtAt: -9999, hurtX: 0, hurtZ: 0, cause: 'hit', fell: 0, blow: null, strains: false, owes: 0, strainedAt: -9999, gone: false,
  };
}

export function eyeHeight(p: Player): number {
  return p.h - BROW;
}

/** One tick of moving. `tell` hears what the feet did. */
export function movePlayer(space: Space, p: Player, input: InputFrame, gait: Gait, tell: (what: MoveEvent, how: number) => void, air?: Air): void {
  p.pressed = input.buttons & ~p.held;
  p.held = input.buttons;
  p.yaw = input.yaw;
  p.pitch = clamp(input.pitch, -1.5, 1.5);
  if (p.dashRest > 0) p.dashRest--;
  if (p.wantJump > 0) p.wantJump--;
  if (p.pressed & BUTTON.jump) p.wantJump = GRACE;
  if (p.climb) {
    climbOn(space, p);
    return;
  }

  // Getting up needs room overhead.
  const down = !p.flying && (p.held & BUTTON.crouch) !== 0;
  const stand = clamp(p.low + (down ? 0.14 : -0.12), 0, 1);
  const h = TALL + (LOW - TALL) * stand;
  if (h <= p.h || space.ceiling(p.x, p.y + p.h - 0.02, p.z, p.r) >= p.y + h) {
    p.low = stand;
    p.h = h;
  }

  let mx = input.moveX / 127;
  let my = input.moveY / 127;
  const tilt = length(mx, my);
  if (tilt > 1) {
    mx /= tilt;
    my /= tilt;
  }
  if (p.flying && air) {
    fly(space, p, input, mx, my, gait, air, tell);
    return;
  }
  if (!gait.busy) regain(p, gait.grown);
  const { yaw } = input.way ?? p;
  const [s, c] = [sin(yaw), cos(yaw)];
  const wx = mx * c - my * s;
  const wz = -mx * s - my * c;

  p.running = gait.run && (p.held & BUTTON.sprint) !== 0 && my > 0.3 && p.low < 0.3;
  const top = (p.low > 0.5 ? CREEP : p.running ? RUN : WALK) * gait.speed;

  if (p.pressed & BUTTON.dash && p.dashRest === 0 && p.dash === 0 && (p.grounded || p.airDash)) {
    const l = length(wx, wz);
    p.dashX = l > 0.1 ? wx / l : -s;
    p.dashZ = l > 0.1 ? wz / l : -c;
    p.dash = DASH_TICKS;
    p.dashY = 0;
    p.dashRest = DASH_REST;
    if (!p.grounded) p.airDash = false;
    tell('dash', 1);
  }

  if ((gait.walls || gait.drops) && freeBody(space, p, wx, wz, my, gait, tell)) return;

  if (p.dash > 0) {
    p.dash--;
    // Starts at full speed and hands over to running.
    const v = p.dash > 2 ? DASH_SPEED * gait.speed : top + 2;
    p.vx = p.dashX * v;
    p.vz = p.dashZ * v;
    if (p.dashY !== 0 && p.dash > 2) p.vy = p.dashY * gait.speed;
    else p.vy = Math.max(p.vy, p.grounded ? 0 : -1);
  } else {
    // Just off a wall, the push is still yours.
    const grip = p.grounded ? 14 : p.wallRest > 0 ? 0.6 : 3.2;
    const k = Math.min(1, grip * DT);
    p.vx += (wx * top - p.vx) * k;
    p.vz += (wz * top - p.vz) * k;
  }

  if (p.wantJump > 0 && tryClimb(space, p, wx, wz)) {
    tell('climb', p.climb!.to.y - p.y);
    return;
  }
  if (p.wantJump > 0 && (p.grounded || p.offGround < GRACE)) {
    p.vy = JUMP * gait.jump;
    p.grounded = false;
    p.offGround = GRACE;
    p.wantJump = 0;
    p.strains = p.lift < EMPTY;
    p.rise = gait.free ? Math.round(strength(p, gait).rise) : 0;
    tell('jump', 1);
  }
  if (p.pressed & BUTTON.jump && p.wantJump > 0 && mayFly(space, p, gait, air)) {
    Object.assign(p, { rise: 0, wall: null, drop: false });
    takeOff(p, tell);
    return;
  }
  if (p.rise > 0) rise(p, wx * top, wz * top, strength(p, gait), tell);
  if (p.dash <= 2) p.vy -= GRAVITY * DT * (gait.free && p.held & BUTTON.jump && Math.abs(p.vy) < 3.5 ? 0.5 : 1);
  if (gait.glides && !p.drop && p.held & BUTTON.jump && p.vy < -SAIL && p.rise === 0) {
    // The air carries you, and takes you along faster than feet could.
    p.vy += (-SAIL - p.vy) * 0.14;
    p.vx += (wx * SAILS - p.vx) * 2.2 * DT;
    p.vz += (wz * SAILS - p.vz) * 2.2 * DT;
  }
  // Pushing against a wall in the air catches its edge.
  if (!p.grounded && p.offGround > 6 && p.vy < 3 && length(wx, wz) > 0.5 && tryClimb(space, p, wx, wz, 1.75)) {
    tell('climb', p.climb!.to.y - p.y);
    return;
  }

  const [ox, oz] = [p.x, p.z];
  keepIn(p, air);
  const landed = moveBody(space, p, DT);
  if (p.grounded) {
    p.offGround = 0;
    p.airDash = true;
    p.wall = null;
    p.rise = 0;
    const before = Math.floor(p.strode / 1.9);
    p.strode += length(p.x - ox, p.z - oz);
    if (Math.floor(p.strode / 1.9) !== before && p.dash === 0) tell('step', p.running ? 1 : p.low > 0.5 ? 0.2 : 0.55);
  } else p.offGround++;
  if (landed > 2) tell(p.drop ? 'slam' : 'land', landed);
  // Whoever comes down on purpose has the focus to do it.
  if (landed > 2 && !p.drop) p.blow = { what: 'fall', speed: landed, x: 0, z: 0 };
  if (p.grounded) p.drop = false;
}

// --- A body that weighs what it wants ---

/** Less focus than this is none. */
const EMPTY = 0.01;
/** What the powers can do on this leap or flight. */
export const strength = (p: Player, gait: Gait): Grown => (p.strains ? weaker(gait.grown) : gait.grown);
/** What a whole leap costs. How long it rises and how fast it gets is in growth.ts: nine meters, all in all, at the plain level. */
const LEAP_COST = 0.0884;
/** Along a wall: how fast, and for how long. */
const ALONG = 8.8;
const WALL_TICKS = 105;
const PLUNGE = 26;

/** As long as the button is down you go on believing that you go up. */
function rise(p: Player, wx: number, wz: number, grown: Grown, tell: (what: MoveEvent, how: number) => void): void {
  const t = Math.round(grown.rise) - p.rise--;
  // Tapped, it's a jump like anybody's.
  if (!(p.held & BUTTON.jump) || (p.lift <= 0 && !p.strains) || p.vy <= 0) {
    p.rise = 0;
    return;
  }
  if (t < 4) return;
  if (t === 4) tell('leap', 1);
  const cost = LEAP_COST / (Math.round(grown.rise) - 4) / grown.store;
  if (p.strains) p.owes += Math.max(0, cost - p.lift);
  p.lift = Math.max(0, p.lift - cost);
  p.vy += (grown.leap - p.vy) * 0.24;
  // And forward, if that's where you were going.
  const l = length(wx, wz);
  if (l > 3 && p.wallRest === 0) {
    p.vx += ((wx / l) * (l + 3) - p.vx) * 0.12;
    p.vz += ((wz / l) * (l + 3) - p.vz) * 0.12;
  }
}

/** Walls to run on, and the hard way down. True when it has moved the body itself. */
function freeBody(space: Space, p: Player, wx: number, wz: number, my: number, gait: Gait, tell: (what: MoveEvent, how: number) => void): boolean {
  if (p.wallRest > 0) p.wallRest--;
  if (p.grounded) {
    p.wall = null;
    return false;
  }
  if (gait.drops && !p.drop && p.pressed & BUTTON.crouch && p.y - space.floor(p.x, p.y + 0.1, p.z, p.r) > 2) {
    Object.assign(p, { drop: true, wall: null, rise: 0, dash: 0 });
    tell('plunge', 1);
  }
  if (p.drop) {
    // A moment in which the air holds its breath, and then down.
    // From high up you are faster than that already, and stay so.
    if (p.vy > -PLUNGE) p.vy = Math.max(-PLUNGE, p.vy > -2 ? p.vy * 0.5 - 2.6 : p.vy * 1.25);
    p.vx *= 0.94;
    p.vz *= 0.94;
    return false;
  }
  if (!gait.walls) return false;
  const fast = length(p.vx, p.vz);
  if (!p.wall) {
    if (p.wallRest > 0 || p.dash > 2 || p.offGround < 5 || fast < 4.6 || my < 0.3 || p.vy < -9 || p.lift < 0.05) return false;
    const found = wallBeside(space, p, p.vx / fast, p.vz / fast);
    if (!found) return false;
    p.wall = { ...found, t: 0 };
    p.vy = Math.max(p.vy * 0.45, 4);
    p.rise = 0;
    tell('wall', 1);
  }
  const { wall } = p;
  // Along it, the way you were going.
  let [ax, az] = [-wall.nz, wall.nx];
  if (ax * p.vx + az * p.vz < 0) [ax, az] = [-ax, -az];
  const still = wallBeside(space, p, ax, az, wall);
  if (p.wantJump > 0) {
    // Off it, and up again.
    p.strains = p.lift < EMPTY;
    Object.assign(p, { wall: null, wallRest: 16, wantJump: 0, rise: Math.round(strength(p, gait).rise) - 4, airDash: true });
    p.vx = ax * ALONG * 0.85 + wall.nx * 5.5;
    p.vz = az * ALONG * 0.85 + wall.nz * 5.5;
    p.vy = JUMP * 1.15;
    tell('kickoff', 1);
    return false;
  }
  if (!still || ++wall.t > WALL_TICKS || my < 0.1 || wx * wall.nx + wz * wall.nz > 2.5 || p.pressed & BUTTON.dash) {
    p.wall = null;
    p.wallRest = 16;
    return false;
  }
  p.wall = { ...still, t: wall.t };
  p.vx = ax * ALONG - still.nx * 0.8;
  p.vz = az * ALONG - still.nz * 0.8;
  p.vy -= 5 * DT;
  p.dash = 0;
  const before = Math.floor(p.strode / 1.7);
  p.strode += ALONG * DT;
  if (Math.floor(p.strode / 1.7) !== before) tell('step', 0.9);
  moveBody(space, p, DT);
  p.offGround = p.grounded ? 0 : 9;
  if (p.grounded) p.wall = null;
  return true;
}

/** A wall on the left or right, from the knee to over the head. The body runs beside it, never into it. */
function wallBeside(space: Space, p: Player, ax: number, az: number, on?: { nx: number; nz: number }): { nx: number; nz: number } | null {
  for (const side of on ? [on.nx * -az + on.nz * ax > 0 ? -1 : 1] : [1, -1]) {
    const [dx, dz] = on ? [-on.nx, -on.nz] : [-az * side, ax * side];
    // A little ahead as well, so that a wall at an angle is found in time.
    const [lx, lz] = on ? [dx, dz] : [dx * 0.94 + ax * 0.34, dz * 0.94 + az * 0.34];
    const low = space.ray(p.x, p.y + 0.35, p.z, lx, 0, lz, 0.95, false);
    const high = space.ray(p.x, p.y + 1.5, p.z, lx, 0, lz, 0.95, false);
    if (!low || !high || Math.abs(low.ny) > 0.5 || (low.nx !== high.nx || low.nz !== high.nz)) continue;
    // Not head on.
    if (ax * low.nx + az * low.nz < -0.8) continue;
    return { nx: low.nx, nz: low.nz };
  }
  return null;
}


/** Looks for an edge ahead that hands can reach and a body can stand on. */
function tryClimb(space: Space, p: Player, wx: number, wz: number, reach = REACH): boolean {
  const l = length(wx, wz);
  // Without a direction, ahead is where the eyes point.
  const dx = l > 0.3 ? wx / l : -sin(p.yaw);
  const dz = l > 0.3 ? wz / l : -cos(p.yaw);
  for (const far of [0.45, 0.62]) {
    const x = p.x + dx * far;
    const z = p.z + dz * far;
    const top = space.floor(x, p.y + reach, z, 0.12);
    const up = top - p.y;
    if (up < (p.grounded ? 0.55 : 0.2) || up > reach) continue;
    // There has to be a wall under the edge, room over the head on the way up, and room to crouch on top.
    if (space.ceiling(p.x, p.y + p.h - 0.02, p.z, p.r * 0.8) < top + LOW) continue;
    const [tx, tz] = [p.x + dx * (far + 0.12), p.z + dz * (far + 0.12)];
    if (!space.fits(tx, top + 0.01, tz, 0.2, LOW)) continue;
    let near = far;
    while (near > 0.24 && Math.abs(space.floor(p.x + dx * (near - 0.04), p.y + reach, p.z + dz * (near - 0.04), 0.02) - top) < 0.05) near -= 0.04;
    p.climb = { t: 0, time: 0.24 + up * 0.17, from: { x: p.x, y: p.y, z: p.z }, to: { x: tx, y: top, z: tz }, edge: { x: p.x + dx * near, z: p.z + dz * near, dx, dz } };
    p.vx = p.vy = p.vz = 0;
    p.dash = p.wantJump = 0;
    if (!space.fits(tx, top + 0.01, tz, p.r, TALL)) {
      p.low = 1;
      p.h = LOW;
    }
    return true;
  }
  return false;
}

/** The hands go to the edge, they push you up along the wall, and then over it. */
function climbOn(space: Space, p: Player): void {
  const c = p.climb!;
  c.t = Math.min(1, c.t + DT / c.time);
  const up = clamp((c.t - 0.1) / 0.68, 0, 1);
  const on = clamp((c.t - 0.48) / 0.52, 0, 1);
  const soft = up * up * (3 - 2 * up);
  const over = on * (0.4 + 0.6 * on);
  p.y = c.from.y + (c.to.y - c.from.y) * soft;
  p.x = c.from.x + (c.to.x - c.from.x) * over;
  p.z = c.from.z + (c.to.z - c.from.z) * over;
  if (c.t < 1) return;
  p.climb = null;
  p.grounded = true;
  p.airDash = true;
  p.offGround = 0;
  // Hands reach closer to a wall than shoulders fit.
  pushOut(space, p, 0.1);
}
