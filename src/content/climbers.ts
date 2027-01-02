import { TOWERS } from './district-city.ts';
import { DISTRICT } from './district.ts';
import { builtOf, HALF, mile, type Rect, type Side } from './mile/plan.ts';
import { mileSigns } from './mile/signs.ts';
import { dice } from './mile/tower.ts';
import type { Tower } from './night.ts';
import { RIDING } from './rail.ts';
import { box, type Box } from './shape.ts';
import { ON_A_WALL, type Hoists, type Riding, type Seat } from '../sim/riders.ts';

/**
 * What goes up and down the walls of towers: cradles on ropes with two people who wash windows, and glass elevators with a light in them. Where one is
 * follows from the time alone, as with everything else that moves in the city. All of them hang on a flat wall toward a street with nothing in the way.
 */
export type ClimberKind = 'cradle' | 'glasslift';
export interface Climber {
  kind: ClimberKind;
  x: number; z: number;
  /** Radians: which way is out from the wall, as somebody looks who stands with their back to it. */
  turn: number;
  /** How high its floor is at the lowest and the highest, and where what it hangs on ends. */
  y0: number; y1: number; top: number;
  seed: number;
}
/** Half as wide, and how far it goes toward the wall and away from it, and how high it is. */
export const CLIMBER: Readonly<Record<ClimberKind, { half: number; back: number; front: number; high: number }>> = {
  cradle: { half: 3.1, back: 0.40, front: 0.42, high: 1.08 },
  glasslift: { half: 1.25, back: 0.85, front: 0.95, high: 2.75 },
};
/** Meters between it and the wall, or the glass of the wall at least. */
const GAP: Readonly<Record<ClimberKind, number>> = { cradle: 0.30, glasslift: 0.42 };
export const STOREY = 3.6;
/** Seconds between two starts of a cradle and of an elevator, and how fast each goes. */
const EVERY = { cradle: 46, glasslift: 32 } as const, CREEP = 15, FAST = 5.5;

const OUT = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
let known: readonly Climber[] | null = null;
export function climbers(): readonly Climber[] {
  if (known) return known;
  const out: Climber[] = [], signs = mileSigns();
  const { houses } = mile(), boxes = DISTRICT.filter((b) => b.y1 > 8);
  // The towers over the crossing stand on their own. A side of theirs is free if no other house is near it.
  const hulls: Rect[] = [...houses.map(({ x0, z0, x1, z1 }): Rect => [x0, z0, x1, z1]), ...TOWERS.map(({ x, z, w, d }): Rect => [x - w / 2, z - d / 2, x + w / 2, z + d / 2])];
  const alone = TOWERS.filter((t) => !t.bare && Math.max(Math.abs(t.x), Math.abs(t.z)) < HALF).map((t) => {
    const at: Rect = [t.x - t.w / 2, t.z - t.d / 2, t.x + t.w / 2, t.z + t.d / 2];
    const sides = OUT.map(([nx, nz]): Side => {
      const r = [at[0] + (nx < 0 ? -7 : 1), at[1] + (nz < 0 ? -7 : 1), at[2] + (nx > 0 ? 7 : -1), at[3] + (nz > 0 ? 7 : -1)];
      return hulls.some((o) => !o.every((v, i) => v === at[i]) && o[0] < r[2] && o[2] > r[0] && o[1] < r[3] && o[3] > r[1]) ? 'alley' : 'street';
    });
    return { x0: at[0], z0: at[1], x1: at[2], z1: at[3], top: Math.max(0, t.y ?? 0), sides, tower: t, things: [], bare: false };
  });
  for (const h of [...alone, ...houses]) {
    if (!h.tower) continue;
    const t: Tower = h.tower;
    const { solids } = builtOf(t), rnd = dice(t.seed * 733 + 5), roof = (t.y ?? 0) + t.h;
    let many = 0;
    OUT.forEach(([nx, nz], side) => {
      const luck = rnd(), where = rnd(), pick = rnd(), long = nx ? t.d : t.w, lone = 'bare' in h;
      if (h.sides[side] !== 'street' || many > 1 || (luck > 0.85 && !lone)) return;
      // At one place along the wall, or else at another.
      for (const part of [(where - 0.5) * 0.45, (where - 0.5) * 0.45 + (where < 0.5 ? 0.3 : -0.3), 0]) if (put(part * long)) return void many++;
      function put(a: number): boolean {
        // How far out the wall is at a height, or nothing if it isn't flat there.
        const wall = (y: number, half: number): number => {
          const at = [-half, 0, half].map((k) => {
            let o = 0;
            for (const [x0, y0, z0, x1, y1, z1, plan] of solids) {
              if (y1 < y || y0 > y + 3.4) continue;
              const [lo, hi, far] = nx ? [z0, z1, nx > 0 ? x1 : -x0] : [x0, x1, nz > 0 ? z1 : -z0];
              if (a + k > lo && a + k < hi && far > o) o = plan ? 1e3 : far;
            }
            return o;
          });
          return at[1] < 900 && at[1] > 2 && Math.max(...at) - Math.min(...at) < 0.05 ? at[1] : 0;
        };
        const kind: ClimberKind = roof - h.top > 46 && pick < 0.42 ? 'glasslift' : 'cradle', { half, back } = CLIMBER[kind];
        if (half + 0.5 > long * 0.45) return false;
        const o = wall(roof - 6, half + 0.4);
        if (!o) return false;
        let y = roof - 6;
        while (y > 9 && Math.abs(wall(y - 1, half + 0.4) - o) < 0.05) y -= 1;
        // Down to the roof of what the tower stands on, or to well above the heads in the street.
        const [low, edge] = [h.top, nx ? (nx > 0 ? h.x1 - t.x : t.x - h.x0) : nz > 0 ? h.z1 - t.z : t.z - h.z0], stands = edge > o + back + 1.4;
        const y0 = Math.max(y > 9 ? y + 1.3 : 9, stands && kind === 'glasslift' ? low + 0.12 : low + 1.6), floors = Math.min(kind === 'cradle' ? 99 : 38, Math.floor((roof - 4.6 - y0) / STOREY));
        if (floors * STOREY < 28) return false;
        const off = o + GAP[kind] + back, x = t.x + nx * off + Math.abs(nz) * a, z = t.z + nz * off + Math.abs(nx) * a, y1 = y0 + floors * STOREY;
        if (signs.some((s) => Math.abs(s.at[0] - x) < half + 0.6 + s.wide / 2 && Math.abs(s.at[2] - z) < half + 0.6 + s.wide / 2 && s.at[1] + s.high / 2 > y0 - 1 && s.at[1] - s.high / 2 < roof)) return false;
        if (h.things.some((b) => b.x1 > x - half - 0.5 && b.x0 < x + half + 0.5 && b.z1 > z - half - 0.5 && b.z0 < z + half + 0.5 && b.y + b.h > y0)) return false;
        if (boxes.some((b) => b.x1 > x - half - 0.6 && b.x0 < x + half + 0.6 && b.z1 > z - half - 0.6 && b.z0 < z + half + 0.6 && b.y1 > y0 && b.y0 < roof)) return false;
        return !!out.push({ kind, x, z, turn: Math.atan2(-nx, -nz), y0, y1, top: roof, seed: Math.floor(rnd() * 1e6) });
      }
    });
  }
  return (known = out);
}

const smooth = (k: number): number => k * k * (3 - 2 * k);
const own = (a: number, b: number): number => { const v = Math.imul(a ^ Math.imul(b + 1, 0x9e3779b1), 0x85ebca6b) >>> 0; return ((v ^ (v >>> 15)) >>> 0) / 4294967296; };

/** How high its floor is at a moment. */
export function climbs(c: Climber, time: number): number {
  const floors = Math.round((c.y1 - c.y0) / STOREY), t = time / EVERY[c.kind] + own(c.seed, 1) * 400, k = Math.floor(t), s = (t - k) * EVERY[c.kind];
  if (c.kind === 'cradle') {
    // One storey at a time, down to the last and up again.
    const at = (n: number): number => { const m = n % (2 * floors); return m < floors ? m : 2 * floors - m; };
    return c.y1 - (at(k) + (at(k + 1) - at(k)) * smooth(Math.min(1, s / CREEP))) * STOREY;
  }
  // From one floor that somebody asked for to the next. Every third one is the lowest.
  const at = (n: number): number => (n % 3 === 0 ? 0 : 1 + Math.floor(own(c.seed, n) * floors)), [a, b] = [at(k), at(k + 1)];
  const long = Math.min(EVERY.glasslift - 5, 2.5 + (Math.abs(b - a) * STOREY) / FAST);
  return c.y0 + (a + (b - a) * smooth(Math.min(1, s / long))) * STOREY;
}

/** From its own space, where x goes along the wall and -z away from it, into the world. */
export const climberAt = (c: Climber, x: number, z: number): [x: number, z: number] => [c.x + x * Math.cos(c.turn) + z * Math.sin(c.turn), c.z - x * Math.sin(c.turn) + z * Math.cos(c.turn)];

/** What of it is solid: a floor and rails, or a cabin that is shut. */
export function climberBoxes(c: Climber, time: number): Box[] {
  const y = climbs(c, time), { half, back, front, high } = CLIMBER[c.kind];
  const part = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Box => {
    const [a, b] = [climberAt(c, x0, z0), climberAt(c, x1, z1)];
    return box(Math.min(a[0], b[0]), y + y0, Math.min(a[1], b[1]), Math.max(a[0], b[0]), y + y1, Math.max(a[1], b[1]), 'metal', { hidden: true });
  };
  const ends = [part(-half, 0, -front, -half + 0.06, high, back), part(half - 0.06, 0, -front, half, high, back)], rail = part(-half, 0, -front - 0.04, half, high, -front);
  // A cradle is open toward the wall, which is near enough to hold anybody.
  const walls = c.kind === 'cradle' ? [rail, ...ends] : [rail, part(-half, 0, back - 0.06, half, high, back), ...ends];
  return [part(-half, -0.16, -front, half, 0, back), ...walls, ...(c.kind === 'glasslift' ? [part(-half, high - 0.1, -front, half, high, back)] : [])];
}

// --- Who stands in them, and what carries you ---

type Place = Omit<Seat, 'train' | 'car'>;
/** Two at the glass. In an elevator most look out, and nobody looks at anybody. */
const AT: Readonly<Record<ClimberKind, readonly Place[]>> = {
  cradle: [{ u: -1.55, v: 0.02, yaw: Math.PI, how: 'wash' }, { u: 1.75, v: 0, yaw: Math.PI, how: 'wash' }],
  glasslift: [{ u: -0.6, v: -0.42, yaw: 0.25, how: 'stand' }, { u: 0.45, v: -0.48, yaw: -0.2, how: 'stand' }, { u: 0.55, v: 0.28, yaw: 1.2, how: 'stand' }, { u: -0.35, v: 0.3, yaw: 0, how: 'stand' }],
};
const into = (c: Climber, x: number, z: number): [u: number, v: number] => [(x - c.x) * Math.cos(c.turn) - (z - c.z) * Math.sin(c.turn), (x - c.x) * Math.sin(c.turn) + (z - c.z) * Math.cos(c.turn)];

export const HOISTS: Hoists = {
  comes: (time, x, y, z) => climbers().filter((c) => Math.abs(c.x - x) < 7 && Math.abs(c.z - z) < 7).flatMap((c) => {
    if (Math.abs(climbs(c, time) - y) > 9) return [];
    // Whoever it comes down on isn't walled in.
    return climberBoxes(c, time).filter((b) => !(x > b.x0 - 0.22 && x < b.x1 + 0.22 && z > b.z0 - 0.22 && z < b.z1 + 0.22 && y < b.y1 - 0.14 && y + 1.75 > b.y0));
  }),
  on(time, x, y, z) {
    const all = climbers();
    for (let i = 0; i < all.length; i++) {
      const c = all[i];
      if (Math.abs(c.x - x) > 4 || Math.abs(c.z - z) > 4 || y < c.y0 - 0.5) continue;
      const { half, back, front, high } = CLIMBER[c.kind], [u, v] = into(c, x, z), up = y - climbs(c, time);
      if (Math.abs(u) < half + 0.2 && v < back + 0.2 && v > -front - 0.2 && up > -0.3 && up < high + 0.5) return i;
    }
    return null;
  },
  moved: (i, from, to) => climbs(climbers()[i], to) - climbs(climbers()[i], from),
  seats: (i) => AT[climbers()[i].kind].map((s) => ({ ...s, train: ON_A_WALL, car: i })),
  near(time, x, y, z, second) {
    const far = climbers().map((c, i) => ({ i, far: (c.kind === 'glasslift') === second ? Math.hypot(c.x - x, climbs(c, time) - y, c.z - z) : 1e9 }));
    return far.toSorted((a, b) => a.far - b.far).slice(0, 2);
  },
};

/** Everybody who is taken along: in the trains, on their platforms, and on the walls. */
export const RIDERS: Riding = {
  ...RIDING,
  at(seat, time) {
    if (seat.train !== ON_A_WALL) return RIDING.at(seat, time);
    const c = climbers()[seat.car], [x, z] = climberAt(c, seat.u, seat.v);
    return { x, y: climbs(c, time), z, yaw: c.turn + seat.yaw };
  },
};

/** What one hears of them from a place. */
export const hoistsNear = (time: number, x: number, y: number, z: number): { id: number; x: number; y: number; z: number; speed: number; cradle: boolean }[] => climbers().flatMap((c, id) => {
  if (Math.abs(c.x - x) > 45 || Math.abs(c.z - z) > 45) return [];
  const high = climbs(c, time) + 1;
  return Math.abs(high - y) > 45 ? [] : [{ id, x: c.x, y: high, z: c.z, speed: (climbs(c, time + 0.05) - climbs(c, time - 0.05)) / 0.1, cradle: c.kind === 'cradle' }];
});
