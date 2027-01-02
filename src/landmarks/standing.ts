import {
  Box3, BufferAttribute, BufferGeometry, ClampToEdgeWrapping, Data3DTexture, DynamicDrawUsage, Group, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter,
  Matrix4, Mesh, Sphere, Vector3, type Frustum, type IUniform, type Vector4,
} from 'three';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
import { windowGlass } from '../lab/art/grow/glass.ts';
import type { Landmark } from './catalog.ts';
import { copies, FAR, shapes } from './far.ts';
import type { About } from './file.ts';
import { clear, field, solid, VOLUMES, type Field } from './material.ts';
import type { List } from './pack.ts';
import { bring, type Person } from './people.ts';
import { Ground } from './walk.ts';

export const vec = (v: readonly number[]): Vector3 => new Vector3(v[0], v[1], v[2]);

/**
 * From so many meters on, a landmark's large shapes are drawn with fewer triangles, until far.ts takes over: how far those may stray in meters, and how many of these meters one
 * step of the light and a turned surface count for. That is less than a pixel there.
 */
const LIGHTER = [{ from: 70, off: 0.1, light: 0.1, turn: 0.05 }] as const;
/** The same corners with fewer triangles between them. Where the light changes, corners stay as well, since it is kept in them. */
function lighter(from: BufferGeometry, shine: Uint32Array, { off, light, turn }: (typeof LIGHTER)[number]): BufferGeometry {
  const more = new Float32Array(shine.length * 6), n = from.getAttribute('norm').array;
  shine.forEach((v, i) => {
    for (let c = 0; c < 3; c++) {
      more[i * 6 + c] = Math.log2(((v >>> (9 * c)) & 511) * 2 ** ((v >>> 27) - 24) + 0.01);
      more[i * 6 + 3 + c] = n[i * 4 + c] / 127;
    }
  });
  const [fewer] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(from.index!.array), from.getAttribute('position').array as Float32Array, 3, more, 6, [light, light, light, turn, turn, turn], null, 0, off, ['ErrorAbsolute', 'Permissive']);
  const out = new BufferGeometry();
  for (const [name, a] of Object.entries(from.attributes)) out.setAttribute(name, a);
  out.setIndex(new BufferAttribute(fewer, 1));
  return out;
}

/** Plants, which are most of a green tower's triangles. So far off for each meter of their size they're drawn as a rough shape of the same colors, some twenty pixels high. */
const PLANT = /tree|maple|birch|pine|palm|hedge|green/, ROUGH = 38;
function rough(from: BufferGeometry): BufferGeometry {
  const index = Uint32Array.from(from.index!.array);
  const [fewer] = MeshoptSimplifier.simplifySloppy(index, from.getAttribute('position').array as Float32Array, 3, null, Math.max(72, Math.floor(index.length / 24) * 3), 1);
  const out = new BufferGeometry();
  for (const [name, a] of Object.entries(from.attributes)) out.setAttribute(name, a);
  out.setIndex(new BufferAttribute(fewer, 1));
  return out;
}

/** A landmark as it stands in the city: its file, its light, and what of it is shown from where the eye is. */
export class Standing {
  readonly group = new Group();
  readonly of: Landmark;
  readonly about: About;
  readonly lists: Record<string, List>;
  private readonly field: Field = field();
  private readonly sections: { meshes: Mesh[]; ball: Sphere; reach: number; name: string }[] = [];
  private readonly parts: { near: Mesh; far: Mesh | null; rough: Mesh | null; from: number; many: number; reach: number; end: number; at: Float32Array; size: number; ball: Sphere; wide: number }[] = [];
  private readonly movers: { mesh: Mesh; size: number; path: Vector3[]; long: number; seconds: number; phase: number; turn: number; round: boolean; still: boolean }[] = [];
  private readonly textures: Data3DTexture[] = [];
  readonly uniforms: Record<string, IUniform>;
  /** All of it in two meshes, for whoever is far off, and what is then left out. */
  private readonly whole: Mesh[] = [];
  private readonly fine: Mesh[] = [];
  private readonly ball: Sphere;
  private readonly last = new Vector3(1e9, 0, 0);
  /** The sides of what was seen when copies were last picked. */
  private sides: Vector3[] | null = null;
  private readonly under = new Sphere();

  /** Copies of parts called like `without` stay away. `own` is what its materials need to know besides its light, where that isn't the same for every landmark. */
  constructor(of: Landmark, about: About, lists: Record<string, List>, windows: Record<string, IUniform>, own: Record<string, IUniform> = {}, without: RegExp | null = null) {
    [this.of, this.about, this.lists] = [of, about, lists];
    this.ball = new Sphere(new Vector3(of.at[0], of.high / 2, of.at[1]), Math.max(of.wide ?? 0, Math.hypot(of.half[0], of.half[1], of.high / 2)));
    const uniforms = Object.assign(this.field.uniforms, own);
    this.uniforms = uniforms;
    const home = new Vector3(of.at[0], 0, of.at[1]);
    this.group.position.copy(home);
    about.volumes.slice(0, VOLUMES).forEach(({ lo, cell, n }, i) => {
      // How much light and from where, one on top of the other. Places are read from the middle of the outermost cells inward, so the two never mix.
      const [much, way] = ['a', 'b'].map((k) => lists[`volume${i} ${k}`] as Uint16Array);
      const both = new Uint16Array(much.length + way.length);
      both.set(much);
      both.set(way, much.length);
      const t = new Data3DTexture(both, n[0], n[1], n[2] * 2);
      t.type = HalfFloatType;
      t.minFilter = t.magFilter = LinearFilter;
      t.wrapS = t.wrapT = t.wrapR = ClampToEdgeWrapping;
      t.needsUpdate = true;
      this.textures.push(t);
      uniforms[`light${i}`].value = t;
      const from = vec(lo).add(home);
      (uniforms.volumeLo.value as Vector4[])[i].set(from.x, from.y, from.z, cell[0]);
      (uniforms.volumeHi.value as Vector4[])[i].set(from.x + cell[0] * (n[0] - 1), from.y + cell[1] * (n[1] - 1), from.z + cell[2] * (n[2] - 1), 1);
      (uniforms.volumeMany.value as Vector4[])[i].set(n[0], n[1], n[2], (i ? of.rooms[i - 1].closed : of.awake) ? 1 : 0);
    });
    const [baked, copied] = [solid(uniforms, { baked: about.volumes.length > 0 }), solid(uniforms, { copied: true })];
    about.sections.forEach(({ name, reach, ball }, i) => {
      if (!(lists[`section${i} i`] as List).length) return;
      const mesh = new Mesh(shape(lists, `section${i}`), baked), here = new Sphere(vec(ball), ball[3]);
      // So that each of the six sides of a picture taken all around, and the mirror, leave out what lies elsewhere.
      mesh.geometry.boundingSphere = here;
      this.group.add(mesh);
      const meshes = [mesh];
      // The streets around the towers on the viewer page have no light of their own, and are flat.
      const glow = lists[`section${i} e`] as Uint32Array | undefined;
      if (glow && reach >= 250 && mesh.geometry.index!.count > 9000) for (const how of LIGHTER.filter((l) => l.from < reach)) {
        const light = new Mesh(lighter(mesh.geometry, glow, how), baked);
        light.geometry.boundingSphere = here;
        this.group.add(light);
        meshes.push(light);
      }
      this.sections.push({ meshes, name, reach, ball: new Sphere(vec(ball).add(home), ball[3]) });
    });
    const large = this.sections.filter((s) => s.reach >= FAR * 2 && s.meshes[0].geometry.getAttribute('shine')).map((s) => s.meshes[s.meshes.length - 1].geometry);
    if (large.length) this.whole.push(new Mesh(shapes(large), baked));
    const all: Parameters<typeof copies>[0][number][] = [];
    const rows = rowsOf(lists.where as Float32Array);
    const [row, tint] = [rows, lists.tint as Uint8Array];
    const spot = new Vector3();
    let from = 0;
    about.parts.forEach(({ reach, many, far, size, name, mid }, i) => {
      if (without?.test(name)) return void (from += many);
      const make = (g: BufferGeometry, count: number, around?: Sphere): Mesh => {
        const q = new InstancedBufferGeometry();
        q.index = g.index;
        for (const [k, a] of Object.entries(g.attributes)) q.setAttribute(k, a as BufferAttribute);
        for (let r = 0; r < 3; r++) q.setAttribute(`row${r}`, new InstancedBufferAttribute(new Float32Array(Math.max(1, count) * 4), 4).setUsage(DynamicDrawUsage));
        q.setAttribute('paint', new InstancedBufferAttribute(new Uint8Array(Math.max(1, count) * 4).fill(255), 4, true).setUsage(DynamicDrawUsage));
        q.instanceCount = 0;
        const mesh = new Mesh(q, copied);
        if (around) q.boundingSphere = around; else mesh.frustumCulled = false;
        this.group.add(mesh);
        return mesh;
      };
      const g = shape(lists, `part${i}`);
      // What closes a wall stays at any distance. Trees and such go once they are a few pixels high.
      const heavy = far === 'own' && (lists[`part${i} far i`] as List).length > 900;
      const end = far === 'none' ? reach : heavy ? size * 130 : size > 1.4 ? 1e9 : reach * 4;
      const at = new Float32Array(many * 4);
      for (let k = 0; k < many; k++) at.set([row[0][(from + k) * 4 + 3] + home.x, row[1][(from + k) * 4 + 3], row[2][(from + k) * 4 + 3] + home.z], k * 4);
      const less = far === 'own' && many ? shape(lists, `part${i} far`) : null;
      // All copies of a part, as one ball.
      const box = new Box3();
      for (let k = 0; k < many; k++) box.expandByPoint(spot.set(at[k * 4] - home.x, at[k * 4 + 1], at[k * 4 + 2] - home.z));
      let wide = 0;
      for (let k = from; k < from + many; k++) for (let c = 0; c < 3; c++) wide = Math.max(wide, Math.hypot(row[0][k * 4 + c], row[1][k * 4 + c], row[2][k * 4 + c]));
      wide *= size + Math.hypot(...mid);
      const around = box.expandByScalar(wide).getBoundingSphere(new Sphere());
      if (many) this.parts.push({ near: make(g, many, around), far: less && make(less, many, around), rough: less && PLANT.test(name) ? make(rough(less), many, around) : null, from, many, reach: far === 'same' ? 1e9 : far === 'own' ? Math.min(reach, 20 + size * 30) : reach, end: far === 'same' ? 1e9 : end, at, size, wide, ball: new Sphere(around.center.clone().add(home), around.radius) });
      if (many && end >= FAR) all.push({ from: less ?? g, size, many, first: from });
      for (const q of about.movers.filter((v) => v.part === name)) {
        const mesh = make(g, 1);
        (mesh.geometry as InstancedBufferGeometry).instanceCount = 1;
        const path = q.path.map(vec);
        if (q.round) path.push(path[0]);
        if (q.tint !== undefined) ((mesh.geometry as InstancedBufferGeometry).attributes.paint as InstancedBufferAttribute).setXYZ(0, ((q.tint >> 16) & 255) / 255, ((q.tint >> 8) & 255) / 255, (q.tint & 255) / 255);
        this.movers.push({ mesh, size, path, long: path.slice(1).reduce((n, p, k) => n + p.distanceTo(path[k]), 0), seconds: q.seconds, phase: q.phase, turn: q.turn, round: q.round === true, still: q.still === true });
      }
      from += many;
    });
    [this.rows, this.tint] = [row, tint];
    const others = this.whole.length ? copies(all, row, tint) : null;
    if (others) this.whole.push(new Mesh(others, copied));
    for (const m of this.whole) { m.visible = false; this.group.add(m); }
    if (lists['panes i']) {
      const mesh = new Mesh(shape(lists, 'panes'), clear(uniforms));
      mesh.frustumCulled = false;
      mesh.renderOrder = 5;
      this.fine.push(mesh);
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

  /** Whether a ball is in view, or its image under the ground that mirrors at the height `wet`. */
  private seen(ball: Sphere, seen: Frustum | null, wet: number): boolean {
    if (!seen || seen.intersectsSphere(ball)) return true;
    this.under.copy(ball).center.y = 2 * wet - ball.center.y;
    return seen.intersectsSphere(this.under);
  }
  /** Shows what can be seen from `eye`, and moves what moves. */
  look(eye: Vector3, seen: Frustum | null, reach: number, seconds: number, wet = -1e9): void {
    if (!this.group.visible) {
      for (const p of this.people) p.group.visible = false;
      return;
    }
    const gone = this.whole.length > 0 && this.ball.center.distanceTo(eye) - this.ball.radius > FAR * reach;
    for (const m of this.whole) m.visible = gone;
    for (const m of this.fine) m.visible = !gone;
    if (gone) {
      for (const { meshes } of this.sections) for (const m of meshes) m.visible = false;
      for (const p of this.parts) for (const m of [p.near, p.far, p.rough]) if (m) m.visible = false;
      for (const m of this.movers) m.mesh.visible = false;
      for (const p of this.people) p.group.visible = false;
      this.again();
      return;
    }
    for (const { meshes, ball, reach: end } of this.sections) {
      const away = ball.center.distanceTo(eye) - ball.radius;
      const shown = away < end * reach && (end > 1e8 || this.seen(ball, seen, wet));
      const level = Math.min(meshes.length - 1, LIGHTER.filter((l) => away > l.from * reach).length);
      meshes.forEach((m, k) => (m.visible = shown && k === level));
    }
    // From far off, a step changes less. What is just outside of the view is shown as well, so that a small turn needs no new choice.
    const step = Math.sqrt(2.2 + (Math.max(0, this.group.position.distanceTo(eye) - 200) / 12) ** 2);
    const sides = seen ? seen.planes.slice(0, 4).map((p) => p.normal) : null;
    const turned = !sides || !this.sides ? sides !== this.sides : sides.some((n, i) => n.dot(this.sides![i]) < 0.9986);
    if (turned || this.wet !== wet || this.last.distanceTo(eye) > step) {
      this.last.copy(eye);
      this.wet = wet;
      this.sides = sides?.map((n) => n.clone()) ?? null;
      const ball = new Sphere();
      for (const p of this.parts) {
        const [near, far] = [p.near.geometry as InstancedBufferGeometry, p.far?.geometry as InstancedBufferGeometry | undefined];
        const rough = p.rough?.geometry as InstancedBufferGeometry | undefined;
        let [a, b, c] = [0, 0, 0];
        const [r, e, s] = [(p.reach * reach) ** 2, (p.end * reach) ** 2, (p.size * ROUGH * reach) ** 2];
        ball.copy(p.ball).radius += step + (ball.center.distanceTo(eye) + ball.radius) * 0.055;
        const some = this.seen(ball, seen, wet);
        for (let k = some ? 0 : p.many; k < p.many; k++) {
          const d = (p.at[k * 4] - eye.x) ** 2 + (p.at[k * 4 + 1] - eye.y) ** 2 + (p.at[k * 4 + 2] - eye.z) ** 2;
          if (d >= r && d >= e) continue;
          if (seen) {
            ball.center.fromArray(p.at, k * 4);
            ball.radius = p.wide + step + Math.sqrt(d) * 0.055;
            if (!this.seen(ball, seen, wet)) continue;
          }
          if (d < r) this.put(near, a++, p.from + k);
          else if (rough && d > s && d < e) this.put(rough, c++, p.from + k);
          else if (far && d < e) this.put(far, b++, p.from + k);
        }
        for (const [g, n, mesh] of [[near, a, p.near], [far, b, p.far], [rough, c, p.rough]] as const) {
          if (!g || !mesh) continue;
          g.instanceCount = n;
          mesh.visible = n > 0;
          if (n) for (const name of ['row0', 'row1', 'row2', 'paint']) {
            const list = g.attributes[name] as InstancedBufferAttribute;
            list.clearUpdateRanges();
            list.addUpdateRange(0, n * 4);
            list.needsUpdate = true;
          }
        }
      }
    }
    const near = this.group.position.distanceTo(eye) < (this.of.wide ?? 0) + 260 * reach;
    for (const p of this.people) if ((p.group.visible = near)) p.look(eye, seconds);
    const q = new Matrix4();
    for (const m of this.movers) {
      // A small one that far off is a dot.
      if (!(m.mesh.visible = m.size * 160 * reach > this.group.position.distanceTo(eye) - this.ball.radius)) continue;
      // There, a wait, and back.
      const t = ((((seconds / m.seconds + m.phase) % 1) + 1) % 1) * 2, k = t < 1 ? t : 2 - t, soft = Math.min(1, Math.max(0, (k - 0.08) / 0.84));
      let left = (m.round ? t / 2 : soft * soft * (3 - 2 * soft)) * m.long;
      let i = 0;
      while (i < m.path.length - 2 && left > m.path[i].distanceTo(m.path[i + 1])) { left -= m.path[i].distanceTo(m.path[i + 1]); i++; }
      const at = m.path[i].clone().lerp(m.path[i + 1], Math.min(1, left / m.path[i].distanceTo(m.path[i + 1])));
      let turn = (m.turn * Math.PI) / 180;
      if (m.round && !m.still) {
        // Looks from the middle of one piece to the middle of the next, so that it turns without jerks.
        const n = m.path.length - 1, way = (k: number): Vector3 => m.path[(((k % n) + n) % n) + 1].clone().sub(m.path[((k % n) + n) % n]).normalize();
        const part = Math.min(1, left / m.path[i].distanceTo(m.path[i + 1])), w = way(i).lerp(way(part < 0.5 ? i - 1 : i + 1), Math.abs(part - 0.5)).normalize();
        turn += Math.atan2(w.x, w.z);
        q.makeRotationY(turn).multiply(new Matrix4().makeRotationX(-Math.asin(w.y)));
      } else q.makeRotationY(turn);
      const e = q.setPosition(at).elements;
      for (let r = 0; r < 3; r++) { const a = m.mesh.geometry.attributes[`row${r}`] as InstancedBufferAttribute; a.setXYZW(0, e[r], e[4 + r], e[8 + r], e[12 + r]); a.needsUpdate = true; }
    }
  }
  private put(g: InstancedBufferGeometry, to: number, from: number): void {
    for (let r = 0; r < 3; r++) { const a = g.attributes[`row${r}`].array as Float32Array; for (let c = 0; c < 4; c++) a[to * 4 + c] = this.rows[r][from * 4 + c]; }
    const a = g.attributes.paint.array as Uint8Array;
    for (let c = 0; c < 4; c++) a[to * 4 + c] = this.tint[from * 4 + c];
  }
  again(): void { this.last.x = 1e9; }
  private wet = 0;
  /** Its large shapes where they stand in the city, for shadows. */
  shapes(reach = 400): BufferGeometry[] {
    const { x, z } = this.group.position;
    return this.sections.filter((s) => s.reach >= reach).map(({ meshes }) => {
      const { geometry } = meshes[Math.min(1, meshes.length - 1)];
      const g = new BufferGeometry();
      g.setAttribute('position', geometry.attributes.position.clone().applyMatrix4(new Matrix4().makeTranslation(x, 0, z)));
      g.setIndex(geometry.index);
      return g;
    });
  }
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
