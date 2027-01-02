import {
  AddEquation, BufferAttribute, BufferGeometry, Color, CustomBlending, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, OneFactor,
  OneMinusSrcAlphaFactor, OctahedronGeometry, Quaternion, ShaderMaterial, Vector3, type PerspectiveCamera,
} from 'three';

/**
 * Light that also covers what is behind it a little. In a world this bright, light alone would vanish against a white
 * wall, so thoughts bring a bit of their own dusk along.
 */
export const COVERS = { transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor } as const;

const LINES = 260;
const PARTS = 22;

/** Ribbons of light that face the eyes. Everything is written anew each frame. */
export class Ribbons {
  readonly mesh: Mesh;
  private readonly place = new Float32Array(LINES * (PARTS + 1) * 2 * 3);
  private readonly paint = new Float32Array(LINES * (PARTS + 1) * 2 * 4);
  private readonly along = new Float32Array(LINES * (PARTS + 1) * 2 * 4);
  private readonly geometry = new BufferGeometry();
  private count = 0;
  private readonly eye = new Vector3();
  private readonly points = Array.from({ length: PARTS + 1 }, () => new Vector3());
  private readonly side = new Vector3();
  private readonly way = new Vector3();

  constructor(through = false) {
    const index: number[] = [];
    for (let l = 0; l < LINES; l++) for (let i = 0; i < PARTS; i++) {
      const o = (l * (PARTS + 1) + i) * 2;
      index.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    }
    this.geometry.setAttribute('position', new BufferAttribute(this.place, 3).setUsage(DynamicDrawUsage));
    this.geometry.setAttribute('paint', new BufferAttribute(this.paint, 4).setUsage(DynamicDrawUsage));
    this.geometry.setAttribute('along', new BufferAttribute(this.along, 4).setUsage(DynamicDrawUsage));
    this.geometry.setIndex(index);
    this.mesh = new Mesh(this.geometry, new ShaderMaterial({
      ...COVERS, side: 2, depthTest: !through,
      vertexShader: /* glsl */ `
        attribute vec4 paint, along;
        varying vec4 vPaint, vAlong;
        void main() {
          vPaint = paint;
          vAlong = along;
          gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (position - cameraPosition), 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec4 vPaint, vAlong;
        void main() {
          // A bright core in a sheath of dusk, or it would drown in a sunlit wall. along: across, meters along, how the
          // light runs, how much the dusk covers.
          float a = abs(vAlong.x);
          float core = smoothstep(0.5, 0.26, a);
          float sheath = smoothstep(1.0, 0.45, a);
          float run = vAlong.z > 0.0 ? 0.7 + 0.45 * smoothstep(0.25, 0.8, sin(vAlong.y * vAlong.z) * 0.5 + 0.5) : 1.0;
          float much = vPaint.a * (core * run + sheath * 0.12);
          gl_FragColor = vec4(vPaint.rgb * much + vec3(0.02, 0.008, 0.06) * step(0.1, vPaint.r + vPaint.g + vPaint.b) * sheath * (1.0 - core) * vPaint.a * vAlong.w, min(1.0, vPaint.a * (core * 0.9 + sheath * 0.5) * vAlong.w));
        }`,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 40;
  }

  begin(camera: PerspectiveCamera): void {
    this.count = 0;
    this.eye.copy(camera.position);
  }

  /** `width` and `much` get how far along they are, 0 to 1. `run` makes the light travel, in turns per meter, from `phase`. */
  add(point: (t: number, out: Vector3) => void, color: Color, width: (t: number) => number, much: (t: number) => number, cover = 0.8, run = 0, phase = 0): void {
    if (this.count >= LINES) return;
    const base = this.count++ * (PARTS + 1) * 2;
    let meters = 0;
    for (let i = 0; i <= PARTS; i++) point(i / PARTS, this.points[i]);
    for (let i = 0; i <= PARTS; i++) {
      const p = this.points[i];
      this.way.copy(this.points[Math.min(PARTS, i + 1)]).sub(this.points[Math.max(0, i - 1)]);
      if (i > 0) meters += p.distanceTo(this.points[i - 1]);
      this.side.copy(this.eye).sub(p);
      // Never thinner than about three pixels, however far away, and never a sheet across the view.
      const least = this.side.length() * 0.0036;
      this.side.cross(this.way).normalize().multiplyScalar(Math.max(least, Math.min(least * 5, width(i / PARTS))) * Math.min(1, width(i / PARTS) * 1e4));
      const m = much(i / PARTS);
      for (const s of [0, 1]) {
        const v = base + i * 2 + s;
        const k = s * 2 - 1;
        this.place.set([p.x + this.side.x * k, p.y + this.side.y * k, p.z + this.side.z * k], v * 3);
        this.paint.set([color.r, color.g, color.b, m], v * 4);
        this.along.set([k, meters + phase, run * Math.PI * 2, cover], v * 4);
      }
    }
  }

  end(): void {
    this.geometry.setDrawRange(0, this.count * PARTS * 6);
    this.mesh.visible = this.count > 0;
    for (const name of ['position', 'paint', 'along']) (this.geometry.getAttribute(name) as BufferAttribute).needsUpdate = true;
  }
}

const SHARDS = 700;

/** Splinters of light or ink: long thin crystals, drawn anew each frame. */
export class Shards {
  readonly mesh: InstancedMesh;
  private readonly paint = new InstancedBufferAttribute(new Float32Array(SHARDS * 4), 4).setUsage(DynamicDrawUsage) as InstancedBufferAttribute;
  private count = 0;
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly s = new Vector3();
  private static readonly UP = new Vector3(0, 1, 0);

  constructor(through = false) {
    const g = new OctahedronGeometry(1, 0);
    g.setAttribute('paint', this.paint);
    this.mesh = new InstancedMesh(g, new ShaderMaterial({
      ...COVERS, depthTest: !through,
      vertexShader: /* glsl */ `
        attribute vec4 paint;
        varying vec4 vPaint;
        varying vec3 vN, vLook;
        void main() {
          vPaint = paint;
          vec4 p = instanceMatrix * vec4(position, 1.0);
          vN = mat3(instanceMatrix) * normal;
          vLook = cameraPosition - p.xyz;
          gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (p.xyz - cameraPosition), 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec4 vPaint;
        varying vec3 vN, vLook;
        void main() {
          float facing = abs(dot(normalize(vN), normalize(vLook)));
          float dark = step(vPaint.r + vPaint.g + vPaint.b, 0.1);
          // Ink right before the eyes would be a black slab.
          float a = vPaint.a * mix(0.55 + 0.45 * facing, smoothstep(0.5, 1.6, length(vLook)), dark);
          // And light right before them a wall of it.
          a *= mix(smoothstep(0.4, 1.8, length(vLook)), 1.0, dark);
          gl_FragColor = vec4(vPaint.rgb * a * (0.6 + 0.8 * facing), a);
        }`,
    }), SHARDS);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 41;
  }

  begin(): void {
    this.count = 0;
  }

  /** At a place, pointing along `way`, so long and so thick. */
  add(at: Vector3, way: Vector3, long: number, thick: number, color: Color, much: number): void {
    if (this.count >= SHARDS || much <= 0.004) return;
    this.q.setFromUnitVectors(Shards.UP, way);
    this.m.compose(at, this.q, this.s.set(thick, long, thick));
    this.mesh.setMatrixAt(this.count, this.m);
    this.paint.setXYZW(this.count++, color.r, color.g, color.b, much);
  }

  end(): void {
    this.mesh.count = this.count;
    this.mesh.visible = this.count > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.paint.needsUpdate = true;
  }
}
