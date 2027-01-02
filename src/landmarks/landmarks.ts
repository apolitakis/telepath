import { AIR, AT, CEILING, FLOOR, LANDING, ROOM } from '../content/flat.ts';
import type { Landmark } from './catalog.ts';

export const LANDMARKS: readonly Landmark[] = [
  {
    id: 'halo', name: 'Floating Garden', own: '浮庭', from: 'Umeda Sky Building, Osaka', high: 182,
    line: 'Two towers hold a garden with a hole in the middle. Glass escalators cross the drop.',
    at: [65.5, -181.5], half: [52, 39], cell: 3,
    rooms: [
      { lo: [-43, 167.6, -25], hi: [43, 177, 25], cell: 0.9, eye: [0, 170.5, 21], floors: [168.06] },
      { lo: [-41, 0.05, -21], hi: [-17, 8, 21], cell: 0.7, eye: [-28, 2.2, 14], floors: [0.02], closed: true },
    ],
    views: [
      { name: 'Whole Tower', at: [125, 128, 185], to: [0, 88, 0], fov: 52, around: true },
      { name: 'Plaza', at: [3, 1.7, 46], to: [0, 62, 0], fov: 80 },
      { name: 'Lobby', at: [-22, 1.7, 17.5], to: [-30, 2.6, 2], fov: 72 },
      { name: 'Escalator', at: [-13.2, 136.2, 7], to: [8, 148, 7], fov: 75 },
      { name: 'Garden', at: [3, 169.7, -22.6], to: [-9, 169.9, -18], fov: 74 },
      { name: 'Over the Edge', at: [0, 170.6, 11.9], to: [0, 140, -4], fov: 88, feet: [0, 170.1, 13.6] },
    ],
    spills: [[[-29, 4, 21], 0, 20, 6, 0xffe2b8, 1.2], [[29, 4, 21], 0, 20, 6, 0xffe2b8, 1.2], [[-29, 4, -21], 180, 20, 6, 0xffe2b8, 1.2], [[29, 4, -21], 180, 20, 6, 0xffe2b8, 1.2]],
  },
  {
    id: 'hung', name: 'Hung House', own: '吊楼', from: 'HSBC Building, Hong Kong', high: 192,
    line: 'Every floor hangs from eight masts. The ground under it stays open to everybody.',
    at: [-185, -64.5], half: [43, 53.5], cell: 3,
    rooms: [
      { lo: [-26.6, 16.05, -26.6], hi: [26.6, 63.6, 26.6], cell: 1.2, eye: [0, 30, 0], floors: [16.02], closed: true },
      { lo: [-34, 0.05, -34], hi: [34, 11, 34], cell: 1, eye: [0, 3, 8], floors: [] },
    ],
    views: [
      { name: 'Whole Tower', at: [-132, 122, 190], to: [0, 92, 0], fov: 52, around: true },
      { name: 'Plaza', at: [20, 1.7, 45], to: [-4, 26, 0], fov: 78 },
      { name: 'Under the Belly', at: [-13.5, 1.7, 20], to: [5, 13, -8], fov: 78 },
      { name: 'Atrium', at: [-11.2, 37.7, 12.6], to: [5, 29, -12], fov: 82 },
      { name: 'Banking Floor', at: [12.6, 17.7, -22], to: [20, 18.6, 12], fov: 72 },
      { name: 'Roof Cranes', at: [16, 184.5, 24], to: [-6, 181, -8], fov: 72, feet: [12, 177.7, 6.5] },
    ],
    spills: [[[0, 6, 30], 0, 50, 9, 0xfff0dc, 1.4], [[0, 6, -30], 180, 50, 9, 0xfff0dc, 1.4], [[30, 6, 0], 90, 50, 9, 0xfff0dc, 1.1], [[-30, 6, 0], -90, 50, 9, 0xfff0dc, 1.1]],
  },
  {
    id: 'rooms', name: 'Ten Thousand Rooms', own: '満室', from: 'Nakagin Capsule Tower, Tokyo', high: 165,
    line: 'Rooms the size of a van, bolted to concrete shafts. One of them is open.',
    at: [298.5, -64.5], half: [47.5, 53.5], cell: 3,
    rooms: [
      { lo: [14.5, 91.15, 23.3], hi: [16.9, 93.25, 26.95], cell: 0.2, eye: [15.6, 92.5, 25.2], floors: [], closed: true },
      { lo: [-25.8, 0.05, 20.4], hi: [-3.2, 4.1, 26.7], cell: 0.4, eye: [-14, 1.8, 24], floors: [0.02], closed: true },
      { lo: [-5, 0.05, -30], hi: [4.5, 8, 31], cell: 0.7, eye: [0, 2, 8], floors: [] },
    ],
    views: [
      { name: 'Whole Tower', at: [128, 112, 168], to: [0, 74, 0], fov: 52, around: true },
      { name: 'Alley', at: [0.4, 1.7, 27], to: [-0.6, 9, 0], fov: 80 },
      { name: 'Front Desk', at: [-8.6, 1.65, 26], to: [-18.5, 1.6, 20], fov: 74 },
      { name: 'Bridge', at: [-14.6, 92.7, 0.5], to: [14, 84, 10], fov: 76 },
      { name: 'Your Room', at: [15.1, 92.72, 23.95], to: [15.95, 92.1, 27], fov: 82 },
      { name: 'Look Up', at: [-0.4, 1.4, 1.5], to: [0.4, 40, -3], fov: 92 },
    ],
    spills: [[[0, 4, 33], 0, 30, 7, 0xffc890, 1.1], [[0, 4, -32], 180, 30, 7, 0xffc890, 0.9]],
  },
  {
    id: 'crown', name: 'The Crown', own: '王冠', from: 'Chrysler Building, New York', high: 330,
    line: 'Brick in steps, then arches of steel with lamps in them. The club is under the arches.',
    at: [-502.5, -480], half: [50, 51], cell: 4,
    rooms: [
      { lo: [-16, 222.1, -16], hi: [16, 230.4, 16], cell: 0.6, eye: [0, 225, 4], floors: [222.03], closed: true },
      { lo: [-12, 0.05, 20], hi: [12, 10.5, 44.6], cell: 0.6, eye: [0, 3, 34], floors: [0.03], closed: true },
    ],
    views: [
      { name: 'Whole Tower', at: [165, 205, 245], to: [0, 168, 0], fov: 56, around: true },
      { name: 'The Arches', at: [-40, 254, 50], to: [0, 258, 0], fov: 66 },
      { name: 'Street', at: [14, 1.7, 62], to: [-1, 70, 0], fov: 84 },
      { name: 'Lobby', at: [5.5, 1.7, 42.5], to: [-1.5, 4, 22], fov: 78 },
      { name: 'Club', at: [8, 223.75, 10.5], to: [-5, 226.2, -8], fov: 78 },
      { name: 'Eagle', at: [32.5, 223.4, 17.5], to: [24.6, 221.8, 25], fov: 62, feet: [22.5, 225.1, 20.5] },
    ],
    spills: [[[0, 5, 46], 0, 24, 9, 0xffd8a0, 1.3]],
  },
  {
    id: 'twist', name: 'The Twist', own: '捻塔', from: 'Leeza SOHO, Beijing, and Shanghai Tower', high: 204,
    line: 'One tower split in two, turning around the gap. You can see up through all of it.',
    at: [188, 64.5], half: [46, 53.5], cell: 3,
    rooms: [
      { lo: [-27, 0.05, -29], hi: [27, 14, 29], cell: 1, eye: [0, 4, 10], floors: [0.03, 0.1], closed: true },
      { lo: [-12, 14, -14], hi: [12, 190, 14], cell: 2.2, eye: [0, 60, 0], floors: [], closed: true },
    ],
    views: [
      { name: 'Whole Tower', at: [72, 112, 212], to: [0, 104, 0], fov: 54, around: true },
      { name: 'Street', at: [-26, 1.7, 58], to: [2, 54, 0], fov: 82 },
      { name: 'Atrium', at: [5, 1.7, 24], to: [-1, 20, -4], fov: 84 },
      { name: 'Look Up', at: [1.5, 1.4, 3], to: [0, 60, 0.5], fov: 92 },
      { name: 'Skybridge', at: [-4, 99.7, 0], to: [8, 100.4, 1], fov: 80 },
      { name: 'Pool', at: [-9.5, 1.5, 17], to: [6, 2.4, -8], fov: 72 },
    ],
    spills: [[[0, 6, 30], 0, 50, 11, 0xeaf2ff, 1.4], [[0, 6, -30], 180, 50, 11, 0xeaf2ff, 1.4], [[28, 6, 0], 90, 50, 11, 0xeaf2ff, 1.2], [[-28, 6, 0], -90, 50, 11, 0xeaf2ff, 1.2]],
  },
  {
    id: 'loop', name: 'The Loop', own: '環', from: 'CCTV Headquarters, Beijing', high: 200,
    line: 'Two towers lean together and meet over nothing. The hall up there has holes in the floor.',
    at: [-65.5, 189], half: [52, 47], cell: 3.4,
    rooms: [
      { lo: [-11, 150.05, -38], hi: [41, 159.4, -6.5], cell: 0.9, eye: [16, 153.5, -20], floors: [150.03], closed: true },
      { lo: [-16, 0.05, -44], hi: [50, 14, 14], cell: 1.6, eye: [18, 4, -14], floors: [] },
    ],
    views: [
      { name: 'Whole Tower', at: [186, 118, -166], to: [0, 104, 0], fov: 54, around: true },
      { name: 'Under the Overhang', at: [41, 1.7, -40], to: [0, 62, 0], fov: 86 },
      { name: 'Hall', at: [-7.5, 151.75, -12], to: [20, 152, -24], fov: 78 },
      { name: 'Glass Floor', at: [15.2, 151.8, -18.6], to: [18.6, 140, -23.6], fov: 84 },
      { name: 'On Air', at: [24.5, 151.7, -14.5], to: [34, 152.2, -24], fov: 72 },
      { name: 'Plaza', at: [35, 1.7, -36], to: [-2, 9, 0], fov: 82 },
    ],
    spills: [],
  },
  {
    id: 'ship', name: 'Night Ship', own: '夜船', from: 'Marina Bay Sands, Singapore', high: 190,
    line: 'Three towers hold up a ship with a pool along its rail. Boats pass under them.',
    at: [65.5, -480], half: [52.5, 50.5], cell: 3.4,
    rooms: [
      { lo: [-46, 0.05, -24.5], hi: [46, 19.5, 17.5], cell: 1.1, eye: [0, 5, -1], floors: [0.03, -0.15], closed: true },
      { lo: [-60, 186.05, -19], hi: [74, 192, 19], cell: 1.3, eye: [4, 188.5, 1], floors: [186, 185.95] },
    ],
    views: [
      { name: 'Whole Tower', at: [118, 130, 205], to: [6, 104, 0], fov: 56, around: true },
      { name: 'Street', at: [-26, 1.7, 48], to: [6, 92, 0], fov: 86 },
      { name: 'Canal', at: [40, 2.1, 0.6], to: [0, 6, -7], fov: 78 },
      { name: 'Look Up', feet: [2.9, 1.6, 0.6], at: [1, 1.6, 0], to: [0, 40, -3.6], fov: 88 },
      { name: 'Pool', feet: [-29, 187.7, 1], at: [-29, 187.7, 2.9], to: [12, 184.4, 13], fov: 74 },
      { name: 'Bow', at: [46.5, 187.8, 5.6], to: [66, 188.6, -1], fov: 80 },
    ],
    spills: [[[-17.5, 6, 19], 0, 12, 11, 0xffd8a8, 1.5], [[17.5, 6, 19], 0, 12, 11, 0xffd8a8, 1.5], [[-17.5, 6, -26], 180, 12, 11, 0xffd8a8, 1.3], [[17.5, 6, -26], 180, 12, 11, 0xffd8a8, 1.3]],
  },
  {
    id: 'toll', name: 'Tollgate', own: '関所', from: 'Gate Tower Building, Osaka', high: 130,
    line: 'A highway climbs into the seventh floor, pays, and leaves on the other side.',
    at: [298.5, -181.5], half: [47.5, 39], cell: 3,
    rooms: [
      { lo: [-20.4, 25.25, -7], hi: [20.4, 31.3, 7], cell: 0.7, eye: [-9, 27.4, 0], floors: [25.2], closed: true },
      { lo: [-15, 0.05, -14], hi: [15, 3.4, 14], cell: 0.7, eye: [0, 2, 8], floors: [0.03], closed: true },
    ],
    views: [
      { name: 'Whole Tower', at: [112, 62, 116], to: [2, 56, 0], fov: 56, around: true },
      { name: 'Street', at: [-16, 1.7, 36], to: [12, 26, 0], fov: 86 },
      { name: 'Way In', at: [33, 29.5, 1.2], to: [0, 28.6, 0], fov: 74, feet: [33, 27, 1.2] },
      { name: 'Toll Hall', at: [-11.5, 27, 5.2], to: [2, 27.6, -1], fov: 78 },
      { name: 'Under the Spiral', at: [22, 1.7, 21], to: [33, 13, 8], fov: 86 },
      { name: 'Landing Place', at: [-24, 142, 26], to: [3, 125, -4], fov: 62, feet: [1, 130.6, 5] },
    ],
    spills: [[[0, 2, 17.5], 0, 24, 3.4, 0xffc890, 1.3], [[0, 2, -17.5], 180, 24, 3.4, 0xffc890, 1.3]],
  },
  {
    id: 'willow', name: 'Willow', own: '柳', from: 'Canton Tower, Guangzhou', high: 346,
    line: 'A net of steel, wound until it has a waist. Strands of light hang from its crown.',
    at: [-390.5, -275], half: [37.9, 37.5], cell: 4,
    rooms: [
      { lo: [-26, 0.05, -23], hi: [26, 7.6, 23], cell: 1, eye: [0, 3.5, 13], floors: [0.02], closed: true },
      { lo: [-21, 242.15, -21], hi: [21, 252, 21], cell: 1.1, eye: [11, 245, 7], floors: [242.13] },
      { lo: [-12, 108.2, -12], hi: [12, 149, 12], cell: 1.4, eye: [0, 125, 11], floors: [] },
    ],
    views: [
      { name: 'Whole Tower', at: [150, 190, 260], to: [0, 168, 0], fov: 58, around: true },
      { name: 'Street', at: [20, 1.7, 36], to: [-4, 90, 0], fov: 88 },
      { name: 'Hall', at: [-9, 1.7, 18], to: [6, 3.6, 2], fov: 78 },
      { name: 'Stair', at: [31, 128, 27], to: [0, 127, 0], fov: 62, feet: [12, 109.8, -2] },
      { name: 'Roof Garden', at: [-4, 109.8, 10.2], to: [10, 113, 2], fov: 84, feet: [-11, 109.8, 2] },
      { name: 'Crown', at: [9, 243.8, 11.5], to: [-8, 249, -4], fov: 84 },
    ],
    spills: [[[0, 4, 24], 0, 34, 7, 0xe8f0c8, 1.2], [[0, 4, -24], 180, 34, 7, 0xe8f0c8, 1.2]],
  },
  {
    id: 'cocoon', name: 'The Cocoon', own: '繭', from: 'Mode Gakuen Cocoon Tower, Tokyo', high: 204,
    line: 'A school of fashion in a white web. Silk hangs to dry inside the tip.',
    at: [-185, 295], half: [43, 42.4], cell: 3,
    rooms: [
      { lo: [-16, 168.05, -16], hi: [16, 198, 16], cell: 1, eye: [0, 173, 6], floors: [168.02] },
      { lo: [-17, 0.05, -17], hi: [17, 7.4, 17], cell: 0.8, eye: [0, 3, 10], floors: [0.03], closed: true },
      { lo: [15, 0.05, 14], hi: [39, 8.6, 34], cell: 0.7, eye: [27, 2.6, 24], floors: [0.04], closed: true },
    ],
    views: [
      { name: 'Whole Tower', at: [-96, 128, 196], to: [0, 104, 0], fov: 56, around: true },
      { name: 'Street', at: [-9, 1.7, 41], to: [4, 74, 0], fov: 88 },
      { name: 'Hall', at: [8, 1.7, 12.6], to: [-5, 3.2, 4], fov: 78 },
      { name: 'Silk Room', feet: [6, 169.8, 5.4], at: [9.4, 169.8, 8], to: [-3, 177, -3], fov: 86 },
      { name: 'Graduate Show', at: [27.2, 2, 32.6], to: [27, 2.4, 20], fov: 78 },
      { name: 'Big Spool', at: [22, 1.7, -2], to: [34, 3, -14], fov: 74 },
    ],
    spills: [[[0, 4, 18], 0, 30, 7, 0xf0e0ff, 1.3], [[0, 4, -18], 180, 30, 7, 0xf0e0ff, 1.1]],
  },
  {
    id: 'pair', name: 'The Pair', own: '対塔', from: 'Petronas Towers, Kuala Lumpur', high: 282,
    line: 'One red, one blue, on the plan of a star. They hold hands on the twenty-third floor.',
    at: [298.5, 402], half: [47.5, 47.4], cell: 3.6,
    rooms: [
      { lo: [-11, 104.05, -2.5], hi: [11, 112, 2.5], cell: 0.5, eye: [0, 105.9, 0], floors: [104.02, 108.22], closed: true },
      { lo: [-44, 0.05, -19], hi: [44, 11.3, 19], cell: 1.1, eye: [0, 4, 6], floors: [0.03], closed: true },
    ],
    views: [
      { name: 'Whole Tower', at: [-112, 150, 238], to: [0, 138, 0], fov: 58, around: true },
      { name: 'Street', at: [2, 1.7, 46], to: [-1, 88, 0], fov: 92 },
      { name: 'Lobby', at: [-6, 1.7, 13], to: [8, 4.4, -4], fov: 80 },
      { name: 'Between Them', at: [0, 74, 46], to: [0, 96, 0], fov: 80, feet: [1, 105.7, 0] },
      { name: 'Skybridge', at: [-9.6, 105.7, -0.6], to: [6, 105.9, 0.8], fov: 78, feet: [1, 105.7, 0] },
      { name: 'Red Star', feet: [-15, 1.7, 6], at: [-14, 1.7, 7.5], to: [-32, 3.4, -4], fov: 80 },
    ],
    spills: [[[0, 5, 20], 0, 26, 9, 0xffdcb0, 1.3], [[0, 5, -20], 180, 26, 9, 0xffdcb0, 1.3], [[-25.5, 5, 18], 0, 24, 9, 0xffc8b0, 1], [[25.5, 5, 18], 0, 24, 9, 0xd8e4ff, 1]],
  },
  {
    id: 'eight', name: 'Eightfold', own: '八重', from: 'Taipei 101, Taipei', high: 287,
    line: 'Eight cups of jade glass. A golden ball swings in the top so that nothing else does.',
    at: [-288, 189], half: [47.6, 46.6], cell: 3.6,
    rooms: [
      { lo: [-15, 186.05, -15], hi: [15, 222, 15], cell: 1, eye: [0, 191, 9.5], floors: [186.02, 195.4, 204.4], closed: true },
      { lo: [-24, 0.05, -24], hi: [24, 11.8, 24], cell: 1, eye: [0, 4, 15], floors: [0.03], closed: true },
    ],
    views: [
      { name: 'Whole Tower', at: [118, 160, 235], to: [0, 140, 0], fov: 58, around: true },
      { name: 'Street', at: [-7, 1.7, 45], to: [5, 84, 0], fov: 92 },
      { name: 'Hall', at: [13, 1.7, 20.5], to: [-3, 4.4, 6], fov: 82 },
      { name: 'The Weight', at: [8.6, 197.1, 7.4], to: [-1.5, 200.6, -2], fov: 86 },
      { name: 'Under the Weight', at: [-9.5, 187.7, 7.4], to: [1, 198, -1], fov: 90 },
      { name: 'The Clouds', at: [34, 96, 36], to: [6, 106, 0], fov: 66, feet: [8.6, 197.1, 7.4] },
    ],
    spills: [[[0, 5, 26], 0, 40, 10, 0xf0e4b8, 1.3], [[0, 5, -26], 180, 40, 10, 0xf0e4b8, 1.3], [[26, 5, 0], 90, 40, 10, 0xe0f0c8, 1], [[-26, 5, 0], -90, 40, 10, 0xe0f0c8, 1]],
  },
  {
    id: 'sail', name: 'White Sail', own: '白帆', from: 'Burj Al Arab, Dubai', high: 252,
    line: 'A hotel behind a hundred and eighty meters of cloth. Land on the round platform, or dine above it.',
    at: [187.9, -364.6], half: [45.9, 40.2], cell: 3.6,
    rooms: [
      { lo: [-19, 190.05, -38.5], hi: [19, 194.1, -23.6], cell: 1, eye: [0, 191.7, -27], floors: [190.03], closed: true },
      { lo: [-24, 0.05, -13], hi: [24, 60, 27], cell: 1, eye: [0, 5, 12], floors: [0.03], closed: true },
    ],
    views: [
      { name: 'Whole Tower', at: [150, 110, 205], to: [0, 118, 0], fov: 60, around: true },
      { name: 'Street', at: [-16, 1.7, 39], to: [2, 62, 2], fov: 92 },
      { name: 'Hall', at: [7, 1.7, 19], to: [-2, 7, -6], fov: 84 },
      { name: 'Look Up', at: [4, 1.7, 9], to: [-1, 60, 2], fov: 92 },
      { name: 'Landing Place', at: [-15, 184, 26], to: [3, 177, 4], fov: 74, feet: [2, 179.7, 14] },
      { name: 'Dining Room', at: [13, 191.7, -29], to: [-4, 191.2, -31], fov: 84 },
    ],
    spills: [[[0, 5, 30], 0, 34, 10, 0x6cb4ff, 0.6], [[20, 5, 2], 55, 30, 10, 0xffcf80, 1], [[-20, 5, 2], -55, 30, 10, 0xffcf80, 1]],
  },
  {
    id: 'forest', name: 'Standing Forest', own: '立森', from: 'Bosco Verticale, Milan', high: 155,
    line: 'Every balcony holds trees. A fox shrine and a hot spring hide in the grove on the roof.',
    at: [-65.3, -275.1], half: [52.8, 37.7], cell: 3.6,
    rooms: [
      { lo: [-35.8, 0.05, -14.8], hi: [-10.2, 3.2, 8.8], cell: 1, eye: [-23, 1.7, 6.8], floors: [0.03], closed: true },
      { lo: [13.7, 0.05, -6.3], hi: [36.3, 3.2, 14.3], cell: 1, eye: [25, 1.7, 12], floors: [0.03], closed: true },
      { lo: [-37, 151.6, -16], hi: [-9, 156.4, 10], cell: 1.2, eye: [-30, 153, 2], floors: [151.5] },
    ],
    views: [
      { name: 'Whole Tower', at: [-92, 104, 138], to: [0, 74, 0], fov: 60, around: true },
      { name: 'Street', at: [6, 1.7, 35], to: [-12, 46, 0], fov: 92 },
      { name: 'Balconies', at: [6, 84, 24], to: [-20, 90, 0], fov: 72, feet: [0, 90.6, 1] },
      { name: 'The Gates', at: [-31.4, 153.3, 9.4], to: [-31.8, 153, -8], fov: 76 },
      { name: 'Hot Spring', at: [-25, 153.4, -3], to: [-14, 151.4, 6], fov: 82 },
      { name: 'Entrance Hall', at: [-16, 1.7, 7.4], to: [-27, 1.5, 1], fov: 82 },
    ],
    spills: [[[-23, 3, 10.4], 0, 24, 8, 0xffc890, 1], [[25, 3, 15.8], 0, 24, 8, 0xffc890, 1]],
  },
  {
    id: 'stack', name: 'The Stack', own: '積木', from: '56 Leonard Street, New York', high: 229,
    line: 'Houses of glass, piled up as a child would. Climb it by its terraces, one jump at a time.',
    at: [399.8, 294.9], half: [36.9, 42.6], cell: 3.6,
    rooms: [
      { lo: [-15, 175.25, -14.6], hi: [15, 182.4, 14.6], cell: 1, eye: [3, 177, 8], floors: [175.23, 179.04], closed: true },
      { lo: [-10.9, 0.05, -10.9], hi: [10.9, 7.5, 10.9], cell: 1, eye: [0, 2.6, 9.4], floors: [0.03], closed: true },
    ],
    views: [
      { name: 'Whole Tower', at: [105, 130, 185], to: [0, 112, 0], fov: 60, around: true },
      { name: 'Street', at: [-20, 1.7, 36], to: [4, 48, 2], fov: 92 },
      { name: 'The Drop', at: [29, 1.7, 32], to: [16, 5, 12], fov: 82 },
      { name: 'Hall', feet: [-5.6, 1.7, 9], at: [-8, 1.7, 9.4], to: [3, 3, 3], fov: 84 },
      { name: 'Home', at: [-10.6, 177, 7.2], to: [5, 177.9, 6.2], fov: 88 },
      { name: 'Terraces', at: [34, 168, 34], to: [0, 176, 0], fov: 66, feet: [-10.6, 177, 7.2] },
    ],
    spills: [[[0, 5, 13], 0, 22, 9, 0xffd8a8, 1.2], [[13, 5, 0], 90, 22, 9, 0xffd8a8, 1], [[-13, 5, 0], -90, 22, 9, 0xffd8a8, 1]],
  },
  {
    id: 'moon', name: 'Moon Cage', own: '月籠', from: 'Fuji TV Building, Tokyo', high: 182,
    line: 'A radio station caught the moon and opened a bar in it. Ride the glass tube up from the square.',
    at: [65.3, 294.9], half: [52.8, 42.6], cell: 3.6,
    rooms: [
      { lo: [-7.2, 70.05, -11.4], hi: [15.2, 87.4, 11.4], cell: 1, eye: [4, 71.7, 6], floors: [70.02], closed: true },
      { lo: [-49, 0.05, -14], hi: [-25, 3.9, 14], cell: 1, eye: [-37, 1.7, 9.6], floors: [0.03], closed: true },
      { lo: [27, 0.05, -12], hi: [47, 3.9, 12], cell: 1, eye: [37, 1.7, 9.6], floors: [0.03], closed: true },
    ],
    views: [
      { name: 'Whole Tower', at: [-40, 104, 152], to: [0, 78, 0], fov: 64, around: true },
      { name: 'Street', at: [13, 1.7, 54], to: [1, 52, 0], fov: 84 },
      { name: 'Glass Tube', at: [18, 9, 28.7], to: [6.6, 22.9, 23], fov: 84 },
      { name: 'Moon Bar', at: [-1.4, 71.7, 6.2], to: [7, 73.4, -5], fov: 92 },
      { name: 'Under the Moon', at: [4, 1.7, 13], to: [4, 60, -1], fov: 92 },
      { name: 'The Way In', at: [-15.4, 71.7, 1], to: [4, 71.6, -0.6], fov: 78 },
    ],
    spills: [[[-37, 3, 16], 0, 22, 8, 0xdce8ff, 1], [[37, 3, 14], 0, 18, 8, 0xdce8ff, 1]],
  },
];

/** Those in the districts around the square mile, which the viewer page doesn't show yet. */
export const DISTRICT_LANDMARKS: readonly Landmark[] = [
  {
    id: 'vault', name: 'The Vault', own: '平穏塔', from: '33 Thomas Street, New York', high: 190,
    line: 'The Office of Public Calm keeps what it takes behind walls without a window.',
    at: [1250, 2990], half: [38, 33], cell: 4,
    rooms: [
      { lo: [-12, 1.28, -7], hi: [12, 176, 7], cell: 2.4, eye: [0, 30, 4], floors: [1.28], closed: true },
      { lo: [-22.2, 1.28, -16.2], hi: [22.2, 4.8, -7], cell: 1.3, eye: [2, 3, -9], floors: [1.28], closed: true },
      { lo: [-22.2, 1.28, -16.2], hi: [22.2, 8.4, 16.2], cell: 1.3, eye: [0, 4, 12.6], floors: [1.28], closed: true },
    ],
    views: [
      { name: 'Whole Tower', at: [-62, 150, 96], to: [0, 118, 0], fov: 75, around: true },
      { name: 'Street', at: [-17, 1.7, 36.5], to: [0, 15, 14], fov: 88 },
      { name: 'Hall', at: [3.6, 2.98, 15], to: [-1.6, 4.6, 7], fov: 82 },
      { name: 'Eleven Rooms', at: [2.6, 2.98, -9], to: [-1.4, 2.1, -15], fov: 84 },
      { name: 'Shaft', at: [7, 2.98, 4.6], to: [-2, 60, -5], fov: 95 },
      { name: 'The Drawer', at: [-0.9, 124, 2.4], to: [0.2, 123.9, -7], fov: 72 },
      { name: 'Vent', at: [-9.6, 143.7, 12], to: [6, 145, 7], fov: 85 },
    ],
    spills: [[[0, 2.9, 21.7], 0, 3, 3.2, 0xffdcae, 1]],
  },
  {
    id: 'central', name: 'Union Central', own: '連合中央駅', from: 'Grand Central, New York, and Tokyo Station', high: 62,
    line: 'Every line in the city ends under one painted sky.',
    at: [-1288, 314], half: [75, 73], cell: 4,
    rooms: [
      { lo: [34, 4.86, -17], hi: [58, 11.3, 17], cell: 1.3, eye: [41, 7, 0], floors: [4.86], closed: true },
      { lo: [-58, 4.86, -17], hi: [-34, 9.9, 17], cell: 1.3, eye: [-37, 7, 0], floors: [], closed: true },
      { lo: [-33, 0.1, -24.4], hi: [33, 43, 24.4], cell: 2, eye: [0, 9, 6], floors: [0.1], closed: true },
    ],
    views: [
      { name: 'Whole Station', at: [-56, 24, 84], to: [2, 21, 0], fov: 65, around: true },
      { name: 'Square', at: [-9, 1.7, 62], to: [2, 20, 24], fov: 82 },
      { name: 'Hall', at: [-31.9, 6.56, 4], to: [20, 13, -6], fov: 88 },
      { name: 'Oyster Bar', at: [36.4, 6.56, 7.6], to: [50, 6.3, -2], fov: 84 },
      { name: 'Lost Property', at: [-35.4, 6.56, 7], to: [-50, 6.3, -4], fov: 84 },
      { name: 'Platforms', at: [-9.5, 2.8, -30.6], to: [-2, 7, -60], fov: 88 },
    ],
    spills: [],
  },
  {
    id: 'bath', name: 'House of a Thousand Baths', own: '千湯', from: 'Dogo Onsen, Matsuyama, and Kanaguya, Nagano', high: 40,
    line: 'Five floors of wood, lamps and steam, grown for three hundred years.',
    at: [96, -3642], half: [27, 30], cell: 3,
    rooms: [
      { lo: [-14.8, 0.8, -16.6], hi: [15.6, 5.2, 10.8], cell: 1.2, eye: [0, 3, -1], floors: [0.8], closed: true },
      { lo: [-15, 6.6, -14.7], hi: [13, 10.1, 7.7], cell: 1.2, eye: [-1, 8.4, -3], floors: [], closed: true },
    ],
    views: [
      { name: 'Whole House', at: [30, 18, 56], to: [-1, 13, 0], fov: 62, around: true },
      { name: 'Street', at: [-9, 1.7, 27], to: [2, 12, 0], fov: 88 },
      { name: 'Great Bath', at: [9.2, 2.5, 4.2], to: [-2, 2.3, -12], fov: 84 },
      { name: 'Lobby', at: [-12.6, 2.5, 9.6], to: [4, 2.2, 6.4], fov: 86 },
      { name: 'Resting Room', at: [-12.8, 8.3, 6], to: [6, 7.6, -8], fov: 86 },
      { name: 'Balcony', at: [0, 8.2, 8.9], to: [14, 4, 24], fov: 84 },
    ],
    spills: [],
  },
];
/** The flat where the game begins, src/content/flat.ts. It is built and lit like a landmark, and no list of them has it. */
export const FLAT: Landmark = {
  id: 'flat', name: 'Flat 1207', own: '', from: '', high: 24, line: '', at: AT, half: [6, 6], cell: 0.5,
  air: { lo: [AIR.lo[0] - AT[0], AIR.lo[1], AIR.lo[2] - AT[1]], hi: [AIR.hi[0] - AT[0], AIR.hi[1], AIR.hi[2] - AT[1]] },
  rooms: [
    { lo: [ROOM[0], FLOOR + 0.05, ROOM[1] - 2.1], hi: [ROOM[2], CEILING - 0.05, ROOM[3]], cell: 0.34, eye: [0.6, FLOOR + 1.5, 0.9], floors: [] },
    { lo: [LANDING[0], FLOOR + 0.05, LANDING[1]], hi: [LANDING[2], FLOOR + 2.55, LANDING[3]], cell: 0.5, eye: [1.5, FLOOR + 1.6, -5.35], floors: [], closed: true },
  ],
  views: [
    { name: 'Awake', at: [1.9, FLOOR + 1.6, -1.2], to: [-3, FLOOR + 1.1, 3], fov: 84 },
    { name: 'Kitchen', at: [-2.4, FLOOR + 1.6, 1.2], to: [3.6, FLOOR + 1, -1.2], fov: 84 },
    { name: 'Notes', at: [0.4, FLOOR + 1.6, 2.2], to: [0.2, FLOOR + 1.2, -2], fov: 80 },
    { name: 'Nook', at: [-0.6, FLOOR + 1.6, 0.2], to: [-3.6, FLOOR + 0.9, -3.6], fov: 80 },
    { name: 'Hall', at: [1.9, FLOOR + 1.6, -0.2], to: [2.05, FLOOR + 1.4, -5], fov: 76 },
    { name: 'Landing', at: [-1.6, FLOOR + 1.6, -5.4], to: [5, FLOOR + 1.3, -5.3], fov: 80 },
    { name: 'Outside', at: [-13, FLOOR + 1, 12], to: [-3, FLOOR + 1.2, 2], fov: 60 },
  ],
  spills: [],
};
/** The same flat where nothing ever went off. Only a picture of it is in the game, see tools/landmarks/elsewhere.ts. */
export const ELSEWHERE: Landmark = {
  ...FLAT, id: 'elsewhere', name: 'Flat 1207, elsewhere',
  rooms: [{ lo: [ROOM[0], FLOOR, ROOM[1]], hi: [ROOM[2], CEILING, ROOM[3]], cell: 0.34, eye: [-0.3, FLOOR + 1.35, 1], floors: [] }],
  views: [
    { name: 'Breakfast', at: [1.9, FLOOR + 1.6, -1.2], to: [-3, FLOOR + 0.9, 2.4], fov: 84 },
    { name: 'Kitchen', at: [-2.4, FLOOR + 1.6, 0.6], to: [3.6, FLOOR + 1, -0.6], fov: 84 },
  ],
};
/** All that is built like one. */
export const BUILT: readonly Landmark[] = [...LANDMARKS, FLAT, ELSEWHERE];
