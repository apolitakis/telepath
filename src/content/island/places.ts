/**
 * Neighborhoods, landmarks, parks and waters of the island, for its map. Meters in the island's own frame, where -z is uptown
 * (docs/MANHATTAN.md). Positions come from where streets cross. Neighborhoods have edges along streets, roughly, since nobody agrees on them.
 */
export interface IslandPlace {
  name: string;
  x: number; z: number;
  kind: 'district' | 'landmark' | 'park' | 'water';
  /** The edges of a neighborhood, or of the largest park: west, uptown, east, downtown. */
  box?: readonly [x0: number, z0: number, x1: number, z1: number];
}
const district = (name: string, x: number, z: number, box: NonNullable<IslandPlace['box']>): IslandPlace => ({ name, x, z, kind: 'district', box });
const landmark = (name: string, x: number, z: number): IslandPlace => ({ name, x, z, kind: 'landmark' });
const park = (name: string, x: number, z: number): IslandPlace => ({ name, x, z, kind: 'park' });
const water = (name: string, x: number, z: number): IslandPlace => ({ name, x, z, kind: 'water' });

/** The larger and better known come first: where names would meet, the first one shows. Where edges overlap, the first one counts. */
export const ISLAND_PLACES: readonly IslandPlace[] = [
  { name: 'Central Park', x: -350, z: -4200, kind: 'park', box: [-778, -6229, 82, -2062] },
  landmark('Brooklyn Bridge', 660, 4360),
  landmark('George Washington Bridge', -1700, -11700),
  landmark('Manhattan Bridge', 1031, 3625),
  landmark('Williamsburg Bridge', 1660, 2960),
  landmark('Queensboro Bridge', 990, -2140),
  landmark('Triborough Bridge', 2090, -6030),
  landmark('Hell Gate Bridge', 2480, -6000),
  district('Midtown', -100, -1600, [-777, -2062, 549, -692]),
  district('Harlem', -500, -7900, [-1300, -9800, 82, -6229]),
  district('Upper West Side', -1350, -3450, [-2100, -6229, -777, -3101]),
  district('Yorkville', 1100, -4450, [700, -5070, 1600, -3677]),
  district('Upper East Side', 620, -3300, [82, -5070, 1500, -2062]),
  district('Financial District', 380, 4750, [-230, 4200, 1300, 5900]),
  district('Chelsea', -950, 1150, [-1900, 430, -230, 1527]),
  district('Washington Heights', -1850, -11200, [-2700, -13760, -900, -9800]),
  district('Inwood', -2150, -14500, [-2900, -16400, -1200, -13760]),
  district('SoHo', 100, 3000, [-260, 2660, 500, 3400]),
  district('Tribeca', -100, 3800, [-400, 3400, 319, 4200]),
  district('Greenwich Village', 20, 2300, [-230, 1527, 420, 2660]),
  district('West Village', -600, 2000, [-1300, 1527, -230, 2700]),
  district('East Village', 1200, 2000, [700, 1527, 1900, 2640]),
  district('Lower East Side', 1350, 3000, [900, 2640, 1900, 3750]),
  district('Chinatown', 850, 3700, [600, 3400, 1100, 4100]),
  district('Little Italy', 690, 3350, [500, 3150, 900, 3400]),
  district('Nolita', 650, 2900, [500, 2640, 900, 3150]),
  district('NoHo', 520, 2400, [420, 2100, 700, 2640]),
  district('Two Bridges', 1350, 4100, [1100, 3750, 1800, 4500]),
  district('Battery Park City', -380, 4900, [-700, 4100, -230, 5500]),
  district('Flatiron District', -40, 1200, [-230, 750, 383, 1527]),
  district('Gramercy', 700, 1250, [383, 750, 1400, 1527]),
  district('Koreatown', -80, 90, [-230, -52, 82, 250]),
  district('NoMad', 60, 450, [-230, -52, 383, 750]),
  district('Kips Bay', 950, 380, [549, -52, 1450, 750]),
  district('Murray Hill', 500, -330, [82, -692, 1300, -52]),
  district('Garment District', -640, -400, [-1052, -692, -230, -52]),
  district('Hudson Yards', -1450, -200, [-1900, -692, -1052, 430]),
  district('Hell’s Kitchen', -1250, -1450, [-2000, -2062, -777, -692]),
  district('Turtle Bay', 950, -1150, [549, -2062, 1400, -692]),
  district('Lincoln Square', -1150, -2600, [-1900, -3101, -777, -2062]),
  district('East Harlem', 650, -6300, [82, -7800, 1500, -5070]),
  district('Morningside Heights', -1500, -6850, [-2100, -7660, -1200, -6229]),

  landmark('Times Square', -503, -936),
  landmark('Empire State Building', 20, 15),
  landmark('Grand Central', 409, -686),
  landmark('Rockefeller Center', -80, -1300),
  landmark('World Trade Center', -126, 4600),
  landmark('Wall Street', 393, 5048),
  landmark('Flatiron Building', 97, 868),
  landmark('Chrysler Building', 620, -720),
  landmark('Columbus Circle', -790, -2060),
  landmark('Union Square', 290, 1420),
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

/** The neighborhood a place lies in, or nothing. */
export function districtAt(x: number, z: number): string {
  return ISLAND_PLACES.find((p) => p.box && x >= p.box[0] && z >= p.box[1] && x < p.box[2] && z < p.box[3])?.name ?? '';
}
