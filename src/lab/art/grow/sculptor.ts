import { BufferAttribute, BufferGeometry } from 'three';
import { coarsen } from './sculpt.ts';
import { SHAPES, type ShapeName } from './shapes.ts';

/** A shape as fine as it gets, or for looking at from more than a few steps away. */
export type Wanted = ShapeName | `${ShapeName}/far`;

/** Grows shapes on the machine's other cores. */
export async function sculptAll<K extends Wanted>(names: readonly K[]): Promise<Record<K, BufferGeometry>> {
  const queue = [...names];
  const out = {} as Record<K, BufferGeometry>;
  const many = Math.max(1, Math.min(names.length, (navigator.hardwareConcurrency || 4) - 1));
  await Promise.all(Array.from({ length: many }, async () => {
    const worker = new Worker(new URL('./sculptor.worker.ts', import.meta.url), { type: 'module' });
    for (let name = queue.shift(); name; name = queue.shift()) {
      const own = name;
      out[own] = await new Promise<BufferGeometry>((done, fail) => {
        worker.addEventListener('error', (e) => fail(new Error(`${own} didn't grow: ${e.message}`)), { once: true });
        worker.addEventListener('message', ({ data }: MessageEvent<Sent>) => done(unpack(data)), { once: true });
        worker.postMessage(own, []);
      });
    }
    worker.terminate();
  }));
  return out;
}

export interface Sent {
  attributes: Record<string, { array: Float32Array | Int8Array | Uint8Array; size: number; normalized: boolean }>;
  index: Uint32Array;
}
export function pack(wanted: Wanted): Sent {
  const [name, far] = wanted.split('/') as [ShapeName, string?];
  coarsen(far ? (name.endsWith('Head') ? 3.4 : 2.6) : 1);
  const g = SHAPES[name]();
  return {
    attributes: Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, { array: a.array as Float32Array, size: a.itemSize, normalized: a.normalized }])),
    index: g.index!.array as Uint32Array,
  };
}
function unpack({ attributes, index }: Sent): BufferGeometry {
  const g = new BufferGeometry();
  for (const [k, { array, size, normalized }] of Object.entries(attributes)) g.setAttribute(k, new BufferAttribute(array, size, normalized));
  g.setIndex(new BufferAttribute(index, 1));
  return g;
}
