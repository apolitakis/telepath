import { boom, clap, deep, engine, fog, glass, grit, hat, heart, highTom, kick, lowTom, machine, midTom, openHat, rubber, section, sequence, shaker, snare, solo, stab, voices, whistle } from '../instruments.ts';
import { fill, once, type Song, type Tune } from '../song.ts';

const Am9 = [45, 57, 59, 60, 64];
const Fmaj7 = [41, 57, 60, 64, 67];
const CoverE = [40, 55, 60, 64, 67];
const G = [43, 55, 59, 62, 64];
const Dm9 = [38, 57, 60, 64, 65];
const Am7 = [45, 55, 60, 64, 67];
const Em7 = [40, 55, 59, 62, 64];
const AmOverF = [41, 57, 60, 64];
const GoverA = [45, 55, 59, 62];

/** Steps that keep getting wider, as on a lift with a glass wall. */
const a: Tune = [
  [0, 0, 76, 12], [0, 12, 79, 4], [1, 0, 76, 4], [1, 4, 74, 4], [1, 8, 72, 8],
  [2, 0, 69, 8], [2, 8, 72, 8], [3, 0, 76, 14],
  [4, 0, 79, 8], [4, 8, 84, 8], [5, 0, 83, 4], [5, 4, 79, 4], [5, 8, 76, 8],
  [6, 0, 74, 12], [6, 12, 71, 4], [7, 0, 74, 14],
];
const b: Tune = [
  [0, 0, 77, 8], [0, 8, 76, 4], [0, 12, 74, 4], [1, 0, 81, 12],
  [2, 0, 79, 8], [2, 8, 76, 8], [3, 0, 72, 12],
  [4, 0, 74, 4], [4, 4, 76, 4], [4, 8, 79, 8], [5, 0, 83, 12],
  [6, 0, 84, 8], [6, 8, 83, 4], [6, 12, 79, 4], [7, 0, 76, 14],
];

/** Sequencers that climb past lit windows, in the light of something large. */
export const longWayUp: Song = {
  name: 'The Long Way Up',
  mood: 'Sequencers climbing past lit windows',
  bpm: 112,
  key: [9, 11, 0, 2, 4, 5, 7],
  swing: 0,
  chords: { a: [Am9, Fmaj7, CoverE, G], b: [Dm9, Am7, Em7, Fmaj7], c: [Am9, AmOverF, GoverA, Am9] },
  form: 'cababa',
  layers: [
    { name: 'Fog', kind: 'chord', play: fog, loud: [0.9, 0.8, 0.8, 0.9, 1], beat: once(32), long: 32 },
    { name: 'Long bass', kind: 'bass', play: deep, loud: [0.75, 0.7, 0, 0, 0], line: ['0 - - - | - - - - | - - - - | - - - .'] },
    { name: 'Climbing sequencer', kind: 'arp', play: sequence, loud: [0.55, 0.5, 0.7, 0.75, 0.85], beat: 'X-x-X-x-X-x-X-x-', steps: [0, 7, 12, 14, 19, 12, 7, 24], long: 1 },
    { name: 'Another, in threes', kind: 'arp', play: sequence, loud: [0, 0, 0.45, 0.5, 0.65], beat: 'x..x..x..x..x..x..x..x..x..x..x.', steps: [24, 31, 28, 36, 31], long: 1 },
    { name: 'Windows', kind: 'arp', play: glass, loud: [0.5, 0.4, 0, 0.35, 0.35], beat: '......x.........x.....x.........', steps: [24, 31, 28, 35], long: 4 },
    { name: 'Whistle', kind: 'tune', play: whistle, loud: [0.55, 0, 0, 0, 0], only: 'b', tune: { a, b } },
    { name: 'Lead', kind: 'tune', play: solo, loud: [0, 0, 0, 0.95, 1], tune: { a, b } },
    { name: 'Lead above', kind: 'tune', play: solo, loud: [0, 0, 0, 0, 0.35], tune: { a, b }, up: 12 },
    { name: 'Engine room', kind: 'bass', play: engine, loud: [0, 0.6, 0.8, 0.5, 0.7], line: ['0 - - - | - - - - | - - - - | - - - -'] },
    { name: 'Rolling bass', kind: 'bass', play: rubber, loud: [0, 0, 0.9, 0, 0], line: ['. . 0 - | . . 0 - | . . 0 - | . . 7 -', '. . 0 - | . . 0 - | . . 0 - | 12 - 7 -'] },
    { name: 'Off the beat', kind: 'bass', play: grit, loud: [0, 0, 0, 1, 1.05], line: ['. 0 0^ 0 | . 0 0^ 0 | . 0 0^ 0 | . 0 12^ 0', '. 0 0^ 0 | . 0 0^ 0 | . 0 0^ 7 | . 7 12^ 7'] },
    { name: 'Voices', kind: 'chord', play: voices, loud: [0, 0.75, 0.5, 0, 0.8], beat: once(32), long: 30 },
    { name: 'Section', kind: 'chord', play: section, loud: [0, 0, 0, 0.6, 0.8], beat: once(32, 16), long: 15 },
    { name: 'Stabs', kind: 'chord', play: stab, loud: [0, 0, 0, 0, 0.7], beat: 'x..x..x.........', long: 2 },
    { name: 'String machine', kind: 'chord', play: machine, loud: [0, 0, 0.35, 0.6, 0.9], beat: once(32), long: 32 },
    { name: 'Pulse', kind: 'drum', play: heart, loud: [0, 0.8, 0, 0, 0], beat: 'x..-....x..-....' },
    { name: 'Soft kick', kind: 'drum', play: heart, loud: [0, 0, 1, 0, 0], beat: 'x...x...x...x...' },
    { name: 'Grains', kind: 'drum', play: shaker, loud: [0.25, 0.45, 0.6, 0.7, 0.8], beat: '-.x--.x--.x--.xx' },
    { name: 'Ticks', kind: 'drum', play: hat, loud: [0, 0.3, 0.5, 0.7, 0.9], beat: '--x---x---x---xx' },
    { name: 'Kick', kind: 'drum', play: kick, loud: [0, 0, 0, 1, 1], beat: 'x...x...x...x...' },
    { name: 'Second kick', kind: 'drum', play: kick, loud: [0, 0, 0, 0, 0.7], beat: '..............x.' },
    { name: 'Claps', kind: 'drum', play: clap, loud: [0, 0, 0.45, 0.6, 0.7], beat: '....x.......x...' },
    { name: 'Snare', kind: 'drum', play: snare, loud: [0, 0, 0, 0.7, 1], beat: '....X.......X...' },
    { name: 'Open hat', kind: 'drum', play: openHat, loud: [0, 0, 0, 0.7, 0.9], beat: '..x...x...x...x.' },
    { name: 'Toms falling', kind: 'drum', play: highTom, loud: [0, 0, 0.5, 0.8, 0.9], beat: fill(128, 'x.x.........') },
    { name: 'and falling', kind: 'drum', play: midTom, loud: [0, 0, 0.5, 0.8, 0.9], beat: fill(128, 'x.x.....') },
    { name: 'Low tom', kind: 'drum', play: lowTom, loud: [0, 0, 0.6, 0.8, 0.9], beat: fill(128, 'x.x.') },
    { name: 'Far below', kind: 'drum', play: boom, loud: [0, 0, 0.5, 0.6, 0.9], beat: once(64) },
  ],
};
