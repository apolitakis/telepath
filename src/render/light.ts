import {
  Color, CubeCamera, Data3DTexture, DataTexture, DataUtils, DepthTexture, DynamicDrawUsage, HalfFloatType, LessEqualCompare, LinearFilter, LinearMipmapLinearFilter, Matrix4, NearestFilter,
  NoColorSpace, OrthographicCamera, RGBAFormat, RGBFormat, Uniform, UniformsGroup, UnsignedInt5999Type, UnsignedIntType, Vector3, Vector4, WebGLCubeRenderTarget, WebGLRenderTarget,
  type Object3D, type Scene, type Texture, type WebGLRenderer,
} from 'three';
import type { Area } from '../content/area.ts';
import { LOOKS, sunWay, type Look } from '../content/looks.ts';
import { AIR_PARS, HOME, layersOf } from '../content/probes.ts';
import { arriving } from './files.ts';
import { openLight, outOfRows } from './light-file.ts';
import { dayPlain, type Day } from './day.ts';
import { takeAround } from './faces.ts';
import { MILE_PARS, mileUniforms } from './mile-light.ts';

/** Baked light lies beside the page, which may only hold 16 MB itself. */
async function unpack(name: string): Promise<ArrayBuffer> {
  const file = await fetch(new URL(`light/${name}.ktx2`, document.baseURI));
  if (!file.ok) throw new Error(`No baked light called ${name}. Run npm run bake`);
  return openLight(await file.arrayBuffer());
}

/** How much open sky each point of a map's air sees, or null for a map that nobody worked it out for. */
async function skyFor(name: string): Promise<Uint8Array | null> {
  const file = await unpack(`${name}-sky`).catch(() => null);
  return file && new Uint8Array(file);
}

/** The light on every corner of what dresses a look, or null when the bake is older than the dress. */
export async function bakedFor(id: string, corners: number): Promise<Float32Array | null> {
  if (!corners) return null;
  const file = await unpack(`${id}-dress`).catch(() => null);
  if (!file) return null;
  const packed = outOfRows(new Uint32Array(file));
  if (packed.length !== corners) {
    console.info(`The light baked for ${id} is out of date: ${packed.length} corners, not ${corners}. Run npm run bake -- ${id}`);
    return null;
  }
  const out = new Float32Array(corners * 3);
  packed.forEach((v, i) => {
    const k = 2 ** ((v >>> 27) - 24);
    out[i * 3] = (v & 511) * k;
    out[i * 3 + 1] = ((v >>> 9) & 511) * k;
    out[i * 3 + 2] = ((v >>> 18) & 511) * k;
  });
  return out;
}

/** Shadows of what stands still are drawn once, those of people every frame, in two maps. */
const STILL = 4096;
const MOVING = 2048;

function depthMap(size: number): WebGLRenderTarget {
  const depthTexture = new DepthTexture(size, size, UnsignedIntType);
  depthTexture.compareFunction = LessEqualCompare;
  depthTexture.minFilter = depthTexture.magFilter = LinearFilter;
  return new WebGLRenderTarget(size, size, { depthTexture, minFilter: NearestFilter, magFilter: NearestFilter });
}

/** How many places with a roof over them a map can have. */
const UNDER = 10;

/** How many people throw a soft shade at once, you among them. */
export const STANDING = 9;
/**
 * What every lit thing needs to know and that is the same for all of them. It goes to the card once a frame as one block: sent with each of a few
 * hundred materials instead, it was half of the processor's work on the crossing.
 */
export const everywhere = {
  sunWay: new Uniform(new Vector3(0, 1, 0)),
  sunColor: new Uniform(new Color()),
  toSun: new Uniform(new Matrix4()),
  airFrom: new Uniform([new Vector3(), new Vector3(), new Vector3()]),
  airMany: new Uniform([new Vector3(1, 1, 1), new Vector3(1, 1, 1), new Vector3(1, 1, 1)]),
  homeLo: new Uniform(new Vector3(1e6, 1e6, 1e6)),
  homeHi: new Uniform(new Vector3(1e6, 1e6, 1e6)),
  underLo: new Uniform(Array.from({ length: UNDER }, () => new Vector3(1e6, 1e6, 1e6))),
  underHi: new Uniform(Array.from({ length: UNDER }, () => new Vector3(1e6, 1e6, 1e6))),
  roomLo: new Uniform(new Vector3()),
  roomHi: new Uniform(new Vector3(1, 1, 1)),
  roomEye: new Uniform(new Vector3()),
  skyTop: new Uniform(new Color()),
  skyRim: new Uniform(new Color()),
  skyGlow: new Uniform(new Color()),
  seaFar: new Uniform(new Color()),
  haze: new Uniform(new Color()),
  /** Who stands close: feet and how wide, then head. Their shade on the ground is worked out from these, soft as the lamps are large. */
  standA: new Uniform(Array.from({ length: STANDING }, () => new Vector4(0, -99, 0, 0.2))),
  standB: new Uniform(Array.from({ length: STANDING }, () => new Vector4(0, -98, 0, 0))),
  /** Lights made by thoughts: place and reach, then color. */
  thoughtAt: new Uniform(Array.from({ length: 6 }, () => new Vector4(0, -99, 0, 1))),
  thoughtColor: new Uniform(Array.from({ length: 6 }, () => new Color(0, 0, 0))),
  /** A lamp that points: from where and how far, which way and how narrow, and its color. */
  beamAt: new Uniform(new Vector4(0, -99, 0, 1)),
  beamWay: new Uniform(new Vector4(0, -1, 0, 0.99)),
  beamColor: new Uniform(new Color(0, 0, 0)),
  thick: new Uniform(0.0026),
  airCell: new Uniform(1),
  airBetween: new Uniform(1e9),
  airHigh: new Uniform(1e9),
  airLayers: new Uniform(1),
  ...dayPlain,
};

type Sent = number | Vector3 | Color | Vector4 | Matrix4;
const typeOf = (v: Sent): string => (typeof v === 'number' ? 'float' : v instanceof Matrix4 ? 'mat4' : v instanceof Vector4 ? 'vec4' : 'vec3');
const line = (name: string, v: Sent | Sent[]): string => (Array.isArray(v) ? `${typeOf(v[0])} ${name}[${v.length}];` : `${typeOf(v)} ${name};`);
/** The same block for shaders. A material whose shader has it needs `uniformsGroups: [sharedBlock]`. */
export const BLOCK_PARS = `layout(std140) uniform Everywhere { ${Object.entries(everywhere).map(([name, { value }]) => line(name, value)).join(' ')} };`;
export const sharedBlock = new UniformsGroup();
sharedBlock.setName('Everywhere');
sharedBlock.setUsage(DynamicDrawUsage);
for (const one of Object.values(everywhere)) sharedBlock.add(one);

/** The rest of what lit things share: pictures, which can't be in a block, and what only some of them read. */
export const shared = {
  ...mileUniforms,
  time: { value: 0 },
  shadeStill: { value: null as DepthTexture | null },
  shadeMoving: { value: null as DepthTexture | null },
  lightMap: { value: null as DataTexture | null },
  airR: { value: null as Data3DTexture | null },
  airG: { value: null as Data3DTexture | null },
  airB: { value: null as Data3DTexture | null },
  /** The place you are in as seen from its middle, for everything that shines. */
  around: { value: null as Texture | null },
  seaNear: { value: new Color() },
  /** 1 where clothes are dark and dull, so that only light has color. */
  muted: { value: 0 },
};

/** The street around you as one big room, for mirrors. Says whether it's another room than before. */
export function standIn(area: Area, y: number, z: number): boolean {
  const now = area.mirror(y, z);
  const { roomLo, roomHi, roomEye } = everywhere;
  if (now.eye.every((v, i) => v === roomEye.value.getComponent(i)) && now.lo.every((v, i) => v === roomLo.value.getComponent(i))) return false;
  roomLo.value.set(...now.lo);
  roomHi.value.set(...now.hi);
  roomEye.value.set(...now.eye);
  return true;
}

export const LIGHT_PARS = /* glsl */ `
  precision highp sampler3D;
  precision highp sampler2DShadow;
  uniform sampler2DShadow shadeStill, shadeMoving;
  uniform sampler3D airR, airG, airB;
  uniform samplerCube around;
  ${BLOCK_PARS}
  ${AIR_PARS}
  ${MILE_PARS}

  float spin(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))) * 6.2831853; }

  /** 1 in the sun, 0 in shade. Edges soften over a few centimeters. */
  float sunny(vec3 place, vec3 normal) {
    // By day the towers stand in the way first. Close by, a finer picture takes over where the large one is too coarse.
    float city = daySun.r > 0.0 ? dayShadow(place, normal, 1.1) : 1.0;
    if (city <= 0.0) return 0.0;
    float facing = dot(normal, sunWay);
    vec4 q = toSun * vec4(place + normal * (0.02 + 0.05 * (1.0 - max(facing, 0.0))), 1.0);
    vec3 p = q.xyz * 0.5 + 0.5;
    float fine = length(fwidth(p.xy)) * ${STILL}.0;
    if (p.x < 0.0 || p.y < 0.0 || p.x > 1.0 || p.y > 1.0) return city;
    #ifdef STEADY
      // Up close, grain would show on skin.
      float a = 1.3;
    #else
      // Grain hides the steps of a soft edge from afar. Up close one step covers many pixels, and the grain would show.
      float a = mix(1.3, spin(gl_FragCoord.xy), smoothstep(0.12, 0.5, fine));
    #endif
    float still = 0.0, moving = 0.0;
    for (int i = 0; i < 6; i++) {
      float r = sqrt((float(i) + 0.5) / 6.0) * 1.7;
      float t = a + float(i) * 2.3999632;
      vec2 off = vec2(cos(t), sin(t)) * r;
      still += texture(shadeStill, vec3(p.xy + off / ${STILL}.0, p.z - 0.0002));
      moving += texture(shadeMoving, vec3(p.xy + off / ${MOVING}.0, p.z - 0.0006));
    }
    return still * moving / 36.0 * city;
  }

  /** Bounced light at a place in the air, on something that faces n, as it was baked. */
  vec3 airHere(vec3 place, vec3 n) {
    vec3 at = airAt(place);
    vec4 k = vec4(1.0, n);
    vec3 here = max(vec3(dot(texture(airR, at), k), dot(texture(airG, at), k), dot(texture(airB, at), k)), vec3(0.0));
    if (airOf(place) == 2) return here;
    // Between the street's light and the roof's there is a long way, and whoever flies it goes from one to the other.
    float half_ = clamp((place.y - airHigh) / 40.0 + 0.5, 0.0, 1.0);
    if (half_ <= 0.0 || half_ >= 1.0) return here;
    int other = 1 - airOf(place);
    at = airFor(place, other);
    vec3 there = max(vec3(dot(texture(airR, at), k), dot(texture(airG, at), k), dot(texture(airB, at), k)), vec3(0.0));
    return other == 1 ? mix(here, there, half_) : mix(there, here, half_);
  }
  /** How open the sky is, from the map's own block where there is one. */
  vec4 dayOpenAt(vec3 place) {
    vec4 far = dayMile(place);
    if (dayMany.w < 0.5) return far;
    int i = airOf(place);
    // By day it comes in where the corner is missing.
    if (i == 2) return vec4(0.12, -0.68, 0.2, 0.68);
    vec3 q = (place - airFrom[i]) / airCell, in_ = smoothstep(vec3(0.0), vec3(1.5), q) * smoothstep(vec3(0.0), vec3(1.5), airMany[i] - q);
    // Under the floor of the block it is as dark as on it.
    if (q.y < 1.5) in_.y = 1.0;
    float own = in_.x * in_.y * in_.z;
    if (own <= 0.0) return far;
    vec3 at = clamp(q, vec3(0.5), airMany[i] - 0.5);
    at.z += dayMany.z + 1.0 + (i == 1 ? airMany[0].z + 1.0 : 0.0);
    vec4 s = textureLod(dayOpen, at / vec3(textureSize(dayOpen, 0)), 0.0);
    return mix(far, vec4(s.x, s.yzw * 2.0 - 1.0), own);
  }
  /** Light that was baked for the night, as it is at this hour: lamps under the open sky are off or pale, and the sky comes on top. */
  vec3 daylit(vec3 baked, vec3 place, vec3 n) {
    if (dayHow.x <= 0.0) return baked;
    vec4 s = dayOpenAt(place);
    return baked * mix(1.0, dayHow.y, clamp(s.x * 5.0, 0.0, 1.0)) + dayFrom(s, n);
  }

  /** What the lamps give, everywhere, also out in the mile, where nothing was baked. */
  vec3 airNight(vec3 place, vec3 n) {
    float out_ = mileOut(place.xz);
    if (out_ >= 1.0) return mileAir(place, n);
    vec3 here = faded(airHere(place, n));
    return out_ > 0.0 ? mix(here, mileAir(place, n), out_) : here;
  }
  /** Light in the air at this hour, on something that faces n. */
  vec3 air(vec3 place, vec3 n) { return daylit(airNight(place, n), place, n); }

  /** The sky without the sun, as src/content/looks.ts has it. */
  vec3 skyLight(vec3 d) {
    float near = max(0.0, dot(d, sunWay));
    vec3 glow = skyGlow * (0.55 * pow(near, 6.0) + 0.9 * pow(near, 60.0));
    vec3 c = d.y < 0.0 ? seaFar * 0.55 : mix(skyRim, skyTop, pow(max(d.y, 0.0), 0.55));
    return (c + glow) * dayHow.z + daySky(d);
  }

  /** In a house, where nobody sees the street. */
  bool roofed(vec3 p) {
    for (int i = 0; i < ${UNDER}; i++) if (all(greaterThan(p, underLo[i])) && all(lessThan(p, underHi[i]))) return true;
    return false;
  }

  /** What a shiny surface mirrors: the plaza when it stands there, else the light in the air. The bounced light tells how open the place is. */
  vec3 reflected(vec3 place, vec3 way, float rough, vec3 bounced) {
    vec3 from = clamp(place, roomLo + 0.05, roomHi - 0.05);
    vec3 far = max((roomLo - from) / way, (roomHi - from) / way);
    vec3 at = from + way * min(far.x, min(far.y, far.z)) - roomEye;
    float out_ = mileOut(place.xz);
    // Out in the mile every street looks a little like the one in the picture, and is as bright as its own lamps.
    vec3 seen = textureLod(around, mix(at, way, out_), max(rough, 0.5 * out_) * 6.0).rgb;
    float open = mix(smoothstep(0.1, 0.45, dot(bounced, vec3(0.34))), smoothstep(0.01, 0.25, dot(bounced, vec3(0.34))) * 0.8, out_);
    // And nothing up between the towers stands among them.
    open *= mix(1.0, exp(-max(place.y - 8.0, 0.0) / 14.0), out_);
    // Under a roof, lamps make a place just as bright, but nothing in there can see the plaza.
    if (roofed(place)) open = 0.0;
    return mix(air(place, way), seen, open);
  }

  /** Light from casts and bare thoughts. */
  vec3 thoughts(vec3 place, vec3 n) {
    vec3 sum = vec3(0.0);
    for (int i = 0; i < 6; i++) {
      vec3 d = thoughtAt[i].xyz - place;
      float l2 = dot(d, d);
      float reach = thoughtAt[i].w;
      float fall = max(0.0, 1.0 - l2 / (reach * reach));
      sum += thoughtColor[i] * fall * fall / (0.3 + l2) * (0.35 + 0.65 * max(0.0, dot(n, d) / sqrt(l2 + 1e-4)));
    }
    if (beamColor.r > 0.0) {
      vec3 d = beamAt.xyz - place;
      float far = length(d);
      float in_ = dot(-d / far, beamWay.xyz);
      // A hard edge with a faint rim, as a lamp with a lens throws it.
      float w = (1.0 - beamWay.w) * 0.16;
      float spot = smoothstep(beamWay.w - w, beamWay.w + w, in_) + 0.05 * smoothstep(beamWay.w - w * 9.0, beamWay.w, in_);
      sum += beamColor * spot * smoothstep(beamAt.w, beamAt.w - 2.0, far) * max(0.0, dot(n, d) / far);
    }
    return sum;
  }

  /** The same lights mirrored in something: only where \`way\` comes near them, wider the rougher it is. */
  vec3 gleam(vec3 place, vec3 way, float rough) {
    vec3 sum = vec3(0.0);
    float sharp = mix(48.0, 3.0, sqrt(rough));
    for (int i = 0; i < 6; i++) {
      vec3 d = thoughtAt[i].xyz - place;
      float l2 = dot(d, d), reach = thoughtAt[i].w;
      float fall = max(0.0, 1.0 - l2 / (reach * reach));
      sum += thoughtColor[i] * fall * fall / (0.3 + l2) * (0.04 + pow(max(0.0, dot(way, d) / sqrt(l2 + 1e-4)), sharp));
    }
    return sum;
  }

  /** Far over the city the smog has the color that the towers' own shaders give it, so that streets and houses fade into one. */
  vec3 hazedAt(vec3 c, float far, vec3 at) {
    float out_ = mileOn * smoothstep(50.0, 320.0, far), through = thick;
    vec3 way = (at - cameraPosition) / max(distance(at, cameraPosition), 1e-3), smog = haze;
    if (out_ > 0.0) {
      // Smog thins out going up, and high over the roofs it has the darker color of the sky behind it.
      float k = (at.y - cameraPosition.y) / 95.0, low = exp(-max(cameraPosition.y, 0.0) / 95.0), mean = abs(k) < 1e-3 ? low : low * (1.0 - exp(-k)) / k;
      through = mix(thick, 0.0027 * max(mean, 0.0) + 0.00045, out_);
      smog = mix(haze, mix(vec3(0.0615, 0.0625, 0.068), vec3(0.030, 0.033, 0.040), smoothstep(0.02, 0.36, way.y)), out_);
    }
    return mix(c, smog * dayHow.z + daySmog(way), 1.0 - exp(-far * through * dayHow.w));
  }
  #define hazed(c, far) hazedAt(c, far, vPlace)
`;

export class Sun {
  readonly camera = new OrthographicCamera(-1, 1, 1, -1, 1, 140);
  private readonly still = depthMap(STILL);
  private readonly moving = depthMap(MOVING);
  /** The map you are in, whose grids the light in the air is read from. */
  private area: Area | null = null;
  private readonly around = new Map<string, WebGLCubeRenderTarget>();
  private readonly fresh = new Set<string>();
  /** How thick the haze is where you walk. */
  thick = 0.0026;
  private nothing: WebGLCubeRenderTarget | null = null;

  constructor() {
    shared.shadeStill.value = this.still.depthTexture;
    shared.shadeMoving.value = this.moving.depthTexture;
  }

  /** Fetches the light that was baked for a look. The function it gives back points the sun and turns that light on. */
  async load(look: Look, area: Area, rows: number): Promise<() => void> {
    const name = area.id === 'plaza' ? look.id : area.id;
    // The island has no light of its own in files: every lamp there is worked out as you go.
    const dark = area.island ? [new ArrayBuffer(area.sheet.width * rows * 4), new ArrayBuffer(area.grids[0].nx * area.grids[0].ny * layersOf(area.grids) * 24)] : null;
    const [map, airs, sky] = dark ? [dark[0], dark[1], null] : await Promise.all([arriving.of(unpack(name), 14), arriving.of(unpack(`${name}-air`), 4), look.style === 4 ? skyFor(name) : null]);
    return () => {
      this.sky = sky;
      this.shine(look, area, rows, map, airs);
    };
  }
  /** How open the sky is over the map you are in, as it was worked out beforehand. */
  sky: Uint8Array | null = null;

  private shine(look: Look, area: Area, rows: number, map: ArrayBuffer, airs: ArrayBuffer): void {
    this.area = area;
    this.look = look;
    this.aim(new Vector3(...sunWay(look)), this.night.setHex(look.sun.color).multiplyScalar(look.sun.power));
    everywhere.skyTop.value.setHex(look.sky.top);
    everywhere.skyRim.value.setHex(look.sky.rim);
    everywhere.skyGlow.value.setHex(look.sky.glow);
    shared.seaNear.value.setHex(look.sea.near);
    everywhere.seaFar.value.setHex(look.sea.far);
    everywhere.haze.value.setHex(look.haze);
    everywhere.thick.value = this.thick = look.thick ?? 0.0026;
    shared.muted.value = look.style === 4 ? 1 : 0;
    // Looks from before the roof have no light for it, and never show it.
    const { width } = area.sheet;
    const texels = new Uint32Array(width * rows);
    texels.set(new Uint32Array(map).subarray(0, texels.length));
    const light = new DataTexture(texels, width, rows, RGBFormat, UnsignedInt5999Type);
    light.internalFormat = 'RGB9_E5';
    light.minFilter = light.magFilter = LinearFilter;
    light.colorSpace = NoColorSpace;
    light.needsUpdate = true;
    shared.lightMap.value?.dispose();
    shared.lightMap.value = light;
    const all = new Uint16Array(airs);
    const { grids } = area;
    const [{ x0, z0, nx, ny, nz, cell }] = grids;
    mileUniforms.mileOn.value = area.mile ? 1 : 0;
    mileUniforms.mileIn.value.set(x0, z0, x0 + nx * cell, z0 + nz * cell);
    const layers = layersOf(grids);
    everywhere.airCell.value = cell;
    everywhere.airBetween.value = area.between;
    everywhere.airHigh.value = area.high ?? 1e9;
    const more = area.home ? HOME.nz + 1 : 0;
    everywhere.airLayers.value = layers + more;
    everywhere.homeLo.value.set(...(area.home?.lo ?? ([1e6, 1e6, 1e6] as const)));
    everywhere.homeHi.value.set(...(area.home?.hi ?? ([1e6, 1e6, 1e6] as const)));
    everywhere.airFrom.value[2].copy(everywhere.homeLo.value);
    everywhere.airMany.value[2].set(nx, ny, HOME.nz);
    grids.forEach((g, i) => {
      everywhere.airFrom.value[i].set(g.x0, g.y0, g.z0);
      everywhere.airMany.value[i].set(g.nx, g.ny, g.nz);
    });
    for (let i = 0; i < UNDER; i++) {
      everywhere.underLo.value[i].set(...(area.under[i]?.[0] ?? ([1e6, 1e6, 1e6] as const)));
      everywhere.underHi.value[i].set(...(area.under[i]?.[1] ?? ([1e6, 1e6, 1e6] as const)));
    }
    const n = nx * ny * layers;
    (['airR', 'airG', 'airB'] as const).forEach((name, k) => {
      const data = new Uint16Array((n + nx * ny * more) * 4);
      for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) data[i * 4 + j] = all[i * 12 + k * 4 + j];
      const t = new Data3DTexture(data, nx, ny, layers + more);
      t.format = RGBAFormat;
      t.type = HalfFloatType;
      t.minFilter = t.magFilter = LinearFilter;
      t.needsUpdate = true;
      shared[name].value?.dispose();
      shared[name].value = t;
    });
  }

  /** Gives a room that stands over the ground its own light: `read` says for a place how much there is and which way it comes from, as in src/landmarks. */
  lend(read: (x: number, y: number, z: number) => readonly [much: readonly number[], way: readonly number[]]): void {
    const { home, grids } = this.area!;
    if (!home) return;
    const [{ nx, ny }] = grids, first = layersOf(grids) + 1, size = [0, 1, 2].map((k) => Math.min([nx, ny, HOME.nz][k], Math.ceil((home.hi[k] - home.lo[k]) / HOME.cell) + 1));
    for (let k = 0; k < size[2]; k++) for (let j = 0; j < size[1]; j++) for (let i = 0; i < size[0]; i++) {
      const [much, way] = read(...([i, j, k].map((v, c) => home.lo[c] + (v + 0.5) * HOME.cell) as [number, number, number]));
      (['airR', 'airG', 'airB'] as const).forEach((name, c) => {
        const data = shared[name].value!.image.data as unknown as Uint16Array, at = (((first + k) * ny + j) * nx + i) * 4;
        [1, way[0] * 1.5, way[1] * 1.5, way[2] * 1.5].forEach((v, q) => (data[at + q] = DataUtils.toHalfFloat(v * much[c])));
      });
    }
    for (const name of ['airR', 'airG', 'airB'] as const) shared[name].value!.needsUpdate = true;
  }

  private look: Look | null = null;
  private readonly night = new Color();

  /** Points the strongest light: the sun, or what stands for it at night. The shadows have to be drawn again afterwards. */
  aim(way: Vector3, color: Color): void {
    everywhere.sunWay.value.copy(way);
    everywhere.sunColor.value.copy(color);
    const { half, x, z } = this.area!.shade;
    Object.assign(this.camera, { left: -half, right: half, top: half, bottom: -half, far: 52 + half * 2 });
    this.camera.position.set(x, 0, z).addScaledVector(way, 26 + half);
    this.camera.lookAt(x, 0, z);
    this.camera.updateMatrixWorld();
    this.camera.updateProjectionMatrix();
    everywhere.toSun.value.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
  }

  /** What shines at an hour. Gives back whether the shadows are out of date. */
  follow(day: Day): boolean {
    const { dayWay, daySun, dayHow } = dayPlain;
    const { sunWay: way, sunColor } = everywhere;
    if (day.up) {
      sunColor.value.copy(daySun.value);
      if (way.value.dot(dayWay.value) > Math.cos(day.step)) return false;
      this.aim(dayWay.value, daySun.value);
      return true;
    }
    // The glow of the towers comes back with the dark.
    const night = new Vector3(...sunWay(this.look!));
    const color = this.night.setHex(this.look!.sun.color).multiplyScalar(this.look!.sun.power * Math.max(0, 1 - dayHow.value.x * 4));
    const moved = way.value.dot(night) < 0.9999;
    if (moved) this.aim(night, color);
    else sunColor.value.copy(color);
    return moved;
  }

  /** The hour is another, so every picture of the surroundings has to be taken again. */
  forget(): void {
    this.fresh.clear();
  }

  /** How much light hangs in the air at a place, from the same probes the picture uses. */
  brightness(x: number, y: number, z: number): number {
    const g = shared.airG.value;
    if (!g || !this.area) return 1;
    const { home } = this.area;
    if (home && [x, y, z].every((v, k) => v > home.lo[k] && v < home.hi[k])) {
      const [{ nx, ny }] = this.area.grids, at = [x, y, z].map((v, k) => Math.floor((v - home.lo[k]) / HOME.cell));
      return DataUtils.fromHalfFloat((g.image.data as unknown as Uint16Array)[(((layersOf(this.area.grids) + 1 + at[2]) * ny + at[1]) * nx + at[0]) * 4]);
    }
    const { between, high: line = 1e9, grids: [a] } = this.area;
    // Out in the mile the streets are as bright as each other, and high up it is dark.
    if (this.area.mile && (x < a.x0 || z < a.z0 || x > a.x0 + a.nx * a.cell || z > a.z0 + a.nz * a.cell)) return 0.05 + 0.13 * Math.exp(-Math.max(0, y) / 30);
    const half = Math.max(0, Math.min(1, (y - line) / 40 + 0.5));
    if (half > 0 && half < 1) return this.in(x, y, z, 0) * (1 - half) + this.in(x, y, z, 1) * half;
    return this.in(x, y, z, z > between || half === 1 ? 1 : 0);
  }

  private in(x: number, y: number, z: number, which: 0 | 1): number {
    const { grids } = this.area!;
    const g = shared.airG.value!;
    const high = which === 1;
    const from = grids[high ? 1 : 0];
    const at = (v: number, start: number, n: number): number => Math.max(0, Math.min(n - 1, Math.floor((v - start) / from.cell)));
    const layer = at(z, from.z0, from.nz) + (high ? grids[0].nz + 1 : 0);
    const i = (layer * from.ny + at(y, from.y0, from.ny)) * from.nx + at(x, from.x0, from.nx);
    return DataUtils.fromHalfFloat((g.image.data as unknown as Uint16Array)[i * 4]);
  }

  drawStill(r: WebGLRenderer, scene: Scene): void {
    this.draw(r, scene, this.still);
  }

  drawMoving(r: WebGLRenderer, scene: Scene): void {
    this.draw(r, scene, this.moving);
  }

  /** Takes the picture that shiny things mirror. Only what is in `keep` shows in it. */
  lookAround(r: WebGLRenderer, scene: Scene, keep: readonly Object3D[], anew: boolean, face?: number): void {
    // Each room's picture is taken once, until the hour is another.
    const which = everywhere.roomEye.value.toArray().join();
    const had = this.around.get(which);
    if (anew) this.fresh.clear();
    if (had && face === undefined && this.fresh.has(which)) {
      shared.around.value = had.texture;
      return;
    }
    const target = had ?? new WebGLCubeRenderTarget(512, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter });
    this.around.set(which, target);
    this.fresh.add(which);
    const nothing = this.nothing ??= new WebGLCubeRenderTarget(1);
    const hidden = scene.children.filter((o) => o.visible && !keep.includes(o));
    for (const o of hidden) o.visible = false;
    // It can't mirror the picture it is painting.
    shared.around.value = nothing.texture;
    const camera = new CubeCamera(0.1, 600, target);
    camera.position.copy(everywhere.roomEye.value);
    takeAround(r, scene, camera, had ? face : undefined);
    shared.around.value = target.texture;
    for (const o of hidden) o.visible = true;
  }

  private draw(r: WebGLRenderer, scene: Scene, to: WebGLRenderTarget): void {
    r.setRenderTarget(to);
    r.clear();
    r.render(scene, this.camera);
    r.setRenderTarget(null);
  }
}

/** Whether a ball lies where the sun's picture looks. From anywhere else, nothing throws a shadow that the picture could hold. */
export function inSunPicture(x: number, y: number, z: number, r: number): boolean {
  const e = everywhere.toSun.value.elements;
  for (let row = 0; row < 3; row++) {
    const at = e[row] * x + e[row + 4] * y + e[row + 8] * z + e[row + 12];
    if (Math.abs(at) > 1 + r * Math.hypot(e[row], e[row + 4], e[row + 8])) return false;
  }
  return true;
}

export function lookOf(id: string): Look {
  const look = LOOKS.find((l) => l.id === id);
  if (!look) throw new Error(`No look called ${id}. There are: ${LOOKS.map((l) => l.id).join(', ')}`);
  return look;
}
