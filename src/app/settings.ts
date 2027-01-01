/** What the player can set. Strong effects come in levels, and the first number is what most people want. */
export interface Setting {
  label: string;
  /** Names of its levels, or a range. */
  levels: readonly string[] | { min: number; max: number; step: number; unit?: string };
  start: number;
  tip?: string;
}

/** In the order of the City setting. */
export const CITIES = ['night', 'festival', 'coral', 'hothouse'] as const;

export const SETTINGS = {
  city: { label: 'City', levels: ['Night', 'Festival', 'Coral', 'Hothouse'], start: 0, tip: 'The city now, and three sunny ones from before. Changing it takes a moment.' },
  fov: { label: 'Field of view', levels: { min: 70, max: 110, step: 5, unit: '°' }, start: 90 },
  mouse: { label: 'Mouse speed', levels: { min: 1, max: 20, step: 1 }, start: 8 },
  stick: { label: 'Stick speed', levels: { min: 1, max: 20, step: 1 }, start: 9 },
  invert: { label: 'Look up and down', levels: ['Normal', 'Inverted'], start: 0 },
  help: { label: 'Aim help', levels: ['Off', 'Some', 'More'], start: 1, tip: 'How far off a mind you can aim and still catch it.' },
  volume: { label: 'Sound', levels: { min: 0, max: 10, step: 1 }, start: 8 },
  music: { label: 'Music', levels: { min: 0, max: 10, step: 1 }, start: 7 },
  powers: { label: 'Powers', levels: ['Basic', 'All'], start: 0, tip: 'Basic is leap, fly, bullet time, stop bullets and strike. All adds telekinesis, mind reading and five more sets.' },
  hints: { label: 'Hand hints', levels: ['Off', 'On'], start: 1, tip: 'Says what each hand would do if you pressed now.' },
  bob: { label: 'Head bob', levels: ['Off', 'A little', 'Full'], start: 1, tip: 'The view moves with your steps.' },
  shake: { label: 'Shake', levels: ['Hands only', 'Hands and view', 'Violent'], start: 0, tip: 'What a hit rattles.' },
  flash: { label: 'Flashes', levels: ['Soft', 'Normal', 'Blinding'], start: 1 },
  bend: { label: 'Bent vision', levels: ['Off', 'A little', 'Full'], start: 1, tip: 'What strong feelings do to the edges of your view.' },
  glow: { label: 'Glow', levels: ['Low', 'Normal', 'Dreamy'], start: 1 },
  smoke: { label: 'Smoke', levels: ['Flat', 'Thick', 'Finest'], start: 1, tip: 'How finely steam and mist are drawn.' },
  water: { label: 'Water', levels: ['Simple', 'Soft', 'Finest'], start: 1, tip: 'How finely puddles blur the city in them.' },
  sparks: { label: 'Particles', levels: ['Few', 'Normal', 'A storm'], start: 1, tip: 'How many sparks a power throws.' },
  flight: { label: 'When you fly', levels: ['Behind you', 'Farther back', 'Your own eyes'], start: 0, tip: 'Where you look from in the air.' },
  rush: { label: 'Speed', levels: ['Calm', 'Normal', 'Full'], start: 1, tip: 'How much fast flying widens your view, tilts it and draws the wind.' },
  fps: { label: 'Frame rate', levels: ['Hidden', 'Small', 'Everything'], start: 1, tip: 'Pictures a second, top right.' },
  things: { label: 'Small things', levels: ['Near', 'Normal', 'Far'], start: 1, tip: 'How far off you still see bottles, pipes and cables.' },
  towers: { label: 'Towers', levels: ['Plain', 'Detailed', 'Every bolt'], start: 1, tip: 'How far off balconies, frames and pipes are real.' },
  guns: { label: 'Guns', levels: ['Off', 'On'], start: 1, tip: 'An experiment. A small gun, and a hand that never learned it.' },
  police: { label: 'Police', levels: ['Off', 'On'], start: 1, tip: 'They come when somebody reports you. More reports bring more of them.' },
  detail: { label: 'Sharpness', levels: ['Fast', 'Sharp', 'Finest'], start: 2, tip: 'Lower it if the picture stutters.' },
  edges: { label: 'Edges', levels: ['As they come', 'Smooth', 'Finest'], start: 1, tip: 'Finest draws the picture larger than your screen.' },
} as const satisfies Record<string, Setting>;

export type SettingName = keyof typeof SETTINGS;
export type Settings = Record<SettingName, number>;

const KEY = 'telepath.settings';

export function loadSettings(override: Record<string, number> = {}): Settings {
  const out = Object.fromEntries(Object.entries(SETTINGS).map(([k, s]) => [k, s.start])) as Settings;
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, unknown>;
    for (const k of Object.keys(out) as SettingName[]) if (typeof kept[k] === 'number') out[k] = within(k, kept[k]);
  } catch {
    // No storage in this frame, so every visit starts fresh.
  }
  for (const [k, v] of Object.entries(override)) if (k in out) out[k as SettingName] = within(k as SettingName, v);
  return out;
}

export function within(name: SettingName, value: number): number {
  const levels: Setting['levels'] = SETTINGS[name].levels;
  return 'min' in levels ? Math.max(levels.min, Math.min(levels.max, value)) : Math.max(0, Math.min(levels.length - 1, Math.round(value)));
}

export function keepSettings(settings: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // As above.
  }
}
