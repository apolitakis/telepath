import { airPad, bell, clap, deep, hat, kick, lead, openHat, organ, pluck, rim, shaker, snare, stab, wash, wideBass } from '../instruments.ts';
import type { Song, Tune } from '../song.ts';

const Bb9 = [46, 57, 60, 62, 65];
const C6 = [48, 57, 62, 64, 67];
const Dm9 = [50, 57, 60, 64, 65];
const Am7 = [45, 55, 60, 64, 67];
const Gm9 = [43, 58, 62, 65, 69];
const DmLow = [50, 57, 62, 65];

/** One shape, four windows: up the stairs, and a skip on the landing. */
const a: Tune = [
  [0, 0, 77, 3], [0, 3, 81, 3], [0, 6, 84, 4], [0, 10, 81, 2], [0, 12, 79, 4], [1, 0, 77, 6], [1, 8, 74, 6],
  [2, 0, 79, 3], [2, 3, 81, 3], [2, 6, 84, 4], [2, 10, 86, 2], [2, 12, 84, 4], [3, 0, 81, 6], [3, 8, 79, 6],
  [4, 0, 81, 3], [4, 3, 84, 3], [4, 6, 88, 4], [4, 10, 86, 2], [4, 12, 84, 4], [5, 0, 86, 10],
  [6, 0, 84, 3], [6, 3, 81, 3], [6, 6, 79, 4], [6, 10, 76, 2], [6, 12, 79, 4], [7, 0, 81, 12],
];
/** Starts late and leans on the wrong foot. */
const b: Tune = [
  [0, 2, 74, 2], [0, 4, 77, 2], [0, 6, 82, 4], [0, 10, 81, 6], [1, 0, 77, 4], [1, 4, 74, 8],
  [2, 2, 76, 2], [2, 4, 79, 2], [2, 6, 84, 4], [2, 10, 81, 6], [3, 0, 79, 4], [3, 4, 76, 8],
  [4, 2, 77, 2], [4, 4, 81, 2], [4, 6, 86, 4], [4, 10, 84, 6], [5, 0, 81, 4], [5, 4, 77, 8],
  [6, 2, 79, 2], [6, 4, 84, 2], [6, 6, 88, 4], [6, 10, 86, 4], [6, 14, 84, 2], [7, 0, 79, 8], [7, 8, 76, 8],
];
const c: Tune = [
  [0, 0, 74, 2], [0, 2, 74, 2], [0, 5, 77, 3], [0, 8, 76, 2], [0, 10, 74, 2], [0, 12, 72, 4], [1, 0, 74, 8],
  [2, 0, 74, 2], [2, 2, 74, 2], [2, 5, 81, 3], [2, 8, 79, 2], [2, 10, 77, 2], [2, 12, 76, 4], [3, 0, 77, 8],
  [4, 0, 77, 2], [4, 2, 77, 2], [4, 5, 82, 3], [4, 8, 81, 2], [4, 10, 79, 2], [4, 12, 77, 4], [5, 0, 74, 8],
  [6, 0, 77, 2], [6, 2, 81, 2], [6, 5, 84, 3], [6, 8, 82, 2], [6, 10, 81, 2], [6, 12, 79, 4], [7, 0, 76, 8], [7, 8, 81, 8],
];

const seven = (bar: string, last: string): string => bar.repeat(7) + last;

/** Glass bells and a skipping two-step: the sunny end of a club. D minor that keeps looking at F major. */
export const glassArcade: Song = {
  name: 'Glass Arcade',
  mood: 'Glass bells over a skipping two-step: the sunny end of a club',
  bpm: 128,
  key: [2, 4, 5, 7, 9, 10, 0],
  swing: 0.2,
  chords: { a: [Bb9, C6, Dm9, Am7], b: [Gm9, Am7, Bb9, C6], c: [DmLow, Dm9, Bb9, Bb9] },
  form: 'aabacb',
  layers: [
    { name: 'Breath', kind: 'chord', play: airPad, loud: [0.7, 0.65, 0.75, 0.85, 1], beat: `x${'.'.repeat(31)}`, long: 32 },
    { name: 'Glass', kind: 'arp', play: bell, loud: [0.7, 0, 0, 0.5, 0.6], beat: 'x.....x.....x...', steps: [12, 19, 15, 24, 22, 19, 15], long: 4 },
    { name: 'Far tune', kind: 'tune', play: bell, loud: [0, 0.45, 0, 0, 0], tune: { a, b } },
    { name: 'Ticking', kind: 'arp', play: pluck, loud: [0, 0.6, 0.95, 0.75, 0.85], beat: 'x.x-x.x-x.x-x.x-', steps: [0, 7, 12, 3, 7, 15, 12, 10], long: 1 },
    { name: 'Lead', kind: 'tune', play: lead, loud: [0, 0, 0, 1.05, 1.1], tune: { a, b, c }, up: -12 },
    { name: 'Lead above', kind: 'tune', play: lead, loud: [0, 0, 0, 0, 0.5], tune: { a, b, c } },
    { name: 'Stabs', kind: 'chord', play: stab, loud: [0, 0, 0, 1, 1.1], beat: '...x..x....x..x.', long: 2 },
    { name: 'Organ', kind: 'chord', play: organ, loud: [0, 0, 0.8, 0, 0], beat: '......x.......x.', long: 2 },
    { name: 'Floor', kind: 'bass', play: deep, loud: [0.55, 0.55, 0.6, 0, 0], line: ['0 - - - | - - - - | . . . . | . . . .', '0 - - - | - - - - | . . 7 - | - - . .'] },
    { name: 'Low pulse', kind: 'bass', play: wideBass, loud: [0, 0.55, 0.85, 0, 0], line: ['0 . 0 . | . . 0 . | 0 . . 0 | . . 0 .', '0 . 0 . | . . 0 . | 0 . . 3 | . . 5 .'] },
    { name: 'Rolling bass', kind: 'bass', play: wideBass, loud: [0, 0, 0, 1, 1.1], line: ['0^ - - . | . . 0 12~ | 0 - - . | . 7 - -', '0^ - - . | . . 0 12~ | 10 - 7 . | 5 - 3 -'] },
    { name: 'Hats', kind: 'drum', play: hat, loud: [0, 0.6, 0.9, 1, 1.1], beat: 'x.xxx.xxx.xxx.x-' },
    { name: 'Shaker', kind: 'drum', play: shaker, loud: [0, 0, 0.8, 0.8, 1], beat: '-xx--xx--xx--xx-' },
    { name: 'Rim', kind: 'drum', play: rim, loud: [0, 0, 0.8, 0.5, 0.6], beat: '....x..-....x...' },
    { name: 'Soft kick', kind: 'drum', play: kick, loud: [0, 0, 0.7, 0, 0], beat: 'x.........x.....' },
    { name: 'Kick', kind: 'drum', play: kick, loud: [0, 0, 0, 1, 1], beat: `${'X.........x.....X......x..x.....'.repeat(3)}X.........x.....X.........x.....` },
    { name: 'Claps', kind: 'drum', play: clap, loud: [0, 0, 0, 0.8, 0.9], beat: '....x.......x...' },
    { name: 'Snare', kind: 'drum', play: snare, loud: [0, 0, 0, 0.6, 0.9], beat: '....x..-.-..x...' },
    { name: 'Open hat', kind: 'drum', play: openHat, loud: [0, 0, 0, 0.7, 0.9], beat: '..x.......x.....' },
    { name: 'Rush', kind: 'drum', play: snare, loud: [0, 0, 0, 0.5, 0.85], beat: seven('................', '........--x-xxXX') },
    { name: 'Second kick', kind: 'drum', play: kick, loud: [0, 0, 0, 0, 0.75], beat: '....x...x...x..x' },
    { name: 'Wash', kind: 'drum', play: wash, loud: [0, 0, 0, 0, 1], beat: 'x...x...x...x...' },
  ],
};
