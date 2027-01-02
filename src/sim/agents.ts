/**
 * Agents of the Office of Public Calm: the first who can keep up with you.
 *
 * They hear the same sparks you do, and were taught to hold them still. So they run faster than anybody should, leap
 * from roof to roof, step out of the way of a bullet, and pull you out of the sky. And they don't need to be where you
 * are: when somebody near you phones about you, the Office answers in person, and an agent stands where the caller stood.
 *
 * What beats them: no witness, no agent. They have breath for a few dodges, and then for none. Nobody dodges what is
 * wide, comes from behind, or comes while they catch themselves after a blow of their own. And whoever fills one with
 * color gives back what was taken. They take the glasses off and go home.
 *
 * `dodge`, `leapTo` and `lunge` only need a Person, so anybody can be given them.
 */
import { clamp, cos, length, length3, sin } from './math.ts';
import { surelyNear } from './alarm.ts';
import { believe, feel, PLAYER } from './mind.ts';
import { AIM, headOf, known, stride, walk, type Person } from './people.ts';
import { DT } from './player.ts';
import type { Spot } from './paths.ts';
import { fighting } from './rival.ts';
import { moveBody } from './solid.ts';
import { turnTo } from './walker.ts';
import { tell, type World } from './world.ts';

export interface Agent {
  /** Has just arrived and looks at you, comes after you, is in the air, about to do something, in the middle of it, catching themselves after it, or done with all of this. */
  does: 'stands' | 'hunts' | 'leaps' | 'winds' | 'acts' | 'rests' | 'free';
  move: 'blow' | 'grab' | 'shots';
  /** Ticks in `does`, and how many it lasts. */
  at: number;
  lasts: number;
  done: boolean;
  /** Dodges left, and ticks left of the one they are in, with the side it goes to. */
  breath: number;
  sways: number;
  side: 1 | -1;
  dx: number; dy: number; dz: number;
  /** Ticks until they may try something again, and until they may leap again. */
  cool: number;
  spring: number;
  /** Ticks against a wall. */
  stuck: number;
}
export const newAgent = (): Agent => ({ does: 'hunts', move: 'blow', at: 0, lasts: 0, done: false, breath: BREATH, sways: 0, side: 1, dx: 0, dy: 0, dz: 0, cool: 50, spring: 0, stuck: 0 });

/** Dodges in one breath, and ticks until one of them is back. */
export const BREATH = 5;
const REFILL = 54;
/** Ticks of a dodge, for the eyes. */
export const SWAY = 20;
/** Ticks in which somebody who just took a caller's place only stands there. */
const STANDS = 48;
const RUN = 11.5;
const WEIGHT = 19;
/** The fastest they go along the ground in a leap, and the highest they get. */
const SWIFT = 25;
const HIGH = 32;
/** Ticks of warning, and of catching themselves afterwards. */
export const WINDS = { blow: 27, grab: 25, shots: 34 } as const;
const RESTS = { blow: 52, grab: 46, shots: 20 } as const;
const MISSED = 1.35;
const HURTS = { blow: 15, grab: 10, shot: 11 } as const;
const LUNGE = 27;
const LUNGES = 20;
/** Meters from which a blow starts, and how close it has to come. */
const BLOW = 9;
const TOUCH = 1.55;
const SHOTS = 3;
const BETWEEN = 15;
/** Meters from which they hear a power. */
const HEARS = 170;
/** An agent with nothing better to do than you. */
export const onCase = (p: Person): boolean => p.agent !== null && p.agent.does !== 'free' && !p.gone && !p.down;

/** What is left of a wound while they can take it, and what more of it gets through while they can't. */
const TAKES = 0.5;
const OPEN = 1.25;

/** Somebody who can't answer: in the air against their will, dazed, or just after a blow. */
export const openOf = (p: Person): boolean => p.limp !== null || p.borne !== null || p.daze > 0 || p.agent?.does === 'rests' || p.agent?.does === 'free';

const sees = (p: Person, x: number, z: number): boolean => {
  const l = Math.max(0.1, length(x - p.x, z - p.z));
  return ((x - p.x) * -sin(p.yaw) + (z - p.z) * -cos(p.yaw)) / l > -0.15;
};

/** Out of the way of a single thing that comes from `x` and `z`, for so much breath. Says whether they made it. */
export function dodge(w: World, p: Person, x: number, z: number, breath = 1): boolean {
  const a = p.agent;
  if (!a || p.down || openOf(p) || a.does === 'acts' || a.does === 'leaps' || a.breath < breath || !sees(p, x, z)) return false;
  a.breath -= breath;
  a.side = a.side === 1 ? -1 : 1;
  a.sways = SWAY;
  tell(w, 'sway', a.breath / BREATH, p.x, p.y + 1.3, p.z, p.id);
  return true;
}

/** Around somebody who lunges, and back at them. */
export function sidestep(w: World, p: Person): boolean {
  const { player: me } = w;
  if (!dodge(w, p, me.x, me.z, 2)) return false;
  const a = p.agent!, l = Math.max(0.1, length(me.dashX, me.dashZ));
  Object.assign(p, { vx: (-me.dashZ / l) * 13 * a.side, vz: (me.dashX / l) * 13 * a.side });
  a.cool = 8;
  return true;
}

/** What a blow does to them: `hurt` and `daze`, changed by whether they can take it. */
export function braced(p: Person, hurt: number, daze: number): [hurt: number, daze: number] {
  const open = openOf(p);
  const { does } = p.agent!;
  if (!open && does === 'winds' && hurt * TAKES > 12) interrupt(p);
  // They lean into a stream and keep coming. It fills them more than it hurts.
  return [hurt * (hurt < 3 ? 0.2 : open ? OPEN : TAKES), hurt < 3 ? 0 : Math.min(daze, open ? 46 : 16)];
}
function interrupt(p: Person): void {
  go(p.agent!, 'rests', 40);
}

/** You get to see who it is. */
export function presents(p: Person): void {
  go(p.agent!, 'stands', STANDS);
}
/** A line says where the gun points and how soon, as with everybody who has one. */
function aims(w: World, p: Person, left: number): void {
  const { player: me } = w;
  Object.assign(p.gun, { phase: 'aim', t: Math.round(AIM * left), x: me.x, y: me.y + 1.1, z: me.z });
}
function go(a: Agent, does: Agent['does'], lasts: number): void {
  Object.assign(a, { does, lasts, at: 0, done: false });
}

/** Everything they held still moves again. They are nobody's anymore. */
export function setFree(w: World, p: Person): void {
  const a = p.agent!;
  go(a, 'free', Infinity);
  Object.assign(p, { shut: false, disarmed: true, soak: 0.9, daze: 70, dazed: 30, call: 0, report: 0, health: p.kind.health });
  p.gun.phase = 'down';
  p.mind.sides.set(PLAYER, 'none');
  p.mind.where.delete(PLAYER);
  p.mind.tale = null;
  p.mind.wants = { do: 'post' };
  // Home, or what they remember of it.
  feel(p.mind, 'longing', 1);
  const home = surelyNear(w, p, 45, 80);
  if (home) p.post = { ...home, yaw: p.yaw };
  for (const o of w.people) if (o !== p && o.police) o.mind.sides.set(p.id, 'none');
  tell(w, 'freed', 1, p.x, headOf(p), p.z, p.id, 0, p.mind.feels.what);
}

// --- Getting there ---

/** Off to a place in one leap, if there is a way through the air. */
export function leapTo(w: World, p: Person, to: Spot, swift = SWIFT): boolean {
  const [dx, dz, up] = [to.x - p.x, to.z - p.z, to.y - p.y];
  const far = length(dx, dz);
  for (const over of [1.6, 4, 8, 14]) {
    const top = Math.max(0, up) + over;
    if (top > HIGH) break;
    const vy = Math.sqrt(2 * WEIGHT * top);
    const time = vy / WEIGHT + Math.sqrt((2 * (top - up)) / WEIGHT);
    if (far / time > swift) continue;
    const [vx, vz] = [dx / time, dz / time];
    let [x, y, z, open] = [p.x, p.y + 1, p.z, true];
    for (let i = 1; i <= 9 && open; i++) {
      const t = (time * i) / 9;
      const [nx, ny, nz] = [p.x + vx * t, p.y + 1 + vy * t - (WEIGHT * t * t) / 2, p.z + vz * t];
      open = w.space.clear(x, y, z, nx, ny, nz);
      [x, y, z] = [nx, ny, nz];
    }
    if (!open) continue;
    Object.assign(p, { vx, vy, vz, grounded: false, way: null, yaw: turnTo(dx, dz, p.yaw) });
    tell(w, 'vault', Math.min(1, top / 14), p.x, p.y, p.z, p.id, 9);
    return true;
  }
  return false;
}

/** Somewhere to come down near a place: under it, or on the way there if that is too far for one leap. */
function landing(w: World, p: Person, at: Spot): Spot | null {
  const { dice } = w.alarm;
  const far = length(at.x - p.x, at.z - p.z), part = Math.min(1, 34 / Math.max(1, far));
  for (let i = 0; i < 4; i++) {
    const turn = dice.range(0, 6.283), off = part < 1 ? 4 : 3 + i;
    const [x, z] = [p.x + (at.x - p.x) * part + cos(turn) * off, p.z + (at.z - p.z) * part + sin(turn) * off];
    const y = w.space.floor(x, Math.max(p.y, at.y) + (part < 1 ? 12 : 1.5), z, 0.3);
    if (y > p.y + HIGH - 2 || y < p.y - 60 || !w.space.fits(x, y + 0.05, z, 0.35, 1.7, false)) continue;
    return { x, y, z };
  }
  return null;
}

function look(p: Person, dx: number, dz: number, quick: number): void {
  if (length(dx, dz) > 0.1) p.yaw += (turnTo(dx, dz, p.yaw) - p.yaw) * quick;
  p.look *= 0.8;
}

/** One tick of the body, on the ground or through the air. */
function move(w: World, p: Person): number {
  const [x, z] = [p.x, p.z];
  p.vy -= WEIGHT * DT;
  const fell = moveBody(w.space, p, DT);
  if (p.grounded) stride(w, p, x, z, 0.7);
  return fell;
}
function steer(p: Person, vx: number, vz: number, k: number): void {
  p.vx += (vx - p.vx) * k;
  p.vz += (vz - p.vz) * k;
}

// --- Every tick ---

/** Whether another of them is in the middle of something. They take turns. */
const waits = (w: World, p: Person): boolean => w.people.some((o) => o !== p && o.agent && !o.gone && !o.down && (o.agent.does === 'winds' || o.agent.does === 'acts'));

/** One tick of an agent who has their wits. Says whether anything is left for `act` in people.ts to do. */
export function stepAgent(w: World, p: Person): boolean {
  const a = p.agent!;
  if (a.does === 'free') return false;
  // On the roof with Mako there is nobody but the two of you.
  if (w.rival && fighting(w)) {
    steer(p, 0, 0, 0.2);
    move(w, p);
    return true;
  }
  // They hear every power you use, like a word said in an empty room. Whoever only runs, or hides, is silent.
  const { at, news, agents: { heard } } = w.alarm;
  if ((w.tick + p.id) % 10 === 0 && w.tick - heard.tick < 10 && length(heard.x - p.x, heard.z - p.z) < HEARS && (p.mind.sees.get(PLAYER) ?? 0) < 0.6) believe(p.mind, PLAYER, heard.x, heard.y, heard.z, 0.8, w.tick);
  // And whatever the Office hears.
  if (w.alarm.level > 0 && w.tick % 30 === p.id % 30 && w.tick - news < 900 && !known(p.mind, PLAYER, 0.5) && length(at.x - p.x, at.z - p.z) > 12) believe(p.mind, PLAYER, at.x, at.y, at.z, 0.56, w.tick);
  // Time crawls for everybody, and for them less.
  once(w, p, a);
  if (w.powers.slow > 0.5 && w.tick % 2 === 0 && !p.down) once(w, p, a);
  return a.does !== 'hunts' || known(p.mind, PLAYER, 0.5) !== null;
}

/** Breath comes back, whatever they do. */
export function breathe(p: Person): void {
  const a = p.agent!;
  // Whatever happens, they feel next to nothing of it. That is what the glasses are for.
  if (a.does !== 'free') p.mind.feels.much = Math.min(p.mind.feels.much, 0.2);
  if (a.sways > 0) a.sways--;
  a.breath = Math.min(BREATH, a.breath + 1 / REFILL);
}

function once(w: World, p: Person, a: Agent): void {
  const { player: me } = w;
  a.at++;
  if (p.gun.phase !== 'down' && !(a.move === 'shots' && (a.does === 'winds' || a.does === 'acts'))) p.gun.phase = 'down';
  if (a.cool > 0) a.cool--;
  if (a.spring > 0) a.spring--;
  const b = known(p.mind, PLAYER, 0.5);
  p.low += clamp((a.does === 'winds' && a.move === 'grab' ? 0.8 : 0) - p.low, -0.12, 0.12);
  switch (a.does) {
    case 'hunts':
      if (b) hunt(w, p, a, b);
      // Whoever lost you walks, and looks around. In the air nobody walks.
      else if (!p.grounded) move(w, p);
      return;
    case 'leaps': {
      const fell = move(w, p);
      if (b) look(p, b.x - p.x, b.z - p.z, 0.08);
      if (p.grounded || a.at > 300) {
        tell(w, 'lands', Math.min(1, fell / 22), p.x, p.y, p.z, p.id, 10);
        p.vx *= 0.35;
        p.vz *= 0.35;
        go(a, 'hunts', 0);
        a.spring = 24;
      }
      return;
    }
    case 'stands':
      steer(p, 0, 0, 0.3);
      move(w, p);
      look(p, me.x - p.x, me.z - p.z, 0.12);
      if (a.at >= a.lasts) go(a, 'hunts', 0);
      return;
    case 'winds': return wind(w, p, a);
    case 'acts': return act(w, p, a);
    case 'rests':
      steer(p, 0, 0, 0.14);
      move(w, p);
      if (a.at > a.lasts * 0.6) look(p, me.x - p.x, me.z - p.z, 0.08);
      if (a.at >= a.lasts && p.grounded) {
        go(a, 'hunts', 0);
        a.cool = 26 + w.alarm.dice.int(50);
      }
      return;
    case 'free':
  }
}

function hunt(w: World, p: Person, a: Agent, b: Spot): void {
  const { player: me } = w;
  const clear = !me.gone && (p.mind.sees.get(PLAYER) ?? 0) >= 0.6 && w.space.clear(p.x, p.y + 1.5, p.z, me.x, me.y + 1.1, me.z);
  const at = clear ? me : b;
  const [dx, dy, dz] = [at.x - p.x, at.y - p.y, at.z - p.z];
  const far = length(dx, dz);
  look(p, dx, dz, 0.2);
  p.pitch += (clamp((at.y + 1.2 - headOf(p)) / Math.max(1, far), -1, 1) - p.pitch) * 0.15;
  if (!p.grounded) {
    move(w, p);
    return;
  }
  if (me.gone) {
    steer(p, 0, 0, 0.1);
    move(w, p);
    return;
  }
  if (clear && a.cool === 0 && !waits(w, p)) {
    const air = !me.grounded && dy > 2.2;
    if (air && far < 19 && dy < 17) return begin(w, p, a, 'grab');
    if (!air && far < BLOW && Math.abs(dy) < 2.4) return begin(w, p, a, 'blow');
    if (far > 7 && far < 48) return begin(w, p, a, 'shots');
  }
  // Two of them never stand on the same side of you.
  const turn = waits(w, p) || a.cool > 0 ? 0.55 * (p.id % 2 ? 1 : -1) : 0;
  const near = a.cool > 0 && far < 6;
  const level = Math.abs(dy) < 1.4 || (!me.grounded && dy > 0);
  if (level && clear) {
    const k = Math.max(0.1, far), [ux, uz] = [dx / k, dz / k];
    const fast = near ? 3.2 : RUN * clamp(far / 9, 0.45, 1);
    const ahead = near ? -0.3 : 1;
    steer(p, (ux * ahead - uz * (near ? 2 * turn : turn)) * fast, (uz * ahead + ux * (near ? 2 * turn : turn)) * fast, 0.12);
    const [x, z, wants] = [p.x, p.z, length(p.vx, p.vz)];
    move(w, p);
    a.stuck = length(p.x - x, p.z - z) < wants * DT * 0.4 ? a.stuck + 1 : 0;
    if (a.stuck < 10) return;
  }
  if (a.spring === 0) {
    // Over it, or up to you.
    a.spring = 16;
    a.stuck = 0;
    const to = !level || far > 12 || (!clear && far > 5) ? landing(w, p, at) : null;
    if (to && (length(to.x - p.x, to.z - p.z) > 5 || Math.abs(to.y - p.y) > 1.4) && leapTo(w, p, to)) return go(a, 'leaps', 0);
  }
  if (level && clear) return;
  walk(w, p, b, RUN * 0.8, 1.2);
  move(w, p);
}

function begin(w: World, p: Person, a: Agent, does: Agent['move']): void {
  a.move = does;
  go(a, 'winds', WINDS[does]);
  w.happened.push({ what: 'squares', how: a.lasts, x: p.x, y: p.y + 1.2, z: p.z, who: p.id, of: does });
  if (does === 'shots') tell(w, 'aim', 1, p.x, headOf(p), p.z, p.id);
}

/** From their chest to yours, and how far. */
function toYou(w: World, p: Person): [x: number, y: number, z: number, l: number] {
  const { player: me } = w;
  const [x, y, z] = [me.x - p.x, me.y + me.h * 0.6 - p.y - 1.1, me.z - p.z];
  const l = Math.max(0.3, length3(x, y, z));
  return [x / l, y / l, z / l, l];
}

/** The moment in which you can see what is coming. In its last part it follows you no longer. */
function wind(w: World, p: Person, a: Agent): void {
  const { player: me } = w, [x, y, z, l] = toYou(w, p);
  if (me.gone) return go(a, 'hunts', 0);
  look(p, x, z, 0.3);
  p.pitch += (clamp(y, -1, 1) - p.pitch) * 0.25;
  if (a.at < a.lasts - 7) {
    const ahead = a.move === 'blow' ? Math.min(0.3, l / LUNGE) * 0.5 : a.move === 'grab' ? 0.42 : 0;
    const [tx, ty, tz] = [x * l + me.vx * ahead, y * l + (a.move === 'grab' ? me.vy * ahead : 0), z * l + me.vz * ahead];
    Object.assign(a, { dx: tx, dy: ty, dz: tz });
  }
  if (a.move === 'shots') aims(w, p, 1 - a.at / a.lasts);
  steer(p, 0, 0, 0.25);
  move(w, p);
  if (a.at < a.lasts) return;
  if (a.move === 'grab') {
    // Straight at where you will be.
    const time = clamp(length3(a.dx, a.dy, a.dz) / 34, 0.2, 0.6);
    Object.assign(p, { vx: a.dx / time, vy: a.dy / time + (WEIGHT * time) / 2, vz: a.dz / time, grounded: false });
  } else if (a.move === 'blow') {
    const k = Math.max(0.1, length(a.dx, a.dz));
    [a.dx, a.dz] = [a.dx / k, a.dz / k];
  }
  go(a, 'acts', a.move === 'blow' ? LUNGES : a.move === 'grab' ? 130 : SHOTS * BETWEEN);
  w.happened.push({ what: 'lunges', how: 1, x: p.x, y: p.y + 1.2, z: p.z, who: p.id, of: a.move });
}

function act(w: World, p: Person, a: Agent): void {
  const { player: me } = w, [x, y, z, l] = toYou(w, p);
  const over = (much = 1): void => go(a, 'rests', Math.round(RESTS[a.move] * much));
  switch (a.move) {
    case 'blow': {
      const [fx, fz] = [p.x, p.z];
      Object.assign(p, { vx: a.dx * LUNGE, vz: a.dz * LUNGE });
      look(p, a.dx, a.dz, 0.5);
      move(w, p);
      if (l < TOUCH && !me.gone) {
        if (me.dash > 0) {
          // Two fists meet, and yours is the one that meant it.
          Object.assign(me, { vx: a.dx * 7, vz: a.dz * 7, vy: 3, dash: 0, grounded: false });
          tell(w, 'collide', 1, (p.x + me.x) / 2, me.y + 1.2, (p.z + me.z) / 2, p.id);
          p.daze = p.dazed = 34;
        } else {
          w.hurtPlayer(HURTS.blow, p.id, a.dx, a.dz);
          Object.assign(me, { vx: a.dx * 11, vz: a.dz * 11, vy: Math.max(me.vy, 4), grounded: false, offGround: 30, drop: false });
          tell(w, 'shove', 1, me.x, me.y + 1, me.z, PLAYER);
        }
        [p.vx, p.vz] = [p.vx * 0.15, p.vz * 0.15];
        return over();
      }
      if (a.at >= a.lasts || (a.at > 2 && length(p.x - fx, p.z - fz) < LUNGE * DT * 0.3)) {
        [p.vx, p.vz] = [p.vx * 0.3, p.vz * 0.3];
        over(MISSED);
      }
      return;
    }
    case 'grab': {
      const fell = move(w, p);
      if (!a.done && l < TOUCH + 0.25 && !me.gone) {
        // Out of the sky, both of you.
        a.done = true;
        w.hurtPlayer(HURTS.grab, p.id, x, z);
        Object.assign(me, { flying: false, rise: 0, vx: p.vx * 0.25, vz: p.vz * 0.25, vy: -9, dash: 0, drop: false, offGround: 30 });
        Object.assign(p, { vx: p.vx * 0.2, vz: p.vz * 0.2, vy: -7 });
        tell(w, 'grabs', 1, me.x, me.y + 1, me.z, p.id);
      }
      if (!p.grounded && a.at < a.lasts) return;
      tell(w, 'lands', Math.min(1, fell / 22), p.x, p.y, p.z, p.id, 10);
      [p.vx, p.vz] = [p.vx * 0.3, p.vz * 0.3];
      return over(a.done ? 1 : MISSED);
    }
    case 'shots': {
      look(p, x, z, 0.25);
      p.pitch += (clamp(y, -1, 1) - p.pitch) * 0.25;
      steer(p, 0, 0, 0.25);
      move(w, p);
      if (a.at % BETWEEN === 1) fire(w, p, a);
      else if (a.at > 1) aims(w, p, 0.6 * (1 - ((a.at - 1) % BETWEEN) / BETWEEN));
      if (a.at >= a.lasts) over();
    }
  }
}

/** One round, a little ahead of you. They don't miss by much, so move. */
function fire(w: World, p: Person, a: Agent): void {
  const { player: me } = w, { dice } = w.alarm;
  const [x, y, z] = [p.x + cos(p.yaw) * 0.16 - sin(p.yaw) * 0.72, p.y + 1.47, p.z - sin(p.yaw) * 0.16 - cos(p.yaw) * 0.72];
  const ahead = (length3(me.x - x, me.y + 1.1 - y, me.z - z) / 42) * (0.35 + 0.25 * ((a.at / BETWEEN) | 0));
  const [dx, dy, dz] = [me.x + me.vx * ahead - x, me.y + 1.1 + me.vy * ahead * 0.5 - y, me.z + me.vz * ahead - z];
  const l = Math.max(0.1, length3(dx, dy, dz)), off = 0.012;
  w.shots.push({ x, y, z, by: p.id, age: 0, dx: dx / l + dice.range(-off, off), dy: dy / l + dice.range(-off, off), dz: dz / l + dice.range(-off, off), hurts: HURTS.shot });
  p.gun.phase = 'down';
  tell(w, 'shot', 1, x, y, z, p.id, 45);
}
