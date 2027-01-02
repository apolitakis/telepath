import type { CubeCamera, PerspectiveCamera, Scene, WebGLCubeRenderTarget, WebGLRenderer } from 'three';

/** Takes a picture of everything around, or only one of its six sides, so that a changing sky can be kept up with one side a frame. */
export function takeAround(renderer: WebGLRenderer, scene: Scene, camera: CubeCamera, side?: number): void {
  if (side === undefined) return camera.update(renderer, scene);
  if (camera.parent === null) camera.updateMatrixWorld();
  camera.coordinateSystem = renderer.coordinateSystem;
  camera.updateCoordinateSystem();
  const before = renderer.getRenderTarget();
  const target = camera.renderTarget as WebGLCubeRenderTarget;
  const { texture } = target;
  texture.generateMipmaps = side === 5;
  renderer.setRenderTarget(target, side);
  renderer.render(scene, camera.children[side] as PerspectiveCamera);
  texture.generateMipmaps = true;
  renderer.setRenderTarget(before);
}
