import { seenFrom, type Ears, type Spot } from './space.ts';

/** How far it is to the first wall in a direction, or null when there is none within `far` meters. */
export type Feeler = (x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number) => number | null;

/** One wall that throws a bang back. */
export interface Echo {
  /** Seconds after the bang itself. */
  late: number;
  loud: number;
  /** Where it comes from, seen from the ears. */
  from: Spot;
  /** How far the sound has gone, in meters. */
  path: number;
}

/** What a place does to a loud noise. */
export interface Around {
  /** 0 under the open sky, 1 under a roof. */
  roof: number;
  /** 0 with nothing around, and closer to 1 the closer the walls stand. */
  street: number;
  echoes: Echo[];
}

export const OPEN: Around = { roof: 0, street: 0.6, echoes: [] };
const SOUND = 343;
const FAR = 90;
const WAYS = 16;
/** Two echoes closer together than this are one for an ear. */
const APART = 0.03;

/** Listens to the walls that really stand there: sixteen feelers around, five up. The same alley answers the same way every time, and the plaza another. */
export function around(feel: Feeler, at: Spot, ears: Ears): Around {
  let covered = 0;
  for (const [dx, dz] of [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) {
    const l = Math.hypot(dx, 1, dz);
    if (feel(at.x, at.y, at.z, dx / l, 1 / l, dz / l, 14) !== null) covered += 0.2;
  }
  const roof = covered > 0.5 ? covered : 0;
  const direct = Math.hypot(at.x - ears.x, at.y - ears.y, at.z - ears.z);
  let walls = 0;
  const all: Echo[] = [];
  for (let k = 0; k < WAYS; k++) {
    const a = (k / WAYS) * Math.PI * 2;
    // A little upward, over heads, cars and stalls.
    const [dx, dy, dz] = [Math.sin(a) * 0.985, 0.17, Math.cos(a) * 0.985];
    const t = feel(at.x, at.y, at.z, dx, dy, dz, FAR);
    if (t === null) continue;
    // Walls far away leave the air between them empty.
    walls += 25 / (25 + t) / WAYS;
    const [x, y, z] = [at.x + dx * t, at.y + dy * t, at.z + dz * t];
    const path = t + Math.hypot(x - ears.x, y - ears.y, z - ears.z);
    const late = (path - direct) / SOUND;
    // Closer than that it melts into the shot, and the roar of the place stands for it.
    if (late > 0.035) all.push({ late, loud: 9 / (9 + path), from: seenFrom(ears, x, y, z), path });
  }
  all.sort((a, b) => b.loud - a.loud);
  const echoes: Echo[] = [];
  for (const e of all) if (echoes.every((o) => Math.abs(o.late - e.late) > APART)) echoes.push(e);
  return { roof, street: walls, echoes: echoes.slice(0, 6) };
}
