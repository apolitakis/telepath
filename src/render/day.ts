import { BufferAttribute, BufferGeometry, Color, Data3DTexture, DepthTexture, DoubleSide, GLSL3, LessEqualCompare, LinearFilter, Matrix4, Mesh, NearestFilter, OrthographicCamera, RGBAFormat, Scene, ShaderMaterial, Uniform, UnsignedByteType, UnsignedIntType, Vector3, Vector4, WebGLRenderTarget, type WebGLRenderer } from 'three';
import type { Area } from '../content/area.ts';
import { COURSE, hourAt, toSun } from '../content/hours.ts';
import { lotAt, LOTS } from '../content/mile/lots.ts';
import { whole } from '../content/mile/steps.ts';

/**
 * Daylight over the night city. Nothing of it is baked for an hour: the lamps' light stays as it was baked, and the sun and the sky come on top.
 * The sun throws shadows from a picture of the whole city, and a block of numbers says how much open sky every place sees.
 */
export const dayPlain = {
  /** Toward the sun. */
  dayWay: new Uniform(new Vector3(0, 1, 0)),
  daySun: new Uniform(new Color(0, 0, 0)),
  dayTop: new Uniform(new Color(0, 0, 0)),
  dayLow: new Uniform(new Color(0, 0, 0)),
  dayGlow: new Uniform(new Color(0, 0, 0)),
  /** What sunlit walls send on to those that see no sky. */
  dayBack: new Uniform(new Color(0, 0, 0)),
  /** How much day there is, how much the lamps count, how much of the night sky is left, and how thick the smog is. */
  dayHow: new Uniform(new Vector4(0, 1, 1, 1)),
  /** Places into the picture of shadows. */
  dayTo: new Uniform(new Matrix4()),
  /** The block of open sky: its corner, x and z, how wide one cell is, and how high it reaches. */
  dayAt: new Uniform(new Vector4(0, 0, 1, 300)),
  /** How many cells it has, x, y and z, and whether a finer one for the map itself lies behind it. */
  dayMany: new Uniform(new Vector4(1, 1, 1, 0)),
};
/** 1 on the island, whose houses are washed: their walls carry a third of the grime. */
export const tidy = new Uniform(0);
/** Pictures can't lie in the shared block of numbers. */
export const dayPictures = {
  dayShade: { value: null as DepthTexture | null },
  dayOpen: { value: null as Data3DTexture | null },
};

/** How clear the air is at a level of smog: 0 in the city that drowns in it, 1 on a good day. */
export const clearBy = (smog: number): number => Math.min(1, Math.max(0, (0.75 - smog) / 0.35));

/** For shaders that don't have the shared block of render/light.ts. */
export const DAY_PLAIN = 'uniform vec3 dayWay, daySun, dayTop, dayLow, dayGlow, dayBack; uniform vec4 dayHow, dayAt, dayMany; uniform mat4 dayTo;';

/** Needs DAY_PLAIN, or the shared block. */
export const DAY_PARS = /* glsl */ `
  #define DAYLIT
  precision highp sampler3D;
  precision highp sampler2DShadow;
  uniform sampler2DShadow dayShade;
  uniform sampler3D dayOpen;

  /** How clear the air is, as clearBy has it. */
  float clearAir() { return clamp((0.75 - dayHow.w) / 0.35, 0.0, 1.0); }
  /** The sky by day, without the sun's own disc. */
  vec3 daySky(vec3 d) {
    float near = max(dot(d, dayWay), 0.0);
    return mix(dayLow, dayTop, pow(max(d.y, 0.0), 0.6)) + dayGlow * (0.3 * pow(near, 5.0) + 0.45 * pow(near, 40.0));
  }
  /** What smog looks like in a direction: the sky low over the roofs, without its brightest part, which the towers stand in front of. */
  vec3 daySmog(vec3 d) {
    float near = max(dot(d, dayWay), 0.0);
    return mix(dayLow, dayTop, 0.35 * pow(max(d.y, 0.0), 0.6)) * 0.94 + dayGlow * (0.26 * pow(near, 4.0) + 0.12 * pow(near, 24.0));
  }

  /** 1 where the sun gets to, for the whole city. "soft" is how wide its edges are, in meters. */
  float dayShadow(vec3 p, vec3 n, float soft) {
    vec3 q = (dayTo * vec4(p + n * 0.55 + dayWay * 0.35, 1.0)).xyz;
    vec2 rim = min(q.xy, 1.0 - q.xy);
    if (min(rim.x, rim.y) < 0.004 || q.z > 1.0) return 1.0;
    float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853, sum = 0.0;
    vec2 r = soft * vec2(length(vec3(dayTo[0].x, dayTo[1].x, dayTo[2].x)), length(vec3(dayTo[0].y, dayTo[1].y, dayTo[2].y)));
    for (int i = 0; i < 8; i++) {
      float t = a + float(i) * 2.3999632;
      sum += texture(dayShade, vec3(q.xy + vec2(cos(t), sin(t)) * r * sqrt((float(i) + 0.5) / 8.0), q.z - 0.0003));
    }
    return sum / 8.0;
  }

  /** How much open sky falls on something at p that faces n: x + yzw . n. */
  vec4 dayMile(vec3 p) {
    vec3 many = dayMany.xyz, q = vec3((p.x - dayAt.x) / dayAt.z, sqrt(clamp((p.y - 1.5) / dayAt.w, 0.0, 1.0)) * (many.y - 1.0) + 0.5, (p.z - dayAt.y) / dayAt.z);
    vec4 s = textureLod(dayOpen, clamp(q, vec3(0.5), many - 0.5) / vec3(textureSize(dayOpen, 0)), 0.0);
    return vec4(s.x, s.yzw * 2.0 - 1.0);
  }
  /** Light from the sky and from sunlit walls, over pi, when "s" is how open a place is. */
  vec3 dayFrom(vec4 s, vec3 n) {
    float open = clamp(s.x + dot(s.yzw, n), 0.0, 1.0);
    vec3 sky = mix(dayLow, dayTop, 0.3 + 0.3 * max(n.y, 0.0)) + dayGlow * 0.16 * max(0.0, dot(n, dayWay) + 0.35);
    return sky * open + dayBack * (1.0 - open) * smoothstep(0.015, 0.22, s.x);
  }
`;

const flat = new ShaderMaterial({ glslVersion: GLSL3, side: DoubleSide, colorWrite: false, vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'out vec4 o; void main() { o = vec4(1.0); }' });

/** Cells of the block: as wide as a narrow street, in sixteen layers that lie closer together near the ground. */
const LAYERS = 16;
const HIGH = 300;
const WAYS = 16;

/** Keeps the hour and what belongs to it. One for the whole game. */
export class Day {
  /** The hour that is drawn, 0 to 24. */
  hour = 22;
  /** How thick the smog is against the usual. */
  smog = 1;
  /** Where the sun goes over this place, see `toSun`. */
  course: readonly [number, number] = COURSE;
  /** Sharpness of the sun's shadows, 0 to 2. */
  level = 1;
  private shown = -1;
  private shownSmog = -1;
  private readonly camera = new OrthographicCamera();
  private target: WebGLRenderTarget | null = null;
  private readonly scene = new Scene();
  private readonly drawn = new Vector3(0, -1, 0);
  private reach = 1000;
  private readonly middle = new Vector3();
  private open: Uint8Array = new Uint8Array(4);

  constructor() {
    this.scene.matrixWorldAutoUpdate = false;
    const dark = new Data3DTexture(new Uint8Array([0, 128, 128, 128]), 1, 1, 1);
    dark.needsUpdate = true;
    dayPictures.dayOpen.value = dark;
  }

  /** How far the sun moves, in radians, before its shadows are drawn again. */
  get step(): number {
    return [0.006, 0.0015, 0.0006][this.level];
  }
  get up(): boolean {
    return dayPlain.daySun.value.r > 0.002;
  }

  /** Says whether the light is another than at the last call. Cities with a sun of their own stay as they were painted. */
  turn(on: boolean): boolean {
    const [hour, smog] = on ? [this.hour, this.smog] : [0, 1];
    if (hour === this.shown && smog === this.shownSmog) return false;
    [this.shown, this.shownSmog] = [hour, smog];
    const { sun, top, low, glow, lamps, night } = hourAt(hour);
    const { dayWay, daySun, dayTop, dayLow, dayGlow, dayBack, dayHow } = dayPlain;
    dayWay.value.set(...toSun(hour, this.course));
    // More smog takes from the sun what it gives to the sky.
    const through = Math.exp(-0.5 * (smog - 1));
    // Without smog the sky is blue, so shadows are, and the sun is half again as bright.
    const clear = on ? clearBy(smog) : 0, blue = (c: readonly number[], to: readonly number[]): [number, number, number] => [0, 1, 2].map((k) => c[k] * (1 + (to[k] - 1) * clear)) as [number, number, number];
    daySun.value.setRGB(...sun).multiplyScalar(through * (1 + 0.45 * clear));
    dayTop.value.setRGB(...blue(top, [0.3, 0.68, 1.5]));
    dayLow.value.setRGB(...blue(low, [0.72, 0.94, 1.3]));
    dayGlow.value.setRGB(...glow).multiplyScalar(0.6 + 0.4 * through);
    const high = Math.max(0.15, dayWay.value.y);
    dayBack.value.setRGB(...[0, 1, 2].map((k) => 0.32 * (sun[k] * through * 0.34 * high + (top[k] + low[k]) * 0.3)) as [number, number, number]);
    const much = Math.min(1, (low[1] + top[1]) * 1.6 + sun[1]);
    dayHow.value.set(much, lamps, night, smog);
    return true;
  }

  /**
   * The city whose walls stand in the sun's way, and the finer block of open sky that was baked for the map, if there is one. In a city larger
   * than one picture, `around` knows what stands around any place, and `follow` moves with you.
   */
  enter(area: Area, shapes: readonly BufferGeometry[], solids: readonly Solid[], own: Uint8Array | null, around: Day['around'] = null): void {
    this.scene.clear();
    for (const g of shapes) this.scene.add(still(g));
    [this.area, this.solids, this.baked, this.around, this.job, this.full] = [area, solids, own, around, null, false];
    this.reach = area.mile ? 1060 : 420;
    whole(this.move(area.middle[0], area.middle[1]));
  }
  private area: Area | null = null;
  private solids: readonly Solid[] = [];
  private baked: Uint8Array | null = null;
  private around: ((x: number, z: number, reach: number) => readonly Solid[]) | null = null;
  private job: Generator<void, void> | null = null;
  private boxes: Mesh | null = null;
  /** Everything around was there when it was last measured. */
  private full = false;

  /** Call it once a frame: moves the shadows and the open sky along, a few milliseconds at a time. `full` says that the whole city is there. Gives back true when they have moved. */
  follow({ x, z }: { x: number; z: number }, full: boolean, spare = 3): boolean {
    if (!this.around || dayPlain.dayHow.value.x <= 0) return false;
    if (!this.job) {
      if (Math.max(Math.abs(x - this.middle.x), Math.abs(z - this.middle.z)) < 380 && (this.full || !full)) return false;
      this.full = full;
      this.job = this.move(Math.round(x / 20) * 20, Math.round(z / 20) * 20);
    }
    const until = performance.now() + spare;
    while (performance.now() < until) if (this.job.next().done) {
      this.job = null;
      return true;
    }
    return false;
  }

  private *move(x: number, z: number): Generator<void, void> {
    const more = this.around?.(x, z, this.reach * 1.2) ?? [];
    yield;
    const all = [...this.solids.filter((s) => s.y1 > 2.5), ...more];
    // Landmarks bring shapes of their own, with glass that lets the sun in.
    const boxes = this.around ? still(blocksOf(all.filter((s) => !LOTS.includes(lotAt((s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2)!)))) : null;
    yield;
    const commit = yield* this.measure(this.area!, all, this.baked, x, z);
    yield;
    commit();
    if (this.boxes) {
      this.scene.remove(this.boxes);
      this.boxes.geometry.dispose();
    }
    this.boxes = boxes;
    if (boxes) this.scene.add(boxes);
    this.middle.set(x, 0, z);
    this.drawn.set(0, -1, 0);
  }

  /** Draws the shadows again when the sun has moved far enough since the last time. */
  cast(renderer: WebGLRenderer): boolean {
    const way = dayPlain.dayWay.value;
    // Two more pictures of the whole city each time, so slow computers see the shadows move in larger steps.
    const side = [2048, 4096, 8192][this.level];
    const sharp = this.target?.width === side;
    if (!this.up || (sharp && this.drawn.dot(way) > Math.cos(this.step))) return false;
    this.drawn.copy(way);
    if (!sharp) {
      this.target?.dispose();
      const depthTexture = new DepthTexture(side, side, UnsignedIntType);
      depthTexture.compareFunction = LessEqualCompare;
      depthTexture.minFilter = depthTexture.magFilter = LinearFilter;
      this.target = new WebGLRenderTarget(side, side, { depthTexture, minFilter: NearestFilter, magFilter: NearestFilter });
      dayPictures.dayShade.value = depthTexture;
    }
    const { camera, reach, middle } = this;
    // A low sun sees the city as a flat band, so the picture is as high as that needs.
    Object.assign(camera, { left: -reach, right: reach, top: reach * way.y + 360 * Math.sqrt(1 - way.y * way.y) + 20, bottom: -reach * way.y - 20, near: 0, far: reach * 2 + 900 });
    camera.position.copy(way).multiplyScalar(reach + 450).add(middle);
    camera.lookAt(middle);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    dayPlain.dayTo.value.makeTranslation(0.5, 0.5, 0.5).scale(new Vector3(0.5, 0.5, 0.5)).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse);
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(this.target);
    renderer.clear();
    renderer.render(this.scene, camera);
    renderer.setRenderTarget(before);
    return true;
  }

  /** How bright the day is somewhere, for eyes that get used to it. */
  brightness(x: number, y: number, z: number): number {
    const { dayAt: { value: at }, dayMany: { value: many }, dayLow, dayTop, daySun, dayHow } = dayPlain;
    if (dayHow.value.x <= 0) return 0;
    const [nx, ny, nz] = many.toArray();
    const clamp = (v: number, n: number): number => Math.max(0, Math.min(n - 1, Math.floor(v)));
    let open = -1;
    if (many.w > 0) {
      const { x0, y0, z0, cell, nx: w, ny: h, nz: d } = this.own[0];
      const q = [(x - x0) / cell, (y - y0) / cell, (z - z0) / cell];
      if (q[0] > 0 && q[1] > 0 && q[2] > 0 && q[0] < w && q[1] < h && q[2] < d) open = this.open[(((nz + 1 + Math.floor(q[2])) * this.size[1] + Math.floor(q[1])) * this.size[0] + Math.floor(q[0])) * 4];
    }
    if (open < 0) open = this.open[((clamp((z - at.y) / at.z, nz) * this.size[1] + clamp(Math.sqrt(Math.max(0, (y - 1.5) / at.w)) * (ny - 1) + 0.5, ny)) * this.size[0] + clamp((x - at.x) / at.z, nx)) * 4];
    const bright = (open / 128) * ((dayLow.value.g + dayTop.value.g) * 0.5 + daySun.value.g * 0.3) + dayLow.value.g * 0.12;
    // Eyes open further at the bottom of a deep street than on a roof, or noon would be dusk down there.
    return (bright * bright) / (bright + 0.35);
  }
  private size: [number, number] = [1, 1];
  private own: Area['grids'] = [];

  private *measure(area: Area, solids: readonly Solid[], own: Uint8Array | null, mx: number, mz: number): Generator<void, () => void> {
    const half = area.mile ? 850 : 260;
    const cell = area.mile ? 5 : 4;
    const n = Math.ceil((half * 2) / cell);
    const at = [mx - half, mz - half] as const;
    const mile = yield* openingSky(solids, at, cell, n);
    yield;
    const { grids } = area;
    const [{ nx, ny }] = grids;
    const layers = own ? own.length / (nx * ny * 4) : 0;
    const [w, h, d] = [Math.max(n, own ? nx : 0), Math.max(LAYERS, own ? ny : 0), n + (own ? 1 + layers : 0)];
    const all = new Uint8Array(w * h * d * 4).fill(128);
    for (let z = 0; z < n; z++) for (let y = 0; y < LAYERS; y++) all.set(mile.subarray((z * LAYERS + y) * n * 4, (z * LAYERS + y + 1) * n * 4), (z * h + y) * w * 4);
    if (own) for (let z = 0; z < layers; z++) for (let y = 0; y < ny; y++) all.set(own.subarray((z * ny + y) * nx * 4, (z * ny + y + 1) * nx * 4), ((n + 1 + z) * h + y) * w * 4);
    const t = new Data3DTexture(all, w, h, d);
    t.format = RGBAFormat;
    t.type = UnsignedByteType;
    t.minFilter = t.magFilter = LinearFilter;
    t.needsUpdate = true;
    return () => {
      [this.open, this.size, this.own] = [all, [w, h], grids];
      dayPictures.dayOpen.value?.dispose();
      dayPictures.dayOpen.value = t;
      dayPlain.dayAt.value.set(at[0], at[1], cell, HIGH);
      dayPlain.dayMany.value.set(n, LAYERS, n, own ? 1 : 0);
    };
  }
}

function still(g: BufferGeometry): Mesh {
  const m = new Mesh(g, flat);
  m.frustumCulled = false;
  m.matrixAutoUpdate = false;
  return m;
}
/** Boxes without a floor, in one mesh. */
function blocksOf(solids: readonly Solid[]): BufferGeometry {
  const many = solids.reduce((n, s) => n + (s.plan ? s.plan.length / 2 : 4), 0);
  const place = new Float32Array(many * 6), index = new Uint32Array(many * 9 - solids.length * 6);
  let [at, put] = [0, 0];
  for (const { x0, z0, x1, z1, y0 = -3, y1, plan = [x0, z0, x1, z0, x1, z1, x0, z1] } of solids) {
    const n = plan.length / 2, first = at / 3;
    for (const y of [y0, y1]) for (let k = 0; k < n; k++) { place.set([plan[k * 2], y, plan[k * 2 + 1]], at); at += 3; }
    for (let k = 0; k < n; k++) {
      const m = (k + 1) % n;
      index.set([k, k + n, m + n, k, m + n, m].map((v) => v + first), put);
      put += 6;
      if (k > 1) { index.set([n, n + k, n + k - 1].map((v) => v + first), put); put += 3; }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(place, 3));
  g.setIndex(new BufferAttribute(index, 1));
  return g;
}

/** Whether a point is in an outline without dents, whichever way round that goes. */
function holds(q: readonly number[], x: number, z: number): boolean {
  let [low, high] = [false, false];
  for (let k = 0; k < q.length; k += 2) {
    const m = (k + 2) % q.length, side = (q[m] - q[k]) * (z - q[k + 1]) - (q[m + 1] - q[k + 1]) * (x - q[k]);
    if (side > 0) high = true;
    else if (side < 0) low = true;
    if (low && high) return false;
  }
  return true;
}

/** Anything that keeps the sky out, as an upright box. */
export interface Solid { x0: number; z0: number; x1: number; z1: number; y1: number; y0?: number; /** Its outline from above, without dents, where it stands at an angle. */ plan?: readonly number[] }

/**
 * How open the sky is over a city of boxes: for every cell, how high the houses stand in sixteen directions. Four numbers a cell, as light from
 * an even sky falls on a surface that faces n: the first plus the other three along n.
 */
export const openSky = (solids: readonly Solid[], at: readonly [number, number], cell: number, n: number): Uint8Array => whole(openingSky(solids, at, cell, n));
/** The same in small steps. */
function* openingSky(solids: readonly Solid[], [ax, az]: readonly [number, number], cell: number, n: number): Generator<void, Uint8Array> {
  const tops = new Float32Array(n * n);
  for (const s of solids) {
    if (s.y1 < 2.5) continue;
    const [i0, i1] = [Math.max(0, Math.round((s.x0 - ax) / cell)), Math.min(n, Math.round((s.x1 - ax) / cell))];
    const [k0, k1] = [Math.max(0, Math.round((s.z0 - az) / cell)), Math.min(n, Math.round((s.z1 - az) / cell))];
    for (let k = k0; k < k1; k++) for (let i = i0; i < i1; i++) if (tops[k * n + i] < s.y1 && (!s.plan || holds(s.plan, ax + (i + 0.5) * cell, az + (k + 0.5) * cell))) tops[k * n + i] = s.y1;
  }
  const heights = Array.from({ length: LAYERS }, (_, j) => 1.5 + HIGH * (j / (LAYERS - 1)) ** 2);
  const sums = new Float32Array(LAYERS * n * n * 4);
  const steps = [1, 2, 3, 4, 5, 7, 9, 12, 16, 21, 28, 38];
  const most = new Float32Array(LAYERS);
  for (let w = 0; w < WAYS; w++) {
    const a = ((w + 0.5) / WAYS) * Math.PI * 2;
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    const offs = steps.map((s) => [Math.round(dx * s), Math.round(dz * s), 1 / (s * cell)] as const);
    for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) {
      if (i === 0 && k % 16 === 15) yield;
      most.fill(0);
      for (const [ox, oz, over] of offs) {
        const [x, z] = [i + ox, k + oz];
        if (x < 0 || z < 0 || x >= n || z >= n) break;
        const top = tops[z * n + x];
        for (let j = 0; j < LAYERS && heights[j] < top; j++) {
          const t = (top - heights[j]) * over;
          if (t > most[j]) most[j] = t;
        }
      }
      for (let j = 0; j < LAYERS; j++) {
        const t = most[j];
        const c = 1 / Math.sqrt(1 + t * t);
        const s = t * c;
        const side = (Math.acos(c) - Math.PI / 2 + s * c) * -0.5;
        const o = ((k * LAYERS + j) * n + i) * 4;
        sums[o] += (1 - s) / 2;
        sums[o + 1] += dx * side;
        sums[o + 2] += (c * c) / 2;
        sums[o + 3] += dz * side;
      }
    }
  }
  // Places inside a house take after the street beside it, or its walls would be dark.
  const held = (i: number, j: number, k: number): boolean => tops[k * n + i] > heights[j] + 0.5;
  const out = new Uint8Array(sums.length);
  for (let k = 0; k < n; k++) for (let j = 0; j < LAYERS; j++) for (let i = 0; i < n; i++) {
    if (i + j === 0 && k % 16 === 15) yield;
    const o = ((k * LAYERS + j) * n + i) * 4;
    let [a, b, c, d] = [sums[o], sums[o + 1], sums[o + 2], sums[o + 3]];
    if (held(i, j, k)) {
      a = b = c = d = 0;
      let many = 0;
      for (let z = Math.max(0, k - 2); z <= Math.min(n - 1, k + 2); z++) for (let x = Math.max(0, i - 2); x <= Math.min(n - 1, i + 2); x++) if (!held(x, j, z)) {
        const q = ((z * LAYERS + j) * n + x) * 4;
        a += sums[q];
        b += sums[q + 1];
        c += sums[q + 2];
        d += sums[q + 3];
        many++;
      }
      if (many) [a, b, c, d] = [a / many, b / many, c / many, d / many];
      else [a, c] = [WAYS * 0.25, WAYS * 0.25];
    }
    out[o] = Math.min(255, (a / WAYS) * 255);
    out[o + 1] = ((b / WAYS) * 0.5 + 0.5) * 255;
    out[o + 2] = ((c / WAYS) * 0.5 + 0.5) * 255;
    out[o + 3] = ((d / WAYS) * 0.5 + 0.5) * 255;
  }
  return out;
}
