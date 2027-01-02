import type { IslandTile } from './index.ts';
import { ENTRANCES } from './subway.ts';
import { near, type Stretch } from './streets.ts';

/** The plates on New York's poles: the names of the two streets of a corner, and which way a one-way street goes. */
export interface Sign {
  /** The middle of the plate. */
  x: number; y: number; z: number;
  /** The way along the plate, as a unit on the ground. */
  ux: number; uz: number;
  kind: 'street' | 'oneway' | 'station';
  /** The name on it, and for `oneway` nothing. */
  text: string;
  long: number; high: number;
  /** For `oneway`: 1 when traffic goes the way of `ux`, and -1 against it. */
  way?: 1 | -1;
}

/** How far from the middle of the pole a plate begins. */
const OFF = 0.17;

/** How far a place is from a piece of street. */
function far(s: Stretch, x: number, z: number): { far: number; x: number; z: number } {
  const [dx, dz] = [s.x1 - s.x0, s.z1 - s.z0], t = Math.max(0, Math.min(1, ((x - s.x0) * dx + (z - s.z0) * dz) / (dx * dx + dz * dz || 1)));
  const [px, pz] = [s.x0 + dx * t, s.z0 + dz * t];
  return { far: Math.hypot(x - px, z - pz), x: px, z: pz };
}

/** The two streets that meet where a pole stands. One, or none, where there is no such corner. */
function cornerOf(x: number, z: number): Stretch[] {
  const found = [...near(x, z, 30)].filter((s) => !s.path).map((s) => ({ s, off: far(s, x, z).far - s.wide / 2 })).filter((f) => f.off < 14).toSorted((a, b) => a.off - b.off);
  if (!found.length) return [];
  const first = found[0].s, angle = (s: Stretch): number => Math.atan2(s.z1 - s.z0, s.x1 - s.x0);
  const other = found.find(({ s }) => s.name !== first.name && Math.abs(Math.sin(angle(s) - angle(first))) > 0.5);
  return other ? [first, other.s] : [first];
}

/** A plate that sticks out from a pole along a street, away from where the other street is. */
function flag(x: number, y: number, z: number, own: Stretch, other: Stretch | undefined, long: number, high: number): Pick<Sign, 'x' | 'y' | 'z' | 'ux' | 'uz' | 'long' | 'high'> {
  const l = Math.hypot(own.x1 - own.x0, own.z1 - own.z0) || 1;
  let [ux, uz] = [(own.x1 - own.x0) / l, (own.z1 - own.z0) / l];
  if (other) {
    const p = far(other, x, z);
    if ((p.x - x) * ux + (p.z - z) * uz > 0) [ux, uz] = [-ux, -uz];
  }
  return { x: x + ux * (OFF + long / 2), y, z: z + uz * (OFF + long / 2), ux, uz, long, high };
}

/** The station's name on the board over the way in, as art/props/nysubway.py hangs it. */
function nameOver(x: number, z: number, turn: number): Sign {
  const t = (turn * Math.PI) / 180, name = ENTRANCES.find((e) => e[0] === x && e[1] === z)?.[3] ?? 'Subway';
  return { x: x + Math.sin(t) * 1.59, y: 2.32, z: z + Math.cos(t) * 1.59, ux: Math.cos(t), uz: -Math.sin(t), kind: 'station', text: name, long: 1.76, high: 0.27 };
}

/** Every plate of a tile. */
export function signsOf(t: IslandTile): Sign[] {
  const out: Sign[] = [];
  for (const { file, at: [x, , z], turn } of t.props) {
    if (file === 'nysubway') out.push(nameOver(x, z, turn));
    if (file !== 'nysignal' && file !== 'nysignalr') continue;
    const streets = cornerOf(x, z);
    streets.forEach((s, k) => {
      const other = streets[1 - k];
      const long = Math.min(1.7, Math.max(0.65, 0.26 + s.name.length * 0.095));
      out.push({ ...flag(x, 5.1 + k * 0.28, z, s, other, long, 0.24), kind: 'street', text: s.name });
      if (!s.way) return;
      const plate = flag(x, 4.46 + k * 0.3, z, s, other, 0.84, 0.28);
      const l = Math.hypot(s.x1 - s.x0, s.z1 - s.z0) || 1, ahead = (((s.x1 - s.x0) * plate.ux + (s.z1 - s.z0) * plate.uz) / l) * (s.way === 1 ? 1 : -1);
      out.push({ ...plate, kind: 'oneway', text: '', way: ahead > 0 ? 1 : -1 });
    });
  }
  return out;
}
