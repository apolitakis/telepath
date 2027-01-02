import { TIMES } from '../content/hours.ts';

/** What the player can set. Strong effects come in levels, and the first number is what most people want. */
export interface Setting {
  label: string;
  /** The tab of the settings page it is on. Without one it is only in the debug menu. */
  group?: Group;
  /** Names of its levels, or a range. */
  levels: readonly string[] | { min: number; max: number; step: number; unit?: string };
  start: number;
  /** One sentence for the description line: what it changes, in plain words. */
  tip?: string;
}

/** The tabs of the settings page, in their order. */
export const GROUPS = ['Gameplay', 'Controls', 'Video', 'Audio', 'Accessibility'] as const;
export type Group = (typeof GROUPS)[number];

/** In the order of the City Theme setting. */
export const CITIES = ['night', 'festival', 'coral', 'hothouse'] as const;

const OFF_ON = ['Off', 'On'] as const;
const LOW_HIGH = ['Low', 'Medium', 'High'] as const;
const OFF_HIGH = ['Off', 'Low', 'High'] as const;

/** The wording follows `docs/WRITING.md`: the name other games use, levels as Off, Low, Medium, High. */
export const SETTINGS = {
  city: { label: 'City Theme', levels: ['Night', 'Festival', 'Coral', 'Hothouse'], start: 0, tip: 'Changes the look of the whole city. Takes a moment to load.' },

  powers: { label: 'Available Powers', group: 'Gameplay', levels: ['Basic', 'All'], start: 0, tip: 'Basic: Leap, Fly, Bullet Time, Stop Bullets, Strike, Burst and Stream. All adds every other power and six more power sets.' },
  hints: { label: 'Action Prompts', group: 'Gameplay', levels: OFF_ON, start: 1, tip: 'Shows what each hand will do to your current target.' },
  minimap: { label: 'Minimap', group: 'Gameplay', levels: ['Off', 'Rotating', 'North Up'], start: 1, tip: 'Shows the streets around you in the corner of the screen.' },
  flight: { label: 'Flight Camera', group: 'Gameplay', levels: ['Third Person', 'Third Person (Far)', 'First Person'], start: 0, tip: 'Camera position while flying.' },
  guns: { label: 'Firearms', group: 'Gameplay', levels: OFF_ON, start: 1, tip: 'Lets you carry and fire seven weapons.' },
  police: { label: 'Police', group: 'Gameplay', levels: OFF_ON, start: 1, tip: 'Witnesses report you, and each report brings a stronger response.' },
  guide: { label: 'Racing Line', group: 'Gameplay', levels: OFF_ON, start: 1, tip: 'Shows the way to the next gate in time trials.' },
  ghost: { label: 'Ghost', group: 'Gameplay', levels: OFF_ON, start: 1, tip: 'Your best run flies along in time trials. Before you set a time, a sample run does.' },

  cycle: { label: 'Day/Night Cycle', group: 'Gameplay', levels: ['Off', 'Slow', 'Normal', 'Fast'], start: 2, tip: 'Speed at which time passes. Off keeps the current time of day.' },
  time: { label: 'Time of Day', group: 'Gameplay', levels: TIMES.map((t) => t.name), start: TIMES.length - 1, tip: 'Moves the sun to this time.' },

  mouse: { label: 'Mouse Sensitivity', group: 'Controls', levels: { min: 1, max: 20, step: 1 }, start: 8 },
  stick: { label: 'Controller Sensitivity', group: 'Controls', levels: { min: 1, max: 20, step: 1 }, start: 9 },
  vibration: { label: 'Controller Vibration', group: 'Controls', levels: OFF_HIGH, start: 2 },
  invert: { label: 'Invert Y-Axis', group: 'Controls', levels: OFF_ON, start: 0 },
  help: { label: 'Aim Assist', group: 'Controls', levels: OFF_HIGH, start: 1, tip: 'Snaps your aim to targets near the crosshair.' },

  fov: { label: 'Field of View', group: 'Video', levels: { min: 70, max: 110, step: 5, unit: '°' }, start: 90 },
  detail: { label: 'Resolution Scale', group: 'Video', levels: LOW_HIGH, start: 2, tip: 'Lower this first if the frame rate drops.' },
  pictures: { label: 'Texture Quality', group: 'Video', levels: ['Low', 'Medium', 'High', 'Ultra'], start: 2, tip: 'Sharpness of props near you. Each level uses more video memory. Low saves more after a restart.' },
  edges: { label: 'Anti-Aliasing', group: 'Video', levels: ['Off', 'On', 'Supersampled'], start: 1, tip: 'Smooths jagged edges. Supersampled renders above screen resolution.' },
  glow: { label: 'Bloom', group: 'Video', levels: LOW_HIGH, start: 1, tip: 'Glow around neon and bright lights.' },
  smoke: { label: 'Volumetric Fog', group: 'Video', levels: LOW_HIGH, start: 1, tip: 'Quality of steam, smoke and mist.' },
  shade: { label: 'Sun Shadows', group: 'Video', levels: LOW_HIGH, start: 1, tip: 'Sharpness of shadows by day, and how smoothly they move.' },
  smog: { label: 'Smog', group: 'Video', levels: LOW_HIGH, start: 1, tip: 'Density of the haze over the city.' },
  water: { label: 'Reflection Quality', group: 'Video', levels: LOW_HIGH, start: 1, tip: 'Quality of reflections in puddles and water.' },
  sparks: { label: 'Particle Density', group: 'Video', levels: LOW_HIGH, start: 1, tip: 'Number of particles from powers.' },
  damage: { label: 'Environment Damage', group: 'Video', levels: LOW_HIGH, start: 2, tip: 'Detail of broken ground and debris, and how much of it stays.' },
  color: { label: 'Restored Color', group: 'Video', levels: OFF_HIGH, start: 2, tip: 'How much color and light returns to places your powers hit.' },
  things: { label: 'Prop Draw Distance', group: 'Video', levels: LOW_HIGH, start: 1, tip: 'Distance at which small props appear.' },
  towers: { label: 'Building Detail', group: 'Video', levels: LOW_HIGH, start: 1, tip: 'Distance at which balconies, frames and pipes are modeled.' },
  rooms: { label: 'Building Interiors', group: 'Video', levels: LOW_HIGH, start: 1, tip: 'Distance at which rooms behind windows are modeled. Low keeps them flat.' },
  landmarks: { label: 'Landmark Detail', group: 'Video', levels: LOW_HIGH, start: 1, tip: 'Distance at which parts of landmark towers are modeled, and reflections inside them.' },
  crowd: { label: 'Crowd Density', group: 'Video', levels: LOW_HIGH, start: 1, tip: 'Number of people on the streets. Applies after a restart.' },
  traffic: { label: 'Traffic Density', group: 'Video', levels: LOW_HIGH, start: 2, tip: 'Number of flying cars and the distance at which they are detailed.' },
  fps: { label: 'FPS Counter', group: 'Video', levels: ['Off', 'On', 'Detailed'], start: 1, tip: 'Shows the frame rate in the top right corner.' },

  volume: { label: 'Master Volume', group: 'Audio', levels: { min: 0, max: 10, step: 1 }, start: 8 },
  music: { label: 'Music Volume', group: 'Audio', levels: { min: 0, max: 10, step: 1 }, start: 7 },

  size: { label: 'Interface Scale', group: 'Accessibility', levels: ['Small', 'Medium', 'Large'], start: 1, tip: 'Size of menus, prompts and tutorial text. They are larger while you use a controller.' },
  shake: { label: 'Camera Shake', group: 'Accessibility', levels: OFF_HIGH, start: 0, tip: 'Shakes the camera on impacts. Your hands always react.' },
  bob: { label: 'Head Bob', group: 'Accessibility', levels: OFF_HIGH, start: 1, tip: 'Camera movement while walking and running.' },
  flash: { label: 'Flash Intensity', group: 'Accessibility', levels: LOW_HIGH, start: 1, tip: 'Brightness of muzzle flashes and power bursts.' },
  bend: { label: 'Screen Distortion', group: 'Accessibility', levels: OFF_HIGH, start: 1, tip: 'Warping at the screen edges from strong emotions.' },
  rush: { label: 'Speed Effects', group: 'Accessibility', levels: LOW_HIGH, start: 1, tip: 'Field-of-view change, camera roll and wind streaks during fast flight.' },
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
