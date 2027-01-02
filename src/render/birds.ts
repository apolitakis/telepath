import { BufferGeometry, DynamicDrawUsage, Euler, Group, InstancedBufferAttribute, InstancedMesh, Material, Matrix4, MultiplyBlending, PlaneGeometry, Quaternion, ShaderMaterial, Sphere, Vector3, type Frustum } from 'three';
import type { Bird, Birds } from '../sim/birds.ts';
import { thing } from './things.ts';

/**
 * Pigeons, as they are in src/sim/birds.ts. Each of the two shapes from the forge is drawn in one call for the whole flock, and the graphics card moves
 * them: wings beat around the shoulder, with the hand a little late, and a head nods with each step and goes down to peck.
 */
export const BIRDS = ['pigeon', 'pigeonfly'] as const;
const ROOM = 96;
/** Meters up to which one sees feathers, and up to which one sees them at all. */
const NEAR = 9, FAR = 130, DARK = 30;

const PARS = /* glsl */ `
  attribute vec4 act;
  varying float vLook;`;
/** x: the beat, 0 to 1. y: how hard the wings work. z: how far down the head is. */
const MOVE = {
  pigeonfly: /* glsl */ `
    {
      float side = sign(transformed.x), out_ = max(0.0, abs(transformed.x) - 0.040);
      float a = act.x * 6.2832, arm = mix(0.16, 0.25 + 0.85 * sin(a), act.y), hand = mix(-0.10, 0.75 * sin(a - 1.1) - 0.15, act.y);
      // The arm turns around the shoulder, and the hand, from 15 centimeters out, around the wrist.
      float inner = min(out_, 0.110), outer = max(0.0, out_ - 0.110);
      if (out_ > 0.0) {
        float high = transformed.y - 0.014;
        vec2 at = vec2(0.040, 0.014) + inner * vec2(cos(arm), sin(arm)) + outer * vec2(cos(arm + hand), sin(arm + hand));
        float t = outer > 0.0 ? arm + hand : arm;
        transformed.xy = vec2((at.x - high * sin(t)) * side, at.y + high * cos(t));
        objectNormal = vec3(objectNormal.x * cos(t) - objectNormal.y * sin(t) * side, objectNormal.y * cos(t) + objectNormal.x * sin(t) * side, objectNormal.z);
      }
      transformed.y -= 0.012 * sin(a) * act.y;
    }`,
  pigeon: /* glsl */ `
    {
      float head = smoothstep(0.125, 0.185, transformed.y) * step(transformed.z, 0.0), front = smoothstep(0.03, -0.05, transformed.z);
      // The nod: the head stays where it is while the body goes on, and then jumps ahead.
      transformed.z += head * 0.016 * (act.y * (fract(act.x * 2.0) * 2.0 - 1.0));
      // Pecking, the whole bird tips forward over its feet, and the neck gets longer.
      float a = act.z * 0.95 * smoothstep(0.055, 0.085, transformed.y), c = cos(a), s = sin(a);
      vec2 p = transformed.yz - vec2(0.075, 0.0);
      transformed.yz = vec2(0.075, 0.0) + vec2(p.x * c + p.y * s, p.y * c - p.x * s) - vec2(head * act.z * 0.028, 0.0);
      objectNormal.yz = vec2(objectNormal.y * c + objectNormal.z * s, objectNormal.z * c - objectNormal.y * s);
      // One foot after the other.
      float foot = smoothstep(0.045, 0.0, transformed.y) * sign(transformed.x);
      transformed.z += foot * 0.016 * sin(act.x * 6.2832) * act.y;
    }`,
} as const;
/** Most are slate. Some are nearly black, some brown, and a few nearly white. */
const COAT = /* glsl */ `
  color *= t.rgb;
  {
    float gray = dot(color, vec3(0.33));
    color = vLook > 0.93 ? mix(vec3(gray), vec3(0.62, 0.60, 0.56), 0.8) : vLook > 0.80 ? vec3(gray) * vec3(0.98, 0.72, 0.56) : vLook > 0.62 ? color * 0.42 : color * (0.85 + 0.4 * vLook);
  }`;

interface Level { at: InstancedBufferAttribute; act: InstancedBufferAttribute; meshes: InstancedMesh[]; many: number }

export class Flocks {
  readonly group = new Group();
  private readonly levels: Record<(typeof BIRDS)[number], Level[]>;
  /** The dark under those that stand. */
  private readonly shade = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), darkness(), ROOM);

  constructor() {
    const made = (kind: (typeof BIRDS)[number]): Level[] => ['', '-far'].map((end) => {
      const at = new InstancedBufferAttribute(new Float32Array(16 * ROOM), 16).setUsage(DynamicDrawUsage), act = new InstancedBufferAttribute(new Float32Array(4 * ROOM), 4).setUsage(DynamicDrawUsage);
      const meshes = thing(kind + end).map(({ shape, material }) => {
        const g = new BufferGeometry();
        for (const [name, a] of Object.entries(shape.attributes)) g.setAttribute(name, a);
        g.setIndex(shape.index).setAttribute('act', act);
        const mesh = new InstancedMesh(g, painted(material, kind), 0);
        mesh.instanceMatrix = at;
        mesh.frustumCulled = false;
        this.group.add(mesh);
        return mesh;
      });
      return { at, act, meshes, many: 0 };
    });
    this.shade.frustumCulled = false;
    this.shade.count = 0;
    this.group.add(this.shade);
    this.levels = { pigeon: made('pigeon'), pigeonfly: made('pigeonfly') };
  }

  /** `late` is how long ago the rules last moved them, in seconds: less than nothing, since a picture is a little behind. */
  update({ flocks }: Birds, eye: Vector3, seen: Frustum, late: number): void {
    for (const list of Object.values(this.levels)) for (const l of list) l.many = 0;
    this.shade.count = 0;
    for (const f of flocks) for (const b of f.birds) this.put(b, eye, seen, late);
    this.shade.visible = this.shade.count > 0;
    this.shade.instanceMatrix.needsUpdate = this.shade.visible;
    for (const list of Object.values(this.levels)) for (const { at, act, meshes, many } of list) {
      for (const m of meshes) {
        m.visible = many > 0;
        m.count = many;
      }
      if (many) at.needsUpdate = act.needsUpdate = true;
    }
  }

  private put(b: Bird, eye: Vector3, seen: Frustum, late: number): void {
    const [x, y, z] = [b.x + b.vx * late, b.y + b.vy * late, b.z + b.vz * late];
    ball.center.set(x, y + 0.1, z);
    const far = ball.center.distanceTo(eye);
    if (far > FAR || !seen.intersectsSphere(ball)) return;
    const level = this.levels[b.flies ? 'pigeonfly' : 'pigeon'][far < NEAR ? 0 : 1];
    if (level.many >= ROOM) return;
    // No two are the same size. Going up hard, they stand almost upright in the air.
    const size = 0.92 + 0.18 * ((b.look * 7.3) % 1), walks = Math.hypot(b.vx, b.vz);
    const up = b.flies ? Math.max(-0.35, Math.min(0.9, Math.atan2(b.vy, walks + 1.5) + b.works * 0.18)) : 0;
    turn.setFromEuler(way.set(up, b.yaw, b.flies ? b.roll : 0));
    place.compose(ball.center.set(x, y, z), turn, scale.setScalar(size)).toArray(level.at.array, level.many * 16);
    if (!b.flies && far < DARK && this.shade.count < ROOM) this.shade.setMatrixAt(this.shade.count++, place.compose(ball.center.set(x, y + 0.006, z), turn, scale.set(0.20 * size, 1, 0.36 * size)));
    level.act.set([b.beat, b.flies ? b.works : Math.min(1, walks * 3), b.pecks, b.look], level.many++ * 4);
  }
}

const ball = new Sphere(new Vector3(), 0.4), place = new Matrix4(), turn = new Quaternion(), way = new Euler(0, 0, 0, 'YXZ'), scale = new Vector3();

const darkness = (): ShaderMaterial => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: MultiplyBlending, premultipliedAlpha: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8,
  vertexShader: /* glsl */ `
    varying vec2 vOn;
    void main() {
      vOn = position.xz * 2.0;
      gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    varying vec2 vOn;
    void main() {
      gl_FragColor = vec4(vec3(1.0 - 0.72 * smoothstep(1.0, 0.1, length(vOn))), 1.0);
    }`,
});

function painted(from: ShaderMaterial, kind: (typeof BIRDS)[number]): ShaderMaterial {
  // The same pictures as everybody's, not copies of them, which `clone` would make.
  const { defines, uniforms, uniformsGroups, glslVersion } = from, m = new ShaderMaterial();
  Material.prototype.copy.call(m, from);
  Object.assign(m, { defines: { ...defines }, uniforms, uniformsGroups, glslVersion });
  m.vertexShader = from.vertexShader.replace('varying vec2 vUv;', `varying vec2 vUv;${PARS}`).replace('#ifdef USE_INSTANCING', `vLook = act.w;${MOVE[kind]}\n    #ifdef USE_INSTANCING`);
  m.fragmentShader = from.fragmentShader.replace('varying vec2 vUv;', 'varying vec2 vUv;\n  varying float vLook;').replace('color *= t.rgb;', COAT);
  return m;
}
