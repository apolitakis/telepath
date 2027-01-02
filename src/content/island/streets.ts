import { footOf } from '../mile/plan.ts';
import { islandStreets, islandTile, tileOf, type IslandTile } from './index.ts';

/** The streets of the island as a New Yorker speaks of them: their names, the corner you are at, and where on a sidewalk to arrive. */

const SHORT: Record<string, string> = { STREET: 'St', AVE: 'Av', AVENUE: 'Av', BLVD: 'Blvd', DR: 'Dr', PL: 'Pl', RD: 'Rd', SQ: 'Sq', TER: 'Ter', PKWY: 'Pkwy', CIR: 'Cir', LN: 'La', SLIP: 'Slip', ST: 'St', JR: 'Jr' };
/** Names that signs give in their own way. */
const OWN: Record<string, string> = {
  'AVE OF THE AMERICAS': '6 Av', 'FRANKLIN D ROOSEVELT DR': 'FDR Dr', 'CENTRAL PARK W': 'Central Park West', 'CENTRAL PARK S': 'Central Park South',
  'CENTRAL PARK N': 'Central Park North', 'W END AVE': 'West End Av',
};
/** W   43 ST as W 43 St. */
export function signName(name: string): string {
  const plain = name.replace(/\s+/g, ' ').trim();
  return OWN[plain] ?? plain.split(' ').map((w, k, all) => {
    // In front it is a saint, as in St Nicholas Av.
    if (w === 'ST' && k < all.length - 1 && !/^\d/.test(all[k - 1] ?? '')) return 'St';
    if ((k > 0 || w === 'AVE') && SHORT[w]) return SHORT[w];
    if (/^(W|E|N|S|FDR)$/.test(w) || /^\d/.test(w)) return w;
    // McGuinness keeps its second capital.
    return w.startsWith('MC') && w.length > 3 ? `Mc${w[2]}${w.slice(3).toLowerCase()}` : w[0] + w.slice(1).toLowerCase();
  }).join(' ').replace(/\bMa?c ?Dougal\b/gi, 'MacDougal').replace(/\bMc ([A-Z])/g, 'Mc$1').replace(/ (Of|The|And)(?= )/g, (w) => w.toLowerCase());
}

/** One straight piece of a street. */
export interface Stretch {
  name: string; wide: number;
  x0: number; z0: number; x1: number; z1: number;
  /** A way for people only, as in a park. */
  path: boolean;
  /** 0 both ways, 1 traffic from the first end to the second, 2 the other way. */
  way: 0 | 1 | 2;
}
/** Ramps and the like carry no name that anybody uses. */
const NAMELESS = /ENTRANCE|EXIT|\bEN\b|\bET\b|RAMP|DRIVEWAY|UNNAMED|CONNECTOR|ALLEY|\bFERRY\b|APPROACH|UNDERPASS|OVERPASS/;
const CELL = 100;
let all: Stretch[] | null = null;
const cells = new Map<number, Stretch[]>();
const cellKey = (i: number, j: number): number => j * 1000 + i;

/** Every piece of street on the ground. */
export function stretches(): readonly Stretch[] {
  if (all) return all;
  all = [];
  for (const s of islandStreets()) {
    // 1 a street, 2 a highway, 6 a path, 10 an alley. Bridges and tunnels have no ground of ours.
    if (s.level !== 13 || ![1, 2, 6, 10].includes(s.kind) || NAMELESS.test(s.name)) continue;
    const name = signName(s.name);
    for (let k = 0; k + 3 < s.line.length; k += 2) {
      const [x0, z0, x1, z1] = s.line.slice(k, k + 4);
      const t: Stretch = { name, wide: s.wide, way: s.way, x0, z0, x1, z1, path: s.kind === 6 || /PATH|GREENWAY|ACCESS|\bLOOP\b|\bTRL\b|\bWALK\b/.test(s.name) };
      all.push(t);
      for (let i = Math.floor(Math.min(x0, x1) / CELL); i <= Math.floor(Math.max(x0, x1) / CELL); i++) for (let j = Math.floor(Math.min(z0, z1) / CELL); j <= Math.floor(Math.max(z0, z1) / CELL); j++) {
        const list = cells.get(cellKey(i, j));
        if (list) list.push(t);
        else cells.set(cellKey(i, j), [t]);
      }
    }
  }
  return all;
}
/** The pieces of street within reach of a place, and some farther ones. */
export function near(x: number, z: number, reach: number): Set<Stretch> {
  stretches();
  const out = new Set<Stretch>();
  for (let i = Math.floor((x - reach) / CELL); i <= Math.floor((x + reach) / CELL); i++) for (let j = Math.floor((z - reach) / CELL); j <= Math.floor((z + reach) / CELL); j++) for (const s of cells.get(cellKey(i, j)) ?? []) out.add(s);
  return out;
}
/** The closest point of a piece, as the share of the way along it, and how far that is. */
function onto(s: Stretch, x: number, z: number): { t: number; far: number } {
  const [dx, dz] = [s.x1 - s.x0, s.z1 - s.z0], t = Math.max(0, Math.min(1, ((x - s.x0) * dx + (z - s.z0) * dz) / (dx * dx + dz * dz || 1)));
  return { t, far: Math.hypot(x - s.x0 - dx * t, z - s.z0 - dz * t) };
}

/** The corner nearest a place, as in Broadway & W 43 St: the street you are on and the one that crosses it. Nothing far from all streets. */
export function cornerAt(x: number, z: number): string {
  const found = [...near(x, z, 200)].filter((s) => !s.path).map((s) => ({ s, far: onto(s, x, z).far })).toSorted((a, b) => a.far - a.s.wide / 2 - (b.far - b.s.wide / 2));
  const own = found[0];
  if (!own || own.far > 150) return '';
  const way = (s: Stretch): number => Math.atan2(s.z1 - s.z0, s.x1 - s.x0);
  const other = found.find((o) => o.s.name !== own.s.name && o.far < 200 && Math.abs(Math.sin(way(o.s) - way(own.s))) > 0.5);
  if (!other) return own.s.name;
  // The one that runs uptown is said first.
  const along = (s: Stretch): number => Math.abs(Math.sin(way(s)));
  const [a, b] = along(own.s) >= along(other.s) ? [own.s, other.s] : [other.s, own.s];
  return `${a.name} & ${b.name}`;
}

function inside(at: readonly number[], x: number, z: number): boolean {
  let odd = false;
  for (let n = 0, m = at.length - 2; n < at.length; m = n, n += 2) if (at[n + 1] > z !== at[m + 1] > z && x < at[n] + ((z - at[n + 1]) / (at[m + 1] - at[n + 1])) * (at[m] - at[n])) odd = !odd;
  return odd;
}
const tilesAt = (x: number, z: number): IslandTile[] => {
  const [i, j] = tileOf(x, z), out: IslandTile[] = [];
  for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) {
    const t = islandTile(i + a, j + b);
    if (t) out.push(t);
  }
  return out;
};
/** Whether one can stand somewhere: on ground that isn't water or road, with no house and nothing else in the way. */
export function standable(x: number, z: number, roads = false): boolean {
  let ground = false;
  for (const t of tilesAt(x, z)) {
    for (const p of t.pieces) if (inside(p.at, x, z)) {
      if (p.skin === 'water' || (p.skin === 'road' && !roads)) return false;
      ground = true;
    }
    for (const h of t.houses) if (Math.abs(h.x - x) < 300 && Math.abs(h.z - z) < 300) for (const q of h.tiers) {
      if (q.y0 > 2.5) continue;
      // A step of room, so that nobody arrives with their nose on a wall.
      for (const [a, b] of [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]]) if (inside(q.rings[0].at, x + a - h.x, z + b - h.z)) return false;
    }
    for (const p of t.props) if (Math.abs(p.at[0] - x) < 6 && Math.abs(p.at[2] - z) < 6 && footOf(p).some((b) => x > b.x0 - 0.5 && x < b.x1 + 0.5 && z > b.z0 - 0.5 && z < b.z1 + 0.5)) return false;
  }
  return ground;
}

/** Whether a pole, a tree or a booth would be right in front of your nose there. */
function crowded(x: number, z: number, ux: number, uz: number): boolean {
  return tilesAt(x, z).some((t) => t.props.some((p) => {
    const [dx, dz] = [p.at[0] - x, p.at[2] - z], ahead = dx * ux + dz * uz;
    return Math.hypot(dx, dz) < 1.4 || (ahead > 0 && ahead < 11 && Math.abs(dx * uz - dz * ux) < 1);
  }));
}

/**
 * Where to arrive for a place: the spot on a sidewalk, or on a path in a park, that is nearest to it, and the way to look from there, which is
 * along the street, toward the place if it lies that way and uptown otherwise. Nothing where there is no street for a quarter mile.
 */
export function arrival(x: number, z: number): { x: number; z: number; yaw: number } | null {
  const tries: { x: number; z: number; far: number; s: Stretch }[] = [];
  for (const s of near(x, z, 400)) {
    const long = Math.hypot(s.x1 - s.x0, s.z1 - s.z0);
    if (long < 1) continue;
    const [ux, uz] = [(s.x1 - s.x0) / long, (s.z1 - s.z0) / long], t = onto(s, x, z).t * long;
    const off = s.path ? 0 : s.wide / 2 + 2;
    for (const along of [0, -4, 4, -8, 8, -14, 14, -20, 20, -30, 30]) {
      const d = Math.max(0, Math.min(long, t + along));
      for (const side of off ? [-1, 1] : [1]) {
        const [px, pz] = [s.x0 + ux * d - uz * off * side, s.z0 + uz * d + ux * off * side];
        // A path is second to a sidewalk.
        tries.push({ x: px, z: pz, far: Math.hypot(px - x, pz - z) + (s.path ? 25 : 0), s });
      }
    }
  }
  for (const p of tries.toSorted((a, b) => a.far - b.far)) {
    if (!standable(p.x, p.z, p.s.path)) continue;
    const long = Math.hypot(p.s.x1 - p.s.x0, p.s.z1 - p.s.z0);
    let [ux, uz] = [(p.s.x1 - p.s.x0) / long, (p.s.z1 - p.s.z0) / long];
    const ahead = (x - p.x) * ux + (z - p.z) * uz;
    if (ahead < -15 || (Math.abs(ahead) <= 15 && (uz > 0 || (uz === 0 && ux < 0)))) [ux, uz] = [-ux, -uz];
    if (!crowded(p.x, p.z, ux, uz)) return { x: p.x, z: p.z, yaw: Math.atan2(-ux, -uz) };
  }
  return null;
}
