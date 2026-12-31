import { compose, type Track } from '../song.ts';
import { glassArcade } from './glass-arcade.ts';
import { innerVoices } from './inner-voices.ts';
import { longNoon } from './long-noon.ts';

/** Three rivals for the same job. The one the game plays is SONG in ../index.ts. */
export const SONGS = { 'long-noon': longNoon, 'glass-arcade': glassArcade, 'inner-voices': innerVoices };
export type SongName = keyof typeof SONGS;
export const TRACKS = Object.fromEntries(Object.entries(SONGS).map(([name, song]) => [name, compose(song)])) as Record<SongName, Track>;
