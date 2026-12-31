import { HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, PerspectiveCamera, Vector3, Vector4, WebGLRenderTarget, type Object3D, type Scene, type WebGLRenderer } from 'three';

/** The street seen from below the ground: what a wet road mirrors. Its smaller copies are blurred, for rough spots. */
export class Mirror {
  readonly target = new WebGLRenderTarget(8, 8, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter });
  /** From the world to a place in the picture. */
  readonly matrix = new Matrix4();
  private readonly eye = new PerspectiveCamera();

  constructor() {
    this.eye.layers.enable(2);
  }

  resize(width: number, height: number, scale: number): void {
    this.target.setSize(Math.max(8, Math.round(width * scale)), Math.max(8, Math.round(height * scale)));
  }

  draw(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, hidden: Object3D[]): void {
    const { eye } = this;
    camera.updateMatrixWorld();
    // Turned over at the ground. The second flip keeps triangles the right way out.
    eye.matrixAutoUpdate = eye.matrixWorldAutoUpdate = false;
    eye.matrix.makeScale(1, -1, 1).multiply(camera.matrixWorld).scale(new Vector3(1, -1, 1));
    eye.matrixWorld.copy(eye.matrix);
    eye.matrixWorldInverse.copy(eye.matrixWorld).invert();
    eye.projectionMatrix.copy(camera.projectionMatrix);
    this.matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(camera.projectionMatrix).multiply(eye.matrixWorldInverse);
    // The near plane leans onto the ground, so nothing below it shows.
    const up = new Vector3(0, 1, 0).transformDirection(eye.matrixWorldInverse);
    const at = new Vector3(0, 0.02, 0).applyMatrix4(eye.matrixWorldInverse);
    const clip = new Vector4(up.x, up.y, up.z, -at.dot(up));
    const p = eye.projectionMatrix.elements;
    const q = new Vector4((Math.sign(clip.x) + p[8]) / p[0], (Math.sign(clip.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]);
    clip.multiplyScalar(2 / clip.dot(q));
    [p[2], p[6], p[10], p[14]] = [clip.x, clip.y, clip.z + 1, clip.w];
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    const shown = hidden.map((o) => o.visible);
    for (const o of hidden) o.visible = false;
    renderer.setRenderTarget(this.target);
    renderer.clear();
    renderer.render(scene, eye);
    hidden.forEach((o, i) => (o.visible = shown[i]));
  }
}
