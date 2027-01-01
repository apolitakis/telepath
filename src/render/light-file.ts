/**
 * Baked light as KTX2 files, a format for pictures that every browser here leaves alone: a header, and then the numbers, packed.
 * One picture of colors that share an exponent, or a block of half numbers.
 */
const MARK = [0xab, 0x4b, 0x54, 0x58, 0x20, 0x32, 0x30, 0xbb, 0x0d, 0x0a, 0x1a, 0x0a];
/** What a number is: three colors with one exponent (E5B9G9R9), or four half numbers. */
const KINDS = { shared: { format: 123, size: 4, model: 1 }, half: { format: 97, size: 2, model: 1 } } as const;
const HEAD = 104;
const ABOUT = 28;

export async function openLight(file: ArrayBuffer): Promise<ArrayBuffer> {
  const head = new DataView(file);
  if (MARK.some((b, i) => head.getUint8(i) !== b)) throw new Error('This is not a file of light');
  const [at, long] = [Number(head.getBigUint64(80, true)), Number(head.getBigUint64(88, true))];
  return new Response(new Blob([new Uint8Array(file, at, long)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
}

/** `packed` is the output of zlib's deflate, `long` how many bytes went in. */
export function sealLight(packed: Uint8Array, long: number, kind: keyof typeof KINDS, width: number, height: number, depth = 0): Uint8Array {
  const { format, size, model } = KINDS[kind];
  const out = new Uint8Array(HEAD + ABOUT + packed.length);
  const head = new DataView(out.buffer);
  out.set(MARK);
  // Format, size of a number, width, height, depth, layers, faces, levels, and how it is packed: 3 is zlib.
  [format, size, width, height, depth, 0, 1, 1, 3, HEAD, ABOUT].forEach((v, i) => head.setUint32(12 + i * 4, v, true));
  [HEAD + ABOUT, packed.length, long].forEach((v, i) => head.setBigUint64(80 + i * 8, BigInt(v), true));
  // The shortest description the format allows.
  [ABOUT, 0, (24 << 16) | 2, model | (1 << 8) | (1 << 16), 0, 0, 0].forEach((v, i) => head.setUint32(HEAD + i * 4, v, true));
  out.set(packed, HEAD + ABOUT);
  return out;
}

/** The list of corners lies in rows too, so that the file is a picture like the others. */
export const ROW = 1024;
/** What fills the last row. No light is this bright. */
const NONE = 0xffffffff;
export function inRows(corners: Uint32Array): Uint32Array<ArrayBuffer> {
  const out = new Uint32Array(Math.max(1, Math.ceil(corners.length / ROW)) * ROW).fill(NONE);
  out.set(corners);
  return out;
}
export function outOfRows(rows: Uint32Array): Uint32Array {
  let end = rows.length;
  while (end > 0 && rows[end - 1] === NONE) end--;
  return rows.subarray(0, end);
}
