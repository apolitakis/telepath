import { chrysler } from './chrysler.ts';
import type { Landmark } from './common.ts';
import { empire } from './empire.ts';
import { flatiron } from './flatiron.ts';
import { slabTower, terminal } from './terminal.ts';
import { trade } from './trade.ts';

export type { Landmark } from './common.ts';
/** The famous houses, by the city's number of each building. */
export const LANDMARKS: ReadonlyMap<number, Landmark> = new Map([
  [1015862, empire],
  [1036156, chrysler],
  [1088469, trade],
  [1016278, flatiron],
  [1035381, terminal],
  [1085630, slabTower],
]);
