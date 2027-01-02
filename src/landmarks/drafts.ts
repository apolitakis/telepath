import type { Landmark, View } from './catalog.ts';
import { DISTRICT_LANDMARKS } from './landmarks.ts';

const draft = (id: string, name: string, own: string, from: string, line: string, at: readonly [number, number], half: readonly [number, number], high: number, views: readonly View[], cell = 4, rooms: Landmark['rooms'] = []): Landmark => ({ id, name, own, from, line, at, half, high, cell, views, rooms, spills: [] });

/** Structures for the districts, as sketches that one can stand in front of: docs/LANDMARKS.md. Not in the game and not on the page yet. */
export const DRAFTS: readonly Landmark[] = [
  ...DISTRICT_LANDMARKS,
  draft('sluice', 'Water Palace', '水殿', 'G-Cans flood tunnel near Tokyo, and the floodgates on the Arakawa', 'A gate keeps the harbor out. Behind it the rain collects between fifty pillars.', [-2465, 2856], [62, 56], 74, [{ name: 'Whole', at: [-70, 15, 104], to: [0, 30, 10], fov: 62 }, { name: 'Hall', at: [-34, 3.2, -6], to: [20, 9, -34], fov: 78 }]),
  draft('tulips', 'Flower Pier', '花桟橋', 'Little Island, New York', 'A park on concrete flowers, out in the water.', [-4490, -1400], [70, 62], 34, [{ name: 'Whole', at: [-84, 13, 66], to: [4, 9, 0], fov: 55 }, { name: 'Below', at: [-20, 1.2, 58], to: [0, 7, 0], fov: 85 }]),
  draft('lady', 'Lady of Two Shores', '両岸観音', 'Statue of Liberty, New York, and the Great Kannon of Sendai', 'Two countries built her when they became one. She still holds a light for whoever comes home.', [-1800, 3760], [44, 44], 150, [{ name: 'Whole', at: [-62, 74, 104], to: [0, 78, 0], fov: 62 }, { name: 'Boat', at: [30, 2.4, 82], to: [0, 78, 0], fov: 85 }]),
];
