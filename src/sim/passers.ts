import { length } from './math.ts';
import { NOBODY } from './mind.ts';
import { newPerson, type Kind, type Person } from './people.ts';
import type { Spot } from './paths.ts';
import type { Rng } from './rng.ts';
import { turnTo } from './walker.ts';
import { Ways, type Walks } from './ways.ts';
import { eyesOf, type World } from './world.ts';

/**
 * People on their way through a city that is too large to fill. So many of them walk around you, each on a round of their
 * own over the sidewalks. Whoever is left behind, and out of your sight, becomes somebody else ahead of you.
 */

/** They come into the world between these two, in meters from you, and leave it past the last. */
const [CLOSE, WIDE, GONE] = [40, 125, 145];
/** Out of sight they may come and go this close already. */
const HIDDEN = 55;
/** How far to the side the sidewalks of your own street are, at most. */
const ABREAST = 24;
/** How many corners a round has. */
const ROUND = 7;
const MOODS = ['calm', 'calm', 'longing', 'grief', 'fear', 'anger'] as const;

export function newPassers(kind: Kind, walks: Walks, many: number, first: number, about: Spot, rng: Rng): Person[] {
  const out: Person[] = [];
  for (let i = 0; i < many; i++) out.push(passer(first + i, kind, walks, about, rng, out) ?? newPerson(first + i, kind, { kind: kind.id, at: [walks.spots[i].x, walks.spots[i].y, walks.spots[i].z] }));
  return out;
}

/** Somebody new on a sidewalk around a place, or null if no spot there was free. */
function passer(id: number, kind: Kind, walks: Walks, about: Spot, rng: Rng, others: readonly Person[], seen?: (x: number, z: number) => boolean, packed = 0): Person | null {
  const { spots, links } = walks;
  const reach = WIDE + 50;
  const near = links.filter(([a, b]) => Math.abs((spots[a].x + spots[b].x) / 2 - about.x) < reach && Math.abs((spots[a].z + spots[b].z) / 2 - about.z) < reach);
  if (near.length === 0) return null;
  // Where it's fullest, more of them walk the streets you can look down.
  const along = packed > 0 ? near.filter(([a, b]) => Math.abs((spots[a].x + spots[b].x) / 2 - about.x) < ABREAST || Math.abs((spots[a].z + spots[b].z) / 2 - about.z) < ABREAST) : [];
  for (let n = 0; n < 40; n++) {
    const from = along.length > 0 && rng.next() < packed ? along : near;
    let [a, b] = from[rng.int(from.length)];
    // Most come your way, so that the street you are in is the busy one.
    const away = (i: number): number => length(spots[i].x - about.x, spots[i].z - about.z);
    if (away(a) < away(b) === rng.next() < 0.75) [a, b] = [b, a];
    const t = rng.range(0.08, 0.92);
    const [x, z] = [spots[a].x + (spots[b].x - spots[a].x) * t, spots[a].z + (spots[b].z - spots[a].z) * t];
    const far = length(x - about.x, z - about.z);
    if (far < (seen ? CLOSE : 6) || far > WIDE || others.some((o) => length(o.x - x, o.z - z) < 2) || (far < 82 && seen?.(x, z)) || walks.road?.(x, z)) continue;
    // Each keeps to a line of their own, a little left or right of the others'.
    const side = rng.range(-0.25, 0.25);
    const route = round(walks, a, b, rng, away).map((i): [number, number, number] => [spots[i].x + side, spots[i].y, spots[i].z + side]);
    const p = newPerson(id, kind, { kind: kind.id, at: [x, spots[a].y, z], route, temper: { what: MOODS[rng.int(MOODS.length)], much: rng.range(0.4, 0.52) } });
    p.yaw = turnTo(route[0][0] - x, route[0][2] - z);
    p.rests = rng.int(3) === 0 ? 120 : 6;
    return p;
  }
  return null;
}

/** A way from corner to corner that comes back to where it began, without turning on its heel. */
function round({ links }: Walks, from: number, to: number, rng: Rng, away: (i: number) => number): number[] {
  const way = [to];
  let [last, here] = [from, to];
  for (let i = 1; i < ROUND; i++) {
    const on = links.flatMap(([a, b]) => (a === here && b !== last ? [b] : b === here && a !== last ? [a] : []));
    if (on.length === 0) break;
    const toward = i < 4 && rng.next() < 0.6;
    [last, here] = [here, toward ? on.reduce((m, j) => (away(j) < away(m) ? j : m)) : on[rng.int(on.length)]];
    way.push(here);
  }
  // And back the same way, so that no stretch of it is one nobody knows.
  return [...way, ...way.slice(0, -1).toReversed(), from];
}

/** Whether you have come to another part of the city at once, so that nobody around you is from there. */
export const jumped = ({ passers, player }: World): boolean => passers !== null && length(passers.x - player.x, passers.z - player.z) > GONE;

/** How many of them this part of the city has on its streets. */
export const throngAt = (w: Pick<World, 'place' | 'passers'>, x: number, z: number): number => (w.passers ? Math.round(w.passers.many * (w.place.throng?.(x, z) ?? 1)) : 0);

/** How many of them keep to the streets around you there, from 0 to 1. Only the fullest parts are packed. */
const packedAt = (w: World): number => Math.max(0, (w.place.throng?.(w.player.x, w.player.z) ?? 0) - 0.8) * 3.5;

/** Goes, and nobody comes in their place. */
const leaves = { gone: true, down: true, y: -60, report: 0, call: 0, says: null, limp: null, rise: null, vx: 0, vy: 0, vz: 0 } as const;
/** Where a part of the city has fewer people, the last of them stay away. */
export function thin(w: World): void {
  const { passers, people, player } = w;
  if (passers) for (let i = passers.from + throngAt(w, player.x, player.z); i < passers.from + passers.many; i++) if (!held(w, people[i])) vanish(w, people[i]);
}

/** One of them a tick, by turns. */
export function stepPassers(w: World): void {
  const { passers, paths, people, player } = w;
  if (!passers || !(paths instanceof Ways)) return;
  if (jumped(w)) {
    for (let i = passers.from; i < passers.from + passers.many; i++) {
      const other = held(w, people[i]) ? null : passer(people[i].id, people[i].kind, paths.walks, player, w.dice, people, undefined, packedAt(w));
      if (other) become(w, people[i], other);
    }
    thin(w);
    Object.assign(passers, { x: player.x, z: player.z });
  }
  if (w.tick % 3 !== 0) return;
  Object.assign(passers, { x: player.x, z: player.z });
  const p = people[passers.from + (w.tick / 3) % passers.many];
  let here = 0;
  for (let i = passers.from; i < passers.from + passers.many; i++) if (!people[i].gone) here++;
  const spare = here - throngAt(w, player.x, player.z);
  if (p.gone && spare >= 0) return;
  const far = length(p.x - player.x, p.z - player.z);
  if (!p.gone && (far < HIDDEN || held(w, p) || (far < GONE && !p.down && p.mind.wants.do !== 'post'))) return;
  const [ex, ey, ez] = eyesOf(w);
  const seen = (x: number, z: number): boolean => w.space.clear(ex, ey, ez, x, 1.4, z);
  if (!p.gone && far < GONE && (p.down || seen(p.x, p.z) || far < WIDE)) return;
  if (spare > 0) return vanish(w, p);
  const other = passer(p.id, p.kind, paths.walks, player, w.dice, people, seen, packedAt(w));
  if (other) become(w, p, other);
}
export function vanish(w: World, p: Person): void {
  for (const o of w.people) if (o !== p) forgets(o, p.id);
  Object.assign(p, leaves);
}
export function become(w: World, p: Person, other: Person): void {
  for (const o of w.people) if (o !== p) forgets(o, p.id);
  Object.assign(p, other, { since: w.tick });
}

/** Whoever you have something to do with stays who they are. */
export function held(w: World, p: Person): boolean {
  const { powers } = w;
  return p.ridden || p.led > 0 || p.borne !== null || powers.wires.some((t) => t.a === p.id || t.b === p.id) || powers.loose === p.id || powers.draft?.who === p.id || powers.memory?.who === p.id
    || powers.whom === p.id || powers.choir.includes(p.id);
}

function forgets({ mind }: Person, id: number): void {
  mind.sees.delete(id);
  mind.where.delete(id);
  mind.sides.delete(id);
  if (mind.feels.about === id) mind.feels.about = NOBODY;
}

