/**
 * The color of each power. One leads and is nearly all you see. The second is the same ink where it lies thick, and the
 * third is a rare glint. No two leads are neighbors, so that you know a power by its color alone. Blue is missing on
 * purpose: it belongs to Mako, who has the same powers as you.
 */
export const INK = {
  /** Silver that the color of leaping runs along, since a leap turns into flight. */
  flight: [0xe2e6f2, 0x7c84a8, 0xff0c98],
  /** Whatever gives up its weight is magenta: you, and whoever you lift or throw. */
  leap: [0xff0c98, 0x94007c, 0xff5ad0],
  strike: [0xffa000, 0xe04a00, 0xffe83a],
  burst: [0xff0a26, 0xa8001e, 0xff4a12],
  /** What a burst grows into stays red, with a hot pink edge. */
  chain: [0xff0a30, 0xb40048, 0xff2f8a],
  stream: [0x8408ff, 0x3a00c4, 0xff14c8],
  slow: [0x08ff4c, 0x008a34, 0xb4ff1e],
  /** What bullet time grows into: green gone cold. */
  stop: [0x00d4ff, 0x0062c4, 0x2affc0],
  /** Light on its way into something black. No gold and no pure red, which belong to Strike and Burst. */
  orb: [0xff5a0a, 0xa62a00, 0xff7c3a],
  lift: [0xff0c98, 0x94007c, 0xff6a2a],
} as const satisfies Record<string, readonly [lead: number, deep: number, glint: number]>;
export type InkId = keyof typeof INK;
