/** What a map is. The game holds several and draws one: the plaza with the roof across its canal, and the crossing. */
import type { Entrance, Lift } from './entrances.ts';
import type { Box, DoorDef } from './shape.ts';
import type { Prop, Shine, Tower, Wear } from './night.ts';
import type { Landed, Stop } from './traffic.ts';

type V3 = readonly [number, number, number];

/** How light is kept on the boxes' sides: texels a meter, how wide the picture is, and how many texels one side may have at most. */
export interface Sheet {
  density: number;
  width: number;
  most: number;
  /** Whether anything below the ground is ever seen. */
  deep: boolean;
  /** Boxes that start south of this line come last. */
  between: number;
}

/** Points in the air that know how much light arrives from where. */
export interface Grid { x0: number; y0: number; z0: number; cell: number; nx: number; ny: number; nz: number }

/** A room, what covers it, and the color of its lamps. */
export interface AreaRoom { id: string; lo: V3; hi: V3; wall: Wear; floor: Wear; ceiling: Wear; lamp: number; power: number }

export interface Lane { at: V3; way: number; long: number; speed: number; cars: number; /** It has no end: its cars are always those around you. Says how large they are at a place along it, 0 to 1. */ open?: (along: number) => number; /** How far from its middle its cars are gone, if that is before its end. */ ends?: number }

export interface Area {
  id: string;
  boxes: readonly Box[];
  doors: readonly DoorDef[];
  /** Doors and elevators that are drawn by src/render/entrances.ts. Those among `doors` too, where a map has any here. */
  entrances?: readonly Entrance[];
  lifts?: readonly Lift[];
  sheet: Sheet;
  /** One grid, or two with a line between them, by z. Both have the same width and height. */
  grids: readonly Grid[];
  /** A room over the ground that brings its own light, in the city's meters. Its readings come from Lots, see `furnish` in src/render/light.ts. */
  home?: { lo: readonly [number, number, number]; hi: readonly [number, number, number] };
  between: number;
  /** Or by height: over this line the second grid counts. */
  high?: number;
  /** Rooms inside others come first. */
  rooms: readonly AreaRoom[];
  /** Places with a roof over them, where nothing mirrors the open street. Ten at most. */
  under: readonly (readonly [lo: V3, hi: V3])[];
  /** The street as one big room, for mirrors: its corners, and from where it is seen. */
  mirror: (y: number, z: number) => { lo: V3; hi: V3; eye: V3 };
  /** How high the wet ground lies for somebody who stands here. */
  wet: (y: number, z: number, x: number) => number;
  /** Half the square of ground that shadow maps cover, and its middle. */
  shade: { half: number; x: number; z: number };
  shines: readonly Shine[];
  props: readonly Prop[];
  vents: readonly (readonly [x: number, y: number, z: number, wide: number, high: number, much: number])[];
  mists: readonly (readonly [x: number, y: number, z: number, wide: number, high: number, much: number])[];
  lanes: readonly Lane[];
  /** Cars that have landed, and those that come and go. The square mile has its own. */
  landed?: readonly Landed[];
  stops?: readonly Stop[];
  farSigns: readonly (readonly [x: number, y: number, z: number, wide: number, high: number, yaw: number, color: number | null])[];
  towers: readonly Tower[];
  /** The middle of what is walked on. Towers near it are drawn in full. */
  middle: readonly [x: number, z: number];
  /** The square mile of src/content/mile lies around it. */
  mile?: boolean;
  /** The real island of src/content/island lies around it instead, and none of its light was baked. */
  island?: boolean;
  canal?: { y: number; z0: number; z1: number; wide: number };
}

/** A room nobody is ever in, for shaders that ask about rooms on ground that has none. */
export const NOWHERE: AreaRoom = {
  id: 'nowhere', lo: [1e6, 1e6, 1e6], hi: [1e6, 1e6, 1e6], wall: { of: 'dirty_concrete', bright: 1 }, floor: { of: 'dirty_concrete', bright: 1 }, ceiling: { of: 'dirty_concrete', bright: 1 }, lamp: 0xffffff, power: 0,
};
