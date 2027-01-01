import { beads, boom, brass, chant, clap, deep, engine, fog, glass, grit, hat, heart, highTom, kick, lowTom, machine, midTom, openHat, rubber, section, sequence, shaker, shimmer, snare, solo, stab, throb, voices } from '../instruments.ts';
import { fill, once, type Song, type Tune } from '../song.ts';

const Dm9 = [38, 57, 60, 64, 65];
const Am7 = [45, 55, 60, 64, 67];
const Bbmaj7 = [46, 57, 58, 62, 65];
const Gm9 = [43, 57, 58, 62, 65];
const F = [41, 57, 60, 65, 69];
const CoverE = [40, 55, 60, 64, 67];
const Dm = [38, 57, 62, 65, 69];
const C = [48, 55, 60, 64, 67];

/** It jumps higher than it should and stands there. */
const a: Tune = [
  [0, 0, 69, 6], [0, 6, 74, 2], [0, 8, 81, 8], [1, 0, 79, 4], [1, 4, 77, 4], [1, 8, 76, 8],
  [2, 0, 69, 6], [2, 6, 72, 2], [2, 8, 79, 8], [3, 0, 77, 4], [3, 4, 76, 4], [3, 8, 72, 8],
  [4, 0, 70, 6], [4, 6, 74, 2], [4, 8, 81, 8], [5, 0, 82, 4], [5, 4, 81, 4], [5, 8, 77, 8],
  [6, 0, 79, 6], [6, 6, 81, 2], [6, 8, 82, 4], [6, 12, 79, 4], [7, 0, 81, 14],
];
const b: Tune = [
  [0, 0, 84, 8], [0, 8, 81, 4], [0, 12, 77, 4], [1, 0, 79, 4], [1, 4, 81, 10],
  [2, 0, 79, 8], [2, 8, 76, 4], [2, 12, 72, 4], [3, 0, 74, 4], [3, 4, 76, 10],
  [4, 0, 77, 4], [4, 4, 76, 4], [4, 8, 77, 4], [4, 12, 81, 4], [5, 0, 86, 12],
  [6, 0, 84, 4], [6, 4, 82, 4], [6, 8, 81, 4], [6, 12, 77, 4], [7, 0, 79, 14],
];

/** The crew is tired and the lights are on. Nobody is leaving. */
export const holdTheLine: Song = {
  name: 'Hold the Line Open',
  mood: 'Steady and proud, nobody is leaving',
  bpm: 108,
  key: [2, 4, 5, 7, 9, 10, 0],
  swing: 0,
  chords: { a: [Dm9, Am7, Bbmaj7, Gm9], b: [F, CoverE, Dm, Bbmaj7], c: [Dm9, Dm9, Bbmaj7, Am7], d: [Bbmaj7, C, Dm, Dm] },
  form: 'cabdab',
  layers: [
    { name: 'Fog', kind: 'chord', play: fog, loud: [0.9, 0.8, 0.8, 0.85, 0.95], beat: once(32), long: 32, moves: 0.3 },
    { name: 'Underside of a cloud', kind: 'chord', play: shimmer, loud: [0.5, 0.4, 0.3, 0.4, 0.6], only: 'bd', beat: once(32), long: 32 },
    { name: 'Steady sequencer', kind: 'arp', play: sequence, loud: [0.55, 0.55, 0.7, 0.75, 0.85], beat: 'X.xxX.xxX.xxX.xx', steps: [0, 7, 12, 0, 7, 15, 0, 7, 14], long: 1, moves: 0.5 },
    { name: 'Signals', kind: 'arp', play: beads, loud: [0.5, 0.5, 0.5, 0.5, 0.6], beat: 'x.....x.....x.....x.....x.......', steps: [31, 24, 28, 19], long: 2, moves: 0.3 },
    { name: 'Marching bass', kind: 'bass', play: throb, loud: [0.6, 0.75, 0, 0, 0], line: ['0 . . . | 0 . 0 . | 0 . . . | 0 . . .', '0 . . . | 0 . 0 . | 0 . . . | 7 . 5 .'] },
    { name: 'Long bass', kind: 'bass', play: deep, loud: [0.5, 0.5, 0, 0, 0], line: ['0 - - - | - - - - | - - - - | - - - .'] },
    { name: 'Brass', kind: 'tune', play: brass, loud: [0.55, 0, 0, 0.6, 0.75], tune: { a, b } },
    { name: 'Brass below', kind: 'tune', play: brass, loud: [0, 0, 0, 0, 0.6], tune: { a, b }, up: -12 },
    { name: 'Lead', kind: 'tune', play: solo, loud: [0, 0, 0, 0.85, 0.95], tune: { a, b } },
    { name: 'Cold light', kind: 'arp', play: glass, loud: [0.35, 0.4, 0.35, 0.3, 0.3], beat: '....................x...x.......', steps: [36, 31, 34], long: 4, only: 'cd' },
    { name: 'Engine room', kind: 'bass', play: engine, loud: [0, 0.55, 0.8, 0.5, 0.7], line: ['0 - - - | - - - - | - - - - | - - - -'] },
    { name: 'Heavy bass', kind: 'bass', play: rubber, loud: [0, 0, 0.95, 0, 0], line: ['0 - . 0 | 0 - . . | 0 - . 0 | 0 - 7 -', '0 - . 0 | 0 - . . | 0 - . 0 | 7 - 5 -'] },
    { name: 'Running bass', kind: 'bass', play: grit, loud: [0, 0, 0, 1, 1.05], line: ['0^ . 0 0 | 0^ . 0 0 | 0^ . 0 0 | 0^ . 12 12', '0^ . 0 0 | 0^ . 0 0 | 0^ . 0 0 | 7^ 7 5 5'] },
    { name: 'Voices', kind: 'chord', play: voices, loud: [0, 0.8, 0.7, 0, 0], beat: once(32), long: 30 },
    { name: 'Chant', kind: 'chord', play: chant, loud: [0, 0, 0, 0, 0.9], beat: 'x.......x.......', long: 6 },
    { name: 'Section', kind: 'chord', play: section, loud: [0, 0, 0.45, 0.7, 0.9], beat: once(32, 16), long: 15 },
    { name: 'Stabs', kind: 'chord', play: stab, loud: [0, 0, 0, 0.6, 0.8], beat: 'x..xx...........', long: 2 },
    { name: 'String machine', kind: 'chord', play: machine, loud: [0, 0, 0.35, 0.6, 0.9], beat: once(32), long: 32 },
    { name: 'Pulse', kind: 'drum', play: heart, loud: [0.4, 0.8, 1, 0, 0], beat: 'x...-...x...-.-.' },
    { name: 'Grains', kind: 'drum', play: shaker, loud: [0.3, 0.45, 0.6, 0.7, 0.8], beat: 'x.xxx.xxx.xxx.xx' },
    { name: 'Ticks', kind: 'drum', play: hat, loud: [0, 0.3, 0.5, 0.7, 0.9], beat: 'x-xxx-xxx-xxx-xx' },
    { name: 'Low tom', kind: 'drum', play: lowTom, loud: [0, 0, 0.8, 0.7, 0.9], beat: 'x..xx.......x...' },
    { name: 'Middle tom', kind: 'drum', play: midTom, loud: [0, 0, 0.6, 0.6, 0.8], beat: '........x..x....' },
    { name: 'Toms falling', kind: 'drum', play: highTom, loud: [0, 0, 0.5, 0.8, 0.9], beat: fill(64, 'xxxx....') },
    { name: 'Kick', kind: 'drum', play: kick, loud: [0, 0, 0, 1, 1], beat: 'x..x....x.......' },
    { name: 'Second kick', kind: 'drum', play: kick, loud: [0, 0, 0, 0, 0.85], beat: '....x.....x.x...' },
    { name: 'Claps', kind: 'drum', play: clap, loud: [0, 0, 0.4, 0, 0.6], beat: '....x.......x...' },
    { name: 'Snare', kind: 'drum', play: snare, loud: [0, 0, 0, 0.95, 1.05], beat: '....X.......X..-' },
    { name: 'Open hat', kind: 'drum', play: openHat, loud: [0, 0, 0, 0.5, 0.8], beat: '..x...x...x...x.' },
    { name: 'Far below', kind: 'drum', play: boom, loud: [0, 0.4, 0.6, 0.7, 1], beat: once(32) },
  ],
};
