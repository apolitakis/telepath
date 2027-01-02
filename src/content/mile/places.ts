import { placed } from '../district.ts';
import type { Prop } from '../night.ts';
import { box, type Box } from '../shape.ts';
import type { Lamp, Open } from './plan.ts';
import { shrine, waysOf, type Ways } from './shrine.ts';
import { dice } from './tower.ts';

/**
 * What the city puts where it has no house: parks, shrines, a fair, ball courts, a night market. Each place is a list of pieces, and a piece
 * is something one can name from across the street. Here is where they stand and what one bumps into, src/render/dress/places.ts draws them.
 */
type Rect = readonly [x0: number, z0: number, x1: number, z1: number];

export type Theme =
  // As large as a block.
  | 'garden' | 'shrine' | 'fair' | 'arch' | 'pagoda' | 'sports'
  // As large as a few houses.
  | 'market' | 'lantern' | 'bath' | 'skate' | 'batting' | 'clock'
  // As large as one.
  | 'court' | 'play' | 'plots' | 'chess' | 'fox' | 'stalls' | 'fountain' | 'figure';
const LARGE: readonly Theme[] = ['arch', 'garden', 'fair', 'pagoda', 'shrine', 'sports'];
const MIDDLE: readonly Theme[] = ['bath', 'skate', 'clock', 'batting', 'market', 'lantern'];
const SMALL: readonly Theme[] = ['court', 'fox', 'plots', 'play', 'chess', 'stalls', 'fountain', 'court', 'play', 'figure'];
/** What lies on the k-th piece of open land of its size. */
export const themeOf = (w: number, d: number, k: number): Theme => (Math.min(w, d) > 60 ? LARGE : Math.min(w, d) > 35 ? MIDDLE : SMALL)[k % (Math.min(w, d) > 60 ? 6 : Math.min(w, d) > 35 ? 6 : 10)];
/** The same for a part of the city with tastes of its own: the next of its places that there is room for. */
export function themeIn(list: readonly Theme[], w: number, d: number, k: number): Theme {
  const small = Math.min(w, d), size = small > 74 && Math.max(w, d) > 74 ? LARGE : small > 35 ? MIDDLE : SMALL;
  const own = list.filter((t) => size.includes(t));
  return (own.length ? own : size)[k % (own.length || size.length)];
}
/** For the map: what kind of place it is. */
export const THEMES: Record<Theme, { en: string; ja: string; what: string }> = {
  garden: { en: 'Garden', ja: '庭園', what: 'Garden' }, shrine: { en: 'Shrine', ja: '神社', what: 'Shrine' }, fair: { en: 'Fairground', ja: '遊園地', what: 'Fairground' }, arch: { en: 'Park', ja: '公園', what: 'Park' }, pagoda: { en: 'Temple', ja: '寺', what: 'Temple' }, sports: { en: 'Sports Park', ja: '運動公園', what: 'Sports Park' },
  market: { en: 'Night Market', ja: '夜市', what: 'Night Market' }, lantern: { en: 'Gate', ja: '門', what: 'Landmark' }, bath: { en: 'Bathhouse', ja: '湯', what: 'Bathhouse' }, skate: { en: 'Skatepark', ja: 'スケート場', what: 'Skatepark' }, batting: { en: 'Batting Center', ja: '打撃場', what: 'Batting Cages' }, clock: { en: 'Clock Square', ja: '時計広場', what: 'Square' },
  court: { en: 'Courts', ja: 'コート', what: 'Basketball Court' }, play: { en: 'Playground', ja: '児童公園', what: 'Playground' }, plots: { en: 'Community Garden', ja: '市民農園', what: 'Community Garden' }, chess: { en: 'Square', ja: '広場', what: 'Square' }, fox: { en: 'Fox Shrine', ja: '稲荷', what: 'Shrine' }, stalls: { en: 'Yard', ja: '横丁', what: 'Food Stalls' }, fountain: { en: 'Fountain', ja: '噴水広場', what: 'Square' }, figure: { en: 'Square', ja: '広場', what: 'Square' },
};

export type PieceKind =
  | 'torii' | 'hall' | 'pagoda' | 'toro' | 'pond' | 'bridge' | 'rock' | 'cherry' | 'pine' | 'fox' | 'gatehouse' | 'basin' | 'arch' | 'clock' | 'wheel' | 'carousel' | 'stall' | 'string' | 'octopus' | 'swings' | 'seesaw' | 'sand' | 'climber'
  | 'hoops' | 'fence' | 'flood' | 'nets' | 'bathhouse' | 'quarter' | 'rail' | 'plot' | 'shed' | 'table' | 'figure' | 'hedge' | 'parasol' | 'path'
  | 'raked' | 'gravel' | 'sando' | 'tamagaki' | 'bamboo' | 'steps' | 'uplight' | 'lanterns' | 'nobori' | 'barrels' | 'stage' | 'sacred' | 'mere' | 'spout' | 'stone' | 'teahouse' | 'nodate' | 'maple' | 'azalea';
/** Something in a place. At turn 0 it looks south. `w`, `d` and `h` are how wide, deep and high it is, in meters. */
export interface Piece { kind: PieceKind; x: number; z: number; y: number; turn: number; w: number; d: number; h: number; seed: number }
/** What only stands in places, so that it is there when one comes up outside the mile. */
export const IN_PLACES = ['wishes', 'basin', 'lottery', 'crepes', 'fortune', 'busker', 'photobooth1', 'foodtable1', 'foodtable2', 'amps', 'massage', 'oldtree'];
export interface Place { theme: Theme; at: Rect; pieces: readonly Piece[]; props: readonly Prop[]; lamps: readonly Lamp[]; /** Where grass grows. */ lawns: readonly Rect[]; /** What gives light without being a street lamp. */ glows: readonly Glow[]; ways: Ways | null }
/** A lantern or a lit window: where, and how strong in which color. */
export interface Glow { x: number; y: number; z: number; color: number; power: number }

type Part = readonly [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, /** How much its top climbs for every meter of x. y1 is its highest point. */ climbs?: number];
/** What one bumps into, as the piece looks south from the origin. Nets and fences stop you, leaves and cloth don't. */
function parts({ kind, w, d, h }: Piece): readonly Part[] {
  const [a, b] = [w / 2, d / 2];
  const ring = (t: number, y0: number, y1: number): Part[] => [[-a, y0, -b, a, y1, -b + t], [-a, y0, b - t, a, y1, b], [-a, y0, -b + t, -a + t, y1, b - t], [a - t, y0, -b + t, a, y1, b - t]];
  const posts = (r: number, y: number): Part[] => [-1, 1].map((k): Part => [k * a - r, 0, -r, k * a + r, y, r]);
  switch (kind) {
    case 'torii': return [...posts(w * 0.055, h), [-a * 1.3, h * 0.9, -w * 0.06, a * 1.3, h, w * 0.06]];
    case 'hall': return [[-a, 0, -b, a, 0.9, b], [-a * 0.5, 0, b, a * 0.5, 0.6, b + 0.5], [-a * 0.5, 0, b + 0.5, a * 0.5, 0.3, b + 1], [-a * 0.8, 0.9, -b * 0.8, a * 0.8, h * 0.55, b * 0.35], [-a * 1.15, h * 0.55, -b * 1.15, a * 1.15, h * 0.66, b * 1.15], [-a * 0.8, h * 0.66, -b * 0.55, a * 0.8, h * 0.84, b * 0.55], [-a * 0.7, h * 0.84, -b * 0.2, a * 0.7, h, b * 0.2]];
    case 'pagoda': return [[-a, 0, -b, a, 0.9, b], [-a * 0.4, 0, b, a * 0.4, 0.45, b + 0.6], ...[0, 1, 2, 3, 4].flatMap((i): Part[] => { const k = 0.72 - i * 0.085, y = 0.9 + ((h * 0.74) / 5) * i, t = (h * 0.74) / 5; return [[-a * k, y, -b * k, a * k, y + t, b * k], [-a * (k + 0.32), y + t * 0.72, -b * (k + 0.32), a * (k + 0.32), y + t * 0.86, b * (k + 0.32)]]; }), [-0.2, h * 0.74, -0.2, 0.2, h, 0.2]];
    case 'toro': return [[-a * 0.6, 0, -a * 0.6, a * 0.6, h, a * 0.6]];
    // A curve of boxes with leaning tops, and open underneath where it's high enough to duck through.
    case 'bridge': return Array.from({ length: 16 }, (_, i): Part => {
      const [t0, t1] = [i / 8 - 1, (i + 1) / 8 - 1], [y0, y1] = [t0, t1].map((t) => h * (1 - t * t)), top = Math.max(y0, y1, 0.02);
      return [t0 * a, Math.max(0, Math.min(y0, y1) - 0.45), -b, t1 * a, top, b, (y1 - y0) / ((t1 - t0) * a)];
    });
    case 'rock': return [[-a * 0.7, 0, -b * 0.7, a * 0.7, h * 0.8, b * 0.7]];
    case 'cherry': case 'pine': return [[-0.16, 0, -0.16, 0.16, h * 0.5, 0.16]];
    case 'fox': return [[-a, 0, -b, a, h * 0.45, b], [-a * 0.5, h * 0.45, -b * 0.6, a * 0.5, h, b * 0.6]];
    case 'gatehouse': return [...[-1, -0.42, 0.42, 1].flatMap((k): Part[] => [-1, 1].map((m): Part => [k * a * 0.9 - 0.35, 0, m * b * 0.7 - 0.35, k * a * 0.9 + 0.35, h * 0.55, m * b * 0.7 + 0.35])), [-a * 1.15, h * 0.55, -b * 1.25, a * 1.15, h * 0.66, b * 1.25], [-a * 0.8, h * 0.66, -b * 0.5, a * 0.8, h, b * 0.5]];
    case 'basin': return [...ring(0.5, 0, 0.55), [-0.7, 0, -0.7, 0.7, h * 0.6, 0.7]];
    case 'arch': return [[-a, 0, -b, -a * 0.52, h, b], [a * 0.52, 0, -b, a, h, b], [-a * 0.52, h * 0.72, -b, a * 0.52, h, b]];
    case 'clock': return [[-0.45, 0, -0.45, 0.45, 1, 0.45], [-0.16, 1, -0.16, 0.16, h * 0.78, 0.16], [-a, h * 0.78, -a, a, h, a]];
    case 'wheel': return [[-a * 0.55, 0, -b, a * 0.55, 0.9, b], ...[-1, 1].flatMap((m) => [-1, 1].map((k): Part => [k * a * 0.34 - 0.5, 0, m * b * 0.7 - 0.4, k * a * 0.34 + 0.5, h * 0.25, m * b * 0.7 + 0.4])), [-1.2, h * 0.47, -b * 0.8, 1.2, h * 0.53, b * 0.8]];
    case 'carousel': return [[-a, 0, -a, a, 0.35, a], [-0.9, 0.35, -0.9, 0.9, h * 0.62, 0.9], [-a, h * 0.62, -a, a, h * 0.74, a], [-a * 0.5, h * 0.74, -a * 0.5, a * 0.5, h * 0.9, a * 0.5]];
    case 'stall': return [[-a, 0, b * 0.35, a, 0.95, b], [-a, 0, -b, a, 0.9, -b * 0.7], [-a - 0.15, 2.3, -b - 0.1, a + 0.15, 2.7, b + 0.5]];
    case 'octopus': return [[-a * 0.45, 0, -a * 0.45, a * 0.45, h * 0.62, a * 0.45], [-a * 0.3, h * 0.62, -a * 0.3, a * 0.3, h, a * 0.3]];
    case 'swings': return posts(0.12, h);
    case 'sand': return ring(0.25, 0, 0.3);
    case 'climber': return [[-a, 0, -b, a, h, b]];
    case 'hoops': return [-1, 1].flatMap((k): Part[] => [[-0.12, 0, k * b - 0.12, 0.12, 2.9, k * b + 0.12], [-0.9, 2.9, k * (b - 1.2) - 0.05, 0.9, 3.95, k * (b - 1.2) + 0.05]]);
    case 'fence': return [[-a, 0, -0.06, a, h, 0.06]];
    case 'flood': return [[-0.15, 0, -0.15, 0.15, h, 0.15]];
    case 'nets': return [...ring(0.15, 2.9, h).slice(0, 1), ...ring(0.15, 0, h).slice(2), [-a, 0, b - 4.5, a, 3.2, b - 4.2], [-a, 0, -b, a, h, -b + 0.15], [-a, 3.2, b - 4.5, a, 3.5, b + 0.4]];
    case 'bathhouse': return [[-a, 0, -b, a, h * 0.5, b], [-a * 1.06, h * 0.5, -b * 1.06, a * 1.06, h * 0.56, b * 1.06], [-a * 0.9, h * 0.56, -b * 0.6, a * 0.9, h * 0.78, b * 0.6], [-a * 0.8, h * 0.78, -b * 0.25, a * 0.8, h, b * 0.25], [a * 0.62 - 0.8, 0, -b - 2.2, a * 0.62 + 0.8, h * 2.5, -b - 0.6]];
    case 'quarter': return Array.from({ length: 8 }, (_, i): Part => { const t = (i + 0.5) / 8; return [-a, 0, -b + (d * i) / 8, a, Math.max(0.05, h * (1 - Math.sqrt(1 - (1 - t) ** 2))), -b + (d * (i + 1)) / 8]; });
    case 'rail': return [[-a, h - 0.1, -0.05, a, h, 0.05], ...posts(0.05, h)];
    case 'plot': return [[-a, 0, -b, a, 0.42, b]];
    case 'shed': case 'hedge': return [[-a, 0, -b, a, h, b]];
    case 'table': return [[-0.45, 0, -0.45, 0.45, 0.76, 0.45]];
    case 'figure': return [[-a, 0, -b, a, 1.1, b], [-a * 0.55, 1.1, -b * 0.55, a * 0.55, h, b * 0.55]];
    case 'parasol': return [[-0.06, 0, -0.06, 0.06, 2.3, 0.06], [-0.5, 0, -0.5, 0.5, 0.72, 0.5]];
    case 'seesaw': return [[-a, 0.35, -0.16, a, 0.5, 0.16]];
    case 'pond': case 'string': case 'path': case 'raked': case 'gravel': case 'sando': case 'mere': case 'spout': case 'azalea': case 'nobori': case 'steps': case 'uplight': return [];
    case 'tamagaki': return [[-a, 0, -b, a, h, b]];
    case 'bamboo': return [[-a * 0.5, 0, -b * 0.5, a * 0.5, 3, b * 0.5]];
    case 'lanterns': return [[-a, 0, -b * 0.5, a, h, b * 0.5]];
    case 'barrels': return [[-a, 0, -b, a, h, b]];
    case 'stage': return [[-a, 0, -b, a, 1, b], [-a * 0.3, 0, b, a * 0.3, 0.66, b + 0.35], [-a * 0.3, 0, b + 0.35, a * 0.3, 0.33, b + 0.7], [-a * 0.94, 1, -b * 0.94, a * 0.94, h * 0.66, -b * 0.84], ...[-1, 1].flatMap((k) => [-1, 1].map((m): Part => [k * a * 0.9 - 0.14, 1, m * b * 0.9 - 0.14, k * a * 0.9 + 0.14, h * 0.64, m * b * 0.9 + 0.14])), [-a * 1.15, h * 0.64, -b * 1.15, a * 1.15, h * 0.74, b * 1.15], [-a * 0.7, h * 0.74, -b * 0.5, a * 0.7, h * 0.95, b * 0.5]];
    case 'sacred': return [[-0.9, 0, -0.9, 0.9, h * 0.5, 0.9]];
    case 'stone': return [[-a * 0.9, 0, -b * 0.9, a * 0.9, h, b * 0.9]];
    case 'teahouse': return [[-a, 0, -b, a, 0.5, b], [-a * 0.82, 0.5, -b * 0.84, a * 0.82, h * 0.52, b * 0.3], [-a * 1.1, h * 0.52, -b * 1.12, a * 1.1, h * 0.62, b * 1.12], [-a * 0.7, h * 0.62, -b * 0.5, a * 0.7, h * 0.9, b * 0.5]];
    case 'nodate': return [[-0.9, 0, -0.45, 0.9, 0.42, 0.45]];
    case 'maple': return [[-0.16, 0, -0.16, 0.16, h * 0.5, 0.16]];
  }
}
const SKIN: Partial<Record<PieceKind, Box['skin']>> = { torii: 'wood', hall: 'wood', pagoda: 'wood', bridge: 'wood', fence: 'metal', nets: 'metal', rail: 'metal', hoops: 'metal', flood: 'metal', climber: 'metal', swings: 'metal', shed: 'wood', stall: 'wood', hedge: 'leaf', stage: 'wood', teahouse: 'wood', barrels: 'wood', lanterns: 'wood', bamboo: 'wood', sacred: 'wood', maple: 'wood' };
/** One sees through these, and so do guards. */
const CLEAR = new Set<PieceKind>(['fence', 'nets', 'climber', 'swings', 'rail', 'flood', 'hoops', 'parasol', 'table', 'seesaw']);

export function solidsOf(p: Piece): Box[] {
  const [o, ux] = [placed(0, 0, p.turn, 0, 0), placed(0, 0, p.turn, 1, 0)];
  return parts(p).map(([x0, y0, z0, x1, y1, z1, climbs]) => {
    const [[ax, az], [bx, bz]] = [placed(p.x, p.z, p.turn, x0, z0), placed(p.x, p.z, p.turn, x1, z1)];
    return box(Math.min(ax, bx), p.y + y0, Math.min(az, bz), Math.max(ax, bx), p.y + y1, Math.max(az, bz), SKIN[p.kind] ?? 'plaster', { hidden: true, ...(CLEAR.has(p.kind) ? { clear: true } : {}), ...(climbs ? { tilt: [climbs * Math.round(ux[0] - o[0]), climbs * Math.round(ux[1] - o[1])] as const } : {}) });
  });
}

const PAPER = 0xffb060, WARM = 0xffd2a0, COLD = 0xdbe8ff;
const known = new Map<number, Place>();
/** What stands on a piece of open land. The same land always has the same. */
export function placeOf(open: Open): Place {
  let p = known.get(open.seed);
  if (!p) known.set(open.seed, (p = plan(open)));
  return p;
}

function plan({ at, seed, theme }: Open): Place {
  const [x0, z0, x1, z1] = at;
  const rnd = dice(seed * 41 + 7);
  const [cx, cz, w, d] = [(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0];
  const pieces: Piece[] = [], props: Prop[] = [], lamps: Lamp[] = [], lawns: Rect[] = [];
  let ways: Ways | null = null;
  let n = 0;
  const add = (kind: PieceKind, x: number, z: number, [pw, pd, ph]: readonly [number, number, number], turn = 0, y = 0): void => void pieces.push({ kind, x, z, y, turn, w: pw, d: pd, h: ph, seed: seed * 31 + n++ });
  const prop = (file: string, x: number, z: number, turn = 0, size = 1): void => void props.push({ file, at: [x, 0, z], turn, size });
  /** Side by side from `x` to the east, `every` meters apart. Newer models look at -z and older ones at +z, so `turn` is the model's own. */
  const row = (files: readonly string[], x: number, z: number, turn: number, every = 1.2): void => files.forEach((f, i) => { if (f) prop(f, x + i * every, z, turn); });
  const lamp = (x: number, z: number, turn: number, color = WARM): void => void lamps.push({ x, z, turn, color });
  const free = (x: number, z: number, r: number): boolean => x > x0 + 1.6 && x < x1 - 1.6 && z > z0 + 1.6 && z < z1 - 1.6 && pieces.every((p) => {
    const turned = p.turn % 180 !== 0;
    const [a, b] = turned ? [p.d, p.w] : [p.w, p.d];
    return p.kind === 'string' || Math.abs(p.x - x) > a / 2 + r || Math.abs(p.z - z) > b / 2 + r;
  });
  /** Trees wherever there is room, but not on the ways. */
  const trees = (many: number, kinds: readonly ('tree' | 'cherry' | 'pine')[], ways: (x: number, z: number) => boolean = () => false): void => {
    for (let i = 0; i < many; i++) {
      const [x, z] = [x0 + 2.5 + rnd() * (w - 5), z0 + 2.5 + rnd() * (d - 5)];
      const kind = kinds[Math.floor(rnd() * kinds.length)];
      if (!free(x, z, 2) || ways(x, z) || props.some((p) => Math.hypot(p.at[0] - x, p.at[2] - z) < (p.file === 'tree' ? 4 : 1.8))) continue;
      if (kind === 'tree') prop('tree', x, z, Math.floor(rnd() * 360), 0.9 + rnd() * 0.5);
      else add(kind, x, z, kind === 'cherry' ? [2.4, 2.4, 4.6 + rnd() * 1.6] : [1.8, 1.8, 4 + rnd() * 2.4], Math.floor(rnd() * 4) * 90);
    }
  };
  const cross = (wide: number) => (x: number, z: number): boolean => Math.abs(x - cx) < wide || Math.abs(z - cz) < wide;
  /** Four lawns with ways between them. */
  const quarters = (wide: number, edge = 1.5): void => { for (const [a, c] of [[x0 + edge, cx - wide], [cx + wide, x1 - edge]]) for (const [b, e] of [[z0 + edge, cz - wide], [cz + wide, z1 - edge]]) lawns.push([a, b, c, e]); };
  const corners = (color: number): void => { for (const [x, z, turn] of [[x0 + 3, cz + 2.9, 180], [x1 - 3, cz - 2.9, 0], [cx - 2.9, z0 + 3, 90], [cx + 2.9, z1 - 3, -90]] as const) lamp(x, z, turn, color); };
  /** A string of lanterns between two places. Its turn is which way it runs. */
  const string = (ax: number, az: number, bx: number, bz: number, high = 4.6): void => void pieces.push({ kind: 'string', x: ax, z: az, y: high, turn: 0, w: bx - ax, d: bz - az, h: 0, seed: seed * 31 + n++ });

  switch (theme) {
    case 'garden': {
      // A pond that fills the middle, a red bridge over its waist, and a way around it.
      add('pond', cx, cz, [w * 0.52, d * 0.46, 0]);
      // The pond is up to 0.284 of w wide to each side, and both ends stand on the path around it.
      add('bridge', cx, cz, [w * 0.568 + 1.6, 3, 2.6]);
      for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, k = 1 + (rnd() - 0.5) * 0.08; if (Math.abs(Math.sin(a)) < 0.2) continue; const s = 0.6 + rnd() * 1.3; add('rock', cx + Math.cos(a) * w * 0.265 * k, cz + Math.sin(a) * d * 0.235 * k, [s * 1.3, s, s * 0.7], Math.floor(rnd() * 4) * 90); }
      for (const [a, b] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3], [0, -0.32], [0, 0.32]]) add('toro', cx + a * w, cz + b * d, [0.9, 0.9, 1.9]);
      add('hall', cx, z0 + 9, [9, 6, 5.5]);
      lawns.push([x0 + 1.5, z0 + 1.5, cx - w * 0.3, z1 - 1.5], [cx + w * 0.3, z0 + 1.5, x1 - 1.5, z1 - 1.5]);
      // Wishes and stone men beside the hall, tea from a machine where nobody sees it from the bridge.
      prop('wishes', cx - 8, z0 + 11, 180); prop('basin', cx + 7, z0 + 13, 180);
      for (let i = 0; i < 5; i++) prop('jizo', cx + 9 + i * 1.1, z0 + 8, 180);
      row(['vending', 'vending'], cx - 14, z0 + 2.4, 0);
      trees(70, ['pine', 'cherry', 'pine', 'tree'], (x, z) => ((x - cx) / (w * 0.31)) ** 2 + ((z - cz) / (d * 0.29)) ** 2 < 1 || Math.abs(x - cx) < 2);
      for (const k of [-1, 1]) for (const m of [-1, 1]) prop('bench', cx + k * 6, cz + m * d * 0.33, m < 0 ? 0 : 180);
      corners(WARM);
      break;
    }
    case 'shrine':
      shrine({ at, rnd, add, prop, lamp: (x, z, turn) => lamp(x, z, turn, PAPER), string, lawn: (r) => void lawns.push(r), free, trees });
      ways = waysOf(at);
      break;
    case 'pagoda': {
      add('pagoda', cx - w * 0.2, cz - d * 0.14, [11, 11, 32]);
      add('gatehouse', cx, z1 - 7, [13, 6, 10]);
      add('hall', cx + w * 0.16, z0 + d * 0.22, [17, 12, 11]);
      add('basin', cx + 4, cz + d * 0.1, [2.4, 2.4, 1.2]);
      for (let i = 0; i < 8; i++) for (const k of [-1, 1]) add('toro', cx + k * 3.6, z1 - 14 - i * 3.4, [0.8, 0.8, 2]);
      lawns.push([x0 + 1.5, cz + 6, cx - 7, z1 - 1.5], [cx + 8, cz + 6, x1 - 1.5, z1 - 1.5]);
      for (let i = 0; i < 3; i++) prop('wishes', cx + 8 + i * 2.9, cz + d * 0.1, 180);
      for (let i = 0; i < 11; i++) prop('jizo', cx - w * 0.2 - 5.5 + i * 1.1, cz - d * 0.14 + 9.5, 180); lamp(cx - w * 0.2, cz - d * 0.14 + 13, 180);
      for (const k of [-1, 1]) prop('kadomatsu', cx + k * 8.5, z1 - 3, 0);
      trees(54, ['pine', 'cherry', 'tree'], (x, z) => Math.abs(x - cx) < 5 && z > z0 + d * 0.3);
      corners(WARM);
      break;
    }
    case 'arch': {
      // A white arch at the end of an avenue, a round basin behind it, and music, chess and dogs around that.
      add('arch', cx, z1 - 9, [17, 5.5, 19]);
      add('basin', cx, cz, [19, 19, 3.2]);
      quarters(12);
      add('figure', cx - w * 0.3, cz, [2.2, 2.2, 5]);
      add('hedge', x0 + w * 0.2, z0 + d * 0.16, [w * 0.24, 1, 1]);
      for (let i = 0; i < 6; i++) add('table', cx + w * 0.3 + (i % 3) * 3 - 3, cz - 2.6 + Math.floor(i / 3) * 5.2, [1, 1, 0.8]);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; if (i % 3) prop('bench', cx + Math.cos(a) * 12.5, cz + Math.sin(a) * 12.5, Math.round(-90 - (a * 180) / Math.PI)); }
      for (const k of [-1, 1]) add('stall', cx + k * 10.5, z0 + 7, [2.6, 2, 2.6], 0);
      // Somebody plays before the basin, and there is something sweet on the way out.
      prop('busker', cx - 6, cz + 15.5, 180); lamp(cx - 8.4, cz + 17.5, 180); prop('crepes', cx + 10, z1 - 6, 180); prop('fortune', cx - 11, z1 - 6, 180);
      prop('mangashelf', cx + w * 0.3 - 4.6, cz, 90); row(['vending', 'vending', 'capsules', 'bin'], cx - 1.8, z0 + 2.4, 0);
      trees(80, ['tree', 'tree', 'cherry'], (x, z) => Math.hypot(x - cx, z - cz) < 14 || cross(4)(x, z));
      corners(WARM);
      for (const [a, b] of [[-11, -11], [11, -11], [-11, 11], [11, 11]]) lamp(cx + a, cz + b, a < 0 ? 90 : -90);
      break;
    }
    case 'fair': {
      add('wheel', cx - w * 0.24, cz - d * 0.1, [46, 7, 50]);
      add('carousel', cx + w * 0.2, cz - d * 0.18, [13, 13, 8]);
      for (let i = 0; i < 9; i++) for (const k of [-1, 1]) add('stall', cx - w * 0.36 + i * (w * 0.086), z1 - (k < 0 ? 15 : 4.5), [3.4, 2.4, 2.7], k < 0 ? 0 : 180);
      for (let i = 0; i < 7; i++) string(cx - w * 0.38 + i * w * 0.12, z1 - 14, cx - w * 0.34 + i * w * 0.12, z1 - 5, 4.4);
      add('octopus', cx + w * 0.38, z1 - 12, [9, 9, 5]);
      add('clock', cx + 4, cz + 5, [1.4, 1.4, 6]);
      for (let i = 0; i < 6; i++) add('parasol', cx + w * 0.34 + (i % 2) * 4, cz - 4 + Math.floor(i / 2) * 4.2, [2.6, 2.6, 2.6]);
      // What eats small change: claws, capsules, moles to ride, and a booth that takes the picture afterwards.
      row(['crane', 'crane', 'crane', 'capsules', 'capsules', 'vending'], cx + 8, cz + 9, 0);
      for (let i = 0; i < 4; i++) prop('moleride', cx + 8 + i * 2, cz + 14, 160 + i * 15);
      prop('photobooth1', cx - 2, cz + 9, 180); prop('photobooth2', cx - 4.4, cz + 9, 180); prop('lottery', cx - 8, cz + 9, 180); prop('crepes', cx - 12, cz + 9, 180);
      for (let i = 0; i < 5; i++) prop(i % 2 ? 'foodtable1' : 'foodtable2', cx - 12 + i * 3, cz + 13.5, i * 37);
      trees(40, ['tree', 'cherry'], (_, z) => z > z1 - 18);
      corners(0xffb6d8);
      break;
    }
    case 'sports': {
      add('nets', x0 + 21, z0 + 21, [36, 36, 15]);
      for (const k of [0, 1]) {
        const x = cx + 14 + k * 21;
        add('hoops', x, z0 + 19, [15, 27, 4]);
        for (const [fx, fz, long, turn] of [[x, z0 + 4.5, 17, 0], [x, z0 + 33.5, 17, 0]] as const) add('fence', fx, fz, [long - (fz > z0 + 20 ? 5 : 0), 0.1, 4], turn);
        add('flood', x - 9, z0 + 19, [0.6, 0.6, 11], 90);
      }
      add('fence', cx + 45 > x1 - 2 ? x1 - 2 : cx + 45, z0 + 19, [29, 0.1, 4], 90);
      add('octopus', x0 + 14, z1 - 15, [10, 10, 5.5]);
      add('swings', x0 + 29, z1 - 9, [6, 1.6, 2.8]);
      add('seesaw', x0 + 30, z1 - 16, [3.2, 0.6, 0.7]);
      add('sand', x0 + 29, z1 - 23, [6, 5, 0.3]);
      add('climber', x0 + 40, z1 - 14, [3, 3, 3.4]);
      for (let i = 0; i < 2; i++) { add('quarter', cx + 13, z1 - 10 - i * 14, [10, 4, 2.2], i ? 0 : 180); }
      add('rail', cx + 13, z1 - 17, [5, 0.2, 0.6]);
      lawns.push([cx + 22, z1 - 30, x1 - 1.5, z1 - 1.5]);
      row(['vending', 'vending', 'vending', 'bin'], cx + 2, z0 + 2.4, 0);
      for (let i = 0; i < 3; i++) prop('bench', cx + 2.6, z0 + 11 + i * 6, 90);
      prop('moleride', x0 + 36, z1 - 8, 200); prop('moleride', x0 + 38, z1 - 8, 160);
      trees(40, ['tree', 'cherry'], (_, z) => z < z1 - 32);
      corners(COLD);
      break;
    }
    case 'market': case 'stalls': {
      const wide = 3.2, rows = Math.max(1, Math.floor((d - 5) / 9)), many = Math.max(1, Math.floor((w - 4) / (wide + 0.9)));
      for (let r = 0; r < rows; r++) {
        const z = z0 + 5 + r * ((d - 4) / rows);
        for (let i = 0; i < many; i++) for (const k of [-1, 1]) {
          if (rnd() < 0.1 || z + k * 3.2 > z1 - 1.6) continue;
          add('stall', x0 + (w - many * (wide + 0.9)) / 2 + (i + 0.5) * (wide + 0.9), z + k * 3.2, [wide, 2.2, 2.7], k < 0 ? 0 : 180);
        }
        for (let i = 0; i < many; i += 2) { const x = x0 + 2 + (i + 0.5) * (w / many) * 0.96; string(x, z - 3, Math.min(x1 - 1, x + 3), Math.min(z1 - 1, z + 3), 4.3); }
        for (let i = 0; i < many; i += 3) {
          const [x, seat] = [x0 + 4 + i * (wide + 0.9), Math.floor(rnd() * 360)];
          // Something to eat at, a claw machine, or somebody who reads a hand.
          prop((['beertable', 'foodtable1', 'beertable', 'fortune'] as const)[(i / 3 + r) % 4], x, z, seat);
          for (let m = 0; m < 3; m++) { const a = ((seat + m * 120) * Math.PI) / 180; if ((i / 3 + r) % 2 === 0) prop('stool', x + Math.cos(a) * 0.95, z + Math.sin(a) * 0.95, m * 40); }
          if (i + 2 < many && i % 2) prop('crane', x + wide + 0.9, z, r % 2 ? 0 : 180);
        }
      }
      lamp(x0 + 2, z0 + 2, 0); lamp(x1 - 2, z1 - 2, 180);
      break;
    }
    case 'lantern': {
      add('gatehouse', cx, cz, [15, 7, 12.5]);
      for (let i = 0; i < 4; i++) for (const k of [-1, 1]) { add('toro', cx + k * 5, cz + 6.5 + i * 3.6, [0.8, 0.8, 2]); add('stall', cx + k * 12.5, cz + 4 + i * 4, [3.2, 2.2, 2.7], k < 0 ? 90 : 270); }
      for (let i = 0; i < 4; i++) string(cx - 10, cz + 5 + i * 4, cx + 10, cz + 5 + i * 4, 5);
      add('basin', cx - 9, cz - 11, [3, 2, 0.9]);
      for (const k of [-1, 1]) { prop('kadomatsu', cx + k * 2.6, cz + 4.6, 0); prop('jizo', cx + k * 8.5, cz + 2.2, 180); }
      prop('wishes', cx + 9, cz - 11, 180); if (free(cx - 7.5, cz + 16, 0.5)) prop('lottery', cx - 7.5, cz + 16, 180);
      trees(26, ['cherry', 'pine'], (x) => Math.abs(x - cx) < 5);
      corners(PAPER);
      break;
    }
    case 'bath': {
      add('bathhouse', cx, z0 + d * 0.38, [Math.min(24, w - 10), 13, 9]);
      for (const k of [-1, 1]) add('toro', cx + k * 4.5, z0 + d * 0.38 + 9, [0.8, 0.8, 2]);
      for (let i = 0; i < 3; i++) prop('bicycle', cx + 7 + i * 1.1, z0 + d * 0.38 + 8, 90);
      prop('vending', cx - 8, z0 + d * 0.38 + 6.6, 0); prop('vending', cx - 9.2, z0 + d * 0.38 + 6.6, 0);
      // Where one waits for those who take longer.
      row(['lockers', 'lockers'], cx + 7.4, z0 + d * 0.38 + 6.6, 0, 1.6); prop('umbrellarack', cx + 3.4, z0 + d * 0.38 + 7, 180);
      prop('massage', cx - 10.6, z0 + d * 0.38 + 7.2, 180); prop('bench', cx - 6, z0 + d * 0.38 + 9.4, 0); prop('basin', cx + 4.6, z0 + d * 0.38 + 11, 180);
      trees(18, ['pine', 'tree'], (x) => Math.abs(x - cx) < 4);
      corners(WARM);
      break;
    }
    case 'skate': {
      add('quarter', cx, z0 + 4.5, [w - 12, 4.5, 2.8]);
      add('quarter', cx, z1 - 4.5, [w - 12, 4.5, 2.2], 180);
      add('quarter', cx - 5, cz + 2.1, [7, 3.4, 1.2], 180); add('quarter', cx - 5, cz - 1.4, [7, 3.4, 1.2]);
      add('rail', cx + 7, cz, [6, 0.2, 0.55], 90);
      add('shed', cx + 11.5, cz + 5, [4, 1.6, 0.5]);
      for (const k of [-1, 1]) add('flood', cx + k * (w / 2 - 3), cz, [0.6, 0.6, 10], k < 0 ? 90 : 270);
      add('fence', x0 + 1, cz, [d - 6, 0.1, 3], 90);
      for (let i = 0; i < 3; i++) prop('bench', x1 - 2.4, cz - 8 + i * 5, -90);
      prop('amps', x1 - 2.2, cz + 8.5, 90); row(['vending', 'capsules'], x0 + 3, z1 - 9, 180); prop('bin', x1 - 2.4, cz - 10, -90);
      corners(COLD);
      break;
    }
    case 'batting': {
      add('nets', cx, cz, [w - 5, d - 5, 16]);
      prop('vending', cx - 3, z1 - 2.4, 0); prop('vending', cx - 4.2, z1 - 2.4, 0);
      row(['crane', 'capsules', 'bin'], cx + 2, z1 - 2, 0); prop('bench', cx - 7, z1 - 1.8, 180);
      lamp(x0 + 2, z1 - 1.5, 90, COLD); lamp(x1 - 2, z1 - 1.5, -90, COLD);
      break;
    }
    case 'clock': {
      add('clock', cx, cz, [3.4, 3.4, 15]);
      for (const k of [-1, 1]) { add('basin', cx + k * 9, cz, [5, 9, 1.4]); for (const m of [-1, 1]) add('hedge', cx + k * 9, cz + m * 9, [7, 1.1, 0.8]); }
      for (let i = 0; i < 6; i++) add('parasol', cx - 7.5 + i * 3, z0 + 6, [2.6, 2.6, 2.6]);
      for (const m of [-1, 1]) for (const k of [-1, 1]) prop('bench', cx + k * 3.4, cz + m * 4.6, m < 0 ? 0 : 180);
      prop('busker', cx, cz + 7.5, 180); prop('crepes', cx + 5, z1 - 3, 180); prop('waiting', cx - 5, z1 - 3, 180);
      trees(24, ['tree', 'cherry'], cross(4));
      corners(WARM);
      break;
    }
    case 'court': {
      const long = d > w;
      const [a, b] = long ? [w, d] : [d, w];
      add('hoops', cx, cz, [Math.min(14, a - 5), Math.min(25, b - 5), 4], long ? 0 : 90);
      for (const [x, z, len, turn] of [[cx, z0 + 1, w - 2, 0], [cx - 2, z1 - 1, w - 6, 0], [x0 + 1, cz, d - 2, 90], [x1 - 1, cz, d - 2, 90]] as const) add('fence', x, z, [len, 0.1, 4], turn);
      for (const k of [-1, 1]) add('flood', cx + k * (w / 2 - 1.8), cz + k * (d / 2 - 1.8), [0.6, 0.6, 9], k < 0 ? 90 : 270);
      prop('bench', x0 + 2.2, cz, 90); prop('bin', x0 + 2.2, cz + 1.6, 90);
      prop('vending', x0 + 1.5, cz - 2.2, 90); prop('amps', x0 + 2, cz + 4, -90);
      lamp(x1 - 2, z1 - 2, 180, COLD);
      break;
    }
    case 'play': {
      add('octopus', cx - w * 0.14, cz - d * 0.12, [8, 8, 4.6]);
      add('swings', cx + w * 0.26, z0 + 4, [5, 1.6, 2.7]);
      add('climber', cx + w * 0.3, cz + 2, [2.6, 2.6, 3]);
      add('sand', cx - w * 0.2, z1 - 5, [5, 4, 0.3]);
      add('seesaw', cx + 2, z1 - 4, [3, 0.6, 0.7]);
      add('fence', x0 + 0.8, cz, [d - 3, 0.1, 1.2], 90); add('fence', x1 - 0.8, cz, [d - 3, 0.1, 1.2], 90);
      for (const k of [-1, 1]) prop('bench', cx + k * 4, z0 + 1.6, 0);
      for (const [i, x] of [cx + 5.4, cx + 7.2, cx - 1.4].entries()) if (free(x, z1 - 2.6, 0.7)) prop('moleride', x, z1 - 2.6, 165 + i * 15); prop('capsules', cx, z0 + 1.2, 0);
      trees(14, ['tree', 'cherry']);
      lamp(x0 + 2, z0 + 2, 0); lamp(x1 - 2, z1 - 2, 180);
      break;
    }
    case 'plots': {
      for (let x = x0 + 3.4; x < x1 - 2.4; x += 3.4) for (let z = z0 + 4; z < z1 - 3; z += 4.4) if (rnd() < 0.9 && Math.abs(x - cx) > 1.2) add('plot', x, z, [1.5, 3, 0.9]);
      add('shed', x1 - 3, z0 + 1.9, [3, 2, 2.4]);
      add('fence', cx - w / 4 - 0.8, z1 - 0.8, [w / 2 - 2.6, 0.1, 2], 0); add('fence', cx + w / 4 + 0.8, z1 - 0.8, [w / 2 - 2.6, 0.1, 2], 0);
      string(x0 + 2, z0 + 3, x1 - 2, z1 - 3, 3.8); string(x1 - 2, z0 + 4, x0 + 2, z1 - 3, 3.7);
      // What grows here belongs to everybody, and so do the fridge and the books.
      prop('fridge', x1 - 5.4, z0 + 1.6, 180); prop('mangashelf', x1 - 6.6, z0 + 1.3, 0); prop('beertable', cx, cz, 20); prop('stool', cx + 0.3, cz + 0.95, 0); prop('stool', cx - 0.3, cz - 0.95, 50);
      trees(6, ['tree']);
      lamp(cx, z1 - 2, 180);
      break;
    }
    case 'chess': {
      for (let i = 0; i < 6; i++) add('table', cx - 4 + (i % 3) * 4, cz - 2.5 + Math.floor(i / 3) * 5, [1, 1, 0.8]);
      add('hedge', cx, z0 + 2.2, [w * 0.6, 1, 0.9]); add('hedge', cx, z1 - 2.2, [w * 0.3, 1, 0.9]);
      for (const k of [-1, 1]) for (const m of [-1, 0, 1]) prop('bench', cx + k * (w / 2 - 2.2), cz + m * 4, k < 0 ? 90 : -90);
      add('stall', x1 - 4.5, z1 - 4, [2.4, 2, 2.6], 180);
      prop('mangashelf', cx - w * 0.3 - 1.4, z0 + 2.2, 0); prop('vending', cx + w * 0.3 + 1.4, z0 + 2, 0);
      trees(16, ['tree']);
      corners(WARM);
      break;
    }
    case 'fox': {
      for (let i = 0; i < 9; i++) add('torii', cx, z1 - 2 - i * 1.25, [2.8, 0.35, 3.2]);
      add('hall', cx, z0 + 4.6, [5.4, 4.4, 4.4]);
      for (const k of [-1, 1]) { add('fox', cx + k * 2.5, z0 + 9, [0.8, 1.1, 1.9]); add('toro', cx + k * 3, z1 - 3, [0.7, 0.7, 1.8]); }
      prop('wishes', Math.max(x0 + 1.8, cx - 5), z0 + 7, 150); for (let i = 0; i < 4; i++) if (free(cx + 4 + i, z0 + 7, 0)) prop('jizo', cx + 4 + i, z0 + 7, 180);
      for (const k of [-1, 1]) if (d > 14) prop('kadomatsu', cx + k * 2.1, z1 - 1.6, 0);
      trees(20, ['pine', 'cherry', 'tree'], (x) => Math.abs(x - cx) < 3.4);
      lamp(x0 + 2, z1 - 2, 90, PAPER);
      break;
    }
    case 'fountain': {
      add('basin', cx, cz, [9, 9, 2.6]);
      for (const [x, z, turn] of [[cx, cz - 7, 180], [cx, cz + 7, 0], [cx - 7, cz, 270], [cx + 7, cz, 90]] as const) if (free(x, z, 0.5)) prop('bench', x, z, turn);
      prop('crepes', x1 - 3.4, z1 - 3.2, 180); prop('mangashelf', x0 + 2, z0 + 2, 45);
      trees(20, ['tree', 'cherry'], cross(3));
      corners(WARM);
      break;
    }
    case 'figure': {
      add('figure', cx, cz, [3, 3, 8]);
      for (const k of [-1, 1]) for (const m of [-1, 1]) { add('hedge', cx + k * 5.5, cz + m * 5.5, [4, 1, 0.8]); prop('bench', cx + k * 4, cz + m * 4.2, m < 0 ? 180 : 0); }
      prop('waiting', cx, z1 - 2.6, 180);
      trees(16, ['cherry'], cross(3));
      corners(COLD);
    }
  }
  return { theme, at, pieces, props, lamps, lawns, glows: pieces.flatMap(glowsOf), ways };
}

const EMBER = 0xff9a48, RUBY = 0xff5a30, GROUND = 0xf4ecc0;
/** What light a piece gives. At turn 0 it looks south. */
function glowsOf(p: Piece): Glow[] {
  const at = (u: number, y: number, v: number, color: number, power: number): Glow => { const [x, z] = placed(p.x, p.z, p.turn, u, v); return { x, y: p.y + y, z, color, power }; };
  const { w, d, h } = p;
  switch (p.kind) {
    case 'toro': return [at(0, h * 0.72, 0, EMBER, 1.5)];
    case 'hall': return [at(-w * 0.28, h * 0.34, d * 0.62, EMBER, w * 0.34), at(w * 0.28, h * 0.34, d * 0.62, EMBER, w * 0.34)];
    case 'torii': return p.seed % 4 === 0 && w < 4 ? [at(0, h * 0.5, 0, RUBY, 1.3)] : [];
    case 'lanterns': return [-0.33, 0, 0.33].map((k) => at(k * w, h * 0.52, 0.9, EMBER, w * 0.32));
    case 'barrels': return [at(0, h + 0.5, 1.2, EMBER, 1.6)];
    case 'stage': return [at(-w * 0.25, h * 0.5, d * 0.2, WARM, 4), at(w * 0.25, h * 0.5, d * 0.2, WARM, 4), at(0, 1.6, d * 0.7, EMBER, 2.4)];
    case 'teahouse': return [at(0, 2, d * 0.72, EMBER, 4), at(0, 1.6, 0, EMBER, 2)];
    case 'sacred': return [at(-2.6, 1, 2.6, GROUND, 2), at(2.6, 1, 2.6, GROUND, 2)];
    case 'uplight': return [at(0, 0.9, 0, GROUND, 2)];
    case 'nodate': return [at(0.6, 1.1, 0.3, EMBER, 1.3)];
    case 'stall': return [at(0, 1.9, d * 0.5, WARM, 1.1)];
    case 'mere': return [at(-w * 0.2, 0.5, d * 0.1, EMBER, 1.2), at(w * 0.25, 0.5, -d * 0.2, EMBER, 1.2), at(0, 0.5, d * 0.28, EMBER, 1.2)];
    default: return [];
  }
}
