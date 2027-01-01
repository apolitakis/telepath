import { beads, boom, brass, chant, chop, clap, deep, engine, fog, glass, glow, grit, hat, heart, highTom, kick, lowTom, machine, midTom, openHat, ride, rubber, section, sequence, shaker, shimmer, snare, solo, stab, voices, wire } from '../instruments.ts';
import { fill, once, type Song, type Tune } from '../song.ts';

const Fmaj9 = [41, 55, 57, 60, 64];
const G6 = [43, 55, 59, 62, 64];
const Am7 = [45, 57, 60, 64, 67];
const C = [36, 55, 60, 64, 67];
const Dm7 = [38, 57, 60, 62, 65];
const CoverE = [40, 55, 60, 64, 67];
const Gsus = [43, 55, 60, 62, 67];

/** Two steps up, and it holds the top. Nothing above it is needed. */
const a: Tune = [
  [0, 0, 72, 2], [0, 2, 74, 2], [0, 4, 76, 26],
  [3, 0, 74, 14],
  [4, 0, 72, 2], [4, 2, 74, 2], [4, 4, 76, 26],
  [6, 0, 76, 12], [6, 12, 74, 4], [7, 0, 72, 14],
];
const b: Tune = [
  [0, 0, 74, 14], [1, 0, 72, 14],
  [2, 0, 72, 2], [2, 2, 74, 2], [2, 4, 76, 26],
  [4, 0, 76, 14], [5, 0, 72, 14],
  [6, 0, 74, 30],
];

/** The moment when the lift clears the last roof and all of it is there at once. */
export const everyWindowLit: Song = {
  name: 'Every Window Lit',
  mood: 'Wide awake, all of the city at once',
  bpm: 120,
  key: [0, 2, 4, 5, 7, 9, 11],
  swing: 0,
  chords: { a: [Fmaj9, G6, Am7, C], b: [Dm7, Fmaj9, C, G6], c: [Fmaj9, Fmaj9, Am7, Gsus], d: [Fmaj9, CoverE, Dm7, Gsus] },
  form: 'cabadab',
  layers: [
    { name: 'Fog', kind: 'chord', play: fog, loud: [0.9, 0.8, 0.8, 0.9, 1], beat: once(32), long: 32, moves: 0.4 },
    { name: 'Underside of a cloud', kind: 'chord', play: shimmer, loud: [0.6, 0.4, 0.4, 0.5, 0.7], beat: once(32), long: 32 },
    { name: 'Long bass', kind: 'bass', play: deep, loud: [0.7, 0.7, 0, 0, 0], line: ['0 - - - | - - 0 - | - - - - | 0 - - .'] },
    { name: 'Climbing sequencer', kind: 'arp', play: sequence, loud: [0.6, 0.5, 0.7, 0.75, 0.85], beat: 'x-Xx-xX-x-Xx-xX-', steps: [0, 12, 7, 19, 16, 24], long: 1, moves: 0.6 },
    { name: 'Windows', kind: 'arp', play: beads, loud: [0.55, 0.45, 0.5, 0.55, 0.65], beat: 'x..x..x.x..x..x.', steps: [24, 28, 31, 36, 31, 28, 26], long: 2, moves: 0.4 },
    { name: 'Glow', kind: 'tune', play: glow, loud: [0.65, 0, 0, 0, 0], only: 'ab', tune: { a, b } },
    { name: 'Lead', kind: 'tune', play: solo, loud: [0, 0, 0, 0.5, 0.55], tune: { a, b } },
    { name: 'Brass below', kind: 'tune', play: brass, loud: [0, 0, 0, 0.5, 0.65], tune: { a, b }, up: -12 },
    { name: 'Stars', kind: 'arp', play: glass, loud: [0.35, 0.35, 0, 0.3, 0.3], beat: '............x.....x.........x...', steps: [36, 40, 43, 38], long: 4, only: 'cbd' },
    { name: 'Engine room', kind: 'bass', play: engine, loud: [0, 0.6, 0.8, 0.5, 0.7], line: ['0 - - - | - - - - | - - - - | - - - -'] },
    { name: 'Off the beat', kind: 'bass', play: rubber, loud: [0, 0, 0.9, 0, 0], line: ['. . 0 - | . . 0 - | . . 0 - | . . 0 7', '. . 0 - | . . 0 - | . . 0 - | 12 . 7 .'] },
    { name: 'Torn bass', kind: 'bass', play: grit, loud: [0, 0, 0, 1, 1.05], line: ['. 0 0^ 0 | . 0 12 0 | . 0 0^ 0 | . 0 12 7', '. 0 0^ 0 | . 0 12 0 | . 0 0^ 0 | . 7 12 7'] },
    { name: 'Live wire', kind: 'arp', play: wire, loud: [0, 0, 0, 0.6, 0.85], beat: 'X-x-xXx-X-x-xXx-', steps: [0, 7, 12, 0, 14, 12], long: 1, up: -12, moves: 0.7 },
    { name: 'Voices', kind: 'chord', play: voices, loud: [0, 0.85, 0.6, 0, 0], beat: once(32), long: 30 },
    { name: 'Chant', kind: 'chord', play: chant, loud: [0, 0, 0, 0.5, 0.85], beat: once(32), long: 24 },
    { name: 'Section', kind: 'chord', play: section, loud: [0, 0, 0.35, 0.6, 0.85], beat: once(32, 16), long: 15 },
    { name: 'Stabs', kind: 'chord', play: stab, loud: [0, 0, 0, 0.55, 0.75], beat: 'x..x..x...x.....', long: 2 },
    { name: 'Cut strings', kind: 'chord', play: chop, loud: [0, 0, 0, 0, 0.8], beat: 'x.xxx.x-x.xxx.x-', long: 1, moves: 0.5 },
    { name: 'String machine', kind: 'chord', play: machine, loud: [0, 0, 0.35, 0.65, 0.95], beat: once(32), long: 32 },
    { name: 'Soft kick', kind: 'drum', play: heart, loud: [0.45, 0.8, 1, 0, 0], beat: 'x...x...x...x...' },
    { name: 'Grains', kind: 'drum', play: shaker, loud: [0.35, 0.45, 0.6, 0.7, 0.8], beat: 'x-X-x-X-x-X-x-X-' },
    { name: 'Ticks', kind: 'drum', play: hat, loud: [0, 0.3, 0.5, 0.7, 0.9], beat: '--x---x---x---xx' },
    { name: 'Kick', kind: 'drum', play: kick, loud: [0, 0, 0, 1, 1], beat: 'x...x...x...x...' },
    { name: 'Second kick', kind: 'drum', play: kick, loud: [0, 0, 0, 0, 0.7], beat: fill(32, 'x..x..') },
    { name: 'Claps', kind: 'drum', play: clap, loud: [0, 0, 0.5, 0.6, 0.7], beat: '....x.......x...' },
    { name: 'Snare', kind: 'drum', play: snare, loud: [0, 0, 0, 0.75, 1], beat: '....X.......X...' },
    { name: 'Open hat', kind: 'drum', play: openHat, loud: [0, 0, 0, 0.7, 0.9], beat: '..x...x...x...x.' },
    { name: 'Ride', kind: 'drum', play: ride, loud: [0, 0, 0, 0.5, 0.75], beat: '..x...x...x...x.' },
    { name: 'Toms falling', kind: 'drum', play: highTom, loud: [0, 0, 0.5, 0.8, 0.9], beat: fill(128, 'xxx.........') },
    { name: 'and falling', kind: 'drum', play: midTom, loud: [0, 0, 0.5, 0.8, 0.9], beat: fill(128, 'xxx.....') },
    { name: 'Low tom', kind: 'drum', play: lowTom, loud: [0, 0, 0.6, 0.8, 0.9], beat: fill(128, 'xxx.') },
    { name: 'Far below', kind: 'drum', play: boom, loud: [0, 0, 0.5, 0.6, 0.9], beat: once(64) },
  ],
};
