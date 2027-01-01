import type { Space } from '../sim/solid.ts';
import type { Player } from '../sim/player.ts';
import type { Eyes } from '../render/view.ts';

/** The camera that leaves your head when you take off, and comes back when you stand again. */
const toward = (now: number, want: number, rate: number, dt: number): number => now + (want - now) * (1 - Math.exp(-dt * rate));
const soft = (t: number): number => t * t * (3 - 2 * t);

/** How far behind, for each level of the setting. The last one never leaves your head. */
const FAR = [3.3, 5.4, 0];
/** Over the head, and to the side, so that you don't hide where you are going. */
const OVER = 0.45;
const SIDE = 0.42;
/** What the camera needs around it. */
const ROOM = 0.28;

export class Behind {
  /** 0 in your head to 1 behind you. */
  out = 0;
  private aloft = false;
  private far = FAR[0];
  private clear = 99;
  private wide = 0;
  private readonly lag = { x: 0, y: 0, z: 0 };

  /** At once, for a world that starts over. */
  reset(): void {
    this.out = this.wide = 0;
    this.aloft = false;
    Object.assign(this.lag, { x: 0, y: 0, z: 0 });
  }

  /** Takes the view from your eyes, and gives back the one to draw. `feet` is where you are in this frame. */
  look(eyes: Eyes, feet: { x: number; y: number; z: number }, p: Player, space: Space, level: number, rush: number, dt: number): Eyes {
    // Whoever falls out of the sky sees all of it.
    this.aloft = p.flying || (this.aloft && !p.grounded && !p.climb);
    const want = this.aloft && FAR[level] > 0 ? 1 : 0;
    this.out = Math.max(0, Math.min(1, this.out + Math.sign(want - this.out) * Math.min(Math.abs(want - this.out), dt / (want ? 0.42 : 0.34))));
    const speed = Math.hypot(p.vx, p.vy, p.vz);
    const quick = this.aloft ? Math.max(0, Math.min(1, (speed - 10) / 20)) : 0;
    this.wide = toward(this.wide, quick * [0, 11, 22][rush], 4, dt);
    const view = { ...eyes, wide: this.wide };
    if (this.out === 0) {
      this.clear = 99;
      return view;
    }
    const k = soft(this.out);
    // You get ahead of it when you speed up, and it swings out in a curve.
    for (const [axis, v] of [['x', p.vx], ['y', p.vy], ['z', p.vz]] as const) this.lag[axis] = toward(this.lag[axis], this.aloft ? v * 0.034 : 0, 3.2, dt);
    this.far = toward(this.far, Math.max(1, FAR[level]) * (1 + quick * 0.22), 3, dt);
    const [s, c, flat, rise] = [Math.sin(eyes.yaw), Math.cos(eyes.yaw), Math.cos(eyes.pitch), Math.sin(eyes.pitch)];
    const from = { x: feet.x, y: feet.y + 1.25, z: feet.z };
    const to = {
      x: s * flat * this.far + c * SIDE + s * rise * OVER - this.lag.x,
      y: -rise * this.far + flat * OVER - this.lag.y,
      z: c * flat * this.far - s * SIDE + c * rise * OVER - this.lag.z,
    };
    // Never behind a wall. It jumps in at once, and lets go slowly.
    const long = Math.hypot(to.x, to.y, to.z);
    let free = long;
    for (const [side, up] of [[0, 0], [ROOM, 0], [-ROOM, 0], [0, ROOM], [0, -ROOM]]) {
      const hit = space.ray(from.x + c * side, from.y + up, from.z - s * side, to.x / long, to.y / long, to.z / long, long + ROOM, false);
      if (hit) free = Math.min(free, Math.max(0.35, hit.t - ROOM));
    }
    this.clear = free < this.clear ? free : toward(this.clear, free, 4, dt);
    const part = Math.min(1, this.clear / long);
    const mix = (a: number, b: number): number => a + (b - a) * k;
    const at = { x: mix(eyes.x, from.x + to.x * part), y: mix(eyes.y, from.y + to.y * part), z: mix(eyes.z, from.z + to.z * part) };
    const away = Math.hypot(at.x - from.x, at.y - from.y - 0.35, at.z - from.z);
    return { ...view, ...at, roll: eyes.roll * (1 - k), body: { ...feet, shown: away > 0.6 } };
  }
}
