import type { InputFrame } from '../src/sim/input.ts';

/** A fixed place to look from: the address, then what is pressed and for how many ticks. */
export interface Scene {
  query: string;
  /** Shows this page over it. */
  page?: 'title' | 'pause';
  steps?: [ticks: number, input?: Partial<InputFrame>][];
}

export const SCENES: Record<string, Scene> = {
  title: { query: '', page: 'title' },
  pause: { query: '', page: 'pause' },
  plaza: { query: 'at=6,0,20,18,-2' },
  /** The view the looks are compared from. */
  corner: { query: 'at=8.6,0,20.2,17,5' },
  market: { query: 'at=-11.5,0,17,-35,2' },
  noodle: { query: 'at=-9,0,-3,70,2' },
  inside: { query: 'at=-15.5,0,7.6,55,-4' },
  office: { query: 'at=3,0,-9.4,-15,-3' },
  upstairs: { query: 'at=-6.5,4.2,-9.6,-150,-6' },
  vault: { query: 'at=13.2,4.2,-9.2,60,-10' },
  roofs: { query: 'at=22,5.6,-1,62,-12' },
  sea: { query: 'at=-2,8.4,-9,195,-14' },
  alley: { query: 'at=-11,0,-27,185,4' },
};
