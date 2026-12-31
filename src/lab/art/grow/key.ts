import { Color, DepthTexture, Matrix4, MeshBasicMaterial, NearestFilter, PerspectiveCamera, UnsignedIntType, Vector3, WebGLRenderTarget, type Object3D, type Scene, type WebGLRenderer } from 'three';
import { shared } from './skin.ts';

/**
 * One lamp gets real shadows: the street lamp over the crossing. What stands still is drawn into its picture once, people every frame. Its
 * light bounces with all the rest, but falls directly only through here.
 */
export class Key {
  private readonly eye = new PerspectiveCamera(152, 1, 0.12, 32);
  private readonly plain = new MeshBasicMaterial({ colorWrite: false });
  private readonly still = this.target(2048);
  private readonly moving = this.target(1024);

  constructor(at: Vector3, color: Color) {
    const { eye } = this;
    eye.position.copy(at);
    eye.up.set(0, 0, -1);
    eye.lookAt(at.x, 0, at.z);
    eye.updateMatrixWorld();
    shared.keyAt.value = at;
    shared.keyColor.value = color;
    shared.keyStill.value = this.still.depthTexture;
    shared.keyMoving.value = this.moving.depthTexture;
    (shared.toKey.value as Matrix4).set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
  }
  private target(side: number): WebGLRenderTarget {
    const t = new WebGLRenderTarget(side, side, { depthTexture: new DepthTexture(side, side, UnsignedIntType) });
    t.depthTexture!.minFilter = t.depthTexture!.magFilter = NearestFilter;
    return t;
  }
  /** Draws only `these` into the lamp's view. */
  draw(renderer: WebGLRenderer, scene: Scene, these: readonly Object3D[], moving: boolean): void {
    const all = scene.children.map((o) => [o, o.visible] as const);
    for (const [o] of all) o.visible = these.includes(o);
    scene.overrideMaterial = this.plain;
    const old = renderer.getRenderTarget();
    renderer.setRenderTarget(moving ? this.moving : this.still);
    renderer.clear();
    renderer.render(scene, this.eye);
    renderer.setRenderTarget(old);
    scene.overrideMaterial = null;
    for (const [o, was] of all) o.visible = was;
  }
  dispose(): void {
    this.still.dispose();
    this.moving.dispose();
  }
}
