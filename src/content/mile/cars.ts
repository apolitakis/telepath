import { DECK_TOP, ROAD } from '../district.ts';
import { ENDS, HALF } from './size.ts';
import type { Prop, Tower } from '../night.ts';
import type { Box } from '../shape.ts';
import { KINDS_OF_FLYER, landedBoxes, someCoat, someFlyer, type FlyerId, type Landed, type Stop } from '../traffic.ts';
import type { House, Open, Street } from './plan.ts';
import type { Built } from './tower.ts';
import { dice } from './tower.ts';

/** Where cars stand in the square mile: along every curb, in the parking lots, on flat roofs and on the landing rings of towers. Some come and go. */
export interface Cars { props: Prop[]; landed: Landed[]; stops: Stop[]; /** Nobody comes or goes here. */ still?: boolean }
export const newCars = (still = false): Cars => ({ props: [], landed: [], stops: [], still });

/** The ones that still have wheels: their length and half their width. */
const WHEELS: readonly (readonly [file: string, share: number, long: number, half: number])[] = [['taxi', 0.4, 4.7, 0.86], ['kei', 0.24, 3.3, 0.7], ['van', 0.2, 3.5, 0.76], ['coupe', 0.16, 4.4, 0.87]];
function wheels(k: number): (typeof WHEELS)[number] {
  for (const w of WHEELS) if ((k -= w[1]) < 0) return w;
  return WHEELS[0];
}
const longOf = (kind: FlyerId): number => { const { body, cabin } = KINDS_OF_FLYER[kind]; return Math.max(body[3], cabin[3]) - body[2]; };
/** The widest part of a car, with its turbines. */
const wideOf = (kind: FlyerId): number => (kind === 'mule' ? 1.36 : kind === 'tram' ? 1.45 : 1.02);
/** A few owners forgot to turn off their lights, and cabs wait with theirs on. */
const litOf = (kind: FlyerId, k: number): number => (kind === 'hailer' && k < 0.5 ? 0.55 : k > 0.93 ? 0.4 : 0.05);

/** Cars along one side of a street, from one crossing to the next. They keep left. */
export function parkAlong(out: Cars, rnd: () => number, s: Street, side: -1 | 1, way: 'ns' | 'ew', from: number, to: number): void {
  if (s.road < 4) return;
  const drive = way === 'ns' ? (side < 0 ? 180 : 0) : side < 0 ? 90 : -90;
  const at = (along: number, off: number): readonly [number, number, number] => (way === 'ns' ? [s.at + side * off, ROAD, along] : [along, ROAD, s.at + side * off]);
  // How a meter along the street counts for somebody who drives there.
  const ahead = way === 'ns' ? side : -side;
  for (let a = from + 8 + rnd() * 5; a < to - 8;) {
    const flies = rnd() < 0.58;
    const [file, , long, half] = wheels(rnd());
    const kind = someFlyer(rnd(), s.road > 6 && !out.still ? [] : ['tram']);
    const size = flies ? longOf(kind) : long;
    a += size / 2;
    if (a + size / 2 > to - 8) break;
    const wide = flies ? wideOf(kind) : half;
    const off = s.road - 0.35 - wide;
    const spot = at(a, off);
    if (!flies) out.props.push({ file, at: spot, turn: drive + (rnd() - 0.5) * 2 });
    else {
      const coat = someCoat(kind, rnd());
      // Buses don't park.
      if (!out.still && (kind === 'tram' || rnd() < 0.2)) {
        out.stops.push({
          kind, coat, at: spot, turn: drive, aside: -3.1, steep: false, up: way === 'ns' ? 21 : 32.5, lane: Math.min(3.8, s.road - 2.4) - off,
          from: HALF + 150 + a * ahead, to: HALF + 150 - a * ahead, speed: 15 + rnd() * 5, wait: kind === 'tram' ? 16 + rnd() * 10 : 24 + rnd() * 50, phase: rnd(), ends: ENDS[way],
        });
      } else out.landed.push({ kind, coat, at: spot, turn: drive, lit: litOf(kind, rnd()) });
    }
    a += size / 2 + 1.1 + rnd() ** 2 * 15;
  }
}

/** Two rows in a lot without a house, nose to the wall. */
export function parkLot(out: Cars, { at: [x0, z0, x1, z1], seed }: Open): void {
  const r = dice(seed * 23 + 1);
  for (const [z, turn] of [[z0 + 3.9, 180], [z1 - 3.9, 0]] as const) for (let x = x0 + 3; x < x1 - 2; x += 2.9) {
    const k = r();
    const kind = someFlyer(r(), ['tram', 'mule', 'barge']);
    const coat = someCoat(kind, r());
    const back = r() < 0.3 ? turn + 180 : turn;
    if (k < 0.46) out.landed.push({ kind, coat, at: [x, 0.02, z], turn: back, lit: litOf(kind, r()) });
    else if (k < 0.8) out.props.push({ file: wheels(r())[0], at: [x, 0.02, z], turn: back });
  }
}

type Hull = readonly [x0: number, z0: number, x1: number, z1: number, top: number];
/** Cars on roofs: on the flat ones between what stands there, and on the landing rings, where some come and go if nothing is in their way. */
export function parkRoofs(out: Cars, houses: readonly House[], builtOf: (t: Tower) => Built, others: readonly Hull[] = []): void {
  const hulls: Hull[] = [...others, ...houses.flatMap((h): Hull[] => [[h.x0, h.z0, h.x1, h.z1, h.top], ...(h.tower ? [[h.tower.x - h.tower.w / 2, h.tower.z - h.tower.d / 2, h.tower.x + h.tower.w / 2, h.tower.z + h.tower.d / 2, (h.tower.y ?? 0) + h.tower.h] as const] : [])])];
  for (const h of houses) {
    const r = dice(h.seed * 41 + 9);
    if (!h.tower) {
      if (h.things.length === 0 || h.top > 40 || r() > 0.4) continue;
      const taken = h.things.map(({ x0, z0, x1, z1 }) => [x0 - 0.5, z0 - 0.5, x1 + 0.5, z1 + 0.5]);
      const many = 1 + Math.floor(r() * 3);
      for (let i = 0, tries = 0; i < many && tries < 24; tries++) {
        const kind = someFlyer(r(), ['tram', 'mule']), turn = Math.floor(r() * 4) * 90;
        const [a, b] = turn % 180 ? [longOf(kind) / 2 + 0.2, 1.1] : [1.1, longOf(kind) / 2 + 0.2];
        const [x, z] = [h.x0 + r() * (h.x1 - h.x0), h.z0 + r() * (h.z1 - h.z0)];
        const spot = [x - a, z - b, x + a, z + b];
        if (spot[0] < h.x0 + 0.5 || spot[1] < h.z0 + 0.5 || spot[2] > h.x1 - 0.5 || spot[3] > h.z1 - 0.5) continue;
        if (taken.some((t) => spot[0] < t[2] && spot[2] > t[0] && spot[1] < t[3] && spot[3] > t[1])) continue;
        // Nobody can land under a neighbor's wall.
        taken.push([spot[0] - 0.7, spot[1] - 0.7, spot[2] + 0.7, spot[3] + 0.7]);
        out.landed.push({ kind, coat: someCoat(kind, r()), at: [x, h.top, z], turn, lit: litOf(kind, r()) });
        i++;
      }
      continue;
    }
    const t = h.tower;
    for (const p of builtOf(t).things) {
      if (p.kind !== 'pad') continue;
      const [x, z, y, size] = [t.x + (p.x0 + p.x1) / 2, t.z + (p.z0 + p.z1) / 2, p.y + p.h, p.x1 - p.x0];
      const k = r();
      const kind = someFlyer(r(), size > 13 ? ['tram', 'mule'] : ['tram', 'mule', 'barge']), coat = someCoat(kind, r());
      /** How high a car has to climb before nothing is in its way, there and back, along x or along z. */
      const over = (turn: number): number => hulls.reduce((most, [a, b, c, d, top]) => ((turn ? b < z + 4 && d > z - 4 : a < x + 4 && c > x - 4) ? Math.max(most, top + 7) : most), y + 9);
      const first = Math.floor(r() * 4) * 90;
      const turn = over(0) < over(90) ? (first < 180 ? 0 : 180) : first < 180 ? 90 : -90;
      const up = over(Math.abs(turn) === 90 ? 90 : 0);
      if (k < 0.62 && up < y + 110 && !out.still) {
        const along = Math.abs(turn) === 90 ? x : z, dir = turn === 0 || turn === 90 ? 1 : -1, end = HALF + 150;
        out.stops.push({ kind, coat, at: [x, y, z], turn, aside: 0, lane: 0, steep: true, up, from: end + along * dir, to: end - along * dir, speed: 20 + r() * 6, wait: 30 + r() * 60, phase: r(), ends: Math.abs(turn) === 90 ? ENDS.ew : ENDS.ns });
      } else if (k < 0.9) {
        out.landed.push({ kind, coat, at: [x, y, z], turn: first, lit: litOf(kind, r()) });
      }
    }
  }
}

/** On the crossing itself, where cars with wheels have their places already: at its curbs, and on top of the garage. */
export function parkCrossing(out: Cars): void {
  const put = (kind: FlyerId, coat: number, x: number, y: number, z: number, turn: number, lit = 0.05): void => void out.landed.push({ kind, coat, at: [x, y, z], turn, lit });
  put('hailer', 13, 5.55, ROAD, -37.5, 0, 0.55);
  put('swan', 7, -5.55, ROAD, -38, 180);
  put('barge', 0, -5.5, ROAD, 39.5, 180, 0.4);
  put('wedge', 12, 5.5, ROAD, 47.2, 0);
  put('swan', 5, -5.55, ROAD, 47.5, 180);
  put('hailer', 7, 5.55, ROAD, -45, 0, 0.55);
  put('swan', 3, -37, ROAD, 4.1, -90);
  put('wedge', 0, 31, ROAD, -4.1, 90);
  put('hailer', 13, 39, ROAD, -4.1, 90, 0.55);
  for (const [n, south, kind, coat] of [[1, 0, 'swan', 2], [5, 0, 'wedge', 11], [6, 0, 'swan', 8], [10, 0, 'hailer', 7], [1, 1, 'swan', 14], [4, 1, 'swan', 0], [7, 1, 'wedge', 4], [9, 1, 'swan', 6]] as const) put(kind, coat, -44 + 2.72 * (n + 0.5), DECK_TOP, south ? 45 : 15, south ? 180 : 0);
}

export const solidOf = ({ landed }: Cars): Box[] => landed.flatMap(({ kind, at, turn }) => landedBoxes(kind, at, turn));
