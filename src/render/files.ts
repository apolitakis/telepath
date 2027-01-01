import { TextureLoader } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

/** Numbers that `tools/pack.ts` sorted for gzip: where they belong, how many, how many to a corner, how many bytes each, and the step of a fraction. */
interface Sorted { at: number; count: number; wide: number; bytes: number; step?: number }

/** Adds up what was stored as differences, and puts the bytes back together. */
function restore(raw: ArrayBuffer, { at, count, wide, bytes, step }: Sorted): void {
  const n = count * wide;
  const was = new Uint8Array(raw, at, n * bytes).slice();
  const view = new DataView(raw, at, n * bytes);
  for (let w = 0; w < wide; w++) {
    let now = 0;
    for (let i = 0; i < count; i++) {
      let z = 0;
      for (let b = 0; b < bytes; b++) z |= was[(b * wide + w) * count + i] << (b * 8);
      now = (now + ((z >>> 1) ^ -(z & 1))) | 0;
      const k = i * wide + w;
      if (step) view.setFloat32(k * 4, now * step, true);
      else if (bytes === 4) view.setInt32(k * 4, now, true);
      else if (bytes === 2) view.setInt16(k * 2, now, true);
      else view.setInt8(k, now);
    }
  }
}

/** A build squeezes its models, see `tools/pack.ts`. This gives back the real one, and leaves others alone. */
export async function unpacked(raw: ArrayBuffer): Promise<ArrayBuffer> {
  const long = new Uint32Array(raw, 12, 1)[0];
  const { extras } = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 20, long))) as { extras?: { packed?: number; sorted?: Sorted[] } };
  if (!extras?.packed) return raw;
  const whole = await new Response(new Blob([new Uint8Array(raw, 28 + long, extras.packed)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  for (const s of extras.sorted ?? []) restore(whole, s);
  return whole;
}

class Models extends GLTFLoader {
  override parse(...[data, path, done, failed]: Parameters<GLTFLoader['parse']>): void {
    if (!(data instanceof ArrayBuffer)) return super.parse(data, path, done, failed);
    unpacked(data).then((whole) => super.parse(whole, path, done, failed)).catch((e: unknown) => failed?.(e as ErrorEvent));
  }
}

/** Counts what a look waits for. Whoever fetches something says so here, with its size in megabytes, give or take. */
class Arriving {
  private all = 0;
  private here = 0;
  /** Gets how much of it has arrived, 0 to 1. */
  tell: (much: number) => void = () => {};
  begin(tell: (much: number) => void): void {
    this.all = this.here = 0;
    this.tell = tell;
  }
  of<T>(what: Promise<T>, size: number): Promise<T> {
    this.all += size;
    const done = (): void => {
      this.here += size;
      this.tell(this.here / this.all);
    };
    what.then(done, done);
    return what;
  }
}
export const arriving = new Arriving();

/** Reads models. Their pictures go through image elements, because a private page lets those open what is packed in a file and may refuse a fetch of it. */
export const modelLoader = (): GLTFLoader => new Models().setMeshoptDecoder(MeshoptDecoder).register((parser) => {
  parser.textureLoader = new TextureLoader(parser.options.manager);
  return { name: 'pictures' };
});
