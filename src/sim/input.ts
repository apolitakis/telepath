/** What the player does in one tick. Everything the rules know about a mouse or a controller. */
export interface InputFrame {
  /** -127 to 127: right, and forward. */
  moveX: number;
  moveY: number;
  /** Where the eyes point, in radians. Yaw 0 looks north (-z), and grows to the left. Pitch grows upward. */
  yaw: number;
  pitch: number;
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
  gun: 32768, load: 65536, orb: 131072,
  /**
   * With a key for each power: the stream alone, the burst without the stream that follows when it's held, stopping bullets and
   * lifting somebody, which are both `left` on a controller, and coming down hard.
   */
  pour: 1 << 18, burst: 1 << 19, stop: 1 << 20, lift: 1 << 21, slam: 1 << 22,
} as const;
/** Everything that asks something of one hand. */
export const ASKS = { left: BUTTON.left | BUTTON.stop | BUTTON.lift, right: BUTTON.right | BUTTON.burst } as const;

export const STILL: InputFrame = { moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0 };
