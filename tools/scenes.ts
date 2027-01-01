import { BUTTON, type InputFrame } from '../src/sim/input.ts';

import type { World } from '../src/sim/world.ts';

/** A fixed place to look from: the address, then what is pressed and for how many ticks. */
export interface Scene {
  query: string;
  /** Shows this page over it. */
  /** Changes the world first. It runs in the page, so it can't use anything from here. */
  before?: (world: World) => void;
  page?: 'title' | 'pause' | 'lab';
  steps?: [ticks: number, input?: Partial<InputFrame>][];
}

export const SCENES: Record<string, Scene> = {
  title: { query: '', page: 'title' },
  pause: { query: '', page: 'pause' },
  tools: { query: 'situation=three', page: 'lab' },
  plaza: { query: 'at=6,0,20,18,-2' },
  /** The view the looks are compared from. */
  corner: { query: 'at=8.6,0,20.2,17,5' },
  /** The crossing. */
  x_cross: { query: 'map=crossing&at=10,0,9.6,42,10' },
  x_south: { query: 'map=crossing&at=-10,0,44,-14,6' },
  x_west: { query: 'map=crossing&at=-60,0,8.6,-80,5' },
  x_square: { query: 'map=crossing&at=24,0,12,-115,4' },
  x_walk: { query: 'map=crossing&at=10,5.4,8,48,-4' },
  x_lobby: { query: 'map=crossing&at=-16.5,0,-12.5,60,4' },
  x_vault: { query: 'map=crossing&at=-36.6,5.4,-12,60,-4' },
  x_noodles: { query: 'map=crossing&at=7.9,0,-14.6,-68,4' },
  x_arcade: { query: 'map=crossing&at=14,5.4,-12,-45,-2' },
  x_stop: { query: 'map=crossing&at=6.2,0,26.5,-30,3' },
  x_signal: { query: 'map=crossing&at=-4.4,-0.15,15.5,8,12' },
  x_trees: { query: 'map=crossing&at=-10,0,49.5,-18,6' },
  x_tickets: { query: 'map=crossing&at=-13.5,-4.5,-9.4,52,0' },
  x_booth: { query: 'map=crossing&at=24.8,0,7.2,128,2' },
  x_beds: { query: 'map=crossing&at=-54.5,0,-32.6,-20,-14' },
  x_bed: { query: 'map=crossing&at=16,0,25.6,70,-16' },
  x_hall: { query: 'map=crossing&at=34,0,-12,-50,4' },
  x_alley: { query: 'map=crossing&at=30.5,0,-28,0,6' },
  x_mall: { query: 'map=crossing&at=17,0,32,-115,6' },
  x_roof: { query: 'map=crossing&at=18,10.8,33,-120,-2' },
  x_deck: { query: 'map=crossing&at=-18,8.1,40,40,2' },
  x_park: { query: 'map=crossing&at=-16,0,24,90,2' },
  x_station: { query: 'map=crossing&at=2,-4.5,3,-70,1' },
  x_gates: { query: 'map=crossing&at=-16,-4.5,0,-80,0' },
  x_sky: { query: 'map=crossing&at=20.75,102.8,-31,10,4' },
  x_sky_out: { query: 'map=crossing&at=15,102.8,-36,115,-12' },
  x_sky_east: { query: 'map=crossing&at=21,102.8,-38,-75,0' },
  x_sky_board: { query: 'map=crossing&at=20.75,102.8,-27.2,165,-35' },
  x_sky_sign: { query: 'map=crossing&at=6,0,24,-16,42' },
  // The square mile around it. To see many places at once, tools/eye.ts is quicker.
  x_mile_street: { query: 'map=crossing&at=-10.5,0,-214,180,1' },
  x_mile_junction: { query: 'map=crossing&at=0,0,-112,0,4' },
  x_mile_park: { query: 'map=crossing&at=-180,0,-322,0,4' },
  x_train: { query: 'map=crossing&at=8,-4.5,-8.2,-90,0' },
  market: { query: 'at=-11.5,0,17,-35,2' },
  noodle: { query: 'at=-9,0,-3,70,2' },
  inside: { query: 'at=-15.5,0,7.6,55,-4' },
  office: { query: 'at=3,0,-9.4,-15,-3' },
  upstairs: { query: 'at=-6.5,4.2,-9.6,-150,-6' },
  vault: { query: 'at=13.2,4.2,-9.2,60,-10' },
  roofs: { query: 'at=22,5.6,-1,62,-12' },
  bar: { query: 'at=-16.6,0,0.6,90,6' },
  kitchen: { query: 'at=-23.4,0,6.6,38,-2' },
  lobby: { query: 'at=3,0,-8.9,38,6' },
  chart: { query: 'at=2,0,-11,82,6' },
  break: { query: 'at=-2,0,-17,62,2' },
  stairs: { query: 'at=2.2,0,-16.6,0,34' },
  archive: { query: 'at=13,0,-16.8,55,3' },
  horn: { query: 'at=-2,4.2,-16,42,4' },
  shops: { query: 'at=-6,8.4,-14,100,-14' },
  office2: { query: 'at=20,8.1,-17,82,-12' },
  east: { query: 'at=16,0,-9,0,8' },
  back: { query: 'at=15,0,-28,88,8' },
  sea: { query: 'at=-2,8.4,-9,195,-14' },
  alley: { query: 'at=-11,0,-27,185,4' },
  /** People. Use --strip on these. */
  passer: { query: 'at=9,0,9.4,90,-4', steps: [[30]] },
  line: { query: 'situation=line&at=-5,0,15.2,0,-3', steps: [[20]] },
  line2: { query: 'situation=line&at=-1.6,0,14.9,0,-3', steps: [[20]] },
  guard: { query: 'situation=pair&at=1.6,0,-3.4,-30,-2', steps: [[20]] },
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
