import { BoxGeometry, DataTexture, GLSL3, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, NearestFilter, PlaneGeometry, RGBAFormat, ShaderMaterial, Sphere, Vector3, type IUniform, type WebGLRenderer } from 'three';
import { CITY_HALF, landAt, TILE, TILES, type DistrictId } from '../content/city/index.ts';
import { lotAt, type Mile } from '../content/mile/index.ts';
import { base, ROOMS } from '../lab/art/grow/glass.ts';
import { rainOf } from './signage.ts';
import { mileUniforms } from './mile-light.ts';

/** So many tiles each way share one draw. */
const BLOCK = 3;
const WIDE = Math.ceil(TILES / BLOCK);
/** Past this nothing gets through the smog. */
const FAR = 3600;
/** Smaller than this from above, a box is a chimney or a railing. */
const LEAST = 3.4;

/** How the walls of each part look from far off, and how many of their windows are lit. */
const WALLS: Record<DistrictId | 'mile', { walls: readonly number[]; awake: number; offices: number; neon: number }> = {
  mile: { walls: [0x2a3034, 0x6f7674, 0x8d8778, 0x1d2024], awake: 0.38, offices: 0.6, neon: 0.14 },
  mid: { walls: [0x2a3034, 0x6f7674, 0x7d7568, 0x1d2024], awake: 0.4, offices: 0.6, neon: 0.12 },
  finance: { walls: [0x7a7264, 0x2a3034, 0x68645c, 0x14191d], awake: 0.4, offices: 1, neon: 0.02 },
  lofts: { walls: [0x6a5a4c, 0x7d7466, 0x5a4038, 0x4c4a46], awake: 0.34, offices: 0, neon: 0.02 },
  garden: { walls: [0x5e3a30, 0x6e4638, 0x4c3630, 0x77604e], awake: 0.34, offices: 0, neon: 0.02 },
  shita: { walls: [0x3e3228, 0x5c5448, 0x4a3c30, 0x6a6458], awake: 0.42, offices: 0, neon: 0.06 },
  neon: { walls: [0x6a6864, 0x4a4c50, 0x7a6a66, 0x565a5c], awake: 0.62, offices: 0.3, neon: 0.5 },
  works: { walls: [0x5a4a40, 0x4e5254, 0x5f5a50, 0x44484a], awake: 0.12, offices: 0, neon: 0.01 },
  heights: { walls: [0x8d8f88, 0x7f8a86, 0x92897a, 0x868a8c], awake: 0.4, offices: 0, neon: 0.01 },
  park: { walls: [0x4c463c], awake: 0.3, offices: 0, neon: 0 },
};

interface Region { mesh: Mesh; g: InstancedBufferGeometry; room: number; many: number; at: Float32Array; high: Float32Array; paint: Float32Array; middle: Vector3 }

/**
 * The city where nobody is: every house and tower as plain boxes with lit windows, over one dark sheet of ground that glows where the streets
 * are, and the sea around it. Tiles that are built for real leave it while they are there.
 */
export class FarCity {
  readonly group = new Group();
  private readonly regions = new Map<number, Region>();
  private readonly spans = new Map<number, { region: Region; from: number; many: number; high: Float32Array }>();
  private readonly walls: ShaderMaterial;
  private readonly clock: IUniform<number> = { value: 0 };

  constructor(renderer: WebGLRenderer) {
    const uniforms: Record<string, IUniform> = { ...mileUniforms, rain: { value: rainOf(renderer) }, seconds: this.clock, squeeze: { value: 0 } };
    this.walls = new ShaderMaterial({
      glslVersion: GLSL3, uniforms,
      vertexShader: /* glsl */ `
        in vec4 at, high, paint;
        out vec3 vWorld;
        out vec2 vCell;
        flat out vec3 vN, vWall;
        flat out vec4 vHow;
        void main() {
          vec3 p = position + vec3(0.0, 0.5, 0.0);
          vWorld = vec3(at.x + p.x * at.z, high.x + p.y * high.y, at.y + p.z * at.w);
          vN = normal;
          float long_ = abs(normal.x) > 0.5 ? at.w : at.z;
          float bay = high.w > 0.5 ? 1.5 : 2.9, floor_ = high.w > 0.5 ? 4.0 : 3.1;
          vCell = vec2((abs(normal.x) > 0.5 ? p.z : p.x) * max(1.0, floor(long_ / bay + 0.5)), p.y * max(1.0, floor(high.y / floor_ + 0.5)));
          vHow = vec4(high.z, paint.w, high.w, high.y);
          vWall = paint.rgb;
          // What is built for real at this moment has no height here.
          gl_Position = high.y < 0.01 ? vec4(0.0, 0.0, 2.0, 1.0) : projectionMatrix * vec4(mat3(viewMatrix) * (vWorld - cameraPosition), 1.0);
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
          if (abs(vN.y) < 0.5) {
            int kind = vHow.z > 0.5 ? 0 : 1, sd = int(vHow.x) * 17 + int(vN.x * 2.0 + vN.z + 3.0);
            float awake = fract(vHow.y);
            vec2 w = fwidth(vCell);
            vec4 hole = opening(kind);
            vec2 in_ = fract(vCell);
            float open = inside(in_.x, hole.x, hole.z, min(w.x, 1.0)) * inside(in_.y, hole.y, hole.w, min(w.y, 1.0));
            // Rooms too small to tell apart add up to what a few around here give.
            float blur = clamp(max(w.x, w.y) - 0.6, 0.0, 1.0);
            RoomLight one = roomLight(kind, ivec2(floor(vCell)), sd, awake);
            vec3 rooms = warmth(one.tone) * one.lamp;
            float all_ = awake * (kind == 0 ? 0.55 : 0.34), patchy = 0.5 + value(vec2(vCell / 7.0) + vHow.x, ivec2(9999), 3);
            rooms = mix(rooms, warmth(kind == 0 ? 0.72 : 0.3) * all_ * patchy, blur);
            // By day the panes are dark and mirror the sky.
            vec3 pane = rooms * (kind == 0 ? 0.85 : 0.7) * mix(1.0, 0.5, dayHow.x);
            if (dayHow.x > 0.0) { vec3 look = normalize(vWorld - cameraPosition), back = reflect(look, vN); pane += daySmog(back) * (0.09 + 0.7 * pow(max(1.0 - abs(dot(look, vN)), 0.0), 4.0)); }
            c = mix(c, pane, open * (1.0 - 0.3 * blur));
            // Signs up and down the fronts, as spots of color. The busy parts have them on every house.
            float loud = floor(vHow.y) / 100.0;
            if (loud > 0.0) {
              vec2 q = vec2(vCell.x * (kind == 0 ? 1.5 : 2.9) + vHow.x, vWorld.y), cell = q / vec2(6.5, 8.0);
              vec3 r = h3(ivec3(ivec2(floor(cell)), sd + 5)), s = h3(ivec3(ivec2(floor(cell)), sd + 9));
              vec2 k = abs(fract(cell) - 0.5), fine = fwidth(cell);
              float on = step(r.x, loud * (0.3 + 0.7 * exp(-max(vWorld.y - 12.0, 0.0) / 22.0))) * smoothstep(0.1 + fine.x, 0.1 - fine.x, k.x) * smoothstep(0.1 + 0.2 * s.y + fine.y, 0.1 + 0.2 * s.y - fine.y, k.y);
              vec3 hue = r.y < 0.3 ? vec3(1.0, 0.1, 0.22) : r.y < 0.52 ? vec3(0.1, 0.65, 1.0) : r.y < 0.7 ? vec3(1.0, 0.5, 0.08) : r.y < 0.84 ? vec3(1.0, 0.16, 0.7) : vec3(0.95, 0.95, 1.0);
              c = mix(c, wake(hue, r.z) * (0.35 + 0.9 * s.x * s.x) * dayHow.y, on);
            }
          } else {
            vec3 stone = vec3(0.045, 0.045, 0.042) * (0.6 + 0.8 * value(vWorld.xz / 9.0, ivec2(9999), 3));
            c = stone * light;
          }
          result = vec4(hazed(c, vWorld, cameraPosition), 1.0);
        }`,
    });
    this.group.add(this.floor(uniforms));
  }

  /** The ground everywhere, low enough to stay under real streets, and the sea. Light lies on it as the picture from above has it. */
  private floor(uniforms: Record<string, IUniform>): Mesh {
    const land = new Uint8Array(TILES * TILES * 4);
    for (let j = 0; j < TILES; j++) for (let i = 0; i < TILES; i++) {
      const id = landAt(i, j);
      land.set(id === 'sea' ? [0, 0, 0, 255] : id === 'park' ? [255, 255, 0, 255] : [255, 0, 0, 255], (j * TILES + i) * 4);
    }
    const chart = new DataTexture(land, TILES, TILES, RGBAFormat);
    chart.minFilter = chart.magFilter = NearestFilter;
    chart.needsUpdate = true;
    const g = new PlaneGeometry(CITY_HALF * 2 + 6000, CITY_HALF * 2 + 6000, 24, 24);
    g.rotateX(-Math.PI / 2);
    g.translate(0, -3.2, 0);
    const mesh = new Mesh(g, new ShaderMaterial({
      glslVersion: GLSL3, uniforms: { ...uniforms, chart: { value: chart } },
      vertexShader: 'out vec3 vWorld; void main() { vWorld = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (position - cameraPosition), 1.0); }',
      fragmentShader: /* glsl */ `${base(true)}
        in vec3 vWorld;
        uniform sampler2D chart;
        void main() {
          vec2 p = vWorld.xz, k = p / ${(CITY_HALF * 2).toFixed(1)} + 0.5;
          vec4 what = k.x > 0.0 && k.y > 0.0 && k.x < 1.0 && k.y < 1.0 ? texture(chart, k) : vec4(0.0);
          vec3 eye = cameraPosition - vWorld;
          float far = length(eye);
          vec3 look = eye / far, c;
          if (what.r < 0.5) {
            // The harbor: black water that breaks up what it mirrors, and the quays' lamps in it.
            vec2 u = p * 0.11, v = p * 0.031 + 3.0;
            float soft = clamp(1.0 - fwidth(p.x) * 0.25 - fwidth(p.y) * 0.25, 0.0, 1.0);
            vec2 lean = (vec2(value(u + seconds * 0.16, ivec2(9999), 1), value(u.yx - seconds * 0.13, ivec2(9999), 2)) - 0.5) * 0.16 * soft + (vec2(value(v + seconds * 0.04, ivec2(9999), 3), value(v.yx - seconds * 0.05, ivec2(9999), 4)) - 0.5) * 0.1;
            vec3 n = normalize(vec3(lean.x, 1.0, lean.y)), way = reflect(-look, n);
            way.y = abs(way.y);
            float edge = 0.02 + 0.98 * pow(1.0 - clamp(dot(n, look), 0.0, 1.0), 5.0);
            vec2 out_ = normalize(way.xz + 1e-4);
            vec3 town = mileAt(p + out_ * 30.0, 4.0) * 0.9 + mileAt(p + out_ * 110.0, 5.5) * 1.4 + mileAt(p + out_ * 300.0, 6.5) * 1.6;
            c = vec3(0.003, 0.0045, 0.006) + (skyGlow(way) + town) * edge + mileAt(p, 3.0) * 0.02;
          } else {
            float wet = value(p / 13.0, ivec2(9999), 3);
            c = (what.g > 0.5 ? vec3(0.02, 0.03, 0.014) : vec3(0.03, 0.03, 0.03)) * (0.6 + 0.8 * wet) * (mileHere(p) + mileAt(p, 5.0) * 0.3 + mileSmog(0.0, 1.0) + sunOn(vec3(p.x, 0.0, p.y), vec3(0.0, 1.0, 0.0)) + (dayHow.x > 0.0 ? dayFrom(dayMile(vec3(p.x, 2.0, p.y)), vec3(0.0, 1.0, 0.0)) : vec3(0.0))) + mileAt(p, 2.0) * 0.07;
          }
          result = vec4(hazed(c, vWorld, cameraPosition), 1.0);
        }`,
    }));
    mesh.frustumCulled = false;
    return mesh;
  }

  /** Puts a tile up. `id` says what its walls are like. */
  add(i: number, j: number, id: DistrictId | 'mile', plan: Mile): void {
    const key = Math.floor(j / BLOCK) * WIDE + Math.floor(i / BLOCK);
    const boxes = plan.solids.filter((b) => b.x1 - b.x0 > LEAST && b.z1 - b.z0 > LEAST && b.y1 > 3.5 && b.y1 - b.y0 > 0.5 && !lotAt((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2));
    let r = this.regions.get(key);
    if (!r) this.regions.set(key, (r = this.region(key)));
    if (r.many + boxes.length > r.room) this.grow(r, r.many + boxes.length);
    const from = r.many, { walls, awake, offices, neon } = WALLS[id];
    boxes.forEach((b, n) => {
      const seed = Math.abs(Math.round(b.x0 * 7 + b.z0 * 13)) % 997, pick = (seed * 31) % 101 / 101;
      const wall = walls[seed % walls.length], tall = b.y1 > 45;
      r.at.set([(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, b.x1 - b.x0, b.z1 - b.z0], (from + n) * 4);
      r.high.set([b.y0 < 1 ? -3.2 : b.y0, b.y0 < 1 ? b.y1 + 3.2 : b.y1 - b.y0, seed, (tall ? pick < 0.75 : pick < offices * 0.5) ? 1 : 0], (from + n) * 4);
      const lin = (c: number): number => ((c & 255) / 255) ** 2.2;
      r.paint.set([lin(wall >> 16), lin(wall >> 8), lin(wall), Math.round(neon * 100) + Math.min(0.99, awake * (0.6 + 0.8 * pick))], (from + n) * 4);
    });
    r.many += boxes.length;
    r.g.instanceCount = r.many;
    r.mesh.visible = true;
    this.spans.set(j * TILES + i, { region: r, from, many: boxes.length, high: r.high.slice(from * 4, (from + boxes.length) * 4) });
    for (const name of ['at', 'high', 'paint']) this.touch(r, name, from, boxes.length);
  }
  /** Everything within so many meters, as upright boxes, also what is built for real at the moment. */
  around(x: number, z: number, reach: number): { x0: number; z0: number; x1: number; z1: number; y0: number; y1: number }[] {
    const out = [];
    for (const { region: { at, middle }, from, many, high } of this.spans.values()) {
      if (Math.max(Math.abs(middle.x - x), Math.abs(middle.z - z)) > reach + BLOCK * TILE) continue;
      for (let n = 0; n < many; n++) {
        const [cx, cz, w, d] = at.subarray((from + n) * 4, (from + n) * 4 + 4);
        if (Math.max(Math.abs(cx - x), Math.abs(cz - z)) < reach) out.push({ x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2, y0: high[n * 4], y1: high[n * 4] + high[n * 4 + 1] });
      }
    }
    return out;
  }
  has(i: number, j: number): boolean {
    return this.spans.has(j * TILES + i);
  }

  /** Takes a tile's boxes away while it is built for real, and brings them back. */
  show(i: number, j: number, on: boolean): void {
    const s = this.spans.get(j * TILES + i);
    if (!s?.many) return;
    if (on) s.region.high.set(s.high, s.from * 4);
    else for (let n = 0; n < s.many; n++) s.region.high[(s.from + n) * 4 + 1] = 0;
    this.touch(s.region, 'high', s.from, s.many);
  }

  update(eye: Vector3, seconds: number): void {
    this.clock.value = seconds;
    for (const r of this.regions.values()) r.mesh.visible = r.many > 0 && Math.hypot(r.middle.x - eye.x, r.middle.z - eye.z) < FAR + BLOCK * TILE * 0.71;
  }

  private touch(r: Region, name: string, from: number, many: number): void {
    const a = r.g.getAttribute(name) as InstancedBufferAttribute;
    a.addUpdateRange(from * 4, many * 4);
    a.needsUpdate = true;
  }

  private region(key: number): Region {
    const half = (BLOCK * TILE) / 2;
    const middle = new Vector3(((key % WIDE) * BLOCK * TILE) + half - CITY_HALF, 150, Math.floor(key / WIDE) * BLOCK * TILE + half - CITY_HALF);
    const r: Region = { mesh: new Mesh(new InstancedBufferGeometry(), this.walls), g: null!, room: 0, many: 0, at: new Float32Array(0), high: new Float32Array(0), paint: new Float32Array(0), middle };
    this.group.add(r.mesh);
    return r;
  }

  /** More room for boxes. Attributes can't change under a geometry that was drawn, so it gets a new one. */
  private grow(r: Region, least: number): void {
    r.room = Math.max(1024, least, r.room * 2);
    const wider = (old: Float32Array): Float32Array => {
      const a = new Float32Array(r.room * 4);
      a.set(old);
      return a;
    };
    [r.at, r.high, r.paint] = [wider(r.at), wider(r.high), wider(r.paint)];
    const unit = new BoxGeometry(1, 1, 1), g = new InstancedBufferGeometry();
    g.setAttribute('position', unit.getAttribute('position'));
    g.setAttribute('normal', unit.getAttribute('normal'));
    // Nobody sees them from below.
    g.setIndex([...unit.index!.array].filter((_, i) => Math.floor(i / 6) !== 3));
    for (const [name, a] of [['at', r.at], ['high', r.high], ['paint', r.paint]] as const) g.setAttribute(name, new InstancedBufferAttribute(a, 4));
    g.boundingSphere = new Sphere(r.middle, Math.hypot(BLOCK * TILE * 0.71 + 30, 230));
    r.g?.dispose();
    r.g = r.mesh.geometry = g;
  }
}
