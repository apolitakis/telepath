import { boom, chant, clap, engine, fog, glass, grit, hat, heart, highTom, keys, kick, lowTom, machine, midTom, rubber, section, sequence, shaker, snare, solo, stab, throb, whistle } from '../instruments.ts';
import { fill, once, type Song, type Tune } from '../song.ts';

const Dm = [38, 57, 62, 65];
const DmFlat9 = [38, 57, 63, 65];
const EbOverD = [38, 58, 63, 67];
const Gm = [43, 58, 62, 67];
const Eb = [39, 58, 63, 67];
const Cm = [36, 55, 60, 63];
const Bb = [34, 58, 62, 65];

/** Two notes next to each other that can't leave each other alone. */
const a: Tune = [
  [0, 0, 74, 8], [0, 8, 75, 8], [1, 0, 74, 14],
  [2, 0, 77, 6], [2, 6, 75, 2], [2, 8, 74, 8], [3, 0, 69, 14],
  [4, 0, 74, 4], [4, 4, 75, 4], [4, 8, 79, 8], [5, 0, 77, 4], [5, 4, 75, 10],
  [6, 0, 74, 4], [6, 4, 72, 4], [6, 8, 69, 4], [6, 12, 70, 4], [7, 0, 69, 14],
];
const b: Tune = [
  [0, 0, 82, 8], [0, 8, 81, 2], [0, 10, 79, 6], [1, 0, 74, 12],
  [2, 0, 79, 8], [2, 8, 77, 2], [2, 10, 75, 6], [3, 0, 70, 12],
  [4, 0, 75, 4], [4, 4, 74, 4], [4, 8, 72, 8], [5, 0, 79, 12],
  [6, 0, 77, 4], [6, 4, 75, 4], [6, 8, 74, 8], [7, 0, 74, 14],
];

/** Five notes in a row that never line up with the bar, and a pulse behind you. */
export const curfew: Song = {
  name: 'Curfew',
  mood: 'Five notes going round, footsteps behind you',
  bpm: 88,
  key: [2, 3, 5, 7, 9, 10, 0],
  swing: 0,
  chords: { a: [Dm, DmFlat9, EbOverD, Dm], b: [Gm, Eb, Cm, Dm], c: [Dm, Bb, Cm, DmFlat9] },
  form: 'acabcb',
  layers: [
    { name: 'Fog', kind: 'chord', play: fog, loud: [0.7, 0.7, 0.7, 0.75, 0.85], beat: once(32), long: 32 },
    { name: 'Engine room', kind: 'bass', play: engine, loud: [0.7, 0.8, 0.9, 0.6, 0.8], line: ['0 - - - | - - - - | - - - - | - - - -'] },
    { name: 'Five notes', kind: 'arp', play: keys, loud: [0.8, 0.85, 0.7, 0, 0.6], beat: 'x.x.x.x.x.x.x.x.', steps: [12, 19, 15, 12, 24], long: 2 },
    { name: 'Five notes, harder', kind: 'arp', play: sequence, loud: [0, 0, 0.55, 0.9, 1], beat: 'x-x-x-x-x-x-x-x-', steps: [0, 12, 7, 3, 12], long: 1 },
    { name: 'Footsteps', kind: 'bass', play: throb, loud: [0, 0.75, 0, 0, 0], line: ['0 . . . | . . 0 . | . . . . | . . . .', '0 . . . | . . 0 . | . . . . | 1 . . .'] },
    { name: 'Faster footsteps', kind: 'bass', play: rubber, loud: [0, 0, 1, 0, 0], line: ['0 . 0 . | . . 0 . | 0 . . . | 0 . 1 .', '0 . 0 . | . . 0 . | 0 . . . | 3 - 1 -'] },
    { name: 'Running bass', kind: 'bass', play: grit, loud: [0, 0, 0, 1, 1.05], line: ['0^ 0 . 0 | 0 . 0^ 0 | . 0 0 . | 0^ 0 1 0', '0^ 0 . 0 | 0 . 0^ 0 | . 0 0 . | 3^ 3 1 1'] },
    { name: 'Whistle', kind: 'tune', play: whistle, loud: [0.55, 0.4, 0, 0, 0], only: 'b', tune: { b } },
    { name: 'Lead', kind: 'tune', play: solo, loud: [0, 0, 0, 0.95, 1], tune: { a, b } },
    { name: 'Lead above', kind: 'tune', play: solo, loud: [0, 0, 0, 0, 0.35], tune: { a, b }, up: 12 },
    { name: 'Cold light', kind: 'arp', play: glass, loud: [0.4, 0.5, 0.5, 0, 0], beat: '....................x.....x.....', steps: [27, 24, 31, 24], long: 4 },
    { name: 'String machine', kind: 'chord', play: machine, loud: [0, 0.3, 0.55, 0.6, 0.9], beat: once(32), long: 32 },
    { name: 'Section', kind: 'chord', play: section, loud: [0, 0, 0, 0.7, 0.85], beat: once(32, 16), long: 14 },
    { name: 'Stabs', kind: 'chord', play: stab, loud: [0, 0, 0, 0.6, 0.8], beat: '..........x..x..', long: 2 },
    { name: 'Chant', kind: 'chord', play: chant, loud: [0, 0, 0, 0, 0.9], beat: 'x.......x.......', long: 6 },
    { name: 'Pulse', kind: 'drum', play: heart, loud: [0.5, 0.9, 1, 0, 0], beat: 'x..-............' },
    { name: 'Ticks', kind: 'drum', play: hat, loud: [0, 0.45, 0.65, 0.8, 1], beat: 'x.x.x.x.x.x.x.xx' },
    { name: 'Grains', kind: 'drum', play: shaker, loud: [0, 0.3, 0.5, 0.7, 0.8], beat: '.-x..-x..-x..-x-' },
    { name: 'Low tom', kind: 'drum', play: lowTom, loud: [0, 0, 0.85, 0.7, 0.9], beat: 'x..x....x..x..x.' },
    { name: 'Middle tom', kind: 'drum', play: midTom, loud: [0, 0, 0.5, 0.6, 0.8], beat: '.....x.......x..' },
    { name: 'High tom', kind: 'drum', play: highTom, loud: [0, 0, 0, 0.6, 0.8], beat: fill(64, 'xxx.x...') },
    { name: 'Kick', kind: 'drum', play: kick, loud: [0, 0, 0, 1, 1], beat: 'x......xx.......' },
    { name: 'Second kick', kind: 'drum', play: kick, loud: [0, 0, 0, 0, 0.85], beat: '...x......x..x..' },
    { name: 'Snare', kind: 'drum', play: snare, loud: [0, 0, 0, 1, 1.05], beat: '....X.......X...' },
    { name: 'Claps', kind: 'drum', play: clap, loud: [0, 0, 0.4, 0, 0.6], beat: '............x...' },
    { name: 'Far below', kind: 'drum', play: boom, loud: [0, 0.5, 0.7, 0.8, 1], beat: once(32) },
  ],
};
