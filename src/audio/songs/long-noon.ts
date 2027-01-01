import { clap, deepSkin, highSkin, kick, lowSkin, marimba, melodica, muted, nylon, openHat, organ, pad, rim, roundBass, shaker, slapSkin, snare, wash, wood } from '../instruments.ts';
import type { Song, Tune } from '../song.ts';

const Dm9 = [50, 57, 60, 64, 65];
const G9 = [43, 55, 59, 65, 69];
const F9 = [41, 57, 60, 64, 67];
const Asus = [45, 57, 62, 64, 67];
const Em7 = [40, 55, 59, 62, 64];
const C9 = [48, 55, 59, 62, 64];
const DmHigh = [50, 57, 62, 64];
const GoverD = [50, 55, 59, 62];
const CoverD = [50, 55, 60, 64];

/** A call that climbs, and an answer that sits down again. Said twice, the second time from higher up. */
const a: Tune = [
  [0, 0, 69, 3], [0, 3, 72, 3], [0, 6, 74, 6], [0, 12, 76, 2], [0, 14, 74, 2],
  [1, 0, 71, 6], [1, 6, 69, 4], [1, 10, 67, 6],
  [2, 0, 71, 3], [2, 3, 74, 3], [2, 6, 77, 6], [2, 12, 76, 2], [2, 14, 74, 2],
  [3, 0, 71, 10],
  [4, 0, 72, 3], [4, 3, 76, 3], [4, 6, 79, 6], [4, 12, 77, 2], [4, 14, 76, 2],
  [5, 0, 72, 6], [5, 6, 69, 4], [5, 10, 72, 6],
  [6, 0, 74, 3], [6, 3, 76, 3], [6, 6, 74, 4], [6, 10, 71, 3], [6, 13, 69, 3],
  [7, 0, 69, 12],
];
/** Long steps down from the roof. */
const b: Tune = [
  [0, 0, 81, 6], [0, 6, 79, 4], [0, 10, 76, 6], [1, 0, 77, 4], [1, 4, 76, 4], [1, 8, 72, 8],
  [2, 0, 79, 6], [2, 6, 76, 4], [2, 10, 74, 6], [3, 0, 71, 12],
  [4, 0, 77, 6], [4, 6, 76, 4], [4, 10, 72, 6], [5, 0, 74, 4], [5, 4, 72, 4], [5, 8, 69, 8],
  [6, 0, 76, 6], [6, 6, 74, 4], [6, 10, 71, 6], [7, 0, 67, 6], [7, 6, 69, 8],
];
/** One note insisting. */
const c: Tune = [
  [0, 0, 74, 2], [0, 3, 74, 2], [0, 6, 72, 2], [0, 8, 74, 6],
  [2, 0, 74, 2], [2, 3, 74, 2], [2, 6, 76, 2], [2, 8, 71, 6],
  [4, 0, 76, 2], [4, 3, 76, 2], [4, 6, 74, 2], [4, 8, 79, 6],
  [6, 0, 77, 2], [6, 3, 76, 2], [6, 6, 74, 2], [6, 8, 71, 4], [6, 12, 69, 4], [7, 0, 74, 12],
];

const seven = (bar: string, last: string): string => bar.repeat(7) + last;

/** Nylon strings, wood and hand drums in the midday heat. D dorian, with a dembow under the fights. */
export const longNoon: Song = {
  name: 'Long Noon',
  mood: 'Nylon strings, wood and hand drums in the midday heat',
  bpm: 102,
  key: [2, 4, 5, 7, 9, 11, 0],
  swing: 0.12,
  chords: { a: [Dm9, G9, F9, Asus], b: [F9, Em7, Dm9, C9], c: [DmHigh, GoverD, CoverD, GoverD] },
  form: 'aabacb',
  layers: [
    { name: 'Warm air', kind: 'chord', play: pad, loud: [0.6, 0.55, 0.65, 0.9, 1], beat: `x${'.'.repeat(31)}`, long: 32 },
    { name: 'Nylon strings', kind: 'arp', play: nylon, loud: [0.5, 0, 0, 0.6, 0.7], beat: 'x..x..x...x.x...', steps: [0, 7, 12, 15, 10, 7, 14, 12], long: 3 },
    { name: 'Muted strings', kind: 'arp', play: muted, loud: [0, 0.6, 0.65, 0, 0.8], beat: 'x.-x.-x.-x.-x.x-', steps: [0, 0, 7, 0, 12, 7], long: 1, up: -12 },
    { name: 'Marimba', kind: 'arp', play: marimba, loud: [0, 0, 0.75, 0.55, 0.7], beat: 'x..x..x..x..x..x..x..x..x..x..x.', steps: [12, 19, 15, 24, 19], long: 2 },
    { name: 'Marimba tune', kind: 'tune', play: marimba, loud: [0.5, 0, 0, 0, 0], tune: { a, c } },
    { name: 'Melodica', kind: 'tune', play: melodica, loud: [0, 0, 0, 1, 1.05], tune: { a, b, c } },
    { name: 'Melodica above', kind: 'tune', play: melodica, loud: [0, 0, 0, 0, 0.4], tune: { a, b, c }, up: 12 },
    { name: 'Organ', kind: 'chord', play: organ, loud: [0, 0, 0, 0.95, 1.05], beat: '..x...x...x..x..', long: 2 },
    { name: 'Slow bass', kind: 'bass', play: roundBass, loud: [0.45, 0, 0, 0, 0], line: ['0 - - - | - - . . | . . 7 - | - - . .', '0 - - - | - - . . | . . . . | 5 - 7 -'] },
    { name: 'Walking bass', kind: 'bass', play: roundBass, loud: [0, 0.65, 0.75, 0, 0], line: ['0 . . 0 | . . 0 . | . . 0 . | 7 . 10 .', '0 . . 0 | . . 0 . | . . 0 . | 5 . 3 .'] },
    { name: 'Dancing bass', kind: 'bass', play: roundBass, loud: [0, 0, 0, 1, 1.05], line: ['0^ - - 0 | . . 7 - | . . 0^ - | 10 - 7 .', '0^ - - 0 | . . 7 - | . 12^ . 10 | 7 - 5~ -'] },
    { name: 'Shaker', kind: 'drum', play: shaker, loud: [0.3, 0.65, 0.75, 1, 1.2], beat: 'x-x-X-x-x-x-X-xx' },
    { name: 'Wood', kind: 'drum', play: wood, loud: [0, 0.45, 0.6, 0.6, 0.6], beat: 'x..x..x...x.x...' },
    { name: 'Low skin', kind: 'drum', play: lowSkin, loud: [0, 0, 0.8, 0.8, 0.9], beat: '-.....x.....x.x.' },
    { name: 'High skin', kind: 'drum', play: highSkin, loud: [0, 0, 0.7, 0.6, 0.9], beat: seven('..-...-..-......', '..x.x.xx.x.xx.xx') },
    { name: 'Slap', kind: 'drum', play: slapSkin, loud: [0, 0, 0.6, 0.7, 0.8], beat: '....x.......-..-' },
    { name: 'Heartbeat', kind: 'drum', play: deepSkin, loud: [0, 0.65, 0.9, 0, 0], beat: 'x..-............' },
    { name: 'Kick', kind: 'drum', play: kick, loud: [0, 0, 0, 1, 1], beat: seven('x...x...x...x...', 'x...x...x.x.....') },
    { name: 'Rim', kind: 'drum', play: rim, loud: [0, 0, 0, 0.9, 1], beat: '...x..x....x..x.' },
    { name: 'Claps', kind: 'drum', play: clap, loud: [0, 0, 0, 0.6, 0.8], beat: '....x.......x...' },
    { name: 'Open hat', kind: 'drum', play: openHat, loud: [0, 0, 0, 0.6, 0.9], beat: '..x...x...x...x.' },
    { name: 'Rush', kind: 'drum', play: snare, loud: [0, 0, 0, 0.55, 0.8], beat: seven('................', '........-.-x-xXX') },
    { name: 'Second kick', kind: 'drum', play: kick, loud: [0, 0, 0, 0, 0.7], beat: '...x......x....x' },
    { name: 'Wash', kind: 'drum', play: wash, loud: [0, 0, 0, 0, 1], beat: 'x...x...x...x...' },
  ],
};
