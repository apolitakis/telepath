import { describe, expect, it } from 'vitest';
import { DISTRICT, DISTRICT_DOORS, DISTRICT_PRIZE, DISTRICT_START, DEEP, WALK, PODIUM, DECK_TOP, HALL_ROOF } from '../src/content/district.ts';
import { Walker, type Waypoint } from '../src/sim/walker.ts';
import { createWorld, step, type Place } from '../src/sim/world.ts';

const PLACE: Place = { boxes: DISTRICT, doors: DISTRICT_DOORS, start: DISTRICT_START, reach: [-68, -56, 68, 56, 12] };
const at = (x: number, y: number, z: number, how?: Waypoint['how']): Waypoint => ({ x, y, z, how });

/** Places that anybody can walk to from the station's mouth, without jumping or opening a lock. */
const SPOTS: Record<string, [number, number, number]> = {
  'station hall': [-14, DEEP, 0], 'platform': [30, DEEP, 1], 'the train': [10, DEEP, -7.6], 'north-west sidewalk': [-44, 0, -8.6], 'north-east sidewalk': [9.6, 0, -38],
  'skywalk, north': [0, WALK, -8.5], 'skywalk, south': [0, WALK, 8.5], 'skywalk, west': [-10, WALK, 0], 'skywalk, east': [10, WALK, 0],
  'Registry lobby': [-20, 0, -13], 'Registry, behind the gates': [-22, 0, -22], 'Registry gallery': [-30, WALK, -32], 'guard room': [-39, 0, -28], 'Registry landing': [-15, WALK, -14],
  'Registry roof garden': [-14, PODIUM, -28], 'service alley': [-30, 0, -35.5], 'park': [-54, 0, -32],
  'noodle shop': [16, 0, -17], 'arcade': [20, WALK, -21], 'arcade roof': [20, 9, -18], 'covered market': [47, 0, -20], 'alley A': [30, 0, -12], 'alley B': [40, 0, -27.5], 'alley C': [47.5, 0, -47], 'fire escape roof': [42, DECK_TOP, -34],
  'station square': [30, 0, 21], 'under the stilts': [56, 0, 16], 'mall': [22, 0, 36], 'mall, upstairs': [40, WALK, 34], 'mall shop': [20, 0, 48], 'mall roof': [30, PODIUM, 45],
  'parking, ground': [-20, 0, 40], 'parking, second deck': [-36, 2.7, 20], 'parking, third deck': [-20, WALK, 30], 'parking, top': [-30, DECK_TOP, 44],
  'north way around': [0, -0.15, -53], 'south way around': [0, -0.15, 53], 'west way around': [-65, 0, 0], 'east way around': [65, 0, 0],
};

/** And ways that take a jump, a climb or a crawl. */
const ROUTES: Record<string, { from: Waypoint; way: Waypoint[] }> = {
  'over the avenue, arcade roof to Registry roof': { from: at(20, 9, -23.8), way: [at(17.4, 9, -23.8), at(12, PODIUM, -23.8), at(-13.4, PODIUM, -23.8)] },
  'over the avenue, top deck to mall roof': { from: at(-22, DECK_TOP, 45.8), way: [at(-19.6, DECK_TOP, 45.8), at(-13.8, PODIUM, 45.8), at(16, PODIUM, 45.8)] },
  'market roof to arcade roof': { from: at(38, HALL_ROOF, -19.8), way: [at(35.4, HALL_ROOF, -19.8), at(32, 9, -19.8), at(27.5, 9, -19.8)] },
  'fire escape roof to market roof': { from: at(36.4, DECK_TOP, -32), way: [at(36.4, DECK_TOP, -27), at(36.4, HALL_ROOF, -24)] },
  'ledge to the Registry window': { from: at(-17.6, WALK, -9.2), way: [at(-18.5, WALK, -10.2), at(-39.3, WALK, -10.2), at(-39.3, WALK, -11.6)] },
};

describe('the crossing', () => {
  const world = createWorld(PLACE, 'district');
  it('starts in a free place', () => expect(world.space.fits(DISTRICT_START.x, 0, DISTRICT_START.z, 0.3, 1.75)).toBe(true));
  it.each(Object.entries(SPOTS))('can be walked to: %s', (_, [x, y, z]) => {
    const i = world.paths.node(x, y, z);
    expect(i >= 0 && Math.abs(world.paths.nodes[i].y - y)).toBeLessThan(0.4);
    expect(world.paths.find(DISTRICT_START, { x, y, z })).not.toBeNull();
  });
  it('keeps the prize behind a lock', () => {
    const inside = { x: DISTRICT_PRIZE.x, y: WALK, z: DISTRICT_PRIZE.z - 1.6 };
    expect(world.paths.find(DISTRICT_START, inside)).toBeNull();
    expect(world.paths.find(DISTRICT_START, inside, true)).not.toBeNull();
  });
  it.each(Object.entries(ROUTES))('%s', (_, { from, way }) => {
    const w = createWorld({ ...PLACE, start: { ...from, yaw: 0 } }, 'routes', undefined, undefined, world);
    const walker = new Walker(way);
    for (let i = 0; i < 60 * 14 && !walker.done; i++) step(w, walker.read(w.player));
    const p = w.player;
    expect(walker.done, `stopped at ${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)} on the way to ${JSON.stringify(walker.next)}`).toBe(true);
  });
});
