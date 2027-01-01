import { boom, braam, brass, chant, chop, clap, deep, engine, fog, glass, grit, hat, heart, kick, lowTom, machine, midTom, openHat, ride, rubber, section, sequence, shaker, snare, voices, wire } from '../instruments.ts';
import { REST, fill, once, type Song, type Tune } from '../song.ts';

const Gm9 = [43, 58, 62, 65, 69];
const Eb = [39, 58, 62, 67, 70];
const Cm9 = [36, 58, 62, 63, 67];
const Dm7 = [38, 57, 60, 65, 67];
const Bb = [46, 57, 62, 65, 69];
const FoverA = [45, 57, 60, 65, 67];
const Ebmaj9 = [39, 58, 62, 65, 67];
const F = [41, 57, 60, 62, 67];
const GmOverF = [41, 58, 62, 67];

/** One long call over the roofs, and nothing but sky after it. */
const a: Tune = [
  [0, 4, 70, 4], [0, 8, 74, 22],
  [2, 8, 74, 8], [3, 0, 70, 14],
  [4, 4, 70, 4], [4, 8, 74, 22],
  [6, 0, 72, 30],
];
const b: Tune = [
  [0, 0, 74, 30],
  [2, 0, 72, 30],
  [4, 0, 70, 12], [4, 12, 72, 4], [5, 0, 74, 14],
  [6, 0, 72, 30],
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
    { name: 'Brass', kind: 'tune', play: brass, loud: [0.62, 0, 0, 0.65, 0.68], tune: { a, b } },
    { name: 'Brass below', kind: 'tune', play: brass, loud: [0, 0, 0, 0, 0.55], tune: { a, b }, up: -12 },
    { name: 'Windows', kind: 'arp', play: glass, loud: [0.5, 0.45, 0.35, 0.3, 0.3], beat: '..x...x...x...x.....x.....x.....', steps: [24, 31, 27, 34, 26], long: 3 },
    { name: 'Sequencer', kind: 'arp', play: sequence, loud: [0, 0.6, 0.7, 0.8, 0.9], beat: 'x-x-x-x-x-x-x-x-', steps: [0, 12, 7, 19, 15, 12, 7, 10], long: 1 },
    { name: 'Gutters', kind: 'arp', play: wire, loud: [0, 0, 0, 0.65, 0.9], beat: 'x-xxx-xxx-xxx-xx', steps: [0, 12, 0, 7, 15, 12, 10], long: 1, up: -12, moves: 0.6 },
    { name: 'Voices', kind: 'chord', play: voices, loud: [0, 0.85, 0.9, 0, 0], beat: once(32), long: 30 },
    { name: 'Heavy bass', kind: 'bass', play: rubber, loud: [0, 0, 0.85, 0, 0], line: ['0 - - . | . . 0 . | . . . . | 0 . 7 .', '0 - - . | . . 0 . | . . 10 - | 7 - 5 .'] },
    { name: 'Torn bass', kind: 'bass', play: grit, loud: [0, 0, 0, 1, 1.05], line: ['0^ . 0 0 | . 0 12 . | 0^ . 0 0 | . 0 10 12', '0^ . 0 0 | . 0 12 . | 0^ . 0 7 | . 10 7 5'] },
    { name: 'Thunder', kind: 'bass', play: braam, loud: [0, 0, 0, 0, 0.95], line: ['0 - - - | - - - - | - - - - | - - . .', REST, REST, REST] },
    { name: 'Section', kind: 'chord', play: section, loud: [0, 0, 0.5, 0.75, 0.9], beat: once(32, 16), long: 15 },
    { name: 'String machine', kind: 'chord', play: machine, loud: [0, 0, 0, 0.6, 0.95], beat: once(32), long: 32 },
    { name: 'Cut strings', kind: 'chord', play: chop, loud: [0, 0, 0, 0.5, 0.8], beat: 'x.xx.x.xx.xx.x.x', long: 1, moves: 0.4 },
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
    { name: 'Ride', kind: 'drum', play: ride, loud: [0, 0, 0, 0, 0.7], beat: 'x.x.x.x.x.x.x.x.' },
    { name: 'Far below', kind: 'drum', play: boom, loud: [0, 0, 0.7, 0.8, 1], beat: once(32) },
  ],
};
