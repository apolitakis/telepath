import {
  AmbientLight, BoxGeometry, CapsuleGeometry, Color, FogExp2, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight,
} from 'three';
import type { Art, Stage } from '../../art.ts';
import { CORNER, type Block } from '../../corner.ts';
import { Wet } from '../../wet.ts';

/** The corner in bare shapes, lit by its signs. It shows how the stage works and what the others are measured against. */
export async function build({ scene, renderer }: Stage): Promise<Art> {
  scene.background = new Color(0x05060d);
  scene.fog = new FogExp2(0x0b0d1c, 0.006);
  scene.add(new AmbientLight(0x35406a, 1.4));
  const plain = new MeshStandardMaterial({ color: 0x6d7078, roughness: 0.75 });
  const box = ([x0, y0, z0, x1, y1, z1]: Block, m = plain): Mesh => {
    const mesh = new Mesh(new BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
    mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    scene.add(mesh);
    return mesh;
  };
  const wet = new Wet(0);
  const asphalt = new MeshStandardMaterial({ color: 0x14151a, roughness: 0.22 });
  wet.soak(asphalt);
  wet.hide(box(CORNER.road, asphalt));
  for (const b of [...CORNER.walks, CORNER.housing, CORNER.tower, CORNER.rail]) box(b);
  for (const [x, z, wide, high] of CORNER.far) box([x - wide / 2, 0, z - wide / 2, x + wide / 2, high, z + wide / 2]);
  for (const { at, size, yaw, color } of CORNER.signs) {
    const sign = new Mesh(new PlaneGeometry(...size), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(2.4) }));
    sign.position.set(...at);
    sign.rotation.y = (yaw * Math.PI) / 180;
    const light = new PointLight(color, size[0] * size[1] * 14, 45, 2);
    light.position.set(at[0] + Math.sin(sign.rotation.y) * 1.2, at[1], at[2] + Math.cos(sign.rotation.y) * 1.2);
    scene.add(sign, light);
  }
  for (const { at } of CORNER.people) {
    const body = new Mesh(new CapsuleGeometry(0.24, 1.3), plain);
    body.position.set(at[0], at[1] + 0.89, at[2]);
    scene.add(body);
  }
  return {
    update: (_, camera) => wet.draw(renderer, scene, camera),
    resize: (w, h) => wet.resize(w, h),
  };
}
