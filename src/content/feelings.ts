import type { Feeling } from '../sim/mind.ts';

/** Each feeling has a color, and in render/thoughts.ts also a shape and a movement of its own. */
export const FEELING: Record<Feeling, { color: number; name: string; carry: string }> = {
  /** Thin needles that shiver. */
  fear: { color: 0xb4ff00, name: 'Fear', carry: 'Carrying Fear: you move faster but louder' },
  /** Splinters that burst outward. */
  anger: { color: 0xff3b1f, name: 'Anger', carry: 'Carrying Anger: stronger Spikes, easier to notice' },
  /** Slow rings, like water. */
  calm: { color: 0x2fe6d0, name: 'Calm', carry: 'Carrying Calm: slower, harder to notice' },
  /** Drops that fall and never land. */
  grief: { color: 0x6a5cff, name: 'Grief', carry: 'Carrying Grief: slower, silent footsteps' },
  /** Threads that drift toward whatever is missed. */
  longing: { color: 0xff7ad9, name: 'Longing', carry: 'Carrying Longing: your aim is drawn to minds' },
};
/** A thought with no feeling in it. */
export const PLAIN_THOUGHT = 0xfff3c8;
