/** Writes moving pictures as a GIF, which every chat can show. Pure numbers, so it runs without a browser. */

/** What the bytes of a file grow in. */
class Bytes {
  private at = 0;
  private data = new Uint8Array(1 << 20);
  put(...list: number[]): void {
    for (const b of list) {
      if (this.at === this.data.length) {
        const more = new Uint8Array(this.data.length * 2);
        more.set(this.data);
        this.data = more;
      }
      this.data[this.at++] = b;
    }
  }
  short(n: number): void {
    this.put(n & 255, n >> 8);
  }
  all(list: Uint8Array): void {
    for (let i = 0; i < list.length; i += 4096) this.put(...list.subarray(i, i + 4096));
  }
  text(s: string): void {
    for (const c of s) this.put(c.charCodeAt(0));
  }
  done(): Uint8Array<ArrayBuffer> {
    return this.data.slice(0, this.at) as Uint8Array<ArrayBuffer>;
  }
}

/** 5 bits of each color, as one number. */
const cell = (r: number, g: number, b: number): number => ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);

/** At most `n` colors that stand for all of these pictures, by halving the box that spreads the most. */
export function palette(pictures: readonly Uint8ClampedArray[], n: number): number[][] {
  const count = new Float64Array(32768);
  for (const p of pictures) for (let i = 0; i < p.length; i += 12) count[cell(p[i], p[i + 1], p[i + 2])]++;
  const all: number[] = [];
  // A little sign matters as much as a lot of dark wall, or nearly.
  for (let i = 0; i < 32768; i++) if (count[i] > 0) {
    count[i] = count[i] ** 0.6;
    all.push(i);
  }
  const part = (c: number, k: number): number => (c >> (10 - k * 5)) & 31;
  interface Box { list: number[]; k: number; spread: number }
  const box = (list: number[]): Box => {
    let [best, k] = [0, 0];
    for (const axis of [0, 1, 2]) {
      let [sum, mean] = [0, 0];
      for (const c of list) {
        sum += count[c];
        mean += count[c] * part(c, axis);
      }
      mean /= sum;
      let spread = 0;
      for (const c of list) spread += count[c] * (part(c, axis) - mean) ** 2;
      if (spread > best) [best, k] = [spread, axis];
    }
    return { list, k, spread: list.length > 1 ? best : 0 };
  };
  const boxes = [box(all)];
  while (boxes.length < n) {
    const at = boxes.reduce((m, b, i) => (b.spread > boxes[m].spread ? i : m), 0);
    const { list, k } = boxes[at];
    if (list.length < 2) break;
    list.sort((a, b) => part(a, k) - part(b, k));
    let [sum, mean] = [0, 0];
    for (const c of list) {
      sum += count[c];
      mean += count[c] * part(c, k);
    }
    mean /= sum;
    const cut = Math.max(1, Math.min(list.length - 1, list.findIndex((c) => part(c, k) > mean)));
    boxes.splice(at, 1, box(list.slice(0, cut)), box(list.slice(cut)));
  }
  return boxes.map(({ list }) => {
    let sum = 0;
    const out = [0, 0, 0];
    for (const c of list) {
      sum += count[c];
      for (const k of [0, 1, 2]) out[k] += count[c] * (part(c, k) * 8 + 4);
    }
    return out.map((v) => Math.round(v / sum));
  });
}

/** The packing GIF uses: runs it has seen before become one number. */
export function pack(index: Uint8Array, out: { put(...b: number[]): void }): void {
  let [bits, held, next, size] = [0, 0, 258, 9];
  let block: number[] = [];
  const write = (code: number): void => {
    held |= code << bits;
    bits += size;
    while (bits >= 8) {
      block.push(held & 255);
      held >>>= 8;
      bits -= 8;
      if (block.length === 255) {
        out.put(255, ...block);
        block = [];
      }
    }
  };
  // Key: what came before times 256, plus the color.
  let seen = new Map<number, number>();
  out.put(8);
  write(256);
  let was = index[0];
  for (let i = 1; i < index.length; i++) {
    const key = was * 256 + index[i];
    const code = seen.get(key);
    if (code !== undefined) {
      was = code;
      continue;
    }
    write(was);
    if (next < 4096) {
      if (next === 1 << size) size++;
      seen.set(key, next++);
    } else {
      write(256);
      seen = new Map();
      [next, size] = [258, 9];
    }
    was = index[i];
  }
  write(was);
  write(257);
  if (bits > 0) block.push(held & 255);
  if (block.length > 0) out.put(block.length, ...block);
  out.put(0);
}

const MIX = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** How far a place may be from its new color and still keep the old one. It saves half the file. */
const SAME = 9;

/** `rest` is called after every picture, so that a game can go on in between. Pictures are red, green, blue, and one more byte that is left out. */
export async function gif(pictures: readonly Uint8ClampedArray[], width: number, height: number, hundredths: number, rest: (done: number) => Promise<void> = async () => {}): Promise<Uint8Array<ArrayBuffer>> {
  const out = new Bytes();
  // The last color means: as before.
  const colors = palette(pictures, 255);
  const near = new Int16Array(32768).fill(-1);
  const nearest = (r: number, g: number, b: number): number => {
    const c = cell(r, g, b);
    if (near[c] >= 0) return near[c];
    let [best, at] = [Infinity, 0];
    colors.forEach(([x, y, z], i) => {
      const d = (x - r) ** 2 * 3 + (y - g) ** 2 * 5 + (z - b) ** 2 * 2;
      if (d < best) [best, at] = [d, i];
    });
    return (near[c] = at);
  };
  out.text('GIF89a');
  out.short(width);
  out.short(height);
  out.put(0xf7, 0, 0);
  for (let i = 0; i < 256; i++) out.put(...(colors[i] ?? [0, 0, 0]));
  out.put(0x21, 0xff, 11);
  out.text('NETSCAPE2.0');
  out.put(3, 1, 0, 0, 0);
  const shown = new Int16Array(width * height).fill(-1);
  const index = new Uint8Array(width * height);
  const clamp = (v: number): number => (v < 0 ? 0 : v > 255 ? 255 : v);
  for (const [n, p] of pictures.entries()) {
    for (let i = 0; i < index.length; i++) {
      const [r, g, b] = [p[i * 4], p[i * 4 + 1], p[i * 4 + 2]];
      const old = shown[i];
      if (old >= 0 && Math.abs(colors[old][0] - r) < SAME && Math.abs(colors[old][1] - g) < SAME && Math.abs(colors[old][2] - b) < SAME) {
        index[i] = 255;
        continue;
      }
      const d = (MIX[((((i / width) | 0) & 3) << 2) | (i % width & 3)] - 7.5) * 0.7;
      const c = nearest(clamp(r + d), clamp(g + d), clamp(b + d));
      index[i] = c === old ? 255 : c;
      shown[i] = c;
    }
    out.put(0x21, 0xf9, 4, 0x05);
    out.short(hundredths);
    out.put(255, 0, 0x2c, 0, 0, 0, 0);
    out.short(width);
    out.short(height);
    out.put(0);
    pack(index, out);
    await rest((n + 1) / pictures.length);
  }
  out.put(0x3b);
  return out.done();
}

/** What comes before the first picture: the head, 256 colors, and the order to start over at the end. */
const HEAD = 13 + 768 + 19;

/**
 * The same file with a strip of words under its pictures, and the words themselves in its bytes, where they can be read
 * without looking. `strip` is red, green, blue and one more, as wide as the file. Nothing is packed again, so it takes no time.
 */
export function captioned(file: Uint8Array, strip: Uint8ClampedArray, tall: number, words: string): Uint8Array<ArrayBuffer> {
  const width = file[6] | (file[7] << 8);
  const height = file[8] | (file[9] << 8);
  const colors = Array.from({ length: 255 }, (_, i) => file.subarray(13 + i * 3, 16 + i * 3));
  const near = new Map<number, number>();
  const index = new Uint8Array(width * tall);
  for (let i = 0; i < index.length; i++) {
    const [r, g, b] = [strip[i * 4], strip[i * 4 + 1], strip[i * 4 + 2]];
    const key = cell(r, g, b);
    let at = near.get(key);
    if (at === undefined) {
      const off = colors.map(([x, y, z]) => (x - r) ** 2 + (y - g) ** 2 + (z - b) ** 2);
      near.set(key, (at = off.indexOf(Math.min(...off))));
    }
    index[i] = at;
  }
  const out = new Bytes();
  out.all(file.subarray(0, HEAD));
  out.put(0x21, 0xfe);
  const text = new TextEncoder().encode(words);
  for (let i = 0; i < text.length; i += 255) out.put(Math.min(255, text.length - i), ...text.subarray(i, i + 255));
  out.put(0);
  // The first picture, and then the words, which nothing paints over.
  const end = afterPicture(file, HEAD);
  out.all(file.subarray(HEAD, end));
  out.put(0x21, 0xf9, 4, 0x04, 2, 0, 0, 0, 0x2c, 0, 0);
  out.short(height);
  out.short(width);
  out.short(tall);
  out.put(0);
  pack(index, out);
  out.all(file.subarray(end));
  const done = out.done();
  done[8] = (height + tall) & 255;
  done[9] = (height + tall) >> 8;
  return done;
}

/** Where a picture ends that starts at a place: what it says about time, where it goes, and its blocks. */
function afterPicture(file: Uint8Array, from: number): number {
  let at = from + 8 + 10 + 1;
  while (file[at] !== 0) at += file[at] + 1;
  return at + 1;
}
