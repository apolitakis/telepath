import type { Space } from '../sim/solid.ts';
import { PART as P, type Doll } from '../sim/doll.ts';
import { PLAIN_TOP } from '../sim/flight.ts';
import type { Player } from '../sim/player.ts';
import type { Eyes } from '../render/view.ts';

/** The camera that leaves your head when you take off, and comes back when you stand again. */
const toward = (now: number, want: number, rate: number, dt: number): number => now + (want - now) * (1 - Math.exp(-dt * rate));
const soft = (t: number): number => t * t * (3 - 2 * t);

/** How far behind, for each level of the setting. The last one never leaves your head. */
const FAR = [3.3, 5.4, 0];
/** Over the head, and to the side, so that you don't hide where you are going. */
const OVER = 0.45;
/** And how much higher once you lie flat, so that you see your back and not your soles. */
const ABOVE = 0.42;
const SIDE = 0.42;
/** What the camera needs around it. */
const ROOM = 0.28;
/** As far as you lean into a turn. */
const STEEP = 1.22;
/** How much of that the horizon takes over, for each level of Speed. */
const TILT = [0, 0.26, 0.5];

export class Behind {
  /** 0 in your head to 1 behind you. */
  out = 0;
  private aloft = false;
  private far = FAR[0];
  private clear = 99;
  private high = 0;
  private wide = 0;
  /** How far you lean now, right positive, how fast that changes, and what pulls you to the side. */
  bank = 0;
  private rolls = 0;
  private pull = 0;
  private before: { x: number; z: number; yaw: number } | null = null;
  private readonly lag = { x: 0, y: 0, z: 0 };
  /** The last view before you went down, what it looks at now, and how long ago that was. */
  private last: Eyes | null = null;
  private down: { from: Eyes; x: number; y: number; z: number; yaw: number; t: number; clear: number } | null = null;

  /** At once, for a world that starts over. */
  reset(): void {
    this.out = this.wide = this.bank = this.rolls = this.pull = 0;
    this.before = this.last = this.down = null;
    this.aloft = false;
    Object.assign(this.lag, { x: 0, y: 0, z: 0 });
  }

  /** As a plane does: the harder the curve and the faster you are, the steeper. Your eyes start it, and the way you go holds it. */
  private lean(yaw: number, p: Player, dt: number): void {
    const now = { x: p.vx, z: p.vz, yaw };
    const was = this.before ?? now;
    this.before = now;
    if (dt <= 0) return;
    const turned = yaw - was.yaw - Math.PI * 2 * Math.round((yaw - was.yaw) / (Math.PI * 2));
    const speed = Math.hypot(p.vx, p.vz);
    const side = (p.vx - was.x) * Math.cos(yaw) - (p.vz - was.z) * Math.sin(yaw);
    this.pull = toward(this.pull, Math.max(-45, Math.min(45, (side * 0.7 - turned * speed * 0.45) / dt)), 9, dt);
    const flies = p.flying ? 0.3 + 0.7 * Math.max(0, Math.min(1, (speed - 3) / 11)) : 0;
    const want = Math.max(-STEEP, Math.min(STEEP, Math.atan(this.pull / 11) * flies));
    // A spring, so that it rolls in with weight and swings a little past level.
    for (let left = Math.min(dt, 0.1); left > 0; left -= 1 / 120) {
      const t = Math.min(left, 1 / 120);
      this.rolls += ((want - this.bank) * 90 - this.rolls * 14.5) * t;
      this.bank += this.rolls * t;
    }
  }

  /** Your body lies there, or is still falling, and the eyes leave it. `part` is how far between two ticks. */
  fall(eyes: Eyes, doll: Doll, space: Space, part: number, dt: number): Eyes {
    const mid = (k: number): number => [P.hips, P.chest].reduce<number>((n, i) => n + (doll.p0[i * 3 + k] + (doll.p[i * 3 + k] - doll.p0[i * 3 + k]) * part) / 2, 0);
    const [x, y, z] = [mid(0), mid(1), mid(2)];
    const roomy = (yaw: number): number => space.ray(x, y + 0.6, z, Math.sin(yaw) * 0.91, 0.41, Math.cos(yaw) * 0.91, 3.4, false)?.t ?? 3.4;
    // From behind, or from wherever there is more room.
    const yaw = (): number => [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.6, -2.6].map((by) => ({ yaw: eyes.yaw + by, much: roomy(eyes.yaw + by) - Math.abs(by) * 0.35 })).reduce((a, b) => (b.much > a.much ? b : a)).yaw;
    const d = (this.down ??= { from: this.last ?? eyes, x, y, z, yaw: yaw(), t: 0, clear: 99 });
    d.t += dt;
    // It lags, so whoever drops out of the sky drops away from it.
    for (const [axis, to] of [['x', x], ['y', y], ['z', z]] as const) d[axis] = toward(d[axis], to, 7, dt);
    d.yaw += dt * 0.16;
    const [far, up] = [2.5 + d.t * 0.35, 1.15 + d.t * 0.25];
    const k = soft(Math.min(1, d.t / 0.75));
    const to = { x: Math.sin(d.yaw) * far, y: up, z: Math.cos(d.yaw) * far };
    const long = Math.hypot(to.x, to.y, to.z);
    const hit = space.ray(d.x, d.y + 0.15, d.z, to.x / long, to.y / long, to.z / long, long + ROOM, false);
    const free = hit ? Math.max(0.5, hit.t - ROOM) : long;
    d.clear = free < d.clear ? free : toward(d.clear, free, 4, dt);
    const share = Math.min(1, d.clear / long);
    const { from } = d;
    const mix = (a: number, b: number): number => a + (b - a) * k;
    const at = { x: mix(from.x, d.x + to.x * share), y: mix(from.y, d.y + 0.15 + to.y * share), z: mix(from.z, d.z + to.z * share) };
    const [lx, ly, lz] = [x - at.x, y - at.y, z - at.z];
    const look = Math.atan2(-lx, -lz);
    const turn = look - from.yaw - Math.PI * 2 * Math.round((look - from.yaw) / (Math.PI * 2));
    // Right at the start it looks where you looked, since what it should look at is itself.
    return { ...at, yaw: from.yaw + turn * k, pitch: mix(from.pitch, Math.atan2(ly, Math.hypot(lx, lz))), roll: from.roll * (1 - k), wide: (from.wide ?? 0) * (1 - k) };
  }

  /** Takes the view from your eyes, and gives back the one to draw. `feet` is where you are in this frame. */
  look(...args: Parameters<Behind['behind']>): Eyes {
    this.down = null;
    return (this.last = this.behind(...args));
  }

  private behind(eyes: Eyes, feet: { x: number; y: number; z: number }, p: Player, space: Space, level: number, rush: number, dt: number): Eyes {
    // Whoever falls out of the sky sees all of it.
    this.aloft = p.flying || (this.aloft && !p.grounded && !p.climb);
    const want = this.aloft && FAR[level] > 0 ? 1 : 0;
    this.out = Math.max(0, Math.min(1, this.out + Math.sign(want - this.out) * Math.min(Math.abs(want - this.out), dt / (want ? 0.42 : 0.34))));
    this.lean(eyes.yaw, p, dt);
    const speed = Math.hypot(p.vx, p.vy, p.vz);
    const quick = this.aloft ? Math.max(0, Math.min(1, (speed - 15) / 17)) : 0;
    // What upgrades add to the top speed has to be seen too.
    const more = this.aloft ? Math.max(0, Math.min(1, (speed - PLAIN_TOP) / PLAIN_TOP)) : 0;
    const lies = this.aloft ? Math.max(0, Math.min(1, (speed - 5) / 10)) : 0;
    const tilt = -this.bank * TILT[rush];
    this.wide = toward(this.wide, quick * [0, 11, 22][rush] + more * [0, 7, 12][rush], 4, dt);
    const view = { ...eyes, wide: this.wide, roll: eyes.roll + tilt };
    if (this.out === 0) {
      this.clear = 99;
      return view;
    }
    const k = soft(this.out);
    // You get ahead of it when you speed up, and it swings out in a curve.
    for (const [axis, v] of [['x', p.vx], ['y', p.vy], ['z', p.vz]] as const) this.lag[axis] = toward(this.lag[axis], this.aloft ? v * 0.034 : 0, 3.2, dt);
    this.high = toward(this.high, lies * ABOVE, 3, dt);
    const over = OVER + this.high;
    this.far = toward(this.far, Math.max(1, FAR[level]) * (1 + quick * 0.22 + more * 0.16), 3, dt);
    const [s, c, flat, rise] = [Math.sin(eyes.yaw), Math.cos(eyes.yaw), Math.cos(eyes.pitch), Math.sin(eyes.pitch)];
    const from = { x: feet.x, y: feet.y + 1.25, z: feet.z };
    const to = {
      x: s * flat * this.far + c * SIDE + s * rise * over - this.lag.x,
      y: -rise * this.far + flat * over - this.lag.y,
      z: c * flat * this.far - s * SIDE + c * rise * over - this.lag.z,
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
    return { ...view, ...at, roll: eyes.roll * (1 - k) + tilt, body: { ...feet, shown: away > 0.6, bank: this.bank } };
  }
}
