import { BufferAttribute, BufferGeometry, Color, CustomBlending, CylinderGeometry, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Matrix4, NormalBlending, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, Quaternion, ShaderMaterial, Vector3, type Material } from 'three';
import type { Space } from '../sim/solid.ts';
import { GRAIN } from './grain.ts';
import { LIGHT_PARS, shared, sharedBlock } from './light.ts';

/** What guns leave behind: brass and splinters on the ground, smoke in the air, holes in walls. See src/sim/guns.ts. */

const chance = (lo: number, hi: number): number => lo + Math.random() * (hi - lo);
const [m, q, s, a, n] = [new Matrix4(), new Quaternion(), new Vector3(), new Vector3(), new Vector3()];

interface Loose { at: Vector3; go: Vector3; turn: Quaternion; axis: Vector3; spin: number; size: number; still: boolean; fresh?: boolean }

/** Small hard things of one kind that fall, bounce and stay where they end up. */
export class Litter {
  readonly mesh: InstancedMesh;
  private readonly most: number;
  /** Half of how thick it is when it lies. */
  private readonly flat: number;
  /** Whether that grows with its size, as it does for stones and not for cases. */
  private readonly grows: boolean;
  private readonly all: Loose[] = [];
  private next = 0;

  constructor(shape: BufferGeometry, material: Material, most: number, flat: number, grows = false) {
    this.mesh = new InstancedMesh(shape, material, most);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.most = most;
    this.flat = flat;
    this.grows = grows;
  }

  clear(): void {
    this.all.length = this.next = this.mesh.count = 0;
  }

  add(at: Vector3, go: Vector3, spin: number, size = 1, turn?: Quaternion): void {
    const one: Loose = { at: at.clone(), go: go.clone(), turn: turn?.clone() ?? new Quaternion().random(), axis: new Vector3().randomDirection(), spin, size, still: false };
    this.all[this.next] = one;
    this.next = (this.next + 1) % this.most;
  }

  /** One that is stuck where it is, and never falls. */
  plant(at: Vector3, turn: Quaternion, size = 1): void {
    this.all[this.next] = { at: at.clone(), go: new Vector3(), turn: turn.clone(), axis: new Vector3(0, 1, 0), spin: 0, size, still: true, fresh: true };
    this.next = (this.next + 1) % this.most;
  }

  update(space: Space, dt: number): void {
    let moved = false;
    this.all.forEach((o, i) => {
      if (o.fresh) {
        o.fresh = false;
        moved = true;
        this.mesh.setMatrixAt(i, m.compose(o.at, o.turn, s.setScalar(o.size)));
      }
      if (o.still) return;
      moved = true;
      const flat = this.grows ? this.flat * o.size : this.flat;
      o.go.y -= 9.8 * dt;
      const far = o.go.length() * dt;
      a.copy(o.go).normalize();
      const hit = far > 1e-5 ? space.ray(o.at.x, o.at.y, o.at.z, a.x, a.y, a.z, far + flat, false) : null;
      if (hit) {
        n.set(hit.nx, hit.ny, hit.nz);
        o.at.addScaledVector(a, Math.max(0, hit.t - flat));
        const into = o.go.dot(n);
        // Most of the way back goes into noise, and a little into another tumble.
        o.go.addScaledVector(n, -into * 1.36).multiplyScalar(0.62);
        o.spin *= -0.55;
        o.axis.lerp(s.randomDirection(), 0.6).normalize();
        if (hit.ny > 0.5 && Math.abs(into) < 0.75) {
          o.still = true;
          // It lies flat, turned any way round.
          s.set(0, 0, 1).applyQuaternion(o.turn).setY(0);
          o.turn.setFromAxisAngle(n.set(0, 1, 0), Math.atan2(s.x, s.z));
        }
      } else o.at.addScaledVector(o.go, dt);
      if (!o.still) o.turn.premultiply(q.setFromAxisAngle(o.axis, o.spin * dt));
      if (o.at.y < -40) o.still = true;
      this.mesh.setMatrixAt(i, m.compose(o.at, o.turn, s.setScalar(o.size)));
    });
    this.mesh.count = this.all.length;
    this.mesh.visible = this.all.length > 0;
    if (moved) this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** Plain metal or plastic in the city's light. */
export function hard(color: number, rough: number, metal: number): ShaderMaterial {
  return new ShaderMaterial({
    side: 2, uniformsGroups: [sharedBlock], uniforms: { ...shared, tint: { value: new Color(color) }, rough: { value: rough }, metal: { value: metal } },
    vertexShader: /* glsl */ `
      varying vec3 vPlace, vNormal;
      void main() {
        mat4 to = modelMatrix;
        #ifdef USE_INSTANCING
          to = to * instanceMatrix;
        #endif
        vec4 p = to * vec4(position, 1.0);
        vPlace = p.xyz;
        vNormal = mat3(to) * normal;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (p.xyz - cameraPosition), 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 tint;
      uniform float rough, metal;
      varying vec3 vPlace, vNormal;
      ${LIGHT_PARS}
      void main() {
        vec3 n = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0), eye = cameraPosition - vPlace;
        float far = length(eye);
        vec3 look = eye / far, bounced = air(vPlace, n);
        vec3 f = mix(vec3(0.04), tint, metal) + 0.5 * pow(1.0 - max(0.0, dot(n, look)), 5.0);
        vec3 c = tint * (1.0 - metal) * (bounced + thoughts(vPlace, n));
        vec3 way = reflect(-look, n);
        c += f * (reflected(vPlace, way, rough, bounced) * 1.4 + thoughts(vPlace, way) * 2.0);
        gl_FragColor = vec4(hazed(c, far), 1.0);
      }`,
  });
}

/** An empty case: open in front, with a rim behind. Along z, 19 mm long. */
export function caseShape(): BufferGeometry {
  const parts = [new CylinderGeometry(0.0048, 0.0048, 0.019, 12, 1, true).rotateX(Math.PI / 2), new CylinderGeometry(0.0048, 0.0048, 0.0012, 12).rotateX(Math.PI / 2).translate(0, 0, 0.0095), new CylinderGeometry(0.0040, 0.0048, 0.001, 12, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.0083)];
  return together(parts);
}

/** A splinter of a plate: a bent sheet with a ragged edge, as thick as `thick`. Lies in x and z. */
export function splinterShape(size: number, thick: number, seed: number): BufferGeometry {
  const corners = 7;
  const bend = (x: number, z: number): number => (size * size - x * x - z * z) / (size * 2.6);
  const rim = Array.from({ length: corners }, (_, i) => {
    const t = ((i + 0.35 * Math.sin(seed * 9.1 + i * 3.7)) / corners) * Math.PI * 2;
    const r = size * (0.62 + 0.38 * Math.abs(Math.sin(seed * 5.3 + i * 12.9)));
    return [Math.cos(t) * r, Math.sin(t) * r * 0.72];
  });
  const place: number[] = [];
  const face = (...p: number[][]): void => void place.push(...p.flat());
  for (let i = 0; i < corners; i++) {
    const [[x0, z0], [x1, z1]] = [rim[i], rim[(i + 1) % corners]];
    const [y0, y1] = [bend(x0, z0), bend(x1, z1)];
    face([0, bend(0, 0) + thick, 0], [x1, y1 + thick, z1], [x0, y0 + thick, z0]);
    face([0, bend(0, 0), 0], [x0, y0, z0], [x1, y1, z1]);
    face([x0, y0, z0], [x0, y0 + thick, z0], [x1, y1 + thick, z1]);
    face([x0, y0, z0], [x1, y1 + thick, z1], [x1, y1, z1]);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(place), 3));
  g.computeVertexNormals();
  return g;
}

function together(parts: BufferGeometry[]): BufferGeometry {
  const flat = parts.map((p) => p.toNonIndexed());
  const out = new BufferGeometry();
  for (const name of ['position', 'normal']) out.setAttribute(name, new BufferAttribute(Float32Array.from(flat.flatMap((p) => [...p.getAttribute(name).array])), 3));
  return out;
}

const HOLES = 220;

/** Holes in walls, drawn a hair in front of them. */
export class Holes {
  readonly mesh: InstancedMesh;
  private readonly how = new InstancedBufferAttribute(new Float32Array(HOLES * 2), 2);
  private next = 0;
  private many = 0;

  constructor() {
    const g = new PlaneGeometry(1, 1);
    g.setAttribute('how', this.how);
    this.mesh = new InstancedMesh(g, new ShaderMaterial({
      uniformsGroups: [sharedBlock], uniforms: { ...shared }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6,
      blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
      vertexShader: /* glsl */ `
        attribute vec2 how;
        varying vec3 vPlace, vRight, vUp, vFacing;
        varying vec2 vAt;
        flat varying vec2 vHow;
        void main() {
          vec4 p = instanceMatrix * vec4(position, 1.0);
          vPlace = p.xyz;
          vRight = normalize(mat3(instanceMatrix) * vec3(1.0, 0.0, 0.0));
          vUp = normalize(mat3(instanceMatrix) * vec3(0.0, 1.0, 0.0));
          vFacing = normalize(mat3(instanceMatrix) * vec3(0.0, 0.0, 1.0));
          vAt = position.xy * 2.0;
          vHow = how;
          gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (p.xyz - cameraPosition), 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vPlace, vRight, vUp, vFacing;
        varying vec2 vAt;
        flat varying vec2 vHow;
        ${LIGHT_PARS}
        ${GRAIN}
        /** How deep a crater is at a place: a ragged bowl, and the hole itself. */
        float bowl(vec2 p) {
          float r = length(p), turn = atan(p.y, p.x), seed = vHow.x;
          float rag = r * (0.7 + 0.75 * soft(vec2(turn * 1.6 + seed, seed)) + 0.25 * soft(p * 9.0 + seed));
          return smoothstep(0.62, 0.16, rag) * 0.6 + smoothstep(0.17, 0.10, r);
        }
        void main() {
          float r = length(vAt), seed = vHow.x, turn = atan(vAt.y, vAt.x);
          if (r > 1.0) discard;
          if (vHow.y > 1.5) {
            // Glass: a small hole in a white star of cracks, and a few rings that tie them together.
            float w = fwidth(r) + 0.004, sum = 0.0;
            for (int i = 0; i < 11; i++) {
              float t = float(i) * 0.5712 + 0.35 * sin(seed * 3.1 + float(i) * 5.7);
              vec2 d = vec2(cos(t), sin(t));
              float off = dot(vAt, vec2(-d.y, d.x)) + 0.03 * sin(r * 11.0 + float(i) * 2.0 + seed), reach = 0.45 + 0.55 * hash1(vec2(float(i), seed));
              if (dot(vAt, d) > 0.0) sum += line(off, 0.004, w) * smoothstep(reach, reach * 0.6, r);
            }
            for (int i = 1; i < 4; i++) sum += line(r - float(i) * 0.12 - 0.03 * sin(turn * 5.0 + seed), 0.003, w) * step(0.35, soft(vec2(turn * 3.0 + seed, float(i)))) * 0.8;
            float hole = smoothstep(0.045, 0.03, r), frost = smoothstep(0.16, 0.05, r) * 0.7;
            float a = clamp(max(sum * 0.7, frost), 0.0, 1.0) * (1.0 - hole);
            vec3 light = (air(vPlace, vFacing) + air(vPlace, -vFacing)) * 0.5 + thoughts(vPlace, vFacing);
            gl_FragColor = vec4((light * 0.75 + 0.02) * a, a * 0.55);
            return;
          }
          float h = bowl(vAt), e = 0.03;
          vec2 lean = vec2(h - bowl(vAt + vec2(e, 0.0)), h - bowl(vAt + vec2(0.0, e))) / e;
          vec3 n = normalize(vFacing - (vRight * lean.x + vUp * lean.y) * 0.33);
          float hole = smoothstep(0.18, 0.11, r), raw = smoothstep(0.05, 0.28, h);
          // Fresh stone is paler than the wall, dust lies round it, and soot where the bullet went in.
          vec3 paint = mix(vec3(0.11, 0.105, 0.10), vec3(0.30, 0.29, 0.27) * (0.6 + 0.7 * soft(vAt * 14.0 + seed)), raw);
          paint *= mix(1.0, 0.12, smoothstep(0.34, 0.12, r));
          float dust = smoothstep(1.0, 0.25, r) * (0.25 + 0.45 * soft(vAt * 4.0 + seed)) * 0.55;
          float cracked = 0.0;
          for (int i = 0; i < 4; i++) {
            float t = float(i) * 1.7 + seed * 2.3;
            vec2 d = vec2(cos(t), sin(t));
            if (dot(vAt, d) > 0.0) cracked = max(cracked, line(dot(vAt, vec2(-d.y, d.x)) + 0.06 * sin(r * 8.0 + seed + float(i)), 0.012, fwidth(r) + 0.01) * smoothstep(0.5 + 0.45 * hash1(vec2(float(i), seed)), 0.3, r) * step(0.3, r));
          }
          float a = max(max(raw, hole), max(dust, cracked * 0.85));
          vec3 c = mix(paint, vec3(0.01), max(hole, cracked * (1.0 - raw)));
          gl_FragColor = vec4(hazed(c * (air(vPlace, n) + thoughts(vPlace, n)), length(cameraPosition - vPlace)) * a, a);
        }`,
    }), HOLES);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    this.mesh.count = 0;
  }

  clear(): void {
    this.next = this.many = this.mesh.count = 0;
  }

  add(at: Vector3, facing: Vector3, glass = false): void {
    const i = this.next;
    this.next = (this.next + 1) % HOLES;
    this.many = Math.min(HOLES, this.many + 1);
    q.setFromUnitVectors(s.set(0, 0, 1), facing).multiply(new Quaternion().setFromAxisAngle(s.set(0, 0, 1), chance(0, 6.28)));
    const wide = glass ? chance(0.34, 0.52) : chance(0.13, 0.2);
    this.mesh.setMatrixAt(i, m.compose(a.copy(at).addScaledVector(facing, 0.004), q, s.setScalar(wide)));
    this.how.setXY(i, chance(0, 60), glass ? 2 : 1);
    this.mesh.count = this.many;
    this.mesh.instanceMatrix.needsUpdate = this.how.needsUpdate = true;
  }
}

interface Puff { at: Vector3; go: Vector3; age: number; life: number; from: number; to: number; much: number; color: Color; seed: number; rise: number }
const PUFFS = 96;

/** Small soft smoke that the large clouds are too coarse for: from a barrel, and dust out of a wall. */
export class Puffs {
  readonly mesh: InstancedMesh;
  private readonly paint: InstancedBufferAttribute;
  private readonly how: InstancedBufferAttribute;
  private readonly all: Puff[] = [];
  private readonly most: number;

  constructor(most = PUFFS) {
    this.most = most;
    this.paint = new InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(DynamicDrawUsage) as InstancedBufferAttribute;
    this.how = new InstancedBufferAttribute(new Float32Array(most * 2), 2).setUsage(DynamicDrawUsage) as InstancedBufferAttribute;
    const g = new PlaneGeometry(2, 2);
    g.setAttribute('paint', this.paint);
    g.setAttribute('how', this.how);
    this.mesh = new InstancedMesh(g, new ShaderMaterial({
      uniformsGroups: [sharedBlock], uniforms: { ...shared }, transparent: true, depthWrite: false, blending: NormalBlending, premultipliedAlpha: true,
      vertexShader: /* glsl */ `
        attribute vec4 paint;
        attribute vec2 how;
        varying vec2 vAt, vHow;
        varying vec4 vPaint;
        varying vec3 vPlace;
        void main() {
          vAt = position.xy; vHow = how; vPaint = paint;
          vec3 at = instanceMatrix[3].xyz;
          float size = length(instanceMatrix[0].xyz);
          vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          vPlace = at + (right * position.x + up * position.y) * size;
          gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vPlace - cameraPosition), 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vAt, vHow;
        varying vec4 vPaint;
        varying vec3 vPlace;
        ${LIGHT_PARS}
        ${GRAIN}
        void main() {
          float r = length(vAt);
          if (r > 1.0) discard;
          // how: its own number, and how old it is.
          vec2 p = vAt * 1.3 + vHow.x;
          float push = cloudy(p * 1.7 - vHow.y * 0.5);
          float fold = cloudy(p * 2.6 + push * 1.6 + vec2(0.0, -vHow.y * 0.9));
          float body = smoothstep(1.0, 0.1, r + (push - 0.5) * 0.9) * smoothstep(0.22 + vHow.y * 0.3, 0.85, fold);
          float a = body * vPaint.a;
          if (a < 0.003) discard;
          vec3 up = normalize(vec3(vAt.x * 0.6, 0.9, 0.0));
          vec3 light = air(vPlace, up) * 0.8 + air(vPlace, -up) * 0.4 + thoughts(vPlace, up) * 1.3;
          gl_FragColor = vec4(vPaint.rgb * light * (0.7 + 0.6 * fold) * a, a);
        }`,
    }), most);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 38;
  }

  clear(): void {
    this.all.length = 0;
  }

  add(at: Vector3, go: Vector3, from: number, to: number, life: number, much: number, color: Color, rise = 0.15): void {
    if (this.all.length >= this.most) this.all.shift();
    this.all.push({ at: at.clone(), go: go.clone(), age: 0, life, from, to, much, color, seed: chance(0, 60), rise });
  }

  update(dt: number): void {
    for (let i = this.all.length - 1; i >= 0; i--) if ((this.all[i].age += dt) >= this.all[i].life) this.all.splice(i, 1);
    this.all.forEach((o, i) => {
      o.go.multiplyScalar(Math.exp(-dt * 4.5));
      o.at.addScaledVector(o.go, dt);
      o.at.y += o.rise * dt;
      const k = o.age / o.life;
      const size = o.from + (o.to - o.from) * (1 - (1 - k) ** 2.4);
      this.mesh.setMatrixAt(i, m.makeScale(size, size, size).setPosition(o.at));
      this.paint.setXYZW(i, o.color.r, o.color.g, o.color.b, o.much * Math.min(1, k * 14) * (1 - k) ** 1.5);
      this.how.setXY(i, o.seed, k);
    });
    this.mesh.count = this.all.length;
    this.mesh.visible = this.all.length > 0;
    for (const x of [this.mesh.instanceMatrix, this.paint, this.how]) x.needsUpdate = true;
  }
}
