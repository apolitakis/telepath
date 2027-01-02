import { clamp, length } from './math.ts';
import { ruling } from './mind.ts';
import { faceTo, stop, type Person } from './people.ts';
import type { Spot } from './paths.ts';
import { DT } from './player.ts';
import type { World } from './world.ts';

/**
 * Every few minutes a slow tune comes from speakers on poles, as in the evening in Japanese towns. Everybody who isn't busy stops, looks up and thinks
 * of home, and some of their color goes with it. For as long as it plays nobody looks where they usually look, and the color in the air fills you up.
 */

/** In seconds: when it first plays, how often, and how long the tune is. */
export const CHIME = { first: 140, every: 540, long: 17 } as const;
/** How much of their sight is left to whoever listens, and how much focus you get a second. */
const DREAMY = 0.22, FILLS = 0.09;
/** Seconds until the last one has stopped, and until the last one goes on. */
const SETTLE = 1.8, UP = 0.34;

/** How long the tune has played at a moment of the city's clock, or -1. */
export function chimeAt(time: number): number {
  const t = (((time - CHIME.first) % CHIME.every) + CHIME.every) % CHIME.every;
  return time >= CHIME.first && t < CHIME.long ? t : -1;
}
/** The same for a world, where somebody plays one at all. */
export function chime(w: World): number {
  const t = w.place.speaker ? chimeAt(w.sky + w.tick * DT) : -1;
  return t >= 0 && w.place.speaker!(w.player.x, w.player.z) ? t : -1;
}

/** Whether somebody stands there and listens. Not all at once, and nobody on the road. */
export function dreams(w: World, p: Person, playing = chime(w)): boolean {
  if (playing < 0 || p.down || p.aboard || p.rides || p.report > 0 || p.call > 0 || p.kind.flies || p.mind.wants.do !== 'post' || p.mind.wary > 0.3 || ruling(p.mind)) return false;
  const own = (p.id * 0.618034) % 1;
  if (playing < 0.3 + own * SETTLE || playing > CHIME.long - 1.6 + own * 1.6) return false;
  const to = p.route.length > 0 ? p.route[p.leg % p.route.length] : null;
  const road = to && p.y < 1 ? w.place.streets?.step(w.street.time, p.id, p.x, p.z, to) : null;
  return !road || road.waits;
}

/** They turn to where it comes from and raise their heads. */
export function dream(w: World, p: Person): void {
  const from: Spot | null = w.place.speaker!(p.x, p.z);
  stop(p);
  if (from && length(from.x - p.x, from.z - p.z) < 60) faceTo(p, from.x, from.z, 1.6);
  p.look *= 0.92;
  p.pitch += clamp(UP - p.pitch, -0.5 * DT, 0.5 * DT);
}

/** How much somebody sees who has their mind on home. */
export const gazes = (w: World, p: Person): number => (w.place.speaker && dreams(w, p) ? DREAMY : 1);

/** The color in the air is there for whoever can take it in. */
export function stepChime(w: World): void {
  const { player: p } = w;
  if (!p.gone && chime(w) > SETTLE) p.lift = Math.min(1, p.lift + FILLS * DT);
}
