import { likeOf } from '../../lab/art/grow/newyork/index.ts';
import { Box3, BufferAttribute, HalfFloatType, FloatType, DataTexture, DynamicDrawUsage, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute, Mesh, NearestFilter, RGBAFormat, Scene, Sphere, Vector3, WebGLRenderTarget, BufferGeometry, Color, Frustum, Matrix4, type IUniform, type PerspectiveCamera, type ShaderMaterial, type WebGLRenderer } from 'three';
import { roomPicture } from '../../lab/art/grow/glass.ts';
import { smallOf, thing } from '../things.ts';
import { wardrobe } from '../wardrobe.ts';
import { BLOCKS_AT, FACTS, kitPaint, propPaint, shellPaint, TV_AT } from './paint.ts';
import { KIT_PIECES, pieceOf } from './pieces.ts';
import { CLIPS, lampOf, lightOf, roomOf, type Clip, type Room } from './plan.ts';
import { tenants } from './tenants.ts';

/** Files from public/props that stand in rooms. The map that has towers loads them along with its own. */
export const ROOM_PROPS = ['clerk1', 'clerk2', 'chair', 'archive1', 'archive2', 'sorting', 'rack1', 'rack2', 'desk', 'frontdesk', 'bench', 'wallpics', 'mangashelf', 'keepshelf', 'records', 'fishtank', 'tv', 'stool', 'bottles', 'bowl', 'beerfridge', 'pendant', 'plant-low', 'plant-tall'];

/** How far rooms are real, in meters, by level. At 0 the glass draws all of them, as it does for the rest of the city. */
const REACH = [0, 24, 42] as const;
/** Triangles that a thing may have one meter away, by level. Twice as far off it gets a quarter of them. */
const DENSE = [0, 260_000, 700_000] as const;
/** More triangles than this in all rooms together, and each thing gets fewer. */
const MOST_TRIANGLES = [0, 700_000, 1_600_000] as const;
/** Rooms at once, and how long a frame may furnish, in milliseconds. */
const MOST = 384, SPARE = 1.5;
/** Smaller than this many meters for each meter away, nothing is drawn. */
const TINY = 0.006;
const STRIDE = 13;
/** People are what one looks at, so they keep this many times the triangles. */
const DEAR = 4;
/** Meters at which somebody at their window sees you outside. */
const NOTICED = 9;

/** One wall of windows, as the glass has it: corners, its cells, and what kind of rooms. */
interface Wall { id: number; a: Vector3; b: Vector3; c: Vector3; d: Vector3; n: Vector3; mid: Vector3; round: number; u: readonly [number, number]; v: readonly [number, number]; kind: number; seed: number; awake: number; deep: number; floor: number }
/** A room that stands: its row in the picture of facts, its window, and its things. */
interface Real { row: number; wall: Wall; i: number; j: number; room: Room; /** How far whoever is at the window has noticed you, 0 to 1. */ sees: number; window: Sphere; left: Vector3; right: Vector3; top: number; n: Vector3; far: number }
interface Wish { key: string; wall: Wall; i: number; j: number; from: number; to: number; box: readonly [number, number]; far: number }
interface Levels { names: string[]; cost: number[]; round: number }
interface Batch { shapes: BufferGeometry[]; meshes: Mesh<InstancedBufferGeometry, ShaderMaterial>[]; buffer: InstancedInterleavedBuffer; count: number }

/** Somebody at home, for those who listen. */
export interface Neighbor { id: string; head: Vector3; pane: Vector3; clip: Clip; own: number; noticed: boolean }

/** The rooms behind the windows near you, drawn for themselves into a picture that the glass then shows instead of its own drawing. */
export class Rooms {
  private readonly scene = new Scene();
  private readonly picture = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4, minFilter: NearestFilter, magFilter: NearestFilter });
  private readonly facts = new DataTexture(new Float32Array(FACTS * MOST * 4), FACTS, MOST, RGBAFormat, FloatType);
  private readonly factsAt: IUniform = { value: this.facts };
  /** Walls by the part of the city that they came with, each part with the box around it. */
  private readonly walls = new Set<{ all: Wall[]; box: Box3 }>();
  private many = 0;
  private readonly real = new Map<string, Real>();
  private readonly free = Array.from({ length: MOST }, (_, i) => MOST - 1 - i);
  private readonly batches = new Map<string, Batch>();
  private readonly levels = new Map<string, Levels>();
  private readonly paints = new Map<ShaderMaterial, ShaderMaterial>();
  private readonly shell: ShaderMaterial;
  private readonly kit: ShaderMaterial;
  private readonly city: Record<string, IUniform>;
  private wishes: Wish[] = [];
  private readonly last = new Vector3(1e9, 0, 0);
  private much = 1;
  /** Walls came in since somebody last looked around. */
  private fresh = false;
  private drawn = '';
  private dense = 0;
  private readonly from = new Vector3(1e9, 0, 0);
  private readonly seen = new Frustum();

  private readonly clock: IUniform = { value: 0 };
  private looked = 0;

  constructor(streets: Record<string, IUniform>) {
    const city = { ...streets, seconds: this.clock };
    this.city = city;
    this.shell = shellPaint(this.factsAt, city);
    this.kit = kitPaint(this.factsAt, city);
    this.scene.matrixWorldAutoUpdate = false;
  }

  /** Takes in walls of windows, as `Windows` in glass.ts packs them. It only notes where they are. What comes back forgets them again. */
  add(g: BufferGeometry): () => void {
    const all: Wall[] = [];
    const [p, n, cell, room, deep] = ['position', 'normal', 'cell', 'room', 'deep'].map((k) => g.getAttribute(k).array);
    for (let i = 0; i < p.length / 3; i += 4) {
      const kind = Math.round(room[i * 4 + 1]);
      // Machines have no rooms, and a hall is one large one that the glass draws well enough.
      if (kind === 2 || kind === 7) continue;
      const [a, b, c, d] = [0, 1, 2, 3].map((k) => new Vector3().fromArray(p, (i + k) * 3));
      const mid = a.clone().add(b).add(c).add(d).multiplyScalar(0.25);
      all.push({ id: this.many++, a, b, c, d, n: new Vector3().fromArray(n, i * 3), mid, round: Math.max(mid.distanceTo(a), mid.distanceTo(b), mid.distanceTo(c)), u: [cell[i * 4], cell[i * 4 + 4]], v: [cell[i * 4 + 1], cell[i * 4 + 13]], kind, seed: Math.trunc(room[i * 4]), awake: room[i * 4 + 2], deep: deep[i * 3], floor: cell[i * 4 + 3] });
    }
    const part = { all, box: new Box3().setFromArray(p) };
    this.walls.add(part);
    this.fresh = true;
    return () => {
      this.walls.delete(part);
      const ids = new Set(all.map((w) => w.id));
      for (const key of this.real.keys()) if (ids.has(Number(key.split(' ', 1)[0]))) this.leave(key);
      this.wishes = this.wishes.filter((w) => !ids.has(w.wall.id));
    };
  }

  /** 0 none, 1 the ones close by, 2 from further off. */
  level(much: number): void {
    if (much === this.much) return;
    this.much = much;
    this.drawn = '';
    this.last.x = 1e9;
    if (!much) for (const key of this.real.keys()) this.leave(key);
  }

  /** While something else is drawn, such as what a puddle mirrors, the glass draws its rooms by itself. */
  off(): void {
    roomPicture.roomsFar.value = 0;
  }

  private leave(key: string): void {
    this.free.push(this.real.get(key)!.row);
    this.real.delete(key);
  }

  /** Which rooms somebody at `eye` is close to. Everything is measured against the wall's own cells, so it costs nothing far away. */
  private around(eye: Vector3, reach: number): Wish[] {
    const out: Wish[] = [];
    for (const { all, box } of this.walls) if (box.distanceToPoint(eye) < reach) for (const w of all) {
      if (w.mid.distanceTo(eye) > reach + w.round) continue;
      const off = v1.copy(eye).sub(w.a).dot(w.n);
      if (off < 0.02 || off > reach) continue;
      const [u0, u1, y0, y1] = [w.u[0], w.u[1], w.v[0], w.v[1]];
      for (let j = Math.floor(y0 + 1e-3); j < y1 - 1e-3; j++) {
        const t = (Math.min(Math.max(j + 0.5, y0), y1) - y0) / (y1 - y0);
        const [l, r] = [new Vector3().lerpVectors(w.a, w.d, t), new Vector3().lerpVectors(w.b, w.c, t)];
        if (Math.abs(l.y - eye.y) > reach + w.floor) continue;
        const long = l.distanceTo(r);
        const bay = long / (u1 - u0);
        const me = v2.copy(r).sub(l).divideScalar(long).dot(v3.copy(eye).sub(l)) / bay + u0;
        const stop = Math.min(u1 - 1e-3, me + reach / bay);
        for (let i = Math.floor(Math.max(u0, me - reach / bay) + 1e-3); i < stop;) {
          const { first, span } = likeOf(w.kind) === 0 ? lampOf(0, i, j, w.seed, w.awake) : { first: i, span: 1 };
          const [from, to] = [Math.max(first, u0), Math.min(first + span, u1)];
          i = first + span;
          const [x, y] = [Math.min(Math.max(me, from), to), Math.min(Math.max(eye.y, l.y - w.floor / 2), l.y + w.floor / 2)];
          const far = v2.copy(l).lerp(r, (x - u0) / (u1 - u0)).setY(y).distanceTo(eye);
          // A firm that goes around a corner gets a wall there. On round towers every wall is too narrow for a room of its own.
          const whole = likeOf(w.kind) !== 0 || u1 - u0 < 3 || (to - from) * bay < 2.8;
          if (far < reach) out.push({ key: `${w.id} ${j} ${first}`, wall: w, i: first, j, from, to, box: whole ? [first, first + span] : [from, to], far });
        }
      }
    }
    return out;
  }

  /** Builds one room: where it is goes into the picture of facts, and what stands in it into a list. */
  private enter({ key, wall: w, i, j, from, to, box }: Wish): void {
    const row = this.free.pop()!;
    const at = (u: number, v: number): Vector3 => {
      const [s, t] = [(u - w.u[0]) / (w.u[1] - w.u[0]), (v - w.v[0]) / (w.v[1] - w.v[0])];
      return new Vector3().lerpVectors(w.a, w.d, t).lerp(new Vector3().lerpVectors(w.b, w.c, t), s);
    };
    const [o, end] = [at(box[0], j), at(box[1], j)];
    const bay = o.distanceTo(end) / (box[1] - box[0]);
    const room = roomOf(w.kind, i, j, w.seed, w.awake, bay, w.floor, w.deep, box[0], box[1], 0, this.clock.value as number);
    const x = end.clone().sub(o).normalize();
    const z = new Vector3(-w.n.x, 0, -w.n.z).normalize();
    const low = w.kind === 0 ? 0.55 : 0.25;
    const foot = o.clone();
    foot.y += low;
    const [lo, hi] = [at(from, Math.max(j, w.v[0])), at(to, Math.min(j + 1, w.v[1]))];
    const own = [room.own[0], room.own[1], room.own[2], room.floor];
    const f = this.facts.image.data as Float32Array;
    const put = (k: number, ...v: number[]): void => f.set(v, (row * FACTS + k) * 4);
    put(0, foot.x, foot.y, foot.z, room.wide);
    put(1, x.x, x.y, x.z, room.high);
    put(2, z.x, z.y, z.z, room.deep);
    put(3, w.n.x, w.n.y, w.n.z, w.n.dot(w.a));
    put(4, (from - box[0]) * bay, (to - box[0]) * bay, lo.y - foot.y, hi.y - foot.y);
    put(5, ...room.light, room.ceiling);
    put(6, ...own);
    put(7, ...room.bulb, room.blocks.length);
    put(8, ...room.walls, 0);
    put(9, ...room.floorTint, 0);
    put(TV_AT, ...(room.tv ?? [0, 0, 0, 0]));
    room.blocks.forEach((b, k) => {
      put(BLOCKS_AT + k * 2, ...b.mid, 0);
      put(BLOCKS_AT + 1 + k * 2, ...b.half, 0);
    });
    this.facts.needsUpdate = true;
    const [left, right] = [at(from, j + 0.5), at(to, j + 0.5)];
    const middle = left.clone().lerp(right, 0.5);
    this.real.set(key, { row, wall: w, i, j, sees: 0, room, window: new Sphere(middle, Math.hypot(left.distanceTo(right), w.floor) / 2), left, right, top: w.floor / 2, n: w.n, far: 0 });
  }

  /** Somebody may have switched it on or off. */
  private lamp({ row, room, wall, i, j }: Real, seconds: number): void {
    const { lamp, tone: warm, own } = lampOf(wall.kind, i, j, wall.seed, wall.awake, seconds);
    if (lamp === room.lamp) return;
    room.lamp = lamp;
    room.light = lightOf(lamp, warm, own);
    (this.facts.image.data as Float32Array).set(room.light, (row * FACTS + 5) * 4);
    this.facts.needsUpdate = true;
  }

  /** Who is home within `reach` meters of `eye` and behind a window on this side: the glass in front of them, and what they are doing. */
  neighbors(eye: Vector3, reach: number): Neighbor[] {
    const out: Neighbor[] = [];
    for (const [key, r] of this.real) {
      if (!r.room.tenants.length || v1.copy(eye).sub(r.left).dot(r.n) < 0.1 || this.away(r, eye) > reach) continue;
      const f = this.facts.image.data as Float32Array;
      const at = (k: number, n: number): number => f[(r.row * FACTS + k) * 4 + n];
      r.room.tenants.forEach((t, n) => {
        const high = t.clip === 'naps' ? 0.8 : t.clip === 'kneel' ? 1.05 : ['window', 'paces', 'cook', 'dance', 'present'].includes(t.clip) ? 1.75 : 1.4;
        const head = new Vector3(at(0, 0) + at(1, 0) * t.at[0] + at(2, 0) * t.at[2], at(0, 1) + t.at[1] + high, at(0, 2) + at(1, 2) * t.at[0] + at(2, 2) * t.at[2]);
        // Where the line to their head goes through the glass.
        const [near, deep] = [v2.copy(eye).sub(r.left).dot(r.n), -v3.copy(head).sub(r.left).dot(r.n)];
        const pane = new Vector3().copy(eye).lerp(head, near / Math.max(near + deep, 0.01));
        const long = v2.copy(r.right).sub(r.left);
        const u = v3.copy(pane).sub(r.left).dot(long) / long.lengthSq();
        if (u > 0 && u < 1 && Math.abs(pane.y - r.left.y) < r.top) out.push({ id: `${key} ${n}`, head, pane: pane.addScaledVector(r.n, 0.25), clip: t.clip, own: Math.floor(t.from * 97), noticed: t.clip === 'window' && r.sees > 0.5 });
      });
    }
    return out;
  }

  /** How far the nearest place of its window is. */
  private away(r: Real, eye: Vector3): number {
    const long = v2.copy(r.right).sub(r.left);
    const t = Math.min(1, Math.max(0, v3.copy(eye).sub(r.left).dot(long) / long.lengthSq()));
    v2.multiplyScalar(t).add(r.left);
    return Math.hypot(v2.x - eye.x, v2.z - eye.z, Math.max(0, Math.abs(eye.y - v2.y) - r.top));
  }

  private batch(name: string): Batch {
    let b = this.batches.get(name);
    if (b) return b;
    const someone = /^tenant(\d)-(\d)$/.exec(name);
    const body = someone && tenants(this.factsAt, this.city)[Number(someone[1])];
    const parts: { shape: BufferGeometry; paint: ShaderMaterial }[] = body ? [{ shape: body.shapes[Number(someone[2])], paint: body.paint }] : name === 'shell' ? [{ shape: shellShape(), paint: this.shell }] : name in KIT_PIECES ? [{ shape: pieceOf(name), paint: this.kit }]
      : shapesOf(name).filter((p) => 'map' in p.material.uniforms).map(({ shape, material }) => {
        let paint = this.paints.get(material);
        if (!paint) this.paints.set(material, (paint = propPaint(this.factsAt, this.city, material)));
        return { shape, paint };
      });
    b = { shapes: parts.map((p) => p.shape), meshes: parts.map((p) => new Mesh<InstancedBufferGeometry, ShaderMaterial>(new InstancedBufferGeometry(), p.paint)), buffer: null!, count: 0 };
    for (const m of b.meshes) {
      m.frustumCulled = false;
      this.scene.add(m);
    }
    this.space(b, 32);
    this.batches.set(name, b);
    return b;
  }

  /** Makes space for that many copies and keeps what is there. */
  private space(b: Batch, many: number): void {
    const old = b.buffer as InstancedInterleavedBuffer | null;
    b.buffer = new InstancedInterleavedBuffer(new Float32Array(many * STRIDE), STRIDE, 1);
    if (old) b.buffer.array.set(old.array);
    b.buffer.setUsage(DynamicDrawUsage);
    b.meshes.forEach((m, k) => {
      const g = new InstancedBufferGeometry();
      for (const [name, a] of Object.entries(b.shapes[k].attributes)) g.setAttribute(name, a);
      g.setIndex(b.shapes[k].index);
      g.setAttribute('iAt', new InterleavedBufferAttribute(b.buffer, 4, 0));
      g.setAttribute('iSize', new InterleavedBufferAttribute(b.buffer, 4, 4));
      g.setAttribute('iPaint', new InterleavedBufferAttribute(b.buffer, 4, 8));
      g.setAttribute('iRoom', new InterleavedBufferAttribute(b.buffer, 1, 12));
      if (old) m.geometry.dispose();
      m.geometry = g;
    });
  }

  /** What a thing looks like from nearby to far off: names with their triangles, and how large it is around its foot. */
  private levelsOf(what: string): Levels {
    let l = this.levels.get(what);
    if (l) return l;
    const names = what in KIT_PIECES ? [what] : ['', '-far', '-tiny', '-small'].map((end) => what + end);
    const shapes = names.map((n) => (n in KIT_PIECES ? [pieceOf(n)] : shapesOf(n).map((p) => p.shape)));
    let round = 0;
    for (const g of shapes[0]) {
      g.computeBoundingSphere();
      round = Math.max(round, g.boundingSphere!.center.length() + g.boundingSphere!.radius);
    }
    this.levels.set(what, (l = { names, cost: shapes.map((list) => list.reduce((n, g) => n + g.index!.count / 3, 0)), round }));
    return l;
  }

  private copy(name: string, ...v: number[]): void {
    const b = this.batch(name);
    if (b.meshes.length === 0) return;
    if ((b.count + 1) * STRIDE > b.buffer.array.length) this.space(b, b.count * 2);
    (b.buffer.array as Float32Array).set(v, b.count++ * STRIDE);
  }

  /** Gets every thing and its shaders ready, so that the first window you fly up to doesn't hold up the game. Gives what there is to draw. */
  warm(renderer: WebGLRenderer, camera: PerspectiveCamera): Scene[] {
    if (!this.walls.size) return [];
    this.batch('shell');
    for (const what of [...Object.keys(KIT_PIECES), ...ROOM_PROPS]) for (const name of this.levelsOf(what).names) this.batch(name);
    for (const [n, { shapes }] of tenants(this.factsAt, this.city).entries()) for (const k of shapes.keys()) this.batch(`tenant${n}-${k}`);
    for (const b of this.batches.values()) for (const m of b.meshes) m.visible = true;
    renderer.setRenderTarget(this.picture);
    renderer.compile(this.scene, camera);
    this.drawn = '';
    return [this.scene];
  }

  /** Lists everything in a room that can be seen through its window, each with as many edges as its distance deserves. */
  private show({ row, room, sees }: Real, eye: Vector3): void {
    this.copy('shell', 0, 0, 0, 0, 1, 1, 1, 0, 1, 1, 1, -1, row);
    const f = this.facts.image.data as Float32Array;
    const at = (k: number, i: number): number => f[(row * FACTS + k) * 4 + i];
    const [dx, dy, dz] = [eye.x - at(0, 0), eye.y - at(0, 1), eye.z - at(0, 2)];
    const [ex, ez] = [dx * at(1, 0) + dz * at(1, 2), Math.min(dx * at(2, 0) + dz * at(2, 2), -0.05)];
    const all = tenants(this.factsAt, this.city);
    for (const t of room.tenants) {
      const { cost } = all[t.who] ?? { cost: [] };
      if (!cost.length) break;
      const far = Math.max(0.5, Math.hypot(t.at[0] - ex, t.at[1] + 1 - dy, t.at[2] - ez));
      const k = cost.findIndex((c) => c <= (this.dense * DEAR) / (far * far));
      tone.setHex(t.coat);
      this.copy(`tenant${t.who}-${k < 0 ? cost.length - 1 : k}`, ...t.at, (t.turn * Math.PI) / 180, CLIPS.indexOf(t.clip), t.from, CLIPS.indexOf('waves'), t.clip === 'window' ? sees : 0, tone.r, tone.g, tone.b, -1, row);
    }
    for (const p of room.pieces) {
      const { names, cost, round } = this.levelsOf(p.what);
      const r = round * Math.max(...p.size);
      const far = Math.max(0.5, Math.hypot(p.at[0] - ex, p.at[1] - dy, p.at[2] - ez) - r * 0.5);
      if (r < far * TINY) continue;
      // Where the line of sight to it goes through the window.
      const t = -ez / (Math.max(p.at[2], 0) - ez);
      const [x, y] = [ex + (p.at[0] - ex) * t, dy + (p.at[1] - dy) * t];
      if (x < at(4, 0) - r || x > at(4, 1) + r || y < at(4, 2) - r || y > at(4, 3) + r) continue;
      const may = this.dense / (far * far);
      const k = cost.findIndex((c) => c <= may);
      tone.setHex(p.tint);
      if (k === 0) wardrobe.ask(names[0], far - r);
      this.copy(names[k < 0 ? names.length - 1 : k], ...p.at, (p.turn * Math.PI) / 180, ...p.size, (p.at[0] * 7.3 + p.at[2] * 3.1) % 1, tone.r, tone.g, tone.b, p.box, row);
    }
  }

  /** Furnishes what came near, a little every frame, and draws all rooms in view. Call it right before the city itself is drawn, at the same size. */
  draw(renderer: WebGLRenderer, camera: PerspectiveCamera, width: number, height: number, seconds: number): void {
    const passed = Math.min(0.1, Math.max(0, seconds - (this.clock.value as number)));
    this.clock.value = seconds;
    roomPicture.roomsFar.value = 0;
    if (!this.much || !this.walls.size) return;
    const eye = camera.position;
    let reach: number = REACH[this.much];
    const moved = this.last.distanceToSquared(eye);
    if (moved > 4 || this.fresh) {
      this.fresh = false;
      // Whoever arrives from far away sees everything in place.
      const jumped = moved > 1600;
      this.last.copy(eye);
      for (const [key, r] of this.real) if (this.away(r, eye) > reach + 6) this.leave(key);
      this.wishes = this.around(eye, reach + 2.5).filter((w) => !this.real.has(w.key)).toSorted((a, b) => b.far - a.far);
      if (jumped) while (this.wishes.length && this.free.length) this.enter(this.wishes.pop()!);
    }
    const until = performance.now() + SPARE;
    while (this.wishes.length && this.free.length && performance.now() < until) this.enter(this.wishes.pop()!);
    // The picture ends where the nearest unfurnished room begins.
    if (this.wishes.length) reach = Math.min(reach, this.wishes.at(-1)!.far - 1);
    if (reach < 2 || !this.real.size) return;
    this.seen.setFromProjectionMatrix(m1.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const list: Real[] = [];
    let now = '';
    for (const r of this.real.values()) {
      if (v1.copy(eye).sub(r.left).dot(r.n) < 0 || !this.seen.intersectsSphere(r.window) || this.away(r, eye) > reach) continue;
      list.push(r);
      now += `${r.row},`;
    }
    if (!list.length) return;
    for (const r of list) {
      if (!r.room.tenants.some((t) => t.clip === 'window')) continue;
      const want = this.away(r, eye) < NOTICED ? 1 : 0;
      if (r.sees === want) continue;
      r.sees = want ? Math.min(1, r.sees + passed * 1.6) : Math.max(0, r.sees - passed * 0.9);
      this.drawn = '';
    }
    if (Math.abs(seconds - this.looked) > 0.5) {
      this.looked = seconds;
      for (const r of this.real.values()) this.lamp(r, seconds);
    }
    if (now !== this.drawn || this.from.distanceToSquared(eye) > 0.25) {
      this.drawn = now;
      this.from.copy(eye);
      this.dense = DENSE[this.much];
      for (let round = 0; round < 3; round++) {
        for (const b of this.batches.values()) b.count = 0;
        for (const r of list) this.show(r, eye);
        const { triangles } = this.sums;
        if (triangles < MOST_TRIANGLES[this.much]) break;
        this.dense *= 0.8 * (MOST_TRIANGLES[this.much] / triangles);
      }
      for (const b of this.batches.values()) {
        for (const m of b.meshes) {
          m.geometry.instanceCount = b.count;
          m.visible = b.count > 0;
        }
        b.buffer.clearUpdateRanges();
        b.buffer.addUpdateRange(0, b.count * STRIDE);
        b.buffer.needsUpdate = b.count > 0;
      }
    }
    if (this.picture.width !== width || this.picture.height !== height) this.picture.setSize(width, height);
    const [target, alpha] = [renderer.getRenderTarget(), renderer.getClearAlpha()];
    renderer.getClearColor(tone);
    renderer.setRenderTarget(this.picture);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(this.scene, camera);
    renderer.setRenderTarget(target);
    renderer.setClearColor(tone, alpha);
    roomPicture.rooms.value = this.picture.texture;
    roomPicture.roomsFar.value = reach;
  }

  /** What is drawn, for the record. */
  get sums(): { rooms: number; real: number; calls: number; triangles: number } {
    let [calls, triangles] = [0, 0];
    for (const b of this.batches.values()) if (b.count) for (const s of b.shapes) [calls, triangles] = [calls + 1, triangles + (b.count * s.index!.count) / 3];
    return { rooms: this.batches.get('shell')?.count ?? 0, real: this.real.size, calls, triangles };
  }
}
const [v1, v2, v3, m1, tone] = [new Vector3(), new Vector3(), new Vector3(), new Matrix4(), new Color()];

const shapesOf = (name: string): ReturnType<typeof thing> => (name.endsWith('-small') ? smallOf(name.slice(0, -6)) : thing(name));

/** A box seen from inside, one meter each way, without the side where the window is. A strip over the window hides what is above the ceiling. */
function shellShape(): BufferGeometry {
  const g = new BufferGeometry();
  const sides: [number[][], number[]][] = [
    [[[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [0, 1, 0]], [[[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]], [0, -1, 0]], [[[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [0, 0, -1]],
    [[[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], [1, 0, 0]], [[[1, 0, 0], [1, 0, 1], [1, 1, 1], [1, 1, 0]], [-1, 0, 0]], [[[0, 1, 0.02], [1, 1, 0.02], [1, 1.2, 0.02], [0, 1.2, 0.02]], [0, 0, -1]],
    [[[0, 0, 0.005], [1, 0, 0.005], [1, -0.25, 0.005], [0, -0.25, 0.005]], [0, 0, -1]],
  ];
  g.setAttribute('position', new BufferAttribute(new Float32Array(sides.flatMap(([c]) => c.flat())), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(sides.flatMap(([, n]) => [n, n, n, n].flat())), 3));
  g.setIndex(sides.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map((k) => i * 4 + k)));
  return g;
}
