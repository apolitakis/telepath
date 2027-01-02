import type { Quick } from './controls.ts';
import { POWERS, type PowerId } from '../sim/growth.ts';
import { grownTo, knows, type Known } from '../sim/known.ts';
import type { World } from '../sim/world.ts';
import type { Action } from '../ui/prompts.ts';
import { EXTRA, POWER } from '../content/growing.ts';
import { INK, type InkId } from '../content/inks.ts';

/** Every power that has a key, in the order of the keyboard, and the color its key takes once you have it. */
interface Cast { id: Known; action: Action; ink: InkId; grown?: InkId }
export const CASTS: readonly Cast[] = [
  { id: 'slow', action: 'listen', ink: 'slow' },
  { id: 'burst', action: 'right', ink: 'burst' },
  { id: 'pour', action: 'pour', ink: 'stream' },
  { id: 'orb', action: 'orb', ink: 'orb' },
  { id: 'stop', action: 'left', ink: 'stop' },
  { id: 'hold', action: 'lift', ink: 'lift' },
  { id: 'hammer', action: 'slam', ink: 'leap' },
  { id: 'strike', action: 'spike', ink: 'strike' },
  { id: 'leap', action: 'jump', ink: 'leap', grown: 'flight' },
];
/** Free for the next powers. */
export const FREE = ['Digit1', 'Digit2', 'Digit3'] as const;
/** What the wheel of powers holds, once around from the top. Strike and Leap never leave their places. */
export const QUICK = CASTS.slice(0, 7) as readonly (Cast & { action: Quick })[];

/** A power with its name, its color and how much of it you have. */
export interface Lit { id: Known; action: Action; name: string; color: string; known: boolean; level: number }

const css = (color: number): string => `#${color.toString(16).padStart(6, '0')}`;
const nameOf = (w: World, { id }: Cast): string => {
  if (id === 'stop') return POWER.slow.grown;
  if (!(id in POWER)) return EXTRA[id as keyof typeof EXTRA].name;
  // With the wider set the right hand pushes.
  if (id === 'burst' && !w.powers.basic) return 'Push';
  return id === 'leap' && knows(w, 'leap') && w.growth.moves.has('fly') ? POWER.leap.grown : POWER[id as PowerId].name;
};
export const lit = (w: World, c: Cast): Lit => ({
  id: c.id, action: c.action, name: nameOf(w, c), color: css(INK[c.grown && w.growth.moves.has(POWERS[c.id as PowerId].step) ? c.grown : c.ink][0]), known: knows(w, c.id), level: grownTo(w, c.id),
});
export const casts = (w: World): Lit[] => CASTS.map((c) => lit(w, c));
