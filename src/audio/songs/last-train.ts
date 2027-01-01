import { boom, brass, chant, clap, deep, engine, fog, glass, grit, hat, heart, highTom, keys, kick, lowTom, machine, midTom, openHat, rubber, sequence, shaker, snare, solo, stab, throb } from '../instruments.ts';
import { fill, once, type Song, type Tune } from '../song.ts';

const Dm = [38, 57, 62, 64, 65];
const Bb = [34, 58, 62, 65, 69];
const F = [41, 57, 60, 65, 67];
const C = [36, 55, 60, 64, 67];
const Gm = [43, 58, 62, 65, 67];
const Asus = [45, 57, 62, 64, 67];
const Am = [45, 57, 60, 64, 67];

/** Headlights on a wet wall: quick, then held. */
const a: Tune = [
  [0, 0, 69, 2], [0, 2, 74, 2], [0, 4, 77, 8], [0, 12, 76, 4], [1, 0, 74, 6], [1, 6, 72, 2], [1, 8, 74, 8],
  [2, 0, 70, 2], [2, 2, 74, 2], [2, 4, 77, 8], [2, 12, 79, 4], [3, 0, 77, 6], [3, 6, 74, 10],
  [4, 0, 72, 2], [4, 2, 77, 2], [4, 4, 81, 8], [4, 12, 79, 4], [5, 0, 77, 6], [5, 6, 76, 2], [5, 8, 72, 8],
  [6, 0, 72, 2], [6, 2, 76, 2], [6, 4, 79, 8], [6, 12, 77, 4], [7, 0, 76, 14],
];
const b: Tune = [
  [0, 0, 82, 6], [0, 6, 81, 2], [0, 8, 79, 8], [1, 0, 77, 4], [1, 4, 79, 4], [1, 8, 74, 8],
  [2, 0, 81, 6], [2, 6, 79, 2], [2, 8, 77, 8], [3, 0, 76, 4], [3, 4, 77, 4], [3, 8, 69, 8],
  [4, 0, 77, 6], [4, 6, 76, 2], [4, 8, 74, 8], [5, 0, 77, 4], [5, 4, 79, 4], [5, 8, 82, 8],
  [6, 0, 81, 12], [6, 12, 79, 4], [7, 0, 76, 14],
];

/** The one with the engine on. It is the closest to a club, heard from the platform. */
export const lastTrain: Song = {
  name: 'Last Train Down',
  mood: 'Fast and low, headlights on a wet wall',
  bpm: 124,
  key: [2, 4, 5, 7, 9, 10, 0],
  swing: 0,
  chords: { a: [Dm, Bb, F, C], b: [Gm, Dm, Bb, Asus], c: [Dm, Dm, Bb, Am] },
  form: 'cabacb',
  layers: [
    { name: 'Fog', kind: 'chord', play: fog, loud: [0.8, 0.75, 0.7, 0.8, 0.95], beat: once(32), long: 32 },
    { name: 'Rails', kind: 'bass', play: throb, loud: [0.6, 0.75, 0.95, 0, 0], line: ['. . 0 0 | . . 0 0 | . . 0 0 | . . 0 0', '. . 0 0 | . . 0 0 | . . 0 0 | . . 7 10'] },
    { name: 'Long bass', kind: 'bass', play: deep, loud: [0.6, 0.6, 0, 0, 0], line: ['0 - - - | - - - - | - - - - | - - - .'] },
    { name: 'Engine on', kind: 'bass', play: grit, loud: [0, 0, 0, 1, 1.05], line: ['. 0 0^ 0 | . 0 0^ 12 | . 0 0^ 0 | . 0 12^ 0', '. 0 0^ 0 | . 0 0^ 12 | . 0 0^ 0 | . 10 7^ 5'] },
    { name: 'Engine room', kind: 'bass', play: engine, loud: [0, 0.5, 0.8, 0.5, 0.7], line: ['0 - - - | - - - - | - - - - | - - - -'] },
    { name: 'Sequencer', kind: 'arp', play: sequence, loud: [0.5, 0.55, 0.7, 0.7, 0.85], beat: 'x.xx.xx.x.xx.xx.', steps: [12, 7, 15, 19, 12, 24, 19], long: 1 },
    { name: 'Lights going by', kind: 'arp', play: glass, loud: [0.45, 0.35, 0.3, 0, 0], beat: 'x...........x...........x.......', steps: [24, 31, 27], long: 4 },
    { name: 'Platform keys', kind: 'tune', play: keys, loud: [0.75, 0, 0, 0, 0], only: 'a', tune: { a } },
    { name: 'Lead', kind: 'tune', play: solo, loud: [0, 0, 0, 1, 1], tune: { a, b } },
    { name: 'Lead above', kind: 'tune', play: solo, loud: [0, 0, 0, 0, 0.35], tune: { a, b }, up: 12 },
    { name: 'Brass below', kind: 'tune', play: brass, loud: [0, 0, 0, 0.4, 0.6], tune: { b }, up: -12 },
    { name: 'Pulling bass', kind: 'bass', play: rubber, loud: [0, 0, 0.6, 0, 0], line: ['0 - - - | - - . . | . . . . | . . 12~ -'] },
    { name: 'String machine', kind: 'chord', play: machine, loud: [0, 0.3, 0.5, 0.65, 0.95], beat: once(32), long: 32 },
    { name: 'Stabs', kind: 'chord', play: stab, loud: [0, 0, 0, 0.75, 0.9], beat: '...x..x.........', long: 2 },
    { name: 'Chant', kind: 'chord', play: chant, loud: [0, 0, 0, 0, 0.85], beat: once(32, 16), long: 12 },
    { name: 'Pulse', kind: 'drum', play: heart, loud: [0.5, 0.75, 1, 0, 0], beat: 'x...x...x...x...' },
    { name: 'Ticks', kind: 'drum', play: hat, loud: [0, 0.5, 0.65, 0.8, 1], beat: 'x-x-x-x-x-x-x-xx' },
    { name: 'Grains', kind: 'drum', play: shaker, loud: [0.3, 0.4, 0.5, 0.6, 0.7], beat: '..x...x...x...x.' },
    { name: 'Claps', kind: 'drum', play: clap, loud: [0, 0, 0.5, 0.4, 0.6], beat: '....x.......x...' },
    { name: 'Kick', kind: 'drum', play: kick, loud: [0, 0, 0, 1, 1], beat: 'x...x...x...x...' },
    { name: 'Second kick', kind: 'drum', play: kick, loud: [0, 0, 0, 0, 0.7], beat: fill(64, 'x.x.xx') },
    { name: 'Snare', kind: 'drum', play: snare, loud: [0, 0, 0, 0.9, 1], beat: '....X.......X...' },
    { name: 'Open hat', kind: 'drum', play: openHat, loud: [0, 0, 0, 0.7, 0.9], beat: '..x...x...x...x.' },
    { name: 'Toms falling', kind: 'drum', play: highTom, loud: [0, 0, 0.5, 0.8, 0.9], beat: fill(128, 'xx......') },
    { name: 'and falling', kind: 'drum', play: midTom, loud: [0, 0, 0.5, 0.8, 0.9], beat: fill(128, 'xx..') },
    { name: 'Low tom', kind: 'drum', play: lowTom, loud: [0, 0, 0.5, 0.8, 0.9], beat: fill(128, 'xx') },
    { name: 'Far below', kind: 'drum', play: boom, loud: [0, 0, 0.6, 0.6, 0.9], beat: once(64) },
  ],
};
