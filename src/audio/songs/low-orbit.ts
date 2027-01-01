import { beads, boom, braam, brass, chop, clap, deep, engine, fog, glass, glow, grit, hat, heart, highTom, kick, lowTom, machine, midTom, openHat, ride, rubber, section, sequence, shaker, shimmer, snare, solo, voices } from '../instruments.ts';
import { REST, fill, once, type Song, type Tune } from '../song.ts';

const Bbmaj9 = [46, 57, 60, 62, 65];
const FoverA = [45, 57, 60, 65, 67];
const Gm11 = [43, 57, 58, 60, 65];
const Cadd9 = [48, 55, 60, 62, 64];
const Dm9 = [38, 57, 60, 64, 65];
const Am7 = [45, 55, 60, 64, 67];
const Bblydian = [46, 57, 62, 64, 65];
const F = [41, 57, 60, 65, 67];
const C = [36, 55, 60, 64, 67];

/** It rises once, hangs there, and the city turns below it. */
const a: Tune = [
  [0, 0, 69, 8], [0, 8, 72, 22],
  [2, 8, 72, 8], [3, 0, 69, 14],
  [4, 0, 69, 8], [4, 8, 72, 22],
  [6, 0, 74, 12], [6, 12, 72, 18],
];
const b: Tune = [
  [0, 0, 72, 12], [0, 12, 74, 4], [1, 0, 72, 14],
  [3, 0, 69, 14],
  [4, 0, 72, 12], [4, 12, 74, 4], [5, 0, 72, 14],
  [6, 0, 72, 30],
];
/** Under the bridge, only the rise is left. */
const d: Tune = [[0, 0, 69, 8], [0, 8, 72, 22], [4, 0, 69, 8], [4, 8, 72, 22]];

/** No weight and no hurry. The city turns slowly underneath. */
export const lowOrbit: Song = {
  name: 'Low Orbit',
  mood: 'No weight, the city turning far below',
  bpm: 86,
  key: [5, 7, 9, 10, 0, 2, 4],
  swing: 0,
  chords: { a: [Bbmaj9, FoverA, Gm11, Cadd9], b: [Dm9, Am7, Bbmaj9, C], c: [Bbmaj9, Bblydian, F, F], d: [Gm11, FoverA, Bbmaj9, Cadd9] },
  form: 'cadab',
  layers: [
    { name: 'Fog', kind: 'chord', play: fog, loud: [1, 0.9, 0.85, 0.9, 1], beat: once(32), long: 32, moves: 0.35 },
    { name: 'Underside of a cloud', kind: 'chord', play: shimmer, loud: [0.8, 0.5, 0.5, 0.6, 0.7], beat: once(32), long: 32 },
    { name: 'Long bass', kind: 'bass', play: deep, loud: [0.75, 0.7, 0, 0, 0], line: ['0 - - - | - - - - | - - - - | - - - .'] },
    { name: 'Rings of five', kind: 'arp', play: beads, loud: [0.7, 0.75, 0.75, 0.75, 0.85], beat: 'X-x-X-x-X-x-X-x-', steps: [12, 19, 24, 16, 28], long: 2, moves: 0.5 },
    { name: 'Slow answer', kind: 'arp', play: glass, loud: [0.4, 0.35, 0.3, 0.3, 0.3], beat: '............x.........x.........', steps: [31, 28, 36, 33], long: 4 },
    { name: 'Glow', kind: 'tune', play: glow, loud: [0.7, 0, 0, 0, 0], only: 'abd', tune: { a, b, d } },
    { name: 'Lead', kind: 'tune', play: solo, loud: [0, 0, 0, 0.55, 0.6], tune: { a, b, d } },
    { name: 'Brass below', kind: 'tune', play: brass, loud: [0, 0, 0, 0.45, 0.6], tune: { a, b, d }, up: -12 },
    { name: 'Engine room', kind: 'bass', play: engine, loud: [0, 0.6, 0.8, 0.5, 0.7], line: ['0 - - - | - - - - | - - - - | - - - -'] },
    { name: 'Sequencer', kind: 'arp', play: sequence, loud: [0, 0.6, 0.7, 0.75, 0.85], beat: 'x-x-x-x-x-x-x-x-', steps: [0, 12, 7, 12, 19, 12, 7, 14], long: 1, moves: 0.3 },
    { name: 'Cut strings', kind: 'chord', play: chop, loud: [0, 0, 0, 0.5, 0.8], beat: 'x..x..x..x..x.x.', long: 1, moves: 0.5 },
    { name: 'Rolling bass', kind: 'bass', play: rubber, loud: [0, 0, 0.9, 0, 0], line: ['0 - - . | . . 0 - | . . 0 . | . . 7 -', '0 - - . | . . 0 - | . . 0 . | 12 - 7 -'] },
    { name: 'Thrusters', kind: 'bass', play: grit, loud: [0, 0, 0, 1, 1.05], line: ['0^ . 0 0 | 0 . 0 0 | 0^ . 0 0 | 0 . 12 0', '0^ . 0 0 | 0 . 0 0 | 0^ . 0 7 | 7 . 12 7'] },
    { name: 'Gravity', kind: 'bass', play: braam, loud: [0, 0, 0, 0, 0.9], line: ['0 - - - | - - - - | - - - - | - - - .', REST, REST, REST] },
    { name: 'Voices', kind: 'chord', play: voices, loud: [0, 0.85, 0.7, 0, 0.9], beat: once(32), long: 30 },
    { name: 'Section', kind: 'chord', play: section, loud: [0, 0, 0.4, 0.7, 0.9], beat: once(32, 16), long: 15 },
    { name: 'String machine', kind: 'chord', play: machine, loud: [0, 0, 0.3, 0.6, 0.9], beat: once(32), long: 32 },
    { name: 'Pulse', kind: 'drum', play: heart, loud: [0, 0.95, 1, 0, 0], beat: 'x..-......-.....' },
    { name: 'Grains', kind: 'drum', play: shaker, loud: [0.2, 0.55, 0.65, 0.7, 0.8], beat: '..x-..x-..x-..xx' },
    { name: 'Ticks', kind: 'drum', play: hat, loud: [0, 0.4, 0.55, 0.75, 0.95], beat: 'x-x-x-xxx-x-x-xx' },
    { name: 'Kick', kind: 'drum', play: kick, loud: [0, 0, 0, 1, 1], beat: 'x.........x.....' },
    { name: 'Second kick', kind: 'drum', play: kick, loud: [0, 0, 0, 0, 0.85], beat: '...x..x........x' },
    { name: 'Claps', kind: 'drum', play: clap, loud: [0, 0, 0.45, 0, 0.6], beat: '............x...' },
    { name: 'Snare', kind: 'drum', play: snare, loud: [0, 0, 0, 0.95, 1.05], beat: '....X.......X...' },
    { name: 'Open hat', kind: 'drum', play: openHat, loud: [0, 0, 0, 0.5, 0.8], beat: '......x.......x.' },
    { name: 'Ride', kind: 'drum', play: ride, loud: [0, 0, 0, 0.5, 0.75], beat: 'x.x.x.x.x.x.x.x.' },
    { name: 'Toms falling', kind: 'drum', play: highTom, loud: [0, 0, 0.5, 0.8, 0.9], beat: fill(64, 'x..x....') },
    { name: 'and falling', kind: 'drum', play: midTom, loud: [0, 0, 0.5, 0.8, 0.9], beat: fill(64, 'x...') },
    { name: 'Low tom', kind: 'drum', play: lowTom, loud: [0, 0, 0.6, 0.8, 0.9], beat: fill(64, 'xx') },
    { name: 'Far below', kind: 'drum', play: boom, loud: [0.3, 0.5, 0.7, 0.8, 1], beat: once(64) },
  ],
};
