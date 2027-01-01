import {
  HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, PerspectiveCamera, Plane, Vector3, Vector4, WebGLRenderTarget,
  type MeshStandardMaterial, type Object3D, type Scene, type WebGLRenderer,
} from 'three';

/**
 * A wet floor. The street is drawn once more from below the ground, and the floor's material reads that picture:
 * sharp where it's smooth, smeared upward where it's rough, bent by the floor's own normals.
 */
export class Wet {
  readonly target: WebGLRenderTarget;
  protected readonly eye = new PerspectiveCamera();
  readonly toPicture = new Matrix4();
  /** How high the floor lies. */
  y: number;
  private readonly hidden: Object3D[] = [];
  /** How large the mirrored picture is next to the real one. */
  scale = 0.5;
  /** How much more than the real picture it shows. */
  margin = 1;

  constructor(y: number, target = new WebGLRenderTarget(8, 8, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter })) {
    this.y = y;
    this.target = target;
  }

  resize(width: number, height: number): void {
    this.target.setSize(Math.max(8, Math.round(width * this.scale)), Math.max(8, Math.round(height * this.scale)));
  }

  /** Makes a material show it. `much` scales the mirror picture. Its roughness and normal maps do the rest. */
  soak(m: MeshStandardMaterial, much = 1): void {
    const { target, toPicture } = this;
    const before = m.onBeforeCompile;
    m.onBeforeCompile = (shader, renderer) => {
      before.call(m, shader, renderer);
      Object.assign(shader.uniforms, { wetPicture: { value: target.texture }, wetMatrix: { value: toPicture }, wetMuch: { value: much } });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform mat4 wetMatrix;\nvarying vec4 vWet;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvWet = wetMatrix * modelMatrix * vec4(transformed, 1.0);');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D wetPicture;\nuniform float wetMuch;\nvarying vec4 vWet;')
        .replace('#include <lights_fragment_end>', /* glsl */ `#include <lights_fragment_end>
          {
            vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
            vec2 bent = (normal - up * dot(normal, up)).xy;
            vec2 at = vWet.xy / vWet.w;
            float rough = material.roughness;
            float lod = rough * 7.0;
            vec3 seen = vec3(0.0);
            float all = 0.0;
            // Rough water smears light toward you far more than sideways.
            for (int i = -3; i <= 3; i++) {
              float w = 1.0 - abs(float(i)) / 4.0;
              seen += w * textureLod(wetPicture, at + bent * 0.09 + vec2(0.0, float(i) * rough * 0.055), lod).rgb;
              all += w;
            }
            float facing = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
            vec3 f = material.specularColor + (vec3(1.0) - material.specularColor) * pow(1.0 - facing, 5.0);
            reflectedLight.indirectSpecular += seen / all * f * wetMuch * (1.0 - rough * 0.75);
          }`);
    };
    m.customProgramCacheKey = () => `wet ${much}`;
  }

  /** Things that shouldn't show in it, the wet floor itself above all. */
  hide(...them: Object3D[]): void {
    this.hidden.push(...them);
  }

  draw(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera): void {
    const { eye, y, target, toPicture } = this;
    camera.updateMatrixWorld();
    const flip = new Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * y, 0, 0, 1, 0, 0, 0, 0, 1);
    // A mirrored eye turns triangles inside out. Flipping the picture's height turns them back.
    eye.matrixAutoUpdate = false;
    eye.layers.enable(1);
    eye.matrix.copy(flip).multiply(camera.matrixWorld).scale(new Vector3(1, -1, 1));
    eye.matrixWorld.copy(eye.matrix);
    eye.matrixWorldInverse.copy(eye.matrixWorld).invert();
    eye.matrixWorldAutoUpdate = false;
    eye.projectionMatrix.copy(camera.projectionMatrix);
    eye.projectionMatrix.elements[0] /= this.margin;
    eye.projectionMatrix.elements[5] /= this.margin;
    const plain = eye.projectionMatrix.clone();
    // Whatever is under the floor is cut off by leaning the near plane onto it.
    const plane = new Plane(new Vector3(0, 1, 0), -y + 0.01).applyMatrix4(eye.matrixWorldInverse);
    const clip = new Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const p = eye.projectionMatrix.elements;
    const q = new Vector4((Math.sign(clip.x) + p[8]) / p[0], (Math.sign(clip.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]);
    clip.multiplyScalar(2 / clip.dot(q));
    [p[2], p[6], p[10], p[14]] = [clip.x, clip.y, clip.z + 1, clip.w];
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    // Read with the plain projection, or the leaning plane bends the picture.
    toPicture.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(plain).multiply(eye.matrixWorldInverse);
    const shown = this.hidden.map((o) => o.visible);
    for (const o of this.hidden) o.visible = false;
    const old = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, eye);
    renderer.setRenderTarget(old);
    this.hidden.forEach((o, i) => (o.visible = shown[i]));
  }
}
