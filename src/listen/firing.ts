import type { Ears } from '../audio/space.ts';
import { around, type Around, type Feeler } from '../audio/walls.ts';

/** What a few seconds with each gun sound like, in places that echo differently. The listening page and `npm run sounds` play from here. */

const EARS: Ears = { x: 0, y: 1.6, z: 0, yaw: 0 };
/** A place as the distance to its walls: left, right, ahead, behind, and the roof. */
function box(left: number, right: number, ahead: number, behind: number, roof: number): Around {
  const feel: Feeler = (_x, _y, _z, dx, dy, dz, far) => {
    const hits = [dx < 0 ? -left / dx : Infinity, dx > 0 ? right / dx : Infinity, dz < 0 ? -ahead / dz : Infinity, dz > 0 ? behind / dz : Infinity, dy > 0 ? roof / dy : Infinity];
    const t = Math.min(...hits);
    return t <= far ? t : null;
  };
  return around(feel, { x: 0, y: 1.4, z: 0 }, EARS);
}
export const PLACES = {
  street: { name: 'Street', around: box(7, 11, 80, 48, Infinity) },
  plaza: { name: 'Plaza', around: box(46, 58, 70, 200, Infinity) },
  room: { name: 'Room', around: box(3, 4, 6, 3, 2.2) },
} satisfies Record<string, { name: string; around: Around }>;
export type Place = keyof typeof PLACES;

export interface Beat { at: number; what: string; how?: number; lean?: number }
interface Gun { name: string; shots: Beat[]; reload: Beat[] }
const row = (many: number, apart: number, from = 0): Beat[] => Array.from({ length: many }, (_, i) => ({ at: from + i * apart, what: 'fire' }));
const loading = (seconds: number): Beat[] => [{ at: 0, what: 'load', how: seconds }, { at: seconds, what: 'loaded' }];

/** In the pace that each of them has in the game. */
export const FIRING: Record<string, Gun> = {
  pistol: { name: 'Pistol', shots: [...row(2, 0.3), ...row(3, 0.15, 0.95)], reload: loading(1.9) },
  revolver: { name: 'Revolver', shots: row(3, 0.62), reload: loading(2.6) },
  twins: { name: 'Twin pistols', shots: row(24, 0.05).map((b, i) => ({ ...b, lean: i % 2 ? 0.35 : -0.35 })), reload: [{ at: 0, what: 'toss' }, { at: 0.15, what: 'draw' }, { at: 0.75, what: 'clatter' }] },
  taken: { name: 'Submachine gun', shots: [...row(4, 1 / 12), ...row(9, 1 / 12, 0.75)], reload: [{ at: 0, what: 'rob' }] },
  shotgun: {
    name: 'Shotgun',
    shots: [0, 1].flatMap((k) => [{ at: k * 1.05, what: 'fire' }, { at: k * 1.05 + 0.25, what: 'rack', how: 0.35 }]),
    reload: [...[0, 0.5, 1, 1.5].map((at) => ({ at, what: 'feed', how: 0.5 })), { at: 2.05, what: 'loaded' }],
  },
  carbine: { name: 'Carbine', shots: [0, 0.5, 1].flatMap((at) => row(3, 1 / 13, at)), reload: loading(2.3) },
  rifle: { name: 'Marksman rifle', shots: [0, 1.5].flatMap((at) => [{ at, what: 'fire' }, { at: at + 0.35, what: 'rack', how: 0.5 }]), reload: loading(2.6) },
  dart: { name: 'Dart pistol', shots: [{ at: 0, what: 'fire' }, { at: 0.15, what: 'load', how: 1.2 }, { at: 1.6, what: 'fire' }], reload: loading(1.2) },
};
