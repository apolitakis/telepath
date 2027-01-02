import type { ArmorOf, GunId, GunKind } from '../sim/guns.ts';

/**
 * What a hand can hold. Each one asks something else of you, and none is as good as a power. Hurt is meant for bare skin:
 * armor takes nearly all of it. Angles in radians, times in ticks.
 */
export const GUNS = {
  /** Does everything a little. */
  pistol: { id: 'pistol', name: 'Pistol', line: 'Easy to control. Nine rounds', rounds: 9, hurt: 24, rest: 9, auto: 1, kick: 0.05, stray: 1, loud: 1, feed: 'magazine', load: 112, shelf: [0.345, -0.25] },
  /** Two hits for a plate, and a street full of fear for each. Then a long wait with five empty holes. */
  revolver: { id: 'revolver', name: 'Revolver', line: 'Breaks armor in two hits. Very loud', rounds: 5, hurt: 58, rest: 26, auto: 1, kick: 0.16, stray: 1.15, loud: 1.6, feed: 'drum', load: 156, shelf: [0.115, -0.25] },
  /** One in each hand, so there is none left for a power. Nobody fills them again. */
  twins: { id: 'twins', name: 'Twin Machine Pistols', line: 'Very fast, never reloaded. Needs both hands', rounds: 40, hurt: 12, rest: 3, auto: Infinity, kick: 0.019, stray: 1.9, loud: 0.85, feed: 'fresh', load: 54, shelf: [-0.115, -0.25] },
  /** Moves anybody who is close, and opens locks. From ten meters it is a noise. */
  shotgun: { id: 'shotgun', name: 'Shotgun', line: 'Knocks targets back. Opens locked doors', rounds: 5, hurt: 12, rest: 50, auto: 1, kick: 0.15, stray: 0.9, loud: 1.45, feed: 'shells', load: 30, cock: [15, 26], pellets: 9, spread: 0.055, shelf: [0.25, -0.02] },
  /** Three shots a press. Only the first goes where you point. */
  carbine: { id: 'carbine', name: 'Carbine', line: 'Three-round bursts. Kicks upward', rounds: 24, hurt: 22, rest: 5, auto: 3, pause: 17, kick: 0.036, stray: 0.85, loud: 1.1, feed: 'magazine', load: 138, shelf: [-0.25, -0.02] },
  /** Through plates, bodies and thin walls, and hopeless in your hand. In a borrowed one it never misses. */
  rifle: { id: 'rifle', name: 'Marksman Rifle', line: 'Pierces armor and thin walls. Hard to aim while untrained', rounds: 5, hurt: 130, rest: 78, auto: 1, kick: 0.2, stray: 3.4, loud: 1.9, feed: 'magazine', load: 156, cock: [21, 30], through: 3, speed: 260, shelf: [0, 0.16] },
  /** Silent, and nobody dies. It needs bare skin, or the neck of somebody who doesn't know you are there. */
  dart: { id: 'dart', name: 'Dart Gun', line: 'Silent. Puts unarmored targets to sleep', rounds: 1, hurt: 0, rest: 18, auto: 1, kick: 0.018, stray: 0.7, loud: 0, feed: 'hinge', load: 72, sleeps: true, speed: 60, shelf: [-0.345, -0.25] },
  /** A guard's own, out of his hands. There is no second magazine, and an empty one can still be thrown. */
  taken: { id: 'taken', name: 'Guard’s Weapon', line: 'Full magazine, no spare', rounds: 30, hurt: 17, rest: 5, auto: Infinity, kick: 0.026, stray: 1, loud: 1, feed: 'none', load: 0, shelf: [0, 0.33], found: true },
} as const satisfies { [K in GunId]: GunKind & { id: K } };

/** How much each plate takes before it breaks. Who isn't here wears none. */
export const ARMOR: ArmorOf = {
  guard: { head: 44, chest: 92, back: 68, legs: 46 },
  officer: { head: 68, chest: 116, back: 92, legs: 46 },
  chorus: { head: 0, chest: 46, back: 46, legs: 0 },
};
