import { boom, breathIn, chestBass, highSinger, hocket, humming, ka, openSinger, shout, singing, softSinger, tss, whisper } from '../instruments.ts';
import type { Song, Tune } from '../song.ts';

const Dsus = [50, 57, 62, 64];
const BbD = [50, 58, 62, 65];
const CD = [50, 55, 60, 64];
const Dm7 = [50, 57, 60, 65];
const Gm7 = [43, 55, 58, 62, 65];
const Am = [45, 52, 57, 60, 64];
const Bbj = [46, 53, 58, 62, 69];
const C = [48, 55, 60, 64, 67];
const rubA = [50, 57, 58, 62];
const rubB = [48, 55, 58, 62, 64];
const Asus = [45, 57, 62, 64, 67];

/** A chant that could be sung while walking. */
const a: Tune = [
  [0, 0, 62, 6], [0, 6, 64, 3], [0, 9, 65, 7], [1, 0, 64, 10],
  [2, 0, 62, 6], [2, 6, 65, 3], [2, 9, 70, 7], [3, 0, 69, 10],
  [4, 0, 67, 6], [4, 6, 69, 3], [4, 9, 72, 7], [5, 0, 64, 10],
  [6, 0, 65, 6], [6, 6, 64, 3], [6, 9, 60, 7], [7, 0, 62, 12],
];
const b: Tune = [
  [0, 0, 70, 6], [0, 6, 69, 3], [0, 9, 65, 7], [1, 0, 67, 10],
  [2, 0, 72, 6], [2, 6, 69, 3], [2, 9, 64, 7], [3, 0, 69, 10],
  [4, 0, 74, 6], [4, 6, 72, 3], [4, 9, 70, 7], [5, 0, 69, 6], [5, 6, 65, 6],
  [6, 0, 67, 6], [6, 6, 72, 3], [6, 9, 76, 7], [7, 0, 74, 12],
];
/** Everybody has the same word stuck in their head. */
const c: Tune = [
  [0, 0, 69, 2], [0, 3, 69, 2], [0, 6, 69, 2], [0, 9, 70, 2], [0, 12, 69, 4], [1, 0, 65, 6],
  [2, 0, 69, 2], [2, 3, 69, 2], [2, 6, 72, 2], [2, 9, 70, 2], [2, 12, 69, 4], [3, 0, 64, 6],
  [4, 0, 70, 2], [4, 3, 70, 2], [4, 6, 70, 2], [4, 9, 72, 2], [4, 12, 70, 4], [5, 0, 67, 6],
  [6, 0, 69, 2], [6, 3, 69, 2], [6, 6, 74, 2], [6, 9, 72, 2], [6, 12, 67, 4], [7, 0, 69, 12],
];

const seven = (bar: string, last: string): string => bar.repeat(7) + last;

/** No instruments: everything comes out of a mouth. Beats fall in threes, with a four to catch up. D minor. */
export const innerVoices: Song = {
  name: 'Inner Voices',
  mood: 'No instruments. Everything comes out of a mouth',
  bpm: 94,
  key: [2, 4, 5, 7, 9, 10, 0],
  swing: 0,
  chords: { a: [Dsus, BbD, CD, Dm7], b: [Gm7, Am, Bbj, C], c: [rubA, Dm7, rubB, Asus] },
  form: 'aabacb',
  layers: [
    { name: 'Humming', kind: 'chord', play: humming, loud: [0.5, 0.45, 0.45, 0.5, 0.55], beat: `x${'.'.repeat(31)}`, long: 32 },
    { name: 'Someone alone', kind: 'tune', play: softSinger, loud: [0.5, 0, 0, 0, 0], tune: { a, b } },
    { name: 'Whispers', kind: 'drum', play: whisper, loud: [0.3, 1, 1.1, 1, 1.2], beat: 'x.-x..x-.x..x.-.x-.x..x..x-.-.x-' },
    { name: 'Chest', kind: 'bass', play: chestBass, loud: [0, 0.6, 0.8, 1.1, 1.2], line: ['0^ - . 0 | - . 0 - | . 0 . . | 0 - 7 .', '0^ - . 0 | - . 0 - | . 7 . . | 5 - 3 .'] },
    { name: 'Two people', kind: 'arp', play: hocket, loud: [0, 0, 0.85, 0.7, 0.85], beat: 'x..x..x..x..x.x.', steps: [0, 7, 12, 3, 10, 7, 15], long: 2 },
    { name: 'Two more', kind: 'arp', play: hocket, loud: [0, 0, 0, 0, 0.55], beat: '.x..x..x..x..x.x', steps: [12, 19, 15, 24, 22], long: 1 },
    { name: 'Everyone', kind: 'tune', play: openSinger, loud: [0, 0, 0, 1.35, 1.4], tune: { a, b, c } },
    { name: 'Children', kind: 'tune', play: highSinger, loud: [0, 0, 0, 0, 0.8], tune: { a, b, c }, up: 12 },
    { name: 'Crowd', kind: 'chord', play: singing, loud: [0, 0, 0, 0.95, 1.15], beat: `x${'.'.repeat(31)}`, long: 32 },
    { name: 'Shouts', kind: 'chord', play: shout, loud: [0, 0, 0, 1, 1.25], beat: '......x.....x...', long: 2 },
    { name: 'Boom', kind: 'drum', play: boom, loud: [0, 0, 0.7, 1, 1], beat: seven('X..x.....x......', 'X..x..x..x..x.x.') },
    { name: 'Ka', kind: 'drum', play: ka, loud: [0, 0, 0, 0.95, 1], beat: '......x.....x...' },
    { name: 'Tss', kind: 'drum', play: tss, loud: [0, 0.7, 1, 1.4, 1.5], beat: '-..x..-..x..-.x.' },
    { name: 'Faster tss', kind: 'drum', play: tss, loud: [0, 0, 0, 0.7, 1.3], beat: 'xx-xx-xx-xx-xx-x' },
    { name: 'Second boom', kind: 'drum', play: boom, loud: [0, 0, 0, 0, 0.75], beat: '......x.....x.x.' },
    { name: 'Drawn breath', kind: 'chord', play: breathIn, loud: [0, 0.5, 0.8, 0.8, 1], beat: seven('................', '........x.......'), long: 8 },
  ],
};
