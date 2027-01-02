/**
 * Mirage: things that aren't there. The left hand sets one down, and everybody who sees it believes it. The right hand
 * sends it across the street. It holds until somebody touches it, and it's made of you, so that hurts.
 */
import type { InputFrame } from './input.ts';
import { BUTTON } from './input.ts';
import { cos, length, sin } from './math.ts';
import { believe, feel, PLAYER, remember, sideOf } from './mind.ts';
import { headOf, say, type Person } from './people.ts';
import { DT } from './player.ts';
import { ground, tire, type Side } from './powers.ts';
import { turnTo } from './walker.ts';
import { tell, tellHand, type World } from './world.ts';

/** In the order of the keys. */
export const SHAPES = ['you', 'wall', 'beast', 'veil'] as const;
export type Shape = (typeof SHAPES)[number];
export interface Mirage {
  shape: Shape;
  x: number; y: number; z: number;
  yaw: number;
  /** Ticks since it was set down, and ticks it still has. */
  age: number;
  left: number;
  /** How long somebody has been feeling along it. */
  touch: number;
  /** On its way to somewhere. */
  to: { x: number; y: number; z: number } | null;
}
/** Set down as soon as the hand lets go. */
export interface Dream {
  hand: Side;
  x: number; y: number; z: number;
  yaw: number;
  held: number;
}

export const FEW = 3;
/** Half the width of a wall, its height, and how wide a veil hides. */
export const WALL = 1.9;
export const WALL_HIGH = 2.6;
export const VEIL = 1.45;
/** What minds call the beast. */
export const BEAST = -2;
export const LASTS: Record<Shape, number> = { you: 1100, wall: 1500, beast: 720, veil: 1200 };
const SPEED: Record<Shape, number> = { you: 4.4, wall: 2.6, beast: 6.2, veil: 3 };
/** How long a wall stands up to a hand on it. */
const FEEL = 55;

export function dream(w: World, input: InputFrame, hand: Side): void {
  w.powers.dream = { hand, ...ground(w, input), yaw: input.yaw, held: 0 };
}

export function send(w: World, input: InputFrame, hand: Side): void {
  const m = w.powers.mirages.at(-1);
  if (!m) {
    tellHand(w, 'empty', 1, w.player.x, w.player.y + 1.2, w.player.z, PLAYER, hand);
    return tire(w, hand, 14);
  }
  tire(w, hand, 10);
  m.to = ground(w, input);
  tellHand(w, 'send', 1, m.to.x, m.to.y + 0.2, m.to.z, PLAYER, hand);
}

/** Whether what somebody sees can fool them at all. */
const fooled = (p: Person): boolean => !p.down && !p.kind.flies && !p.kind.ears && !p.shut && p.mind.wary <= 0.8 && !p.ridden;

/** How far off a wall, seen from above, and where along it. */
function off(m: Mirage, x: number, z: number): { across: number; along: number } {
  const [dx, dz] = [x - m.x, z - m.z];
  return { across: dx * sin(m.yaw) + dz * cos(m.yaw), along: dx * cos(m.yaw) - dz * sin(m.yaw) };
}

/** Whether something that isn't there stands between two places, for this one. */
export function hides(w: World, p: Person, x: number, y: number, z: number): boolean {
  if (w.powers.mirages.length === 0 || !fooled(p)) return false;
  const eye = headOf(p);
  return w.powers.mirages.some((m) => {
    if (m.shape === 'veil') return Math.abs(y - m.y) < 2.6 && length(x - m.x, z - m.z) < VEIL && length(p.x - m.x, p.z - m.z) > VEIL;
    if (m.shape !== 'wall') return false;
    const [a, b] = [off(m, p.x, p.z), off(m, x, z)];
    if (a.across * b.across >= 0) return false;
    const k = a.across / (a.across - b.across);
    const high = eye + (y - eye) * k;
    return Math.abs(a.along + (b.along - a.along) * k) < WALL && high > m.y - 0.2 && high < m.y + WALL_HIGH;
  });
}

/** Feet stop at a wall that isn't there. A hand goes out, and after a moment it goes through. */
export function stopsAt(w: World, p: Person): boolean {
  if (w.powers.mirages.length === 0 || !fooled(p)) return false;
  for (const m of w.powers.mirages) {
    if (m.shape !== 'wall' || Math.abs(p.y - m.y) > 1.5) continue;
    const [a, b] = [off(m, p.x, p.z), off(m, p.x + p.vx * 0.12, p.z + p.vz * 0.12)];
    if (Math.abs(a.along) > WALL + 0.2 || Math.abs(b.across) > 0.5 || Math.abs(b.across) >= Math.abs(a.across)) continue;
    m.touch++;
    if (m.touch === 12) say(w, p, 'wall');
    if (m.touch > FEEL) shatter(w, m, p);
    return true;
  }
  return false;
}

/** Somebody touched it, and it was nothing. */
export function shatter(w: World, m: Mirage, p: Person | null): void {
  const s = w.powers;
  s.mirages = s.mirages.filter((o) => o !== m);
  tell(w, 'shatter', 1, m.x, m.y + 1.2, m.z, p?.id ?? PLAYER);
  if (!p) return;
  const { mind } = p;
  mind.wary = Math.min(1, mind.wary + 0.35);
  remember(mind, 'lied', w.tick, PLAYER, m.x, m.y, m.z);
  mind.where.delete(BEAST);
  if (mind.where.get(PLAYER)?.lie) mind.where.delete(PLAYER);
  say(w, p, 'what');
  if (sideOf(mind, PLAYER) === 'foe') mind.wants = { do: 'search', x: m.x, y: m.y, z: m.z, left: 2 };
  w.hurtPlayer(7, PLAYER, 0, 0, 'mind');
}

export function stepMirages(w: World, input: InputFrame): void {
  const s = w.powers;
  const d = s.dream;
  if (d) {
    d.held++;
    Object.assign(d, ground(w, input));
    d.yaw = input.yaw;
    if (!(w.player.held & BUTTON[d.hand])) {
      s.dream = null;
      tire(w, d.hand, 20);
      if (s.mirages.length >= FEW) {
        const [old] = s.mirages.splice(0, 1);
        tell(w, 'unmade', 1, old.x, old.y + 1.2, old.z, PLAYER);
      }
      // A figure looks the way you look, a wall and a beast look at whoever you look at.
      s.mirages.push({ shape: s.shape, x: d.x, y: d.y, z: d.z, yaw: d.yaw, age: 0, left: LASTS[s.shape], touch: 0, to: null });
      tell(w, 'dream', 1, d.x, d.y + 1.2, d.z, PLAYER);
    }
  }
  for (let i = s.mirages.length - 1; i >= 0; i--) {
    const m = s.mirages[i];
    m.age++;
    if (--m.left <= 0) {
      s.mirages.splice(i, 1);
      tell(w, 'unmade', 1, m.x, m.y + 1.2, m.z, PLAYER);
      continue;
    }
    if (m.to) {
      const [dx, dz] = [m.to.x - m.x, m.to.z - m.z];
      const l = length(dx, dz);
      const go = SPEED[m.shape] * DT;
      if (l <= go) {
        Object.assign(m, { ...m.to, to: null });
      } else {
        m.x += (dx / l) * go;
        m.z += (dz / l) * go;
        m.y += (m.to.y - m.y) * Math.min(1, go / l);
        if (m.shape !== 'wall') m.yaw = turnTo(dx, dz, m.yaw);
      }
    }
  }
}

/** What it does to those who see it. Called now and then for everybody. */
export function believeMirages(w: World, p: Person): void {
  if (w.powers.mirages.length === 0 || !fooled(p)) return;
  const { mind } = p;
  for (const m of w.powers.mirages) {
    if (m.shape === 'veil' || m.shape === 'wall') continue;
    const [dx, dz] = [m.x - p.x, m.z - p.z];
    const away = length(dx, dz);
    if (away > (m.shape === 'beast' ? 16 : p.kind.far) || Math.abs(m.y - p.y) > 5) continue;
    if (away > 1.5 && (dx * -sin(p.yaw + p.look) + dz * -cos(p.yaw + p.look)) / away < 0.2) continue;
    if (!w.space.clear(p.x, headOf(p), p.z, m.x, m.y + 1.4, m.z) || hides(w, p, m.x, m.y + 1.2, m.z)) continue;
    // The more look at it, the faster it wears thin.
    m.left -= 2;
    if (m.shape === 'you') {
      if (sideOf(mind, PLAYER) !== 'foe') continue;
      if (away < 1.25) return shatter(w, m, p);
      if (!mind.where.get(PLAYER)?.lie) say(w, p, 'there');
      believe(mind, PLAYER, m.x, m.y, m.z, 1, w.tick, true);
      mind.sees.delete(PLAYER);
      p.blind = Math.max(p.blind, 24);
    } else {
      if (mind.feels.what !== 'fear') say(w, p, 'beast');
      feel(mind, 'fear', 0.9, BEAST);
      mind.feels = { what: 'fear', much: 1, about: BEAST };
      believe(mind, BEAST, m.x, m.y, m.z, 1, w.tick);
    }
  }
}
