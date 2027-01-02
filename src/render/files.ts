import { TextureLoader } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { restoreAll, type Same, type Sorted } from './packing.ts';

const beside = new Map<string, Promise<ArrayBuffer>>();
/** Puts back the pictures that several models share. */
async function rejoin(whole: ArrayBuffer, { file, pieces }: Same, path: string): Promise<void> {
  if (!beside.has(path + file)) beside.set(path + file, fetch(path + file).then((r) => r.arrayBuffer()));
  const from = await beside.get(path + file)!, start = 28 + new Uint32Array(from, 12, 1)[0];
  for (const [at, piece, long] of pieces) new Uint8Array(whole, at, long).set(new Uint8Array(from, start + piece, long));
}

/** A build squeezes its models, see `tools/pack.ts`. This gives back the real one, and leaves others alone. `path` is the folder it came from. */
export async function unpacked(raw: ArrayBuffer, path = ''): Promise<ArrayBuffer> {
  const long = new Uint32Array(raw, 12, 1)[0];
  const { extras } = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 20, long))) as { extras?: { packed?: number; sorted?: Sorted[]; same?: Same } };
  if (!extras?.packed) return raw;
  const whole = await new Response(new Blob([new Uint8Array(raw, 28 + long, extras.packed)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  restoreAll(whole, extras.sorted ?? []);
  if (extras.same) await rejoin(whole, extras.same, path);
  return whole;
}

/** The pictures in a model that has nothing else, in their order. */
export function picturesIn(raw: ArrayBuffer): Blob[] {
  const long = new Uint32Array(raw, 12, 1)[0];
  const { images, bufferViews } = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 20, long))) as { images: { bufferView: number; mimeType: string }[]; bufferViews: { byteOffset: number; byteLength: number }[] };
  return images.map(({ bufferView, mimeType }) => new Blob([new Uint8Array(raw, 28 + long + bufferViews[bufferView].byteOffset, bufferViews[bufferView].byteLength)], { type: mimeType }));
}

class Models extends GLTFLoader {
  override parse(...[data, path, done, failed]: Parameters<GLTFLoader['parse']>): void {
    if (!(data instanceof ArrayBuffer)) return super.parse(data, path, done, failed);
    unpacked(data, path).then((whole) => super.parse(whole, path, done, failed)).catch((e: unknown) => failed?.(e as ErrorEvent));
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
