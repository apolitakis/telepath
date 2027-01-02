import { AdditiveBlending, BufferAttribute, BufferGeometry, ConeGeometry, DynamicDrawUsage, GLSL3, Group, InstancedMesh, Matrix4, Mesh, Points, Quaternion, ShaderMaterial, Sphere, Vector3, type IUniform, type WebGLRenderer } from 'three';
import {
  airliner, BEACONS, blades, buoy, BUOYS, containerShip, CRANE_X, CRANES, ferry, HUB, Kit, LIGHTS, MILLS, planeAt, PLANES, RADAR, REGIONS, regionOf, shipAt, SHIPS, STUFF, trolley, tug, WHEEL, WHEEL_AT, wheelCabin, wheelRim,
  type Glow, type Pose, type Region,
} from '../content/city/shore/index.ts';
import { landAt, shore, tileAt } from '../content/city/index.ts';
import { placed } from '../content/district.ts';
import type { Mile } from '../content/mile/index.ts';
import { base, ROOMS } from '../lab/art/grow/glass.ts';
import { mileUniforms } from './mile-light.ts';
import { rainOf } from './signage.ts';
import { nightUniforms } from './night-paint.ts';
import { SHORE, shoreChart, WATER } from './water.ts';

/** How far off it still shows through the smog, by the setting for small things, in meters. Lamps show a little farther. */
const FAR = [2200, 3000, 3800];

/** Copies of one thing that move, such as planes or the cabins of the big wheel. */
interface Mover { mesh: InstancedMesh; glows: readonly Glow[]; place: (n: number, seconds: number, out: Matrix4) => boolean; reach: number; many: number }

/**
 * Everything along the sea that content/city/shore builds: one mesh for each place, and copies for what moves. Planes come and go and ships sail
 * by the clock, so all of it is where it belongs whenever somebody looks.
 */
export class Shore {
  readonly group = new Group();
  private readonly uniforms: Record<string, IUniform>;
  private readonly paint: ShaderMaterial;
  private readonly flat: ShaderMaterial;
  private readonly lamps: ShaderMaterial;
  private readonly mirrored: ShaderMaterial;
  private readonly beams: InstancedMesh;
  private readonly places = new Map<Region, { all: Group; middle: Vector3 }>();
  /** Plans whose street lamps aren't up yet. */
  private waiting: Mile[] = [];
  private movers: Mover[] | null = null;
  private sparks: Points | null = null;

  constructor(renderer: WebGLRenderer) {
    this.uniforms = { ...mileUniforms, rain: { value: rainOf(renderer) }, seconds: { value: 0 }, squeeze: { value: 0 } };
    this.paint = surface(this.uniforms, false);
    this.flat = surface(this.uniforms, true);
    this.lamps = glowing(this.uniforms);
    this.mirrored = streaks(this.uniforms);
    this.beams = beams(this.uniforms);
    this.group.add(this.beams);
  }

  /** Call it once a frame. Builds at most one place in a frame, or all that is near with `whole`. */
  update(eye: Vector3, level: number, seconds: number, whole = false): void {
    this.uniforms.seconds.value = seconds;
    const far = FAR[level];
    let built = false;
    for (const r of REGIONS) {
      const [x0, z0, x1, z1] = r.at, away = Math.hypot(Math.max(x0 - eye.x, 0, eye.x - x1), Math.max(z0 - eye.z, 0, eye.z - z1), Math.max(0, eye.y - 60));
      let p = this.places.get(r);
      if (!p && away < far && (!built || whole)) {
        built = true;
        this.places.set(r, (p = { all: this.put(r), middle: new Vector3() }));
      }
      if (p) p.all.visible = away < far;
    }
    if (!this.movers && (!built || whole)) this.begin();
    this.move(eye, far, seconds);
  }

  private put(r: Region): Group {
    const m = regionOf(r), all = new Group(), mesh = new Mesh(shapeOf(m), r.flat ? this.flat : this.paint);
    m.drop();
    if (r.flat) mesh.renderOrder = 1;
    all.add(mesh);
    if (m.glows.length) all.add(...this.shining(m.glows));
    this.group.add(all);
    return all;
  }

  /** Lamps and their streaks in the water. */
  private shining(glows: readonly Glow[]): Points[] {
    const g = lampsOf(glows), [lamp, streak] = [new Points(g, this.lamps), new Points(g, this.mirrored)];
    // A streak is never where its lamp is.
    streak.frustumCulled = false;
    return [lamp, streak];
  }
  /** The street lamps of all tiles as one sees them from far off, for good, once the `last` ones are known. */
  lanterns(plans: readonly Mile[], last: boolean): void {
    this.waiting.push(...plans);
    if (!last) return;
    const glows = this.waiting.flatMap((p) => p.lamps).map(({ x, z, turn, color }): Glow => { const [u, v] = placed(x, z, turn, 0, 1.99); return { at: [u, 6.9, v], color, size: 1.25, every: -1 }; });
    const wet = glows.filter(({ at: [x, , z] }) => { const [i, j] = tileAt(x, z); return shore(x, z) < 45 || ([[-45, 0], [45, 0], [0, -45], [0, 45]] as const).some(([a, b]) => { const t = tileAt(x + a, z + b); return (t[0] !== i || t[1] !== j) && landAt(...t) === 'sea'; }); });
    if (glows.length) this.group.add(new Points(lampsOf(glows), this.lamps));
    this.waiting = [];
    if (wet.length) { const streak = new Points(lampsOf(wet), this.mirrored); streak.frustumCulled = false; this.group.add(streak); }
  }

  private begin(): void {
    const made = (make: (m: Kit) => void): Kit => { const m = new Kit(); make(m); return m; };
    const q = new Quaternion(), turn = new Matrix4(), one = new Vector3(1, 1, 1), at = new Vector3(), [X, Y, Z] = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)];
    const posed = (p: Pose | null, out: Matrix4): boolean => {
      if (!p) return false;
      out.compose(at.set(p.x, p.y, p.z), q.setFromAxisAngle(Y, p.yaw), one).multiply(turn.makeRotationAxis(X, p.pitch)).multiply(turn.makeRotationAxis(Z, -p.roll));
      return true;
    };
    const list: Mover[] = [];
    const add = (m: Kit, many: number, reach: number, place: Mover['place']): void => {
      const mesh = new InstancedMesh(shapeOf(m), this.paint, many);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.frustumCulled = false;
      list.push({ mesh, glows: m.glows, place, reach, many });
      this.group.add(mesh);
    };
    // Lamps under the wings and at the nose, which one sees long before the plane.
    add(made((m) => { airliner(m); for (const x of [-2.2, 2.2]) m.glow([x, 3, -18], 0xfff6e4, 7); }), PLANES, 0, (n, s, out) => posed(planeAt(n, s), out));
    for (const [kind, build] of [['ferry', ferry], ['tug', (m: Kit) => tug(m, 0x9a3a26)], ['freighter', (m: Kit) => containerShip(m, 0x2c4a3e, 77)]] as const) {
      const own = SHIPS.flatMap((s, n) => (s.kind === kind ? [n] : []));
      add(made(build), own.length, 0, (n, s, out) => posed(shipAt(own[n], s), out));
    }
    add(made(wheelRim), 1, 0, (_, s, out) => { out.makeRotationZ(s * 0.021).setPosition(WHEEL_AT.x, WHEEL_AT.y, WHEEL_AT.z); return true; });
    add(made(wheelCabin), WHEEL.cabins, 0, (n, s, out) => { const a = s * 0.021 + (n / WHEEL.cabins) * Math.PI * 2; out.makeTranslation(WHEEL_AT.x + Math.cos(a) * WHEEL.r, WHEEL_AT.y + Math.sin(a) * WHEEL.r, WHEEL_AT.z); return true; });
    add(made(blades), MILLS.length, 0, (n, s, out) => { out.makeRotationZ(-s * (0.62 + (n % 3) * 0.05) - n * 1.7).setPosition(MILLS[n][0], HUB, MILLS[n][1] + 4.5); return true; });
    add(made((m) => { m.use('paint', 0xb5452a).box(-4.4, 0, -0.5, 4.4, 2.6, 0.1).use('steel', 0x3a3e40).box(-4.2, 0.2, 0.1, 4.2, 2.4, 0.3).use('steel', 0x7d8486).tube([0, -1, 0], [0, 0.4, 0], 0.4); }), 1, 0, (_, s, out) => { out.makeRotationY(s * 1.5).setPosition(...RADAR); return true; });
    add(made((m) => trolley(m, 0x6a3a2a)), CRANES.length, 0, (n, s, out) => {
      // Out over the ship, down, back over the quay, and so on, with a rest at each end.
      const t = (s / 46 + n * 0.37) % 1, u = t < 0.35 ? t / 0.35 : t < 0.5 ? 1 : t < 0.85 ? 1 - (t - 0.5) / 0.35 : 0, e = u * u * (3 - 2 * u);
      out.makeTranslation(CRANE_X - 8 + e * 50, 0, CRANES[n].z);
      return true;
    });
    for (const red of [true, false]) {
      const own = BUOYS.filter((b) => b.red === red);
      add(made((m) => buoy(m, red ? 0xa8281c : 0x1c7a48)), own.length, 0, (n, s, out) => { const { x, z } = own[n]; return posed({ x, y: WATER + 0.14 * Math.sin(s * 1.1 + n), z, yaw: n, pitch: 0.06 * Math.sin(s * 0.9 + n * 2), roll: 0.07 * Math.sin(s * 0.7 + n * 3) }, out); });
    }
    const g = lampsOf(list.flatMap(({ glows, many: n }) => Array.from({ length: n }, () => glows).flat()));
    (g.getAttribute('position') as BufferAttribute).setUsage(DynamicDrawUsage);
    this.sparks = new Points(g, this.lamps);
    this.sparks.frustumCulled = false;
    const streak = new Points(g, this.mirrored);
    streak.frustumCulled = false;
    this.group.add(this.sparks, streak);
    this.movers = list;
  }

  private readonly matrix = new Matrix4();
  private readonly point = new Vector3();
  private move(eye: Vector3, far: number, seconds: number): void {
    const { matrix, point } = this;
    BEACONS.forEach((b, n) => this.beams.setMatrixAt(n, matrix.makeRotationY((seconds / b.turn) * Math.PI * 2).setPosition(b.x, LIGHTS[b.kind], b.z)));
    this.beams.instanceMatrix.needsUpdate = true;
    if (!this.movers || !this.sparks) return;
    const spots = this.sparks.geometry.getAttribute('position') as BufferAttribute;
    let k = 0;
    for (const { mesh, glows, place, many } of this.movers) {
      let count = 0;
      for (let n = 0; n < many; n++) {
        const there = place(n, seconds, matrix);
        point.setFromMatrixPosition(matrix);
        const near = there && point.distanceTo(eye) < far;
        if (near) mesh.setMatrixAt(count++, matrix);
        for (const { at } of glows) {
          if (there) point.set(...at).applyMatrix4(matrix);
          else point.set(0, -900, 0);
          spots.setXYZ(k++, point.x, point.y, point.z);
        }
      }
      mesh.count = count;
      mesh.visible = count > 0;
      mesh.instanceMatrix.needsUpdate = true;
    }
    spots.needsUpdate = true;
  }
}

function shapeOf(m: Kit): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(m.position), 3));
  g.setAttribute('normal', new BufferAttribute(Int8Array.from(m.normal, (v) => Math.round(v * 127)), 3, true));
  g.setAttribute('paint', new BufferAttribute(new Uint8Array(m.color), 4));
  g.setAttribute('along', new BufferAttribute(new Float32Array(m.uv), 2));
  g.setIndex(new BufferAttribute(m.position.length / 3 > 65535 ? new Uint32Array(m.index) : new Uint16Array(m.index), 1));
  g.computeBoundingSphere();
  return g;
}
function lampsOf(glows: readonly Glow[]): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(glows.flatMap((w) => [...w.at])), 3));
  g.setAttribute('hue', new BufferAttribute(new Uint8Array(glows.flatMap(({ color }) => [(color >> 16) & 255, (color >> 8) & 255, color & 255, 255])), 4, true));
  g.setAttribute('how', new BufferAttribute(new Float32Array(glows.flatMap(({ size, every, at }) => [size, every, (at[0] * 0.013 + at[2] * 0.017) % 1])), 3));
  g.computeBoundingSphere();
  g.boundingSphere ??= new Sphere(new Vector3(), 1e5);
  return g;
}

const is = (name: (typeof STUFF)[number]): string => `kind == ${STUFF.indexOf(name)}`;
/** One paint for everything, so each place is one draw. What a piece is made of comes with its corners. */
function surface(uniforms: Record<string, IUniform>, flat: boolean): ShaderMaterial {
  return new ShaderMaterial({
    glslVersion: GLSL3, uniforms, ...(flat ? { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 } : {}),
    vertexShader: /* glsl */ `
      in vec4 paint; in vec2 along;
      out vec3 vWorld, vN; out vec2 vAlong; flat out vec4 vPaint;
      void main() {
        mat4 place = modelMatrix;
        #ifdef USE_INSTANCING
          place = modelMatrix * instanceMatrix;
        #endif
        vec4 w = place * vec4(position, 1.0);
        vWorld = w.xyz; vN = mat3(place) * normal; vAlong = along; vPaint = paint;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (w.xyz - cameraPosition), 1.0);
      }`,
    fragmentShader: /* glsl */ `${base(true)}
      in vec3 vWorld, vN; in vec2 vAlong; flat in vec4 vPaint;
      ${ROOMS}
      float cover(float x, float lo, float hi, float w) { return clamp((min(x + w * 0.5, hi) - max(x - w * 0.5, lo)) / max(w, 1e-5), 0.0, 1.0); }
      void main() {
        int kind = int(vPaint.a + 0.5);
        vec3 tone = vPaint.rgb / 255.0, color = tone * tone * (0.7 + 0.3 * tone);
        // Nothing out here is as clean as its paint was once. Lamps keep their color.
        if (!(${is('lamp')} || ${is('blink')})) color = mix(vec3(dot(color, vec3(0.3, 0.59, 0.11))), color, 0.72);
        vec3 flatN = normalize(vN), n = flatN, v = normalize(cameraPosition - vWorld), glow = vec3(0.0);
        float far = distance(cameraPosition, vWorld), rough = 0.5, metal = 0.0, open = 1.0;
        vec2 fine = fwidth(vAlong);
        vec2 wall = abs(flatN.y) > 0.6 ? vWorld.xz : vec2(dot(vWorld.xz, normalize(vec2(-flatN.z, flatN.x) + 1e-4)), vWorld.y);
        float cloud = value(wall / 2.3, ivec2(9999), 3), streak = value(vec2(wall.x * 1.9, wall.y * 0.16), ivec2(9999), 7);
        if (${is('lamp')} || ${is('blink')}) {
          float on = ${is('blink')} ? pow(0.5 + 0.5 * sin(seconds * 3.0 + vWorld.x * 0.1 + vWorld.z * 0.07), 6.0) : 1.0;
          result = vec4(hazed(color * (0.05 + on * mix(4.5, 2.2, dayHow.x)), vWorld, cameraPosition), 1.0);
          return;
        }
        if (${is('concrete')}) {
          rough = 0.82;
          vec2 seam = abs(fract(wall / vec2(4.8, 2.4)) - 0.5) * vec2(4.8, 2.4), w = fwidth(wall);
          float joint = max(cover(2.4 - seam.x, -0.02, 0.02, w.x), cover(1.2 - seam.y, -0.02, 0.02, w.y));
          color *= (0.62 + 0.6 * cloud) * (1.0 - 0.35 * joint) * (abs(flatN.y) > 0.6 ? 1.0 : 0.72 + 0.5 * streak);
          // Where the tide stands it is black and green.
          float tide = smoothstep(${(WATER + 1.5).toFixed(2)}, ${(WATER + 0.5).toFixed(2)}, vWorld.y + 0.5 * cloud);
          color = mix(color, vec3(0.016, 0.022, 0.011), tide * 0.9); rough = mix(rough, 0.25, tide);
        } else if (${is('rock')}) { rough = 0.9; color *= 0.55 + 0.9 * cloud; float tide = smoothstep(${(WATER + 1.9).toFixed(2)}, ${(WATER + 0.7).toFixed(2)}, vWorld.y + 0.6 * cloud); color = mix(color, vec3(0.012, 0.016, 0.01), tide * 0.85); rough = mix(rough, 0.2, tide); }
        else if (${is('steel')}) { rough = 0.42; color *= 0.75 + 0.4 * cloud; float rust = smoothstep(0.62, 0.8, 0.5 * cloud + 0.6 * streak); color = mix(color, vec3(0.10, 0.038, 0.014), rust * 0.6); rough += 0.3 * rust; }
        else if (${is('ribbed')}) {
          float w = fine.x / 0.28, wave = vAlong.x / 0.28 * 6.2831853, k = 1.0 - smoothstep(0.25, 0.6, w);
          vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), abs(flatN.y) > 0.9 ? vec3(0.0, 0.0, 1.0) : flatN));
          n = normalize(flatN + side * clamp(sin(wave) * 1.8, -0.8, 0.8) * k); open = 1.0 - 0.25 * k * smoothstep(0.0, -1.0, cos(wave));
          float rust = smoothstep(0.62, 0.82, 0.55 * cloud + 0.6 * streak);
          color = mix(color * (0.8 + 0.35 * cloud), vec3(0.09, 0.035, 0.014), rust * 0.55); rough = 0.5 + 0.3 * rust;
        } else if (${is('hull')}) {
          rough = 0.45; color *= 0.8 + 0.3 * cloud;
          float seam = cover(fract(vWorld.y / 2.6), 0.0, 0.02, fwidth(vWorld.y) / 2.6); color *= 1.0 - 0.3 * seam;
          float rust = smoothstep(0.6, 0.8, streak * 0.75 + cloud * 0.35); color = mix(color, vec3(0.11, 0.042, 0.016), rust * 0.7);
          float low = smoothstep(${(WATER + 1.1).toFixed(2)}, ${(WATER + 1.0).toFixed(2)}, vWorld.y); color = mix(color, vec3(0.13, 0.02, 0.014) * (0.7 + 0.5 * cloud), low);
        } else if (${is('marking')}) { rough = 0.6; color *= 0.5 + 0.7 * smoothstep(0.25, 0.6, cloud); }
        else if (${is('paint')}) { rough = 0.4; color *= 0.82 + 0.25 * cloud; color *= 1.0 - 0.28 * smoothstep(0.55, 0.8, streak); }
        else if (${is('rooms')} || ${is('glass')}) {
          bool all_ = ${is('glass')};
          vec2 size = all_ ? vec2(2.0, 3.6) : vec2(2.4, 3.0), cell = vAlong / size, w = fine / size, in_ = fract(cell);
          ivec2 id = ivec2(floor(cell)); int sd = int(floor(vWorld.x / 60.0) * 7.0 + floor(vWorld.z / 60.0) * 31.0);
          float pane = abs(flatN.y) > 0.6 ? 0.0 : all_ ? cover(in_.x, 0.03, 0.97, w.x) * cover(in_.y, 0.03, 0.97, w.y) : cover(in_.x, 0.16, 0.84, w.x) * cover(in_.y, 0.3, 0.82, w.y);
          vec3 rooms;
          if (all_) {
            // A hall lit from end to end: brighter under its ceiling, with people and desks dark before it.
            float up = fract(vWorld.y / 7.4), crowd = value(vec2(wall.x * 1.3, floor(vWorld.y / 7.4) * 9.0), ivec2(9999), 11);
            rooms = color * (0.5 + 0.9 * up) * (0.7 + 0.5 * value(wall / 9.0, ivec2(9999), 5)) * mix(1.0, smoothstep(0.02, 0.24 + 0.1 * crowd, up), step(0.55, crowd));
          } else { RoomLight one = roomLight(1, id, sd, 0.6); rooms = mix(warmth(one.tone) * one.lamp, vec3(0.9, 0.66, 0.42) * 0.3, clamp(max(w.x, w.y) - 0.6, 0.0, 1.0)); }
          color = all_ ? vec3(0.03) : color * (0.8 + 0.3 * cloud); rough = mix(0.6, 0.08, pane);
          color = mix(color, vec3(0.006), pane);
          glow = rooms * pane * mix(0.9, 0.35, dayHow.x);
        }
        vec3 c = shade(vWorld, flatN, n, v, color, rough, metal, open, 1.0);
        // Masts stand much higher than street lamps, so their light also gets to the upper parts of what is big.
        float y = max(vWorld.y, 0.0);
        c += color * (mileAt(vWorld.xz + flatN.xz * 6.0, 3.0) * (0.35 + 0.3 * flatN.y) * smoothstep(3.0, 9.0, y) + mileAt(vWorld.xz, 5.0) * 0.25) * exp(-y / 34.0) * open;
        c += color * sunOn(vWorld, n);
        result = vec4(hazed(c + glow, vWorld, cameraPosition), 1.0);
      }`,
  });
}

/** Lamps as one sees them through smog: a small hard middle and a wide soft ring, never smaller than a pixel or so. */
function glowing(uniforms: Record<string, IUniform>): ShaderMaterial {
  return new ShaderMaterial({
    glslVersion: GLSL3, uniforms, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: /* glsl */ `
      in vec4 hue; in vec3 how;
      uniform float seconds;
      out vec3 vWorld; flat out vec3 vHue; flat out float vFaint;
      void main() {
        vWorld = position;
        vec3 at = mat3(viewMatrix) * (position - cameraPosition);
        // A step toward the eye, so a lamp isn't cut in half by what it hangs on.
        float far = length(at);
        gl_Position = projectionMatrix * vec4(at * (1.0 - min(0.6 / far, 0.3)), 1.0);
        float pixels = projectionMatrix[1][1] * 540.0, size = how.x * (1.0 + far / 420.0) * pixels / max(far, 1.0);
        gl_PointSize = clamp(size, 3.0, 110.0);
        vFaint = min(1.0, size / 2.0) * (how.x > 90.0 ? 0.0 : 1.0) * smoothstep(0.0, 4.0, far);
        if (how.y > 0.0) vFaint *= exp(-7.0 * fract(seconds / how.y + how.z)) * 1.6 + 0.04;
        // Street lamps stand there as they are when you come close.
        if (how.y < 0.0) vFaint *= smoothstep(70.0, 190.0, far);
        vHue = hue.rgb * hue.rgb;
      }`,
    fragmentShader: /* glsl */ `${base(true)}
      in vec3 vWorld; flat in vec3 vHue; flat in float vFaint;
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0, cloud;
        if (r > 1.0) discard;
        float thick = hazeBetween(cameraPosition, vWorld, cloud) * mix(1.0, dayHow.w, step(0.001, dayHow.x));
        float core = smoothstep(0.24, 0.1, r) * 4.2, ring = (1.0 - r) * (1.0 - r) * 0.34;
        result = vec4(squeezed((vHue * (core + ring) + core * 0.35 * vHue.g) * vFaint * exp(-thick * 0.5) * mix(1.0, 0.25, dayHow.x)), 1.0);
      }`,
  });
}

/**
 * The same lamps in the water: a long trembling streak below each, where the line from the lamp to the eye touches it. Lamps whose streak would
 * lie on land have none. The picture that water mirrors close by holds only what is large, so this also works there, but weaker.
 */
function streaks(uniforms: Record<string, IUniform>): ShaderMaterial {
  return new ShaderMaterial({
    glslVersion: GLSL3, uniforms: { ...uniforms, wetOn: nightUniforms.wetOn, shores: { value: shoreChart() } }, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: /* glsl */ `
      in vec4 hue; in vec3 how;
      uniform float seconds, wetOn; uniform sampler2D shores;
      out vec3 vWorld; flat out vec4 vHue; flat out float vSeed;
      ${SHORE}
      void main() {
        float up = cameraPosition.y - (${WATER.toFixed(2)}), high = position.y - (${WATER.toFixed(2)});
        vec3 hit = mix(cameraPosition, vec3(position.x, ${(WATER * 2).toFixed(2)} - position.y, position.z), up / max(up + high, 0.01));
        vWorld = hit;
        vec3 to = hit - cameraPosition;
        float far = length(to), all_ = far * (1.0 + high / max(up, 0.1)), pixels = projectionMatrix[1][1] * 540.0;
        bool dry = up < 0.2 || high < 0.2 || shoreAt(shores, hit.xz) > -0.4;
        // Waves lean by a few degrees, so a lamp smears over a part of the view that hardly depends on how far it is.
        gl_PointSize = clamp(pixels * (0.045 + 0.10 * up / far) + how.x * pixels / max(all_, 1.0), 6.0, 150.0);
        gl_Position = dry ? vec4(0.0, 0.0, 2.0, 1.0) : projectionMatrix * vec4((mat3(viewMatrix) * to) * (1.0 - min(0.4 / far, 0.2)), 1.0);
        float mirror = 0.04 + 0.96 * pow(1.0 - clamp(up / far, 0.0, 1.0), 5.0), much = min(1.6, how.x * 340.0 / max(all_, 40.0));
        if (how.y > 0.0) much *= exp(-7.0 * fract(seconds / how.y + how.z)) * 1.6 + 0.04;
        vHue = vec4(hue.rgb * hue.rgb, much * mirror * mix(1.0, 0.4, wetOn));
        vSeed = how.z * 97.0;
      }`,
    fragmentShader: /* glsl */ `${base(true)}
      in vec3 vWorld; flat in vec4 vHue; flat in float vSeed;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float row = gl_PointCoord.y * 17.0, a = value(vec2(row + seconds * 1.7, vSeed), ivec2(9999), 3), b = value(vec2(row * 2.3 - seconds * 2.3, vSeed + 9.0), ivec2(9999), 5), cloud;
        float x = (p.x + (a - 0.5) * 0.16 + (b - 0.5) * 0.07) / (0.045 + 0.05 * gl_PointCoord.y), y = p.y / 0.24;
        float c = exp(-x * x) * exp(-y * y) * smoothstep(0.25, 0.75, 0.5 * (a + b) + 0.12) * smoothstep(0.5, 0.35, max(abs(p.x), abs(p.y)));
        float thick = hazeBetween(cameraPosition, vWorld, cloud);
        result = vec4(squeezed(vHue.rgb * vHue.a * c * 1.5 * exp(-thick * 0.6) * mix(1.0, 0.2, dayHow.x)), 1.0);
      }`,
  });
}

/** What turns on top of a lighthouse: two long arms of lit smog. */
function beams(uniforms: Record<string, IUniform>): InstancedMesh {
  const long = 420, cone = (way: 1 | -1): BufferGeometry => new ConeGeometry(15, long, 28, 1, true).translate(0, -long / 2, 0).rotateZ(way * Math.PI / 2);
  const [a, b] = [cone(1), cone(-1)], g = new BufferGeometry(), n = a.getAttribute('position').count;
  for (const name of ['position', 'normal']) g.setAttribute(name, new BufferAttribute(new Float32Array([...a.getAttribute(name).array, ...b.getAttribute(name).array]), 3));
  g.setIndex([...a.index!.array, ...[...b.index!.array].map((i) => i + n)]);
  const mesh = new InstancedMesh(g, new ShaderMaterial({
    glslVersion: GLSL3, uniforms, transparent: true, depthWrite: false, blending: AdditiveBlending, side: 2,
    vertexShader: /* glsl */ `
      out vec3 vWorld, vN; out float vFar;
      void main() { vec4 w = instanceMatrix * vec4(position, 1.0); vWorld = w.xyz; vN = mat3(instanceMatrix) * normal; vFar = abs(position.x) / ${long.toFixed(1)}; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (w.xyz - cameraPosition), 1.0); }`,
    fragmentShader: /* glsl */ `${base(true)}
      in vec3 vWorld, vN; in float vFar;
      void main() {
        vec3 look = normalize(cameraPosition - vWorld); float cloud;
        float edge = abs(dot(normalize(vN), look)), thick = hazeBetween(cameraPosition, vWorld, cloud);
        float much = edge * edge * edge * pow(1.0 - vFar, 2.4) / (0.25 + 3.0 * vFar) * (0.7 + 0.6 * value(vWorld.xz / 17.0 + vWorld.y / 9.0, ivec2(9999), 3));
        result = vec4(squeezed(vec3(1.0, 0.93, 0.78) * much * 0.34 * exp(-thick * 0.8) * (1.0 - 0.93 * dayHow.x)), 1.0);
      }`,
  }), BEACONS.length);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.frustumCulled = false;
  return mesh;
}
