import { Color, CubeCamera, Group, HalfFloatType, LinearMipmapLinearFilter, Matrix4, Sphere, Vector2, Vector3, Vector4, WebGLCubeRenderTarget, type BufferGeometry, type DataArrayTexture, type Frustum, type IUniform, type Object3D, type Scene, type Texture, type WebGLRenderer } from 'three';
import { LOTS, OUTER, type Lot, type Rect } from '../content/mile/index.ts';
import type { Landmark } from '../landmarks/catalog.ts';
import { fetchSigns, fetchSurfaces, readLandmark } from '../landmarks/fetch.ts';
import { DISTRICT_LANDMARKS, FLAT, LANDMARKS } from '../landmarks/landmarks.ts';
import { shared } from '../landmarks/material.ts';
import { airIn } from '../landmarks/readings.ts';
import { Standing } from '../landmarks/standing.ts';
import { layers } from '../landmarks/surfaces.ts';
import WORN from '../landmarks/worn.json' with { type: 'json' };
import { growRain } from '../lab/art/grow/surfaces.ts';
import { takeAround } from './faces.ts';
import { arriving } from './files.ts';
import type { Shining } from './mile-light.ts';

/** In the game, doors that open stand where the towers have revolving ones: src/content/mile/ways-in.ts. */
/** By the setting for landmarks: how far off small parts are shown, how large the pictures are that a room mirrors, and how far off people stand in it. */
export const LEVELS = [{ reach: 0.5, room: 0, people: 0 }, { reach: 1, room: 256, people: 90 }, { reach: 1.7, room: 512, people: 200 }] as const;

/** From so far off the smog lets nothing of a landmark through. */
const SMOG = 3400;
/** One outside of the square mile is fetched when you come this close, and stays. */
const SOON = 3000;

const standing = (lots: readonly Lot[] = LOTS): Landmark[] => lots.map(({ id }) => [...LANDMARKS, ...DISTRICT_LANDMARKS].find((l) => l.id === id)!);
/** What the crossing opens with: the sixteen towers, and the flat of the opening. */
const inner = (): Landmark[] => [...standing(), FLAT];
const within = ([x0, z0, x1, z1]: Rect): Lot[] => OUTER.filter(({ at: [x, z] }) => x > x0 && x < x1 && z > z0 && z < z1);

/** Light that falls out of the landmarks' doors onto the street, in the square mile or on a tile of the city. */
export const spills = (tile?: Rect): Shining[] => standing(tile && within(tile)).flatMap((l) => l.spills.map(([at, yaw, wide, high, color, much]) => ({ at: new Vector3(at[0] + l.at[0], at[1], at[2] + l.at[1]), yaw, wide, high, color: new Color(color).multiplyScalar(much), both: false })));

type Files = Awaited<ReturnType<typeof readLandmark>>[];
let coming: Promise<Files> | undefined;
/** Fetches the landmarks that stand in the city, once. */
export function loadLots(renderer: WebGLRenderer, side: number): Promise<Files> {
  return (coming ??= (async () => {
    Object.assign(layers, { files: WORN, packed: true });
    const data = new URL('landmarks/', document.baseURI).href;
    const [files, [color, normal], signs] = await Promise.all([
      Promise.all(inner().map(({ id }) => arriving.of(readLandmark(id, data), 3.3))),
      arriving.of(fetchSurfaces(renderer, data, side), 5),
      arriving.of(fetchSigns(data), 0.3),
    ]);
    Object.assign(shared.surfColor, { value: color satisfies DataArrayTexture });
    Object.assign(shared.surfNormal, { value: normal satisfies DataArrayTexture });
    shared.signs.value = signs;
    shared.rain.value = growRain(renderer).texture;
    return files;
  })());
}

interface Tower { of: Landmark; it: Standing; ball: Sphere; own: Record<string, IUniform>; now: number; taken: { room: number; camera: CubeCamera; side: number } | null }

/** The landmarks on their blocks in the game's city. What they are made of and their light come from the viewer, docs/LANDMARKS.md. */
export class Lots {
  readonly group = new Group();
  private readonly towers: Tower[];
  private readonly around: { around: IUniform<Texture | null>; aroundAt: IUniform<Vector4> };
  private readonly later = standing(OUTER);
  private next: Promise<void> | null = null;

  /** `around` and `aroundAt` are the picture of the city that windows mirror. */
  constructor(files: Files, around: { around: IUniform<Texture | null>; aroundAt: IUniform<Vector4> }) {
    this.around = around;
    this.towers = inner().map((of, i) => this.put(of, files[i]));
  }

  private put(of: Landmark, { about, lists }: Files[number]): Tower {
    const { around } = this;
    const own = { ...around, room: { value: null }, roomLo: { value: new Vector3() }, roomHi: { value: new Vector3() }, roomAt: { value: new Vector4() } };
    const it = new Standing(of, about, lists, { ...shared, ...own, city: around.around, cityAt: around.aroundAt, reach: { value: 150 } }, own, /^drum$/);
    this.group.add(it.group);
    it.group.updateMatrixWorld(true);
    const r = Math.hypot(of.half[0], of.half[1], of.high / 2);
    return { of, it, own, now: -1, taken: null, ball: new Sphere(new Vector3(of.at[0], of.high / 2, of.at[1]), r) };
  }

  /** Brings the landmarks of the districts, one at a time and the nearest first. Resolves when those within `reach` stand there. */
  async come(eye: Vector3, reach = SOON): Promise<void> {
    for (;;) {
      if (this.next) { await this.next; continue; }
      const away = ({ at }: Landmark): number => Math.hypot(at[0] - eye.x, at[1] - eye.z);
      const of = this.later.toSorted((a, b) => away(a) - away(b))[0];
      if (!of || away(of) > reach) return;
      this.later.splice(this.later.indexOf(of), 1);
      this.next = readLandmark(of.id, new URL('landmarks/', document.baseURI).href).then((file) => { this.towers.push(this.put(of, file)); }, (e: unknown) => console.warn(`${of.name} did not come`, e));
      await this.next;
      this.next = null;
    }
  }

  /** What a thing that stands at a landmark needs to know of the light there. */
  home(id: string): Record<string, IUniform> | undefined { return this.towers.find((t) => t.of.id === id)?.it.uniforms; }
  /** How much light there is at a place in the flat, for whoever stands in it: see `lend` in light.ts. */
  get flatAir(): ReturnType<typeof airIn> { const { about, lists } = this.towers.find((t) => t.of === FLAT)!.it; return airIn(about, lists, FLAT.at); }

  /** What throws shadows by day. */
  get shapes(): BufferGeometry[] { return this.towers.flatMap((t) => t.it.shapes()); }

  /** The room of a landmark that `eye` is in. */
  private inside(t: Tower, eye: Vector3, more = 0): number {
    const [x, z] = [eye.x - t.of.at[0], eye.z - t.of.at[1]];
    return t.of.rooms.findIndex(({ lo, hi }) => x > lo[0] - more && x < hi[0] + more && eye.y > lo[1] - 0.3 && eye.y < hi[1] + more && z > lo[2] - more && z < hi[2] + more);
  }

  /** The polished floor under `eye`, if it's in a room that has one. */
  floor(eye: Vector3): number | null {
    for (const t of this.towers) {
      const under = (t.of.rooms[this.inside(t, eye, 1)]?.floors ?? []).filter((y) => y < eye.y);
      if (under.length) return Math.max(...under);
    }
    return null;
  }

  /** Whether `eye` is under a roof here, in lamplight. */
  lit(eye: Vector3): boolean {
    return this.towers.some((t) => t.of.rooms[this.inside(t, eye)]?.closed);
  }

  /** What is seen from `eye`. `wet` is how high the ground lies that mirrors. */
  look(eye: Vector3, seen: Frustum | null, wet: number, level: number, seconds: number): void {
    shared.seconds.value = seconds;
    if (!this.next && this.later.length) void this.come(eye);
    for (const t of this.towers) {
      const { center: c, radius: r } = t.ball;
      const far = c.distanceTo(eye) - r;
      const low = new Sphere(new Vector3(c.x, 2 * wet - c.y, c.z), r);
      t.it.group.visible = far < SMOG && (!seen || seen.intersectsSphere(t.ball) || seen.intersectsSphere(low));
      if (far < LEVELS[level].people) void t.it.fill();
      t.it.look(eye, seen, LEVELS[level].reach, seconds, wet);
    }
  }

  /** The light has changed, so rooms are pictured again. */
  forget(): void {
    for (const t of this.towers) t.now = -1;
  }

  /** Walks with the eye from room to room, and takes the picture that a room's walls and windows mirror, one side in each frame. */
  enter(renderer: WebGLRenderer, scene: Scene, keep: readonly Object3D[], eye: Vector3, level: number, seconds: number): void {
    const side = LEVELS[level].room;
    if (!side) return;
    for (const t of this.towers) {
      const room = this.inside(t, eye);
      if (!t.taken && room >= 0 && room !== t.now) {
        const camera = new CubeCamera(0.1, 1500, new WebGLCubeRenderTarget(side, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter }));
        const from = t.of.rooms[room].eye;
        camera.position.set(from[0] + t.of.at[0], from[1], from[2] + t.of.at[1]);
        t.taken = { room, camera, side: 0 };
        t.now = room;
      }
      if (!t.taken) continue;
      const { camera } = t.taken;
      const hidden = scene.children.filter((o) => o.visible && !keep.includes(o));
      for (const o of hidden) o.visible = false;
      t.it.group.visible = true;
      t.it.look(camera.position, null, 1, seconds);
      takeAround(renderer, scene, camera, t.taken.side++);
      t.it.again();
      for (const o of hidden) o.visible = true;
      if (t.taken.side < 6) continue;
      const { lo, hi } = t.of.rooms[t.taken.room];
      const [x, z] = t.of.at;
      (t.own.room.value as Texture | null)?.renderTarget?.dispose();
      t.own.room.value = camera.renderTarget.texture;
      (t.own.roomLo.value as Vector3).set(lo[0] + x, lo[1], lo[2] + z);
      (t.own.roomHi.value as Vector3).set(hi[0] + x, hi[1], hi[2] + z);
      (t.own.roomAt.value as Vector4).set(camera.position.x, camera.position.y, camera.position.z, 1);
      t.taken = null;
    }
  }

  /** While the picture under the ground is taken, nothing may mirror it. */
  dry(): void {
    shared.mirror.value = null;
    shared.mirrorY.value = -1e9;
  }
  soak(picture: Texture | null, way: Matrix4, level: number, wide: number, high: number): void {
    shared.mirror.value = picture;
    shared.mirrorY.value = level;
    (shared.toMirror.value as Matrix4).copy(way);
    (shared.pixels.value as Vector2).set(wide, high);
  }
}
