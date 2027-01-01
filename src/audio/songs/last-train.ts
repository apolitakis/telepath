import { boom, chant, chop, clang, clap, deep, engine, fog, glass, grit, hat, heart, highTom, keys, kick, lowTom, machine, midTom, openHat, ride, rubber, sequence, shaker, snare, stab, throb, wire } from '../instruments.ts';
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
  [0, 0, 69, 2], [0, 2, 72, 2], [0, 4, 74, 12],
  [2, 0, 69, 2], [2, 2, 72, 2], [2, 4, 74, 12],
  [4, 0, 69, 2], [4, 2, 74, 2], [4, 4, 72, 12],
  [6, 0, 69, 2], [6, 2, 72, 2], [6, 4, 67, 12],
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
    { name: 'Live wire', kind: 'arp', play: wire, loud: [0, 0, 0, 0.9, 1.1], beat: 'X-xxX-xxX-xxX-xX', steps: [0, 0, 12, 0, 10, 0, 7, 12, 0], long: 1, up: -12, moves: 0.8 },
    { name: 'Engine room', kind: 'bass', play: engine, loud: [0, 0.5, 0.8, 0.5, 0.7], line: ['0 - - - | - - - - | - - - - | - - - -'] },
    { name: 'Sequencer', kind: 'arp', play: sequence, loud: [0.5, 0.55, 0.7, 0.7, 0.85], beat: 'x.xx.xx.x.xx.xx.', steps: [12, 7, 15, 19, 12, 24, 19], long: 1 },
    { name: 'The other track', kind: 'arp', play: sequence, loud: [0, 0, 0, 0.5, 0.75], beat: '..x-..x-..x-..x-', steps: [24, 31, 27, 24, 34], long: 1, moves: 0.5 },
    { name: 'Lights going by', kind: 'arp', play: glass, loud: [0.45, 0.35, 0.3, 0.3, 0.3], beat: 'x...........x...........x.......', steps: [24, 31, 27], long: 4 },
    { name: 'Platform keys', kind: 'tune', play: keys, loud: [0.75, 0, 0, 0, 0], only: 'a', tune: { a } },
    { name: 'Pulling bass', kind: 'bass', play: rubber, loud: [0, 0, 0.6, 0, 0], line: ['0 - - - | - - . . | . . . . | . . 12~ -'] },
    { name: 'String machine', kind: 'chord', play: machine, loud: [0, 0.3, 0.5, 0.65, 0.95], beat: once(32), long: 32 },
    { name: 'Stabs', kind: 'chord', play: stab, loud: [0, 0, 0, 0.75, 0.9], beat: '...x..x.........', long: 2 },
    { name: 'Cut strings', kind: 'chord', play: chop, loud: [0, 0, 0, 0.65, 0.9], beat: '..xx..x...xx..xx', long: 1, moves: 0.5 },
    { name: 'Chant', kind: 'chord', play: chant, loud: [0, 0, 0, 0, 0.85], beat: once(32, 16), long: 12 },
    { name: 'Pulse', kind: 'drum', play: heart, loud: [0.5, 0.75, 1, 0, 0], beat: 'x...x...x...x...' },
    { name: 'Ticks', kind: 'drum', play: hat, loud: [0, 0.5, 0.65, 0.8, 1], beat: 'x-x-x-x-x-x-x-xx' },
    { name: 'Grains', kind: 'drum', play: shaker, loud: [0.3, 0.4, 0.5, 0.6, 0.7], beat: '..x...x...x...x.' },
    { name: 'Claps', kind: 'drum', play: clap, loud: [0, 0, 0.5, 0.4, 0.6], beat: '....x.......x...' },
    { name: 'Kick', kind: 'drum', play: kick, loud: [0, 0, 0, 1, 1], beat: 'x...x...x...x...' },
    { name: 'Second kick', kind: 'drum', play: kick, loud: [0, 0, 0, 0, 0.7], beat: fill(64, 'x.x.xx') },
    { name: 'Snare', kind: 'drum', play: snare, loud: [0, 0, 0, 0.9, 1], beat: '....X.......X...' },
    { name: 'Rail joints', kind: 'drum', play: clang, loud: [0, 0, 0, 0.5, 0.75], beat: '...........x..x............x....' },
    { name: 'Ride', kind: 'drum', play: ride, loud: [0, 0, 0, 0.5, 0.8], beat: 'x.x.x.x.x.x.x.x.' },
    { name: 'Open hat', kind: 'drum', play: openHat, loud: [0, 0, 0, 0.7, 0.9], beat: '..x...x...x...x.' },
    { name: 'Toms falling', kind: 'drum', play: highTom, loud: [0, 0, 0.5, 0.8, 0.9], beat: fill(128, 'xx......') },
    { name: 'and falling', kind: 'drum', play: midTom, loud: [0, 0, 0.5, 0.8, 0.9], beat: fill(128, 'xx..') },
    { name: 'Low tom', kind: 'drum', play: lowTom, loud: [0, 0, 0.5, 0.8, 0.9], beat: fill(128, 'xx') },
    { name: 'Far below', kind: 'drum', play: boom, loud: [0, 0, 0.6, 0.6, 0.9], beat: once(64) },
  ],
};
