import type { Player } from '../sim/player.ts';
import { POSES, type Pose } from './hands.ts';

/*
 * What arms do while no power, gun or ledge needs them. They hang at your sides, under the picture. Your body brings them
 * in from the edges: fists that swing when you sprint, arms out when you fall, a flinch when you are hit.
 */
export interface Move { pose: Pose; stiff: number; damp: number }

/** Seconds a hand stays up after it did something. As long as Spikes in a row count as one. */
const LINGER = 0.92;
/** How hard you have to land before the arms catch it, in meters a second. */
const HARD = 8;

const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
function between(a: Pose, b: Pose, k: number): Pose {
  const all = <T extends readonly number[]>(x: T, y: T): T => x.map((v, i) => mix(v, y[i], k)) as unknown as T;
  return {
    at: all(a.at, b.at), turn: all(a.turn, b.turn), curl: all(a.curl, b.curl), spread: mix(a.spread, b.spread, k),
    wrist: mix(a.wrist ?? 0, b.wrist ?? 0, k), bend: mix(a.bend ?? 0, b.bend ?? 0, k),
  };
}

/** An arm in the swing of a sprint. `swing` goes from -1, behind you, to 1, in front. */
export function pump(swing: number): Pose {
  const k = (swing + 1) / 2;
  const p = between(POSES.back, POSES.front, k);
  // The fist goes around the elbow, so on its way up it is farther out than on a straight line.
  const out = Math.sin(k * Math.PI);
  return { ...p, at: [p.at[0] + out * 0.02, p.at[1] - out * 0.03, p.at[2] - out * 0.05] };
}

/** Poses are written for a screen of 16 to 9. On a wider one the edges of the picture are farther out, so the arms are too. */
export function aside(p: Pose, aspect: number): Pose {
  const out = Math.max(0.78, Math.min(1.5, aspect / (16 / 9)));
  return { ...p, at: [p.at[0] * out, p.at[1], p.at[2]] };
}

export class Arms {
  /** Seconds left in which a hand stays up, for the right one and the left one. */
  private readonly up = { right: 0, left: 0 };
  private flinch = 0;
  private brace = 0;
  private dart = 0;
  private sprint = 0;
  private aloft = 0;
  private riding = false;

  hurt(): void {
    this.flinch = 0.42;
  }

  land(how: number): void {
    if (how > HARD) this.brace = Math.min(0.34, 0.16 + (how - HARD) * 0.012);
  }

  /** Arms fly out as the body jumps away under them. */
  dash(): void {
    this.dart = 0.2;
  }

  /** A power has this hand, so it stays up for a moment after. */
  used(side: 'right' | 'left'): void {
    this.up[side] = LINGER;
  }

  /** Once a frame, before the poses. */
  pass(p: Player, riding: boolean, dt: number): void {
    for (const side of ['right', 'left'] as const) this.up[side] = Math.max(0, this.up[side] - dt);
    this.flinch = Math.max(0, this.flinch - dt);
    this.brace = Math.max(0, this.brace - dt);
    this.dart = Math.max(0, this.dart - dt);
    const ease = (now: number, on: boolean, rate: number): number => now + ((on ? 1 : 0) - now) * (1 - Math.exp(-dt * rate));
    this.sprint = ease(this.sprint, !riding && p.running && p.grounded && Math.hypot(p.vx, p.vz) > 4, 9);
    // A step down a curb is no fall.
    this.aloft = ease(this.aloft, !riding && !p.grounded && p.offGround > 5, 11);
    // Somebody else's hands. You look at them once.
    if (riding && !this.riding) this.up.right = this.up.left = 1.5;
    this.riding = riding;
  }

  pose(p: Player, hand: 'right' | 'left', stride: number, seconds: number, bob: number): Move {
    const s = hand === 'right' ? 1 : -1;
    if (this.flinch > 0) return { pose: POSES.flinch, stiff: 620, damp: 0.7 };
    if (this.brace > 0) return { pose: POSES.brace, stiff: 520, damp: 0.7 };
    if (this.dart > 0) return { pose: POSES.aloft, stiff: 480, damp: 0.8 };
    if (this.up[hand] > 0) return { pose: this.riding ? POSES.rest : POSES.low, stiff: 130, damp: 0.85 };
    if (this.aloft > 0.06) {
      // Going up they trail, coming down they look for balance, each in its own time.
      const fall = Math.max(0, Math.min(1, 0.45 - p.vy * 0.07));
      const a = seconds * 4.2 + s * 1.1;
      const o = POSES.aloft;
      const pose: Pose = { ...o, at: [o.at[0] + Math.cos(a) * 0.014 * fall, o.at[1] + Math.sin(a) * 0.022 * fall - (1 - fall) * 0.05, o.at[2]], turn: [o.turn[0] + Math.sin(a) * 0.1 * fall, o.turn[1], o.turn[2]] };
      return { pose: between(POSES.down, pose, this.aloft), stiff: 190, damp: 0.8 };
    }
    if (this.sprint > 0.03) return { pose: between(POSES.down, pump(Math.sin(stride) * s * bob), this.sprint), stiff: 900, damp: 1 };
    return { pose: POSES.down, stiff: 62, damp: 1 };
  }

  reset(): void {
    this.up.right = this.up.left = this.flinch = this.brace = this.dart = this.sprint = this.aloft = 0;
  }
}
