import { unzlibSync } from 'three/addons/libs/fflate.module.js';
import { along, doorsOf, moved, panesOf, shaftsOf, type Entrance, type Lift } from '../entrances.ts';
import { box, type Box, type DoorDef } from '../shape.ts';
import COCOON from './lots/cocoon.json' with { type: 'json' };
import BATH from './lots/bath.json' with { type: 'json' };
import CENTRAL from './lots/central.json' with { type: 'json' };
import CROWN from './lots/crown.json' with { type: 'json' };
import EIGHT from './lots/eight.json' with { type: 'json' };
import FOREST from './lots/forest.json' with { type: 'json' };
import FURNACE from './lots/furnace.json' with { type: 'json' };
import GATES from './lots/gates.json' with { type: 'json' };
import HALO from './lots/halo.json' with { type: 'json' };
import HUNG from './lots/hung.json' with { type: 'json' };
import LOOP from './lots/loop.json' with { type: 'json' };
import MOON from './lots/moon.json' with { type: 'json' };
import PAIR from './lots/pair.json' with { type: 'json' };
import ROOMS from './lots/rooms.json' with { type: 'json' };
import SAIL from './lots/sail.json' with { type: 'json' };
import SHIP from './lots/ship.json' with { type: 'json' };
import STACK from './lots/stack.json' with { type: 'json' };
import TOLL from './lots/toll.json' with { type: 'json' };
import TWIST from './lots/twist.json' with { type: 'json' };
import CARP from './lots/carp.json' with { type: 'json' };
import FORT from './lots/fort.json' with { type: 'json' };
import FOUNDRY from './lots/foundry.json' with { type: 'json' };
import RAINDROP from './lots/raindrop.json' with { type: 'json' };
import UNDER from './lots/under.json' with { type: 'json' };
import VAULT from './lots/vault.json' with { type: 'json' };
import WELL from './lots/well.json' with { type: 'json' };
import WHEEL from './lots/wheel.json' with { type: 'json' };
import WILLOW from './lots/willow.json' with { type: 'json' };
import { WAYS } from './ways-in.ts';

/**
 * Blocks that belong to a landmark: docs/LANDMARKS.md. The city builds nothing of its own there and stays lower around them. Take one out of the
 * list and its block is a block again. `hulls` is the tower in a few large blocks from the middle of the lot, for the map and for flyers to keep off.
 */
export interface Lot {
  id: 'bath' | 'carp' | 'central' | 'cocoon' | 'crown' | 'eight' | 'forest' | 'fort' | 'foundry' | 'furnace' | 'gates' | 'halo' | 'hung' | 'loop' | 'moon' | 'pair' | 'raindrop' | 'rooms' | 'sail' | 'ship' | 'stack' | 'toll' | 'twist' | 'under' | 'vault' | 'well' | 'wheel' | 'willow';
  en: string;
  ja: string;
  /** What the map says it is. */
  kind: string;
  at: readonly [x: number, z: number];
  half: readonly [x: number, z: number];
  high: number;
  /** Where somebody stands who comes by the map, and which way to have it in front of them, in degrees. */
  door: readonly [x: number, z: number, facing: number];
  /** Where somebody lands who wants to the top, and how high that is. */
  top: readonly [x: number, z: number, y: number];
  /** How much higher than usual houses around it may be. With many landmarks the whole middle of the city would be low otherwise. */
  crowd?: number;
  /** Its floor has a way down, so the lot brings no ground of its own. */
  pit?: true;
  hulls: readonly (readonly [x0: number, z0: number, x1: number, z1: number, top: number, bottom?: number])[];
}
export const LOTS: readonly Lot[] = [
  {
    id: 'loop', en: 'The Loop', ja: '環', kind: 'Broadcast Center', at: [-65.5, 189], half: [52, 47], high: 200, door: [41, -40, 106], top: [0, -14, 186],
    hulls: [[-50, -45, -12, 45, 38], [-50, 15, 50, 45, 38], [-50, -45, -12, -8, 198], [12, 8, 50, 45, 184], [-42, -38, 42, -8, 190, 149], [12, -38, 42, 38, 186, 149]],
  },
  {
    id: 'crown', en: 'The Crown', ja: '王冠', kind: 'Office Tower and Club', at: [-502.5, -480], half: [50, 51], high: 330, door: [14, 50, -10], top: [0, 19.6, 222],
    hulls: [[-46, -46, 46, 46, 62], [-34, -40, 34, 40, 100], [-25, -28, 25, 28, 131], [-22, -22, 22, 22, 232], [-15, -15, 15, 15, 262], [-5, -5, 5, 5, 310]],
  },
  {
    id: 'halo', en: 'Floating Garden', ja: '浮庭', kind: 'Offices and Rooftop Garden', at: [65.5, -181.5], half: [52, 39], high: 182, door: [3, 36, 0], top: [0, 20.8, 168],
    hulls: [[-40, -20, -18, 20, 173], [18, -20, 40, 20, 173], [-42, -24, -13, 24, 169, 145], [13, -24, 42, 24, 169, 145], [-13, 13, 13, 24, 169, 145], [-13, -24, 13, -13, 169, 145]],
  },
  {
    id: 'twist', en: 'The Twist', ja: '捻塔', kind: 'Office Tower', at: [188, 64.5], half: [46, 53.5], high: 204, door: [-25, 49, -27], top: [12, -18, 191],
    hulls: [[-27, -29, 27, 29, 192]],
  },
  {
    id: 'hung', en: 'Hung House', ja: '吊楼', kind: 'Bank', at: [-185, -64.5], half: [43, 53.5], high: 192, door: [20, 45, 24], top: [12, 6.5, 177.7],
    hulls: [[-28, -30, 28, -9, 148, 12], [-28, -9, 28, 9, 180, 12], [-28, 9, 28, 30, 116, 12]],
  },
  {
    id: 'rooms', en: 'Ten Thousand Rooms', ja: '満室', kind: 'Capsule Hotel', at: [298.5, -64.5], half: [47.5, 53.5], high: 165, door: [0, 42, 0], top: [-13, -13.5, 153],
    hulls: [[-26, -26.5, -7, -7.5, 148], [6, -25, 25, -6, 117], [-24, 5.5, -5, 24.5, 104], [7.5, 8, 26.5, 27, 135]],
  },
  {
    id: 'ship', en: 'Night Ship', ja: '夜船', kind: 'Hotel and Rooftop Pool', at: [65.5, -480], half: [52.5, 50.5], high: 190, door: [-26, 48, -34], top: [-29, 2, 186],
    crowd: 1.6,
    hulls: [...[-35, 0, 35].flatMap((x) => [[x - 12, -28, x + 12, 21, 42], [x - 12, -14, x + 12, 12, 172]] as const), [-54, -12, 68, 18, 190, 172]],
  },
  {
    id: 'moon', en: 'Moon Cage', ja: '月籠', kind: 'Radio Station and Bar', at: [65.3, 294.9], half: [52.8, 42.6], high: 182, door: [13, 41, 17], top: [-35, 6, 100],
    crowd: 1.6,
    hulls: [[-50, -15, -26, 15, 101], [26, -13, 48, 13, 136], [-26, -10, 26, 10, 95, 40]],
  },
  {
    id: 'toll', en: 'Tollgate', ja: '関所', kind: 'Offices over the Expressway', at: [298.5, -181.5], half: [47.5, 39], high: 130, door: [-16, 36, -38], top: [1, 5, 129],
    crowd: 1.6,
    hulls: [[-18, -17, 18, 18, 129], [-47, -27, 47, 27, 28]],
  },
  {
    id: 'sail', en: 'White Sail', ja: '白帆', kind: 'Hotel', at: [187.9, -364.6], half: [45.9, 40.2], high: 252, door: [-16, 39, -26], top: [2, 14, 178],
    crowd: 1.6,
    hulls: [[-35, 8, 35, 30, 92], [-31, 2, 31, 21, 130], [-22, -10, 22, 10, 183], [-12, -31, 12, -10, 197]],
  },
  {
    id: 'stack', en: 'The Stack', ja: '積木', kind: 'Apartments', at: [399.8, 294.9], half: [36.9, 42.6], high: 229, door: [-20, 36, -35], top: [8, 8, 198],
    crowd: 2.2,
    hulls: [[-17, -17, 17, 17, 190], [-13, -13, 15, 13, 213]],
  },
  {
    id: 'forest', en: 'Standing Forest', ja: '立森', kind: 'Apartments and Hot Spring', at: [-65.3, -275.1], half: [52.8, 37.7], high: 155, door: [6, 35, 27], top: [-31.4, 9.4, 152],
    crowd: 2.2,
    hulls: [[-41, -20, -5, 14, 158], [9, -11, 41, 19, 110]],
  },
  {
    id: 'eight', en: 'Eightfold', ja: '八重', kind: 'Exchange', at: [-288, 189], half: [47.6, 46.6], high: 287, door: [-7, 45, -7], top: [13, 13, 225],
    crowd: 2.2,
    hulls: [[-25, -25, 25, 25, 41], [-20, -20, 20, 20, 225], [-7, -7, 7, 7, 247]],
  },
  {
    id: 'cocoon', en: 'The Cocoon', ja: '繭', kind: 'School of Fashion', at: [-185, 295], half: [43, 42.4], high: 204, door: [-9, 41, -18], top: [0, 0, 171],
    crowd: 2.2,
    hulls: [[-22, -20, 22, 22, 150], [-13, -12, 13, 13, 190]],
  },
  {
    id: 'pair', en: 'The Pair', ja: '対塔', kind: 'Offices and Arcade', at: [298.5, 402], half: [47.5, 47.4], high: 282, door: [0, 43, 0], top: [0, 0, 112],
    crowd: 2.2,
    hulls: [[-42, -16, -10, 17, 200], [10, -16, 42, 17, 200], [-33, -8, -19, 8, 245], [19, -8, 33, 8, 245], [-10, -3, 10, 3, 112, 103], [-11, -20, 11, 20, 13]],
  },
  {
    id: 'willow', en: 'Willow', ja: '柳', kind: 'Lookout', at: [-390.5, -275], half: [37.9, 37.5], high: 346, door: [9, 34, 15], top: [14, 4, 242],
    crowd: 2.2,
    hulls: [[-28, -24, 28, 24, 84], [-19, -16, 19, 16, 166, 84], [-26, -23, 26, 23, 262, 166], [-3, -3, 3, 3, 300]],
  },
];

/** Those in the districts around the square mile. Each has a whole block of its tile, or a part of one. */
export const OUTER: readonly Lot[] = [
  {
    id: 'vault', en: 'The Vault', ja: '平穏塔', kind: 'Office of Public Calm', at: [1250, 2990], half: [38, 33], high: 190, door: [0, 30, 0], top: [0, 12, 177],
    crowd: 1.6,
    hulls: [[-26, -20, 26, 20, 177]],
  },
  {
    id: 'central', en: 'Union Central', ja: '連合中央駅', kind: 'Main Station', at: [-1288, 314], half: [75, 73], high: 62, door: [-4, 34, 0], top: [0, 0, 44],
    crowd: 4,
    hulls: [[-62, -27, 62, 27, 30], [-34, -27, 34, 27, 44], [-50, -70, 50, -27, 22]],
  },
  {
    id: 'bath', en: 'House of a Thousand Baths', ja: '千湯', kind: 'Bathhouse', at: [96, -3642], half: [27, 30], high: 40, door: [2.6, 24, 0], top: [0, 0, 32],
    crowd: 4,
    hulls: [[-20, -18, 20, 14, 7], [-14, -15, 14, 8, 17], [-7, -11, 7, 2, 31], [8, -27, 11, -24, 37]],
  },
  {
    id: 'wheel', en: 'All Night Wheel', ja: '終夜', kind: 'Discount Store', at: [209, -2061], half: [38, 48], high: 84, door: [-6.2, 40, 0], top: [-10, 4, 47],
    crowd: 2.4,
    hulls: [[-34, -43, 34, 25, 47], [-15, 27, 15, 34, 82]],
  },
  {
    id: 'furnace', en: 'Furnace Nine', ja: '九号炉', kind: 'Old Ironworks', at: [3471, 1112], half: [80, 66], high: 104, door: [-10, 48, 0], top: [-3, 4.6, 56],
    crowd: 2,
    hulls: [[-11, -19, 18, 8, 80], [22, -20, 66, -8, 44], [-55, 7, -13, 45, 20], [-66, -50, -30, -36, 100], [27, 17, 41, 31, 52], [10, 19, 73, 29, 53, 43]],
  },
  {
    id: 'well', en: 'The Well', ja: '井戸', kind: 'Homes', at: [-3100, -3312], half: [62, 62], high: 192, door: [26, 32, 40], top: [0, 24.5, 177],
    crowd: 1.5,
    hulls: [[-32, -32, 32, 32, 189, 13]],
  },
  {
    id: 'gates', en: 'Thousand Gates', ja: '千鳥居', kind: 'Shrine on a Hill', at: [-2696, -2296], half: [90, 90], high: 46, door: [-27.7, 28, 60], top: [-6, -17.4, 35],
    crowd: 5,
    hulls: [[-50, -60, 38, 12, 12], [-30, -44, 18, -4, 28], [-15, -33, 3, -15, 43]],
  },
  {
    id: 'fort', en: 'Shiomi Base', ja: '潮見基地', kind: 'Army Base', at: [3800, -3800], half: [188, 188], high: 64, door: [0, 168, 0], top: [33.3, 172, 17],
    crowd: 5,
    hulls: [[-141, -168, 17, -104, 21], [-176, 60, -124, 168, 20], [-44, 56, 44, 118, 14], [108, -130, 144, -94, 40]],
  },
  {
    id: 'foundry', en: 'Daybreak Steel', ja: '暁製鋼', kind: 'Steelworks', at: [3400, 2200], half: [188, 188], high: 128, door: [0, -70, 0], top: [0, 0, 44],
    crowd: 2,
    hulls: [[-172, -46, 148, 26, 46], [-172, 66, 172, 108, 22], [-96, -150, -44, -98, 100], [20, -150, 72, -98, 100]],
  },
  {
    id: 'raindrop', en: 'Raindrop', ja: '雨玉', kind: 'Biosphere', at: [-2600, -1400], half: [188, 188], high: 114, door: [0, 92, 0], top: [-12, -18, 53],
    crowd: 5,
    hulls: [[-65, -65, 65, 65, 40], [-74, -50, 74, 50, 60], [-50, -74, 50, 74, 60], [-52, -52, 52, 52, 92], [-30, -30, 30, 30, 113]],
  },
  {
    id: 'carp', en: 'Golden Carp Bank', ja: '金鯉銀行', kind: 'Private Bank', at: [1942, 3144], half: [45, 43], high: 294, door: [0, 40, 0], top: [18, 0, 216.3],
    crowd: 1.4, pit: true,
    hulls: [[-36, -34, 36, 34, 24], [-27, -25, 27, 25, 160], [-21, -19.5, 21, 19.5, 216], [-15, -14, 15, 14, 248], [-8, 10, 8, 32, 294, 216]],
  },
];
/** What lies under the streets and belongs to no block. It's only there for whoever is down there, and it may run on under many tiles. */
export const DEEP: readonly Lot[] = [
  { id: 'under', en: 'Gold Line', ja: '金鯉線', kind: 'Tunnels', at: [1942, 3144], half: [1, 1], high: 1, door: [-60, 9, 0], top: [-60, 9, -22.95], pit: true, hulls: [] },
];
const EVERY = [...LOTS, ...OUTER], ALL = [...EVERY, ...DEEP];

/** The lot that something belongs to, if it lies on one. `more` is how far around it counts as well. */
export const lotAt = (x: number, z: number, more = 0): Lot | undefined => EVERY.find(({ at, half }) => Math.abs(x - at[0]) < half[0] + more && Math.abs(z - at[1]) < half[1] + more);

/** How high a tower may stand at a place: low across the street from a landmark, and higher the further off it is, so that each can be seen. */
export function under(lots: readonly Pick<Lot, 'at' | 'half' | 'high' | 'crowd'>[], x: number, z: number, high: number): number {
  return lots.reduce((h, l) => {
    const away = Math.hypot(Math.max(0, Math.abs(x - l.at[0]) - l.half[0]), Math.max(0, Math.abs(z - l.at[1]) - l.half[1]));
    if (away > 260) return h;
    const k = away < 90 ? 0.2 + away * 0.0014 : away < 215 ? 0.326 + (away - 90) * 0.0014 : 0.5 + (away - 215) * 0.011;
    return Math.min(h, l.high * k * (l.crowd ?? 1) * (0.86 + 0.24 * Math.abs(Math.sin(x * 1.7 + z))));
  }, high);
}

const FILES: Record<Lot['id'], { from: number[]; boxes: string[]; slopes: string[] }> = { bath: BATH, carp: CARP, central: CENTRAL, cocoon: COCOON, crown: CROWN, eight: EIGHT, forest: FOREST, fort: FORT, foundry: FOUNDRY, furnace: FURNACE, gates: GATES, halo: HALO, hung: HUNG, loop: LOOP, moon: MOON, pair: PAIR, raindrop: RAINDROP, rooms: ROOMS, sail: SAIL, ship: SHIP, stack: STACK, toll: TOLL, twist: TWIST, under: UNDER, vault: VAULT, well: WELL, wheel: WHEEL, willow: WILLOW };
/** Reads base64 without the browser's help, since the rules run without one. */
function bytes(text: string): Uint8Array {
  const code = new Uint8Array(128);
  [...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'].forEach((c, i) => (code[c.charCodeAt(0)] = i));
  const out = new Uint8Array(Math.floor((text.replace(/=+$/, '').length * 3) / 4));
  for (let i = 0, k = 0; k < out.length; i += 4) {
    const four = (code[text.charCodeAt(i)] << 18) | (code[text.charCodeAt(i + 1)] << 12) | (code[text.charCodeAt(i + 2) & 127] << 6) | code[text.charCodeAt(i + 3) & 127];
    out[k++] = four >> 16;
    if (k < out.length) out[k++] = (four >> 8) & 255;
    if (k < out.length) out[k++] = four & 255;
  }
  return out;
}
/**
 * Six numbers a box: its low corner as the step from the box before, and its size, in squares of 25 cm across and centimeters up. They come out in
 * centimeters. A box with a leaning top has two more, how much it climbs along x and z in ten thousandths. tools/landmarks/lot-file.ts packs them,
 * each number in two rows of bytes, the low ones first.
 */
function corners(rows: readonly string[], from: readonly number[]): Int32Array {
  const raw = rows.map((r) => unzlibSync(bytes(r))), each = rows.length / 2, many = raw[0]?.length ?? 0;
  const out = new Int32Array(many * each);
  for (let k = 0; k < each; k++) for (let i = 0; i < many; i++) {
    const u = raw[2 * k][i] | (raw[2 * k + 1][i] << 8), v = (u >>> 1) ^ -(u & 1);
    out[i * each + k] = k > 5 ? v : k > 2 ? out[i * each + k - 3] + v : i ? out[i * each + k - each] + v : v;
  }
  for (let i = 0; i < out.length; i += each) for (const k of [0, 2, 3, 5]) out[i + k] = out[i + k] * 25 + from[k % 3 ? 1 : 0];
  return out;
}
/** Everything solid on a lot, from tools/landmarks/boxes.ts: walls, floors and roofs as upright boxes, some with a leaning top, and the ground under them. */
export function lotBoxes({ id, at: [x, z], half: [w, d], pit }: Lot): Box[] {
  const { from, boxes, slopes } = FILES[id], n = corners(boxes, from), q = corners(slopes, from);
  const out: Box[] = pit ? [] : [box(x - w, -0.5, z - d, x + w, 0, z + d, 'paving', { hidden: true })];
  for (let i = 0; i < n.length; i += 6) {
    const [x0, y0, z0, x1, y1, z1] = [0, 1, 2, 3, 4, 5].map((k) => n[i + k] / 100);
    const low = WAYS[id].free && y0 < 0.1 && inFront(id, (x0 + x1) / 2, (z0 + z1) / 2) ? 2.7 : y0;
    if (y1 > low) out.push(box(x + x0, low, z + z0, x + x1, y1, z + z1, 'plaster2', { hidden: true }));
  }
  for (let i = 0; i < q.length; i += 8) out.push(box(x + q[i] / 100, q[i + 1] / 100, z + q[i + 2] / 100, x + q[i + 3] / 100, q[i + 4] / 100, z + q[i + 5] / 100, 'plaster2', { hidden: true, tilt: [q[i + 6] / 1e4, q[i + 7] / 1e4] }));
  out.push(...panesOf(WAYS[id].doors.map((e) => moved(e, [x, z]))), ...shaftsOf(WAYS[id].lifts.map((l) => at(l, [x, z]))));
  return out;
}
/** Whether a place at street level lies before the doors of an elevator, where a wall that leans over them would be too thick. */
const inFront = (id: Lot['id'], x: number, z: number): boolean => WAYS[id].lifts.some(({ stops }) => stops[0].fronts.some((f) => {
  const [a, b] = along({ x: 0, z: 0, turn: -f.turn }, x - f.x, z - f.z);
  return Math.abs(a) < f.wide / 2 + 0.3 && b > -0.1 && b < 3;
}));
const at = (l: Lift, where: Lot['at']): Lift => ({ ...l, stops: l.stops.map((s) => ({ ...s, fronts: s.fronts.map((f) => moved(f, where)) })) });
/** The doors of all landmarks and their elevators, in the city. */
export const LOT_ENTRANCES: readonly Entrance[] = ALL.flatMap((l) => WAYS[l.id].doors.map((e) => moved(e, l.at)));
export const LOT_DOORS: readonly DoorDef[] = doorsOf(LOT_ENTRANCES);
export const LOT_LIFTS: readonly Lift[] = ALL.flatMap((l) => WAYS[l.id].lifts.map((v) => at(v, l.at)));
