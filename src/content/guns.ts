import type { ArmorOf, GunKind } from '../sim/guns.ts';

/** What a hand can hold. Hurt is meant for bare skin: armor takes nearly all of it. Angles in radians, times in ticks. */
export const GUNS = {
  pistol: { id: 'pistol', name: 'Pistol', rounds: 9, hurt: 24, rest: 9, auto: false, kick: 0.05, load: 112, spare: true },
  /** A guard's own, out of his hands. There is no second magazine, and an empty one can still be thrown. */
  taken: { id: 'taken', name: 'Their gun', rounds: 30, hurt: 17, rest: 5, auto: true, kick: 0.026, load: 0, spare: false },
} as const satisfies Record<string, GunKind>;

/** How much each plate takes before it breaks. Who isn't here wears none. */
export const ARMOR: ArmorOf = {
  guard: { head: 44, chest: 92, back: 68, legs: 46 },
  officer: { head: 68, chest: 116, back: 92, legs: 46 },
  chorus: { head: 0, chest: 46, back: 46, legs: 0 },
};
