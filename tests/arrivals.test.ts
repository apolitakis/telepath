import { expect, it } from 'vitest';
import { Arrivals } from '../src/app/arrivals.ts';
import { CITY_DISTRICTS, CITY_HALF, partAt } from '../src/content/city/index.ts';
import { DISTRICTS } from '../src/content/mile/index.ts';
import { districtAt, waterAt } from '../src/content/island/places.ts';

type Way = (t: number) => readonly [x: number, z: number];
/** Every name that shows on a way, at 60 frames a second. Left of 0 is A, right of it is B, and past 100 C. */
const line = (x: number): string => (x < 0 ? 'A' : x < 100 ? 'B' : 'C');
function said(way: Way, seconds: number, at: (x: number, z: number) => string = line, by = new Arrivals()): string[] {
  const out: string[] = [];
  for (let t = 0; t < seconds; t += 1 / 60) {
    const [x, z] = way(t), en = at(x, z), name = by.update(en ? { en, ja: '' } : null, x, z, 1 / 60);
    if (name) out.push(name.en);
  }
  return out;
}

it('says where you start, and each new place once', () => {
  expect(said((t) => [t * 5 - 20, 0], 40)).toEqual(['A', 'B', 'C']);
});
it('keeps quiet while you zigzag along a border', () => {
  expect(said((t) => [Math.sin(t) * 9, t * 5], 200)).toEqual(['B', 'A']);
});
it('says a name again after a good while away', () => {
  expect(said((t) => [t < 20 ? -5 : t < 90 ? 5 : -5, 0], 120)).toEqual(['A', 'B', 'A']);
});
it('leaves out corners that a flight only brushes', () => {
  expect(said((t) => [t * 200 - 400, 0], 8, line)).toEqual(['A', 'C']);
});
it('says where you are after a trip on the map', () => {
  expect(said((t) => [t < 5 ? -5 : -500, 0], 10)).toEqual(['A', 'A']);
});
it('keeps the last name where a place has none', () => {
  expect(said((t) => [t * 5 - 20, 0], 30, (x) => (x > 20 && x < 40 ? '' : line(Math.min(x, 50))))).toEqual(['A', 'B']);
});

it('calls no two parts of the city the same', () => {
  const names = [...Object.values(CITY_DISTRICTS), ...DISTRICTS].map((d) => d.en);
  expect(new Set(names).size).toBe(names.length);
  for (let x = -CITY_HALF - 200; x < CITY_HALF + 400; x += 190) for (let z = -CITY_HALF - 200; z < CITY_HALF + 400; z += 190) expect(partAt(x, z).en && partAt(x, z).ja).toBeTruthy();
});
it('knows the neighborhoods of Manhattan as New Yorkers do', () => {
  const places: Record<string, readonly [x: number, z: number]> = {
    'Times Square': [-503, -936], 'Flatiron District': [97, 868], 'Central Park': [-350, -4200], SoHo: [262, 2990], 'Financial District': [-126, 4600], 'West Village': [-487, 2135], Harlem: [-607, -7483], 'The Battery': [260, 5620],
    'Greenwich Village': [80, 2200], Chelsea: [-1100, 1440], 'Meatpacking District': [-1170, 1760], Midtown: [-80, -1300], 'East Village': [1000, 1960], 'Hudson Heights': [-2330, -13000], Koreatown: [0, 90],
  };
  for (const [name, [x, z]] of Object.entries(places)) expect(districtAt(x, z), name).toBe(name);
  expect([districtAt(-2600, -2000), waterAt(-2600, -2000), waterAt(2450, 1500), waterAt(-520, -10000)]).toEqual(['', 'Hudson River', 'East River', 'Harlem River']);
  // Every step across the island at 23rd Street is somewhere.
  for (let x = -1700; x < 1200; x += 20) expect(districtAt(x, 750), String(x)).not.toBe('');
});
