import { HALFWAY, POWERS, powerLevel, toNext, TOP, type Extra, type Growth, type PowerId, type Stat } from '../sim/growth.ts';
import type { KeepsakeKind } from '../sim/keepsakes.ts';
import { CITY_DISTRICTS } from './city/districts.ts';
import { keepsakes, partOf, taughtIn } from './keepsakes.ts';

/** What the growing powers are called on the screen, and what it says about them. The wording follows docs/WRITING.md. */

/** One color for each kind, in the world, on the map and on the page of powers. */
export const KIND_COLOR: Readonly<Record<KeepsakeKind, number>> = { focus: 0x8f6bff, force: 0xff3f4f, reach: 0x2fe6a6, tempo: 0xffb52e, extra: 0xff7ae0 };

export const STAT: Readonly<Record<Stat, { name: string; from: string; does: string }>> = {
  focus: { name: 'Focus', from: 'Music boxes', does: 'More Focus, faster recharge, stronger Stream and quicker Black Hole' },
  force: { name: 'Force', from: 'Boxing gloves', does: 'Higher Leap, harder Burst and Black Hole, and more lightning jumps' },
  reach: { name: 'Reach', from: 'Kites', does: 'Longer range for Strike, Burst, Stream and Stop Bullets' },
  tempo: { name: 'Tempo', from: 'Pocket watches', does: 'Faster Flight and Strike, and cheaper Bullet Time' },
};
/** `learned` is said once, at the moment it turns, and below it what to press. */
export const POWER: Readonly<Record<PowerId, { name: string; grown: string; how: string; tip: string }>> = {
  leap: { name: 'Leap', grown: 'Flight', how: 'Press {jump} in mid-air to fly', tip: 'Press Jump in mid-air to fly' },
  slow: { name: 'Bullet Time', grown: 'Stop Bullets', how: 'Hold {left} to stop bullets, then press {right} to send them back', tip: 'Stops bullets in front of you and sends them back' },
  strike: { name: 'Strike', grown: 'Chain Strike', how: 'Press {spike} again after a hit to reach the next target for free', tip: 'Each hit carries you to the next target for free' },
  burst: { name: 'Burst', grown: 'Chain Lightning', how: 'Burst now sends lightning from target to target', tip: 'Lightning jumps from target to target and spreads their emotion' },
  pour: { name: 'Stream', grown: 'Overflow', how: 'Filled targets now burst and fill everyone nearby', tip: 'Filled targets burst and fill everyone nearby' },
  orb: { name: 'Black Hole', grown: 'Meteor Shower', how: 'Keep holding {orb} to call down meteors on a target', tip: 'Keep holding it to call down meteors on a target' },
};
/** What is said when one comes that you didn't have at all. */
export const NEW: Partial<Record<PowerId, string>> = {
  pour: 'Hold {pour} on a target to fill them with color',
  orb: 'Hold {orb}, then release to throw it',
};
export const EXTRA: Readonly<Record<Extra, { name: string; does: string; how: string }>> = {
  walls: { name: 'Wall Run', does: 'Run along walls and jump off them', how: 'Jump at a wall while sprinting' },
  hammer: { name: 'Ground Slam', does: 'Dive from the air and knock back everyone where you land', how: 'Press {slam} in mid-air' },
  hold: { name: 'Lift', does: 'Lift a target off the ground and throw them', how: 'Hold {lift} on a target' },
  glide: { name: 'Glide', does: 'Fall slowly and travel far without using Focus', how: 'Hold {jump} while falling' },
  ram: { name: 'Ram', does: 'Boosting into people knocks them over', how: 'Fly into a target at full speed' },
  ricochet: { name: 'Ricochet', does: 'Returned bullets find targets by themselves', how: 'Stop bullets, then press {right} to send them back' },
  clarity: { name: 'Clarity', does: 'Powers cost half during Bullet Time', how: 'Use your powers during Bullet Time' },
  skim: { name: 'Slipstream', does: 'Flying close to walls restores Focus', how: 'Fly fast along a wall or the ground' },
  siphon: { name: 'Siphon', does: 'Targets filled by Stream give Focus back', how: 'Fill a target with Stream' },
  pull: { name: 'Magnet', does: 'Keepsakes fly to you from farther away', how: 'Move past a Keepsake' },
};

/** What a power is called at its level, and what the next change is. */
export const powerName = (g: Growth, p: PowerId): string => (g.moves.has(POWERS[p].step) ? POWER[p].grown : POWER[p].name);
export function powerTip(g: Growth, p: PowerId): string {
  const [a, b] = POWERS[p].of.map((s) => STAT[s].name), at = powerLevel(g.level, p);
  if (at >= TOP) return `${POWER[p].tip}. Fully upgraded.`;
  return g.moves.has(POWERS[p].step) ? `${POWER[p].tip}. Grows with ${a} and ${b}.` : `Grows with ${a} and ${b}. Becomes ${POWER[p].grown} at level ${HALFWAY}.`;
}
export function statTip(g: Growth, s: Stat): string {
  const { has, of } = toNext(g.points[s]), left = of - has;
  return `${STAT[s].does}. ${g.level[s] >= TOP ? 'Fully upgraded.' : `${STAT[s].from} raise it. ${left} more to level ${g.level[s] + 1}.`}`;
}
export const extraTip = (g: Growth, e: Extra): string => `${EXTRA[e].does}. ${g.moves.has(e) ? `${EXTRA[e].how}.` : `Find it in ${taughtIn(e).en}.`}`;

const PART: Record<string, string> = { mile: 'The Crossing' };
/** Every part of the city with how many are found there, and how many there are. */
export function foundIn(found: ReadonlySet<string>): { name: string; has: number; of: number }[] {
  const parts = new Map<string, { name: string; has: number; of: number }>();
  for (const { id } of keepsakes()) {
    const part = id.startsWith('extra') ? 'mile' : partOf(id);
    let p = parts.get(part);
    if (!p) parts.set(part, (p = { name: PART[part] ?? CITY_DISTRICTS[part as keyof typeof CITY_DISTRICTS].en, has: 0, of: 0 }));
    p.of++;
    if (found.has(id)) p.has++;
  }
  return [...parts.values()];
}
