/** The landmarks one can visit, and where to stand to see them. Heights and places are in meters from the middle of each one's own block. */
export type P3 = readonly [x: number, y: number, z: number];
export interface View {
  /** Where somebody starts to walk, if the picture is taken from a place without a floor. */
  feet?: P3;
  name: string;
  /** Where the eye is, and what it looks at. */
  at: P3;
  to: P3;
  fov?: number;
  /** Circles around what it looks at when one drags, instead of looking around. */
  around?: boolean;
}
/** A room with light of its own, known finely, and what shines in it. */
export interface Room { lo: P3; hi: P3; cell: number; /** Where its reflections are taken from. */ eye: P3; /** Floors and water that mirror, as heights. */ floors: readonly number[]; /** Under a roof, so there's no drizzle in its air. */ closed?: boolean }
export interface Landmark {
  id: string;
  name: string;
  own: string;
  /** The real building it learned from. */
  from: string;
  high: number;
  line: string;
  /** The middle of its block, and half of its width and depth. */
  at: readonly [x: number, z: number];
  half: readonly [x: number, z: number];
  /** Meters between readings of the light around it. */
  cell: number;
  rooms: readonly Room[];
  /** Where the light around it is read, if not from the ground to over its top. */
  air?: { lo: P3; hi: P3 };
  /** Its light comes from paper lanterns and its color from paint, so nothing of it sleeps as neon does at the start of the game. */
  awake?: boolean;
  views: readonly View[];
  /** Openings that throw light on the street: middle, turn, width, height and color. */
  spills: readonly (readonly [at: P3, yaw: number, wide: number, high: number, color: number, much: number])[];
}
