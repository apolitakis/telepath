import type { Lane } from '../area.ts';
import { CITY_HALF, landAt, TILE, TILES } from './districts.ts';
import { avenues } from './streets.ts';

/** How long a stretch of an avenue is before its cars begin again. The one you see is always the one around you. */
const STRETCH = 1500;

/** Whether the city goes on, on either side of an avenue, along one tile. The square mile has lanes of its own. */
const goesOn = (way: 'ns' | 'ew', k: number, along: number): boolean => {
  if (along < 0 || along >= TILES) return false;
  const sides = [k - 1, k].map((n) => (n < 0 || n >= TILES ? 'sea' : way === 'ns' ? landAt(n, along) : landAt(along, n))).map((s) => (s === 'airport' || s === 'docks' ? 'sea' : s));
  return !sides.includes('mile') && sides.some((s) => s !== 'sea');
};

/** Cars over the avenues of the whole city, in the same storeys as those of the square mile. */
export function cityLanes(): Lane[] {
  return (['ns', 'ew'] as const).flatMap((way, axis) => avenues()[axis].flatMap((s, k): Lane[] => {
    if (!Array.from({ length: TILES }, (_, n) => n).some((n) => goesOn(way, k, n))) return [];
    /** Cars grow in where the land begins, and shrink away over its end. */
    const open = (along: number): number => {
      const n = Math.floor((along + CITY_HALF) / TILE), into = along + CITY_HALF - n * TILE;
      if (!goesOn(way, k, n)) return 0;
      return Math.min(goesOn(way, k, n - 1) ? 1 : into / 70, goesOn(way, k, n + 1) ? 1 : (TILE - into) / 70, 1);
    };
    return [0, 1].flatMap((storey) => [-1, 1].map((side): Lane => {
      const y = (way === 'ns' ? [26, 47] : [37.5, 59])[storey] + (side < 0 ? 0 : 3.6) + (storey ? (k % 3) * 1.2 : 0), off = s.at + side * 3.8;
      const rest = { long: STRETCH, speed: [18, 26][storey] + (k % 4) * 2, cars: [34, 22][storey], open };
      return way === 'ns' ? { at: [off, y, 0], way: side < 0 ? 180 : 0, ...rest } : { at: [0, y, off], way: side < 0 ? 90 : -90, ...rest };
    }));
  }));
}
