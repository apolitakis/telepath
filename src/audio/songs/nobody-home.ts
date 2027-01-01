import { boom, chant, engine, fog, glass, grit, hat, heart, highTom, keys, kick, lowTom, machine, midTom, openHat, shaker, snare, solo, stab, throb, whistle } from '../instruments.ts';
import { fill, once, type Song, type Tune } from '../song.ts';

const Dm9 = [50, 57, 62, 64, 65];
const Bb = [46, 58, 62, 65, 69];
const Gm9 = [43, 57, 58, 62, 65];
const Asus = [45, 57, 62, 64, 67];
const F = [41, 57, 60, 65, 67];
const C = [48, 55, 60, 64, 67];
const BbOverD = [50, 58, 62, 65];
const GmOverD = [50, 58, 62, 67];
const DmLow = [50, 57, 60, 65];

/** It climbs a little farther every time, looks around, and goes back in. */
const a: Tune = [
  [0, 0, 74, 6], [0, 6, 76, 2], [0, 8, 77, 8], [1, 0, 76, 4], [1, 4, 74, 4], [1, 8, 69, 8],
  [2, 0, 74, 6], [2, 6, 76, 2], [2, 8, 77, 4], [2, 12, 81, 4], [3, 0, 79, 12],
  [4, 0, 82, 6], [4, 6, 81, 2], [4, 8, 79, 4], [4, 12, 77, 4], [5, 0, 79, 4], [5, 4, 77, 4], [5, 8, 74, 8],
  [6, 0, 76, 6], [6, 6, 77, 2], [6, 8, 76, 4], [6, 12, 74, 4], [7, 0, 76, 14],
];
const b: Tune = [
  [0, 0, 81, 8], [0, 8, 79, 4], [0, 12, 77, 4], [1, 0, 72, 12],
  [2, 0, 79, 8], [2, 8, 77, 4], [2, 12, 76, 4], [3, 0, 72, 4], [3, 4, 74, 10],
  [4, 0, 77, 8], [4, 8, 76, 4], [4, 12, 74, 4], [5, 0, 81, 12],
  [6, 0, 77, 6], [6, 6, 79, 2], [6, 8, 81, 4], [6, 12, 82, 4], [7, 0, 81, 14],
];

/** A bass that will not stop walking, one finger on a keyboard, and something whistling upstairs. */
export const nobodyHome: Song = {
  name: 'Nobody Home Upstairs',
  mood: 'A stubborn bass, one finger on the keys',
  bpm: 96,
  key: [2, 4, 5, 7, 9, 10, 0],
  swing: 0,
  chords: { a: [Dm9, Bb, Gm9, Asus], b: [F, C, Dm9, Bb], c: [DmLow, BbOverD, GmOverD, Asus] },
  form: 'caabab',
  layers: [
    { name: 'Fog', kind: 'chord', play: fog, loud: [0.8, 0.75, 0.8, 0.85, 0.95], beat: once(32), long: 32 },
    { name: 'Engine room', kind: 'bass', play: engine, loud: [0, 0.5, 0.8, 0, 0.7], line: ['0 - - - | - - - - | - - - - | - - - -'] },
    { name: 'Walking bass', kind: 'bass', play: throb, loud: [0.65, 0.85, 1, 0, 0], line: ['0 . 0 . | 0 . 0 . | 0 . 0 . | 0 . 0 .', '0 . 0 . | 0 . 0 . | 0 . 0 . | 7 . 10 .'] },
    { name: 'Running bass', kind: 'bass', play: grit, loud: [0, 0, 0, 1, 1.05], line: ['0^ 0 12 0 | 0 0 12 0 | 0^ 0 12 0 | 0 0 12 0', '0^ 0 12 0 | 0 0 12 0 | 0^ 0 12 0 | 7 7 10 10'] },
    { name: 'One finger', kind: 'arp', play: keys, loud: [0.75, 0, 0.8, 0.6, 0.6], beat: 'x..x..x.x..x..x.', steps: [12, 19, 15, 24, 19, 15], long: 3 },
    { name: 'The same, unsure', kind: 'arp', play: keys, loud: [0, 0.85, 0, 0, 0], beat: 'x.....x.........', steps: [12, 15, 12, 10], long: 3 },
    { name: 'Whistle', kind: 'tune', play: whistle, loud: [0.7, 0, 0, 0, 0], only: 'ab', tune: { a, b } },
    { name: 'Lead', kind: 'tune', play: solo, loud: [0, 0, 0, 1, 1], tune: { a, b } },
    { name: 'Lead above', kind: 'tune', play: solo, loud: [0, 0, 0, 0, 0.4], tune: { a, b }, up: 12 },
    { name: 'Cold light', kind: 'arp', play: glass, loud: [0.4, 0.5, 0.6, 0, 0], beat: '............x.......x...........', steps: [24, 31, 27, 34], long: 4 },
    { name: 'String machine', kind: 'chord', play: machine, loud: [0, 0, 0.45, 0.6, 0.9], beat: once(32), long: 32 },
    { name: 'Chant', kind: 'chord', play: chant, loud: [0, 0, 0, 0, 0.9], beat: 'x.........x.....', long: 5 },
    { name: 'Stabs', kind: 'chord', play: stab, loud: [0, 0, 0, 0.7, 0.85], beat: 'x.....x.........................', long: 2 },
    { name: 'Pulse', kind: 'drum', play: heart, loud: [0, 0.8, 0.95, 0, 0], beat: 'x..-............' },
    { name: 'Ticks', kind: 'drum', play: hat, loud: [0, 0.4, 0.6, 0.8, 0.9], beat: 'x.-.x.-.x.-.x.-x' },
    { name: 'Grains', kind: 'drum', play: shaker, loud: [0.3, 0.3, 0.5, 0.6, 0.7], beat: '-.x.-.x.-.x.-.xx' },
    { name: 'Low tom', kind: 'drum', play: lowTom, loud: [0, 0, 0.8, 0.5, 0.7], beat: 'x.....x.....x...' },
    { name: 'Toms falling', kind: 'drum', play: highTom, loud: [0, 0, 0.5, 0.8, 0.9], beat: fill(128, 'xx......') },
    { name: 'and falling', kind: 'drum', play: midTom, loud: [0, 0, 0.5, 0.8, 0.9], beat: fill(128, 'x.xx..') },
    { name: 'Kick', kind: 'drum', play: kick, loud: [0, 0, 0, 1, 1], beat: 'x.....x.x.......' },
    { name: 'Second kick', kind: 'drum', play: kick, loud: [0, 0, 0, 0, 0.8], beat: '....x.......x.x.' },
    { name: 'Snare', kind: 'drum', play: snare, loud: [0, 0, 0, 0.9, 1], beat: '....X.......X...' },
    { name: 'Open hat', kind: 'drum', play: openHat, loud: [0, 0, 0, 0.5, 0.8], beat: '..x...x...x...x.' },
    { name: 'Far below', kind: 'drum', play: boom, loud: [0, 0, 0.7, 0.6, 0.9], beat: once(32) },
  ],
};
