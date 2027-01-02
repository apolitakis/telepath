import { deflateSync } from 'node:zlib';

/**
 * Packs the boxes of a lot. Each number of a box has a row of its own, as small steps from the box before, in squares of 25 cm across and
 * centimeters up, and each row is squeezed by itself. That's a third smaller than one list. `corners` in src/content/mile/lots.ts reads it.
 */
export function lotFile(boxes: readonly (readonly number[])[], slopes: readonly (readonly number[])[]): string {
  const first = boxes[0], from = [0, 2].map((k) => ((first[k] % 25) + 25) % 25);
  const packed = (list: readonly (readonly number[])[]): string[] => {
    const all = list.map((b) => b.map((v, k) => {
      const side = k === 0 || k === 3 ? 0 : k === 2 || k === 5 ? 1 : -1, cell = side < 0 ? v : (v - from[side]) / 25;
      if (!Number.isInteger(cell)) throw new Error(`A box that isn't on the net: ${b.join(' ')}`);
      return cell;
    })).toSorted((p, q) => p[1] - q[1] || p[4] - q[4] || p[2] - q[2] || p[0] - q[0]);
    return (all[0] ?? []).flatMap((_, k) => [0, 8].map((shift) => deflateSync(Uint8Array.from(all, (b, i) => {
      const d = k > 5 ? b[k] : k > 2 ? b[k] - b[k - 3] : i ? b[k] - all[i - 1][k] : b[k], n = (d << 1) ^ (d >> 31);
      if (n > 65535) throw new Error('A box too large to pack');
      return (n >> shift) & 255;
    }), { level: 9, memLevel: 9 }).toString('base64')));
  };
  return `${JSON.stringify({ from, boxes: packed(boxes), slopes: packed(slopes) })}\n`;
}
