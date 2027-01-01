import type { House } from './plan.ts';

/** The fronts of a house: where each begins, its turn, and how long it is. In the order north, east, south, west. */
export const frontsOf = ({ x0, z0, x1, z1 }: House): readonly (readonly [x: number, z: number, turn: number, long: number])[] =>
  [[x1, z0, 180, x1 - x0], [x1, z1, 90, z1 - z0], [x0, z1, 0, x1 - x0], [x0, z0, -90, z1 - z0]];
/** A place on a front: so far along it, and so far out. */
export const onSide = ([x, z, turn]: readonly [number, number, number, number], along: number, out: number): [x: number, z: number] => {
  const a = (turn * Math.PI) / 180;
  return [x + along * Math.cos(a) + out * Math.sin(a), z - along * Math.sin(a) + out * Math.cos(a)];
};
