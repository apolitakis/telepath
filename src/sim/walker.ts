import { BUTTON, STILL, type InputFrame } from './input.ts';
import { cos, length, sin } from './math.ts';
import type { Player } from './player.ts';

export interface Waypoint {
  x: number; y: number; z: number;
  how?: 'crouch' | 'run' | 'dash';
}

/** A pretend player for tests: walks from place to place with the same keys a person has, and jumps where the next place is higher. */
export class Walker {
  private readonly way: readonly Waypoint[];
  private at = 0;
  private stuck = 0;
  private x = 0;
  private z = 0;
  private yaw = 0;

  constructor(way: readonly Waypoint[]) {
    this.way = way;
  }

  get done(): boolean {
    return this.at >= this.way.length;
  }

  get next(): Waypoint | undefined {
    return this.way[this.at];
  }

  read(p: Player): InputFrame {
    let to = this.next;
    if (to && length(to.x - p.x, to.z - p.z) < 0.35 && p.y > to.y - 0.3 && !p.climb) {
      this.at++;
      this.stuck = 0;
      to = this.next;
    }
    if (!to) return { ...STILL, yaw: this.yaw };
    const [dx, dz] = [to.x - p.x, to.z - p.z];
    const l = length(dx, dz);
    this.yaw = turnTo(dx, dz, this.yaw);
    this.stuck = length(p.x - this.x, p.z - this.z) < 0.01 ? this.stuck + 1 : 0;
    this.x = p.x;
    this.z = p.z;
    let buttons = 0;
    if (to.how === 'crouch') buttons |= BUTTON.crouch;
    if (to.how === 'run') buttons |= BUTTON.sprint;
    if (this.stuck > 6 && this.stuck % 20 < 4) buttons |= BUTTON.jump;
    return { moveX: 0, moveY: Math.round(127 * Math.min(1, Math.max(0.35, l))), yaw: this.yaw, pitch: 0, buttons };
  }
}

/** The yaw that faces along (dx, dz), found by halving, since the rules have no arctangent. */
export function turnTo(dx: number, dz: number, start = 0): number {
  const l = length(dx, dz);
  if (l < 1e-6) return start;
  let best = start;
  let score = -2;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const s = (-sin(a) * dx - cos(a) * dz) / l;
    if (s > score) {
      score = s;
      best = a;
    }
  }
  for (let w = Math.PI / 8; w > 1e-4; w /= 2) {
    for (const a of [best - w, best + w]) {
      const s = (-sin(a) * dx - cos(a) * dz) / l;
      if (s > score) {
        score = s;
        best = a;
      }
    }
  }
  return best;
}
