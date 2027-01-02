import type { Space } from '../sim/solid.ts';
import { PART as P, type Doll } from '../sim/doll.ts';
import { PLAIN_TOP } from '../sim/flight.ts';
import type { Player } from '../sim/player.ts';
import type { Eyes } from '../render/view.ts';
import type { Off } from './aim.ts';

/** The camera that leaves your head when you take off, and comes back when you stand again, unless you want it over your shoulder all the time. */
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

/** On foot, for each level of the setting: how far back, how far to the side and over your eyes. The first one never leaves your head. */
const OVER_SHOULDER = [[0, 0, 0], [2.3, 0.56, 0.1], [3.7, 0.66, 0.24]] as const;
/** With a gun up it comes closer, as a share of all that. */
const CLOSER = 0.6;
/** What the camera needs around it here. Rooms are smaller than the sky. */
const SNUG = 0.2;
/** Pipes, meters and ducts hang on walls, and the rules know nothing of them. So beside you it stays this far from one. */
const HUNG = 0.6;
const ABOVE_HEAD = 0.42;
/** With less room than this behind and beside you it gives up, and with this much it tries again. */
const TIGHT = 0.34;
const ROOMY = 0.75;

/** What the view on foot needs to know. */
export interface OnFoot {
  /** The setting. */
  level: number;
  /** 0 to 1: a gun is up, or both hands are at something that needs aiming. */
  aims: number;
  /** You look out of somebody else, or stand between shelves of guns: both are for your own eyes. */
  own: boolean;
}
const NEVER: OnFoot = { level: 0, aims: 0, own: false };

export class Behind {
  /** 0 in your head to 1 behind you. */
  out = 0;
  /** Where the camera is, seen from your eyes, or nothing while it is in them. */
  off: Off | null = null;
  aloft = false;
  /** 1 while the view is the one for the air, 0 for the one over the shoulder. */
  private air = 1;
  /** The shoulder it looks over, 1 right to -1 left, which one it wants, and for how long the other has been free again. */
  private side = 1;
  private wants = 1;
  private free = 0;
  private gap = 99;
  private tight = false;
  private aims = 0;
  private step = 0;
  private trail = { x: 0, z: 0 };
  private height = NaN;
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
    this.before = this.last = this.down = this.off = null;
    this.aloft = this.tight = false;
    [this.side, this.wants, this.free, this.gap, this.aims, this.step, this.height] = [1, 1, 0, 99, 0, 0, NaN];
    Object.assign(this.trail, { x: 0, z: 0 });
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

  /** Takes the view from your eyes, and gives back the one to draw. `feet` is where you are in this frame, and how high over that your eyes are. */
  look(...args: Parameters<Behind['behind']>): Eyes {
    this.down = null;
    const view = this.behind(...args);
    const [eyes, feet] = args;
    this.off = null;
    if (view.body) {
      const [x, y, z] = [view.x - feet.x, view.y - feet.y - (feet.tall ?? 1.62), view.z - feet.z];
      const [s, c, flat, rise] = [Math.sin(eyes.yaw), Math.cos(eyes.yaw), Math.cos(eyes.pitch), Math.sin(eyes.pitch)];
      this.off = { right: x * c - z * s, up: (x * s + z * c) * rise + y * flat, back: (x * s + z * c) * flat - y * rise };
    }
    return (this.last = view);
  }

  /** Over the shoulder: from your head to the side first, and then back, so that a wall behind you pushes it in beside you and not into you. */
  private shoulder(eyes: Eyes, feet: { x: number; y: number; z: number; tall?: number }, p: Player, space: Space, { level, aims }: OnFoot, dt: number): { x: number; y: number; z: number } {
    const [back, aside, over] = OVER_SHOULDER[Math.max(1, level)];
    this.aims = toward(this.aims, aims, 9, dt);
    const near = 1 - (1 - CLOSER) * this.aims;
    const [s, c, flat, rise] = [Math.sin(eyes.yaw), Math.cos(eyes.yaw), Math.cos(eyes.pitch), Math.sin(eyes.pitch)];
    // Stairs and curbs are steps for feet and not for a camera, and after a jump it comes late.
    const high = feet.y + (feet.tall ?? 1.62);
    this.height = Number.isNaN(this.height) ? high : Math.max(high - 0.6, Math.min(high + 0.6, toward(this.height, high, 15, dt)));
    for (const [axis, v] of [['x', p.vx], ['z', p.vz]] as const) this.trail[axis] = toward(this.trail[axis], Math.max(-0.5, Math.min(0.5, v * 0.045)), 6, dt);
    const head = { x: feet.x, y: this.height, z: feet.z };
    const wide = aside * (1 - 0.22 * this.aims);
    const gap = (side: number): number => {
      const hit = space.ray(head.x, head.y, head.z, c * side, 0, -s * side, wide + HUNG, false);
      return hit ? Math.max(0, hit.t - HUNG) : wide;
    };
    // Along a wall it changes shoulders, and goes back once there has been room for a while.
    const [right, left] = [gap(1), gap(-1)];
    if (this.wants > 0 && right < wide * 0.6 && left > right + 0.15) this.wants = -1;
    this.free = this.wants < 0 && right >= wide * 0.95 ? this.free + dt : 0;
    if (this.free > 0.7 || (this.wants < 0 && left < wide * 0.6 && right > left + 0.15)) this.wants = 1;
    this.side = toward(this.side, this.wants, 7, dt);
    const most = this.side > 0 ? right : left;
    const out = Math.max(-left, Math.min(right, this.side * wide));
    this.step = Math.abs(out) < Math.abs(this.step) ? out : toward(this.step, out, 10, dt);
    // Straight behind you your own head would be in the way, so there it looks over it.
    const rises = over + ABOVE_HEAD * Math.max(0, 1 - Math.abs(this.step) / (wide * 0.7));
    const top = space.ray(head.x, head.y, head.z, 0, 1, 0, rises + SNUG, false);
    const lift = top ? Math.max(0, top.t - SNUG) : rises;
    const from = { x: head.x + c * this.step, y: head.y + lift, z: head.z - s * this.step };
    // Back along the way you look. Four more lines around it keep the corners of the picture out of the wall.
    const to = { x: s * flat * back * near - this.trail.x, y: -rise * back * near, z: c * flat * back * near - this.trail.z };
    const long = Math.hypot(to.x, to.y, to.z);
    const [dx, dy, dz] = [to.x / long, to.y / long, to.z / long];
    let free = long;
    for (const [side, up] of [[0, 0], [SNUG * 0.8, 0], [-SNUG * 0.8, 0], [0, SNUG * 0.8], [0, -SNUG * 0.8]]) {
      const hit = space.ray(from.x + c * side + s * rise * up, from.y + flat * up, from.z - s * side + c * rise * up, dx, dy, dz, long + SNUG, false);
      if (hit) free = Math.min(free, Math.max(0.02, hit.t - SNUG));
    }
    this.gap = free < this.gap ? free : toward(this.gap, free, 5, dt);
    const room = free + most;
    this.tight = this.tight ? room < ROOMY : room < TIGHT;
    const k = Math.min(long, this.gap);
    return { x: from.x + dx * k, y: from.y + dy * k, z: from.z + dz * k };
  }

  private behind(eyes: Eyes, feet: { x: number; y: number; z: number; tall?: number }, p: Player, space: Space, level: number, rush: number, dt: number, foot = NEVER): Eyes {
    // Whoever falls out of the sky sees all of it.
    this.aloft = p.flying || (this.aloft && !p.grounded && !p.climb);
    const walks = foot.level > 0;
    const want = foot.own ? 0 : this.aloft ? (FAR[level] > 0 ? 1 : 0) : walks && !this.tight ? 1 : 0;
    // From your head it goes straight to the right one of the two.
    this.air = !walks ? 1 : this.out === 0 ? (this.aloft ? 1 : 0) : Math.max(0, Math.min(1, this.air + (this.aloft ? dt : -dt) / 0.5));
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
      this.clear = this.gap = 99;
      this.height = NaN;
      // It has to look whether there is room again.
      if (walks && this.tight) this.shoulder(eyes, feet, p, space, foot, dt);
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
    const goal = { x: from.x + to.x * part, y: from.y + to.y * part, z: from.z + to.z * part };
    if (this.air < 1) {
      const near = this.shoulder(eyes, feet, p, space, foot, dt);
      const a = soft(this.air);
      for (const axis of ['x', 'y', 'z'] as const) goal[axis] = near[axis] + (goal[axis] - near[axis]) * a;
    }
    const at = { x: mix(eyes.x, goal.x), y: mix(eyes.y, goal.y), z: mix(eyes.z, goal.z) };
    // Inside your own head there is nothing to see. Beside it there is.
    const away = this.air < 1 ? Math.hypot(at.x - feet.x, Math.max(0, at.y - feet.y - (feet.tall ?? 1.62) - 0.05), at.z - feet.z) + 0.24 : Math.hypot(at.x - from.x, at.y - from.y - 0.35, at.z - from.z);
    return { ...view, ...at, roll: eyes.roll * (1 - k) + tilt, body: { ...feet, shown: away > 0.6, bank: this.bank } };
  }
}
