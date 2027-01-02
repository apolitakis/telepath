import type { Mason, P3 } from './mason.ts';
import { loft, type Ring } from './things.ts';

/** Cars for roads that belong to a landmark. They look along +z, and white paint takes the copy's color. */
export function hasCars(m: Mason): void {
  const body = (paint: number, rings: readonly Ring[], cabin: readonly Ring[], long: number, wide: number, more: () => void) => (): void => {
    m.use('paint', paint, { dirt: 0.08, rough: 0.35 }); loft(m, rings, 28, 3);
    m.use('steel', 0x0c1014, { dirt: 0, rough: 0.25 }); loft(m, cabin, 24, 3);
    for (const x of [-1, 1]) for (const z of [-long * 0.31, long * 0.31]) m.put(x * (wide - 0.1), 0.33, z, 90, () => {
      m.use('painted', 0x0c0c0d, { dirt: 0.2 }).tube([[0, 0, -0.11], [0, 0, 0.11]], 0.33, 18);
      m.use('steel', 0xb0b4b8, { dirt: 0 }).tube([[0, 0, -0.125], [0, 0, 0.125]], 0.19, 12);
    });
    m.light(0xf4f8ff, 9, 5); for (const x of [-1, 1]) m.box(x * (wide - 0.3) - 0.2, 0.62, long / 2 - 0.12, x * (wide - 0.3) + 0.2, 0.7, long / 2 - 0.02, 0);
    m.light(0xff1a14, 5, 3).box(-wide + 0.14, 0.78, -long / 2 + 0.02, wide - 0.14, 0.84, -long / 2 + 0.1, 0);
    // Light under the nose, on the road.
    more();
  };
  const r = (z: number, y: number, w: number, h: number, sq = 5): Ring => ({ at: [0, y, z] as P3, w, h, sq });
  const sedan = [r(-2.24, 0.68, 0.7, 0.2), r(-2.16, 0.66, 0.84, 0.3), r(-1.4, 0.62, 0.9, 0.38), r(0, 0.6, 0.91, 0.38), r(1.3, 0.58, 0.89, 0.35), r(2.1, 0.54, 0.8, 0.26), r(2.24, 0.5, 0.64, 0.16)];
  const top = [r(-1.75, 0.94, 0.6, 0.06, 4), r(-1.1, 1.14, 0.72, 0.27, 4), r(-0.1, 1.17, 0.74, 0.3, 4), r(0.7, 1.05, 0.72, 0.2, 4), r(1.25, 0.9, 0.64, 0.05, 4)];
  const back = [r(-2.4, 1.1, 0.8, 0.8, 8), r(-2.34, 1.12, 0.92, 0.9, 8), r(0, 1.12, 0.93, 0.92, 8), r(1.5, 1.05, 0.92, 0.84, 7), r(2.25, 0.72, 0.88, 0.48, 6), r(2.36, 0.66, 0.78, 0.36, 6)];
  const pane = [r(0.5, 1.5, 0.94, 0.3, 8), r(1.45, 1.45, 0.935, 0.3, 7), r(1.95, 1.22, 0.86, 0.22, 6)];
  m.part('sedan', 90, body(0xffffff, sedan, top, 4.48, 0.9, () => undefined), () => { m.use('paint', 0xffffff).box(-0.88, 0.2, -2.2, 0.88, 0.95, 2.2, 0); m.use('steel', 0x0c1014).box(-0.7, 0.95, -1.6, 0.7, 1.42, 1, 0); m.light(0xf4f8ff, 9).box(-0.8, 0.6, 2.2, 0.8, 0.7, 2.24, 0); m.light(0xff1a14, 5).box(-0.8, 0.76, -2.24, 0.8, 0.84, -2.2, 0); });
  m.part('taxi', 90, body(0xffffff, sedan, top, 4.48, 0.9, () => { m.light(0xffb030, 6, 4).box(-0.3, 1.47, -0.2, 0.3, 1.62, 0, 0.02); m.use('paint', 0x141416, { dirt: 0 }); for (const x of [-0.915, 0.9]) for (let i = 0; i < 12; i++) m.box(x, 0.56 + (i % 2) * 0.08, -1 + i * 0.16, x + 0.015, 0.64 + (i % 2) * 0.08, -0.84 + i * 0.16, 0); }), 'same');
  m.part('van', 90, body(0xffffff, back, pane, 4.76, 0.93, () => { m.light(0x40d8ff, 3, 2); for (const x of [-0.945, 0.935]) m.box(x, 1.3, -2, x + 0.01, 1.36, 0.3, 0); }), 'same');
}
