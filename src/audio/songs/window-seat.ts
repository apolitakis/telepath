import { beads, boom, chant, chop, clap, deep, engine, fog, glass, glow, grit, hat, heart, highTom, keys, kick, lowTom, machine, midTom, openHat, rubber, section, sequence, shaker, shimmer, snare, voices, wire } from '../instruments.ts';
import { fill, once, type Song, type Tune } from '../song.ts';

const Fmaj7 = [41, 57, 60, 64, 67];
const CoverE = [40, 55, 60, 62, 64];
const Dm7 = [38, 57, 60, 65, 67];
const Bbmaj7 = [46, 57, 58, 62, 65];
const Cadd9 = [48, 55, 60, 62, 64];
const Am7 = [45, 55, 60, 64, 67];
const Dm = [38, 57, 62, 65, 69];
const Gm9 = [43, 57, 58, 62, 65];
const Csus = [36, 55, 60, 65, 67];

/** It leans on a note and lets go of it. The same sigh every time. */
const a: Tune = [
  [0, 0, 76, 6], [0, 6, 74, 2], [0, 8, 72, 22],
  [2, 0, 76, 6], [2, 6, 74, 2], [2, 8, 72, 22],
  [4, 0, 77, 6], [4, 6, 76, 2], [4, 8, 72, 22],
  [6, 0, 74, 30],
];
const b: Tune = [
  [0, 0, 74, 12], [0, 12, 72, 4], [1, 0, 74, 14],
  [2, 0, 76, 30],
  [4, 0, 76, 12], [4, 12, 74, 4], [5, 0, 72, 14],
  [6, 0, 74, 30],
];
/** Answers the keys from across the aisle. */
const answer: Tune = [[1, 8, 69, 8], [3, 8, 67, 8], [7, 8, 70, 8]];

/** The last seat by the glass, and somebody you used to know. */
export const windowSeat: Song = {
  name: 'Window Seat',
  mood: 'Tender, somebody you used to know',
  bpm: 100,
  key: [2, 4, 5, 7, 9, 10, 0],
  swing: 0.08,
  chords: { a: [Fmaj7, CoverE, Dm7, Bbmaj7], b: [Bbmaj7, Cadd9, Am7, Dm], c: [Fmaj7, Dm7, Fmaj7, Bbmaj7], d: [Gm9, Am7, Bbmaj7, Csus] },
  form: 'cabadb',
  layers: [
    { name: 'Fog', kind: 'chord', play: fog, loud: [0.95, 0.85, 0.8, 0.9, 1], beat: once(32), long: 32, moves: 0.25 },
    { name: 'Underside of a cloud', kind: 'chord', play: shimmer, loud: [0.6, 0.4, 0, 0.5, 0.7], only: 'bd', beat: once(32), long: 32 },
    { name: 'Long bass', kind: 'bass', play: deep, loud: [0.75, 0.7, 0, 0, 0], line: ['0 - - - | - - - - | - - 0 - | - - - .', '0 - - - | - - - - | - - . . | 7 - - .'] },
    { name: 'Rain on the glass', kind: 'arp', play: beads, loud: [0.65, 0.6, 0.65, 0.65, 0.8], beat: 'X.-xx.-xX.-xx-.x', steps: [12, 19, 16, 24, 19, 14], long: 2, moves: 0.4 },
    { name: 'Keys', kind: 'tune', play: keys, loud: [0.85, 0, 0, 0, 0], only: 'ab', tune: { a, b } },
    { name: 'Across the aisle', kind: 'tune', play: glow, loud: [0.6, 0, 0, 0, 0], only: 'a', tune: { a: answer } },
    { name: 'Streetlights', kind: 'arp', play: glass, loud: [0.4, 0.45, 0.35, 0.3, 0.3], beat: 'x.......................x.......', steps: [31, 28, 36], long: 4, only: 'cd' },
    { name: 'Lead', kind: 'tune', play: glow, loud: [0, 0, 0, 0.75, 0.8], tune: { a, b } },
    { name: 'Engine room', kind: 'bass', play: engine, loud: [0, 0.6, 0.8, 0.5, 0.7], line: ['0 - - - | - - - - | - - - - | - - - -'] },
    { name: 'Sequencer', kind: 'arp', play: sequence, loud: [0, 0.35, 0.6, 0.7, 0.8], beat: 'x.x.x.x.x.x.x.x-', steps: [0, 7, 12, 7, 15, 12], long: 1, moves: 0.35 },
    { name: 'Rain, harder', kind: 'arp', play: sequence, loud: [0, 0, 0, 0.5, 0.75], beat: '-x-x-x-x-x-x-x-x', steps: [24, 19, 28, 24, 31], long: 1, moves: 0.5 },
    { name: 'Uneasy bass', kind: 'bass', play: rubber, loud: [0, 0, 0.95, 0, 0], line: ['0 - . 0 | . . 0 - | . . 0 . | 7 - . .', '0 - . 0 | . . 0 - | . . 0 . | 7 - 5 -'] },
    { name: 'Running bass', kind: 'bass', play: grit, loud: [0, 0, 0, 1, 1.05], line: ['0^ . 0 . | 0 0 . 0 | 0^ . 0 . | 0 0 12 .', '0^ . 0 . | 0 0 . 0 | 0^ . 0 . | 7 7 5 .'] },
    { name: 'Live wire', kind: 'arp', play: wire, loud: [0, 0, 0, 0, 0.75], beat: 'X.-xX.-xX.-xX.xx', steps: [0, 12, 0, 7, 0, 10], long: 1, up: -12, moves: 0.6 },
    { name: 'Voices', kind: 'chord', play: voices, loud: [0, 0.85, 0.6, 0, 0], beat: once(32), long: 30 },
    { name: 'Section', kind: 'chord', play: section, loud: [0, 0, 0.4, 0.65, 0.85], beat: once(32, 16), long: 15 },
    { name: 'String machine', kind: 'chord', play: machine, loud: [0, 0, 0.35, 0.65, 0.95], beat: once(32), long: 32 },
    { name: 'Cut strings', kind: 'chord', play: chop, loud: [0, 0, 0, 0.5, 0.8], beat: 'x..xx..x.x..x..x', long: 1, moves: 0.4 },
    { name: 'Chant', kind: 'chord', play: chant, loud: [0, 0, 0, 0, 0.8], beat: 'x.........x.....', long: 6 },
    { name: 'Pulse', kind: 'drum', play: heart, loud: [0, 0.8, 0.95, 0, 0], beat: 'x.....-.x.......' },
    { name: 'Grains', kind: 'drum', play: shaker, loud: [0.3, 0.45, 0.6, 0.7, 0.8], beat: 'x-x-X-x-x-x-X-x-' },
    { name: 'Ticks', kind: 'drum', play: hat, loud: [0, 0.3, 0.5, 0.7, 0.9], beat: '..x...x-..x...xx' },
    { name: 'Kick', kind: 'drum', play: kick, loud: [0, 0, 0, 1, 1], beat: 'x.....x...x.....' },
    { name: 'Second kick', kind: 'drum', play: kick, loud: [0, 0, 0, 0, 0.8], beat: '...x....x.....x.' },
    { name: 'Claps', kind: 'drum', play: clap, loud: [0, 0, 0.45, 0.4, 0.6], beat: '....x.......x...' },
    { name: 'Snare', kind: 'drum', play: snare, loud: [0, 0, 0, 0.85, 1], beat: '....X.......X...' },
    { name: 'Open hat', kind: 'drum', play: openHat, loud: [0, 0, 0, 0.5, 0.8], beat: '..x...x...x...x.' },
    { name: 'Toms falling', kind: 'drum', play: highTom, loud: [0, 0, 0.5, 0.8, 0.9], beat: fill(128, 'x.xx........') },
    { name: 'and falling', kind: 'drum', play: midTom, loud: [0, 0, 0.5, 0.8, 0.9], beat: fill(128, 'x.xx....') },
    { name: 'Low tom', kind: 'drum', play: lowTom, loud: [0, 0, 0.6, 0.8, 0.9], beat: fill(128, 'x.xx') },
    { name: 'Far below', kind: 'drum', play: boom, loud: [0, 0, 0.5, 0.7, 0.9], beat: once(64) },
  ],
};
