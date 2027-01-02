import { ImageBitmapLoader, LinearMipmapLinearFilter, SRGBColorSpace, Texture, Vector3, type DataArrayTexture, type WebGLRenderer } from 'three';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
import { picturesIn, unpacked } from '../render/files.ts';
import type { About } from './file.ts';
import { pictures } from './material.ts';
import { opened, type List } from './pack.ts';
import { layers } from './surfaces.ts';
import { whole } from './thin.ts';

const LOOSE = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' } as const;
const loader = (more = {}): ImageBitmapLoader => new ImageBitmapLoader().setOptions({ ...LOOSE, ...more });

let sheet: Promise<Record<string, List>> | undefined;
/** The game's one file of pictures: surfaces and signs. */
const inOne = (data: string): Promise<Record<string, List>> => (sheet ??= fetch(`${data}surfaces.ktx2`).then((r) => r.arrayBuffer()).then((b) => opened<object>(b)).then((o) => o.lists));
const avif = (list: List): Blob => new Blob([list as Uint8Array<ArrayBuffer>], { type: 'image/avif' });

/** The photographs that landmarks wear, out of the folder `data`, `side` pixels wide: color, and normal with roughness. The game has them in one file. */
export async function fetchSurfaces(renderer: WebGLRenderer, data: string, side: number, step: (much: number) => void = () => {}): Promise<[DataArrayTexture, DataArrayTexture]> {
  const size = { resizeWidth: side, resizeHeight: side, resizeQuality: 'high' } as const;
  const from = loader(size);
  const pack = layers.packed ? await inOne(data) : null;
  const open = async (file: string): Promise<ImageBitmap[]> => {
    if (!pack) return Promise.all(['c', 'n'].map((k) => from.loadAsync(`${data}surfaces/${file}-${k}.webp`)));
    // What the night city wears as well lies with its surfaces.
    const two = pack[`${file}-c`] ? ['c', 'n'].map((k) => avif(pack[`${file}-${k}`])) : picturesIn(await unpacked(await (await fetch(`${data}../night/${file}.glb`)).arrayBuffer()));
    return Promise.all(two.map((b) => createImageBitmap(b, { ...LOOSE, ...size })));
  };
  const both: [DataArrayTexture, DataArrayTexture] = [pictures(side, true), pictures(side, false)];
  for (const t of both) { t.source.dataReady = false; t.needsUpdate = true; renderer.initTexture(t); }
  let left = layers.files.length;
  await Promise.all(layers.files.map(async (file, layer) => {
    const pair = await open(file);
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
  const t = new Texture((layers.packed ? await createImageBitmap(avif((await inOne(data)).signs), LOOSE) : await loader().loadAsync(`${data}signs.webp`)) as unknown as HTMLImageElement);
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
