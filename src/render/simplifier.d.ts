/** What we use of three's copy of meshoptimizer, which comes without types. */
declare module 'three/addons/libs/meshopt_simplifier.module.js' {
  export const MeshoptSimplifier: {
    ready: Promise<void>;
    simplify(index: Uint32Array, places: Float32Array, stride: number, target: number, off: number): [Uint32Array, number];
    simplifyWithAttributes(index: Uint32Array, places: Float32Array, stride: number, more: Float32Array, moreStride: number, weights: readonly number[], lock: Uint8Array | null, target: number, off: number, how: readonly string[]): [Uint32Array, number];
    simplifySloppy(index: Uint32Array, places: Float32Array, stride: number, lock: Uint8Array | null, target: number, off: number): [Uint32Array, number];
  };
}
