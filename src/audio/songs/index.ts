import { compose, type Track } from '../song.ts';
import { curfew } from './curfew.ts';
import { lastTrain } from './last-train.ts';
import { longWayUp } from './long-way-up.ts';
import { nobodyHome } from './nobody-home.ts';
import { sodiumRain } from './sodium-rain.ts';

/** All the music, in the order the game plays it. */
export const SONGS = { 'nobody-home': nobodyHome, 'long-way-up': longWayUp, curfew, 'sodium-rain': sodiumRain, 'last-train': lastTrain };
export type SongName = keyof typeof SONGS;
export const TRACKS = Object.fromEntries(Object.entries(SONGS).map(([name, song]) => [name, compose(song)])) as Record<SongName, Track>;
