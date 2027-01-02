/** What the player does in one tick. Everything the rules know about a mouse or a controller. */
export interface InputFrame {
  /** -127 to 127: right, and forward. */
  moveX: number;
  moveY: number;
  /** Where the eyes point, in radians. Yaw 0 looks north (-z), and grows to the left. Pitch grows upward. */
  yaw: number;
  pitch: number;
  /** Which way is ahead for your feet and for flight, when somebody looks at you from behind: that line and the one your eyes aim along meet only at what you aim at. */
  way?: { yaw: number; pitch: number };
  /** How far off a mind the eyes may point and still catch it, in radians. */
  help?: number;
  /** Bits of BUTTON, set while held. */
  buttons: number;
}

export const BUTTON = {
  jump: 1, dash: 2, crouch: 4, sprint: 8, use: 16,
  /** Spike. */
  spike: 32,
  /** The power in the left hand, and the one in the right. */
  left: 64, right: 128,
  listen: 256,
  /** What Borrow takes: the next, the last, or one of the four by number. */
  next: 512, prev: 1024, one: 2048, two: 4096, three: 8192, four: 16384,
  /** Draws the gun and puts it away, and loads it. */
  gun: 32768, load: 65536,
} as const;

export const STILL: InputFrame = { moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0 };
