import { AmbientLight, Color, DirectionalLight, DoubleSide, Group, Matrix4, Mesh, MeshStandardMaterial, PerspectiveCamera, Scene, SkinnedMesh, Vector3, WebGLRenderer } from 'three';
import { GRIPS, type Hold } from '../../src/render/grips.ts';
import { loadHands, shapes } from '../../src/render/hand-skin.ts';
import { Hand, POSES } from '../../src/render/hands.ts';
import { ARMORY, loadThings, thing } from '../../src/render/things.ts';

/** Hands on the things they hold in plain gray, from six sides. tools/grip/run.ts opens it. */
const FILES = [...ARMORY, 'gun'];
const SIDES = [[-0.45, 0.03, 0.05], [0.45, 0.03, 0], [0, 0.08, 0.5], [0, 0, -0.5], [-0.3, -0.25, -0.3], [-0.25, 0.22, 0.35]] as const;
const [WIDE, HIGH] = [426, 346];
const renderer = new WebGLRenderer({ canvas: document.querySelector('canvas')!, antialias: true, preserveDrawingBuffer: true });
await Promise.all([loadHands(), loadThings([])]);
const paint = (color: number): MeshStandardMaterial => new MeshStandardMaterial({ color, roughness: 0.55, side: DoubleSide });

function shapesOut(): object {
  const all = (name: string): number[] => Array.from(shapes.plain.getAttribute(name).array);
  const things = FILES.map((f) => [f, thing(f).map(({ shape }) => ({ p: Array.from(shape.getAttribute('position').array), i: Array.from(shape.index!.array) }))]);
  return { p: all('position'), j: all('skinIndex'), w: all('skinWeight'), i: Array.from(shapes.plain.index!.array), things: Object.fromEntries(things) as object };
}

/** `big` is how much of the thing has to fit, in meters from its middle, and `z` is where that middle is. */
function show(files: string[], holds: { hold: Hold; left: boolean }[], big = 1, z = 0): void {
  const scene = new Scene();
  scene.background = new Color(0xb9c0c8);
  const [sun, sky] = [new DirectionalLight(0xffffff, 2.4), new DirectionalLight(0x99bbff, 1)];
  sun.position.set(1, 2, 1.5);
  sky.position.set(-2, 0.3, -1);
  const gun = new Group();
  for (const f of files) for (const { shape } of thing(f)) gun.add(new Mesh(shape, paint(0x59616c)));
  scene.add(new AmbientLight(0xffffff, 0.9), sun, sky, gun);
  for (const { hold, left } of holds) {
    const hand = new Hand(left ? -1 : 1);
    hand.snap(POSES.rest);
    hand.grasp(hold);
    for (let i = 0; i < 60; i++) hand.update(0.05, [0, 0, 0], [0, 0, 0]);
    for (let i = 0; i < 9; i++) hand.lay('it', hold, new Matrix4(), left ? [-0.42, -0.5, 0.76] : [0.2, -0.45, 0.87], 0.05);
    for (const m of hand.root.children) if (m instanceof SkinnedMesh) m.material = paint(m.geometry === shapes.sleeve ? 0x333640 : left ? 0xd0a080 : 0xe2b495);
    scene.add(hand.root);
  }
  renderer.setSize(WIDE * 3, HIGH * 2);
  renderer.setScissorTest(true);
  SIDES.forEach((from, k) => {
    const camera = new PerspectiveCamera(26, WIDE / HIGH, 0.01, 5);
    camera.position.fromArray(from).multiplyScalar(big);
    camera.position.z += z;
    camera.lookAt(new Vector3(0, -0.02, z));
    const at = [(k % 3) * WIDE, k < 3 ? HIGH : 0, WIDE, HIGH] as const;
    renderer.setViewport(...at);
    renderer.setScissor(...at);
    renderer.render(scene, camera);
  });
}

declare global {
  interface Window { grip?: { shapesOut: typeof shapesOut; show: typeof show; names: string[] } }
}
window.grip = { shapesOut, show, names: Object.keys(GRIPS) };
