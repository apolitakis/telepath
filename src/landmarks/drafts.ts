import type { Landmark, View } from './catalog.ts';
import { DISTRICT_LANDMARKS } from './landmarks.ts';

const draft = (id: string, name: string, own: string, from: string, line: string, at: readonly [number, number], half: readonly [number, number], high: number, views: readonly View[], cell = 4, rooms: Landmark['rooms'] = []): Landmark => ({ id, name, own, from, line, at, half, high, cell, views, rooms, spills: [] });

/** Structures for the districts, as sketches that one can stand in front of: docs/LANDMARKS.md. Not in the game and not on the page yet. */
export const DRAFTS: readonly Landmark[] = [
  ...DISTRICT_LANDMARKS,
  draft('sluice', 'Water Palace', '水殿', 'G-Cans flood tunnel near Tokyo, and the floodgates on the Arakawa', 'A gate keeps the harbor out. Behind it the rain collects between fifty pillars.', [-2465, 2856], [62, 56], 74, [{ name: 'Whole', at: [-70, 15, 104], to: [0, 30, 10], fov: 62 }, { name: 'Hall', at: [-34, 3.2, -6], to: [20, 9, -34], fov: 78 }]),
  draft('tulips', 'Flower Pier', '花桟橋', 'Little Island, New York', 'A park on concrete flowers, out in the water.', [-4490, -1400], [70, 62], 34, [{ name: 'Whole', at: [-84, 13, 66], to: [4, 9, 0], fov: 55 }, { name: 'Below', at: [-20, 1.2, 58], to: [0, 7, 0], fov: 85 }]),
  draft('bath', 'House of a Thousand Baths', '千湯', 'Dogo Onsen, Matsuyama, and Kanaguya, Nagano', 'Five floors of wood, lamps and steam, grown for three hundred years.', [96, -3642], [27, 30], 40, [{ name: 'Whole', at: [30, 18, 56], to: [-1, 13, 0], fov: 62 }, { name: 'Street', at: [-14, 1.7, 46], to: [2, 14, 0], fov: 80 }], 3),
  draft('wheel', 'All Night Wheel', '終夜', 'Ebisu Tower, Osaka', 'A store that never closes, with a wheel that goes up its front.', [209, -2061], [38, 48], 84, [{ name: 'Whole', at: [-22, 52, 88], to: [2, 42, 20], fov: 70 }, { name: 'Street', at: [-16, 1.7, 62], to: [0, 34, 0], fov: 85 }]),
  draft('furnace', 'Furnace Nine', '九号炉', 'Higashida blast furnace, Kitakyushu, and Zollverein, Essen', 'It went out twenty years ago. Somebody lights it again at night.', [3471, 1112], [80, 66], 104, [{ name: 'Whole', at: [66, 30, 92], to: [0, 34, 0], fov: 65 }, { name: 'Below', at: [-46, 1.7, 52], to: [0, 36, 0], fov: 85 }]),
  draft('well', 'The Well', '井戸', 'Ponte City, Johannesburg', 'Fifty floors of homes around a hole. Everybody sees everybody.', [-3100, -3312], [62, 62], 184, [{ name: 'Whole', at: [96, 120, 120], to: [0, 104, 0], fov: 75 }, { name: 'Inside', at: [0, 6, 12], to: [0, 90, -10], fov: 95 }]),
  draft('gates', 'Thousand Gates', '千鳥居', 'Fushimi Inari, Kyoto, and the gate at Itsukushima', 'A path of red gates climbs out of the lake.', [-2696, -2296], [90, 90], 46, [{ name: 'Whole', at: [-44, 15, 96], to: [2, 13, 10], fov: 62 }, { name: 'Path', at: [-65.4, 4.5, -12], to: [-66, 4.1, -29], fov: 75 }]),
  draft('central', 'Union Central', '連合中央駅', 'Grand Central, New York, and Tokyo Station', 'Every line in the city ends under one painted sky.', [-1288, 314], [75, 73], 62, [{ name: 'Whole', at: [-56, 24, 84], to: [2, 21, 0], fov: 65 }, { name: 'Hall', at: [-30, 6, 8], to: [20, 15, -8], fov: 85 }], 4, [{ lo: [-33, 0.15, -23.5], hi: [33, 43, 23.5], cell: 2.2, eye: [0, 9, 6], floors: [0.1] }]),
  draft('lady', 'Lady of Two Shores', '両岸観音', 'Statue of Liberty, New York, and the Great Kannon of Sendai', 'Two countries built her when they became one. She still holds a light for whoever comes home.', [-1800, 3760], [44, 44], 150, [{ name: 'Whole', at: [-62, 74, 104], to: [0, 78, 0], fov: 62 }, { name: 'Boat', at: [30, 2.4, 82], to: [0, 78, 0], fov: 85 }]),
];
