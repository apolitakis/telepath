import { AttachedBindMode, Matrix4, type Bone, type Object3D, type Scene, type SkinnedMesh } from 'three';

/** Everybody's bones turn in one space, so the next piece of the same body needs the same way back. */
const [last, back] = [new Matrix4(), new Matrix4()];
let known = false;

function place(o: Object3D, force: boolean): void {
  // Bones are never drawn, so they don't count as visible, see `Real`. But whoever hangs on them needs them in place.
  if (!o.visible && !(o as Bone).isBone) return;
  if (o.matrixAutoUpdate) o.updateMatrix();
  let on = force;
  if (o.matrixWorldNeedsUpdate || force) {
    if (o.matrixWorldAutoUpdate) o.matrixWorld.multiplyMatrices(o.parent!.matrixWorld, o.matrix);
    o.matrixWorldNeedsUpdate = false;
    on = true;
  }
  for (const c of o.children) place(c, on);
  const skin = o as SkinnedMesh;
  if (!skin.isSkinnedMesh || skin.bindMode !== AttachedBindMode) return;
  if (!known || !last.equals(o.matrixWorld)) back.copy(last.copy(o.matrixWorld)).invert();
  known = true;
  skin.bindMatrixInverse.copy(back);
}

/**
 * Three.js works out where every object of a scene is for each of its pictures, also of those that nobody sees. In a city with two hundred people,
 * each of them sixty bones, most of that was for bodies round the corner. Now only what is visible is put in its place. What shows up later is
 * put in its place then.
 */
export function onlyVisible(scene: Scene): void {
  scene.updateMatrixWorld = () => {
    for (const c of scene.children) place(c, scene.matrixWorldNeedsUpdate);
    scene.matrixWorldNeedsUpdate = false;
  };
}

