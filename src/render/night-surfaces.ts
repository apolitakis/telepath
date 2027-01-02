import { DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat, SRGBColorSpace, Texture, UnsignedByteType, Vector3, type WebGLRenderer } from 'three';
import type { AreaRoom } from '../content/area.ts';
import { layerOf, LUMA, SURFACES, WEAR, type Wear } from '../content/night.ts';
import type { Skin } from '../content/shape.ts';
import { arriving, picturesIn, unpacked } from './files.ts';

/** The photographed surfaces, one picture deep each: color, and normal with roughness. */
export const surfaces = { surfColor: { value: null as DataArrayTexture | null }, surfNormal: { value: null as DataArrayTexture | null } };
let coming: Promise<void> | null = null;

/** Fetches them once. `size` is how many pixels wide each one is kept. */
export function loadSurfaces(renderer: WebGLRenderer, size: number): Promise<void> {
  return (coming ??= fetchAll(renderer, size));
}

async function fetchAll(renderer: WebGLRenderer, size: number): Promise<void> {
  const open = (b: Blob): Promise<ImageBitmap> => createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none', resizeWidth: size, resizeHeight: size, resizeQuality: 'high' });
  const make = (srgb: boolean): DataArrayTexture => {
    const t = new DataArrayTexture(null, size, size, SURFACES.length);
    t.format = RGBAFormat;
    t.type = UnsignedByteType;
    if (srgb) t.colorSpace = SRGBColorSpace;
    t.wrapS = t.wrapT = RepeatWrapping;
    t.magFilter = LinearFilter;
    t.minFilter = LinearMipmapLinearFilter;
    t.anisotropy = 8;
    // Room for them and their smaller copies, with nothing in it yet.
    t.generateMipmaps = true;
    t.source.dataReady = false;
    t.needsUpdate = true;
    renderer.initTexture(t);
    return t;
  };
  const [color, normal] = [make(true), make(false)];
  const from = new URL('night/', document.baseURI).href;
  let left = SURFACES.length as number;
  await Promise.all(SURFACES.map(async ({ id }, layer) => {
    const pair = await arriving.of(fetch(`${from}${id}.glb`).then((r) => r.arrayBuffer()).then(unpacked).then((b) => Promise.all(picturesIn(b).map(open))), 0.7);
    left--;
    pair.forEach((image, k) => {
      const source = new Texture(image as unknown as HTMLImageElement);
      source.colorSpace = k === 0 ? SRGBColorSpace : '';
      source.format = RGBAFormat;
      const to = [color, normal][k];
      // Smaller copies of all of them at once, after the last has arrived.
      to.generateMipmaps = left === 0;
      renderer.copyTextureToTexture(source, to, null, new Vector3(0, 0, layer));
      source.dispose();
      image.close();
    });
  }));
  surfaces.surfColor.value = color;
  surfaces.surfNormal.value = normal;
}

/** The order of skins the block's corners carry. */
export const SKINS: readonly Skin[] = [
  'paving', 'road', 'plaster', 'plaster2', 'plaster3', 'trim', 'tile', 'floor', 'wood', 'counter', 'metal', 'pipe', 'roof', 'glass', 'cloth', 'cloth2',
  'crate', 'planter', 'leaf', 'sign', 'screen', 'prize', 'lamp',
];
const v4 = (v: readonly number[]): string => `vec4(${v.map((c) => c.toFixed(4)).join(', ')})`;
const list = (name: string, of: readonly string[], type = 'vec4'): string => `const ${type} ${name}[${of.length}] = ${type}[${of.length}](${of.join(', ')});`;

/** The photographs, and how the skins and the rooms of a map wear them: skins first, then wall, floor and ceiling of every room. */
export function surfaceParts(rooms: readonly AreaRoom[]): string {
  const WORN: readonly Wear[] = [...SKINS.map((s) => WEAR[s]), ...rooms.flatMap((r) => [r.wall, r.floor, r.ceiling])];
  return /* glsl */ `
  precision highp sampler2DArray;
  uniform sampler2DArray surfColor, surfNormal;
  ${list('WEAR_A', WORN.map((w) => v4([layerOf(w), SURFACES[layerOf(w)].wide, w.rough ?? 1, w.metal ?? 0])))}
  ${list('WEAR_B', WORN.map((w) => v4([...[0, 1, 2].map((k) => w.bright * (w.tint?.[k] ?? 1)), w.color ?? 1])))}
  ${list('SURF_MEAN', SURFACES.map((s) => `vec3(${s.mean.map((c) => c.toFixed(4)).join(', ')})`), 'vec3')}
  const vec3 LUMA = vec3(${LUMA.join(', ')});

  /** One photograph, laid twice at different places so that nobody sees it repeat. */
  void photo(int layer, vec2 uv, out vec3 color, out vec2 lean, out float rough) {
    float k = smoothstep(0.42, 0.58, soft(uv * 0.37 + float(layer)));
    vec2 other = uv.yx * vec2(1.0, -1.0) * 0.93 + vec2(0.37, 0.71);
    // Things laid in rows can't be turned.
    bool rows = layer == 0 || layer == 5 || layer == 6 || layer == 7 || layer == 8 || layer == 12 || layer == 16 || layer >= 18;
    if (rows) k = 0.0;
    vec2 dx = dFdx(uv), dy = dFdy(uv);
    vec4 c = textureGrad(surfColor, vec3(uv, layer), dx, dy), n = textureGrad(surfNormal, vec3(uv, layer), dx, dy);
    vec2 l = n.xy * 2.0 - 1.0;
    if (k > 0.0) {
      vec4 c2 = texture(surfColor, vec3(other, layer)), n2 = texture(surfNormal, vec3(other, layer));
      vec2 l2 = n2.xy * 2.0 - 1.0;
      c = mix(c, c2, k);
      l = mix(l, vec2(-l2.y, l2.x), k);
      n.z = mix(n.z, n2.z, k);
    }
    color = c.rgb;
    lean = l;
    rough = n.z;
  }
`;
}
