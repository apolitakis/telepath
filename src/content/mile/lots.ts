import { box, type Box } from '../shape.ts';
import CROWN from './lots/crown.json' with { type: 'json' };
import HALO from './lots/halo.json' with { type: 'json' };
import LOOP from './lots/loop.json' with { type: 'json' };
import TWIST from './lots/twist.json' with { type: 'json' };

/**
 * Blocks that belong to a landmark: docs/LANDMARKS.md. The city builds nothing of its own there and stays lower around them. Take one out of the
 * list and its block is a block again. `hulls` is the tower in a few large blocks from the middle of the lot, for the map and for flyers to keep off.
 */
export interface Lot {
  id: 'crown' | 'halo' | 'loop' | 'twist';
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
];

/** The lot that something belongs to, if it lies on one. `more` is how far around it counts as well. */
export const lotAt = (x: number, z: number, more = 0): Lot | undefined => LOTS.find(({ at, half }) => Math.abs(x - at[0]) < half[0] + more && Math.abs(z - at[1]) < half[1] + more);

/** How high a tower may stand at a place: low across the street from a landmark, and higher the further off it is, so that each can be seen. */
export function under(lots: readonly Pick<Lot, 'at' | 'half' | 'high'>[], x: number, z: number, high: number): number {
  return lots.reduce((h, l) => {
    const away = Math.hypot(Math.max(0, Math.abs(x - l.at[0]) - l.half[0]), Math.max(0, Math.abs(z - l.at[1]) - l.half[1]));
    if (away > 260) return h;
    const k = away < 90 ? 0.2 + away * 0.0014 : away < 215 ? 0.326 + (away - 90) * 0.0014 : 0.5 + (away - 215) * 0.011;
    return Math.min(h, l.high * k * (0.86 + 0.24 * Math.abs(Math.sin(x * 1.7 + z))));
  }, high);
}

const FILES: Record<Lot['id'], string> = { crown: CROWN.boxes, halo: HALO.boxes, loop: LOOP.boxes, twist: TWIST.boxes };
/** Reads base64 without the browser's help, since the rules run without one. */
function numbers(text: string): Uint16Array {
  const code = new Uint8Array(128);
  [...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'].forEach((c, i) => (code[c.charCodeAt(0)] = i));
  const long = Math.floor((text.replace(/=+$/, '').length * 3) / 4);
  const bytes = new Uint8Array(long + (long % 2));
  for (let i = 0, k = 0; k < long; i += 4) {
    const four = (code[text.charCodeAt(i)] << 18) | (code[text.charCodeAt(i + 1)] << 12) | (code[text.charCodeAt(i + 2) & 127] << 6) | code[text.charCodeAt(i + 3) & 127];
    bytes[k++] = four >> 16;
    if (k < long) bytes[k++] = (four >> 8) & 255;
    if (k < long) bytes[k++] = four & 255;
  }
  return new Uint16Array(bytes.buffer);
}
/** Everything solid on a lot, from tools/landmarks/boxes.ts: walls, floors and roofs as upright boxes, and the ground under them. */
export function lotBoxes({ id, at: [x, z], half: [w, d] }: Lot): Box[] {
  const n = numbers(FILES[id]);
  const out: Box[] = [box(x - w, -0.5, z - d, x + w, 0, z + d, 'paving', { hidden: true })];
  const [ox, oz] = [x - 100, z - 100];
  for (let i = 0; i < n.length; i += 6) out.push(box(ox + n[i] / 100, n[i + 1] / 100, oz + n[i + 2] / 100, ox + n[i + 3] / 100, n[i + 4] / 100, oz + n[i + 5] / 100, 'plaster2', { hidden: true }));
  return out;
}
