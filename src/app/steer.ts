import type { InputFrame } from '../sim/input.ts';
import type { Player } from '../sim/player.ts';

/** In the air, leaning to a side while you go ahead is a turn and no sidestep: you bank, and your view comes around with you. */

/** How fast, in radians a second. Boosting, the same turn is wider. */
const TURN = 1.75;
const WIDE = 1.35;
/** How much of a sidestep is left in it. */
const SLIP = 0.3;

/** What the sticks mean now, and how far the view turns in this tick. */
export function steer(p: Player, from: InputFrame, dt: number): { input: InputFrame; turn: number } {
  const ahead = Math.max(0, Math.min(1, (from.moveY / 127 - 0.15) / 0.5));
  const fast = Math.max(0, Math.min(1, (Math.hypot(p.vx, p.vz) - 5) / 9));
  const much = p.flying ? ahead * fast : 0;
  if (much === 0 || from.moveX === 0) return { input: from, turn: 0 };
  const turn = (-from.moveX / 127) * (p.running ? WIDE : TURN) * much * dt;
  const full = Math.min(127, Math.hypot(from.moveX, from.moveY));
  return {
    input: { ...from, moveX: Math.round(from.moveX * (1 - much * (1 - SLIP))), moveY: Math.round(from.moveY + (full - from.moveY) * much), yaw: from.yaw + turn },
    turn,
  };
}
