import { dice, plain, type Kit } from '../kit.ts';
import type { Front } from './manner.ts';
import { onFront, pane } from './tall.ts';
import type { Builder } from '../city.ts';

/* What the towers of steel and glass share: flat faces for afar, and the glass lobby set back behind columns. */

/** A face that looks to the street, and the two sides that give it depth: all that a fin or a mullion needs from afar. */
export function fin(kit: Kit, near: boolean, x: number, wide: number, y0: number, y1: number, out: number): void {
  if (near) {
    kit.box(x - wide / 2, y0, -0.02, x + wide / 2, y1, out, 0.004);
    return;
  }
  pane(kit, x - wide / 2, y0, x + wide / 2, y1, out);
  kit.face(kit.vertex(x - wide / 2, y0, 0, -1, 0, 0), kit.vertex(x - wide / 2, y0, out, -1, 0, 0), kit.vertex(x - wide / 2, y1, out, -1, 0, 0), kit.vertex(x - wide / 2, y1, 0, -1, 0, 0));
  kit.face(kit.vertex(x + wide / 2, y0, out, 1, 0, 0), kit.vertex(x + wide / 2, y0, 0, 1, 0, 0), kit.vertex(x + wide / 2, y1, 0, 1, 0, 0), kit.vertex(x + wide / 2, y1, out, 1, 0, 0));
}

export interface Lobby {
  high: number;
  /** Meters between columns. */
  every: number;
  column: number; metal: number;
  /** Color of the floor and the base of stone. */
  stone: number;
  /** A slab that runs out over the door. */
  canopy?: number;
}

/** A tall lobby of glass that stands back behind columns, with a lit ceiling, a desk and a revolving door. It is drawn into the far half: one sees it from across the street. */
export function lobbyOf(b: Builder, front: Front, seed: number, { high, every, column, metal, stone, canopy }: Lobby): void {
  const long = Math.hypot(front.b[0] - front.a[0], front.b[1] - front.a[1]);
  const many = Math.max(1, Math.round(long / every)), gap = long / many, deep = long > 5 ? 1.5 : 0.35;
  const rnd = dice(seed * 11 + 3), door = Math.floor(many / 2), at = (door + 0.5) * gap, warm = rnd() < 0.5 ? 0xffdcaa : 0xfff0d4;
  if (b.far) onFront(b.kit, front, () => {
    const kit = b.kit, box = plain(kit, true), x0 = long > 5 ? deep : 0, x1 = long - x0;
    // Behind the glass it is light below and dim above.
    kit.use('enamel', 0x1a242a, { rough: 0.05 });
    pane(kit, x0, 0.2, x1, high - 0.5, -deep);
    kit.use('polymer', warm, { glow: 0.5 });
    pane(kit, x0 + 0.2, 0.9, x1 - 0.2, 3.1, -deep + 0.01);
    kit.use('wood', 0x4a2e1c, { rough: 0.5 });
    box(at - 1.6, 0.2, -deep, at + 1.6, 1.25, -deep + 0.4, 0.02);
    kit.use('zinc', metal, { metal: 0.8, rough: 0.5 });
    for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / Math.max(1, Math.round((x1 - x0) / 1.8))) box(x - 0.035, 0, -deep, x + 0.035, high - 0.5, -deep + 0.09, 0);
    box(x0, 3.1, -deep, x1, 3.22, -deep + 0.08, 0);
    // The soffit over the walk, with its lamps, and the floor of stone.
    kit.use('polymer', 0x6a6a68);
    box(0, high - 0.5, -deep, long, high, 0.12, 0.01);
    kit.use('polymer', 0xfff0d0, { glow: 5 });
    for (let x = x0 + 0.6; x < x1 - 0.3; x += 1.8) box(x - 0.12, high - 0.52, -deep + 0.5, x + 0.12, high - 0.5, -deep + 0.75, 0);
    kit.use('granite', stone, { rough: 0.4 });
    box(0, -0.02, -deep, long, 0.04, 0.1, 0);
    // Columns along the street.
    for (let k = 0; k <= many; k++) {
      const x = Math.min(long - column / 2, Math.max(column / 2, k * gap));
      kit.use('granite', column > 0.6 ? stone : metal, { rough: 0.4 });
      box(x - column / 2, 0, -column * 0.6, x + column / 2, high - 0.5, 0.16, 0.03);
    }
    if (canopy) {
      kit.use('zinc', metal, { metal: 0.8, rough: 0.4 });
      box(at - 2.4, 3.5, -deep, at + 2.4, 3.72, canopy, 0.03);
      kit.use('polymer', 0xfff0cf, { glow: 4 });
      box(at - 2, 3.48, 0.2, at + 2, 3.5, canopy - 0.3, 0);
    }
    // The revolving door: a drum of glass with its wings.
    kit.use('zinc', metal, { metal: 0.9, rough: 0.4 });
    for (const s of [-1, 1]) box(at + s * 1.15 - 0.06, 0, -deep, at + s * 1.15 + 0.06, 2.9, -deep + 0.9, 0.02);
    box(at - 1.2, 2.75, -deep, at + 1.2, 3, -deep + 0.95, 0.03);
    for (const turn of [20, 110]) kit.put(at, 0, -deep + 0.45, turn, () => box(-0.9, 0.08, -0.025, 0.9, 2.7, 0.025, 0.005));
  });
}
