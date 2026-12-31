import type { Feeling } from '../sim/mind.ts';

/** Each feeling has a color, and in render/thoughts.ts also a shape and a movement of its own. */
export const FEELING: Record<Feeling, { color: number; name: string }> = {
  /** Thin needles that shiver. */
  fear: { color: 0xd8ff3a, name: 'Fear' },
  /** Splinters that burst outward. */
  anger: { color: 0xff3b1f, name: 'Anger' },
  /** Slow rings, like water. */
  calm: { color: 0x2fe6d0, name: 'Calm' },
  /** Drops that fall and never land. */
  grief: { color: 0x6a5cff, name: 'Grief' },
  /** Threads that drift toward whatever is missed. */
  longing: { color: 0xff7ad9, name: 'Longing' },
};
/** A thought with no feeling in it. */
export const PLAIN_THOUGHT = 0xfff3c8;
