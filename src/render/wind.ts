import { AdditiveBlending, BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Vector3 } from 'three';

/** Dust and drizzle that the speed draws into lines. It stands in the air, and you pass it. */
const MANY = 420;
/** Half the box of air around you that it fills. */
const BOX = 13;

export class Wind {
  readonly mesh: Mesh;
  private readonly uniforms = { eye: { value: new Vector3() }, way: { value: new Vector3() }, much: { value: 0 } };

  constructor() {
    const g = new InstancedBufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0]), 3));
    g.setIndex([0, 1, 2, 2, 1, 3]);
    g.setAttribute('at', new InstancedBufferAttribute(Float32Array.from({ length: MANY * 4 }, () => Math.random()), 4));
    g.instanceCount = MANY;
    this.mesh = new Mesh(g, new ShaderMaterial({
      uniforms: this.uniforms, transparent: true, depthWrite: false, side: 2, blending: AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec4 at;
        uniform vec3 eye, way;
        uniform float much;
        varying vec2 vAt;
        varying float vMuch;
        void main() {
          vec3 p = (fract(at.xyz - eye / ${(BOX * 2).toFixed(1)}) - 0.5) * ${(BOX * 2).toFixed(1)};
          float far = length(p), speed = length(way);
          vec3 along = way * (0.016 + 0.02 * at.w);
          vec3 world = eye + p + along * (position.y - 0.5);
          vec4 q = viewMatrix * vec4(world, 1.0);
          vec2 flat_ = (viewMatrix * vec4(along, 0.0)).xy;
          vec2 side = normalize(vec2(-flat_.y, flat_.x) + 1e-5);
          // Never thinner than a pixel or so.
          float wide = max(0.0035, 0.0011 * -q.z);
          q.xy += side * position.x * wide;
          vAt = vec2(position.x, position.y);
          vMuch = much * (0.35 + 0.65 * at.w) * smoothstep(${BOX.toFixed(1)}, ${(BOX * 0.5).toFixed(1)}, far) * smoothstep(1.4, 3.4, far) * (0.0035 / wide * 0.5 + 0.5);
          gl_Position = projectionMatrix * q;
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vAt;
        varying float vMuch;
        void main() {
          float a = vMuch * (1.0 - vAt.x * vAt.x) * smoothstep(0.0, 0.5, vAt.y) * smoothstep(1.0, 0.7, vAt.y);
          gl_FragColor = vec4(vec3(0.55, 0.66, 0.8) * a, a);
        }`,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 41;
    this.mesh.visible = false;
  }

  /** `level` is the setting, 0 to 2. */
  update(eye: Vector3, way: Vector3, level: number): void {
    const speed = way.length();
    const much = (Math.max(0, Math.min(1, (speed - 13) / 18)) + Math.max(0, Math.min(0.4, (speed - 34) / 95))) * [0, 0.34, 0.7][level];
    this.mesh.visible = much > 0.004;
    this.uniforms.eye.value.copy(eye);
    this.uniforms.way.value.copy(way);
    this.uniforms.much.value = much;
  }
}
