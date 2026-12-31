import { Color, Vector3 } from 'three';
import raw from './assets/lights.json';

/** The signs and lamps that light the corner, as flat shapes: middle, half its width, half its height, color. */
export interface Lamp { at: Vector3; right: Vector3; up: Vector3; color: Vector3; oneSided: number }
export const LAMPS: Lamp[] = (raw as [number[], number[], number[], number[], number][]).map(([at, right, up, color, one]) => ({
  at: new Vector3(...at), right: new Vector3(...right), up: new Vector3(...up), color: new Vector3(...color), oneSided: one,
}));

/** How much brighter the light on things is than what was baked, so that a tube and the wall beside it both fit one picture. */
export const GAIN = 5;

/** Neon by number, as in signs.py. */
export const NEON = [new Color(1, 0.055, 0.16), new Color(1, 0.62, 0.3), new Color(1, 0.36, 0.04), new Color(1, 0.72, 0.42)].map((c, i) => c.multiplyScalar([6, 4.2, 5.5, 4][i]));

/** Bare lamps by number, as lit_as() in city.py names them. */
export const GLOW = [
  [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1], [17, 10, 4.6], [3.6, 4.4, 4], [2.2, 2.7, 2.8], [16, 5, 2.2], [40, 22, 9], [4.2, 3.6, 2.5],
  [0.3, 3, 1.6], [2.9, 2.6, 2.1], [9, 5.6, 2.8], [2.2, 2.6, 2.4], [9, 4.6, 1.2], [9, 0.5, 0.25], [0.3, 2.2, 3], [3, 1.6, 0.5], [2.6, 0.4, 0.9],
] as const;

/** Paint colors by number, as TINTS in shapes.py. Paint is dull and dirty here: the light brings the color. */
export const TINTS = [
  [1, 1, 1], [0.95, 0.95, 0.9], [0.72, 0.66, 0.5], [0.4, 0.42, 0.42], [0.09, 0.095, 0.1], [0.022, 0.022, 0.025], [0.09, 0.18, 0.14], [0.08, 0.14, 0.24],
  [0.5, 0.025, 0.02], [0.6, 0.38, 0.05], [0.07, 0.22, 0.22], [0.13, 0.065, 0.03], [0.62, 0.63, 0.64], [0.7, 0.24, 0.03], [0.6, 0.2, 0.25], [0.12, 0.125, 0.13],
] as const;
