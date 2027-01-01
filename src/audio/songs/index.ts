import { compose, type Track } from '../song.ts';
import { curfew } from './curfew.ts';
import { deepSurvey } from './deep-survey.ts';
import { everyWindowLit } from './every-window-lit.ts';
import { holdTheLine } from './hold-the-line.ts';
import { lastTrain } from './last-train.ts';
import { longWayUp } from './long-way-up.ts';
import { lowOrbit } from './low-orbit.ts';
import { nobodyHome } from './nobody-home.ts';
import { sodiumRain } from './sodium-rain.ts';
import { windowSeat } from './window-seat.ts';

/** All the music, in the order the game plays it. A wide one and a tense or quiet one take turns. */
export const SONGS = {
  'long-way-up': longWayUp, 'deep-survey': deepSurvey, 'nobody-home': nobodyHome, 'low-orbit': lowOrbit, 'hold-the-line': holdTheLine,
  curfew, 'window-seat': windowSeat, 'every-window-lit': everyWindowLit, 'sodium-rain': sodiumRain, 'last-train': lastTrain,
};
export type SongName = keyof typeof SONGS;
export const TRACKS = Object.fromEntries(Object.entries(SONGS).map(([name, song]) => [name, compose(song)])) as Record<SongName, Track>;
