import type { Box } from './shape.ts';
import { landedBoxes, standing, type Landed, type Stop } from './traffic.ts';

/** Cars around the plaza: two that sleep on roofs, one by the trees, and two that come down from the lanes beside the block and go again. */
export const PLAZA_LANDED: readonly Landed[] = [
  { kind: 'wedge', coat: 12, at: [-12.6, 0, 18.3], turn: 180, lit: 0.05 },
  { kind: 'swan', coat: 7, at: [-17.3, 5.2, -14.4], turn: 0, lit: 0.05 },
  { kind: 'swan', coat: 5, at: [21.4, 5.6, -12.4], turn: 180, lit: 0.4 },
];
export const PLAZA_STOPS: readonly Stop[] = [
  { kind: 'hailer', coat: 13, at: [-22.2, 5.2, -14.6], turn: 0, aside: 0, lane: -13.8, steep: true, up: 33.5, from: 215, to: 245, speed: 22, wait: 34, phase: 0.1 },
  { kind: 'barge', coat: 0, at: [26, 5.6, -12.6], turn: 180, aside: 0, lane: -10.5, steep: true, up: 37.5, from: 242, to: 217, speed: 24, wait: 48, phase: 0.55 },
];
export const PLAZA_HULLS: readonly Box[] = PLAZA_LANDED.flatMap(({ kind, at, turn }) => landedBoxes(kind, at, turn));
export const plazaComes = (time: number, x: number, y: number, z: number): Box[] => standing(PLAZA_STOPS, time, x, y, z, 24);
