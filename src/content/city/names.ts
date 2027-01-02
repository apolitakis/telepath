import { onSide } from '../mile/fronts.ts';
import { districtAt as quarterAt, kanji, streetAt, streetName, type Name } from '../mile/names.ts';
import { mile, type House, type Street } from '../mile/plan.ts';
import { dice } from '../mile/tower.ts';
import { CALLED } from '../mile/trades.ts';
import { CITY_DISTRICTS, CITY_HALF, districtAt, gridAt, gridsOn, landAt, TILE, TILES, type DistrictId } from './districts.ts';
import { riverAt } from './rivers.ts';
import { avenues, streetsIn, tileAt } from './streets.ts';

/** What streets and places are called outside the square mile. docs/WORLD.md, Names, says how. */
type Way = 'ns' | 'ew';

const [WEST, EAST, MIDDLE] = [TILES / 2 - 2, TILES / 2 + 2, TILES / 2];
/** The avenues that run north, from the western shore to the eastern one. Those of the square mile keep its names all the way. */
const LINES: readonly (readonly [string, string])[] = [
  ['West End', '西端'], ['Anchor', '錨'], ['Kestrel', '隼'], ['Chandler', 'チャンドラー'], ['Magnolia', '木蓮'], ['Foundry', '鋳物'], ['Saffron', 'サフラン'], ['Union', '連合'], ['Juniper', 'ジュニパー'], ['Tidewater', '潮'],
  ['Lexington', 'レキシントン'], ['Azalea', '躑躅'], ['', ''], ['Wisteria', '藤'], ['Vesper', '宵'], ['Cobalt', 'コバルト'], ['Persimmon', '柿'], ['Sterling', 'スターリング'], ['Camellia', '椿'], ['Beacon', '灯台'],
  ['Amber', '琥珀'], ['Osprey', '鶚'], ['Maple', '楓'], ['Cedar', '杉'], ['East End', '東端'],
];
/** Streets inside a tile. Names of people don't sound like a street, so these are only the first ones of the list. */
const SMALL = CALLED.filter(([en]) => !en.includes('&') && !en.includes(' '));

let counts: readonly [north: number, south: number] | null = null;
/** How a street that runs east counts: the crossing's is the fiftieth, and they go down to the south until there are none left. */
function numberOf(k: number): number {
  if (!counts) {
    const { ew } = mile(), zero = ew.findIndex((s) => s.at === 0);
    counts = [zero, ew.length - 1 - zero];
  }
  const [north, south] = counts;
  if (k <= WEST) return 50 + north + (WEST - k) * 6;
  if (k >= EAST) return 50 - south - (k - EAST) * 6;
  return 50 + Math.round(((MIDDLE - k) / 2) * (k < MIDDLE ? north : south));
}
const nth = (n: number): string => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
/** Under the first street they count up again, as those south of a city's base line do. */
const counted = (n: number): Name => (n > 0 ? { en: `${nth(n)} Street`, ja: `${kanji(n)}丁目` } : { en: `South ${nth(1 - n)} Street`, ja: `南${kanji(1 - n)}丁目` });

/** A street of a tile, by its place in the tile's list. The first and the last are avenues. */
function called(i: number, j: number, id: DistrictId, way: Way, k: number, list: readonly Street[]): Name {
  const edge = k === 0 ? 0 : k === list.length - 1 ? 1 : -1;
  if (edge >= 0) {
    const line = (way === 'ns' ? i : j) + edge;
    if (way === 'ew') return counted(numberOf(line));
    const own = mile().ns;
    if (line === WEST || line === MIDDLE || line === EAST) return streetName('ns', line === WEST ? own[0] : line === EAST ? own[own.length - 1] : own.find((s) => s.at === 0)!);
    return { en: `${LINES[line][0]} Avenue`, ja: `${LINES[line][1]}大通り` };
  }
  const { crooked } = CITY_DISTRICTS[id];
  if (way === 'ew' && !crooked) {
    const n = numberOf(j + 1) + list.length - 1 - k;
    if (n < numberOf(j)) return counted(n);
  }
  const small = list[k].road < 4;
  // Streets that were planned keep their name through the whole part. Inside a tile no two have the same.
  const first = Math.floor(dice((way === 'ns' ? i : j) * 131 + (crooked ? (way === 'ns' ? j : i) * 3109 : 0) + id.charCodeAt(0))() * SMALL.length);
  const [en, ja] = SMALL[((first + k * 2) * 2 + (way === 'ns' ? 0 : 1)) % (SMALL.length - (SMALL.length % 2))];
  return { en: `${en} ${small ? 'Lane' : 'Street'}`, ja: `${ja}${small ? '小路' : '通り'}` };
}

/** Another name for a small street, so many further in the list. */
function another({ en, ja }: Name, by: number): Name {
  const [kind, tail] = en.endsWith('Lane') ? ['Lane', '小路'] : ['Street', '通り'], at = SMALL.findIndex((s) => en === `${s[0]} ${kind}` && ja === `${s[1]}${tail}`);
  const [a, b] = SMALL[(Math.max(0, at) + by * 7) % SMALL.length];
  return { en: `${a} ${kind}`, ja: `${b}${tail}` };
}

/** Every street of a tile with its name. Nothing where the square mile or the sea is. */
export type Called = { way: Way; street: Street; name: Name; edge: boolean; /** The part of the city it belongs to, where several share the tile. An avenue belongs to all of them. */ of?: DistrictId };
const known = new Map<number, readonly Called[]>();
export function streetsOf(i: number, j: number): readonly Called[] {
  const land = landAt(i, j);
  if (land === 'sea' || land === 'mile' || land === 'airport' || land === 'docks') return [];
  const key = j * TILES + i, had = known.get(key);
  if (had) return had;
  const all = gridsOn(i, j), taken = new Set<string>();
  const list = all.flatMap((id, n) => {
    const { ns, ew } = streetsIn(i, j, id);
    return ([['ns', ns], ['ew', ew]] as const).flatMap(([way, list]) => list.flatMap((street, k): Called[] => {
      const edge = k === 0 || k === list.length - 1;
      if (edge && n > 0) return [];
      let name = called(i, j, id, way, k, list);
      // On the other side of the river some other street may have that name already.
      if (!edge) for (let t = 1; taken.has(name.en); t++) name = another(name, t);
      taken.add(name.en);
      return [{ way, street, name, edge, ...(all.length > 1 && !edge ? { of: id } : {}) }];
    }));
  });
  known.set(key, list);
  return list;
}

/** The street that somewhere lies on, or the nearest one. Out on the water it is the harbor. */
export function cityStreet(x: number, z: number): { way: Way; street: Street; name: Name } {
  const [i, j] = tileAt(x, z);
  if (Math.max(Math.abs(x), Math.abs(z)) > CITY_HALF + 12) return { way: 'ns', street: avenues()[0][i], name: HARBOR };
  const here = landAt(i, j);
  // Nobody has named the roads on the apron and between the containers.
  if (here === 'airport' || here === 'docks') return { way: 'ns', street: avenues()[0][i], name: CITY_DISTRICTS[here] };
  const own = streetsOf(i, j), side = own.length ? gridAt(x, z) : null, list = own.filter((s) => !s.of || s.of === side);
  if (!list.length) {
    if (landAt(i, j) === 'sea') return { way: 'ns', street: avenues()[0][i], name: HARBOR };
    const { way, street } = streetAt(x, z);
    return { way, street, name: streetName(way, street) };
  }
  const far = (s: (typeof list)[number]): number => Math.abs(s.street.at - (s.way === 'ns' ? x : z)) - s.street.line;
  const near = list.reduce((a, b) => (far(b) < far(a) ? b : a)), river = far(near) > 0 ? riverAt(x, z) : null;
  return river ? { ...near, name: river } : near;
}
export const HARBOR: Name = { en: 'The Harbor', ja: '港' };

/** The part of the city that a place belongs to. */
export function partAt(x: number, z: number): Name {
  const id = Math.max(Math.abs(x), Math.abs(z)) > CITY_HALF ? 'sea' : landAt(...tileAt(x, z));
  return id === 'sea' ? HARBOR : id === 'mile' ? quarterAt(x, z) : riverAt(x, z) ?? CITY_DISTRICTS[districtAt(x, z)];
}

/** A house number and a street. It counts up to the east and to the north, and odd ones are on the north and the west side. */
export function cityAddress(h: House, side: number, along: number): Name {
  const f = [[h.x1, h.z0, 180], [h.x1, h.z1, 90], [h.x0, h.z1, 0], [h.x0, h.z0, -90]][side] as [number, number, number];
  const [x, z] = onSide([...f, 0], along, 2);
  const { way, street, name } = cityStreet(x, z);
  const n = Math.round((way === 'ns' ? CITY_HALF - z : x + CITY_HALF) / 7) * 2 + ((way === 'ns' ? x < street.at : z < street.at) ? 1 : 2);
  return { en: `${n} ${name.en}`, ja: `${name.ja}${n}番` };
}

/** Where the name of each part stands on a map of everything: near its middle, where most of it is around. */
export const PARTS: readonly (Name & { x: number; z: number; id: DistrictId })[] = Object.values(CITY_DISTRICTS).map(({ id, en, ja }) => {
  // Midtown's name goes over the square mile, which is its middle too.
  if (id === 'mid') return { id, en, ja, x: 0, z: 0 };
  const own = Array.from({ length: TILES * TILES }, (_, n) => [(n % TILES + 0.5) * TILE - CITY_HALF, (Math.floor(n / TILES) + 0.5) * TILE - CITY_HALF]).filter(([x, z]) => { const land = landAt(...tileAt(x, z)); return land !== 'sea' && land !== 'mile' && districtAt(x, z) === id; });
  const mid = [0, 1].map((k) => own.reduce((n, t) => n + t[k], 0) / own.length);
  const [x, z] = own.reduce((a, b) => (Math.hypot(b[0] - mid[0], b[1] - mid[1]) < Math.hypot(a[0] - mid[0], a[1] - mid[1]) ? b : a));
  return { id, en, ja, x, z };
});
