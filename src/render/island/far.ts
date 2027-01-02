import { DataTexture, GLSL3, Group, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, Mesh, PlaneGeometry, BufferAttribute, RedFormat, ShaderMaterial, Sphere, Vector3, type IUniform, type WebGLRenderer } from 'three';
import { CELL, islandChart, LONG, TILE, WIDE, X0, Z0, type IslandTile } from '../../content/island/index.ts';
import { stepsOf } from '../../content/island/lean.ts';
import { base, ROOMS } from '../../lab/art/grow/glass.ts';
import type { Solid } from '../day.ts';
import { mileUniforms } from '../mile-light.ts';
import { PARK } from '../markings.ts';
import { rainOf } from '../signage.ts';
import { floorOf, lotOf, sidesOf, wayOf } from './house.ts';
import { crownMesh, crownPaint } from './landmarks/farmesh.ts';
import { LANDMARKS } from './landmarks/index.ts';
import { RIVER, Skyline } from './skyline.ts';

/** So many tiles each way share one draw. */
const BLOCK = 2;
/** The air over the real city is clearer than the smog, so one sees farther. In meters. */
const FAR = 7000;

interface Span { from: number; many: number; to: Float32Array; solids: Solid[] }
interface Region { mesh: Mesh; g: InstancedBufferGeometry; room: number; many: number; at: Float32Array; to: Float32Array; how: Float32Array; paint: Uint8Array; middle: Vector3; r: number }
const lin = (c: number): number => Math.round(((c & 255) / 255) ** 2.2 * 255);

/** The island where nobody is: every wall and every roof as one flat piece each, with lit windows, on a chart of its ground, and the rivers around it. */
export class FarIsland {
  readonly group = new Group();
  private readonly regions = new Map<number, Region>();
  private readonly spans = new Map<number, { region: Region; span: Span }>();
  private readonly walls: ShaderMaterial;
  private readonly clock: IUniform<number> = { value: 0 };
  /** Crowns and spires of famous houses, by tile. */
  private readonly crowns = new Map<number, Mesh[]>();
  private readonly crownPaint: ShaderMaterial;
  private readonly skyline = new Skyline();

  constructor(renderer: WebGLRenderer) {
    const uniforms: Record<string, IUniform> = { ...mileUniforms, rain: { value: rainOf(renderer) }, seconds: this.clock, squeeze: { value: 0 } };
    this.crownPaint = crownPaint(uniforms);
    this.walls = new ShaderMaterial({
      glslVersion: GLSL3, uniforms,
      vertexShader: /* glsl */ `
        // A wall from a to b with its heights in "to", or a piece of roof with two more corners there.
        in vec4 at, to, how, paint;
        out vec3 vWorld;
        out vec2 vCell;
        flat out vec3 vN, vWall;
        flat out vec4 vHow;
        void main() {
          vec2 a = at.xy, b = at.zw;
          vHow = how;
          vWall = paint.rgb;
          bool gone;
          if (how.x > 1.5) {
            vec2 p = position.y < 0.5 ? (position.x < 0.5 ? a : b) : position.x < 0.5 ? to.zw : to.xy;
            vWorld = vec3(p.x, how.w, p.y);
            vN = vec3(0.0, 1.0, 0.0);
            vCell = p;
            gone = how.z < 0.0;
          } else {
            vec2 p = mix(a, b, position.x), d = normalize(b - a);
            vWorld = vec3(p.x, mix(to.x, to.y, position.y), p.y);
            vN = vec3(-d.y, 0.0, d.x);
            vCell = vec2(position.x * to.z, (vWorld.y - how.w) / to.w);
            gone = to.y - to.x < 0.01;
          }
          // What is built for real at this moment isn't here.
          gl_Position = gone ? vec4(0.0, 0.0, 2.0, 1.0) : projectionMatrix * vec4(mat3(viewMatrix) * (vWorld - cameraPosition), 1.0);
        }`,
      fragmentShader: /* glsl */ `${base(true)}
        in vec3 vWorld;
        in vec2 vCell;
        flat in vec3 vN, vWall;
        flat in vec4 vHow;
        ${ROOMS}
        float inside(float x, float lo, float hi, float w) { return clamp((min(x + w * 0.5, hi) - max(x - w * 0.5, lo)) / max(w, 1e-5), 0.0, 1.0); }
        void main() {
          vec3 from, mean, light = lit(vWorld, vN, from, mean);
          light += sunOn(vWorld, vN);
          vec3 c = vWall * light;
          if (vHow.x < 1.5) {
            int kind = int(vHow.y / 100.0), sd = int(abs(vHow.z)) * 17 + int(vN.x * 7.0 + vN.z * 5.0 + 13.0);
            float awake = fract(vHow.y);
            c *= 0.94 + 0.12 * value(vec2(vCell.x * 0.6, vWorld.y / 6.0) + vHow.z, ivec2(9999), 3);
            if (kind != 2) {
              vec2 w = fwidth(vCell);
              vec4 hole = opening(kind); bool tinted = glazed(kind); kind = like(kind);
              vec2 in_ = fract(vCell);
              float open = inside(in_.x, hole.x, hole.z, min(w.x, 1.0)) * inside(in_.y, hole.y, hole.w, min(w.y, 1.0));
              // Rooms too small to tell apart add up to what a few around here give.
              float blur = clamp(max(w.x, w.y) - 0.6, 0.0, 1.0);
              RoomLight one = roomLight(kind, ivec2(floor(vCell)), sd, awake);
              vec3 rooms = warmth(one.tone) * one.lamp;
              float all_ = awake * (kind == 0 ? 0.55 : 0.34), patchy = 0.5 + value(vec2(vCell / 7.0) + vHow.z, ivec2(9999), 3);
              rooms = mix(rooms, warmth(kind == 0 ? 0.72 : 0.3) * all_ * patchy, blur);
              vec3 pane = rooms * (kind == 0 ? 0.85 : 0.7) * mix(1.0, 0.5, dayHow.x);
              if (dayHow.x > 0.0) { vec3 look = normalize(vWorld - cameraPosition), back = reflect(look, vN); pane += daySmog(back) * (0.09 + 0.7 * pow(1.0 - abs(dot(look, vN)), 4.0)); }
              if (tinted) pane *= vWall * 2.0 + 0.05;
              c = mix(c, pane, open * (1.0 - 0.3 * blur));
            }
          } else c = vWall * (0.6 + 0.8 * value(vWorld.xz / 9.0, ivec2(9999), 3)) * light;
          result = vec4(hazed(c, vWorld, cameraPosition), 1.0);
        }`,
    });
    this.group.add(this.floor(uniforms));
  }

  /** The ground everywhere, low enough to stay under real streets, and the rivers. Light lies on it as the picture from above has it. */
  private floor(uniforms: Record<string, IUniform>): Mesh {
    const { cells, wide, long } = islandChart();
    // The land alone, which fades at the shore instead of ending in stairs.
    const shore = new DataTexture(Uint8Array.from(cells, (v) => (v ? 255 : 0)), wide, long, RedFormat);
    shore.minFilter = shore.magFilter = LinearFilter;
    shore.needsUpdate = true;
    // Where it is green and where it is road, each on its own, so that their edges run smoothly too.
    const soft = (what: number): DataTexture => {
      const t = new DataTexture(Uint8Array.from(cells, (v) => (v === what ? 255 : 0)), wide, long, RedFormat);
      t.minFilter = t.magFilter = LinearFilter;
      t.needsUpdate = true;
      return t;
    };
    const g = new PlaneGeometry(WIDE * TILE + 24000, LONG * TILE + 24000, 24, 48);
    g.rotateX(-Math.PI / 2);
    g.translate(X0 + (WIDE * TILE) / 2, -3.2, Z0 + (LONG * TILE) / 2);
    const mesh = new Mesh(g, new ShaderMaterial({
      glslVersion: GLSL3, uniforms: { ...uniforms, shore: { value: shore }, green: { value: soft(3) }, asphalt: { value: soft(2) }, skyline: { value: this.skyline.chart } },
      vertexShader: 'out vec3 vWorld; void main() { vWorld = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (position - cameraPosition), 1.0); }',
      fragmentShader: /* glsl */ `${base(true)}
        in vec3 vWorld;
        uniform sampler2D shore, green, asphalt;
        ${PARK}
        ${RIVER}
        void main() {
          vec2 p = vWorld.xz, k = (p - vec2(${X0.toFixed(1)}, ${Z0.toFixed(1)})) / vec2(${(wide * CELL).toFixed(1)}, ${(long * CELL).toFixed(1)});
          bool on = k.x > 0.0 && k.y > 0.0 && k.x < 1.0 && k.y < 1.0;
          vec3 eye = cameraPosition - vWorld;
          float far = length(eye);
          vec3 look = eye / far, c;
          if (!on || texture(shore, k).r < 0.5) {
            // The rivers: broad and tidal, dark from above, with small waves that break up what they mirror.
            vec2 u = p * 0.11, v = p * 0.031 + 3.0, w = mat2(0.8, -0.6, 0.6, 0.8) * p * 0.47;
            float px = fwidth(p.x) + fwidth(p.y);
            float soft = clamp(1.0 - px * 0.25, 0.0, 1.0), fine = clamp(1.0 - px * 1.1, 0.0, 1.0);
            vec2 lean = (vec2(value(u + seconds * 0.16, ivec2(9999), 1), value(u.yx - seconds * 0.13, ivec2(9999), 2)) - 0.5) * 0.17 * soft + (vec2(value(v + seconds * 0.04, ivec2(9999), 3), value(v.yx - seconds * 0.05, ivec2(9999), 4)) - 0.5) * 0.06
              + (vec2(value(w + seconds * 0.5, ivec2(9999), 5), value(w.yx - seconds * 0.43, ivec2(9999), 6)) - 0.5) * 0.14 * fine;
            vec3 n = normalize(vec3(lean.x, 1.0, lean.y)), way = reflect(-look, n);
            way.y = abs(way.y);
            float edge = 0.02 + 0.98 * pow(1.0 - max(dot(n, look), 0.0), 5.0);
            vec2 out_ = normalize(way.xz + 1e-4);
            vec3 town = mileAt(p + out_ * 30.0, 4.0) * 0.9 + mileAt(p + out_ * 110.0, 5.5) * 1.4 + mileAt(p + out_ * 300.0, 6.5) * 1.6;
            // The waves stretch every picture downward, so the line of sight is shaken up and down more than sideways.
            float shake = value(p / vec2(2.3, 2.9) + seconds * vec2(0.3, -0.2), ivec2(9999), 7);
            vec3 look_ = normalize(vec3(way.x, way.y * (0.55 + 0.9 * mix(0.5, shake, soft)), way.z));
            // Two looks a little apart in height, so that a roofline blurs instead of ending in grain.
            vec2 hits = vec2(seenInWater(p, look_, 0.35), seenInWater(p, vec3(look_.x, look_.y * 1.25 + 0.006, look_.z), 0.65));
            float hit = max(hits.x, hits.y), held = (step(0.5, hits.x) + step(0.5, hits.y)) * 0.5;
            vec3 seen = skyGlow(way) * 0.82;
            if (hit > 0.0) {
              // Walls across the water: dark by day, and at night their lamps and windows in long broken strokes, a column for every way one looks.
              float az = atan(look_.z, look_.x) + lean.x * 0.08;
              float column = value(vec2(az * 85.0, 0.5), ivec2(9999), 9), warm = value(vec2(az * 37.0, 7.5), ivec2(9999), 10);
              float broken = mix(0.5, value(p / vec2(5.0, 5.0) + seconds * vec2(0.4, 0.25), ivec2(9999), 8), soft);
              seen = mix(seen, seen * 0.4 + vec3(0.012, 0.013, 0.015) * dayHow.x, held * (1.0 - smoothstep(900.0, 4500.0, hit)));
              seen += mix(vec3(1.0, 0.62, 0.3), vec3(0.62, 0.78, 1.0), smoothstep(0.55, 0.75, warm)) * smoothstep(0.45, 0.85, column) * (0.35 + 1.3 * broken) * 0.3 * held * dayHow.y * exp(-hit / 3500.0);
            }
            // The sun breaks into sparks on the waves.
            float glint = pow(max(dot(way, dayWay), 0.0), mix(120.0, 420.0, soft));
            c = vec3(0.0022, 0.0042, 0.0048) + vec3(0.006, 0.014, 0.014) * dayHow.x + (seen + town) * edge + daySun * glint * mix(0.25, 1.6, soft) + mileAt(p, 3.0) * 0.02;
          } else {
            float wet = value(p / 13.0, ivec2(9999), 3);
            // The chart's cells are 10 m: its edges are pushed about so that no squares show.
            vec2 push = vec2(parkNoise(p / 11.0), parkNoise(p / 11.0 + 31.0)) - 0.5;
            vec2 at = k + push * 9.0 / vec2(${(wide * CELL).toFixed(1)}, ${(long * CELL).toFixed(1)});
            float road = smoothstep(0.4, 0.6, texture(asphalt, at).r), park = smoothstep(0.38, 0.58, texture(green, at).r);
            vec3 stone = mix(mix(vec3(0.1, 0.096, 0.09), vec3(0.07), road), parkGreen(p), park);
            vec3 day = dayHow.x > 0.0 ? dayFrom(dayMile(vec3(p.x, 3.0, p.y)), vec3(0.0, 1.0, 0.0)) : vec3(0.0);
            c = stone * (0.6 + 0.8 * wet) * (mileHere(p) + mileAt(p, 5.0) * 0.3 + mileSmog(0.0, 1.0) + sunOn(vec3(p.x, 0.0, p.y), vec3(0.0, 1.0, 0.0)) + day);
          }
          result = vec4(hazed(c, vWorld, cameraPosition), 1.0);
        }`,
    }));
    mesh.frustumCulled = false;
    return mesh;
  }

  /** Puts a tile up. */
  add({ i, j, houses }: IslandTile): void {
    const at: number[] = [], to: number[] = [], how: number[] = [], paint: number[] = [], solids: Solid[] = [];
    for (const h of houses) {
      const seed = lotOf(h), { style: way, lid } = wayOf(h), floor = floorOf(h, way);
      const famous = LANDMARKS.get(h.id), own = famous?.far, cut = own?.cut ?? 1e9;
      const style = { ...way, wall: own?.wall ?? way.wall, bay: own?.bay ?? way.bay };
      const crown = famous && crownMesh(h, famous, this.crownPaint);
      if (crown) {
        const key = j * WIDE + i;
        this.crowns.set(key, [...(this.crowns.get(key) ?? []), crown]);
        this.group.add(crown);
      }
      const awake = Math.min(0.99, style.awake * (0.6 + 0.8 * (((seed * 31) % 101) / 101)));
      const wall = [lin(style.wall >> 16), lin(style.wall >> 8), lin(style.wall), 255], top = [lin(lid >> 16), lin(lid >> 8), lin(lid), 255];
      for (const t of h.tiers) {
        if (own?.none || t.y0 >= cut) {
          if (t.y1 > 2.5) for (const q of t.parts) solids.push(solidOf(q, h.x, h.z, t.y0, t.y1));
          continue;
        }
        for (const { a, b, from, y0, y1: high, joined } of sidesOf(h, t)) {
          const y1 = Math.min(high, cut);
          const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
          at.push(h.x + a[0], h.z + a[1], h.x + b[0], h.z + b[1]);
          to.push(from < 1 ? -3.2 : from, y1, Math.max(1, Math.round(long / style.bay)), floor);
          how.push(0, (joined ? 2 : style.kind) * 100 + awake, seed, y0);
          paint.push(...wall);
        }
        for (const q of t.parts) for (let k = 2; k < q.length - 2; k += 4) {
          // Four corners at a time, or three where that is all that's left.
          const m = k + 4 < q.length ? k + 4 : k + 2;
          at.push(h.x + q[0], h.z + q[1], h.x + q[m], h.z + q[m + 1]);
          to.push(h.x + q[k + 2], h.z + q[k + 3], h.x + q[k], h.z + q[k + 1]);
          if (m === k + 2) to.splice(-4, 4, h.x + q[m], h.z + q[m + 1], h.x + q[k], h.z + q[k + 1]);
          how.push(2, 0, seed, Math.min(t.y1, cut));
          paint.push(...top);
        }
        if (t.y1 > 2.5) for (const q of t.parts) solids.push(solidOf(q, h.x, h.z, t.y0, t.y1));
        this.skyline.add(h.x, h.z, t.y1);
        if (t.lean === undefined || t.up < 8) continue;
        for (const s of stepsOf(t, 18)) for (const q of s.parts) {
          for (let k = 0; k < q.length; k += 2) {
            const m = (k + 2) % q.length, long = Math.hypot(q[m] - q[k], q[m + 1] - q[k + 1]);
            if (long < 0.3) continue;
            at.push(h.x + q[m], h.z + q[m + 1], h.x + q[k], h.z + q[k + 1]);
            to.push(s.y0, s.y1, Math.max(1, Math.round(long / style.bay)), floor);
            how.push(0, style.kind * 100 + awake, seed, s.y0);
            paint.push(...wall);
          }
          solids.push(solidOf(q, h.x, h.z, s.y0, s.y1));
        }
      }
    }
    this.skyline.done();
    // Water and parks have nothing that stands up.
    if (!how.length) return;
    const many = how.length / 4, key = Math.floor(j / BLOCK) * WIDE + Math.floor(i / BLOCK);
    let r = this.regions.get(key);
    if (!r) this.regions.set(key, (r = this.region(key)));
    if (r.many + many > r.room) this.grow(r, r.many + many);
    const from = r.many;
    for (const [list, own] of [[r.at, at], [r.to, to], [r.how, how], [r.paint, paint]] as const) list.set(own, from * 4);
    r.many += many;
    r.g.instanceCount = r.many;
    this.spans.set(j * WIDE + i, { region: r, span: { from, many, to: Float32Array.from(to), solids } });
    for (const name of ['at', 'to', 'how', 'paint']) this.touch(r, name, from, many);
  }

  /** What keeps the sky out around a place, also what is built for real at the moment. */
  around(x: number, z: number, reach: number): Solid[] {
    const out: Solid[] = [];
    for (const [key, { span }] of this.spans) {
      const [cx, cz] = [X0 + ((key % WIDE) + 0.5) * TILE, Z0 + (Math.floor(key / WIDE) + 0.5) * TILE];
      if (Math.max(Math.abs(cx - x), Math.abs(cz - z)) > reach + TILE) continue;
      for (const s of span.solids) if (Math.max(Math.abs(s.x0 - x), Math.abs(s.z0 - z)) < reach) out.push(s);
    }
    return out;
  }

  /** Takes a tile's walls away while it is built for real, and brings them back. */
  show(i: number, j: number, on: boolean): void {
    for (const m of this.crowns.get(j * WIDE + i) ?? []) m.visible = on;
    const s = this.spans.get(j * WIDE + i);
    if (!s?.span.many) return;
    const { region: r, span: { from, many, to } } = s;
    for (let n = from; n < from + many; n++) {
      if (r.how[n * 4] > 1.5) r.how[n * 4 + 2] = on ? Math.abs(r.how[n * 4 + 2]) : -Math.abs(r.how[n * 4 + 2]) - (r.how[n * 4 + 2] === 0 ? 1 : 0);
      else r.to[n * 4 + 1] = on ? to[(n - from) * 4 + 1] : r.to[n * 4];
    }
    this.touch(r, 'to', from, many);
    this.touch(r, 'how', from, many);
  }

  update(eye: Vector3, seconds: number): void {
    this.clock.value = seconds;
    for (const r of this.regions.values()) r.mesh.visible = r.many > 0 && Math.hypot(r.middle.x - eye.x, r.middle.z - eye.z) < FAR + r.r;
  }

  private touch(r: Region, name: string, from: number, many: number): void {
    const a = r.g.getAttribute(name) as InstancedBufferAttribute;
    a.addUpdateRange(from * 4, many * 4);
    a.needsUpdate = true;
  }

  private region(key: number): Region {
    const half = (BLOCK * TILE) / 2, middle = new Vector3(X0 + (key % WIDE) * BLOCK * TILE + half, 120, Z0 + Math.floor(key / WIDE) * BLOCK * TILE + half);
    const r: Region = { mesh: new Mesh(new InstancedBufferGeometry(), this.walls), g: null!, room: 0, many: 0, at: new Float32Array(0), to: new Float32Array(0), how: new Float32Array(0), paint: new Uint8Array(0), middle, r: half * 1.42 };
    this.group.add(r.mesh);
    return r;
  }

  /** More room. Attributes can't change under a geometry that was drawn, so it gets a new one. */
  private grow(r: Region, least: number): void {
    r.room = Math.max(1024, least, Math.round(r.room * 1.6));
    const wider = <T extends Float32Array | Uint8Array>(old: T, now: T): T => { now.set(old); return now; };
    [r.at, r.to, r.how] = [r.at, r.to, r.how].map((l) => wider(l, new Float32Array(r.room * 4)));
    r.paint = wider(r.paint, new Uint8Array(r.room * 4));
    const g = new InstancedBufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    for (const [name, a] of [['at', r.at], ['to', r.to], ['how', r.how], ['paint', r.paint]] as const) g.setAttribute(name, new InstancedBufferAttribute(a, 4, name === 'paint'));
    g.boundingSphere = new Sphere(r.middle, Math.hypot(r.r + 60, 420));
    r.g?.dispose();
    r.g = r.mesh.geometry = g;
  }
}

function solidOf(q: readonly number[], x: number, z: number, y0: number, y1: number): Solid {
  const s: Solid = { x0: Infinity, z0: Infinity, x1: -Infinity, z1: -Infinity, y0: y0 < 1 ? -3 : y0, y1 };
  const plan: number[] = [];
  for (let k = 0; k < q.length; k += 2) {
    const [px, pz] = [q[k] + x, q[k + 1] + z];
    plan.push(px, pz);
    [s.x0, s.z0, s.x1, s.z1] = [Math.min(s.x0, px), Math.min(s.z0, pz), Math.max(s.x1, px), Math.max(s.z1, pz)];
  }
  // A plain box needs no outline.
  return q.length === 8 && (s.x1 - s.x0) * (s.z1 - s.z0) * 0.97 < area(plan) ? s : { ...s, plan };
}
const area = (q: readonly number[]): number => {
  let sum = 0;
  for (let k = 0; k < q.length; k += 2) sum += q[k] * q[(k + 3) % q.length] - q[(k + 2) % q.length] * q[k + 1];
  return Math.abs(sum) / 2;
};
