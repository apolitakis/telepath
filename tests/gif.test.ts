import { expect, test } from 'vitest';
import { captioned, gif, pack } from '../src/app/gif.ts';

/** Reads what `pack` wrote, the way any viewer does. */
function unpack(bytes: number[]): number[] {
  const data: number[] = [];
  for (let at = 1; bytes[at] > 0; at += bytes[at] + 1) data.push(...bytes.slice(at + 1, at + 1 + bytes[at]));
  const out: number[] = [];
  let [bit, size] = [0, 9];
  let list: number[][] = [];
  let was: number[] | null = null;
  const read = (): number => {
    let code = 0;
    for (let i = 0; i < size; i++, bit++) code |= ((data[bit >> 3] >> (bit & 7)) & 1) << i;
    return code;
  };
  for (;;) {
    const code = read();
    if (code === 257) return out;
    if (code === 256) {
      list = Array.from({ length: 258 }, (_, i) => [i]);
      [size, was] = [9, null];
      continue;
    }
    const now: number[] = code < list.length ? list[code] : [...was!, was![0]];
    out.push(...now);
    if (was && list.length < 4096) list.push([...was, now[0]]);
    if (list.length === 1 << size && size < 12) size++;
    was = now;
  }
}

test('what is packed comes out the same', () => {
  let seed = 7;
  const index = Uint8Array.from({ length: 90_000 }, (_, i) => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return i % 5000 < 2500 ? (i >> 5) & 255 : (seed >> 16) & 63;
  });
  const bytes: number[] = [];
  pack(index, { put: (...b) => void bytes.push(...b) });
  expect(unpack(bytes)).toEqual([...index]);
});

test('a still picture costs almost nothing the second time', async () => {
  const p = Uint8ClampedArray.from({ length: 64 * 64 * 4 }, (_, i) => (i * 7) & 255);
  const one = await gif([p], 64, 64, 8);
  const two = await gif([p, p], 64, 64, 8);
  expect(new TextDecoder().decode(one.slice(0, 6))).toBe('GIF89a');
  expect(two.length - one.length).toBeLessThan(140);
});

test('a note goes under the pictures and can be read from the bytes', async () => {
  const p = Uint8ClampedArray.from({ length: 64 * 64 * 4 }, (_, i) => (i * 7) & 255);
  const plain = await gif([p, p], 64, 64, 8);
  const words = 'The hands rise. Ünten sollten sie drücken. '.repeat(9);
  const noted = captioned(plain, new Uint8ClampedArray(64 * 20 * 4).fill(200), 20, words);
  expect([noted[6], noted[8]]).toEqual([64, 84]);
  let at = 13 + 768 + 19;
  expect([noted[at], noted[at + 1]]).toEqual([0x21, 0xfe]);
  const said: number[] = [];
  for (at += 2; noted[at] !== 0; at += noted[at] + 1) said.push(...noted.subarray(at + 1, at + 1 + noted[at]));
  expect(new TextDecoder().decode(Uint8Array.from(said))).toBe(words);
  expect(noted.at(-1)).toBe(0x3b);
});
