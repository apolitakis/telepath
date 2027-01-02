import { Box3, BufferAttribute, DynamicDrawUsage, type BufferGeometry, Group, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute, Mesh, Sphere, Vector3, type Frustum, type ShaderMaterial } from 'three';
import { Kit } from './kit.ts';

/** A light on a front: where it is, and how much of each color it sends out. */
export interface Glow {
  at: [x: number, y: number, z: number];
  /** Linear, times its area in square meters. */
  color: [r: number, g: number, b: number];
  /** Where its sign stands in the order in which they wake, see src/render/waking.ts. */
  own?: number;
}
export const MOST_GLOWS = 160;

/** A part of a front that stands there thousands of times. `draw` makes it in meters with its lower left corner at 0 and z pointing out. */
export interface Part {
  draw(kit: Kit, near: boolean): void;
  /** Seen only from nearby, for things too small to matter further off. */
  small?: boolean;
  /** Seen from behind too, as the wall around a roof is by whoever stands on it. */
  both?: boolean;
}

/** What one copy carries: corner, right, up, cell with seed and part awake, paint and kind of room, its four strongest lights, the bay and floor in meters, and how deep it is. */
const STRIDE = 24;
const GROUP = 6;
const NONE: number[] = [-1, -1, -1, -1];
/** Light too weak to show. */
const LEAST = 0.004;
const linear = (c: number): number => ((c & 255) / 255) ** 2.2;

interface Batch { part: string; from: number; many: number; mid: Vector3; round: number; way: Vector3; rows: number[]; near: readonly number[] }
/** All copies on one house or tower, as rows by part, and a ball around them. */
export interface CellSet { batches: readonly Batch[]; rows: ReadonlyMap<string, Float32Array>; mid: Vector3; round: number }

/** A wall to hang parts on: its lower left corner, one bay to the right and one floor up. */
export interface Wall { o: Vector3; x: Vector3; y: Vector3; seed: number; awake: number; kind: number; u: number;
  /** Where the top of a leaning wall is, and how many floors it takes to get there. */
  top?: { o: Vector3; x: Vector3; floors: number } }

/**
 * Fronts built from copied parts. Near you each one is drawn with every edge it has, further off with its outline only, and beyond that not at all:
 * the glass behind it paints posts and floors by itself.
 */
export class Cells {
  private readonly open = new Map<string, Batch>();
  private readonly batches: Batch[] = [];
  private readonly glows: readonly Glow[];
  constructor(glows: readonly Glow[]) {
    this.glows = glows.slice(0, MOST_GLOWS);
  }

  /** Bays that somebody else builds: the wall's own number, then bay and floor. */
  skip: ((i: number, j: number) => boolean) | null = null;

  /** Hangs a part at bay i, floor j of a wall, moved by dx and dy in bays and floors. `bay` and `floor` are the sizes it was drawn for. */
  hang(part: string, wall: Wall, i: number, j: number, size: [bay: number, floor: number], tint: number, dx = 0, dy = 0): void {
    if (this.skip?.(i, j)) return;
    let { o, x, y } = wall;
    if (wall.top) {
      const t = (j + dy) / wall.top.floors;
      y = wall.top.o.clone().sub(o).addScaledVector(wall.top.x.clone().sub(x), i + dx).divideScalar(wall.top.floors);
      [o, x] = [o.clone().lerp(wall.top.o, t), x.clone().lerp(wall.top.x, t)];
      o.addScaledVector(x, i + dx);
    } else o = o.clone().addScaledVector(x, i + dx).addScaledVector(y, j + dy);
    this.add(part, o, x.clone().divideScalar(size[0]), y.clone().divideScalar(size[1]), [wall.u + i, j, wall.seed, wall.awake], tint, wall.kind, [x.length(), y.length()]);
  }

  add(part: string, o: Vector3, x: Vector3, y: Vector3, cell: [number, number, number, number], tint: number, kind: number, size: [bay: number, floor: number], depth = 1, around = false): void {
    const way = x.clone().cross(y).normalize();
    // Seen from every side, so it has no back.
    if (around) way.set(0, 0, 0);
    const key = `${part} ${Math.round(way.x * 50)} ${Math.round(way.z * 50)} ${Math.round(o.dot(way) / 2)} ${Math.floor(cell[0] / GROUP)} ${Math.floor(cell[1] / GROUP)} ${cell[2]} ${around ? Math.round(o.x * 10) * 100003 + Math.round(o.z * 10) : 0}`;
    let batch = this.open.get(key);
    if (!batch) {
      this.open.set(key, (batch = { part, from: 0, many: 0, mid: o.clone(), round: 0, way, rows: [], near: this.around(o) }));
      this.batches.push(batch);
    }
    batch.rows.push(o.x, o.y, o.z, x.x, x.y, x.z, y.x, y.y, y.z, cell[0], cell[1], cell[2], cell[3], linear(tint >> 16), linear(tint >> 8), linear(tint), kind, ...this.strongest(batch.near, o, way), size[0], size[1], depth);
    batch.many++;
    batch.round = Math.max(batch.round, batch.mid.distanceTo(o) + 3);
  }

  /** The lights that may matter to a batch that starts at o. */
  private around(o: Vector3): number[] {
    return this.glows.flatMap((g, i) => {
      const off = Math.max(0, Math.hypot(g.at[0] - o.x, g.at[1] - o.y, g.at[2] - o.z) - 30);
      return off < 60 && Math.max(...g.color) / (off * off + 4) > LEAST ? [i] : [];
    });
  }

  /** The four that matter most at one place, as places in the list, or -1. */
  private strongest(near: readonly number[], o: Vector3, way: Vector3): number[] {
    if (!near.length) return NONE;
    const best: [much: number, i: number][] = [];
    for (const i of near) {
      const g = this.glows[i];
      const [x, y, z] = [g.at[0] - o.x, g.at[1] - o.y, g.at[2] - o.z];
      const d2 = x * x + y * y + z * z;
      const much = Math.max(...g.color) / (d2 + 4);
      if (x * way.x + y * way.y + z * way.z > -2 && d2 < 3600 && much > LEAST) best.push([much, i]);
    }
    const sorted = best.toSorted((a, b) => b[0] - a[0]);
    return NONE.map((_, k) => sorted[k]?.[1] ?? -1);
  }

  /** Done adding: packs what there is. */
  pack(): CellSet {
    const rows = new Map<string, Float32Array>();
    const many = new Map<string, number>();
    for (const b of this.batches) many.set(b.part, (many.get(b.part) ?? 0) + b.many);
    for (const [part, n] of many) rows.set(part, new Float32Array(n * STRIDE));
    const at = new Map<string, number>();
    const box = new Box3();
    for (const b of this.batches) {
      b.from = at.get(b.part) ?? 0;
      rows.get(b.part)!.set(b.rows, b.from * STRIDE);
      at.set(b.part, b.from + b.many);
      b.rows = [];
      box.expandByPoint(b.mid.clone().addScalar(b.round)).expandByPoint(b.mid.clone().addScalar(-b.round));
    }
    const ball = box.getBoundingSphere(new Sphere());
    return { batches: this.batches, rows, mid: ball.center, round: ball.radius };
  }
}

interface Level { shape: BufferGeometry; geometry: InstancedBufferGeometry; buffer: InstancedInterleavedBuffer; mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>; count: number; triangles: number }

export class Copies {
  readonly object = new Group();
  private readonly levels = new Map<string, [near: Level, mid: Level | null]>();
  private readonly last = new Vector3(1e9, 0, 0);
  private readonly way = new Vector3();
  private wide = 0;
  /** How far off every edge is drawn, and how far off outlines are. */
  private reach: [near: number, mid: number] = [60, 200];

  private readonly sets = new Set<CellSet>();
  private readonly parts: Record<string, Part>;
  private readonly material: ShaderMaterial;

  constructor(parts: Record<string, Part>, material: ShaderMaterial) {
    [this.parts, this.material] = [parts, material];
  }

  add(set: CellSet): void {
    this.sets.add(set);
    this.last.x = 1e9;
  }

  remove(set: CellSet): void {
    this.sets.delete(set);
    this.last.x = 1e9;
  }

  /** The two meshes of a part, drawn when it is first wanted. */
  private levelsOf(name: string): [near: Level, mid: Level | null] {
    let pair = this.levels.get(name);
    if (!pair) this.levels.set(name, (pair = [this.make(name, true), this.parts[name].small ? null : this.make(name, false)]));
    return pair;
  }

  private make(name: string, near: boolean): Level {
    const kit = new Kit();
    kit.pen.dirt = 0.5;
    this.parts[name].draw(kit, near);
    const shape = kit.geometry();
    // Small parts end where the near ones do, and the shader lets each fade where it ends.
    shape.setAttribute('small', new BufferAttribute(new Float32Array(shape.getAttribute('position').count).fill(this.parts[name].small ? 1 : 0), 1));
    const mesh = new Mesh<InstancedBufferGeometry, ShaderMaterial>(new InstancedBufferGeometry(), this.material);
    mesh.frustumCulled = false;
    mesh.visible = false;
    mesh.name = `${name} ${near ? 'near' : 'mid'}`;
    this.object.add(mesh);
    const level: Level = { shape, geometry: mesh.geometry, buffer: null!, mesh, count: 0, triangles: shape.index!.count / 3 };
    this.room(level, 256);
    return level;
  }

  /** Makes room for that many copies and keeps the ones it has. */
  private room(level: Level, many: number): void {
    const old = level.buffer as InstancedInterleavedBuffer | null;
    const buffer = new InstancedInterleavedBuffer(new Float32Array(many * STRIDE), STRIDE, 1);
    if (old) buffer.array.set(old.array);
    buffer.setUsage(DynamicDrawUsage);
    // Attributes can't change under a geometry that was drawn, so it gets a new one. The corners are shared.
    const geometry = new InstancedBufferGeometry();
    for (const [k, a] of Object.entries(level.shape.attributes)) geometry.setAttribute(k, a);
    geometry.setIndex(level.shape.index);
    let from = 0;
    for (const [k, size] of [['iCorner', 3], ['iRight', 3], ['iUp', 3], ['iCell', 4], ['iPaint', 4], ['iLights', 4], ['iSize', 3]] as const) {
      geometry.setAttribute(k, new InterleavedBufferAttribute(buffer, size, from));
      from += size;
    }
    geometry.instanceCount = 0;
    if (old) level.geometry.dispose();
    level.mesh.geometry = geometry;
    Object.assign(level, { geometry, buffer });
  }

  /** Sets how far the two levels go. */
  far(near: number, mid: number): void {
    this.reach = [near, mid];
    this.last.x = 1e9;
  }

  /**
   * Picks what is drawn from where you stand: what `seen` holds, or everything around without it. `mirror` is the height of a wet ground that
   * shows it too. It takes in ten degrees more than you see, so it costs nothing until you've walked a few steps or turned your head.
   */
  look(eye: Vector3, seen: Frustum | null = null, mirror?: number): void {
    const way = seen ? seen.planes[4].normal : null;
    if (this.last.distanceToSquared(eye) < 9 && (way ? this.way.dot(way) > 0.99 && Math.abs(this.wide - seen!.planes[0].normal.dot(way)) < 0.02 : this.way.lengthSq() === 0)) return;
    this.last.copy(eye);
    if (way) {
      this.way.copy(way);
      this.wide = seen!.planes[0].normal.dot(way);
    } else this.way.set(0, 0, 0);
    const misses = (p: Vector3, round: number): boolean => seen!.planes.some((plane, i) => i < 4 && plane.distanceToPoint(p) < -round);
    const flat = new Vector3();
    // Without it, this is for a picture that something mirrors, and nobody counts balconies in a puddle.
    const [close, far] = seen ? this.reach : [0, Math.min(this.reach[1], 80)];
    for (const pair of this.levels.values()) for (const l of pair) if (l) l.count = 0;
    const to = new Vector3();
    for (const set of this.sets) if (to.copy(eye).sub(set.mid).length() - set.round < far && !(seen && misses(set.mid, set.round + 12 + to.length() * 0.18) && (mirror === undefined || misses(flat.set(set.mid.x, 2 * mirror - set.mid.y, set.mid.z), set.round + 12 + to.length() * 0.18)))) for (const b of set.batches) {
      to.copy(eye).sub(b.mid);
      if (to.dot(b.way) < -3 && !this.parts[b.part].both) continue;
      const d = to.length() - b.round;
      if (d > far) continue;
      const level = this.levelsOf(b.part)[d < close ? 0 : 1];
      if (!level) continue;
      if (seen) {
        const round = b.round + 3 + Math.max(d, 0) * 0.18;
        if (misses(b.mid, round) && (mirror === undefined || misses(flat.set(b.mid.x, 2 * mirror - b.mid.y, b.mid.z), round))) continue;
      }
      if ((level.count + b.many) * STRIDE > level.buffer.array.length) this.room(level, Math.max(level.count + b.many, Math.ceil(level.buffer.array.length / STRIDE) * 2));
      (level.buffer.array as Float32Array).set(set.rows.get(b.part)!.subarray(b.from * STRIDE, (b.from + b.many) * STRIDE), level.count * STRIDE);
      level.count += b.many;
    }
    for (const pair of this.levels.values()) for (const l of pair) if (l) {
      l.geometry.instanceCount = l.count;
      l.mesh.visible = l.count > 0;
      l.buffer.clearUpdateRanges();
      l.buffer.addUpdateRange(0, l.count * STRIDE);
      l.buffer.needsUpdate = true;
    }
  }

  /** What is being drawn, for the record. */
  get sums(): { part: string; copies: number; triangles: number }[] {
    return [...this.levels.values()].flat().flatMap((l) => (l?.count ? [{ part: l.mesh.name, copies: l.count, triangles: l.count * l.triangles }] : []));
  }

  dispose(): void {
    for (const pair of this.levels.values()) for (const l of pair) l?.geometry.dispose();
  }
}
