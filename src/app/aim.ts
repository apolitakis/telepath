import { headOf } from '../sim/people.ts';
import { eyesOf, type World } from '../sim/world.ts';

/*
 * From behind your shoulder the middle of the screen and your eyes look along two lines. The rules only know eyes, so they
 * are turned until both lines meet in whatever is under the crosshair.
 */

/** Where the camera is, seen from your eyes: right, up and back in the camera's own turn, in meters. */
export interface Off { right: number; up: number; back: number }
export interface Aim {
  yaw: number;
  pitch: number;
  /** How far from your eyes the two lines meet, and whether something else is in the way before that. */
  far: number;
  blocked: boolean;
}

/** As far as it looks for something to meet in. */
const FAR = 260;
/** Nearer than this to your eyes nothing counts, or a wall at your shoulder would turn you around. */
const NEAR = 1.1;
/** Half as wide as a body. */
const WIDE = 0.34;

/** Turns `yaw` and `pitch`, where the camera looks, into where your eyes have to look. `help` is how far off somebody may be and still be meant. */
export function aimed(w: World, off: Off, yaw: number, pitch: number, help = 0): Aim {
  const [ex, ey, ez] = eyesOf(w);
  const [s, c, flat, rise] = [Math.sin(yaw), Math.cos(yaw), Math.cos(pitch), Math.sin(pitch)];
  const [dx, dy, dz] = [-s * flat, rise, -c * flat];
  const cam = [
    ex + off.right * c + off.up * s * rise - off.back * dx,
    ey + off.up * flat - off.back * dy,
    ez - off.right * s + off.up * c * rise - off.back * dz,
  ] as const;
  // Whatever stands between the camera and you isn't meant.
  const past = Math.max(0, off.back + NEAR);
  const [x, y, z] = [cam[0] + dx * past, cam[1] + dy * past, cam[2] + dz * past];
  const wall = w.space.ray(x, y, z, dx, dy, dz, FAR)?.t ?? FAR;
  let far = wall;
  let least = Infinity;
  const meant = (px: number, low: number, high: number, pz: number, wide: number): void => {
    // The height at which the line passes them, and how far beside them it does.
    const level = Math.max(1e-6, dx * dx + dz * dz);
    let t = ((px - x) * dx + (pz - z) * dz) / level;
    const at = Math.max(low, Math.min(high, y + dy * t));
    t = (px - x) * dx + (at - y) * dy + (pz - z) * dz;
    if (t < 0 || t > wall + 0.5) return;
    const beside = Math.hypot(x + dx * t - px, y + dy * t - at, z + dz * t - pz);
    const angle = Math.max(0, beside - wide) / (t + NEAR);
    // Straight ahead goes before nearly, and near before far.
    if (angle > help || angle > least || (angle === least && t > far)) return;
    least = angle;
    far = t;
  };
  for (const p of w.people) if (!p.gone && !p.ridden) {
    if (p.kind.flies) meant(p.x, p.y, p.y + 0.2, p.z, WIDE);
    else if (p.limp) meant(p.limp.doll.p[0], p.limp.doll.p[1] - 0.1, p.limp.doll.p[1] + 0.1, p.limp.doll.p[2], WIDE);
    else meant(p.x, p.down ? p.y : p.y + 0.1, p.down ? p.y + 0.3 : headOf(p), p.z, WIDE);
  }
  for (const v of w.alarm.vehicles) if (v.phase !== 'wreck') meant(v.x, v.y, v.y + 1.6, v.z, 1.1);
  for (const n of w.meeting.near) meant(n.x, n.y - 0.05, n.y + 0.05, n.z, 0.2);
  if (w.prize && w.prize.by < 0) meant(w.prize.x, w.prize.y - 0.05, w.prize.y + 0.05, w.prize.z, 0.2);
  const [tx, ty, tz] = [x + dx * far - ex, y + dy * far - ey, z + dz * far - ez];
  const long = Math.hypot(tx, ty, tz);
  const hit = w.space.ray(ex, ey, ez, tx / long, ty / long, tz / long, long);
  const turn = Math.atan2(-tx, -tz) - yaw;
  return {
    yaw: yaw + turn - Math.PI * 2 * Math.round(turn / (Math.PI * 2)), pitch: Math.atan2(ty, Math.hypot(tx, tz)),
    far: long, blocked: hit !== null && hit.t < long - 0.6,
  };
}
