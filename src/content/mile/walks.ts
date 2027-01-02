import type { Walks } from '../../sim/ways.ts';
import { onRoad } from '../streets.ts';
import { placeOf } from './places.ts';
import { mile } from './plan.ts';
import { joinWays } from './shrine.ts';

/** How far from the walls people walk, clear of machines on one side and of trees and bicycles on the other. */
const OFF = 1.24;

let known: Walks | null = null;
/** Every corner of every block, along its four sides and over the zebras. On the crossing itself Paths knows every step between them. */
export function mileWalks(): Walks {
  if (known) return known;
  const { ns, ew } = mile();
  const spots: { x: number; y: number; z: number }[] = [], links: [number, number][] = [];
  const at = new Map<string, number>();
  const spot = (key: string, x: number, z: number): number => at.get(key) ?? (at.set(key, spots.push({ x, y: 0, z }) - 1), spots.length - 1);
  const corner = (i: number, k: number, sx: number, sz: number): number | null => {
    const [a, b] = [ns[i], ew[k]];
    if (!a || !b || (a.at === 0 && b.at === 0)) return null;
    return spot(`${i} ${k} ${sx} ${sz}`, a.at + sx * (a.line - OFF), b.at + sz * (b.line - OFF));
  };
  const join = (a: number | null, b: number | null): void => { if (a !== null && b !== null) links.push([a, b]); };
  ns.forEach((a, i) => ew.forEach((b, k) => {
    for (const s of [-1, 1]) {
      join(corner(i, k, -1, s), corner(i, k, 1, s));
      join(corner(i, k, s, -1), corner(i, k, s, 1));
      // On to the next crossing. Where that is the middle one, up to where its own map begins.
      const east = ns[i + 1], south = ew[k + 1];
      if (east && !(b.at === 0 && (east.at === 0 || a.at === 0))) join(corner(i, k, 1, s), corner(i + 1, k, -1, s));
      if (south && !(a.at === 0 && (south.at === 0 || b.at === 0))) join(corner(i, k, s, 1), corner(i, k + 1, s, -1));
      if (b.at === 0 && east?.at === 0) join(corner(i, k, 1, s), spot(`w ${s}`, -66.5, s * (b.line - OFF)));
      if (b.at === 0 && a.at === 0 && east) join(spot(`e ${s}`, 66.5, s * (b.line - OFF)), corner(i + 1, k, -1, s));
      if (a.at === 0 && south?.at === 0) join(corner(i, k, s, 1), spot(`n ${s}`, s * (a.line - OFF), -54.5));
      if (a.at === 0 && b.at === 0 && south) join(spot(`s ${s}`, s * (a.line - OFF), 54.5), corner(i, k + 1, s, -1));
    }
  }));
  // Over the crossing itself, and from corner to corner too, since everybody has the street at once.
  const [a, b] = [ns.find((s) => s.at === 0)!, ew.find((s) => s.at === 0)!];
  const own = (sx: number, sz: number): number => spot(`c ${sx} ${sz}`, sx * (a.line - OFF), sz * (b.line - OFF));
  for (const s of [-1, 1]) {
    join(own(-1, s), own(1, s));
    join(own(s, -1), own(s, 1));
    join(own(-1, s), own(1, -s));
    join(own(-1, s), spot(`w ${s}`, 0, 0));
    join(own(1, s), spot(`e ${s}`, 0, 0));
    join(own(s, -1), spot(`n ${s}`, 0, 0));
    join(own(s, 1), spot(`s ${s}`, 0, 0));
  }
  for (const o of mile().open) { const ways = o.kind === 'parking' ? null : placeOf(o).ways; if (ways) joinWays(spots, links, o.at, ways); }
  return (known = { spots, links, road: onRoad });
}
