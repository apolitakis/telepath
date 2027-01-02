/**
 * What the sky does from hour to hour. The night is the city as it always was. By day a hazy sun stands in the smog, and the city under it is
 * pale and nearly colorless, so that signs and powers keep the color to themselves. Colors are linear light, on the scale of the baked lamps.
 */
type C3 = readonly [r: number, g: number, b: number];
export interface Hour {
  /** 0 to 24. */
  at: number;
  /** The sun as it comes through the smog, on a wall that faces it. */
  sun: C3;
  /** The sky straight up, at the horizon, and how much brighter it is around the sun. */
  top: C3;
  low: C3;
  glow: C3;
  /** How much of the street's lamps and signs is on. Rooms keep theirs. */
  lamps: number;
  /** How much of the night sky, lit from below, is left. */
  night: number;
}
const DARK: Omit<Hour, 'at'> = { sun: [0, 0, 0], top: [0, 0, 0], low: [0, 0, 0], glow: [0, 0, 0], lamps: 1, night: 1 };

export const HOURS: readonly Hour[] = [
  { at: 0, ...DARK },
  { at: 4.6, ...DARK },
  { at: 5.5, sun: [0, 0, 0], top: [0.03, 0.045, 0.075], low: [0.1, 0.1, 0.125], glow: [0.1, 0.06, 0.05], lamps: 0.95, night: 0.6 },
  { at: 6.3, sun: [0.42, 0.2, 0.11], top: [0.1, 0.13, 0.18], low: [0.34, 0.28, 0.27], glow: [0.72, 0.36, 0.2], lamps: 0.75, night: 0.15 },
  { at: 7.6, sun: [1.25, 0.82, 0.52], top: [0.2, 0.235, 0.27], low: [0.47, 0.42, 0.37], glow: [0.78, 0.5, 0.3], lamps: 0.45, night: 0 },
  { at: 10, sun: [1.6, 1.3, 1], top: [0.28, 0.305, 0.32], low: [0.53, 0.5, 0.44], glow: [0.62, 0.5, 0.35], lamps: 0.35, night: 0 },
  { at: 13, sun: [1.72, 1.48, 1.18], top: [0.32, 0.34, 0.345], low: [0.56, 0.535, 0.475], glow: [0.55, 0.47, 0.35], lamps: 0.35, night: 0 },
  { at: 16, sun: [1.62, 1.2, 0.78], top: [0.25, 0.27, 0.28], low: [0.54, 0.465, 0.36], glow: [0.78, 0.54, 0.3], lamps: 0.4, night: 0 },
  { at: 18.2, sun: [1.35, 0.6, 0.24], top: [0.12, 0.135, 0.175], low: [0.45, 0.275, 0.165], glow: [1.2, 0.52, 0.18], lamps: 0.6, night: 0.05 },
  { at: 19.2, sun: [0.6, 0.17, 0.06], top: [0.06, 0.066, 0.115], low: [0.27, 0.135, 0.115], glow: [1, 0.3, 0.11], lamps: 0.85, night: 0.2 },
  { at: 20, sun: [0, 0, 0], top: [0.024, 0.029, 0.058], low: [0.085, 0.057, 0.08], glow: [0.13, 0.045, 0.06], lamps: 1, night: 0.65 },
  { at: 21, ...DARK },
  { at: 24, ...DARK },
];
/** When the sun comes up and goes down. */
export const RISE = 5.85;
export const SET = 19.65;

/** The times of day that a key goes through. */
export const TIMES = [
  { name: 'Dawn', at: 6.3 }, { name: 'Morning', at: 8 }, { name: 'Noon', at: 12.5 }, { name: 'Afternoon', at: 16 }, { name: 'Sunset', at: 18.6 }, { name: 'Dusk', at: 19.9 }, { name: 'Night', at: 22 },
] as const;
/** Which of them it is at an hour: the last one that has begun, with a little grace. */
export function timeAt(hour: number): number {
  const h = ((hour % 24) + 24) % 24;
  const i = TIMES.findLastIndex((t) => t.at <= h + 0.4);
  return i < 0 ? TIMES.length - 1 : i;
}

export function hourAt(hour: number): Hour {
  const at = ((hour % 24) + 24) % 24;
  const i = HOURS.findIndex((h) => h.at > at);
  const [a, b] = [HOURS[i - 1], HOURS[i]];
  const k = (at - a.at) / (b.at - a.at);
  const mix = (p: number, q: number): number => p + (q - p) * k;
  const mix3 = (p: C3, q: C3): C3 => [mix(p[0], q[0]), mix(p[1], q[1]), mix(p[2], q[2])];
  return { at, sun: mix3(a.sun, b.sun), top: mix3(a.top, b.top), low: mix3(a.low, b.low), glow: mix3(a.glow, b.glow), lamps: mix(a.lamps, b.lamps), night: mix(a.night, b.night) };
}

/** Where the sun comes up, in degrees from north, and how far it goes around until it sets. */
export const COURSE = [82, 196] as const;
/**
 * The same over Manhattan, where up the avenues is 29 degrees off north. It is always the evening when the sun goes down right at the end of the
 * cross streets, which the real city has twice a year.
 */
export const ISLAND_COURSE = [32, 238] as const;
/** Toward the sun: up in the east, through the south, down in the west. North is -z. Just under the horizon it stays on it. */
export function toSun(hour: number, [from, turn]: readonly [number, number] = COURSE): [x: number, y: number, z: number] {
  const t = Math.max(0, Math.min(1, ((((hour % 24) + 24) % 24) - RISE) / (SET - RISE)));
  const around = ((from + turn * t) * Math.PI) / 180;
  const up = Math.max(0.035, Math.sin(Math.PI * t) * 0.96);
  return [Math.sin(around) * Math.cos(up), Math.sin(up), -Math.cos(around) * Math.cos(up)];
}
