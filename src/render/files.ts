import { TextureLoader } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

/** Reads models. Their pictures go through image elements, because a private page lets those open what is packed in a file and may refuse a fetch of it. */
export const modelLoader = (): GLTFLoader => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).register((parser) => {
  parser.textureLoader = new TextureLoader(parser.options.manager);
  return { name: 'pictures' };
});
