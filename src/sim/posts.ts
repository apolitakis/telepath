import { length } from './math.ts';
import { become, held, vanish } from './passers.ts';
import { newPerson, type Cast, type Kind, type Person } from './people.ts';
import { DT } from './player.ts';
import type { World } from './world.ts';

/** Guards who belong to a house out in the city. They are on duty while you are near, and a new shift has come once you have been away. */
export interface Watch {
  at: readonly [x: number, z: number];
  people: readonly Cast[];
}
export interface Posts {
  from: number;
  many: number;
  /** Which of them is on duty, or -1. */
  on: number;
  kinds: Record<string, Kind>;
}

/** How near one is before they come, and how far before they go, in meters. Nobody sees through a wall that far. */
const COME = 180, LEAVE = 260;

export function newPosts(watches: readonly Watch[], kinds: Record<string, Kind>, from: number): { posts: Posts; people: Person[] } {
  const many = Math.max(0, ...watches.map((w) => w.people.length));
  return {
    posts: { from, many, on: -1, kinds },
    people: Array.from({ length: many }, (_, i) => Object.assign(newPerson(from + i + 1, kinds.guard, { kind: 'guard', at: [0, -60, 0] }), { gone: true, down: true })),
  };
}

/** Twice a second. */
export function stepPosts(w: World): void {
  const { posts, people, player: p } = w, watches = w.place.watches;
  if (!posts || !watches || w.tick % Math.round(0.5 / DT) !== 0) return;
  const far = (i: number): number => length(watches[i].at[0] - p.x, watches[i].at[1] - p.z);
  if (posts.on >= 0) {
    if (far(posts.on) < LEAVE) return;
    for (let i = posts.from; i < posts.from + posts.many; i++) if (!people[i].gone && !held(w, people[i])) vanish(w, people[i]);
    posts.on = -1;
  }
  const next = watches.findIndex((_, i) => far(i) < COME);
  if (next < 0) return;
  posts.on = next;
  const now: Person[] = [];
  watches[next].people.forEach((cast, i) => {
    const p = people[posts.from + i];
    if (!p.gone) return;
    become(w, p, newPerson(p.id, posts.kinds[cast.kind], cast));
    now.push(p);
  });
  for (const a of now) for (const b of people) if (a !== b && !b.gone && b.mind.trained) {
    a.mind.sides.set(b.id, 'friend');
    b.mind.sides.set(a.id, 'friend');
  }
}
