import { BUTTON, type InputFrame } from '../src/sim/input.ts';

import type { World } from '../src/sim/world.ts';

/** A fixed place to look from: the address, then what is pressed and for how many ticks. */
export interface Scene {
  query: string;
  /** Shows this page over it. */
  /** Changes the world first. It runs in the page, so it can't use anything from here. */
  before?: (world: World) => void;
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
  /** People. Use --strip on these. */
  spike: { query: 'situation=pair&at=4.6,0,-2.2,0,3', steps: [[12], [40, { buttons: BUTTON.spike, pitch: 0.03 }]] },
  third: { query: 'situation=pair&at=4.6,0,-2.2,0,3', steps: [[12], [40, { buttons: BUTTON.spike, pitch: 0.03 }], [30, { buttons: BUTTON.spike, pitch: 0.03 }]] },
  noticed: { query: 'situation=pair&at=1,0,3,-20,0', steps: [[60]] },
  aimed: { query: 'situation=pair&at=-6,0,3,-20,0', steps: [[170]] },
  believed: {
    query: 'situation=pair&at=11.6,0,-1.5,75,-4',
    before: (w) => {
      for (const p of w.people) p.mind.where.set(0, { who: 0, x: 5, y: 0, z: -1, low: 0, sure: 0.95, tick: 40, lie: true });
    },
    steps: [[34, { buttons: BUTTON.crouch }]],
  },
  listen: { query: 'situation=pair&at=1,0,2,0,0', steps: [[30, { buttons: BUTTON.listen }]] },
};
