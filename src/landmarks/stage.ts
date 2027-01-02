import {
  BufferAttribute, BufferGeometry, ClampToEdgeWrapping, Color, CubeCamera, Data3DTexture, DynamicDrawUsage, Frustum, Group, HalfFloatType, ImageBitmapLoader, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, PerspectiveCamera, Plane,
  Scene, Sphere, SRGBColorSpace, Texture, Vector2, Vector3, Vector4, WebGLCubeRenderTarget, WebGLRenderTarget, type DataArrayTexture, type IUniform, type WebGLRenderer,
} from 'three';
import type { Area } from '../content/area.ts';
import { TOWERS } from '../content/district-city.ts';
import { landAt, tile, tileAt } from '../content/city/index.ts';
import { HALF, mile, mileSigns, type House } from '../content/mile/index.ts';
import { growCity } from '../lab/art/grow/city.ts';
import type { Photo, Photos } from '../lab/art/grow/fabric.ts';
import { Finish } from '../lab/art/grow/finish.ts';
import { windowGlass } from '../lab/art/grow/glass.ts';
import { growRain, type Skin } from '../lab/art/grow/surfaces.ts';
import { SKY } from '../lab/art/grow/light.ts';
import { FarCity } from '../render/far-city.ts';
import { CityLight, mileUniforms } from '../render/mile-light.ts';
import { growSignage } from '../render/signage.ts';
import { allowed, neighbors, taken } from './around.ts';
import type { Landmark } from './catalog.ts';
import type { About } from './file.ts';
import { LANDMARKS } from './landmarks.ts';
import { clear, field, FIELD, pictures, shared, solid, VOLUMES, type Field } from './material.ts';
import { opened, type List } from './pack.ts';
import { bring, type Person } from './people.ts';
import { FILES, STUFF, type Surface } from './surfaces.ts';
import { Ground } from './walk.ts';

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

const vec = (v: readonly number[]): Vector3 => new Vector3(v[0], v[1], v[2]);

/** A landmark as it stands in the city: its file, its light, and what of it is shown from where the eye is. */
export class Standing {
  readonly group = new Group();
  readonly of: Landmark;
  readonly about: About;
  readonly lists: Record<string, List>;
  private readonly field: Field = field();
  private readonly sections: { mesh: Mesh; ball: Sphere; reach: number; name: string }[] = [];
  private readonly parts: { near: Mesh; far: Mesh | null; from: number; many: number; reach: number; end: number; at: Float32Array; size: number }[] = [];
  private readonly movers: { mesh: Mesh; path: Vector3[]; long: number; seconds: number; phase: number; turn: number }[] = [];
  private readonly textures: Data3DTexture[] = [];
  readonly uniforms: Record<string, IUniform>;
  private readonly last = new Vector3(1e9, 0, 0);

  constructor(of: Landmark, about: About, lists: Record<string, List>, windows: Record<string, IUniform>) {
    [this.of, this.about, this.lists] = [of, about, lists];
    const { uniforms } = this.field;
    this.uniforms = uniforms;
    const home = new Vector3(of.at[0], 0, of.at[1]);
    this.group.position.copy(home);
    about.volumes.slice(0, VOLUMES).forEach(({ lo, cell, n }, i) => {
      for (const k of ['a', 'b']) {
        const t = new Data3DTexture(lists[`volume${i} ${k}`] as Uint16Array<ArrayBuffer>, n[0], n[1], n[2]);
        t.type = HalfFloatType;
        t.minFilter = t.magFilter = LinearFilter;
        t.wrapS = t.wrapT = t.wrapR = ClampToEdgeWrapping;
        t.needsUpdate = true;
        this.textures.push(t);
        uniforms[`light${k.toUpperCase()}${i}`].value = t;
      }
      const from = vec(lo).add(home);
      (uniforms.volumeLo.value as Vector4[])[i].set(from.x, from.y, from.z, cell[0]);
      (uniforms.volumeHi.value as Vector4[])[i].set(from.x + cell[0] * (n[0] - 1), from.y + cell[1] * (n[1] - 1), from.z + cell[2] * (n[2] - 1), 1);
      (uniforms.volumeMany.value as Vector4[])[i].set(n[0], n[1], n[2], i && of.rooms[i - 1].closed ? 1 : 0);
    });
    const [baked, copied] = [solid(uniforms, { baked: about.volumes.length > 0 }), solid(uniforms, { copied: true })];
    about.sections.forEach(({ name, reach, ball }, i) => {
      if (!(lists[`section${i} i`] as List).length) return;
      const mesh = new Mesh(shape(lists, `section${i}`), baked);
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.sections.push({ mesh, name, reach, ball: new Sphere(vec(ball).add(home), ball[3]) });
    });
    const rows = rowsOf(lists.where as Float32Array);
    const [row, tint] = [rows, lists.tint as Uint8Array];
    let from = 0;
    about.parts.forEach(({ reach, many, far, size, name }, i) => {
      const make = (g: BufferGeometry, count: number): Mesh => {
        const q = new InstancedBufferGeometry();
        q.index = g.index;
        for (const [k, a] of Object.entries(g.attributes)) q.setAttribute(k, a as BufferAttribute);
        for (let r = 0; r < 3; r++) q.setAttribute(`row${r}`, new InstancedBufferAttribute(new Float32Array(Math.max(1, count) * 4), 4).setUsage(DynamicDrawUsage));
        q.setAttribute('paint', new InstancedBufferAttribute(new Uint8Array(Math.max(1, count) * 4).fill(255), 4, true).setUsage(DynamicDrawUsage));
        q.instanceCount = 0;
        const mesh = new Mesh(q, copied);
        mesh.frustumCulled = false;
        this.group.add(mesh);
        return mesh;
      };
      const g = shape(lists, `part${i}`);
      const end = far === 'none' ? reach : size > 1.4 ? 1e9 : reach * 4;
      const at = new Float32Array(many * 4);
      for (let k = 0; k < many; k++) at.set([row[0][(from + k) * 4 + 3] + home.x, row[1][(from + k) * 4 + 3], row[2][(from + k) * 4 + 3] + home.z], k * 4);
      if (many) this.parts.push({ near: make(g, many), far: far === 'own' ? make(shape(lists, `part${i} far`), many) : null, from, many, reach: far === 'same' ? 1e9 : reach, end: far === 'same' ? 1e9 : end, at, size });
      for (const q of about.movers.filter((v) => v.part === name)) {
        const mesh = make(g, 1);
        (mesh.geometry as InstancedBufferGeometry).instanceCount = 1;
        const path = q.path.map(vec);
        this.movers.push({ mesh, path, long: path.slice(1).reduce((n, p, k) => n + p.distanceTo(path[k]), 0), seconds: q.seconds, phase: q.phase, turn: q.turn });
      }
      from += many;
    });
    [this.rows, this.tint] = [row, tint];
    if (lists['panes i']) {
      const mesh = new Mesh(shape(lists, 'panes'), clear(uniforms));
      mesh.frustumCulled = false;
      mesh.renderOrder = 5;
      this.group.add(mesh);
    }
    if (lists['windows index']) {
      const g = new BufferGeometry();
      for (const [k, n] of [['position', 3], ['normal', 3], ['cell', 4], ['room', 4], ['deep', 3], ['wall', 4]] as const) g.setAttribute(k, new BufferAttribute(lists[`windows ${k}`], n, k === 'wall'));
      g.setIndex(new BufferAttribute(new Uint32Array((lists['windows index'] as Int32Array).buffer), 1));
      const mesh = new Mesh(g, windowGlass(windows, true));
      mesh.frustumCulled = false;
      this.group.add(mesh);
    }
  }
  private readonly rows: Float32Array[];
  private readonly tint: Uint8Array;

  /** Shows what can be seen from `eye`, and moves what moves. */
  look(eye: Vector3, seen: Frustum | null, reach: number, seconds: number): void {
    for (const s of this.sections) s.mesh.visible = s.ball.center.distanceTo(eye) - s.ball.radius < s.reach * reach && (!seen || s.reach > 1e8 || seen.intersectsSphere(s.ball));
    if (this.last.distanceToSquared(eye) > 2.2) {
      this.last.copy(eye);
      for (const p of this.parts) {
        const [near, far] = [p.near.geometry as InstancedBufferGeometry, p.far?.geometry as InstancedBufferGeometry | undefined];
        let [a, b] = [0, 0];
        const [r, e] = [(p.reach * reach) ** 2, (p.end * reach) ** 2];
        for (let k = 0; k < p.many; k++) {
          const d = (p.at[k * 4] - eye.x) ** 2 + (p.at[k * 4 + 1] - eye.y) ** 2 + (p.at[k * 4 + 2] - eye.z) ** 2;
          if (d < r) this.put(near, a++, p.from + k);
          else if (far && d < e) this.put(far, b++, p.from + k);
        }
        for (const [g, n, mesh] of [[near, a, p.near], [far, b, p.far]] as const) {
          if (!g || !mesh) continue;
          g.instanceCount = n;
          mesh.visible = n > 0;
          for (const name of ['row0', 'row1', 'row2', 'paint']) (g.attributes[name] as InstancedBufferAttribute).needsUpdate = true;
        }
      }
    }
    for (const p of this.people) p.look(eye, seconds);
    const q = new Matrix4();
    for (const m of this.movers) {
      // There, a wait, and back.
      const t = ((((seconds / m.seconds + m.phase) % 1) + 1) % 1) * 2, k = t < 1 ? t : 2 - t, soft = Math.min(1, Math.max(0, (k - 0.08) / 0.84));
      let left = soft * soft * (3 - 2 * soft) * m.long;
      let i = 0;
      while (i < m.path.length - 2 && left > m.path[i].distanceTo(m.path[i + 1])) left -= m.path[i].distanceTo(m.path[++i - 1]);
      const at = m.path[i].clone().lerp(m.path[i + 1], Math.min(1, left / m.path[i].distanceTo(m.path[i + 1])));
      const e = q.makeRotationY((m.turn * Math.PI) / 180).setPosition(at).elements;
      for (let r = 0; r < 3; r++) { const a = m.mesh.geometry.attributes[`row${r}`] as InstancedBufferAttribute; a.setXYZW(0, e[r], e[4 + r], e[8 + r], e[12 + r]); a.needsUpdate = true; }
    }
  }
  private put(g: InstancedBufferGeometry, to: number, from: number): void {
    for (let r = 0; r < 3; r++) { const a = g.attributes[`row${r}`].array as Float32Array; for (let c = 0; c < 4; c++) a[to * 4 + c] = this.rows[r][from * 4 + c]; }
    const a = g.attributes.paint.array as Uint8Array;
    for (let c = 0; c < 4; c++) a[to * 4 + c] = this.tint[from * 4 + c];
  }
  again(): void { this.last.x = 1e9; }
  private people: Person[] = [];
  private asked = false;
  /** Lets its people in. They come after the building, one by one. */
  async fill(): Promise<void> {
    if (this.asked) return;
    this.asked = true;
    for (const p of this.about.people) {
      const who = await bring(p.who, this.uniforms, vec(p.at).add(this.group.position), p.turn, this.people.length).catch((e: unknown) => { console.warn(`Nobody came for ${p.who}`, e); return null; });
      if (!who) continue;
      this.people.push(who);
      this.group.parent?.add(who.group);
    }
  }
  private floor: Ground | null = null;
  /** What one can stand on and bump into. */
  get ground(): Ground { return (this.floor ??= new Ground(this.about, this.lists, this.of)); }
}

/** Copies as the three rows of their matrices. */
function rowsOf(where: Float32Array): Float32Array[] {
  const n = where.length / 12;
  return [0, 1, 2].map((r) => {
    const out = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) out[i * 4 + c] = where[i * 12 + c * 3 + r];
    return out;
  });
}
function shape(lists: Record<string, List>, name: string): BufferGeometry {
  const g = new BufferGeometry();
  const float = (l: List, k: number): Float32Array<ArrayBuffer> => { const out = new Float32Array(l.length); for (let i = 0; i < l.length; i++) out[i] = l[i] * k; return out; };
  g.setAttribute('position', new BufferAttribute(float(lists[`${name} p`], 1 / 2048), 3));
  g.setAttribute('uv', new BufferAttribute(float(lists[`${name} uv`], 1 / 1024), 2));
  g.setAttribute('norm', new BufferAttribute(lists[`${name} n`], 4, true));
  g.setAttribute('pen', new BufferAttribute(lists[`${name} pen`], 4, true));
  g.setAttribute('tint', new BufferAttribute(lists[`${name} tint`], 4, true));
  if (lists[`${name} e`]) {
    g.setAttribute('shine', new BufferAttribute(lists[`${name} e`], 1));
    g.setAttribute('way', new BufferAttribute(lists[`${name} w`], 4, true));
  }
  g.setIndex(new BufferAttribute(new Uint32Array((lists[`${name} i`] as Int32Array).buffer), 1));
  return g;
}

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
  async open(quality: Quality, step: (much: number) => void): Promise<void> {
    this.quality = quality;
    const { renderer, scene } = this;
    step(0);
    await Promise.all([this.surfaces(quality.surfaces, (k) => step(k * 0.5)), this.letters()]);
    shared.rain.value = growRain(renderer).texture;
    await rest();
    step(0.55);
    const houses = [...neighbors(), ...fillers()];
    const towers = [...TOWERS.map((t) => ({ ...t, h: allowed(t.x, t.z, t.h) })), ...houses.flatMap((h) => h.tower ?? [])];
    mileUniforms.mileOn.value = 1;
    this.city = growCity(renderer, towers.map((t) => ({ x: t.x, z: t.z, wide: t.w, deep: t.d, high: t.h, seed: t.seed, y: t.y ?? -3, plan: t.plan, bare: t.bare, detail: Math.max(Math.abs(t.x), Math.abs(t.z)) < HALF ? 1 : 0 })), true, { photos, houses, grows: true });
    this.city.level(quality.city);
    scene.add(this.city.object);
    for (const o of this.city.object.children) o.frustumCulled = false;
    await rest();
    step(0.75);
    this.signs = growSignage(renderer, mileSigns().filter((s) => !taken(s.at[0], s.at[2])));
    scene.add(this.signs.object);
    const spills = LANDMARKS.flatMap((l) => l.spills.map(([at, yaw, wide, high, color, much]) => ({ at: new Vector3(at[0] + l.at[0], at[1], at[2] + l.at[1]), yaw, wide, high, color: new Color(color).multiplyScalar(much), both: false })));
    // The rest of the city, as far as one can see it through the smog, as boxes with lit windows.
    const light = new CityLight(renderer, 4096), far = new FarCity(renderer), [ci, cj] = tileAt(0, 0);
    light.add(mile(), [...this.signs.lamps, ...spills], { shines: [] } as unknown as Area);
    const plans = [];
    for (let j = cj - 6; j <= cj + 6; j++) for (let i = ci - 6; i <= ci + 6; i++) {
      const id = landAt(i, j);
      if (id === 'sea' || id === 'mile') continue;
      const { plan } = tile(i, j)!;
      far.add(i, j, id, plan);
      plans.push(plan);
    }
    light.widen([mile(), ...plans]);
    light.update(new Vector3());
    scene.add(far.group);
    await rest();
    step(0.85);
    this.streets = await this.read({ ...LANDMARKS[0], id: 'streets', at: [0, 0] });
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
    const loader = new ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none', resizeWidth: side, resizeHeight: side, resizeQuality: 'high' });
    const both: [DataArrayTexture, DataArrayTexture] = [pictures(side, true), pictures(side, false)];
    for (const t of both) { t.source.dataReady = false; t.needsUpdate = true; this.renderer.initTexture(t); }
    let left = FILES.length;
    await Promise.all(FILES.map(async (file, layer) => {
      const pair = await Promise.all(['c', 'n'].map((k) => loader.loadAsync(`${DATA}surfaces/${file}-${k}.webp`)));
      left--;
      pair.forEach((image, k) => {
        const source = new Texture(image as unknown as HTMLImageElement);
        source.colorSpace = k ? '' : SRGBColorSpace;
        both[k].generateMipmaps = left === 0;
        this.renderer.copyTextureToTexture(source, both[k], null, new Vector3(0, 0, layer));
        source.dispose();
        image.close();
      });
      step(1 - left / FILES.length);
    }));
    [shared.surfColor.value, shared.surfNormal.value] = both;
  }
  private async letters(): Promise<void> {
    const image = await new ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).loadAsync(`${DATA}signs.webp`);
    const t = new Texture(image as unknown as HTMLImageElement);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 16;
    t.minFilter = LinearMipmapLinearFilter;
    t.needsUpdate = true;
    shared.signs.value = t;
  }
  private async read(l: Landmark, step: (much: number) => void = () => {}): Promise<Standing> {
    const answer = await fetch(`${DATA}${l.id}.ktx2`);
    if (!answer.ok) throw new Error(`${l.name} is missing`);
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
    const { about, lists } = await opened<About>(await new Blob(parts).arrayBuffer());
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
    for (const l of LANDMARKS) await this.load(l, () => {}).then(rest, () => {});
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
    const levels = [0, -0.12, ...l.rooms.filter(({ lo, hi }) => p.x > lo[0] - 6 && p.x < hi[0] + 6 && p.z > lo[2] - 6 && p.z < hi[2] + 6).flatMap((r) => r.floors)].filter((y) => y < p.y);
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
    for (const l of LANDMARKS) void this.standing.get(l.id)?.then((s) => s.look(eye, null, this.quality.reach, seconds), () => {});
    if (level > -100) this.reflect(level);
    for (const l of this.shown()) l.look(eye, l === now ? seen : null, this.quality.reach, seconds);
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
