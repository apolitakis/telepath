import { Vector3, WebGLRenderer } from 'three';
import { LANDMARKS } from './landmarks.ts';
import { QUALITY, Stage } from './stage.ts';

const query = new URLSearchParams(location.search);
const renderer = new WebGLRenderer({ powerPreference: 'high-performance', antialias: false });
document.body.append(renderer.domElement);
document.body.style.margin = '0';
const stage = new Stage(renderer);
const level = (query.get('quality') ?? 'high') as keyof typeof QUALITY;
await stage.open(QUALITY[level], () => {});
stage.resize(innerWidth, innerHeight);
const look = async (id: string, view: number | { at: number[]; to: number[]; fov?: number }): Promise<void> => {
  const l = LANDMARKS.find((q) => q.id === id)!;
  await stage.visit(l);
  const v = typeof view === 'number' ? l.views[view] : view;
  stage.camera.position.set(v.at[0] + l.at[0], v.at[1], v.at[2] + l.at[1]);
  stage.camera.lookAt(new Vector3(v.to[0] + l.at[0], v.to[1], v.to[2] + l.at[1]));
  stage.camera.fov = v.fov ?? 70;
  stage.camera.updateProjectionMatrix();
};
Object.assign(window, { stage: { look, draw: (s: number) => stage.draw(s), info: () => stage.info() } });
