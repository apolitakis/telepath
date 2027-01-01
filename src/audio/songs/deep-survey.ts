import { beads, boom, braam, chop, clang, clap, deep, drip, engine, fog, glass, grit, hat, heart, highTom, kick, lowTom, machine, midTom, openHat, rubber, section, sequence, shaker, shimmer, snare, stab, throb, voices, whistle, wire } from '../instruments.ts';
import { REST, fill, once, type Song, type Tune } from '../song.ts';

const Gm9 = [43, 57, 58, 62, 65];
const CoverG = [43, 55, 60, 64, 67];
const Fadd9 = [41, 55, 57, 60, 65];
const Bbmaj7 = [46, 57, 58, 62, 65];
const C = [48, 55, 60, 64, 67];
const Am7 = [45, 55, 60, 64, 67];
const Gm6 = [43, 58, 62, 64, 67];
const Dm7 = [38, 57, 60, 62, 65];

/** A question of three notes. Only its last one changes, and nobody answers. */
const a: Tune = [
  [0, 0, 74, 3], [0, 3, 77, 3], [0, 6, 76, 20],
  [2, 0, 74, 3], [2, 3, 77, 3], [2, 6, 79, 20],
  [4, 0, 74, 3], [4, 3, 77, 3], [4, 6, 76, 20],
  [6, 0, 74, 3], [6, 3, 77, 3], [6, 6, 72, 20],
];

/** A lamp, a map with nothing on it, and seven steps that go around and around. */
export const deepSurvey: Song = {
  name: 'Deep Survey',
  mood: 'Curious, a map with nothing on it yet',
  bpm: 96,
  key: [7, 9, 10, 0, 2, 4, 5],
  swing: 0,
  chords: { a: [Gm9, CoverG, Gm9, Fadd9], b: [Bbmaj7, C, Am7, Gm6], c: [Gm9, Gm6, Gm9, CoverG], d: [Dm7, Fadd9, CoverG, Gm6] },
  form: 'cacbad',
  layers: [
    { name: 'Fog', kind: 'chord', play: fog, loud: [0.85, 0.8, 0.8, 0.85, 0.95], beat: once(32), long: 32, moves: 0.3 },
    { name: 'Underside of a cloud', kind: 'chord', play: shimmer, loud: [0.5, 0.5, 0.4, 0.4, 0.6], beat: once(64, 32), long: 32 },
    { name: 'Seven steps', kind: 'arp', play: sequence, loud: [0.55, 0.5, 0.7, 0.75, 0.85], beat: 'x-x-x-x-x-x-x-x-', steps: [0, 12, 7, 10, 14, 7, 19], long: 1, moves: 0.55 },
    { name: 'Five against seven', kind: 'arp', play: sequence, loud: [0, 0, 0, 0.6, 0.75], beat: '-x-x-x-x-x-x-x-x', steps: [24, 31, 26, 19, 29], long: 1, moves: 0.6 },
    { name: 'Lamps', kind: 'arp', play: beads, loud: [0.55, 0.5, 0.5, 0.55, 0.65], beat: 'x..x..x..x..x..x..x..x..x..x..x.', steps: [24, 19, 26, 31], long: 2, moves: 0.3 },
    { name: 'Careful bass', kind: 'bass', play: throb, loud: [0.7, 0.75, 0, 0, 0], line: ['0 . . . | . . 0 . | . . . . | . . . .', '0 . . . | . . 0 . | . . . . | 7 . 10 .'] },
    { name: 'Long bass', kind: 'bass', play: deep, loud: [0.55, 0.6, 0, 0, 0], line: ['0 - - - | - - - - | - - - - | - - - .'] },
    { name: 'The question', kind: 'tune', play: whistle, loud: [0.8, 0, 0, 0, 0], only: 'a', tune: { a } },
    { name: 'Cold light', kind: 'arp', play: glass, loud: [0.4, 0.45, 0.4, 0.35, 0.35], beat: '....................x......x....', steps: [31, 36, 28, 34], long: 4, only: 'cd' },
    { name: 'Engine room', kind: 'bass', play: engine, loud: [0, 0.6, 0.85, 0.5, 0.7], line: ['0 - - - | - - - - | - - - - | - - - -'] },
    { name: 'Digging bass', kind: 'bass', play: rubber, loud: [0, 0, 0.95, 0, 0], line: ['0 . . 0 | . . 0 . | 0 . . 0 | . . 7 .', '0 . . 0 | . . 0 . | 0 . . 10 | . . 7 .'] },
    { name: 'Running bass', kind: 'bass', play: grit, loud: [0, 0, 0, 1, 1.05], line: ['0^ 0 . 0 | 0 . 0^ 0 | . 0 0 . | 0^ . 10 12', '0^ 0 . 0 | 0 . 0^ 0 | . 0 0 . | 7^ . 10 7'] },
    { name: 'Live wire', kind: 'arp', play: wire, loud: [0, 0, 0, 0.75, 0.95], beat: 'X.xx.xX.xx.xX.xx', steps: [0, 0, 12, 0, 10, 0, 7], long: 1, up: -12, moves: 0.7 },
    { name: 'Something turns over', kind: 'bass', play: braam, loud: [0, 0, 0, 0.7, 1], line: ['0 - - - | - - - - | - - - - | - - . .', REST, REST, REST] },
    { name: 'Voices', kind: 'chord', play: voices, loud: [0, 0.75, 0.8, 0, 0.8], beat: once(32), long: 30 },
    { name: 'Section', kind: 'chord', play: section, loud: [0, 0, 0, 0.65, 0.85], beat: once(32, 16), long: 15 },
    { name: 'Stabs', kind: 'chord', play: stab, loud: [0, 0, 0, 0.6, 0.8], beat: '......x..x......', long: 2 },
    { name: 'Cut strings', kind: 'chord', play: chop, loud: [0, 0, 0, 0.6, 0.85], beat: 'x..x..x.x..x..x-', long: 1, moves: 0.5 },
    { name: 'String machine', kind: 'chord', play: machine, loud: [0, 0, 0.35, 0.55, 0.9], beat: once(32), long: 32 },
    { name: 'Drips', kind: 'drum', play: drip, loud: [0.6, 0.6, 0.5, 0, 0], beat: '.....x.............x..x.........' },
    { name: 'Pulse', kind: 'drum', play: heart, loud: [0.4, 0.8, 1, 0, 0], beat: 'x..-............' },
    { name: 'Grains', kind: 'drum', play: shaker, loud: [0.35, 0.45, 0.6, 0.7, 0.8], beat: 'x.-x.-x.x.-x.-x.' },
    { name: 'Ticks', kind: 'drum', play: hat, loud: [0, 0.3, 0.5, 0.75, 0.95], beat: 'x-.x-.x-x-.x-.xx' },
    { name: 'Low tom', kind: 'drum', play: lowTom, loud: [0, 0.3, 0.8, 0.7, 0.9], beat: 'x.....x.....x...' },
    { name: 'Middle tom', kind: 'drum', play: midTom, loud: [0, 0, 0.6, 0.6, 0.8], beat: '...x.......x....' },
    { name: 'High tom', kind: 'drum', play: highTom, loud: [0, 0, 0.5, 0.7, 0.9], beat: fill(64, 'x..x.x') },
    { name: 'Kick', kind: 'drum', play: kick, loud: [0, 0, 0, 1, 1], beat: 'x..x....x.......' },
    { name: 'Second kick', kind: 'drum', play: kick, loud: [0, 0, 0, 0, 0.8], beat: '......x....x..x.' },
    { name: 'Claps', kind: 'drum', play: clap, loud: [0, 0, 0.4, 0.4, 0.6], beat: '............x...' },
    { name: 'Snare', kind: 'drum', play: snare, loud: [0, 0, 0, 0.9, 1], beat: '....X.......X...' },
    { name: 'Open hat', kind: 'drum', play: openHat, loud: [0, 0, 0, 0.5, 0.8], beat: '..x...x...x...x.' },
    { name: 'Metal', kind: 'drum', play: clang, loud: [0, 0, 0, 0.5, 0.75], beat: '..........x......x...........x..' },
    { name: 'Far below', kind: 'drum', play: boom, loud: [0.35, 0.5, 0.7, 0.7, 0.95], beat: once(64) },
  ],
};
