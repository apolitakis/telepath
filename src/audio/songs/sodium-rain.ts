import { boom, brass, chant, clap, deep, engine, fog, glass, grit, hat, heart, kick, lowTom, machine, midTom, openHat, rubber, section, sequence, shaker, snare, voices } from '../instruments.ts';
import { fill, once, type Song, type Tune } from '../song.ts';

const Gm9 = [43, 58, 62, 65, 69];
const Eb = [39, 58, 62, 67, 70];
const Cm9 = [36, 58, 62, 63, 67];
const Dm7 = [38, 57, 60, 65, 67];
const Bb = [46, 57, 62, 65, 69];
const FoverA = [45, 57, 60, 65, 67];
const Ebmaj9 = [39, 58, 62, 65, 67];
const F = [41, 57, 60, 62, 67];
const GmOverF = [41, 58, 62, 67];

/** Long calls from one roof to another, with room for the answer. */
const a: Tune = [
  [0, 4, 74, 4], [0, 8, 79, 8], [1, 0, 77, 6], [1, 6, 74, 10],
  [2, 4, 79, 4], [2, 8, 82, 6], [2, 14, 81, 2], [3, 0, 79, 14],
  [4, 4, 75, 4], [4, 8, 77, 2], [4, 10, 79, 6], [5, 0, 74, 14],
  [6, 4, 72, 4], [6, 8, 74, 2], [6, 10, 77, 6], [7, 0, 74, 14],
];
const b: Tune = [
  [0, 0, 74, 4], [0, 4, 77, 4], [0, 8, 82, 8], [1, 0, 81, 8], [1, 8, 77, 8],
  [2, 0, 84, 8], [2, 8, 81, 8], [3, 0, 77, 14],
  [4, 0, 79, 6], [4, 6, 77, 2], [4, 8, 74, 8], [5, 0, 70, 14],
  [6, 0, 72, 4], [6, 4, 74, 4], [6, 8, 77, 4], [6, 12, 79, 4], [7, 0, 81, 14],
];

/** Slow brass and a lot of sky. The calmest of them while nobody is looking for you. */
export const sodiumRain: Song = {
  name: 'Sodium Rain',
  mood: 'Slow brass and a lot of sky',
  bpm: 72,
  key: [7, 9, 10, 0, 2, 3, 5],
  swing: 0.1,
  chords: { a: [Gm9, Eb, Cm9, Dm7], b: [Bb, FoverA, Ebmaj9, F], c: [Gm9, GmOverF, Ebmaj9, Dm7] },
  form: 'cabac',
  layers: [
    { name: 'Fog', kind: 'chord', play: fog, loud: [1, 0.9, 0.85, 0.85, 0.95], beat: once(32), long: 32 },
    { name: 'Long bass', kind: 'bass', play: deep, loud: [0.7, 0.68, 0, 0, 0], line: ['0 - - - | - - - - | - - - - | - - . .', '0 - - - | - - - - | - - . . | 7 - - -'] },
    { name: 'Engine room', kind: 'bass', play: engine, loud: [0, 0.75, 0.9, 0.6, 0.8], line: ['0 - - - | - - - - | - - - - | - - - -'] },
    { name: 'Brass', kind: 'tune', play: brass, loud: [0.62, 0, 0, 0.95, 1], tune: { a, b } },
    { name: 'Brass below', kind: 'tune', play: brass, loud: [0, 0, 0, 0, 0.55], tune: { a, b }, up: -12 },
    { name: 'Windows', kind: 'arp', play: glass, loud: [0.5, 0.45, 0.35, 0.3, 0.3], beat: '..x...x...x...x.....x.....x.....', steps: [24, 31, 27, 34, 26], long: 3 },
    { name: 'Sequencer', kind: 'arp', play: sequence, loud: [0, 0.6, 0.7, 0.8, 0.9], beat: 'x-x-x-x-x-x-x-x-', steps: [0, 12, 7, 19, 15, 12, 7, 10], long: 1 },
    { name: 'Voices', kind: 'chord', play: voices, loud: [0, 0.85, 0.9, 0, 0], beat: once(32), long: 30 },
    { name: 'Heavy bass', kind: 'bass', play: rubber, loud: [0, 0, 0.85, 0, 0], line: ['0 - - . | . . 0 . | . . . . | 0 . 7 .', '0 - - . | . . 0 . | . . 10 - | 7 - 5 .'] },
    { name: 'Torn bass', kind: 'bass', play: grit, loud: [0, 0, 0, 1, 1.05], line: ['0^ . 0 0 | . 0 12 . | 0^ . 0 0 | . 0 10 12', '0^ . 0 0 | . 0 12 . | 0^ . 0 7 | . 10 7 5'] },
    { name: 'Section', kind: 'chord', play: section, loud: [0, 0, 0.5, 0.75, 0.9], beat: once(32, 16), long: 15 },
    { name: 'String machine', kind: 'chord', play: machine, loud: [0, 0, 0, 0.6, 0.95], beat: once(32), long: 32 },
    { name: 'Chant', kind: 'chord', play: chant, loud: [0, 0, 0, 0, 0.8], beat: 'x.......x.......', long: 6 },
    { name: 'Pulse', kind: 'drum', play: heart, loud: [0, 0.9, 0.9, 0, 0], beat: 'x.-.......x.....' },
    { name: 'Grains', kind: 'drum', play: shaker, loud: [0.2, 0.4, 0.55, 0.7, 0.8], beat: '..x...x...x...x-' },
    { name: 'Ticks', kind: 'drum', play: hat, loud: [0, 0, 0.5, 0.8, 1], beat: 'x-xxx-x-x-xxx-xx' },
    { name: 'Low tom', kind: 'drum', play: lowTom, loud: [0, 0, 0.8, 0.6, 0.8], beat: 'x.........x..x..' },
    { name: 'Toms falling', kind: 'drum', play: midTom, loud: [0, 0, 0, 0.8, 0.9], beat: fill(64, 'x.xxx.x.') },
    { name: 'Kick', kind: 'drum', play: kick, loud: [0, 0, 0, 1, 1], beat: 'x..x......x.....' },
    { name: 'Second kick', kind: 'drum', play: kick, loud: [0, 0, 0, 0, 0.85], beat: '......x.x.....x.' },
    { name: 'Snare', kind: 'drum', play: snare, loud: [0, 0, 0, 1, 1.05], beat: '....X.......X...' },
    { name: 'Claps', kind: 'drum', play: clap, loud: [0, 0, 0.6, 0, 0.7], beat: '............x...' },
    { name: 'Open hat', kind: 'drum', play: openHat, loud: [0, 0, 0, 0.4, 0.8], beat: '..x...x...x...x.' },
    { name: 'Far below', kind: 'drum', play: boom, loud: [0, 0, 0.7, 0.8, 1], beat: once(32) },
  ],
};
