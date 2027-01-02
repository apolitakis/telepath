import type { Air } from './flight.ts';
import type { Grown } from './growth.ts';
import { BUTTON, type InputFrame } from './input.ts';
import { atan2, clamp, cos, length, length3, sin } from './math.ts';
import { movePlayer, newPlayer, PLAIN, type Player } from './player.ts';
import { COUNT, gateNow, lineUp, newRun, onWay, stepRun, type Run, type Trial } from './race.ts';
import type { Space } from './solid.ts';

/**
 * Somebody who flies a course by themselves: with the rules you fly by, and no quicker than a hand turns. What they fly
 * is the line of light you see in a race, and how long it takes them is what the medals are measured by.
 */

/** How fast the eyes turn, in radians a second. */
const TURN = 2.6;
/** Ticks between two places that are kept. */
export const KEEP = 6;
/** Where somebody was during a run: x, y, z, yaw and pitch, every KEEP ticks of the clock. */
export type Track = number[];
export const WIDE = 5;

export interface Pilot { run: Run; p: Player; track: Track; over: boolean }
export function newPilot(trial: Trial): Pilot {
  const p = newPlayer(trial.start.x, trial.start.y, trial.start.z, trial.start.yaw);
  lineUp(p, trial);
  return { run: { ...newRun(trial), t: COUNT * 3 - 1 }, p, track: [], over: false };
}

const wrap = (a: number): number => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

/** What their hands do now. */
export function steer(space: Space, { run, p }: Pick<Pilot, 'run' | 'p'>): InputFrame {
  const input = fly(space, { run, p });
  // Off a roof again: jump, and once more in the air.
  return p.flying ? input : { ...input, buttons: (input.buttons & ~BUTTON.crouch) | (run.t % 8 < 2 && (p.grounded || p.vy < 5.5) ? BUTTON.jump : 0) };
}
function fly(space: Space, { run, p }: Pick<Pilot, 'run' | 'p'>): InputFrame {
  const { gates } = run.trial;
  const g = gateNow(run, run.at);
  const next = gates[run.at + 1];
  const [ex, ey, ez] = [p.x, p.y + 0.9, p.z];
  const far = length3(g.x - ex, g.y - ey, g.z - ez);
  const speed = length3(p.vx, p.vy, p.vz);
  if (g.land) {
    // Over it, and then down.
    const flat = length(g.x - p.x, g.z - p.z);
    const over = flat < 1.6;
    const high = p.y - g.y;
    const under = p.y - space.floor(p.x, p.y + 0.1, p.z, p.r);
    const rise = atan2(g.y + Math.min(9, 1.2 + flat * 0.4) - p.y, Math.max(0.5, flat));
    const wall = space.ray(ex, ey, ez, -sin(p.yaw), 0, -cos(p.yaw), Math.min(flat - 2, 4 + speed * 0.7));
    const aim = wall ? 1.2 : under < 3 && flat > 5 ? Math.max(rise, 0.3) : rise;
    const slow = flat < clamp(speed * 0.55, 2, 22);
    return { moveX: 0, moveY: over ? 0 : slow ? clamp(flat * 9, 30, 90) : 127, yaw: turnTo(p.yaw, atan2(-(g.x - p.x), -(g.z - p.z)), over ? 0 : TURN), pitch: turnTo(p.pitch, over ? 0 : aim, TURN), buttons: over && high > 0.01 ? BUTTON.crouch : !slow && far > 40 && p.lift > 0.2 ? BUTTON.sprint : 0 };
  }
  // Toward the gate, and close to it already a little toward the one after. What the body still drifts is taken off.
  const near = next && !g.flees ? clamp(1 - far / (speed * 0.9 + 6), 0, 1) * 0.55 : 0;
  let [tx, ty, tz] = [g.x, g.y, g.z];
  if (g.flees) {
    // After it along its own way, a little ahead of where one is, and straight at it once it's close.
    const way = { ...g };
    let [best, at] = [Infinity, 0];
    const gone = run.along + g.flees.ahead + (run.clock - run.since) * g.flees.speed;
    for (let back = 0; back < 160; back += 4) {
      onWay(run.trial.way!, Math.max(0, gone - back), way);
      const d = length3(way.x - ex, way.y - ey, way.z - ez);
      if (d < best) [best, at] = [d, back];
    }
    onWay(run.trial.way!, Math.max(0, gone - Math.max(-6, at - 26)), way);
    [tx, ty, tz] = [way.x, way.y, way.z];
  }
  if (next && near > 0) {
    const l = Math.max(1, length3(next.x - g.x, next.y - g.y, next.z - g.z));
    const reach = g.r * 0.9 + 14 * near;
    [tx, ty, tz] = [tx + ((next.x - g.x) / l) * reach * near, ty + ((next.y - g.y) / l) * reach * near, tz + ((next.z - g.z) / l) * reach * near];
  }
  let [dx, dy, dz] = [tx - ex, ty - ey, tz - ez];
  const l = Math.max(0.1, length3(dx, dy, dz));
  [dx, dy, dz] = [dx / l, dy / l, dz / l];
  // Against the drift.
  [dx, dy, dz] = [dx * 1.9 - (p.vx / Math.max(8, speed)) * 0.9, dy * 1.9 - (p.vy / Math.max(8, speed)) * 0.9, dz * 1.9 - (p.vz / Math.max(8, speed)) * 0.9];
  const [s, c] = [-sin(p.yaw), -cos(p.yaw)];
  const wantYaw = atan2(-dx, -dz);
  const off = Math.abs(wrap(wantYaw - p.yaw));
  // Something ahead: over it, or around it if that is shorter.
  let [yaw, pitch] = [wantYaw, clamp(atan2(dy, Math.max(0.05, length(dx, dz))), -1.45, 1.45)];
  const ahead = space.ray(ex, ey, ez, p.vx / Math.max(1, speed), p.vy / Math.max(1, speed), p.vz / Math.max(1, speed), Math.min(l, speed * 0.8));
  if (ahead) {
    if (Math.abs(ahead.ny) > 0.5) pitch = ahead.ny > 0 ? Math.max(pitch, 0.3) : Math.min(pitch, -0.3);
    else if (space.floor(ex + p.vx / Math.max(1, speed) * (ahead.t + 1), 1e4, ez + p.vz / Math.max(1, speed) * (ahead.t + 1), p.r) < ey + 24) pitch = 1.2;
    else yaw += (ahead.nx * c - ahead.nz * s > 0 ? -1 : 1) * 0.5;
  }
  // No way down through a roof.
  if (!ahead && far > 12 && dy < 0 && p.y - space.floor(p.x, p.y + 0.1, p.z, p.r) < 2.5) pitch = Math.max(pitch, 0.08);
  // Where this way goes by the gate: no boost for a narrow one that it would miss.
  const until = Math.max(0, (p.vx * (g.x - ex) + p.vy * (g.y - ey) + p.vz * (g.z - ez)) / Math.max(1, speed * speed));
  const misses = !g.flees && g.r < 5 && far < speed * 1.1 && length3(ex + p.vx * until - g.x, ey + p.vy * until - g.y, ez + p.vz * until - g.z) > g.r * 1.3;
  const boosts = p.lift > 0.12 && off < 0.5 && !misses && (l > 9 || run.at === gates.length - 1);
  return { moveX: 0, moveY: off > 1.5 ? 40 : 127, yaw: turnTo(p.yaw, yaw, TURN), pitch: turnTo(p.pitch, pitch, TURN), buttons: boosts ? BUTTON.sprint : 0 };
}
function turnTo(from: number, to: number, rate: number): number {
  return from + clamp(wrap(to - from), -rate / 60, rate / 60);
}

/** Flies on for so many ticks, as strong as `grown` says. Ends at the last gate, or when time is long up. */
export function pilot(space: Space, air: Air, q: Pilot, ticks: number, grown: Grown = PLAIN.grown): void {
  const { run, p } = q;
  for (let i = 0; i < ticks && !q.over; i++) {
    const from = { x: p.x, y: p.y, z: p.z };
    const input = run.phase === 'go' ? steer(space, q) : { moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, buttons: 0 };
    if (run.phase === 'go') {
      if ((run.t - 1) % KEEP === 0) q.track.push(p.x, p.y, p.z, p.yaw, p.pitch);
      movePlayer(space, p, input, { ...PLAIN, grown }, () => {}, air);
    }
    stepRun(run, p, from, 1, () => {});
    if (run.phase === 'done' || run.phase === 'lost') q.over = true;
  }
}

/** Where a track was at a time, in seconds. */
export function trackAt(track: Track, seconds: number, out: { x: number; y: number; z: number; yaw: number; pitch: number }): boolean {
  const many = track.length / WIDE;
  const at = (seconds * 60) / KEEP;
  const i = Math.min(Math.floor(at), many - 2);
  if (i < 0 || at > many + 1) return false;
  const k = Math.min(1, at - i);
  const v = (n: number): number => track[i * WIDE + n] + (n > 2 ? wrap(track[(i + 1) * WIDE + n] - track[i * WIDE + n]) : track[(i + 1) * WIDE + n] - track[i * WIDE + n]) * k;
  Object.assign(out, { x: v(0), y: v(1), z: v(2), yaw: v(3), pitch: v(4) });
  return true;
}
