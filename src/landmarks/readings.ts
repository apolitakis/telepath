import { DataUtils } from 'three';
import type { About } from './file.ts';
import type { List } from './pack.ts';

/** The light in the air of a landmark, read like its shaders do: from the finest box that holds a place, and out of the wide one around it elsewhere. Places are in the city's meters. */
export function airIn(about: About, lists: Record<string, List>, [ax, az]: readonly [number, number]): (x: number, y: number, z: number) => [much: number[], way: number[]] {
  return (x, y, z) => {
    const p = [x - ax, y, z - az];
    const inside = about.volumes.findIndex(({ lo, cell, n }, i) => i > 0 && p.every((v, k) => v > lo[k] - 0.2 && v < lo[k] + cell[k] * (n[k] - 1) + 0.2)), i = Math.max(0, inside);
    const { lo, cell, n } = about.volumes[i];
    const at = p.map((v, k) => Math.max(0, Math.min(n[k] - 1.001, (v - lo[k]) / cell[k]))), from = at.map(Math.floor);
    return ['a', 'b'].map((half) => {
      const list = lists[`volume${i} ${half}`], sum = [0, 0, 0];
      for (let c = 0; c < 8; c++) {
        const [dx, dy, dz] = [c & 1, (c >> 1) & 1, c >> 2], w = [dx, dy, dz].reduce((q, d, k) => q * (d ? at[k] - from[k] : 1 - at[k] + from[k]), 1);
        const k = (from[0] + dx + n[0] * (from[1] + dy + n[1] * (from[2] + dz))) * 4;
        for (let q = 0; q < 3; q++) sum[q] += DataUtils.fromHalfFloat(list[k + q]) * w;
      }
      return sum;
    }) as [number[], number[]];
  };
}
