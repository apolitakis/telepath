import { boom, braam, chant, chop, clang, clap, engine, fog, glass, grit, hat, heart, highTom, keys, kick, lowTom, machine, midTom, rubber, section, sequence, shaker, snare, stab, throb, whistle, wire } from '../instruments.ts';
import { REST, fill, once, type Song, type Tune } from '../song.ts';

const Dm = [38, 57, 62, 65];
const DmFlat9 = [38, 57, 63, 65];
const EbOverD = [38, 58, 63, 67];
const Gm = [43, 58, 62, 67];
const Eb = [39, 58, 63, 67];
const Cm = [36, 55, 60, 63];
const Bb = [34, 58, 62, 65];

/** Two notes next to each other that can't leave each other alone. */
const b: Tune = [
  [0, 0, 74, 30],
  [2, 0, 75, 14], [3, 0, 74, 14],
  [4, 0, 75, 14], [5, 0, 74, 14],
  [6, 0, 74, 30],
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
    { name: 'Five notes', kind: 'arp', play: keys, loud: [0.8, 0.85, 0.7, 0.5, 0.7], beat: 'x.x.x.x.x.x.x.x.', steps: [12, 19, 15, 12, 24], long: 2 },
    { name: 'Five notes, harder', kind: 'arp', play: sequence, loud: [0, 0, 0.55, 0.9, 1], beat: 'x-x-x-x-x-x-x-x-', steps: [0, 12, 7, 3, 12], long: 1 },
    { name: 'Five notes, in wire', kind: 'arp', play: wire, loud: [0, 0, 0, 0.75, 1], beat: 'xxx.xxx.xxx.xxx.', steps: [0, 12, 7, 3, 12], long: 1, up: -12, moves: 0.6 },
    { name: 'Footsteps', kind: 'bass', play: throb, loud: [0, 0.75, 0, 0, 0], line: ['0 . . . | . . 0 . | . . . . | . . . .', '0 . . . | . . 0 . | . . . . | 1 . . .'] },
    { name: 'Faster footsteps', kind: 'bass', play: rubber, loud: [0, 0, 1, 0, 0], line: ['0 . 0 . | . . 0 . | 0 . . . | 0 . 1 .', '0 . 0 . | . . 0 . | 0 . . . | 3 - 1 -'] },
    { name: 'Running bass', kind: 'bass', play: grit, loud: [0, 0, 0, 1, 1.05], line: ['0^ 0 . 0 | 0 . 0^ 0 | . 0 0 . | 0^ 0 1 0', '0^ 0 . 0 | 0 . 0^ 0 | . 0 0 . | 3^ 3 1 1'] },
    { name: 'Searchlight', kind: 'bass', play: braam, loud: [0, 0, 0, 0.7, 1], line: ['0 - - - | - - - - | - - - - | - - . .', REST] },
    { name: 'Whistle', kind: 'tune', play: whistle, loud: [0.55, 0.4, 0, 0, 0], only: 'b', tune: { b } },
    { name: 'Cold light', kind: 'arp', play: glass, loud: [0.4, 0.5, 0.5, 0.4, 0.4], beat: '....................x.....x.....', steps: [27, 24, 31, 24], long: 4 },
    { name: 'String machine', kind: 'chord', play: machine, loud: [0, 0.3, 0.55, 0.6, 0.9], beat: once(32), long: 32 },
    { name: 'Section', kind: 'chord', play: section, loud: [0, 0, 0, 0.7, 0.85], beat: once(32, 16), long: 14 },
    { name: 'Stabs', kind: 'chord', play: stab, loud: [0, 0, 0, 0.6, 0.8], beat: '..........x..x..', long: 2 },
    { name: 'Cut strings', kind: 'chord', play: chop, loud: [0, 0, 0, 0.55, 0.85], beat: 'x-xx-x-xx-x-xx-x', long: 1, moves: 0.5 },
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
    { name: 'Batons', kind: 'drum', play: clang, loud: [0, 0, 0, 0.5, 0.75], beat: '......x....x..........x........x' },
    { name: 'Far below', kind: 'drum', play: boom, loud: [0, 0.5, 0.7, 0.8, 1], beat: once(32) },
  ],
};
