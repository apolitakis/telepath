/**
 * Doors into places one can go into, and the elevators in there. Each is a line of numbers, and everything else follows from it: what blocks the way,
 * what opens, and how src/render/entrances.ts draws it. docs/LANDMARKS.md says how to add one.
 */
import { box, type Box, type DoorDef } from './shape.ts';
import type { LiftDef, LiftFront } from '../sim/types.ts';

/** Doors that fill a hole in a wall. `x`, `y`, `z` is the middle of their sill and `turn` the way they look, out to the street: degrees from +z. */
export interface Entrance {
  id: string;
  x: number; y: number; z: number;
  turn: number;
  wide: number; high: number;
  /** The landmark it belongs to. */
  lot?: string;
  /** The color of its frame, and of the lit strip over it. */
  metal: number;
  light: number;
  /** One leaf instead of two. */
  leaves?: 1 | 2;
  /** A pane that doesn't open. */
  fixed?: boolean;
  /** A plain door without glass. */
  solid?: number;
  locked?: boolean;
  room?: readonly [x: number, z: number];
}

/** An elevator's doors as they are drawn. */
export interface Front extends LiftFront {
  lot?: string;
  metal: number;
  light: number;
  /** How far the leaves that the tower already has stand out of its wall, if they do. */
  proud?: number;
  /** Nothing is there yet: it brings its own frame and leaves, and lies this far in front of the wall. */
  bare?: number;
  /** Nor is there a wall. The shaft stands in the open and is this deep. */
  house?: number;
  /** Paint on that shaft instead of bare steel. */
  paint?: number;
}
export interface Lift extends LiftDef { stops: readonly { name: string; fronts: readonly Front[] }[] }

const JAMB = 0.06, LEAF = 1.2, TALL = 2.5;
const RAD = Math.PI / 180;

/** How a hole is filled: leaves in the middle, glass beside them where it is wide, and glass over them where it is high. */
export interface Filling { many: 0 | 1 | 2; leaf: number; side: number; tall: number; over: number; inner: number }
export function filling({ wide, high, leaves = 2, fixed }: Pick<Entrance, 'wide' | 'high' | 'leaves' | 'fixed'>): Filling {
  const inner = wide - 2 * JAMB, top = high - 0.07;
  if (fixed) return { many: 0, leaf: 0, side: inner, tall: top, over: 0, inner };
  let leaf = Math.min(LEAF, inner / leaves), side = (inner - leaf * leaves) / 2;
  if (side < 0.15) [leaf, side] = [inner / leaves, 0];
  const over = high > TALL + 0.35 ? top - TALL - 0.06 : 0;
  return { many: leaves, leaf, side, tall: over ? TALL : top, over, inner };
}

/** From a place on the wall to one in the world: `a` along it, to the right of somebody who looks at it, and `out` toward them. */
export const along = ({ x, z, turn }: { x: number; z: number; turn: number }, a: number, out = 0): [x: number, z: number] => {
  const [s, c] = [Math.sin(turn * RAD), Math.cos(turn * RAD)];
  return [x + a * c + out * s, z - a * s + out * c];
};

/** An upright slab at any angle, from `a0` to `a1` along the wall and from `o0` to `o1` out of it. */
function slab(at: { x: number; z: number; turn: number }, a0: number, a1: number, o0: number, o1: number, y0: number, y1: number, clear: boolean): Box {
  const p = [along(at, a0, o1), along(at, a1, o1), along(at, a1, o0), along(at, a0, o0)];
  const [xs, zs] = [p.map((q) => q[0]), p.map((q) => q[1])];
  const plan = at.turn % 90 ? p.flat() : undefined;
  return box(Math.min(...xs), y0, Math.min(...zs), Math.max(...xs), y1, Math.max(...zs), clear ? 'glass' : 'metal', { hidden: true, ...(clear && { clear }), ...(plan && { plan }) });
}

const THICK = 0.05;
/** The leaves, which open. */
export function doorsOf(entrances: readonly Entrance[]): DoorDef[] {
  return entrances.filter((e) => !e.fixed).map((e) => {
    const { many, leaf, tall } = filling(e), half = (many * leaf) / 2;
    const { x0, y0, z0, x1, y1, z1, plan } = slab(e, -half, half, -THICK, THICK, e.y, e.y + tall, true);
    return { id: e.id, x0, y0, z0, x1, y1, z1, ...(plan && { plan }), ...(e.solid === undefined && { clear: true }), ...(many === 2 && { pair: { turn: e.turn, wide: 2 * half } }), ...(e.locked && { locked: true }), ...(e.room && { room: e.room }) };
  });
}
/** The glass around the leaves, which stays. */
export function panesOf(entrances: readonly Entrance[]): Box[] {
  return entrances.flatMap((e) => {
    const { many, leaf, side, tall, over, inner } = filling(e), half = (many * leaf) / 2, top = e.y + tall;
    if (!many) return [slab(e, -inner / 2, inner / 2, -THICK, THICK, e.y, top, true)];
    return [
      ...(side ? [slab(e, -inner / 2, -half, -THICK, THICK, e.y, top, true), slab(e, half, inner / 2, -THICK, THICK, e.y, top, true)] : []),
      ...(over ? [slab(e, -e.wide / 2, e.wide / 2, -THICK, THICK, top, e.y + e.high, true)] : []),
    ];
  });
}
/** How much wider and higher than its doors a shaft in the open is. */
export const SHAFT = { side: 0.42, top: 0.62 } as const;
/** Shafts that stand in the open. */
export function shaftsOf(lifts: readonly Lift[]): Box[] {
  return lifts.flatMap((l) => l.stops.flatMap((s) => s.fronts.flatMap((f) => (f.house ? [slab(f, -f.wide / 2 - SHAFT.side, f.wide / 2 + SHAFT.side, -f.house, 0, f.y - 0.1, f.y + f.high + SHAFT.top, false)] : []))));
}

/** The same things for somebody who stands `at` a landmark's middle. */
export const moved = <T extends { x: number; z: number }>(t: T, [x, z]: readonly [number, number]): T => ({ ...t, x: t.x + x, z: t.z + z });
