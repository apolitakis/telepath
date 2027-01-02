import { expect, test } from 'vitest';
import { ShaderMaterial, Texture } from 'three';
import { Wardrobe } from '../src/render/wardrobe.ts';

const MB = Math.round((1024 * 1024 * 4 * 4) / 3);
const sheet = (size: number): Texture => new Texture({ width: size, height: size } as HTMLImageElement);
const dressed = (size: number): ShaderMaterial => new ShaderMaterial({ uniforms: { map: { value: sheet(size) }, bump: { value: null } } });
const at = (m: ShaderMaterial): number => (m.uniforms.map.value as Texture<{ width: number }>).image.width;

test('the nearest things wear large pictures while there is room, and who leaves lets go of them', () => {
  const w = new Wardrobe();
  const [a, b, c] = ['a', 'b', 'c'].map((file) => {
    const m = dressed(1024);
    w.keep(file, [{ material: m, name: 'x' }], [{ material: dressed(256), name: 'x' }]);
    return m;
  });
  const look = (...away: number[]): number[] => {
    ['a', 'b', 'c'].forEach((f, i) => away[i] < 9 && w.ask(f, away[i]));
    w.settle(2 * MB, true);
    return [a, b, c].map(at);
  };
  let gone = 0;
  (a.uniforms.map.value as Texture).addEventListener('dispose', () => gone++);
  expect(look(1, 2, 3)).toEqual([1024, 1024, 256]);
  // A little nearer isn't enough to take a place, since swapping costs time.
  expect(look(1, 3, 2.9)).toEqual([1024, 1024, 256]);
  // Who can't be seen keeps its pictures until somebody needs the room.
  expect(look(9, 3, 9)).toEqual([1024, 1024, 256]);
  expect(look(9, 3, 4)).toEqual([256, 1024, 1024]);
  expect(w.held).toBe(2 * MB);
  w.plain();
  expect([a, b, c].map(at)).toEqual([256, 256, 256]);
  w.settle(0, true);
  expect([a, b, c].map(at)).toEqual([256, 256, 256]);
  expect(w.held).toBe(0);
  expect(gone).toBe(0);
});
