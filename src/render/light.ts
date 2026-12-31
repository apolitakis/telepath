import {
  Color, Data3DTexture, DataTexture, DataUtils, DepthTexture, HalfFloatType, LessEqualCompare, LinearFilter, Matrix4, NearestFilter, NoColorSpace, OrthographicCamera,
  RGBAFormat, RGBFormat, UnsignedInt5999Type, UnsignedIntType, Vector3, Vector4, WebGLRenderTarget, type Scene, type WebGLRenderer,
} from 'three';
import { LIGHT_WIDTH } from '../content/faces.ts';
import { LOOKS, sunWay, type Look } from '../content/looks.ts';
import { PROBES } from '../content/probes.ts';

const files = import.meta.glob<string>('../assets/light/*.bin', { eager: true, import: 'default', query: '?inline' });

async function unpack(name: string): Promise<ArrayBuffer> {
  const url = files[`../assets/light/${name}.bin`];
  if (!url) throw new Error(`No baked light called ${name}. Run npm run bake`);
  const text = atob(url.slice(url.indexOf(',') + 1));
  const bytes = Uint8Array.from(text, (c) => c.charCodeAt(0));
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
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

/** Uniforms that every lit thing in the world shares. */
export const shared = {
  time: { value: 0 },
  sunWay: { value: new Vector3(0, 1, 0) },
  sunColor: { value: new Color() },
  toSun: { value: new Matrix4() },
  shadeStill: { value: null as DepthTexture | null },
  shadeMoving: { value: null as DepthTexture | null },
  lightMap: { value: null as DataTexture | null },
  airR: { value: null as Data3DTexture | null },
  airG: { value: null as Data3DTexture | null },
  airB: { value: null as Data3DTexture | null },
  skyTop: { value: new Color() },
  skyRim: { value: new Color() },
  skyGlow: { value: new Color() },
  seaNear: { value: new Color() },
  seaFar: { value: new Color() },
  haze: { value: new Color() },
  /** Lights made by thoughts: place and reach, then color. */
  thoughtAt: { value: Array.from({ length: 4 }, () => new Vector4(0, -99, 0, 1)) },
  thoughtColor: { value: Array.from({ length: 4 }, () => new Color(0, 0, 0)) },
};

export const LIGHT_PARS = /* glsl */ `
  precision highp sampler3D;
  precision highp sampler2DShadow;
  uniform vec3 sunWay, sunColor, skyTop, skyRim, skyGlow, seaFar, haze;
  uniform mat4 toSun;
  uniform sampler2DShadow shadeStill, shadeMoving;
  uniform sampler3D airR, airG, airB;
  uniform vec4 thoughtAt[4];
  uniform vec3 thoughtColor[4];

  float spin(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))) * 6.2831853; }

  /** 1 in the sun, 0 in shade. Edges soften over a few centimeters. */
  float sunny(vec3 place, vec3 normal) {
    float facing = dot(normal, sunWay);
    vec4 q = toSun * vec4(place + normal * (0.02 + 0.05 * (1.0 - max(facing, 0.0))), 1.0);
    vec3 p = q.xyz * 0.5 + 0.5;
    if (p.x < 0.0 || p.y < 0.0 || p.x > 1.0 || p.y > 1.0) return 1.0;
    float a = spin(gl_FragCoord.xy);
    float still = 0.0, moving = 0.0;
    for (int i = 0; i < 6; i++) {
      float r = sqrt((float(i) + 0.5) / 6.0) * 1.7;
      float t = a + float(i) * 2.3999632;
      vec2 off = vec2(cos(t), sin(t)) * r;
      still += texture(shadeStill, vec3(p.xy + off / ${STILL}.0, p.z - 0.0002));
      moving += texture(shadeMoving, vec3(p.xy + off / ${MOVING}.0, p.z - 0.0006));
    }
    return still * moving / 36.0;
  }

  /** Bounced light at a place in the air, on something that faces n. */
  vec3 air(vec3 place, vec3 n) {
    vec3 at = (place - vec3(${PROBES.x0.toFixed(1)}, ${PROBES.y0.toFixed(1)}, ${PROBES.z0.toFixed(1)})) / (${PROBES.cell} * vec3(${PROBES.nx}.0, ${PROBES.ny}.0, ${PROBES.nz}.0));
    vec4 k = vec4(1.0, n);
    return max(vec3(dot(texture(airR, at), k), dot(texture(airG, at), k), dot(texture(airB, at), k)), vec3(0.0));
  }

  /** The sky without the sun, as src/content/looks.ts has it. */
  vec3 skyLight(vec3 d) {
    float near = max(0.0, dot(d, sunWay));
    vec3 glow = skyGlow * (0.55 * pow(near, 6.0) + 0.9 * pow(near, 60.0));
    vec3 c = d.y < 0.0 ? seaFar * 0.55 : mix(skyRim, skyTop, pow(max(d.y, 0.0), 0.55));
    return c + glow;
  }

  /** Light from casts and bare thoughts. */
  vec3 thoughts(vec3 place, vec3 n) {
    vec3 sum = vec3(0.0);
    for (int i = 0; i < 4; i++) {
      vec3 d = thoughtAt[i].xyz - place;
      float l2 = dot(d, d);
      float reach = thoughtAt[i].w;
      float fall = max(0.0, 1.0 - l2 / (reach * reach));
      sum += thoughtColor[i] * fall * fall / (0.3 + l2) * (0.35 + 0.65 * max(0.0, dot(n, d) / sqrt(l2 + 1e-4)));
    }
    return sum;
  }

  vec3 hazed(vec3 c, float far) { return mix(c, haze, 1.0 - exp(-far * 0.0045)); }
`;

/** Half-size of the square of ground the shadow maps cover. */
const HALF = 44;

export class Sun {
  readonly camera = new OrthographicCamera(-HALF, HALF, HALF, -HALF, 1, 140);
  private readonly still = depthMap(STILL);
  private readonly moving = depthMap(MOVING);

  constructor() {
    shared.shadeStill.value = this.still.depthTexture;
    shared.shadeMoving.value = this.moving.depthTexture;
  }

  /** Points the sun and loads the light that was baked for a look. */
  async shine(look: Look): Promise<void> {
    const [x, y, z] = sunWay(look);
    shared.sunWay.value.set(x, y, z);
    shared.sunColor.value.setHex(look.sun.color).multiplyScalar(look.sun.power);
    shared.skyTop.value.setHex(look.sky.top);
    shared.skyRim.value.setHex(look.sky.rim);
    shared.skyGlow.value.setHex(look.sky.glow);
    shared.seaNear.value.setHex(look.sea.near);
    shared.seaFar.value.setHex(look.sea.far);
    shared.haze.value.setHex(look.haze);
    this.camera.position.set(x * 70, y * 70, z * 70 - 3);
    this.camera.lookAt(0, 0, -3);
    this.camera.updateMatrixWorld();
    this.camera.updateProjectionMatrix();
    shared.toSun.value.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
    const [map, airs] = await Promise.all([unpack(look.id), unpack(`${look.id}-air`)]);
    const texels = new Uint32Array(map);
    const light = new DataTexture(texels, LIGHT_WIDTH, texels.length / LIGHT_WIDTH, RGBFormat, UnsignedInt5999Type);
    light.internalFormat = 'RGB9_E5';
    light.minFilter = light.magFilter = LinearFilter;
    light.colorSpace = NoColorSpace;
    light.needsUpdate = true;
    shared.lightMap.value?.dispose();
    shared.lightMap.value = light;
    const all = new Uint16Array(airs);
    const n = PROBES.nx * PROBES.ny * PROBES.nz;
    (['airR', 'airG', 'airB'] as const).forEach((name, k) => {
      const data = new Uint16Array(n * 4);
      for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) data[i * 4 + j] = all[i * 12 + k * 4 + j];
      const t = new Data3DTexture(data, PROBES.nx, PROBES.ny, PROBES.nz);
      t.format = RGBAFormat;
      t.type = HalfFloatType;
      t.minFilter = t.magFilter = LinearFilter;
      t.needsUpdate = true;
      shared[name].value?.dispose();
      shared[name].value = t;
    });
  }

  /** How much light hangs in the air at a place, from the same probes the picture uses. */
  brightness(x: number, y: number, z: number): number {
    const g = shared.airG.value;
    if (!g) return 1;
    const at = (v: number, from: number, n: number): number => Math.max(0, Math.min(n - 1, Math.floor((v - from) / PROBES.cell)));
    const i = (at(z, PROBES.z0, PROBES.nz) * PROBES.ny + at(y, PROBES.y0, PROBES.ny)) * PROBES.nx + at(x, PROBES.x0, PROBES.nx);
    return DataUtils.fromHalfFloat((g.image.data as unknown as Uint16Array)[i * 4]);
  }

  drawStill(r: WebGLRenderer, scene: Scene): void {
    this.draw(r, scene, this.still);
  }

  drawMoving(r: WebGLRenderer, scene: Scene): void {
    this.draw(r, scene, this.moving);
  }

  private draw(r: WebGLRenderer, scene: Scene, to: WebGLRenderTarget): void {
    r.setRenderTarget(to);
    r.clear();
    r.render(scene, this.camera);
    r.setRenderTarget(null);
  }
}

export function lookOf(id: string): Look {
  const look = LOOKS.find((l) => l.id === id);
  if (!look) throw new Error(`No look called ${id}. There are: ${LOOKS.map((l) => l.id).join(', ')}`);
  return look;
}
