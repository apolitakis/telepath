/** What each look hangs on the block. No Three.js past this door, because the light baker comes through it too. */
import type { Box } from '../../content/shape.ts';
import { stalls } from './common.ts';
import { coral } from './coral.ts';
import { district } from './district.ts';
import { festival } from './festival.ts';
import { hothouse, hothouseLeaves } from './hothouse.ts';
import { night } from './night.ts';
import { Shape } from './shape.ts';

const DRESS: Record<string, { hang: (s: Shape) => void; leaves: Box[] }> = {
  night: { hang: night, leaves: [] },
  crossing: { hang: district, leaves: [] },
  // The island has nothing that was baked.
  manhattan: { hang: () => {}, leaves: [] },
  gray: { hang: gray, leaves: [] },
  coral: { hang: coral, leaves: [] },
  hothouse: { hang: hothouse, leaves: hothouseLeaves },
  festival: { hang: festival, leaves: [] },
};

export function dressOf(id: string): Shape {
  const s = new Shape(id);
  DRESS[id].hang(s);
  return s;
}

export function leavesOf(id: string): readonly Box[] {
  return DRESS[id].leaves;
}

function gray(s: Shape): void {
  const cloth = { mat: 'cloth', color: 0xe4e4e2 } as const;
  stalls(s, (_, w, d) => s.box(-w - 0.35, 2.5, -d - 0.35, w + 0.35, 2.62, d + 0.35, cloth));
  s.box(-14, 3.05, -5, -12.1, 3.2, 7, cloth);
  s.box(0.9, 1.3, 7.3, 2.1, 6.2, 8.5, { mat: 'paint', color: 0xf4f4f2 });
}
