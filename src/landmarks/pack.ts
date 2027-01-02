import { openLight, sealLight } from '../render/light-file.ts';

/** Numbers of a landmark in one file: a description in JSON, then every list in byte planes, which is what packs best. Both the tool and the page read this. */
export type List = Int32Array | Uint32Array | Float32Array | Uint8Array | Int8Array | Uint16Array;
interface Entry { name: string; kind: 'steps' | 'planes'; type: keyof typeof TYPES; stride: number; long: number }
const TYPES = { i32: Int32Array, u32: Uint32Array, f32: Float32Array, u8: Uint8Array, i8: Int8Array, u16: Uint16Array } as const;
const typeOf = (l: List): keyof typeof TYPES => (Object.keys(TYPES) as (keyof typeof TYPES)[]).find((k) => l instanceof TYPES[k])!;

/** `stride` is after how many numbers the same kind of number comes again. Whole numbers of 32 bits are kept as the step from the one before. */
export function packed(about: object, lists: Record<string, readonly [list: List, stride: number]>): Uint8Array {
  const entries: Entry[] = [];
  const parts: Uint8Array[] = [];
  for (const [name, [list, stride]] of Object.entries(lists)) {
    const steps = list instanceof Int32Array;
    let from: List = list;
    if (steps) {
      from = new Uint32Array(list.length);
      for (let i = 0; i < list.length; i++) {
        const d = (list[i] - (i >= stride ? list[i - stride] : 0)) | 0;
        from[i] = (d << 1) ^ (d >> 31);
      }
    }
    const size = from.BYTES_PER_ELEMENT;
    const bytes = new Uint8Array(from.buffer, from.byteOffset, from.byteLength);
    const out = new Uint8Array(bytes.length);
    const rows = list.length / stride;
    let k = 0;
    for (let s = 0; s < stride; s++) for (let b = 0; b < size; b++) for (let r = 0; r < rows; r++) out[k++] = bytes[(r * stride + s) * size + b];
    entries.push({ name, kind: steps ? 'steps' : 'planes', type: typeOf(list), stride, long: list.length });
    parts.push(out);
  }
  const head = new TextEncoder().encode(JSON.stringify({ about, entries }));
  const all = new Uint8Array(4 + head.length + parts.reduce((n, p) => n + p.length, 0));
  new DataView(all.buffer).setUint32(0, head.length, true);
  all.set(head, 4);
  let at = 4 + head.length;
  for (const p of parts) { all.set(p, at); at += p.length; }
  return all;
}
/** The file around it: a picture of light, as far as anybody else can tell. */
export const sealed = (raw: Uint8Array, deflate: (b: Uint8Array) => Uint8Array): Uint8Array => around(raw, deflate(raw));
export const around = (raw: Uint8Array, small: Uint8Array, way?: 'zstd'): Uint8Array => sealLight(small, raw.length, 'shared', 1024, Math.ceil(raw.length / 4096), 0, way);

export async function opened<T>(file: ArrayBuffer): Promise<{ about: T; lists: Record<string, List>; strides: Record<string, number> }> {
  const all = await openLight(file);
  const long = new DataView(all).getUint32(0, true);
  const { about, entries } = JSON.parse(new TextDecoder().decode(new Uint8Array(all, 4, long))) as { about: T; entries: Entry[] };
  const lists: Record<string, List> = {};
  let at = 4 + long;
  for (const { name, kind, type, stride, long: n } of entries) {
    const list = new TYPES[type](n) as List;
    const size = list.BYTES_PER_ELEMENT;
    const from = new Uint8Array(all, at, n * size);
    const bytes = new Uint8Array(list.buffer);
    const rows = n / stride;
    let k = 0;
    for (let s = 0; s < stride; s++) for (let b = 0; b < size; b++) for (let i = s * size + b, step = stride * size, r = 0; r < rows; r++, i += step) bytes[i] = from[k++];
    if (kind === 'steps') for (let i = 0; i < n; i++) { const u = list[i] >>> 0; list[i] = ((u >>> 1) ^ -(u & 1)) + (i >= stride ? list[i - stride] : 0); }
    lists[name] = list;
    at += n * size;
  }
  return { about, lists, strides: Object.fromEntries(entries.map((e) => [e.name, e.stride])) };
}
