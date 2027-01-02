/**
 * How strong the powers are. Four stats grow, each makes several powers better, and a power's level is the mean of the
 * two it leans on. Halfway up, every power turns into something more: a leap becomes flight, and slow time stops
 * bullets. Ten extras are learned whole, in the landmarks. All of it comes from keepsakes: memories that people hid in
 * the city instead of selling them (keepsakes.ts).
 *
 * The rules only read `w.growth.now` and `w.growth.moves`. A number that should grow is a line in `STEPS` and nothing
 * else. In the city one starts weaker than the powers were first built, which is `HALFWAY`, and ends far above it.
 */

export const STATS = ['focus', 'force', 'reach', 'tempo'] as const;
export type Stat = (typeof STATS)[number];

/** The highest level, and the one where powers change. At that one all numbers are as they were before powers could grow. */
export const TOP = 20;
export const HALFWAY = 10;
/** How many keepsakes each level takes: a few at first, and then a lot. 30 to the middle and 230 in all, and some 340 of each are out there. */
export const COSTS = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29] as const;
/** What a rare one counts for. */
export const RARE = 5;

/** What one starts with, the two stats each leans on, and what it turns into. */
export const POWERS = {
  leap: { of: ['force', 'tempo'], step: 'fly' },
  slow: { of: ['tempo', 'focus'], step: 'stop' },
  strike: { of: ['reach', 'tempo'], step: 'chain' },
  burst: { of: ['force', 'reach'], step: 'arc' },
  pour: { of: ['focus', 'reach'], step: 'flood' },
  orb: { of: ['force', 'focus'], step: 'meteors' },
} as const satisfies Record<string, { of: readonly [Stat, Stat]; step: string }>;
export type PowerId = keyof typeof POWERS;
export const POWER_IDS = Object.keys(POWERS) as PowerId[];
export type Step = (typeof POWERS)[PowerId]['step'];
/** What only the landmarks teach. */
export const EXTRAS = ['walls', 'hammer', 'hold', 'glide', 'ram', 'ricochet', 'clarity', 'skim', 'siphon', 'pull'] as const;
export type Extra = (typeof EXTRAS)[number];
export type Move = Step | Extra;

/** What the rules read. Lengths in meters, speeds in meters a second. Costs and strengths are compared with halfway. */
export interface Grown {
  /** How much there is to spend. The ring stays one ring, so everything costs less of it. And how fast standing fills it. */
  store: number; refill: number;
  /** How fast a held jump gets, and for how many ticks it goes on rising. */
  leap: number; rise: number;
  /** How hard a strike and a burst land, and how fast a stream fills somebody. */
  blow: number; bang: number; fill: number;
  /** How far a strike lunges, a burst and a stream go, and how far off bullets stop. */
  lunge: number; burst: number; pour: number; palm: number;
  /** Lightning from a burst: how far it jumps from one to the next, and how often. */
  jump: number; jumps: number;
  /** How far a black hole pulls, how many ticks it takes to gather, and how many from one meteor to the next. */
  well: number; conjure: number; hail: number;
  /** Flying, plainly and with Sprint. */
  cruise: number; fast: number;
  /** What slow time costs, how much faster than everybody else you are in it, and the ticks between two strikes. */
  crawl: number; own: number; again: number;
}

/** At the start, halfway, and at the top. */
const STEPS: { [K in keyof Grown]: readonly [Stat, start: number, half: number, top: number] } = {
  store: ['focus', 0.62, 1, 2], refill: ['focus', 0.85, 1, 1.5], fill: ['focus', 0.6, 1, 2.1],
  leap: ['force', 10.2, 14.6, 29], rise: ['force', 17, 21, 31], bang: ['force', 0.65, 1, 1.9],
  lunge: ['reach', 5, 9, 20], burst: ['reach', 8, 13, 24], pour: ['reach', 7, 11, 20], palm: ['reach', 2.5, 3.4, 8],
  jump: ['reach', 6, 8, 16], jumps: ['force', 3, 5, 14],
  well: ['force', 3.4, 4.8, 9], conjure: ['focus', 42, 30, 13], hail: ['focus', 20, 15, 7],
  cruise: ['tempo', 14, 19, 36], fast: ['tempo', 22, 34, 72],
  crawl: ['tempo', 1.35, 1, 0.6], own: ['tempo', 1.6, 1.9, 2.7], again: ['tempo', 44, 32, 16], blow: ['tempo', 0.7, 1, 1.9],
};

export type Levels = Record<Stat, number>;
export const levels = (all: number): Levels => ({ focus: all, force: all, reach: all, tempo: all });

function at([, start, half, top]: readonly [Stat, number, number, number], level: number): number {
  if (level === HALFWAY) return half;
  const [a, b, k] = level < HALFWAY ? [start, half, level / HALFWAY] : [half, top, (level - HALFWAY) / (TOP - HALFWAY)];
  return a + (b - a) * k;
}
export function grownAt(level: Levels): Grown {
  return Object.fromEntries(Object.entries(STEPS).map(([k, step]) => [k, at(step, level[step[0]])])) as unknown as Grown;
}
/** What is left of a power without any focus behind it, as a share. */
const FAINT: Partial<Grown> = { leap: 0.72, rise: 0.8, blow: 0.5, bang: 0.5, fill: 0.5, lunge: 0.7, burst: 0.7, pour: 0.7, well: 0.75, palm: 0.65, jumps: 0.5, cruise: 0.6, fast: 0.6 };
const faint = new WeakMap<Grown, Grown>();
export function weaker(g: Grown): Grown {
  let less = faint.get(g);
  if (!less) faint.set(g, (less = Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v * (FAINT[k as keyof Grown] ?? 1)])) as unknown as Grown));
  return less;
}
/** How strong the powers were first built. */
export const PLAINLY: Grown = grownAt(levels(HALFWAY));

/** Which level so many keepsakes of one kind make. */
export function levelOf(points: number): number {
  let left = points;
  for (const [i, cost] of COSTS.entries()) if ((left -= cost) < 0) return i;
  return TOP;
}
/** How far it is to the next level: what it takes, and how much of that is there. */
export function toNext(points: number): { has: number; of: number } {
  let left = points;
  for (const cost of COSTS) {
    if (left < cost) return { has: left, of: cost };
    left -= cost;
  }
  return { has: 1, of: 1 };
}
/** A power's own level, from 0 to 20. Half levels count. */
export const powerLevel = (level: Levels, p: PowerId): number => (level[POWERS[p].of[0]] + level[POWERS[p].of[1]]) / 2;

/** What counts: what was found, what the powers were when they were first built, or everything there is. */
export type Strength = 'found' | 'plain' | 'full';
/** Flying, stopping bullets and running over were there before powers could grow. */
const ONCE: readonly Move[] = ['fly', 'stop', 'flood'];

export interface Growth {
  strength: Strength;
  /** The ids of all keepsakes you have. */
  found: Set<string>;
  /** What they add up to, the level that makes, and the moves you know. */
  points: Levels;
  level: Levels;
  moves: ReadonlySet<Move>;
  now: Grown;
}

/** What an id stands for: `reach-finance-2` is the second kite of Old Battery, `reach-finance-r2` a rare one, and `extra-walls` teaches that. */
export function meaning(id: string): { stat: Stat; rare: boolean } | { extra: Extra } | null {
  const [kind, which, number = ''] = id.split('-');
  if (kind === 'extra') return EXTRAS.includes(which as Extra) ? { extra: which as Extra } : null;
  return STATS.includes(kind as Stat) ? { stat: kind as Stat, rare: number.startsWith('r') } : null;
}

export function newGrowth(found: Iterable<string> = [], strength: Strength = 'plain'): Growth {
  const g: Growth = { strength, found: new Set(found), points: levels(0), level: levels(0), moves: new Set(), now: PLAINLY };
  tally(g);
  return g;
}

/** Works it out again, after something was found or `strength` has changed. */
export function tally(g: Growth): void {
  const moves = new Set<Move>();
  g.points = levels(0);
  for (const id of g.found) {
    const what = meaning(id);
    if (what && 'stat' in what) g.points[what.stat] += what.rare ? RARE : 1;
    else if (what) moves.add(what.extra);
  }
  const { strength } = g;
  g.level = levels(strength === 'full' ? TOP : HALFWAY);
  if (strength === 'found') {
    for (const s of STATS) g.level[s] = levelOf(g.points[s]);
    for (const p of POWER_IDS) if (powerLevel(g.level, p) >= HALFWAY) moves.add(POWERS[p].step);
  }
  g.moves = strength === 'full' ? new Set([...POWER_IDS.map((p) => POWERS[p].step), ...EXTRAS]) : strength === 'found' ? moves : new Set(ONCE);
  g.now = grownAt(g.level);
}

/**
 * How far somebody is in the whole game, from 0 to 1: the part of all levels and abilities they have, where part of a level counts too.
 * 1 wherever nothing has to be found.
 */
export function progress(g: Growth): number {
  if (g.strength !== 'found') return 1;
  let has = 0;
  for (const s of STATS) {
    const next = toNext(g.points[s]);
    has += g.level[s] + (g.level[s] < TOP ? next.has / next.of : 0);
  }
  for (const x of EXTRAS) if (g.moves.has(x)) has++;
  return has / (STATS.length * TOP + EXTRAS.length);
}

/** What the wider set of powers has anyway, whatever was found. */
const OURS: readonly Move[] = [...ONCE, 'walls', 'hammer', 'hold', 'meteors'];
/** Whether you can do something. `basic` is the short set of powers, which is the one that grows. */
export const can = (g: Growth, basic: boolean, m: Move): boolean => g.moves.has(m) || (!basic && OURS.includes(m));

/** For a race: nobody flies worse than the medals were measured with. */
export const atLeastPlain = (g: Growth): Grown => grownAt({ ...g.level, focus: Math.max(HALFWAY, g.level.focus), tempo: Math.max(HALFWAY, g.level.tempo) });
