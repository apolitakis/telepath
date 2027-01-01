import { TextureLoader } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

/** A build squeezes its models, see `tools/pack.ts`. This gives back the real one, and leaves others alone. */
export async function unpacked(raw: ArrayBuffer): Promise<ArrayBuffer> {
  const long = new Uint32Array(raw, 12, 1)[0];
  const { extras } = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 20, long))) as { extras?: { packed?: number } };
  if (!extras?.packed) return raw;
  return new Response(new Blob([new Uint8Array(raw, 28 + long, extras.packed)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

class Models extends GLTFLoader {
  override parse(...[data, path, done, failed]: Parameters<GLTFLoader['parse']>): void {
    if (!(data instanceof ArrayBuffer)) return super.parse(data, path, done, failed);
    unpacked(data).then((whole) => super.parse(whole, path, done, failed)).catch((e: unknown) => failed?.(e as ErrorEvent));
  }
}

/** Reads models. Their pictures go through image elements, because a private page lets those open what is packed in a file and may refuse a fetch of it. */
export const modelLoader = (): GLTFLoader => new Models().setMeshoptDecoder(MeshoptDecoder).register((parser) => {
  parser.textureLoader = new TextureLoader(parser.options.manager);
  return { name: 'pictures' };
});
