import type { BufferGeometry } from 'three';
import { taxi, trash } from './cars.ts';
import { guardBody, guardHead, walkerBody, walkerHead } from './people.ts';

/** Everything that is grown from distance fields, by name. */
export const SHAPES = {
  guardBody, guardHead, taxi, trash,
  walkerBody: () => walkerBody(), walkerHead: () => walkerHead(),
  cookBody: () => walkerBody(true), cookHead: () => walkerHead(true),
} satisfies Record<string, () => BufferGeometry>;
export type ShapeName = keyof typeof SHAPES;
