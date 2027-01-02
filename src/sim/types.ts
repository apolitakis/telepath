/** Shapes shared by the rules and everything that is written down as data. Meters, y up, +x east, +z south. */

/** What a surface is made of. Each look decides how that is painted. */
export type Skin =
  | 'paving' | 'road' | 'plaster' | 'plaster2' | 'plaster3' | 'trim' | 'tile' | 'floor' | 'wood' | 'counter'
  | 'metal' | 'pipe' | 'roof' | 'glass' | 'cloth' | 'cloth2' | 'crate' | 'planter' | 'leaf' | 'sign' | 'screen' | 'prize' | 'lamp';

export interface Box {
  x0: number; y0: number; z0: number;
  x1: number; y1: number; z1: number;
  skin: Skin;
  /** People and bodies go through it, such as cloth and leaves. */
  soft?: boolean;
  /** It can be seen and shot through, such as glass and railings. */
  clear?: boolean;
  /** It is in the way and never drawn. */
  hidden?: boolean;
  /** Furniture. The night city draws its own in this place. */
  own?: boolean;
  /** Its shape from above, where its sides aren't square to the map: corners x, z, x, z and so on, round an outline without dents. The corners above hold all of it. */
  plan?: readonly number[];
  /** Its top leans: how much it climbs for each meter along x and along z. y1 is its highest corner. */
  tilt?: readonly [x: number, z: number];
}

/** A door swings around one of its posts. It blocks bodies, eyes and wires while it is shut. */
export interface DoorDef {
  id: string;
  /** The hole it fills, shut. */
  x0: number; z0: number; x1: number; z1: number;
  y0: number; y1: number;
  /** Only somebody with a key opens it. */
  locked?: boolean;
  /** Which way the room lies that a lock guards. From in there anybody can open it. */
  room?: readonly [x: number, z: number];
  /** It can be seen and shot through. */
  clear?: boolean;
  /** Where it stands at an angle to the map, its shape from above, as in Box. The corners above hold all of it. */
  plan?: readonly number[];
  /** Two leaves that meet in the middle and swing away from whoever opens them: which way they look, in degrees from +z, and how wide both are together. */
  pair?: { turn: number; wide: number };
}

/** The doors of an elevator in a wall: the middle of their sill, and which way they look, in degrees from +z. */
export interface LiftFront {
  x: number; y: number; z: number;
  turn: number;
  wide: number; high: number;
}
/** An elevator takes you from any of its doors on one floor to the first of those on the next floor up, and from the top floor back down. */
export interface LiftDef {
  id: string;
  stops: readonly { name: string; fronts: readonly LiftFront[] }[];
}
