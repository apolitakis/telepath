import { HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, PerspectiveCamera, Plane, Vector3, Vector4, WebGLRenderTarget, type Object3D, type Scene, type WebGLRenderer } from 'three';
import { shared } from './skin.ts';

/** The street once more from below, for everything wet to read. After `wet.ts`, for materials that look the picture up by themselves. */
export class Mirror {
  private readonly target = new WebGLRenderTarget(8, 8, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter });
  private readonly eye = new PerspectiveCamera();
  readonly hidden: Object3D[] = [];

  constructor() {
    shared.mirror.value = this.target.texture;
  }
  resize(width: number, height: number): void {
    this.target.setSize(Math.max(8, Math.round(width * 0.6)), Math.max(8, Math.round(height * 0.6)));
  }
  draw(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera): void {
    const { eye, target } = this;
    camera.updateMatrixWorld();
    eye.matrixAutoUpdate = eye.matrixWorldAutoUpdate = false;
    eye.matrix.makeScale(1, -1, 1).multiply(camera.matrixWorld).scale(new Vector3(1, -1, 1));
    eye.matrixWorld.copy(eye.matrix);
    eye.matrixWorldInverse.copy(eye.matrixWorld).invert();
    eye.projectionMatrix.copy(camera.projectionMatrix);
    const plane = new Plane(new Vector3(0, 1, 0), 0.02).applyMatrix4(eye.matrixWorldInverse);
    const clip = new Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const p = eye.projectionMatrix.elements;
    const q = new Vector4((Math.sign(clip.x) + p[8]) / p[0], (Math.sign(clip.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]);
    clip.multiplyScalar(2 / clip.dot(q));
    [p[2], p[6], p[10], p[14]] = [clip.x, clip.y, clip.z + 1, clip.w];
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    (shared.toMirror.value as Matrix4).set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(camera.projectionMatrix).multiply(eye.matrixWorldInverse);
    const shown = this.hidden.map((o) => o.visible);
    for (const o of this.hidden) o.visible = false;
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, eye);
    renderer.setRenderTarget(null);
    this.hidden.forEach((o, i) => (o.visible = shown[i]));
    shared.mirrorOn.value = 1;
  }
  dispose(): void {
    this.target.dispose();
  }
}
