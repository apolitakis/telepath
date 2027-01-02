import HOODS from './hoods.json' with { type: 'json' };
import type { Name } from '../mile/names.ts';
import { CELL, islandChart, X0, Z0 } from './index.ts';

/**
 * Neighborhoods, landmarks, parks and waters of the island, for its map. Meters in the island's own frame, where -z is uptown
 * (docs/MANHATTAN.md). Positions come from where streets cross. Neighborhoods come from the city's planners and OpenStreetMap, by way of
 * tools/manhattan/hoods.py.
 */
export interface IslandPlace {
  name: string;
  x: number; z: number;
  kind: 'district' | 'landmark' | 'park' | 'water';
}
const landmark = (name: string, x: number, z: number): IslandPlace => ({ name, x, z, kind: 'landmark' });
const park = (name: string, x: number, z: number): IslandPlace => ({ name, x, z, kind: 'park' });
const water = (name: string, x: number, z: number): IslandPlace => ({ name, x, z, kind: 'water' });

/** Parks that the planners count as an area of their own. */
const GREENS = new Set(['Central Park', 'Highbridge Park']);
/** Where the map has no name, since nobody can arrive there or the list below has a better spot for it. */
const OUT = new Set(['Inwood Hill Park', 'Governors Island', 'Ellis Island', 'Liberty Island', 'Randall’s Island', 'Marble Hill']);
/** Those that everybody has heard of, for the map. */
const KNOWN = ['Central Park', 'Midtown', 'Harlem', 'Upper West Side', 'Upper East Side', 'Financial District', 'Chelsea', 'SoHo', 'Times Square', 'East Village', 'Greenwich Village', 'Tribeca', 'Lower East Side', 'Chinatown', 'West Village', 'Washington Heights', 'Inwood'];
/** The known and the larger ones come first: where names would meet, the first one shows. */
const AREAS = [...KNOWN.flatMap((n) => HOODS.filter((h) => h.name === n)), ...HOODS.toReversed().filter((h) => !KNOWN.includes(h.name))].filter((h) => !OUT.has(h.name)).map(({ name, at: [x, z] }): IslandPlace => ({ name, x, z, kind: GREENS.has(name) ? 'park' : 'district' }));

export const ISLAND_PLACES: readonly IslandPlace[] = [
  ...AREAS,
  landmark('Brooklyn Bridge', 660, 4360),
  landmark('George Washington Bridge', -1700, -11700),
  landmark('Manhattan Bridge', 1031, 3625),
  landmark('Williamsburg Bridge', 1660, 2960),
  landmark('Queensboro Bridge', 990, -2140),
  landmark('Triborough Bridge', 2090, -6030),
  landmark('Hell Gate Bridge', 2480, -6000),

  landmark('Empire State Building', 20, 15),
  landmark('Grand Central', 409, -686),
  landmark('Rockefeller Center', -80, -1300),
  landmark('World Trade Center', -126, 4600),
  landmark('Wall Street', 393, 5048),
  landmark('Flatiron Building', 97, 868),
  landmark('Chrysler Building', 620, -720),
  landmark('Columbus Circle', -790, -2060),
  landmark('Penn Station', -640, 110),
  landmark('Public Library', 30, -640),
  landmark('Lincoln Center', -1220, -2480),
  landmark('Metropolitan Museum', 10, -3925),
  landmark('Natural History Museum', -860, -3760),
  landmark('Guggenheim Museum', 130, -4460),
  landmark('United Nations', 1270, -950),
  landmark('City Hall', 470, 4290),
  landmark('South Street Seaport', 930, 4800),
  landmark('Columbia University', -1500, -6680),
  landmark('Apollo Theater', -590, -7440),
  landmark('Whitney Museum', -1170, 1760),
  landmark('Chelsea Market', -1100, 1440),
  landmark('The Cloisters', -2330, -13000),

  park('Bryant Park', -102, -604),
  park('Washington Square Park', 80, 2200),
  park('Battery Park', 260, 5620),
  park('Madison Square Park', 170, 720),
  park('Tompkins Square Park', 1480, 1960),
  park('Riverside Park', -1800, -5000),
  park('Morningside Park', -1200, -6750),
  park('Marcus Garvey Park', 0, -7150),
  park('Fort Tryon Park', -2250, -12600),
  park('Inwood Hill Park', -2350, -14650),

  water('Hudson River', -2600, -2000),
  water('East River', 2450, 1500),
  water('Harlem River', -520, -10000),
];

/** The outlines with the square each one fits in, the smallest neighborhood first. */
const EDGES = HOODS.flatMap(({ name, rings }) => rings.map((at) => {
  const [x, z] = [at.filter((_, n) => n % 2 === 0), at.filter((_, n) => n % 2 === 1)];
  return { name, at, x0: Math.min(...x), x1: Math.max(...x), z0: Math.min(...z), z1: Math.max(...z) };
}));
/** The neighborhood a place lies in, or nothing out on the water. */
export function districtAt(x: number, z: number): string {
  for (const { name, at, x0, x1, z0, z1 } of EDGES) {
    if (x < x0 || x > x1 || z < z0 || z > z1) continue;
    let odd = false;
    for (let n = 0, m = at.length - 2; n < at.length; m = n, n += 2) if (at[n + 1] > z !== at[m + 1] > z && x < at[n] + ((z - at[n + 1]) / (at[m + 1] - at[n + 1])) * (at[m] - at[n])) odd = !odd;
    if (odd) return name;
  }
  return '';
}
/** What lies off the shore there. */
export const waterAt = (x: number, z: number): string => (z > 5900 ? 'Upper Bay' : x < (z < -9000 ? -1500 : 0) ? 'Hudson River' : z < -6500 ? 'Harlem River' : 'East River');
/** What to call the place you are in: a neighborhood, or the water under you. Nothing on a strip of shore that belongs to nobody. */
export function hoodAt(x: number, z: number): Name | null {
  const { cells, wide, long } = islandChart();
  const [i, k] = [Math.floor((x - X0) / CELL), Math.floor((z - Z0) / CELL)];
  const en = districtAt(x, z) || (i >= 0 && k >= 0 && i < wide && k < long && cells[k * wide + i] ? '' : waterAt(x, z));
  return en ? { en, ja: '' } : null;
}
