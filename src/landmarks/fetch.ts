import { ImageBitmapLoader, LinearMipmapLinearFilter, SRGBColorSpace, Texture, Vector3, type DataArrayTexture, type WebGLRenderer } from 'three';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
import type { About } from './file.ts';
import { pictures } from './material.ts';
import { opened, type List } from './pack.ts';
import { layers } from './surfaces.ts';
import { whole } from './thin.ts';

const LOOSE = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' } as const;
const loader = (more = {}): ImageBitmapLoader => new ImageBitmapLoader().setOptions({ ...LOOSE, ...more });

/** The photographs that landmarks wear, out of the folder `data`, `side` pixels wide: color, and normal with roughness. The game has them in one file. */
export async function fetchSurfaces(renderer: WebGLRenderer, data: string, side: number, step: (much: number) => void = () => {}): Promise<[DataArrayTexture, DataArrayTexture]> {
  const size = { resizeWidth: side, resizeHeight: side, resizeQuality: 'high' } as const;
  const from = loader(size);
  const pack = layers.packed ? (await opened<object>(await (await fetch(`${data}surfaces.ktx2`)).arrayBuffer())).lists : null;
  const open = (name: string): Promise<ImageBitmap> => (pack ? createImageBitmap(new Blob([pack[name] as Uint8Array<ArrayBuffer>], { type: 'image/avif' }), { ...LOOSE, ...size }) : from.loadAsync(`${data}surfaces/${name}.webp`));
  const both: [DataArrayTexture, DataArrayTexture] = [pictures(side, true), pictures(side, false)];
  for (const t of both) { t.source.dataReady = false; t.needsUpdate = true; renderer.initTexture(t); }
  let left = layers.files.length;
  await Promise.all(layers.files.map(async (file, layer) => {
    const pair = await Promise.all(['c', 'n'].map((k) => open(`${file}-${k}`)));
    left--;
    pair.forEach((image, k) => {
      const source = new Texture(image as unknown as HTMLImageElement);
      source.colorSpace = k ? '' : SRGBColorSpace;
      both[k].generateMipmaps = left === 0;
      renderer.copyTextureToTexture(source, both[k], null, new Vector3(0, 0, layer));
      source.dispose();
      image.close();
    });
    step(1 - left / layers.files.length);
  }));
  return both;
}

/** Every sign of the landmarks on one sheet. */
export async function fetchSigns(data: string): Promise<Texture> {
  const t = new Texture((await loader().loadAsync(`${data}signs.webp`)) as unknown as HTMLImageElement);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 16;
  t.minFilter = LinearMipmapLinearFilter;
  t.needsUpdate = true;
  return t;
}

/** What is in a landmark's file. */
export async function readLandmark(id: string, data: string, step: (much: number) => void = () => {}): Promise<{ about: About; lists: Record<string, List> }> {
  const answer = await fetch(`${data}${id}.ktx2`);
  if (!answer.ok) throw new Error(`${id} is missing`);
  const long = Number(answer.headers.get('content-length') ?? 0);
  const parts: Uint8Array<ArrayBuffer>[] = [];
  let got = 0;
  const reader = answer.body!.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    got += value.length;
    if (long) step(Math.min(1, got / long));
  }
  // Whoever puts it up makes light shapes of it for the distance.
  await MeshoptSimplifier.ready;
  const { about, lists } = await opened<About>(await new Blob(parts).arrayBuffer());
  return { about, lists: about.thin ? whole(about, lists) : lists };
}
