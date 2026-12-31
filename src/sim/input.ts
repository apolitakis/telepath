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
} as const;

export const STILL: InputFrame = { moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0 };
