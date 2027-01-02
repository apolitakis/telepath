import {
  Color, CubeCamera, Frustum, Group, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, PerspectiveCamera, Plane, Scene, Vector2, Vector3, Vector4, WebGLCubeRenderTarget, WebGLRenderTarget, type DataArrayTexture, type IUniform, type WebGLRenderer,
} from 'three';
import type { Area } from '../content/area.ts';
import { TOWERS } from '../content/district-city.ts';
import { landAt, tile, tileAt } from '../content/city/index.ts';
import { HALF, mile, mileSigns, type House } from '../content/mile/index.ts';
import { growCity } from '../lab/art/grow/city.ts';
import type { Photo, Photos } from '../lab/art/grow/fabric.ts';
import { Finish } from '../lab/art/grow/finish.ts';
import { growRain, type Skin } from '../lab/art/grow/surfaces.ts';
import { SKY } from '../lab/art/grow/light.ts';
import { FarCity } from '../render/far-city.ts';
import { CityLight, mileUniforms } from '../render/mile-light.ts';
import { growSignage } from '../render/signage.ts';
import { allowed, neighbors, taken } from './around.ts';
import type { Landmark } from './catalog.ts';
import { fetchSigns, fetchSurfaces, readLandmark } from './fetch.ts';
import { LANDMARKS } from './landmarks.ts';
import { field, FIELD, shared } from './material.ts';
import { outer, TIDE } from './outer.ts';
import { Standing, vec } from './standing.ts';
import { FILES, STUFF, type Surface } from './surfaces.ts';

/** Where the files lie: in the repository while working, beside the page once it's built. */
const DATA = new URL(import.meta.env.DEV ? '/art/landmarks/' : 'data/', document.baseURI).href;

/** How much is drawn. Everything that costs something has its own step here. */
export interface Quality { surfaces: number; samples: number; scale: number; mirror: number; city: 0 | 1 | 2; around: number; reach: number }
export const QUALITY: Record<'low' | 'medium' | 'high' | 'ultra', Quality> = {
  low: { surfaces: 512, samples: 0, scale: 0.7, mirror: 0.3, city: 0, around: 128, reach: 0.6 },
  medium: { surfaces: 1024, samples: 4, scale: 0.85, mirror: 0.45, city: 1, around: 256, reach: 0.85 },
  high: { surfaces: 1024, samples: 4, scale: 1, mirror: 0.6, city: 1, around: 512, reach: 1 },
  ultra: { surfaces: 2048, samples: 8, scale: 1, mirror: 1, city: 2, around: 1024, reach: 1.6 },
};

/** What the towers of the city wear, out of the landmarks' own surfaces. */
const WORN: Partial<Record<Skin, readonly [Surface, hue?: number, rough?: number, metal?: number]>> = {
  concrete: ['rawConcrete'], plaster: ['plaster'], tile: ['facade'], enamel: ['painted'], worn: ['painted'], zinc: ['metal'], steel: ['steel'], rust: ['corrugated'], wood: ['planks'], cloth: ['carpet'], film: ['paint'],
};
const photos: Photos = {
  uniforms: shared as unknown as Photos['uniforms'],
  of: (skin): Photo => {
    const s = STUFF[(WORN[skin] ?? ['paint'])[0]];
    return { layer: FILES.indexOf(s.file), wide: s.wide, mean: s.mean, hue: s.hue, rough: s.rough, metal: s.metal, much: s.much };
  },
};

/** The crossing in the middle of the city has its houses in the game's own files. Plain ones stand in for them here. */
function fillers(): House[] {
  const out: House[] = [];
  const side = 'street' as const;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const [a, b, c, d, top] of [[13, 11, 40, 48, 12], [41, 11, 73, 48, 12], [13, 63, 30, 117, 17], [31, 63, 72, 117, 20], [75, 11, 117, 28, 17], [75, 29, 117, 61, 24], [75, 63, 117, 117, 28]]) {
    const [x0, x1] = sx > 0 ? [a, c] : [-c, -a], [z0, z1] = sz > 0 ? [b, d] : [-d, -b];
    out.push({ x0, z0, x1, z1, top, seed: 7000 + out.length * 13, quarter: 'old', sides: [side, side, side, side], tower: null, things: [] });
  }
  return out;
}

const AIR = /* glsl */ `
precision highp sampler3D;
${SKY}
${FIELD}
vec3 airAt(vec3 at) {
  vec3 mean, way, q; float closed = 0.0;
  ${[1, 2, 3].map((i) => `closed = max(closed, within(${i}, at, q) * volumeMany[${i}].w);`).join('\n  ')}
  if (!airLight(at, mean, way)) mean = at.y < 45.0 ? max(mileAir(at, vec3(0.0, 1.0, 0.0)) - mileSmog(at.y, 1.0), 0.0) * 0.5 : vec3(0.0);
  // Rain and smoke stay outside.
  return mean * 0.85 * (1.0 - 0.9 * closed);
}`;

/** The city with the landmarks in it, and everything that turns it into a picture. */
export class Stage {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(70, 1, 0.08, 1500);
  readonly renderer: WebGLRenderer;
  now: Standing | null = null;
  /** What stands here: the towers of the square mile, or one draft in a district of its own. */
  private all: readonly Landmark[] = LANDMARKS;
  private sea = false;
  quality: Quality = QUALITY.high;
  private readonly standing = new Map<string, Promise<Standing>>();
  private city!: ReturnType<typeof growCity>;
  private signs!: ReturnType<typeof growSignage>;
  private streets!: Standing;
  private finish!: Finish;
  private readonly windows: Record<string, IUniform> = { ...shared, city: shared.around, cityAt: shared.aroundAt, reach: { value: 150 } };
  private readonly under = new WebGLRenderTarget(8, 8, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter });
  private readonly below = new PerspectiveCamera();
  private readonly size = new Vector2(8, 8);
  private cubes: WebGLCubeRenderTarget[] = [];
  private readonly rooms = new Map<string, WebGLCubeRenderTarget>();
  private readonly air = field();

  constructor(renderer: WebGLRenderer) {
    this.renderer = renderer;
    renderer.info.autoReset = false;
  }

  /** The city and the surfaces. \`step\` hears how far it is, from 0 to 1. */
  async open(quality: Quality, step: (much: number) => void, draft: Landmark | null = null): Promise<void> {
    const place = draft ? outer(draft) : null;
    if (draft) this.all = [draft];
    this.sea = !!place?.sea.length;
    this.quality = quality;
    const { renderer, scene } = this;
    step(0);
    await Promise.all([this.surfaces(quality.surfaces, (k) => step(k * 0.5)), this.letters()]);
    shared.rain.value = growRain(renderer).texture;
    await rest();
    step(0.55);
    const houses = place?.houses ?? [...neighbors(), ...fillers()];
    const towers = [...(place ? [] : TOWERS.map((t) => ({ ...t, h: allowed(t.x, t.z, t.h) }))), ...houses.flatMap((h) => h.tower ?? [])];
    mileUniforms.mileOn.value = 1;
    this.city = growCity(renderer, towers.map((t) => ({ x: t.x, z: t.z, wide: t.w, deep: t.d, high: t.h, seed: t.seed, y: t.y ?? -3, plan: t.plan, bare: t.bare, detail: place || Math.max(Math.abs(t.x), Math.abs(t.z)) < HALF ? 1 : 0 })), true, { photos, houses, grows: true });
    this.city.level(quality.city);
    scene.add(this.city.object);
    for (const o of this.city.object.children) o.frustumCulled = false;
    await rest();
    step(0.75);
    this.signs = growSignage(renderer, place ? place.plans.flatMap((p) => mileSigns(p)).filter((s) => !place.own(s.at[0], s.at[2], 5)) : mileSigns().filter((s) => !taken(s.at[0], s.at[2])));
    scene.add(this.signs.object);
    const spills = this.all.flatMap((l) => l.spills.map(([at, yaw, wide, high, color, much]) => ({ at: new Vector3(at[0] + l.at[0], at[1], at[2] + l.at[1]), yaw, wide, high, color: new Color(color).multiplyScalar(much), both: false })));
    // The rest of the city, as far as one can see it through the smog, as boxes with lit windows.
    const light = new CityLight(renderer, 4096), far = new FarCity(renderer), [ci, cj] = draft ? tileAt(...draft.at) : tileAt(0, 0);
    if (place) place.plans.forEach((p, i) => light.add(p, i ? [] : [...this.signs.lamps, ...spills], { shines: [] } as unknown as Area));
    else light.add(mile(), [...this.signs.lamps, ...spills], { shines: [] } as unknown as Area);
    const plans = [];
    for (let j = cj - 6; j <= cj + 6; j++) for (let i = ci - 6; i <= ci + 6; i++) {
      const id = landAt(i, j);
      if (id === 'sea' || id === 'mile') continue;
      const { plan } = tile(i, j)!;
      if (!place?.plans.includes(plan)) far.add(i, j, id, plan);
      plans.push(plan);
    }
    light.widen([mile(), ...plans]);
    light.update(draft ? new Vector3(draft.at[0], 0, draft.at[1]) : new Vector3());
    scene.add(far.group);
    await rest();
    step(0.85);
    this.streets = await this.read({ ...LANDMARKS[0], id: draft ? `streets-${draft.id}` : 'streets', at: [0, 0] });
    scene.add(this.streets.group);
    shared.mirror.value = this.under.texture;
    this.finish = new Finish(renderer, { parts: AIR, uniforms: { ...mileUniforms, ...this.air.uniforms } });
    step(1);
  }

  /** Another level, without leaving. */
  async set(quality: Quality): Promise<void> {
    const was = this.quality;
    this.quality = quality;
    this.city.level(quality.city);
    this.now?.again();
    this.resize(this.camera.userData.wide as number, this.camera.userData.high as number);
    if (was.surfaces !== quality.surfaces) {
      const old = [shared.surfColor.value, shared.surfNormal.value] as DataArrayTexture[];
      await this.surfaces(quality.surfaces, () => {});
      for (const t of old) t.dispose();
    }
  }

  private async surfaces(side: number, step: (much: number) => void): Promise<void> {
    [shared.surfColor.value, shared.surfNormal.value] = await fetchSurfaces(this.renderer, DATA, side, step);
  }
  private async letters(): Promise<void> {
    shared.signs.value = await fetchSigns(DATA);
  }
  private async read(l: Landmark, step: (much: number) => void = () => {}): Promise<Standing> {
    const { about, lists } = await readLandmark(l.id, DATA, step);
    return new Standing(l, about, lists, this.windows);
  }
  private load(l: Landmark, step: (much: number) => void): Promise<Standing> {
    let s = this.standing.get(l.id);
    if (!s) {
      s = this.read(l, step);
      this.standing.set(l.id, s);
      s.then((q) => { this.scene.add(q.group); q.group.updateMatrixWorld(true); }, () => this.standing.delete(l.id));
    }
    return s;
  }
  /** Brings in the others, one after the other, so that the skyline fills up while one looks around. */
  async rest(): Promise<void> {
    for (const l of this.all) await this.load(l, () => {}).then(rest, () => {});
  }

  /** Goes to a landmark: its light, and pictures of what its windows and floors mirror. */
  async visit(l: Landmark, step: (much: number) => void = () => {}): Promise<void> {
    const s = await this.load(l, step);
    if (this.now === s) return;
    this.now = s;
    for (const k of Object.keys(s.uniforms)) this.air.uniforms[k].value = s.uniforms[k].value;
    const home = new Vector3(l.at[0], 0, l.at[1]);
    for (const t of this.cubes) t.dispose();
    for (const t of this.rooms.values()) t.dispose();
    this.rooms.clear();
    this.cubes = [];
    shared.roomAt.value.w = 0;
    shared.mirrorY.value = -1e9;
    (shared.aroundAt.value as Vector4).w = 0;
    const from = home.clone().add(new Vector3(0, Math.min(60, l.high * 0.4), l.half[1] + 14));
    const outside = this.around(from, this.quality.around, s.group);
    shared.around.value = outside.texture;
    (shared.aroundAt.value as Vector4).set(from.x, from.y, from.z, 1);
    this.cubes.push(outside);
    this.city.lookAround(this.renderer, this.scene, from, this.quality.around);
    s.again();
  }
  private around(from: Vector3, side: number, hide?: Group): WebGLCubeRenderTarget {
    const target = new WebGLCubeRenderTarget(side, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter });
    const eye = new CubeCamera(0.1, 1500, target);
    eye.position.copy(from);
    if (hide) hide.visible = false;
    this.streets.look(from, null, 1, 0);
    this.now?.look(from, null, 1, 0);
    this.now?.again();
    eye.update(this.renderer, this.scene);
    if (hide) hide.visible = true;
    this.renderer.setRenderTarget(null);
    return target;
  }

  /** The room the eye is in gives its floors their mirror and its walls their reflections. */
  private room(eye: Vector3): void {
    const l = this.now!.of;
    const p = new Vector3(eye.x - l.at[0], eye.y, eye.z - l.at[1]);
    const inside = l.rooms.findIndex(({ lo, hi }) => p.x > lo[0] && p.x < hi[0] && p.y > lo[1] && p.y < hi[1] && p.z > lo[2] && p.z < hi[2]);
    const levels = [...(this.sea ? [TIDE] : [0, -0.12]), ...l.rooms.filter(({ lo, hi }) => p.x > lo[0] - 6 && p.x < hi[0] + 6 && p.z > lo[2] - 6 && p.z < hi[2] + 6).flatMap((r) => r.floors)].filter((y) => y < p.y);
    shared.mirrorY.value = levels.length ? Math.max(...levels) : -1e9;
    if (inside < 0) { if (Math.abs(p.y) > 0 && shared.roomAt.value.w && !l.rooms.some((r) => near(p, r))) shared.roomAt.value.w = 0; return; }
    const key = `${l.id} ${inside}`;
    const r = l.rooms[inside];
    let cube = this.rooms.get(key);
    if (!cube) {
      const home = new Vector3(l.at[0], 0, l.at[1]);
      shared.roomAt.value.w = 0;
      const was = shared.mirrorY.value;
      shared.mirrorY.value = -1e9;
      cube = this.around(vec(r.eye).add(home), Math.min(512, this.quality.around));
      shared.mirrorY.value = was;
      this.rooms.set(key, cube);
    }
    shared.room.value = cube.texture;
    (shared.roomLo.value as Vector3).set(r.lo[0] + l.at[0], r.lo[1], r.lo[2] + l.at[1]);
    (shared.roomHi.value as Vector3).set(r.hi[0] + l.at[0], r.hi[1], r.hi[2] + l.at[1]);
    (shared.roomAt.value as Vector4).set(r.eye[0] + l.at[0], r.eye[1], r.eye[2] + l.at[1], 1);
  }

  resize(width: number, height: number): void {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2) * this.quality.scale);
    this.renderer.setSize(width, height, false);
    this.renderer.getDrawingBufferSize(this.size);
    this.finish?.smooth(this.quality.samples);
    this.finish?.resize(this.size.x, this.size.y);
    (shared.pixels.value as Vector2).copy(this.size).multiplyScalar(this.quality.mirror);
    this.under.setSize(Math.max(8, Math.round(this.size.x * this.quality.mirror)), Math.max(8, Math.round(this.size.y * this.quality.mirror)));
    Object.assign(this.camera.userData, { wide: width, high: height });
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  draw(seconds: number): void {
    const { camera, renderer, scene, now } = this;
    if (!now) return;
    renderer.info.reset();
    shared.seconds.value = seconds;
    camera.updateMatrixWorld();
    const eye = camera.position;
    this.room(eye);
    const seen = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const level = shared.mirrorY.value as number;
    this.city.look(eye, seen, level > -100 ? level : undefined);
    this.city.update(seconds);
    this.signs.update(seconds);
    this.streets.look(eye, null, this.quality.reach, seconds);
    for (const l of this.all) void this.standing.get(l.id)?.then((s) => s.look(eye, s === this.now ? seen : null, this.quality.reach, seconds, level), () => {});
    if (level > -100) this.reflect(level);
    for (const l of this.shown()) l.look(eye, l === now ? seen : null, this.quality.reach, seconds, level);
    this.finish.draw(scene, camera, seconds);
    void renderer;
  }
  private shown(): Standing[] { return this.now ? [this.now] : []; }

  /** The same view from under a floor. */
  private reflect(level: number): void {
    const { below, under, camera, renderer, scene } = this;
    below.matrixAutoUpdate = below.matrixWorldAutoUpdate = false;
    below.matrix.makeTranslation(0, 2 * level, 0).multiply(new Matrix4().makeScale(1, -1, 1)).multiply(camera.matrixWorld).scale(new Vector3(1, -1, 1));
    below.matrixWorld.copy(below.matrix);
    below.matrixWorldInverse.copy(below.matrixWorld).invert();
    below.projectionMatrix.copy(camera.projectionMatrix);
    const plane = new Plane(new Vector3(0, 1, 0), -level - 0.015).applyMatrix4(below.matrixWorldInverse);
    const clip = new Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const p = below.projectionMatrix.elements;
    const q = new Vector4((Math.sign(clip.x) + p[8]) / p[0], (Math.sign(clip.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]);
    clip.multiplyScalar(2 / clip.dot(q));
    [p[2], p[6], p[10], p[14]] = [clip.x, clip.y, clip.z + 1, clip.w];
    below.projectionMatrixInverse.copy(below.projectionMatrix).invert();
    (shared.toMirror.value as Matrix4).set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(camera.projectionMatrix).multiply(below.matrixWorldInverse);
    // A floor can't look at itself.
    const mirror = shared.mirror.value;
    shared.mirror.value = null;
    shared.mirrorY.value = -1e9;
    renderer.setRenderTarget(under);
    renderer.clear();
    renderer.render(scene, below);
    renderer.setRenderTarget(null);
    shared.mirror.value = mirror;
    shared.mirrorY.value = level;
  }
  info(): { calls: number; triangles: number } { return { calls: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles }; }
}
const near = (p: Vector3, r: Landmark['rooms'][number]): boolean => p.x > r.lo[0] - 30 && p.x < r.hi[0] + 30 && p.y > r.lo[1] - 20 && p.y < r.hi[1] + 20 && p.z > r.lo[2] - 30 && p.z < r.hi[2] + 30;
const rest = (): Promise<void> => new Promise((done) => setTimeout(done));
